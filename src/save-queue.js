// Serial writes preserve edits made while a previous save is in flight. A failed
// or conflicting write stops the queue until the owner explicitly retries.
export function createSaveQueue({ revision, save, onStatus, onSaved }) {
  let pending = null,
    running = null,
    stopped = false;
  async function drain() {
    if (running) return running;
    running = (async () => {
      while (pending && !stopped) {
        const document = pending;
        pending = null;
        onStatus("saving");
        try {
          const result = await save(document, revision);
          revision = result.revision;
          onSaved(document, result);
        } catch (error) {
          if (!pending) pending = document;
          stopped = true;
          onStatus("error", error);
          return;
        }
      }
      if (!pending && !stopped) onStatus("saved");
    })();
    try {
      await running;
    } finally {
      running = null;
    }
  }
  return {
    enqueue(document) {
      pending = document;
      return drain();
    },
    retry() {
      stopped = false;
      return drain();
    },
    flush: drain,
    get revision() {
      return revision;
    },
    get dirty() {
      return !!pending || !!running || stopped;
    },
  };
}
