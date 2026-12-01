// The GTM container id is read from the environment and ends up in a script and an iframe URL: accept only the
// documented shape, anything else (unset, empty, malformed) disables the integration.
export function gtmId(raw: unknown): string | undefined {
  return typeof raw === "string" && /^GTM-[A-Z0-9]+$/.test(raw) ? raw : undefined;
}
