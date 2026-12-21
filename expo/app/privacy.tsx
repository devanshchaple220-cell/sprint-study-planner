import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/Text";
import { readable } from "@/lib/layout";

const SECTIONS: { title: string; text: string }[] = [
  {
    title: "Your study sessions",
    text: "The sessions you log, your weekly target, your last study plan and your quiz answers are saved on this phone only. They are not sent to us. Deleting the app removes them.",
  },
  {
    title: "Study plans and quizzes",
    text: "When you ask for a plan, the topic or syllabus you paste and the number of days are sent to our server and to an AI model, which writes the plan and the questions. We do not store that text or the result on our server.",
  },
  {
    title: "Your account",
    text: "Making a plan needs an account. It holds the email address or the Google or Lovable account you sign in with, and your name if that account shares it. We use it only to sign you in.",
  },
  {
    title: "Deleting your account",
    text: "You can delete your account at any time in Settings, under Account. Sessions saved on this phone stay until you clear them or delete the app.",
  },
];

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="gap-group px-margin pt-inset"
      contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + 32 }}
    >
      {SECTIONS.map((section) => (
        <View key={section.title} className="gap-stack">
          <Text className="text-[22px] font-semibold leading-[28px] text-foreground">{section.title}</Text>
          <Text className="text-[17px] leading-[22px] text-foreground">{section.text}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
