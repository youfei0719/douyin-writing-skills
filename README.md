# Douyin Writing Skills

```text
安装一次固定加载器
→ 每次使用自动检查 GitHub 最新稳定写作包
→ 当前任务直接读取最新版 runtime/SKILL.md
```

这是一个面向 Codex 的抖音写作 Skill。它没有服务器、数据库或 MCP：公开 GitHub 仓库是唯一远程发布来源。

## 使用方式

首次安装后，直接在 Codex 中提出写作请求，例如：

```text
请用 douyin-writing-skills 为这条已核验的品牌热点写一条 45 秒口播。
```

固定加载器会在每一次调用时在线读取 GitHub `stable` 清单，校验版本包全部 Markdown/JSON 文件的路径、大小和 SHA-256，然后让当前任务读取最新版运行时 `SKILL.md`。日常更新写作方法后，用户下一次调用自动生效，不需要手动 `git pull` 或重新安装。

网络异常、清单错误或哈希不匹配时，加载器严格停止，不会把旧缓存冒充成最新版。

## 安装

### macOS / Linux

```bash
git clone https://github.com/youfei0719/douyin-writing-skills.git \
  ~/.agents/skills/douyin-writing-skills
bash ~/.agents/skills/douyin-writing-skills/scripts/install.sh
```

也可以只运行安装脚本；它会在不存在时 clone、存在时仅快进更新固定加载器并验证稳定运行时包。

### Windows PowerShell

```powershell
git clone https://github.com/youfei0719/douyin-writing-skills.git `
  "$HOME\.agents\skills\douyin-writing-skills"
& "$HOME\.agents\skills\douyin-writing-skills\scripts\install.ps1"
```

安装目标统一为 `~/.agents/skills/douyin-writing-skills`。仓库须保持公开；若改为私有仓库，使用者需要自行提供 GitHub 认证，加载器不会读取或输出任何凭据。

## 两层结构

```text
SKILL.md + scripts/load_latest.py       固定安装层，只负责获取与校验
published/packages/<version>/runtime/  动态写作层，只允许 Markdown 和 JSON
published/stable/manifest.json          stable 版本指针与完整性清单
```

根目录 `SKILL.md` 不保存写作方法。运行时包发布后不可覆盖；新内容必须建立新的版本目录，再把 stable 指针切换到该版本。

## 发布新写作版本

工作台导出新的 Skill Pack 后，在这个仓库根目录运行：

```bash
python3 scripts/sync_from_workbench.py <workbench-skill-pack-url>
python3 scripts/build_stable_manifest.py --check
git add published
git commit -m "Publish Douyin writing runtime <version>"
git push
```

同步器只接收 `SKILL.md`、`references/skills.json`、`references/research-playbook.md` 和 `references/skills/*.md`。它会忽略远端包里的脚本；任何同版本不同内容都会被拒绝，不能覆盖加载器或已发布运行时。

## 本地测试

```bash
python -m unittest discover -s tests -v
python scripts/build_stable_manifest.py --check
```

真实加载器默认请求正式 GitHub Raw 地址：

```bash
python scripts/load_latest.py
```

测试可通过 `DOUYIN_WRITING_MANIFEST_URL`、`DOUYIN_WRITING_CACHE_DIR` 和 `DOUYIN_WRITING_TIMEOUT` 指向本地模拟服务；正式默认值始终是 HTTPS GitHub Raw 地址。

## 安全边界与排障

- 运行时只接受 `.md`、`.json`，不会下载或执行 Python、Shell、PowerShell 等远端代码。
- 每次都先在线确认 stable 清单；本地缓存只能在本次确认成功后复用。
- 下载在临时目录完成，全部校验通过才原子切换到缓存与 `current.json`。
- 常见 `NETWORK_ERROR`：检查网络、公开仓库状态和 GitHub Raw 可访问性。
- 常见 `HASH_MISMATCH`：远端 stable 清单与版本目录不一致；应发布新版本，不要修改旧版本目录。
- 加载器代码升级仍需要更新本地仓库；写作方法内容升级不需要用户重新安装。
