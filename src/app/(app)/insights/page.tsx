import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { WeekStudio } from "@/features/sleep/week-studio/week-studio";

export const metadata: Metadata = { title: "Insights" };

export default function InsightsPage() {
  return (
    <>
      <PageHeader title="Insights" description="An example week to explore, not your own nights. Charts from your sleep aren't built yet." />
      <WeekStudio />
    </>
  );
}
