(function () {
  "use strict";

  const STORAGE_KEY = "x_builder_wall_custom_v1";
  const GUARD_LIMIT = 8;

  function formatRelativeTime(iso) {
    if (!iso) return { primary: "已冒泡", secondary: "本周活跃" };
    const ts = Date.parse(iso);
    if (Number.isNaN(ts)) return { primary: "已冒泡", secondary: "本周活跃" };
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return { primary: "刚刚", secondary: "最新冒泡" };
    if (diffSec < 3600) return { primary: `${Math.floor(diffSec / 60)} 分钟前`, secondary: "最新冒泡" };
    if (diffSec < 86400) return { primary: `${Math.floor(diffSec / 3600)} 小时前`, secondary: "今日冒泡" };
    const days = Math.floor(diffSec / 86400);
    if (days <= 7) return { primary: `${days} 天前`, secondary: "本周冒泡" };
    const d = new Date(ts);
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return { primary: `${mm}-${dd}`, secondary: "历史冒泡" };
  }

  const BOARD_META = {
    fresh: {
      desc: "已认领优先，按最近发帖冒泡时间逆序排列，鼓励持续分享进展",
      metricHead: "最近冒泡",
      sort: (a, b) => {
        if (a.claimed !== b.claimed) return a.claimed ? -1 : 1;
        const tsA = Date.parse(a.lastActiveAt || "") || 0;
        const tsB = Date.parse(b.lastActiveAt || "") || 0;
        if (tsB !== tsA) return tsB - tsA;
        return (b.demoMetrics.streakWeeks || 0) - (a.demoMetrics.streakWeeks || 0);
      },
      metric: (b) => formatRelativeTime(b.lastActiveAt)
    },
    streak: {
      desc: "已认领优先，按连续周度输出打卡与代表作互动表现排序",
      metricHead: "输出与互动 · 演示",
      sort: (a, b) => {
        if (a.claimed !== b.claimed) return a.claimed ? -1 : 1;
        if (b.demoMetrics.streakWeeks !== a.demoMetrics.streakWeeks) {
          return b.demoMetrics.streakWeeks - a.demoMetrics.streakWeeks;
        }
        return (b.demoMetrics.replies + b.demoMetrics.bookmarks) - (a.demoMetrics.replies + a.demoMetrics.bookmarks);
      },
      metric: (b) => ({
        primary: `${b.demoMetrics.streakWeeks} 周`,
        secondary: `${b.demoMetrics.replies} 回复 · ${b.demoMetrics.bookmarks} 收藏`
      })
    },
    benchmark: {
      desc: "已认领优先，按蓝 V 认证与公开影响力排序，沉淀出海实战标杆",
      metricHead: "粉丝数 · 演示",
      sort: (a, b) => {
        if (a.claimed !== b.claimed) return a.claimed ? -1 : 1;
        if (a.blueV !== b.blueV) return a.blueV ? -1 : 1;
        return b.demoMetrics.followers - a.demoMetrics.followers;
      },
      metric: (b) => ({
        primary: b.demoMetrics.followers.toLocaleString("en-US"),
        secondary: b.blueV ? "蓝 V" : "成长中"
      })
    }
  };

  const state = {
    builders: [],
    board: "fresh",
    filter: "ALL",
    query: "",
    highlightId: null,
    outboundClicks: 0,
    guardDismissed: false,
    verifyCode: ""
  };

  const els = {
    headerMeta: document.getElementById("headerMeta"),
    list: document.getElementById("builderList"),
    empty: document.getElementById("emptyState"),
    boardDesc: document.getElementById("boardDesc"),
    metricHead: document.getElementById("metricHead"),
    tabs: Array.from(document.querySelectorAll(".tab")),
    tagSelect: document.getElementById("tagSelect"),
    search: document.getElementById("searchInput"),
    resetFilterBtn: document.getElementById("resetFilterBtn"),
    copyDigestBtn: document.getElementById("copyDigestBtn"),
    copyIntroBtn: document.getElementById("copyIntroBtn"),
    guardBanner: document.getElementById("guardBanner"),
    outboundCountText: document.getElementById("outboundCountText"),
    dismissGuardBtn: document.getElementById("dismissGuardBtn"),
    openClaimBtn: document.getElementById("openClaimBtn"),
    closeClaimBtn: document.getElementById("closeClaimBtn"),
    cancelClaimBtn: document.getElementById("cancelClaimBtn"),
    claimModal: document.getElementById("claimModal"),
    claimForm: document.getElementById("claimForm"),
    claimError: document.getElementById("claimError"),
    fHandle: document.getElementById("fHandle"),
    fName: document.getElementById("fName"),
    fTag: document.getElementById("fTag"),
    fBio: document.getElementById("fBio"),
    fTweetUrl: document.getElementById("fTweetUrl"),
    fBlueV: document.getElementById("fBlueV"),
    fVerifyUrl: document.getElementById("fVerifyUrl"),
    verifyCodeDisplay: document.getElementById("verifyCodeDisplay"),
    verifyTextPreview: document.getElementById("verifyTextPreview"),
    copyVerifyTextBtn: document.getElementById("copyVerifyTextBtn"),
    intentTweetLink: document.getElementById("intentTweetLink"),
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
    showToast._t = setTimeout(() => els.toast.classList.add("hidden"), 2400);
  }

  function loadBuilders() {
    const seed = (window.BUILDER_WALL_DATA && window.BUILDER_WALL_DATA.builders) || [];
    let overrides = {};
    try {
      overrides = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch (_) {
      overrides = {};
    }
    const map = new Map();
    seed.forEach((b) => map.set(b.handle.toLowerCase(), b));
    Object.values(overrides).forEach((b) => map.set(b.handle.toLowerCase(), b));
    state.builders = Array.from(map.values());
  }

  function saveCustomBuilder(builder) {
    let overrides = {};
    try {
      overrides = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch (_) {
      overrides = {};
    }
    overrides[builder.handle.toLowerCase()] = builder;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
    loadBuilders();
  }

  function getFiltered() {
    const q = state.query.trim().toLowerCase();
    const list = state.builders.filter((b) => {
      if (state.filter === "CLAIMED" && !b.claimed) return false;
      if (state.filter !== "ALL" && state.filter !== "CLAIMED" && !(b.tags || []).includes(state.filter)) return false;
      if (q) {
        const hay = `${b.handle} ${b.displayName} ${b.bio} ${(b.tags || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    list.sort(BOARD_META[state.board].sort);
    return list;
  }

  function getInitials(name, handle) {
    return (name || handle || "?").replace(/^@/, "").trim().slice(0, 2).toUpperCase();
  }

  function render() {
    const meta = BOARD_META[state.board];
    const claimedCount = state.builders.filter((b) => b.claimed).length;
    els.headerMeta.textContent = `${state.builders.length} 位成员 · ${claimedCount} 已认领`;
    els.boardDesc.textContent = meta.desc;
    els.metricHead.textContent = meta.metricHead;

    const list = getFiltered();
    if (list.length === 0) {
      els.list.innerHTML = "";
      els.empty.classList.remove("hidden");
      return;
    }
    els.empty.classList.add("hidden");

    els.list.innerHTML = list.map((b, idx) => {
      const rank = idx + 1;
      const rankStr = String(rank).padStart(2, "0");
      const m = b.claimed
        ? meta.metric(b)
        : { primary: "—", secondary: "待认领" };
      const hasTweet = b.featuredTweet && b.featuredTweet.url && b.featuredTweet.url.includes("/status/");
      const primaryUrl = hasTweet ? b.featuredTweet.url : b.xUrl;
      const primaryLabel = hasTweet ? "看推文 ↗" : "主页 ↗";
      const mainTag = (b.tags && b.tags[0]) || "";
      const subText = (hasTweet && b.featuredTweet.summary) ? b.featuredTweet.summary : b.bio.replace(/（待本人认领补充简介）/g, "");
      const blueDot = b.blueV ? `<span class="verified-dot" title="蓝 V">✓</span>` : "";
      const claimBtn = b.claimed
        ? `<button type="button" class="claim-mini js-say-hi" data-handle="${esc(b.handle)}" data-name="${esc(b.displayName)}" title="复制给对方的礼貌自我介绍文案">打招呼</button>`
        : `<button type="button" class="claim-mini js-claim-seed" data-handle="${esc(b.handle)}">认领</button>`;
      const hl = state.highlightId === b.handle.toLowerCase() ? "highlight" : "";

      return `
        <li class="builder-row ${hl}">
          <span class="row-rank ${rank <= 3 ? "top3" : ""}">${rankStr}</span>
          <div class="row-avatar ${b.claimed ? "claimed" : ""}">${esc(getInitials(b.displayName, b.handle))}</div>
          <div class="row-main">
            <div class="row-title-line">
              <a class="row-name js-outbound" href="${esc(b.xUrl)}" target="_blank" rel="noopener noreferrer">${esc(b.displayName)}</a>
              ${blueDot}
              <span class="row-handle">@${esc(b.handle)}</span>
              ${mainTag ? `<span class="row-tag">${esc(mainTag)}</span>` : ""}
            </div>
            <div class="row-sub">
              <a class="js-outbound" href="${esc(primaryUrl)}" target="_blank" rel="noopener noreferrer">${esc(subText)}</a>
            </div>
          </div>
          <div class="row-metric">
            <span class="metric-primary">${esc(m.primary)}</span>
            <span class="metric-secondary">${esc(m.secondary)}</span>
          </div>
          <div class="row-action">
            ${claimBtn}
            <a class="action-link ${hasTweet ? "is-tweet" : ""} js-outbound" href="${esc(primaryUrl)}" target="_blank" rel="noopener noreferrer">${primaryLabel}</a>
          </div>
        </li>
      `;
    }).join("");
  }

  function generateVerifyCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "XWALL-";
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  function updateVerifyPreview() {
    const handle = els.fHandle.value.trim().replace(/^@/, "") || "你的Handle";
    const bio = els.fBio.value.trim() || "构建出海产品与内容";
    const text = `认领「出海 Builder 墙」名片 @${handle}\n方向：${bio}\n校验码：${state.verifyCode}\n#出海墙 #BuildInPublic`;
    els.verifyCodeDisplay.textContent = state.verifyCode;
    els.verifyTextPreview.textContent = text;
    els.intentTweetLink.href = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`;
  }

  function openClaimModal(prefillHandle) {
    state.verifyCode = generateVerifyCode();
    els.claimForm.reset();
    els.claimError.classList.add("hidden");
    if (prefillHandle) {
      const existing = state.builders.find((b) => b.handle.toLowerCase() === prefillHandle.toLowerCase());
      if (existing) {
        els.fHandle.value = existing.handle;
        els.fName.value = existing.displayName;
        els.fBio.value = existing.bio.replace(/（待本人认领补充简介）/g, "");
        els.fTag.value = (existing.tags && existing.tags[0]) || "AI 工具";
        els.fBlueV.checked = Boolean(existing.blueV);
        if (existing.featuredTweet && existing.featuredTweet.url.includes("/status/")) {
          els.fTweetUrl.value = existing.featuredTweet.url;
        }
      }
    }
    updateVerifyPreview();
    els.claimModal.classList.remove("hidden");
    els.fHandle.focus();
  }

  function closeClaimModal() {
    els.claimModal.classList.add("hidden");
  }

  function handleClaimSubmit(e) {
    e.preventDefault();
    els.claimError.classList.add("hidden");

    const handle = els.fHandle.value.trim().replace(/^@/, "");
    const displayName = els.fName.value.trim();
    const tag = els.fTag.value;
    const bio = els.fBio.value.trim();
    const tweetUrl = els.fTweetUrl.value.trim();
    const verifyUrl = els.fVerifyUrl.value.trim();
    const blueV = els.fBlueV.checked;

    const tweetRe = /^https?:\/\/(www\.)?(x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}\/status\/\d+/i;
    if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) {
      els.claimError.textContent = "X Handle 格式不正确（1–15 位字母、数字或下划线）。";
      return els.claimError.classList.remove("hidden");
    }
    if (!tweetRe.test(tweetUrl) || !tweetRe.test(verifyUrl)) {
      els.claimError.textContent = "推文链接格式无效，需要具体的 /status/<id> 推文链接。";
      return els.claimError.classList.remove("hidden");
    }
    if (!verifyUrl.toLowerCase().includes(`/${handle.toLowerCase()}/status/`)) {
      els.claimError.textContent = `认领推文必须由 @${handle} 本人发出。`;
      return els.claimError.classList.remove("hidden");
    }

    const existing = state.builders.find((b) => b.handle.toLowerCase() === handle.toLowerCase());
    const builder = {
      id: handle.toLowerCase(),
      handle,
      displayName,
      wechatName: existing ? existing.wechatName : displayName,
      claimed: true,
      blueV,
      tags: [tag],
      bio,
      xUrl: `https://x.com/${handle}`,
      shortUrl: existing ? existing.shortUrl : `https://x.com/${handle}`,
      verifyTweetUrl: verifyUrl,
      verifyCode: state.verifyCode,
      lastActiveAt: new Date().toISOString(),
      featuredTweet: {
        url: tweetUrl,
        summary: bio,
        ask: "欢迎评论区交流"
      },
      demoMetrics: existing ? {
        ...existing.demoMetrics,
        streakWeeks: Math.max(1, (existing.demoMetrics.streakWeeks || 0) + 1)
      } : {
        followers: 100,
        weeklyGrowthPct: 25.0,
        engagementRatePct: 18.0,
        streakWeeks: 1,
        replies: 10,
        bookmarks: 15
      }
    };

    saveCustomBuilder(builder);
    state.highlightId = handle.toLowerCase();
    state.board = "fresh";
    state.filter = "ALL";
    state.query = "";
    els.tagSelect.value = "ALL";
    els.search.value = "";
    els.tabs.forEach((t) => {
      const active = t.dataset.board === "fresh";
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", String(active));
    });
    closeClaimModal();
    render();
    showToast(`@${handle} 已冒泡认领，已排到最新冒泡第 1 位`);
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast(okMsg))
        .catch(() => showToast("复制失败，请检查剪贴板权限"));
    }
  }

  function buildIntroText(targetHandle) {
    const greet = targetHandle ? `Hi @${targetHandle}，` : "Hi，";
    return `${greet}在「出海 Builder 墙」看到你的分享！我目前也在做 [你的方向/项目]，刚礼貌关注了你，很高兴认识同赛道的朋友，后面多交流。`;
  }

  function copyDigest() {
    const list = getFiltered();
    const lines = ["#接龙", "出海 Builder 墙 · 短链目录（建议分批交流）", ""];
    list.forEach((b, i) => {
      const link = b.shortUrl || b.xUrl;
      lines.push(`${i + 1}. @${b.handle} ${link}`);
    });
    copyText(lines.join("\n"), `已复制 ${list.length} 条短链接龙`);
  }

  function bindEvents() {
    els.tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        state.board = tab.dataset.board;
        els.tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", String(active));
        });
        render();
      });
    });

    els.tagSelect.addEventListener("change", () => {
      state.filter = els.tagSelect.value;
      render();
    });

    els.search.addEventListener("input", () => {
      state.query = els.search.value;
      render();
    });

    els.resetFilterBtn.addEventListener("click", () => {
      state.filter = "ALL";
      state.query = "";
      els.tagSelect.value = "ALL";
      els.search.value = "";
      render();
    });

    els.copyDigestBtn.addEventListener("click", copyDigest);
    els.copyIntroBtn.addEventListener("click", () => {
      copyText(buildIntroText(""), "已复制礼貌自我介绍模板，发私信或推文下留言即可");
    });
    els.openClaimBtn.addEventListener("click", () => openClaimModal(null));
    els.closeClaimBtn.addEventListener("click", closeClaimModal);
    els.cancelClaimBtn.addEventListener("click", closeClaimModal);
    els.claimModal.addEventListener("click", (e) => {
      if (e.target === els.claimModal) closeClaimModal();
    });

    els.fHandle.addEventListener("input", updateVerifyPreview);
    els.fBio.addEventListener("input", updateVerifyPreview);
    els.copyVerifyTextBtn.addEventListener("click", () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(els.verifyTextPreview.textContent).then(() => showToast("已复制认领文案"));
      }
    });
    els.claimForm.addEventListener("submit", handleClaimSubmit);

    els.list.addEventListener("click", (e) => {
      const claimBtn = e.target.closest(".js-claim-seed");
      if (claimBtn) return openClaimModal(claimBtn.dataset.handle);
      const hiBtn = e.target.closest(".js-say-hi");
      if (hiBtn) {
        const h = hiBtn.dataset.handle;
        return copyText(buildIntroText(h), `已复制给 @${h} 的打招呼文案，去主页发私信或推文下留言即可`);
      }
      if (e.target.closest(".js-outbound")) {
        state.outboundClicks += 1;
        if (state.outboundClicks >= GUARD_LIMIT && !state.guardDismissed) {
          els.outboundCountText.textContent = String(state.outboundClicks);
          els.guardBanner.classList.remove("hidden");
        }
      }
    });

    els.dismissGuardBtn.addEventListener("click", () => {
      state.guardDismissed = true;
      els.guardBanner.classList.add("hidden");
    });
  }

  loadBuilders();
  bindEvents();
  render();
})();
