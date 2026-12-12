#!/usr/bin/env python3
"""x-builder-wall · 微信群成员增量同步 CLI

功能：
1. 调用 weflow-cli 导出目标微信群消息到临时目录（结束后自动清理，不落盘隐私聊天原文）。
2. 提取群内所有 x.com / twitter.com 链接、无协议 x.com/handle、以及 bit.ly / tinyurl 短链。
3. 通过 HTTP HEAD 解析短链真实目标并按 handle 精确去重。
4. 为缺失短链的新/旧成员自动生成 tinyurl 短链（可选 --no-shorten 跳过）。
5. 非破坏性合并（upsert）到 data/builders.json 与 data/builders.js：
   - 保留已有成员的手工简介、标签与认领状态；
   - 自动补充群内新发现的 /status/<id> 代表作推文、蓝 V 声明与短链；
   - 自动新增群内新冒泡的成员。
6. 输出最新全短链微信接龙文本到 data/solitaire.txt。
"""

import argparse
import json
import re
import shutil
import ssl
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
BUILDERS_JSON = DATA_DIR / "builders.json"
BUILDERS_JS = DATA_DIR / "builders.js"
SOLITAIRE_TXT = DATA_DIR / "solitaire.txt"

ENV_SYNC_FILE = ROOT_DIR / ".env.sync"
DEFAULT_CHATROOM = ""


def load_default_chatroom() -> str:
    if ENV_SYNC_FILE.exists():
        for line in ENV_SYNC_FILE.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line.startswith("CHATROOM_ID="):
                return line.split("=", 1)[1].strip()
    return DEFAULT_CHATROOM
RESERVED_PATHS = {
    "home", "explore", "notifications", "messages", "i", "search",
    "settings", "compose", "intent", "share", "hashtag", "status",
}
SHORT_HOSTS = ("bit.ly", "tinyurl.com", "t.co")

URL_RE = re.compile(r'https?://[^\s\u4e00-\u9fff"<>（）()【】\[\]，,。！？!?\u2005]+', re.IGNORECASE)
BARE_X_RE = re.compile(r'(?<![/\w])(?:x\.com|twitter\.com)/([A-Za-z0-9_]{1,15})(?:/status/(\d+))?', re.IGNORECASE)
X_URL_RE = re.compile(
    r'https?://(?:www\.)?(?:x\.com|twitter\.com)/([A-Za-z0-9_]{1,15})(?:/status/(\d+))?',
    re.IGNORECASE,
)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def make_opener():
    ctx = ssl._create_unverified_context()
    return urllib.request.build_opener(NoRedirect, urllib.request.HTTPSHandler(context=ctx)), ctx


def resolve_short_url(url: str, opener) -> str:
    try:
        req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "Mozilla/5.0"})
        opener.open(req, timeout=8)
        return url
    except urllib.error.HTTPError as e:
        if e.code in (301, 302, 303, 307, 308):
            return e.headers.get("Location", url)
        return url
    except Exception:
        return url


def create_tinyurl(target_url: str, ctx) -> str:
    api = "https://tinyurl.com/api-create.php?url=" + urllib.parse.quote(target_url, safe="")
    try:
        req = urllib.request.Request(api, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=10, context=ctx) as resp:
            short = resp.read().decode("utf-8").strip()
            if short.startswith("http"):
                return short
    except Exception:
        pass
    return target_url


