import { getStore } from "@netlify/blobs";
const handler = async (req) => {
  const s = getStore("kdo305"), u = new URL(req.url), p = u.pathname.replace(/^\/api\//, "");
  const J = (d, c = 200) => new Response(JSON.stringify(d), { status: c, headers: { "content-type": "application/json" } });
  const admin = req.headers.get("x-admin-pass") === (process.env.ADMIN_PASS || "kdo305admin");
  if (p === "vote") {
    if (req.method === "GET") return J(await s.get("vote:" + (u.searchParams.get("mssv") || "").toUpperCase(), { type: "json" }));
    if (req.method === "POST") {
      const v = await req.json(), pk = v.picks;
      if (!/^[A-Za-z0-9]{6,15}$/.test(String(v.mssv)) || !Array.isArray(pk) || pk.length !== 3 || new Set(pk).size !== 3 || pk.includes(v.voterGroup)) return J({ error: "bad" }, 400);
      const rec = { mssv: v.mssv.toUpperCase(), voterGroup: v.voterGroup, picks: pk, ts: Date.now() };
      const r = await s.setJSON("vote:" + rec.mssv, rec, { onlyIfNew: true });
      return r.modified ? J(rec) : J({ error: "dup" }, 409);
    }
  }
  if (p === "votes") {
    if (!admin) return J({ error: "auth" }, 401);
    const { blobs } = await s.list({ prefix: "vote:" });
    if (req.method === "DELETE") { await Promise.all(blobs.map(b => s.delete(b.key))); return J({ ok: true }); }
    return J((await Promise.all(blobs.map(b => s.get(b.key, { type: "json" })))).filter(Boolean));
  }
  if (p === "roster") {
    if (req.method === "PUT") { if (!admin) return J({ error: "auth" }, 401); await s.set("roster", (await req.json()).json); return J({ ok: true }); }
    return J({ json: await s.get("roster") });
  }
  return J({ error: "not found" }, 404);
};
export default async (req) => { try { return await handler(req); } catch (e) { return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { "content-type": "application/json" } }); } };
export const config = { path: "/api/*" };
