import { Hono } from "hono";
import { neon, types } from "@neondatabase/serverless";
import { auth } from "./auth";

types.setTypeParser(types.builtins.NUMERIC, (v) => Number(v));
types.setTypeParser(types.builtins.INT8, (v) => Number(v));
types.setTypeParser(types.builtins.DATE, (v) => v);

type Env = { DATABASE_URL: string };
const app = new Hono<{ Bindings: Env }>();
const OWNER_USER_ID = "user:U3NniuSGk9xTeHBnDMPVV9viWzO3";

app.get("/app-api/registrations", async (c) => {
  if (auth(c).user()?.id !== OWNER_USER_ID) return c.json({ error: "forbidden" }, 403);
  const sql = neon(c.env.DATABASE_URL);
  const { limit, offset, q } = c.req.query();
  if (limit === undefined && offset === undefined && q === undefined) return c.json(await sql`SELECT "id"::text AS "id", COALESCE("timestamp", "created_at") AS "timestamp", "full_name" AS "fullName", "whatsapp", "gender", "date", "email", "country", "region_city" AS "regionCity", "occupation", "marital_status" AS "maritalStatus", "why_join" AS "whyJoin", "emergency_contact" AS "emergencyContact", "declaration" FROM "registrations" ORDER BY "id" DESC`);
  const take = Math.min(Math.max(Math.floor(Number(limit)) || 50, 1), 500);
  const skip = Math.max(Math.floor(Number(offset)) || 0, 0);
  const find = (q ?? "").trim().toLowerCase();
  const [rows, counted] = await Promise.all([
    sql`SELECT "id"::text AS "id", COALESCE("timestamp", "created_at") AS "timestamp", "full_name" AS "fullName", "whatsapp", "gender", "date", "email", "country", "region_city" AS "regionCity", "occupation", "marital_status" AS "maritalStatus", "why_join" AS "whyJoin", "emergency_contact" AS "emergencyContact", "declaration" FROM "registrations" WHERE (${find} = '' OR strpos(lower(concat_ws(' ', "full_name", "whatsapp", "gender", "email", "country", "region_city", "occupation", "marital_status", "why_join", "emergency_contact", "declaration")), ${find}) > 0) ORDER BY "registrations"."id" DESC LIMIT ${take} OFFSET ${skip}`,
    sql`SELECT count(*) AS total FROM "registrations" WHERE (${find} = '' OR strpos(lower(concat_ws(' ', "full_name", "whatsapp", "gender", "email", "country", "region_city", "occupation", "marital_status", "why_join", "emergency_contact", "declaration")), ${find}) > 0)`,
  ]);
  return c.json({ rows, total: Number(counted[0]?.total ?? 0) });
});
app.get("/app-api/my-profile", async (c) => {
  const user = auth(c).user();
  const email = user?.email?.trim();
  if (!email) return c.json({ error: "sign in required" }, 401);
  const sql = neon(c.env.DATABASE_URL);
  const [row] = await sql`SELECT "id"::text AS "id", COALESCE("timestamp", "created_at") AS "timestamp", "full_name" AS "fullName", "whatsapp", "gender", "date", "email", "country", "region_city" AS "regionCity", "occupation", "marital_status" AS "maritalStatus", "why_join" AS "whyJoin", "emergency_contact" AS "emergencyContact", "declaration" FROM "registrations" WHERE lower(trim("email")) = lower(trim(${email})) ORDER BY "id" DESC LIMIT 1`;
  return row ? c.json(row) : c.json(null);
});

