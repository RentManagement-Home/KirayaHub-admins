"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadProfileHelpers() {
  const code = fs.readFileSync(path.join(__dirname, "..", "js", "page-profile.js"), "utf8");
  const ctx = vm.createContext({
    window: {},
    document: { getElementById: () => null },
    state: {},
    console,
  });
  vm.runInContext(code, ctx);
  return {
    validatePersonalDetailsInput: ctx.validatePersonalDetailsInput,
  };
}

test("validatePersonalDetailsInput allows blank Email ID as optional", () => {
  const { validatePersonalDetailsInput } = loadProfileHelpers();
  const res = validatePersonalDetailsInput({
    name: "Abhishek",
    username: "admin",
    email: "",
    mobile: "9876543210",
  });
  assert.equal(res.ok, true);
  assert.equal(res.cleaned.email, "");
  assert.equal(res.cleaned.name, "Abhishek");
  assert.equal(res.cleaned.username, "admin");
  assert.equal(res.cleaned.mobile, "9876543210");
});

test("validatePersonalDetailsInput still rejects malformed non-empty Email ID and accepts valid ones", () => {
  const { validatePersonalDetailsInput } = loadProfileHelpers();
  const bad = validatePersonalDetailsInput({
    name: "Abhishek",
    username: "admin",
    email: "not-an-email",
    mobile: "",
  });
  assert.equal(bad.ok, false);
  assert.match(bad.error, /valid Email ID/i);

  const good = validatePersonalDetailsInput({
    name: "Abhishek",
    username: "admin",
    email: "Admin@Example.com",
    mobile: "",
  });
  assert.equal(good.ok, true);
  assert.equal(good.cleaned.email, "admin@example.com");
});
