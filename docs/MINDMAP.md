# mindmap 语法

在回复里写一个 `mindmap` 代码块，渲染成静态 SVG 脑图。输入是单根缩进大纲；布局由插件页的全局「脑图布局」决定，fence 内不写布局参数。

## 输入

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

- 第一条非空行是根节点；后续行挂到最近一个缩进更小的节点。
- 空格或 Tab 都可缩进；Tab 按两个空格计。`- ` / `* ` 项目符号可省；空行忽略。
- 上限：1 个根、8 个一级分支、30 个节点、深度 3（根为 depth 0）。
- 同缩进多根、缩进异常、单根无分支、超过任一上限，或布局后自然宽度超过 1450px，都回退原始代码块。
- 节点文本按 XML/React 文本转义渲染，不拼 HTML；没有 `title:`、图标、备注或关系线。

## 布局

插件页「脑图布局」是全局设置，默认 **单侧向右**：

| 取值 | 名称 | 行为 |
| --- | --- | --- |
| `right`（默认） | 单侧向右 | 根靠左，一级分支按原顺序自上而下排在右侧；每侧是一条单侧 tidy tree。 |
| `both` | 双侧平衡 | 根居中；一级分支按原顺序切成右侧前缀与左侧后缀，选两侧高度差最小的切分点；每侧各排一条 tidy tree。只有 1 个一级分支时自动退回单侧，并显示 `MINDMAP · RIGHT`。 |

- 切换立即生效，保存在客户端 `localStorage`：`presentation-modes.mindmap.layout.v1`。
- 只影响后续与新渲染；没有 per-fence 覆盖参数。
- 列距 58 / 46 / 36；一级分支间距 24，二级 12，三级 8。

## 视觉

- 根节点：DSH 品牌色实心圆角，`T.bg` 文字，轻微 drop-shadow。
- 一级分支：分支色与 `T.bg` 混合的浅底胶囊、同色边框。
- 二级、三级：文字 + 彩色下划线；三级字号略小、线更细。
- 连接线：同分支色，线宽 2 / 1.8 / 1.55；6 个分支色按一级分支顺序循环，后代继承。
- 头部：`MINDMAP · RIGHT` 或 `MINDMAP · BOTH` 徽标 + 裸 key `mindmap`。
- 卡片主体是 `role=region`、`tabIndex=0`、`overflowX:auto` 的滚动区；SVG `width:100%`、`maxWidth=W`、`minWidth=ceil(0.88W)`。容器窄时横向滚动，不把字缩到 0.88 倍以下。
- 深色主题：节点填充、边框与文字使用 DSH 主题变量与 `color-mix`；分支线用 6 色固定调色板，明暗主题均已截图检查。

## 关闭与回退

- 关闭「脑图」开关时，Client 返回原始 fence；Host 提示改用嵌套 Markdown 列表。
- 畸形、超限或自然宽度超过 1450px 时同样返回原始 fence。预览弹层使用短样例，不受宽度回退影响。
- 预览：插件页脑图行可打开 `SAMPLES.mindmap`；缩略图展示单侧向右的结构。

## 复制

- **复制大纲**：`mindmapMarkdown(root)` 把当前树写成 XMind 可识别的 Markdown：第一行
  `# 根`，子节点用 `-` 列表按层级缩进。点击后依次尝试
  `navigator.clipboard.writeText` 与 `textarea + execCommand('copy')`，按钮短暂显示
  「已复制」。在 XMind 桌面/网页版把文本粘到画布，会变成可编辑主题；官方规则见
  [Markdown to Mind Map](https://xmind.com/user-guide/markdown-to-mind-map)。
- **复制图片**：把当前布局的 SVG 按 `min(2, 1800 / W)` 倍渲成 PNG。先走
  `POST api/presentation-modes/clipboard`（Desktop 由 Electron 写系统剪贴板，并在
  `~/.dsh/outbox/presentation-modes/` 留一份），再尝试浏览器 `ClipboardItem`，再退回
  outbox 提示或下载 `mindmap.png`。图片粘进 XMind 只能作为图片，不能编辑节点。
- 两种复制都来自同一棵树；图片使用当前「脑图布局」，大纲与布局无关。
- SVG 转 PNG 时会把 Chromium 的 `color(srgb …)` 转回 `rgb()`，并移除克隆节点上未解析的
  内联 `fill` / `stroke`，否则脱离页面的 SVG 会把分支配色画成黑色。

## 范围

展示是静态只读 SVG：不做折叠、缩放、拖拽、节点编辑、XMind 文件导入或原生 `.xmind` 导出。
已提供「复制大纲」（XMind 可编辑主题）与「复制图片」（PNG）；它只借用 XMind 的视觉语言
（居中/单侧、分支色、曲线），不是 `.xmind` 兼容实现。
