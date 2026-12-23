"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { Button, buttonVariants } from "@/components/ui/button";
import type { NewComment } from "@/db/types";
import { Avatar } from "@/features/profile/avatar";
import { plural } from "@/features/sleep/year-stats";
import { formatIsoDate } from "@/lib/dates/local-date";
import { sendChange } from "@/lib/http/send-change";

import { SafetyActions } from "./safety-actions";

const SHOWN = 3;

/** What others wrote since you last looked, newest first. Gone once marked as read. */
export function NewComments({ comments, username }: { comments: readonly NewComment[]; username: string | null }) {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  function markRead() {
    if (isSaving) return;
    startSaving(async () => {
      const result = await sendChange("PUT", "/api/profile/comments-seen", { until: comments[0].created_at });
      startSaving(() => {
        setProblem(result.ok ? null : result.message);
        if (result.ok) router.refresh();
      });
    });
  }

  return (
    <Panel aria-labelledby="new-comments-title">
      <PanelHeader className="mb-3">
        <PanelTitle id="new-comments-title">{plural(comments.length, "new comment")}</PanelTitle>
      </PanelHeader>
      <ul>
        {comments.slice(0, SHOWN).map((comment) => (
          <li key={comment.id} className="flex gap-3 border-t py-3">
            <Avatar id={comment.author_avatar_id} name={comment.author_name} className="size-9" />
            <div className="min-w-0">
              <p className="type-body">
                <span className="font-semibold wrap-anywhere">{comment.author_name}</span>
                <span className="text-muted-foreground">{comment.sleep_date ? ` on ${formatIsoDate(comment.sleep_date, { weekday: "long", month: "long", day: "numeric" })}` : " on your profile"}</span>
              </p>
              <p className="type-body line-clamp-3 text-pretty wrap-anywhere">{comment.body}</p>
              <div className="flex gap-x-4">
                <SafetyActions target={{ username: null, commentId: comment.id }} name={comment.author_name} look="text" />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3 border-t pt-4">
        <Button variant="secondary" aria-disabled={isSaving} onClick={markRead}>
          {isSaving ? "Saving" : "Mark as read"}
        </Button>
        {username ? (
          <Link href={`/people/${username}`} prefetch className={buttonVariants({ variant: "ghost" })}>
            Open your profile
          </Link>
        ) : null}
        <p role="alert" className="type-label text-destructive empty:hidden">
          {problem}
        </p>
      </div>
    </Panel>
  );
}
