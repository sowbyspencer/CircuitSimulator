import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getVersionHistory } from "./versionHistory.js";

describe("UX-05: Interactive Version History Modal", () => {
  it("normalizes version prefixes and marks the active release as current", () => {
    const sample = [
      { version: "0.3.2", date: "2026-12-07", title: "Latest", highlights: { Added: ["Modal"] } },
      { version: "0.3.1", date: "2026-12-06", title: "Prev", highlights: { Added: ["Badge"] } },
    ];

    const entries = getVersionHistory("v0.3.2", sample);
    assert.equal(entries.length, 2);
    assert.equal(entries[0].displayVersion, "v0.3.2");
    assert.equal(entries[0].isCurrent, true);
    assert.equal(entries[1].displayVersion, "v0.3.1");
    assert.equal(entries[1].isCurrent, false);
  });

  it("sorts releases newest-first by semantic version even if input order varies", () => {
    const unsorted = [
      { version: "0.1.0", date: "2026-12-02", highlights: { Added: ["Init"] } },
      { version: "0.3.2", date: "2026-12-07", highlights: { Added: ["Modal"] } },
      { version: "0.2.0", date: "2026-12-04", highlights: { Added: ["Solver"] } },
    ];

    const entries = getVersionHistory("0.3.2", unsorted);
    assert.deepEqual(
      entries.map((e) => e.displayVersion),
      ["v0.3.2", "v0.2.0", "v0.1.0"],
    );
  });

  it("includes package.json's current version as the top entry in src/releases.json", async () => {
    const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
    const releases = JSON.parse(await readFile(new URL("./releases.json", import.meta.url), "utf8"));
    const entries = getVersionHistory(pkg.version, releases);

    assert.ok(entries.length >= 1);
    assert.equal(entries[0].displayVersion, `v${pkg.version}`);
    assert.equal(entries[0].isCurrent, true);
  });
});
