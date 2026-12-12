const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadUtilsContext() {
  const utilsPath = path.join(__dirname, "..", "js", "utils.js");
  const src = fs.readFileSync(utilsPath, "utf8");
  const ctx = {
    console,
    Math,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    RegExp,
    Error,
    Map,
    Set,
    Intl,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    encodeURIComponent,
    decodeURIComponent,
    atob,
    Buffer,
    IST_OFFSET_MS: 5.5 * 60 * 60 * 1000,
    IST_TIMEZONE: "Asia/Kolkata",
    window: {},
    document: {},
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  vm.createContext(ctx);
  vm.runInContext(src, ctx, { filename: "js/utils.js" });
  return ctx;
}

const utils = loadUtilsContext();

test("buildStandaloneReceiptHtml renders complete itemized receipt with QR, meter charges, notes, and print CSS", () => {
  const sampleBill = {
    id: "bill_99887766",
    propertyName: "Sunrise Heights",
    flatName: "Flat 302",
    renterName: "Aarav Sharma",
    billingMonth: "April 2026",
    billingDate: "2026-04-05",
    paymentMode: "UPI",
    baseRent: 14500,
    electricity: {
      prevReading: 1200,
      currentReading: 1280,
      units: 80,
      ratePerUnit: 8,
      additionalCharge: 120,
      charge: 760,
    },
    pngGas: {
      prevReading: 40,
      currentReading: 45,
      units: 5,
      ratePerUnit: 50,
      additionalCharge: 0,
      charge: 250,
    },
    water: {
      prevReading: 10,
      currentReading: 12,
      units: 2,
      ratePerUnit: 100,
      additionalCharge: 50,
      charge: 250,
    },
    customChargeName: "Society Maintenance",
    netAdditional: 500,
    carryForwardType: "due",
    carryForwardAmount: 1000,
    grandTotalBilled: 17260,
    totalAmountPaid: 15000,
    closingBalance: 2260,
    notes: "Please clear remaining balance by 10th.",
    upiId: "owner@okaxis",
    upiDisplayName: "Sunrise Owner",
    ownerPhone: "9876543210",
  };

  const fakeQr = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB";
  const html = utils.buildStandaloneReceiptHtml(sampleBill, fakeQr);

  assert.match(html, /<!doctype html>/i);
  assert.match(html, /@page\s*\{\s*size:\s*auto;\s*margin:\s*10mm;\s*\}/);
  assert.match(html, /print-color-adjust:\s*exact\s*!important/);
  assert.match(html, /@media print/);
  assert.match(html, /Receipt #99887766/);
  assert.match(html, /Aarav Sharma/);
  assert.match(html, /Sunrise Heights/);
  assert.match(html, /Flat 302/);
  assert.match(html, /April 2026/);
  assert.match(html, /Issued 05-04-2026/);
  assert.match(html, /1200 → 1280 · 80 u × ₹8 \+ ₹120/);
  assert.match(html, /Society Maintenance/);
  assert.match(html, /Carry-Forward \(Pending Due\)/);
  assert.match(html, /Pending Due · ₹2,260/);
  assert.match(html, /Please clear remaining balance by 10th\./);
  assert.match(html, /owner@okaxis/);
  assert.match(html, /9876543210/);
  assert.match(html, new RegExp(`<img src="${fakeQr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  assert.match(html, /not valid for government or official purposes/i);
});

test("buildStandaloneReceiptHtml escapes untrusted HTML and blocks unsafe QR URLs", () => {
  const xssBill = {
    id: "bill_xss01",
    propertyName: "<b>Tower</b>",
    flatName: "F1",
    renterName: "<script>alert(1)</script>",
    billingMonth: "May 2026",
    baseRent: 5000,
    grandTotalBilled: 5000,
    totalAmountPaid: 5000,
    closingBalance: 0,
    notes: '<img src=x onerror="alert(2)">',
  };

  const html = utils.buildStandaloneReceiptHtml(xssBill, "javascript:alert(3)");

  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /onerror="alert\(2\)"/);
  assert.doesNotMatch(html, /javascript:alert\(3\)/);
  assert.doesNotMatch(html, /<img /);
  assert.match(html, /Paid in Full \(₹0 Due\)/);
});

test("print CSS unclips receipt scroll body and hides sibling shell content with display:none", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "css", "styles.css"), "utf8");
  const printIdx = css.indexOf("@media print");
  assert.ok(printIdx >= 0, "Expected @media print block in css/styles.css");
  const printBlock = css.slice(printIdx);

  assert.match(printBlock, /\.kh-app-shell\s*>\s*:not\(\[data-testid="receipt-modal"\]\)\s*\{[^}]*display:\s*none\s*!important/);
  assert.match(printBlock, /\[data-testid="receipt-modal"\]\s*\{[^}]*position:\s*static\s*!important/);
  assert.match(printBlock, /\.kh-receipt-scroll-body\s*\{[^}]*max-height:\s*none\s*!important/);
  assert.match(printBlock, /\.kh-receipt-scroll-body\s*\{[^}]*overflow:\s*visible\s*!important/);
  assert.match(printBlock, /print-color-adjust:\s*exact\s*!important/);
});

test("receipt Print / Save action uses printReceiptDocument with iframe print + fallback", () => {
  const bootstrap = fs.readFileSync(path.join(__dirname, "..", "js", "app-bootstrap.js"), "utf8");
  const layout = fs.readFileSync(path.join(__dirname, "..", "js", "layout-shared.js"), "utf8");

  assert.match(bootstrap, /action === "receipt-print"[\s\S]{0,200}printReceiptDocument\(state\.receiptBill\)/);
  assert.match(layout, /data-action="receipt-print"[^>]*data-testid="receipt-print-btn"/);
  assert.match(layout, /class="kh-receipt-scroll-body\s+max-h-\[68vh\]\s+overflow-y-auto"/);
  assert.match(layout, /async function printReceiptDocument\(rawBill\)/);
  assert.match(layout, /kh-receipt-print-frame/);
  assert.match(layout, /frameWin\.print\(\)/);
  assert.match(layout, /afterprint/);
  assert.match(layout, /downloadReceiptHtmlFile\(bill,\s*qrUrl\)/);
});

test("buildReceiptPdfFileName always produces sanitized .pdf receipt filenames", () => {
  assert.equal(
    utils.buildReceiptPdfFileName({ flatName: "Flat 302", billingMonthKey: "2026-04", billingMonth: "April 2026" }),
    "Rent_Receipt_Flat_302_2026-04.pdf"
  );
  assert.equal(
    utils.buildReceiptPdfFileName({ flatName: "A/B #1!", billingMonth: "May 2026" }),
    "Rent_Receipt_A_B_1_May_2026.pdf"
  );
  assert.equal(utils.buildReceiptPdfFileName({}), "Rent_Receipt_Flat_Receipt.pdf");
});

test("buildSinglePagePdfFromJpeg produces valid PDF 1.4 binary with exact xref offsets and DCTDecode stream", () => {
  const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);
  const pdf = utils.buildSinglePagePdfFromJpeg(fakeJpeg, 1640, 1120);
  assert.ok(pdf instanceof Uint8Array || ArrayBuffer.isView(pdf));

  const buf = Buffer.from(pdf);
  const text = buf.toString("latin1");

  assert.ok(text.startsWith("%PDF-1.4\n"), "Must start with %PDF-1.4 header");
  assert.ok(text.includes("/MediaBox [0 0 595.28 841.89]"), "Must define A4 MediaBox");
  assert.ok(text.includes("/Subtype /Image /Width 1640 /Height 1120"), "Must embed image pixel dimensions");
  assert.ok(text.includes(`/Filter /DCTDecode /Length ${fakeJpeg.length}`), "Must declare exact JPEG stream length");
  assert.ok(text.trimEnd().endsWith("%%EOF"), "Must end with %%EOF");

  // Verify startxref points directly to "xref\n"
  const startXrefMatch = text.match(/startxref\n(\d+)\n%%EOF/);
  assert.ok(startXrefMatch, "Must contain startxref offset");
  const xrefPos = Number(startXrefMatch[1]);
  assert.equal(text.slice(xrefPos, xrefPos + 5), "xref\n", "startxref must point to exact xref byte offset");

  // Verify every object offset in xref points to exact "<id> 0 obj\n"
  const xrefSection = text.slice(xrefPos);
  const entryMatches = Array.from(xrefSection.matchAll(/^(\d{10}) 00000 n $/gm));
  assert.equal(entryMatches.length, 5, "Must have 5 indirect object entries in xref");
  entryMatches.forEach((m, idx) => {
    const objOffset = Number(m[1]);
    const expectedHeader = `${idx + 1} 0 obj\n`;
    assert.equal(
      text.slice(objOffset, objOffset + expectedHeader.length),
      expectedHeader,
      `xref entry ${idx + 1} must point to exact byte offset of ${expectedHeader.trim()}`
    );
  });
});

test("decodeBase64ToUint8Array decodes data URLs cleanly", () => {
  const raw = Buffer.from([0xff, 0xd8, 0x01, 0x02, 0xff, 0xd9]);
  const dataUrl = `data:image/jpeg;base64,${raw.toString("base64")}`;
  const decoded = utils.decodeBase64ToUint8Array(dataUrl);
  assert.deepEqual(Array.from(decoded), Array.from(raw));
});

test("receipt Download button is wired exclusively to PDF export", () => {
  const bootstrap = fs.readFileSync(path.join(__dirname, "..", "js", "app-bootstrap.js"), "utf8");
  const layout = fs.readFileSync(path.join(__dirname, "..", "js", "layout-shared.js"), "utf8");

  assert.match(bootstrap, /action === "receipt-download"[\s\S]{0,220}downloadReceiptPdfFile\(state\.receiptBill,\s*qrUrl\)/);
  assert.match(layout, /data-action="receipt-download"[^>]*data-testid="receipt-download-btn"/);
  assert.match(layout, /async function downloadReceiptPdfFile\(/);
  assert.match(layout, /new Blob\(\[pdfBytes\],\s*\{\s*type:\s*"application\/pdf"\s*\}\)/);
});

