# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.13.1] - 2026-12-27

### Changed

- Declare compatibility with DSH 0.4.0: `engines.dsh` now also accepts
  `>=0.4.0-rc.1 <0.5.0-0` alongside the existing `0.3.x` ranges, and the READMEs
  name the `0.4.x` line as supported. No runtime or fence behavior changed;
  `npm test` (49 tests) passes.

## [0.13.0] - 2026-12-21

### Changed

- Remove the **转正 / LAB** maturity badges from the plugin settings. All six modes are now
  presented as first-class features: each row has only its name, description and switch, and the
  settings summary reports just `N / 6 个交互方式开启` (no graduation count). `META.graduated`
  and its summary logic are gone; Compare and Mind map no longer carry a `LAB` badge.
- The checklist card header badge changes from `LAB` to `CHECKLIST`, matching the other card
  badges (`MATRIX`, `FLOW`, `BOARD`, `COMPARE`, `MINDMAP`). Docs and the settings/checklist
  screenshots are updated.

## [0.12.1] - 2026-12-21

### Fixed

- **Copy outline now writes a tab-indented plain-text tree** (root included, one tab per depth,
  one line per node, no blank lines and no trailing newline) instead of Markdown. XMind 2021
  treats pasted Markdown as plain text, keeping `#` / `-` and chaining every line under the
  previous one; the tab outline is pasted as the intended hierarchy in both the map and Outliner.
- Docs explain that empty rows seen in XMind's Outliner come from an existing empty root or empty
  child topic in the target map, not from the clipboard payload. Clear those target topics before
  pasting; the full outline is attached below the current topic.

## [0.12.0] - 2026-12-21

### Added

- **Mind map copy actions**: the card header now has **复制大纲** and **复制图片** buttons.
  Copy outline converts the tree to XMind-ready Markdown (`#` central topic plus nested `-` items)
  and writes it to the clipboard, so pasting into XMind yields editable topics. Copy image
  rasterises the current SVG to PNG through the existing Host clipboard route (native Electron
  clipboard plus outbox), with browser-clipboard and download fallbacks.
- SVG export now normalises Chromium's `color(srgb …)` computed colours to `rgb()` and drops
  unresolved inline fill/stroke declarations from cloned nodes, so exported mind maps keep their
  branch colours instead of turning the capsules black.

## [0.11.0] - 2026-12-21

### Added

- **Mind map mode** (`mindmap` fence): a single-root indented outline renders as a static SVG mind
  map. `- ` / `* ` bullets are optional; the parser caps one root, eight first-level branches,
  30 nodes and depth 3. Malformed or oversized input falls back to the raw fence. No new runtime
  dependency, route or model call.
- **Global mind map layout**: the plugin page has a "Mind map layout" setting — single-sided,
  right-only (the default) or two-sided, balanced. It applies immediately and persists in
  client-side `localStorage`; the fence carries no layout parameter. Headers show
  `MINDMAP · RIGHT` / `MINDMAP · BOTH` plus the bare `mindmap` key.
- The settings row includes a thumbnail and live preview. `docs/MINDMAP.md`,
  `test/mindmap.test.mjs` and both READMEs cover syntax, limits, both layouts, fallbacks and the
  global setting.

### Changed

- Mode metadata is now six across the Host prompt, Client catalog, locales, READMEs and the
  global `AGENTS.md` presentation table. The new mode starts enabled by default.

## [0.10.1] - 2026-12-21

### Changed

- **Card headers**: the right-hand note on matrix, flow, labboard and compare now shows only the
  bare key (`matrix`, `flow`, `labboard`, `compare`) instead of `fence · key`. Checklist keeps
  its progress in that slot; `fence · …` remains in the settings page and docs.

## [0.10.0] - 2026-12-21

### Changed

- **Card headers**: removed the title text from all five presentation cards. A header now shows
  only its badge (`MATRIX`, `FLOW · …`, `LAB`, `BOARD`, `COMPARE`), the `fence · …` note or
  checklist progress, and any action buttons. The fixed Chinese titles and the checklist
  `title:` line are no longer rendered; the checklist docs and examples were updated to match.

## [0.9.0] - 2026-12-20

### Added

