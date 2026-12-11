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

test("getRenterProfileAccessState enables fields and shows only Active/Left when flat is Active", () => {
  const ctx = loadUtilsContext();
  const activeFlat = {
    id: "flat_101",
    flatName: "Flat 101",
    renterName: "Amit Sharma",
    renterStatus: "Active",
  };
  const access = ctx.getRenterProfileAccessState(activeFlat);
  assert.equal(access.isVacant, false);
  assert.equal(access.isActive, true);
  assert.equal(access.fieldsDisabled, false);
  assert.equal(access.statusLocked, false);
  assert.equal(access.canSaveRenterProfile, true);
  assert.deepEqual(Array.from(access.statusOptions), ["Active", "Left"]);
  assert.equal(access.statusOptions.includes("Vacant"), false);
});

test("getRenterProfileAccessState disables fields and locks status to Vacant when flat is Vacant", () => {
  const ctx = loadUtilsContext();
  const vacantFlat = {
    id: "flat_101",
    flatName: "Flat 101",
    renterName: "",
    renterStatus: "Vacant",
  };
  const access = ctx.getRenterProfileAccessState(vacantFlat);
  assert.equal(access.isVacant, true);
  assert.equal(access.isActive, false);
  assert.equal(access.fieldsDisabled, true);
  assert.equal(access.statusLocked, true);
  assert.equal(access.canSaveRenterProfile, false);
  assert.deepEqual(Array.from(access.statusOptions), ["Vacant"]);

  const namelessActive = {
    id: "flat_102",
    flatName: "Flat 102",
    renterName: "   ",
    renterStatus: "Active",
  };
  const accessNameless = ctx.getRenterProfileAccessState(namelessActive);
  assert.equal(accessNameless.isVacant, true);
  assert.equal(accessNameless.fieldsDisabled, true);
  assert.equal(accessNameless.statusLocked, true);
  assert.deepEqual(Array.from(accessNameless.statusOptions), ["Vacant"]);
});

test("Active -> Left archival moves complete renter record to Renter History, resets all fields, and locks flat as Vacant", () => {
  const ctx = loadUtilsContext();
  const flat = {
    id: "flat_101",
    propertyId: "prop_1",
    flatName: "Flat 101",
    uniqueId: "KH-9001",
    renterId: "KH-9001",
    renterName: "Amit Sharma",
    aadhaarNumber: "1234-5678-9012",
    mobileNumber: "+91 9876543210",
    altMobileNumber: "+91 9123456789",
    address: "12 MG Road, Delhi",
    rentPaymentMode: "Advance",
    totalFamilyMembers: 3,
    familyMembers: [{ id: "fm_1", name: "Neha Sharma", relation: "Spouse", age: "29", mobile: "+91 9811111111", aadhaar: "" }],
    renterStatus: "Active",
    joinDate: "2025-02-01",
    endDate: "",
    renterPhotoUrl: "https://example.com/photo.jpg",
    aadhaarFrontUrl: "https://example.com/front.jpg",
    aadhaarBackUrl: "https://example.com/back.jpg",
    rentAmount: 15000,
    electricityFixedRate: 8,
    pngFixedRate: 45,
    waterFixedRate: 25,
    lastElectricityReading: 320,
    lastPngReading: 90,
    lastWaterReading: 45,
  };
  const draft = {
    ...flat,
    renterStatus: "Left",
    endDate: "2026-12-11",
  };
  const property = { id: "prop_1", name: "Sunrise Residency" };

  const { archivedRecord, resetFlat, nextHistory } = ctx.archiveAndResetFlatOnLeft({
    flat,
    draft,
    property,
    existingHistory: [],
    nowMs: Date.UTC(2026, 11, 11, 10, 0, 0),
  });

  // 1. Complete record archived to Renter History with status Left
  assert.equal(nextHistory.length, 1);
  assert.equal(archivedRecord.status, "Left");
  assert.equal(archivedRecord.renterName, "Amit Sharma");
  assert.equal(archivedRecord.aadhaarNumber, "1234-5678-9012");
  assert.equal(archivedRecord.mobileNumber, "+91 9876543210");
  assert.equal(archivedRecord.altMobileNumber, "+91 9123456789");
  assert.equal(archivedRecord.address, "12 MG Road, Delhi");
  assert.equal(archivedRecord.joinDate, "2025-02-01");
  assert.equal(archivedRecord.endDate, "2026-12-11");
  assert.equal(archivedRecord.totalFamilyMembers, 3);
  assert.equal(archivedRecord.familyMembers.length, 1);
  assert.equal(archivedRecord.renterPhotoUrl, "https://example.com/photo.jpg");

  // 2. All renter fields cleared and flat automatically changed to Vacant
  assert.equal(resetFlat.renterStatus, "Vacant");
  assert.equal(resetFlat.status, "Vacant");
  assert.equal(resetFlat.renterName, "");
  assert.equal(resetFlat.aadhaarNumber, "");
  assert.equal(resetFlat.mobileNumber, "");
  assert.equal(resetFlat.altMobileNumber, "");
  assert.equal(resetFlat.address, "");
  assert.equal(resetFlat.totalFamilyMembers, 0);
  assert.equal(resetFlat.familyMembers.length, 0);
  assert.equal(resetFlat.joinDate, "");
  assert.equal(resetFlat.endDate, "");
  assert.equal(resetFlat.uniqueId, "");
  assert.equal(resetFlat.renterPhotoUrl, "");

  // 3. Resulting Vacant flat locks all renter profile fields and status dropdown
  const postAccess = ctx.getRenterProfileAccessState(resetFlat);
  assert.equal(postAccess.isVacant, true);
  assert.equal(postAccess.fieldsDisabled, true);
  assert.equal(postAccess.statusLocked, true);
  assert.deepEqual(Array.from(postAccess.statusOptions), ["Vacant"]);
});
