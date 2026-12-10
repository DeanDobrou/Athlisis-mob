import * as Linking from "expo-linking";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { showActionSheet } from "@/components/action-sheet";
import { Avatar } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { FormMessage } from "@/components/form-screen";
import { HeaderButton } from "@/components/header-button";
import { LoadingView } from "@/components/loading-view";
import { MembershipRow } from "@/components/membership-row";
import { Pill } from "@/components/pill";
import { Divider, LinkRow, ValueRow } from "@/components/rows";
import { Section } from "@/components/section";
import { TabScroll } from "@/components/tab-scroll";
import { Text } from "@/components/text";
import { showToast, showWaitingToast } from "@/components/toast";
import { useGoBack } from "@/lib/action";
import { peek, useAdminData } from "@/lib/admin";
import { api, errorMessage } from "@/lib/api";
import type { ListedMember, MemberCard, NoticeReply } from "@/lib/contract";
import { longDate, today } from "@/lib/dates";
import { cardMemberships, euros } from "@/lib/memberships";
import { pressScale } from "@/lib/motion";
import { spacing, typography, useColors } from "@/lib/theme";

/**
 * One member: call, message or email them, collect what they owe, open any of
 * their memberships in the Συνδρομή sheet, their details, the welcome email,
 * and delete, which the server refuses once there is any history.
 */
