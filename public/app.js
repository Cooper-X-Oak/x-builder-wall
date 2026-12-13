(function () {
  "use strict";

  const PROFILE_KEY = "x_minimal_me_v1";
  const WAVED_KEY = "x_minimal_waved_v1";
  const THEME_KEY = "x_theme";
  const isWeChat = /MicroMessenger/i.test(navigator.userAgent || "");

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

  const state = {
    isLiveApi: false,
    items: [],
    query: "",
    highlightHandle: "",
    wavedSet: new Set(),
    wxTarget: null
  };

  const els = {
    totalCount: document.getElementById("totalCount"),
    brandAvatars: document.getElementById("brandAvatars"),
    searchInput: document.getElementById("searchInput"),
    themeBtn: document.getElementById("themeBtn"),
    receiptBar: document.getElementById("receiptBar"),
    tweetList: document.getElementById("tweetList"),
    wallDivider: document.getElementById("wallDivider"),
    memberGrid: document.getElementById("memberGrid"),
    emptyState: document.getElementById("emptyState"),
    submitForm: document.getElementById("submitForm"),
    composerExtra: document.getElementById("composerExtra"),
    fXUrl: document.getElementById("fXUrl"),
    fWebsite: document.getElementById("fWebsite"),
    fSummary: document.getElementById("fSummary"),
    submitError: document.getElementById("submitError"),
    submitBtn: document.getElementById("submitBtn"),
    shareReadyBox: document.getElementById("shareReadyBox"),
    shareReadyHandle: document.getElementById("shareReadyHandle"),
    shareTagInput: document.getElementById("shareTagInput"),
    copyShareReadyBtn: document.getElementById("copyShareReadyBtn"),
    previewShareReadyLink: document.getElementById("previewShareReadyLink"),
    statsModal: document.getElementById("statsModal"),
    statsTitle: document.getElementById("statsTitle"),
    statsCloseBtn: document.getElementById("statsCloseBtn"),
    kpiViews: document.getElementById("kpiViews"),
    kpiClicks: document.getElementById("kpiClicks"),
    tbPrefix: document.getElementById("tbPrefix"),
    tbTagInput: document.getElementById("tbTagInput"),
    tbCopyBtn: document.getElementById("tbCopyBtn"),
    statsTagList: document.getElementById("statsTagList"),
    statsPostList: document.getElementById("statsPostList"),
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
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => {
        try {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
          done();
        } catch (_) {}
      });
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

  function cleanTag(raw) {
    return String(raw || "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 20);
  }

  function buildShareUrl(handle, rawTag) {
    const t = cleanTag(rawTag);
    const base = `${window.location.origin}/u/${encodeURIComponent(handle)}`;
    return t ? `${base}/${encodeURIComponent(t)}` : base;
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

  function renderBrandAvatars() {
    if (!els.brandAvatars) return;
    const featured = state.items.filter((i) => i.avatarUrl).slice(0, 5);
    els.brandAvatars.innerHTML = featured.map((i) =>
      `<span class="brand-mini-ava"><img src="${esc(i.avatarUrl)}" alt="" /></span>`
    ).join("");
  }

  function renderReceipt() {
    const me = loadProfile();
    if (!me.handle) return els.receiptBar.classList.add("hidden");
    const idx = state.items.findIndex((i) => i.handle.toLowerCase() === me.handle.toLowerCase());
    if (idx === -1) return els.receiptBar.classList.add("hidden");
    const item = state.items[idx];
    const ini = initialOf(item.displayName, item.handle);
    const totalViews = item.totalViews || 0;
    const totalClicks = item.totalClicks || item.clickCount || 0;
    els.receiptBar.dataset.handle = item.handle;
    els.receiptBar.title = "点击查看归因明细与自定义 tag 链接";
    els.receiptBar.innerHTML = `
      <span class="mini-ava ${toneOf(item.handle)}" data-initial="${ini}">${avatarImg(item.handle, item.displayName, item.avatarUrl)}</span>
      <span>#${idx + 1}</span>
      <span class="receipt-metric" title="本站累计曝光">${ICO_EYE} ${fmtNum(totalViews)}</span>
      <span class="receipt-metric" title="本站累计跳转">${ICO_ARROW} ${fmtNum(totalClicks)}</span>
      <span class="receipt-metric">${ICO_SPARK} ${item.waveCount}</span>
    `;
    els.receiptBar.classList.remove("hidden");
  }

  function render() {
    els.totalCount.textContent = String(state.items.length);
    renderBrandAvatars();
    renderReceipt();

    const q = state.query.trim().toLowerCase();
    const list = state.items.filter((i) => {
      if (!q) return true;
      return `${i.handle} ${i.displayName} ${i.bio} ${i.tweetText} ${i.summary}`.toLowerCase().includes(q);
    });

    if (list.length === 0) {
      els.tweetList.innerHTML = "";
      els.memberGrid.innerHTML = "";
      els.wallDivider.classList.add("hidden");
      els.emptyState.classList.remove("hidden");
      return;
    }
    els.emptyState.classList.add("hidden");

    const me = loadProfile();
    const myHandleLower = (me.handle || "").toLowerCase();

    const tweets = list.filter((i) => i.isTweet);
    const members = list.filter((i) => !i.isTweet);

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
                <button type="button" class="sym-btn icon-only js-copy-u" data-handle="${esc(item.handle)}" aria-label="Copy link" title="/u/${esc(item.handle)}">${ICO_LINK}</button>
              </div>
              ${stackHtml}
            </div>
          </div>
        </li>
      `;
    }).join("");

    if (tweets.length > 0 && members.length > 0) {
      els.wallDivider.classList.remove("hidden");
    } else {
      els.wallDivider.classList.add("hidden");
    }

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
            <button type="button" class="sym-btn icon-only js-copy-u" data-handle="${esc(item.handle)}" aria-label="Copy link" title="/u/${esc(item.handle)}">${ICO_LINK}</button>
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

  function revealComposerExtra() {
    if (els.composerExtra) els.composerExtra.classList.remove("hidden");
    if (els.submitForm) els.submitForm.classList.add("has-extra");
  }

  function hideComposerExtra() {
    if (els.composerExtra) els.composerExtra.classList.add("hidden");
    if (els.submitForm) els.submitForm.classList.remove("has-extra");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    els.submitError.classList.add("hidden");
    const xUrl = els.fXUrl.value.trim();
    const summary = els.fSummary ? els.fSummary.value.trim() : "";
    const website = els.fWebsite ? els.fWebsite.value.trim() : "";

    if (!xUrl && !summary) {
      els.fXUrl.focus();
      els.submitError.textContent = "请粘贴 X 推文链接或 @handle";
      return els.submitError.classList.remove("hidden");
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
        els.submitError.textContent = data.error || "提交失败，请检查链接";
        return els.submitError.classList.remove("hidden");
      }
      saveProfile({ handle: data.handle });
      state.highlightHandle = data.handle;
      state.query = "";
      els.searchInput.value = "";
      els.fXUrl.value = "";
      if (els.fSummary) els.fSummary.value = "";
      hideComposerExtra();

      await fetchData();

      const shareUrl = buildShareUrl(data.handle, els.shareTagInput ? els.shareTagInput.value : "");
      els.shareReadyBox.dataset.handle = data.handle;
      els.shareReadyHandle.textContent = `@${data.handle} ↑`;
      els.previewShareReadyLink.textContent = shareUrl;
      els.previewShareReadyLink.href = shareUrl;
      els.shareReadyBox.classList.remove("hidden");
      els.shareReadyBox.classList.remove("pop");
      void els.shareReadyBox.offsetWidth;
      els.shareReadyBox.classList.add("pop");
      els.submitForm.classList.remove("is-ready");
      showToast(data.preserved ? (data.message || `@${data.handle} 已在墙上`) : `@${data.handle} 已冒泡 ↑`);
    } catch (_) {
      els.submitError.textContent = "网络失败，请稍后重试";
      els.submitError.classList.remove("hidden");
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

  async function openStatsModal(handle) {
    if (!handle || !els.statsModal) return;
    els.statsModal.dataset.handle = handle;
    els.statsTitle.textContent = `@${handle} · 归因数据`;
    els.tbPrefix.textContent = `/u/${handle}`;
    els.tbTagInput.value = "";
    els.kpiViews.textContent = "...";
    els.kpiClicks.textContent = "...";
    els.statsTagList.innerHTML = "";
    els.statsPostList.innerHTML = "";
    els.statsModal.classList.remove("hidden");

    try {
      const res = await fetch(`/api/stats?handle=${encodeURIComponent(handle)}`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("failed");
      const data = await res.json();
      els.kpiViews.textContent = fmtNum(data.summary.totalViews || 0);
      els.kpiClicks.textContent = fmtNum(data.summary.totalClicks || 0);

      const tags = data.byTag || [];
      els.statsTagList.innerHTML = tags.length > 0
        ? tags.map((t) => `
            <li class="stats-row">
              <span class="stats-row-main"><span class="stats-row-tag">/${esc(t.tag)}</span></span>
              <span class="stats-row-nums">曝光 ${t.views} · 跳转 ${t.clicks}</span>
            </li>
          `).join("")
        : `<li class="stats-empty">暂无来源记录，给上面链接加个自定义 tag 发去群里即可追踪</li>`;

      const posts = data.posts || [];
      els.statsPostList.innerHTML = posts.length > 0
        ? posts.map((p) => `
            <li class="stats-row">
              <span class="stats-row-main" title="${esc(p.tweetText || p.tweetUrl)}">${esc(p.tweetText ? p.tweetText.slice(0, 38) : (p.tweetId ? `status/${p.tweetId}` : "个人主页"))}</span>
              <span class="stats-row-nums">曝光 ${p.views} · 跳转 ${p.clicks}</span>
            </li>
          `).join("")
        : `<li class="stats-empty">暂无发帖记录</li>`;
    } catch (_) {
      els.kpiViews.textContent = "0";
      els.kpiClicks.textContent = "0";
      els.statsTagList.innerHTML = `<li class="stats-empty">暂无数据</li>`;
    }
  }

  function handleListClick(e) {
    const statsBtn = e.target.closest(".js-stats");
    if (statsBtn) return openStatsModal(statsBtn.dataset.handle);

    const waveBtn = e.target.closest(".js-wave");
    if (waveBtn) return handleWave(waveBtn.dataset.id);

    const refreshBtn = e.target.closest(".js-refresh");
    if (refreshBtn) return handleRefresh(refreshBtn.dataset.id, refreshBtn);

    const copyUBtn = e.target.closest(".js-copy-u");
    if (copyUBtn) {
      const h = copyUBtn.dataset.handle;
      const shareUrl = `${window.location.origin}/u/${encodeURIComponent(h)}`;
      return copyWithFallback(shareUrl, `已复制 /u/${h}`, () => {
        const prev = copyUBtn.innerHTML;
        copyUBtn.innerHTML = ICO_CHECK;
        copyUBtn.classList.add("copied");
        setTimeout(() => {
          copyUBtn.innerHTML = prev;
          copyUBtn.classList.remove("copied");
        }, 1400);
      });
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
    els.searchInput.addEventListener("input", () => {
      state.query = els.searchInput.value;
      render();
    });

    els.fXUrl.addEventListener("input", () => {
      const detected = detectXInput(els.fXUrl.value);
      els.submitForm.classList.toggle("is-ready", detected.valid);
      if (detected.valid) els.submitError.classList.add("hidden");
      if (detected.kind === "profile") {
        revealComposerExtra();
      } else {
        hideComposerExtra();
      }
    });
    els.submitForm.addEventListener("submit", handleSubmit);
    if (els.shareTagInput) {
      els.shareTagInput.addEventListener("input", () => {
        const h = els.shareReadyBox.dataset.handle;
        if (!h) return;
        const url = buildShareUrl(h, els.shareTagInput.value);
        els.previewShareReadyLink.textContent = url;
        els.previewShareReadyLink.href = url;
      });
    }
    els.copyShareReadyBtn.addEventListener("click", () => {
      copyWithFallback(els.previewShareReadyLink.href, "已复制分享链接", () => {
        els.copyShareReadyBtn.textContent = "✓ 已复制";
        els.copyShareReadyBtn.classList.remove("pop");
        void els.copyShareReadyBtn.offsetWidth;
        els.copyShareReadyBtn.classList.add("pop");
        setTimeout(() => { els.copyShareReadyBtn.textContent = "复制链接"; }, 1400);
      });
    });

    if (els.receiptBar) {
      els.receiptBar.addEventListener("click", () => {
        const h = els.receiptBar.dataset.handle;
        if (h) openStatsModal(h);
      });
    }
    if (els.statsCloseBtn) {
      els.statsCloseBtn.addEventListener("click", () => els.statsModal.classList.add("hidden"));
    }
    if (els.statsModal) {
      els.statsModal.addEventListener("click", (e) => {
        if (e.target === els.statsModal) els.statsModal.classList.add("hidden");
      });
    }
    if (els.tbCopyBtn) {
      els.tbCopyBtn.addEventListener("click", () => {
        const h = els.statsModal.dataset.handle;
        if (!h) return;
        const url = buildShareUrl(h, els.tbTagInput.value);
        copyWithFallback(url, `已复制 ${url.replace(window.location.origin, "")}`, () => {
          els.tbCopyBtn.textContent = "✓";
          setTimeout(() => { els.tbCopyBtn.textContent = "复制"; }, 1200);
        });
      });
    }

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
  state.wavedSet = new Set(readJson(WAVED_KEY, []));
  bindEvents();
  fetchData();
})();
