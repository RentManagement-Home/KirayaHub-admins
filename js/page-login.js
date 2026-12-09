/* ============================================================================
 * KIRAYAHUB SITE 2 — LOGIN PAGE CONTROLLER (index.html)
 * ========================================================================== */
"use strict";

let loginAppliedBgUrl = "";
let loginBgLoadSeq = 0;

function syncLoginBackground() {
  const bgEl = document.getElementById("kh-dashboard-bg");
  if (!bgEl) return;
  bgEl.style.display = "block";
  bgEl.setAttribute("data-testid", "login-background-image");
  const rawBgUrl = state.backgroundConfig.imageUrl || DEFAULT_LUXURY_BG_URL;
  const nextUrl = buildCacheBustedBgUrl(rawBgUrl, state.backgroundConfig.updatedAtMs);
  if (!nextUrl || nextUrl === loginAppliedBgUrl) return;
  const safeCssUrl = `url("${nextUrl.replace(/"/g, '\\"')}")`;
  if (!loginAppliedBgUrl) {
    loginAppliedBgUrl = nextUrl;
    bgEl.style.backgroundImage = safeCssUrl;
    return;
  }
  const seq = ++loginBgLoadSeq;
  const preload = new Image();
  preload.onload = () => {
    if (seq !== loginBgLoadSeq) return;
    loginAppliedBgUrl = nextUrl;
    bgEl.style.backgroundImage = safeCssUrl;
  };
  preload.onerror = () => {
    if (seq !== loginBgLoadSeq) return;
    loginAppliedBgUrl = nextUrl;
    bgEl.style.backgroundImage = safeCssUrl;
  };
  preload.src = nextUrl;
}

function wipeAllBrowserSessionAndCacheOnLogin() {
  persistSession(null);
  try {
    window.localStorage.clear();
  } catch {}
  try {
    window.sessionStorage.clear();
  } catch {}
}

function renderLoginScreen() {
  return `
    <div class="relative min-h-screen w-full overflow-hidden flex items-center justify-center px-4 py-10">
      <main class="relative z-10 w-full max-w-[430px] rounded-[28px] border border-white/25 bg-slate-950/45 backdrop-blur-xl shadow-[0_24px_80px_rgba(0,0,0,0.65)] px-7 py-10 sm:px-9 sm:py-11">
        <div class="text-center mb-8">
          <h1 class="text-4xl sm:text-[44px] font-extrabold tracking-tight leading-none select-none drop-shadow-[0_4px_18px_rgba(0,0,0,0.45)]" data-testid="login-brand-title">
            <span style="color:#007BFF">Kiraya</span><span style="color:#FFC107">Hub</span>
          </h1>
          <p class="mt-2.5 text-xs uppercase tracking-[0.26em] text-slate-200/80 font-semibold">Admin Control Panel</p>
        </div>
        <form id="kh-login-form" class="space-y-4" novalidate>
          <div class="relative">
            <label for="kh-username" class="sr-only">Username</label>
            ${iconHtml("user", "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-white/80")}
            <input id="kh-username" name="username" type="text" autocomplete="username" placeholder="Username" value="${esc(state.loginUsername)}" ${state.loginVerifying ? "disabled" : ""} class="w-full h-13 rounded-full border border-white/30 bg-white/15 pl-12 pr-5 text-[15px] text-white placeholder:text-white/70 outline-none transition focus:border-[#007BFF] focus:bg-white/20 focus:ring-2 focus:ring-[#007BFF]/40" style="backdrop-filter:blur(10px)" />
          </div>
          <div class="relative">
            <label for="kh-password" class="sr-only">Password</label>
            ${iconHtml("key-round", "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-white/80")}
            <input id="kh-password" name="password" type="${state.loginShowPassword ? "text" : "password"}" autocomplete="current-password" placeholder="Password" value="${esc(state.loginPassword)}" ${state.loginVerifying ? "disabled" : ""} class="w-full h-13 rounded-full border border-white/30 bg-white/15 pl-12 pr-12 text-[15px] text-white placeholder:text-white/70 outline-none transition focus:border-[#007BFF] focus:bg-white/20 focus:ring-2 focus:ring-[#007BFF]/40" style="backdrop-filter:blur(10px)" />
            <button type="button" id="kh-login-eye" aria-label="${state.loginShowPassword ? "Hide password" : "Show password"}" class="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer">
              ${iconHtml(state.loginShowPassword ? "eye-off" : "eye", "h-4.5 w-4.5")}
            </button>
          </div>
          <div id="kh-login-error-slot">
            ${
              state.loginError
                ? `<div role="alert" data-testid="login-error" class="flex items-center justify-center gap-2 rounded-2xl border border-rose-400/50 bg-rose-950/75 px-4 py-2.5 text-sm font-semibold text-rose-100 shadow-lg">${iconHtml("shield-alert", "h-4 w-4 shrink-0 text-rose-300")}<span>${esc(state.loginError)}</span></div>`
                : ""
            }
          </div>
          <button type="submit" id="kh-login-submit" data-testid="login-submit-btn" ${state.loginVerifying ? "disabled" : ""} class="mt-2 w-full h-13 rounded-full font-bold text-[15px] tracking-wide text-white shadow-[0_10px_30px_rgba(59,130,246,0.45)] transition duration-200 hover:brightness-110 active:scale-[0.99] disabled:opacity-80 flex items-center justify-center gap-2.5 cursor-pointer" style="background:linear-gradient(90deg,#3b82f6,#ec4899)">
            ${state.loginVerifying ? `${iconHtml("loader-2", "h-5 w-5 animate-spin")}<span>Checking...</span>` : `<span>Sign In</span>`}
          </button>
        </form>
      </main>
    </div>`;
}

