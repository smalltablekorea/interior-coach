// 리드 관리자 화면 보호 — 환경변수 LEAD_ADMIN_PASSWORD 하나로 여는 단순 비밀번호 게이트.
// SaaS 쪽 계정(BetterAuth)과 분리해, 대표가 계정 없이도 리드만 확인할 수 있게 한다.
// 비밀번호가 설정되지 않으면 관리자 화면은 열리지 않는다.
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const LEAD_ADMIN_COOKIE = "lead_admin";
const TTL_MS = 12 * 60 * 60 * 1000;

function secret(): string | null {
  const pw = process.env.LEAD_ADMIN_PASSWORD;
  return pw && pw.length >= 8 ? pw : null;
}

export function leadAdminConfigured() {
  return secret() !== null;
}

function sign(exp: number, key: string) {
  return createHmac("sha256", key).update(`lead-admin:${exp}`).digest("hex");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function checkLeadAdminPassword(input: string) {
  const key = secret();
  if (!key) return false;
  // 길이 차이로 인한 타이밍 누출을 줄이기 위해 해시끼리 비교한다.
  const h = (s: string) => createHmac("sha256", "lead-admin-pw").update(s).digest("hex");
  return safeEqual(h(input), h(key));
}

export function issueLeadAdminToken() {
  const key = secret();
  if (!key) return null;
  const exp = Date.now() + TTL_MS;
  return { token: `${exp}.${sign(exp, key)}`, maxAge: TTL_MS / 1000 };
}

export function verifyLeadAdminToken(token: string | undefined) {
  const key = secret();
  if (!key || !token) return false;
  const [expStr, sig] = token.split(".");
  const exp = Number(expStr);
  if (!exp || !sig || exp < Date.now()) return false;
  return safeEqual(sig, sign(exp, key));
}

export async function isLeadAdmin() {
  const jar = await cookies();
  return verifyLeadAdminToken(jar.get(LEAD_ADMIN_COOKIE)?.value);
}
