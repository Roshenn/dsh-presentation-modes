# dsh-presentation-modes

DeepSeek Harness（dsh）插件：六种会话内表达方式 —— 对比矩阵、流程图、脑图、清单、交付看板、对比图。模型选形状，插件把它渲染成组件，而不是一大段平铺文字。

<p>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License"></a>
  <img src="https://img.shields.io/badge/dsh-%3E%3D0.3.0--rc.1-4B32C3?style=flat-square" alt="dsh engines">
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/modes-6-black?style=flat-square" alt="Modes">
</p>

[English](./README.md)

## 为什么需要它

一段长回答，如果内容本身是「几个候选项的对照」「几个环节的先后」「一批事项的状态」「几组横向归类」，最终往往只剩下散文和项目符号。读者要在脑子里重新搭结构，模型也要每轮用文字重复同一套结构。

这个插件给模型六种可以用 fence 直接写出来的形状：Client 半把每个 fence 变成组件，Host 半在每次装配时告诉模型哪些形态开着、语法是什么。**整个渲染不调用模型**——五种形态用的就是回答里已有的文字，`compare` 额外渲染一对 before/after 截图。

## 截图

![对比矩阵](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/matrix.png)
![流程图](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/flow.png)
![脑图](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/mindmap.png)
![对比图](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/compare.png)
![清单](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/checklist.png)
![看板](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/board-fence.png)
![开关](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/settings.png)

## 形态

| 形态 | fence | 画成什么 | 关闭时退回 |
| --- | --- | --- | --- |
| 对比矩阵 | ` ```matrix ` | 候选 × 维度表 + 胜负条 + 反向条件 | markdown 四块表 |
| 流程图 | ` ```flow ` | 方框与箭头，支持虚线与一对多；结构（树 / 环 / 径向 / 长链折叠 / 分层）按图形状自动选；边依次画出后由光点沿边循环 | 有序列表 |
| 脑图 | ` ```mindmap ` | 缩进大纲渲染成静态 SVG 脑图；默认单侧向右，可在插件设置里切为双侧平衡 | 嵌套 Markdown 列表 |
| 清单 | ` ```checklist ` | 分组条目 + 五态图标 + 进度条（只读） | `- [ ]` 列表 |
| 看板 | ` ```labboard ` | 多列卡片 | 两列表格 |
| 对比图 | ` ```compare ` | 两张截图上下堆叠：红色 BEFORE 标题条 + 图片，绿色 AFTER 标题条 + 图片 | 两张 markdown 图 + 一行结论 |

### 对比矩阵

````text
```matrix
dims: 稳定性 | 成本 | 迁移
自建: 高 | 低 | 2 天
现成: 中 | 中 | 5 天
verdict: 选自建。决定性维度：迁移成本
reverse: 若三个月内必须上线，改选现成
```
````

单元格长文本与候选名按列宽自动换行，行高随内容增长，不再被单行省略号截断。列宽按内容分配：`优先级` 这类短字段只占所需宽度，长字段获得余量；窄屏仍保留响应式最小宽度。

### 流程图

````text
```flow
提交 -> 评审 -> 合并 | 通过
评审 --> 打回 | 失败
合并 -> 发布 & 通知
```
````

绘制有动效：节点按拓扑序淡入，边随后画出，再由光点沿边循环。在 fence 首行加 `static` /
`once` / `loop` 可覆盖插件设置；系统开启「减少动态效果」时直接显示终态。

一行可以写整条链路（`A -> B -> C | 标签`）：每一跳都成为一条边，行末标签只贴最后一跳
（末段 `&` 分叉时所有分叉边共用）。标签先切分再解析箭头，因此标签文字里可以再出现
`->`、`|`、`:`。括号里的标记（如 `计划与校验(预览=提交)`）内部可以含箭头、冒号、逗号；
标记只是副标题，不会把节点拆成两个身份。`&`、`,`、`+`、`、` 的分叉在链路中间也生效；
自环会被丢弃，`--->` 这类连写错误整行忽略。

结构不看关键字，只看图的形状：有环排成环、所有边都从同一节点出发且出度 ≥4 才排成中心
辐射、单链超过 5 跳折成多行、无汇合的分支排成上到下的树，其余保持从左到右的分层。分层图
有 4–6 列时会折成上下两段（3+1 / 3+2 / 3+3），不把五列硬挤成 8px 小字；跨段边走段间空白
或列间侧通道，同段跨列边走段顶留白、被挡一侧的列间空隙或全图下方通道。节点按上下游对齐，
不再各自垂直居中把一行拉弯。节点可以带标记，例如 `网关(入口)` 会把「入口」画成名字下方
的副标题；`入口 / 失败 / 完成 / 异步` 这类保留词还会改变方框色调。

节点名、标记和边标签都会按可用宽度换行，不再被截断，并会回收只剩一个字的孤行；节点框
按最长内容统一撑高。边标签放在边的侧面，优先避让所有节点、其他标签、边路径与箭头；拥挤
图找不到零冲突位置时会退到离本边最近的空白画布，再不行才选冲突代价最小的候选。光点画在
节点和标签之下，所以光点不会盖住文字。`ring` / `radial` 的箭头落在目标框边界，不会再被
节点盖住。

