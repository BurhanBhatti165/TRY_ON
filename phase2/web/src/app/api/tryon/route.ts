import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { productImageUrl } from "@/lib/types";

/**
 * POST /api/tryon
 * Start a virtual try-on job
 * Request: { productId: string, bodyPhotoSlot?: "body_photo_1" | "body_photo_2" }
 * Response: { jobId: string, status: "pending" }
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { productId, bodyPhotoSlot = "body_photo_1" } = await req.json();

    if (!productId) {
      return NextResponse.json(
        { error: "productId is required" },
        { status: 400 }
      );
    }

    // Fetch product to validate it exists
    const { data: product, error: prodErr } = await supabase
      .from("products")
      .select("id, image_path, category, sub_category")
      .eq("id", productId)
      .maybeSingle();

    if (prodErr || !product) {
      console.error("POST /api/tryon product lookup error:", prodErr);
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Fetch user's profile to get body photo path
    const { data: profile, error: profErr } = await supabase
      .from("profiles")
      .select(bodyPhotoSlot)
      .eq("id", user.id)
      .maybeSingle();

    if (profErr || !profile || !profile[bodyPhotoSlot]) {
      return NextResponse.json(
        { error: "User photo not found. Complete onboarding first." },
        { status: 400 }
      );
    }

    // Create tryon_jobs row with status='pending'
    const { data: job, error: jobErr } = await supabase
      .from("tryon_jobs")
      .insert({
        user_id: user.id,
        product_id: productId,
        status: "pending",
      })
      .select()
      .maybeSingle();

    if (jobErr || !job) {
      console.error("POST /api/tryon job insert error:", jobErr);
      return NextResponse.json(
        { error: "Failed to create job" },
        { status: 500 }
      );
    }

    // Start async try-on in the background (don't await)
    const garmentUrl = productImageUrl(product.image_path);
    const { data: bodyData } = await supabase.storage
      .from("user-photos")
      .createSignedUrl(profile[bodyPhotoSlot], 3600);

    if (!bodyData?.signedUrl) {
      return NextResponse.json(
        { error: "Could not access body photo" },
        { status: 500 }
      );
    }

    await runTryOn(
      supabase,
      job.id,
      garmentUrl,
      bodyData.signedUrl,
      clothType(product.sub_category, product.category)
    );

    return NextResponse.json(
      { jobId: job.id, status: "pending" },
      { status: 200 }
    );
  } catch (error) {
    console.error("POST /api/tryon error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * Map the catalog's taxonomy onto the three garment classes the try-on model
 * accepts. Anything that isn't clearly a bottom or a full-body piece is treated
 * as upper wear, which is both the most common case and the safest default.
 */
function clothType(
  subCategory: string | null,
  category: string | null
): "upper" | "lower" | "overall" {
  const text = `${subCategory ?? ""} ${category ?? ""}`.toLowerCase();

  if (/dress|jumpsuit|saree|kurta set|gown/.test(text)) return "overall";
  if (/bottom|trouser|jean|pant|short|skirt|legging|track pant/.test(text)) {
    return "lower";
  }
  return "upper";
}

/**
 * Run the try-on and record the outcome on the job row.
 *
 * Awaited by the POST handler rather than backgrounded: work scheduled past the
 * response outlives the request's cookie store, leaving the Supabase client
 * unauthenticated so RLS silently drops the status update and the job never
 * leaves "pending".
 */
async function runTryOn(
  supabase: Awaited<ReturnType<typeof createClient>>,
  jobId: string,
  garmentUrl: string,
  bodyPhotoUrl: string,
  garmentType: "upper" | "lower" | "overall"
) {
  try {
    const personB64 = await urlToBase64(bodyPhotoUrl);
    const garmentB64 = await urlToBase64(garmentUrl);

    const tryonServiceUrl = process.env.TRYON_SERVICE_URL;
    if (!tryonServiceUrl) {
      throw new Error("TRYON_SERVICE_URL not configured");
    }

    const result = await callGradio(
      tryonServiceUrl,
      "try_on",
      [personB64, garmentB64, garmentType],
      240000
    );

    if (result.error) {
      throw new Error(result.error);
    }

    const { error: updateErr, count } = await supabase
      .from("tryon_jobs")
      .update(
        {
          status: "completed",
          result_path: `data:image/jpeg;base64,${result.output}`,
        },
        { count: "exact" }
      )
      .eq("id", jobId);

    if (updateErr) {
      throw updateErr;
    }

    // RLS rejects unauthorized updates by matching zero rows, not by erroring.
    if (count === 0) {
      throw new Error(
        `Job ${jobId} update matched no rows — check the tryon_jobs UPDATE policy`
      );
    }
  } catch (error) {
    console.error(`Try-on job ${jobId} failed:`, error);

    const { error: failErr } = await supabase
      .from("tryon_jobs")
      .update({
        status: "failed",
        error: userFacingError(error),
      })
      .eq("id", jobId);

    if (failErr) {
      console.error(`Failed to mark job ${jobId} as failed:`, failErr);
    }
  }
}