function renderApp() {
  const root = document.getElementById("root");
  if (!root) return;
  document.body.style.backgroundColor = "#020617";
  syncLoginBackground();
  root.innerHTML = `${renderLoginScreen()}<div id="kh-toast-host"></div>`;
  refreshIcons();
}

async function handleLogin(rawUsername, rawPassword) {
  const trimmedUser = String(rawUsername || "").trim();
  await configureFirebaseSessionPersistence();
  let liveUsers = state.users;
  try {
    const [fetchedUsers, directMatch] = await Promise.all([
      fetchFirebaseUsers(state.users),
      lookupFirebaseUserByUsername(trimmedUser),
    ]);
    const merged = new Map();
    for (const u of [...fetchedUsers, ...state.users]) {
      if (u && u.id) merged.set(u.id, u);
    }
    if (directMatch && directMatch.id) merged.set(directMatch.id, directMatch);
    liveUsers = Array.from(merged.values());
    state.users = liveUsers;
  } catch {}
  const evalResult = evaluateAdminLogin(liveUsers, trimmedUser, rawPassword);
  if (!evalResult.allowed || !evalResult.account) {
    return { ok: false, error: evalResult.error || INVALID_CREDENTIALS_MESSAGE };
  }
  const auth = getFirebaseAuth();
  if (auth && auth.currentUser && typeof auth.currentUser.getIdToken === "function") {
    try {
      await withFastFirestoreTimeout(auth.currentUser.getIdToken(true), 1500);
    } catch {}
  }
  const acc = evalResult.account;
  const sessionToken = generateSessionToken();
  const deviceId = getOrCreateDeviceId();
  const newSession = {
    id: acc.id,
    userId: acc.userId,
    name: acc.name,
    username: acc.username,
    email: acc.email || "",
    mobile: acc.mobile || "",
    role: "admin",
    loggedInAtMs: Date.now(),
    sessionToken,
    deviceId,
  };
  state.session = newSession;
  persistSession(newSession);
  await registerFirebaseActiveSession(
    acc.id,
    acc.username,
    sessionToken,
    deviceId,
    navigator.userAgent.slice(0, 90)
  );
  purgeFirebaseLoginLogs().catch(() => {});
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.FLASH_TOAST, `Welcome back, ${acc.name}.`);
  } catch {}
  window.location.replace(PAGE_ROUTES.home);
  return { ok: true };
}

