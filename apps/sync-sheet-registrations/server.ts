import { neon, types } from "@neondatabase/serverless";
import { integrations } from "./integrations";

types.setTypeParser(types.builtins.NUMERIC, (v) => Number(v));
types.setTypeParser(types.builtins.DATE, (v) => v);

const SPREADSHEET_ID = "1cbCMyOw4q5sn9L5-d1YPV1erTEfjYD9DJdqczooX7f0";
const RANGE = "'Form Responses 1'!A1:M5000";

type Row = {
  timestamp: string;
  fullName: string;
  whatsapp: string;
  gender: string;
  date: string;
  email: string;
  country: string;
  regionCity: string;
  occupation: string;
  maritalStatus: string;
  whyJoin: string;
  emergencyContact: string;
  declaration: string;
};

export default {
  async run(event: { instanceId: string }, step: any, env: any) {
    const rows = await step.do("fetch-sheet-rows", async () => {
      const r: any = await integrations(env).execute("GOOGLESHEETS_BATCH_GET", {
        spreadsheet_id: SPREADSHEET_ID,
        ranges: [RANGE],
      });
      if (!r.successful) throw new Error(r.error ?? "Could not read the sheet");
      const values: string[][] = r.data?.valueRanges?.[0]?.values ?? [];
      return values.slice(1).filter((v) => v[0]).map((v): Row => ({
        timestamp: v[0] ?? "",
        fullName: v[1] ?? "",
        whatsapp: v[2] ?? "",
        gender: v[3] ?? "",
        date: v[4] ?? "",
        email: v[5] ?? "",
        country: v[6] ?? "",
        regionCity: v[7] ?? "",
        occupation: v[8] ?? "",
        maritalStatus: v[9] ?? "",
        whyJoin: v[10] ?? "",
        emergencyContact: v[11] ?? "",
        declaration: v[12] ?? "",
      }));
    });

    const added = await step.do("save-new-registrations", async () => {
      if (rows.length === 0) return [] as { fullName: string; country: string }[];
      const sql = neon(env.DATABASE_URL);
      const out: { fullName: string; country: string }[] = [];
      for (const row of rows) {
        const existing = await sql`SELECT id FROM registrations WHERE timestamp = ${row.timestamp}::timestamptz AND email = ${row.email} LIMIT 1`;
        if (existing.length > 0) continue;
        await sql`INSERT INTO registrations (timestamp, full_name, whatsapp, gender, date, email, country, region_city, occupation, marital_status, why_join, emergency_contact, declaration)
          VALUES (${row.timestamp}, ${row.fullName}, ${row.whatsapp}, ${row.gender}, ${row.date || null}, ${row.email}, ${row.country}, ${row.regionCity}, ${row.occupation}, ${row.maritalStatus}, ${row.whyJoin}, ${row.emergencyContact}, ${row.declaration})`;
        out.push({ fullName: row.fullName, country: row.country });
      }
      return out;
    });

    return {
      summary: `${added.length} new registration${added.length === 1 ? "" : "s"} added`,
      items: added.slice(0, 50),
    };
  },
};
