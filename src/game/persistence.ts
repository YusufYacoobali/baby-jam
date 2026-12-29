import type { Save } from './game';

// A slow write must never finish after a newer one. While it runs we only
// need to remember the newest complete snapshot, including mute changes.
export function createShelfWriter(
  write: (data: string) => Promise<void>,
  onStatus: (failed: boolean) => void,
) {
  let busy = false;
  let pending: Save | undefined;
  let failed = false;

  async function flush() {
    if (busy || pending === undefined) return;
    busy = true;
    try {
      while (pending !== undefined) {
        const snapshot: Save = pending;
        pending = undefined;
        try {
          await write(JSON.stringify(snapshot));
        } catch {
          if (pending !== undefined) continue;
          // Keep a failed snapshot available for the next foreground event.
          // Avoid a retry loop on a full disk.
          pending = snapshot;
          if (!failed) onStatus(true);
          failed = true;
          return;
        }
        if (failed) onStatus(false);
        failed = false;
      }
    } finally {
      busy = false;
    }
  }

  return {
    save(snapshot: Save) {
      pending = snapshot;
      return flush();
    },
    retry: flush,
  };
}
