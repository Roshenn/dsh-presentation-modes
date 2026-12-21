/** Host half of dsh-presentation-modes: per-assembly prompt block and mode state. */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const inject = ['connection', 'systemPrompt'];

const STATE_DIR = join(homedir(), '.dsh', 'storages', 'presentation-modes');
const STATE_FILE = join(STATE_DIR, 'enabled.json');
const OUTBOX_DIR = join(homedir(), '.dsh', 'outbox', 'presentation-modes');
const MODE_KEYS = ['matrix', 'flow', 'board', 'checklist', 'compare', 'mindmap'];
const MODE_NAMES = { matrix: 'matrix', flow: 'flow', board: 'board', checklist: 'checklist', compare: 'compare', mindmap: 'mindmap' };

function readFlags() {
  try {
    const parsed = JSON.parse(readFileSync(STATE_FILE, 'utf8'));
    if (parsed && typeof parsed === 'object') return parsed;
  } catch (e) {}
  return {};
}

function writeFlags(flags) {
  try {
    mkdirSync(STATE_DIR, { recursive: true });
    writeFileSync(STATE_FILE, JSON.stringify(flags, null, 2), 'utf8');
    return true;
  } catch (e) {
    return false;
  }
}

function enabled(key) {
  const flags = readFlags();
  if (flags[key] === true) return true;
  if (flags[key] === false) return false;
  return true;
}

const MODE_LINES = {
  matrix: '- 对比矩阵：```matrix 里写 `dims: A | B | C`，候选行 `名称: 值 | 值`，可选 `verdict:` / `reverse:`；关闭时用 markdown 四块表',
  flow: '- 流程图：```flow 里写 `A -> B | 标签`，一行可连续 `A -> B -> C | 标签`（行末标签只贴最后一条边；`-->` 虚线，`&` 一对多；节点可加标记如 `网关(入口)`；树/环/径向/长链折叠/分层按图自动选，宽分层图会折两行保持字号，不用写关键字；需要静态图时写成 ```flow static）；关闭时用有序列表',
  board: '- 看板：```labboard 里写 `# 列名` + `标题 | 说明`；关闭时用两列表格',
  checklist: '- 清单：```checklist 里写 `# 分组` + `- [x]/[~]/[!]/[-]/[ ] 条目`；关闭时用 `- [ ]` 列表',
  compare: '- 对比图：```compare 里写 `before: <绝对路径> | <caption>` 和 `after: <绝对路径> | <caption>`；一次只放一对图，caption 写可观察差异；关闭时用两张 markdown 图 + 一行结论',
  mindmap: '- 脑图：```mindmap 里写单根缩进大纲（根一行，子节点缩进；`-`/`*` 可省；1–8 个一级分支、≤30 节点、层级 ≤3）；渲染成静态 SVG，布局由插件设置里的「脑图布局」决定（默认单侧向右，可切双侧平衡）；关闭时用嵌套 Markdown 列表',
};

function enabledLine() {
  const on = MODE_KEYS.filter((k) => enabled(k));
  if (!on.length) return '可用表达形态：无（插件里全部关闭）。只用文字回答，不要写 fence。';
  return '可用表达形态（插件实时开关；不在列表 = 已关闭，走其回退）：\n' + on.map((k) => MODE_LINES[k]).join('\n');
}

function json(data) {
  return Response.json(data, { headers: { 'cache-control': 'no-store' } });
}

export function apply(ctx) {

  ctx.effect(() => {
    try {
      return ctx.connection.fetch.register({
        path: '/api/presentation-modes/enabled',
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: async (request) => {
          let body = {};
          try { body = await request.json(); } catch (e) { body = {}; }
          if (body && body.flags && typeof body.flags === 'object') {
            const clean = {};
            for (const k of MODE_KEYS) clean[k] = body.flags[k] !== false;
            const ok = writeFlags(clean);
            return json({ ok: ok, flags: clean });
          }
          const flags = readFlags();
          const out = {};
          for (const k of MODE_KEYS) out[k] = flags[k] !== false;
          return json({ ok: true, flags: out });
        },
      }, 'presentation-modes: enabled route');
    } catch (err) {
      console.warn('[presentation-modes] enabled route unavailable:', err && err.message);
      return () => {};
    }
  });

  /* Desktop clipboard: the browser can only put an image/png Blob on the clipboard,
     which several apps ignore. The Host runs inside Electron, so it can write the OS
     clipboard natively (Windows CF_DIB / macOS NSPasteboard) after parking the PNG in
     ~/.dsh/outbox/presentation-modes/. Without Electron the file is still written and
     the Client falls back to the browser clipboard. */
  ctx.effect(() => {
    try {
      return ctx.connection.fetch.register({
        path: '/api/presentation-modes/clipboard',
        methods: ['POST'],
        requestBody: 'buffered',
        fetch: async (request) => {
          try {
            const buf = Buffer.from(await request.arrayBuffer());
            if (!buf.length) return json({ ok: false, error: 'empty-body' });
            mkdirSync(OUTBOX_DIR, { recursive: true });
            const file = join(OUTBOX_DIR, 'flow-' + new Date().toISOString().replace(/[:.]/g, '-') + '.png');
            writeFileSync(file, buf);
            let via = 'file';
            if (process.versions && process.versions.electron) {
              try {
                const mod = await import('electron');
                const electron = mod && mod.default ? mod.default : mod;
                const image = electron.nativeImage.createFromBuffer(buf);
                if (image && !image.isEmpty()) {
                  electron.clipboard.writeImage(image);
                  via = 'electron';
                }
              } catch (e) { via = 'file'; }
            }
            return json({ ok: true, path: file, via: via, bytes: buf.length });
          } catch (err) {
            return json({ ok: false, error: String((err && err.message) || err) });
          }
        },
      }, 'presentation-modes: clipboard route');
    } catch (err) {
      console.warn('[presentation-modes] clipboard route unavailable:', err && err.message);
      return () => {};
    }
  });

  ctx.effect(() => ctx.systemPrompt.section({
    name: 'presentation-modes/enabled',
    order: 950,
    text: () => enabledLine(),
  }));
}
