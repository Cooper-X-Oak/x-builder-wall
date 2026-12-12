#!/usr/bin/env python3
"""x-builder-wall · 微信群 + GitHub Issue 公开 Ship 同步 CLI

功能：
1. 从微信群（weflow-cli）增量同步新冒泡的 X Handle 到 data/builders.json 的 directory。
2. 从 GitHub 公开仓库的 `ship` label Issues 拉取成员主动提交的本周 Ship，写入 ships 列表。
3. 同步更新 data/builders.js（file:// 直开兼容）与 data/weekly_digest.txt（单链安全微信群报）。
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
DIGEST_TXT = DATA_DIR / "weekly_digest.txt"
ENV_SYNC_FILE = ROOT_DIR / ".env.sync"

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


def load_default_chatroom() -> str:
    if ENV_SYNC_FILE.exists():
        for line in ENV_SYNC_FILE.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line.startswith("CHATROOM_ID="):
                return line.split("=", 1)[1].strip()
    return ""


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


def export_chatroom_json(chatroom_id: str, tmp_dir: Path) -> Path:
    cmd = ["weflow-cli", "export", chatroom_id, "json", "--output", str(tmp_dir)]
    proc = subprocess.run(cmd, shell=(sys.platform == "win32"), capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        raise RuntimeError(f"weflow-cli export 失败: {proc.stderr.strip() or proc.stdout.strip()}")
    expected = tmp_dir / f"{chatroom_id}_messages.json"
    if expected.exists():
        return expected
    candidates = list(tmp_dir.glob("*.json"))
    if not candidates:
        raise FileNotFoundError(f"未在 {tmp_dir} 找到导出的 JSON")
    return candidates[0]


def fetch_github_ship_issues(repo: str) -> list[dict]:
    cmd = ["gh", "issue", "list", "--repo", repo, "--label", "ship", "--state", "open", "--limit", "50", "--json", "number,body,createdAt"]
    proc = subprocess.run(cmd, shell=(sys.platform == "win32"), capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        print(f"[sync] 跳过 GitHub Issue 同步：{proc.stderr.strip() or proc.stdout.strip()}")
        return []
    try:
        issues = json.loads(proc.stdout or "[]")
    except Exception:
        return []

    parsed = []
    for issue in issues:
        kv = {}
        for line in (issue.get("body") or "").splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                kv[k.strip()] = v.strip()
        handle = kv.get("handle", "").lstrip("@")
        tweet_url = kv.get("tweetUrl", "")
        if not handle or not kv.get("summary") or not kv.get("ask"):
            continue
        m_tw = X_URL_RE.match(tweet_url)
        tweet_id = m_tw.group(2) if (m_tw and m_tw.group(2)) else ""
        stage = kv.get("stage", "0-500 起步")
        parsed.append({
            "id": f"gh-issue-{issue['number']}",
            "handle": handle,
            "displayName": kv.get("displayName") or handle,
            "stage": stage,
            "blueV": "蓝 V" in stage,
            "tag": kv.get("tag", "独立开发"),
            "askType": kv.get("askType", "求反馈"),
            "ask": kv.get("ask", ""),
            "summary": kv.get("summary", ""),
            "productUrl": kv.get("productUrl", ""),
            "tweetUrl": tweet_url or f"https://x.com/{handle}",
            "tweetId": tweet_id,
            "postedAt": issue.get("createdAt") or datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "pinned": False,
        })
    return parsed


def extract_directory_from_messages(messages: list, opener) -> OrderedDict:
    messages.sort(key=lambda m: (m.get("createTime", 0), m.get("localId", 0)))
    short_urls = set()
    parsed = []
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
                short_urls.add(u)
        parsed.append((sender, main_part, urls))

    resolved = {}
    if short_urls:
        with ThreadPoolExecutor(max_workers=8) as ex:
            for orig, target in zip(short_urls, ex.map(lambda u: resolve_short_url(u, opener), short_urls)):
                resolved[orig] = target

    members = OrderedDict()
    for sender, text, urls in parsed:
        has_blue = ("蓝v" in text.lower()) or ("蓝 v" in text.lower())
        candidates = []
        for u in urls:
            m_x = X_URL_RE.match(resolved.get(u, u))
            if m_x:
                candidates.append((m_x.group(1), u if u in resolved else ""))
        if not urls:
            for m_b in BARE_X_RE.finditer(text):
                candidates.append((m_b.group(1), ""))
        for handle, short_u in candidates:
            if handle.lower() in RESERVED_PATHS:
                continue
            key = handle.lower()
            if key not in members:
                members[key] = {
                    "handle": handle,
                    "displayName": sender or handle,
                    "tag": "出海增长",
                    "stage": "蓝 V 实战" if has_blue else "群友",
                    "blueV": has_blue,
                    "xUrl": f"https://x.com/{handle}",
                    "shortUrl": short_u or f"https://x.com/{handle}",
                }
            else:
                if has_blue:
                    members[key]["blueV"] = True
                    members[key]["stage"] = "蓝 V 实战"
                if short_u and "x.com" in members[key]["shortUrl"]:
                    members[key]["shortUrl"] = short_u
    return members


def write_outputs(data: dict) -> None:
    raw = json.dumps(data, ensure_ascii=False, indent=2)
    BUILDERS_JSON.write_text(raw + "\n", encoding="utf-8")
    BUILDERS_JS.write_text("window.BUILDER_WALL_DATA = " + raw + ";\n", encoding="utf-8")

    meta = data.get("meta", {})
    wall_url = meta.get("wallShortUrl", "https://tinyurl.com/264mjrmn")
    lines = [
        f"【{meta.get('community', '熠辉出海群')} · 本周 Ship 精选报】",
        f"本周共 {len(data.get('ships', []))} 位同学交出新进展（单链不炸群，点底部入口直达原帖互评）：",
        "",
    ]
    for i, s in enumerate(data.get("ships", []), 1):
        lines.append(f"{i}. @{s['handle']}（{s['tag']} · {s['askType']}）")
        lines.append(f"   交付：{s['summary']}")
        lines.append(f"   求评：{s['ask']}")
        lines.append("")
    lines.append(f"👉 进广场互评 / 提交本周 Ship：{wall_url}")
    DIGEST_TXT.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="同步微信群成员索引与 GitHub Issue 公开 Ship")
    parser.add_argument("--chatroom", default=load_default_chatroom(), help="微信群 wxid")
    parser.add_argument("--skip-wechat", action="store_true", help="跳过微信群导出")
    parser.add_argument("--skip-github", action="store_true", help="跳过 GitHub Issue Ship 同步")
    parser.add_argument("--dry-run", action="store_true", help="仅打印差异，不写入")
    args = parser.parse_args()

    data = json.loads(BUILDERS_JSON.read_text(encoding="utf-8"))
    dir_map = OrderedDict((d["handle"].lower(), d) for d in data.get("directory", []))
    ship_map = OrderedDict((s["id"], s) for s in data.get("ships", []))

    added_dir = []
    added_ships = []

    if not args.skip_wechat and args.chatroom:
        opener, _ = make_opener()
        tmp_dir = Path(tempfile.mkdtemp(prefix="xwall_sync_"))
        try:
            json_path = export_chatroom_json(args.chatroom, tmp_dir)
            msgs = json.loads(json_path.read_text(encoding="utf-8"))
            extracted = extract_directory_from_messages(msgs, opener)
            for k, rec in extracted.items():
                if k not in dir_map:
                    dir_map[k] = rec
                    added_dir.append(rec["handle"])
        finally:
            shutil.rmtree(tmp_dir, ignore_errors=True)

    if not args.skip_github:
        repo = data.get("meta", {}).get("repo", "Cooper-X-Oak/x-builder-wall")
        for s in fetch_github_ship_issues(repo):
            if s["id"] not in ship_map:
                ship_map[s["id"]] = s
                added_ships.append(s["handle"])
            if s["handle"].lower() not in dir_map:
                dir_map[s["handle"].lower()] = {
                    "handle": s["handle"],
                    "displayName": s["displayName"],
                    "tag": s["tag"],
                    "stage": s["stage"],
                    "blueV": s["blueV"],
                    "xUrl": f"https://x.com/{s['handle']}",
                    "shortUrl": f"https://x.com/{s['handle']}",
                }

    data["ships"] = list(ship_map.values())
    data["directory"] = list(dir_map.values())
    data.setdefault("meta", {})["lastSyncedAt"] = datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")

    print(f"[sync] Ships: {len(data['ships'])} (+{len(added_ships)}) | Directory: {len(data['directory'])} (+{len(added_dir)})")
    if not args.dry_run:
        write_outputs(data)
        print("[sync] 已写入 data/builders.json、data/builders.js 与 data/weekly_digest.txt")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
