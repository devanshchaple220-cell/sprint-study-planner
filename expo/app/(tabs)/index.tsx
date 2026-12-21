import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BarChart } from "@/components/charts";
import { Figure } from "@/components/Figure";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { useNow } from "@/components/native";
import { SampleNote } from "@/components/SampleNote";
import { TabActionFab } from "@/components/tab-action";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";
import { useTracker } from "@/lib/store";
import {
  alerts,
  dayKey,
  formatDuration,
  formatWeekRange,
  minutesByDay,
  minutesBySubject,
  weakestSubject,
  weekdayLong,
  weekdayShort,
  weekMinutes,
} from "@/lib/study";
import { symbolProps } from "@/lib/symbols";
import { tabAction } from "@/lib/tabs";
import { fonts, hairline, useThemeColors } from "@/lib/theme";

export default function WeekScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const focused = useIsFocused();
  const { loaded, sessions, goalHours } = useTracker();
  const today = dayKey(useNow("minute"));

  const done = weekMinutes(sessions, today);
  const goalMinutes = goalHours * 60;
  const progress = Math.min(1, done / goalMinutes);
  const lanes = minutesBySubject(sessions, today);
  const longest = Math.max(1, ...lanes.map((l) => l.minutes));
  const weakest = weakestSubject(sessions);
  const messages = alerts(sessions, goalHours, today);
  const days = minutesByDay(sessions, today);
  const best = days.reduce((a, b) => (b.minutes > a.minutes ? b : a), days[0] ?? { date: today, minutes: 0 });
  const hasSamples = sessions.some((s) => s.sample);

  return (
    <View className="flex-1 bg-background">
      {focused ? <StatusBar style="light" /> : null}
      {/* The track's blue behind the status bar, where iOS insets the scroll content. */}
      <View className="absolute left-0 right-0 top-0 bg-track" style={{ height: insets.top }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: clearance + 32 }}>
        <View className="bg-track px-margin pb-group" style={{ paddingTop: Platform.OS === "ios" ? 0 : insets.top }}>
          <View style={readable}>
            <View className="flex-row items-center justify-between">
              <Text className="text-[15px] leading-[20px] text-track-foreground/80">{formatWeekRange(today)}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Settings"
                onPress={() => router.push("/settings")}
                className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
              >
                <SymbolView {...symbolProps("gearshape")} size={24} tintColor={colors.trackForeground} />
              </Pressable>
            </View>

            {loaded ? (
              <Figure
                value={formatDuration(done)}
                size={92}
                color={colors.trackForeground}
                label={`${formatDuration(done)} studied in the last 7 days`}
              />
            ) : (
              <View className="my-stack h-[92px] w-[220px] rounded-control bg-track-foreground/20" />
            )}
            <Text className="text-[17px] leading-[22px] text-track-foreground/90">of {goalHours} h this week</Text>

            {/* Progress drawn as a lane of the track: two lane lines, the distance run filled in, the finish at the end. */}
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel="Progress towards your weekly target"
              accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
              className="mt-inset h-[26px] flex-row border-track-foreground/60"
              style={{ borderTopWidth: hairline, borderBottomWidth: hairline, borderRightWidth: 3 }}
            >
              <View className="my-[5px] rounded-r-full bg-track-foreground" style={{ width: `${progress * 100}%`, minWidth: done > 0 ? 6 : 0 }} />
            </View>
          </View>
        </View>

        <View className="px-margin pt-group" style={readable}>
          {messages.length > 0 && loaded ? (
            <View className="gap-item">
              {messages.map((message) => (
                <View key={message.id} className="flex-row gap-item">
                  <SymbolView
                    {...symbolProps(message.symbol)}
                    size={22}
                    tintColor={message.symbol === "checkmark.circle" ? colors.success : colors.primary}
                    style={{ width: 22, height: 22 }}
                  />
                  <Text className="flex-1 text-[17px] leading-[22px] text-foreground">{message.text}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <Text className="mb-item mt-group text-[22px] font-semibold leading-[28px] text-foreground">By subject</Text>
          {lanes.length === 0 ? (
            <View className="gap-item">
              <Text className="text-[17px] leading-[22px] text-muted-foreground">
                {loaded ? "Nothing logged in the last 7 days." : " "}
              </Text>
              {loaded ? <Button onPress={() => router.push("/session")}>Log a session</Button> : null}
            </View>
          ) : (
            <View className="gap-item">
              {lanes.map((lane, i) => (
                <Pressable
                  key={lane.subject}
                  accessibilityRole="button"
                  accessibilityLabel={`${lane.subject}, ${formatDuration(lane.minutes)} this week${weakest?.subject === lane.subject ? ", weakest subject" : ""}. Show its sessions.`}
                  onPress={() => router.navigate({ pathname: "/log", params: { subject: lane.subject } })}
                  className="min-h-[56px] justify-center gap-inline active:opacity-70"
                >
                  <View className="flex-row items-baseline justify-between gap-item">
                    <Text className="flex-1 text-[17px] leading-[22px] text-foreground">
                      {lane.subject}
                      {weakest?.subject === lane.subject ? <Text className="text-[15px] text-muted-foreground">   weakest</Text> : null}
                    </Text>
                    <Text className="text-[17px] font-semibold leading-[22px] text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                      {formatDuration(lane.minutes)}
                    </Text>
                  </View>
                  <View className="h-[26px] rounded-[6px] bg-primary/10">
                    <View
                      className="h-[26px] justify-center rounded-[6px] bg-primary pl-stack"
                      style={{ width: `${(lane.minutes / longest) * 100}%`, minWidth: 26 }}
                    >
                      <Text style={{ fontFamily: fonts.figure, fontSize: 17, lineHeight: 22, color: colors.primaryForeground }}>{i + 1}</Text>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          <Text className="mb-item mt-group text-[22px] font-semibold leading-[28px] text-foreground">Day by day</Text>
          <BarChart
            data={days.map((d) => ({ x: `${weekdayLong(d.date)}`, y: d.minutes, tick: weekdayShort(d.date) }))}
            color={colors.primary}
            unit="min"
            unitSpoken="minutes"
            label="Daily average"
            selectedLabel="Studied"
            value={Math.round(done / 7)}
            goal={{ value: Math.round(goalMinutes / 7), label: "Goal" }}
            partial
            height={180}
            summary={
              done > 0
                ? `Your longest day was ${weekdayLong(best.date)}, with ${formatDuration(best.minutes)}.`
                : "No study time in the last 7 days."
            }
            accessibilityLabel="Minutes studied on each of the last 7 days"
          />

          {hasSamples ? (
            <View className="mt-group">
              <SampleNote />
            </View>
          ) : null}
        </View>
      </ScrollView>
      <TabActionFab action={tabAction} />
    </View>
  );
}
