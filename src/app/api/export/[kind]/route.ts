import { listAllEntries, listGoals } from "@/features/goals/goals";
import { goalsCsv, sleepCsv } from "@/features/insights/export";
import { listAllSessions } from "@/features/sleep/sessions";
import { respondToRead } from "@/lib/http/respond";

const EXPORTS = new Map([
  ["sleep", async () => sleepCsv(await listAllSessions())],
  ["goals", async () => goalsCsv(...(await Promise.all([listGoals(), listAllEntries()])))],
]);

/** Everything the signed-in person recorded, as a CSV file. */
export async function GET(_: Request, { params }: RouteContext<"/api/export/[kind]">) {
  const { kind } = await params;
  const write = EXPORTS.get(kind);
  return respondToRead(write !== undefined, "There is no such download.", async () => {
    const csv = await write?.();
    return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="noctra-${kind}.csv"`, "Cache-Control": "private, no-store" } });
  });
}
