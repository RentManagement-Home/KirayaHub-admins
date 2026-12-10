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

test("deleting a Left history record permanently deletes renter, their bills, bill Drive files, and their Unique ID", () => {
  const workspace = {
    properties: [{ id: "prop_1", name: "Patan" }],
    flats: [
      {
        id: "flat_1",
        propertyId: "prop_1",
        flatName: "Flat 101",
        renterName: "Amit Kumar",
        renterStatus: "Active",
        uniqueId: "RNT-002",
        renterId: "RNT-002",
        renterPhotoUrl: "https://drive.google.com/file/d/ACTIVE_PHOTO_123456/view",
      },
    ],
    bills: [
      {
        id: "bill_rahul_1",
        flatId: "flat_1",
        renterId: "RNT-001",
        renterName: "Rahul Verma",
        paymentProofUrl: "https://drive.google.com/file/d/BILL_PROOF_RAHUL_1/view",
      },
      {
        id: "bill_amit_1",
        flatId: "flat_1",
        renterId: "RNT-002",
        renterName: "Amit Kumar",
        paymentProofUrl: "https://drive.google.com/file/d/BILL_PROOF_AMIT_1/view",
      },
    ],
    renterHistory: [
      {
        id: "hist_old_left",
        flatId: "flat_1",
        flatName: "Flat 101",
        propertyId: "prop_1",
        renterName: "Rahul Verma",
        status: "Left",
        uniqueId: "RNT-001",
        renterId: "RNT-001",
        renterPhotoUrl: "https://drive.google.com/file/d/OLD_LEFT_PHOTO_99999/view",
      },
      {
        id: "hist_active_amit",
        flatId: "flat_1",
        flatName: "Flat 101",
        propertyId: "prop_1",
        renterName: "Amit Kumar",
        status: "Active",
        uniqueId: "RNT-002",
        renterId: "RNT-002",
      },
    ],
    usedUniqueIds: ["RNT-001", "RNT-002"],
    usedUniqueIdRecords: [
      { uniqueId: "RNT-001", renterName: "Rahul Verma" },
      { uniqueId: "RNT-002", renterName: "Amit Kumar" },
    ],
  };

  const res = utils.deleteRenterHistoryRecordFromWorkspace({
    workspace,
    recordId: "hist_old_left",
    flatId: "flat_1",
  });

  assert.equal(res.ok, true);
  assert.equal(res.isActiveOccupantOnFlat, false);
  assert.equal(res.resetFlat, null);
  assert.equal(res.nextWorkspace.renterHistory.length, 1);
  assert.equal(res.nextWorkspace.renterHistory[0].id, "hist_active_amit");
  assert.equal(res.nextWorkspace.flats[0].renterName, "Amit Kumar");
  assert.deepEqual(Array.from(res.deletedBillIds), ["bill_rahul_1"]);
  assert.deepEqual(res.nextWorkspace.bills.map((b) => b.id), ["bill_amit_1"]);
  assert.equal(res.shouldDeleteFirebaseRenter, true);
  assert.equal(res.orphanedUniqueId, "RNT-001");
  assert.deepEqual(Array.from(res.nextWorkspace.usedUniqueIds), ["RNT-002"]);
  assert.deepEqual(res.nextWorkspace.usedUniqueIdRecords.map((r) => r.uniqueId), ["RNT-002"]);
  assert.deepEqual(
    Array.from(res.safeDriveFileIds).sort(),
    ["BILL_PROOF_RAHUL_1", "OLD_LEFT_PHOTO_99999"]
  );
});

