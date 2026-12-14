# X · Builders (`x-builder-wall`)

**多冒泡，不沉底。**

一个极简、零成本部署在 **Cloudflare Pages + Functions + D1** 上的 X（Twitter）Builder 互助冒泡墙。免登录贴一条推文链接即可顶到最前，自动生成个人分享名片，并实时统计每次真人曝光与跳转归因。

- **在线体验**：https://x-builder-wall.pages.dev

---

## 核心特性

- **零门槛冒泡**：无需注册、无需 X OAuth、无需付费 X API。直接粘贴推文链接、整段分享文案或 `@handle` 即可上墙，自动通过公开接口拉取头像、Bio、推文正文与互动数据。
- **全形态链接容错**：兼容不带 `https://`、`mobile.x.com` / `twitter.com` / `fxtwitter.com` / `vxtwitter.com` / `fixupx.com`、`/i/status/<id>` 反查作者、混排分享文案与微信剪贴板零宽字符。
- **双模式分享与自定义来源归因**：支持自由选择**直达跳转**（`/go/<handle>` 及 `/go/<handle>/<tag>`，302 无广告秒跳 X，适合群接龙）或**名片卡片**（`/u/<handle>` 及 `/u/<handle>/<tag>`，带推文预览与一键复制），并在站内按帖子、按渠道实时查看曝光与真人跳转数。
- **无感防刷与防覆写**：内置蜜罐字段、Bot UA / 跨站拦截、IP 哈希滑窗限流（10 分钟 3 次）、作者归属校验（防冒名顶替）及防纯主页降级覆盖已有推文，并保留 `ADMIN_TOKEN` 审核端点。
- **双主题 + 微信内置浏览器友好**：支持跟随系统 / 深色 / 浅色切换，适配 iOS 微信输入框防缩放与外链一键复制。

---

## 技术栈与架构

- **前端**：原生 HTML / CSS / JS（零构建，位于 `public/`）
- **后端**：Cloudflare Pages Functions（位于 `functions/`）
- **数据库**：Cloudflare D1（SQLite，迁移脚本位于 `migrations/`）
- **成本**：Cloudflare 免费层即可运行（`$0/月`）

```text
public/              静态前端（index.html / styles.css / app.js）
functions/
  api/ships.js       列表流与无口令提交（含智能解析、限流、防覆写）
  api/stats.js       账号累计曝光、跳转与自定义 tag 归因查询
  api/click.js       去重点击上报
  api/ships/[id]/    点赞打招呼（wave）、刷新数据（refresh）、互评（endorse）
  api/admin/         管理员审核（pin / unpin / hide / restore）
  u/[handle]/        个人分享名片页 SSR 与来源归因记录
  go/[handle]/       无广告 302 直达跳转与来源归因记录
  _lib/              链接解析器、公开抓取、直跳与共享视图工具
migrations/          D1 SQLite 数据库迁移（0001 ~ 0008）
```

---

## 自部署指南（Cloudflare Pages + D1）

### 1. 安装依赖并登录 Wrangler

```bash
npm install
npx wrangler login
```

### 2. 创建 D1 数据库并更新配置

```bash
npx wrangler d1 create x-builder-wall-db
```

将返回的 `database_id` 填入 `wrangler.toml` 中的 `[[d1_databases]]` 配置。

### 3. 本地开发与验证

```bash
npm run db:migrate:local
npm run dev
```

打开 `http://127.0.0.1:8788` 即可本地预览。

### 4. 部署到线上

```bash
npm run db:migrate:remote
npm run deploy
```

如需启用管理员隐藏/置顶接口（`POST /api/admin/moderate`），在 Cloudflare Pages 项目设置中配置环境变量 `ADMIN_TOKEN`。

---

## License

[MIT](./LICENSE)
