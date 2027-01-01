import "server-only";
import { cookies } from "next/headers";
import { timingSafeEqual } from "node:crypto";
export const adminCookieName = "bhairavmati_admin_session";
function safeEqual(a: string, b: string) { const aa=Buffer.from(a), bb=Buffer.from(b); return aa.length===bb.length && timingSafeEqual(aa,bb); }
export async function hasAdminSession() { const secret=process.env.ADMIN_ACCESS_CODE; if(!secret)return false; const jar=await cookies(); return safeEqual(jar.get(adminCookieName)?.value||"",secret); }
