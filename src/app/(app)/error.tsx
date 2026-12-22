"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="grid min-h-[60dvh] place-items-center">
      <EmptyState headingLevel="h1" title="This page couldn't load" description="Something went wrong on our side. Try again, and reload the page if it keeps happening.">
        <Button onClick={reset}>Try again</Button>
      </EmptyState>
    </div>
  );
}
