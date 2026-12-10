"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadPageFlatContext() {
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
    window: {},
    IST_TIMEZONE: "Asia/Kolkata",
    IST_OFFSET_MS: 19800000,
    MONTH_KEY_RE: /^(\d{4})-(0[1-9]|1[0-2])$/,
    DATE_RE: /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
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
    STORAGE_KEYS: { LOCAL_CONTACT_SETTINGS: "kh_contact_settings" },
    loadLocalFallback: (_k, defVal) => defVal,
    state: {
      workspace: { properties: [], flats: [], bills: [], renterHistory: [] },
      calcDraft: null,
      editingBill: null,
      monthPrevOverrides: {},
      monthCalcOverrides: {},
      landFd: {},
      adminPanel: { reminderDraft: {} },
    },
    loadFlatUtilityRates: () => ({ explicit: false, elec: 0, png: 0, water: 0 }),
    loadFlatRentSchedule: () => [],
  };
  vm.createContext(ctx);
  const utilsSrc = fs.readFileSync(path.join(__dirname, "..", "js", "utils.js"), "utf8");
  const pageFlatSrc = fs.readFileSync(path.join(__dirname, "..", "js", "page-flat.js"), "utf8");
  vm.runInContext(utilsSrc, ctx, { filename: "js/utils.js" });
  vm.runInContext(pageFlatSrc, ctx, { filename: "js/page-flat.js" });
  return ctx;
}

const ctx = loadPageFlatContext();

test("executeRenterReactivation preserves existing flat meter readings and lastReadingMonth", () => {
  const targetFlat = {
    id: "flat_1",
    propertyId: "prop_1",
    flatName: "Flat 101",
    renterName: "",
    renterStatus: "Vacant",
    lastElectricityReading: 1450,
    lastPngReading: 320,
    lastWaterReading: 85,
    lastReadingMonth: "November 2026",
  };
  const record = {
    id: "hist_1",
    flatId: "flat_1",
    propertyId: "prop_1",
    renterName: "Rahul Verma",
    status: "Left",
    uniqueId: "RNT-001",
    renterId: "RNT-001",
  };
  const res = ctx.executeRenterReactivation({
    record,
    targetFlat,
    targetProperty: { id: "prop_1", name: "Patan" },
    flats: [targetFlat],
    existingHistory: [record],
    joinDate: "2026-12-10",
    nowMs: 1796900000000,
  });

  assert.equal(res.ok, true);
  assert.equal(res.reactivatedFlat.lastElectricityReading, 1450);
  assert.equal(res.reactivatedFlat.lastPngReading, 320);
  assert.equal(res.reactivatedFlat.lastWaterReading, 85);
  assert.equal(res.reactivatedFlat.lastReadingMonth, "November 2026");
});

test("buildAssignedFlatWithRent preserves meter readings and clears freshFinancialReset", () => {
  const targetFlat = {
    id: "flat_1",
    propertyId: "prop_1",
    flatName: "Flat 101",
    lastElectricityReading: 900,
    lastPngReading: 210,
    lastWaterReading: 64,
    lastReadingMonth: "November 2026",
    freshFinancialReset: true,
  };
  const assigned = ctx.buildAssignedFlatWithRent(
    targetFlat,
    {
      renterName: "Amit Kumar",
      uniqueId: "RNT-002",
      rentAmount: 12000,
      electricityFixedRate: 10,
      pngFixedRate: 45,
      waterFixedRate: 30,
    },
    1796900000000
  );
  assert.equal(assigned.lastElectricityReading, 900);
  assert.equal(assigned.lastPngReading, 210);
  assert.equal(assigned.lastWaterReading, 64);
  assert.equal(assigned.lastReadingMonth, "November 2026");
  assert.equal(assigned.freshFinancialReset, false);
});

test("same-month renter change uses outgoing renter currentReading as incoming prevReading and never locks onto outgoing bill", () => {
  const assignedAtMs = 1796900000000;
  const newFlat = {
    id: "flat_1",
    propertyId: "prop_1",
    flatName: "Flat 101",
    renterName: "Amit Kumar",
    renterStatus: "Active",
    uniqueId: "RNT-002",
    renterId: "RNT-002",
    assignedAtMs,
    balanceResetAtMs: assignedAtMs,
    freshFinancialReset: true,
    lastElectricityReading: 1120,
    lastPngReading: 230,
    lastWaterReading: 75,
    lastReadingMonth: "December 2026",
  };
  const outgoingDecBill = {
    id: "bill_old_dec",
    flatId: "flat_1",
    renterId: "RNT-001",
    renterName: "Rahul Verma",
    billingMonthKey: "2026-12",
    billingMonth: "December 2026",
    createdAtMs: assignedAtMs - 100000,
    electricity: { prevReading: 1000, currentReading: 1120 },
    pngGas: { prevReading: 200, currentReading: 230 },
    water: { prevReading: 50, currentReading: 75 },
  };

  assert.equal(ctx.findSavedBillForMonth(newFlat, [outgoingDecBill], "2026-12"), null);

  const prev = ctx.getResolvedFlatPrevReadingsForMonth(newFlat, [outgoingDecBill], "2026-12");
  assert.deepEqual({ elec: prev.elec, png: prev.png, water: prev.water }, { elec: 1120, png: 230, water: 75 });

  const draft = ctx.buildFreshCalcDraftForUnbilledMonth(newFlat, [outgoingDecBill], "2026-12");
  assert.equal(draft.elecPrev, 1120);
  assert.equal(draft.pngPrev, 230);
  assert.equal(draft.waterPrev, 75);
});

test("historical unbilled month earlier than future bills does not leak future flat last readings backward", () => {
  const flat = {
    id: "flat_1",
    propertyId: "prop_1",
    flatName: "Flat 101",
    renterName: "Amit Kumar",
    renterStatus: "Active",
    uniqueId: "RNT-002",
    renterId: "RNT-002",
    lastElectricityReading: 1500,
    lastPngReading: 400,
    lastWaterReading: 120,
  };
  const octBill = {
    id: "bill_oct",
    flatId: "flat_1",
    renterId: "RNT-002",
    renterName: "Amit Kumar",
    billingMonthKey: "2026-10",
    createdAtMs: 1790000000000,
    electricity: { prevReading: 1300, currentReading: 1500 },
    pngGas: { prevReading: 350, currentReading: 400 },
    water: { prevReading: 95, currentReading: 120 },
  };
  const augPrev = ctx.getResolvedFlatPrevReadingsForMonth(flat, [octBill], "2026-08");
  assert.deepEqual({ elec: augPrev.elec, png: augPrev.png, water: augPrev.water }, { elec: 0, png: 0, water: 0 });
});
