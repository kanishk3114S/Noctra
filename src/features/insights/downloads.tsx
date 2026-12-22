"use client";

import { Download } from "lucide-react";
import { useState, useTransition } from "react";

import { Panel, PanelTitle } from "@/components/shared/panel";
import { Button } from "@/components/ui/button";
import { SIGNED_OUT } from "@/lib/http/messages";

const FILES = [
  { kind: "sleep", label: "Sleep" },
  { kind: "goals", label: "Goals" },
] as const;

/** Saves a file, or says why it couldn't. A plain link would leave the page on an error. */
async function save(kind: string): Promise<string | null> {
  try {
    const response = await fetch(`/api/export/${kind}`);
    if (!response.ok) return response.status === 401 ? SIGNED_OUT : "The file couldn't be made. Try again in a moment.";
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = `noctra-${kind}.csv`;
    link.click();
    // Freed a little later: some browsers start reading only after the click returns.
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return null;
  } catch {
    return "The file couldn't be downloaded. Check your connection and try again.";
  }
}

export function Downloads() {
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();
  return (
    <Panel aria-labelledby="download-title" className="flex animate-rise flex-wrap items-center justify-between gap-x-8 gap-y-4">
      <div className="max-w-md">
        <PanelTitle id="download-title">Take it with you</PanelTitle>
        <p className="type-body mt-1 text-pretty text-muted-foreground">Everything you ever recorded, notes included, as CSV files for Excel, Sheets or Numbers.</p>
        <p role="alert" className="type-body mt-2 text-destructive empty:hidden">
          {problem}
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        {FILES.map(({ kind, label }) => (
          <Button
            key={kind}
            variant="secondary"
            aria-label={`Download ${label.toLowerCase()} as CSV`}
            aria-disabled={isSaving}
            onClick={() => {
              if (!isSaving) startSaving(async () => setProblem(await save(kind)));
            }}
          >
            <Download aria-hidden strokeWidth={1.5} />
            {label}
          </Button>
        ))}
      </div>
    </Panel>
  );
}
