import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

const h = (v) => createHash("sha256").update(String(v ?? "")).digest();
const same = (a, b) => timingSafeEqual(h(a), h(b));
const t = (v, n) => String(v ?? "").slice(0, n);

export default async (req) => {
  const store = getStore("gorilla-phones");
  const json = (d, status = 200) =>
    new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

  if (req.method === "GET") return json(await store.get("products", { type: "json" }));
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let b;
  try { b = await req.json(); } catch { return json({ error: "bad json" }, 400); }

  const U = process.env.ADMIN_USER, P = process.env.ADMIN_PASS;
  if (!U || !P) return json({ error: "server not configured" }, 500);
  const okUser = same(b.user, U), okPass = same(b.pass, P);
  if (!(okUser && okPass)) {
    await new Promise((r) => setTimeout(r, 800));
    return json({ error: "unauthorized" }, 401);
  }
  if (!Array.isArray(b.products)) return json({ ok: true });

  const clean = b.products.slice(0, 100).map((x) => ({
    n: t(x.n, 80), g: t(x.g, 20), p: Math.max(0, Number(x.p) || 0), neg: x.neg ? 1 : 0,
    c: /^#[0-9a-f]{3,8}$/i.test(x.c || "") ? x.c : "#1b1b1f",
    d: t(x.d, 1500),
    f: Array.isArray(x.f) ? x.f.slice(0, 10).map((v) => t(v, 60)) : [],
  }));
  await store.setJSON("products", clean);
  return json({ ok: true });
};

export const config = { path: "/api/products" };
