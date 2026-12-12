(function () {
  "use strict";

  const PROFILE_KEY = "x_minimal_me_v1";
  const WAVED_KEY = "x_minimal_waved_v1";
  const isWeChat = /MicroMessenger/i.test(navigator.userAgent || "");

  const ICO_X = `<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`;
  const ICO_ARROW = `<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10"/></svg>`;
  const ICO_TWEET = `<svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M3.5 4.5h13a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1H8l-4 3v-3h-.5a1 1 0 0 1-1-1V5.5a1 1 0 0 1 1-1z"/></svg>`;
  const ICO_HEART = `<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M10 16.5s-6-3.8-6-8.2A3.6 3.6 0 0 1 10 5.6a3.6 3.6 0 0 1 6 2.7c0 4.4-6 8.2-6 8.2z"/></svg>`;
  const ICO_EYE = `<svg viewBox="0 0 20 20" width="13" height="13" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.6" d="M2.2 10s2.8-5 7.8-5 7.8 5 7.8 5-2.8 5-7.8 5-7.8-5-7.8-5z"/><circle cx="10" cy="10" r="2.2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
  const ICO_SPARK = `<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M10 2.2l1.9 5.2 5.2 1.9-5.2 1.9L10 16.4l-1.9-5.2-5.2-1.9 5.2-1.9z"/></svg>`;
  const ICO_REFRESH = `<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="M16.5 10a6.5 6.5 0 1 1-1.9-4.6M16.5 4v3.5H13"/></svg>`;
  const ICO_LINK = `<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" d="M8.5 11.5l3-3M7 13l-1.5 1.5a2.8 2.8 0 0 1-4-4L3 9m10-2l1.5-1.5a2.8 2.8 0 0 1 4 4L17 11"/></svg>`;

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
    searchInput: document.getElementById("searchInput"),
    receiptBar: document.getElementById("receiptBar"),
    cardList: document.getElementById("cardList"),
    emptyState: document.getElementById("emptyState"),
    submitForm: document.getElementById("submitForm"),
    composerExtra: document.getElementById("composerExtra"),
    fXUrl: document.getElementById("fXUrl"),
    fSummary: document.getElementById("fSummary"),
    fInviteCode: document.getElementById("fInviteCode"),
    submitError: document.getElementById("submitError"),
    submitBtn: document.getElementById("submitBtn"),
    shareReadyBox: document.getElementById("shareReadyBox"),
    shareReadyHandle: document.getElementById("shareReadyHandle"),
    copyShareReadyBtn: document.getElementById("copyShareReadyBtn"),
    previewShareReadyLink: document.getElementById("previewShareReadyLink"),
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
      const code = (url.searchParams.get("code") || "").trim();
      if (code) {
        saveProfile({ inviteCode: code });
        url.searchParams.delete("code");
        window.history.replaceState({}, "", url.pathname + url.search + url.hash);
      }
    } catch (_) {}
  }

  function copyWithFallback(text, okMsg) {
    const done = () => { if (okMsg) showToast(okMsg); };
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
    const payload = JSON.stringify({ shipId, target: "go" });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/click", new Blob([payload], { type: "text/plain" }));
    } else {
      fetch("/api/click", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true }).catch(() => {});
    }
  }

  function initialOf(name, handle) {
    const clean = (name || handle || "?").replace(/^@/, "").replace(/[_~』｜|\s]/g, "");
    return esc((clean.slice(0, 1) || "?").toUpperCase());
  }

  function avatarImg(handle, name, directUrl, lazy) {
    const url = directUrl || `https://unavatar.io/x/${encodeURIComponent(handle)}?fallback=false`;
    const lazyAttr = lazy ? ' loading="lazy"' : "";
    return `<img src="${esc(url)}" alt="@${esc(handle)}"${lazyAttr} onerror="this.parentElement.textContent=this.parentElement.dataset.initial" />`;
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
    const me = loadProfile();
    if (!me.handle) return els.receiptBar.classList.add("hidden");
    const idx = state.items.findIndex((i) => i.handle.toLowerCase() === me.handle.toLowerCase());
    if (idx === -1) return els.receiptBar.classList.add("hidden");
    const item = state.items[idx];
    const ini = initialOf(item.displayName, item.handle);
    const deltaPart = item.deltaViews > 0
      ? `<span class="receipt-metric delta-up">+${fmtNum(item.deltaViews)}</span>`
      : "";
    els.receiptBar.innerHTML = `
      <span class="mini-ava" data-initial="${ini}">${avatarImg(item.handle, item.displayName, item.avatarUrl)}</span>
      <span>#${idx + 1}</span>
      <span class="receipt-metric">${ICO_EYE} ${item.clickCount}</span>
      <span class="receipt-metric">${ICO_SPARK} ${item.waveCount}</span>
      ${deltaPart}
    `;
    els.receiptBar.classList.remove("hidden");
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
      els.cardList.innerHTML = "";
      els.emptyState.classList.remove("hidden");
      return;
    }
    els.emptyState.classList.add("hidden");

    const me = loadProfile();
    const myHandleLower = (me.handle || "").toLowerCase();

    els.cardList.innerHTML = list.map((item, idx) => {
      const lazy = idx >= 5;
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
        ? `<div class="waver-stack">${wavers.map((h) => `<span class="waver-ava" title="@${esc(h)}" data-initial="${initialOf(h, h)}">${avatarImg(h, h, "", true)}</span>`).join("")}</div>`
        : "";

      // Visual Loop 1: Rich card for Tweets vs Compact narrow row for bare profiles
      if (item.isTweet) {
        const bodyText = item.tweetText || item.summary;
        const xStats = [];
        if (item.likes > 0) {
          xStats.push(`<span class="sym-stat">${ICO_HEART}<span>${fmtNum(item.likes)}</span>${item.deltaLikes > 0 ? `<span class="delta-up">+${item.deltaLikes}</span>` : ""}</span>`);
        }
        if (item.replies > 0) {
          xStats.push(`<span class="sym-stat">${ICO_TWEET}<span>${fmtNum(item.replies)}</span>${item.deltaReplies > 0 ? `<span class="delta-up">+${item.deltaReplies}</span>` : ""}</span>`);
        }
        if (item.views > 0) {
          xStats.push(`<span class="sym-stat">${ICO_EYE}<span>${fmtNum(item.views)}</span>${item.deltaViews > 0 ? `<span class="delta-up">+${fmtNum(item.deltaViews)}</span>` : ""}</span>`);
        } else if (item.clickCount > 0) {
          xStats.push(`<span class="sym-stat">${ICO_EYE}<span>${item.clickCount}</span></span>`);
        }

        return `
          <li class="feed-item is-tweet ${isHl ? "is-highlight" : ""}">
            <a class="ava-link js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer" data-initial="${ini}">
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
              ${bodyText ? `<p class="item-summary">${esc(bodyText)}</p>` : ""}

              <div class="symbol-bar">
                <div class="symbol-left">
                  <a class="sym-btn go-pill js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer">${ICO_TWEET}${ICO_ARROW}</a>
                  ${waveBtnHtml}
                  ${xStats.join("")}
                  <button type="button" class="sym-btn refresh-btn js-refresh" data-id="${esc(item.id)}" aria-label="Refresh" title="↻">${ICO_REFRESH}</button>
                  <button type="button" class="sym-btn refresh-btn js-copy-u" data-handle="${esc(item.handle)}" aria-label="Copy link" title="/u/${esc(item.handle)}">${ICO_LINK}</button>
                </div>
                ${stackHtml}
              </div>
            </div>
          </li>
        `;
      }

      // Compact bare profile row
      return `
        <li class="feed-item is-profile ${isHl ? "is-highlight" : ""}">
          <div class="profile-left">
            <a class="ava-link js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer" data-initial="${ini}">
              ${avatarImg(item.handle, item.displayName, item.avatarUrl, lazy)}
            </a>
            <div class="item-main">
              <div class="item-who">
                <a class="item-name js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.displayName)}</a>
                <span class="item-handle">@${esc(item.handle)}</span>
                ${energyHtml}
              </div>
              ${item.bio ? `<p class="item-bio" title="${esc(item.bio)}">${esc(item.bio)}</p>` : (item.summary ? `<p class="item-bio">${esc(item.summary)}</p>` : "")}
            </div>
          </div>
          <div class="profile-right">
            ${stackHtml}
            ${waveBtnHtml}
            <button type="button" class="sym-btn refresh-btn js-copy-u" data-handle="${esc(item.handle)}" aria-label="Copy link" title="/u/${esc(item.handle)}">${ICO_LINK}</button>
            <a class="sym-btn go-pill js-go" data-id="${esc(item.id)}" href="${esc(item.xUrl)}" target="_blank" rel="noopener noreferrer">${ICO_X}${ICO_ARROW}</a>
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

  function initComposer() {
    const me = loadProfile();
    if (me.inviteCode) {
      els.fInviteCode.value = me.inviteCode;
    }
  }

  function revealComposerExtra() {
    els.composerExtra.classList.remove("hidden");
    const me = loadProfile();
    if (me.inviteCode && !els.fInviteCode.value) {
      els.fInviteCode.value = me.inviteCode;
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    els.submitError.classList.add("hidden");
    const me = loadProfile();
    const xUrl = els.fXUrl.value.trim();
    const summary = els.fSummary.value.trim();
    const inviteCode = els.fInviteCode.value.trim() || me.inviteCode || "";

    if (!inviteCode) {
      revealComposerExtra();
      els.fInviteCode.focus();
      els.submitError.textContent = "请填写 4 位群口令";
      return els.submitError.classList.remove("hidden");
    }

    els.submitBtn.disabled = true;
    try {
      const res = await fetch("/api/ships", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Invite-Code": inviteCode },
        body: JSON.stringify({ xUrl, summary })
      });
      const data = await res.json();
      if (!res.ok) {
        revealComposerExtra();
        els.submitError.textContent = data.error || "×";
        return els.submitError.classList.remove("hidden");
      }
      saveProfile({ handle: data.handle, inviteCode });
      state.highlightHandle = data.handle;
      state.query = "";
      els.searchInput.value = "";
      els.fXUrl.value = "";
      els.fSummary.value = "";
      els.composerExtra.classList.add("hidden");

      await fetchData();

      const shareUrl = `${window.location.origin}/u/${encodeURIComponent(data.handle)}`;
      els.shareReadyHandle.textContent = `@${data.handle} ↑`;
      els.previewShareReadyLink.textContent = shareUrl;
      els.previewShareReadyLink.href = shareUrl;
      els.shareReadyBox.classList.remove("hidden");
      showToast(`@${data.handle} 已冒泡 ↑`);
    } catch (_) {
      els.submitError.textContent = "网络失败";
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
      if (res.ok) {
        await fetchData();
      }
    } catch (_) {}
    finally {
      btn.classList.remove("spinning");
    }
  }

  function bindEvents() {
    els.searchInput.addEventListener("input", () => {
      state.query = els.searchInput.value;
      render();
    });

    els.fXUrl.addEventListener("focus", () => {
      const me = loadProfile();
      if (!me.inviteCode) revealComposerExtra();
    });
    els.fXUrl.addEventListener("input", () => {
      if (els.fXUrl.value.trim() && !els.fXUrl.value.includes("/status/")) {
        revealComposerExtra();
      }
    });
    els.submitForm.addEventListener("submit", handleSubmit);
    els.copyShareReadyBtn.addEventListener("click", () => {
      copyWithFallback(els.previewShareReadyLink.href, "已复制分享链接");
    });

    els.cardList.addEventListener("click", (e) => {
      const waveBtn = e.target.closest(".js-wave");
      if (waveBtn) return handleWave(waveBtn.dataset.id);

      const refreshBtn = e.target.closest(".js-refresh");
      if (refreshBtn) return handleRefresh(refreshBtn.dataset.id, refreshBtn);

      const copyUBtn = e.target.closest(".js-copy-u");
      if (copyUBtn) {
        const h = copyUBtn.dataset.handle;
        const shareUrl = `${window.location.origin}/u/${encodeURIComponent(h)}`;
        return copyWithFallback(shareUrl, `已复制 /u/${h}`);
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
    });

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

  captureUrlCode();
  initComposer();
  state.wavedSet = new Set(readJson(WAVED_KEY, []));
  bindEvents();
  fetchData();
})();