高图不再被压到 320px 高：图按自然高度放进 420px 的滚动视口，底部渐隐并显示
「向下滚动查看全部」提示，滚到底后提示消失。这次报告的五列图现在是 618px 宽、字号 1:1，
不再缩到 0.65；7–8 列分层图仍是 4+4（676px 内容宽度下约 0.81 缩放），更宽的图还没有
字号保证。标题栏右侧只显示关键字 `flow`，每张卡片拥有自己的 SVG 箭头 marker id。

卡片标题栏有两个导出按钮：**复制**把终态渲成 2 倍 PNG，存一份到
`~/.dsh/outbox/presentation-modes/`，再由 Electron 写系统剪贴板（Windows CF_DIB /
macOS NSPasteboard），拿不到原生能力时依次退回浏览器剪贴板、提示已存路径、下载
`flow.png`。**动图**录一轮循环后下载 `flow.gif`。剪贴板只收静止 PNG，所以动图走下载。

### 脑图

````text
```mindmap
脑图模式 · 设计草案
  输入
    缩进大纲
    项目符号可省
  布局
    单侧向右
    双侧平衡
  回退
    嵌套列表
```
````

第一行非空文本是根节点，更深的缩进取子节点；空格或 Tab 都行，`- ` / `* ` 项目符号可省。
渲染上限为 1 个根、8 个一级分支、30 个节点、深度 3；畸形缩进或超限时回退原始代码块。

布局是插件页里的全局设置，**fence 内不写布局参数**。「脑图布局」可选 *单侧向右*（默认）
或 *双侧平衡*：单侧把根放在左侧、一级分支自上而下排到右侧；双侧把原顺序切成右侧前缀与
左侧后缀，同时让两侧高度尽量接近。切换立即生效，保存在客户端 `localStorage`
（`presentation-modes.mindmap.layout.v1`）。

根节点用品牌色实心填充；一级分支是带分支色的浅底胶囊；更深节点是文字加彩色下划线。
卡片头部显示 `MINDMAP · RIGHT` 或 `MINDMAP · BOTH`，右侧是裸 key `mindmap`。容器变窄时
横向滚动而不把图缩到 88% 以下；自然宽度超过 1450px 则回退原始 fence。关闭该形态时，
客户端退回原始 fence，Host 提示改用嵌套 Markdown 列表。
完整语法与布局说明见 [docs/MINDMAP.md](./docs/MINDMAP.md)。

裸 key `mindmap` 左侧有两个操作：**复制大纲**把整棵树写成 Tab 缩进纯文本（根无缩进，每深
一层加一个 Tab，无 Markdown 标记、无空行、末尾无换行），可直接粘贴到 XMind 2021 的画布
或 Outliner，成为可编辑主题。若目标里已有空 root 或空子主题，请先清理；整棵大纲会挂在
当前选中的主题下，遗留空主题看起来就像额外空行。**复制图片**把当前布局的 SVG 渲成 PNG，
复用 flow 的原生剪贴板链路（并保留浏览器剪贴板与下载回退）。图片粘进 XMind 只是图片；
可编辑走大纲。

### 清单

````text
```checklist
# 构建
- [x] CI 通过
- [~] 灰度环境验证
# 发布
- [!] 回滚脚本
- [ ] 公告
```
````

### 看板

````text
```labboard
# 待开始
接入鉴权 | 需要产品确认字段
# 进行中
抓取脚本 | 本周完成
# 已完成
导出 | 已验收
```
````

### 对比图

````text
```compare
before: C:\Users\you\.dsh\outbox\compare\2026-12-15-flow\before.png | node names are cut at 11 chars
after: C:\Users\you\.dsh\outbox\compare\2026-12-15-flow\after.png | node names wrap, boxes grow
```
````

由 `screenshot` skill 截取两张图并运行 `scripts/compare_sheet.py`：脚本拒绝宽度不一致的图，
把两帧复制到 `~/.dsh/outbox/compare/<日期>-<slug>/`，写 manifest 并打印上面的 fence。
插件只负责渲染，复用 DSH 已认证的 `api/file?path=` 图片路由，不负责截图或合成；路径必须是
绝对路径，缺一边时回退为代码块；客户端发现两张图加载宽度差超过 1px 时会给出警告。
caption 可选，渲染为 `BEFORE — caption` / `AFTER — caption`。

## 安装

**环境要求** —— DeepSeek Harness `0.3.x` / `0.4.x`（`engines.dsh` 声明为 `>=0.3.0-rc.1 <0.4.0-0 || >=0.3.1-rc.1 <0.4.0-0 || >=0.4.0-rc.1 <0.5.0-0`），Node.js 20 或更新。

三种常规安装方式，按推荐顺序：

### 1. DSH 桌面端 ——「插件」页

1. 打开侧边栏 **插件** 页。
2. 点 **安装**（或 **添加插件**），粘贴安装 spec（已发布到 npm，`latest` 永远指向最新版本）：

   ```text
   dsh-presentation-modes@latest
   ```

