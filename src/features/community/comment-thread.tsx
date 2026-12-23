"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import type { PersonComment } from "@/db/types";
import { Avatar } from "@/features/profile/avatar";
import { sendChange } from "@/lib/http/send-change";
import { useJson } from "@/lib/http/use-json";

import { COMMENT_MAX } from "./comment";
import type { CommentPage } from "./people";
import { QUIET_ACTION, SafetyActions } from "./safety-actions";

type CommentThreadProps = {
  username: string;
  /** The night it is about, or null for the profile as a whole. */
  sessionId: string | null;
  canComment: boolean;
  isYou: boolean;
};

const WRITTEN: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" };

/** Comments on a profile or on one night, newest first, always read fresh. */
export function CommentThread({ username, sessionId, canComment, isYou }: CommentThreadProps) {
  const router = useRouter();
  const [version, setVersion] = useState(0);
  const changed = () => {
    setVersion((count) => count + 1);
    router.refresh();
  };
  return (
    <div>
      {canComment ? <CommentForm username={username} sessionId={sessionId} isYou={isYou} onSaved={changed} /> : <p className="type-body text-muted-foreground">Comments are turned off on this profile.</p>}
      <CommentList username={username} sessionId={sessionId} before={null} version={version} onChanged={changed} />
    </div>
  );
}

function CommentForm({ username, sessionId, isYou, onSaved }: Pick<CommentThreadProps, "username" | "sessionId" | "isYou"> & { onSaved: () => void }) {
  const id = useId();
  const [body, setBody] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (isSaving) return;
    if (body.trim() === "") {
      setProblem("Write something first.");
      document.getElementById(id)?.focus();
      return;
    }
    startSaving(async () => {
      const result = await sendChange("POST", `/api/people/${username}/comments`, { body, sessionId });
      startSaving(() => {
        setProblem(result.ok ? null : result.message);
        if (!result.ok) return;
        setBody("");
        onSaved();
      });
    });
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor={id} className="type-label mb-1.5 block font-semibold">
        {isYou ? "Write a reply" : "Leave some advice"}
      </label>
      <textarea
        id={id}
        rows={2}
        maxLength={COMMENT_MAX}
        value={body}
        onChange={(event) => {
          setBody(event.target.value);
          setProblem(null);
        }}
        aria-invalid={problem !== null || undefined}
        aria-describedby={`${id}-problem`}
        className="block w-full resize-y rounded-md border border-input bg-background-secondary px-3 py-2.5 text-base text-foreground md:text-sm"
      />
      <div className="mt-2 flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        <p id={`${id}-problem`} role="alert" className="type-label mr-auto text-pretty text-destructive empty:hidden">
          {problem}
        </p>
        <Button type="submit" variant="secondary" aria-disabled={isSaving}>
          {isSaving ? "Posting" : "Post comment"}
        </Button>
      </div>
    </form>
  );
}

type CommentListProps = Pick<CommentThreadProps, "username" | "sessionId"> & { before: string | null; version: number; onChanged: () => void };

/** One page of comments. The next one is another list under it. */
function CommentList({ username, sessionId, before, version, onChanged }: CommentListProps) {
  const [showsOlder, setShowsOlder] = useState(false);
  const query = new URLSearchParams();
  if (sessionId) query.set("session", sessionId);
  if (before) query.set("before", before);
  const { data, error, retry } = useJson<CommentPage>(`/api/people/${username}/comments?${query}`, version);

  if (!data) {
    return (
      <div role={error ? "alert" : "status"} className="type-body mt-4 text-muted-foreground">
        <p>{error ?? "Loading comments"}</p>
        {error ? (
          <Button variant="secondary" className="mt-3" onClick={retry}>
            Try again
          </Button>
        ) : null}
      </div>
    );
  }
  const last = data.comments.at(-1);
  if (!last) return before ? null : <p className="type-body mt-4 text-muted-foreground">No comments yet.</p>;
  return (
    <>
      <ul className="mt-4">
        {data.comments.map((comment) => (
          <Comment key={comment.id} comment={comment} onChanged={onChanged} />
        ))}
      </ul>
      {!data.hasMore ? null : showsOlder ? (
        <CommentList username={username} sessionId={sessionId} before={last.created_at} version={version} onChanged={onChanged} />
      ) : (
        <Button variant="secondary" className="mt-2" onClick={() => setShowsOlder(true)}>
          Older comments
        </Button>
      )}
    </>
  );
}

function Comment({ comment, onChanged }: { comment: PersonComment; onChanged: () => void }) {
  const { author_name: name, author_username: username } = comment;
  return (
    <li className="flex gap-3 border-t py-3.5">
      <Avatar id={comment.author_avatar_id} name={name} className="size-9" />
      <div className="min-w-0 flex-1">
        <p className="type-body flex flex-wrap items-baseline gap-x-3">
          {username ? (
            <Link href={`/people/${username}`} className="font-semibold wrap-anywhere underline decoration-transparent underline-offset-4 hover:decoration-foreground">
              {name}
            </Link>
          ) : (
            <span className="font-semibold wrap-anywhere">{name}</span>
          )}
          {comment.is_owner ? <span className="type-label text-muted-foreground">Owner of this profile</span> : null}
          <time dateTime={comment.created_at} className="type-data text-muted-foreground">
            {new Date(comment.created_at).toLocaleString("en-US", WRITTEN)}
          </time>
        </p>
        <p className="type-body mt-0.5 text-pretty wrap-anywhere whitespace-pre-line">{comment.body}</p>
        <div className="flex flex-wrap items-center gap-x-4">
          {comment.can_delete ? <DeleteComment id={comment.id} onDeleted={onChanged} /> : null}
          {comment.is_yours ? null : <SafetyActions target={{ username: null, commentId: comment.id }} name={name} look="text" onBlocked={onChanged} />}
        </div>
      </div>
    </li>
  );
}

/** Asks once more in place: a deleted comment can't be brought back. */
function DeleteComment({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const [isAsking, setIsAsking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isDeleting, startDeleting] = useTransition();

  function confirm() {
    if (isDeleting) return;
    startDeleting(async () => {
      const result = await sendChange("DELETE", `/api/comments/${id}`);
      startDeleting(() => {
        if (result.ok) onDeleted();
        else setProblem(result.message);
      });
    });
  }

  if (!isAsking) {
    return (
      <button type="button" className={QUIET_ACTION} onClick={() => setIsAsking(true)}>
        Delete
      </button>
    );
  }
  return (
    <p className="type-label flex flex-wrap items-center gap-x-4">
      <span role="alert" className={problem ? "text-destructive" : undefined}>
        {problem ?? "Delete this comment for good?"}
      </span>
      <button type="button" autoFocus className={`${QUIET_ACTION} text-destructive hover:text-destructive`} aria-disabled={isDeleting} onClick={confirm}>
        {isDeleting ? "Deleting" : "Delete"}
      </button>
      <button type="button" className={QUIET_ACTION} onClick={() => setIsAsking(false)}>
        Keep it
      </button>
    </p>
  );
}
