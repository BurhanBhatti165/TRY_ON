import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TryOnClient from "./TryOnClient";

export const metadata = {
  title: "Virtual Try-On — TryON",
  description:
    "See how clothes look on you with AI-powered virtual try-on.",
};

export default async function TryOnPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string }>;
}) {
  const { product: productId } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    // Keep the chosen garment across the login round-trip.
    const next = productId
      ? `/tryon?product=${encodeURIComponent(productId)}`
      : "/tryon";
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  // Fetch user's profile to check if onboarded
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded, body_photo_1")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile?.onboarded) {
    redirect("/onboarding");
  }

  // Fetch user's recent try-on jobs (last 20)
  const { data: history } = await supabase
    .from("tryon_jobs")
    .select("id, product_id, status, result_path, created_at, error")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  // Map database columns to component interface
  const mappedHistory = (history || []).map((job) => ({
    ...job,
    output_image_url: job.result_path,
    error_message: job.error,
  }));

  // Arriving from a product card: hand the garment over so the client can run
  // it straight away instead of making the user find it in the catalog panel.
  const { data: initialProduct } = productId
    ? await supabase
        .from("products")
        .select("id, name, image_path, category, sub_category")
        .eq("id", productId)
        .maybeSingle()
    : { data: null };

  return (
    <TryOnClient
      history={mappedHistory}
      initialProduct={initialProduct ?? undefined}
    />
  );
}
