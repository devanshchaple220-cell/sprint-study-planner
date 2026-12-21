import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Stepper } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ApiError, createSprint, type CreateSprintOutput } from "@/lib/api.gen";
import { authMessage } from "@/lib/auth-message";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { signIn, useLovableSession } from "@/lib/lovable-auth-phone";
import { answerQuestion, clearSprint, saveSprint, setSprintDays, setSprintTopic, useSprint } from "@/lib/sprint-store";
import { symbolProps } from "@/lib/symbols";
import { fonts, useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

const body = "text-[17px] leading-[22px] text-foreground";
const secondary = "text-[15px] leading-[20px] text-muted-foreground";
const heading = "text-[22px] font-semibold leading-[28px] text-foreground";

function planMessage(error: unknown): string {
  if (error instanceof BackendUnavailableError) return "The planner can't be reached from here yet.";
  if (error instanceof ApiError) {
    if (error.status === 401) return "Sign in again to make a plan.";
    if (error.status === 402) return "The planner is out of AI credits. Try again later.";
    if (error.status === 429) return "Too many plans at once. Wait a moment, then try again.";
    if (error.status === 400) return "Check the topic and the number of days, then try again.";
  }
  return "The plan could not be made. Check your connection, then try again.";
}

export default function SprintScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const session = useLovableSession();
  const sprint = useSprint();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [topicError, setTopicError] = useState<string | null>(null);
  const signedIn = session.status === "signedIn";

  const generate = async () => {
    setWorking(true);
    setError(null);
    try {
      saveSprint(await createSprint({ topic: sprint.topic.trim(), days: sprint.days }));
      success();
    } catch (caught) {
      setError(planMessage(caught));
    } finally {
      setWorking(false);
    }
  };

  const start = () => {
    if (sprint.topic.trim().length < 3) {
      setTopicError("Paste a topic or syllabus first.");
      return;
    }
    setTopicError(null);
    if (signedIn) {
      void generate();
      return;
    }
    // Sign-in opens straight from the tap, so the browser allows its window.
    setError(null);
    signIn()
      .then((user) => (user ? generate() : undefined))
      .catch((caught) => setError(authMessage(caught)));
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingTop: Platform.OS === "ios" ? 0 : insets.top, paddingBottom: clearance + 32 }}
      >
        <View className="gap-inset px-margin pt-inset">
          <Text className="text-[34px] font-bold leading-[41px] text-foreground">Sprint</Text>

          {sprint.sprint && !working ? (
            <Plan sprint={sprint.sprint} answers={sprint.answers} />
          ) : (
            <>
              <View className="gap-stack">
                <Input
                  value={sprint.topic}
                  onChangeText={(text) => {
                    setSprintTopic(text);
                    setTopicError(null);
                  }}
                  editable={!working}
                  multiline
                  textAlignVertical="top"
                  placeholder="Paste a topic or your syllabus"
                  accessibilityLabel="Topic or syllabus"
                  maxLength={4000}
                  className="min-h-[140px]"
                />
                {topicError ? <Text className="text-[15px] leading-[20px] text-destructive">{topicError}</Text> : null}
              </View>

              <Stepper
                label="Days to study"
                value={sprint.days}
                min={1}
                max={30}
                onChange={setSprintDays}
                format={(v) => (v === 1 ? "1 day" : `${v} days`)}
              />

              {working ? (
                <View className="gap-item pt-stack" accessibilityLabel={`Building your ${sprint.days}-day plan`} accessible>
                  <View className="flex-row items-center gap-item">
                    <ActivityIndicator />
                    <Text className={body}>Building your {sprint.days === 1 ? "1-day" : `${sprint.days}-day`} plan and 5 questions…</Text>
                  </View>
                  {[0, 1, 2, 3].map((i) => (
                    <View key={i} className="flex-row gap-item">
                      <View className="h-[44px] w-[44px] rounded-control bg-muted" />
                      <View className="flex-1 gap-stack">
                        <View className="h-[18px] w-3/5 rounded-[6px] bg-muted" />
                        <View className="h-[14px] rounded-[6px] bg-muted" />
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View className="gap-stack pt-stack">
                  <Button onPress={start} className="min-h-[52px]" disabled={session.status === "loading"}>
                    {signedIn ? "Make my plan" : "Sign in to make my plan"}
                  </Button>
                  {error ? (
                    <View className="gap-stack">
                      <Text className="text-[15px] leading-[20px] text-destructive">{error}</Text>
                      {signedIn ? (
                        <Button variant="tinted" onPress={start}>
                          Try again
                        </Button>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Plan({ sprint, answers }: { sprint: CreateSprintOutput; answers: Record<number, number> }) {
  const colors = useThemeColors();
  const answered = sprint.questions.filter((_, i) => answers[i] !== undefined).length;
  const correct = sprint.questions.filter((q, i) => answers[i] === q.answerIndex).length;
  const finished = answered === sprint.questions.length;

  return (
    <View>
      <Text className={heading}>{sprint.title}</Text>
      <Text className={secondary}>{sprint.days.length === 1 ? "1-day plan" : `${sprint.days.length}-day plan`}</Text>

      <View className="mt-inset gap-inset">
        {sprint.days.map((day) => (
          <View key={day.day} className="flex-row gap-item">
            <View className="h-[44px] w-[44px] items-center justify-center rounded-control bg-primary">
              <Text style={{ fontFamily: fonts.figure, fontSize: 24, lineHeight: 28, color: colors.primaryForeground }} accessibilityLabel={`Day ${day.day}`}>
                {day.day}
              </Text>
            </View>
            <View className="flex-1 gap-inline">
              <Text className="text-[17px] font-semibold leading-[22px] text-foreground">{day.focus}</Text>
              {day.tasks.map((task, i) => (
                <View key={i} className="flex-row gap-stack">
                  <Text className={secondary}>•</Text>
                  <Text className="flex-1 text-[15px] leading-[20px] text-foreground">{task}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>

      <Text className={cn(heading, "mb-item mt-group")}>Practice</Text>
      <View className="gap-group">
        {sprint.questions.map((question, qi) => {
          const picked = answers[qi];
          const done = picked !== undefined;
          return (
            <View key={qi} className="gap-stack">
              <Text className="text-[17px] font-semibold leading-[22px] text-foreground">
                {qi + 1}. {question.question}
              </Text>
              {question.options.map((option, oi) => {
                const right = done && oi === question.answerIndex;
                const wrong = done && oi === picked && oi !== question.answerIndex;
                return (
                  <Pressable
                    key={oi}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: done, selected: oi === picked }}
                    accessibilityLabel={`${option}${right ? ", correct answer" : wrong ? ", your answer, not correct" : ""}`}
                    disabled={done}
                    onPress={() => {
                      tick();
                      answerQuestion(qi, oi);
                    }}
                    className={cn(
                      "min-h-[52px] flex-row items-center gap-item rounded-control border-hairline px-inset py-stack active:bg-secondary",
                      right ? "border-success bg-success/10" : wrong ? "border-destructive bg-destructive/10" : "border-transparent bg-card",
                    )}
                  >
                    <Text className={cn("flex-1 text-[17px] leading-[22px] text-foreground", done && !right && !wrong && "text-muted-foreground")}>
                      {option}
                    </Text>
                    {right ? (
                      <SymbolView {...symbolProps("checkmark.circle.fill")} size={22} tintColor={colors.success} style={{ width: 22, height: 22 }} />
                    ) : wrong ? (
                      <SymbolView {...symbolProps("xmark.circle.fill")} size={22} tintColor={colors.destructive} style={{ width: 22, height: 22 }} />
                    ) : null}
                  </Pressable>
                );
              })}
              {done ? (
                <Text className="text-[15px] leading-[20px] text-foreground">
                  <Text className="text-[15px] font-semibold text-foreground">{picked === question.answerIndex ? "Correct. " : "Not quite. "}</Text>
                  {question.explanation}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      <View className="mt-group gap-item">
        {finished ? (
          <View className="gap-inline">
            <Text
              style={{ fontFamily: fonts.figure, fontSize: 72, lineHeight: 84, color: colors.primary }}
              accessibilityLabel={`${correct} of ${sprint.questions.length} correct`}
            >
              {correct}/{sprint.questions.length}
            </Text>
            <Text className={body}>
              {correct === sprint.questions.length ? "Every answer right. This topic is in good shape." : "Sprint finished. Go over the ones you missed on your next study day."}
            </Text>
          </View>
        ) : (
          <Text className={secondary}>
            {answered} of {sprint.questions.length} answered
          </Text>
        )}
        {finished ? <Button onPress={() => router.push("/session")}>Log this study time</Button> : null}
        <Button variant="tinted" onPress={clearSprint}>
          Plan another topic
        </Button>
      </View>
    </View>
  );
}
