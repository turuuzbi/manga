import { unstable_cache } from "next/cache";
import { after } from "next/server";

/** Long enough for the result to be written to the cache after the query. */
const WRITE_MS = 1500;

/**
 * Keeps the function awake until `work` is done and its result is stored.
 *
 * When a cached entry is old, unstable_cache answers with it and refreshes in
 * the background. Next.js only waits for refreshes that began before the first
 * bytes were sent, and with a loading.tsx the page itself starts after that. So
 * Vercel paused the function halfway through opening a database connection, and
 * the next visit woke it to "Authentication timed out" with the entry still old.
 */
function keepAwake(work: Promise<unknown>) {
  try {
    after(
      work.then(
        () => new Promise<void>((resolve) => setTimeout(resolve, WRITE_MS)),
        // The caller, or unstable_cache's own log, reports the failure.
        () => undefined,
      ),
    );
  } catch {
    // No request to extend, as during a build. Nothing pauses there.
  }
}

/** unstable_cache whose background refreshes always get to finish. */
export function sharedCache<Args extends unknown[], Result>(
  load: (...args: Args) => Promise<Result>,
  /** Must be unique: it alone tells one cached loader from another. */
  key: string[],
  options: { revalidate: number; tags?: string[] },
) {
  return unstable_cache(
    (...args: Args) => {
      const work = load(...args);
      keepAwake(work);
      return work;
    },
    key,
    options,
  );
}