def export_chatroom_json(chatroom_id: str, tmp_dir: Path) -> Path:
    cmd = ["weflow-cli", "export", chatroom_id, "json", "--output", str(tmp_dir)]
    # On Windows, weflow-cli may be a .cmd shim
    use_shell = sys.platform == "win32"
    proc = subprocess.run(cmd, shell=use_shell, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        raise RuntimeError(f"weflow-cli export 失败 (exit={proc.returncode}): {proc.stderr.strip() or proc.stdout.strip()}")

    expected = tmp_dir / f"{chatroom_id}_messages.json"
    if expected.exists():
        return expected
    candidates = list(tmp_dir.glob("*.json"))
    if not candidates:
        raise FileNotFoundError(f"未在 {tmp_dir} 找到导出的 JSON 文件")
    return candidates[0]


def extract_members_from_messages(messages: list, opener) -> OrderedDict:
    messages.sort(key=lambda m: (m.get("createTime", 0), m.get("localId", 0)))

    # Pass 1: collect all short URLs for concurrent resolution
    short_urls_to_resolve = set()
    parsed_msgs = []
    for m in messages:
        content = m.get("parsedContent") or m.get("content") or ""
        if not isinstance(content, str):
            continue
        main_part = content.split("｜ 引：")[0] if "｜ 引：" in content else content
        sender = (m.get("senderDisplay") or m.get("senderUsername") or "").strip()
        urls = [u.rstrip(".,;:!?…") for u in URL_RE.findall(main_part)]
        for u in urls:
            host = urllib.parse.urlparse(u).netloc.lower()
            if any(host == sh or host.endswith("." + sh) for sh in SHORT_HOSTS):
                short_urls_to_resolve.add(u)
        parsed_msgs.append((m.get("createTime", 0), sender, main_part, urls))

    resolved_map = {}
    if short_urls_to_resolve:
        with ThreadPoolExecutor(max_workers=8) as ex:
            for orig, target in zip(
                short_urls_to_resolve,
                ex.map(lambda u: resolve_short_url(u, opener), short_urls_to_resolve),
            ):
                resolved_map[orig] = target

    # Pass 2: assemble unique handles
    members = OrderedDict()

    def upsert(handle: str, sender: str, text: str, ts: int = 0, short_url: str = "", tweet_url: str = ""):
        if not handle or handle.lower() in RESERVED_PATHS:
            return
        key = handle.lower()
        has_blue = ("蓝v" in text.lower()) or ("蓝 v" in text.lower())
        iso_ts = datetime.fromtimestamp(ts, tz=timezone.utc).isoformat(timespec="seconds") if ts else ""
        if key not in members:
            members[key] = {
                "handle": handle,
                "wechatName": sender or handle,
                "shortUrl": short_url,
                "tweetUrl": tweet_url,
                "blueV": has_blue,
                "lastActiveAt": iso_ts,
                "latestText": text.replace("\n", " ").strip()[:160],
            }
        else:
            rec = members[key]
            if sender and (not rec["wechatName"] or rec["wechatName"] == rec["handle"]):
                rec["wechatName"] = sender
            if short_url and not rec["shortUrl"]:
                rec["shortUrl"] = short_url
            if tweet_url:
                rec["tweetUrl"] = tweet_url
            if has_blue:
                rec["blueV"] = True
            if iso_ts and iso_ts > rec.get("lastActiveAt", ""):
                rec["lastActiveAt"] = iso_ts

    for ts, sender, text, urls in parsed_msgs:
        for u in urls:
            target = resolved_map.get(u, u)
            m_x = X_URL_RE.match(target)
            if m_x:
                handle = m_x.group(1)
                status_id = m_x.group(2)
                short_u = u if u in resolved_map else ""
                tweet_u = f"https://x.com/{handle}/status/{status_id}" if status_id else ""
                upsert(handle, sender, text, ts=ts, short_url=short_u, tweet_url=tweet_u)

        # Also catch bare x.com/<handle> without http scheme
        if not urls:
            for m_bare in BARE_X_RE.finditer(text):
                handle = m_bare.group(1)
                status_id = m_bare.group(2)
                tweet_u = f"https://x.com/{handle}/status/{status_id}" if status_id else ""
                upsert(handle, sender, text, ts=ts, tweet_url=tweet_u)

    return members


def merge_builders(existing_data: dict, extracted: OrderedDict, no_shorten: bool, ctx) -> tuple[dict, dict]:
    builders = existing_data.get("builders", [])
    by_key = OrderedDict((b["handle"].lower(), b) for b in builders)

    added = []
    updated = []
    need_shorten = []

    for key, rec in extracted.items():
        if key in by_key:
            b = by_key[key]
            changed = False
            if rec["shortUrl"] and (not b.get("shortUrl") or "x.com" in b.get("shortUrl", "")):
                b["shortUrl"] = rec["shortUrl"]
                changed = True
            if rec["tweetUrl"] and b.get("featuredTweet", {}).get("url") != rec["tweetUrl"]:
                b.setdefault("featuredTweet", {})["url"] = rec["tweetUrl"]
                changed = True
            if rec["blueV"] and not b.get("blueV"):
                b["blueV"] = True
                changed = True
            if rec.get("lastActiveAt") and rec["lastActiveAt"] > b.get("lastActiveAt", ""):
                b["lastActiveAt"] = rec["lastActiveAt"]
                changed = True
            if changed:
                updated.append(b["handle"])
        else:
            new_b = {
                "id": key,
                "handle": rec["handle"],
                "displayName": rec["wechatName"] or rec["handle"],
                "wechatName": rec["wechatName"] or rec["handle"],
                "claimed": False,
                "blueV": rec["blueV"],
                "lastActiveAt": rec.get("lastActiveAt", ""),
                "tags": ["出海增长"],
                "bio": "群聊自动同步成员（待本人通过方案 A 认领补充简介）。",
                "xUrl": f"https://x.com/{rec['handle']}",
                "shortUrl": rec["shortUrl"] or "",
                "featuredTweet": {
                    "url": rec["tweetUrl"] or f"https://x.com/{rec['handle']}",
                    "summary": "待认领：提交本周 1 条原创代表作推文即可点亮黑马榜。",
                    "ask": "欢迎访问主页交流。"
                },
                "demoMetrics": {
                    "followers": 0,
                    "weeklyGrowthPct": 0.0,
                    "engagementRatePct": 0.0,
                    "streakWeeks": 0,
                    "replies": 0,
                    "bookmarks": 0
                }
            }
            by_key[key] = new_b
            added.append(rec["handle"])

    if not no_shorten:
        for b in by_key.values():
            if not b.get("shortUrl") or "x.com/" in b.get("shortUrl", ""):
                need_shorten.append(b)
        if need_shorten:
            with ThreadPoolExecutor(max_workers=5) as ex:
                shorts = list(ex.map(lambda b: create_tinyurl(b["xUrl"], ctx), need_shorten))
            for b, s in zip(need_shorten, shorts):
                b["shortUrl"] = s

    now_iso = datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")
    meta = existing_data.get("meta", {})
    meta["lastSyncedAt"] = now_iso
    meta["totalMembers"] = len(by_key)

    return {"meta": meta, "builders": list(by_key.values())}, {
        "added": added,
        "updated": updated,
        "shortened": len(need_shorten),
        "total": len(by_key),
    }


def write_outputs(data: dict) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    raw = json.dumps(data, ensure_ascii=False, indent=2)
    BUILDERS_JSON.write_text(raw + "\n", encoding="utf-8")
    BUILDERS_JS.write_text("window.BUILDER_WALL_DATA = " + raw + ";\n", encoding="utf-8")

    lines = [
        "#接龙",
        "出海 Builder 公开墙 · 互关与交流接龙（全短链版，建议分批交流）",
        "",
    ]
    for idx, b in enumerate(data["builders"], 1):
        link = b.get("shortUrl") or b["xUrl"]
        lines.append(f"{idx}. @{b['handle']} {link}")
    SOLITAIRE_TXT.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    default_room = load_default_chatroom()
    parser = argparse.ArgumentParser(description="从微信群增量同步出海 Builder 墙数据")
    parser.add_argument("--chatroom", default=default_room, help="微信群 wxid（也可在本地 .env.sync 中配置 CHATROOM_ID=...）")
    parser.add_argument("--input-json", help="可选：直接指定已导出的群聊 JSON 文件路径，跳过 weflow-cli 导出")
    parser.add_argument("--no-shorten", action="store_true", help="跳过为新成员自动生成 tinyurl 短链")
    parser.add_argument("--dry-run", action="store_true", help="仅打印同步差异，不写回 data/ 文件")
    args = parser.parse_args()

    existing_data = {"meta": {}, "builders": []}
    if BUILDERS_JSON.exists():
        existing_data = json.loads(BUILDERS_JSON.read_text(encoding="utf-8"))

    opener, ctx = make_opener()
    tmp_dir = None
    try:
        if args.input_json:
            json_path = Path(args.input_json)
        else:
            if not args.chatroom:
                raise RuntimeError("未指定微信群 ID，请传 --chatroom <wxid> 或在本地 .env.sync 中设置 CHATROOM_ID=...")
            tmp_dir = Path(tempfile.mkdtemp(prefix="xwall_sync_"))
            print(f"[sync] 正在通过 weflow-cli 导出群聊 {args.chatroom} ...")
            json_path = export_chatroom_json(args.chatroom, tmp_dir)

        messages = json.loads(json_path.read_text(encoding="utf-8"))
        print(f"[sync] 已读取 {len(messages)} 条群消息，正在提取与还原短链...")
        extracted = extract_members_from_messages(messages, opener)
        print(f"[sync] 群内共识别出 {len(extracted)} 个独立 X Handle")

        merged, report = merge_builders(existing_data, extracted, args.no_shorten, ctx)

        print(
            f"[sync] 同步摘要：总计 {report['total']} 人 | "
            f"新增 {len(report['added'])} 人 | 更新 {len(report['updated'])} 人 | "
            f"补齐短链 {report['shortened']} 条"
        )
        if report["added"]:
            print("  + 新增：", ", ".join("@" + h for h in report["added"]))
        if report["updated"]:
            print("  ~ 更新：", ", ".join("@" + h for h in report["updated"]))

        if args.dry_run:
            print("[sync] --dry-run 模式，未写入文件。")
        else:
            write_outputs(merged)
            print(f"[sync] 已写入 {BUILDERS_JSON.relative_to(ROOT_DIR)}、{BUILDERS_JS.relative_to(ROOT_DIR)} 与 {SOLITAIRE_TXT.relative_to(ROOT_DIR)}")
        return 0
    finally:
        if tmp_dir and tmp_dir.exists():
            shutil.rmtree(tmp_dir, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
