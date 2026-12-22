import type { NextRequest } from "next/server";

import { loadInsights } from "@/features/insights/load-insights";
import { periodProblem } from "@/features/insights/range";
import { respondToRead } from "@/lib/http/respond";

/** Later than any real date: the page itself stops people at their own today. */
const NO_LIMIT = "2999-12-31";

/** `?from=YYYY-MM-DD&to=YYYY-MM-DD`: sleep and goal days before the ones the page starts with. */
export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const [start, end] = [searchParams.get("from") ?? "", searchParams.get("to") ?? ""];
  const problem = periodProblem({ start, end }, NO_LIMIT);
  return respondToRead(problem === null, problem ?? "", () => loadInsights(start, end));
}