app.get("/app-api/registrations/by/email/:value", async (c) => {
  if (auth(c).user()?.id !== OWNER_USER_ID) return c.json({ error: "forbidden" }, 403);
  const v = c.req.param("value");
  const sql = neon(c.env.DATABASE_URL);
  return c.json(await sql`SELECT "id"::text AS "id", COALESCE("timestamp", "created_at") AS "timestamp", "full_name" AS "fullName", "whatsapp", "gender", "date", "email", "country", "region_city" AS "regionCity", "occupation", "marital_status" AS "maritalStatus", "why_join" AS "whyJoin", "emergency_contact" AS "emergencyContact", "declaration" FROM "registrations" WHERE "email" = ${v} ORDER BY "registrations"."id" DESC`);
});
app.post("/app-api/registrations", async (c) => {
  const b = await c.req.json();
  const sql = neon(c.env.DATABASE_URL);
  const [row] = await sql`INSERT INTO "registrations" ("timestamp", "full_name", "whatsapp", "gender", "date", "email", "country", "region_city", "occupation", "marital_status", "why_join", "emergency_contact", "declaration") VALUES (COALESCE(${b.timestamp === "" ? null : b.timestamp ?? null}::timestamptz, NOW()), ${b.fullName ?? null}, ${b.whatsapp ?? null}, ${b.gender ?? null}, ${b.date === "" ? null : b.date ?? null}, ${b.email ?? null}, ${b.country ?? null}, ${b.regionCity ?? null}, ${b.occupation ?? null}, ${b.maritalStatus ?? null}, ${b.whyJoin ?? null}, ${b.emergencyContact ?? null}, ${b.declaration ?? null}) RETURNING "id"::text AS "id", COALESCE("timestamp", "created_at") AS "timestamp", "full_name" AS "fullName", "whatsapp", "gender", "date", "email", "country", "region_city" AS "regionCity", "occupation", "marital_status" AS "maritalStatus", "why_join" AS "whyJoin", "emergency_contact" AS "emergencyContact", "declaration"`;
  return c.json(row, 201);
});
app.patch("/app-api/registrations/:id", async (c) => {
  if (auth(c).user()?.id !== OWNER_USER_ID) return c.json({ error: "forbidden" }, 403);
  const b = await c.req.json();
  const sql = neon(c.env.DATABASE_URL);
  const [row] = await sql`UPDATE "registrations" SET "timestamp" = CASE WHEN ${"timestamp" in b} THEN COALESCE(${b.timestamp === "" ? null : b.timestamp ?? null}::timestamptz, NOW()) ELSE "timestamp" END, "full_name" = CASE WHEN ${"fullName" in b} THEN ${b.fullName ?? null} ELSE "full_name" END, "whatsapp" = CASE WHEN ${"whatsapp" in b} THEN ${b.whatsapp ?? null} ELSE "whatsapp" END, "gender" = CASE WHEN ${"gender" in b} THEN ${b.gender ?? null} ELSE "gender" END, "date" = CASE WHEN ${"date" in b} THEN ${b.date === "" ? null : b.date ?? null} ELSE "date" END, "email" = CASE WHEN ${"email" in b} THEN ${b.email ?? null} ELSE "email" END, "country" = CASE WHEN ${"country" in b} THEN ${b.country ?? null} ELSE "country" END, "region_city" = CASE WHEN ${"regionCity" in b} THEN ${b.regionCity ?? null} ELSE "region_city" END, "occupation" = CASE WHEN ${"occupation" in b} THEN ${b.occupation ?? null} ELSE "occupation" END, "marital_status" = CASE WHEN ${"maritalStatus" in b} THEN ${b.maritalStatus ?? null} ELSE "marital_status" END, "why_join" = CASE WHEN ${"whyJoin" in b} THEN ${b.whyJoin ?? null} ELSE "why_join" END, "emergency_contact" = CASE WHEN ${"emergencyContact" in b} THEN ${b.emergencyContact ?? null} ELSE "emergency_contact" END, "declaration" = CASE WHEN ${"declaration" in b} THEN ${b.declaration ?? null} ELSE "declaration" END WHERE "id" = ${c.req.param("id")}::bigint RETURNING "id"::text AS "id", COALESCE("timestamp", "created_at") AS "timestamp", "full_name" AS "fullName", "whatsapp", "gender", "date", "email", "country", "region_city" AS "regionCity", "occupation", "marital_status" AS "maritalStatus", "why_join" AS "whyJoin", "emergency_contact" AS "emergencyContact", "declaration"`;
  return row ? c.json(row) : c.json({ error: "not found" }, 404);
});
app.delete("/app-api/registrations/:id", async (c) => {
  if (auth(c).user()?.id !== OWNER_USER_ID) return c.json({ error: "forbidden" }, 403);
  const sql = neon(c.env.DATABASE_URL);
  await sql`DELETE FROM "registrations" WHERE "id" = ${c.req.param("id")}::bigint`;
  return c.body(null, 204);
});

