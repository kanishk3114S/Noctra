"use client";

import { Button } from "@/components/ui/button";

import "./globals.css";

/** Shown when the root layout itself fails, so it brings its own document and uses no app fonts. */
export default function GlobalError({ reset }: { error: unknown; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif" }}>
        <title>Something went wrong | NOCTRA</title>
        <main role="alert" className="grid min-h-dvh place-content-center justify-items-start gap-3 p-6">
          <h1 className="type-title" style={{ fontFamily: "inherit" }}>
            Something went wrong
          </h1>
          <p className="type-body max-w-sm text-muted-foreground">NOCTRA couldn&apos;t open this page. Everything you saved is still there.</p>
          <Button className="mt-3" onClick={() => reset()}>
            Try again
          </Button>
        </main>
      </body>
    </html>
  );
}
