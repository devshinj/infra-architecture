import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import type { LinkMethod, NetGrade } from "@/domain/network";
import type { AnyExplanation, ExplainTargetKind } from "@/domain/explain";
import type { Flow } from "@/domain/flows";
import type { LayoutDirection, LayoutRequest } from "@/domain/layoutRequest";
import type { GuideEnv, GuideStageId } from "@/domain/guides/types";
import type { DiagramKind, VersionState } from "@/domain/diagramKinds";
import type { ShareSnapshot } from "@/domain/share";
import type { MessageMeta } from "@/server/chat/events";
import type { RejectReason, TurnKind, TurnRoute, TurnStatus } from "@/server/chat/turnLog";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  /** 관리자가 초대한 계정은 비밀번호를 정하기 전까지 null 이다(로그인 불가). */
  passwordHash: text("password_hash"),
  /** 비밀번호를 재설정할 때마다 1 오른다. 로그인 토큰의 번호와 다르면 그 로그인은 끊긴다(src/auth.ts). */
  sessionVersion: integer("session_version").notNull().default(0),
  isAdmin: boolean("is_admin").notNull().default(false),
  /** 멈춘 계정은 로그인하지 못한다. 멈춘 시각이 들어간다. */
  suspendedAt: timestamp("suspended_at", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: createdAt(),
});

/**
 * 로그인 실패·재설정 요청 기록(횟수 제한, src/server/auth/rateLimit.ts). key 는 "login:user:jae"·"login:ip:1.2.3.4"·"reset:email:a@b.co".
 * 계정과 묶지 않는다(없는 아이디·주소도 센다). 하루 지난 줄은 기록할 때 지운다.
 */
export const authAttempts = pgTable(
  "auth_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("auth_attempts_key_at_idx").on(t.key, t.at), index("auth_attempts_at_idx").on(t.at)],
);

// Nexus 연동 자리. 지금은 쓰지 않는다.
export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
  },
  (t) => [unique().on(t.provider, t.providerAccountId)],
);

/** 비밀번호 링크의 쓰임: 재설정(reset) 또는 관리자 초대(invite). */
export type PasswordLinkPurpose = "reset" | "invite";

export const passwordResetTokens = pgTable("password_reset_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  purpose: text("purpose").$type<PasswordLinkPurpose>().notNull().default("reset"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
});

/** 이메일 바꾸기 확인 링크. 새 주소로 보낸 링크를 누르면 users.email 이 newEmail 로 바뀐다. */
export const emailChangeTokens = pgTable("email_change_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  newEmail: text("new_email").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
});

export type AdminActionKind =
  | "grant_admin"
  | "revoke_admin"
  | "suspend"
  | "unsuspend"
  | "unlock"
  | "send_reset"
  | "send_invite"
  | "create_account"
  | "delete_invited";

/** 관리 기록. 계정이 지워져도 남도록 이름을 따로 적고, id 는 지워지면 비운다. */
export const adminActions = pgTable(
  "admin_actions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    adminId: uuid("admin_id").references(() => users.id, { onDelete: "set null" }),
    adminName: text("admin_name").notNull(),
    targetId: uuid("target_id").references(() => users.id, { onDelete: "set null" }),
    targetName: text("target_name").notNull(),
    action: text("action").$type<AdminActionKind>().notNull(),
    detail: jsonb("detail").$type<Record<string, unknown>>(),
  },
  (t) => [index("admin_actions_at_idx").on(t.at.desc())],
);

// 이름은 앞뒤 공백을 지운 채로 저장된다(server/projects.ts cleanName). 그래서 lower(name) 만으로
// 앱의 비교(대소문자 무시)와 같은 기준이 된다. 같은 사용자의 프로젝트, 같은 프로젝트의 구성도끼리 겹치지 않는다.
export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("projects_owner_name_uidx").on(t.ownerId, sql`lower(${t.name})`)],
);

