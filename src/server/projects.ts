import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";

import { db, type Tx } from "@/db/client";
import { diagramVersions, diagrams, projects } from "@/db/schema";
import { isLayoutDirection } from "@/domain/layoutRequest";
import type { LayoutDirection, PinnedPositions } from "@/domain/layoutRequest";
import { emptyState } from "@/domain/types";
import { emptyTextState, isDiagramKind } from "@/domain/diagramKinds";
import type { DiagramKind, VersionState } from "@/domain/diagramKinds";
import type { DiagramState } from "@/domain/types";
import { copyFlows } from "@/server/flows";
import { createVersion, getLatestState } from "@/server/versions";

export class NotFoundError extends Error {
  constructor() {
    super("찾을 수 없습니다");
    this.name = "NotFoundError";
  }
}

/** 사용자에게 그대로 보여줄 수 있는 입력 검증 실패. */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export type { PinnedPositions };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function assertUuid(id: string): void {
  if (!UUID_RE.test(id)) throw new NotFoundError();
}

const NAME_MAX = 60;

// 깨진 글자(U+FFFD)·제어 문자·줄/문단 구분자는 이름에 못 쓴다.
const BAD_NAME_CHAR = /[\uFFFD\p{Cc}\u2028\u2029]/u;

function cleanName(name: string): string {
  const n = name.trim();
  if (BAD_NAME_CHAR.test(n)) throw new ValidationError("이름에 쓸 수 없는 글자(깨진 글자·제어 문자)가 있어요");
  if (n.length < 1 || n.length > NAME_MAX) throw new ValidationError("이름은 1~60자로 입력해 주세요");
  return n;
}

// 목록에서 서로 구별되도록 같은 사용자의 프로젝트, 같은 프로젝트의 구성도끼리는 이름이 겹치지 않게 한다(대소문자 무시).
const sameName = (col: typeof projects.name | typeof diagrams.name, name: string) => sql`lower(${col}) = lower(${name})`;

const PROJECT_NAME_TAKEN = "같은 이름의 프로젝트가 이미 있어요. 다른 이름을 써 주세요";
const DIAGRAM_NAME_TAKEN = "이 프로젝트에 같은 이름의 다이어그램이 이미 있어요. 다른 이름을 써 주세요";

// DB 가 마지막으로 막는 자리(schema.ts 의 유니크 인덱스). 미리 검사한 뒤 동시에 들어온 요청이 같은 이름을 넣으면 여기서 걸린다.
const PROJECT_NAME_INDEX = "projects_owner_name_uidx";
const DIAGRAM_NAME_INDEX = "diagrams_project_name_uidx";

/** Postgres 유니크 위반(23505)이 그 인덱스에서 났는가. drizzle 은 드라이버 오류를 cause 로 감싼다. */
function isUniqueViolation(e: unknown, index: string): boolean {
  for (let cur = e, depth = 0; cur && typeof cur === "object" && depth < 5; cur = (cur as { cause?: unknown }).cause, depth++) {
    const pg = cur as { code?: unknown; constraint_name?: unknown };
    if (pg.code === "23505" && pg.constraint_name === index) return true;
  }
  return false;
}

/** fn 이 그 인덱스의 유니크 위반으로 실패하면 미리 검사할 때와 같은 안내로 바꿔 던진다. */
async function mapNameTaken<T>(index: string, message: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    if (isUniqueViolation(e, index)) throw new ValidationError(message);
    throw e;
  }
}

async function assertUniqueProjectName(userId: string, name: string, exceptId?: string): Promise<void> {
  const [row] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.ownerId, userId), sameName(projects.name, name), exceptId ? ne(projects.id, exceptId) : undefined))
    .limit(1);
  if (row) throw new ValidationError(PROJECT_NAME_TAKEN);
}

async function assertUniqueDiagramName(projectId: string, name: string, exceptId?: string): Promise<void> {
  const [row] = await db
    .select({ id: diagrams.id })
    .from(diagrams)
    .where(and(eq(diagrams.projectId, projectId), sameName(diagrams.name, name), exceptId ? ne(diagrams.id, exceptId) : undefined))
    .limit(1);
  if (row) throw new ValidationError(DIAGRAM_NAME_TAKEN);
}

