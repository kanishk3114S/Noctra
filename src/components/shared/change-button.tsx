"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { sendChange } from "@/lib/http/send-change";

type ChangeButtonProps = {
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  url: string;
  body?: unknown;
  label: string;
  pendingLabel: string;
  variant?: "secondary" | "destructiveSubtle";
  /** Asked in place before anything that can't be undone. */
  confirm?: string;
};

/** One button for one change, which then shows the page as it is now. */
export function ChangeButton({ method, url, body, label, pendingLabel, variant = "secondary", confirm }: ChangeButtonProps) {
  const router = useRouter();
  const [isAsking, setIsAsking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  function save() {
    if (isSaving) return;
    if (confirm && !isAsking) {
      setIsAsking(true);
      return;
    }
    startSaving(async () => {
      const result = await sendChange(method, url, body);
      startSaving(() => {
        setProblem(result.ok ? null : result.message);
        if (result.ok) router.refresh();
      });
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <span role="alert" className={problem ? "type-label text-destructive" : "type-label empty:hidden"}>
        {problem ?? (isAsking ? confirm : null)}
      </span>
      <Button variant={variant} aria-disabled={isSaving} onClick={save}>
        {isSaving ? pendingLabel : label}
      </Button>
      {isAsking && !isSaving ? (
        <Button variant="ghost" onClick={() => setIsAsking(false)}>
          Cancel
        </Button>
      ) : null}
    </div>
  );
}
