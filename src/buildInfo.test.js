import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { formatBuildTimestamp, getBuildInfo } from "./buildInfo.js";

describe("UX-04: App Version & Last Updated Timestamp", () => {
  it("formats a valid ISO build timestamp into a readable date and time", () => {
    // Setup
    const isoTimestamp = "2026-12-05T20:10:00.000Z";
    const locale = "en-US";

    // Execute
    const formatted = formatBuildTimestamp(isoTimestamp, locale);

    // Assert
    assert.ok(formatted.includes("2026"));
    assert.ok(formatted.includes("Dec"));

    // Teardown
    // Pure function; no external state to clean up
  });

  it("falls back to 'Dev build' when build timestamp is empty", () => {
    // Setup
    const emptyTimestamp = "";

    // Execute
    const result = formatBuildTimestamp(emptyTimestamp);

    // Assert
    assert.equal(result, "Dev build");

    // Teardown
    // Pure function; no external state to clean up
  });

  it("falls back to 'Dev build' when build timestamp is invalid", () => {
    // Setup
    const invalidTimestamp = "not-a-date";

    // Execute
    const result = formatBuildTimestamp(invalidTimestamp);

    // Assert
    assert.equal(result, "Dev build");

    // Teardown
    // Pure function; no external state to clean up
  });

  it("adds a 'v' prefix when version string lacks one", () => {
    // Setup
    const unprefixed = "0.1.0";

    // Execute
    const info = getBuildInfo(unprefixed, "");

    // Assert
    assert.equal(info.version, "v0.1.0");

    // Teardown
    // Pure function; no external state to clean up
  });

  it("preserves a single 'v' prefix when version string already has one", () => {
    // Setup
    const prefixed = "v0.2.0";

    // Execute
    const info = getBuildInfo(prefixed, "");

    // Assert
    assert.equal(info.version, "v0.2.0");

    // Teardown
    // Pure function; no external state to clean up
  });

  it("formats the version declared in package.json cleanly", async () => {
    // Setup
    const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));

    // Execute
    const info = getBuildInfo(pkg.version);

    // Assert
    assert.equal(info.version, `v${pkg.version}`);

    // Teardown
    // Pure function; no external state to clean up
  });
});
