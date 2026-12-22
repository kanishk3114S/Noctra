import "server-only";

import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";

/** Loads one region's data. Null means it failed, so the rest of the page can still show. */
export async function attempt<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch (error) {
    // Redirects travel as errors and must keep going.
    unstable_rethrow(error);
    console.error(error);
    // Keeps the failure out of pages loaded ahead, so opening the page tries again.
    await connection();
    return null;
  }
}
