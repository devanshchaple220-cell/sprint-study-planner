import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { clearSamples, restoreSessions } from "@/lib/store";

/** Marks the example sessions once, beside the action that clears them. */
export function SampleNote() {
  const toast = useToast();
  return (
    <View className="flex-row flex-wrap items-center gap-stack">
      <Text className="text-[15px] leading-[20px] text-muted-foreground">Example sessions are shown.</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Clear example sessions"
        className="min-h-[44px] justify-center active:opacity-60"
        onPress={() => {
          const removed = clearSamples();
          toast.show({ message: "Example sessions cleared", action: { label: "Undo", onPress: () => restoreSessions(removed) } });
        }}
      >
        <Text className="text-[15px] font-semibold leading-[20px] text-primary">Clear them</Text>
      </Pressable>
    </View>
  );
}
