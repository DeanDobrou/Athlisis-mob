import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";

import { api, errorMessage } from "@/lib/api";

const onView = new Set<() => Promise<void>>();

export function refreshAdminScreen(): void {
  for (const refresh of onView) void refresh();
}

AppState.addEventListener("change", (next) => {
  if (next === "active") refreshAdminScreen();
});

/**
 * An admin screen's data from `path`, the full /api/admin/… one, online only
 * and never cached: fetched whenever the screen gains focus or the app comes
 * back to it, and again by `refresh`, for pull to refresh and after a change. A
 * reply that a newer request overtook is dropped, and data for another path is
 * never shown.
 */
export function useAdminData<T>(path: `/api/admin/${string}`) {
  const [state, setState] = useState<{ path: string; data: T } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++latest.current;
    try {
      const data = await api<T>(path);
      if (request !== latest.current) return;
      setState({ path, data });
      setError(null);
    } catch (e) {
      if (request === latest.current) setError(errorMessage(e));
    }
  }, [path]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      onView.add(refresh);
      return () => {
        onView.delete(refresh);
      };
    }, [refresh]),
  );

  return { data: state?.path === path ? state.data : null, error, refresh };
}