- **Flow chains**: write a whole chain on one line (`A -> B -> C -> D | label`). Each hop
  becomes its own node and edge; a trailing `|` / `:` label belongs only to the last hop (or
  to every edge of a final fan-out), and target lists (`&`, `,`, `+`, `、`) fan out at any
  hop. The label is cut before arrow tokenisation, so labels may themselves contain arrows,
  pipes or colons.
- Parenthesised markers now protect arrows, colons and commas (`计划与校验(预览=提交)`), and
  markers no longer split a node's identity. Chain/fan-out recognition uses an explicit
  per-hop scanner instead of one arrow regex.
- **Layered layout** has a two-band mode for 4–6 depth columns (4→3+1, 5→3+2, 6→3+3), so the
  five-column example renders 618px wide at 1:1 instead of 1042px at 0.65 scale. Node rows
  align to upstream/downstream neighbours and remain stable when input lines are reordered.
- Regression suite (`node --test test/*.test.mjs`) covering chains, labels, wrapping, every
  layout kind, label collision, band routing, input-order determinism, arrow endpoints and
  the animation schedule.

### Fixed

- **Flow recognition / display** (reported screenshot): `拖拽 / 表单 / 键盘 -> 语义命令 ->
  计划与校验(预览=提交) -> 有效文档 | 二次事务` was collapsed into one node whose text was
  an arrow chain, and `预览=提交` was swallowed as name text. It now parses into 6 nodes and
  5 edges; `二次事务` labels the final `计划与校验 → 有效文档` hop.
- Edge labels no longer sit on the stroke or under the looping packet: placement tries
  normal-offset positions on both sides at several points along the edge and rejects nodes,
  labels, all edge paths and arrowheads. Dense graphs that exhaust those candidates scan the
  free canvas for the nearest clear slot, falling back to the least-overlapping box only if
  none exists. Paint order is now paths → dots → nodes → labels.
- `长卷 / 篇幕 / 章级点图` no longer wraps to a one-character `图` line, and label wrapping
  gets the same CJK orphan guard.
- The flow card header showed the raw internal slot name `conversation.chat.markdown.fence`;
  it now shows `fence · flow`.
- Cross-column skip edges and cross-band joins are routed around non-endpoint nodes: a top
  lane, a gutter beside a blocked end, a bottom lane below all boxes, a gap cubic, or a
  side-gutter polyline. A blocked top lane no longer falls back to an unchecked bow through
  the lower band. `radial` now requires a pure hub-and-spoke star; extra chords stay
  `layered` instead of being drawn straight through the hub.
- Ring labels use the true curve midpoint (not the control point), ring/radial arrowheads
  end on the target box boundary, each card has a unique arrow marker id, and a redraw
  removes a stale marker before drawing.
- Edge draw-in waits for its destination node (`edgeStart >= nodeStart[target] − EDGE_DRAW`),
  so an arrowhead is not stamped at empty space for most of a second.
- A 2-node cycle (`A -> B -> A`, now reachable thanks to chain syntax) classifies as `ring`
  instead of a 9-column layered fallback. Malformed arrow runs anywhere on a line (`A -> B
  ---> C`, `A ==> B`, `A ->> B`) reject the whole line, while the same punctuation inside a
  label remains literal. Identical repeated edges are deduped, and degree / chain recognition
  counts distinct neighbours so duplicate lines or a second label cannot fake a radial hub or
  hide a folded chain.

## [0.8.0] - 2026-12-16

### Changed

- **Matrix**: dimensions no longer share one equal `1fr` track. The comparison matrix now uses native `table-layout: auto` with responsive minimum-width floors, so short columns such as `优先级` shrink to their content and long columns receive the freed width. Existing wrapping is preserved, the card does not scroll horizontally at tested widths, and headers / row names use table semantics.

## [0.7.1] - 2026-12-15

### Fixed

- **Flow**: tall TREE diagrams no longer shrink to fit the 320px SVG height cap, which reduced 13px labels to roughly 5px. The SVG now keeps its natural height inside a 420px scroll viewport; a bottom fade and "向下滚动查看全部" hint appear until the reader reaches the end. The viewport is keyboard-focusable with a visible brand focus ring. Wide diagrams still fit the card width.

