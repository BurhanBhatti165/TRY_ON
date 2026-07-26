import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OnboardingClient from "./OnboardingClient";

export const metadata = {
  title: "Create your Digital Clone — TryON",
  description:
    "Upload 2 face and 2 body photos to build your private digital clone for virtual try-on.",
};

const SLOT_KEYS = [
  "face_photo_1",
  "face_photo_2",
  "body_photo_1",
  "body_photo_2",
] as const;

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/onboarding");

  // Profile row is normally created by the signup trigger; upsert covers
  // accounts that were created while the trigger was broken.
  let { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) {
    const { data: created } = await supabase
      .from("profiles")
      .upsert({ id: user.id })
      .select()
      .maybeSingle();
    profile = created;
  }

  // Private bucket -> photos are shown via short-lived signed URLs
  const initialUrls: Record<string, string | null> = {};
  for (const key of SLOT_KEYS) {
    const path = profile?.[key] as string | null | undefined;
    if (path) {
      const { data } = await supabase.storage
        .from("user-photos")
        .createSignedUrl(path, 3600);
      initialUrls[key] = data?.signedUrl ?? null;
    } else {
      initialUrls[key] = null;
    }
  }

  return (
    <OnboardingClient
      userId={user.id}
      initialUrls={initialUrls}
      initiallyOnboarded={Boolean(profile?.onboarded)}
    />
  );
}
