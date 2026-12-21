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
| 脑图 | fence `mindmap`（单侧向右默认 / 双侧平衡可切） | 开 |
| 看板 | fence `labboard` | 开 |
| 清单 | fence `checklist` | 开 |
| 对比图 | fence `compare`（引用 before/after 截图） | 开 |

## 开关

- 状态文件：`~/.dsh/storages/presentation-modes/enabled.json`（缺失=按上表默认）。
- 面板：插件页「交互方式」，写文件并即时改客户端；Host 下一步生效。
- 脑图布局：插件页全局设置（`right` 单侧向右 / 默认；`both` 双侧平衡），仅存客户端 `localStorage`（`presentation-modes.mindmap.layout.v1`），fence 内不写布局参数。
- 工具门控：`ctx.tools.register(def, { when: () => enabled(key) })`——关闭后不进 schema。
- fence 门控：客户端同源读 localStorage（从文件 hydrate），关闭后回退代码块。

## 注入块（每次装配生成）

```
可用表达形态（插件实时开关；不在列表 = 已关闭，走其回退）：
- 对比矩阵：```matrix 里写 `dims: A | B | C` …；关闭时用 markdown 四块表
- 流程图：```flow 里写 `A -> B | 标签`，一行可连续 `A -> B -> C | 标签`（标签只贴最后一条边）…，可加 `loop` / `once` / `static`；关闭时用有序列表
- 脑图：```mindmap 里写单根缩进大纲；布局由插件设置决定（默认单侧向右）；关闭时用嵌套列表
- 对比图：```compare 里写 `before: <绝对路径> | <caption>` 和 `after: <绝对路径> | <caption>`；关闭时用两张 markdown 图 + 一行结论
…
```

## fence 语法速查

- `matrix`：`dims: A | B | C` + `候选: 值 | 值 | 值` + 可选 `verdict:` / `reverse:`；dims 2–5、候选 2–5、格子数须相等，否则回退代码块。
- 矩阵列宽由内容决定：原生 `<table>` + `table-layout: auto`，短列（优先级、行名）按内容收窄，长列获得余量；每列用响应式 `clamp()` 最小宽度保底，窄屏仍完整换行；列头与行名使用 `th scope`，窄屏不产生横向滚动。
- `flow`：`A -> B | 标签`，也支持一行连续多跳 `A -> B -> C | 标签`；`-->` 虚线，`&`/`,`/`+`/`、` 一对多（中间段亦可分叉）；行末标签只贴最后一条边，标签文字先切分、可再含箭头 / 冒号 / 竖线；括号标记（如 `计划与校验(预览=提交)`）内部可含箭头、冒号、逗号；节点按名字合并身份，首行可加 `loop`/`once`/`static` 控制动效。完整语法见 `docs/FLOW.md`。
- `compare`：`before: <绝对路径> | <caption>` + `after: <绝对路径> | <caption>`，缺一边或非绝对路径回退代码块；`screenshot` skill 的 `scripts/compare_sheet.py` 校验同宽、复制到 outbox 并输出 fence。
- `mindmap`：单根缩进大纲；空格或 Tab 缩进，`- ` / `* ` 可省；上限 1 根、8 个一级分支、30 节点、深度 3；详细语法与布局见 `docs/MINDMAP.md`。

## 流程结构（自动选择）

- 判据在 `classifyFlow`：环 → `ring`；所有边都从同一节点出发且出度 ≥4（纯星形）→ `radial`；单链且 n>5 → `folded`；有分支且入度 ≤1 → `tree`；否则 `layered`。带非枢纽弦的星形不进 `radial`，避免直边穿过枢纽。
- `layered` 在 4–6 列时折成上下两段（4→3+1、5→3+2、6→3+3；7–8→4+4），不再是一条长行；相同图改变输入行顺序仍得到同一布局（列内按 hard/want/name 排序）。`kind` 仍是 `layered`，徽标不变。
- 每种布局返回统一的 `{ kind, W, H, pos, edges, order }`；`edges[i].d` 是完整 path，动效只认 path，所以加结构不用改动效。
- 段内对齐：每列节点的行由上下游决定（跨段源在段底行、跨段目标在段顶行，意图沿段内边双向传播）；同一行保持直边，不再因单节点列各自垂直居中而出现无谓 S 弯。
- 边路由（不会穿过非端点节点）：同段跨列优先走段顶留白通道；目标或源上方被挡时，从被挡端的列间空隙进出；两端都被挡时走全图下方、列间空隙的通道并撑高画布。跨段默认用段间空白的 cubic（上一段底边中心 → 下一段顶边中心），源不在段底 / 目标不在段顶或 cubic 会碰到节点时，改走列间空白 + 段间空白的侧边通道。5 列例子的 W 从 1042 降到 618，SVG 在 676px 内容宽度下 1:1 渲染，13px 字号不再缩成 8.4px。
- 节点名/标记与边标签按宽度换行；贪心换行后做 CJK 孤字回收（如 `长卷 / 篇幕 /` + `章级点图`），节点框按全图最长内容统一增高。
- 边标签按法向偏移放在边的侧面，优先避让所有节点、已放标签、所有边路径样本与箭头头部；常规候选耗尽后按 8px 网格扫描空白画布，取离本边最近的零冲突空位；只有整张画布都找不到空位时才选冲突代价最小的候选。标签最后绘制，光点在节点之下；描边 halo 只是兜底，不再承担排版的遮蔽职责。`ring` 的标签锚点用真实曲线中点（不再用控制点），`ring` / `radial` 的边裁到源/目标框边界，箭头不被节点盖住。
- 高图保持自然高度：SVG 不再设 320px 高度上限，仍按 `maxWidth: W` 适配；外层视口 `maxHeight: 420` + `overflowY: auto`，溢出时显示渐隐与「向下滚动查看全部」提示，滚到底后隐藏；视口 `tabIndex=0` 且 `role=region`，可用键盘滚动。4–6 列宽图经两段布局保持 618 宽、1:1 字号；7–8 列为 830 宽（676px 下约 0.81 缩放），更多列尚无宽度保证。
- 结构判定失败或返回 null（如 radial 的辐条 <3）一律回退 `layered`。
- `checklist`：`# 分组` + `- [x]/[~]/[!]/[-]/[ ] 条目`；卡片标题栏只显示 `CHECKLIST` 与完成进度，不显示标题。
- `labboard`：`# 列名` + `标题 | 说明`。
- `compare` 渲染：Client 用 `api/file?path=`（DSH 已用于 Markdown 本地图片）加载两图；上下堆叠，红 `#b42318` BEFORE / 绿 `#067647` AFTER 标题条；图片宽度差 >1px 时显示警告，加载失败时显示路径。`streaming` 或关闭时退回 `children`。

