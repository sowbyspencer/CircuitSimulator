/* global __APP_VERSION__, __BUILD_TIMESTAMP__ */

export function formatBuildTimestamp(isoString, locale = "en-US") {
  if (!isoString || typeof isoString !== "string") return "Dev build";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Dev build";

  return date.toLocaleString(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function getBuildInfo(
  rawVersion = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.0.0",
  rawTimestamp = typeof __BUILD_TIMESTAMP__ !== "undefined" ? __BUILD_TIMESTAMP__ : "",
) {
  const cleanVersion = String(rawVersion || "0.0.0").replace(/^v/i, "");
  return {
    version: `v${cleanVersion}`,
    rawTimestamp,
    formattedTimestamp: formatBuildTimestamp(rawTimestamp),
  };
}
