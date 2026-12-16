/**
 * 첫 관리자를 만든다: `npm run admin:grant -- <아이디>`. 그 아이디를 관리자로 올리고, 멈춰 있으면 풀기도 한다.
 * 화면 밖에서 DB 에 직접 쓰는 운영자의 도구라 관리 기록에는 "명령" 으로 남는다.
 * 환경변수는 process.env 에서만 읽는다(DATABASE_URL). 운영에서는 컨테이너 안에서 환경이 이미 들어 있는 채로 부른다.
 */
async function main(): Promise<number> {
  const username = process.argv[2];
  if (!username) {
    console.error("사용법: npm run admin:grant -- <아이디>");
    return 2;
  }
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL 이 설정되지 않았습니다");
    return 1;
  }
  const { db } = await import("../src/db/client");
  const { grantAdminByUsername } = await import("../src/server/admin/users");
  try {
    const { unsuspended } = await grantAdminByUsername(username);
    console.log(`${username.trim().toLowerCase()} 를 관리자로 올렸어요${unsuspended ? " (멈춤도 풀었어요)" : ""}`);
    return 0;
  } catch (err) {
    console.error(err instanceof Error && err.name === "NotFoundError" ? "그 아이디의 계정이 없어요" : `실패: ${err instanceof Error ? err.message : err}`);
    return 1;
  } finally {
    await db.$client.end();
  }
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error("admin-grant failed", err instanceof Error ? err.message : err);
    process.exit(1);
  });
