import { Suspense } from "react";
import LoginClient from "./LoginClient";

export const metadata = {
  title: "Sign in — TryON",
  description: "Sign in or create your TryON account.",
};

export default function LoginPage() {
  return (
    <Suspense>
      <LoginClient />
    </Suspense>
  );
}