/** 글자(자소 묶음) 경계에서 잘라 UTF-16 길이 max 이하로 만든다. 이모지·결합 문자를 반으로 쪼개지 않는다. */
function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  let out = "";
  for (const { segment } of new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(text)) {
    if (out.length + segment.length > max) break;
    out += segment;
  }
  return out;
}

/** ‘이름 사본’, ‘이름 사본 2’ … 중 프로젝트 안에서 비어 있는 첫 이름. 60자를 넘으면 원래 이름 쪽을 줄인다. */
export function copyName(base: string, taken: readonly string[]): string {
  const used = new Set(taken.map((t) => t.toLowerCase()));
  for (let i = 1; ; i++) {
    const suffix = i === 1 ? " 사본" : ` 사본 ${i}`;
    const name = `${clip(base, NAME_MAX - suffix.length).trimEnd()}${suffix}`;
    if (!used.has(name.toLowerCase())) return name;
  }
}

export async function assertOwnedProject(userId: string, projectId: string): Promise<void> {
  assertUuid(projectId);
  const [row] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.ownerId, userId)));
  if (!row) throw new NotFoundError();
}

/** 소유자 검사를 거쳐 구성도 행을 돌려준다. 남의 것·없는 것·잘못된 id 모두 NotFoundError. */
export async function getOwnedDiagram(userId: string, diagramId: string) {
  assertUuid(diagramId);
  const [row] = await db
    .select({
      id: diagrams.id,
      name: diagrams.name,
      projectId: diagrams.projectId,
      projectName: projects.name,
      pinnedPositions: diagrams.pinnedPositions,
      layoutDirection: diagrams.layoutDirection,
      kind: diagrams.kind,
    })
    .from(diagrams)
    .innerJoin(projects, eq(projects.id, diagrams.projectId))
    .where(and(eq(diagrams.id, diagramId), eq(projects.ownerId, userId)));
  if (!row) throw new NotFoundError();
  return row;
}

export const INFRA_ONLY_MESSAGE = "구성도에서만 쓸 수 있는 기능이에요.";

/** getOwnedDiagram 을 거친 뒤 종류가 infra 가 아니면 ValidationError(INFRA_ONLY_MESSAGE). 인프라 전용 기능은 이것으로 대상을 확인한다. */
export async function getOwnedInfraDiagram(userId: string, diagramId: string) {
  const row = await getOwnedDiagram(userId, diagramId);
  if (row.kind !== "infra") throw new ValidationError(INFRA_ONLY_MESSAGE);
  return row;
}

export async function listProjects(userId: string) {
  const ps = await db
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(eq(projects.ownerId, userId))
    .orderBy(asc(projects.createdAt), asc(projects.id));
  if (ps.length === 0) return [];
  const ds = await db
    .select({ id: diagrams.id, name: diagrams.name, projectId: diagrams.projectId, kind: diagrams.kind })
    .from(diagrams)
    .innerJoin(projects, eq(projects.id, diagrams.projectId))
    .where(eq(projects.ownerId, userId))
    .orderBy(asc(diagrams.createdAt), asc(diagrams.id));
  return ps.map((p) => ({
    id: p.id,
    name: p.name,
    diagrams: ds.filter((d) => d.projectId === p.id).map((d) => ({ id: d.id, name: d.name, kind: d.kind })),
  }));
}

// 구성도의 가장 큰 버전 번호. 버전이 하나도 없으면 0. 단독 select 에서는 drizzle 이 열 이름을 한정하지 않아 diagrams 를 직접 적는다.
const latestNumber = sql<number>`coalesce((select max(${diagramVersions.number}) from ${diagramVersions} where ${diagramVersions.diagramId} = "diagrams"."id"), 0)::int`;

