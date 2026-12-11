/**
 * Seed (or refresh) the instance-wide cost center list.
 *
 *   pnpm --filter @kaneo/api db:seed:cost-centers [path/to/list.json]
 *
 * The file is a JSON array of `{ "code": string, "name": string }`, in display
 * order. Defaults to `scripts/cost-centers.seed.json`, which ships with
 * placeholders: replace them with the real list before seeding a real database.
 *
 * Rows are upserted by `code`: the name and sort order are updated, `is_active`
 * is left alone (so re-running never resurrects a retired cost center), and
 * codes missing from the file are left untouched, never deleted.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { sql } from "drizzle-orm";
import { getDatabase, getDatabasePool } from "../src/database";
import { costCenterTable } from "../src/database/schema";

type SeedEntry = { code: string; name: string };

const PLACEHOLDER_PATTERN = /^CC-CODE-\d+$/;

function loadEntries(filePath: string): SeedEntry[] {
  const parsed: unknown = JSON.parse(readFileSync(filePath, "utf8"));

  if (!Array.isArray(parsed)) {
    throw new Error(`${filePath} must contain a JSON array`);
  }

  const seen = new Set<string>();
  return parsed.map((entry, index) => {
    const code =
      typeof entry?.code === "string" ? entry.code.trim() : undefined;
    const name =
      typeof entry?.name === "string" ? entry.name.trim() : undefined;

    if (!code || !name) {
      throw new Error(`Entry ${index} needs a non-empty "code" and "name"`);
    }
    if (seen.has(code)) {
      throw new Error(`Duplicate code "${code}" in ${filePath}`);
    }
    seen.add(code);

    return { code, name };
  });
}

async function main() {
  const filePath = resolve(
    process.argv[2] ??
      new URL("./cost-centers.seed.json", import.meta.url).pathname,
  );
  const entries = loadEntries(filePath);

  if (entries.length === 0) {
    console.log("No cost centers in the file; nothing to do.");
    return;
  }

  if (entries.some((entry) => PLACEHOLDER_PATTERN.test(entry.code))) {
    console.warn(
      "⚠️  The list still contains placeholder codes (CC-CODE-n). Replace them with the real list before seeding a real database.",
    );
  }

  const db = getDatabase();
  await db
    .insert(costCenterTable)
    .values(
      entries.map((entry, index) => ({
        code: entry.code,
        name: entry.name,
        sortOrder: (index + 1) * 10,
      })),
    )
    .onConflictDoUpdate({
      target: costCenterTable.code,
      set: {
        name: sql`excluded.name`,
        sortOrder: sql`excluded.sort_order`,
        updatedAt: sql`now()`,
      },
    });

  console.log(`✅ Seeded ${entries.length} cost center(s) from ${filePath}`);
}

main()
  .catch((error) => {
    console.error("Failed to seed cost centers:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await getDatabasePool().end();
  });
