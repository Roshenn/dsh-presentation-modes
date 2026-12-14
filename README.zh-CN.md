# dsh-presentation-modes

DeepSeek Harness（dsh）插件：四种会话内表达方式 —— 对比矩阵、流程图、清单、交付看板。模型选形状，插件把它渲染成组件，而不是一大段平铺文字。

<p>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License"></a>
  <img src="https://img.shields.io/badge/dsh-%3E%3D0.3.0--rc.1-4B32C3?style=flat-square" alt="dsh engines">
  <img src="https://img.shields.io/badge/node-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/modes-4-black?style=flat-square" alt="Modes">
</p>

[English](./README.md)

## 为什么需要它

一段长回答，如果内容本身是「几个候选项的对照」「几个环节的先后」「一批事项的状态」「几组横向归类」，最终往往只剩下散文和项目符号。读者要在脑子里重新搭结构，模型也要每轮用文字重复同一套结构。

这个插件给模型四种可以用 fence 直接写出来的形状：Client 半把每个 fence 变成组件，Host 半在每次装配时告诉模型哪些形态开着、语法是什么。**整个渲染不调用模型**——组件用的就是回答里已有的文字。

## 截图

![对比矩阵](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/matrix.png)
![流程图](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/flow.png)
![清单](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/checklist.png)
![看板视图](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/board-view.png)
![开关](https://raw.githubusercontent.com/Roshenn/dsh-presentation-modes/main/assets/screenshots/settings.png)

## 形态

| 形态 | fence | 画成什么 | 关闭时退回 |
| --- | --- | --- | --- |
| 对比矩阵 | ` ```matrix ` | 候选 × 维度表 + 胜负条 + 反向条件 | markdown 四块表 |
| 流程图 | ` ```flow ` | 方框与箭头，支持虚线与一对多 | 有序列表 |
| 清单 | ` ```checklist ` | 分组条目 + 五态图标 + 进度条（只读） | `- [ ]` 列表 |
| 看板 | ` ```labboard ` + 会话「看板」视图 | 三列卡片；视图读实时 `todo_write` | 两列表格 |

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

### 流程图

````text
```flow
提交 -> 评审 | 1 天
评审 --> 打回 | 失败
评审 -> 合并 | 通过
合并 -> 发布 & 通知
```
````

### 清单

````text
```checklist
title: 上线前检查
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

看板还有一个独立的会话视图页签：把当前会话最后一条 `todo_write` 折成三列，每 4 秒刷新一次。

## 安装

暂未发布到 npm，直接从仓库安装：

```sh
dsh plugin --profile web add github:Roshenn/dsh-presentation-modes
```

或克隆后按路径安装：

```sh
git clone git@github.com:Roshenn/dsh-presentation-modes.git
dsh plugin --profile web add /path/to/dsh-presentation-modes
```

然后重启或重载宿主，在「插件」页启用 **Presentation Modes**。

## 开关

插件页有每种形态一个开关。开关对客户端立即生效，并持久化到：

```
~/.dsh/storages/presentation-modes/enabled.json
```

- Host 在每次装配时重新生成注入块：开着的形态连同语法与回退一起列出，关掉的不再出现，模型也就不会以为还能用。
- Client 在开关关闭时隐藏渲染器，fence 退回普通代码块（或文档写明的回退）。
- 默认全部开启。

## 实现

```
AGENTS.md（判据：什么形状合身）
        │
Host 半   lib/index.js   → 每次装配的注入块、开关状态、HTTP 路由
Client 半 lib/client.js  → fence → 组件、配置页、看板视图
```

- **不调模型、不联网、零依赖**：Host 只注入文字、读写一个 JSON 开关文件；Client 只注册 fence 层与一个会话视图。
- **Host 路由**：`GET/POST /api/presentation-modes/enabled`（开关状态）、`POST /api/presentation-modes/board`（为看板视图折叠实时会话的 todo）。
- **状态文件**是纯 JSON，可以手改；文件不存在时视为全部开启。

## 环境要求

- DeepSeek Harness `0.3.0-rc.1` 或更新
- Node.js 20 或更新

## 许可

MIT