## [0.7.0] - 2026-12-15

### Added

- **Compare mode** (`compare` fence): `before:` / `after:` absolute image paths with optional captions render as a vertical red BEFORE / green AFTER evidence sheet. The client reuses DSH's authenticated `api/file?path=` image route; no new Host route and no runtime dependency.
- The settings page has a fifth toggle and thumbnail. When the mode is disabled, a side is missing, a path is not absolute, or the fence is still streaming, `compare` falls back to the raw code block. The client warns when loaded images differ in width by more than 1px and shows the path if an image fails to load.
- Screenshot skill integration: `scripts/compare_sheet.py` requires equal pixel widths, copies both frames to `~/.dsh/outbox/compare/<YYYY-MM-DD>-<slug>/`, writes a manifest, and prints the fence.

### Changed

- Mode count, locales, package description, both READMEs and `docs/DETAIL.md` now describe five modes.

## [0.6.1] - 2026-12-15

### Fixed

- **Matrix**: cells no longer use single-line `overflow: hidden` / `text-overflow: ellipsis`; long cell text and long candidate names wrap inside their columns and rows grow vertically instead of clipping.
- **Flow**: node names and markers wrap to the box width with the boxes growing vertically, replacing the 12-character `…` truncation. Edge labels also wrap, stay inside the column gap, get a background halo, and are staggered along their edges to avoid colliding, so long or crossing labels remain complete and no longer paint over node text or each other.

## [0.6.0] - 2026-12-15

### Removed

- The **看板 / Board** conversation view (`conversation.view`, id `lab-board`) and its
  four-second polling of the session's last `todo_write` state. The board stays available
  as the `labboard` fence and its per-mode switch; the tab duplicated the todo list
  without adding a decision aid.
- Host route `POST /api/presentation-modes/board` and the `sessions` injection that only
  that route used.

### Changed

- The board mode row in the plugin settings now reads `fence · labboard` and describes
  the fence; both READMEs and `docs/DETAIL.md` describe the fence only.
- Storefront screenshots: both READMEs and `screenshots.json` use
  `assets/screenshots/board-fence.png` in place of the removed `board-view.png`.

## [0.5.1] - 2026-12-14

### Added

- Plugin icon: the selected **对话气泡四式** artwork (variant C) replaces the old
  `assets/icon.svg`. `package.json` now declares a top-level `icon` pointing at
  `./assets/icon.svg`, and the `./icon` export makes the same file reachable by
  package specifier.

## [0.5.0] - 2026-12-14

### Added

- Host route `POST /api/presentation-modes/clipboard`: parks the PNG in
  `~/.dsh/outbox/presentation-modes/` and, inside Desktop, writes the OS clipboard
  natively through Electron's `clipboard.writeImage`. That path works on both Windows
  (CF_DIB) and macOS (NSPasteboard) and reaches apps that ignore the browser's
  `image/png` clipboard entry.

### Changed

- 复制 now asks the Host first, then falls back to the browser clipboard, then to an
  "已存到 outbox" notice, and only then to downloading `flow.png`.

## [0.4.0] - 2026-12-14

### Added

- **复制** on the flow card: rasterises the diagram to PNG (2x, theme background) and
  writes it to the clipboard, so it pastes straight into an article or another chat. When
  the clipboard is unavailable or denied it downloads `flow.png` instead.
- **动图** on the flow card: records one loop of the draw-in plus packet cycle off-screen
  and downloads it as a looping `flow.gif` (8–10 fps, median-cut palette, no dependency).

### Notes

- No browser accepts an animated image through `navigator.clipboard.write`, so the
  animated result is a download rather than a paste. The copy button is the settled frame.
- Both paths inline the computed colours and fonts first; a serialized SVG is detached
  from the page CSS and its `--dsw-*` tokens would render as black-on-white.

## [0.3.0] - 2026-12-14

### Added

- Five auto-selected structures, chosen from the shape of the graph alone — no fence
  keyword: `tree` when a node branches and nothing merges, `ring` when the edges close
  into a cycle, `radial` when one node fans out to four or more, `folded` when a single
  chain runs past five hops, `layered` as the fallback. The card badge names the one
  that won.
