import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Stepper } from "@/components/native";
import { SampleNote } from "@/components/SampleNote";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteAccount } from "@/lib/api.gen";
import { authMessage } from "@/lib/auth-message";
import { readable } from "@/lib/layout";
import { signIn, signOut, useLovableSession } from "@/lib/lovable-auth-phone";
import { setGoalHours, useTracker } from "@/lib/store";
import { symbolProps } from "@/lib/symbols";
import { fonts, useThemeColors } from "@/lib/theme";

const body = "text-[17px] leading-[22px] text-foreground";
const secondary = "text-[15px] leading-[20px] text-muted-foreground";
const heading = "text-[22px] font-semibold leading-[28px] text-foreground";

export default function SettingsScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const session = useLovableSession();
  const { sessions, goalHours } = useTracker();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const run = (action: () => Promise<unknown>, failed: (error: unknown) => string) => {
    setBusy(true);
    setError(null);
    action()
      .catch((caught) => setError(failed(caught)))
      .finally(() => setBusy(false));
  };

  const removeAccount = () =>
    run(
      async () => {
        await deleteAccount();
        await signOut();
        setConfirmingDelete(false);
        toast.show({ message: "Account deleted" });
      },
      () => "Your account could not be deleted. Check your connection, then try again.",
    );

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="px-margin pt-inset"
      contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + 32 }}
    >
      <Text className={heading}>Weekly target</Text>
      <View className="mt-item">
        <Stepper label="Study hours a week" value={goalHours} min={1} max={80} onChange={setGoalHours} format={(v) => `${v} h`} />
      </View>

      <Text className={`${heading} mt-group`}>Account</Text>
      <View className="mt-item gap-item">
        {session.status === "loading" ? (
          <ActivityIndicator />
        ) : session.status === "signedIn" ? (
          <>
            <Text className={body}>Signed in as {session.user.name ?? session.user.email ?? "your account"}</Text>
            <Button variant="tinted" disabled={busy} onPress={() => run(signOut, authMessage)}>
              Sign out
            </Button>
            {confirmingDelete ? (
              <View className="gap-stack rounded-card bg-card p-inset">
                <Text className={body}>Delete your account for good? Sessions saved on this phone stay here.</Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={removeAccount}
                  className="min-h-[44px] items-center justify-center rounded-control bg-destructive active:opacity-80"
                >
                  {busy ? (
                    <ActivityIndicator color={colors.destructiveForeground} />
                  ) : (
                    <Text className="text-[17px] font-semibold leading-[22px] text-destructive-foreground">Delete account</Text>
                  )}
                </Pressable>
                <Button variant="ghost" disabled={busy} onPress={() => setConfirmingDelete(false)}>
                  Keep my account
                </Button>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmingDelete(true)}
                className="min-h-[44px] items-center justify-center rounded-control active:bg-secondary"
              >
                <Text className="text-[17px] leading-[22px] text-destructive">Delete account</Text>
              </Pressable>
            )}
          </>
        ) : (
          <>
            <Text className={body}>The tracker needs no account. Sign in only to make AI study plans and quizzes.</Text>
            <Button disabled={busy} onPress={() => run(signIn, authMessage)}>
              Sign in
            </Button>
          </>
        )}
        {error ?? session.error ? (
          <Text className="text-[15px] leading-[20px] text-destructive">{error ?? authMessage(session.error)}</Text>
        ) : null}
      </View>

      {sessions.some((s) => s.sample) ? (
        <View className="mt-group">
          <SampleNote />
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/privacy")}
        className="mt-group min-h-[52px] flex-row items-center justify-between active:opacity-60"
      >
        <Text className={body}>Privacy</Text>
        <SymbolView {...symbolProps("chevron.right")} size={18} tintColor={colors.mutedForeground} style={{ width: 18, height: 18 }} />
      </Pressable>

      <View className="mt-pause items-center gap-inline">
        <Text style={{ fontFamily: fonts.figure, fontSize: 28, lineHeight: 34, letterSpacing: 1.5, color: colors.primary }}>STUDYSPRINT</Text>
        <Text className={secondary}>Every subject in its own lane.</Text>
      </View>
    </ScrollView>
  );
}