export const diagrams = pgTable(
  "diagrams",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    pinnedPositions: jsonb("pinned_positions")
      .$type<Record<string, { x: number; y: number }>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    // 흐름 자동 제안을 한 번만 하기 위한 표식. 제안한 시각이 들어간다.
    flowsSuggestedAt: timestamp("flows_suggested_at", { withTimezone: true }),
    // 자동 정렬이 쓰는 배치 방향. 위→아래(down)가 기본이다.
    // 다이어그램 종류. 만들 때 정하고 바꾸지 않는다. 기존 것은 모두 infra.
    kind: text("kind").$type<DiagramKind>().notNull().default("infra"),
    layoutDirection: text("layout_direction").$type<LayoutDirection>().notNull().default("down"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("diagrams_project_name_uidx").on(t.projectId, sql`lower(${t.name})`)],
);

export type MessageRole = "user" | "assistant" | "system";

export type ChatSessionKind = "diagram" | "node";

// 대화 세션(§6.8). kind 가 node 면 노드에 대해 물어보는 질문 세션, diagram 이면 구성도를 바꾸는 대화를 따로 이어 가는 세션이다.
// 세션이 없는 구성도 대화(기본 대화)는 session_id null 로 쌓인다.
export const chatSessions = pgTable(
  "chat_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    diagramId: uuid("diagram_id").notNull().references(() => diagrams.id, { onDelete: "cascade" }),
    kind: text("kind").$type<ChatSessionKind>().notNull().default("node"),
    // 질문 세션만 노드가 있다(구성도 대화 세션은 둘 다 null).
    nodeId: text("node_id"),
    // 만들 때의 노드 이름 스냅숏. 노드가 지워지거나 이름이 바뀌어도 목록에서 알아볼 수 있게.
    nodeLabel: text("node_label"),
    title: text("title").notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("chat_sessions_diagram_updated_idx").on(t.diagramId, t.updatedAt),
    check(
      "chat_sessions_kind_node_check",
      sql`(${t.kind} = 'node' AND ${t.nodeId} IS NOT NULL AND ${t.nodeLabel} IS NOT NULL) OR (${t.kind} = 'diagram' AND ${t.nodeId} IS NULL AND ${t.nodeLabel} IS NULL)`,
    ),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    diagramId: uuid("diagram_id").notNull().references(() => diagrams.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id").references(() => chatSessions.id, { onDelete: "cascade" }),
    role: text("role").$type<MessageRole>().notNull(),
    content: text("content").notNull(),
    meta: jsonb("meta").$type<MessageMeta>().notNull().default(sql`'{}'::jsonb`),
    createdAt: createdAt(),
  },
  (t) => [
    index("messages_diagram_created_idx").on(t.diagramId, t.createdAt),
    index("messages_session_created_idx").on(t.sessionId, t.createdAt),
  ],
);

export type VersionSource = "import" | "restore" | "ai" | "form" | "mcp";
export type VersionStatus = "complete" | "aborted";

export const diagramVersions = pgTable(
  "diagram_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    diagramId: uuid("diagram_id").notNull().references(() => diagrams.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    state: jsonb("state").$type<VersionState>().notNull(),
    source: text("source").$type<VersionSource>().notNull(),
    status: text("status").$type<VersionStatus>().notNull().default("complete"),
    restoredFrom: integer("restored_from"),
    messageId: uuid("message_id").references(() => messages.id, { onDelete: "set null" }),
    // MCP로 만든 버전이면 "mcp". 되돌리기처럼 source 가 다른 버전에도 붙는다.
    via: text("via").$type<"mcp">(),
    summary: text("summary"),
    createdAt: createdAt(),
  },
  (t) => [unique().on(t.diagramId, t.number)],
);

// MCP 연결용 키. 원문은 저장하지 않고 SHA-256 해시만 둔다.
export const mcpKeys = pgTable("mcp_keys", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  prefix: text("prefix").notNull(),
  hash: text("hash").notNull().unique(),
  createdAt: createdAt(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
});