## 脑图（mindmap）

- 解析：`parseMindmap` 用栈规则把每行挂到最近更小缩进的节点；同缩进多根、缩进异常、超限都返回 `null`。`- ` / `* ` 项目符号可省，空行忽略。
- 布局：`layoutMindmap(root, mode)` 先 `wrapText` 测宽并递归算 `blockH`。`right`（默认）把全部一级分支按原顺序向右展开；`both` 用 `mindmapBalanceSplit` 选使左右高度差最小的前缀/后缀切分，再每侧排成单侧 tidy tree。切换只来自插件页全局「脑图布局」，fence 不带参数。
- 视觉：根节点 `T.brand` 实心填充、`T.bg` 文字和轻阴影；一级分支用分支色与 `T.bg` / `T.line` 做 `color-mix` 胶囊；二三级是文字 + 彩色下划线；连接线用分支色，线宽 2 / 1.8 / 1.55。6 个分支色按一级分支顺序循环，后代继承。
- 头部：`head('mindmap', 'MINDMAP · RIGHT' | 'MINDMAP · BOTH')`；右侧保留裸 key（沿用 0.10.1）；只有 1 个一级分支时即使设置 `both` 也显示 `RIGHT`。
- 响应式与回退：外层 `role=region`、`tabIndex=0`、`overflowX:auto`；SVG `width:100%`、`maxWidth:W`、`minWidth:ceil(0.88W)`，窄容器横向滚动不把字缩小到 0.88 以下。自然宽度 > 1450、解析失败或开关关闭返回 `children`；Host 提示关闭时改用嵌套 Markdown 列表。
- 设置面板：`META` 第六项（脑图）；六项均为正式形态，设置页不再显示「转正 / LAB」状态徽标，汇总只报开启数量（`N / 6 个交互方式开启`）；`SAMPLES.mindmap` / `PREVIEW_FOR.mindmap` / `MiniThumb` 已接入预览；全局布局按钮与「流程图画法」同行级样式。
- 复制：头部 `复制大纲` 用 `mindmapOutline` 生成 Tab 缩进整棵纯文本并写剪贴板（根无缩进、每层一个 Tab、一行一个节点、无空行、无末尾换行；XMind 2021 可直接粘贴）；`复制图片` 复用 `drawSvgToCtx` / `canvasToBlob` 与 Host 剪贴板路由，失败时退浏览器剪贴板、outbox 提示或下载。`inlineSvgForExport` 会把 `color(srgb …)` 归一为 `rgb()` 并移除内联 `fill` / `stroke`，避免脱离页面的 SVG 丢色。

## 图片已剥离

知识卡不再是插件的一部分：出图统一走 `figure-gen` skill（drawio / GLM 手绘 / 手绘渲染器三种风格），产出用 `![](路径)` 内联。插件保留六种 fence 形态；其中 `compare` 只引用已有截图（截图由 `screenshot` skill 产出并校验），不负责截图或合成。

## 流程动效

- 动画是 `t → 属性` 的纯函数（`applyFlowFrame`）：节点按拓扑序淡入，边按 `stroke-dashoffset` 画出，画完后光点沿边按 `PACKET_PERIOD` 循环。
- 边的 `edgeStart` 同时不早于 `nodeStart[target] − EDGE_DRAW`，所以箭头完成时目标节点已经出现；`flowShapes` 顺序是 paths → dots → nodes → labels。
- 箭头用 `marker-end`，**必须等描边画完再挂**——marker 不受 `stroke-dashoffset` 影响，提前挂会在终点抢跑。
- 每张 FlowCard 生成独立 marker id（`ilab-arrow-<n>`）；`buildFlowHandles` 从已有 `marker-end` 或传入 id 取 marker，重画时先移除旧 marker（`marked` 初始化自 DOM），不沿用上一帧。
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
