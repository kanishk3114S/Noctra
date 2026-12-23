"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Avatar } from "@/features/profile/avatar";
import { type ChangeResult, sendChange } from "@/lib/http/send-change";

import { shrinkPicture } from "./shrink-picture";

const URL = "/api/profile/avatar";
const UNREADABLE: ChangeResult = { ok: false, message: "This file can't be read as a picture. Try a JPEG or PNG." };

/** Saves as soon as a picture is chosen, apart from the form around it. */
export function AvatarField({ id, name }: { id: string | null; name: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  function save(change: () => Promise<ChangeResult>) {
    if (isSaving) return;
    startSaving(async () => {
      const result = await change();
      startSaving(() => {
        setProblem(result.ok ? null : result.message);
        if (result.ok) router.refresh();
      });
    });
  }

  function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Lets the same file be chosen again after a failure.
    event.target.value = "";
    if (!file) return;
    save(async () => {
      const picture = await shrinkPicture(file);
      return picture ? sendChange("PUT", URL, picture) : UNREADABLE;
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar id={id} name={name} className="size-20 text-3xl" />
      <div>
        <div className="flex flex-wrap gap-2">
          <input ref={inputRef} type="file" accept="image/*" tabIndex={-1} aria-label="Profile picture" onChange={choose} className="sr-only" />
          <Button variant="secondary" aria-disabled={isSaving} onClick={() => inputRef.current?.click()}>
            {isSaving ? "Saving" : id ? "Change picture" : "Add a picture"}
          </Button>
          {id ? (
            <Button variant="ghost" aria-disabled={isSaving} onClick={() => save(() => sendChange("DELETE", URL))}>
              Remove
            </Button>
          ) : null}
        </div>
        <p role={problem ? "alert" : undefined} className={problem ? "type-label mt-1.5 text-destructive" : "type-label mt-1.5 text-muted-foreground"}>
          {problem ?? "The middle square is used."}
        </p>
      </div>
    </div>
  );
}
