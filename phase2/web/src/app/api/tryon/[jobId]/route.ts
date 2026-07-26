import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/tryon/[jobId]
 * Poll job status
 * Response: { jobId, status: "pending|completed|failed", outputUrl?, errorMessage? }
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { jobId } = await params;

    // Fetch job from database
    const { data: job, error: jobErr } = await supabase
      .from("tryon_jobs")
      .select("*")
      .eq("id", jobId)
      .maybeSingle();

    if (jobErr || !job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    // Verify user owns this job (security)
    if (job.user_id !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    return NextResponse.json({
      jobId: job.id,
      status: job.status,
      outputUrl: job.result_path,
      errorMessage: job.error,
      createdAt: job.created_at,
    });
  } catch (error) {
    console.error("GET /api/tryon/[jobId] error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/tryon/[jobId]
 * Remove try-on from history
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { jobId } = await params;

    // Fetch job to verify ownership
    const { data: job, error: jobErr } = await supabase
      .from("tryon_jobs")
      .select("user_id")
      .eq("id", jobId)
      .maybeSingle();

    if (jobErr || !job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (job.user_id !== user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Delete the job
    const { error: delErr } = await supabase
      .from("tryon_jobs")
      .delete()
      .eq("id", jobId);

    if (delErr) {
      throw delErr;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/tryon/[jobId] error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
