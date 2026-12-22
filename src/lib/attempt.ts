import "server-only";

import { unstable_rethrow } from "next/navigation";

/** Loads one region's data. Null means it failed, so the rest of the page can still show. */
export async function attempt<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (error) {
    // Redirects travel as errors and must keep going.
    unstable_rethrow(error);
    console.error(error);
    return null;
  }
}
