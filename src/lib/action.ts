import { router, useNavigation } from "expo-router";
import { useState } from "react";

import { ApiError, errorMessage } from "@/lib/api";
import { haptics } from "@/lib/haptics";

/**
 * A screen's requests, one at a time: `pending` while one runs, then its error
 * if it failed. A refusal the server put under one of the form's `fields` comes
 * from `errorFor(that field)`, and any other from `error`, so none goes unshown.
 * A notice set during a run shows until the next one starts. A tap while one is
 * running does nothing.
 */
export function useAction<F extends string = never>(fields: readonly F[] = []) {
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ message: string; field: string | null } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function run(action: () => Promise<void>): Promise<void> {
    if (pending) return;
    setPending(true);
    setFailure(null);
    setNotice(null);
    // No `finally`: the React Compiler skips any code that has one.
    try {
      await action();
    } catch (e) {
      haptics.error();
      setFailure({ message: errorMessage(e), field: e instanceof ApiError ? e.field : null });
    }
    setPending(false);
  }

  const shownUnder = fields.find((name) => name === failure?.field);
  return {
    pending,
    error: failure && !shownUnder ? failure.message : null,
    errorFor: (name: F) => (failure && name === shownUnder ? failure.message : null),
    setError: (message: string | null) => setFailure(message ? { message, field: null } : null),
    notice,
    setNotice,
    run,
  };
}

/**
 * Goes back from this screen when a request ends, unless the person already
 * left it (a swipe, the back button, another tab): going back then would close
 * the screen they are on now instead.
 */
export function useGoBack() {
  const navigation = useNavigation();
  return () => {
    if (navigation.isFocused()) router.back();
  };
}
