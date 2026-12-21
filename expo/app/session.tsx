import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DateField } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { RatingInput, ratingGlyphs } from "@/components/ui/RatingInput";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { success } from "@/lib/haptics";
import { keyboardScrollProps } from "@/lib/motion";
import { addSession, removeSession, restoreSession, updateSession, useTracker } from "@/lib/store";
import { dayKey, parseDay, sortNewest, subjects, validateSession, type Session, type SessionErrors } from "@/lib/study";
import { cn } from "@/lib/utils";

const label = "text-[15px] leading-[20px] text-muted-foreground";
const errorText = "text-[15px] leading-[20px] text-destructive";

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { loaded, sessions } = useTracker();
  if (!loaded) return <View className="min-h-[320px] bg-background" />;
  const editing = id ? sessions.find((s) => s.id === id) : undefined;
  // The form starts from the last session's subject and length, so a routine entry is one tap.
  const last = sortNewest(sessions)[0];
  return <SessionForm key={id ?? "new"} editing={editing} last={last} names={subjects(sessions).slice(0, 6)} />;
}

function SessionForm({ editing, last, names }: { editing?: Session; last?: Session; names: string[] }) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [subject, setSubject] = useState(editing?.subject ?? last?.subject ?? "");
  const [minutes, setMinutes] = useState(String(editing?.minutes ?? last?.minutes ?? ""));
  const [date, setDate] = useState(() => (editing ? parseDay(editing.date) : new Date()));
  const [confidence, setConfidence] = useState(editing?.confidence ?? 3);
  const [errors, setErrors] = useState<SessionErrors>({});

  const save = () => {
    const result = validateSession({ date, subject, minutes, confidence }, dayKey(new Date()));
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (editing) updateSession(editing.id, result.value);
    else addSession(result.value);
    success();
    router.back();
  };

  const remove = () => {
    if (!editing) return;
    const removed = removeSession(editing.id);
    router.back();
    if (removed) toast.show({ message: "Session deleted", action: { label: "Undo", onPress: () => restoreSession(removed) } });
  };

  return (
    <ScrollView
      {...keyboardScrollProps}
      contentInsetAdjustmentBehavior="automatic"
      className="bg-background"
      contentContainerClassName="gap-inset px-margin pt-inset"
      contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
    >
      <View className="gap-stack">
        <Text className={label}>Subject</Text>
        <Input
          value={subject}
          onChangeText={(text) => {
            setSubject(text);
            setErrors((e) => ({ ...e, subject: undefined }));
          }}
          placeholder="Maths"
          accessibilityLabel="Subject"
          autoCapitalize="words"
          autoFocus={!editing && !last}
          maxLength={60}
        />
        {names.length > 0 ? (
          <View className="flex-row flex-wrap gap-stack">
            {names.map((name) => {
              const selected = name.toLowerCase() === subject.trim().toLowerCase();
              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setSubject(name);
                    setErrors((e) => ({ ...e, subject: undefined }));
                  }}
                  className={cn("min-h-[44px] justify-center rounded-full px-4 active:opacity-70", selected ? "bg-primary" : "bg-secondary")}
                >
                  <Text className={cn("text-[15px] leading-[20px]", selected ? "font-semibold text-primary-foreground" : "text-foreground")}>
                    {name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {errors.subject ? <Text className={errorText}>{errors.subject}</Text> : null}
      </View>

      <View className="gap-stack">
        <Text className={label}>Minutes studied</Text>
        <Input
          value={minutes}
          onChangeText={(text) => {
            setMinutes(text);
            setErrors((e) => ({ ...e, minutes: undefined }));
          }}
          placeholder="45"
          accessibilityLabel="Minutes studied"
          keyboardType="numbers-and-punctuation"
          inputMode="text"
          maxLength={12}
        />
        {errors.minutes ? <Text className={errorText}>{errors.minutes}</Text> : null}
      </View>

      <View className="gap-inline">
        <DateField
          label="Date"
          value={date}
          onChange={(next) => {
            setDate(next);
            setErrors((e) => ({ ...e, date: undefined }));
          }}
        />
        {errors.date ? <Text className={errorText}>{errors.date}</Text> : null}
      </View>

      <View className="gap-stack">
        <View className="flex-row items-baseline justify-between">
          <Text className={label}>Confidence</Text>
          <Text className={label}>{confidence} of 5</Text>
        </View>
        <RatingInput value={confidence} onChange={setConfidence} accessibilityLabel="Confidence" glyph={ratingGlyphs.circle} size={36} gap={12} />
        {errors.confidence ? <Text className={errorText}>{errors.confidence}</Text> : null}
      </View>

      <View className="gap-stack pt-stack">
        <Button onPress={save} className="min-h-[52px]">
          {editing ? "Save changes" : "Save session"}
        </Button>
        {editing ? (
          <Pressable accessibilityRole="button" onPress={remove} className="min-h-[44px] items-center justify-center rounded-control active:bg-secondary">
            <Text className="text-[17px] leading-[22px] text-destructive">Delete session</Text>
          </Pressable>
        ) : (
          <Button variant="ghost" onPress={() => router.back()}>
            Cancel
          </Button>
        )}
      </View>
    </ScrollView>
  );
}
