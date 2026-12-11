"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadUtilsContext() {
  const ctx = {
    console,
    Math,
    Date,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    JSON,
    Intl,
    URL,
    IST_TIMEZONE: "Asia/Kolkata",
    IST_OFFSET_MS: 19800000,
    EMPTY_WORKSPACE: {
      properties: [],
      flats: [],
      bills: [],
      renterHistory: [],
      expenses: [],
      messages: [],
      notifications: [],
      usedUniqueIds: [],
      usedUniqueIdRecords: [],
    },
    EMPTY_RESET_CHECKLIST: { fan: 0, light: 0, ac: 0, geyser: 0, keys: 0 },
  };
  vm.createContext(ctx);
  const src = fs.readFileSync(path.join(__dirname, "..", "js", "utils.js"), "utf8");
  vm.runInContext(src, ctx, { filename: "js/utils.js" });
  return ctx;
}

const utils = loadUtilsContext();

test("Active renter is first, then renter right before active, down to first/oldest renter at the bottom", () => {
  const property = { id: "prop_1", name: "Sunrise Residency" };
  const flat = {
    id: "flat_1",
    propertyId: "prop_1",
    flatName: "Flat 101",
    renterName: "Amit Kumar",
    renterStatus: "Active",
    uniqueId: "RNT-004",
    renterId: "RNT-004",
    joinDate: "2026-06-01",
  };
  const renterHistory = [
    {
      id: "h_first",
      flatId: "flat_1",
      renterName: "First Renter",
      status: "Left",
      uniqueId: "RNT-001",
      joinDate: "2023-01-01",
      endDate: "2024-01-15",
    },
    {
      id: "h_second",
      flatId: "flat_1",
      renterName: "Second Renter",
      status: "Left",
      uniqueId: "RNT-002",
      joinDate: "2024-02-01",
      endDate: "2025-02-01",
    },
    {
      id: "h_before_active",
      flatId: "flat_1",
      renterName: "Sonal Mehta",
      status: "Shifted",
      uniqueId: "RNT-003",
      joinDate: "2025-02-15",
      shiftedDate: "2026-05-15",
    },
    {
      id: "h_active",
      flatId: "flat_1",
      renterName: "Amit Kumar",
      status: "Active",
      uniqueId: "RNT-004",
      joinDate: "2026-06-01",
    },
    {
      id: "h_other_flat",
      flatId: "flat_2",
      renterName: "Other",
      status: "Active",
      uniqueId: "RNT-099",
    },
  ];

  const ordered = utils.buildOrderedRenterHistoryEntries(property, flat, renterHistory);
  assert.deepEqual(
    Array.from(ordered, (x) => x.id),
    ["h_active", "h_before_active", "h_second", "h_first"]
  );
});

test("Synthetic live active occupant appears at the top with past renters sorted newest-to-oldest including DD-MM-YYYY dates", () => {
  const property = { id: "prop_1", name: "Sunrise Residency" };
  const flat = {
    id: "flat_1",
    propertyId: "prop_1",
    flatName: "Flat 101",
    renterName: "Neha Kapoor",
    renterStatus: "Active",
    uniqueId: "RNT-010",
    renterId: "RNT-010",
    joinDate: "2026-07-01",
  };
  const renterHistory = [
    {
      id: "h_oldest",
      flatId: "flat_1",
      renterName: "First Tenant",
      status: "Left",
      uniqueId: "RNT-008",
      joinDate: "10-01-2024",
      endDate: "30-11-2024",
    },
    {
      id: "h_recent",
      flatId: "flat_1",
      renterName: "Previous Tenant",
      status: "Shifted",
      uniqueId: "RNT-009",
      joinDate: "05-12-2024",
      shiftedDate: "25-06-2026",
    },
  ];

  const ordered = utils.buildOrderedRenterHistoryEntries(property, flat, renterHistory);
  assert.deepEqual(
    Array.from(ordered, (x) => x.id),
    ["live_flat_1", "h_recent", "h_oldest"]
  );
  assert.equal(ordered[0].status, "Active");
});

test("Same-day departures tie-break by archivedAtMs descending and vacant flat sorts past renters newest-to-oldest", () => {
  const property = { id: "prop_1", name: "Sunrise Residency" };
  const flat = {
    id: "flat_1",
    propertyId: "prop_1",
    flatName: "Flat 101",
    renterName: "",
    renterStatus: "Vacant",
  };
  const renterHistory = [
    {
      id: "h_early",
      flatId: "flat_1",
      renterName: "Early",
      status: "Left",
      uniqueId: "RNT-001",
      joinDate: "2025-01-01",
      endDate: "2025-06-01",
      archivedAtMs: 1700000001000,
    },
    {
      id: "h_later_same_day",
      flatId: "flat_1",
      renterName: "Later Same Day",
      status: "Left",
      uniqueId: "RNT-002",
      joinDate: "2025-01-01",
      endDate: "2025-06-01",
      archivedAtMs: 1700000099000,
    },
  ];

  const ordered = utils.buildOrderedRenterHistoryEntries(property, flat, renterHistory);
  assert.deepEqual(
    Array.from(ordered, (x) => x.id),
    ["h_later_same_day", "h_early"]
  );
});
