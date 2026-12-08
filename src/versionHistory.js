import defaultReleases from "./releases.json" with { type: "json" };

function parseSemver(version) {
  return String(version || "0.0.0")
    .replace(/^v/i, "")
    .split(".")
    .map((part) => Number.parseInt(part, 10) || 0);
}

function compareSemverDesc(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pb[i] ?? 0) - (pa[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function getVersionHistory(currentVersion, releases = defaultReleases) {
  const normalizedCurrent = String(currentVersion || "").replace(/^v/i, "");

  return [...releases]
    .sort((a, b) => compareSemverDesc(a.version, b.version))
    .map((entry) => {
      const cleanVersion = String(entry.version || "0.0.0").replace(/^v/i, "");
      return {
        ...entry,
        displayVersion: `v${cleanVersion}`,
        isCurrent: cleanVersion === normalizedCurrent,
        highlights: entry.highlights || {},
      };
    });
}
