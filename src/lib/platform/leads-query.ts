import { desc, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { consultLeads } from "@/lib/db/schema";

export type LeadRow = typeof consultLeads.$inferSelect & { phoneCount: number };

/** 최신순 리드 목록 + 같은 번호 접수 건수(중복 표시용). */
export async function listLeads(limit = 1000): Promise<LeadRow[]> {
  const rows = await db.select().from(consultLeads).orderBy(desc(consultLeads.createdAt)).limit(limit);
  const counts = await db
    .select({ phone: consultLeads.phone, n: sql<number>`count(*)::int` })
    .from(consultLeads)
    .groupBy(consultLeads.phone);
  const byPhone = new Map(counts.map((c) => [c.phone, c.n]));
  return rows.map((r) => ({ ...r, phoneCount: byPhone.get(r.phone) ?? 1 }));
}
