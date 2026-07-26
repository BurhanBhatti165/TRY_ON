import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AccountClient from "./AccountClient";

export const metadata = {
  title: "Account — TryON",
  description: "Manage your TryON account.",
};

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded, created_at")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <AccountClient
      userId={user.id}
      email={user.email ?? ""}
      onboarded={Boolean(profile?.onboarded)}
      createdAt={user.created_at}
    />
  );
}
