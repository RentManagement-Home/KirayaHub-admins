const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadUtilsContext() {
  const codeConfig = fs.readFileSync(path.join(__dirname, "../js/config.js"), "utf8");
  const codeUtils = fs.readFileSync(path.join(__dirname, "../js/utils.js"), "utf8");
  const ctx = {
    console,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Date,
    JSON,
    RegExp,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    window: { location: { href: "http://localhost:3000/flat.html" } },
    document: {},
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  vm.createContext(ctx);
  vm.runInContext(codeConfig, ctx);
  vm.runInContext(codeUtils, ctx);
  return ctx;
}

test("computeNiceChartScale rounds axis ticks cleanly without jagged decimals", () => {
  const ctx = loadUtilsContext();
  const s1 = ctx.computeNiceChartScale(15000, 1000, 4);
  assert.equal(s1.maxVal, 16000);
  assert.deepEqual(Array.from(s1.ticks), [0, 4000, 8000, 12000, 16000]);

  const s2 = ctx.computeNiceChartScale(20585, 1000, 4);
  assert.equal(s2.maxVal, 24000);
  assert.deepEqual(Array.from(s2.ticks), [0, 6000, 12000, 18000, 24000]);

  const s3 = ctx.computeNiceChartScale(130, 40, 4);
  assert.equal(s3.maxVal, 160);
  assert.deepEqual(Array.from(s3.ticks), [0, 40, 80, 120, 160]);
});

test("buildFlatGraphChartModel uses plotted breakdown values for scale and chronologically sorts months", () => {
  const ctx = loadUtilsContext();
  const bills = [
    {
      id: "b_dec",
      billingMonthKey: "2026-12",
      billingMonth: "December 2026",
      baseRent: 15000,
      electricity: { units: 90, charge: 720 },
      pngGas: { units: 30, charge: 1350 },
      water: { units: 23, charge: 575 },
      grandTotalBilled: 20585,
      totalAmountPaid: 20585,
      createdAtMs: 3000,
    },
    {
      id: "b_oct",
      billingMonthKey: "2026-10",
      billingMonth: "",
      baseRent: 15000,
      electricity: { units: 120, charge: 960 },
      pngGas: { units: 25, charge: 1125 },
      water: { units: 20, charge: 500 },
      grandTotalBilled: 17585,
      totalAmountPaid: 17585,
      createdAtMs: 1000,
    },
  ];

  const multiYearBills = [
    ...bills,
    {
      id: "b_2025_nov",
      billingMonthKey: "2025-11",
      billingMonth: "November 2025",
      baseRent: 14000,
      electricity: { units: 80, charge: 640 },
      pngGas: { units: 20, charge: 900 },
      water: { units: 15, charge: 375 },
      grandTotalBilled: 15915,
      totalAmountPaid: 15915,
      createdAtMs: 500,
    },
  ];

  const breakdown = ctx.buildFlatGraphChartModel(bills, "breakdown", "b_oct", "all");
  assert.equal(breakdown.points.length, 2);
  assert.equal(breakdown.points[0].id, "b_oct");
  assert.equal(breakdown.points[0].shortLabel, "Oct '26");
  // Stacked breakdown peaks at 17585 (15000 + 960 + 1125 + 500) -> 20000
  assert.equal(breakdown.points[0].stackTotal, 17585);
  assert.equal(breakdown.scale.maxVal, 20000);
  assert.equal(breakdown.selectedBill.id, "b_oct");
  assert.equal(breakdown.selectedIndex, 0);
  assert.equal(breakdown.prevBillId, null);
  assert.equal(breakdown.nextBillId, "b_dec");
  assert.equal(breakdown.summary.monthCount, 2);
  assert.equal(breakdown.summary.totalBilled, 38170);
  assert.equal(breakdown.summary.totalPaid, 38170);
  assert.equal(breakdown.summary.totalUtilities, 5230);
  assert.equal(breakdown.summary.avgBilled, 19085);
  assert.equal(breakdown.summary.collectionRate, 100);

  const filtered2026 = ctx.buildFlatGraphChartModel(multiYearBills, "breakdown", null, "2026");
  assert.deepEqual(Array.from(filtered2026.availableYears), ["2026", "2025"]);
  assert.equal(filtered2026.selectedYear, "2026");
  assert.equal(filtered2026.points.length, 2);
  assert.equal(filtered2026.points[0].shortLabel, "Oct");
  assert.equal(filtered2026.summary.totalBilled, 38170);

  const filtered2025 = ctx.buildFlatGraphChartModel(multiYearBills, "breakdown", null, "2025");
  assert.equal(filtered2025.selectedYear, "2025");
  assert.equal(filtered2025.points.length, 1);
  assert.equal(filtered2025.points[0].id, "b_2025_nov");
  assert.equal(filtered2025.points[0].shortLabel, "Nov");
  assert.equal(filtered2025.summary.totalBilled, 15915);

  const defaultLatest = ctx.buildFlatGraphChartModel(multiYearBills, "breakdown", null);
  assert.equal(defaultLatest.selectedYear, "2026");
  assert.equal(defaultLatest.points.length, 2);
  assert.equal(defaultLatest.points[0].shortLabel, "Oct");

  const fallbackLatest = ctx.buildFlatGraphChartModel(multiYearBills, "breakdown", null, "2030");
  assert.equal(fallbackLatest.selectedYear, "2026");
  assert.equal(fallbackLatest.points.length, 2);

  const explicitAll = ctx.buildFlatGraphChartModel(multiYearBills, "breakdown", null, "all");
  assert.equal(explicitAll.selectedYear, "all");
  assert.equal(explicitAll.points.length, 3);

  const collection = ctx.buildFlatGraphChartModel(bills, "collection", null);
  assert.equal(collection.scale.maxVal, 24000);
  assert.equal(collection.selectedBill.id, "b_dec");
  assert.equal(collection.selectedIndex, 1);
  assert.equal(collection.prevBillId, "b_oct");
  assert.equal(collection.nextBillId, null);

  const units = ctx.buildFlatGraphChartModel(bills, "units", null);
  assert.equal(units.scale.maxVal, 120);

  const empty = ctx.buildFlatGraphChartModel([], "breakdown", null);
  assert.equal(empty.summary.monthCount, 0);
  assert.equal(empty.summary.totalBilled, 0);
  assert.equal(empty.prevBillId, null);
  assert.equal(empty.nextBillId, null);
  assert.equal(empty.selectedYear, "all");
});

test("buildFlatGraphChartModel includes all years that have a renter (skipping vacant years) and selects latest year by default", () => {
  const ctx = loadUtilsContext();
  const now2026 = Date.UTC(2026, 11, 11, 10, 0, 0);
  const flat = {
    id: "flat_101",
    renterName: "Amit Sharma",
    renterStatus: "Active",
    joinDate: "2026-01-15",
    endDate: "",
  };
  const renterHistory = [
    {
      id: "rh_past_1",
      flatId: "flat_101",
      renterName: "Rajesh Verma",
      status: "Left",
      joinDate: "10-03-2023",
      endDate: "20-11-2024",
    },
    {
      id: "rh_other_flat",
      flatId: "flat_999",
      renterName: "Other Flat Renter",
      status: "Left",
      joinDate: "2025-02-01",
      endDate: "2025-10-01",
    },
  ];
  const flatBills = [
    {
      id: "b_2024_oct",
      flatId: "flat_101",
      renterName: "Rajesh Verma",
      billingMonthKey: "2024-10",
      billingMonth: "October 2024",
      baseRent: 12000,
      electricity: { units: 60, charge: 480 },
      pngGas: { units: 10, charge: 450 },
      water: { units: 10, charge: 250 },
      grandTotalBilled: 13180,
      totalAmountPaid: 13180,
      createdAtMs: 1000,
    },
  ];

  // Active renter in 2026 (no bills yet in 2026), past renter in 2023-2024, vacant in 2025
  const latestModel = ctx.buildFlatGraphChartModel(
    flatBills,
    "breakdown",
    null,
    "latest",
    { flat, renterHistory, nowMs: now2026 }
  );
  assert.deepEqual(Array.from(latestModel.availableYears), ["2026", "2024", "2023"]);
  assert.equal(latestModel.selectedYear, "2026");
  assert.equal(latestModel.points.length, 0);

  // User can switch to 2024 (has renter & bill)
  const year2024 = ctx.buildFlatGraphChartModel(
    flatBills,
    "breakdown",
    null,
    "2024",
    { flat, renterHistory, nowMs: now2026 }
  );
  assert.equal(year2024.selectedYear, "2024");
  assert.equal(year2024.points.length, 1);
  assert.equal(year2024.points[0].id, "b_2024_oct");

  // User can switch to 2023 (has renter, 0 bills)
  const year2023 = ctx.buildFlatGraphChartModel(
    flatBills,
    "breakdown",
    null,
    "2023",
    { flat, renterHistory, nowMs: now2026 }
  );
  assert.equal(year2023.selectedYear, "2023");
  assert.equal(year2023.points.length, 0);

  // User can switch to All Years
  const allYears = ctx.buildFlatGraphChartModel(
    flatBills,
    "breakdown",
    null,
    "all",
    { flat, renterHistory, nowMs: now2026 }
  );
  assert.equal(allYears.selectedYear, "all");
  assert.equal(allYears.points.length, 1);

  // Vacant flat with no current renter in 2026 does NOT include 2026
  const vacantFlat = {
    id: "flat_101",
    renterName: "",
    renterStatus: "Vacant",
    joinDate: "",
    endDate: "",
  };
  const vacantModel = ctx.buildFlatGraphChartModel(
    flatBills,
    "breakdown",
    null,
    "latest",
    { flat: vacantFlat, renterHistory, nowMs: now2026 }
  );
  assert.deepEqual(Array.from(vacantModel.availableYears), ["2024", "2023"]);
  assert.equal(vacantModel.selectedYear, "2024");
  assert.equal(vacantModel.points.length, 1);
});