export type GlossarySource = "seed" | "ai";

// 사용자별 용어 사전. key 는 정규화된 키이고 aliases 도 정규화 키들이다.
export const glossaryTerms = pgTable(
  "glossary_terms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    term: text("term").notNull(),
    fullName: text("full_name").notNull(),
    category: text("category").notNull(),
    definition: text("definition").notNull(),
    why: text("why").notNull(),
    compare: text("compare").notNull(),
    aliases: jsonb("aliases").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    reviewed: boolean("reviewed").notNull().default(false),
    source: text("source").$type<GlossarySource>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.userId, t.key)],
);

export type ExplanationTargetKind = ExplainTargetKind;

// 노드·엣지·영역 설명 캐시. signature 가 바뀌면 다시 만든다. data 형태는 설명 도메인 타입이 정한다.
export const explanations = pgTable(
  "explanations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    diagramId: uuid("diagram_id").notNull().references(() => diagrams.id, { onDelete: "cascade" }),
    targetKind: text("target_kind").$type<ExplanationTargetKind>().notNull(),
    targetId: text("target_id").notNull(),
    signature: text("signature").notNull(),
    data: jsonb("data").$type<AnyExplanation>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.diagramId, t.targetKind, t.targetId)],
);

export type FlowSource = "ai" | "user";

// 구성도의 흐름. 버전과 따로 저장해 되돌려도 남는다. key 는 흐름 id, data 는 흐름 도메인 타입이다.
// 끊김(problems)은 저장하지 않고 불러올 때마다 최신 상태로 계산한다.
export const flows = pgTable(
  "flows",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    diagramId: uuid("diagram_id").notNull().references(() => diagrams.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    data: jsonb("data").$type<Flow>().notNull(),
    source: text("source").$type<FlowSource>().notNull(),
    reviewed: boolean("reviewed").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.diagramId, t.key)],
);

export type NetworkTypeSource = "seed" | "user";

// 계정 공통 망 종류. seed 는 기본 제공(고치면 edited, 숨길 수 있음), user 는 직접 만든 것이다.
export const networkTypes = pgTable(
  "network_types",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    name: text("name").notNull(),
    aliases: jsonb("aliases").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    description: text("description").notNull().default(""),
    grade: text("grade").$type<NetGrade>().notNull(),
    // 망분리 대상(바깥 망과 떼어 놓는 망). 참인 내부 망만 외부 망과 "망연계"가 기본이다.
    separated: boolean("separated").notNull().default(false),
    source: text("source").$type<NetworkTypeSource>().notNull(),
    edited: boolean("edited").notNull().default(false),
    hidden: boolean("hidden").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.userId, t.key)],
);

// 계정 공통 망 종류 짝 규칙. typeA < typeB 로 정렬해 저장한다.
export const networkRules = pgTable(
  "network_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    typeA: text("type_a").notNull(),
    typeB: text("type_b").notNull(),
    method: text("method").$type<LinkMethod>().notNull(),
    note: text("note").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.userId, t.typeA, t.typeB)],
);

export type GuideRunStatus = "active" | "done" | "quit";

/**
 * 가이드가 만든 버전 하나(환경 확정 버전 또는 단계 버전)와 그 버전을 만든 직후의 진행 상태.
 * 단계 수는 stepVersions.length. 되돌리기·다시 하기 때 이것으로 단계를 맞춘다. 한 번 넣으면 지우지 않는다.
 */
export interface GuideMark {
  version: number;
  /** 글 단계(환경 없음)에서 만든 버전이면 null. */
  env: GuideEnv | null;
  /** 그 갈래의 환경 확정 버전. 학습 시작 전에 env 를 넣어 만든 run 은 null 일 수 있다. */
  envVersion: number | null;
  stepVersions: number[];
}

