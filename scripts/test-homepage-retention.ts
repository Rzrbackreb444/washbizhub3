import { db } from "../server/db";
import { sql } from "drizzle-orm";
import { runHomepageClicksRetention } from "../server/lib/homepage-clicks-retention";

async function main() {
  await db.execute(sql`
    INSERT INTO homepage_tool_clicks (bucket, label, created_at) VALUES
      ('test_retention', 'old-1', NOW() - INTERVAL '120 days'),
      ('test_retention', 'old-2', NOW() - INTERVAL '95 days'),
      ('test_retention', 'fresh-1', NOW() - INTERVAL '10 days')
  `);
  const result = await runHomepageClicksRetention();
  console.log("retention result:", result);

  const after = await db.execute(sql`SELECT label FROM homepage_tool_clicks WHERE bucket = 'test_retention' ORDER BY created_at`);
  console.log("remaining test rows:", after.rows);

  await db.execute(sql`DELETE FROM homepage_tool_clicks WHERE bucket = 'test_retention'`);
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
