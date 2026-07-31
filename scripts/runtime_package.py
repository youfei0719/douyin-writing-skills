"""Shared, standard-library-only validation for immutable runtime packages."""
from __future__ import annotations

import hashlib
import json
import os
import re
import tempfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
from typing import Any


SCHEMA_VERSION = 1
SKILL_NAME = "douyin-writing-skills"
REQUIRED_FILES = {"runtime/SKILL.md", "runtime/references/skills.json"}
ALLOWED_SUFFIXES = {".md", ".json"}
VERSION_PATTERN = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$")


class PackageValidationError(ValueError):
    """Raised when an untrusted package or manifest violates the contract."""


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def validate_version(value: object) -> str:
    if not isinstance(value, str) or not VERSION_PATTERN.fullmatch(value):
        raise PackageValidationError("version 不安全。")
    return value


def validate_relative_path(value: object) -> str:
    if not isinstance(value, str) or not value or "\\" in value:
        raise PackageValidationError("文件路径必须是非空的 POSIX 相对路径。")
    path = PurePosixPath(value)
    if path.is_absolute() or ".." in path.parts or "." in path.parts:
        raise PackageValidationError("文件路径包含越界片段。")
    if path.suffix.lower() not in ALLOWED_SUFFIXES:
        raise PackageValidationError("运行时只允许 .md 和 .json 文件。")
    return path.as_posix()


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def read_utf8(path: Path) -> bytes:
    data = path.read_bytes()
    try:
        data.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise PackageValidationError(f"文件不是 UTF-8：{path.name}") from exc
    return data


def validate_manifest(manifest: object) -> dict[str, Any]:
    if not isinstance(manifest, dict):
        raise PackageValidationError("manifest 必须是 JSON 对象。")
    if manifest.get("schema_version") != SCHEMA_VERSION:
        raise PackageValidationError("不支持的 manifest schema_version。")
    if manifest.get("skill_name") != SKILL_NAME:
        raise PackageValidationError("manifest skill_name 不匹配。")
    if manifest.get("channel") != "stable":
        raise PackageValidationError("manifest 不是 stable 通道。")
    updated_at = manifest.get("updated_at")
    if not isinstance(updated_at, str):
        raise PackageValidationError("manifest updated_at 不正确。")
    try:
        datetime.fromisoformat(updated_at.replace("Z", "+00:00"))
    except ValueError as exc:
        raise PackageValidationError("manifest updated_at 必须是 ISO 8601。") from exc
    version = validate_version(manifest.get("version"))
    if manifest.get("package_path") != f"published/packages/{version}":
        raise PackageValidationError("package_path 不在指定版本目录。")
    if manifest.get("entrypoint") != "runtime/SKILL.md":
        raise PackageValidationError("manifest entrypoint 不正确。")
    files = manifest.get("files")
    if not isinstance(files, list) or not files:
        raise PackageValidationError("manifest files 缺失。")
    normalized: list[dict[str, Any]] = []
    seen: set[str] = set()
    for item in files:
        if not isinstance(item, dict):
            raise PackageValidationError("manifest files 项必须是对象。")
        path = validate_relative_path(item.get("path"))
        sha256 = item.get("sha256")
        size = item.get("size")
        if not isinstance(sha256, str) or not re.fullmatch(r"[0-9a-f]{64}", sha256):
            raise PackageValidationError("manifest 文件 SHA-256 不正确。")
        if not isinstance(size, int) or size < 0:
            raise PackageValidationError("manifest 文件大小不正确。")
        if path in seen:
            raise PackageValidationError("manifest 包含重复文件路径。")
        seen.add(path)
        normalized.append({"path": path, "sha256": sha256, "size": size})
    if [item["path"] for item in normalized] != sorted(seen):
        raise PackageValidationError("manifest files 必须按路径稳定排序。")
    if not REQUIRED_FILES.issubset(seen):
        raise PackageValidationError("manifest 缺少运行时入口或 skills.json。")
    return {**manifest, "version": version, "files": normalized}


def runtime_file_entries(package_dir: Path) -> list[dict[str, Any]]:
    runtime_dir = package_dir / "runtime"
    if not runtime_dir.is_dir() or runtime_dir.is_symlink():
        raise PackageValidationError("运行时目录不存在或不安全。")
    entries: list[dict[str, Any]] = []
    for path in sorted(runtime_dir.rglob("*")):
        if path.is_dir():
            if path.is_symlink():
                raise PackageValidationError("运行时不允许符号链接目录。")
            continue
        if not path.is_file() or path.is_symlink():
            raise PackageValidationError("运行时只允许普通文件。")
        relative = validate_relative_path(path.relative_to(package_dir).as_posix())
        data = read_utf8(path)
        entries.append({"path": relative, "sha256": sha256_bytes(data), "size": len(data)})
    entries.sort(key=lambda item: item["path"])
    if not REQUIRED_FILES.issubset({item["path"] for item in entries}):
        raise PackageValidationError("运行时缺少 SKILL.md 或 skills.json。")
    return entries


def build_manifest(package_dir: Path, version: str) -> dict[str, Any]:
    version = validate_version(version)
    return {
        "schema_version": SCHEMA_VERSION,
        "skill_name": SKILL_NAME,
        "channel": "stable",
        "version": version,
        "updated_at": utc_now(),
        "package_path": f"published/packages/{version}",
        "entrypoint": "runtime/SKILL.md",
        "files": runtime_file_entries(package_dir),
    }


def verify_package_files(package_dir: Path, manifest: object) -> None:
    checked = validate_manifest(manifest)
    if package_dir.is_symlink() or not package_dir.is_dir():
        raise PackageValidationError("版本目录不存在或不安全。")
    actual = runtime_file_entries(package_dir)
    expected = checked["files"]
    if actual != expected:
        raise PackageValidationError("运行时文件列表、大小或哈希与 manifest 不一致。")


def atomic_write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        "w", encoding="utf-8", dir=path.parent, prefix=f".{path.name}.", delete=False
    ) as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
        temporary = Path(handle.name)
    os.replace(temporary, path)


def write_stable_manifest(repo_root: Path, version: str) -> tuple[Path, dict[str, Any]]:
    package_dir = repo_root / "published" / "packages" / validate_version(version)
    manifest = build_manifest(package_dir, version)
    destination = repo_root / "published" / "stable" / "manifest.json"
    if destination.exists():
        try:
            existing = load_json_file(destination)
            comparable_existing = {key: value for key, value in existing.items() if key != "updated_at"}
            comparable_next = {key: value for key, value in manifest.items() if key != "updated_at"}
            if comparable_existing == comparable_next:
                return destination, existing
        except PackageValidationError:
            pass
    atomic_write_json(destination, manifest)
    return destination, manifest


def load_json_file(path: Path) -> dict[str, Any]:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise PackageValidationError("JSON 文件无法读取或格式错误。") from exc
    if not isinstance(value, dict):
        raise PackageValidationError("JSON 根节点必须是对象。")
    return value
