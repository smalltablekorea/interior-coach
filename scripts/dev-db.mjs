#!/usr/bin/env node
// 로컬 개발·검증용 임시 Postgres — Neon 계정 없이 DB가 필요한 화면을 돌려 보기 위한 도구.
//
// PGlite(프로세스 안에서 도는 Postgres)에 SQL 마이그레이션을 적용하고,
// 앱이 쓰는 Neon HTTP 드라이버(@neondatabase/serverless)가 말하는 프로토콜로 응답한다.
// 운영·미리보기 DB에는 전혀 접속하지 않는다. 데이터는 메모리에만 있고 종료하면 사라진다.
//
// 사용
//   node scripts/dev-db.mjs drizzle/0012_platform_consult_leads.sql      # 포트 4455
//   NEON_LOCAL_PROXY_URL=http://localhost:4455/sql \
//   DATABASE_URL=postgres://local:local@localhost/local \
//   npm run dev
//
//   --dir <경로> 를 주면 데이터를 디스크에 남긴다.  --port <번호> 로 포트를 바꾼다.

import fs from "node:fs";
import http from "node:http";
import { PGlite, types } from "@electric-sql/pglite";

const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv.splice(i, 2)[1] : fallback;
};
const port = Number(opt("port", "4455"));
const dir = opt("dir", undefined);
const migrations = argv;

const db = new PGlite(dir);
await db.waitReady;
for (const file of migrations) {
  await db.exec(fs.readFileSync(file, "utf8"));
  console.log(`[dev-db] 적용: ${file}`);
}

// Neon 드라이버는 값을 텍스트 그대로 주고받고 자기 쪽에서 타입을 해석한다.
// PGlite 의 기본 변환을 끄기 위해 알려진 모든 타입에 "그대로 통과" 변환기를 준다.
const identity = Object.fromEntries(Object.values(types).map((oid) => [oid, (v) => v]));

async function run(q) {
  const res = await db.query(q.query, q.params ?? [], {
    rowMode: "array",
    parsers: identity,
    serializers: identity,
  });
  const command = q.query.trim().split(/\s+/)[0].toUpperCase();
  return {
    command,
    rowCount: command === "SELECT" || res.rows.length > 0 ? res.rows.length : (res.affectedRows ?? 0),
    rows: res.rows,
    fields: res.fields.map((f) => ({ name: f.name, dataTypeID: f.dataTypeID })),
    rowAsArray: true,
  };
}

http
  .createServer(async (req, res) => {
    if (req.method !== "POST") {
      res.writeHead(200, { "Content-Type": "text/plain" }).end("dev-db ok");
      return;
    }
    let body = "";
    for await (const chunk of req) body += chunk;
    try {
      const payload = JSON.parse(body);
      const out = payload.queries
        ? { results: await db.transaction(async () => Promise.all(payload.queries.map(run))) }
        : await run(payload);
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(out));
    } catch (e) {
      console.error("[dev-db] 쿼리 실패:", e.message);
      res
        .writeHead(400, { "Content-Type": "application/json" })
        .end(JSON.stringify({ message: e.message, code: e.code ?? "XX000" }));
    }
  })
  .listen(port, "127.0.0.1", () => {
    console.log(`[dev-db] http://localhost:${port}/sql 에서 대기 중 (${dir ? `디스크: ${dir}` : "메모리"})`);
  });