3. 在插件列表里确认 **Presentation Modes** 已启用（安装后默认启用）。
4. 发一条新消息，Host 半会在下一次装配时注入形态列表。

### 2. `dsh` 命令行

```sh
dsh plugin --profile <profile> add dsh-presentation-modes@latest
```

想从 GitHub 装也可以，用浮动 tag spec——pnpm 会把它解析到最高的 release tag，发新版本也不用来改这行：

```text
github:Roshenn/dsh-presentation-modes#semver:*
```

`<profile>` 是你实际运行的 profile：`dsh web` 用 `web`；用桌面端自带的 `dsh` 命令时用 `desktop`。npm 安装的 `dsh` 不能管理 `desktop` profile。

### 3. dsh.market

插件已提交收录。上架后在市场面板搜 **Presentation modes** 直接安装；上架前走方式 1 或 2。

### 更新

用 registry spec 时应用内 **Update** 按钮可用——Plugin Manager 会去 npm 查新版本：

```sh
dsh plugin --profile <profile> add dsh-presentation-modes@latest
```

用下面的浮动 GitHub spec 时，每次重装都会解析到最高的 release tag，命令永远不用改：

```text
github:Roshenn/dsh-presentation-modes#semver:*
```

### 开发安装

```sh
git clone https://github.com/Roshenn/dsh-presentation-modes.git
dsh plugin --profile <profile> add /绝对路径/dsh-presentation-modes
```

路径安装是链接而非拷贝：改代码后下一次 profile 重组即生效；它不会从 registry 或 Git 更新。

### 卸载

```sh
dsh plugin --profile <profile> remove dsh-presentation-modes
```

或在「插件」页点 Remove。

## 版本与兼容

版本遵循[语义化版本](https://semver.org/lang/zh-CN/)，Git tag 带 `v` 前缀（`v0.1.3`）。

| 改动 | 升位 | 示例 |
| --- | --- | --- |
| 新增或改变形态、fence 语法、渲染行为 | MINOR | `0.1.3` → `0.2.0` |
| 修复、文档、元数据 | PATCH | `0.1.2` → `0.1.3` |
| DSH API 或 fence 语法不兼容 | MAJOR | `0.2.0` → `1.0.0` |

每次发布 = `main` 上一个 commit（同一次改 `package.json` 版本与 `CHANGELOG.md`）+ 同版本 `vX.Y.Z` tag，tag 对应的 GitHub Release 写完整 commit SHA。安装 spec 钉的是版本，用户只有改 spec 里的 tag 才会升级。

DSH 兼容性写在 `package.json` 的 `engines.dsh`，安装时由 DSH 强制校验。当前范围 `>=0.3.0-rc.1 <0.4.0-0 || >=0.3.1-rc.1 <0.4.0-0 || >=0.4.0-rc.1 <0.5.0-0`：`0.3.x` 正式版全部接受，`0.3.0` 与 `0.3.1` 两条预发行线接受，`0.4.0` 从 `rc.1` 起与后续 `0.4.x` 正式版接受，`0.5.0` 及以后拒绝，直到某个版本放宽。npm semver 的预发行匹配按 `major.minor.patch` 精确比对，所以每条预发行线都要有自己的子句（`0.4.x` 线从 `>=0.4.0-rc.1` 开始）。

## 开关

插件页有每种形态一个开关。开关对客户端立即生效，并持久化到：

```
~/.dsh/storages/presentation-modes/enabled.json
```

- Host 在每次装配时重新生成注入块：开着的形态连同语法与回退一起列出，关掉的不再出现，模型也就不会以为还能用。
- Client 在开关关闭时隐藏渲染器，fence 退回普通代码块（或文档写明的回退）。
- 默认全部开启。
- 六种形态均为正式形态：设置页不再显示「转正 / LAB」徽标或转正数量；对比图与脑图与其他形态同级，清单卡片头徽标为 `CHECKLIST`。

同一页还有全局「**脑图布局**」设置：*单侧向右*（默认）或 *双侧平衡*。它立即生效，保存在
客户端 `localStorage`，fence 内没有覆盖参数。

## 实现

```
AGENTS.md（判据：什么形状合身）
        │
Host 半   lib/index.js   → 每次装配的注入块、开关状态、HTTP 路由
Client 半 lib/client.js  → fence → 组件、配置页
```

- **不调模型、不联网、零依赖**：Host 只注入文字、读写一个 JSON 开关文件；Client 只注册 fence 层与配置页。
- **Host 路由**：`GET/POST /api/presentation-modes/enabled`（开关状态）、`POST /api/presentation-modes/clipboard`（把 flow 的 PNG 存盘并写入系统剪贴板）。
- **状态文件**是纯 JSON，可以手改；文件不存在时视为全部开启。

## 环境要求

- DeepSeek Harness `0.3.x` / `0.4.x`（`>=0.3.0-rc.1 <0.4.0-0 || >=0.3.1-rc.1 <0.4.0-0 || >=0.4.0-rc.1 <0.5.0-0`，`engines.dsh` 声明）
- Node.js 20 或更新

## 许可

MIT
