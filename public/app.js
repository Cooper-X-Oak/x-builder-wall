(function () {
  "use strict";

  const PROFILE_KEY = "x_minimal_me_v1";
  const WAVED_KEY = "x_minimal_waved_v1";
  const THEME_KEY = "x_theme";
  const SHARE_MODE_KEY = "x_share_mode_v1";
  const TWEET_VIEW_KEY = "x_tweet_view_v1";
  const isWeChat = /MicroMessenger/i.test(navigator.userAgent || "");
  const mobileMq = window.matchMedia ? window.matchMedia("(max-width: 768px)") : { matches: false };
  const reducedMq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  const ICO_SUN = `<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><circle cx="10" cy="10" r="3.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.7 4.7l1.3 1.3M14 14l1.3 1.3M15.3 4.7 14 6M6 14l-1.3 1.3"/></svg>`;
  const ICO_MOON = `<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M15.8 11.9A6.2 6.2 0 0 1 8.1 4.2a6.4 6.4 0 1 0 7.7 7.7z"/></svg>`;
  const ICO_SYS = `<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><rect x="3" y="4" width="14" height="9.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M7 16.5h6M10 13.5v3"/></svg>`;
  const THEME_ORDER = ["system", "dark", "light"];
  const THEME_META = {
    system: { icon: ICO_SYS, label: "跟随系统" },
    dark: { icon: ICO_MOON, label: "深色" },
    light: { icon: ICO_SUN, label: "浅色" }
  };

  const ICO_X = `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`;
  const ICO_ARROW = `<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10"/></svg>`;
  const ICO_TWEET = `<svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M3.5 4.5h13a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1H8l-4 3v-3h-.5a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z"/></svg>`;
  const ICO_HEART = `<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M10 16.5s-6-3.8-6-8.2A3.6 3.6 0 0 1 10 5.6a3.6 3.6 0 0 1 6 2.7c0 4.4-6 8.2-6 8.2z"/></svg>`;
  const ICO_EYE = `<svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M2.2 10s2.8-5 7.8-5 7.8 5 7.8 5-2.8 5-7.8 5-7.8-5-7.8-5z"/><circle cx="10" cy="10" r="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
  const ICO_SPARK = `<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M10 2.2l1.9 5.2 5.2 1.9-5.2 1.9L10 16.4l-1.9-5.2-5.2-1.9 5.2-1.9z"/></svg>`;
  const ICO_REFRESH = `<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M16.5 10a6.5 6.5 0 1 1-1.9-4.6M16.5 4v3.5H13"/></svg>`;
  const ICO_LINK = `<svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M8.5 11.5l3-3M7 13l-1.5 1.5a2.8 2.8 0 0 1-4-4L3 9m10-2l1.5-1.5a2.8 2.8 0 0 1 4 4L17 11"/></svg>`;
  const ICO_CHECK = `<svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" d="M4.5 10.5 8.5 14.5 16 6.5"/></svg>`;
  const ICO_PLAY = `<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M6 4.2 15.5 10 6 15.8z"/></svg>`;
  const ICO_PAUSE = `<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M7.5 4.8v10.4M12.5 4.8v10.4"/></svg>`;

  const state = {
    isLiveApi: false,
    items: [],
    visibleTweets: [],
    query: "",
    highlightHandle: "",
    wavedSet: new Set(),
    wxTarget: null,
    shareMode: "card",
    tweetView: "sphere",
    detailId: ""
  };

  const els = {
    totalCount: document.getElementById("totalCount"),
    searchDock: document.getElementById("searchDock"),
    searchToggleBtn: document.getElementById("searchToggleBtn"),
    searchInput: document.getElementById("searchInput"),
    searchClearBtn: document.getElementById("searchClearBtn"),
    themeBtn: document.getElementById("themeBtn"),
    viewSwitch: document.getElementById("viewSwitch"),
    receiptBar: document.getElementById("receiptBar"),
    tweetShowcase: document.getElementById("tweetShowcase"),
    sphereStageWrap: document.getElementById("sphereStageWrap"),
    sphereStage: document.getElementById("sphereStage"),
    sphereWorld: document.getElementById("sphereWorld"),
    sphereCamControls: document.getElementById("sphereCamControls"),
    spherePrevBtn: document.getElementById("spherePrevBtn"),
    spherePauseBtn: document.getElementById("spherePauseBtn"),
    sphereNextBtn: document.getElementById("sphereNextBtn"),
    sphereResetBtn: document.getElementById("sphereResetBtn"),
    sphereCounter: document.getElementById("sphereCounter"),
    tweetList: document.getElementById("tweetList"),
    memberGrid: document.getElementById("memberGrid"),
    emptyState: document.getElementById("emptyState"),
    submitForm: document.getElementById("submitForm"),
    composerPopover: document.getElementById("composerPopover"),
    composerExtra: document.getElementById("composerExtra"),
    fXUrl: document.getElementById("fXUrl"),
    fWebsite: document.getElementById("fWebsite"),
    fSummary: document.getElementById("fSummary"),
    submitError: document.getElementById("submitError"),
    submitBtn: document.getElementById("submitBtn"),
    shareReadyBox: document.getElementById("shareReadyBox"),
    shareReadyHandle: document.getElementById("shareReadyHandle"),
    shareReadyModeSeg: document.getElementById("shareReadyModeSeg"),
    shareTagInput: document.getElementById("shareTagInput"),
    copyShareReadyBtn: document.getElementById("copyShareReadyBtn"),
    shareReadyCloseBtn: document.getElementById("shareReadyCloseBtn"),
    previewShareReadyLink: document.getElementById("previewShareReadyLink"),
    statsModal: document.getElementById("statsModal"),
    statsTitle: document.getElementById("statsTitle"),
    statsCloseBtn: document.getElementById("statsCloseBtn"),
    statsBody: document.getElementById("statsBody"),
    kpiViews: document.getElementById("kpiViews"),
    kpiClicks: document.getElementById("kpiClicks"),
    statsTabs: document.getElementById("statsTabs"),
    statsTabTags: document.getElementById("statsTabTags"),
    statsTabPosts: document.getElementById("statsTabPosts"),
    statsTagCount: document.getElementById("statsTagCount"),
    statsPostCount: document.getElementById("statsPostCount"),
    statsTagsPanel: document.getElementById("statsTagsPanel"),
    statsPostsPanel: document.getElementById("statsPostsPanel"),
    statsTagsHead: document.getElementById("statsTagsHead"),
    statsPostsHead: document.getElementById("statsPostsHead"),
    statsTagList: document.getElementById("statsTagList"),
    statsPostList: document.getElementById("statsPostList"),
    statsOpenShareBtn: document.getElementById("statsOpenShareBtn"),
    postDetailModal: document.getElementById("postDetailModal"),
    detailCounter: document.getElementById("detailCounter"),
    detailPrevBtn: document.getElementById("detailPrevBtn"),
    detailNextBtn: document.getElementById("detailNextBtn"),
    detailCloseBtn: document.getElementById("detailCloseBtn"),
    detailBody: document.getElementById("detailBody"),
    shareModal: document.getElementById("shareModal"),
    shareModalTitle: document.getElementById("shareModalTitle"),
    shareModalCloseBtn: document.getElementById("shareModalCloseBtn"),
    shareModalModes: document.getElementById("shareModalModes"),
    shareModalPreview: document.getElementById("shareModalPreview"),
    shareModalTagInput: document.getElementById("shareModalTagInput"),
    shareTagChips: document.getElementById("shareTagChips"),
    shareModalCopyBtn: document.getElementById("shareModalCopyBtn"),
    shareModalTestLink: document.getElementById("shareModalTestLink"),
    wxSheet: document.getElementById("wxSheet"),
    wxSheetTitle: document.getElementById("wxSheetTitle"),
    wxCopyGoBtn: document.getElementById("wxCopyGoBtn"),
    wxDirectGoLink: document.getElementById("wxDirectGoLink"),
    wxCancelBtn: document.getElementById("wxCancelBtn"),
    toast: document.getElementById("toast")
  };

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.add("hidden"), 2000);
  }

  function readJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
    catch (_) { return fallback; }
  }

  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function loadProfile() { return readJson(PROFILE_KEY, {}); }
  function saveProfile(patch) { writeJson(PROFILE_KEY, { ...loadProfile(), ...patch }); }

  function captureUrlCode() {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("code")) {
        url.searchParams.delete("code");
        window.history.replaceState({}, "", url.pathname + url.search + url.hash);
      }
    } catch (_) {}
  }

  function detectXInput(raw) {
    const text = String(raw || "")
      .replace(/[\u200B-\u200D\uFEFF\u2060]/g, "")
      .replace(/\u3000/g, " ")
      .replace(/＠/g, "@")
      .trim();
    if (!text) return { valid: false, kind: "empty" };
    const hostRe = "(?:https?:\\/\\/)?(?:www\\.|mobile\\.|m\\.)?(?:x\\.com|twitter\\.com|fxtwitter\\.com|vxtwitter\\.com|fixupx\\.com|fixvx\\.com)";
    if (new RegExp(`${hostRe}\\/(?:i\\/(?:web\\/)?|[A-Za-z0-9_]{1,15}\\/)status(?:es)?\\/\\d{5,25}`, "i").test(text)) {
      return { valid: true, kind: "tweet" };
    }
    if (new RegExp(`${hostRe}\\/(?!i\\/article\\b)[A-Za-z0-9_]{1,15}(?=$|[/?#\\s，。！？,;:)]])`, "i").test(text)) {
      return { valid: true, kind: "profile" };
    }
    if (/^@?[A-Za-z0-9_]{2,15}$/.test(text)) {
      return { valid: true, kind: "profile" };
    }
    return { valid: false, kind: "unknown" };
  }

  function copyWithFallback(text, okMsg, onDone) {
    const done = () => {
      if (okMsg) showToast(okMsg);
      if (typeof onDone === "function") onDone();
    };
    const fallback = () => {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) done();
        else showToast("复制失败，请长按链接手动复制");
      } catch (_) {
        showToast("复制失败，请长按链接手动复制");
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else {
      fallback();
    }
  }

  function reportClick(shipId) {
    if (!state.isLiveApi) return;
    const item = state.items.find((i) => i.id === shipId);
    const payload = JSON.stringify({
      shipId,
      handle: item ? item.handle : "",
      tweetId: item ? item.tweetId : "",
      target: "go",
      tag: "wall"
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/click", new Blob([payload], { type: "text/plain" }));
    } else {
      fetch("/api/click", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true }).catch(() => {});
    }
  }

  function normalizeShareMode(mode) {
    return mode === "go" ? "go" : "card";
  }

  function loadShareMode() {
    try { return normalizeShareMode(localStorage.getItem(SHARE_MODE_KEY)); }
    catch (_) { return "card"; }
  }

  function saveShareMode(mode) {
    const valid = normalizeShareMode(mode);
    state.shareMode = valid;
    try { localStorage.setItem(SHARE_MODE_KEY, valid); } catch (_) {}
    syncShareModeControls();
  }

  function routePrefixOf(mode) {
    return normalizeShareMode(mode) === "go" ? "/go" : "/u";
  }

  function shareModeLabel(mode) {
    return normalizeShareMode(mode) === "go" ? "直达" : "卡片";
  }

  function cleanTag(raw) {
    return String(raw || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 20);
  }

  function buildShareUrl(handle, rawTag, mode = state.shareMode) {
    const t = cleanTag(rawTag);
    const prefix = routePrefixOf(mode);
    const base = `${window.location.origin}${prefix}/${encodeURIComponent(handle)}`;
    return t ? `${base}/${encodeURIComponent(t)}` : base;
  }

  function syncModeGroup(container, mode) {
    if (!container) return;
    container.querySelectorAll("[data-mode]").forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-checked", active ? "true" : "false");
    });
  }

  const copyResetTimers = {
    banner: null,
    modal: null
  };

  function clearCopyResetTimer(key) {
    if (copyResetTimers[key]) {
      clearTimeout(copyResetTimers[key]);
      copyResetTimers[key] = null;
    }
  }

  function refreshShareReadyBanner() {
    const h = els.shareReadyBox && els.shareReadyBox.dataset.handle;
    if (!h) return;
    clearCopyResetTimer("banner");
    const url = buildShareUrl(h, els.shareTagInput ? els.shareTagInput.value : "", state.shareMode);
    els.previewShareReadyLink.textContent = url;
    els.previewShareReadyLink.href = url;
    if (els.copyShareReadyBtn) {
      els.copyShareReadyBtn.textContent = `复制${shareModeLabel(state.shareMode)}链接`;
    }
  }

  function refreshShareModal() {
    const h = els.shareModal && els.shareModal.dataset.handle;
    if (!h) return;
    clearCopyResetTimer("modal");
    const tagVal = els.shareModalTagInput ? els.shareModalTagInput.value : "";
    const cleaned = cleanTag(tagVal);
    const url = buildShareUrl(h, cleaned, state.shareMode);
    if (els.shareModalPreview) {
      els.shareModalPreview.textContent = url;
      els.shareModalPreview.href = url;
    }
    if (els.shareModalTestLink) {
      els.shareModalTestLink.href = url;
    }
    if (els.shareModalCopyBtn) {
      els.shareModalCopyBtn.textContent = `复制${shareModeLabel(state.shareMode)}链接`;
      els.shareModalCopyBtn.classList.remove("is-copied");
    }
    if (els.shareTagChips) {
      els.shareTagChips.querySelectorAll(".tag-chip").forEach((chip) => {
        chip.classList.toggle("is-active", cleaned !== "" && chip.dataset.tag === cleaned);
      });
    }
  }

  function syncShareModeControls() {
    syncModeGroup(els.shareReadyModeSeg, state.shareMode);
    syncModeGroup(els.shareModalModes, state.shareMode);
    refreshShareReadyBanner();
    refreshShareModal();
  }

  function openShareModal(handle) {
    if (!handle || !els.shareModal) return;
    els.shareModal.dataset.handle = handle;
    els.shareModalTitle.textContent = `@${handle} · 分享链接`;
    if (els.shareModalTagInput) els.shareModalTagInput.value = "";
    syncShareModeControls();
    els.shareModal.classList.remove("hidden");
  }

  function initialOf(name, handle) {
    const clean = (name || handle || "?").replace(/^@/, "").replace(/[_~』｜|\s]/g, "");
    return esc((clean.slice(0, 1) || "?").toUpperCase());
  }

  function toneOf(handle) {
    let h = 0;
    const s = String(handle || "");
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 5;
    return `ava-tone-${Math.abs(h)}`;
  }

  function avatarImg(handle, name, directUrl, lazy) {
    if (!directUrl) return initialOf(name, handle);
    const lazyAttr = lazy ? ' loading="lazy"' : "";
    return `<img src="${esc(directUrl)}" alt="@${esc(handle)}"${lazyAttr} onerror="this.parentElement.textContent=this.parentElement.dataset.initial" />`;
  }

  function fmtNum(n) {
    if (!n || n <= 0) return "0";
    if (n >= 10000) return `${(n / 1000).toFixed(0)}k`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
    return String(n);
  }

  function formatShortTime(iso) {
    if (!iso) return "";
    const ts = Date.parse(iso);
    if (Number.isNaN(ts)) return "";
    const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diff < 60) return "now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
    const days = Math.floor(diff / 86400);
    if (days <= 14) return `${days}d`;
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }

  function renderReceipt() {
    if (!els.receiptBar) return;
    const me = loadProfile();
    if (!me.handle) return els.receiptBar.classList.add("hidden");
    const idx = state.items.findIndex((i) => i.handle.toLowerCase() === me.handle.toLowerCase());
    if (idx === -1) return els.receiptBar.classList.add("hidden");
    const item = state.items[idx];
    const ini = initialOf(item.displayName, item.handle);
    const totalReach = (item.totalViews || 0) + (item.totalClicks || item.clickCount || 0);
    els.receiptBar.dataset.handle = item.handle;
    els.receiptBar.title = "查看我的归因数据";
    els.receiptBar.innerHTML = `
      <span class="mini-ava ${toneOf(item.handle)}" data-initial="${ini}">${avatarImg(item.handle, item.displayName, item.avatarUrl)}</span>
      <span>#${idx + 1}</span>
      <span class="rc-reach">${ICO_ARROW}${fmtNum(totalReach)}</span>
    `;
    els.receiptBar.classList.remove("hidden");
  }

  /* =========================================================================
     CSS 3D Adaptive Sphere Engine (recipe: css3d-adaptive-sphere)
     3-tier layout: <=10 wide arc | 11-30 3-band sphere | >30 Fibonacci sphere
     ========================================================================= */
  const sphere = {
    nodes: [],
    width: 0,
    height: 0,
    yaw: 0,
    pitch: 0,
    spin: 0,
    tilt: 0,
    snapYaw: null,
    paused: reducedMq.matches,
    hovered: false,
    drag: null,
    suppressClick: false,
    frame: 0,
    last: 0,
    transitionStart: 0,
    advanceTimer: null,
    frontIndex: 0
  };

  function clampNum(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function anyModalOpen() {
    return Boolean(
      (els.postDetailModal && !els.postDetailModal.classList.contains("hidden")) ||
      (els.shareModal && !els.shareModal.classList.contains("hidden")) ||
      (els.statsModal && !els.statsModal.classList.contains("hidden")) ||
      (els.wxSheet && !els.wxSheet.classList.contains("hidden"))
    );
  }

  function loadTweetView() {
    try { return localStorage.getItem(TWEET_VIEW_KEY) === "list" ? "list" : "sphere"; }
    catch (_) { return "sphere"; }
  }

  function setTweetView(nextView) {
    const valid = nextView === "list" ? "list" : "sphere";
    state.tweetView = valid;
    try { localStorage.setItem(TWEET_VIEW_KEY, valid); } catch (_) {}
    syncTweetViewUI();
  }

  function syncSpherePauseBtn() {
    if (!els.spherePauseBtn) return;
    els.spherePauseBtn.innerHTML = sphere.paused ? ICO_PLAY : ICO_PAUSE;
    const label = sphere.paused ? "继续旋转" : "暂停旋转";
    els.spherePauseBtn.title = label;
    els.spherePauseBtn.setAttribute("aria-label", label);
  }

  function syncTweetViewUI() {
    const count = state.visibleTweets.length;
    const hasTweets = count > 0;
    if (els.tweetShowcase) els.tweetShowcase.classList.toggle("hidden", !hasTweets);
    if (els.viewSwitch) els.viewSwitch.classList.toggle("hidden", !hasTweets);
    if (!hasTweets) return;

    const isSphere = state.tweetView === "sphere";
    if (els.sphereStageWrap) els.sphereStageWrap.classList.toggle("hidden", !isSphere);
    if (els.tweetList) els.tweetList.classList.toggle("hidden", isSphere);
    if (els.sphereCamControls) els.sphereCamControls.classList.toggle("hidden", !isSphere || count <= 1);
    if (els.viewSwitch) {
      els.viewSwitch.querySelectorAll("[data-tweet-view]").forEach((btn) => {
        const active = btn.dataset.tweetView === state.tweetView;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-checked", active ? "true" : "false");
      });
    }
    if (isSphere) {
      if (els.sphereStage) {
        sphere.width = els.sphereStage.clientWidth || sphere.width;
        sphere.height = els.sphereStage.clientHeight || sphere.height;
      }
      wakeSphere();
    }
  }

  function arrangeSphere(preservePoses) {
    const list = sphere.nodes;
    const n = list.length;
    sphere.transitionStart = performance.now();
    const isMob = mobileMq.matches;
    list.forEach((node, i) => {
      let lat = 0;
      let angle = n > 0 ? (2 * Math.PI * i) / n : 0;
      if (n > 30) {
        lat = Math.asin((2 * (i + 0.5)) / n - 1);
        angle = i * Math.PI * (3 - Math.sqrt(5));
      } else if (n > 10 && !isMob) {
        const band = i % 3;
        const count = Math.ceil((n - band) / 3);
        lat = [0, -0.65, 0.65][band];
        angle = ((Math.floor(i / 3) + [0, -0.48, 0.36][band]) * Math.PI * 2) / count;
      }
      node.angle = angle;
      node.radial = Math.cos(lat);
      node.vertical = Math.sin(lat);
      node.from = preservePoses ? node.pose : null;
    });
    updateSphereCounter(0);
    wakeSphere();
  }

  function updateSphereCounter(idx) {
    const n = sphere.nodes.length;
    if (!els.sphereCounter) return;
    if (!n) {
      els.sphereCounter.textContent = "0 / 0";
      return;
    }
    sphere.frontIndex = ((idx % n) + n) % n;
    els.sphereCounter.textContent = `${sphere.frontIndex + 1} / ${n}`;
  }

  function focusSphereIndex(idx) {
    const n = sphere.nodes.length;
    if (!n) return;
    const targetIdx = ((idx % n) + n) % n;
    const node = sphere.nodes[targetIdx];
    clearTimeout(sphere.advanceTimer);
    sphere.spin = 0;
    sphere.tilt = 0;
    // Shortest angular path to bring node.angle + yaw == 0 (mod 2pi)
    const desired = -node.angle;
    const delta = Math.atan2(Math.sin(desired - sphere.yaw), Math.cos(desired - sphere.yaw));
    sphere.snapYaw = sphere.yaw + delta;
    updateSphereCounter(targetIdx);
    wakeSphere();
  }

  function resetSphere() {
    clearTimeout(sphere.advanceTimer);
    sphere.yaw = 0;
    sphere.pitch = 0;
    sphere.spin = 0;
    sphere.tilt = 0;
    sphere.snapYaw = null;
    arrangeSphere(true);
  }

  function setSpherePaused(val) {
    sphere.paused = Boolean(val);
    sphere.spin = 0;
    sphere.tilt = 0;
    clearTimeout(sphere.advanceTimer);
    syncSpherePauseBtn();
    wakeSphere();
  }

  function wakeSphere() {
    if (
      !sphere.frame &&
      state.tweetView === "sphere" &&
      sphere.nodes.length > 0 &&
      !anyModalOpen() &&
      !document.hidden
    ) {
      sphere.last = performance.now();
      sphere.frame = window.requestAnimationFrame(drawSphere);
    }
  }

  function drawSphere(now) {
    sphere.frame = 0;
    if (state.tweetView !== "sphere" || anyModalOpen() || document.hidden) return;
    const n = sphere.nodes.length;
    if (!n) return;
    if (!sphere.width || !sphere.height) {
      if (els.sphereStage) {
        sphere.width = els.sphereStage.clientWidth;
        sphere.height = els.sphereStage.clientHeight;
      }
      if (!sphere.width || !sphere.height) return;
    }

    const dt = clampNum(now - sphere.last, 0, 42);
    sphere.last = now;
    const isMob = mobileMq.matches;
    const isReduced = reducedMq.matches;
    const carousel = isMob && n > 1 && n <= 30;
    const snapping = sphere.snapYaw !== null && !sphere.drag;

    if (snapping) {
      clearTimeout(sphere.advanceTimer);
      sphere.yaw += (sphere.snapYaw - sphere.yaw) * (isReduced ? 1 : 1 - Math.exp(-dt / 115));
      if (Math.abs(sphere.snapYaw - sphere.yaw) < 0.001) {
        sphere.yaw = sphere.snapYaw;
        sphere.snapYaw = null;
      }
    } else if (carousel && !sphere.drag) {
      clearTimeout(sphere.advanceTimer);
      if (!sphere.paused && !sphere.hovered) {
        sphere.advanceTimer = setTimeout(() => {
          if (state.tweetView !== "sphere" || !mobileMq.matches || sphere.drag || sphere.paused || anyModalOpen()) return;
          focusSphereIndex(sphere.frontIndex + 1);
        }, 3800);
      }
    } else if (!sphere.paused && !sphere.drag && n > 1) {
      const autoDrift = sphere.hovered ? 0 : 0.000105;
      sphere.yaw += dt * (sphere.spin + autoDrift);
      sphere.pitch = clampNum(sphere.pitch + dt * sphere.tilt, -0.45, 0.45);
      sphere.spin *= Math.exp(-dt / 245);
      sphere.tilt *= Math.exp(-dt / 245);
    }

    const mix = isReduced ? 1 : 1 - Math.pow(1 - clampNum((now - sphere.transitionStart) / 600, 0, 1), 3);
    const arc = n <= 10 || (isMob && n <= 30);
    const rx = isMob
      ? sphere.width * (n > 30 ? 0.36 : Math.max(0.35, Math.min(0.46, n * 0.11)))
      : Math.min(sphere.width * 0.34, sphere.height * 0.88, 360);
    const ry = Math.min(sphere.height * 0.36, sphere.width * 0.24);
    const baseW = isMob ? 300 : 340;
    const targetCardW = isMob
      ? Math.min(sphere.width * (n > 30 ? 0.42 : 0.78), 310)
      : Math.min(rx * (arc ? 0.96 : 0.76), sphere.height * (arc ? 0.92 : 0.64), 350) * Math.min(1, Math.sqrt(18 / n));
    const elevation = sphere.pitch + (arc ? 0.04 : 0.1);
    const cp = Math.cos(elevation);
    const sp = Math.sin(elevation);

    let bestIdx = 0;
    let bestZ = -Infinity;

    for (let i = 0; i < n; i++) {
      const node = sphere.nodes[i];
      const angle = node.angle + sphere.yaw;
      const x = n === 1 ? 0 : Math.sin(angle) * node.radial;
      const z0 = n === 1 ? 1 : Math.cos(angle) * node.radial;
      const y = n === 1 ? 0 : node.vertical * cp - z0 * sp + (arc ? 0.12 * (z0 - 1) : 0);
      const z = n === 1 ? 1 : z0 * cp + node.vertical * sp;
      if (z > bestZ) {
        bestZ = z;
        bestIdx = i;
      }
      const depth = (z + 1) / 2;
      const scale = (targetCardW / baseW) * (0.58 + 0.42 * depth);
      const opacity = isMob && z < -0.15 ? 0 : Math.min(1, 0.16 + 1.06 * depth * depth);
      const pose = [x * rx, y * ry - 12, z * 145, y * 18, -x * 36, scale, opacity];
      if (mix < 1 && node.from) {
        for (let k = 0; k < pose.length; k++) {
          pose[k] = node.from[k] + (pose[k] - node.from[k]) * mix;
        }
      }
      node.pose = pose;
      const [tx, ty, tz, ax, ay, s, op] = pose;
      const st = node.el.style;
      st.transform = `perspective(1500px) translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,${tz.toFixed(2)}px) rotateX(${ax.toFixed(2)}deg) rotateY(${ay.toFixed(2)}deg) scale(${s.toFixed(4)})`;
      st.opacity = op.toFixed(3);
      const layer = Math.round(tz / 3) + 100;
      if (node.layer !== layer) {
        st.zIndex = String(layer);
        node.layer = layer;
      }
    }

    if (bestIdx !== sphere.frontIndex) {
      updateSphereCounter(bestIdx);
    }

    const keepMoving =
      mix < 1 ||
      sphere.snapYaw !== null ||
      (!sphere.paused && !sphere.drag && !carousel && n > 1 && (!sphere.hovered || Math.abs(sphere.spin) + Math.abs(sphere.tilt) > 0.00001));
    if (keepMoving) wakeSphere();
  }

  function buildSphereCards(tweets) {
    if (!els.sphereWorld) return;
    const prevPoseById = new Map(sphere.nodes.map((nd) => [nd.id, nd.pose]));
    els.sphereWorld.innerHTML = "";
    sphere.nodes = tweets.map((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isHl = state.highlightHandle && state.highlightHandle.toLowerCase() === item.handle.toLowerCase();
      btn.className = `sphere-card${isHl ? " is-highlight" : ""}`;
      btn.dataset.shipId = item.id;
      btn.setAttribute("aria-label", `${item.displayName} (@${item.handle})`);

      const ini = initialOf(item.displayName, item.handle);
      const bodyText = item.tweetText || item.summary || item.bio || `@${item.handle} on X`;
      const wallReach = (item.totalViews || 0) + (item.totalClicks || item.clickCount || 0);
      const metrics = [];
      if (wallReach > 0) metrics.push(`<span class="sc-metric is-reach">${ICO_ARROW}${fmtNum(wallReach)}</span>`);
      if (item.waveCount > 0) metrics.push(`<span class="sc-metric">${ICO_SPARK}${item.waveCount}</span>`);
      if (item.likes > 0) metrics.push(`<span class="sc-metric">${ICO_HEART}${fmtNum(item.likes)}</span>`);
      if (item.views > 0) metrics.push(`<span class="sc-metric">${ICO_EYE}${fmtNum(item.views)}</span>`);

      btn.innerHTML = `
        <div class="sc-head">
          <span class="sc-ava ${toneOf(item.handle)}" data-initial="${ini}">${avatarImg(item.handle, item.displayName, item.avatarUrl, false)}</span>
          <div class="sc-who">
            <div class="sc-name-row">
              <span class="sc-name">${esc(item.displayName)}</span>
            </div>
            <span class="sc-handle">@${esc(item.handle)}</span>
          </div>
          <span class="sc-time">${esc(formatShortTime(item.bumpedAt))}</span>
        </div>
        <div class="sc-body"><p class="sc-body-text">${esc(bodyText)}</p></div>
        <div class="sc-foot">
          <div class="sc-metrics">${metrics.join("")}</div>
        </div>
      `;
      els.sphereWorld.appendChild(btn);
      return {
        id: item.id,
        item,
        el: btn,
        angle: 0,
        radial: 1,
        vertical: 0,
        pose: prevPoseById.get(item.id) || null,
        from: null,
        layer: -1
      };
    });

    arrangeSphere(true);
    syncTweetViewUI();
  }

  function renderPostDetail(shipId) {
    const tweets = state.visibleTweets;
    if (!tweets.length || !els.postDetailModal || !els.detailBody) return;
    let idx = tweets.findIndex((t) => t.id === shipId);
    if (idx === -1) idx = 0;
    const item = tweets[idx];
    state.detailId = item.id;

    const me = loadProfile();
    const myHandleLower = (me.handle || "").toLowerCase();
    const waved = state.wavedSet.has(item.id);
    const isSelf = myHandleLower && myHandleLower === item.handle.toLowerCase();
    const ini = initialOf(item.displayName, item.handle);
    const bodyText = item.tweetText || item.summary || "";
    const energyHtml = item.helpfulCount > 0
      ? `<span class="energy-badge" title="✦ ${item.helpfulCount}">${ICO_SPARK}${item.helpfulCount}</span>`
      : "";
    const waveBtnHtml = isSelf
      ? (item.waveCount > 0 ? `<span class="sym-stat">${ICO_SPARK}<span>${item.waveCount}</span></span>` : "")
      : `<button type="button" class="sym-btn wave-btn ${waved ? "active" : ""} js-wave" data-id="${esc(item.id)}" aria-label="Spark" ${waved ? "disabled" : ""}>${ICO_SPARK}${item.waveCount > 0 ? `<span>${item.waveCount}</span>` : ""}</button>`;
    const xStats = [];
    if (item.likes > 0) xStats.push(`<span class="sym-stat" title="X 点赞">${ICO_HEART}<span>${fmtNum(item.likes)}</span></span>`);
    if (item.replies > 0) xStats.push(`<span class="sym-stat" title="X 回复">${ICO_TWEET}<span>${fmtNum(item.replies)}</span></span>`);
    if (item.views > 0) xStats.push(`<span class="sym-stat" title="X 浏览">${ICO_EYE}<span>${fmtNum(item.views)}</span></span>`);
    const wallReach = (item.totalViews || 0) + (item.totalClicks || item.clickCount || 0);
    const reachBtnHtml = `<button type="button" class="sym-btn reach-btn js-stats" data-handle="${esc(item.handle)}" title="账号累计本站曝光与归因明细">${ICO_ARROW}<span>${fmtNum(wallReach)}</span></button>`;

    if (els.detailCounter) els.detailCounter.textContent = `${idx + 1} / ${tweets.length}`;
    els.detailBody.innerHTML = `
      <div class="detail-card-head">
        <a class="ava-link ${toneOf(item.handle)} js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer" data-initial="${ini}">
          ${avatarImg(item.handle, item.displayName, item.avatarUrl, false)}
        </a>
        <div class="item-main">
          <div class="item-top">
            <div class="item-who">
              <a class="item-name js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.displayName)}</a>
              <span class="item-handle">@${esc(item.handle)}</span>
              ${energyHtml}
            </div>
            <span class="item-time">${esc(formatShortTime(item.bumpedAt))}</span>
          </div>
        </div>
      </div>
      ${item.bio ? `<p class="detail-card-bio">${esc(item.bio)}</p>` : ""}
      ${bodyText ? `<div class="detail-card-body">${esc(bodyText)}</div>` : ""}
      <div class="symbol-bar">
        <div class="symbol-left">
          <a class="sym-btn go-pill js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer">${ICO_X}${ICO_ARROW}</a>
          ${reachBtnHtml}
          ${waveBtnHtml}
          ${xStats.join("")}
          <button type="button" class="sym-btn icon-only refresh-btn js-refresh" data-id="${esc(item.id)}" aria-label="Refresh" title="↻">${ICO_REFRESH}</button>
          <button type="button" class="sym-btn icon-only js-share-open" data-handle="${esc(item.handle)}" aria-label="分享链接" title="分享链接（直达 / 卡片）">${ICO_LINK}</button>
        </div>
      </div>
    `;
    els.postDetailModal.classList.remove("hidden");
    focusSphereIndex(idx);
  }

  function closePostDetail() {
    if (!els.postDetailModal) return;
    els.postDetailModal.classList.add("hidden");
    state.detailId = "";
    wakeSphere();
  }

  function stepPostDetail(delta) {
    const tweets = state.visibleTweets;
    if (!tweets.length) return;
    const cur = tweets.findIndex((t) => t.id === state.detailId);
    const nextIdx = ((cur === -1 ? 0 : cur) + delta + tweets.length) % tweets.length;
    renderPostDetail(tweets[nextIdx].id);
  }

  function initSphereControls() {
    if (!els.sphereStage) return;
    syncSpherePauseBtn();
    if (window.ResizeObserver) {
      new ResizeObserver(([entry]) => {
        if (!entry) return;
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          sphere.width = w;
          sphere.height = h;
          wakeSphere();
        }
      }).observe(els.sphereStage);
    }

    els.sphereStage.addEventListener("pointerenter", () => {
      sphere.hovered = true;
    });
    els.sphereStage.addEventListener("pointerleave", () => {
      sphere.hovered = false;
      wakeSphere();
    });

    els.sphereStage.addEventListener("pointerdown", (e) => {
      if (e.button || sphere.drag) return;
      clearTimeout(sphere.advanceTimer);
      sphere.snapYaw = null;
      sphere.spin = 0;
      sphere.tilt = 0;
      sphere.suppressClick = false;
      sphere.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
      if (e.target && e.target.setPointerCapture) {
        try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    els.sphereStage.addEventListener("pointermove", (e) => {
      if (!sphere.drag || sphere.drag.id !== e.pointerId) return;
      const dx = e.clientX - sphere.drag.x;
      const dy = e.clientY - sphere.drag.y;
      if (!sphere.suppressClick && Math.hypot(dx, dy) < 5) return;
      sphere.suppressClick = true;
      els.sphereStage.classList.add("is-drag");
      const dt = Math.max(8, e.timeStamp - sphere.drag.t);
      const n = Math.max(1, sphere.nodes.length);
      const delta = dx * (mobileMq.matches ? Math.min(0.014, 11 / (Math.max(240, sphere.width) * n)) : 0.0054);
      sphere.yaw += delta;
      if (!mobileMq.matches) sphere.pitch = clampNum(sphere.pitch - dy * 0.0036, -0.45, 0.45);
      sphere.spin = clampNum(delta / dt, -0.008, 0.008);
      sphere.tilt = clampNum((-dy * 0.0036) / dt, -0.0025, 0.0025);
      sphere.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
      wakeSphere();
    });

    const endDrag = (e) => {
      if (!sphere.drag || sphere.drag.id !== e.pointerId) return;
      if (sphere.paused || e.timeStamp - sphere.drag.t > 85) {
        sphere.spin = 0;
        sphere.tilt = 0;
      }
      if (mobileMq.matches && sphere.nodes.length > 1) {
        const interval = (2 * Math.PI) / sphere.nodes.length;
        sphere.snapYaw = Math.round((sphere.yaw + sphere.spin * 75) / interval) * interval;
      }
      sphere.drag = null;
      els.sphereStage.classList.remove("is-drag");
      wakeSphere();
    };
    els.sphereStage.addEventListener("pointerup", endDrag);
    els.sphereStage.addEventListener("pointercancel", endDrag);
    els.sphereStage.addEventListener("lostpointercapture", endDrag);

    els.sphereStage.addEventListener("click", (e) => {
      const card = e.target.closest(".sphere-card");
      if (!card) return;
      if (sphere.suppressClick && e.detail) return;
      renderPostDetail(card.dataset.shipId);
    });

    if (els.viewSwitch) {
      els.viewSwitch.addEventListener("click", (e) => {
        const viewBtn = e.target.closest("[data-tweet-view]");
        if (viewBtn) return setTweetView(viewBtn.dataset.tweetView);
      });
    }
    if (els.spherePrevBtn) els.spherePrevBtn.addEventListener("click", () => focusSphereIndex(sphere.frontIndex - 1));
    if (els.sphereNextBtn) els.sphereNextBtn.addEventListener("click", () => focusSphereIndex(sphere.frontIndex + 1));
    if (els.spherePauseBtn) els.spherePauseBtn.addEventListener("click", () => setSpherePaused(!sphere.paused));
    if (els.sphereResetBtn) els.sphereResetBtn.addEventListener("click", resetSphere);

    const onMediaChange = () => arrangeSphere(true);
    if (mobileMq.addEventListener) mobileMq.addEventListener("change", onMediaChange);
    if (reducedMq.addEventListener) reducedMq.addEventListener("change", () => setSpherePaused(reducedMq.matches));
    document.addEventListener("visibilitychange", wakeSphere);
  }

  function render() {
    els.totalCount.textContent = String(state.items.length);
    renderReceipt();

    const q = state.query.trim().toLowerCase();
    const list = state.items.filter((i) => {
      if (!q) return true;
      return `${i.handle} ${i.displayName} ${i.bio} ${i.tweetText} ${i.summary}`.toLowerCase().includes(q);
    });

    if (list.length === 0) {
      state.visibleTweets = [];
      if (els.tweetShowcase) els.tweetShowcase.classList.add("hidden");
      if (els.viewSwitch) els.viewSwitch.classList.add("hidden");
      if (els.sphereWorld) els.sphereWorld.innerHTML = "";
      sphere.nodes = [];
      els.tweetList.innerHTML = "";
      els.memberGrid.innerHTML = "";
      els.emptyState.classList.remove("hidden");
      return;
    }
    els.emptyState.classList.add("hidden");

    const me = loadProfile();
    const myHandleLower = (me.handle || "").toLowerCase();

    const tweets = list.filter((i) => i.isTweet);
    const members = list.filter((i) => !i.isTweet);
    state.visibleTweets = tweets;
    buildSphereCards(tweets);

    if (state.detailId && els.postDetailModal && !els.postDetailModal.classList.contains("hidden")) {
      if (tweets.some((t) => t.id === state.detailId)) renderPostDetail(state.detailId);
      else closePostDetail();
    }

    els.tweetList.innerHTML = tweets.map((item, idx) => {
      const lazy = idx >= 4;
      const waved = state.wavedSet.has(item.id);
      const isSelf = myHandleLower && myHandleLower === item.handle.toLowerCase();
      const isHl = state.highlightHandle && state.highlightHandle.toLowerCase() === item.handle.toLowerCase();
      const ini = initialOf(item.displayName, item.handle);
      const energyHtml = item.helpfulCount > 0
        ? `<span class="energy-badge" title="✦ ${item.helpfulCount}">${ICO_SPARK}${item.helpfulCount}</span>`
        : "";

      const waveBtnHtml = isSelf
        ? (item.waveCount > 0 ? `<span class="sym-stat">${ICO_SPARK}<span>${item.waveCount}</span></span>` : "")
        : `<button type="button" class="sym-btn wave-btn ${waved ? "active" : ""} js-wave" data-id="${esc(item.id)}" aria-label="Spark" ${waved ? "disabled" : ""}>${ICO_SPARK}${item.waveCount > 0 ? `<span>${item.waveCount}</span>` : ""}</button>`;

      const wavers = item.latestWavers || [];
      const stackHtml = wavers.length > 0
        ? `<div class="waver-stack">${wavers.map((h) => `<span class="waver-ava ${toneOf(h)}" title="@${esc(h)}" data-initial="${initialOf(h, h)}">${initialOf(h, h)}</span>`).join("")}</div>`
        : "";

      const bodyText = item.tweetText || item.summary;
      const xStats = [];
      if (item.likes > 0) {
        xStats.push(`<span class="sym-stat" title="X 点赞">${ICO_HEART}<span>${fmtNum(item.likes)}</span></span>`);
      }
      if (item.replies > 0) {
        xStats.push(`<span class="sym-stat" title="X 回复">${ICO_TWEET}<span>${fmtNum(item.replies)}</span></span>`);
      }
      if (item.views > 0) {
        xStats.push(`<span class="sym-stat" title="X 浏览">${ICO_EYE}<span>${fmtNum(item.views)}</span></span>`);
      }
      const wallReach = (item.totalViews || 0) + (item.totalClicks || item.clickCount || 0);
      const reachBtnHtml = `<button type="button" class="sym-btn reach-btn js-stats" data-handle="${esc(item.handle)}" title="账号累计本站曝光与归因明细">${ICO_ARROW}<span>${fmtNum(wallReach)}</span></button>`;

      return `
        <li class="tweet-card ${isHl ? "is-highlight" : ""}">
          <a class="ava-link ${toneOf(item.handle)} js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer" data-initial="${ini}">
            ${avatarImg(item.handle, item.displayName, item.avatarUrl, lazy)}
          </a>
          <div class="item-main">
            <div class="item-top">
              <div class="item-who">
                <a class="item-name js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.displayName)}</a>
                <span class="item-handle">@${esc(item.handle)}</span>
                ${energyHtml}
              </div>
              <span class="item-time">${esc(formatShortTime(item.bumpedAt))}</span>
            </div>

            ${item.bio ? `<p class="item-bio" title="${esc(item.bio)}">${esc(item.bio)}</p>` : ""}
            ${bodyText ? `<div class="tweet-body-box">${esc(bodyText)}</div>` : ""}

            <div class="symbol-bar">
              <div class="symbol-left">
                <a class="sym-btn go-pill js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer">${ICO_X}${ICO_ARROW}</a>
                ${reachBtnHtml}
                ${waveBtnHtml}
                ${xStats.join("")}
                <button type="button" class="sym-btn icon-only refresh-btn js-refresh" data-id="${esc(item.id)}" aria-label="Refresh" title="↻">${ICO_REFRESH}</button>
                <button type="button" class="sym-btn icon-only js-share-open" data-handle="${esc(item.handle)}" aria-label="分享链接" title="分享链接（直达 / 卡片）">${ICO_LINK}</button>
              </div>
              ${stackHtml}
            </div>
          </div>
        </li>
      `;
    }).join("");

    els.memberGrid.innerHTML = members.map((item, idx) => {
      const lazy = idx >= 6;
      const isHl = state.highlightHandle && state.highlightHandle.toLowerCase() === item.handle.toLowerCase();
      const ini = initialOf(item.displayName, item.handle);
      const subText = item.bio || item.summary || "";
      return `
        <li class="member-card ${isHl ? "is-highlight" : ""}">
          <a class="ava-link ${toneOf(item.handle)} js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer" data-initial="${ini}">
            ${avatarImg(item.handle, item.displayName, item.avatarUrl, lazy)}
          </a>
          <div class="member-body">
            <div class="member-head">
              <a class="item-name js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.displayName)}</a>
            </div>
            <span class="member-handle">@${esc(item.handle)}</span>
            ${subText ? `<p class="member-bio" title="${esc(subText)}">${esc(subText)}</p>` : ""}
          </div>
          <div class="member-actions">
            <button type="button" class="sym-btn icon-only js-share-open" data-handle="${esc(item.handle)}" aria-label="分享链接" title="分享链接（直达 / 卡片）">${ICO_LINK}</button>
            <a class="sym-btn icon-only js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Open X" title="𝕏 ↗">${ICO_ARROW}</a>
          </div>
        </li>
      `;
    }).join("");
  }

  async function fetchData() {
    if (window.location.protocol !== "file:") {
      try {
        const res = await fetch("/api/ships", { headers: { Accept: "application/json" } });
        if (res.ok) {
          const data = await res.json();
          if (data.mode === "live-d1") {
            state.isLiveApi = true;
            state.items = data.items || [];
            render();
            return;
          }
        }
      } catch (_) {}
    }
    state.isLiveApi = false;
    state.items = [];
    render();
  }

  function syncComposerPopover() {
    if (!els.composerPopover) return;
    const hasExtra = els.composerExtra && !els.composerExtra.classList.contains("hidden");
    const hasErr = els.submitError && !els.submitError.classList.contains("hidden");
    els.composerPopover.classList.toggle("hidden", !hasExtra && !hasErr);
  }

  function setSubmitError(msg) {
    if (!els.submitError) return;
    if (msg) {
      els.submitError.textContent = msg;
      els.submitError.classList.remove("hidden");
    } else {
      els.submitError.textContent = "";
      els.submitError.classList.add("hidden");
    }
    syncComposerPopover();
  }

  function revealComposerExtra() {
    if (els.composerExtra) els.composerExtra.classList.remove("hidden");
    syncComposerPopover();
  }

  function hideComposerExtra() {
    if (els.composerExtra) els.composerExtra.classList.add("hidden");
    syncComposerPopover();
  }

  function openSearchDock() {
    if (!els.searchDock || !els.searchInput) return;
    els.searchDock.classList.add("is-open");
    els.searchInput.focus();
    els.searchInput.select();
  }

  function closeSearchDock(clearQuery) {
    if (clearQuery && els.searchInput) {
      els.searchInput.value = "";
      if (state.query) {
        state.query = "";
        render();
      }
    }
    if (els.searchClearBtn) {
      els.searchClearBtn.classList.toggle("hidden", !(els.searchInput && els.searchInput.value.trim()));
    }
    if (els.searchDock && (!els.searchInput || !els.searchInput.value.trim())) {
      els.searchDock.classList.remove("is-open");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError("");
    const xUrl = els.fXUrl.value.trim();
    const summary = els.fSummary ? els.fSummary.value.trim() : "";
    const website = els.fWebsite ? els.fWebsite.value.trim() : "";

    if (!xUrl && !summary) {
      els.fXUrl.focus();
      return setSubmitError("请粘贴 X 推文链接或 @handle");
    }

    els.submitBtn.disabled = true;
    try {
      const res = await fetch("/api/ships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ xUrl, summary, website })
      });
      const data = await res.json();
      if (!res.ok) {
        return setSubmitError(data.error || "提交失败，请检查链接");
      }
      saveProfile({ handle: data.handle });
      state.highlightHandle = data.handle;
      closeSearchDock(true);
      els.fXUrl.value = "";
      if (els.fSummary) els.fSummary.value = "";
      hideComposerExtra();

      await fetchData();

      els.shareReadyBox.dataset.handle = data.handle;
      els.shareReadyHandle.textContent = `@${data.handle} ↑`;
      if (els.shareTagInput) els.shareTagInput.value = "";
      syncShareModeControls();
      els.shareReadyBox.classList.remove("hidden");
      els.shareReadyBox.classList.remove("pop");
      void els.shareReadyBox.offsetWidth;
      els.shareReadyBox.classList.add("pop");
      els.submitForm.classList.remove("is-ready");
      showToast(data.preserved ? (data.message || `@${data.handle} 已在墙上`) : `@${data.handle} 已冒泡 ↑`);
    } catch (_) {
      setSubmitError("网络失败，请稍后重试");
    } finally {
      els.submitBtn.disabled = false;
    }
  }

  async function handleWave(shipId) {
    if (!state.isLiveApi || state.wavedSet.has(shipId)) return;
    const me = loadProfile();
    try {
      const res = await fetch(`/api/ships/${encodeURIComponent(shipId)}/wave`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromHandle: me.handle || "" })
      });
      if (!res.ok) return;
      state.wavedSet.add(shipId);
      writeJson(WAVED_KEY, Array.from(state.wavedSet));
      await fetchData();
    } catch (_) {}
  }

  async function handleRefresh(shipId, btn) {
    if (!state.isLiveApi) return;
    btn.classList.add("spinning");
    try {
      const res = await fetch(`/api/ships/${encodeURIComponent(shipId)}/refresh`, { method: "POST" });
      if (res.ok) await fetchData();
    } catch (_) {}
    finally {
      btn.classList.remove("spinning");
    }
  }

  let statsReqId = 0;

  const SYSTEM_TAG_LABELS = {
    direct: "直接打开",
    wechat: "微信",
    wall: "冒泡墙",
    x: "X"
  };

  function fmtExactOrCompact(n) {
    const num = Number(n || 0);
    if (!num || num <= 0) return "0";
    if (num >= 10000) return fmtNum(num);
    return String(num);
  }

  function safePostUrl(rawUrl, handle) {
    const url = String(rawUrl || "").trim();
    if (/^https?:\/\//i.test(url)) return url;
    return `https://x.com/${encodeURIComponent(handle)}`;
  }

  function renderViewsCell(views, clicks) {
    const v = Number(views || 0);
    const c = Number(clicks || 0);
    if (v === 0 && c > 0) {
      return `<span class="stats-num is-dash" aria-label="无曝光记录">—</span>`;
    }
    return `<span class="stats-num is-views">${esc(fmtExactOrCompact(v))}</span>`;
  }

  function renderClicksCell(clicks) {
    return `<span class="stats-num">${esc(fmtExactOrCompact(clicks))}</span>`;
  }

  function renderSourceLabel(rawTag) {
    const key = String(rawTag || "").trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(SYSTEM_TAG_LABELS, key)) {
      return `<span class="stats-source-sys">${esc(SYSTEM_TAG_LABELS[key])}</span>`;
    }
    return `<span class="stats-source-custom" title="/${esc(key)}">/${esc(key)}</span>`;
  }

  function setStatsTab(tab) {
    const isPosts = tab === "posts";
    if (els.statsTabTags) {
      els.statsTabTags.classList.toggle("is-active", !isPosts);
      els.statsTabTags.setAttribute("aria-selected", isPosts ? "false" : "true");
    }
    if (els.statsTabPosts) {
      els.statsTabPosts.classList.toggle("is-active", isPosts);
      els.statsTabPosts.setAttribute("aria-selected", isPosts ? "true" : "false");
    }
    if (els.statsTagsPanel) els.statsTagsPanel.classList.toggle("hidden", isPosts);
    if (els.statsPostsPanel) els.statsPostsPanel.classList.toggle("hidden", !isPosts);
    if (els.statsBody) els.statsBody.scrollTop = 0;
  }

  function closeStatsModal(shouldWake = true) {
    statsReqId += 1;
    if (els.statsModal) els.statsModal.classList.add("hidden");
    if (shouldWake) wakeSphere();
  }

  async function openStatsModal(handle) {
    if (!handle || !els.statsModal) return;
    const reqId = ++statsReqId;
    els.statsModal.dataset.handle = handle;
    els.statsTitle.textContent = `@${handle} · 归因数据`;
    setStatsTab("tags");
    els.kpiViews.textContent = "—";
    els.kpiClicks.textContent = "—";
    if (els.statsTagCount) els.statsTagCount.textContent = "";
    if (els.statsPostCount) els.statsPostCount.textContent = "";
    if (els.statsTagsHead) els.statsTagsHead.classList.add("hidden");
    if (els.statsPostsHead) els.statsPostsHead.classList.add("hidden");
    els.statsTagList.innerHTML = `<li class="stats-empty">加载中…</li>`;
    els.statsPostList.innerHTML = `<li class="stats-empty">加载中…</li>`;
    els.statsModal.classList.remove("hidden");

    try {
      const res = await fetch(`/api/stats?handle=${encodeURIComponent(handle)}`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("failed");
      const data = await res.json();
      if (reqId !== statsReqId || els.statsModal.classList.contains("hidden")) return;

      const summary = data.summary || {};
      const totalViews = Number(summary.totalViews || 0);
      const totalClicks = Number(summary.totalClicks || 0);
      els.kpiViews.textContent = fmtExactOrCompact(totalViews);
      els.kpiClicks.textContent = fmtExactOrCompact(totalClicks);

      const tags = Array.isArray(data.byTag) ? data.byTag : [];
      const overflow = data.overflow && Number(data.overflow.count || 0) > 0 ? data.overflow : null;
      const unattr = data.unattributed && (Number(data.unattributed.views || 0) > 0 || Number(data.unattributed.clicks || 0) > 0)
        ? data.unattributed
        : null;
      const realTagCount = tags.length + (overflow ? Number(overflow.count || 0) : 0);
      if (els.statsTagCount) els.statsTagCount.textContent = realTagCount > 0 ? `(${realTagCount})` : "";

      const tagRows = tags.map((t) => `
        <li class="stats-line">
          <span class="stats-cell-main">${renderSourceLabel(t.tag)}</span>
          ${renderViewsCell(t.views, t.clicks)}
          ${renderClicksCell(t.clicks)}
        </li>
      `);

      const secondaryRows = [];
      if (overflow) {
        secondaryRows.push(`
          <li class="stats-line is-secondary${secondaryRows.length === 0 && tagRows.length > 0 ? " is-secondary-first" : ""}">
            <span class="stats-cell-main"><span class="stats-source-muted">其余 ${esc(overflow.count)} 个来源</span></span>
            ${renderViewsCell(overflow.views, overflow.clicks)}
            ${renderClicksCell(overflow.clicks)}
          </li>
        `);
      }
      if (unattr) {
        secondaryRows.push(`
          <li class="stats-line is-secondary${secondaryRows.length === 0 && tagRows.length > 0 ? " is-secondary-first" : ""}">
            <span class="stats-cell-main"><span class="stats-source-muted">早期记录（未分渠道）</span></span>
            ${renderViewsCell(unattr.views, unattr.clicks)}
            ${renderClicksCell(unattr.clicks)}
          </li>
        `);
      }

      if (tagRows.length > 0 || secondaryRows.length > 0) {
        if (els.statsTagsHead) els.statsTagsHead.classList.remove("hidden");
        const hint = tagRows.length === 0
          ? `<li class="stats-note">点击底部「生成追踪链接」，按渠道追踪新访客</li>`
          : "";
        els.statsTagList.innerHTML = tagRows.join("") + secondaryRows.join("") + hint;
      } else {
        if (els.statsTagsHead) els.statsTagsHead.classList.add("hidden");
        els.statsTagList.innerHTML = `<li class="stats-empty">暂无来源记录，点击底部「生成追踪链接」发给朋友即可追踪</li>`;
      }

      const posts = Array.isArray(data.posts) ? data.posts : [];
      const totalPosts = Number(summary.totalPosts ?? posts.length);
      if (els.statsPostCount) els.statsPostCount.textContent = totalPosts > 0 ? `(${totalPosts})` : "";

      if (posts.length > 0) {
        if (els.statsPostsHead) els.statsPostsHead.classList.remove("hidden");
        const postRows = posts.map((p) => {
          const label = p.tweetText ? p.tweetText : (p.tweetId ? `推文 #${p.tweetId}` : "个人主页");
          const href = safePostUrl(p.tweetUrl, data.handle || handle);
          return `
            <li class="stats-line">
              <span class="stats-cell-main">
                <a class="stats-post-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer" title="${esc(p.tweetText || href)}">${esc(label)}</a>
              </span>
              ${renderViewsCell(p.views, p.clicks)}
              ${renderClicksCell(p.clicks)}
            </li>
          `;
        });
        const truncNote = totalPosts > posts.length
          ? `<li class="stats-note">仅展示最近 ${posts.length} 篇（共 ${totalPosts} 篇）</li>`
          : "";
        els.statsPostList.innerHTML = postRows.join("") + truncNote;
      } else {
        if (els.statsPostsHead) els.statsPostsHead.classList.add("hidden");
        els.statsPostList.innerHTML = `<li class="stats-empty">暂无发帖记录</li>`;
      }
    } catch (_) {
      if (reqId !== statsReqId || els.statsModal.classList.contains("hidden")) return;
      els.kpiViews.textContent = "0";
      els.kpiClicks.textContent = "0";
      if (els.statsTagsHead) els.statsTagsHead.classList.add("hidden");
      if (els.statsPostsHead) els.statsPostsHead.classList.add("hidden");
      els.statsTagList.innerHTML = `<li class="stats-empty">暂时无法加载数据，请稍后重试</li>`;
      els.statsPostList.innerHTML = `<li class="stats-empty">暂时无法加载数据，请稍后重试</li>`;
    }
  }

  function handleListClick(e) {
    const statsBtn = e.target.closest(".js-stats");
    if (statsBtn) return openStatsModal(statsBtn.dataset.handle);

    const waveBtn = e.target.closest(".js-wave");
    if (waveBtn) return handleWave(waveBtn.dataset.id);

    const refreshBtn = e.target.closest(".js-refresh");
    if (refreshBtn) return handleRefresh(refreshBtn.dataset.id, refreshBtn);

    const shareBtn = e.target.closest(".js-share-open");
    if (shareBtn) {
      return openShareModal(shareBtn.dataset.handle);
    }

    const goLink = e.target.closest(".js-go");
    if (goLink) {
      const id = goLink.dataset.id;
      const href = goLink.getAttribute("href");
      const item = state.items.find((i) => i.id === id);
      if (isWeChat && item) {
        e.preventDefault();
        state.wxTarget = { id, href };
        els.wxSheetTitle.textContent = `@${item.handle}`;
        els.wxDirectGoLink.href = href;
        els.wxSheet.classList.remove("hidden");
        return;
      }
      reportClick(id);
    }
  }

  function bindEvents() {
    if (els.searchToggleBtn) {
      els.searchToggleBtn.addEventListener("click", () => {
        if (els.searchDock && els.searchDock.classList.contains("is-open") && !els.searchInput.value.trim()) {
          closeSearchDock(false);
        } else {
          openSearchDock();
        }
      });
    }
    if (els.searchInput) {
      els.searchInput.addEventListener("input", () => {
        state.query = els.searchInput.value;
        if (els.searchClearBtn) {
          els.searchClearBtn.classList.toggle("hidden", !state.query.trim());
        }
        render();
      });
      els.searchInput.addEventListener("blur", () => {
        setTimeout(() => {
          if (document.activeElement !== els.searchInput && !els.searchInput.value.trim()) {
            closeSearchDock(false);
          }
        }, 120);
      });
    }
    if (els.searchClearBtn) {
      els.searchClearBtn.addEventListener("click", () => closeSearchDock(true));
    }

    els.fXUrl.addEventListener("input", () => {
      const detected = detectXInput(els.fXUrl.value);
      els.submitForm.classList.toggle("is-ready", detected.valid);
      if (detected.valid) setSubmitError("");
      if (detected.kind === "profile") {
        revealComposerExtra();
      } else {
        hideComposerExtra();
      }
    });
    els.submitForm.addEventListener("submit", handleSubmit);
    if (els.shareReadyCloseBtn) {
      els.shareReadyCloseBtn.addEventListener("click", () => {
        if (els.shareReadyBox) els.shareReadyBox.classList.add("hidden");
      });
    }
    if (els.shareReadyModeSeg) {
      els.shareReadyModeSeg.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-mode]");
        if (btn) saveShareMode(btn.dataset.mode);
      });
    }
    if (els.shareTagInput) {
      els.shareTagInput.addEventListener("input", refreshShareReadyBanner);
    }
    els.copyShareReadyBtn.addEventListener("click", () => {
      const h = els.shareReadyBox.dataset.handle;
      if (!h) return;
      const url = buildShareUrl(h, els.shareTagInput ? els.shareTagInput.value : "", state.shareMode);
      const shortPath = url.replace(window.location.origin, "");
      copyWithFallback(url, `已复制${shareModeLabel(state.shareMode)}链接 ${shortPath}`, () => {
        clearCopyResetTimer("banner");
        els.copyShareReadyBtn.textContent = "✓ 已复制";
        els.copyShareReadyBtn.classList.remove("pop");
        void els.copyShareReadyBtn.offsetWidth;
        els.copyShareReadyBtn.classList.add("pop");
        copyResetTimers.banner = setTimeout(() => { refreshShareReadyBanner(); }, 1400);
      });
    });

    if (els.shareModalModes) {
      els.shareModalModes.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-mode]");
        if (btn) saveShareMode(btn.dataset.mode);
      });
    }
    if (els.shareModalTagInput) {
      els.shareModalTagInput.addEventListener("input", refreshShareModal);
    }
    if (els.shareTagChips) {
      els.shareTagChips.addEventListener("click", (e) => {
        const chip = e.target.closest(".tag-chip");
        if (!chip || !els.shareModalTagInput) return;
        const cur = cleanTag(els.shareModalTagInput.value);
        els.shareModalTagInput.value = cur === chip.dataset.tag ? "" : chip.dataset.tag;
        refreshShareModal();
      });
    }
    if (els.shareModalCopyBtn) {
      els.shareModalCopyBtn.addEventListener("click", () => {
        const h = els.shareModal.dataset.handle;
        if (!h) return;
        const url = buildShareUrl(h, els.shareModalTagInput ? els.shareModalTagInput.value : "", state.shareMode);
        const shortPath = url.replace(window.location.origin, "");
        copyWithFallback(url, `已复制${shareModeLabel(state.shareMode)}链接 ${shortPath}`, () => {
          clearCopyResetTimer("modal");
          els.shareModalCopyBtn.textContent = "✓ 已复制";
          els.shareModalCopyBtn.classList.add("is-copied");
          copyResetTimers.modal = setTimeout(() => { refreshShareModal(); }, 1400);
        });
      });
    }
    if (els.shareModalCloseBtn) {
      els.shareModalCloseBtn.addEventListener("click", () => {
        els.shareModal.classList.add("hidden");
        wakeSphere();
      });
    }
    if (els.shareModal) {
      els.shareModal.addEventListener("click", (e) => {
        if (e.target === els.shareModal) {
          els.shareModal.classList.add("hidden");
          wakeSphere();
        }
      });
    }

    if (els.detailPrevBtn) els.detailPrevBtn.addEventListener("click", () => stepPostDetail(-1));
    if (els.detailNextBtn) els.detailNextBtn.addEventListener("click", () => stepPostDetail(1));
    if (els.detailCloseBtn) els.detailCloseBtn.addEventListener("click", closePostDetail);
    if (els.postDetailModal) {
      els.postDetailModal.addEventListener("click", (e) => {
        if (e.target === els.postDetailModal) closePostDetail();
      });
    }
    if (els.detailBody) {
      els.detailBody.addEventListener("click", handleListClick);
    }

    if (els.receiptBar) {
      els.receiptBar.addEventListener("click", () => {
        const h = els.receiptBar.dataset.handle;
        if (h) openStatsModal(h);
      });
    }
    if (els.statsCloseBtn) {
      els.statsCloseBtn.addEventListener("click", () => closeStatsModal(true));
    }
    if (els.statsModal) {
      els.statsModal.addEventListener("click", (e) => {
        if (e.target === els.statsModal) closeStatsModal(true);
      });
    }
    if (els.statsTabs) {
      els.statsTabs.addEventListener("click", (e) => {
        const tabBtn = e.target.closest("[data-stats-tab]");
        if (tabBtn) setStatsTab(tabBtn.dataset.statsTab);
      });
      els.statsTabs.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        const cur = e.target.closest("[data-stats-tab]");
        if (!cur) return;
        e.preventDefault();
        const nextTab = cur.dataset.statsTab === "tags" ? "posts" : "tags";
        setStatsTab(nextTab);
        const nextBtn = nextTab === "posts" ? els.statsTabPosts : els.statsTabTags;
        if (nextBtn) nextBtn.focus();
      });
    }
    if (els.statsOpenShareBtn) {
      els.statsOpenShareBtn.addEventListener("click", () => {
        const h = els.statsModal && els.statsModal.dataset.handle;
        if (!h) return;
        openShareModal(h);
        closeStatsModal(false);
      });
    }

    document.addEventListener("keydown", (e) => {
      const detailOpen = els.postDetailModal && !els.postDetailModal.classList.contains("hidden");
      const shareOpen = els.shareModal && !els.shareModal.classList.contains("hidden");
      const statsOpen = els.statsModal && !els.statsModal.classList.contains("hidden");
      const wxOpen = els.wxSheet && !els.wxSheet.classList.contains("hidden");
      const inField = e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA");
      if (e.key === "/" && !inField && !e.ctrlKey && !e.metaKey && !detailOpen && !shareOpen && !statsOpen && !wxOpen) {
        e.preventDefault();
        return openSearchDock();
      }
      if (detailOpen && !shareOpen && !statsOpen && !wxOpen) {
        if (e.key === "ArrowLeft") return stepPostDetail(-1);
        if (e.key === "ArrowRight") return stepPostDetail(1);
      }
      if (e.key !== "Escape") return;
      if (els.searchDock && els.searchDock.classList.contains("is-open")) {
        els.searchInput.blur();
        return closeSearchDock(true);
      }
      if (wxOpen) {
        els.wxSheet.classList.add("hidden");
      } else if (shareOpen) {
        els.shareModal.classList.add("hidden");
      } else if (statsOpen) {
        closeStatsModal(false);
      } else if (detailOpen) {
        closePostDetail();
      }
      wakeSphere();
    });

    els.tweetList.addEventListener("click", handleListClick);
    els.memberGrid.addEventListener("click", handleListClick);

    els.wxCopyGoBtn.addEventListener("click", () => {
      if (!state.wxTarget) return;
      reportClick(state.wxTarget.id);
      copyWithFallback(state.wxTarget.href, "已复制");
      els.wxSheet.classList.add("hidden");
    });
    els.wxDirectGoLink.addEventListener("click", () => {
      if (state.wxTarget) reportClick(state.wxTarget.id);
      els.wxSheet.classList.add("hidden");
    });
    els.wxCancelBtn.addEventListener("click", () => els.wxSheet.classList.add("hidden"));
    els.wxSheet.addEventListener("click", (e) => { if (e.target === els.wxSheet) els.wxSheet.classList.add("hidden"); });
  }

  function applyTheme(mode, announce) {
    const valid = THEME_META[mode] ? mode : "system";
    try { localStorage.setItem(THEME_KEY, valid); } catch (_) {}
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = valid === "dark" || (valid === "system" && prefersDark);
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    document.documentElement.dataset.themeMode = valid;
    if (els.themeBtn) {
      els.themeBtn.innerHTML = THEME_META[valid].icon;
      els.themeBtn.title = THEME_META[valid].label;
      els.themeBtn.setAttribute("aria-label", `主题：${THEME_META[valid].label}`);
    }
    if (announce) showToast(THEME_META[valid].label);
  }

  function initTheme() {
    let saved = "system";
    try { saved = localStorage.getItem(THEME_KEY) || "system"; } catch (_) {}
    applyTheme(saved, false);
    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const onChange = () => {
        if ((document.documentElement.dataset.themeMode || "system") === "system") {
          applyTheme("system", false);
        }
      };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
    if (els.themeBtn) {
      els.themeBtn.addEventListener("click", () => {
        const cur = document.documentElement.dataset.themeMode || "system";
        const next = THEME_ORDER[(THEME_ORDER.indexOf(cur) + 1) % THEME_ORDER.length];
        applyTheme(next, true);
      });
    }
  }

  function initDotField() {
    const cv = document.getElementById("dotField");
    if (!cv || !cv.getContext) return;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cx = cv.getContext("2d");
    const GAP = 26;
    let W = 0;
    let H = 0;
    let dots = [];
    const m = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0 };

    function setup() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      for (let y = GAP / 2; y < H + GAP; y += GAP) {
        for (let x = GAP / 2; x < W + GAP; x += GAP) {
          dots.push({ hx: x, hy: y, x, y, vx: 0, vy: 0 });
        }
      }
    }

    setup();
    window.addEventListener("resize", setup);
    window.addEventListener("pointermove", (e) => { m.x = e.clientX; m.y = e.clientY; }, { passive: true });
    document.addEventListener("mouseleave", () => { m.x = m.y = -9999; });

    function frame() {
      const isDark = document.documentElement.dataset.theme === "dark";
      const rgb = isDark ? "245,244,240" : "24,23,21";
      const baseA = isDark ? 0.08 : 0.075;
      const maxA = isDark ? 0.34 : 0.28;
      const R = 145;
      const PUSH = 1.8;
      const DRAG = 0.16;
      const K = 0.05;
      const DAMP = 0.84;

      if (m.px > -9000) {
        m.vx = m.x - m.px;
        m.vy = m.y - m.py;
      } else {
        m.vx = 0;
        m.vy = 0;
      }
      m.px = m.x;
      m.py = m.y;

      cx.clearRect(0, 0, W, H);
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        const dx = d.x - m.x;
        const dy = d.y - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < R && dist > 0.01) {
          const f = 1 - dist / R;
          const f2 = f * f;
          d.vx += (dx / dist) * f2 * PUSH + m.vx * f2 * DRAG;
          d.vy += (dy / dist) * f2 * PUSH + m.vy * f2 * DRAG;
        }
        d.vx += (d.hx - d.x) * K;
        d.vy += (d.hy - d.y) * K;
        d.vx *= DAMP;
        d.vy *= DAMP;
        d.x += d.vx;
        d.y += d.vy;

        const off = Math.min(Math.hypot(d.x - d.hx, d.y - d.hy), 22);
        const alpha = Math.min(baseA + off * 0.014, maxA);
        cx.fillStyle = `rgba(${rgb},${alpha.toFixed(3)})`;
        cx.beginPath();
        cx.arc(d.x, d.y, 0.95 + off * 0.04, 0, 6.283);
        cx.fill();
      }
      if (!reduced) window.requestAnimationFrame(frame);
    }
    frame();
  }

  captureUrlCode();
  initTheme();
  initDotField();
  state.shareMode = loadShareMode();
  state.tweetView = loadTweetView();
  state.wavedSet = new Set(readJson(WAVED_KEY, []));
  syncShareModeControls();
  initSphereControls();
  bindEvents();
  fetchData();
})();
