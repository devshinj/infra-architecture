import { safeNext } from "@/server/auth/next";

import { SignupForm } from "./SignupForm";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  return <SignupForm next={safeNext(next) ?? undefined} />;
}
