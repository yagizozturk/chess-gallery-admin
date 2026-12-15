import "server-only";

import { randomUUID } from "node:crypto";

import type { AdminIdentity } from "@/lib/auth";
import { getFeatures } from "@/lib/features";
import { adminDb, adminDbUntyped } from "@/lib/supabase/admin";
import type { Json } from "@/types/database";
import type { AdminAuditLogRow } from "@/types/proposals";

/** Fallback store until 20261216100000_admin_audit_log.sql is applied: one JSON file per entry. */
export const AUDIT_BUCKET = "admin-audit";

export type AuditEntry = {
  action: string;
  targetType?: string;
  targetId?: string;
  reason?: string | null;
  before?: unknown;
  after?: unknown;
};

function toJson(value: unknown): Json | null {
  return value === undefined ? null : (JSON.parse(JSON.stringify(value)) as Json);
}

let bucketReady = false;

async function ensureBucket(): Promise<void> {
  if (bucketReady) return;
  const storage = adminDb().storage;
  const { data } = await storage.getBucket(AUDIT_BUCKET);
  if (!data) {
    const { error } = await storage.createBucket(AUDIT_BUCKET, { public: false });
    if (error && !/already exists/i.test(error.message)) throw error;
  }
  bucketReady = true;
}

/**
 * Writes an audit entry. Called after the action succeeded; a failure here is reported to the admin
 * (the action itself is not rolled back, there is no transaction across PostgREST requests).
 */
export async function audit(admin: AdminIdentity, entry: AuditEntry): Promise<void> {
  const row = {
    actor_id: admin.id,
    actor_email: admin.email,
    action: entry.action,
    target_type: entry.targetType ?? null,
    target_id: entry.targetId ?? null,
    reason: entry.reason ?? null,
    before: toJson(entry.before),
    after: toJson(entry.after),
  };

  if ((await getFeatures()).auditTable) {
    const { error } = await adminDbUntyped().from("admin_audit_log").insert(row);
    if (error) throw error;
    return;
  }

  await ensureBucket();
  const createdAt = new Date().toISOString();
  const id = randomUUID();
  const path = `${createdAt.slice(0, 7)}/${createdAt.replace(/[:.]/g, "-")}_${id}.json`;
  const body = JSON.stringify({ id, ...row, created_at: createdAt } satisfies AdminAuditLogRow);
  const { error } = await adminDb().storage.from(AUDIT_BUCKET).upload(path, body, { contentType: "application/json" });
  if (error) throw error;
}

export type AuditQuery = { page: number; pageSize: number; action?: string; targetType?: string; targetId?: string; actor?: string };
export type AuditPage = { rows: AdminAuditLogRow[]; total: number; source: "table" | "storage" };

export async function listAudit(q: AuditQuery): Promise<AuditPage> {
  if ((await getFeatures()).auditTable) {
    let query = adminDbUntyped()
      .from("admin_audit_log")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(q.page * q.pageSize, q.page * q.pageSize + q.pageSize - 1);
    if (q.action) query = query.ilike("action", `${q.action}%`);
    if (q.targetType) query = query.eq("target_type", q.targetType);
    if (q.targetId) query = query.eq("target_id", q.targetId);
    if (q.actor) query = query.ilike("actor_email", `%${q.actor}%`);
    const { data, error, count } = await query;
    if (error) throw error;
    return { rows: (data ?? []) as AdminAuditLogRow[], total: count ?? 0, source: "table" };
  }
  return listAuditFromStorage(q);
}

/** Storage fallback: reads every entry (admin traffic is small), newest first, then filters and pages. */
async function listAuditFromStorage(q: AuditQuery): Promise<AuditPage> {
  const storage = adminDb().storage.from(AUDIT_BUCKET);
  const { data: months, error } = await storage.list("", { limit: 1000, sortBy: { column: "name", order: "desc" } });
  if (error) {
    if (/not found/i.test(error.message)) return { rows: [], total: 0, source: "storage" };
    throw error;
  }
  const paths: string[] = [];
  for (const month of months ?? []) {
    if (month.id !== null) continue;
    const { data: files, error: listError } = await storage.list(month.name, {
      limit: 10000,
      sortBy: { column: "name", order: "desc" },
    });
    if (listError) throw listError;
    for (const file of files ?? []) paths.push(`${month.name}/${file.name}`);
  }
  paths.sort((a, b) => b.localeCompare(a));

  const needsFilter = Boolean(q.action || q.targetType || q.targetId || q.actor);
  const candidates = needsFilter ? paths.slice(0, 2000) : paths.slice(q.page * q.pageSize, (q.page + 1) * q.pageSize);
  const rows = (
    await Promise.all(
      candidates.map(async (path) => {
        const { data } = await storage.download(path);
        if (!data) return null;
        try {
          return JSON.parse(await data.text()) as AdminAuditLogRow;
        } catch {
          return null;
        }
      }),
    )
  ).filter((row): row is AdminAuditLogRow => row !== null);

  if (!needsFilter) return { rows, total: paths.length, source: "storage" };
  const filtered = rows.filter(
    (r) =>
      (!q.action || r.action.startsWith(q.action)) &&
      (!q.targetType || r.target_type === q.targetType) &&
      (!q.targetId || r.target_id === q.targetId) &&
      (!q.actor || (r.actor_email ?? "").toLowerCase().includes(q.actor.toLowerCase())),
  );
  return {
    rows: filtered.slice(q.page * q.pageSize, (q.page + 1) * q.pageSize),
    total: filtered.length,
    source: "storage",
  };
}
