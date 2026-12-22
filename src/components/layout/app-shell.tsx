import { LogoMark, Wordmark } from "./logo";
import { MobileNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";
import { ThemeToggle } from "./theme-toggle";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="type-body sr-only rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-20"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-14 items-center gap-2.5 border-b bg-background-secondary px-4 md:hidden">
          <LogoMark className="size-5" />
          <Wordmark />
          <ThemeToggle className="ml-auto" />
        </div>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-6 pb-28 outline-none sm:px-6 md:pb-12 lg:px-8 lg:pt-8">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
