import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <EmptyState headingLevel="h1" title="This page doesn't exist" description="The address may be mistyped, or the page may have moved.">
        <Link href="/dashboard" className={buttonVariants()}>
          Go to Overview
        </Link>
      </EmptyState>
    </main>
  );
}
