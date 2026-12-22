import { expect, test } from "bun:test";
import {
  UTC,
  clock,
  localZone,
  parseZoneMode,
  toggleZone,
  zoneLabel,
} from "../src/live/zone";

// Fixed instants. 2026-12-22T03:19:01Z, and both sides of the end of US
// daylight time on 2026-11-01 (02:00 PDT becomes 01:00 PST at 09:00Z).
const AT = 1797909541000;
const BEFORE_DST_END = Date.parse("2026-11-01T08:59:59Z");
const AFTER_DST_END = Date.parse("2026-11-01T09:00:00Z");

const pinned = (zone: string) => localZone(() => zone);
const LA = pinned("America/Los_Angeles");
const KOLKATA = pinned("Asia/Kolkata");

test("UTC is the default and keeps the existing Z clock", () => {
  expect(clock(AT, UTC)).toBe("03:19:01Z");
  expect(clock(undefined, UTC)).toBe("--:--:--Z");
  expect(zoneLabel(AT, UTC)).toBe("TZ UTC");
});

test("UTC never asks the resolver for the local zone", () => {
  const zone = {
    ...UTC,
    resolve: () => {
      throw new Error("resolved");
    },
  };
  expect(clock(AT, zone)).toBe("03:19:01Z");
  expect(zoneLabel(AT, zone)).toBe("TZ UTC");
});

test("local time uses the injected zone, not the process zone", () => {
  expect(clock(AT, LA)).toBe("19:19:01");
  expect(clock(AT, KOLKATA)).toBe("08:49:01");
  expect(clock(undefined, LA)).toBe("--:--:--");
});

test("the label names the local zone's offset at the instant shown", () => {
  expect(zoneLabel(AT, LA)).toBe("TZ local (PST)");
  expect(zoneLabel(AT, KOLKATA)).toBe("TZ local (GMT+5:30)");
});

test("a daylight-saving boundary changes the offset, not the instant", () => {
  expect(clock(BEFORE_DST_END, LA)).toBe("01:59:59");
  expect(zoneLabel(BEFORE_DST_END, LA)).toBe("TZ local (PDT)");
  expect(clock(AFTER_DST_END, LA)).toBe("01:00:00");
  expect(zoneLabel(AFTER_DST_END, LA)).toBe("TZ local (PST)");
  expect(clock(BEFORE_DST_END, UTC)).toBe("08:59:59Z");
  expect(clock(AFTER_DST_END, UTC)).toBe("09:00:00Z");
});

test("midnight prints as 00, never 24", () => {
  expect(clock(Date.parse("2026-12-22T08:00:00Z"), LA)).toBe("00:00:00");
});

test("the --tz flag accepts utc and local only", () => {
  expect(parseZoneMode(undefined)).toBe("utc");
  expect(parseZoneMode("utc")).toBe("utc");
  expect(parseZoneMode("UTC")).toBe("utc");
  expect(parseZoneMode("local")).toBe("local");
  expect(parseZoneMode("pst")).toBeUndefined();
});

test("the toggle switches modes and keeps the resolver", () => {
  const resolve = () => "Asia/Kolkata";
  const local = toggleZone({ mode: "utc", resolve });
  expect(local.mode).toBe("local");
  expect(local.resolve).toBe(resolve);
  expect(toggleZone(local).mode).toBe("utc");
});
