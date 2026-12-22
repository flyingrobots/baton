// Timestamps in the live view print in UTC or in a local zone. The local
// zone comes from an injected resolver, so formatting never reads the
// process zone and tests can pin any IANA zone. Ages never pass through
// here: they come only from the caller's clock.

export type ZoneMode = "utc" | "local";
// Returns an IANA zone name, such as "America/Los_Angeles".
export type ZoneResolver = () => string;
export type Zone = { mode: ZoneMode; resolve: ZoneResolver };

export const UTC: Zone = { mode: "utc", resolve: () => "UTC" };

export const localZone = (resolve: ZoneResolver): Zone => ({
  mode: "local",
  resolve,
});

export const toggleZone = (zone: Zone): Zone => ({
  ...zone,
  mode: zone.mode === "utc" ? "local" : "utc",
});

export function parseZoneMode(value: string | undefined) {
  if (value === undefined) return "utc";
  const mode = value.toLowerCase();
  return mode === "utc" || mode === "local" ? mode : undefined;
}

function parts(t: number, zone: string) {
  const found = new Map(
    new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
      timeZoneName: "short",
    })
      .formatToParts(t)
      .map((p) => [p.type, p.value]),
  );
  return {
    time: `${found.get("hour")}:${found.get("minute")}:${found.get("second")}`,
    name: found.get("timeZoneName") ?? zone,
  };
}

export function clock(t: number | undefined, zone: Zone) {
  const utc = zone.mode === "utc";
  if (t === undefined) return utc ? "--:--:--Z" : "--:--:--";
  return utc
    ? new Date(t).toISOString().slice(11, 19) + "Z"
    : parts(t, zone.resolve()).time;
}

// The zone's name at instant `t`, so a daylight-saving change shows.
export function zoneLabel(t: number, zone: Zone) {
  return zone.mode === "utc"
    ? "TZ UTC"
    : `TZ local (${parts(t, zone.resolve()).name})`;
}
