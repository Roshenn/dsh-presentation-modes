# AGENTS.md — 本仓库的 agent 工作约定

面向在这个仓库里干活的 agent。规则只约束本仓库；与用户当次指令冲突时以用户指令为准。

## 1. 改动后立即提交

- 动了 `lib/`、`cordis.patch.yml`、`package.json`、`README*`、`CHANGELOG.md`、`docs/`、`locale/` 之后，验证通过就 commit，不等用户说「提交」。
- 一个逻辑改动一个 commit；Conventional Commits，标题 <72 字符，正文写清「为什么」。

```
<type>(<scope>): <一句话说清做了什么>

- 改了什么（文件 / 行为）
- 为什么（触发的问题或需求）
- 验证方式（命令 + 结果）
```

`type`：`feat` / `fix` / `docs` / `refactor` / `perf` / `test` / `build` / `chore`。
`scope` 常用：`host`（`lib/index.js`）、`client`（`lib/client.js`）、`docs`、`release`。

## 2. 提交前必做

1. `node --check lib/index.js && node --check lib/client.js`。
2. 改动涉及行为时，用 mock 上下文跑一遍 `apply()`，确认工具、路由与 slot 注册不抛错（见 `docs/DETAIL.md` 的实现说明）。
3. 升 `package.json` 版本号并写 `CHANGELOG.md`。
4. `git status --short` 看一眼；只 `git add` 自己动过的文件，不要 `git add -A`。

## 3. 边界

- **图片生成不在本包内**：出图走 `figure-gen` skill（drawio / GLM / 手绘渲染器），本仓库只负责会话内四种形态。
- 不引入运行时依赖；`lib/` 保持可直接加载的 ESM。
- Host 改动通常需要重启宿主；Client 改动刷新页面即可。
- 状态文件在用户目录（`~/.dsh/storages/presentation-modes/`），不要提交进仓库。

## 4. 发布

- 版本号与 CHANGELOG 一起提；推 `main` 后如需 GitHub Release，附预构建 tarball（可选）。
- 仓库需保留 `dsh-plugin` topic，市场索引依赖它。
