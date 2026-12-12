
/* ============================================================================
 * KIRAYAHUB SITE 2 — SHARED HEADER, NAV, GLOBAL SEARCH, RECEIPT & MODALS
 * ========================================================================== */
"use strict";

const KIRAYAHUB_NAV_ITEMS = [
  { key: "chat", desktopTitle: "Private Chat", mobileLabel: "Chat", icon: "message-square", iconTone: "text-sky-400" },
  { key: "land", desktopTitle: "Land Record", mobileLabel: "Land", icon: "indian-rupee", iconTone: "text-emerald-400" },
  { key: "home", desktopTitle: "Home", mobileLabel: "Home", icon: "home", iconTone: "text-sky-300", isCenterHero: true },
  { key: "alerts", desktopTitle: "Notifications", mobileLabel: "Alerts", icon: "bell", iconTone: "text-amber-400" },
  { key: "profile", desktopTitle: "Admin Profile", mobileLabel: "Profile", icon: "user-circle-2", iconTone: "text-cyan-400" },
];

const KIRAYAHUB_DESKTOP_NAV_ITEMS = [
  KIRAYAHUB_NAV_ITEMS.find((i) => i.key === "home"),
  ...KIRAYAHUB_NAV_ITEMS.filter((i) => i.key !== "home"),
].filter(Boolean);

const khActiveButtonLoaders = new Map();
const KH_SPINNER_SVG = `<svg class="kh-btn-spinner" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="3" opacity="0.28"></circle><path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round"></path></svg>`;

const KH_ASYNC_CLICK_ACTIONS = new Set([
  "account-blocked-ok",
  "logout",
  "confirm-shift-flat",
  "save-renter-profile",
  "save-utility-rates",
  "save-bhk",
  "save-checklist",
  "zoom-download",
  "zoom-delete-utr-photo-confirm",
  "zoom-delete-ticket-photo-confirm",
  "history-img-download",
  "confirm-delete-bill",
  "confirm-rh-reactivate",
  "save-rh-edit-profile",
  "sync-drive-now",
  "save-edit-user",
  "confirm-role-permissions-create",
  "confirm-del-prop",
  "confirm-del-flat",
  "wa-send-image",
  "receipt-download",
]);

function getStableButtonSelector(btn) {
  if (!(btn instanceof HTMLElement)) return "";
  if (btn.id) return `#${CSS.escape(btn.id)}`;
  const testId = btn.getAttribute("data-testid");
  if (testId) return `[data-testid="${CSS.escape(testId)}"]`;
  const form = btn.closest("form");
  if (form && form.id && (btn.getAttribute("type") === "submit" || btn.tagName === "BUTTON")) {
    return `#${CSS.escape(form.id)} button[type="submit"]`;
  }
  const dataAttrs = [
    "data-action",
    "data-ap-action",
    "data-ap-approve-utr",
    "data-ap-reject-utr",
    "data-lfd-action",
    "data-mv-action",
    "data-mv-personal-request",
    "data-mv-personal-close",
    "data-mv-download-url",
    "data-mv-recapture",
    "data-chat-action",
    "data-toggle-block",
    "data-doc-download",
  ];
  for (const attr of dataAttrs) {
    if (btn.hasAttribute(attr)) {
      const val = btn.getAttribute(attr) || "";
      return `[${attr}="${CSS.escape(val)}"]`;
    }
  }
  return "";
}

function inferButtonLoadingLabel(btn, customLabel) {
  if (customLabel) return customLabel;
  const rawText = ((btn && btn.textContent) || "").replace(/\s+/g, " ").trim();
  const lower = rawText.toLowerCase();
  if (!rawText) return "Processing...";
  if (lower.includes("create") || lower.includes("generate")) return "Creating...";
  if (lower.includes("save") || lower.includes("lock")) return "Saving...";
  if (lower.includes("add") || lower.includes("assign") || lower.includes("record")) return "Adding...";
  if (lower.includes("update") || lower.includes("edit") || lower.includes("apply")) return "Updating...";
  if (lower.includes("delete") || lower.includes("remove") || lower.includes("clear")) return "Deleting...";
  if (lower.includes("approve") || lower.includes("verify")) return "Approving...";
  if (lower.includes("reject")) return "Rejecting...";
  if (lower.includes("send") || lower.includes("broadcast") || lower.includes("share") || lower.includes("push")) return "Sending...";
  if (lower.includes("sync") || lower.includes("refresh")) return "Syncing...";
  if (lower.includes("sign in") || lower.includes("login") || lower.includes("unlock")) return "Signing In...";
  if (lower.includes("logout") || lower.includes("sign out")) return "Signing Out...";
  if (lower.includes("download") || lower.includes("export")) return "Downloading...";
  if (lower.includes("shift")) return "Shifting...";
  if (lower.includes("reactivate") || lower.includes("restore")) return "Reactivating...";
  if (lower.includes("block") || lower.includes("unblock")) return "Updating...";
  if (lower.includes("upload") || lower.includes("capture") || lower.includes("scan") || lower.includes("request")) return "Processing...";
  if (lower.includes("submit") || lower.includes("confirm")) return "Submitting...";
  return "Processing...";
}

function applyButtonLoaderToDom(btn, labelText) {
  if (!(btn instanceof HTMLElement)) return;
  btn.setAttribute("data-kh-loading", "true");
  btn.setAttribute("aria-busy", "true");
  if ("disabled" in btn) btn.disabled = true;
  btn.innerHTML = `<span class="inline-flex items-center justify-center gap-2">${KH_SPINNER_SVG}<span>${esc(labelText)}</span></span>`;
}

