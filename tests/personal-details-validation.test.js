"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadProfileHelpers(initialState = {}) {
  const code = fs.readFileSync(path.join(__dirname, "..", "js", "page-profile.js"), "utf8");
  const ctx = vm.createContext({
    window: {},
    document: { getElementById: () => null },
    state: initialState,
    esc: (v) =>
      String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;"),
    iconHtml: (name, cls) => `<svg data-icon="${name}" class="${cls || ""}"></svg>`,
    getWorkspaceProps: () => [],
    getWorkspaceFlats: () => [],
    console,
  });
  vm.runInContext(code, ctx);
  return {
    validatePersonalDetailsInput: ctx.validatePersonalDetailsInput,
    renderInlineProfileSection: ctx.renderInlineProfileSection,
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

test("validatePersonalDetailsInput succeeds when username is omitted from Personal Details form", () => {
  const { validatePersonalDetailsInput } = loadProfileHelpers();
  const res = validatePersonalDetailsInput({
    name: "Abhishek",
    email: "",
    mobile: "9876543210",
  });
  assert.equal(res.ok, true);
  assert.equal(res.cleaned.name, "Abhishek");
  assert.equal(res.cleaned.email, "");
  assert.equal(res.cleaned.mobile, "9876543210");
  assert.equal("username" in res.cleaned, false);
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

test("Personal Details form omits Username field while keeping Display Name, Email ID, Mobile No., and Change Username menu", () => {
  const { renderInlineProfileSection } = loadProfileHelpers({
    session: { id: "u1", username: "owner", name: "Owner", role: "admin", email: "owner@example.com", mobile: "9876543210" },
    users: [],
    profileSubPage: "personalDetails",
    profilePersonalDraft: null,
    profileFormError: null,
  });
  const formHtml = renderInlineProfileSection();
  assert.match(formHtml, /id="kh-prof-personal-form"/);
  assert.match(formHtml, /id="kh-prof-name-input"/);
  assert.match(formHtml, /id="kh-prof-email-input"/);
  assert.match(formHtml, /id="kh-prof-mobile-input"/);
  assert.doesNotMatch(formHtml, /kh-prof-personal-username-input/);
  assert.doesNotMatch(formHtml, />Username<\/label>/);

  const hubHelper = loadProfileHelpers({
    session: { id: "u1", username: "owner", name: "Owner", role: "admin" },
    users: [],
    profileSubPage: null,
  });
  const hubHtml = hubHelper.renderInlineProfileSection();
  assert.match(hubHtml, /data-testid="profile-menu-item-changeUsername"/);
});
