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
    iconHtml: () => "",
    resolveRenterAvatarUrl: (u) => u || "",
    sumSplitInstallments: (arr) => (arr || []).reduce((s, i) => s + (Number(i.amount) || 0), 0),
    state: {
      workspace: { properties: [], flats: [], bills: [], renterHistory: [] },
      calcDraft: null,
      editingBill: null,
      calcEditingBaseRent: false,
      calcElecRateEditable: false,
      calcPngRateEditable: false,
      calcWaterRateEditable: false,
      calcElecPrevEditable: false,
      calcPngPrevEditable: false,
      calcWaterPrevEditable: false,
      calcPendingPrev: { elec: 0, png: 0, water: 0 },
      calcSplitModalOpen: false,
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

test("buildFreshCalcDraftForUnbilledMonth leaves paymentDate and paymentMode empty by default", () => {
  const flat = {
    id: "flat_101",
    propertyId: "prop_1",
    flatName: "Flat 101",
    renterName: "Amit Sharma",
    renterStatus: "Active",
    uniqueId: "KH-9001",
    rentAmount: 15000,
    electricityFixedRate: 10,
    pngFixedRate: 40,
    waterFixedRate: 20,
  };
  const draft = ctx.buildFreshCalcDraftForUnbilledMonth(flat, [], "2026-12");
  assert.equal(draft.paymentDate, "");
  assert.equal(draft.paymentMode, "");
});

test("buildCalcDraftFromSavedBill preserves blank paymentDate/paymentMode and retains explicit values", () => {
  const flat = { id: "flat_101", renterName: "Amit Sharma", renterStatus: "Active" };
  const blankBill = {
    id: "bill_blank",
    flatId: "flat_101",
    billingMonthKey: "2026-11",
    billingMonth: "November 2026",
    paymentDate: "",
    paymentMode: "",
  };
  const blankDraft = ctx.buildCalcDraftFromSavedBill(flat, blankBill, "2026-11", true);
  assert.equal(blankDraft.paymentDate, "");
  assert.equal(blankDraft.paymentMode, "");

  const paidBill = {
    id: "bill_paid",
    flatId: "flat_101",
    billingMonthKey: "2026-10",
    billingMonth: "October 2026",
    paymentDate: "2026-10-05",
    paymentMode: "Cash",
  };
  const paidDraft = ctx.buildCalcDraftFromSavedBill(flat, paidBill, "2026-10", true);
  assert.equal(paidDraft.paymentDate, "2026-10-05");
  assert.equal(paidDraft.paymentMode, "Cash");
});

test("mergeEditedBillRecord keeps blank payment fields blank and allows clearing existing values", () => {
  const orig = {
    id: "bill_1",
    flatId: "flat_101",
    billingMonthKey: "2026-11",
    billingMonth: "November 2026",
    baseRent: 15000,
    grandTotalBilled: 15000,
    totalAmountPaid: 0,
    closingBalance: 15000,
    paymentDate: "2026-11-02",
    paymentMode: "UPI",
    electricity: { prevReading: 0, currentReading: 0, units: 0, ratePerUnit: 0, additionalCharge: 0, charge: 0 },
    pngGas: { prevReading: 0, currentReading: 0, units: 0, ratePerUnit: 0, additionalCharge: 0, charge: 0 },
    water: { prevReading: 0, currentReading: 0, units: 0, ratePerUnit: 0, additionalCharge: 0, charge: 0 },
  };
  const cleared = ctx.mergeEditedBillRecord({
    originalBill: orig,
    draft: { ...orig, totalPaid: 0, paymentDate: "", paymentMode: "" },
    touchedFields: { paymentDate: true, paymentMode: true },
  });
  assert.equal(cleared.paymentDate, "");
  assert.equal(cleared.paymentMode, "");
});

test("renderTabCalculation renders blank Payment Date input and 'Select Payment Mode' selected by default", () => {
  const property = { id: "prop_1", name: "Sunrise Residency" };
  const flat = {
    id: "flat_101",
    propertyId: "prop_1",
    flatName: "Flat 101",
    renterName: "Amit Sharma",
    renterStatus: "Active",
    uniqueId: "KH-9001",
    rentAmount: 15000,
  };
  ctx.state.calcDraft = null;
  ctx.state.editingBill = null;
  ctx.state.workspace.flats = [flat];
  ctx.state.workspace.bills = [];

  const html = ctx.renderTabCalculation(property, flat, []);
  assert.match(html, /data-testid="calc-payment-date-input"\s+value=""/);
  assert.doesNotMatch(html, /data-testid="calc-payment-date-formatted"/);
  assert.match(html, /<option value="" selected[^>]*>Select Payment Mode<\/option>/);
  assert.doesNotMatch(html, /<option value="UPI" selected/);
});

test("formatPaymentCellDetails shows em-dash instead of fabricating UPI when paymentMode is blank", () => {
  const details = ctx.formatPaymentCellDetails({
    totalAmountPaid: 5000,
    paymentMode: "",
    paymentDate: "",
    installments: [],
  });
  assert.equal(details.modeLine, "Mode: —");
  assert.equal(details.dateLine, "Date: —");
});

test("renderTabCalculation renders Rate / Unit Save button inside the input box right side with Save icon only", () => {
  const prevIconHtml = ctx.iconHtml;
  ctx.iconHtml = (name, cls = "") => `<i data-lucide="${name}" class="${cls}"></i>`;
  try {
    const property = { id: "prop_1", name: "Sunrise Residency" };
    const flat = {
      id: "flat_101",
      propertyId: "prop_1",
      flatName: "Flat 101",
      renterName: "Amit Sharma",
      renterStatus: "Active",
      uniqueId: "KH-9001",
      rentAmount: 15000,
    };
    ctx.state.calcDraft = null;
    ctx.state.editingBill = null;
    ctx.state.workspace.flats = [flat];
    ctx.state.workspace.bills = [];
    ctx.initCalcDraft(flat, null);
    ctx.state.calcElecRateEditable = true;

    const html = ctx.renderTabCalculation(property, flat, []);
    const rateInputWrapMatch = html.match(
      /<div class="relative flex items-center">\s*<input[^>]*data-testid="calc-rate-input-elec"[^>]*>[\s\S]*?<\/div>/
    );
    assert.ok(rateInputWrapMatch, "Rate input should be wrapped in a relative container");
    const wrapHtml = rateInputWrapMatch[0];
    assert.match(wrapHtml, /pr-10/);
    const btnMatch = wrapHtml.match(/<button[^>]*data-testid="save-rate-btn-elec"[^>]*>([\s\S]*?)<\/button>/);
    assert.ok(btnMatch, "Save rate button should be inside the rate input container");
    assert.match(btnMatch[0], /absolute right-1/);
    assert.match(btnMatch[1], /data-lucide="save"/);
    assert.equal(btnMatch[1].replace(/<[^>]+>/g, "").trim(), "");
  } finally {
    ctx.state.calcElecRateEditable = false;
    ctx.iconHtml = prevIconHtml;
  }
});

test("renderTabCalculation renders Base Rent Save button inside the input box right side with Save icon only", () => {
  const prevIconHtml = ctx.iconHtml;
  ctx.iconHtml = (name, cls = "") => `<i data-lucide="${name}" class="${cls}"></i>`;
  try {
    const property = { id: "prop_1", name: "Sunrise Residency" };
    const flat = {
      id: "flat_101",
      propertyId: "prop_1",
      flatName: "Flat 101",
      renterName: "Amit Sharma",
      renterStatus: "Active",
      uniqueId: "KH-9001",
      rentAmount: 15000,
    };
    ctx.state.calcDraft = null;
    ctx.state.editingBill = null;
    ctx.state.workspace.flats = [flat];
    ctx.state.workspace.bills = [];
    ctx.initCalcDraft(flat, null);
    ctx.state.calcEditingBaseRent = true;

    const html = ctx.renderTabCalculation(property, flat, []);
    const rentInputWrapMatch = html.match(
      /<div class="relative flex items-center">\s*<input[^>]*data-testid="calc-base-rent-input"[^>]*>[\s\S]*?<\/div>/
    );
    assert.ok(rentInputWrapMatch, "Base rent input should be wrapped in a relative container");
    const wrapHtml = rentInputWrapMatch[0];
    assert.match(wrapHtml, /pr-12/);
    const btnMatch = wrapHtml.match(/<button[^>]*data-testid="save-base-rent-btn"[^>]*>([\s\S]*?)<\/button>/);
    assert.ok(btnMatch, "Save base rent button should be inside the base rent input container");
    assert.match(btnMatch[0], /absolute right-1\.5/);
    assert.match(btnMatch[1], /data-lucide="save"/);
    assert.equal(btnMatch[1].replace(/<[^>]+>/g, "").trim(), "");
  } finally {
    ctx.state.calcEditingBaseRent = false;
    ctx.iconHtml = prevIconHtml;
  }
});

test("renderTabCalculation renders Prev Reading Save buttons as icon-only buttons for all three meters", () => {
  const prevIconHtml = ctx.iconHtml;
  ctx.iconHtml = (name, cls = "") => `<i data-lucide="${name}" class="${cls}"></i>`;
  try {
    const property = { id: "prop_1", name: "Sunrise Residency" };
    const flat = {
      id: "flat_101",
      propertyId: "prop_1",
      flatName: "Flat 101",
      renterName: "Amit Sharma",
      renterStatus: "Active",
      uniqueId: "KH-9001",
      rentAmount: 15000,
    };
    ctx.state.calcDraft = null;
    ctx.state.editingBill = null;
    ctx.state.workspace.flats = [flat];
    ctx.state.workspace.bills = [];
    ctx.initCalcDraft(flat, null);
    ctx.state.calcElecPrevEditable = true;
    ctx.state.calcPngPrevEditable = true;
    ctx.state.calcWaterPrevEditable = true;

    const html = ctx.renderTabCalculation(property, flat, []);
    for (const key of ["elec", "png", "water"]) {
      const btnMatch = html.match(new RegExp(`<button[^>]*data-testid="save-prev-btn-${key}"[^>]*>([\\s\\S]*?)<\\/button>`));
      assert.ok(btnMatch, `Save prev button for ${key} should exist`);
      assert.match(btnMatch[0], /w-7/);
      assert.match(btnMatch[1], /data-lucide="save"/);
      assert.equal(btnMatch[1].replace(/<[^>]+>/g, "").trim(), "");
    }
  } finally {
    ctx.state.calcElecPrevEditable = false;
    ctx.state.calcPngPrevEditable = false;
    ctx.state.calcWaterPrevEditable = false;
    ctx.iconHtml = prevIconHtml;
  }
});
