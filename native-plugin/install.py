#!/usr/bin/env python3
"""
Zero-injection installer for the Ad Astra // LONE TRAIL native Antigravity UI theme plugin.
Copies ONLY plugin.json, themes/*.json, and assets/*.svg into ~/.gemini/config/plugins/ad-astra-native/.
Never touches app.asar, language_server, or CDP flags.
"""

from __future__ import annotations

import argparse
import json
import shutil
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

SRC_DIR = Path(__file__).resolve().parent
DEFAULT_DEST = Path.home() / ".gemini" / "config" / "plugins" / "ad-astra-native"


def verify_dir(target: Path) -> dict:
    manifest_path = target / "plugin.json"
    if not manifest_path.is_file():
        raise FileNotFoundError(f"Missing {manifest_path}")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    themes_dir = target / "themes"
    theme_files = sorted(themes_dir.glob("*.json"))
    if not theme_files:
        raise RuntimeError(f"No theme JSON files in {themes_dir}")

    checked_themes = []
    checked_assets = set()
    for tf in theme_files:
        if tf.stat().st_size > 64 * 1024:
            raise RuntimeError(f"{tf.name} exceeds 64 KiB limit")
        data = json.loads(tf.read_text(encoding="utf-8"))
        for surf, wp in (data.get("wallpapers") or {}).items():
            src = wp.get("src", "")
            asset = (target / src).resolve()
            if not asset.is_file() or target.resolve() not in asset.parents:
                raise RuntimeError(f"{tf.name} wallpaper '{surf}' invalid path: {src}")
            if asset.suffix.lower() == ".svg":
                raw = asset.read_bytes()
                if len(raw) > 512 * 1024 or b"<!DOCTYPE" in raw:
                    raise RuntimeError(f"Invalid SVG asset: {asset}")
                for bad in (b"@keyframes", b"animation:", b"animation-", b"<animate"):
                    if bad in raw:
                        raise RuntimeError(f"Non-static animation token {bad!r} found in {asset}")
                ET.fromstring(raw.decode("utf-8"))
            checked_assets.add(src)
        checked_themes.append({
            "id": data.get("id", tf.stem),
            "label": data.get("label"),
            "mode": data.get("mode", "dark"),
        })

    return {
        "verified": True,
        "plugin_dir": str(target),
        "name": manifest.get("name"),
        "version": manifest.get("version"),
        "themes": checked_themes,
        "asset_count": len(checked_assets),
        "static_only": True,
        "asar_touched": False,
    }


def install(dest: Path) -> dict:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists():
        shutil.rmtree(dest)
    dest.mkdir(parents=True, exist_ok=True)

    shutil.copy2(SRC_DIR / "plugin.json", dest / "plugin.json")
    shutil.copytree(SRC_DIR / "themes", dest / "themes")
    shutil.copytree(SRC_DIR / "assets", dest / "assets")
    return verify_dir(dest)


def uninstall(dest: Path) -> dict:
    removed = False
    if dest.exists():
        shutil.rmtree(dest)
        removed = True
    return {"uninstalled": True, "removed": removed, "plugin_dir": str(dest)}


def main() -> None:
    parser = argparse.ArgumentParser(description="Install/verify/uninstall Ad Astra native Antigravity theme plugin")
    parser.add_argument("action", choices=("install", "verify", "uninstall"))
    parser.add_argument("--dest", type=Path, default=DEFAULT_DEST)
    args = parser.parse_args()

    if args.action == "install":
        res = install(args.dest)
    elif args.action == "verify":
        res = verify_dir(args.dest)
    else:
        res = uninstall(args.dest)

    print(json.dumps(res, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
