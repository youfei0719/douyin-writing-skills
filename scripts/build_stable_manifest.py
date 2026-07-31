#!/usr/bin/env python3
"""Build or verify the stable manifest for one immutable runtime package."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from runtime_package import PackageValidationError, load_json_file, validate_manifest, verify_package_files, write_stable_manifest


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo-root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--version")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    root = args.repo_root.resolve()
    try:
        manifest_path = root / "published" / "stable" / "manifest.json"
        if args.check:
            manifest = validate_manifest(load_json_file(manifest_path))
            verify_package_files(root / manifest["package_path"], manifest)
            print("stable manifest verified")
            return 0
        version = args.version or validate_manifest(load_json_file(manifest_path))["version"]
        destination, _ = write_stable_manifest(root, version)
        print(destination)
        return 0
    except PackageValidationError as exc:
        print(f"manifest validation failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
