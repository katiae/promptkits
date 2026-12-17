import { describe, expect, it } from "vitest";
import { internalOrigin, TRUSTED_PARENT_ORIGIN_JS } from "./trusted-origins";
import { withTheme } from "./ds-theme";

describe("internal background calls", () => {
  it("only ever target this project's own addresses", () => {
    expect(internalOrigin("https://promptkits.dev/_serverFn/x")).toBe("https://promptkits.dev");
    expect(internalOrigin("https://id-preview--d309a11b-8362-450b-b66c-038be6d2b3f8.lovable.app/x")).toBe("https://id-preview--d309a11b-8362-450b-b66c-038be6d2b3f8.lovable.app");
    expect(internalOrigin("http://localhost:8080/x")).toBe("http://localhost:8080");
    expect(internalOrigin("https://evil.example/x")).toBe("https://promptkits.dev");
    expect(internalOrigin("https://evil.lovable.app/x")).toBe("https://promptkits.dev");
    expect(internalOrigin("https://promptkits.dev.evil.example/x")).toBe("https://promptkits.dev");
    expect(internalOrigin("http://promptkits.dev/x")).toBe("https://promptkits.dev");
    expect(internalOrigin("not a url")).toBe("https://promptkits.dev");
  });
});

describe("preview theme messages", () => {
  const trusted = new Function(`return ${TRUSTED_PARENT_ORIGIN_JS}`)() as (o: unknown) => boolean;
  it("are accepted only from the site and its previews", () => {
    expect(trusted("https://promptkits.dev")).toBe(true);
    expect(trusted("https://www.promptkits.dev")).toBe(true);
    expect(trusted("https://id-preview--abc.lovable.app")).toBe(true);
    expect(trusted("https://evil.example")).toBe(false);
    expect(trusted("https://promptkits.dev.evil.example")).toBe(false);
    expect(trusted("http://x.lovable.app")).toBe(false);
    expect(trusted("null")).toBe(false);
  });
  it("the injected preview bridge checks the sender's site", () => {
    const script = withTheme("<html><body></body></html>").match(/<script data-preview-theme-bridge>([\s\S]*?)<\/script>/)?.[1] ?? "";
    expect(script).toContain("trusted(e.origin)");
    expect(() => new Function(script)).not.toThrow();
  });
});
