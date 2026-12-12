# x-builder-wall · 实时后端演进架构规格（Stage 2）

> 状态：**Stage 2 开发中（已因“价值归因与反馈回流断层”新证据切为 4B，直接落地 Cloudflare Pages + Functions + D1）**
> 静态过渡地址：https://cooper-x-oak.github.io/x-builder-wall/

---

## 1. 商业止损与启动门槛（Decision 4A）

当前 Stage 1（GitHub Pages 纯静态版 + 本地 `wall-sync.cmd`）已上线。**7 天试跑期内不编写任何后端代码**，仅当满足以下任一指标时启动本文档对应的 Stage 2 开发：
- 7 天内收到 **≥ 5 位群友**主动提交新 Ship（通过 GitHub Issue 或群内投稿）；或
- 群主使用「生成周报」发出第 1 期「本周 Ship 精选报」并决定长期挂群公告。

---

## 2. 已锁定的 4 项工程决策

| 决策项 | 锁定方案 | 工程含义 |
|---|---|---|
| **Q1 · 防垃圾投稿** | **1A · 4 位群口令** | 贴在群公告，通过 `X-Invite-Code` 校验；泄露可由群主一键轮换，挡住 99% 外部营销号 |
| **Q2 · 互评互惠校验** | **2A · 站内 15 字公开短评** | 用户在站内填 ≥15 字真实反馈并署名展示，提交时自动复制到剪贴板并拉起 `x.com/intent/tweet?in_reply_to=...`；靠公开社交声誉防敷衍 |
| **Q3 · 默认排序** | **3A · 置顶 > 最新发布逆序** | 顶部提供单点筛选 `急需首评 (0 评)`；`helpful_count` 用于成员徽章与周五联推致谢，不混入黑盒加权 |
| **Q4 · 启动时机** | **4A · 先测 7 天** | 达标后再安装登录 `wrangler`，约 2 小时完成 Cloudflare Pages + Functions + D1 上线 |

---

## 3. 技术选型与成本边界

- **架构**：Cloudflare Pages（静态前端）+ Pages Functions（Workers API，同域 `/api/*`）+ Cloudflare D1（SQLite）。
- **成本**：\$0/月（免费层 10 万次请求/天、D1 500 万读/天 + 10 万写/天、无 7 天不活跃休眠）。
- **X 数据校验**：仅在提交 Ship 时调用免费公开接口 `https://publish.twitter.com/oembed?url=<tweetUrl>` 验证推文真实存在且归属正确，**零 X 付费 API、零 X OAuth、零自动关注/发帖写操作**。

---

## 4. D1 数据模型（SQLite Schema）

```sql
CREATE TABLE IF NOT EXISTS members (
  handle         TEXT PRIMARY KEY,
  display_name   TEXT NOT NULL,
  stage          TEXT NOT NULL DEFAULT '0-500 起步',
  tag            TEXT NOT NULL DEFAULT '出海增长',
  blue_v         INTEGER NOT NULL DEFAULT 0,
  ship_count     INTEGER NOT NULL DEFAULT 0,
  helpful_count  INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ships (
  id           TEXT PRIMARY KEY,
  handle       TEXT NOT NULL REFERENCES members(handle),
  week         TEXT NOT NULL, -- ISO 周，如 2026-W50
  tweet_url    TEXT NOT NULL,
  tweet_id     TEXT NOT NULL,
  product_url  TEXT DEFAULT '',
  summary      TEXT NOT NULL,
  ask_type     TEXT NOT NULL,
  ask          TEXT NOT NULL,
  reply_count  INTEGER NOT NULL DEFAULT 0,
  click_count  INTEGER NOT NULL DEFAULT 0,
  pinned       INTEGER NOT NULL DEFAULT 0,
  status       TEXT NOT NULL DEFAULT 'active', -- active | hidden
  created_at   TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ships_week_status ON ships(week, status, pinned DESC, created_at DESC);

CREATE TABLE IF NOT EXISTS endorsements (
  id           TEXT PRIMARY KEY,
  ship_id      TEXT NOT NULL REFERENCES ships(id),
  from_handle  TEXT NOT NULL,
  note         TEXT NOT NULL, -- >= 15 字公开反馈
  created_at   TEXT NOT NULL,
  UNIQUE(ship_id, from_handle)
);

CREATE TABLE IF NOT EXISTS click_logs (
  ship_id      TEXT NOT NULL REFERENCES ships(id),
  visitor_hash TEXT NOT NULL, -- SHA256(IP + UA + UTC_DATE)
  target       TEXT NOT NULL, -- reply | product | profile | tweet
  created_at   TEXT NOT NULL,
  PRIMARY KEY (ship_id, visitor_hash, target)
);
```

---

## 5. 最小 API 契约（5 个同域端点）

1. **`GET /api/ships?week=2026-W50&stage=&tag=&need_reply=0|1`**
   - 返回指定周（或 `week=ALL`）的 `status='active'` 记录、关联的公开 `endorsements` 摘要，以及 `members` 累计统计。
2. **`POST /api/ships`**
   - Header：`X-Invite-Code`（与环境变量/D1 配置的 4 位群口令比对）。
   - Body：`{ handle, displayName?, stage, tag, askType, tweetUrl, summary, ask, productUrl? }`。
   - 校验：正则提取 `tweet_id` → 调 `publish.twitter.com/oembed` 确认 200 → 原子写入 `ships` 并递增 `members.ship_count`。
3. **`POST /api/ships/:id/endorse`**
   - Header：`X-Invite-Code`。
   - Body：`{ fromHandle, note }`（校验 `note.length >= 15` 且 `fromHandle !== ship.handle`）。
   - 动作：插入 `endorsements`（触发唯一索引防重复刷分）→ 原子递增 `ships.reply_count` 与 `members.helpful_count`。
4. **`GET /api/digest?week=2026-W50&format=wechat|xthread`**
   - 服务端按周严格切片生成：
     - `wechat`：安全单链微信群报（仅底部 1 条广场短链）；
     - `xthread`：周五蓝 V 联合曝光 Thread（自动致谢本周 `helpful_count` Top 成员）。
5. **`GET /go/:shipId?to=reply|tweet|product|profile`**
   - 过滤爬虫 UA → 计算 `SHA256(IP + UA + UTC_DATE)` 写入 `click_logs`（单日去重）→ 原子递增 `ships.click_count` → 302 跳转目标页。
6. **`POST /api/admin/moderate`**
   - Header：`X-Admin-Token`。
   - Body：`{ action: "pin"|"unpin"|"hide"|"restore", shipId }`。