export default function MemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const router = useRouter();
  const goBack = useGoBack();
  const { data, error, refresh } = useAdminData<MemberCard>(`/api/admin/members/${id}`);
  const m = data?.member ?? peek<ListedMember>(`member:${id}`);
  if (!m) return <LoadingView error={error} onRetry={() => void refresh()} />;

  const memberships = data?.memberships;
  const now = today();
  const card = memberships && cardMemberships(memberships);
  const name = `${m.first_name} ${m.last_name}`;
  const path = `/api/admin/members/${m.id}`;

  const askWelcome = () =>
    showActionSheet({
      title: "Email καλωσορίσματος;",
      message: `${name} παίρνει νέο προσωρινό κωδικό και οδηγίες για την εφαρμογή. Ο τωρινός κωδικός του σταματά να ισχύει.`,
      actions: [
        {
          label: "Αποστολή",
          onPress: () => {
            // Sending can take a few seconds; the result replaces this.
            showWaitingToast("Αποστέλλεται το email καλωσορίσματος…");
            void api<NoticeReply>(`${path}/welcome-email`, { method: "POST" }).then(
              (reply) => showToast(reply.notice),
              (e: unknown) => showToast(errorMessage(e)),
            );
          },
        },
      ],
    });

  const askDelete = () =>
    showActionSheet({
      title: "Διαγραφή μέλους;",
      message: `${name}. Γίνεται μόνο για μέλος χωρίς συνδρομές και κρατήσεις.`,
      actions: [
        {
          label: "Διαγραφή",
          destructive: true,
          onPress: () =>
            void api(path, { method: "DELETE" }).then(
              () => {
                goBack();
                showToast("Το μέλος διαγράφηκε.");
              },
              (e: unknown) => showToast(errorMessage(e)),
            ),
        },
      ],
    });

  return (
    <TabScroll onRefresh={refresh} contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderButton
              kind="edit"
              onPress={() => router.push({ pathname: "/member-form", params: { id: m.id } })}
            />
          ),
        }}
      />
      <View style={styles.head}>
        <Avatar first={m.first_name} last={m.last_name} size={64} />
        <View style={styles.title}>
          <Text style={[typography.title, { color: colors.text }]}>{name}</Text>
          <View style={styles.badges}>
            {m.owed ? (
              <Badge label="Οφείλει" tone="warning" />
            ) : (
              <Badge label={m.covering ? "Με κάλυψη" : "Χωρίς κάλυψη"} tone={m.covering ? "neutral" : "muted"} />
            )}
            {m.role === "admin" && <Badge label="Διαχειριστής" tone="primary" />}
            {m.status === "inactive" && <Badge label="Ανενεργό" tone="muted" />}
          </View>
        </View>
      </View>
      <FormMessage error={error} />

      <View style={styles.tiles}>
        <Tile
          label="Κλήση"
          icon={{ ios: "phone.fill", android: "call", web: "call" }}
          onPress={m.phone ? () => void Linking.openURL(`tel:${m.phone}`) : undefined}
        />
        <Tile
          label="Μήνυμα"
          icon={{ ios: "message.fill", android: "sms", web: "sms" }}
          onPress={m.phone ? () => void Linking.openURL(`sms:${m.phone}`) : undefined}
        />
        <Tile
          label="Email"
          icon={{ ios: "envelope.fill", android: "mail", web: "mail" }}
          onPress={() => void Linking.openURL(`mailto:${m.email}`)}
        />
      </View>

      {m.owed && (
        <View style={[styles.owes, { backgroundColor: colors.warningSoft }]}>
          <View style={styles.title}>
            <Text style={[typography.title, { color: colors.warning }]}>Οφείλει {euros(m.owed.amount_cents)}</Text>
            <Text style={[typography.footnote, { color: colors.warning }]}>
              Από {m.owed.starts_on === now ? "σήμερα" : longDate(m.owed.starts_on)}. Ως την πληρωμή δεν κλείνει νέες
              θέσεις.
            </Text>
          </View>
          <Pill label="Είσπραξη" tone="warning" onPress={() => router.push(`/membership/${m.owed?.id}`)} />
        </View>
      )}

      <Section title="Συνδρομές">
        {!card ? (
          <View style={styles.waiting}>
            <ActivityIndicator />
          </View>
        ) : card.shown.length === 0 ? (
          <Text style={[typography.subhead, styles.empty, { color: colors.textMuted }]}>
            Καμία συνδρομή ακόμα.
          </Text>
        ) : (
          card.shown.map((ms, i) => (
            <View key={ms.id}>
              {i > 0 && <Divider />}
              <MembershipRow m={ms} />
            </View>
          ))
        )}
        {card && card.rest > 0 && (
          <>
            <Divider />
            <LinkRow
              label="Ιστορικό"
              onPress={() => router.push({ pathname: "/members/history/[id]", params: { id: m.id } })}
            />
          </>
        )}
        <Divider />
        <LinkRow
          label="Νέα συνδρομή"
          onPress={() => router.push({ pathname: "/membership-form", params: { member: m.id } })}
        />
      </Section>

      <Section title="Στοιχεία">
        <ValueRow label="Email" value={m.email} />
        <Divider />
        <ValueRow label="Τηλέφωνο" value={m.phone ?? "—"} />
        <Divider />
        <ValueRow label="Γέννηση" value={m.date_of_birth ? longDate(m.date_of_birth) : "—"} />
        <Divider />
        <ValueRow label="Μέλος από" value={longDate(m.created_at)} />
      </Section>

      {m.role === "member" && m.status === "active" && (
        <Section>
          <LinkRow label="Email καλωσορίσματος" onPress={askWelcome} />
        </Section>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={askDelete}
        hitSlop={spacing.sm}
        style={({ pressed }) => [styles.delete, { opacity: pressed ? 0.5 : 1 }]}
      >
        <Text style={[typography.body, { color: colors.destructive }]}>Διαγραφή μέλους</Text>
      </Pressable>
    </TabScroll>
  );
}

/** One of the call, message and email tiles; with no `onPress` it is dimmed, as for no phone. */
function Tile({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: SymbolViewProps["name"];
  onPress?: () => void;
}) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={styles.grow}
    >
      {({ pressed }) => (
        <Animated.View
          style={[
            styles.tile,
            { backgroundColor: pressed ? colors.accent : colors.surface, opacity: onPress ? 1 : 0.4 },
            pressScale(pressed, reduceMotion),
          ]}
        >
          <SymbolView name={icon} size={20} tintColor={colors.text} />
          <Text style={[typography.footnote, styles.semibold, { color: colors.text }]}>{label}</Text>
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.xl },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  title: { flex: 1, gap: 4 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tiles: { flexDirection: "row", gap: spacing.sm },
  grow: { flex: 1 },
  tile: {
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: 12,
    borderCurve: "continuous",
  },
  owes: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: 14,
    borderCurve: "continuous",
  },
  empty: { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  waiting: { minHeight: 64, alignItems: "center", justifyContent: "center" },
  semibold: { fontWeight: "600" },
  delete: { alignSelf: "center", paddingVertical: spacing.sm },
});