/**
 * Turn a thrown error into something worth putting in front of a shopper.
 *
 * The try-on Space forwards HuggingFace's raw AppError text verbatim, which
 * names ZeroGPU, quota seconds and a PRO upgrade link — infrastructure detail
 * that means nothing to a user. Callers log the original first; only the
 * rewritten message reaches the job row.
 */
function userFacingError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);

  if (/ZeroGPU quota/i.test(raw)) {
    // "Try again in 0:00:00" is not a short wait — it means there is no
    // allowance to wait for, because the Space is calling the GPU anonymously
    // with no HF_TOKEN set. Waiting never clears it, so don't promise a retry.
    const wait = raw.match(/Try again in (\d+:\d{2}:\d{2})/)?.[1];
    return wait && wait !== "0:00:00"
      ? `Try-on has hit its usage limit. Try again in ${humanizeWait(wait)}.`
      : "Try-on is temporarily unavailable. Please try again later.";
  }

  if (/timeout/i.test(raw)) {
    return "Try-on took too long to finish. Please try again.";
  }

  if (/TRYON_SERVICE_URL/.test(raw)) {
    return "Try-on is not configured yet.";
  }

  return "Try-on failed. Please try again.";
}

/** "0:14:32" -> "about 15 minutes" */
function humanizeWait(hms: string): string {
  const [h, m, s] = hms.split(":").map(Number);
  const minutes = Math.max(1, Math.ceil(h * 60 + m + s / 60));

  if (minutes < 60) {
    return `about ${minutes} minute${minutes === 1 ? "" : "s"}`;
  }

  const hours = Math.round(minutes / 60);
  return `about ${hours} hour${hours === 1 ? "" : "s"}`;
}

/**
 * Convert URL image to base64
 */
async function urlToBase64(url: string): Promise<string> {
  const resp = await fetch(url, {
    // Handle potential redirects
  });

  if (!resp.ok) {
    throw new Error(`Failed to fetch image: ${resp.statusText}`);
  }

  const blob = await resp.blob();
  const arrayBuffer = await blob.arrayBuffer();
  return Buffer.from(arrayBuffer).toString("base64");
}

/**
 * Call Gradio endpoint (same pattern as CLIP)
 */
async function callGradio(
  baseUrl: string,
  endpoint: string,
  input: any[],
  timeoutMs: number = 60000
): Promise<any> {
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), timeoutMs);

  try {
    // Step 1: POST to initiate
    const callResp = await fetch(
      `${baseUrl}/gradio_api/call/${endpoint}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: input }),
        signal: abortController.signal,
      }
    );

    if (!callResp.ok) {
      throw new Error(
        `POST failed: ${callResp.status} ${callResp.statusText}`
      );
    }

    const callData = await callResp.json();
    const eventId = callData.event_id;

    if (!eventId) {
      throw new Error("No event_id in Gradio response");
    }

    // Step 2: GET result (poll SSE stream)
    const resultResp = await fetch(
      `${baseUrl}/gradio_api/call/${endpoint}/${eventId}`,
      {
        signal: abortController.signal,
      }
    );

    if (!resultResp.ok) {
      throw new Error(
        `GET failed: ${resultResp.status} ${resultResp.statusText}`
      );
    }

    const resultText = await resultResp.text();

    // Parse SSE stream: find "data: " line with JSON
    const lines = resultText.split("\n");
    for (const line of lines) {
      if (line.startsWith("data:")) {
        const jsonStr = line.slice(5).trim();
        try {
          const payload = JSON.parse(jsonStr);
          // payload = [result]
          if (Array.isArray(payload) && payload.length > 0) {
            return JSON.parse(payload[0]);
          }
        } catch {
          // Continue to next line
        }
      }
    }

    throw new Error("No valid response in SSE stream");
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === "AbortError") {
        throw new Error("Gradio request timeout");
      }
      throw error;
    }
    throw new Error("Unknown error calling Gradio");
  } finally {
    clearTimeout(timeoutId);
  }
}