/** listProjects 와 같지만 구성도마다 최신 버전 번호를 붙인다(쿼리 두 번, 구성도 수와 무관). */
export async function listProjectsWithVersions(userId: string) {
  const ps = await db
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(eq(projects.ownerId, userId))
    .orderBy(asc(projects.createdAt), asc(projects.id));
  if (ps.length === 0) return [];
  const ds = await db
    .select({ id: diagrams.id, name: diagrams.name, projectId: diagrams.projectId, kind: diagrams.kind, version: latestNumber })
    .from(diagrams)
    .innerJoin(projects, eq(projects.id, diagrams.projectId))
    .where(eq(projects.ownerId, userId))
    .orderBy(asc(diagrams.createdAt), asc(diagrams.id));
  return ps.map((p) => ({
    id: p.id,
    name: p.name,
    diagrams: ds.filter((d) => d.projectId === p.id).map((d) => ({ id: d.id, name: d.name, kind: d.kind, version: d.version })),
  }));
}

/** 한 프로젝트의 구성도 목록(최신 버전 번호 포함). 남의 프로젝트면 NotFoundError. */
export async function listDiagramsWithVersions(userId: string, projectId: string) {
  await assertOwnedProject(userId, projectId);
  const ds = await db
    .select({ id: diagrams.id, name: diagrams.name, kind: diagrams.kind, version: latestNumber })
    .from(diagrams)
    .where(eq(diagrams.projectId, projectId))
    .orderBy(asc(diagrams.createdAt), asc(diagrams.id));
  return ds;
}

/**
 * 가장 최근에 손댄 구성도(마지막 버전 또는 이름 바꾼 시각 기준). 홈에서 이어서 작업할 곳으로 보낸다.
 * 구성도가 하나도 없으면 null.
 */
export async function lastActiveDiagram(userId: string): Promise<{ id: string; projectId: string } | null> {
  const touched = sql`greatest(${diagrams.updatedAt}, (select max(${diagramVersions.createdAt}) from ${diagramVersions} where ${diagramVersions.diagramId} = ${diagrams.id}))`;
  const [row] = await db
    .select({ id: diagrams.id, projectId: diagrams.projectId })
    .from(diagrams)
    .innerJoin(projects, eq(projects.id, diagrams.projectId))
    .where(eq(projects.ownerId, userId))
    .orderBy(desc(touched), desc(diagrams.createdAt), desc(diagrams.id))
    .limit(1);
  return row ?? null;
}

export async function createProject(userId: string, name: string): Promise<{ id: string; name: string }> {
  const clean = cleanName(name);
  await assertUniqueProjectName(userId, clean);
  const [row] = await mapNameTaken(PROJECT_NAME_INDEX, PROJECT_NAME_TAKEN, () =>
    db.insert(projects).values({ ownerId: userId, name: clean }).returning({ id: projects.id, name: projects.name }),
  );
  return row;
}

/**
 * 프로젝트와 첫 구성도를 함께 만든다. 구성도를 못 만들면 방금 만든 프로젝트를 지워
 * 빈 프로젝트가 남거나, 다시 시도할 때 같은 이름에 막히지 않게 한다.
 */
export async function createProjectWithDiagram(
  userId: string,
  name: string,
  diagramName: string,
): Promise<{ id: string; diagramId: string }> {
  const p = await createProject(userId, name);
  try {
    const d = await createDiagram(userId, p.id, diagramName);
    return { id: p.id, diagramId: d.id };
  } catch (e) {
    try {
      await db.delete(projects).where(eq(projects.id, p.id));
    } catch (cleanup) {
      // 정리 실패가 원래 원인을 가리지 않게 남기기만 하고, 원래 오류를 던진다.
      console.error("빈 프로젝트를 지우지 못했습니다", p.id, cleanup);
    }
    throw e;
  }
}

/** 이름이 같은(대소문자 무시) 내 프로젝트. 없으면 null. */
export async function findProjectByName(userId: string, name: string): Promise<{ id: string } | null> {
  const [row] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.ownerId, userId), sameName(projects.name, name.trim())))
    .limit(1);
  return row ?? null;
}

export async function renameProject(userId: string, projectId: string, name: string): Promise<void> {
  const clean = cleanName(name);
  await assertOwnedProject(userId, projectId);
  await assertUniqueProjectName(userId, clean, projectId);
  await mapNameTaken(PROJECT_NAME_INDEX, PROJECT_NAME_TAKEN, () =>
    db.update(projects).set({ name: clean, updatedAt: sql`now()` }).where(eq(projects.id, projectId)),
  );
}

