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

  const fallbackAll = ctx.buildFlatGraphChartModel(multiYearBills, "breakdown", null, "2030");
  assert.equal(fallbackAll.selectedYear, "all");
  assert.equal(fallbackAll.points.length, 3);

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
});
