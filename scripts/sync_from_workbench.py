#!/usr/bin/env python3
"""Publish a workbench writing payload as one immutable runtime package."""
from __future__ import annotations

import json
import os
import shutil
import sys
import tempfile
import urllib.error
import urllib.request
from pathlib import Path, PurePosixPath
from typing import Any

from runtime_package import (
    PackageValidationError,
    build_manifest,
    validate_relative_path,
    validate_version,
    verify_package_files,
    write_stable_manifest,
)


def output(payload: dict[str, Any], code: int) -> int:
    print(json.dumps(payload, ensure_ascii=False, separators=(",", ":")))
    return code


def fetch_payload(url: str) -> dict[str, Any]:
    request = urllib.request.Request(url, headers={"User-Agent": "douyin-writing-skills-publisher/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except (urllib.error.URLError, OSError, UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise PackageValidationError("无法读取工作台 Skill Pack JSON。") from exc
    if not isinstance(payload, dict) or not isinstance(payload.get("files"), dict):
        raise PackageValidationError("工作台 Skill Pack 缺少 files。")
    return payload


def allowed_runtime_path(value: object) -> str | None:
    if not isinstance(value, str):
        raise PackageValidationError("工作台文件路径无效。")
    if value.startswith("scripts/") or value.endswith((".py", ".sh", ".ps1")):
        return None
    path = validate_relative_path(value)
    if path == "SKILL.md":
        return "runtime/SKILL.md"
    if path in {"references/skills.json", "references/research-playbook.md"}:
        return f"runtime/{path}"
    if path.startswith("references/skills/") and path.endswith(".md"):
        return f"runtime/{path}"
    return None


def package_version(payload: dict[str, Any], files: dict[str, Any]) -> str:
    raw = files.get("references/skills.json")
    if not isinstance(raw, str):
        raise PackageValidationError("工作台 Skill Pack 缺少 references/skills.json。")
    try:
        version = json.loads(raw).get("version")
    except json.JSONDecodeError as exc:
        raise PackageValidationError("skills.json 不是有效 JSON。") from exc
    return validate_version(version or payload.get("version"))


def write_runtime_files(destination: Path, files: dict[str, Any]) -> None:
    accepted = 0
    for raw_path, content in files.items():
        target_path = allowed_runtime_path(raw_path)
        if target_path is None:
            continue
        if not isinstance(content, str):
            raise PackageValidationError(f"工作台文件内容无效：{raw_path}")
        output_path = destination / Path(*PurePosixPath(target_path).parts)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(content, encoding="utf-8")
        accepted += 1
    if accepted == 0:
        raise PackageValidationError("工作台 Skill Pack 不含允许的运行时文件。")
    # build_manifest below validates both required runtime files and every suffix.


def publish(pack_url: str, repo_root: Path) -> dict[str, Any]:
    payload = fetch_payload(pack_url)
    files = payload["files"]
    version = package_version(payload, files)
    packages = repo_root / "published" / "packages"
    packages.parent.mkdir(parents=True, exist_ok=True)
    destination = packages / version
    temporary_root = Path(tempfile.mkdtemp(prefix=".workbench-package-", dir=packages.parent))
    temporary_package = temporary_root / version
    try:
        write_runtime_files(temporary_package, files)
        manifest = build_manifest(temporary_package, version)
        if destination.exists():
            try:
                verify_package_files(destination, manifest)
            except PackageValidationError as exc:
                raise PackageValidationError("该版本目录已存在且内容不同；请使用新版本号。") from exc
        else:
            packages.mkdir(parents=True, exist_ok=True)
            os.replace(temporary_package, destination)
        manifest_path, _ = write_stable_manifest(repo_root, version)
        return {
            "status": "ok",
            "version": version,
            "package_dir": str(destination.resolve()),
            "manifest_path": str(manifest_path.resolve()),
            "active_skill_count": int(payload.get("active_skill_count") or 0),
        }
    finally:
        shutil.rmtree(temporary_root, ignore_errors=True)


def main() -> int:
    if len(sys.argv) < 2:
        return output({"status": "error", "error_code": "USAGE", "message": "用法：sync_from_workbench.py <skill-pack-url>"}, 2)
    try:
        return output(publish(sys.argv[1], Path(__file__).resolve().parents[1]), 0)
    except PackageValidationError as exc:
        return output({"status": "error", "error_code": "PACKAGE_ERROR", "message": str(exc)}, 1)
    except Exception:
        return output({"status": "error", "error_code": "SYNC_ERROR", "message": "工作台写作包发布失败。"}, 1)


if __name__ == "__main__":
    raise SystemExit(main())
