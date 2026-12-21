import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ConfidenceDots } from "@/components/ConfidenceDots";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { SegmentedControl, useNow } from "@/components/native";
import { SampleNote } from "@/components/SampleNote";
import { TabActionFab } from "@/components/tab-action";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useTracker } from "@/lib/store";
import { dayKey, filterSessions, formatDay, formatDuration, subjects, type SessionFilter } from "@/lib/study";
import { tabAction } from "@/lib/tabs";
import { cn } from "@/lib/utils";

const RANGES: { label: string; value: SessionFilter["range"] }[] = [
  { label: "All time", value: "all" },
  { label: "7 days", value: "7" },
  { label: "30 days", value: "30" },
];

export default function LogScreen() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const params = useLocalSearchParams<{ subject?: string }>();
  const { loaded, sessions } = useTracker();
  const today = dayKey(useNow("minute"));
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState<string | null>(null);
  const [range, setRange] = useState<SessionFilter["range"]>("all");

  // A lane on the week screen opens the log already narrowed to its subject.
  useEffect(() => {
    if (params.subject) setSubject(params.subject);
  }, [params.subject]);

  const names = subjects(sessions);
  const shown = filterSessions(sessions, { query, subject, range }, today);
  const filtering = query.trim() !== "" || subject !== null || range !== "all";
  const hasSamples = sessions.some((s) => s.sample);
  const clearFilters = () => {
    setQuery("");
    setSubject(null);
    setRange("all");
  };

  const chip = (label: string, value: string | null) => {
    const selected = value === subject || (value !== null && subject?.toLowerCase() === value.toLowerCase());
    return (
      <Pressable
        key={label}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() => setSubject(value)}
        className={cn("min-h-[44px] justify-center rounded-full px-4 active:opacity-70", selected ? "bg-primary" : "bg-secondary")}
      >
        <Text className={cn("text-[15px] leading-[20px]", selected ? "font-semibold text-primary-foreground" : "text-foreground")}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <FlatList
        data={shown}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingTop: Platform.OS === "ios" ? 0 : insets.top, paddingBottom: clearance + 32 }}
        ListHeaderComponent={
          <View className="gap-item pb-item pt-inset">
            <Text className="px-margin text-[34px] font-bold leading-[41px] text-foreground">Log</Text>
            <View className="px-margin">
              <Input
                value={query}
                onChangeText={setQuery}
                placeholder="Search subject or date"
                accessibilityLabel="Search sessions"
                returnKeyType="search"
                autoCorrect={false}
                clearButtonMode="while-editing"
              />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerClassName="gap-stack px-margin">
              {chip("All subjects", null)}
              {names.map((name) => chip(name, name))}
            </ScrollView>
            <View className="px-margin">
              <SegmentedControl options={RANGES} value={range} onChange={setRange} />
            </View>
          </View>
        }
        ItemSeparatorComponent={() => <View className="ml-margin h-hairline bg-border" />}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.subject}, ${formatDay(item.date)}, ${item.minutes} minutes, confidence ${item.confidence} of 5. Edit.`}
            onPress={() => router.push({ pathname: "/session", params: { id: item.id } })}
            className="min-h-[64px] flex-row items-center gap-item px-margin active:bg-secondary"
          >
            <View className="flex-1 gap-[2px]">
              <Text className="text-[17px] font-semibold leading-[22px] text-foreground">{item.subject}</Text>
              <Text className="text-[15px] leading-[20px] text-muted-foreground">{formatDay(item.date)}</Text>
            </View>
            <View className="items-end gap-stack">
              <Text className="text-[17px] leading-[22px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                {formatDuration(item.minutes)}
              </Text>
              <ConfidenceDots value={item.confidence} />
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          loaded ? (
            <View className="gap-item px-margin pt-group">
              <Text className="text-[17px] leading-[22px] text-muted-foreground">
                {filtering ? "No sessions match." : "Your study sessions will appear here, newest first."}
              </Text>
              {filtering ? (
                <Button variant="tinted" onPress={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button onPress={() => router.push("/session")}>Log a session</Button>
              )}
            </View>
          ) : undefined
        }
        ListFooterComponent={
          hasSamples && shown.length > 0 ? (
            <View className="px-margin pt-group">
              <SampleNote />
            </View>
          ) : undefined
        }
      />
      <TabActionFab action={tabAction} />
    </KeyboardAvoidingView>
  );
}
