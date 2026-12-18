import { notFound } from "next/navigation";

import { redirectToLogin } from "@/server/auth/loginRedirect";
import { auth } from "@/auth";
import { listAdminActions, listUsers, requireAdmin } from "@/server/admin/users";
import { NotFoundError } from "@/server/projects";
import { AdminPage } from "@/ui/admin/AdminPage";

export default async function Admin() {
  const session = await auth();
  if (!session?.user?.id) return redirectToLogin();
  const uid = session.user.id;
  try {
    await requireAdmin(uid);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }
  const [{ rows, total }, actions] = await Promise.all([listUsers(), listAdminActions()]);
  return (
    <AdminPage
      selfId={uid}
      initialTotal={total}
      initialUsers={rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString(), lastLoginAt: r.lastLoginAt ? r.lastLoginAt.toISOString() : null }))}
      initialActions={actions.map((a) => ({ ...a, at: a.at.toISOString() }))}
    />
  );
}
