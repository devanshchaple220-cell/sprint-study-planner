import { Text, View } from "react-native";

import { fonts } from "@/lib/theme";

/**
 * A duration set the way a track scoreboard sets a time: big condensed digits with small units on the same baseline.
 * `parts` is what `formatDuration` gives, split on spaces: ["5", "h", "35", "m"].
 */
export function Figure({ value, size, color, label }: { value: string; size: number; color: string; label: string }) {
  const parts = value.split(" ");
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label} style={{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap" }}>
      {parts.map((part, i) => {
        const unit = /^[a-z]+$/i.test(part);
        return (
          <Text
            key={i}
            style={{
              fontFamily: unit ? fonts.figureMedium : fonts.figure,
              fontSize: unit ? Math.round(size * 0.36) : size,
              lineHeight: Math.round(size * 1.16),
              letterSpacing: unit ? 0 : -size * 0.01,
              color,
              opacity: unit ? 0.8 : 1,
              marginRight: unit ? size * 0.14 : size * 0.05,
              fontVariant: ["tabular-nums"],
            }}
          >
            {part}
          </Text>
        );
      })}
    </View>
  );
}