export async function deleteProject(userId: string, projectId: string): Promise<void> {
  await assertOwnedProject(userId, projectId);
  await db.delete(projects).where(eq(projects.id, projectId));
}

function assertKind(kind: unknown): asserts kind is DiagramKind {
  if (!isDiagramKind(kind)) throw new ValidationError("다이어그램 종류가 올바르지 않습니다");
}

/** 종류의 첫 버전 상태. 인프라는 빈 구성도, 나머지는 빈 글. */
const firstState = (kind: DiagramKind): VersionState => (kind === "infra" ? emptyState() : emptyTextState());

export async function createDiagram(userId: string, projectId: string, name: string, kind: DiagramKind = "infra"): Promise<{ id: string }> {
  assertKind(kind);
  const clean = cleanName(name);
  await assertOwnedProject(userId, projectId);
  await assertUniqueDiagramName(projectId, clean);
  const [row] = await mapNameTaken(DIAGRAM_NAME_INDEX, DIAGRAM_NAME_TAKEN, () =>
    db.insert(diagrams).values({ projectId, name: clean, kind }).returning({ id: diagrams.id }),
  );
  await createVersion(row.id, firstState(kind), { source: "import" });
  return { id: row.id };
}

export async function renameDiagram(userId: string, diagramId: string, name: string): Promise<void> {
  const clean = cleanName(name);
  const d = await getOwnedDiagram(userId, diagramId);
  await assertUniqueDiagramName(d.projectId, clean, diagramId);
  await mapNameTaken(DIAGRAM_NAME_INDEX, DIAGRAM_NAME_TAKEN, () =>
    db.update(diagrams).set({ name: clean, updatedAt: sql`now()` }).where(eq(diagrams.id, diagramId)),
  );
}

/** 프로젝트의 첫 구성도(목록 순서와 같다). 없으면 null. */
export async function firstDiagramId(userId: string, projectId: string): Promise<string | null> {
  await assertOwnedProject(userId, projectId);
  const [row] = await db
    .select({ id: diagrams.id })
    .from(diagrams)
    .where(eq(diagrams.projectId, projectId))
    .orderBy(asc(diagrams.createdAt), asc(diagrams.id))
    .limit(1);
  return row?.id ?? null;
}

export async function deleteDiagram(userId: string, diagramId: string): Promise<void> {
  await getOwnedDiagram(userId, diagramId);
  await db.delete(diagrams).where(eq(diagrams.id, diagramId));
}

const COPY_ATTEMPTS = 5;

/**
 * 비어 있는 사본 이름으로 구성도 행을 넣는다. 동시에 같은 사본 이름을 먼저 넣은 요청이 있으면
 * 형제 이름을 다시 읽어 다음 번호로 몇 번 더 시도한다. keepBase 면 base 가 비어 있을 때 base 를 그대로 쓴다.
 */
export async function insertCopy(
  projectId: string,
  base: string,
  keepBase = false,
  layoutDirection: LayoutDirection = "down",
  kind: DiagramKind = "infra",
  tx?: Tx,
): Promise<{ id: string; name: string }> {
  const q = tx ?? db;
  const lost: string[] = [];
  for (let attempt = 1; ; attempt++) {
    const siblings = await q.select({ name: diagrams.name }).from(diagrams).where(eq(diagrams.projectId, projectId));
    const taken = [...siblings.map((x) => x.name), ...lost];
    const free = keepBase && !taken.some((t) => t.toLowerCase() === base.toLowerCase());
    const name = free ? base : copyName(base, taken);
    try {
      const insert = (c: Tx | typeof db) =>
        c.insert(diagrams).values({ projectId, name, layoutDirection, kind }).returning({ id: diagrams.id, name: diagrams.name });
      // 트랜잭션 안에서는 유니크 위반이 트랜잭션 전체를 망가뜨리므로 세이브포인트로 감싼다.
      const [row] = await (tx ? tx.transaction((t) => insert(t)) : insert(db));
      return row;
    } catch (e) {
      if (!isUniqueViolation(e, DIAGRAM_NAME_INDEX)) throw e;
      if (attempt >= COPY_ATTEMPTS) throw new ValidationError(DIAGRAM_NAME_TAKEN);
      // 형제 목록을 다시 읽어도 Postgres lower() 와 JS toLowerCase() 가 다르게 접는 이름이면 같은 이름을 또 고를 수 있다.
      lost.push(name);
    }
  }
}

