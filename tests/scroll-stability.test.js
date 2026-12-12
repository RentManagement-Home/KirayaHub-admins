const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadUtilsContext() {
  const utilsPath = path.join(__dirname, "..", "js", "utils.js");
  const src = fs.readFileSync(utilsPath, "utf8");
  const context = {
    console,
    Math,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Set,
    Map,
    RegExp,
    Error,
    Intl,
    URL,
    IST_OFFSET_MS: 5.5 * 60 * 60 * 1000,
    IST_TIMEZONE: "Asia/Kolkata",
    CSS: { escape: (s) => String(s) },
  };
  vm.createContext(context);
  vm.runInContext(src, context, { filename: "js/utils.js" });
  return context;
}

test("buildRenderViewKey builds deterministic keys per page and active tab", () => {
  const ctx = loadUtilsContext();
  assert.equal(ctx.buildRenderViewKey({ page: "home" }), "home");
  assert.equal(
    ctx.buildRenderViewKey({ page: "flat", selectedFlatId: "f1", flatActiveTab: "renterHistory" }),
    "flat:f1:renterHistory"
  );
  assert.equal(
    ctx.buildRenderViewKey({ page: "alerts", inlineViewMode: "alerts", alertsTab: "utr" }),
    "alerts:utr"
  );
  assert.equal(
    ctx.buildRenderViewKey({
      page: "alerts",
      inlineViewMode: "alerts",
      alertsTab: "media",
      alertsMediaSubTab: "history",
    }),
    "alerts:media:history"
  );
  assert.equal(
    ctx.buildRenderViewKey({
      page: "land",
      inlineViewMode: "land",
      landTab: "land",
      landSubTab: "partner",
    }),
    "land:land:partner"
  );
  assert.equal(
    ctx.buildRenderViewKey({
      page: "profile",
      inlineViewMode: "profile",
      profileSubPage: "registerUser",
    }),
    "profile:registerUser"
  );
});

test("shouldPreserveScrollForRender preserves same-view updates and scrolled initial hydrations", () => {
  const ctx = loadUtilsContext();
  assert.equal(ctx.shouldPreserveScrollForRender("flat:f1:renterHistory", "flat:f1:renterHistory"), true);
  assert.equal(ctx.shouldPreserveScrollForRender("alerts:utr", "alerts:utr"), true);
  assert.equal(ctx.shouldPreserveScrollForRender("flat:f1:renterHistory", "flat:f1:history"), false);
  assert.equal(ctx.shouldPreserveScrollForRender("alerts:utr", "alerts:tickets"), false);
  assert.equal(
    ctx.shouldPreserveScrollForRender("", "home", { currentScrollY: 840, currentPanelScrollTop: 0 }),
    true
  );
  assert.equal(
    ctx.shouldPreserveScrollForRender("", "alerts:utr", { currentScrollY: 0, currentPanelScrollTop: 420 }),
    true
  );
  assert.equal(
    ctx.shouldPreserveScrollForRender("", "home", { currentScrollY: 0, currentPanelScrollTop: 0 }),
    false
  );
});

test("computeLockedScrollTarget locks exact scroll position at bottom and across content changes", () => {
  const ctx = loadUtilsContext();
  // Exact lock when page height stays the same
  assert.equal(ctx.computeLockedScrollTarget({ savedTop: 1450, maxScroll: 1450 }), 1450);
  // Exact lock when new data grows page below viewport (does not yank up or down)
  assert.equal(ctx.computeLockedScrollTarget({ savedTop: 1450, maxScroll: 2100 }), 1450);
  // Smooth clamp to new bottom when content shrinks (never jumps to 0)
  assert.equal(ctx.computeLockedScrollTarget({ savedTop: 1450, maxScroll: 1120 }), 1120);
  // Safe bounds on invalid/negative inputs
  assert.equal(ctx.computeLockedScrollTarget({ savedTop: -20, maxScroll: 800 }), 0);
  assert.equal(ctx.computeLockedScrollTarget({ savedTop: 300, maxScroll: -10 }), 0);
});