// 구성도 하나의 학습 진행 상태. 구성도마다 하나만 두고, 그만두거나 끝나도 남긴다.
export const guideRuns = pgTable("guide_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  diagramId: uuid("diagram_id").notNull().unique().references(() => diagrams.id, { onDelete: "cascade" }),
  guideId: text("guide_id").notNull(),
  env: text("env").$type<GuideEnv>(),
  // 학습 단계(infra 는 지금까지의 구성도 단계). 옛 행은 기본값 infra 로 읽힌다.
  stage: text("stage").$type<GuideStageId>().notNull().default("infra"),
  step: integer("step").notNull().default(0),
  stepVersions: jsonb("step_versions").$type<number[]>().notNull().default(sql`'[]'::jsonb`),
  envVersion: integer("env_version"),
  // 가이드가 만든 버전마다 그때 진행 상태(되돌리기·다시 하기 때 그 버전의 단계로 맞춘다). 지우지 않는다.
  marks: jsonb("marks").$type<GuideMark[]>().notNull().default(sql`'[]'::jsonb`),
  status: text("status").$type<GuideRunStatus>().notNull().default("active"),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * 대화·질문 차례마다 한 줄. 사용자 글·AI 답 글·노드 이름은 넣지 않는다. 90일이 지나면 지운다(src/server/turnLogs.ts).
 * 구성도를 지워도 기록은 남기고(set null), 계정을 지우면 함께 지운다.
 */
export const turnLogs = pgTable(
  "turn_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    createdAt: createdAt(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    diagramId: uuid("diagram_id").references(() => diagrams.id, { onDelete: "set null" }),
    rejectReason: text("reject_reason").$type<RejectReason>(),
    kind: text("kind").$type<TurnKind>().notNull(),
    route: text("route").$type<TurnRoute>().notNull(),
    status: text("status").$type<TurnStatus>().notNull(),
    intent: text("intent"),
    clefIntent: text("clef_intent"),
    clefConfidence: real("clef_confidence"),
    clefWhy: text("clef_why"),
    classifyMs: integer("classify_ms"),
    modelMs: integer("model_ms"),
    checkMs: integer("check_ms"),
    saveMs: integer("save_ms"),
    totalMs: integer("total_ms").notNull(),
    applied: integer("applied"),
    changed: integer("changed"),
    skipped: integer("skipped"),
    flowsSaved: integer("flows_saved"),
    continuations: integer("continuations"),
    retried: boolean("retried"),
    plainLines: integer("plain_lines"),
    skipCounts: jsonb("skip_counts").$type<Record<string, number>>(),
    exposedJudged: integer("exposed_judged"),
    exposedFailed: integer("exposed_failed"),
    exposedPending: integer("exposed_pending"),
    version: integer("version"),
    nodes: integer("nodes"),
    edges: integer("edges"),
    error: text("error"),
    // 정렬 요청(layout 경로)에서만 채우는, 글에서 읽은 배치 요청.
    layoutRequest: text("layout_request").$type<LayoutRequest>(),
  },
  (t) => [
    index("turn_logs_created_at_idx").on(t.createdAt),
    index("turn_logs_user_created_idx").on(t.userId, t.createdAt),
  ],
);

// 구성도 공유 링크. 만든 순간의 구성도를 snapshot 에 통째로 담아 두고, 받는 쪽은 원본을 읽지 않는다.
// token 은 32바이트 무작위 base64url(43자) 원문이다.
export const shareLinks = pgTable(
  "share_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    token: text("token").notNull().unique(),
    diagramId: uuid("diagram_id").notNull().references(() => diagrams.id, { onDelete: "cascade" }),
    createdBy: uuid("created_by").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    receivedCount: integer("received_count").notNull().default(0),
    snapshot: jsonb("snapshot").$type<ShareSnapshot>().notNull(),
  },
  (t) => [index("share_links_diagram_idx").on(t.diagramId)],
);
