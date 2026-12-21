import type { AndroidSymbol } from "expo-symbols";
import type { SFSymbol } from "sf-symbols-typescript";

import type { TabAction } from "@/components/tab-action-shared";

type Tab = {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
};

// The app's three places, in one list both tab layouts map over.
export const TABS: Tab[] = [
  { name: "index", title: "Week", sf: { default: "chart.bar", selected: "chart.bar.fill" }, md: "bar_chart", web: "bar_chart" },
  { name: "log", title: "Log", sf: { default: "list.bullet", selected: "list.bullet" }, md: "format_list_bulleted", web: "format_list_bulleted" },
  { name: "sprint", title: "Sprint", sf: { default: "bolt", selected: "bolt.fill" }, md: "bolt", web: "bolt" },
];

// The main create action, beside the tab bar.
export const tabAction: TabAction = { title: "Log session", sf: "plus", md: "add", web: "add", href: "/session" };
