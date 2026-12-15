# 会话多元表达（presentation-modes）

会话内的多形态表达：**判据在 AGENTS.md，做法与渲染在这里**。纯文本形态走两层链路；`compare` 的截图由 `screenshot` skill 的 `scripts/compare_sheet.py` 产出并校验。

## 链路

```
AGENTS.md「多元表达」  判据：什么形状 → 什么形态、组合与回退
        ↓
插件 Host              注入块（enabled 形态 + 一行语法 + 回退）、开关
插件 Client            fence → 组件渲染、配置面板
```

判据只写一次（AGENTS）；语法只写一次（注入块）；两者都不复述对方。

## 形态与默认开关

| 形态 | 载体 | 默认 |
| --- | --- | --- |
| 对比矩阵 | fence `matrix` | 开 |
| 流程图 | fence `flow`（draw-in + 沿边光点） | 开 |
| 看板 | fence `labboard` | 开 |
| 清单 | fence `checklist` | 开 |
| 对比图 | fence `compare`（引用 before/after 截图） | 开 |

## 开关

- 状态文件：`~/.dsh/storages/presentation-modes/enabled.json`（缺失=按上表默认）。
- 面板：插件页「交互方式」，写文件并即时改客户端；Host 下一步生效。
- 工具门控：`ctx.tools.register(def, { when: () => enabled(key) })`——关闭后不进 schema。
- fence 门控：客户端同源读 localStorage（从文件 hydrate），关闭后回退代码块。

## 注入块（每次装配生成）

```
可用表达形态（插件实时开关；不在列表 = 已关闭，走其回退）：
- 对比矩阵：```matrix 里写 `dims: A | B | C` …；关闭时用 markdown 四块表
- 流程图：```flow 里写 `A -> B | 标签` …，可加 `loop` / `once` / `static`；关闭时用有序列表
- 对比图：```compare 里写 `before: <绝对路径> | <caption>` 和 `after: <绝对路径> | <caption>`；关闭时用两张 markdown 图 + 一行结论
…
```

## fence 语法速查

- `matrix`：`dims: A | B | C` + `候选: 值 | 值 | 值` + 可选 `verdict:` / `reverse:`；dims 2–5、候选 2–5、格子数须相等，否则回退代码块。
- 矩阵列宽由内容决定：原生 `<table>` + `table-layout: auto`，短列（优先级、行名）按内容收窄，长列获得余量；每列用响应式 `clamp()` 最小宽度保底，窄屏仍完整换行；列头与行名使用 `th scope`，窄屏不产生横向滚动。
- `flow`：`A -> B | 标签`，`-->` 虚线，`&`/`,`/`+`/`、` 一对多；节点可写 `网关(入口)` 加标记；首行可加 `loop`/`once`/`static` 控制动效。
- `compare`：`before: <绝对路径> | <caption>` + `after: <绝对路径> | <caption>`，缺一边或非绝对路径回退代码块；`screenshot` skill 的 `scripts/compare_sheet.py` 校验同宽、复制到 outbox 并输出 fence。

## 流程结构（自动选择）

- 判据在 `classifyFlow`：环 → `ring`；出度 ≥4 → `radial`；单链且 n>5 → `folded`；有分支且入度 ≤1 → `tree`；否则 `layered`。
- 每种布局返回统一的 `{ kind, W, H, pos, edges, order }`；`edges[i].d` 是完整 path，动效只认 path，所以加结构不用改动效。
- 跨列跳边（`|Δdepth| > 1`）在 `layered` 里向下拱 52px，否则会被中间节点挡住；标签画在节点之上。
- 节点名/标记与边标签按宽度换行，节点框按全图最长内容统一增高；边标签宽度限制在列间距内并带背景描边，交叉边的标签沿边错开，不再压住节点文字或彼此重叠。
- 高图保持自然高度：SVG 不再设 320px 高度上限，仍按 `maxWidth: W` 适配；外层视口 `maxHeight: 420` + `overflowY: auto`，溢出时显示渐隐与「向下滚动查看全部」提示，滚到底后隐藏；视口 `tabIndex=0` 且 `role=region`，可用键盘滚动。宽图仍按宽度适配。
- 结构判定失败或返回 null（如 radial 的辐条 <3）一律回退 `layered`。
- `checklist`：`title:` + `# 分组` + `- [x]/[~]/[!]/[-]/[ ] 条目`。
- `labboard`：`# 列名` + `标题 | 说明`。
- `compare` 渲染：Client 用 `api/file?path=`（DSH 已用于 Markdown 本地图片）加载两图；上下堆叠，红 `#b42318` BEFORE / 绿 `#067647` AFTER 标题条；图片宽度差 >1px 时显示警告，加载失败时显示路径。`streaming` 或关闭时退回 `children`。