test("captureNestedScrollPositions and restoreNestedScrollPositions preserve nested scrollers", () => {
  const ctx = loadUtilsContext();
  const makeEl = ({ id = "", testId = "", scrollTop = 0, scrollLeft = 0, scrollHeight = 1000, clientHeight = 300, scrollWidth = 900, clientWidth = 400 }) => ({
    id,
    scrollTop,
    scrollLeft,
    scrollHeight,
    clientHeight,
    scrollWidth,
    clientWidth,
    style: { scrollBehavior: "smooth" },
    classList: { contains: () => false },
    getAttribute(attr) {
      if (attr === "data-testid") return testId || null;
      if (attr === "data-scroll-preserve-key") return null;
      return null;
    },
  });

  const beforePropBar = makeEl({ id: "kh-property-scroll-bar", scrollLeft: 260 });
  const beforeModalList = makeEl({ testId: "shift-vacant-list", scrollTop: 380 });
  const beforeRoot = {
    querySelectorAll: () => [beforePropBar, beforeModalList],
  };

  const snap = ctx.captureNestedScrollPositions(beforeRoot);
  assert.deepEqual(JSON.parse(JSON.stringify(snap)), {
    "id:kh-property-scroll-bar": { scrollTop: 0, scrollLeft: 260 },
    "testid:shift-vacant-list": { scrollTop: 380, scrollLeft: 0 },
  });

  const afterPropBar = makeEl({ id: "kh-property-scroll-bar", scrollLeft: 0 });
  const afterModalList = makeEl({ testId: "shift-vacant-list", scrollTop: 0 });
  ctx.document = {
    getElementById: (id) => (id === "kh-property-scroll-bar" ? afterPropBar : null),
  };
  const afterRoot = {
    querySelector: (sel) => (sel === '[data-testid="shift-vacant-list"]' ? afterModalList : null),
  };

  ctx.restoreNestedScrollPositions(afterRoot, snap);
  assert.equal(afterPropBar.scrollLeft, 260);
  assert.equal(afterModalList.scrollTop, 380);
});

test("hasSerializedDataChanged prevents redundant re-renders when background payloads are identical", () => {
  const ctx = loadUtilsContext();
  const initial = { properties: [{ id: "p1", name: "Alpha" }], flats: [{ id: "f1", rent: 10000 }] };
  const snap = ctx.serializeForChangeCheck(initial);
  assert.equal(
    ctx.hasSerializedDataChanged(snap, { properties: [{ id: "p1", name: "Alpha" }], flats: [{ id: "f1", rent: 10000 }] }),
    false
  );
  assert.equal(
    ctx.hasSerializedDataChanged(snap, { properties: [{ id: "p1", name: "Alpha" }], flats: [{ id: "f1", rent: 12000 }] }),
    true
  );
});

test("focusElementWithoutScroll passes preventScroll: true", () => {
  const ctx = loadUtilsContext();
  let receivedOpts = null;
  ctx.focusElementWithoutScroll({
    focus(opts) {
      receivedOpts = opts;
    },
  });
  assert.deepEqual(JSON.parse(JSON.stringify(receivedOpts)), { preventScroll: true });
});

test("styles.css and layout-shared.js enforce instant scroll-lock without scroll-anchoring drift", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "css", "styles.css"), "utf8");
  assert.match(css, /html\s*\{[^}]*scroll-behavior:\s*auto;[^}]*overflow-anchor:\s*none;/s);
  assert.match(css, /\.kh-inline-panel-body\s*\{[^}]*scroll-behavior:\s*auto;[^}]*overflow-anchor:\s*none;/s);

  const layoutJs = fs.readFileSync(path.join(__dirname, "..", "js", "layout-shared.js"), "utf8");
  assert.match(layoutJs, /function startPostRenderScrollLock/);
  assert.match(layoutJs, /root\.style\.minHeight\s*=\s*`\$\{minLockHeight\}px`/);
  assert.match(layoutJs, /behavior:\s*"instant"/);
  assert.match(layoutJs, /addEventListener\("wheel",\s*onUserScrollIntent/);
});
