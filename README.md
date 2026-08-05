# Douyin Writing Skills

> 面向 Codex 的抖音短视频文案结构 Skill：根据主题、素材和事实风险匹配写法，并通过校验清单加载最新稳定版本。

`douyin-writing-skills` 不是热点爬虫、转写软件，也不承诺“爆款”。它是一套可更新、可校验的短视频写作结构库：先判断用户给的是选题、素材、提纲还是成稿；需要时先查证事实和平台语境；再推荐合适的写作结构，最后依照该结构完成大纲、口播稿或改写稿。

本仓库只发布可供 Agent 加载的稳定运行时与文本自然化参考。用于采集、转写、整理来源稿、沉淀新结构和发布版本的本地工作台不在这里，也不会被上传。

## GitHub About

将仓库 About 的 Description 改为以下文本：

```text
面向 Codex 的抖音短视频文案结构 Skill：按主题、素材与事实风险匹配写法，并校验加载最新稳定版本。
```

建议 Topics：`codex`、`skill`、`douyin`、`short-video`、`chinese-writing`、`content-creation`、`prompt-engineering`

## 它解决什么问题

短视频文案的难点通常不在“把句子写得更长”，而在于把正确的写法用在正确的素材上。本 Skill 处理以下问题：

- 只有一个选题或热点，不知道该从哪里切入。
- 手里有事实、截图、链接、采访或零散素材，但信息没有推进顺序。
- 已有提纲或成稿，开头不抓人、中段平铺、结尾收不住。
- 涉及近期热点、人物、公司动态、平台热梗或评论区情绪，不能凭记忆直接写。
- 希望复用团队已沉淀的口播节奏、钩子和收束方式，但不照搬来源文案。

输出可以是候选结构建议、可填充大纲、完整口播稿，或对现有文案的局部改写。最终内容是否直接成稿，取决于用户的请求和事实材料是否足够。

## 它不做什么

- 不抓取抖音热榜，不代替选题监控或舆情系统。
- 不下载视频，不做音视频转写，不调用模型 API，也不保存账号 Cookie、密钥或本地数据库。
- 不把未证实的热点、聊天截图或评论区传言写成事实。
- 不保证流量、转化或“爆款”；结构只能帮助组织叙事，不能替代选题、素材质量和发布运营。
- 不会为了制造反差、煽情或“升维”而编造细节、动机、对白、数据或因果关系。

## 工作方式

每次写作请求都会从稳定版本开始，而不是直接复用一份可能过期的本地文档：

1. 固定加载器读取 `published/stable/manifest.json`，确认当前 stable 版本。
2. 加载器按清单下载运行时文件，并逐个校验路径、大小与 SHA-256 哈希。
3. 运行时先读取结构索引，判断输入属于选题、粗提纲、事实素材、完整成稿还是局部改写。
4. 对近期事件、人物、公司动作、网络热梗、评论区情绪或不确定事实，先生成研究简报并补齐来源。
5. 按写作目标、素材缺口、可用事实、适用场景与风险边界匹配 1-3 个结构。除非用户要求自动选择，否则先让用户选择。
6. 只读取被选中的结构说明，映射素材后再写作，不复制来源文案。

这套流程把“写什么”和“怎么写”分开：研究简报负责事实、时间线、语境与缺口；写作结构负责钩子、推进、节奏和收束。

## 最终文本自然化

所有中文大纲、口播稿、标题、文案和改写稿在交付前都会经过一次文本自然化处理。这个步骤会删除公式化的 AI 措辞、空泛的情绪上提、结尾套话、机械三段式、模糊归因和广告式填充词，并调整句子节奏；它不会改写已核实事实，也不会虚构个人经历、观点、引语、来源或细节。