// Member directory intentionally exposes profile fields only, never contact or emergency details.
app.get("/app-api/members", async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  return c.json(await sql`SELECT r."id"::text AS "id", r."full_name" AS "fullName", r."country", r."region_city" AS "regionCity", r."occupation", (SELECT count(*) FROM member_likes l WHERE l."from_member_id" = r."id") AS "likesGiven" FROM "registrations" r ORDER BY r."full_name"`);
});
app.get("/app-api/members/:id/likes", async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const rows = await sql`SELECT "to_member_id"::text AS "toMemberId" FROM member_likes WHERE "from_member_id" = ${c.req.param("id")}::bigint`;
  return c.json(rows.map((r) => r.toMemberId));
});
app.post("/app-api/likes", async (c) => {
  const b = await c.req.json();
  const from = String(b.fromMemberId ?? "");
  const to = String(b.toMemberId ?? "");
  if (!from || !to || from === to) return c.json({ error: "invalid members" }, 400);
  const sql = neon(c.env.DATABASE_URL);
  await sql`INSERT INTO member_likes ("from_member_id", "to_member_id") VALUES (${from}::bigint, ${to}::bigint) ON CONFLICT DO NOTHING`;
  const back = await sql`SELECT 1 FROM member_likes WHERE "from_member_id" = ${to}::bigint AND "to_member_id" = ${from}::bigint`;
  return c.json({ matched: back.length > 0 });
});
app.get("/app-api/matches/:id", async (c) => {
  const me = c.req.param("id");
  const sql = neon(c.env.DATABASE_URL);
  const rows = await sql`SELECT other."id"::text AS "id", other."full_name" AS "fullName", other."country", other."region_city" AS "regionCity", (SELECT p."status" FROM match_payments p WHERE p."member_a_id" = LEAST(${me}::bigint, other."id") AND p."member_b_id" = GREATEST(${me}::bigint, other."id")) AS "paymentStatus" FROM member_likes l1 JOIN member_likes l2 ON l2."from_member_id" = l1."to_member_id" AND l2."to_member_id" = l1."from_member_id" JOIN "registrations" other ON other."id" = l1."to_member_id" WHERE l1."from_member_id" = ${me}::bigint ORDER BY other."full_name"`;
  return c.json(rows);
});

async function isMatch(sql: ReturnType<typeof neon>, me: string, other: string) {
  return sql`SELECT 1 FROM member_likes l1 JOIN member_likes l2 ON l2."from_member_id" = l1."to_member_id" AND l2."to_member_id" = l1."from_member_id" WHERE l1."from_member_id" = ${me}::bigint AND l1."to_member_id" = ${other}::bigint`;
}
app.post("/app-api/payments", async (c) => {
  const b = await c.req.json();
  const me = String(b.memberId ?? "");
  const other = String(b.otherMemberId ?? "");
  const method = b.method;
  const plan = b.plan === "month" ? "month" : "week";
  const proof = String(b.proof ?? "").trim();
  if (!me || !other || me === other || (method !== "CRDB" && method !== "Tigo Pesa") || proof.length < 3) return c.json({ error: "Enter your payment reference or proof details." }, 400);
  const sql = neon(c.env.DATABASE_URL);
  if ((await isMatch(sql, me, other)).length === 0) return c.json({ error: "not a match" }, 403);
  await sql`INSERT INTO match_payments ("member_a_id", "member_b_id", "method", "status", "proof", "plan", "submitted_at", "approved_at", "expires_at") VALUES (LEAST(${me}::bigint, ${other}::bigint), GREATEST(${me}::bigint, ${other}::bigint), ${method}, 'pending', ${proof}, ${plan}, NOW(), NULL, NULL) ON CONFLICT ("member_a_id", "member_b_id") DO UPDATE SET "method" = EXCLUDED."method", "status" = 'pending', "proof" = EXCLUDED."proof", "plan" = EXCLUDED."plan", "submitted_at" = NOW(), "approved_at" = NULL, "expires_at" = NULL`;
  return c.json({ ok: true, status: "pending" });
});

// Only the signed-in owner can see and approve payment proof.
app.get("/app-api/owner/payment-requests", async (c) => {
  if (auth(c).user()?.id !== OWNER_USER_ID) return c.json({ error: "forbidden" }, 403);
  const sql = neon(c.env.DATABASE_URL);
  const rows = await sql`SELECT p."member_a_id"::text AS "memberAId", p."member_b_id"::text AS "memberBId", p."method", p."proof", p."plan", p."status", p."submitted_at" AS "submittedAt", a."full_name" AS "memberAName", b."full_name" AS "memberBName" FROM match_payments p JOIN registrations a ON a."id" = p."member_a_id" JOIN registrations b ON b."id" = p."member_b_id" ORDER BY p."submitted_at" DESC`;
  return c.json(rows);
});
app.post("/app-api/owner/payment-requests/:memberAId/:memberBId/approve", async (c) => {
  if (auth(c).user()?.id !== OWNER_USER_ID) return c.json({ error: "forbidden" }, 403);
  const a = c.req.param("memberAId");
  const b = c.req.param("memberBId");
  const sql = neon(c.env.DATABASE_URL);
  const [row] = await sql`UPDATE match_payments SET "status" = 'confirmed', "approved_at" = NOW(), "expires_at" = NOW() + CASE WHEN "plan" = 'month' THEN INTERVAL '1 month' ELSE INTERVAL '7 days' END WHERE "member_a_id" = ${a}::bigint AND "member_b_id" = ${b}::bigint AND "status" = 'pending' RETURNING "status"`;
  return row ? c.json({ ok: true }) : c.json({ error: "pending request not found" }, 404);
});

