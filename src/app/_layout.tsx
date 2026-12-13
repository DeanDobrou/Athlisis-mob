import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { ActivityIndicator, AppState, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { ActionSheetHost } from "@/components/action-sheet";
import { UpdateRequired } from "@/components/update-required";
import { useUpdateRequired } from "@/lib/app-version";
import { loadSchedule, refreshSchedule, useRole } from "@/lib/schedule";
import { loadSession, useSession } from "@/lib/session";
import { groupedScreenOptions, modalOptions, useColors, useNavigationTheme } from "@/lib/theme";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const session = useSession();
  const theme = useNavigationTheme();
  const colors = useColors();
  const role = useRole();
  const signedIn = session.status === "signedIn";
  const updateRequired = useUpdateRequired();

  useEffect(() => {
    void loadSession();
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    void loadSchedule();
    // Coming back to the app re-reads the role too, so an admin made a member switches apps.
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") void refreshSchedule();
    });
    return () => subscription.remove();
  }, [signedIn]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.groupedBackground);
  }, [colors.groupedBackground]);

  useEffect(() => {
    if (session.status !== "loading") SplashScreen.hide();
  }, [session.status]);

  if (session.status === "loading") return null;

  if (updateRequired) return <UpdateRequired />;

  // Signed in, the role comes with the first sync.
  if (signedIn && !role) {
    return (
      <View style={[styles.waiting, { backgroundColor: colors.groupedBackground }]}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <KeyboardProvider>
        <ThemeProvider value={theme}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={signedIn && role === "admin"}>
              <Stack.Screen name="(admin)" />
              <Stack.Screen
                name="membership/[id]"
                options={{
                  ...groupedScreenOptions(colors),
                  ...modalOptions,
                  headerShown: true,
                  title: "Συνδρομή",
                }}
              />
              <Stack.Screen
                name="move/[booking]"
                options={{
                  ...groupedScreenOptions(colors),
                  ...modalOptions,
                  headerShown: true,
                  title: "Μετακίνηση",
                }}
              />
              <Stack.Screen
                name="add/[session]"
                options={{
                  ...groupedScreenOptions(colors),
                  ...modalOptions,
                  headerShown: true,
                  title: "Προσθήκη μέλους",
                }}
              />
              <Stack.Screen
                name="member-form"
                options={{ ...groupedScreenOptions(colors), ...modalOptions, headerShown: true }}
              />
              <Stack.Screen
                name="membership-form"
                options={{ ...groupedScreenOptions(colors), ...modalOptions, headerShown: true }}
              />
              <Stack.Screen
                name="class-form"
                options={{ ...groupedScreenOptions(colors), ...modalOptions, headerShown: true }}
              />
            </Stack.Protected>
            <Stack.Protected guard={signedIn && role === "member"}>
              <Stack.Screen name="(tabs)" />
            </Stack.Protected>
            <Stack.Protected guard={session.status === "signedOut"}>
              <Stack.Screen name="sign-in" />
              <Stack.Screen name="forgot-password" />
            </Stack.Protected>
            <Stack.Protected guard={session.status === "setPassword"}>
              <Stack.Screen name="set-password" />
            </Stack.Protected>
          </Stack>
          <ActionSheetHost />
          <StatusBar style="auto" />
        </ThemeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  waiting: { flex: 1, alignItems: "center", justifyContent: "center" },
});