该参考文件位于 `references/humanizer-zh/`，基于 [op7418/Humanizer-zh](https://github.com/op7418/Humanizer-zh) 引入，并保留其 MIT 许可证。它随本仓库安装，因此不依赖用户另外安装全局 Skill。

## 当前结构库

当前 stable 运行时包含以下 6 个已发布结构。版本会随 stable 清单更新，实际可用结构以运行时的 `references/skills.json` 为准。

| 结构 | 适合的素材与目标 | 典型推进 |
| --- | --- | --- |
| 结论钩子·多例升维 | 已有判断和多个案例，需要先建立解释框架 | 先给总判断，再用跨场景案例加固，最后压成长期结论 |
| 结果钩子·反转收束 | 有明确结果、数字或结局，过程里有可核实的反转 | 结果钩子 -> 背景参数 -> 受阻过程 -> 转机 -> 简短收束 |
| 反差钩子·递进收束 | 有现实冲突、角色或执行过程，希望增强前 3 秒抓力 | 反常识结果 -> 冲突与代价 -> 过程细节 -> 温度化收束 |
| 命题钩子多例递进 | 抽象命题能被多个可视化结果证明 | 先提出“这也能做到？”的命题，再用难度递增的案例验证 |
| 反差钩子·情绪升维 | 大背景需要落到人物处境、选择与情绪 | 打破浅层认知 -> 补背景 -> 放人物细节 -> 回扣主题 |
| 反差递进归因结构 | 已有行为、结果、观点或变化，但叙述平铺 | 并置反差 -> 逐层补条件与证据 -> 解释机制 -> 收束为可复用的理解 |

每个结构都带有适用条件、推进方法、情绪节奏和风险边界。它们用于组织已有事实，不是让所有选题套同一个“反转”或“升华”模板。

## 事实与平台语境

当写作依赖近期或存在争议的信息时，运行时要求先建立简短研究简报，包括：输入类型、写作目标、已核实事实、必要时间线、平台语境、可用具体细节、风险提示和仍需补充的材料。

来源优先级如下：

- A 类：原始视频或帖文、官方账号或声明、法院/登记记录、公司页面、论文、数据集、直接转录或用户提供的原始材料。
- B 类：可靠媒体、行业出版物、可索引的平台页面、存档页面，或多家独立报道。
- C 类：无出处截图、转发、单条匿名说法、评论摘要、搜索摘要或 AI 摘要。

涉及当前或高风险事实时，至少需要一条 A 类来源，或两条独立的可靠 B 类来源，才会按事实写入。无法访问登录墙或封闭平台时，Skill 会说明限制，并请求用户补充链接、截图、原文或转录；不会假装已经看过。

## 安装与使用

在 Codex 中，Skill 应安装到 `~/.codex/skills/`。仓库附带的 macOS/Linux 与 Windows 脚本也适用于采用 `~/.agents/skills/` 目录约定的其他 Agent；两种方式都会使用同一套固定加载器与 stable 运行时校验。

### Codex（macOS / Linux）

```bash
git clone https://github.com/youfei0719/douyin-writing-skills.git \
  ~/.codex/skills/douyin-writing-skills
python3 ~/.codex/skills/douyin-writing-skills/scripts/load_latest.py
```

后续更新仓库代码时：

```bash
git -C ~/.codex/skills/douyin-writing-skills pull --ff-only
```

写作请求本身仍会重新确认线上 stable 清单，因此无需手工复制运行时文件。

### 其他支持 `~/.agents/skills/` 的 Agent（macOS / Linux）

```bash
git clone https://github.com/youfei0719/douyin-writing-skills.git \
  ~/.agents/skills/douyin-writing-skills
bash ~/.agents/skills/douyin-writing-skills/scripts/install.sh
```

### Windows PowerShell

```powershell
git clone https://github.com/youfei0719/douyin-writing-skills.git `
  "$HOME\.agents\skills\douyin-writing-skills"
& "$HOME\.agents\skills\douyin-writing-skills\scripts\install.ps1"
```

安装后可直接提出写作需求，例如：

```text
用 douyin-writing-skills 把这组已核实的素材写成 60 秒口播；先给我候选结构，不要自动选。
```

```text
用 douyin-writing-skills 诊断这篇口播稿为什么前 3 秒留不住人，并给出一个更适合的可填充大纲。
```

如果是今天的热点、人物争议或平台热梗，请一并提供原始链接、截图或转录；这样可以减少无法核验导致的中断。

## 仓库结构

```text
SKILL.md                              固定引导器；每次请求先加载已校验的 stable 运行时
skill-source.json                     stable 清单来源配置
scripts/load_latest.py                下载、校验并缓存当前运行时
scripts/runtime_package.py            manifest 与运行时包的安全校验规则
references/humanizer-zh/              内置的中文文本自然化参考及其许可证
published/stable/manifest.json        当前 stable 指针、版本和每个文件的哈希
published/packages/<version>/runtime/ 不可变运行时：路由规则、研究手册、结构索引与方法说明
tests/                                加载器、哈希、路径、缓存与不可变包测试
```

`published/packages/<version>/runtime/` 只包含 UTF-8 的 Markdown 与 JSON。已发布版本不会被原地修改；需要更新时发布新版本，再把 stable 清单指向新包。

## 安全与更新策略

固定加载器不会信任任意下载内容：

- stable 清单必须声明本 Skill、stable 通道、合法版本号与入口文件。
- 运行时仅允许 `.md` 与 `.json`，拒绝脚本、符号链接、绝对路径和越界路径。
- 每个文件必须与清单中的路径、字节大小和 SHA-256 完全一致。
- 每次请求都先确认线上 stable 清单；网络、清单或哈希校验失败时停止，不回退到未经重新确认的缓存版本。
- 临时下载完成全部校验后才会原子替换缓存，失败不会污染当前已验证版本。

因此，Agent 的固定加载代码与远端写作运行时是分开的：远端可以更新写作方法，但不能借运行时包下发可执行脚本。

## 发布新版本

新结构应先在本地工作台完成整理、审查和脱敏。发布到本仓库的内容仅限已经批准的运行时 Markdown/JSON 与 stable 清单；不要提交来源原稿、视频、转录、数据库、诊断日志、浏览器数据、Cookie、API Key 或模型凭据。

发布前执行：

```bash
python3 scripts/build_stable_manifest.py --check
python3 -m unittest discover -s tests -v
```

只有在新包通过校验后，才更新 `published/stable/manifest.json`。已有版本目录必须保持不变，以保证已经发布的内容可追溯、可校验。

## 许可证

本仓库采用 [MIT License](LICENSE)。
