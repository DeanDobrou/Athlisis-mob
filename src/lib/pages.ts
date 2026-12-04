import { useCallback, useRef, useState } from "react";

import { api, errorMessage } from "@/lib/api";

type Page<T> = { memberships: T[]; next: string | null };

const withParam = (path: string, key: string, value: string) =>
  `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(value)}`;

/**
 * A list read from `path` a page at a time, newest first: each reply holds
 * `memberships` and the `next` cursor, sent back as `before`. `refresh` loads
 * the first page again and replaces the list with it; `loadMore` adds the page
 * after the last. A reply from before a refresh is dropped. A null `path`
 * fetches nothing.
 */
export function usePages<T>(path: string | null) {
  const [state, setState] = useState<{ path: string; rows: T[]; next: string | null } | null>(null);
  // The page in flight, by its `before`: null for the first page, as in a refresh.
  const [loading, setLoading] = useState<{ before: string | null } | null>(null);
  // The failed request's message and page, so retrying asks for that same page again.
  const [failed, setFailed] = useState<{ message: string; before: string | null } | null>(null);
  // Counts fresh starts, so a page still loading for a list a refresh replaced is dropped.
  const starts = useRef(0);

  const fetchPage = useCallback(
    async (before: string | null) => {
      if (!path) return;
      if (before === null) starts.current += 1;
      const start = starts.current;
      const url = before ? withParam(path, "before", before) : path;
      setLoading({ before });
      setFailed(null);
      try {
        const page = await api<Page<T>>(url);
        if (start !== starts.current) return;
        setState((was) => ({
          path,
          rows: before && was?.path === path ? [...was.rows, ...page.memberships] : page.memberships,
          next: page.next,
        }));
        setLoading(null);
      } catch (e) {
        if (start !== starts.current) return;
        setFailed({ message: errorMessage(e), before });
        setLoading(null);
      }
    },
    [path],
  );

  const refresh = useCallback(() => fetchPage(null), [fetchPage]);
  const mine = state?.path === path ? state : null;

  return {
    /** Null until the first page for `path` arrives. */
    rows: mine?.rows ?? null,
    next: mine?.next ?? null,
    loading: loading !== null,
    /** Only a page after the first: a refresh is not this. */
    loadingMore: loading?.before != null,
    error: failed?.message ?? null,
    refresh,
    loadMore: () => {
      if (mine?.next && !loading) void fetchPage(mine.next);
    },
    retry: () => fetchPage(failed?.before ?? null),
  };
}
