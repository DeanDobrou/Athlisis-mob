import { useNavigation, useNavigationContainerRef } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { api, errorMessage } from "@/lib/api";
import { onBackOnline } from "@/lib/network";

const onView = new Set<() => Promise<void>>();

/** Refetches every admin screen on view, as the app comes back or the network does; settles once they all have. */
export async function refreshAdminScreen(): Promise<void> {
  await Promise.all([...onView].map((refresh) => refresh()));
}

AppState.addEventListener("change", (next) => {
  if (next === "active") void refreshAdminScreen();
});
onBackOnline(() => void refreshAdminScreen());

export function useViewEffect(effect: () => void | (() => void)) {
  const navigation = useNavigation();
  const root = useNavigationContainerRef();
  useEffect(() => {
    let on = false;
    let cleanup: void | (() => void);
    const sync = () => {
      if (navigation.isFocused() === on) return;
      on = !on;
      if (on) cleanup = effect();
      else cleanup?.();
    };
    sync();
    const unsubscribe = root.addListener("state", sync);
    return () => {
      unsubscribe();
      if (on) cleanup?.();
    };
  }, [navigation, root, effect]);
}

/**
 * Runs `refresh` whenever the screen gains focus, and while it is on view also
 * when the app comes back or refreshAdminScreen is called. `refresh` must keep
 * its identity between renders, or each render would fetch again.
 */
export function useOnView(refresh: () => Promise<void>) {
  useViewEffect(
    useCallback(() => {
      void refresh();
      onView.add(refresh);
      return () => {
        onView.delete(refresh);
      };
    }, [refresh]),
  );
}

// What one screen already has for the next: the card tapped, a week fetched ahead.
const seeds = new Map<string, unknown>();

/**
 * Hands over `data` for `key`, an /api/admin/… path or a key of a screen's own choosing.
 * Seed a path only if no form reads it: a form fills its fields once, from whatever it
 * opens with, so it would save a seed's missing or outdated values. Use a screen's own key.
 */
export function seed(key: string, data: unknown): void {
  seeds.set(key, data);
}

/** What `seed` was given for `key`, if anything. */
export function peek<T>(key: string): T | undefined {
  return seeds.get(key) as T | undefined;
}

/** Fetches `path` in the background for a screen likely to open next, each time, so it stays current. */
export function prefetch(path: `/api/admin/${string}`): void {
  api(path).then(
    (data) => seed(path, data),
    () => {},
  );
}

/**
 * An admin screen's data from `path`, the full /api/admin/… one, online only:
 * fetched whenever the screen gains focus or the app comes back to it, and
 * again by `refresh`, for pull to refresh and after a change. Until the first
 * reply it shows what was seeded for `path`, if anything, so a screen opened
 * from a card draws at once. A reply that a newer request overtook is dropped,
 * and data for another path is never shown. A null `path` fetches nothing, for
 * data a screen needs only later.
 */
export function useAdminData<T>(path: `/api/admin/${string}` | null) {
  const [state, setState] = useState<{ path: string; data: T } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    if (!path) return;
    const request = ++latest.current;
    try {
      const data = await api<T>(path);
      if (request !== latest.current) return;
      setState({ path, data });
      setError(null);
      // A week fetched ahead keeps the newest reply, for the next time it opens.
      if (seeds.has(path)) seed(path, data);
    } catch (e) {
      if (request === latest.current) setError(errorMessage(e));
    }
  }, [path]);

  useOnView(refresh);

  const data = state?.path === path ? state.data : path ? (peek<T>(path) ?? null) : null;
  return { data, error, refresh };
}