/** 빈 구성도를 만든다. 이름이 겹치면 copyName 규칙(‘이름 사본’, ‘이름 사본 2’ …)으로 비어 있는 이름을 쓴다. */
export async function createDiagramWithFreeName(
  userId: string,
  projectId: string,
  name: string,
  kind: DiagramKind = "infra",
): Promise<{ id: string; name: string }> {
  assertKind(kind);
  const clean = cleanName(name);
  await assertOwnedProject(userId, projectId);
  const row = await insertCopy(projectId, clean, true, "down", kind);
  await createVersion(row.id, firstState(kind), { source: "import" });
  return row;
}

export async function duplicateDiagram(userId: string, diagramId: string): Promise<{ id: string; name: string }> {
  const src = await getOwnedDiagram(userId, diagramId);
  const latest = await getLatestState(diagramId);
  const state: VersionState = latest?.state ?? firstState(src.kind);
  const row = await insertCopy(src.projectId, src.name, false, src.layoutDirection, src.kind);
  await createVersion(row.id, state, { source: "import" });
  // 흐름은 인프라 구성도에만 있다.
  if (src.kind === "infra") await copyFlows(diagramId, row.id);
  return row;
}

export async function getDiagram(userId: string, diagramId: string) {
  const d = await getOwnedDiagram(userId, diagramId);
  const latest: { number: number; state: VersionState } = (await getLatestState(diagramId)) ?? { number: 0, state: firstState(d.kind) };
  return { ...d, latest };
}

const PIN_KEY_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const coord = z.number().refine((v) => Number.isFinite(v) && Math.abs(v) <= 1_000_000);
const pinnedSchema = z
  .record(z.string().regex(PIN_KEY_RE), z.object({ x: coord, y: coord }).strict())
  .refine((o) => Object.keys(o).length <= 2000);

function parsePinned(positions: unknown): PinnedPositions {
  const fail = () => new ValidationError("위치 정보가 올바르지 않습니다");
  if (typeof positions !== "object" || positions === null || Array.isArray(positions)) throw fail();
  const proto = Object.getPrototypeOf(positions);
  if (proto !== Object.prototype && proto !== null) throw fail();
  // zod 는 __proto__ 키를 프로토타입에 대입해 조용히 버리므로, 원본 키를 먼저 직접 검사한다.
  if (!Object.keys(positions).every((k) => PIN_KEY_RE.test(k))) throw fail();
  const r = pinnedSchema.safeParse(positions);
  if (!r.success) throw fail();
  return r.data;
}

export async function savePinnedPositions(
  userId: string,
  diagramId: string,
  positions: PinnedPositions,
): Promise<void> {
  await getOwnedInfraDiagram(userId, diagramId);
  const clean = parsePinned(positions);
  // 노드를 옮긴 것도 최근 작업으로 친다(lastActiveDiagram).
  await db.update(diagrams).set({ pinnedPositions: clean, updatedAt: sql`now()` }).where(eq(diagrams.id, diagramId));
}

/** 구성도의 배치 방향을 바꾼다. 방향 값이 아니면 ValidationError, 남의 구성도면 NotFoundError. */
export async function setLayoutDirection(userId: string, diagramId: string, direction: unknown): Promise<void> {
  await getOwnedInfraDiagram(userId, diagramId);
  if (!isLayoutDirection(direction)) throw new ValidationError("배치 방향이 올바르지 않습니다");
  // 고정 위치 저장과 같이 최근 작업으로 친다(lastActiveDiagram).
  await db.update(diagrams).set({ layoutDirection: direction, updatedAt: sql`now()` }).where(eq(diagrams.id, diagramId));
}

export async function clearPinnedPositions(userId: string, diagramId: string): Promise<void> {
  await savePinnedPositions(userId, diagramId, {});
}