document.addEventListener("click", (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;
  if (target.closest("#kh-login-eye")) {
    state.loginShowPassword = !state.loginShowPassword;
    const inp = document.getElementById("kh-password");
    if (inp) inp.type = state.loginShowPassword ? "text" : "password";
    const btn = document.getElementById("kh-login-eye");
    if (btn) {
      btn.setAttribute("aria-label", state.loginShowPassword ? "Hide password" : "Show password");
      btn.innerHTML = iconHtml(state.loginShowPassword ? "eye-off" : "eye", "h-4.5 w-4.5");
      refreshIcons();
    }
  }
});

document.addEventListener("input", (e) => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement)) return;
  if (el.id === "kh-username" || el.id === "kh-password") {
    if (el.id === "kh-username") state.loginUsername = el.value;
    if (el.id === "kh-password") state.loginPassword = el.value;
    state.loginError = null;
    const errSlot = document.getElementById("kh-login-error-slot");
    if (errSlot) errSlot.innerHTML = "";
  }
});

document.addEventListener("submit", async (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement) || form.id !== "kh-login-form") return;
  e.preventDefault();
  if (state.loginVerifying) return;
  const domUser = document.getElementById("kh-username")?.value;
  const domPass = document.getElementById("kh-password")?.value;
  if (typeof domUser === "string" && domUser.trim()) state.loginUsername = domUser;
  if (typeof domPass === "string" && domPass) state.loginPassword = domPass;
  state.loginVerifying = true;
  renderApp();
  const res = await handleLogin(state.loginUsername, state.loginPassword);
  if (!res.ok) {
    state.loginVerifying = false;
    state.loginError = res.error;
    renderApp();
  }
});

async function bootstrapLogin() {
  try {
    const flashErr = window.sessionStorage.getItem("kirayahub_login_flash_error");
    if (flashErr) {
      state.loginError = flashErr;
      window.sessionStorage.removeItem("kirayahub_login_flash_error");
    }
  } catch {}

  if (state.pendingBootSession) {
    state.loginVerifying = true;
  }
  renderApp();

  subscribeFirebaseBackground((liveBg) => {
    const prev = state.backgroundConfig || {};
    if (
      String(prev.imageUrl || "").trim() === String(liveBg.imageUrl || "").trim() &&
      Number(prev.updatedAtMs || 0) === Number(liveBg.updatedAtMs || 0)
    ) {
      return;
    }
    state.backgroundConfig = liveBg;
    syncLoginBackground();
  });

  const [users, bg] = await Promise.all([
    fetchFirebaseUsers(state.users),
    fetchFirebaseBackground(state.backgroundConfig),
  ]);
  state.users = users;
  if (!state.backgroundConfig.updatedAtMs || (bg.updatedAtMs && bg.updatedAtMs >= state.backgroundConfig.updatedAtMs)) {
    state.backgroundConfig = bg;
    syncLoginBackground();
  }

  if (state.pendingBootSession) {
    const bootSess = state.pendingBootSession;
    const [authReloadRes, remoteActiveToken] = await Promise.all([
      reloadFirebaseAuthAndVerifyToken(),
      fetchRemoteActiveSessionToken(bootSess.id, bootSess.username),
    ]);
    const sessionCheck = verifySingleDeviceSessionOnLoad({
      localSession: bootSess,
      remoteActiveToken,
      liveUsers: state.users,
    });
    if (!authReloadRes.valid || !sessionCheck.valid) {
      state.pendingBootSession = null;
      state.session = null;
      state.loginVerifying = false;
      await signOutFirebaseAuth();
      wipeAllBrowserSessionAndCacheOnLogin();
      if (sessionCheck.reason === "blocked") {
        state.loginError = ACCOUNT_BLOCKED_MESSAGE;
      }
      renderApp();
      return;
    }
    window.location.replace(PAGE_ROUTES.home);
    return;
  }

  state.loginVerifying = false;
  renderApp();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    bootstrapLogin().catch((err) => {
      console.error("KirayaHub login bootstrap error:", err);
      state.loginVerifying = false;
      renderApp();
    });
  });
} else {
  bootstrapLogin().catch((err) => {
    console.error("KirayaHub login bootstrap error:", err);
    state.loginVerifying = false;
    renderApp();
  });
}