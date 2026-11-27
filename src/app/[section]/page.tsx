import { notFound } from "next/navigation";
import { Shell } from "@/ui/Shell";
import { createElement } from "react";

const pages = {
  assistant: {
    title: "AI Assistant",
    load: () => import("@/features/Assistant"),
  },
  planner: { title: "Daily Planner", load: () => import("@/features/Planner") },
  indoor: { title: "Indoor Air", load: () => import("@/features/Indoor") },
  family: { title: "Family Care", load: () => import("@/features/Family") },
  travel: {
    title: "Sustainable Travel",
    load: () => import("@/features/Travel"),
  },
  impact: { title: "Impact Tracker", load: () => import("@/features/Impact") },
  community: { title: "Community", load: () => import("@/features/Community") },
  settings: { title: "Settings", load: () => import("@/features/Settings") },
};
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(pages).map((section) => ({ section }));
}
type Props = { params: Promise<{ section: string }> };
const isPage = (s: string): s is keyof typeof pages => Object.hasOwn(pages, s);
export async function generateMetadata({ params }: Props) {
  const { section } = await params;
  return { title: isPage(section) ? pages[section].title : "Page unavailable" };
}
export default async function ToolPage({ params }: Props) {
  const { section } = await params;
  if (!isPage(section)) notFound();
  const Page = (await pages[section].load()).default;
  return <Shell section={section}>{createElement(Page)}</Shell>;
}
