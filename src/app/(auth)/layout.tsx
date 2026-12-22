import Link from "next/link";

import { ForgetPages } from "@/components/layout/forget-pages";
import { LogoMark, Wordmark } from "@/components/layout/logo";
import { buildExampleYear, EXAMPLE_YEAR } from "@/features/landing/example-year";
import { MoonPoster } from "@/features/moon/moon-poster";

const EXAMPLE_LEVELS = buildExampleYear(EXAMPLE_YEAR).map(({ level }) => level);

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <ForgetPages />
      <main className="flex flex-col px-4 py-6 sm:px-8 lg:px-12">
        <Link href="/" aria-label="NOCTRA, home" className="flex h-11 w-fit items-center gap-2.5">
          <LogoMark className="size-6" />
          <Wordmark />
        </Link>
        <div className="mx-auto my-auto w-full max-w-sm py-12">{children}</div>
      </main>
      <aside data-sky="dusk" className="relative hidden overflow-clip bg-background text-foreground lg:block">
        <p className="type-section relative z-1 max-w-[13ch] p-12">Two times make a night.</p>
        <MoonPoster levels={EXAMPLE_LEVELS} className="absolute top-[30%] left-[18%] w-[max(100%,48rem)]" />
        <p className="type-label absolute bottom-6 left-12 z-1 bg-background px-2 py-1">The moon shows an example year</p>
      </aside>
    </div>
  );
}