## 图片已剥离

知识卡不再是插件的一部分：出图统一走 `figure-gen` skill（drawio / GLM 手绘 / 手绘渲染器三种风格），产出用 `![](路径)` 内联。插件保留五种 fence 形态；其中 `compare` 只引用已有截图（截图由 `screenshot` skill 产出并校验），不负责截图或合成。

## 流程动效

- 动画是 `t → 属性` 的纯函数（`applyFlowFrame`）：节点按拓扑序淡入，边按 `stroke-dashoffset` 画出，画完后光点沿边按 `PACKET_PERIOD` 循环。
- 箭头用 `marker-end`，**必须等描边画完再挂**——marker 不受 `stroke-dashoffset` 影响，提前挂会在终点抢跑。
- `streaming === true` 时退回 `children`（代码块），settle 后才挂动画，与 Chat 的 `math` 层同一契约。
- 动效档位存在客户端 localStorage（`presentation-modes.motion.v1`，`off` / `once` / `auto`），不入 Host 状态文件；fence 后缀优先级更高。
- `prefers-reduced-motion: reduce` 直接画终态；卡片离开视口时停止累计时间；循环时标题栏给暂停按钮（WCAG 2.2.2）。

## 导出（PNG / GIF）

- 两条路径都先 `inlineSvgForExport()`：把每个元素的 computed `fill` / `stroke`、以及 `<text>` 的字体族与字号写成属性。序列化后的 SVG 与页面 CSS 脱钩，`var(--dsw-*)` 不会解析。
- **复制**：`drawSvgToCtx()` 画到 2 倍 canvas → `toBlob('image/png')` → `POST api/presentation-modes/clipboard`；Host 把字节写进 `~/.dsh/outbox/presentation-modes/flow-<ISO>.png`，若 `process.versions.electron` 存在再用 `electron.clipboard.writeImage` 写系统剪贴板。返回 `{ ok, path, via }`，`via === 'electron'` 才算原生复制成功；否则依次退回浏览器剪贴板、提示已存路径、下载。
- 选择 Host 先行而不是纯浏览器：浏览器只能放 `image/png` Blob，微信/Word 一类客户端只认 `CF_DIB`，会粘不出图。Electron 在 Windows 写 `CF_DIB`、macOS 写 `NSPasteboard`，两端同一份代码。
- **动图**：把 SVG 克隆进离屏容器，逐帧 `applyFlowFrame(t)` → 序列化 → 画进同一张 canvas → `getImageData`，最后 `gifEncode()`。
- `gifEncode()` 自带中位切分调色板 + LZW，无依赖；编码器在源码里用 `@flow-gif-encoder` 标记包起来，测试脚本按标记抽取后单独喂合成帧验证。

## 已知边界

- 注入块不含判据；AGENTS 不含语法。
- Host 半改动通常需重启；profile 重装时可热加载（实测注入块曾即时更新）。
- 渲染失败静默回退：fence → 代码块；出图失败见 figure-gen skill 的降级规则。
- 动效依赖 fence 层 props 的 `streaming`；更旧的 0.3.x 若不传该字段，动画会在流式期间就开始播。
- `compare` 引用会话外的本地图片，不是自包含 fence：outbox 文件被清理或换机后会裂图；需要跨机时把图片作为附件重新提供。
