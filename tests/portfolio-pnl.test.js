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

test("computePortfolioPnL calculates Profit and Loss strictly from each active flat's latest receipt", () => {
  const flats = [
    { id: "flat_1", propertyId: "prop_1", flatName: "101", renterName: "Rohan", renterStatus: "Active", renterId: "r_1" },
    { id: "flat_2", propertyId: "prop_1", flatName: "102", renterName: "Priya", renterStatus: "Active", renterId: "r_2" },
    { id: "flat_3", propertyId: "prop_1", flatName: "103", renterName: "", renterStatus: "Vacant" },
    { id: "flat_4", propertyId: "prop_2", flatName: "201", renterName: "Neha", renterStatus: "Active", renterId: "r_4" },
  ];

  const bills = [
    // Older months that must NOT be counted in latest-receipt Profit/Loss
    { id: "b_1_oct", flatId: "flat_1", propertyId: "prop_1", renterId: "r_1", billingMonthKey: "2026-10", grandTotalBilled: 15000, totalAmountPaid: 15000, closingBalance: 0 },
    { id: "b_1_nov", flatId: "flat_1", propertyId: "prop_1", renterId: "r_1", billingMonthKey: "2026-11", grandTotalBilled: 15500, totalAmountPaid: 14000, closingBalance: 1500 },
    // Latest receipt for flat_1
    { id: "b_1_dec", flatId: "flat_1", propertyId: "prop_1", renterId: "r_1", billingMonthKey: "2026-12", grandTotalBilled: 16200, totalAmountPaid: 16200, closingBalance: 0 },

    // Older receipt for flat_2
    { id: "b_2_nov", flatId: "flat_2", propertyId: "prop_1", renterId: "r_2", billingMonthKey: "2026-11", grandTotalBilled: 12000, totalAmountPaid: 12000, closingBalance: 0 },
    // Latest receipt for flat_2 (partial payment -> pending due 4450)
    { id: "b_2_dec", flatId: "flat_2", propertyId: "prop_1", renterId: "r_2", billingMonthKey: "2026-12", grandTotalBilled: 13450, totalAmountPaid: 9000, closingBalance: 4450 },

    // Old receipt on now-vacant flat_3 (must NOT be included)
    { id: "b_3_old", flatId: "flat_3", propertyId: "prop_1", renterId: "r_old", billingMonthKey: "2026-09", grandTotalBilled: 11000, totalAmountPaid: 8000, closingBalance: 3000 },

    // Property 2 flat_4 older + latest receipt
    { id: "b_4_nov", flatId: "flat_4", propertyId: "prop_2", renterId: "r_4", billingMonthKey: "2026-11", grandTotalBilled: 10000, totalAmountPaid: 10000, closingBalance: 0 },
    { id: "b_4_dec", flatId: "flat_4", propertyId: "prop_2", renterId: "r_4", billingMonthKey: "2026-12", grandTotalBilled: 10500, totalAmountPaid: 10500, closingBalance: 0 },
  ];

  const oldExpenses = [{ id: "e_1", propertyId: "prop_1", amount: 5000 }];
  const oldMaint = [{ id: "m_1", propertyId: "prop_1", paidBy: "Owner", amount: 2500 }];

  // All properties combined: latest receipts = flat_1 (16200, due 0) + flat_2 (9000, due 4450) + flat_4 (10500, due 0)
  const allPnl = utils.computePortfolioPnL(bills, oldExpenses, flats, null, oldMaint);
  assert.equal(allPnl.profit, 35700);
  assert.equal(allPnl.loss, 4450);
  assert.equal(allPnl.latestReceiptCount, 3);

  // Filtered to prop_1 only: flat_1 (16200, due 0) + flat_2 (9000, due 4450)
  const prop1Pnl = utils.computePortfolioPnL(bills, oldExpenses, flats, "prop_1", oldMaint);
  assert.equal(prop1Pnl.profit, 25200);
  assert.equal(prop1Pnl.loss, 4450);
  assert.equal(prop1Pnl.latestReceiptCount, 2);

  // Filtered to prop_2 only: flat_4 (10500, due 0)
  const prop2Pnl = utils.computePortfolioPnL(bills, oldExpenses, flats, "prop_2", oldMaint);
  assert.equal(prop2Pnl.profit, 10500);
  assert.equal(prop2Pnl.loss, 0);
  assert.equal(prop2Pnl.latestReceiptCount, 1);
});

test("computePortfolioPnL ignores occupied flats with no generated receipt yet", () => {
  const flats = [
    {
      id: "flat_no_bill",
      propertyId: "prop_1",
      flatName: "105",
      renterName: "New Renter",
      renterStatus: "Active",
      renterId: "r_new",
      openingDue: 2000,
    },
  ];
  const pnl = utils.computePortfolioPnL([], [], flats, "prop_1", []);
  assert.equal(pnl.profit, 0);
  assert.equal(pnl.loss, 0);
  assert.equal(pnl.latestReceiptCount, 0);
});
