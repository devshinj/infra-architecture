/**
 * 서버를 켤 때 한 번 돈다. 운영 설정이 위험하면(짧은 AUTH_SECRET, 빠진 APP_URL) 이유를 적고 켜지 않는다.
 * 켜진 뒤에는 90일 지난 차례 기록 지우기 같은 뒷일을 시작한다(테스트에서는 시작하지 않는다).
 * 빌드 중(`next build`)과 Edge(미들웨어)에서는 하지 않는다.
 */
export async function register() {
  // Edge 번들에서 아래 가져오기가 통째로 빠지도록 "nodejs 일 때만" 꼴로 쓴다(early return 은 빠지지 않아 postgres 가 Edge 에 묶인다).
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { checkProductionEnv, startBackgroundJobs } = await import("./instrumentation-node");
    if (process.env.NODE_ENV === "production") checkProductionEnv();
    if (process.env.NODE_ENV !== "test") await startBackgroundJobs();
  }
}
