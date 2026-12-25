import assert from "node:assert/strict";
import test from "node:test";
import { parseConfirmedUtcUnlock } from "../src/lib/validation/unlock";

const now = new Date("2026-12-25T00:00:00.000Z");

test("unlock configuration requires a matching explicit UTC confirmation", () => {
  assert.throws(() => parseConfirmedUtcUnlock(undefined, undefined, now));
  assert.throws(() => parseConfirmedUtcUnlock("2027-02-08T00:00:00.000Z", "2027-02-09T00:00:00.000Z", now));
  assert.throws(() => parseConfirmedUtcUnlock("2027-02-08T00:00:00+02:00", "2027-02-08T00:00:00+02:00", now));
  assert.throws(() => parseConfirmedUtcUnlock("2027-02-08T00:00:00.000Z", "2027-02-08T00:00:00.000Z", new Date("2027-02-08T00:00:00.000Z")));
  assert.equal(parseConfirmedUtcUnlock("2027-02-08T00:00:00.000Z", "2027-02-08T00:00:00.000Z", now).toISOString(), "2027-02-08T00:00:00.000Z");
});
