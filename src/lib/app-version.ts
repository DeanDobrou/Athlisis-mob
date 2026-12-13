import * as Application from "expo-application";
import { useEffect, useState } from "react";
import { AppState, Platform } from "react-native";

import { api } from "@/lib/api";

type Reply = { minimum: { ios: string | null; android: string | null } };

export function isOlder(version: string, minimum: string): boolean {
  const have = version.split(".").map(Number);
  const need = minimum.split(".").map(Number);
  if ([...have, ...need].some(Number.isNaN)) return false;
  for (let i = 0; i < Math.max(have.length, need.length); i++) {
    const a = have[i] ?? 0;
    const b = need[i] ?? 0;
    if (a !== b) return a < b;
  }
  return false;
}

async function updateRequired(): Promise<boolean> {
  const version = Application.nativeApplicationVersion;
  if (!version) return false;
  const { minimum } = await api<Reply>("/api/app-version");
  const need = Platform.OS === "ios" ? minimum.ios : minimum.android;
  return need ? isOlder(version, need) : false;
}

export function useUpdateRequired(): boolean {
  const [required, setRequired] = useState(false);

  useEffect(() => {
    const check = () => {
      updateRequired().then(setRequired, () => {});
    };
    check();
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") check();
    });
    return () => subscription.remove();
  }, []);

  return required;
}