- Node markers: `网关(入口)` renders 入口 as a caption under the name instead of part of
  it. Reserved words take a tone — 入口/开始, 失败/异常/阻塞, 结束/完成, 异步/可选 —
  anything else stays a neutral caption.

### Changed

- Edge labels paint above the node boxes, and an edge that skips a whole column bows
  below the row so it is not hidden behind the boxes it passes.
- Small diagrams no longer scale past their natural width.

## [0.2.0] - 2026-12-14

### Added

- Animated `flow` diagrams: nodes fade in and edges draw in topological order, then a
  packet travels along each edge. The fence suffix `loop` / `once` / `static` overrides
  the plugin-page setting (关 / 单次 / 循环, default 循环). Browser APIs only — no
  runtime dependency, no build step.

### Changed

- A `flow` fence renders its raw code block while the message streams and the diagram
  only once it settles, the same contract Chat's `math` layer uses. Previously the
  diagram re-laid itself out on every streaming delta.
- Loop motion paints the finished diagram under `prefers-reduced-motion: reduce`,
  stops accumulating time while the card is off screen, and offers a pause control in
  the card header.

## [0.1.4] - 2026-12-14

### Changed

- Install docs point at the npm package (`dsh-presentation-modes@latest`) instead of a pinned tag;
  the GitHub fallback uses `github:Roshenn/dsh-presentation-modes#semver:*`, which always resolves to
  the highest release tag.
- Update section: a registry spec gets the in-app **Update** button; the floating GitHub spec never
  needs editing for a new release.

## [0.1.3] - 2026-12-14

### Changed

- Document every supported install path — Plugins page, `dsh plugin add`, dsh.market,
  and a linked path install — plus the tag-pinned update and uninstall commands.
- Tighten `engines.dsh` from the open `>=0.3.0-rc.1` to
  `>=0.3.0-rc.1 <0.4.0-0 || >=0.3.1-rc.1 <0.4.0-0`, so a future `0.4` release is
  refused instead of loading against a breaking API.

### Added

- A versioning section (SemVer, release tags, DSH compatibility range) in both READMEs.

## [0.1.2] - 2026-12-14

### Fixed

- Board fence header now says `fence · labboard` instead of the unrelated
  `conversation.view` label.

## [0.1.1] - 2026-12-14

### Added

- Storefront screenshots under `assets/screenshots/` and `screenshots.json`:
  matrix, flow, checklist, board view and the per-mode switches.
- Bilingual README screenshot section.

## [0.1.0] - 2026-12-14

First public release. Consolidates the locally developed plugin into a
standalone bundle; image generation is intentionally out of scope.

### Added

- Host half (`lib/index.js`, no build step): per-assembly prompt block listing
  the enabled modes with their fence syntax and fallback; mode state stored in
  `~/.dsh/storages/presentation-modes/enabled.json`.
- HTTP routes `GET/POST /api/presentation-modes/enabled` (mode state) and
  `POST /api/presentation-modes/board` (fold a live session's `todo_write` into
  board columns).
- Client half (`lib/client.js`, no build step): fence layers for `matrix`,
  `flow`, `checklist`, `labboard`; one configuration page under Plugins; one
  Conversation view (`lab-board`).
- Comparison matrix renderer: `dims:` / candidate rows / optional `verdict:`
  and `reverse:`, rendered as a table with a verdict bar; falls back to the raw
  code block when the shape is invalid.
- Flow renderer: `A -> B | label`, `-->` dashed edges, `&` / `,` / `+` fan-out,
  inline SVG.
- Checklist renderer: `title:` + `# group` + five states
  (`[x] [~] [!] [-] [ ]`), progress bar, read-only.
- Board renderer: `# column` + `title | note`, plus a three-column conversation
  view that reads the session's last todo event every 4 seconds.
- Per-mode toggles: disabling a mode removes it from the Host block and hides
  its renderer, with the documented fallback.
- Zero runtime dependencies; plain ESM, no build step.

### Notes

- Judgement (which shape fits which conclusion) lives in the user's
  `AGENTS.md`; this plugin only supplies the syntax and the renderers.
- Image generation is not part of this package.
