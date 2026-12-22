import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { staffApi, staffKeys } from "@/lib/api/staff";

/** The server takes this many counts in one go. */
const BATCH = 500;
const SAVE_AFTER_MS = 1000;

/** Counts typed or scanned on this device, saved a moment after the last change and once more on leaving. */
export function useCounts(id: string) {
  const queryClient = useQueryClient();
  // What the server doesn't have yet.
  const [unsaved, setUnsaved] = useState<Record<string, number>>({});
  const save = useMutation({
    mutationFn: async (counts: Record<string, number>) => {
      const list = Object.entries(counts).map(([itemId, counted]) => ({ itemId, counted }));
      let latest;
      for (let at = 0; at < list.length; at += BATCH) latest = await staffApi.stocktakes.saveCounts(id, list.slice(at, at + BATCH));
      return latest;
    },
    onSuccess: (updated, sent) => {
      if (updated) queryClient.setQueryData(staffKeys.stocktake(id), updated);
      // Keep what changed again while it was being saved.
      setUnsaved((current) => Object.fromEntries(Object.entries(current).filter(([itemId, counted]) => sent[itemId] !== counted)));
    },
  });
  const { mutate, isPending, isError } = save;
  const dirty = Object.keys(unsaved).length > 0;

  // After a failure it waits for the next change or for Retry.
  useEffect(() => {
    if (!dirty || isPending || isError) return;
    const timer = setTimeout(() => mutate(unsaved), SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [unsaved, dirty, isPending, isError, mutate]);

  const latest = useRef(unsaved);
  useEffect(() => {
    latest.current = unsaved;
  }, [unsaved]);
  useEffect(
    () => () => {
      if (Object.keys(latest.current).length) mutate(latest.current);
    },
    [mutate],
  );

  const { reset } = save;
  return {
    unsaved,
    dirty,
    saving: isPending,
    error: save.error,
    setCount: (itemId: string, counted: number) => {
      if (isError) reset();
      setUnsaved((current) => ({ ...current, [itemId]: counted }));
    },
    retry: () => mutate(unsaved),
    clear: () => setUnsaved({}),
    /** Waits until everything is on the server; throws when it can't be saved. */
    flush: async () => {
      if (dirty) await save.mutateAsync(unsaved);
    },
  };
}
