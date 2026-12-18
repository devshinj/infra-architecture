
import { redirectToLogin } from "@/server/auth/loginRedirect";
import { auth } from "@/auth";
import { getAccount } from "@/server/auth/account";
import { AccountPage } from "@/ui/account/AccountPage";

const NOTICES: Record<string, string> = {
  email: "이메일이 바뀌었어요",
  password: "비밀번호를 바꿨어요. 다른 기기의 로그인은 끊었어요",
};

export default async function Account({ searchParams }: { searchParams: Promise<{ notice?: string | string[] }> }) {
  const session = await auth();
  if (!session?.user?.id) return redirectToLogin();
  const account = await getAccount(session.user.id);
  if (!account) return redirectToLogin();
  const { notice } = await searchParams;
  return <AccountPage {...account} notice={typeof notice === "string" && Object.hasOwn(NOTICES, notice) ? NOTICES[notice] : undefined} />;
}
