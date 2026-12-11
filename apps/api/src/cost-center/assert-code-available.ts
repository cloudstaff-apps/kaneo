import { and, eq, ne } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db from "../database";
import { costCenterTable } from "../database/schema";

export async function assertCodeAvailable(code: string, exceptId?: string) {
  const [existing] = await db
    .select({ id: costCenterTable.id })
    .from(costCenterTable)
    .where(
      exceptId
        ? and(eq(costCenterTable.code, code), ne(costCenterTable.id, exceptId))
        : eq(costCenterTable.code, code),
    )
    .limit(1);
  if (existing) {
    throw new HTTPException(409, {
      message: `A cost center with code ${code} already exists.`,
    });
  }
}
