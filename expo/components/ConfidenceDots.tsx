import { View } from "react-native";

/** Five small marks, as many filled as the confidence recorded for a session. */
export function ConfidenceDots({ value }: { value: number }) {
  return (
    <View className="flex-row gap-inline" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[1, 2, 3, 4, 5].map((n) => (
        <View key={n} className={n <= value ? "h-[7px] w-[7px] rounded-full bg-primary" : "h-[7px] w-[7px] rounded-full bg-border"} />
      ))}
    </View>
  );
}
