(function () {
  "use strict";

  const REPLIED_KEY = "x_ship_wall_replied_v1";

  const state = {
    meta: {},
    ships: [],
    directory: [],
    view: "ships",
    week: "CURRENT",
    stage: "ALL",
    tag: "ALL",
    query: "",
    hideReplied: false,
    repliedSet: new Set(),
    digestMode: "wechat"
  };

  const els = {
    heroStats: document.getElementById("heroStats"),
    shipCount: document.getElementById("shipCount"),
    dirCount: document.getElementById("dirCount"),
    tabs: Array.from(document.querySelectorAll(".tab")),
    weekSelect: document.getElementById("weekSelect"),
    stageSelect: document.getElementById("stageSelect"),
    tagSelect: document.getElementById("tagSelect"),
    searchInput: document.getElementById("searchInput"),
    shipsView: document.getElementById("shipsView"),
    directoryView: document.getElementById("directoryView"),
    queueProgress: document.getElementById("queueProgress"),
    hideRepliedToggle: document.getElementById("hideRepliedToggle"),
    shipFeed: document.getElementById("shipFeed"),
    dirList: document.getElementById("dirList"),
    emptyState: document.getElementById("emptyState"),
    resetFilterBtn: document.getElementById("resetFilterBtn"),
    // Submit modal
    openSubmitBtn: document.getElementById("openSubmitBtn"),
    closeSubmitBtn: document.getElementById("closeSubmitBtn"),
    submitModal: document.getElementById("submitModal"),
    submitForm: document.getElementById("submitForm"),
    submitError: document.getElementById("submitError"),
    sHandle: document.getElementById("sHandle"),
    sName: document.getElementById("sName"),
    sStage: document.getElementById("sStage"),
    sTag: document.getElementById("sTag"),
    sAskType: document.getElementById("sAskType"),
    sTweetUrl: document.getElementById("sTweetUrl"),
    sSummary: document.getElementById("sSummary"),
    sAsk: document.getElementById("sAsk"),
    sProductUrl: document.getElementById("sProductUrl"),
    copyShipMarkdownBtn: document.getElementById("copyShipMarkdownBtn"),
    // Digest modal
    openDigestBtn: document.getElementById("openDigestBtn"),
    closeDigestBtn: document.getElementById("closeDigestBtn"),
    closeDigestFootBtn: document.getElementById("closeDigestFootBtn"),
    digestModal: document.getElementById("digestModal"),
    digestTabs: Array.from(document.querySelectorAll(".digest-tabs .pill")),
    digestPreview: document.getElementById("digestPreview"),
    copyDigestTextBtn: document.getElementById("copyDigestTextBtn"),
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
    showToast._t = setTimeout(() => els.toast.classList.add("hidden"), 2500);
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast(okMsg))
        .catch(() => showToast("复制失败，请检查剪贴板权限"));
    }
  }

  function cleanInitial(name, handle) {
    const clean = (name || handle || "?").replace(/^@/, "").replace(/[_~』｜|\s]/g, "");
    return (clean.slice(0, 1) || "?").toUpperCase();
  }

  function avatarHtml(handle, name) {
    const initial = esc(cleanInitial(name, handle));
    const url = `https://unavatar.io/x/${encodeURIComponent(handle)}?fallback=false`;
    return `<div class="avatar-img-wrap" data-initial="${initial}"><img src="${url}" alt="@${esc(handle)}" loading="lazy" onerror="this.parentElement.textContent=this.parentElement.dataset.initial" /></div>`;
  }

  function formatRelative(iso) {
    if (!iso) return "本周";
    const ts = Date.parse(iso);
    if (Number.isNaN(ts)) return "本周";
    const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diff < 60) return "刚刚";
    if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
    const days = Math.floor(diff / 86400);
    if (days <= 7) return `${days} 天前`;
    const d = new Date(ts);
    return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function loadData() {
    const raw = window.BUILDER_WALL_DATA || {};
    state.meta = raw.meta || {};
    state.ships = Array.isArray(raw.ships) ? raw.ships.slice() : [];
    state.directory = Array.isArray(raw.directory) ? raw.directory.slice() : [];

    try {
      const saved = JSON.parse(localStorage.getItem(REPLIED_KEY) || "[]");
      state.repliedSet = new Set(Array.isArray(saved) ? saved : []);
    } catch (_) {
      state.repliedSet = new Set();
    }
  }

  function saveReplied() {
    try {
      localStorage.setItem(REPLIED_KEY, JSON.stringify(Array.from(state.repliedSet)));
    } catch (_) {}
  }

  function getActiveWeekShips() {
    const curWeek = state.meta.currentWeek || "2026-W50";
    if (state.week === "ALL") return state.ships.slice();
    return state.ships.filter((s) => (s.week || curWeek) === curWeek);
  }

  function filterShips() {
    const q = state.query.trim().toLowerCase();
    return getActiveWeekShips()
      .filter((s) => {
        if (state.hideReplied && state.repliedSet.has(s.id)) return false;
        if (state.stage !== "ALL" && s.stage !== state.stage) return false;
        if (state.tag !== "ALL" && s.tag !== state.tag) return false;
        if (q) {
          const hay = `${s.handle} ${s.displayName} ${s.summary} ${s.ask} ${s.tag} ${s.askType}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return (Date.parse(b.postedAt || "") || 0) - (Date.parse(a.postedAt || "") || 0);
      });
  }

  function filterDirectory() {
    const q = state.query.trim().toLowerCase();
    return state.directory.filter((d) => {
      if (state.stage !== "ALL" && d.stage !== state.stage) return false;
      if (state.tag !== "ALL" && d.tag !== state.tag) return false;
      if (q) {
        const hay = `${d.handle} ${d.displayName} ${d.tag} ${d.stage}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderHeader() {
    const blueCount = state.directory.filter((d) => d.blueV).length;
    els.heroStats.innerHTML = `
      <span>本周 <strong>${state.ships.length}</strong> 条 Ship</span>
      <span><strong>${state.directory.length}</strong> 位群友（${blueCount} 蓝 V）</span>
    `;
    els.shipCount.textContent = String(state.ships.length);
    els.dirCount.textContent = String(state.directory.length);
  }

  function renderShips() {
    const list = filterShips();
    const repliedTotal = state.ships.filter((s) => state.repliedSet.has(s.id)).length;
    els.queueProgress.textContent = `已评进度 ${repliedTotal} / ${state.ships.length}（本地记录个人已回复项，方便每天 10 分钟高效互评）`;

    if (list.length === 0) {
      els.shipFeed.innerHTML = "";
      els.emptyState.classList.remove("hidden");
      return;
    }
    els.emptyState.classList.add("hidden");

    els.shipFeed.innerHTML = list.map((s) => {
      const replied = state.repliedSet.has(s.id);
      const xHome = `https://x.com/${s.handle}`;
      const hasTweetId = Boolean(s.tweetId);
      const replyUrl = hasTweetId
        ? `https://x.com/intent/tweet?in_reply_to=${encodeURIComponent(s.tweetId)}`
        : (s.tweetUrl || xHome);
      const primaryLabel = hasTweetId ? "去推文回复 ↗" : "去主页互动 ↗";

      const secondaryLinks = [];
      if (hasTweetId) {
        secondaryLinks.push(`<a class="act-btn" href="${esc(s.tweetUrl)}" target="_blank" rel="noopener noreferrer">看原帖 ↗</a>`);
      }
      if (s.productUrl) {
        secondaryLinks.push(`<a class="act-btn" href="${esc(s.productUrl)}" target="_blank" rel="noopener noreferrer">试产品 ↗</a>`);
      }
      secondaryLinks.push(`<a class="act-btn" href="${esc(xHome)}" target="_blank" rel="noopener noreferrer">主页 ↗</a>`);

      return `
        <article class="ship-card ${replied ? "is-replied" : ""}" data-id="${esc(s.id)}">
          <div class="ship-head">
            <div class="author-wrap">
              ${avatarHtml(s.handle, s.displayName)}
              <div class="author-meta">
                <div class="author-line">
                  <a class="author-name" href="${esc(xHome)}" target="_blank" rel="noopener noreferrer">${esc(s.displayName)}</a>
                  ${s.blueV ? `<span class="blue-check" title="X 蓝 V">✓</span>` : ""}
                  <span class="author-handle">@${esc(s.handle)}</span>
                  <span class="meta-pill">${esc(s.stage)}</span>
                  <span class="meta-pill">${esc(s.tag)}</span>
                  ${s.pinned ? `<span class="meta-pill pinned">精选置顶</span>` : ""}
                </div>
              </div>
            </div>
            <span class="ship-time">${esc(formatRelative(s.postedAt))}</span>
          </div>

          <p class="ship-body">${esc(s.summary)}</p>

          ${s.ask ? `<div class="ask-quote"><span class="ask-tag">[${esc(s.askType || "求反馈")}]</span><span>${esc(s.ask)}</span></div>` : ""}

          <div class="ship-foot">
            <div class="foot-links">
              <a class="act-btn primary js-reply-link" data-id="${esc(s.id)}" href="${esc(replyUrl)}" target="_blank" rel="noopener noreferrer">${primaryLabel}</a>
              ${secondaryLinks.join("")}
            </div>
            <button type="button" class="reply-check-btn ${replied ? "checked" : ""} js-toggle-reply" data-id="${esc(s.id)}">
              ${replied ? "✓ 已评" : "标记已评"}
            </button>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderDirectory() {
    const list = filterDirectory();
    if (list.length === 0) {
      els.dirList.innerHTML = "";
      els.emptyState.classList.remove("hidden");
      return;
    }
    els.emptyState.classList.add("hidden");

    els.dirList.innerHTML = list.map((d) => {
      const shipCount = state.ships.filter((s) => s.handle.toLowerCase() === d.handle.toLowerCase()).length;
      return `
        <li class="dir-row">
          ${avatarHtml(d.handle, d.displayName)}
          <div class="dir-main">
            <a class="author-name" href="${esc(d.xUrl)}" target="_blank" rel="noopener noreferrer">${esc(d.displayName)}</a>
            ${d.blueV ? `<span class="blue-check" title="X 蓝 V">✓</span>` : ""}
            <span class="author-handle">@${esc(d.handle)}</span>
            <span class="meta-pill">${esc(d.tag)}</span>
            ${shipCount > 0 ? `<span class="meta-pill pinned">累计 ${shipCount} 次 Ship</span>` : ""}
          </div>
          <a class="act-btn" href="${esc(d.xUrl)}" target="_blank" rel="noopener noreferrer">主页 ↗</a>
        </li>
      `;
    }).join("");
  }

  function render() {
    renderHeader();
    els.shipsView.classList.toggle("hidden", state.view !== "ships");
    els.directoryView.classList.toggle("hidden", state.view !== "directory");
    if (state.view === "ships") renderShips();
    else renderDirectory();
  }

  // Weekly digest generators (scoped strictly to current week)
  function buildWechatDigest() {
    const wallUrl = state.meta.wallShortUrl || "https://tinyurl.com/264mjrmn";
    const curWeek = state.meta.currentWeek || "2026-W50";
    const weekShips = state.ships.filter((s) => (s.week || curWeek) === curWeek);
    const lines = [
      `【${state.meta.community || "熠辉出海群"} · ${curWeek} 本周 Ship 精选报】`,
      `本周共 ${weekShips.length} 位同学交出新进展（单链不炸群，点底部入口直达原帖互评）：`,
      ""
    ];
    weekShips.forEach((s, idx) => {
      const label = s.askType ? `${s.tag} · ${s.askType}` : s.tag;
      lines.push(`${idx + 1}. @${s.handle}（${label}）`);
      lines.push(`   内容：${s.summary}`);
      if (s.ask) lines.push(`   求评：${s.ask}`);
      lines.push("");
    });
    lines.push(`👉 进广场一键直达原帖互评 / 提交你本周的新 Ship：${wallUrl}`);
    return lines.join("\n");
  }

  function buildXThreadDigest() {
    const curWeek = state.meta.currentWeek || "2026-W50";
    const weekShips = state.ships.filter((s) => (s.week || curWeek) === curWeek);
    const blueHosts = weekShips.filter((s) => s.blueV).map((s) => `@${s.handle}`).join(" ");
    const lines = [
      `1/ [${curWeek}] 本周「${state.meta.community || "熠辉出海群"}」共有 ${weekShips.length} 位出海 Builder 交出真实进展（AI 工具 / 独立开发 / 蓝 V 实战），整理成周五联合曝光 Thread 🧵👇`,
      blueHosts ? `本周蓝 V 联推参与：${blueHosts}` : "",
      ""
    ].filter((x, i) => !(i === 1 && x === ""));
    weekShips.forEach((s, idx) => {
      const label = s.askType ? `${s.tag} · ${s.askType}` : s.tag;
      lines.push(`${idx + 2}/ @${s.handle} [${label}]`);
      lines.push(`${s.summary}`);
      if (s.ask) lines.push(`求反馈：${s.ask}`);
      if (s.tweetUrl && s.tweetUrl.includes("/status/")) {
        lines.push(`原帖：${s.tweetUrl}`);
      }
      lines.push("");
    });
    lines.push(`${weekShips.length + 2}/ 完整广场与下周投稿入口：https://cooper-x-oak.github.io/x-builder-wall/`);
    return lines.join("\n");
  }

  function renderDigestModal() {
    els.digestTabs.forEach((b) => b.classList.toggle("active", b.dataset.digest === state.digestMode));
    els.digestPreview.textContent = state.digestMode === "wechat" ? buildWechatDigest() : buildXThreadDigest();
  }

  // Real shared submission (GitHub Issue or standardized group paste)
  function readSubmitPayload() {
    const handle = els.sHandle.value.trim().replace(/^@/, "");
    const name = els.sName.value.trim() || handle;
    const stage = els.sStage.value;
    const tag = els.sTag.value;
    const askType = els.sAskType.value;
    const tweetUrl = els.sTweetUrl.value.trim();
    const summary = els.sSummary.value.trim();
    const ask = els.sAsk.value.trim();
    const productUrl = els.sProductUrl.value.trim();

    if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) {
      return { error: "X Handle 格式不正确（1–15 位字母、数字或下划线）。" };
    }
    if (!/^https?:\/\/(www\.)?(x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}\/status\/\d+/i.test(tweetUrl)) {
      return { error: "请粘贴你本周真实发出的单条推文链接（含 /status/<id>）。" };
    }
    if (!summary || !ask) {
      return { error: "请填写本周交付内容与你想求的具体反馈问题。" };
    }
    return { handle, name, stage, tag, askType, tweetUrl, summary, ask, productUrl };
  }

  function buildIssueMarkdown(p) {
    return [
      `handle: @${p.handle}`,
      `displayName: ${p.name}`,
      `stage: ${p.stage}`,
      `tag: ${p.tag}`,
      `askType: ${p.askType}`,
      `tweetUrl: ${p.tweetUrl}`,
      `productUrl: ${p.productUrl || ""}`,
      `summary: ${p.summary}`,
      `ask: ${p.ask}`
    ].join("\n");
  }

  function handleSubmit(e) {
    e.preventDefault();
    els.submitError.classList.add("hidden");
    const p = readSubmitPayload();
    if (p.error) {
      els.submitError.textContent = p.error;
      return els.submitError.classList.remove("hidden");
    }
    const repo = state.meta.repo || "Cooper-X-Oak/x-builder-wall";
    const title = `[Ship] @${p.handle} - ${p.summary.slice(0, 36)}`;
    const body = buildIssueMarkdown(p);
    const issueUrl = `https://github.com/${repo}/issues/new?labels=ship&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    window.open(issueUrl, "_blank", "noopener,noreferrer");
    els.submitModal.classList.add("hidden");
    showToast("已打开 GitHub 公开投稿页，提交后全员可见");
  }

  function bindEvents() {
    els.tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        state.view = tab.dataset.view;
        els.tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", String(active));
        });
        render();
      });
    });

    els.weekSelect.addEventListener("change", () => {
      state.week = els.weekSelect.value;
      render();
    });
    els.stageSelect.addEventListener("change", () => {
      state.stage = els.stageSelect.value;
      render();
    });
    els.tagSelect.addEventListener("change", () => {
      state.tag = els.tagSelect.value;
      render();
    });
    els.searchInput.addEventListener("input", () => {
      state.query = els.searchInput.value;
      render();
    });
    els.hideRepliedToggle.addEventListener("change", () => {
      state.hideReplied = els.hideRepliedToggle.checked;
      renderShips();
    });
    els.resetFilterBtn.addEventListener("click", () => {
      state.week = "CURRENT";
      state.stage = "ALL";
      state.tag = "ALL";
      state.query = "";
      state.hideReplied = false;
      els.weekSelect.value = "CURRENT";
      els.stageSelect.value = "ALL";
      els.tagSelect.value = "ALL";
      els.searchInput.value = "";
      els.hideRepliedToggle.checked = false;
      render();
    });

    els.shipFeed.addEventListener("click", (e) => {
      const replyLink = e.target.closest(".js-reply-link");
      if (replyLink) {
        const id = replyLink.dataset.id;
        if (!state.repliedSet.has(id)) {
          state.repliedSet.add(id);
          saveReplied();
          renderShips();
          showToast("已打开回复页并自动为你标记「已评」，可随时取消");
        }
        return;
      }
      const toggle = e.target.closest(".js-toggle-reply");
      if (toggle) {
        const id = toggle.dataset.id;
        if (state.repliedSet.has(id)) state.repliedSet.delete(id);
        else state.repliedSet.add(id);
        saveReplied();
        renderShips();
      }
    });

    // Submit modal
    els.openSubmitBtn.addEventListener("click", () => {
      els.submitError.classList.add("hidden");
      els.submitModal.classList.remove("hidden");
      els.sHandle.focus();
    });
    els.closeSubmitBtn.addEventListener("click", () => els.submitModal.classList.add("hidden"));
    els.submitModal.addEventListener("click", (e) => {
      if (e.target === els.submitModal) els.submitModal.classList.add("hidden");
    });
    els.submitForm.addEventListener("submit", handleSubmit);
    els.copyShipMarkdownBtn.addEventListener("click", () => {
      els.submitError.classList.add("hidden");
      const p = readSubmitPayload();
      if (p.error) {
        els.submitError.textContent = p.error;
        return els.submitError.classList.remove("hidden");
      }
      copyText("#Ship投稿\n" + buildIssueMarkdown(p), "已复制标准化投稿文本，直接发进群即可被同步收录");
    });

    // Digest modal
    els.openDigestBtn.addEventListener("click", () => {
      renderDigestModal();
      els.digestModal.classList.remove("hidden");
    });
    els.closeDigestBtn.addEventListener("click", () => els.digestModal.classList.add("hidden"));
    els.closeDigestFootBtn.addEventListener("click", () => els.digestModal.classList.add("hidden"));
    els.digestModal.addEventListener("click", (e) => {
      if (e.target === els.digestModal) els.digestModal.classList.add("hidden");
    });
    els.digestTabs.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.digestMode = btn.dataset.digest;
        renderDigestModal();
      });
    });
    els.copyDigestTextBtn.addEventListener("click", () => {
      copyText(els.digestPreview.textContent, "已复制周报文本");
    });
  }

  loadData();
  bindEvents();
  render();
})();
