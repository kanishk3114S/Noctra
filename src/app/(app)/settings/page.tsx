import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { Panel, PanelHeader, PanelTitle } from "@/components/shared/panel";
import { DEFAULT_SLEEP_TARGET_MINUTES, formatDuration } from "@/features/sleep/night";

export const metadata: Metadata = { title: "Settings" };

const DEFAULTS = [
  { name: "Sleep target", value: formatDuration(DEFAULT_SLEEP_TARGET_MINUTES) },
  { name: "Week starts on", value: "Sunday" },
  { name: "Theme", value: "Midnight" },
];

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <Panel className="max-w-2xl">
        <PanelHeader>
          <PanelTitle>Defaults</PanelTitle>
          <p className="type-label text-muted-foreground">Editable once you can sign in</p>
        </PanelHeader>
        <dl>
          {DEFAULTS.map(({ name, value }) => (
            <div key={name} className="type-body flex items-center justify-between gap-4 border-t py-3">
              <dt className="text-muted-foreground">{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </>
  );
}
