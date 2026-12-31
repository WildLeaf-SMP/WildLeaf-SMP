#!/usr/bin/env python3
"""Publish a small, public feed from one explicitly configured Discord channel."""
import datetime as dt
import json
import os
from pathlib import Path
import re
import sys
from urllib.request import Request, urlopen
from urllib.parse import urlsplit
from urllib.error import HTTPError, URLError

API = "https://discord.com/api/v10"
MAX_IMAGE_BYTES = 4 * 1024 * 1024
# The Discord server previously hosted unrelated projects. Only WildLeaf-era posts are public.
WILDLEAF_START = dt.datetime(2026, 12, 30, 5, 0, tzinfo=dt.timezone.utc)
TOKEN = os.environ.get("DISCORD_BOT_TOKEN", "").strip()
CHANNEL = os.environ.get("DISCORD_CHANNEL_ID", "").strip()
SITE = Path(sys.argv[1] if len(sys.argv) > 1 else "_site")
CDN_HOSTS = {"cdn.discordapp.com", "media.discordapp.net"}
IMAGE_EXTENSIONS = {"image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/gif": ".gif"}

def api_get(path):
    req = Request(API + path, headers={"Authorization": "Bot " + TOKEN, "User-Agent": "WildLeafWebsite/1.0"})
    try:
        with urlopen(req, timeout=20) as response:
            return json.load(response)
    except HTTPError as exc:
        # Do not print request headers or raw responses; the token is private.
        raise RuntimeError(f"Discord API returned HTTP {exc.code}. Check bot token, channel permissions, and channel ID.") from None
    except (URLError, TimeoutError):
        raise RuntimeError("Discord API was temporarily unreachable.") from None

def sanitize(text):
    text = str(text or "").strip()
    if TOKEN:
        text = text.replace(TOKEN, "[redacted]")
    text = re.sub(r"<@!?\d+>", "@member", text)
    text = re.sub(r"<@&\d+>", "@role", text)
    text = re.sub(r"<#\d+>", "#channel", text)
    return text

def pick_title_body(message):
    content = sanitize(message.get("content", ""))
    embeds = message.get("embeds") or []
    embed = next((e for e in embeds if isinstance(e, dict) and (e.get("title") or e.get("description"))), {})
    # First line is the announcement title. Embeds also work for staff-posted announcements.
    first, _, rest = content.partition("\n")
    if not content:
        first = sanitize(embed.get("title"))
        rest = sanitize(embed.get("description"))
    if not first:
        return "", ""
    headline = re.sub(r"^#{1,3}\s+", "", first).strip()
    if len(headline) > 160:
        rest = headline[160:].lstrip() + ("\n" + rest if rest else "")
        headline = headline[:157].rstrip() + "…"
    title = headline or "WildLeaf announcement"
    return title, rest.strip()[:5000]

def get_image(message, message_id):
    for attachment in message.get("attachments") or []:
        media_type = str(attachment.get("content_type", "")).split(";")[0].lower()
        ext = IMAGE_EXTENSIONS.get(media_type)
        source = str(attachment.get("url") or "")
        parts = urlsplit(source)
        if not ext or parts.scheme != "https" or parts.hostname not in CDN_HOSTS:
            continue
        size = attachment.get("size")
        if not isinstance(size, int) or size <= 0 or size > MAX_IMAGE_BYTES:
            continue
        try:
            req = Request(source, headers={"User-Agent": "WildLeafWebsite/1.0"})
            with urlopen(req, timeout=12) as res:
                if urlsplit(res.geturl()).hostname not in CDN_HOSTS:
                    continue
                content = res.read(MAX_IMAGE_BYTES + 1)
            if len(content) > MAX_IMAGE_BYTES or not content:
                continue
            # Reject files whose signatures don't match the allowed formats.
            valid = (ext == ".png" and content.startswith(b"\x89PNG\r\n\x1a\n")) or (ext == ".jpg" and content.startswith(b"\xff\xd8\xff")) or (ext == ".gif" and content.startswith((b"GIF87a", b"GIF89a"))) or (ext == ".webp" and content.startswith(b"RIFF") and content[8:12] == b"WEBP")
            if not valid:
                continue
            asset_dir = SITE / "announcement-assets"
            asset_dir.mkdir(parents=True, exist_ok=True)
            path = asset_dir / f"{message_id}{ext}"
            path.write_bytes(content)
            return f"announcement-assets/{path.name}"
        except (HTTPError, URLError, TimeoutError):
            # Text still publishes when an attachment is unavailable.
            continue
    return ""

def is_wildleaf_announcement(message):
    try:
        published = dt.datetime.fromisoformat(str(message.get("timestamp", "")).replace("Z", "+00:00"))
        return published.tzinfo is not None and published >= WILDLEAF_START
    except (TypeError, ValueError):
        return False

def main():
    if not TOKEN:
        print("No Discord bot secret configured; publishing the website's existing fallback announcements.")
        return
    if not re.fullmatch(r"\d{16,22}", CHANNEL):
        raise RuntimeError("Invalid Discord channel ID.")
    # An announcement channel is a guild text channel (0) or announcement channel (5).
    channel = api_get(f"/channels/{CHANNEL}")
    if str(channel.get("id")) != CHANNEL or channel.get("type") not in (0, 5):
        raise RuntimeError("Expected the configured Discord text or announcement channel.")
    messages = api_get(f"/channels/{CHANNEL}/messages?limit=25")
    if not isinstance(messages, list):
        raise RuntimeError("Unexpected Discord response.")
    # Log only aggregate counts; never print Discord message contents or identities.
    valid_messages = [m for m in messages if isinstance(m, dict)]
    eligible = [m for m in valid_messages if m.get("type") in (0, 19)]
    readable = sum(bool(pick_title_body(m)[0]) for m in eligible)
    print(f"Discord diagnostic: returned={len(messages)}, eligible={len(eligible)}, readable={readable}, channel_has_last_message={bool(channel.get('last_message_id'))}")
    if not messages and channel.get("last_message_id"):
        print("No history returned despite existing messages. Check Read Message History in channel permissions.")
    elif eligible and not readable:
        print("Messages returned without readable text. Check Message Content Intent in the Discord Developer Portal.")
    posts = []
    for message in eligible:
        if not is_wildleaf_announcement(message):
            continue
        message_id = str(message.get("id", ""))
        if not re.fullmatch(r"\d{16,22}", message_id):
            continue
        title, body = pick_title_body(message)
        if not title:
            continue
        # The owners approved public Discord usernames for the byline; omit IDs and other identity metadata.
        author_data = message.get("author") or {}
        username = sanitize(author_data.get("username"))[:80] if isinstance(author_data, dict) else ""
        posts.append({"id": message_id, "title": title, "body": body, "author": username or "WildLeaf team", "publishedAt": message.get("timestamp"), "image": get_image(message, message_id)})
        if len(posts) >= 8:
            break
    data = {"source": "discord", "syncedAt": dt.datetime.now(dt.timezone.utc).isoformat(), "announcements": posts}
    SITE.mkdir(parents=True, exist_ok=True)
    (SITE / "announcements.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Published {len(posts)} announcement(s).")

if __name__ == "__main__":
    try:
        main()
    except RuntimeError as exc:
        print(str(exc), file=sys.stderr)
        raise SystemExit(1) from None