function startButtonLoading(btn, customLabel) {
  if (!(btn instanceof HTMLElement)) return () => {};
  if (btn.getAttribute("data-kh-loading") === "true") return () => {};
  const selector = getStableButtonSelector(btn);
  const origHtml = btn.innerHTML;
  const origDisabled = Boolean("disabled" in btn && btn.disabled);
  const labelText = inferButtonLoadingLabel(btn, customLabel);
  applyButtonLoaderToDom(btn, labelText);
  const key = selector || `__btn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  khActiveButtonLoaders.set(key, {
    selector,
    btnRef: btn,
    origHtml,
    origDisabled,
    labelText,
  });
  syncTopbarLoadingBar();
  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    const entry = khActiveButtonLoaders.get(key);
    khActiveButtonLoaders.delete(key);
    const targets = new Set();
    if (btn && btn.isConnected) targets.add(btn);
    if (selector) {
      try {
        const found = document.querySelector(selector);
        if (found instanceof HTMLElement) targets.add(found);
      } catch {}
    }
    for (const el of targets) {
      const lockedByState = el.getAttribute("aria-disabled") === "true";
      el.removeAttribute("data-kh-loading");
      el.removeAttribute("aria-busy");
      if ("disabled" in el) el.disabled = lockedByState ? true : entry ? entry.origDisabled : false;
      if (entry && entry.origHtml) {
        el.innerHTML = entry.origHtml;
      }
    }
    if (khActiveButtonLoaders.size === 0 && typeof refreshIcons === "function") {
      refreshIcons();
    }
    syncTopbarLoadingBar();
  };
}

function isTopbarDataLoading() {
  return Boolean(
    (Number(state.networkLoadingCount) || 0) > 0 ||
    state.bootRevalidating ||
    state.initialWorkspaceLoading ||
    state.sheetsSyncInFlight ||
    state.adminPanel?.sheetLoading ||
    state.landFd?.loading ||
    state.landFd?.saving ||
    khActiveButtonLoaders.size > 0
  );
}

function syncTopbarLoadingBar() {}
window.syncTopbarLoadingBar = syncTopbarLoadingBar;

function reapplyActiveButtonLoaders() {
  if (khActiveButtonLoaders.size === 0) return;
  for (const entry of khActiveButtonLoaders.values()) {
    if (!entry.selector) continue;
    try {
      const found = document.querySelector(entry.selector);
      if (found instanceof HTMLElement) {
        applyButtonLoaderToDom(found, entry.labelText);
      }
    } catch {}
  }
}

function resolveAsyncClickActionButton(target) {
  const btn = target.closest("button");
  if (!(btn instanceof HTMLElement)) return null;
  const dataAction = btn.getAttribute("data-action") || "";
  if (KH_ASYNC_CLICK_ACTIONS.has(dataAction)) return btn;
  const apAction = btn.getAttribute("data-ap-action") || "";
  if (apAction === "refresh-all" || apAction === "refresh-utr" || apAction === "refresh-tickets" || apAction === "refresh-contact") return btn;
  if (btn.hasAttribute("data-ap-approve-utr")) return btn;
  if (btn.getAttribute("data-lfd-action") === "sync-sheets") return btn;
  const mvAction = btn.getAttribute("data-mv-action") || "";
  if (mvAction === "global-send" || mvAction === "global-close" || mvAction === "refresh-media") return btn;
  if (
    btn.hasAttribute("data-mv-personal-request") ||
    btn.hasAttribute("data-mv-personal-close") ||
    btn.hasAttribute("data-mv-download-url") ||
    btn.hasAttribute("data-mv-recapture") ||
    btn.hasAttribute("data-toggle-block") ||
    btn.hasAttribute("data-doc-download") ||
    btn.getAttribute("data-chat-action") === "confirm-clear-chat"
  ) {
    return btn;
  }
  return null;
}

const KH_TOAST_DURATION_MS = 3000;
const KH_TOAST_FADE_MS = 320;

function showToast(msg) {
  const text = String(msg || "").trim();
  if (!text) return;
  state.toast = text;
  state.toastLeaving = false;
  state.toastId = (Number(state.toastId) || 0) + 1;
  if (state.toastTimer) clearTimeout(state.toastTimer);
  if (state.toastFadeTimer) clearTimeout(state.toastFadeTimer);
  renderToast();
  state.toastFadeTimer = setTimeout(() => {
    state.toastLeaving = true;
    const el = document.querySelector('#kh-toast-host [data-testid="side-toast"]');
    if (el) el.classList.add("is-leaving");
    state.toastFadeTimer = null;
  }, KH_TOAST_DURATION_MS - KH_TOAST_FADE_MS);
  state.toastTimer = setTimeout(() => {
    state.toast = null;
    state.toastLeaving = false;
    state.toastTimer = null;
    state.toastFadeTimer = null;
    renderToast();
  }, KH_TOAST_DURATION_MS);
}

function renderToast() {
  const host = document.getElementById("kh-toast-host");
  if (!host) return;
  if (!state.toast) {
    host.innerHTML = "";
    return;
  }
  const existing = host.querySelector('[data-testid="side-toast"]');
  if (existing && existing.getAttribute("data-toast-id") === String(state.toastId || 0)) {
    existing.classList.toggle("is-leaving", Boolean(state.toastLeaving));
    return;
  }
  host.innerHTML = `
    <div role="status" aria-live="polite" data-testid="side-toast" data-toast-id="${esc(String(state.toastId || 0))}" class="kh-floating-toast ${state.toastLeaving ? "is-leaving" : ""}">
      <span class="kh-floating-toast-icon" aria-hidden="true">
        ${iconHtml("check-circle-2", "h-4 w-4")}
      </span>
      <span class="kh-floating-toast-text">${esc(state.toast)}</span>
    </div>`;
  refreshIcons();
}

function resolveActiveNavKeyForPage() {
  if (state.privateChat?.open) return "chat";
  const page = state.currentPage || getCurrentPageName();
  if (page === "alerts") return "alerts";
  if (page === "land") return "land";
  if (page === "profile") return "profile";
  return "home";
}

function renderNavBadgeHtml(itemKey, unreadMsgs, unreadNotifs) {
  if (itemKey === "chat") {
    return `<span data-chat-badge-slot>${unreadMsgs > 0 ? `<span class="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 border border-white text-[9px] font-bold text-white flex items-center justify-center shadow">${unreadMsgs > 99 ? "99+" : unreadMsgs}</span>` : ""}</span>`;
  }
  if (itemKey === "alerts" && unreadNotifs > 0) {
    return `<span data-testid="nav-alerts-badge" class="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-amber-500 border border-white text-[9px] font-bold text-slate-950 flex items-center justify-center shadow">${unreadNotifs > 99 ? "99+" : unreadNotifs}</span>`;
  }
  return "";
}

function renderTopHeader(pnl) {
  const unreadMsgs = typeof getPrivateChatTotalUnread === "function" ? getPrivateChatTotalUnread() : 0;
  const unreadNotifs = (state.adminPanel?.notifications || []).filter((n) => n && n.active !== false && (typeof n.unread === "boolean" ? n.unread : !n.read)).length;
  const isFlatFullScreen = state.currentPage === "flat" && Boolean(state.selectedFlatId);
  const activeNav = resolveActiveNavKeyForPage();
  return `
    <header class="kh-floating-header-wrap">
      <div class="kh-floating-topbar ${isFlatFullScreen ? "w-full max-w-none px-3 sm:px-5" : "mx-auto max-w-[1440px] px-3 sm:px-4"} py-2 sm:py-2.5 flex flex-nowrap items-center justify-between gap-2 sm:gap-3">
        <div data-testid="topbar-brand" class="flex items-center gap-2 sm:gap-2.5 select-none shrink-0 cursor-pointer" data-nav="home">
          <span class="kh-topbar-brand-tile h-8 w-8 sm:h-9 sm:w-9 rounded-xl flex items-center justify-center text-white shrink-0">
            ${iconHtml("building-2", "h-4 w-4 sm:h-4.5 sm:w-4.5 text-white")}
          </span>
          <span class="text-base sm:text-[22px] font-extrabold tracking-tight leading-none whitespace-nowrap">
            <span style="color:#007BFF">Kiraya</span><span style="color:#FFC107">Hub</span>
          </span>
        </div>
        <div class="order-2 flex items-center justify-center shrink-0 md:flex-1 md:max-w-[440px]">
          ${
            state.searchOpen || state.searchQuery
              ? `<div id="kh-header-search-wrap" class="max-md:absolute max-md:inset-x-2 max-md:top-1.5 max-md:z-40 md:relative w-full">
                  <div class="flex items-center w-full h-9 sm:h-10 rounded-xl border border-sky-400/45 max-md:bg-slate-950/95 bg-slate-900/80 px-3 sm:px-3.5 backdrop-blur-xl shadow-lg focus-within:border-[#007BFF] transition">
                    ${iconHtml("search", "h-4 w-4 text-sky-400 shrink-0 mr-2")}
                    <input id="kh-header-search-input" data-testid="global-search-input" type="text" autocomplete="off" value="${esc(state.searchQuery)}" placeholder="Search renter name, phone, flat, property..." aria-label="Search properties, flats, or renters" class="w-full bg-transparent text-xs sm:text-sm text-white placeholder:text-white/60 outline-none" />
                    <button type="button" data-action="close-search" aria-label="Close search" data-testid="global-search-close-btn" class="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer">
                      ${iconHtml("x", "h-4 w-4")}
                    </button>
                  </div>
                  <div id="kh-global-search-dropdown-slot">${state.searchOpen ? renderGlobalSearchDropdownHtml() : ""}</div>
                </div>`
              : `<button type="button" data-action="open-search" aria-label="Search properties, flats, or renters" title="Search properties, flats, or renters" data-testid="header-search-btn" class="kh-topbar-search-box h-9 w-9 md:w-full md:max-w-[260px] lg:max-w-[320px] md:px-3.5 rounded-xl text-white flex items-center justify-center md:justify-start gap-2.5 backdrop-blur-md cursor-pointer shrink-0">
                  ${iconHtml("search", "h-4 w-4 text-sky-400 shrink-0")}
                  <span class="hidden md:inline text-xs font-medium text-slate-300 truncate">Search renters, flats, buildings...</span>
                </button>`
          }
        </div>
        <div class="order-3 flex flex-nowrap items-center justify-end gap-2 sm:gap-2.5 shrink-0 min-w-0">
          <div class="kh-topbar-pnl-box flex flex-nowrap items-center gap-1.5 sm:gap-2.5 rounded-xl px-2.5 sm:px-3.5 py-1.5 text-[10px] sm:text-xs font-bold font-mono tabular-nums whitespace-nowrap" data-testid="header-pnl-summary">
            <span class="kh-topbar-pnl-profit text-emerald-400" data-testid="header-profit">Profit: ₹${formatINR(pnl.profit)}</span>
            <span class="kh-topbar-pnl-divider inline-block w-px h-3.5 bg-white/15 shrink-0" aria-hidden="true"></span>
            <span class="kh-topbar-pnl-loss text-rose-400" data-testid="header-loss">Loss: ₹${formatINR(pnl.loss)}</span>
          </div>
          <nav aria-label="Desktop Navigation" data-testid="desktop-nav-bar" class="kh-desktop-nav-icons kh-topbar-nav-rail shrink-0">
            ${KIRAYAHUB_DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.key;
              return `
                <div class="kh-top-nav-item-wrap">
                  <button type="button" data-nav="${item.key}" data-testid="desktop-nav-${item.key}" aria-label="${esc(item.desktopTitle)}" aria-pressed="${isActive}" class="kh-top-nav-circle ${isActive ? "is-active" : ""}">
                    ${iconHtml(item.icon, `h-[18px] w-[18px] ${isActive ? "text-white" : item.iconTone}`)}
                    ${renderNavBadgeHtml(item.key, unreadMsgs, unreadNotifs)}
                  </button>
                  <span class="kh-top-nav-tooltip" role="tooltip">${esc(item.desktopTitle)}</span>
                </div>`;
            }).join("")}
          </nav>
        </div>
      </div>
    </header>`;
}

function renderMobileBottomNav() {
  const unreadMsgs = typeof getPrivateChatTotalUnread === "function" ? getPrivateChatTotalUnread() : 0;
  const unreadNotifs = (state.adminPanel?.notifications || []).filter((n) => n && n.active !== false && (typeof n.unread === "boolean" ? n.unread : !n.read)).length;
  const activeNav = resolveActiveNavKeyForPage();
  return `
    <nav aria-label="Mobile Navigation" data-testid="mobile-bottom-nav" class="kh-mobile-bottom-nav">
      ${KIRAYAHUB_NAV_ITEMS.filter((item) => item.key !== "settings").map((item) => {
        const isActive = activeNav === item.key;
        if (item.isCenterHero) {
          return `
            <button type="button" data-nav="${item.key}" data-testid="mobile-nav-${item.key}" aria-label="${esc(item.desktopTitle)}" aria-pressed="${isActive}" class="kh-bnav-btn kh-bnav-home ${isActive ? "is-active" : ""}">
              <span class="kh-bnav-home-orb">
                ${iconHtml(item.icon, "h-5 w-5")}
              </span>
              <span class="kh-bnav-label">${esc(item.mobileLabel)}</span>
            </button>`;
        }
        return `
          <button type="button" data-nav="${item.key}" data-testid="mobile-nav-${item.key}" aria-label="${esc(item.desktopTitle)}" aria-pressed="${isActive}" class="kh-bnav-btn ${isActive ? "is-active" : ""}">
            <span class="kh-bnav-indicator" aria-hidden="true"></span>
            <span class="kh-bnav-icon-wrap">
              ${iconHtml(item.icon, `h-[18px] w-[18px] ${isActive ? item.iconTone : ""}`)}
              ${renderNavBadgeHtml(item.key, unreadMsgs, unreadNotifs)}
            </span>
            <span class="kh-bnav-label">${esc(item.mobileLabel)}</span>
          </button>`;
      }).join("")}
    </nav>`;
}

function getGlobalSearchDirectoryItems() {
  return buildGlobalSearchDirectory({
    properties: state.workspace.properties || [],
    flats: state.workspace.flats || [],
    renterHistory: state.workspace.renterHistory || [],
    bills: state.workspace.bills || [],
  });
}

function renderGlobalSearchDropdownHtml() {
  const allEntries = getGlobalSearchDirectoryItems();
  const filtered = filterGlobalSearchDirectory(allEntries, state.searchQuery);
  const qTrim = state.searchQuery.trim();
  return `
    <div id="kh-global-search-dropdown" data-testid="global-search-dropdown" class="kh-gs-dropdown absolute left-0 right-0 top-[calc(100%+10px)] z-50 rounded-2xl overflow-hidden">
      <div class="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 bg-slate-50 text-xs">
        <div class="font-extrabold text-slate-800 flex items-center gap-2">
          ${iconHtml("users", "h-3.5 w-3.5 text-blue-600")}
          <span>${qTrim ? `Search Results (${filtered.length})` : `All Renters — Active & Past (${filtered.length})`}</span>
        </div>
        <span class="text-[11px] font-semibold text-slate-500">Active &amp; Left / Past Tenants</span>
      </div>
      <div class="max-h-[420px] overflow-y-auto p-2.5 space-y-2">
        ${
          filtered.length === 0
            ? `<div class="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-xs font-semibold text-slate-500">
                No active or past renters matched "${esc(qTrim)}". Try searching by name, phone number, flat, or property.
              </div>`
            : filtered
                .map((r) => {
                  const isActive = r.status === "Active";
                  const badgeCls = isActive ? "kh-gs-badge-active" : "kh-gs-badge-left";
                  const balCls = r.balance > 0 ? "kh-gs-badge-due" : "kh-gs-badge-settled";
                  return `
                    <div class="kh-gs-card rounded-xl p-3 flex items-center justify-between gap-3 transition shadow-2xs" data-testid="gs-result-card-${esc(r.key)}">
                      <div class="min-w-0 flex-1 space-y-1">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="text-sm font-extrabold text-slate-900 truncate">${esc(r.renterName)}</span>
                          <span class="inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${badgeCls}">${esc(r.statusLabel)}</span>
                        </div>
                        <div class="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-600">
                          <span class="font-semibold text-slate-800">${esc(r.propertyAndFlatLabel)}</span>
                          <span aria-hidden="true" class="text-slate-300">•</span>
                          <span class="font-mono">${esc(r.mobileNumber || "No phone")}</span>
                        </div>
                        <div class="flex flex-wrap items-center gap-2 text-[11px] pt-0.5">
                          <span class="font-mono text-slate-500">${esc(r.stayDurationLabel)}</span>
                          <span class="inline-flex items-center rounded-md px-2 py-0.5 font-mono font-bold ${balCls}">${esc(r.balanceLabel)}</span>
                        </div>
                      </div>
                      <button type="button" data-gs-view-profile="${esc(r.key)}" data-testid="gs-view-profile-${esc(r.key)}" class="kh-gs-solid-btn shrink-0 h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer">
                        ${iconHtml("eye", "h-3.5 w-3.5")}
                        <span>View Profile</span>
                      </button>
                    </div>`;
                })
                .join("")
        }
      </div>
    </div>`;
}

function renderGlobalSearchProfileModal() {
  const key = state.globalSearchProfileKey;
  if (!key) return "";
  const liveMatch = getGlobalSearchDirectoryItems().find((it) => it.key === key);
  const prof = liveMatch || state.globalSearchProfileFallback;
  if (!prof) return "";
  const isActive = prof.status === "Active";
  const badgeCls = isActive ? "kh-gs-badge-active" : "kh-gs-badge-left";
  const balTextColor = prof.balance > 0 ? "text-rose-700" : prof.balance < 0 ? "text-sky-700" : "text-emerald-700";
  const detailFields = [
    { label: "Full Name", value: prof.renterName || "—" },
    { label: "Status", value: prof.statusLabel, isBadge: true },
    { label: "Property & Flat", value: prof.propertyAndFlatLabel },
    { label: "Mobile Number", value: prof.mobileNumber || "—", mono: true },
    { label: "Alt. Mobile Number", value: prof.altMobileNumber || "—", mono: true },
    { label: "Aadhaar / ID No.", value: [prof.aadhaarNumber, prof.uniqueId ? `ID: ${prof.uniqueId}` : ""].filter(Boolean).join(" · ") || "—", mono: true },
    { label: "Permanent Address", value: prof.address || "—" },
    { label: "Rent Payment Mode", value: prof.rentPaymentMode || "Advance" },
    { label: "Monthly Base Rent", value: `₹${formatINR(prof.rentAmount || 0)}`, mono: true },
    { label: "Total Family Members", value: String(prof.totalFamilyMembers || 1), mono: true },
    { label: "Join Date", value: prof.joinDateFormatted || "—", mono: true },
    { label: "End / Left Date", value: prof.endDateFormatted || "—", mono: true },
    {
      label: "Fixed Rates (E / P / W)",
      value: `₹${formatINR(prof.electricityFixedRate || 0)} / ₹${formatINR(prof.pngFixedRate || 0)} / ₹${formatINR(prof.waterFixedRate || 0)}`,
      mono: true,
    },
    { label: "Elec Meter No.", value: prof.electricityMeterNumber || "—", mono: true },
    {
      label: "PNG No. & Meter",
      value: [prof.pngNumber, prof.pngMeterNumber].filter(Boolean).join(" / ") || "—",
      mono: true,
    },
    {
      label: "Water No. & Meter",
      value: [prof.waterNumber, prof.waterMeterNumber].filter(Boolean).join(" / ") || "—",
      mono: true,
    },
  ];
  const docCards = [
    { label: "1. Renter Profile Photo", url: prof.renterPhotoUrl },
    { label: "2. Aadhaar Card (Front Side)", url: prof.aadhaarFrontUrl },
    { label: "3. Aadhaar Card (Back Side)", url: prof.aadhaarBackUrl },
  ];
  const formatUtilitySummaryLine = (name, m) => {
    const u = Number(m?.units) || 0;
    const r = Number(m?.ratePerUnit) || 0;
    const prev = Number(m?.prevReading) || 0;
    const curr = Number(m?.currentReading) || 0;
    return `${name}: ${prev}→${curr} (${u}u × ₹${formatINR(r)})`;
  };
  return `
    <div class="kh-gs-profile-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Renter Profile Details" data-testid="gs-profile-modal">
      <div class="kh-gs-profile-modal relative w-full max-w-5xl max-h-[92vh] rounded-3xl overflow-hidden flex flex-col my-auto">
        <div class="kh-gs-profile-header px-5 sm:px-6 py-4 flex items-start justify-between gap-3 shrink-0">
          <div class="min-w-0 space-y-1">
            <div class="flex flex-wrap items-center gap-2.5">
              <h3 class="text-lg sm:text-xl font-extrabold truncate" data-testid="gs-profile-name">${esc(prof.renterName)}</h3>
              <span class="inline-flex items-center rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider ${badgeCls}" data-testid="gs-profile-status">${esc(prof.statusLabel)}</span>
            </div>
            <div class="kh-gs-hdr-sub flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium">
              <span>${esc(prof.propertyAndFlatLabel)}</span>
              <span aria-hidden="true">•</span>
              <span class="font-mono">${esc(prof.stayDurationLabel)}</span>
            </div>
          </div>
          <button type="button" data-action="close-gs-profile" data-testid="gs-profile-close-btn" aria-label="Close Renter Profile" class="h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer transition shrink-0">
            ${iconHtml("x", "h-4.5 w-4.5 text-white")}
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50">
          <section class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
            <div class="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2.5">
              ${iconHtml("id-card", "h-4 w-4 text-blue-600")}
              <span>Personal &amp; Flat Details</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs" data-testid="gs-profile-details-grid">
              ${detailFields
                .map(
                  (f) => `
                <div class="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${esc(f.label)}</div>
                  ${
                    f.isBadge
                      ? `<div class="mt-1"><span class="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-extrabold ${badgeCls}">${esc(f.value)}</span></div>`
                      : `<div class="mt-1 text-xs sm:text-[13px] font-bold text-slate-900 break-words ${f.mono ? "font-mono" : ""}">${esc(f.value)}</div>`
                  }
                </div>`
                )
                .join("")}
            </div>
          </section>

          <section class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs space-y-3">
            <div class="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2.5">
              ${iconHtml("images", "h-4 w-4 text-emerald-600")}
              <span>Documents &amp; Identity Verification</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5" data-testid="gs-profile-docs-grid">
              ${docCards
                .map((doc) => {
                  const imgUrl = doc.url ? resolveRenterAvatarUrl(doc.url) || doc.url : "";
                  return `
                  <div class="rounded-2xl border border-slate-200 bg-slate-50/60 p-3 space-y-2.5">
                    <div class="text-xs font-extrabold text-slate-800">${esc(doc.label)}</div>
                    ${
                      imgUrl
                        ? `<div class="relative rounded-xl overflow-hidden border border-slate-200 bg-white group">
                            <img src="${esc(imgUrl)}" alt="${esc(doc.label)}" class="w-full h-36 object-cover" />
                            <button type="button" data-zoom-url="${esc(imgUrl)}" data-zoom-title="${esc(doc.label)} — ${esc(prof.renterName)}" data-testid="gs-doc-zoom-${esc(doc.label.slice(0, 1))}" class="kh-gs-solid-btn absolute inset-0 bg-slate-950/45 opacity-90 sm:opacity-0 group-hover:opacity-100 flex items-center justify-center transition cursor-pointer">
                              <span class="inline-flex items-center gap-1.5 rounded-xl bg-slate-900/90 border border-white/25 px-3 py-1.5 text-xs font-extrabold text-white shadow">${iconHtml("zoom-in", "h-3.5 w-3.5")}<span>Click to Zoom</span></span>
                            </button>
                          </div>
                          <button type="button" data-zoom-url="${esc(imgUrl)}" data-zoom-title="${esc(doc.label)} — ${esc(prof.renterName)}" class="w-full h-8 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[11px] font-bold text-blue-700 inline-flex items-center justify-center gap-1.5 cursor-pointer transition">
                            ${iconHtml("zoom-in", "h-3.5 w-3.5")}<span>Click to Zoom</span>
                          </button>`
                        : `<div class="h-36 rounded-xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center gap-1 text-xs text-slate-400">
                            ${iconHtml("image-off", "h-5 w-5 text-slate-300")}
                            <span>Not Uploaded</span>
                          </div>`
                    }
                  </div>`;
                })
                .join("")}
            </div>
          </section>

          <section class="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono tabular-nums" data-testid="gs-profile-financial-bar">
            <div class="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div class="font-sans text-[10px] font-extrabold uppercase tracking-wider text-slate-500">TOTAL BILLED</div>
              <div class="mt-1 text-base sm:text-lg font-extrabold text-slate-900">₹${formatINR(prof.totalBilled)}</div>
            </div>
            <div class="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 shadow-2xs">
              <div class="font-sans text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">TOTAL PAID</div>
              <div class="mt-1 text-base sm:text-lg font-extrabold text-emerald-800">₹${formatINR(prof.totalPaid)}</div>
            </div>
            <div class="rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5 shadow-2xs">
              <div class="font-sans text-[10px] font-extrabold uppercase tracking-wider text-blue-700">TOTAL RENT</div>
              <div class="mt-1 text-base sm:text-lg font-extrabold text-blue-900">₹${formatINR(prof.totalRent)}</div>
            </div>
            <div class="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 shadow-2xs">
              <div class="font-sans text-[10px] font-extrabold uppercase tracking-wider text-amber-800">TOTAL UTILITY</div>
              <div class="mt-1 text-base sm:text-lg font-extrabold text-amber-900">₹${formatINR(prof.totalUtility)}</div>
            </div>
            <div class="col-span-2 sm:col-span-1 rounded-2xl border ${prof.balance > 0 ? "border-rose-200 bg-rose-50/80" : "border-emerald-200 bg-emerald-50/80"} p-3.5 shadow-2xs">
              <div class="font-sans text-[10px] font-extrabold uppercase tracking-wider text-slate-600">FINAL BALANCE</div>
              <div class="mt-1 text-sm sm:text-base font-extrabold ${balTextColor}" data-testid="gs-profile-final-balance">${esc(prof.balanceLabel)}</div>
            </div>
          </section>

          <section class="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs" data-testid="gs-profile-bills-list">
            <div class="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-800">
                ${iconHtml("receipt", "h-4 w-4 text-blue-600")}
                <span>Monthly Bills &amp; Invoices (${prof.bills.length})</span>
              </div>
              <span class="text-[11px] font-semibold text-slate-500">Click Receipt for full itemized statement</span>
            </div>
            <div class="divide-y divide-slate-200">
              ${
                prof.bills.length === 0
                  ? `<div class="p-8 text-center text-xs font-semibold text-slate-500">No monthly bills recorded yet for this renter.</div>`
                  : prof.bills
                      .map((b) => {
                        const bal = Number(b.closingBalance) || 0;
                        const isDue = bal > 0;
                        const statusText = isDue ? `Due ₹${formatINR(bal)}` : "Fully Paid";
                        const statusBadge = isDue ? "kh-gs-badge-due" : "kh-gs-badge-active";
                        return `
                          <div class="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/80 transition" data-testid="gs-bill-row-${esc(b.id)}">
                            <div class="min-w-0 flex-1 space-y-1.5">
                              <div class="flex flex-wrap items-center gap-2">
                                <span class="text-sm font-extrabold text-slate-900">${esc(b.billingMonth || b.billingMonthKey || "Monthly Bill")}</span>
                                <span class="inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase ${statusBadge}">${esc(statusText)}</span>
                                ${b.billingDate ? `<span class="text-[11px] font-mono font-semibold text-slate-500">Issued ${esc(formatDisplayDateDDMMYYYY(b.billingDate))}</span>` : ""}
                              </div>
                              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-700">
                                <span>Rent: <strong>₹${formatINR(b.baseRent || 0)}</strong></span>
                                <span class="text-slate-300">•</span>
                                <span>Total Billed: <strong>₹${formatINR(b.grandTotalBilled || 0)}</strong></span>
                                <span class="text-slate-300">•</span>
                                <span class="text-emerald-700">Paid: <strong>₹${formatINR(b.totalAmountPaid || 0)}</strong>${b.paymentMode ? ` (${esc(b.paymentMode)})` : ""}</span>
                              </div>
                              <div class="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono text-slate-500">
                                <span>${esc(formatUtilitySummaryLine("Elec", b.electricity))}</span>
                                <span class="text-slate-300">|</span>
                                <span>${esc(formatUtilitySummaryLine("PNG", b.pngGas))}</span>
                                <span class="text-slate-300">|</span>
                                <span>${esc(formatUtilitySummaryLine("Water", b.water))}</span>
                              </div>
                            </div>
                            <button type="button" data-open-receipt="${esc(b.id)}" data-testid="gs-bill-receipt-${esc(b.id)}" class="kh-gs-solid-btn shrink-0 h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer">
                              ${iconHtml("receipt", "h-3.5 w-3.5")}
                              <span>Receipt</span>
                            </button>
                          </div>`;
                      })
                      .join("")
              }
            </div>
          </section>
        </div>
      </div>
    </div>`;
}

function buildReceiptWhatsAppItems(b) {
  const statusText =
    b.closingBalance > 0
      ? `Pending ₹${formatINR(b.closingBalance)}`
      : b.closingBalance < 0
      ? `Advance ₹${formatINR(Math.abs(b.closingBalance))}`
      : "Fully Paid (₹0 Due)";
  const items = [
    {
      key: "header",
      label: "Receipt Header & Month",
      preview: b.billingMonth || "",
      line: `*Rent Receipt — ${b.billingMonth}*`,
    },
    {
      key: "billingDate",
      label: "Billing Date",
      preview: formatDisplayDateDDMMYYYY(b.billingDate) || "—",
      line: `Issued Date: ${formatDisplayDateDDMMYYYY(b.billingDate) || "—"}`,
    },
    {
      key: "propertyFlat",
      label: "Property & Flat",
      preview: `${b.propertyName} · ${b.flatName}`,
      line: `Property: ${b.propertyName} (${b.flatName})`,
    },
    {
      key: "tenant",
      label: "Tenant Name",
      preview: b.renterName || "—",
      line: `Tenant: ${b.renterName}`,
    },
    {
      key: "baseRent",
      label: "Base Monthly Rent",
      preview: `₹${formatINR(b.baseRent)}`,
      line: `Base Rent: ₹${formatINR(b.baseRent)}`,
    },
    {
      key: "electricity",
      label: "Electricity",
      preview: `₹${formatINR(b.electricity?.charge)} (${b.electricity?.units || 0} u)`,
      line: `Electricity: ₹${formatINR(b.electricity?.charge)} (${b.electricity?.prevReading || 0} → ${b.electricity?.currentReading || 0}, ${b.electricity?.units || 0} u × ₹${formatINR(b.electricity?.ratePerUnit || 0)})`,
    },
    {
      key: "pngGas",
      label: "PNG Gas",
      preview: `₹${formatINR(b.pngGas?.charge)} (${b.pngGas?.units || 0} u)`,
      line: `PNG Gas: ₹${formatINR(b.pngGas?.charge)} (${b.pngGas?.prevReading || 0} → ${b.pngGas?.currentReading || 0}, ${b.pngGas?.units || 0} u × ₹${formatINR(b.pngGas?.ratePerUnit || 0)})`,
    },
    {
      key: "water",
      label: "Water",
      preview: `₹${formatINR(b.water?.charge)} (${b.water?.units || 0} u)`,
      line: `Water: ₹${formatINR(b.water?.charge)} (${b.water?.prevReading || 0} → ${b.water?.currentReading || 0}, ${b.water?.units || 0} u × ₹${formatINR(b.water?.ratePerUnit || 0)})`,
    },
  ];
  if (Number(b.netAdditional)) {
    const addSign = b.netAdditional >= 0 ? "" : "-";
    items.push({
      key: "additional",
      label: b.customChargeName || "Additional / Late Fee",
      preview: `${addSign}₹${formatINR(Math.abs(b.netAdditional))}`,
      line: `${b.customChargeName || "Additional / Late Fee"}: ${addSign}₹${formatINR(Math.abs(b.netAdditional))}`,
    });
  }
  if (Number(b.carryForwardAmount)) {
    const cfSign = b.carryForwardType === "advance" ? "-" : "+";
    const cfLabel = `Previous ${b.carryForwardType === "advance" ? "Advance" : "Pending Due"}`;
    items.push({
      key: "carryForward",
      label: cfLabel,
      preview: `${cfSign}₹${formatINR(b.carryForwardAmount)}`,
      line: `${cfLabel}: ${cfSign}₹${formatINR(b.carryForwardAmount)}`,
    });
  }
  items.push(
    {
      key: "grandTotal",
      label: "Grand Total Billed",
      preview: `₹${formatINR(b.grandTotalBilled)}`,
      line: `Grand Total: ₹${formatINR(b.grandTotalBilled)}`,
    },
    {
      key: "amountPaid",
      label: "Amount Paid & Mode",
      preview: `₹${formatINR(b.totalAmountPaid)}${b.paymentMode ? ` (${b.paymentMode})` : ""}`,
      line: `Paid: ₹${formatINR(b.totalAmountPaid)}${b.paymentMode ? ` (${b.paymentMode})` : ""}`,
    },
    {
      key: "closingBalance",
      label: "Closing Balance / Status",
      preview: statusText,
      line: `Status: ${statusText}`,
    },
    {
      key: "upiDetails",
      label: "UPI ID & Payee Name",
      preview: b.upiId || "Not configured",
      line: `Pay via UPI: ${b.upiId || "—"} (${b.upiDisplayName || b.propertyName})`,
    }
  );
  if (String(b.ownerPhone || "").trim()) {
    items.push({
      key: "ownerPhone",
      label: "Owner Contact",
      preview: b.ownerPhone,
      line: `Contact: ${b.ownerPhone}`,
    });
  }
  if (String(b.notes || "").trim()) {
    items.push({
      key: "notes",
      label: "Important Notes",
      preview: b.notes,
      line: `Notes: ${b.notes}`,
    });
  }
  return items;
}

function buildSelectedWhatsAppMessage(b, selectedMap) {
  const items = buildReceiptWhatsAppItems(b);
  return items
    .filter((item) => selectedMap[item.key] !== false)
    .map((item) => item.line)
    .join("\n");
}

function wrapCanvasLines(ctx, text, maxWidth) {
  const raw = String(text || "").trim();
  if (!raw) return [""];
  const words = raw.split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

function loadImageFromDataUrl(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function renderSelectedReceiptImageFile(b, selectedMap, qrDataUrl) {
  const allItems = buildReceiptWhatsAppItems(b);
  const selectedItems = allItems.filter((item) => selectedMap[item.key] !== false);
  const selectedKeys = new Set(selectedItems.map((item) => item.key));
  const hasHeader = selectedKeys.has("header");
  const hasBillingDate = selectedKeys.has("billingDate");
  const hasUpi = selectedKeys.has("upiDetails");
  const showMasthead = hasHeader || hasBillingDate;
  const bodyItems = selectedItems.filter((item) => item.key !== "header" && item.key !== "billingDate" && item.key !== "upiDetails");
  const qrImg = hasUpi && qrDataUrl ? await loadImageFromDataUrl(qrDataUrl) : null;

  const W = 760;
  const PAD = 32;
  const INNER_W = W - PAD * 2;
  const SCALE = 2;

  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");

  const formatMeterSub = (m) => {
    const prev = Number(m?.prevReading) || 0;
    const curr = Number(m?.currentReading) || 0;
    const units = Number(m?.units) || 0;
    const rate = Number(m?.ratePerUnit) || 0;
    const add = Number(m?.additionalCharge) || 0;
    const readingPart = prev > 0 || curr > 0 ? `${prev} → ${curr}` : "—";
    const unitPart = `${units} u × ₹${formatINR(rate)}`;
    return add > 0 ? `${readingPart} · ${unitPart} + ₹${formatINR(add)}` : `${readingPart} · ${unitPart}`;
  };

  const rowSpecs = bodyItems.map((item) => {
    let sub = "";
    let value = item.preview;
    let accent = "#0f172a";
    let bg = null;
    let border = null;
    let boldRow = false;
    if (item.key === "electricity") {
      sub = formatMeterSub(b.electricity);
      value = `₹${formatINR(b.electricity?.charge)}`;
    } else if (item.key === "pngGas") {
      sub = formatMeterSub(b.pngGas);
      value = `₹${formatINR(b.pngGas?.charge)}`;
    } else if (item.key === "water") {
      sub = formatMeterSub(b.water);
      value = `₹${formatINR(b.water?.charge)}`;
    } else if (item.key === "grandTotal") {
      boldRow = true;
    } else if (item.key === "amountPaid") {
      accent = "#15803d";
    } else if (item.key === "closingBalance") {
      boldRow = true;
      if (b.closingBalance > 0) {
        accent = "#b91c1c";
        bg = "#fef2f2";
        border = "#fecaca";
      } else if (b.closingBalance < 0) {
        accent = "#0369a1";
        bg = "#f0f9ff";
        border = "#bae6fd";
      } else {
        accent = "#15803d";
        bg = "#f0fdf4";
        border = "#bbf7d0";
      }
    } else if (item.key === "carryForward") {
      accent = b.carryForwardType === "advance" ? "#0369a1" : "#b91c1c";
    }

    mctx.font = "500 13px system-ui, -apple-system, sans-serif";
    const isNote = item.key === "notes";
    const valueLines = isNote ? wrapCanvasLines(mctx, value, INNER_W - 24) : [String(value || "—")];
    const subLines = sub ? wrapCanvasLines(mctx, sub, INNER_W - 210) : [];
    const height = isNote
      ? 42 + valueLines.length * 18
      : bg
      ? 54
      : 34 + subLines.length * 17 + (boldRow ? 10 : 0);
    return { item, subLines, valueLines, isNote, accent, bg, border, boldRow, height };
  });

  const mastheadH = showMasthead ? 96 : 0;
  const bodyTopPad = bodyItems.length ? 22 : 0;
  const bodyH = rowSpecs.reduce((sum, r) => sum + r.height + 10, 0);
  const upiH = hasUpi ? (qrImg ? 186 : 92) : 0;
  const footerH = 44;
  const totalH = Math.max(180, mastheadH + bodyTopPad + bodyH + (hasUpi ? upiH + 18 : 0) + footerH);

  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = totalH * SCALE;
  const ctx = canvas.getContext("2d");
  ctx.scale(SCALE, SCALE);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, totalH);

  let y = 0;
  if (showMasthead) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, W, mastheadH);
    if (hasHeader) {
      ctx.font = "800 22px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("Monthly Rent Receipt", PAD, 42);
      ctx.font = "600 13px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText(b.billingMonth || "Rent Statement", PAD, 68);
    }
    if (hasBillingDate) {
      ctx.textAlign = hasHeader ? "right" : "left";
      const dx = hasHeader ? W - PAD : PAD;
      ctx.font = "700 15px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(hasHeader ? "Billing Date" : `Issued ${formatDisplayDateDDMMYYYY(b.billingDate) || "—"}`, dx, 42);
      if (hasHeader) {
        ctx.font = "500 13px ui-monospace, SFMono-Regular, monospace";
        ctx.fillStyle = "#cbd5e1";
        ctx.fillText(formatDisplayDateDDMMYYYY(b.billingDate) || "—", dx, 66);
      }
      ctx.textAlign = "left";
    }
    y = mastheadH;
  }

  y += bodyTopPad;
  for (let i = 0; i < rowSpecs.length; i++) {
    const row = rowSpecs[i];
    if (row.bg) {
      ctx.fillStyle = row.bg;
      ctx.strokeStyle = row.border || "#e2e8f0";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(PAD, y, INNER_W, row.height, 10);
      ctx.fill();
      ctx.stroke();

      ctx.font = "700 15px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = row.accent;
      ctx.fillText(row.item.label, PAD + 14, y + 32);

      ctx.textAlign = "right";
      ctx.font = "700 15px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText(row.valueLines[0], W - PAD - 14, y + 32);
      ctx.textAlign = "left";
    } else if (row.isNote) {
      ctx.fillStyle = "#f8fafc";
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(PAD, y, INNER_W, row.height, 10);
      ctx.fill();
      ctx.stroke();

      ctx.font = "700 12px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#475569";
      ctx.fillText(row.item.label, PAD + 12, y + 20);
      ctx.font = "500 13px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#0f172a";
      row.valueLines.forEach((ln, idx) => {
        ctx.fillText(ln, PAD + 12, y + 38 + idx * 18);
      });
    } else {
      if (row.item.key === "grandTotal") {
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(PAD, y);
        ctx.lineTo(W - PAD, y);
        ctx.stroke();
      }
      const labelY = y + (row.boldRow ? 26 : 20);
      ctx.font = row.boldRow ? "800 16px system-ui, -apple-system, sans-serif" : "600 14px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#0f172a";
      ctx.fillText(row.item.label, PAD, labelY);

      ctx.textAlign = "right";
      ctx.font = row.boldRow ? "800 17px ui-monospace, SFMono-Regular, monospace" : "700 14px ui-monospace, SFMono-Regular, monospace";
      ctx.fillStyle = row.accent;
      ctx.fillText(row.valueLines[0], W - PAD, labelY);
      ctx.textAlign = "left";

      if (row.subLines.length) {
        ctx.font = "500 12px ui-monospace, SFMono-Regular, monospace";
        ctx.fillStyle = "#64748b";
        row.subLines.forEach((ln, idx) => {
          ctx.fillText(ln, PAD, labelY + 18 + idx * 17);
        });
      }

      if (i < rowSpecs.length - 1 && !rowSpecs[i + 1].bg) {
        ctx.strokeStyle = "#f1f5f9";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PAD, y + row.height + 4);
        ctx.lineTo(W - PAD, y + row.height + 4);
        ctx.stroke();
      }
    }
    y += row.height + 10;
  }

  if (hasUpi) {
    y += 6;
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(PAD, y, INNER_W, upiH, 12);
    ctx.fill();
    ctx.stroke();

    const textLeft = qrImg ? PAD + 178 : PAD + 16;
    if (qrImg) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.roundRect(PAD + 14, y + 15, 148, 148, 10);
      ctx.fill();
      ctx.stroke();
      ctx.drawImage(qrImg, PAD + 22, y + 23, 132, 132);
    }

    ctx.font = "700 12px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#475569";
    ctx.fillText("SCAN OR PAY VIA UPI", textLeft, y + 36);

    ctx.font = "700 16px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#0369a1";
    ctx.fillText(String(b.upiId || "Not configured"), textLeft, y + 62);

    ctx.font = "600 14px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#0f172a";
    ctx.fillText(`Payee: ${b.upiDisplayName || b.propertyName || "—"}`, textLeft, y + (qrImg ? 88 : 82));

    if (qrImg) {
      ctx.font = "500 12px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#64748b";
      ctx.fillText("Works with GPay, PhonePe, Paytm & BHIM", textLeft, y + 114);
    }
    y += upiH + 12;
  }

  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD, totalH - 36);
  ctx.lineTo(W - PAD, totalH - 36);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.font = "500 11px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = "#64748b";
  ctx.fillText("This receipt is for personal use only and is not valid for government or official purposes.", W / 2, totalH - 16);
  ctx.textAlign = "left";

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, totalH - 2);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Failed to generate receipt image.");
  const safeFlat = String(b.flatName || "Flat").replace(/[^a-zA-Z0-9_-]+/g, "_");
  const safeMonth = String(b.billingMonthKey || "Receipt").replace(/[^a-zA-Z0-9_-]+/g, "_");
  const fileName = `Rent_Receipt_${safeFlat}_${safeMonth}.png`;
  const file = new File([blob], fileName, { type: "image/png" });
  return { file, blob, fileName, includedKeys: Array.from(selectedKeys) };
}

function renderReceiptModal() {
  const rawBill = state.receiptBill;
  if (!rawBill) return "";
  const bill = getImmutableReceiptData(rawBill);
  const payable = bill.closingBalance > 0 ? bill.closingBalance : bill.grandTotalBilled;
  const receiptNo = buildUniqueReceiptNumber(bill);
  const itemizedTotal = computeReceiptItemizedTotal(bill);
  const statusMeta =
    bill.closingBalance > 0
      ? { label: `Pending Due · ₹${formatINR(bill.closingBalance)}`, short: "Balance Due" }
      : bill.closingBalance < 0
      ? { label: `Advance Credit · ₹${formatINR(Math.abs(bill.closingBalance))}`, short: "Advance Paid" }
      : { label: "Paid in Full (₹0 Due)", short: "Paid in Full" };
  const isPaidInFull = statusMeta.short === "Paid in Full";
  const hasUpi = hasConfiguredUpiId(bill);
  const formatMeterDetail = (m) => {
    const prev = Number(m?.prevReading) || 0;
    const curr = Number(m?.currentReading) || 0;
    const units = Number(m?.units) || 0;
    const rate = Number(m?.ratePerUnit) || 0;
    const add = Number(m?.additionalCharge) || 0;
    const readingPart = prev > 0 || curr > 0 ? `${prev} → ${curr}` : "—";
    const unitPart = `${units} u × ₹${formatINR(rate)}`;
    return add > 0 ? `${readingPart} · ${unitPart} + ₹${formatINR(add)}` : `${readingPart} · ${unitPart}`;
  };
  const formatBillAmtCell = (val, signed = false) => {
    const num = roundMoney(Number(val) || 0);
    if (signed && num !== 0) {
      return `${num > 0 ? "+" : "-"}₹${formatINR(Math.abs(num))}`;
    }
    return `₹${formatINR(Math.abs(num))}`;
  };
  const issuedDateStr = bill.billingDate
    ? formatDisplayDateDDMMYYYY(bill.billingDate)
    : bill.createdAtMs
    ? formatDisplayDateDDMMYYYY(Number(bill.createdAtMs))
    : "—";
  return `
    <div class="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto" role="dialog" aria-modal="true" aria-label="UPI QR Rent Receipt" data-testid="receipt-modal">
      <div class="kh-receipt-sheet relative w-full max-w-3xl rounded-2xl shadow-[0_24px_70px_rgba(15,23,42,0.45)] overflow-hidden my-auto">
        <div class="kh-receipt-masthead px-6 py-5 flex flex-wrap items-start justify-between gap-4">
          <div class="space-y-1">
            <div class="kh-rm-title text-lg font-extrabold tracking-tight leading-none">
              Monthly Rent Statement
            </div>
            <div class="kh-rm-muted flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums pt-0.5">
              <span>Receipt No. ${esc(receiptNo)}</span>
            </div>
          </div>
          <div class="flex items-start gap-3">
            <div class="text-right">
              <div class="kh-rm-title text-base font-bold leading-tight">${esc(bill.billingMonth)}</div>
              <div class="kh-rm-muted text-xs font-mono tabular-nums mt-0.5">Receipt Date ${esc(issuedDateStr)}</div>
            </div>
            <button type="button" data-action="close-receipt" aria-label="Close receipt" class="kh-rm-close kh-receipt-no-print h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer transition shrink-0">${iconHtml("x", "h-4 w-4")}</button>
          </div>
        </div>

        <div class="kh-receipt-strip px-6 py-3.5 grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-2.5 text-xs">
          <div class="min-w-0">
            <div class="text-[11px] font-medium text-slate-500">Receipt No.</div>
            <div class="font-mono font-bold text-sm truncate mt-0.5 text-slate-900" data-testid="receipt-no">${esc(receiptNo)}</div>
          </div>
          <div class="min-w-0">
            <div class="text-[11px] font-medium text-slate-500">Receipt Date</div>
            <div class="font-mono font-semibold text-sm truncate mt-0.5 text-slate-900" data-testid="receipt-date">${esc(issuedDateStr)}</div>
          </div>
          <div class="min-w-0 sm:text-right">
            <div class="text-[11px] font-medium text-slate-500">Account Status</div>
            <div class="font-bold text-sm mt-0.5 ${bill.closingBalance > 0 ? "text-rose-700" : bill.closingBalance < 0 ? "text-sky-700" : "text-emerald-700"}" data-testid="receipt-account-status">${esc(statusMeta.short)}</div>
          </div>
          <div class="min-w-0">
            <div class="text-[11px] font-medium text-slate-500">Tenant</div>
            <div class="font-bold text-sm truncate mt-0.5 text-slate-900" data-testid="receipt-tenant-name">${esc(bill.renterName)}</div>
          </div>
          <div class="min-w-0">
            <div class="text-[11px] font-medium text-slate-500">Property &amp; Unit</div>
            <div class="font-semibold text-sm truncate mt-0.5 text-slate-900">${esc(bill.propertyName)} · ${esc(bill.flatName)}</div>
          </div>
          <div class="min-w-0 sm:text-right">
            <div class="text-[11px] font-medium text-slate-500">Payment Mode</div>
            <div class="font-semibold text-sm truncate mt-0.5 text-slate-900">${esc(bill.paymentMode || "—")}</div>
          </div>
        </div>

        <div class="kh-receipt-scroll-body max-h-[68vh] overflow-y-auto">
          <div class="kh-receipt-body-grid grid grid-cols-1 md:grid-cols-12">
            <div class="kh-receipt-left-col md:col-span-7 p-6 flex flex-col justify-between gap-5">
              <div>
                <div class="text-xs font-semibold mb-3 text-slate-700">Itemized Charges</div>
                <table class="w-full text-sm border-collapse">
                  <thead>
                    <tr class="text-[11px] font-semibold border-b border-slate-300 text-slate-500">
                      <th class="text-left pb-2 font-semibold">Description</th>
                      <th class="text-right pb-2 font-semibold">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody class="font-mono tabular-nums divide-y divide-slate-100">
                    <tr>
                      <td class="py-2.5 pr-3 font-sans">
                        <div class="font-semibold text-slate-900">Base Monthly Rent</div>
                        <div class="text-[11px] text-slate-500">Fixed flat rent for ${esc(bill.billingMonth)}</div>
                      </td>
                      <td class="py-2.5 text-right font-semibold align-top whitespace-nowrap text-slate-900" data-testid="receipt-base-rent">₹${formatINR(bill.baseRent)}</td>
                    </tr>
                    <tr>
                      <td class="py-2.5 pr-3 font-sans">
                        <div class="font-semibold text-slate-900">Electricity</div>
                        <div class="text-[11px] font-mono text-slate-500">${esc(formatMeterDetail(bill.electricity))}</div>
                      </td>
                      <td class="py-2.5 text-right font-semibold align-top whitespace-nowrap text-slate-900">₹${formatINR(bill.electricity?.charge)}</td>
                    </tr>
                    <tr>
                      <td class="py-2.5 pr-3 font-sans">
                        <div class="font-semibold text-slate-900">PNG Gas</div>
                        <div class="text-[11px] font-mono text-slate-500">${esc(formatMeterDetail(bill.pngGas))}</div>
                      </td>
                      <td class="py-2.5 text-right font-semibold align-top whitespace-nowrap text-slate-900">₹${formatINR(bill.pngGas?.charge)}</td>
                    </tr>
                    <tr>
                      <td class="py-2.5 pr-3 font-sans">
                        <div class="font-semibold text-slate-900">Water</div>
                        <div class="text-[11px] font-mono text-slate-500">${esc(formatMeterDetail(bill.water))}</div>
                      </td>
                      <td class="py-2.5 text-right font-semibold align-top whitespace-nowrap text-slate-900">₹${formatINR(bill.water?.charge)}</td>
                    </tr>
                    <tr>
                      <td class="py-2.5 pr-3 font-sans">
                        <div class="font-semibold text-slate-900">${esc(bill.customChargeName || "Additional Charge / Late Fee")}</div>
                        <div class="text-[11px] text-slate-500">Monthly adjustment</div>
                      </td>
                      <td class="py-2.5 text-right font-semibold align-top whitespace-nowrap text-slate-900" data-testid="receipt-additional-charge">${formatBillAmtCell(bill.netAdditional, true)}</td>
                    </tr>
                    <tr>
                      <td class="py-2.5 pr-3 font-sans">
                        <div class="font-semibold text-slate-900">${bill.carryForwardAmount ? `Carry-Forward Balance (${bill.carryForwardType === "advance" ? "Advance" : "Pending Due"})` : "Carry-Forward Balance"}</div>
                        <div class="text-[11px] text-slate-500">Carried forward from prior month</div>
                      </td>
                      <td class="py-2.5 text-right font-semibold align-top whitespace-nowrap ${bill.carryForwardAmount ? (bill.carryForwardType === "advance" ? "text-sky-700" : "text-rose-700") : "text-slate-900"}" data-testid="receipt-carry-forward">${bill.carryForwardAmount ? `${bill.carryForwardType === "advance" ? "-" : "+"}₹${formatINR(bill.carryForwardAmount)}` : "₹0"}</td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr class="kh-receipt-total-row border-t-2 border-slate-300 bg-slate-50" data-testid="receipt-total-amount-row">
                      <td class="py-2.5 pl-2 pr-3 font-sans font-extrabold text-sm text-slate-900">Total Amount</td>
                      <td class="py-2.5 pr-2 text-right font-mono font-extrabold text-sm tabular-nums whitespace-nowrap text-slate-900" data-testid="receipt-total-amount">${itemizedTotal < 0 ? "-" : ""}₹${formatINR(Math.abs(itemizedTotal))}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div class="space-y-2.5 pt-3 border-t-2 border-slate-300">
                <div class="flex items-baseline justify-between text-base font-extrabold">
                  <span class="text-slate-900">Grand Total Billed</span>
                  <span class="font-mono tabular-nums text-slate-900" data-testid="receipt-grand-total">₹${formatINR(bill.grandTotalBilled)}</span>
                </div>
                <div class="flex items-baseline justify-between text-sm font-semibold">
                  <span class="text-slate-700">Amount Paid${bill.paymentMode ? ` (${esc(bill.paymentMode)})` : ""}</span>
                  <span class="font-mono tabular-nums text-emerald-700">₹${formatINR(bill.totalAmountPaid)}</span>
                </div>
                <div class="rounded-xl px-3.5 py-2.5 flex items-center justify-between text-sm font-bold border ${bill.closingBalance > 0 ? "bg-rose-50 border-rose-200 text-rose-800" : bill.closingBalance < 0 ? "bg-sky-50 border-sky-200 text-sky-800" : "bg-emerald-50 border-emerald-200 text-emerald-800"}">
                  <span>Closing Balance</span>
                  <span class="font-mono tabular-nums" data-testid="receipt-balance">${esc(statusMeta.label)}</span>
                </div>
                ${
                  bill.notes
                    ? `<div class="pt-1 text-xs text-slate-700"><span class="font-semibold text-slate-900">Note:</span> ${esc(bill.notes)}</div>`
                    : ""
                }
              </div>
            </div>

            <div class="kh-receipt-right-col md:col-span-5 p-6 flex flex-col items-center justify-between text-center gap-4 border-t md:border-t-0 md:border-l border-slate-200 bg-slate-50">
              ${
                isPaidInFull
                  ? `
                    <div class="w-full space-y-1">
                      <div class="text-xs font-semibold text-emerald-700">Payment Settled</div>
                      <div class="text-[11px] text-slate-500">No further payment required</div>
                    </div>

                    <div class="kh-receipt-paid-badge flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-emerald-600 bg-emerald-50 px-7 py-6 text-emerald-700" data-testid="receipt-paid-badge">
                      <div class="inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white">
                        ${iconHtml("check", "h-6 w-6")}
                      </div>
                      <div class="text-3xl font-extrabold tracking-[0.18em] leading-none">PAID</div>
                      <div class="text-[11px] font-semibold">Paid in Full · ₹0 Due</div>
                    </div>
                  `
                  : hasUpi
                  ? `
                    <div class="w-full space-y-1">
                      <div class="text-xs font-semibold text-slate-700">Scan to Pay via UPI</div>
                      <div class="text-[11px] text-slate-500">Works with GPay, PhonePe, Paytm &amp; BHIM</div>
                    </div>

                    <div class="rounded-xl p-3 bg-white border border-slate-300" id="kh-receipt-qr-box">
                      ${
                        state.receiptQrUrl
                          ? `<img src="${state.receiptQrUrl}" alt="UPI QR Code" class="h-44 w-44 object-contain" data-testid="receipt-qr-img" />`
                          : `<div class="h-44 w-44 flex items-center justify-center text-xs text-slate-500">Generating QR...</div>`
                      }
                    </div>
                  `
                  : `
                    <div class="w-full space-y-1">
                      <div class="text-xs font-semibold text-slate-600">UPI QR Unavailable</div>
                      <div class="text-[11px] text-slate-500">No UPI ID set for this property</div>
                    </div>

                    <div class="w-full rounded-xl border border-dashed border-slate-300 bg-white/80 px-4 py-5 text-center space-y-1.5" data-testid="receipt-upi-not-configured">
                      <div class="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 mx-auto">
                        ${iconHtml("qr-code", "h-4 w-4")}
                      </div>
                      <div class="text-xs font-semibold text-slate-700">UPI ID Not Configured</div>
                      <div class="text-[11px] text-slate-500 leading-relaxed">Add a UPI ID in Property Settings to show a scannable payment QR code.</div>
                    </div>
                  `
              }

              <div class="w-full">
                <div class="text-[11px] font-medium text-slate-500">${bill.closingBalance > 0 ? "Amount Payable Now" : "Billed Statement Total"}</div>
                <div class="text-2xl font-extrabold font-mono tabular-nums tracking-tight mt-0.5 text-slate-900">₹${formatINR(payable)}</div>
              </div>

              <div class="w-full text-left text-xs space-y-2 pt-3 border-t border-slate-200">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-slate-500">UPI ID</span>
                  <span class="font-mono font-semibold truncate text-sky-700">${esc(bill.upiId || "Not configured")}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-slate-500">Payee Name</span>
                  <span class="font-semibold truncate text-slate-900">${esc(bill.upiDisplayName || bill.propertyName)}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-slate-500">Contact</span>
                  <span class="font-mono font-medium text-slate-900">${esc(bill.ownerPhone || "—")}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="px-6 py-3 text-center text-[11px] border-t border-slate-200 text-slate-500">
            This receipt is for personal use only and is not valid for government or official purposes.
          </div>
        </div>

        <div class="kh-receipt-footer kh-receipt-no-print flex flex-wrap items-center justify-between gap-2.5 px-6 py-3.5">
          <button type="button" data-action="close-receipt" class="rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 transition cursor-pointer whitespace-nowrap shrink-0">Close</button>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" data-action="receipt-whatsapp" data-testid="receipt-whatsapp-btn" class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer whitespace-nowrap shrink-0">${iconHtml("share-2", "h-3.5 w-3.5")}<span>WhatsApp</span></button>
            <button type="button" data-action="receipt-download" data-testid="receipt-download-btn" class="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer whitespace-nowrap shrink-0">${iconHtml("download", "h-3.5 w-3.5")}<span>Download</span></button>
            <button type="button" data-action="receipt-print" data-testid="receipt-print-btn" class="kh-receipt-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0">${iconHtml("printer", "h-3.5 w-3.5")}<span>Print</span></button>
          </div>
        </div>
        ${
          state.receiptWhatsAppMenuOpen
            ? (() => {
                const waItems = buildReceiptWhatsAppItems(bill);
                const selectedCount = waItems.filter((it) => state.receiptWhatsAppSelected[it.key] !== false).length;
                const previewMsg = buildSelectedWhatsAppMessage(bill, state.receiptWhatsAppSelected);
                const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(previewMsg)}`;
                return `
                  <div class="kh-receipt-no-print fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-5" data-testid="whatsapp-share-menu">
                    <div class="w-full max-w-xl rounded-2xl bg-white border border-slate-300 text-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                      <div class="flex items-center justify-between gap-3 px-5 py-4 bg-slate-900 text-white border-b border-slate-800">
                        <div>
                          <h3 class="text-sm font-bold flex items-center gap-2 text-white">${iconHtml("share-2", "h-4 w-4 text-emerald-400")}<span>Select Receipt Details for WhatsApp</span></h3>
                          <p class="text-[11px] mt-0.5 text-slate-300">Tick only the items you want included in text or image sharing (${selectedCount}/${waItems.length} selected).</p>
                        </div>
                        <button type="button" data-action="close-whatsapp-menu" aria-label="Close WhatsApp selector" class="h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer transition shrink-0 bg-white/10 hover:bg-white/20 text-white">${iconHtml("x", "h-4 w-4")}</button>
                      </div>
                      <div class="px-5 py-3 flex items-center justify-between gap-2 bg-slate-50 border-b border-slate-200">
                        <span class="text-xs font-semibold text-slate-700">Receipt Items &amp; Details</span>
                        <div class="flex items-center gap-2">
                          <button type="button" data-action="wa-select-all" data-testid="wa-select-all-btn" class="rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer transition bg-sky-100 text-sky-800 border border-sky-200">Select All</button>
                          <button type="button" data-action="wa-clear-all" data-testid="wa-clear-all-btn" class="rounded-md px-2.5 py-1 text-[11px] font-bold cursor-pointer transition bg-slate-100 text-slate-700 border border-slate-300">Clear All</button>
                        </div>
                      </div>
                      <div class="p-4 sm:p-5 overflow-y-auto space-y-4">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          ${waItems
                            .map((item) => {
                              const checked = state.receiptWhatsAppSelected[item.key] !== false;
                              return `
                              <label class="flex items-start gap-2.5 rounded-xl p-2.5 cursor-pointer transition select-none border ${checked ? "border-emerald-500 bg-emerald-50" : "border-slate-200 bg-white"}">
                                <input type="checkbox" data-wa-field="${esc(item.key)}" data-testid="wa-check-${esc(item.key)}" ${checked ? "checked" : ""} class="mt-0.5 h-4 w-4 rounded accent-emerald-600 cursor-pointer shrink-0" />
                                <span class="min-w-0 flex-1">
                                  <span class="block text-xs font-bold leading-tight text-slate-900">${esc(item.label)}</span>
                                  <span class="block text-[11px] font-mono truncate mt-0.5 text-slate-700">${esc(item.preview)}</span>
                                </span>
                              </label>`;
                            })
                            .join("")}
                        </div>
                        <div class="rounded-xl p-3 space-y-1.5 bg-slate-50 border border-slate-200">
                          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-700">Selected Text Preview (Highlight any portion to send only that part)</div>
                          <pre data-testid="whatsapp-message-preview" class="whitespace-pre-wrap font-mono text-[11px] leading-relaxed m-0 max-h-36 overflow-y-auto select-text text-slate-900">${esc(previewMsg || "No items selected. Tick at least one detail above.")}</pre>
                        </div>
                      </div>
                      <div class="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-slate-50 border-t border-slate-200">
                        <button type="button" data-action="close-whatsapp-menu" class="rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-800 cursor-pointer transition">Cancel</button>
                        <div class="flex flex-wrap items-center gap-2">
                          <button type="button" data-action="wa-send-text" data-testid="wa-send-text-btn" data-wa-url="${esc(waUrl)}" onmousedown="event.preventDefault()" ${selectedCount === 0 ? "disabled" : ""} class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed px-4 py-2 text-xs font-bold text-white cursor-pointer transition whitespace-nowrap">${iconHtml("send", "h-3.5 w-3.5")}<span>Send Text</span></button>
                          <button type="button" data-action="wa-send-image" data-testid="wa-send-image-btn" ${selectedCount === 0 ? "disabled" : ""} class="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-45 disabled:cursor-not-allowed px-4 py-2 text-xs font-bold text-white cursor-pointer transition whitespace-nowrap">${iconHtml("image", "h-3.5 w-3.5")}<span>Send Image</span></button>
                        </div>
                      </div>
                    </div>
                  </div>`;
              })()
            : ""
        }
      </div>
    </div>`;
}

async function openReceiptModal(rawBill) {
  const prop = (state.workspace.properties || []).find(
    (p) => p.id === rawBill?.propertyId || String(p.name || "").trim() === String(rawBill?.propertyName || "").trim()
  );
  const flat = (state.workspace.flats || []).find((f) => f.id === rawBill?.flatId);
  const enrichedRaw = {
    ...rawBill,
    propertyName: rawBill?.propertyName || prop?.name || "",
    flatName: rawBill?.flatName || flat?.flatName || "",
    upiId: rawBill?.upiId || prop?.upiId || "",
    upiDisplayName: rawBill?.upiDisplayName || prop?.upiDisplayName || prop?.name || "",
    ownerPhone: rawBill?.ownerPhone || prop?.ownerPhone || "",
  };
  const bill = getImmutableReceiptData(enrichedRaw);
  state.receiptBill = bill;
  state.receiptQrUrl = "";
  state.receiptWhatsAppMenuOpen = false;
  state.receiptWhatsAppSelected = {};
  renderApp();
  const url = await ensureReceiptQrDataUrl(bill);
  if (url && state.receiptBill && state.receiptBill.id === bill.id) {
    state.receiptQrUrl = url;
    const box = document.getElementById("kh-receipt-qr-box");
    if (box) {
      box.innerHTML = `<img src="${url}" alt="UPI QR Code" class="h-44 w-44 object-contain" data-testid="receipt-qr-img" />`;
    }
  }
}

async function ensureReceiptQrDataUrl(rawBill) {
  const bill = getImmutableReceiptData(rawBill);
  if (!hasConfiguredUpiId(bill) || roundMoney(Number(bill.closingBalance) || 0) === 0) {
    return "";
  }
  if (state.receiptBill && state.receiptBill.id === bill.id && state.receiptQrUrl) {
    return state.receiptQrUrl;
  }
  const payable = bill.closingBalance > 0 ? bill.closingBalance : bill.grandTotalBilled;
  const uri = buildUpiPaymentUri({
    upiId: bill.upiId || "",
    upiName: bill.upiDisplayName || bill.propertyName,
    amount: payable,
    note: `${bill.flatName} ${bill.billingMonth} Rent`,
  });
  if (!uri) return "";
  const qrLib = typeof QRCode !== "undefined" && QRCode && typeof QRCode.toDataURL === "function"
    ? QRCode
    : window.QRCode;
  if (!qrLib || typeof qrLib.toDataURL !== "function") return "";
  try {
    const url = await qrLib.toDataURL(uri, {
      width: 240,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    });
    if (url && state.receiptBill && state.receiptBill.id === bill.id) {
      state.receiptQrUrl = url;
    }
    return url || "";
  } catch {
    return "";
  }
}

function downloadReceiptHtmlFile(rawBill, qrUrl = "") {
  const b = getImmutableReceiptData(rawBill);
  const html = buildStandaloneReceiptHtml(b, qrUrl || state.receiptQrUrl || "");
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const safeFlat = String(b.flatName || "Flat").replace(/[^a-zA-Z0-9_-]+/g, "_");
  const safeMonth = String(b.billingMonthKey || b.billingMonth || "Receipt").replace(/[^a-zA-Z0-9_-]+/g, "_");
  const a = document.createElement("a");
  a.href = url;
  a.download = `Rent_Receipt_${safeFlat}_${safeMonth}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function renderReceiptPdfCanvas(rawBill, qrUrl = "") {
  const b = getImmutableReceiptData(rawBill);
  const payable = b.closingBalance > 0 ? b.closingBalance : b.grandTotalBilled;
  const itemizedTotal = computeReceiptItemizedTotal(b);
  const receiptNo = buildUniqueReceiptNumber(b);
  const isPaidInFull = roundMoney(Number(b.closingBalance) || 0) === 0;
  const hasUpi = hasConfiguredUpiId(b);
  const statusText =
    b.closingBalance > 0
      ? `Pending Due · ₹${formatINR(b.closingBalance)}`
      : b.closingBalance < 0
      ? `Advance Credit · ₹${formatINR(Math.abs(b.closingBalance))}`
      : "Paid in Full (₹0 Due)";
  const statusShort =
    b.closingBalance > 0 ? "Balance Due" : b.closingBalance < 0 ? "Advance Paid" : "Paid in Full";
  const statusColor = b.closingBalance > 0 ? "#b91c1c" : b.closingBalance < 0 ? "#0369a1" : "#15803d";
  const statusBg = b.closingBalance > 0 ? "#fef2f2" : b.closingBalance < 0 ? "#f0f9ff" : "#f0fdf4";
  const statusBorder = b.closingBalance > 0 ? "#fecaca" : b.closingBalance < 0 ? "#bae6fd" : "#bbf7d0";
  const issuedDate = b.billingDate
    ? formatDisplayDateDDMMYYYY(b.billingDate)
    : b.createdAtMs
    ? formatDisplayDateDDMMYYYY(Number(b.createdAtMs))
    : "—";

  const fmtMeter = (m) => {
    const prev = Number(m?.prevReading) || 0;
    const curr = Number(m?.currentReading) || 0;
    const units = Number(m?.units) || 0;
    const rate = Number(m?.ratePerUnit) || 0;
    const add = Number(m?.additionalCharge) || 0;
    const readingPart = prev > 0 || curr > 0 ? `${prev} → ${curr}` : "—";
    const unitPart = `${units} u × ₹${formatINR(rate)}`;
    return add > 0 ? `${readingPart} · ${unitPart} + ₹${formatINR(add)}` : `${readingPart} · ${unitPart}`;
  };

  const qrImg = !isPaidInFull && hasUpi && qrUrl ? await loadImageFromDataUrl(qrUrl) : null;

  const W = 820;
  const SCALE = 2;
  const LEFT_W = 492;
  const RIGHT_W = W - LEFT_W;
  const PAD = 26;

  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");

  const chargeRows = [
    { title: "Base Monthly Rent", sub: "", amount: `₹${formatINR(b.baseRent)}`, color: "#0f172a" },
    { title: "Electricity", sub: fmtMeter(b.electricity), amount: `₹${formatINR(b.electricity?.charge)}`, color: "#0f172a" },
    { title: "PNG Gas", sub: fmtMeter(b.pngGas), amount: `₹${formatINR(b.pngGas?.charge)}`, color: "#0f172a" },
    { title: "Water", sub: fmtMeter(b.water), amount: `₹${formatINR(b.water?.charge)}`, color: "#0f172a" },
  ];
  if (b.netAdditional) {
    chargeRows.push({
      title: String(b.customChargeName || "Additional / Late Fee"),
      sub: "",
      amount: `${b.netAdditional >= 0 ? "+" : "-"}₹${formatINR(Math.abs(b.netAdditional))}`,
      color: "#0f172a",
    });
  }
  if (b.carryForwardAmount) {
    chargeRows.push({
      title: `Carry-Forward (${b.carryForwardType === "advance" ? "Advance" : "Pending Due"})`,
      sub: "",
      amount: `${b.carryForwardType === "advance" ? "-" : "+"}₹${formatINR(b.carryForwardAmount)}`,
      color: b.carryForwardType === "advance" ? "#0369a1" : "#b91c1c",
    });
  }

  mctx.font = "500 12px system-ui, -apple-system, sans-serif";
  const noteLines = b.notes ? wrapCanvasLines(mctx, `Note: ${b.notes}`, LEFT_W - PAD * 2) : [];

  const headerH = 82;
  const stripH = 108;
  const tableHeaderH = 28;
  const rowsTotalH = chargeRows.reduce((sum, r) => sum + (r.sub ? 48 : 34), 0) + 40;
  const totalsH = 118 + (noteLines.length ? 12 + noteLines.length * 17 : 0);
  const leftBodyH = PAD + tableHeaderH + rowsTotalH + 18 + totalsH + PAD;
  const rightBodyH = PAD + 44 + (isPaidInFull ? 168 : qrImg ? 202 : 24) + 64 + 102 + PAD;
  const bodyH = Math.max(leftBodyH, rightBodyH);
  const disclaimerH = 42;
  const H = headerH + stripH + bodyH + disclaimerH;

  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext("2d");
  ctx.scale(SCALE, SCALE);

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0.75, 0.75, W - 1.5, H - 1.5);

  // 1. Header bar
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, W, headerH);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 22px system-ui, -apple-system, sans-serif";
  ctx.fillText("Monthly Rent Statement", PAD, 37);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "500 12px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`Receipt No. ${receiptNo}`, PAD, 59);

  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 16px system-ui, -apple-system, sans-serif";
  ctx.fillText(String(b.billingMonth || "—"), W - PAD, 37);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "500 12px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`Receipt Date ${issuedDate}`, W - PAD, 59);
  ctx.textAlign = "left";

  // 2. Top Details Strip (3x2 grid)
  const stripY = headerH;
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(1, stripY, W - 2, stripH);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, stripY + stripH);
  ctx.lineTo(W, stripY + stripH);
  ctx.stroke();

  const drawStripField = (x, rowIdx, label, value, opts = {}) => {
    const align = opts.align || "left";
    const maxWidth = opts.maxWidth || 225;
    const baseY = stripY + (rowIdx === 0 ? 22 : 68);
    ctx.textAlign = align;
    ctx.fillStyle = "#64748b";
    ctx.font = "500 11px system-ui, -apple-system, sans-serif";
    ctx.fillText(label, x, baseY);

    ctx.fillStyle = opts.color || "#0f172a";
    ctx.font = opts.font || "700 13px system-ui, -apple-system, sans-serif";
    let text = String(value || "—");
    while (text.length > 3 && ctx.measureText(text).width > maxWidth) {
      text = `${text.slice(0, -2)}…`;
    }
    ctx.fillText(text, x, baseY + 19);
    ctx.textAlign = "left";
  };

  drawStripField(PAD, 0, "Receipt No.", receiptNo, { font: "700 13px ui-monospace, SFMono-Regular, Menlo, monospace" });
  drawStripField(PAD + 260, 0, "Receipt Date", issuedDate, { font: "700 13px ui-monospace, SFMono-Regular, Menlo, monospace" });
  drawStripField(W - PAD, 0, "Account Status", statusShort, { align: "right", color: statusColor });
  drawStripField(PAD, 1, "Tenant", b.renterName || "—");
  drawStripField(PAD + 260, 1, "Property & Unit", `${b.propertyName || "—"} · ${b.flatName || "—"}`);
  drawStripField(W - PAD, 1, "Payment Mode", b.paymentMode || "—", { align: "right" });

  // 3. Two-column main section
  const bodyY = stripY + stripH;
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(LEFT_W, bodyY, RIGHT_W - 1, bodyH);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(LEFT_W, bodyY);
  ctx.lineTo(LEFT_W, bodyY + bodyH);
  ctx.stroke();

  let ly = bodyY + PAD;
  ctx.fillStyle = "#64748b";
  ctx.font = "600 11px system-ui, -apple-system, sans-serif";
  ctx.fillText("Description", PAD, ly + 12);
  ctx.textAlign = "right";
  ctx.fillText("Amount (₹)", LEFT_W - PAD, ly + 12);
  ctx.textAlign = "left";

  ly += tableHeaderH;
  ctx.strokeStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.moveTo(PAD, ly - 6);
  ctx.lineTo(LEFT_W - PAD, ly - 6);
  ctx.stroke();

  for (let i = 0; i < chargeRows.length; i += 1) {
    const r = chargeRows[i];
    const rowH = r.sub ? 48 : 34;

    ctx.fillStyle = "#0f172a";
    ctx.font = "700 13px system-ui, -apple-system, sans-serif";
    ctx.fillText(r.title, PAD, ly + 15);

    if (r.sub) {
      ctx.fillStyle = "#64748b";
      ctx.font = "500 11px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(r.sub, PAD, ly + 32);
    }

    ctx.textAlign = "right";
    ctx.fillStyle = r.color;
    ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(r.amount, LEFT_W - PAD, ly + 15);
    ctx.textAlign = "left";

    ly += rowH;
    ctx.strokeStyle = "#f1f5f9";
    ctx.beginPath();
    ctx.moveTo(PAD, ly - 4);
    ctx.lineTo(LEFT_W - PAD, ly - 4);
    ctx.stroke();
  }

  // Bold Total Amount row at bottom of itemized charges
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(PAD, ly, LEFT_W - PAD * 2, 34);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, ly);
  ctx.lineTo(LEFT_W - PAD, ly);
  ctx.stroke();
  ctx.lineWidth = 1;

  ctx.fillStyle = "#0f172a";
  ctx.font = "800 14px system-ui, -apple-system, sans-serif";
  ctx.fillText("Total Amount", PAD + 8, ly + 22);
  ctx.textAlign = "right";
  ctx.font = "800 14px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`${itemizedTotal < 0 ? "-" : ""}₹${formatINR(Math.abs(itemizedTotal))}`, LEFT_W - PAD - 8, ly + 22);
  ctx.textAlign = "left";
  ly += 40;

  // Totals block
  ly += 10;
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, ly);
  ctx.lineTo(LEFT_W - PAD, ly);
  ctx.stroke();
  ctx.lineWidth = 1;

  ly += 24;
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 15px system-ui, -apple-system, sans-serif";
  ctx.fillText("Grand Total Billed", PAD, ly);
  ctx.textAlign = "right";
  ctx.font = "800 15px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`₹${formatINR(b.grandTotalBilled)}`, LEFT_W - PAD, ly);
  ctx.textAlign = "left";

  ly += 24;
  ctx.fillStyle = "#334155";
  ctx.font = "600 13px system-ui, -apple-system, sans-serif";
  ctx.fillText(`Amount Paid${b.paymentMode ? ` (${b.paymentMode})` : ""}`, PAD, ly);
  ctx.textAlign = "right";
  ctx.fillStyle = "#15803d";
  ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`₹${formatINR(b.totalAmountPaid)}`, LEFT_W - PAD, ly);
  ctx.textAlign = "left";

  // Closing Balance pill box
  ly += 14;
  const pillH = 38;
  ctx.fillStyle = statusBg;
  ctx.strokeStyle = statusBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(PAD, ly, LEFT_W - PAD * 2, pillH, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = statusColor;
  ctx.font = "700 13px system-ui, -apple-system, sans-serif";
  ctx.fillText("Closing Balance", PAD + 12, ly + 24);
  ctx.textAlign = "right";
  ctx.font = "700 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(statusText, LEFT_W - PAD - 12, ly + 24);
  ctx.textAlign = "left";

  ly += pillH;
  if (noteLines.length) {
    ly += 18;
    ctx.fillStyle = "#334155";
    ctx.font = "500 12px system-ui, -apple-system, sans-serif";
    noteLines.forEach((ln, idx) => {
      ctx.fillText(ln, PAD, ly + idx * 17);
    });
  }

  // Right column: PAID badge when Paid in Full, else UPI QR
  const rxCenter = LEFT_W + RIGHT_W / 2;
  let ry = bodyY + PAD;

  ctx.textAlign = "center";
  if (isPaidInFull) {
    ctx.fillStyle = "#15803d";
    ctx.font = "700 13px system-ui, -apple-system, sans-serif";
    ctx.fillText("Payment Settled", rxCenter, ry + 14);
    ctx.fillStyle = "#64748b";
    ctx.font = "500 11px system-ui, -apple-system, sans-serif";
    ctx.fillText("No further payment required", rxCenter, ry + 32);

    ry += 56;
    const badgeW = 196;
    const badgeH = 124;
    const badgeX = rxCenter - badgeW / 2;
    ctx.fillStyle = "#f0fdf4";
    ctx.strokeStyle = "#15803d";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(badgeX, ry, badgeW, badgeH, 16);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1;

    ctx.fillStyle = "#15803d";
    ctx.font = "900 34px system-ui, -apple-system, sans-serif";
    ctx.fillText("PAID", rxCenter, ry + 64);

    ctx.fillStyle = "#166534";
    ctx.font = "700 12px system-ui, -apple-system, sans-serif";
    ctx.fillText("Paid in Full · ₹0 Due", rxCenter, ry + 94);
    ry += badgeH + 26;
  } else if (hasUpi) {
    ctx.fillStyle = "#334155";
    ctx.font = "700 13px system-ui, -apple-system, sans-serif";
    ctx.fillText("Scan to Pay via UPI", rxCenter, ry + 14);
    ctx.fillStyle = "#64748b";
    ctx.font = "500 11px system-ui, -apple-system, sans-serif";
    ctx.fillText("Works with GPay, PhonePe, Paytm & BHIM", rxCenter, ry + 32);

    ry += 48;
    if (qrImg) {
      const qrBox = 186;
      const qrX = rxCenter - qrBox / 2;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(qrX, ry, qrBox, qrBox, 12);
      ctx.fill();
      ctx.stroke();
      ctx.drawImage(qrImg, qrX + 10, ry + 10, qrBox - 20, qrBox - 20);
      ry += qrBox + 20;
    } else {
      ry += 16;
    }
  } else {
    ctx.fillStyle = "#475569";
    ctx.font = "700 13px system-ui, -apple-system, sans-serif";
    ctx.fillText("UPI QR Unavailable", rxCenter, ry + 14);
    ctx.fillStyle = "#64748b";
    ctx.font = "500 11px system-ui, -apple-system, sans-serif";
    ctx.fillText("No UPI ID configured for this property", rxCenter, ry + 32);
    ry += 74;
  }

  ctx.fillStyle = "#64748b";
  ctx.font = "500 11px system-ui, -apple-system, sans-serif";
  ctx.fillText(b.closingBalance > 0 ? "Amount Payable Now" : "Billed Statement Total", rxCenter, ry + 10);

  ctx.fillStyle = "#0f172a";
  ctx.font = "800 24px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`₹${formatINR(payable)}`, rxCenter, ry + 38);
  ctx.textAlign = "left";

  // Payee metadata pinned near bottom of right column
  const metaY = bodyY + bodyH - PAD - 68;
  ctx.strokeStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.moveTo(LEFT_W + PAD, metaY - 12);
  ctx.lineTo(W - PAD, metaY - 12);
  ctx.stroke();

  const drawMetaRow = (yPos, label, val, opts = {}) => {
    ctx.fillStyle = "#64748b";
    ctx.font = "500 12px system-ui, -apple-system, sans-serif";
    ctx.fillText(label, LEFT_W + PAD, yPos);

    ctx.textAlign = "right";
    ctx.fillStyle = opts.color || "#0f172a";
    ctx.font = opts.font || "700 12px system-ui, -apple-system, sans-serif";
    let t = String(val || "—");
    const maxW = RIGHT_W - PAD * 2 - 74;
    while (t.length > 3 && ctx.measureText(t).width > maxW) {
      t = `${t.slice(0, -2)}…`;
    }
    ctx.fillText(t, W - PAD, yPos);
    ctx.textAlign = "left";
  };

  drawMetaRow(metaY + 8, "UPI ID", b.upiId || "Not configured", {
    color: "#0369a1",
    font: "600 12px ui-monospace, SFMono-Regular, Menlo, monospace",
  });
  drawMetaRow(metaY + 32, "Payee Name", b.upiDisplayName || b.propertyName || "—", {
    color: "#0f172a",
    font: "700 12px system-ui, -apple-system, sans-serif",
  });
  drawMetaRow(metaY + 56, "Contact", b.ownerPhone || "—", {
    color: "#0f172a",
    font: "500 12px ui-monospace, SFMono-Regular, Menlo, monospace",
  });

  // 4. Footer disclaimer
  const discY = bodyY + bodyH;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(1, discY, W - 2, disclaimerH - 1);
  ctx.strokeStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.moveTo(0, discY);
  ctx.lineTo(W, discY);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#64748b";
  ctx.font = "500 11px system-ui, -apple-system, sans-serif";
  ctx.fillText("This receipt is for personal use only and is not valid for government or official purposes.", W / 2, discY + 25);
  ctx.textAlign = "left";

  return canvas;
}

async function downloadReceiptPdfFile(rawBill, qrUrl = "") {
  if (!rawBill) {
    if (typeof showToast === "function") showToast("No receipt is open to download.");
    return { ok: false };
  }
  const b = getImmutableReceiptData(rawBill);
  const resolvedQr = qrUrl || (await ensureReceiptQrDataUrl(b));
  const canvas = await renderReceiptPdfCanvas(b, resolvedQr);
  const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.96);
  const jpegBytes = decodeBase64ToUint8Array(jpegDataUrl);
  const pdfBytes = buildSinglePagePdfFromJpeg(jpegBytes, canvas.width, canvas.height);
  const fileName = buildReceiptPdfFileName(b);

  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
  if (typeof showToast === "function") {
    showToast(`Downloaded ${fileName}`);
  }
  return { ok: true, fileName, byteLength: pdfBytes.length };
}

async function printReceiptDocument(rawBill) {
  if (!rawBill) {
    if (typeof showToast === "function") showToast("No receipt is open to print.");
    return { ok: false, mode: "none" };
  }
  const bill = getImmutableReceiptData(rawBill);
  const qrUrl = await ensureReceiptQrDataUrl(bill);
  const html = buildStandaloneReceiptHtml(bill, qrUrl);

  const prevFrame = document.getElementById("kh-receipt-print-frame");
  if (prevFrame) prevFrame.remove();

  const iframe = document.createElement("iframe");
  iframe.id = "kh-receipt-print-frame";
  iframe.setAttribute("aria-hidden", "true");
  iframe.setAttribute("tabindex", "-1");
  iframe.style.position = "fixed";
  iframe.style.left = "-9999px";
  iframe.style.top = "0";
  iframe.style.width = "820px";
  iframe.style.height = "1120px";
  iframe.style.border = "0";
  iframe.style.opacity = "0";
  iframe.style.pointerEvents = "none";
  document.body.appendChild(iframe);

  let cleanedUp = false;
  let fallbackTimer = null;
  const cleanupFrame = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    try {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    } catch {}
  };

  try {
    await new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      const loadTimeout = setTimeout(done, 1500);
      iframe.onload = () => {
        clearTimeout(loadTimeout);
        done();
      };
      if ("srcdoc" in iframe) {
        iframe.srcdoc = html;
      } else if (iframe.contentDocument) {
        iframe.contentDocument.open();
        iframe.contentDocument.write(html);
        iframe.contentDocument.close();
        clearTimeout(loadTimeout);
        done();
      } else {
        clearTimeout(loadTimeout);
        done();
      }
    });

    const frameWin = iframe.contentWindow;
    const frameDoc = iframe.contentDocument;
    if (!frameWin || !frameDoc) {
      throw new Error("Print frame unavailable");
    }

    const imgs = Array.from(frameDoc.querySelectorAll("img"));
    if (imgs.length > 0) {
      await Promise.race([
        Promise.all(
          imgs.map((img) =>
            img.complete
              ? Promise.resolve()
              : new Promise((res) => {
                  img.addEventListener("load", res, { once: true });
                  img.addEventListener("error", res, { once: true });
                })
          )
        ),
        new Promise((res) => setTimeout(res, 1200)),
      ]);
    }

    let beforePrintFired = false;
    frameWin.addEventListener("beforeprint", () => {
      beforePrintFired = true;
    }, { once: true });
    frameWin.addEventListener("afterprint", () => {
      setTimeout(cleanupFrame, 300);
    }, { once: true });
    fallbackTimer = setTimeout(cleanupFrame, 300000);

    const startMs = Date.now();
    frameWin.focus();
    frameWin.print();
    const elapsedMs = Date.now() - startMs;

    let inEmbeddedFrame = false;
    try {
      inEmbeddedFrame = window.self !== window.top;
    } catch {
      inEmbeddedFrame = true;
    }
    if (!beforePrintFired && elapsedMs < 25 && inEmbeddedFrame) {
      cleanupFrame();
      downloadReceiptHtmlFile(bill, qrUrl);
      if (typeof showToast === "function") {
        showToast("Print popup is blocked in preview mode — downloaded printable receipt file instead.");
      }
      return { ok: true, mode: "download-fallback" };
    }
    return { ok: true, mode: "iframe-print" };
  } catch {
    cleanupFrame();
    try {
      window.print();
      return { ok: true, mode: "window-print" };
    } catch {
      downloadReceiptHtmlFile(bill, qrUrl);
      if (typeof showToast === "function") {
        showToast("Direct printing unavailable — downloaded printable receipt file instead.");
      }
      return { ok: true, mode: "download-fallback" };
    }
  }
}

function renderSessionConflictModal() {
  if (!state.sessionConflict) return "";
  return `
    <div role="alertdialog" aria-modal="true" aria-labelledby="session-conflict-title" aria-describedby="session-conflict-desc" data-testid="session-conflict-modal" class="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/90 backdrop-blur-lg p-4 select-none">
      <div class="w-full max-w-md rounded-3xl border border-amber-400/40 bg-slate-900/98 text-white shadow-[0_28px_80px_rgba(0,0,0,0.85)] overflow-hidden">
        <div class="flex items-center gap-3 border-b border-white/15 bg-amber-500/15 px-6 py-4">
          <div class="h-10 w-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">${iconHtml("alert-triangle", "h-5 w-5 text-amber-300")}</div>
          <div>
            <h2 id="session-conflict-title" class="text-base font-extrabold text-white">Logged In Elsewhere</h2>
            <p class="text-[11px] font-mono text-amber-200">Single-Device Security Alert · @${esc(state.sessionConflict.username)}</p>
          </div>
        </div>
        <div class="px-6 py-5 space-y-5">
          <p id="session-conflict-desc" class="text-sm leading-relaxed text-slate-200">You have been logged out because your account was logged into from another device.</p>
          <button type="button" data-action="conflict-ok" data-testid="session-conflict-ok-btn" class="w-full h-11 rounded-xl bg-[#007BFF] hover:bg-blue-500 text-sm font-bold text-white shadow-lg shadow-blue-600/30 cursor-pointer transition">OK</button>
        </div>
      </div>
    </div>`;
}

function renderAccountBlockedModal() {
  if (!state.accountBlockedModal) return "";
  return `
    <div role="alertdialog" aria-modal="true" aria-labelledby="account-blocked-title" aria-describedby="account-blocked-desc" data-testid="account-blocked-modal" class="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/90 backdrop-blur-lg p-4 select-none">
      <div class="w-full max-w-md rounded-3xl border border-rose-500/50 bg-slate-900 text-white shadow-[0_28px_90px_rgba(0,0,0,0.9)] overflow-hidden">
        <div class="flex items-center gap-3 border-b border-white/15 bg-rose-500/20 px-6 py-4">
          <div class="h-11 w-11 rounded-2xl bg-rose-500/25 border border-rose-400/40 flex items-center justify-center shrink-0">${iconHtml("ban", "h-5 w-5 text-rose-300")}</div>
          <div>
            <h2 id="account-blocked-title" class="text-lg font-extrabold text-white">Account Blocked</h2>
            <p class="text-[11px] font-mono text-rose-200">Security Enforcement · @${esc(state.accountBlockedModal.username || "")}</p>
          </div>
        </div>
        <div class="px-6 py-5 space-y-5">
          <p id="account-blocked-desc" class="text-sm leading-relaxed text-slate-200">Your account has been blocked by an administrator. Click OK to sign out.</p>
          <button type="button" data-action="account-blocked-ok" data-testid="account-blocked-ok-btn" class="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-bold text-white shadow-lg shadow-rose-600/30 cursor-pointer transition">OK</button>
        </div>
      </div>
    </div>`;
}

function renderPhotoZoomModal() {
  if (!state.profileZoomPhoto) return "";
  const z = state.profileZoomPhoto;
  const isDark = getResolvedTheme() === "dark";
  const zoomScale = Math.max(0.5, Math.min(4, Number(z.scale) || 1));
  const panX = Number(z.panX || 0);
  const panY = Number(z.panY || 0);
  const zoomPct = Math.round(zoomScale * 100);
  const hasUtrDeleteOnly = Boolean(z.utrPaymentId);
  const hasTicketDeleteOnly = Boolean(z.ticketPhotoId);
  const hasAnyDelete = hasUtrDeleteOnly || hasTicketDeleteOnly;
  const zoomCandidates = buildDriveImageCandidateUrls(z.fileId, z.url);
  const primaryZoomUrl = zoomCandidates[0] || z.url || "";
  const zoomFallbacksJson = esc(JSON.stringify(zoomCandidates.slice(1)));
  return `
    <div data-action="close-zoom" data-zoom-backdrop="true" data-testid="photo-zoom-modal" role="dialog" aria-modal="true" class="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-3 sm:p-6">
      <div data-zoom-card="true" class="relative max-w-4xl w-full rounded-2xl border p-4 shadow-2xl space-y-3 ${isDark ? "border-slate-700 bg-slate-900 text-slate-100" : "border-slate-200 bg-white text-slate-900"}">
        <div class="flex flex-wrap items-center justify-between gap-2.5 border-b pb-3 ${isDark ? "border-slate-800" : "border-slate-100"}">
          <div class="min-w-0">
            <span class="block text-sm font-extrabold truncate max-w-[420px] ${isDark ? "text-white" : "text-slate-900"}" data-testid="photo-zoom-title">${esc(z.title || "Photo Preview")}</span>
            ${z.subtitle ? `<span class="block text-[11px] font-medium truncate max-w-[420px] ${isDark ? "text-slate-400" : "text-slate-500"}">${esc(z.subtitle)}</span>` : ""}
          </div>
          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            <button type="button" data-action="zoom-out" data-testid="photo-zoom-out-btn" aria-label="Zoom out" title="Zoom Out" class="h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer transition ${isDark ? "bg-slate-800 hover:bg-slate-700 text-slate-100" : "bg-slate-100 hover:bg-slate-200 text-slate-800"}">${iconHtml("zoom-out", "h-4 w-4")}</button>
            <button type="button" data-action="zoom-reset" data-testid="photo-zoom-level" title="Reset zoom & pan" class="h-8 px-2.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition ${isDark ? "bg-slate-800 hover:bg-slate-700 text-slate-100" : "bg-slate-100 hover:bg-slate-200 text-slate-800"}">${zoomPct}%</button>
            <button type="button" data-action="zoom-in" data-testid="photo-zoom-in-btn" aria-label="Zoom in" title="Zoom In" class="h-8 w-8 rounded-lg flex items-center justify-center cursor-pointer transition ${isDark ? "bg-slate-800 hover:bg-slate-700 text-slate-100" : "bg-slate-100 hover:bg-slate-200 text-slate-800"}">${iconHtml("zoom-in", "h-4 w-4")}</button>
            <button type="button" data-action="zoom-download" data-testid="photo-zoom-download-btn" aria-label="Download photo" title="Download Photo" class="h-8 px-3 rounded-lg bg-[#007BFF] hover:bg-blue-600 kh-ap-solid-text text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition">${iconHtml("download", "h-3.5 w-3.5")}<span>Download</span></button>
            ${
              hasAnyDelete
                ? `<button type="button" ${z.deletingPhotoOnly ? "disabled" : ""} data-action="zoom-delete-utr-photo-prompt" data-testid="utr-proof-delete-photo-only-btn" class="h-8 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 kh-ap-solid-text text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition">${iconHtml("trash-2", "h-3.5 w-3.5")}<span>Delete Photo Only</span></button>`
                : ""
            }
            <button type="button" data-action="close-zoom" data-testid="photo-zoom-close-btn" aria-label="Close Zoom Preview" class="h-8 w-8 rounded-full flex items-center justify-center cursor-pointer transition ${isDark ? "bg-slate-800 hover:bg-slate-700 text-slate-200" : "bg-slate-100 hover:bg-slate-200 text-slate-700"}">${iconHtml("x", "h-4 w-4")}</button>
          </div>
        </div>
        ${
          hasAnyDelete && z.confirmDeletePhotoOnly
            ? `<div data-testid="utr-proof-delete-confirm-bar" class="rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 ${isDark ? "border-rose-500/40 bg-rose-950/60" : "border-rose-200 bg-rose-50"}">
                <span class="text-xs font-semibold ${isDark ? "text-rose-200" : "text-rose-900"}">Permanently delete this image from Google Drive &amp; clear its link without deleting the record?</span>
                <div class="flex items-center gap-2 shrink-0">
                  <button type="button" ${z.deletingPhotoOnly ? "disabled" : ""} data-action="zoom-delete-utr-photo-cancel" data-testid="utr-proof-delete-cancel-btn" class="h-8 px-3 rounded-lg border text-xs font-bold cursor-pointer ${isDark ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-white border-slate-300 text-slate-700"}">Cancel</button>
                  <button type="button" ${z.deletingPhotoOnly ? "disabled" : ""} data-action="${hasTicketDeleteOnly ? "zoom-delete-ticket-photo-confirm" : "zoom-delete-utr-photo-confirm"}" data-testid="utr-proof-delete-confirm-btn" class="h-8 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 kh-ap-solid-text text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">${iconHtml(z.deletingPhotoOnly ? "loader-2" : "trash-2", `h-3.5 w-3.5 ${z.deletingPhotoOnly ? "animate-spin" : ""}`)}<span>${z.deletingPhotoOnly ? "Deleting..." : "Confirm Delete Photo"}</span></button>
                </div>
              </div>`
            : ""
        }
        <div id="kh-zoom-viewport" data-testid="photo-zoom-viewport" class="relative rounded-xl bg-slate-950 overflow-hidden h-[66vh] min-h-[300px] flex items-center justify-center select-none touch-none cursor-grab active:cursor-grabbing">
          <img id="kh-zoom-img" src="${esc(primaryZoomUrl)}" referrerpolicy="no-referrer" data-fallbacks="${zoomFallbacksJson}" data-fb-idx="0" onerror="window.__khHandleChatImgError && window.__khHandleChatImgError(this)" draggable="false" alt="${esc(z.title || "Photo Preview")}" data-testid="photo-zoom-img" data-zoom-scale="${zoomScale}" style="transform: translate(${panX}px, ${panY}px) scale(${zoomScale}); transform-origin: center center;" class="max-h-[62vh] max-w-full object-contain rounded-lg pointer-events-none" />
          <div data-zoom-img-fallback class="hidden flex flex-col items-center justify-center text-center px-6 py-8 text-slate-300 space-y-2">
            <div class="h-12 w-12 rounded-2xl bg-slate-800 flex items-center justify-center text-teal-400">${iconHtml("image", "h-6 w-6")}</div>
            <p class="text-sm font-bold text-white">Preview Unavailable</p>
            <p class="text-xs text-slate-400 max-w-xs">This image could not be previewed directly. Click Download above to save or open it from Google Drive.</p>
          </div>
          ${z.watermark ? `<div data-testid="photo-zoom-watermark" class="pointer-events-none absolute bottom-3 left-3 right-3 text-center"><span class="inline-block rounded-lg bg-slate-950/80 border border-white/15 px-3 py-1 text-[11px] font-mono font-bold text-white shadow">${esc(z.watermark)}</span></div>` : ""}
          <span class="pointer-events-none absolute top-2.5 right-3 rounded-md bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-slate-300">Drag to pan • +/- to zoom</span>
        </div>
      </div>
    </div>`;
}

function renderHistoryImagePreviewModal() {
  const p = state.historyImagePreview;
  if (!p) return "";
  const subLine = [p.flatName, p.renterName].filter(Boolean).join(" · ");
  const titleText = p.billingMonth ? `${p.slotLabel} — ${p.billingMonth}` : p.slotLabel;
  return `
    <div data-action="close-history-image-preview" data-history-img-backdrop="true" data-testid="history-image-preview-modal" role="dialog" aria-modal="true" aria-labelledby="kh-history-img-modal-title" class="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 sm:p-6">
      <div data-history-img-card="true" class="relative max-w-3xl w-full rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl overflow-hidden">
        <div class="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="h-9 w-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">${iconHtml("image", "h-4.5 w-4.5")}</div>
            <div class="min-w-0">
              <h3 id="kh-history-img-modal-title" class="text-sm sm:text-base font-extrabold text-slate-900 truncate" data-testid="history-image-preview-title">${esc(titleText)}</h3>
              ${subLine ? `<p class="text-xs font-medium text-slate-500 truncate">${esc(subLine)}</p>` : ""}
            </div>
          </div>
          <button type="button" data-action="close-history-image-preview" data-testid="history-image-preview-close-btn" aria-label="Close Image Preview" class="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition shrink-0">${iconHtml("x", "h-4 w-4")}</button>
        </div>
        <div class="p-4 sm:p-5 bg-slate-50">
          <div class="rounded-xl border border-slate-200 bg-white overflow-hidden flex items-center justify-center min-h-[220px]">
            <img src="${esc(p.displayUrl)}" alt="${esc(titleText)}" data-testid="history-image-preview-img" class="max-h-[66vh] w-full object-contain" />
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 bg-white px-5 py-3.5">
          <button type="button" data-action="history-img-download" data-testid="history-img-download-btn" ${p.downloading || p.deleting ? "disabled" : ""} class="kh-gs-solid-btn inline-flex items-center gap-2 h-10 rounded-xl bg-[#007BFF] hover:bg-blue-600 px-4 text-xs sm:text-sm font-bold text-white shadow-sm shadow-blue-600/25 cursor-pointer transition disabled:opacity-60">
            ${iconHtml(p.downloading ? "loader-2" : "download", `h-4 w-4 ${p.downloading ? "animate-spin" : ""}`)}
            <span>${p.downloading ? "Downloading..." : "Download"}</span>
          </button>
          <button type="button" data-action="history-img-delete" data-testid="history-img-delete-btn" ${p.deleting || p.downloading ? "disabled" : ""} class="kh-gs-solid-btn inline-flex items-center gap-2 h-10 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 text-xs sm:text-sm font-bold text-white shadow-sm shadow-rose-600/25 cursor-pointer transition disabled:opacity-60">
            ${iconHtml(p.deleting ? "loader-2" : "trash-2", `h-4 w-4 ${p.deleting ? "animate-spin" : ""}`)}
            <span>${p.deleting ? "Deleting..." : "Delete"}</span>
          </button>
        </div>
      </div>
    </div>`;
}

function openDeleteConfirmModal(config) {
  state.confirmDeleteAction = config;
  state.confirmDeleteBill = config && config.kind === "bill" ? config.bill : null;
  renderApp();
}

function renderDeleteBillConfirmModal() {
  const activeReq =
    state.confirmDeleteAction ||
    (state.confirmDeleteBill
      ? {
          kind: "bill",
          title: "Delete This Bill?",
          bill: state.confirmDeleteBill,
        }
      : null);
  if (!activeReq) return "";
  const bill = activeReq.bill || null;
  const flat = bill && bill.flatId ? state.workspace.flats.find((f) => f.id === bill.flatId) : null;
  const flatLabel = bill ? bill.flatName || flat?.flatName || "" : "";
  const monthLabel = bill ? bill.billingMonth || bill.billingMonthKey || "" : "";
  const renterLabel = bill ? bill.renterName || flat?.renterName || "" : "";
  const amountLabel =
    bill && Number.isFinite(Number(bill.grandTotalBilled))
      ? `₹${formatINR(bill.grandTotalBilled)}`
      : "";
  const modalTitle = activeReq.title || "Confirm Deletion";
  const summaryRows = Array.isArray(activeReq.summaryRows)
    ? activeReq.summaryRows.filter((r) => r && r.value)
    : [
        monthLabel ? { label: "Billing Month", value: monthLabel } : null,
        flatLabel || renterLabel
          ? { label: "Flat / Renter", value: [flatLabel, renterLabel].filter(Boolean).join(" — ") }
          : null,
        amountLabel ? { label: "Grand Total", value: amountLabel, highlight: true } : null,
      ].filter(Boolean);
  return `
    <div data-action="cancel-delete-bill" data-delete-bill-backdrop="true" data-testid="delete-bill-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="kh-del-bill-title" aria-describedby="kh-del-bill-desc" class="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div data-delete-bill-card="true" class="w-full max-w-md rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl overflow-hidden">
        <div class="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div class="flex items-center gap-3">
            <div class="h-10 w-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">${iconHtml("alert-triangle", "h-5 w-5")}</div>
            <div>
              <h3 id="kh-del-bill-title" class="text-base font-extrabold text-slate-900">${esc(modalTitle)}</h3>
              <p class="text-xs font-medium text-slate-500">Confirmation required before deleting</p>
            </div>
          </div>
          <button type="button" data-action="cancel-delete-bill" data-testid="delete-bill-close-btn" aria-label="Close confirmation dialog" class="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition">${iconHtml("x", "h-4 w-4")}</button>
        </div>
        <div class="px-5 py-4 space-y-3">
          <p id="kh-del-bill-desc" class="text-sm font-semibold text-slate-800 leading-relaxed">Are you sure you want to delete this?</p>
          ${activeReq.detail ? `<p class="text-xs text-slate-600 leading-relaxed">${esc(activeReq.detail)}</p>` : ""}
          ${summaryRows.length > 0 ? `
            <div class="rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-xs space-y-1">
              ${summaryRows.map((row) => `<div class="flex items-center justify-between gap-2"><span class="text-slate-600 font-medium">${esc(row.label)}</span><span class="${row.highlight ? "font-extrabold text-rose-700" : "font-bold text-slate-900"} truncate">${esc(row.value)}</span></div>`).join("")}
            </div>` : ""}
        </div>
        <div class="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50 px-5 py-3.5">
          <button type="button" data-action="cancel-delete-bill" data-testid="cancel-delete-bill-btn" class="h-10 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-4 text-xs sm:text-sm font-bold text-slate-700 cursor-pointer transition">${esc(activeReq.cancelLabel || "Cancel")}</button>
          <button type="button" data-action="confirm-delete-bill" data-testid="confirm-delete-bill-btn" class="inline-flex items-center gap-1.5 h-10 rounded-xl bg-rose-600 hover:bg-rose-700 px-4 text-xs sm:text-sm font-bold text-white shadow-sm shadow-rose-600/25 cursor-pointer transition">${iconHtml("trash-2", "h-4 w-4")}<span>${esc(activeReq.confirmLabel || "Yes, Delete")}</span></button>
        </div>
      </div>
    </div>`;
}

function renderUtrRejectModal() {
  const rm = state.adminPanel?.utrRejectModal;
  if (!rm) return "";
  const presets = ["Invalid UTR", "Amount mismatch", "Blurry / unclear proof", "Duplicate submission"];
  return `
    <div data-action="close-utr-reject-modal" data-utr-reject-backdrop="true" data-testid="utr-reject-modal" role="dialog" aria-modal="true" aria-labelledby="kh-utr-reject-title" class="fixed inset-0 z-[92] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div data-utr-reject-card="true" class="w-full max-w-md rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl overflow-hidden">
        <div class="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div class="flex items-center gap-3">
            <div class="h-10 w-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">${iconHtml("x-circle", "h-5 w-5")}</div>
            <div>
              <h3 id="kh-utr-reject-title" class="text-base font-extrabold text-slate-900">Reject UTR Payment</h3>
              <p class="text-xs font-medium text-slate-500">${esc(rm.renterName || "Tenant")} · UTR ${esc(rm.utrNumber || "—")} · ₹${formatINR(rm.amount || 0)}</p>
            </div>
          </div>
          <button type="button" data-action="close-utr-reject-modal" data-testid="utr-reject-close-btn" aria-label="Close reject modal" class="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition">${iconHtml("x", "h-4 w-4")}</button>
        </div>
        <form id="kh-ap-utr-reject-form" novalidate class="px-5 py-4 space-y-3.5">
          <div class="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900">
            Rejecting this UTR saves the rejection reason in Google Sheets for both Site 2 &amp; Site 3 and will NOT modify any receipt or due balance.
          </div>
          <div>
            <label for="kh-ap-utr-reject-reason" class="block text-xs font-bold text-slate-700 mb-1.5">Rejection Reason *</label>
            <div class="flex flex-wrap gap-1.5 mb-2">
              ${presets.map((p) => `<button type="button" data-utr-reject-preset="${esc(p)}" class="rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer transition">${esc(p)}</button>`).join("")}
            </div>
            <textarea id="kh-ap-utr-reject-reason" rows="3" required placeholder="e.g. Invalid UTR or Amount mismatch..." data-testid="utr-reject-reason-input" class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-rose-500/35 resize-none">${esc(rm.reason || "")}</textarea>
            ${rm.error ? `<p data-testid="utr-reject-error" class="mt-1.5 text-xs font-bold text-rose-600">${esc(rm.error)}</p>` : ""}
          </div>
          <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button type="button" ${rm.submitting ? "disabled" : ""} data-action="close-utr-reject-modal" data-testid="utr-reject-cancel-btn" class="h-10 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 px-4 text-xs font-bold text-slate-700 cursor-pointer transition">Cancel</button>
            <button type="submit" ${rm.submitting ? "disabled" : ""} data-testid="utr-reject-submit-btn" class="inline-flex items-center gap-1.5 h-10 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 px-4 text-xs font-extrabold text-white shadow-sm cursor-pointer transition">${iconHtml(rm.submitting ? "loader-2" : "x-circle", `h-4 w-4 ${rm.submitting ? "animate-spin" : ""}`)}<span>${rm.submitting ? "Saving..." : "Confirm Reject"}</span></button>
          </div>
        </form>
      </div>
    </div>`;
}

function renderMediaRejectModal() {
  const rm = state.adminPanel?.mediaRejectModal;
  if (!rm) return "";
  const isDark = getResolvedTheme() === "dark";
  const presets = ["Blur photo, retake", "Meter digits not readable", "Wrong meter photo", "Dark / glare on meter"];
  return `
    <div data-action="close-mv-reject-modal" data-mv-reject-backdrop="true" data-testid="mv-reject-modal" role="dialog" aria-modal="true" class="fixed inset-0 z-[92] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div data-mv-reject-card="true" class="w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${isDark ? "border-slate-700 bg-slate-900 text-slate-100" : "border-slate-200 bg-white text-slate-900"}">
        <div class="flex items-start justify-between gap-3 border-b px-5 py-4 ${isDark ? "border-slate-800" : "border-slate-100"}">
          <div>
            <h3 class="text-base font-extrabold">Reject &amp; Request Retake</h3>
            <p class="text-xs ${isDark ? "text-slate-400" : "text-slate-500"}">${esc(rm.renterName)} (${esc(rm.uniqueId)}) · ${esc(rm.slotTitle)}</p>
          </div>
          <button type="button" data-action="close-mv-reject-modal" class="p-1.5 rounded-full cursor-pointer ${isDark ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600"}">${iconHtml("x", "h-4 w-4")}</button>
        </div>
        <form id="kh-mv-reject-form" novalidate class="px-5 py-4 space-y-3.5">
          <div class="flex flex-wrap gap-1.5">
            ${presets.map((p) => `<button type="button" data-mv-reject-preset="${esc(p)}" class="rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${isDark ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700" : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"}">${esc(p)}</button>`).join("")}
          </div>
          <div>
            <label for="kh-mv-reject-reason" class="block text-xs font-bold mb-1">Rejection Reason *</label>
            <textarea id="kh-mv-reject-reason" rows="3" required placeholder="e.g. Blur photo, retake" data-testid="mv-reject-reason-input" class="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none resize-none ${isDark ? "border-slate-700 bg-slate-950 text-white" : "border-slate-300 bg-white text-slate-900"}">${esc(rm.reason || "")}</textarea>
            ${rm.error ? `<p class="mt-1 text-xs font-bold text-rose-500">${esc(rm.error)}</p>` : ""}
          </div>
          <div class="flex items-center justify-end gap-2 pt-2 border-t ${isDark ? "border-slate-800" : "border-slate-100"}">
            <button type="button" ${rm.submitting ? "disabled" : ""} data-action="close-mv-reject-modal" class="h-9 px-4 rounded-xl border text-xs font-bold cursor-pointer ${isDark ? "border-slate-700 bg-slate-800 text-slate-200" : "border-slate-300 bg-white text-slate-700"}">Cancel</button>
            <button type="submit" ${rm.submitting ? "disabled" : ""} data-testid="mv-reject-submit-btn" class="h-9 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">${iconHtml(rm.submitting ? "loader-2" : "rotate-ccw", `h-3.5 w-3.5 ${rm.submitting ? "animate-spin" : ""}`)}<span>${rm.submitting ? "Deleting & Resetting..." : "Reject & Unlock Retake"}</span></button>
          </div>
        </form>
      </div>
    </div>`;
}

function renderNotifEditModal(properties, flats) {
  const em = state.adminPanel?.notifEditModal;
  if (!em) return "";
  const isDark = getResolvedTheme() === "dark";
  const targetOptsHtml = typeof buildAdminTargetOptionsHtml === "function"
    ? buildAdminTargetOptionsHtml(properties, flats, em.targetScope || "all_active")
    : `<option value="all_active">All Active Users</option>`;
  return `
    <div data-action="close-notif-edit-modal" data-notif-edit-backdrop="true" data-testid="notif-edit-modal" role="dialog" aria-modal="true" class="fixed inset-0 z-[92] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div data-notif-edit-card="true" class="w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${isDark ? "border-slate-700 bg-slate-900 text-slate-100" : "border-slate-200 bg-white text-slate-900"}">
        <div class="flex items-start justify-between gap-3 border-b px-5 py-4 ${isDark ? "border-slate-800" : "border-slate-100"}">
          <h3 class="text-base font-extrabold">Edit Notification</h3>
          <button type="button" data-action="close-notif-edit-modal" class="p-1.5 rounded-full cursor-pointer ${isDark ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600"}">${iconHtml("x", "h-4 w-4")}</button>
        </div>
        <form id="kh-ap-notif-edit-form" class="px-5 py-4 space-y-3">
          <div>
            <label for="kh-ap-edit-notif-title" class="block text-xs font-bold mb-1">Title *</label>
            <input id="kh-ap-edit-notif-title" type="text" required value="${esc(em.title || "")}" data-testid="notif-edit-title-input" class="w-full h-10 rounded-xl border px-3 text-sm outline-none ${isDark ? "border-slate-700 bg-slate-950 text-white" : "border-slate-300 bg-white text-slate-900"}" />
          </div>
          <div>
            <label for="kh-ap-edit-notif-msg" class="block text-xs font-bold mb-1">Message *</label>
            <textarea id="kh-ap-edit-notif-msg" rows="3" required data-testid="notif-edit-msg-input" class="w-full rounded-xl border px-3 py-2 text-sm outline-none resize-none ${isDark ? "border-slate-700 bg-slate-950 text-white" : "border-slate-300 bg-white text-slate-900"}">${esc(em.message || "")}</textarea>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="kh-ap-edit-notif-target" class="block text-xs font-bold mb-1">Target Audience</label>
              <select id="kh-ap-edit-notif-target" class="w-full h-10 rounded-xl border px-2.5 text-xs font-semibold outline-none ${isDark ? "border-slate-700 bg-slate-950 text-white" : "border-slate-300 bg-white text-slate-900"}">${targetOptsHtml}</select>
            </div>
            <div>
              <label for="kh-ap-edit-notif-priority" class="block text-xs font-bold mb-1">Priority</label>
              <select id="kh-ap-edit-notif-priority" class="w-full h-10 rounded-xl border px-2.5 text-xs font-bold outline-none ${isDark ? "border-slate-700 bg-slate-950 text-white" : "border-slate-300 bg-white text-slate-900"}">
                <option value="normal" ${(em.priority || "normal") === "normal" ? "selected" : ""}>Normal Info</option>
                <option value="urgent" ${em.priority === "urgent" ? "selected" : ""}>Urgent Alert</option>
              </select>
            </div>
          </div>
          <div class="flex items-center justify-end gap-2 pt-2 border-t ${isDark ? "border-slate-800" : "border-slate-100"}">
            <button type="button" data-action="close-notif-edit-modal" class="h-9 px-4 rounded-xl border text-xs font-bold cursor-pointer ${isDark ? "border-slate-700 bg-slate-800 text-slate-200" : "border-slate-300 bg-white text-slate-700"}">Cancel</button>
            <button type="submit" ${em.submitting ? "disabled" : ""} data-testid="notif-edit-save-btn" class="h-9 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer">${em.submitting ? "Saving..." : "Save Changes"}</button>
          </div>
        </form>
      </div>
    </div>`;
}

function renderTicketResolveModal() {
  const rm = state.adminPanel?.ticketResolveModal;
  if (!rm) return "";
  const isDark = getResolvedTheme() === "dark";
  return `
    <div data-action="close-ticket-resolve-modal" data-ticket-resolve-backdrop="true" data-testid="ticket-resolve-modal" role="dialog" aria-modal="true" class="fixed inset-0 z-[92] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div data-ticket-resolve-card="true" class="w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${isDark ? "border-slate-700 bg-slate-900 text-slate-100" : "border-slate-200 bg-white text-slate-900"}">
        <div class="flex items-start justify-between gap-3 border-b px-5 py-4 ${isDark ? "border-slate-800" : "border-slate-100"}">
          <div>
            <h3 class="text-base font-extrabold">Resolve Maintenance Ticket</h3>
            <p class="text-xs ${isDark ? "text-slate-400" : "text-slate-500"}">${esc(rm.title)} · ${esc(rm.renterName || "Renter")}</p>
          </div>
          <button type="button" data-action="close-ticket-resolve-modal" class="p-1.5 rounded-full cursor-pointer ${isDark ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-600"}">${iconHtml("x", "h-4 w-4")}</button>
        </div>
        <form id="kh-ap-ticket-resolve-form" class="px-5 py-4 space-y-3.5">
          <div>
            <label for="kh-ap-tkt-res-notes" class="block text-xs font-bold mb-1">Resolution Notes *</label>
            <textarea id="kh-ap-tkt-res-notes" rows="3" required placeholder="Describe work completed, parts replaced..." data-testid="ticket-resolve-notes-input" class="w-full rounded-xl border px-3 py-2 text-sm outline-none resize-none ${isDark ? "border-slate-700 bg-slate-950 text-white" : "border-slate-300 bg-white text-slate-900"}">${esc(rm.resolutionNotes || "")}</textarea>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="kh-ap-tkt-res-cost" class="block text-xs font-bold mb-1">Repair Cost (₹)</label>
              <input id="kh-ap-tkt-res-cost" type="number" min="0" step="any" value="${esc(String(rm.repairCost ?? 0))}" data-testid="ticket-resolve-cost-input" class="w-full h-10 rounded-xl border px-3 text-sm font-mono outline-none ${isDark ? "border-slate-700 bg-slate-950 text-white" : "border-slate-300 bg-white text-slate-900"}" />
            </div>
            <div>
              <label for="kh-ap-tkt-res-paidby" class="block text-xs font-bold mb-1">Paid By</label>
              <select id="kh-ap-tkt-res-paidby" data-testid="ticket-resolve-paidby-select" class="w-full h-10 rounded-xl border px-3 text-xs font-bold outline-none ${isDark ? "border-slate-700 bg-slate-950 text-white" : "border-slate-300 bg-white text-slate-900"}">
                <option value="Owner" ${(rm.paidBy || "Owner") === "Owner" ? "selected" : ""}>Owner (Adds to Loss)</option>
                <option value="Tenant" ${rm.paidBy === "Tenant" ? "selected" : ""}>Tenant (No Loss Impact)</option>
              </select>
            </div>
          </div>
          <div class="rounded-xl border px-3 py-2 text-[11px] font-semibold ${isDark ? "border-emerald-500/30 bg-emerald-950/40 text-emerald-200" : "border-emerald-200 bg-emerald-50 text-emerald-900"}">
            If <strong>Owner</strong> pays, the repair cost is automatically logged in Firebase Expenses and reflected in the top header <strong>Loss</strong> counter in real time.
          </div>
          <div class="flex items-center justify-end gap-2 pt-2 border-t ${isDark ? "border-slate-800" : "border-slate-100"}">
            <button type="button" data-action="close-ticket-resolve-modal" class="h-9 px-4 rounded-xl border text-xs font-bold cursor-pointer ${isDark ? "border-slate-700 bg-slate-800 text-slate-200" : "border-slate-300 bg-white text-slate-700"}">Cancel</button>
            <button type="submit" ${rm.submitting ? "disabled" : ""} data-testid="ticket-resolve-submit-btn" class="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer">${iconHtml(rm.submitting ? "loader-2" : "check-circle-2", `h-3.5 w-3.5 ${rm.submitting ? "animate-spin" : ""}`)}<span>${rm.submitting ? "Saving..." : "Mark Resolved"}</span></button>
          </div>
        </form>
      </div>
    </div>`;
}

function renderInitialBootSkeleton(page, isDark) {
  const cardBg = isDark
    ? "bg-slate-900/75 border-white/10"
    : "bg-white/90 border-slate-200 shadow-sm";
  const barBg = isDark ? "bg-slate-800/90" : "bg-slate-200/90";
  const subBarBg = isDark ? "bg-slate-800/60" : "bg-slate-100";
  const pageTitle =
    page === "alerts"
      ? "Loading Control Center..."
      : page === "land"
      ? "Loading Land & FD Records..."
      : page === "profile"
      ? "Loading Admin Profile..."
      : page === "flat"
      ? "Loading Flat Workspace..."
      : "Loading Properties & Flats...";

  return `
    <div data-testid="kh-initial-loading-skeleton" class="mx-auto max-w-[1440px] px-4 sm:px-6 py-6 space-y-6 animate-pulse">
      <div class="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${cardBg}">
        <div class="flex items-center gap-3">
          <span class="h-8 w-8 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-500">
            ${iconHtml("loader-2", "h-4 w-4 animate-spin")}
          </span>
          <div>
            <div class="text-sm font-extrabold ${isDark ? "text-white" : "text-slate-900"}">${pageTitle}</div>
            <div class="text-[11px] font-medium ${isDark ? "text-slate-400" : "text-slate-500"}">Syncing live workspace from Firebase &amp; Google Sheets...</div>
          </div>
        </div>
        <span class="rounded-full bg-blue-500/15 border border-blue-500/30 px-2.5 py-1 text-[10px] font-bold text-blue-400">First Sync</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${[1, 2, 3]
          .map(
            () => `
          <div class="rounded-2xl border p-5 space-y-4 ${cardBg}">
            <div class="flex items-center justify-between gap-3">
              <div class="h-5 w-36 rounded-lg ${barBg}"></div>
              <div class="h-5 w-16 rounded-full ${subBarBg}"></div>
            </div>
            <div class="space-y-2">
              <div class="h-3.5 w-full rounded-md ${subBarBg}"></div>
              <div class="h-3.5 w-2/3 rounded-md ${subBarBg}"></div>
            </div>
            <div class="pt-3 border-t ${isDark ? "border-white/10" : "border-slate-100"} flex items-center justify-between">
              <div class="h-4 w-24 rounded-md ${barBg}"></div>
              <div class="h-4 w-20 rounded-md ${subBarBg}"></div>
            </div>
          </div>`
          )
          .join("")}
      </div>
    </div>`;
}

function renderHomeBackgroundLayer() {
  return `
    <div class="kh-home-bg-layer" data-testid="home-bg-layer" aria-hidden="true">
      <div class="kh-home-bg-aura kh-home-bg-aura-primary"></div>
      <div class="kh-home-bg-aura kh-home-bg-aura-warm"></div>
      <div class="kh-home-bg-grid"></div>
      <svg class="kh-home-bg-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" focusable="false">
        <defs>
          <linearGradient id="khBgRibbonA" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="var(--kh-bg-ribbon-a-start)" />
            <stop offset="52%" stop-color="var(--kh-bg-ribbon-a-mid)" />
            <stop offset="100%" stop-color="var(--kh-bg-ribbon-a-end)" />
          </linearGradient>
          <linearGradient id="khBgRibbonB" x1="0%" y1="80%" x2="100%" y2="10%">
            <stop offset="0%" stop-color="var(--kh-bg-ribbon-b-start)" />
            <stop offset="55%" stop-color="var(--kh-bg-ribbon-b-mid)" />
            <stop offset="100%" stop-color="var(--kh-bg-ribbon-b-end)" />
          </linearGradient>
          <linearGradient id="khBgRibbonEdge" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="var(--kh-bg-ribbon-edge-start)" />
            <stop offset="50%" stop-color="var(--kh-bg-ribbon-edge-mid)" />
            <stop offset="100%" stop-color="var(--kh-bg-ribbon-edge-end)" />
          </linearGradient>
          <linearGradient id="khBldgLeft" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="var(--kh-bg-bldg-left-top)" />
            <stop offset="100%" stop-color="var(--kh-bg-bldg-left-bot)" />
          </linearGradient>
          <linearGradient id="khBldgRight" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="var(--kh-bg-bldg-right-top)" />
            <stop offset="100%" stop-color="var(--kh-bg-bldg-right-bot)" />
          </linearGradient>
          <linearGradient id="khBldgTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="var(--kh-bg-bldg-top-a)" />
            <stop offset="100%" stop-color="var(--kh-bg-bldg-top-b)" />
          </linearGradient>
          <linearGradient id="khPlazaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="var(--kh-bg-plaza-a)" />
            <stop offset="100%" stop-color="var(--kh-bg-plaza-b)" />
          </linearGradient>
        </defs>

        <!-- Sculpted Architectural Glass Ribbons -->
        <g class="kh-bg-ribbons">
          <path d="M-120 770 C 210 690, 490 560, 770 390 C 1020 238, 1245 148, 1560 72 L 1560 220 C 1270 292, 1055 385, 810 532 C 520 706, 225 832, -120 895 Z" fill="url(#khBgRibbonA)" />
          <path d="M-120 770 C 210 690, 490 560, 770 390 C 1020 238, 1245 148, 1560 72" fill="none" stroke="url(#khBgRibbonEdge)" stroke-width="1.35" />
          <path d="M-90 880 C 260 810, 560 675, 860 500 C 1110 355, 1300 265, 1560 205 L 1560 300 C 1315 360, 1130 448, 888 588 C 585 764, 275 896, -90 950 Z" fill="url(#khBgRibbonB)" />
          <path d="M-90 880 C 260 810, 560 675, 860 500 C 1110 355, 1300 265, 1560 205" fill="none" stroke="var(--kh-bg-warm-stroke)" stroke-width="1.05" />
        </g>

        <!-- Upper-Left Architectural Compass & Elevation Arcs -->
        <g class="kh-bg-drafting" fill="none">
          <circle cx="96" cy="112" r="148" stroke="var(--kh-bg-line-soft)" stroke-width="1" />
          <circle cx="96" cy="112" r="244" stroke="var(--kh-bg-line-faint)" stroke-width="1" stroke-dasharray="4 7" />
          <circle cx="96" cy="112" r="352" stroke="var(--kh-bg-line-faint)" stroke-width="0.9" />
          <line x1="96" y1="112" x2="468" y2="326" stroke="var(--kh-bg-line-faint)" stroke-width="0.9" />
          <line x1="96" y1="112" x2="540" y2="112" stroke="var(--kh-bg-line-faint)" stroke-width="0.9" stroke-dasharray="2 6" />
          <!-- Registration Datum Crosshairs -->
          <g stroke="var(--kh-bg-line-accent)" stroke-width="1.15" stroke-linecap="round">
            <path d="M332 238 v12 M326 244 h12" />
            <path d="M684 188 v10 M679 193 h10" />
            <path d="M1274 166 v12 M1268 172 h12" />
            <path d="M582 778 v12 M576 784 h12" />
          </g>
        </g>

        <!-- Bottom-Left Isometric Floor-Plan Blueprint Echo -->
        <g class="kh-bg-floorplan" fill="none" stroke="var(--kh-bg-line-soft)" stroke-width="1">
          <polygon points="48,798 188,718 358,816 218,896" fill="var(--kh-bg-floor-fill)" stroke="var(--kh-bg-line-soft)" />
          <line x1="118" y1="758" x2="288" y2="856" stroke="var(--kh-bg-line-faint)" />
          <line x1="132" y1="846" x2="272" y2="766" stroke="var(--kh-bg-line-faint)" />
          <path d="M188 718 L 244 686 L 392 772 L 358 816" stroke="var(--kh-bg-line-faint)" stroke-dasharray="4 5" />
          <!-- Architectural door-swing arcs -->
          <path d="M168 790 A 30 30 0 0 1 196 774" stroke="var(--kh-bg-line-accent)" stroke-width="1.1" />
          <path d="M254 812 A 26 26 0 0 0 280 826" stroke="var(--kh-bg-line-accent)" stroke-width="1.1" />
          <!-- Subtle concentric site contour arcs -->
          <path d="M-30 715 Q 115 665, 224 720 T 454 862" stroke="var(--kh-bg-warm-stroke)" stroke-width="1" />
          <path d="M-30 742 Q 105 696, 208 748 T 418 892" stroke="var(--kh-bg-line-faint)" stroke-width="0.9" />
        </g>

        <!-- Bottom-Right Hero Motif: Isometric Modern Residential Estate Skyline -->
        <g class="kh-bg-skyline">
          <!-- Terraced Estate Podium & Isometric Site Grid -->
          <polygon points="1170,928 824,728 1170,528 1516,728" fill="url(#khPlazaGrad)" stroke="var(--kh-bg-line-soft)" stroke-width="1" />
          <g stroke="var(--kh-bg-line-faint)" stroke-width="0.85">
            <line x1="910" y1="678" x2="1256" y2="878" />
            <line x1="996" y1="628" x2="1342" y2="828" />
            <line x1="1084" y1="578" x2="1430" y2="778" />
            <line x1="910" y1="778" x2="1256" y2="578" />
            <line x1="996" y1="828" x2="1342" y2="628" />
            <line x1="1084" y1="878" x2="1430" y2="678" />
          </g>

          <!-- Elevation Dimension Guide Lines (Drafting Studio Polish) -->
          <g stroke="var(--kh-bg-line-accent)" stroke-width="0.95" stroke-dasharray="3 5" fill="none">
            <line x1="1192" y1="364" x2="1192" y2="416" />
            <line x1="1010" y1="510" x2="1010" y2="556" />
            <line x1="1364" y1="448" x2="1364" y2="494" />
          </g>
          <g stroke="var(--kh-bg-line-accent)" stroke-width="1.1" fill="none">
            <path d="M1186 376 h12 M1004 522 h12 M1358 460 h12" />
            <circle cx="1192" cy="364" r="3" fill="var(--kh-bg-node-fill)" />
            <circle cx="1010" cy="510" r="2.5" fill="var(--kh-bg-node-fill)" />
            <circle cx="1364" cy="448" r="2.5" fill="var(--kh-bg-node-fill)" />
          </g>

          <!-- Tower C (Far Right High-Rise Wing) -->
          <g>
            <!-- Left Face -->
            <polygon points="1276,544 1364,595 1364,845 1276,794" fill="url(#khBldgLeft)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="1.1" />
            <!-- Right Face -->
            <polygon points="1364,595 1452,544 1452,794 1364,845" fill="url(#khBldgRight)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="1.1" />
            <!-- Roof Plane -->
            <polygon points="1364,494 1452,544 1364,595 1276,544" fill="url(#khBldgTop)" stroke="var(--kh-bg-bldg-stroke-hi)" stroke-width="1.15" />
            <!-- Rooftop Setback Crown -->
            <polygon points="1322,520 1364,544 1364,568 1322,544" fill="url(#khBldgLeft)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="0.95" />
            <polygon points="1364,544 1406,520 1406,544 1364,568" fill="url(#khBldgRight)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="0.95" />
            <polygon points="1364,496 1406,520 1364,544 1322,520" fill="url(#khBldgTop)" stroke="var(--kh-bg-bldg-stroke-hi)" stroke-width="1" />
            <!-- Isometric Balcony Floor Slabs -->
            <g stroke="var(--kh-bg-bldg-floor)" stroke-width="0.9" fill="none">
              <polyline points="1276,584 1364,635 1452,584" />
              <polyline points="1276,624 1364,675 1452,624" />
              <polyline points="1276,664 1364,715 1452,664" />
              <polyline points="1276,704 1364,755 1452,704" />
              <polyline points="1276,744 1364,795 1452,744" />
            </g>
            <!-- Curated Luminous Window Strips -->
            <polygon points="1290,602 1350,636 1350,650 1290,616" fill="var(--kh-bg-win-cool)" />
            <polygon points="1378,656 1436,622 1436,636 1378,670" fill="var(--kh-bg-win-warm)" />
            <polygon points="1290,682 1350,716 1350,730 1290,696" fill="var(--kh-bg-win-warm)" />
            <polygon points="1378,736 1436,702 1436,716 1378,750" fill="var(--kh-bg-win-cool)" />
          </g>

          <!-- Tower A (Signature Tall Central Modern Residence) -->
          <g>
            <!-- Main Tower Body -->
            <polygon points="1096,472 1192,528 1192,832 1096,776" fill="url(#khBldgLeft)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="1.2" />
            <polygon points="1192,528 1288,472 1288,776 1192,832" fill="url(#khBldgRight)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="1.2" />
            <polygon points="1192,416 1288,472 1192,528 1096,472" fill="url(#khBldgTop)" stroke="var(--kh-bg-bldg-stroke-hi)" stroke-width="1.25" />
            <!-- Stepped Penthouse Crown -->
            <polygon points="1136,448 1192,480 1192,510 1136,478" fill="url(#khBldgLeft)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="1" />
            <polygon points="1192,480 1248,448 1248,478 1192,510" fill="url(#khBldgRight)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="1" />
            <polygon points="1192,416 1248,448 1192,480 1136,448" fill="url(#khBldgTop)" stroke="var(--kh-bg-bldg-stroke-hi)" stroke-width="1.1" />
            <!-- Vertical Architectural Mullions -->
            <g stroke="var(--kh-bg-bldg-floor)" stroke-width="0.85">
              <line x1="1128" y1="491" x2="1128" y2="795" />
              <line x1="1160" y1="509" x2="1160" y2="813" />
              <line x1="1224" y1="509" x2="1224" y2="813" />
              <line x1="1256" y1="491" x2="1256" y2="795" />
            </g>
            <!-- Horizontal Cantilevered Floor Plates -->
            <g stroke="var(--kh-bg-bldg-stroke-hi)" stroke-width="0.95" fill="none" opacity="0.72">
              <polyline points="1096,514 1192,570 1288,514" />
              <polyline points="1096,556 1192,612 1288,556" />
              <polyline points="1096,598 1192,654 1288,598" />
              <polyline points="1096,640 1192,696 1288,640" />
              <polyline points="1096,682 1192,738 1288,682" />
              <polyline points="1096,724 1192,780 1288,724" />
            </g>
            <!-- Illuminated Residential Suite Windows -->
            <polygon points="1108,532 1178,572 1178,588 1108,548" fill="var(--kh-bg-win-cool)" />
            <polygon points="1206,574 1276,534 1276,550 1206,590" fill="var(--kh-bg-win-warm)" />
            <polygon points="1108,616 1152,642 1152,658 1108,632" fill="var(--kh-bg-win-warm)" />
            <polygon points="1206,658 1276,618 1276,634 1206,674" fill="var(--kh-bg-win-cool)" />
            <polygon points="1136,718 1178,742 1178,758 1136,734" fill="var(--kh-bg-win-cool)" />
            <polygon points="1206,742 1248,718 1248,734 1206,758" fill="var(--kh-bg-win-warm)" />
          </g>

          <!-- Tower B (Mid-Height Left Terraced Apartment Block) -->
          <g>
            <polygon points="928,604 1010,652 1010,858 928,810" fill="url(#khBldgLeft)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="1.15" />
            <polygon points="1010,652 1092,604 1092,810 1010,858" fill="url(#khBldgRight)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="1.15" />
            <polygon points="1010,556 1092,604 1010,652 928,604" fill="url(#khBldgTop)" stroke="var(--kh-bg-bldg-stroke-hi)" stroke-width="1.2" />
            <!-- Rooftop Terrace Parapet Inset -->
            <polygon points="1010,570 1068,604 1010,638 952,604" fill="none" stroke="var(--kh-bg-line-accent)" stroke-width="0.9" />
            <!-- Floor Plates -->
            <g stroke="var(--kh-bg-bldg-floor)" stroke-width="0.9" fill="none">
              <polyline points="928,644 1010,692 1092,644" />
              <polyline points="928,684 1010,732 1092,684" />
              <polyline points="928,724 1010,772 1092,724" />
              <polyline points="928,764 1010,812 1092,764" />
            </g>
            <!-- Suite Glass Bands -->
            <polygon points="942,662 996,694 996,708 942,676" fill="var(--kh-bg-win-warm)" />
            <polygon points="1024,694 1078,662 1078,676 1024,708" fill="var(--kh-bg-win-cool)" />
            <polygon points="942,742 996,774 996,788 942,756" fill="var(--kh-bg-win-cool)" />
          </g>

          <!-- Foreground Low-Rise Glass Courtyard Pavilion -->
          <g>
            <polygon points="1044,792 1126,840 1126,906 1044,858" fill="url(#khBldgLeft)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="1.1" />
            <polygon points="1126,840 1208,792 1208,858 1126,906" fill="url(#khBldgRight)" stroke="var(--kh-bg-bldg-stroke)" stroke-width="1.1" />
            <polygon points="1126,744 1208,792 1126,840 1044,792" fill="url(#khBldgTop)" stroke="var(--kh-bg-bldg-stroke-hi)" stroke-width="1.2" />
            <polygon points="1058,814 1114,846 1114,864 1058,832" fill="var(--kh-bg-win-cool)" />
            <polygon points="1138,846 1194,814 1194,832 1138,864" fill="var(--kh-bg-win-warm)" />
          </g>
        </g>
      </svg>
      <div class="kh-home-bg-grain"></div>
    </div>`;
}

let khActiveScrollLockCleanup = null;
let khScrollLockSeq = 0;

function cancelActivePostRenderScrollLock() {
  if (typeof khActiveScrollLockCleanup === "function") {
    const fn = khActiveScrollLockCleanup;
    khActiveScrollLockCleanup = null;
    try {
      fn();
    } catch {}
  }
}

function getCurrentWindowScroll() {
  const x =
    typeof window.scrollX === "number"
      ? window.scrollX
      : typeof window.pageXOffset === "number"
      ? window.pageXOffset
      : document.documentElement?.scrollLeft || 0;
  const y =
    typeof window.scrollY === "number"
      ? window.scrollY
      : typeof window.pageYOffset === "number"
      ? window.pageYOffset
      : document.documentElement?.scrollTop || 0;
  return { x: Math.max(0, x), y: Math.max(0, y) };
}

function setWindowScrollInstant(left, top) {
  const docEl = document.documentElement;
  const prevBehavior = docEl && docEl.style ? docEl.style.scrollBehavior : "";
  if (docEl && docEl.style) docEl.style.scrollBehavior = "auto";
  const targetX = Math.max(0, Number(left) || 0);
  const targetY = Math.max(0, Number(top) || 0);
  try {
    window.scrollTo({ left: targetX, top: targetY, behavior: "instant" });
  } catch {
    try {
      window.scrollTo(targetX, targetY);
    } catch {}
  }
  if (docEl && Math.abs((docEl.scrollTop || 0) - targetY) > 1) {
    docEl.scrollTop = targetY;
  }
  if (docEl && docEl.style) docEl.style.scrollBehavior = prevBehavior;
}

function setElementScrollInstant(el, left, top) {
  if (!el) return;
  const prevBehavior = el.style ? el.style.scrollBehavior : "";
  if (el.style) el.style.scrollBehavior = "auto";
  if (typeof top === "number" && Number.isFinite(top)) {
    el.scrollTop = Math.max(0, top);
  }
  if (typeof left === "number" && Number.isFinite(left)) {
    el.scrollLeft = Math.max(0, left);
  }
  if (el.style) el.style.scrollBehavior = prevBehavior;
}

function startPostRenderScrollLock({
  root,
  inlineViewMode,
  savedWindowX,
  savedWindowY,
  savedPanelTop,
  savedPanelLeft,
  nestedScrollSnap,
  hadPinnedMinHeight,
}) {
  cancelActivePostRenderScrollLock();
  const lockId = ++khScrollLockSeq;
  let canceled = false;
  const timers = [];
  const rafIds = [];
  const imgBindings = [];

  const releaseMinHeight = () => {
    if (hadPinnedMinHeight && root && root.style && root.style.minHeight) {
      root.style.minHeight = "";
    }
  };

  const applyLock = (shouldReleaseMinHeight = false) => {
    if (canceled || lockId !== khScrollLockSeq) return;
    if (shouldReleaseMinHeight) {
      releaseMinHeight();
    }
    if (inlineViewMode) {
      const nextMain = document.getElementById("kh-main-content");
      const nextPanel = nextMain ? nextMain.querySelector(".kh-inline-panel-body") : null;
      if (nextPanel) {
        const maxTop = Math.max(0, (nextPanel.scrollHeight || 0) - (nextPanel.clientHeight || 0));
        const targetTop = computeLockedScrollTarget({ savedTop: savedPanelTop, maxScroll: maxTop });
        const maxLeft = Math.max(0, (nextPanel.scrollWidth || 0) - (nextPanel.clientWidth || 0));
        const targetLeft = computeLockedScrollTarget({ savedTop: savedPanelLeft, maxScroll: maxLeft });
        if (Math.abs((nextPanel.scrollTop || 0) - targetTop) > 0.5 || Math.abs((nextPanel.scrollLeft || 0) - targetLeft) > 0.5) {
          setElementScrollInstant(nextPanel, targetLeft, targetTop);
        }
      }
    } else if (savedWindowY > 0 || savedWindowX > 0) {
      const docEl = document.documentElement;
      const maxWinY = Math.max(0, (docEl ? docEl.scrollHeight : 0) - (window.innerHeight || 0));
      const targetY = computeLockedScrollTarget({ savedTop: savedWindowY, maxScroll: maxWinY });
      const cur = getCurrentWindowScroll();
      if (Math.abs(cur.y - targetY) > 0.5 || Math.abs(cur.x - savedWindowX) > 0.5) {
        setWindowScrollInstant(savedWindowX, targetY);
      }
    }
    if (nestedScrollSnap && Object.keys(nestedScrollSnap).length > 0 && typeof restoreNestedScrollPositions === "function") {
      restoreNestedScrollPositions(root, nestedScrollSnap);
    }
  };

  const onUserScrollIntent = (ev) => {
    if (ev && ev.type === "keydown") {
      const scrollKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
      if (!scrollKeys.includes(ev.key)) return;
    }
    cleanup();
  };

  const cleanup = () => {
    if (canceled) return;
    canceled = true;
    releaseMinHeight();
    for (const id of rafIds) {
      try { cancelAnimationFrame(id); } catch {}
    }
    for (const id of timers) {
      try { clearTimeout(id); } catch {}
    }
    for (const binding of imgBindings) {
      try {
        binding.img.removeEventListener("load", binding.handler);
        binding.img.removeEventListener("error", binding.handler);
      } catch {}
    }
    window.removeEventListener("wheel", onUserScrollIntent, true);
    window.removeEventListener("touchstart", onUserScrollIntent, true);
    window.removeEventListener("touchmove", onUserScrollIntent, true);
    window.removeEventListener("pointerdown", onUserScrollIntent, true);
    window.removeEventListener("keydown", onUserScrollIntent, true);
    if (khActiveScrollLockCleanup === cleanup) {
      khActiveScrollLockCleanup = null;
    }
  };

  khActiveScrollLockCleanup = cleanup;

  window.addEventListener("wheel", onUserScrollIntent, { passive: true, capture: true });
  window.addEventListener("touchstart", onUserScrollIntent, { passive: true, capture: true });
  window.addEventListener("touchmove", onUserScrollIntent, { passive: true, capture: true });
  window.addEventListener("pointerdown", onUserScrollIntent, { passive: true, capture: true });
  window.addEventListener("keydown", onUserScrollIntent, { passive: true, capture: true });

  if (root && typeof root.querySelectorAll === "function") {
    const imgs = root.querySelectorAll("img");
    for (const img of imgs) {
      if (img.complete) continue;
      const handler = () => applyLock(false);
      img.addEventListener("load", handler, { once: true });
      img.addEventListener("error", handler, { once: true });
      imgBindings.push({ img, handler });
    }
  }

  if (typeof requestAnimationFrame === "function") {
    const r1 = requestAnimationFrame(() => {
      applyLock(false);
      const r2 = requestAnimationFrame(() => {
        applyLock(true);
      });
      rafIds.push(r2);
    });
    rafIds.push(r1);
  } else {
    releaseMinHeight();
  }

  timers.push(setTimeout(() => applyLock(true), 60));
  timers.push(setTimeout(() => applyLock(true), 160));
  timers.push(setTimeout(() => applyLock(true), 320));
  timers.push(setTimeout(() => cleanup(), 420));
}

function renderApp() {
  const root = document.getElementById("root");
  if (!root) return;
  cancelActivePostRenderScrollLock();
  const resolvedTheme = getResolvedTheme();
  const isDark = resolvedTheme === "dark";
  document.documentElement.dataset.theme = resolvedTheme;
  const page = state.currentPage || getCurrentPageName();

  if (page === "login" || !state.session) {
    if (typeof window.renderLoginViewHtml === "function") {
      document.body.style.backgroundColor = "#020617";
      root.innerHTML = `${window.renderLoginViewHtml()}<div id="kh-toast-host"></div>`;
      renderToast();
      refreshIcons();
      reapplyActiveButtonLoaders();
      return;
    }
    if (state.loginVerifying || state.pendingBootSession) {
      const isHomeBoot = page === "home";
      document.body.style.backgroundColor = isHomeBoot ? (isDark ? "#070d19" : "#f3f6fb") : (isDark ? "#020617" : "#f8fafc");
      root.innerHTML = `<div class="kh-app-shell ${isHomeBoot ? "kh-home-shell" : ""} relative min-h-screen w-full ${isDark ? "bg-slate-950 text-white" : "bg-slate-50 text-slate-900"}" data-theme="${resolvedTheme}">${isHomeBoot ? renderHomeBackgroundLayer() : ""}<div class="relative z-10">${renderInitialBootSkeleton(page, isDark)}</div><div id="kh-toast-host"></div></div>`;
      refreshIcons();
    }
    return;
  }

  const allSortedProps = sortPropertiesByName(state.workspace.properties);
  if (state.selectedPropertyId && !allSortedProps.some((p) => p.id === state.selectedPropertyId)) {
    state.selectedPropertyId = null;
  }
  const pnl = computePortfolioPnL(
    state.workspace.bills,
    state.workspace.expenses,
    state.workspace.flats,
    state.selectedPropertyId,
    state.adminPanel.maintenanceExpenses || []
  );

  const isFlatPage = page === "flat";
  const activeFlat = isFlatPage && state.selectedFlatId
    ? state.workspace.flats.find((f) => f.id === state.selectedFlatId) || null
    : null;
  const activeProp = activeFlat
    ? state.workspace.properties.find((p) => p.id === activeFlat.propertyId) || null
    : null;
  const isFlatFullScreen = Boolean(isFlatPage && activeFlat && activeProp);
  const inlineViewMode = isFlatFullScreen
    ? null
    : page === "alerts"
    ? "alerts"
    : page === "land"
    ? "land"
    : page === "profile"
    ? "profile"
    : null;

  const inlineViewKey = inlineViewMode === "profile" ? `profile:${state.profileSubPage || "main"}` : (inlineViewMode || "");
  const renderViewKey = typeof buildRenderViewKey === "function"
    ? buildRenderViewKey({
        page,
        inlineViewMode,
        selectedFlatId: state.selectedFlatId || "",
        flatActiveTab: state.flatActiveTab || "",
        alertsTab: state.adminPanel?.activeTab || "",
        alertsMediaSubTab: state.adminPanel?.mediaView || "",
        landTab: state.landFd?.activeTab || "",
        landSubTab:
          state.landFd?.activeTab === "fd"
            ? state.landFd?.fdSubTab || ""
            : state.landFd?.ledgerSubTab || "",
        profileSubPage: state.profileSubPage || "main",
      })
    : (inlineViewKey || page);

  const prevMainEl = document.getElementById("kh-main-content");
  const prevRenderViewKey = prevMainEl
    ? prevMainEl.getAttribute("data-render-view-key") ||
      prevMainEl.getAttribute("data-inline-view-key") ||
      prevMainEl.getAttribute("data-inline-view-mode") ||
      ""
    : "";
  const prevPanelBodyEl = prevMainEl ? prevMainEl.querySelector(".kh-inline-panel-body") : null;
  const prevWinScroll = getCurrentWindowScroll();
  const prevPanelTop = prevPanelBodyEl ? prevPanelBodyEl.scrollTop || 0 : 0;
  const prevPanelLeft = prevPanelBodyEl ? prevPanelBodyEl.scrollLeft || 0 : 0;

  const preserveScroll = typeof shouldPreserveScrollForRender === "function"
    ? shouldPreserveScrollForRender(prevRenderViewKey, renderViewKey, {
        currentScrollY: prevWinScroll.y,
        currentPanelScrollTop: prevPanelTop,
      })
    : prevRenderViewKey === renderViewKey;

  const preserveMainScrollTop = Boolean(inlineViewMode) && preserveScroll && prevPanelBodyEl ? prevPanelTop : 0;
  const preserveMainScrollLeft = Boolean(inlineViewMode) && preserveScroll && prevPanelBodyEl ? prevPanelLeft : 0;
  const preserveWinX = !inlineViewMode && preserveScroll ? prevWinScroll.x : 0;
  const preserveWinY = !inlineViewMode && preserveScroll ? prevWinScroll.y : 0;
  const nestedScrollSnap = preserveScroll && typeof captureNestedScrollPositions === "function"
    ? captureNestedScrollPositions(root)
    : {};

  const isHomePage = page === "home";
  document.body.style.backgroundColor = isHomePage ? (isDark ? "#070d19" : "#f3f6fb") : (resolvedTheme === "light" ? "#ffffff" : "#020617");

  const prevApTabsBar = document.getElementById("kh-admin-panel-tabs-bar");
  if (prevApTabsBar) state.adminPanelTabsScrollLeft = prevApTabsBar.scrollLeft;

  const pageContentSnap = typeof window.capturePageFormSnapshot === "function" ? window.capturePageFormSnapshot() : null;
  const shouldShowFirstLoadSkeleton =
    Boolean(state.initialWorkspaceLoading) &&
    (page === "home" || (page === "flat" && !activeFlat)) &&
    state.workspace.properties.length === 0 &&
    state.workspace.flats.length === 0;
  const mainHtml = shouldShowFirstLoadSkeleton
    ? renderInitialBootSkeleton(page, isDark)
    : typeof window.renderPageMainContent === "function"
    ? window.renderPageMainContent()
    : "";

  const isHardLocked = Boolean(state.accountBlockedModal || state.sessionConflict);
  document.body.style.overflow = isHardLocked || inlineViewMode ? "hidden" : "";

  const extraPageModalsHtml = typeof window.renderPageExtraModals === "function" ? window.renderPageExtraModals() : "";

  let pinnedMinHeight = false;
  if (!inlineViewMode && preserveScroll && preserveWinY > 0) {
    const prevRootHeight = root.offsetHeight || 0;
    const minLockHeight = Math.max(prevRootHeight, Math.ceil(preserveWinY + (window.innerHeight || 0)));
    if (minLockHeight > 0) {
      root.style.minHeight = `${minLockHeight}px`;
      pinnedMinHeight = true;
    }
  } else if (root.style && root.style.minHeight) {
    root.style.minHeight = "";
  }

  root.innerHTML = `
    <div class="kh-app-shell relative min-h-screen w-full ${isHomePage ? "kh-home-shell" : ""} ${inlineViewMode ? "kh-inline-view-shell" : ""} ${isFlatFullScreen ? "kh-flat-shell" : ""} overflow-x-clip ${resolvedTheme === "light" ? "theme-light bg-white text-slate-900" : "theme-dark bg-slate-950 text-white"}" data-theme="${resolvedTheme}" data-theme-preference="${state.activeTheme}"${isHardLocked ? ' data-hard-locked="true"' : ""}>
      ${isHomePage ? renderHomeBackgroundLayer() : ""}
      ${isFlatFullScreen ? "" : renderTopHeader(pnl)}
      <main id="kh-main-content" data-render-view-key="${esc(renderViewKey)}" ${inlineViewMode ? `data-inline-view-mode="${inlineViewMode}" data-inline-view-key="${esc(inlineViewKey)}"` : ""} class="${isFlatFullScreen ? `w-full max-w-none min-h-screen p-0 m-0 ${resolvedTheme === "light" ? "bg-white text-slate-900" : "bg-slate-950 text-white"}` : inlineViewMode ? "kh-dashboard-main-pad kh-inline-bounded-main w-full max-w-none" : `kh-dashboard-main-pad mx-auto max-w-[1440px] px-4 sm:px-6 ${isHomePage ? "pt-1" : "pt-5"} pb-28`} ${isHardLocked ? "pointer-events-none select-none" : ""}">${mainHtml}</main>
      ${isFlatFullScreen ? "" : renderMobileBottomNav()}
      ${extraPageModalsHtml}
      ${renderGlobalSearchProfileModal()}
      ${renderReceiptModal()}
      ${renderPhotoZoomModal()}
      ${renderUtrRejectModal()}
      ${renderMediaRejectModal()}
      ${renderNotifEditModal(allSortedProps, state.workspace.flats)}
      ${renderTicketResolveModal()}
      ${renderHistoryImagePreviewModal()}
      ${renderDeleteBillConfirmModal()}
      ${renderSessionConflictModal()}
      ${renderAccountBlockedModal()}
      <div id="kh-private-chat-host"></div>
      <div id="kh-toast-host"></div>
    </div>`;

  if (isHardLocked) {
    const shell = root.firstElementChild;
    if (shell) {
      shell.querySelectorAll(":scope > header, :scope > main, :scope > .kh-mobile-bottom-nav, :scope > #kh-private-chat-host").forEach((el) => {
        el.setAttribute("inert", "");
        el.classList.add("pointer-events-none", "select-none");
      });
    }
  }

  if (typeof window.restorePageFormSnapshot === "function") {
    window.restorePageFormSnapshot(pageContentSnap);
  }
  renderToast();
  if (typeof renderPrivateChatWidget === "function") {
    renderPrivateChatWidget({ preserveFocus: true });
  }
  refreshIcons();

  const nextMainEl = document.getElementById("kh-main-content");
  const nextPanelBodyEl = nextMainEl ? nextMainEl.querySelector(".kh-inline-panel-body") : null;
  if (nextPanelBodyEl && inlineViewMode) {
    setElementScrollInstant(nextPanelBodyEl, preserveMainScrollLeft, preserveMainScrollTop);
  }
  if (!inlineViewMode && preserveScroll && (preserveWinY > 0 || preserveWinX > 0)) {
    setWindowScrollInstant(preserveWinX, preserveWinY);
  }
  if (preserveScroll && typeof restoreNestedScrollPositions === "function") {
    restoreNestedScrollPositions(root, nestedScrollSnap);
  }

  if (typeof window.afterPageRender === "function") {
    window.afterPageRender();
  }
  reapplyActiveButtonLoaders();
  syncTopbarLoadingBar();

  if (
    preserveScroll &&
    (preserveWinY > 0 ||
      preserveWinX > 0 ||
      preserveMainScrollTop > 0 ||
      preserveMainScrollLeft > 0 ||
      Object.keys(nestedScrollSnap).length > 0)
  ) {
    startPostRenderScrollLock({
      root,
      inlineViewMode,
      savedWindowX: preserveWinX,
      savedWindowY: preserveWinY,
      savedPanelTop: preserveMainScrollTop,
      savedPanelLeft: preserveMainScrollLeft,
      nestedScrollSnap,
      hadPinnedMinHeight: pinnedMinHeight,
    });
  } else if (pinnedMinHeight && root.style) {
    root.style.minHeight = "";
  }
}


