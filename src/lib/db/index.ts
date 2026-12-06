import { neon, neonConfig } from "@neondatabase/serverless";
import { drizzle, NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let _db: NeonHttpDatabase<typeof schema> | null = null;

// 로컬 개발·검증 전용: `node scripts/dev-db.mjs` 가 띄우는 임시 Postgres(PGlite)로 쿼리를 보낸다.
// 운영 빌드에서는 무시된다.
if (process.env.NODE_ENV !== "production" && process.env.NEON_LOCAL_PROXY_URL) {
  neonConfig.fetchEndpoint = process.env.NEON_LOCAL_PROXY_URL;
}

function getDb() {
  if (!_db) {
    const sql = neon(process.env.DATABASE_URL!);
    _db = drizzle(sql, { schema });
  }
  return _db;
}

// Proxy that lazily initializes the DB connection
export const db = new Proxy({} as NeonHttpDatabase<typeof schema>, {
  get(_, prop) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (getDb() as any)[prop];
  },
});