test("deleting a Shifted history record deletes flat_1 bills while preserving Unique ID and shared photo still active on flat_2", () => {
  const sharedPhoto = "https://drive.google.com/file/d/SHARED_SHIFT_PHOTO_111/view";
  const workspace = {
    flats: [
      { id: "flat_1", propertyId: "prop_1", flatName: "Flat 101", renterName: "", renterStatus: "Vacant" },
      {
        id: "flat_2",
        propertyId: "prop_1",
        flatName: "Flat 202",
        renterName: "Priya Singh",
        renterStatus: "Active",
        uniqueId: "RNT-010",
        renterPhotoUrl: sharedPhoto,
      },
    ],
    bills: [
      { id: "bill_flat1_priya", flatId: "flat_1", renterId: "RNT-010", renterName: "Priya Singh" },
      { id: "bill_flat2_priya", flatId: "flat_2", renterId: "RNT-010", renterName: "Priya Singh" },
    ],
    renterHistory: [
      {
        id: "hist_shifted_out",
        flatId: "flat_1",
        renterName: "Priya Singh",
        status: "Shifted",
        uniqueId: "RNT-010",
        renterPhotoUrl: sharedPhoto,
      },
    ],
    usedUniqueIds: ["RNT-010"],
    usedUniqueIdRecords: [{ uniqueId: "RNT-010", renterName: "Priya Singh" }],
  };

  const res = utils.deleteRenterHistoryRecordFromWorkspace({
    workspace,
    recordId: "hist_shifted_out",
    flatId: "flat_1",
  });

  assert.equal(res.ok, true);
  assert.equal(res.isActiveOccupantOnFlat, false);
  assert.deepEqual(Array.from(res.deletedBillIds), ["bill_flat1_priya"]);
  assert.deepEqual(res.nextWorkspace.bills.map((b) => b.id), ["bill_flat2_priya"]);
  assert.equal(res.safeDriveFileIds.length, 0);
  assert.equal(res.shouldDeleteFirebaseRenter, false);
  assert.equal(res.orphanedUniqueId, "");
  assert.deepEqual(Array.from(res.nextWorkspace.usedUniqueIds), ["RNT-010"]);
});

test("deleting a live synthetic Active record resets flat to Vacant and deletes its bills and Unique ID", () => {
  const workspace = {
    flats: [
      {
        id: "flat_1",
        propertyId: "prop_1",
        flatName: "Flat 101",
        renterName: "Karan Sharma",
        renterStatus: "Active",
        uniqueId: "RNT-055",
        renterId: "RNT-055",
        rentAmount: 12000,
        lastElectricityReading: 450,
        lastPngReading: 120,
        lastWaterReading: 85,
        electricityMeterNumber: "EM-01",
      },
    ],
    bills: [
      { id: "bill_karan_1", flatId: "flat_1", renterId: "RNT-055", renterName: "Karan Sharma" },
    ],
    renterHistory: [],
    usedUniqueIds: ["RNT-055"],
    usedUniqueIdRecords: [{ uniqueId: "RNT-055", renterName: "Karan Sharma" }],
  };

  const res = utils.deleteRenterHistoryRecordFromWorkspace({
    workspace,
    recordId: "live_flat_1",
    flatId: "flat_1",
  });

  assert.equal(res.ok, true);
  assert.equal(res.isActiveOccupantOnFlat, true);
  assert.equal(res.nextWorkspace.flats[0].renterStatus, "Vacant");
  assert.equal(res.nextWorkspace.flats[0].renterName, "");
  assert.equal(res.nextWorkspace.flats[0].uniqueId, "");
  assert.equal(res.nextWorkspace.flats[0].lastElectricityReading, 450);
  assert.equal(res.nextWorkspace.flats[0].electricityMeterNumber, "EM-01");
  assert.deepEqual(Array.from(res.deletedBillIds), ["bill_karan_1"]);
  assert.equal(res.nextWorkspace.bills.length, 0);
  assert.equal(res.shouldDeleteFirebaseRenter, true);
  assert.equal(res.orphanedUniqueId, "RNT-055");
  assert.deepEqual(Array.from(res.nextWorkspace.usedUniqueIds), []);
  assert.deepEqual(Array.from(res.nextWorkspace.usedUniqueIdRecords), []);
});
