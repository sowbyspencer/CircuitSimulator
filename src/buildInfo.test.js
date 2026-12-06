import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { formatBuildTimestamp, getBuildInfo } from "./buildInfo.js";

describe("UX-04: App Version & Last Updated Timestamp", () => {
  it("formats a valid ISO build timestamp into a readable date and time", () => {
    const formatted = formatBuildTimestamp("2026-12-05T20:10:00.000Z", "en-US");
    assert.ok(formatted.includes("2026"));
    assert.ok(formatted.includes("Dec"));
  });

  it("falls back cleanly when build timestamp is missing or invalid (e.g., unit test environment)", () => {
    assert.equal(formatBuildTimestamp(""), "Dev build");
    assert.equal(formatBuildTimestamp("not-a-date"), "Dev build");
  });

  it("normalizes version strings with a single 'v' prefix", () => {
    assert.equal(getBuildInfo("0.1.0", "").version, "v0.1.0");
    assert.equal(getBuildInfo("v0.2.0", "").version, "v0.2.0");
  });

  it("formats the version declared in package.json cleanly", async () => {
    const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
    const info = getBuildInfo(pkg.version);
    assert.equal(info.version, `v${pkg.version}`);
  });
});
