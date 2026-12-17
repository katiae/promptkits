/** The site's own addresses. Kept in one place so every origin check agrees. */
export const SITE_ORIGIN = "https://promptkits.dev";
const PROJECT_ID = "d309a11b-8362-450b-b66c-038be6d2b3f8";
const OWN_HOSTS = ["promptkits.dev", "www.promptkits.dev", "promptkits.lovable.app"];

/**
 * Browser-side check, as source text, for scripts injected into sandboxed previews:
 * only the site itself (and its Lovable previews) may drive a preview.
 */
export const TRUSTED_PARENT_ORIGIN_JS =
  "function(o){return o==='https://promptkits.dev'||o==='https://www.promptkits.dev'||(typeof o==='string'&&o.indexOf('https://')===0&&o.slice(-12)==='.lovable.app')||o==='http://localhost:8080';}";

/**
 * Origin the server may call itself on. Never trusts an arbitrary request host:
 * anything that is not this project's own address falls back to the live site.
 */
export function internalOrigin(requestUrl: string): string {
  try {
    const url = new URL(requestUrl);
    const host = url.hostname;
    if (url.protocol === "http:" && (host === "localhost" || host === "127.0.0.1")) return url.origin;
    if (url.protocol !== "https:") return SITE_ORIGIN;
    if (OWN_HOSTS.includes(host)) return url.origin;
    const preview = (host.endsWith(".lovable.app") || host.endsWith(".lovableproject.com")) && host.split(".")[0]!.endsWith(PROJECT_ID);
    return preview ? url.origin : SITE_ORIGIN;
  } catch {
    return SITE_ORIGIN;
  }
}
