# 出海 Builder 墙（`x-builder-wall`）

独立项目，包含「极简原生静态展示页 + 方案 A 公开认领闭环 + 微信群增量同步 CLI」。

## 目录结构

- `index.html` / `styles.css` / `app.js`：极简列表流静态展示页（零构建，直接双击或起静态服务即可预览）
- `scripts/sync_group.py`：微信群增量同步 CLI（自动调 `weflow-cli` 导出、还原 `bit.ly`/`tinyurl` 短链、按 Handle 去重、补齐新成员短链、非破坏性合并写入 `data/`，并清理临时导出文件）
- `wall-sync.cmd`：Windows 快捷命令入口
- `data/builders.json` / `data/builders.js`：结构化成员真源与 `file://` 直开包装
- `data/solitaire.txt`：同步后自动生成的全短链微信接龙文本

## CLI 用法

在项目根目录执行：

```powershell
# 1. 试跑查看差异（不改文件）
.\wall-sync.cmd --dry-run

# 2. 正式增量同步默认群（熠辉的x+tutti互帮群）
.\wall-sync.cmd

# 3. 同步其他微信群
.\wall-sync.cmd --chatroom <群wxid>
```

## 预览方式

- 直接双击 `index.html`；
- 或运行：
  ```powershell
  python -m http.server 8765
  ```
  打开 `http://127.0.0.1:8765/`。

## 定期自动更新

- 可直接在对话中使用 `/schedule`（或 `/automation`）配置定时执行 `D:\Users\cooper\Practice-Project\lab\x-builder-wall\wall-sync.cmd`；
- 也可在 Windows 任务计划程序中按天/按周调用 `wall-sync.cmd`。
