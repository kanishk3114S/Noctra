/** Every timezone the browser knows, for a `select` drawn only in the browser. */
export function TimezoneOptions({ current }: { current: string | null }) {
  const names = Intl.supportedValuesOf("timeZone");
  // Browsers may report an older name, such as Asia/Calcutta, that the list leaves out.
  const all = current === null || names.includes(current) ? names : [current, ...names];
  return all.map((name) => (
    <option key={name} value={name}>
      {name.replaceAll("_", " ")}
    </option>
  ));
}
