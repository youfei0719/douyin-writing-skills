from __future__ import annotations

import contextlib
import http.server
import io
import json
import os
import sys
import tempfile
import threading
import unittest
from pathlib import Path


SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
import load_latest  # noqa: E402
import sync_from_workbench  # noqa: E402
from runtime_package import PackageValidationError, build_manifest, validate_manifest  # noqa: E402
from runtime_package import write_stable_manifest  # noqa: E402


def write_runtime(package_dir: Path, extra: dict[str, str] | None = None) -> None:
    runtime = package_dir / "runtime"
    (runtime / "references" / "skills").mkdir(parents=True, exist_ok=True)
    (runtime / "SKILL.md").write_text("# Runtime\n", encoding="utf-8")
    (runtime / "references" / "skills.json").write_text('{"version":"v-test"}\n', encoding="utf-8")
    (runtime / "references" / "research-playbook.md").write_text("# Research\n", encoding="utf-8")
    for relative, content in (extra or {}).items():
        path = runtime / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")


class LocalServer:
    def __init__(self, root: Path) -> None:
        class Handler(http.server.SimpleHTTPRequestHandler):
            protocol_version = "HTTP/1.0"

            def __init__(self, *args: object, **kwargs: object) -> None:
                super().__init__(*args, directory=root, **kwargs)

            def log_message(self, format: str, *args: object) -> None:
                return

        class Server(http.server.ThreadingHTTPServer):
            daemon_threads = True

        self.server = Server(("127.0.0.1", 0), Handler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)

    def __enter__(self) -> str:
        self.thread.start()
        return f"http://127.0.0.1:{self.server.server_port}/published/stable/manifest.json"

    def __exit__(self, *args: object) -> None:
        self.server.shutdown()
        self.thread.join()
        self.server.server_close()


class RuntimeLoaderTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.remote = self.root / "remote"
        self.package = self.remote / "published" / "packages" / "v-test"
        write_runtime(self.package)
        self.manifest = build_manifest(self.package, "v-test")
        stable = self.remote / "published" / "stable"
        stable.mkdir(parents=True)
        (stable / "manifest.json").write_text(json.dumps(self.manifest), encoding="utf-8")
        self.cache = self.root / "cache"
        self.saved_env = os.environ.copy()
        for key in ("HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy", "ALL_PROXY", "all_proxy"):
            os.environ.pop(key, None)

    def tearDown(self) -> None:
        os.environ.clear()
        os.environ.update(self.saved_env)
        self.temp.cleanup()

    @contextlib.contextmanager
    def remote_loader(self):
        with LocalServer(self.remote) as url:
            os.environ["DOUYIN_WRITING_MANIFEST_URL"] = url
            os.environ["DOUYIN_WRITING_CACHE_DIR"] = str(self.cache)
            yield url

    def test_downloads_and_installs_verified_runtime(self) -> None:
        with self.remote_loader():
            result = load_latest.run()
        self.assertEqual(result["version"], "v-test")
        self.assertTrue(Path(result["runtime_skill_path"]).is_file())
        self.assertTrue((self.cache / "current.json").is_file())

    def test_downloads_non_ascii_runtime_paths(self) -> None:
        write_runtime(self.package, {"references/skills/中文写法.md": "# 方法\n"})
        self.manifest = build_manifest(self.package, "v-test")
        (self.remote / "published" / "stable" / "manifest.json").write_text(
            json.dumps(self.manifest), encoding="utf-8"
        )
        with self.remote_loader():
            result = load_latest.run()
        self.assertTrue(
            (Path(result["runtime_dir"]) / "references" / "skills" / "中文写法.md").is_file()
        )

    def test_loader_cli_emits_exactly_one_json_line(self) -> None:
        stream = io.StringIO()
        with self.remote_loader(), contextlib.redirect_stdout(stream):
            exit_code = load_latest.main()
        lines = stream.getvalue().splitlines()
        self.assertEqual(exit_code, 0)
        self.assertEqual(len(lines), 1)
        self.assertEqual(json.loads(lines[0])["status"], "ok")

    def test_reuses_cache_only_after_online_manifest_confirmation(self) -> None:
        with self.remote_loader():
            first = load_latest.run()
            second = load_latest.run()
        self.assertEqual(first["runtime_dir"], second["runtime_dir"])
        self.assertEqual(json.loads((self.cache / "current.json").read_text())["version"], "v-test")

    def test_network_failure_never_falls_back_to_cache(self) -> None:
        with self.remote_loader():
            load_latest.run()
        os.environ["DOUYIN_WRITING_MANIFEST_URL"] = "http://127.0.0.1:1/published/stable/manifest.json"
        os.environ["DOUYIN_WRITING_CACHE_DIR"] = str(self.cache)
        with self.assertRaises(load_latest.LoadError) as error:
            load_latest.run()
        self.assertEqual(error.exception.code, "NETWORK_ERROR")

    def test_hash_and_size_mismatches_fail(self) -> None:
        for field, value in (("sha256", "0" * 64), ("size", 1)):
            broken = json.loads(json.dumps(self.manifest))
            broken["files"][0][field] = value
            (self.remote / "published" / "stable" / "manifest.json").write_text(json.dumps(broken), encoding="utf-8")
            with self.remote_loader(), self.assertRaises(load_latest.LoadError) as error:
                load_latest.run()
            self.assertIn(error.exception.code, {"HASH_MISMATCH", "SIZE_MISMATCH"})
            (self.remote / "published" / "stable" / "manifest.json").write_text(json.dumps(self.manifest), encoding="utf-8")

    def test_missing_required_files_and_unsafe_paths_are_rejected(self) -> None:
        cases = [
            {"files": [item for item in self.manifest["files"] if item["path"] != "runtime/SKILL.md"]},
            {"files": [item for item in self.manifest["files"] if item["path"] != "runtime/references/skills.json"]},
            {"files": [{**self.manifest["files"][0], "path": "runtime/../SKILL.md"}]},
            {"files": [{**self.manifest["files"][0], "path": "/runtime/SKILL.md"}]},
            {"files": [{**self.manifest["files"][0], "path": "runtime/script.py"}]},
            {"files": [{**self.manifest["files"][0], "path": "runtime\\SKILL.md"}]},
        ]
        for change in cases:
            candidate = {**self.manifest, **change}
            with self.assertRaises(PackageValidationError):
                validate_manifest(candidate)

    def test_failed_download_does_not_replace_current_or_cache(self) -> None:
        with self.remote_loader():
            first = load_latest.run()
        previous = (self.cache / "current.json").read_text(encoding="utf-8")
        next_package = self.remote / "published" / "packages" / "v-next"
        write_runtime(next_package)
        next_manifest = build_manifest(next_package, "v-next")
        (self.remote / "published" / "stable" / "manifest.json").write_text(
            json.dumps(next_manifest), encoding="utf-8"
        )
        target = next_package / "runtime" / "SKILL.md"
        target.unlink()
        with self.remote_loader(), self.assertRaises(load_latest.LoadError):
            load_latest.run()
        self.assertEqual((self.cache / "current.json").read_text(encoding="utf-8"), previous)
        self.assertTrue(Path(first["runtime_skill_path"]).is_file())

    def test_current_json_is_written_only_after_full_validation(self) -> None:
        (self.remote / "published" / "packages" / "v-test" / "runtime" / "SKILL.md").write_text("tampered", encoding="utf-8")
        with self.remote_loader(), self.assertRaises(load_latest.LoadError):
            load_latest.run()
        self.assertFalse((self.cache / "current.json").exists())

    def test_sync_ignores_remote_scripts_and_preserves_root_loader(self) -> None:
        repo = self.root / "repo"
        (repo / "published" / "packages").mkdir(parents=True)
        (repo / "SKILL.md").write_text("fixed loader", encoding="utf-8")
        pack = {
            "version": "v-sync",
            "active_skill_count": 2,
            "files": {
                "SKILL.md": "# Runtime\n",
                "references/skills.json": '{"version":"v-sync"}',
                "references/research-playbook.md": "# Research\n",
                "references/skills/example.md": "# Method\n",
                "scripts/evil.py": "raise SystemExit(1)",
            },
        }
        remote_pack = self.remote / "pack.json"
        remote_pack.write_text(json.dumps(pack), encoding="utf-8")
        with LocalServer(self.remote) as url:
            pack_url = url.replace("published/stable/manifest.json", "pack.json")
            result = sync_from_workbench.publish(pack_url, repo)
        self.assertEqual(result["status"], "ok")
        self.assertEqual((repo / "SKILL.md").read_text(encoding="utf-8"), "fixed loader")
        self.assertFalse((repo / "scripts" / "evil.py").exists())

    def test_immutable_versions_and_manifest_file_list(self) -> None:
        repo = self.root / "repo"
        package = repo / "published" / "packages" / "v-immutable"
        write_runtime(package, {"references/skills/example.md": "# One\n"})
        manifest = build_manifest(package, "v-immutable")
        self.assertEqual(
            [item["path"] for item in manifest["files"]],
            sorted(item["path"] for item in manifest["files"]),
        )
        (package / "runtime" / "references" / "skills" / "example.md").write_text("# Two\n", encoding="utf-8")
        with self.assertRaises(PackageValidationError):
            from runtime_package import verify_package_files
            verify_package_files(package, manifest)

    def test_stable_manifest_is_not_rewritten_for_identical_runtime(self) -> None:
        repo = self.root / "repo"
        package = repo / "published" / "packages" / "v-stable"
        write_runtime(package)
        path, first = write_stable_manifest(repo, "v-stable")
        path, second = write_stable_manifest(repo, "v-stable")
        self.assertEqual(first, second)
        self.assertEqual(json.loads(path.read_text(encoding="utf-8")), first)


if __name__ == "__main__":
    unittest.main()
