import { notFound } from "next/navigation";
import { Shell } from "@/ui/Shell";
import {
  isToolSection,
  sectionNames,
  toolSections,
  type ToolSection,
} from "@/ui/sections";
import type { ComponentType } from "react";

const pages = {
  assistant: () => import("@/features/Assistant"),
  planner: () => import("@/features/Planner"),
  indoor: () => import("@/features/Indoor"),
  family: () => import("@/features/Family"),
  travel: () => import("@/features/Travel"),
  impact: () => import("@/features/Impact"),
  community: () => import("@/features/Community"),
  settings: () => import("@/features/Settings"),
} satisfies Record<ToolSection, () => Promise<{ default: ComponentType }>>;

export const dynamicParams = false;
export function generateStaticParams() {
  return toolSections.map((section) => ({ section }));
}
type Props = { params: Promise<{ section: string }> };
export async function generateMetadata({ params }: Props) {
  const { section } = await params;
  return { title: isToolSection(section) ? sectionNames[section].en : "Page unavailable" };
}
export default async function ToolPage({ params }: Props) {
  const { section } = await params;
  if (!isToolSection(section)) notFound();
  const Page = (await pages[section]()).default;
  return (
    <Shell section={section}>
      <Page />
    </Shell>
  );
}
