/** Hosts that count as this site; links to them stay in the same tab. */
const OWN_HOSTS = new Set(["fudio101.com", "www.fudio101.com"]);

/** True for an absolute http(s) URL that leaves fudio101.com. */
export function isExternal(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);
    return (protocol === "http:" || protocol === "https:") && !OWN_HOSTS.has(hostname);
  } catch {
    return false; // relative URL, e.g. "/cv"
  }
}

/** Attributes for an <a>: external links open in a new tab; `rel` (e.g. "me") is kept. */
export function linkAttrs(url: string, rel?: string): { target?: string; rel?: string } {
  if (!isExternal(url)) return rel ? { rel } : {};
  return { target: "_blank", rel: [rel, "noopener", "noreferrer"].filter(Boolean).join(" ") };
}