// The first two messages are free: one from each matched member. After that, an approved, unexpired payment is required.
app.get("/app-api/messages/:me/:other", async (c) => {
  const me = c.req.param("me");
  const other = c.req.param("other");
  if (!me || !other || me === other) return c.json({ error: "invalid members" }, 400);
  const sql = neon(c.env.DATABASE_URL);
  if ((await isMatch(sql, me, other)).length === 0) return c.json({ error: "not a match" }, 403);
  const pair = await sql`SELECT count(*)::int AS "count", (SELECT p."status" = 'confirmed' AND p."expires_at" > NOW() FROM match_payments p WHERE p."member_a_id" = LEAST(${me}::bigint, ${other}::bigint) AND p."member_b_id" = GREATEST(${me}::bigint, ${other}::bigint)) AS "paid" FROM match_messages WHERE "member_a_id" = LEAST(${me}::bigint, ${other}::bigint) AND "member_b_id" = GREATEST(${me}::bigint, ${other}::bigint)`;
  const rows = await sql`SELECT "id"::text AS "id", "sender_member_id"::text AS "senderMemberId", "body", "created_at" AS "createdAt" FROM match_messages WHERE "member_a_id" = LEAST(${me}::bigint, ${other}::bigint) AND "member_b_id" = GREATEST(${me}::bigint, ${other}::bigint) ORDER BY "created_at", "id"`;
  return c.json({ messages: rows, freeMessagesUsed: Number(pair[0]?.count ?? 0), paid: pair[0]?.paid === true, paymentRequired: Number(pair[0]?.count ?? 0) >= 2 && pair[0]?.paid !== true });
});
app.post("/app-api/messages", async (c) => {
  const b = await c.req.json();
  const me = String(b.memberId ?? "");
  const other = String(b.otherMemberId ?? "");
  const body = String(b.body ?? "").trim();
  if (!me || !other || me === other || !body || body.length > 2000) return c.json({ error: "Write a message first." }, 400);
  const sql = neon(c.env.DATABASE_URL);
  if ((await isMatch(sql, me, other)).length === 0) return c.json({ error: "Only mutual matches can message." }, 403);
  const pair = await sql`SELECT count(*)::int AS "count", (SELECT "sender_member_id"::text FROM match_messages m2 WHERE m2."member_a_id" = LEAST(${me}::bigint, ${other}::bigint) AND m2."member_b_id" = GREATEST(${me}::bigint, ${other}::bigint) ORDER BY m2."created_at", m2."id" LIMIT 1) AS "firstSender", (SELECT p."status" = 'confirmed' AND p."expires_at" > NOW() FROM match_payments p WHERE p."member_a_id" = LEAST(${me}::bigint, ${other}::bigint) AND p."member_b_id" = GREATEST(${me}::bigint, ${other}::bigint)) AS "paid" FROM match_messages WHERE "member_a_id" = LEAST(${me}::bigint, ${other}::bigint) AND "member_b_id" = GREATEST(${me}::bigint, ${other}::bigint)`;
  const count = Number(pair[0]?.count ?? 0);
  const paid = pair[0]?.paid === true;
  if (count >= 2 && !paid) return c.json({ error: "Payment approval is required to continue.", paymentRequired: true }, 402);
  if (count === 1 && pair[0]?.firstSender === me) return c.json({ error: "The other member must send the free reply first." }, 409);
  const [saved] = await sql`INSERT INTO match_messages ("member_a_id", "member_b_id", "sender_member_id", "body") VALUES (LEAST(${me}::bigint, ${other}::bigint), GREATEST(${me}::bigint, ${other}::bigint), ${me}::bigint, ${body}) RETURNING "id"::text AS "id", "sender_member_id"::text AS "senderMemberId", "body", "created_at" AS "createdAt"`;
  return c.json(saved, 201);
});

export default app;
