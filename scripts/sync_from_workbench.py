#!/usr/bin/env python3
from __future__ import annotations

import json
import shutil
import sys
import tempfile
import urllib.request
from pathlib import Path


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: sync_from_workbench.py <skill-pack-url> [target-skill-dir]", file=sys.stderr)
        return 2
    pack_url = sys.argv[1]
    target_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else Path.cwd()
    with urllib.request.urlopen(pack_url, timeout=45) as response:
        payload = json.load(response)
    files = payload.get("files") or {}
    if "SKILL.md" not in files or "references/skills.json" not in files:
        raise RuntimeError("Invalid Codex Skill pack: missing SKILL.md or references/skills.json")

    tmp_dir = Path(tempfile.mkdtemp(prefix="douyin-writing-skills-"))
    try:
        for relative_path, content in files.items():
            if relative_path.startswith("/") or ".." in Path(relative_path).parts:
                raise RuntimeError(f"Unsafe path in Skill pack: {relative_path}")
            destination = tmp_dir / relative_path
            destination.parent.mkdir(parents=True, exist_ok=True)
            destination.write_text(content, encoding="utf-8")
        target_dir.mkdir(parents=True, exist_ok=True)
        for relative_path in files:
            source = tmp_dir / relative_path
            destination = target_dir / relative_path
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(source), str(destination))
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)

    print(json.dumps({
        "skill_name": payload.get("skill_name"),
        "version": payload.get("version"),
        "target_dir": str(target_dir),
        "active_skill_count": payload.get("active_skill_count"),
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
