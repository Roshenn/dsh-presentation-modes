window.__ModuleLoader__.load({
  id: 'dsh-presentation-modes',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const T = {
      bg: 'var(--dsw-alias-bg-layer-1)',
      bg2: 'var(--dsw-alias-bg-layer-2)',
      line: 'var(--dsw-alias-border-l1)',
      line2: 'var(--dsw-alias-border-l2)',
      ink: 'var(--dsw-alias-label-primary)',
      dim: 'var(--dsw-alias-label-secondary)',
      brand: 'var(--dsw-alias-brand-primary)',
      ok: 'var(--dsw-alias-state-success-primary)',
      err: 'var(--dsw-alias-state-error-primary)',
    };
    const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

    const S = {
      wrap: { border: '1px solid ' + T.line, borderRadius: 10, overflow: 'hidden', margin: '10px 0', background: T.bg },
      head: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, rowGap: 6, padding: '9px 13px', borderBottom: '1px solid ' + T.line },
      badge: { font: '700 10px/1 -apple-system, sans-serif', letterSpacing: '0.08em', color: T.brand, border: '1px solid ' + T.brand, borderRadius: 999, padding: '3px 7px' },
      note: { color: T.dim, fontSize: 12, marginLeft: 'auto' },
      body: { padding: '12px 13px' },
      opt: { display: 'flex', gap: 9, alignItems: 'center', width: '100%', textAlign: 'left', padding: '9px 11px', border: '1px solid ' + T.line, borderRadius: 8, background: 'transparent', color: T.ink, cursor: 'pointer', marginBottom: 7, font: 'inherit' },
      optOn: { display: 'flex', gap: 9, alignItems: 'center', width: '100%', textAlign: 'left', padding: '9px 11px', border: '1px solid ' + T.brand, borderRadius: 8, background: T.bg2, color: T.ink, cursor: 'pointer', marginBottom: 7, font: 'inherit', boxShadow: 'inset 0 0 0 1px ' + T.brand },
      key: { font: '600 11px/16px ' + MONO, color: T.dim, width: 18, flex: '0 0 18px' },
      foot: { display: 'flex', alignItems: 'center', gap: 10, padding: '9px 13px', borderTop: '1px solid ' + T.line, color: T.dim, fontSize: 12 },
      btn: { border: '1px solid ' + T.line2, background: T.bg, color: T.ink, borderRadius: 7, padding: '5px 11px', font: 'inherit', fontSize: 12, cursor: 'pointer' },
      btnOff: { border: '1px solid ' + T.line, background: T.bg, color: T.dim, borderRadius: 7, padding: '5px 11px', font: 'inherit', fontSize: 12, cursor: 'default' },
      btnOn: { border: '1px solid ' + T.brand, background: T.bg2, color: T.brand, borderRadius: 7, padding: '5px 11px', font: 'inherit', fontSize: 12, cursor: 'pointer' },
      err: { padding: '10px 13px', color: T.err, fontSize: 12 },
      hunk: { border: '1px solid ' + T.line, borderRadius: 8, marginBottom: 8, overflow: 'hidden' },
      hunkHead: { display: 'flex', gap: 8, alignItems: 'center', padding: '7px 10px', background: T.bg2, font: '600 11px/16px ' + MONO, color: T.dim, cursor: 'pointer' },
      line: { font: '11.5px/17px ' + MONO, padding: '0 10px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' },
    };

    /* The slot hands each phase a block; block.args is a lazy PartialArguments
       reader (fields are read with value(key)), never a parsed plain object.
       A result block also keeps the recorded call JSON in block.call.argsRaw,
       a started block keeps it in block.argsRaw. Read every source and keep the
       first answer, so a partial reader never hides a settled argument. */
    function head(note, badge, tail) {
      return h('div', { style: S.head },
        h('span', { style: S.badge }, badge || 'LAB'),
        note ? h('span', { style: S.note }, note) : null,
        tail || null);
    }

    /* ---------------------------------------------- 1. flow fence */
    function isParenOpen(ch) { return ch === '(' || ch === '（'; }
    function isParenClose(ch) { return ch === ')' || ch === '）'; }

    /* Arrow tokens are single-hop delimiters. Reject malformed runs such as
       `--->` or `==>` instead of silently turning half of the run into a node. */
    function arrowAt(s, i) {
      let op = null;
      if (s.startsWith('-->', i)) op = '-->';
      else if (s.startsWith('->', i)) op = '->';
      else if (s.startsWith('=>', i)) op = '=>';
      if (!op) return null;
      const before = i > 0 ? s[i - 1] : '';
      const after = s[i + op.length] || '';
      if (before === '-' || before === '=' || before === '>') return null;
      if (after === '-' || after === '>' || after === '=') return null;
      return op;
    }

    /* A run of arrow-like punctuation that is not exactly `->`, `-->` or `=>`
       is malformed (`--->`, `==>`, `->>` ...). Return its length. */
    function badArrowLength(s, i) {
      let j = i;
      while (j < s.length && '-=<>'.indexOf(s[j]) >= 0) j++;
      if (j - i < 2) return 0;
      const run = s.slice(i, j);
      if (run.indexOf('>') < 0) return 0;
      if (run === '->' || run === '-->' || run === '=>') return 0;
      return j - i;
    }

    /* Split a line into arrow-delimited hops. Parenthesised node text (markers
       such as `计划与校验(预览=提交)`) may itself contain arrows or separators. */
    function scanHops(s) {
      const segs = [], ops = [];
      let buf = '', depth = 0, firstEnd = -1, invalid = false;
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (isParenOpen(ch)) { depth++; buf += ch; continue; }
        if (isParenClose(ch)) { if (depth > 0) depth--; buf += ch; continue; }
        if (depth === 0) {
          const op = arrowAt(s, i);
          if (op) {
            if (firstEnd < 0) firstEnd = i + op.length;
            segs.push(buf.trim()); ops.push(op); buf = ''; i += op.length - 1; continue;
          }
          const bad = badArrowLength(s, i);
          if (bad) {
            invalid = true;
            buf += s.slice(i, i + bad);
            i += bad - 1;
            continue;
          }
        }
        buf += ch;
      }
      segs.push(buf.trim());
      return { segs: segs, ops: ops, firstEnd: firstEnd, invalid: invalid };
    }

    function splitTargets(s) {
      const out = [];
      let buf = '', depth = 0;
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (isParenOpen(ch)) { depth++; buf += ch; }
        else if (isParenClose(ch)) { if (depth > 0) depth--; buf += ch; }
        else if (depth === 0 && '&,+、'.indexOf(ch) >= 0) { out.push(buf.trim()); buf = ''; }
        else buf += ch;
      }
      out.push(buf.trim());
      return out.filter(Boolean);
    }

    /* The first top-level `|` or `:` after the first arrow starts the label;
       everything after it is literal, so a label may contain arrows or pipes. */
    function findLabelStart(s, from) {
      let depth = 0;
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if (isParenOpen(ch)) { depth++; continue; }
        if (isParenClose(ch)) { if (depth > 0) depth--; continue; }
        if (i >= from && depth === 0 && (ch === '|' || ch === ':')) return i;
      }
      return -1;
    }

    /* `网关(入口)` — a parenthesised tail is a marker on the node, not part of
       its name, so a node can be tagged without being renamed. */
    function parseNode(raw) {
      const s = String(raw || '').trim();
      const m = s.match(/^(.+?)\s*[（(]\s*([^()（）]+?)\s*[)）]\s*$/);
      if (!m) return { name: s, marker: '' };
      return { name: m[1].trim(), marker: m[2].trim() };
    }

    function parseFlow(code) {
      const names = [];
      const markers = [];
      const index = new Map();
      const edges = [];
      const seenEdges = new Set();
      const idOf = (raw) => {
        const token = String(raw || '').trim();
        if (!token) return -1;
        const parsed = parseNode(token);
        /* A marker is a caption, not part of a node's identity. */
        if (!index.has(parsed.name)) {
          index.set(parsed.name, names.length);
          names.push(parsed.name);
          markers.push(parsed.marker);
        }
        const id = index.get(parsed.name);
        if (!markers[id] && parsed.marker) markers[id] = parsed.marker;
        return id;
      };
      String(code || '').split('\n').forEach((raw) => {
        const line = raw.trim();
        if (!line || line.charAt(0) === '#') return;
        const pre = scanHops(line);
        if (pre.segs.length < 2) return;
        const labelStart = findLabelStart(line, pre.firstEnd);
        const head = labelStart >= 0 ? line.slice(0, labelStart).trim() : line;
        const label = labelStart >= 0 ? line.slice(labelStart + 1).trim() : '';
        const hops = scanHops(head);
        if (hops.invalid || hops.segs.length < 2 || hops.segs.some((part) => !part)) return;
        const groups = [hops.segs[0]];
        for (let i = 1; i < hops.segs.length; i++) {
          const group = splitTargets(hops.segs[i]);
          if (!group.length) return;
          groups.push(group);
        }
        let prev = [idOf(groups[0])];
        if (prev[0] < 0) return;
        for (let k = 1; k < groups.length; k++) {
          const targets = [];
          groups[k].forEach((t) => {
            const id = idOf(t);
            if (id >= 0 && targets.indexOf(id) === -1) targets.push(id);
          });
          const last = k === groups.length - 1;
          const dashed = hops.ops[k - 1] === '-->';
          prev.forEach((a) => targets.forEach((b) => {
            if (a === b) return;
            const edgeLabel = last ? label : '';
            const key = a + '|' + b + '|' + (dashed ? '1' : '0') + '|' + edgeLabel;
            if (seenEdges.has(key)) return;
            seenEdges.add(key);
            edges.push({ a: a, b: b, label: edgeLabel, dashed: dashed });
          }));
          prev = targets;
        }
      });
      return { names: names, markers: markers, edges: edges };
    }

    const NW = 150, NODE_MIN_H = 42, GX = 62, GY = 22, PAD = 22;
    const TREE_GAP_X = 26, TREE_GAP_Y = 58;
    const FOLD_ROW_GAP = 74;
    const BAND_GAP = 64;
    const NODE_FONT = 13, NODE_LINE = 16, NODE_PAD = 14;
    const MARKER_FONT = 9.5, MARKER_LINE = 12;
    const LABEL_FONT = 10.5, LABEL_LINE = 12;

    /* Text never gets truncated to fit a box: it wraps, and the node boxes grow
       vertically to match. Widths are estimated from the same 13px/9.5px display
       sizes the SVG uses, keeping a little slack on both sides of the text. */
    function charWidth(ch, size) {
      const c = ch.codePointAt(0);
      if ((c >= 0x2e80 && c <= 0x9fff) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xff00 && c <= 0xffef)) return size;
      if (c === 32) return size * 0.34;
      if (c >= 65 && c <= 90) return size * 0.72;
      if (c >= 97 && c <= 122) return size * 0.6;
      if (c >= 48 && c <= 57) return size * 0.62;
      if (c > 0x7f) return size * 0.95;
      return size * 0.5;
    }

    function textWidth(text, size) {
      let width = 0;
      for (const ch of String(text)) width += charWidth(ch, size);
      return width;
    }

    function wrapTokens(text) {
      const out = [];
      let buf = '';
      for (const ch of String(text)) {
        const c = ch.codePointAt(0);
        const cjk = (c >= 0x2e80 && c <= 0x9fff) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xff00 && c <= 0xffef) || (c >= 0x3000 && c <= 0x303f);
        if (ch === ' ' || ch === '\t' || ch === '\u00a0') {
          if (buf) { out.push(buf); buf = ''; }
          out.push(' ');
        } else if (cjk) {
          if (buf) { out.push(buf); buf = ''; }
          out.push(ch);
        } else {
          buf += ch;
        }
      }
      if (buf) out.push(buf);
      return out;
    }

    /* Greedy filling can strand one CJK character on its own last line
       (`长卷 / 篇幕 / 章级点` + `图`). Pull characters back from the previous
       line until the last line is substantial. Only CJK tails move, so spaces
       and Latin words are not reflowed. */
    function balanceCjkLines(seg, maxWidth, size) {
      for (let guard = 0; guard < 24 && seg.length > 1; guard++) {
        let li = seg.length - 2;
        while (li >= 0 && !seg[li].trim()) li--;
        if (li < 0) break;
        const prev = seg[li];
        const last = seg[li + 1];
        if (!last.trim() || textWidth(last, size) >= maxWidth * 0.4) break;
        const prevChars = Array.from(prev.trim());
        if (prevChars.length <= 2) break;
        const tail = prevChars[prevChars.length - 1];
        const code = tail.codePointAt(0);
        if (!(code >= 0x2e80 && code <= 0x9fff)) break;
        const lastChars = Array.from(last.trim());
        const first = lastChars[0] ? lastChars[0].codePointAt(0) : 0;
        if (!(first >= 0x2e80 && first <= 0x9fff)) break;
        seg[li] = prev.trimEnd().slice(0, -tail.length).trimEnd();
        seg[li + 1] = tail + last.trim();
      }
      return seg;
    }

    function wrapText(text, maxWidth, size) {
      const lines = [];
      String(text == null ? '' : text).split('\n').forEach((raw) => {
        const seg = [];
        let line = '';
        let width = 0;
        const pushLine = () => {
          if (line.trim()) seg.push(line.trim());
          line = '';
          width = 0;
        };
        const pushLongToken = (tok) => {
          let chunk = '';
          let chunkWidth = 0;
          for (const ch of tok) {
            const w = charWidth(ch, size);
            if (chunk && chunkWidth + w > maxWidth) {
              seg.push(chunk);
              chunk = '';
              chunkWidth = 0;
            }
            chunk += ch;
            chunkWidth += w;
          }
          if (chunk) { line = chunk; width = chunkWidth; }
        };
        wrapTokens(raw).forEach((tok) => {
          if (tok === ' ') {
            if (line) { line += ' '; width += size * 0.34; }
            return;
          }
          const w = textWidth(tok, size);
          if (width + w <= maxWidth) { line += tok; width += w; return; }
          pushLine();
          if (w > maxWidth) pushLongToken(tok);
          else { line = tok; width = w; }
        });
        pushLine();
        if (!raw.trim()) seg.push('');
        balanceCjkLines(seg, maxWidth, size);
        for (let i = 0; i < seg.length; i++) lines.push(seg[i]);
      });
      return lines.length ? lines : [''];
    }

    function nodeBlock(g, i) {
      const name = g.names[i] || '';
      const marker = (g.markers && g.markers[i]) || '';
      const maxText = NW - NODE_PAD * 2;
      const nameLines = wrapText(name, maxText, NODE_FONT);
      const markerLines = marker ? wrapText(marker, maxText, MARKER_FONT) : [];
      const nameH = (nameLines.length - 1) * NODE_LINE + NODE_FONT;
      const markerH = markerLines.length ? 3 + (markerLines.length - 1) * MARKER_LINE + MARKER_FONT : 0;
      return { nameLines: nameLines, markerLines: markerLines, visualH: nameH + markerH };
    }

    function flowSizing(g) {
      const blocks = [];
      let nh = NODE_MIN_H;
      for (let i = 0; i < g.names.length; i++) {
        const block = nodeBlock(g, i);
        blocks.push(block);
        nh = Math.max(nh, Math.ceil(block.visualH + 18));
      }
      return { nh: nh, blocks: blocks };
    }

    /* ------------------- structure: the graph picks the layout -------------------
       No keyword decides this. A cycle outranks everything; a hub outranks a chain;
       a long chain is folded before the generic pass can draw one monotonous row. */
    function topoOrder(g) {
      const n = g.names.length;
      const indeg = [];
      for (let i = 0; i < n; i++) indeg.push(0);
      for (let i = 0; i < g.edges.length; i++) indeg[g.edges[i].b]++;
      const seen = [], order = [], queue = [];
      for (let i = 0; i < n; i++) if (indeg[i] === 0) queue.push(i);
      while (queue.length) {
        const i = queue.shift();
        if (seen[i]) continue;
        seen[i] = true;
        order.push(i);
        for (let j = 0; j < g.edges.length; j++) {
          const e = g.edges[j];
          if (e.a === i) { indeg[e.b]--; if (indeg[e.b] === 0) queue.push(e.b); }
        }
      }
      for (let i = 0; i < n; i++) if (!seen[i]) order.push(i);
      return order;
    }

    function hasCycle(g) {
      const n = g.names.length;
      const indeg = [];
      for (let i = 0; i < n; i++) indeg.push(0);
      for (let i = 0; i < g.edges.length; i++) indeg[g.edges[i].b]++;
      const queue = [];
      let done = 0;
      for (let i = 0; i < n; i++) if (indeg[i] === 0) queue.push(i);
      while (queue.length) {
        const i = queue.shift();
        done++;
        for (let j = 0; j < g.edges.length; j++) {
          const e = g.edges[j];
          if (e.a === i && --indeg[e.b] === 0) queue.push(e.b);
        }
      }
      return done < n;
    }

    function classifyFlow(g) {
      const n = g.names.length;
      if (!g.edges.length) return 'layered';
      /* Degree and chain shape count distinct neighbours / pairs, so repeating
         an edge (or adding a second label on it) cannot fake a radial hub or
         hide a folded chain. */
      const outSets = [], inSets = [];
      for (let i = 0; i < n; i++) { outSets.push(new Set()); inSets.push(new Set()); }
      const pairs = new Set();
      for (let i = 0; i < g.edges.length; i++) {
        const e = g.edges[i];
        outSets[e.a].add(e.b); inSets[e.b].add(e.a);
        pairs.add(e.a + '>' + e.b);
      }
      let maxOut = 0, maxIn = 0;
      for (let i = 0; i < n; i++) { maxOut = Math.max(maxOut, outSets[i].size); maxIn = Math.max(maxIn, inSets[i].size); }
      if (hasCycle(g)) return 'ring';
      if (n < 3) return 'layered';
      /* Radial is a pure hub-and-spoke star; arbitrary extra chords inside a
         star would have no safe route in that layout, so they stay layered. */
      if (maxOut >= 4) {
        for (let i = 0; i < n; i++) {
          if (outSets[i].size >= 4 && g.edges.every((e) => e.a === i)) return 'radial';
        }
      }
      const chain = pairs.size === n - 1 && maxOut <= 1 && maxIn <= 1;
      if (chain && n > 5) return 'folded';
      if (maxOut >= 2 && maxIn <= 1) return 'tree';
      return 'layered';
    }

    /* Reserved marker words take a tone; anything else is a plain caption. */
    function nodeTone(marker) {
      const m = String(marker || '');
      if (!m) return '';
      if (/失败|异常|错误|阻塞|error|fail|bad|blocked/i.test(m)) return 'err';
      if (/入口|开始|起点|start|ingress|source/i.test(m)) return 'start';
      if (/结束|终点|完成|done|end|sink|exit/i.test(m)) return 'done';
      if (/异步|可选|async|optional|todo/i.test(m)) return 'weak';
      return '';
    }

    function bezierPoint(p0, p1, p2, p3, t) {
      const mt = 1 - t;
      const a = mt * mt * mt, b = 3 * mt * mt * t, c = 3 * mt * t * t, d = t * t * t;
      return { x: a * p0.x + b * p1.x + c * p2.x + d * p3.x, y: a * p0.y + b * p1.y + c * p2.y + d * p3.y };
    }

    function quadPoint(p0, p1, p2, t) {
      const mt = 1 - t;
      return { x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x, y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y };
    }

    function insideBox(pt, box, pad) {
      const p = pad || 0;
      return pt.x > box.left - p && pt.x < box.right + p && pt.y > box.top - p && pt.y < box.bottom + p;
    }

    /* A quadratic sub-curve is still a quadratic. Slice away the hidden part of
       a ring edge so the arrow marker lands on the target box, not its centre. */
    function quadSlice(p0, c, p2, a, b) {
      const A = quadPoint(p0, c, p2, a);
      const B = quadPoint(p0, c, p2, b);
      const C = {
        x: A.x + (b - a) * ((1 - a) * (c.x - p0.x) + a * (p2.x - c.x)),
        y: A.y + (b - a) * ((1 - a) * (c.y - p0.y) + a * (p2.y - c.y)),
      };
      return { p0: A, c: C, p2: B };
    }

    function trimCurve(pointAt, sourceBox, targetBox) {
      const N = 80;
      let exit = N;
      for (let k = 1; k <= N; k++) {
        if (!insideBox(pointAt(k / N), sourceBox, 0.2)) { exit = k; break; }
      }
      let enter = 0;
      for (let k = N - 1; k >= 0; k--) {
        if (!insideBox(pointAt(k / N), targetBox, 0.2)) { enter = k; break; }
      }
      let lo = Math.max(0, (exit - 1) / N), hi = Math.min(1, exit / N);
      for (let j = 0; j < 24; j++) {
        const mid = (lo + hi) / 2;
        if (insideBox(pointAt(mid), sourceBox, 0.2)) lo = mid; else hi = mid;
      }
      const t0 = exit >= N ? 0 : (lo + hi) / 2;
      lo = Math.max(0, enter / N); hi = Math.min(1, (enter + 1) / N);
      for (let j = 0; j < 24; j++) {
        const mid = (lo + hi) / 2;
        if (insideBox(pointAt(mid), targetBox, 0.2)) hi = mid; else lo = mid;
      }
      const t1 = enter <= 0 && insideBox(pointAt(0), targetBox, 0.2) ? 1 : (lo + hi) / 2;
      if (!(t1 > t0 + 0.05)) return { t0: 0, t1: 1 };
      return { t0: t0, t1: t1 };
    }

    function straightEdge(pos, e, nh) {
      const a = pos[e.a], b = pos[e.b];
      const ax = a.x + NW / 2, ay = a.y + nh / 2, bx = b.x + NW / 2, by = b.y + nh / 2;
      const dx = bx - ax, dy = by - ay;
      const tx = Math.abs(dx) > 1e-6 ? (NW / 2) / Math.abs(dx) : Infinity;
      const ty = Math.abs(dy) > 1e-6 ? (nh / 2) / Math.abs(dy) : Infinity;
      const clip = Math.min(0.49, Math.min(tx, ty));
      const x1 = ax + dx * clip, y1 = ay + dy * clip;
      const x2 = ax + dx * (1 - clip), y2 = ay + dy * (1 - clip);
      return {
        d: 'M' + x1 + ',' + y1 + ' L' + x2 + ',' + y2, lx: (x1 + x2) / 2, ly: (y1 + y2) / 2, dashed: e.dashed,
        labelAt: (t) => ({ x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t }),
      };
    }

    function lrEdge(pos, e, nh, bow) {
      const a = pos[e.a], b = pos[e.b];
      const forward = b.x >= a.x;
      const x1 = forward ? a.x + NW : a.x;
      const x2 = forward ? b.x : b.x + NW;
      const y1 = a.y + nh / 2, y2 = b.y + nh / 2;
      const mx = (x1 + x2) / 2;
      const wide = Math.abs(x2 - x1) > NW + GX + 8;
      /* The default 52px bow is only for callers with no routed distance. */
      const dy = wide ? (bow == null ? 52 : bow) : 0;
      const p0 = { x: x1, y: y1 }, c1 = { x: mx, y: y1 + dy }, c2 = { x: mx, y: y2 + dy }, p3 = { x: x2, y: y2 };
      const pointAt = (t) => bezierPoint(p0, c1, c2, p3, t);
      const mid = pointAt(0.5);
      return {
        d: 'M' + x1 + ',' + y1 + ' C' + mx + ',' + (y1 + dy) + ' ' + mx + ',' + (y2 + dy) + ' ' + x2 + ',' + y2,
        lx: mid.x, ly: mid.y, dashed: e.dashed, labelAt: pointAt,
      };
    }

    function treeEdge(pos, e, nh) {
      const a = pos[e.a], b = pos[e.b];
      const x1 = a.x + NW / 2, y1 = a.y + nh;
      const x2 = b.x + NW / 2, y2 = b.y;
      const my = (y1 + y2) / 2;
      const p0 = { x: x1, y: y1 }, c1 = { x: x1, y: my }, c2 = { x: x2, y: my }, p3 = { x: x2, y: y2 };
      const pointAt = (t) => bezierPoint(p0, c1, c2, p3, t);
      const mid = pointAt(0.5);
      return {
        d: 'M' + x1 + ',' + y1 + ' C' + x1 + ',' + my + ' ' + x2 + ',' + my + ' ' + x2 + ',' + y2,
        lx: mid.x, ly: mid.y, dashed: e.dashed, labelAt: pointAt,
      };
    }

    function layoutLayered(g, nh) {
      const n = g.names.length;
      const depth = [];
      for (let i = 0; i < n; i++) depth.push(0);
      for (let pass = 0; pass < 40; pass++) {
        let moved = false;
        for (let i = 0; i < g.edges.length; i++) {
          const e = g.edges[i];
          if (depth[e.a] < 8 && depth[e.a] + 1 > depth[e.b]) { depth[e.b] = depth[e.a] + 1; moved = true; }
        }
        if (!moved) break;
      }
      const cols = {};
      for (let i = 0; i < n; i++) { const d = depth[i]; (cols[d] = cols[d] || []).push(i); }
      const keys = Object.keys(cols).map(Number).sort((a, b) => a - b);
      /* Wide layered graphs used to be one long row: five columns rendered at
         0.65 scale inside the card, shrinking 13px node text to 8.4px, and the
         fixed 52px bow still ran straight through the boxes in between. Fold
         the columns into two bands instead. Three columns or fewer stay in one
         band; 4-6 fill three columns before a second band (3+1 / 3+2 / 3+3),
         and 7-8 columns become 4+4. */
      const nKeys = keys.length;
      /* Fill three columns before opening a second band: 4→3+1, 5→3+2,
         6→3+3. A 2-column first band put too many cross-band joins over nodes. */
      const bandSize = nKeys > 6 ? Math.ceil(nKeys / 2) : Math.min(3, nKeys);
      const bands = [];
      for (let start = 0; start < nKeys; start += bandSize) bands.push(keys.slice(start, start + bandSize));
      const bandOf = new Array(n).fill(0), localCol = new Array(n).fill(0);
      bands.forEach((ds, bi) => ds.forEach((d, li) => cols[d].forEach((i) => {
        bandOf[i] = bi; localCol[i] = li;
      })));
      const bandRows = bands.map((ds) => Math.max.apply(null, [1].concat(ds.map((d) => cols[d].length))));

      /* Rows are shared across columns inside a band instead of centring each
         column independently. Cross-band sources go to the bottom row, cross-
         band targets to the top row; those intents propagate along internal
         edges so a row stays straight until it actually has to move. */
      const want = new Array(n).fill(null);
      const hard = new Array(n).fill(0);
      const outCross = new Array(n).fill(false), inCross = new Array(n).fill(false);
      g.edges.forEach((e) => {
        if (bandOf[e.b] > bandOf[e.a]) { outCross[e.a] = true; inCross[e.b] = true; }
      });
      for (let i = 0; i < n; i++) {
        const last = bandRows[bandOf[i]] - 1;
        if (outCross[i]) { want[i] = last; hard[i] = 2; }
        else if (inCross[i]) { want[i] = 0; hard[i] = 1; }
      }
      for (let pass = 0; pass < 10; pass++) {
        let changed = false;
        g.edges.forEach((e) => {
          if (bandOf[e.a] !== bandOf[e.b]) return;
          if (want[e.a] != null && want[e.b] == null) { want[e.b] = want[e.a]; changed = true; }
          else if (want[e.b] != null && want[e.a] == null) { want[e.a] = want[e.b]; changed = true; }
        });
        if (!changed) break;
      }
      for (let i = 0; i < n; i++) if (want[i] == null) want[i] = 0;
      const rowOf = new Array(n).fill(0);
      bands.forEach((ds, bi) => {
        const R = bandRows[bi];
        ds.forEach((d) => {
          /* Name is the stable tie-break so the same graph lays out identically
             when its lines arrive in a different order. */
          const arr = cols[d].slice().sort((x, y) => (hard[y] - hard[x]) || (want[x] - want[y])
            || (g.names[x] < g.names[y] ? -1 : g.names[x] > g.names[y] ? 1 : x - y));
          const used = new Set();
          arr.forEach((i) => {
            let r = Math.max(0, Math.min(R - 1, Math.round(want[i])));
            if (used.has(r)) {
              let found = -1;
              for (let dd = 1; dd < R; dd++) {
                const tries = [r - dd, r + dd];
                for (let ti = 0; ti < tries.length; ti++) {
                  if (tries[ti] >= 0 && tries[ti] < R && !used.has(tries[ti])) { found = tries[ti]; break; }
                }
                if (found >= 0) break;
              }
              if (found >= 0) r = found;
            }
            used.add(r);
            rowOf[i] = r;
          });
        });
      });

      const bandH = bandRows.map((R) => R * nh + (R - 1) * GY);
      const hasSkip = g.edges.some((e) => bandOf[e.a] === bandOf[e.b] && Math.abs(localCol[e.a] - localCol[e.b]) > 1);
      /* Reserve a strip above the first band when a skip edge needs a top
         lane, so its label still has room to sit clear of the lane. */
      const topExtra = hasSkip ? 10 : 0;
      const bandTop = [];
      let yCursor = PAD + topExtra;
      bands.forEach((ds, bi) => {
        bandTop[bi] = yCursor;
        yCursor += bandH[bi];
        if (bi < bands.length - 1) yCursor += BAND_GAP;
      });
      const bandBottom = bandH.map((h, bi) => bandTop[bi] + h);
      const maxBandCols = Math.max.apply(null, bands.map((ds) => ds.length));
      const W = PAD * 2 + maxBandCols * NW + (maxBandCols - 1) * GX;
      let H = yCursor + PAD;
      const pos = new Array(n);
      for (let i = 0; i < n; i++) {
        pos[i] = { x: PAD + localCol[i] * (NW + GX), y: bandTop[bandOf[i]] + rowOf[i] * (nh + GY) };
      }
      const nodeBox = (i) => {
        const p = pos[i];
        return { left: p.x, top: p.y, right: p.x + NW, bottom: p.y + nh };
      };
      const allBoxes = [];
      for (let i = 0; i < n; i++) allBoxes.push(nodeBox(i));
      function crossBandEdge(e) {
        const a = pos[e.a], b = pos[e.b];
        const x1 = a.x + NW / 2, y1 = a.y + nh;
        const x2 = b.x + NW / 2, y2 = b.y;
        const my = (y1 + y2) / 2;
        const p0 = { x: x1, y: y1 }, c1 = { x: x1, y: my }, c2 = { x: x2, y: my }, p3 = { x: x2, y: y2 };
        const pointAt = (t) => bezierPoint(p0, c1, c2, p3, t);
        const mid = pointAt(0.5);
        return {
          d: 'M' + x1 + ',' + y1 + ' C' + x1 + ',' + my + ' ' + x2 + ',' + my + ' ' + x2 + ',' + y2,
          lx: mid.x, ly: mid.y, dashed: e.dashed, labelAt: pointAt,
        };
      }
      function polylineEdge(points, e) {
        const segs = [], lens = [];
        let total = 0;
        for (let i = 1; i < points.length; i++) {
          const len = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
          lens.push(len); total += len;
        }
        const pointAt = (t) => {
          let dist = Math.max(0, Math.min(1, t)) * total;
          for (let i = 0; i < lens.length; i++) {
            if (dist <= lens[i] || i === lens.length - 1) {
              const u = lens[i] > 0 ? dist / lens[i] : 0;
              return { x: points[i].x + (points[i + 1].x - points[i].x) * u, y: points[i].y + (points[i + 1].y - points[i].y) * u };
            }
            dist -= lens[i];
          }
          return points[points.length - 1];
        };
        const mid = pointAt(0.5);
        return {
          d: 'M' + points.map((p) => p.x + ',' + p.y).join(' L'),
          lx: mid.x, ly: mid.y, dashed: e.dashed, labelAt: pointAt,
        };
      }
      const clearAbove = (i) => {
        for (let j = 0; j < n; j++) {
          if (j !== i && bandOf[j] === bandOf[i] && localCol[j] === localCol[i] && rowOf[j] < rowOf[i]) return false;
        }
        return true;
      };
      function routeSkipEdge(e) {
        const bi = bandOf[e.a];
        const laneY = bandTop[bi] - (bi === 0 ? 22 : BAND_GAP / 2);
        const a = pos[e.a], b = pos[e.b];
        const sx = a.x + NW / 2, sy = a.y;
        const tx = b.x + NW / 2, ty = b.y;
        const aboveA = clearAbove(e.a), aboveB = clearAbove(e.b);
        if (aboveA && aboveB) {
          return polylineEdge([{ x: sx, y: sy }, { x: sx, y: laneY }, { x: tx, y: laneY }, { x: tx, y: ty }], e);
        }
        /* If a box sits above the target (or source), the pure top lane would
           have to run through it. Enter through the column gutter beside the
           blocked end instead. */
        if (aboveA) {
          const tgx = b.x - GX / 2;
          const bcy = b.y + nh / 2;
          return polylineEdge([
            { x: sx, y: sy }, { x: sx, y: laneY }, { x: tgx, y: laneY },
            { x: tgx, y: bcy }, { x: b.x, y: bcy },
          ], e);
        }
        if (aboveB) {
          const sgx = a.x + NW + GX / 2;
          const acy = a.y + nh / 2;
          return polylineEdge([
            { x: a.x + NW, y: acy }, { x: sgx, y: acy }, { x: sgx, y: laneY },
            { x: tx, y: laneY }, { x: tx, y: ty },
          ], e);
        }
        /* Both ends are blocked above: use a guaranteed-clear lane below every
           box and the column gutters on either side. */
        let maxBottom = 0;
        for (let i = 0; i < n; i++) maxBottom = Math.max(maxBottom, allBoxes[i].bottom);
        const bottomLane = maxBottom + 22;
        H = Math.max(H, bottomLane + PAD);
        const sgx = a.x + NW + GX / 2;
        const tgx = b.x - GX / 2;
        const acy = a.y + nh / 2, bcy = b.y + nh / 2;
        return polylineEdge([
          { x: a.x + NW, y: acy }, { x: sgx, y: acy }, { x: sgx, y: bottomLane },
          { x: tgx, y: bottomLane }, { x: tgx, y: bcy }, { x: b.x, y: bcy },
        ], e);
      }
      /* A cross-band join is only a clean gap cubic when both ends sit on the
         rows facing the gap and the curve misses every intermediate box. When
         they do not, run through the column gaps and the band gap instead. */
      function routeCrossBandEdge(e) {
        const a = pos[e.a], b = pos[e.b];
        const ab = bandOf[e.a], bb = bandOf[e.b];
        const cubic = crossBandEdge(e);
        let hits = false;
        if (rowOf[e.a] !== bandRows[ab] - 1 || rowOf[e.b] !== 0) hits = true;
        else {
          for (let k = 1; k < 48 && !hits; k++) {
            const pt = cubic.labelAt(k / 48);
            for (let j = 0; j < n; j++) {
              if (j !== e.a && j !== e.b && insideBox(pt, allBoxes[j], 4)) { hits = true; break; }
            }
          }
        }
        if (!hits) return cubic;
        const goingLeft = (b.x + NW / 2) < (a.x + NW / 2);
        const colsA = bands[ab].length, colsB = bands[bb].length;
        const lcA = localCol[e.a], lcB = localCol[e.b];
        const srcEdgeX = goingLeft ? a.x : a.x + NW;
        const tgtEdgeX = goingLeft ? b.x : b.x + NW;
        const sgx = goingLeft
          ? (lcA > 0 ? a.x - GX / 2 : 10)
          : (lcA < colsA - 1 ? a.x + NW + GX / 2 : W - 10);
        const tgx = goingLeft
          ? (lcB > 0 ? b.x - GX / 2 : 10)
          : (lcB < colsB - 1 ? b.x + NW + GX / 2 : W - 10);
        const laneY = bandBottom[ab] + BAND_GAP * 0.55;
        const acy = a.y + nh / 2, bcy = b.y + nh / 2;
        const pts = [
          { x: srcEdgeX, y: acy }, { x: sgx, y: acy }, { x: sgx, y: laneY },
          { x: tgx, y: laneY }, { x: tgx, y: bcy }, { x: tgtEdgeX, y: bcy },
        ];
        return polylineEdge(pts, e);
      }
      const edges = g.edges.map((e) => {
        if (bandOf[e.a] !== bandOf[e.b]) return routeCrossBandEdge(e);
        if (Math.abs(localCol[e.a] - localCol[e.b]) > 1) return routeSkipEdge(e);
        return lrEdge(pos, e, nh, 0);
      });
      edges.forEach((geo) => {
        for (let k = 0; k <= 24; k++) H = Math.max(H, geo.labelAt(k / 24).y + PAD);
      });
      return { kind: 'layered', W: W, H: H, pos: pos, edges: edges, order: topoOrder(g) };
    }

    /* Top-down tidy tree: subtree widths first, then a centred recursive drop. */
    function layoutTree(g, nh) {
      const n = g.names.length;
      const indeg = [], kids = [];
      for (let i = 0; i < n; i++) { indeg.push(0); kids.push([]); }
      for (let i = 0; i < g.edges.length; i++) { const e = g.edges[i]; indeg[e.b]++; kids[e.a].push(e.b); }
      const roots = [];
      for (let i = 0; i < n; i++) if (indeg[i] === 0) roots.push(i);
      if (!roots.length) return null;
      const seen = [], depth = [], order = [];
      for (let i = 0; i < n; i++) depth.push(0);
      const queue = roots.slice();
      while (queue.length) {
        const i = queue.shift();
        if (seen[i]) continue;
        seen[i] = true;
        order.push(i);
        kids[i].forEach((k) => { if (!seen[k]) { depth[k] = depth[i] + 1; queue.push(k); } });
      }
      for (let i = 0; i < n; i++) if (!seen[i]) { seen[i] = true; depth[i] = 0; order.push(i); }
      const vkids = (i) => kids[i].filter((k) => seen[k] && depth[k] === depth[i] + 1);
      const w = [];
      for (let i = 0; i < n; i++) w.push(NW);
      order.slice().sort((a, b) => depth[b] - depth[a]).forEach((i) => {
        const ks = vkids(i);
        if (!ks.length) { w[i] = NW; return; }
        let total = 0;
        ks.forEach((k) => { total += w[k]; });
        w[i] = Math.max(NW, total + TREE_GAP_X * (ks.length - 1));
      });
      const xs = [];
      for (let i = 0; i < n; i++) xs.push(PAD);
      const place = (i, left) => {
        const ks = vkids(i);
        if (!ks.length) { xs[i] = left + (w[i] - NW) / 2; return; }
        let total = 0;
        ks.forEach((k) => { total += w[k]; });
        total += TREE_GAP_X * (ks.length - 1);
        let cursor = left + (w[i] - total) / 2;
        ks.forEach((k) => { place(k, cursor); cursor += w[k] + TREE_GAP_X; });
        const first = xs[ks[0]] + NW / 2;
        const last = xs[ks[ks.length - 1]] + NW / 2;
        xs[i] = (first + last) / 2 - NW / 2;
      };
      let cursor = PAD;
      roots.forEach((r) => { place(r, cursor); cursor += w[r] + GX; });
      let minX = Infinity;
      xs.forEach((x) => { minX = Math.min(minX, x); });
      const pos = [];
      let maxX = 0, maxY = 0;
      for (let i = 0; i < n; i++) {
        pos[i] = { x: xs[i] + (PAD - minX), y: PAD + depth[i] * (nh + TREE_GAP_Y) };
        maxX = Math.max(maxX, pos[i].x + NW);
        maxY = Math.max(maxY, pos[i].y + nh);
      }
      return { kind: 'tree', W: maxX + PAD, H: maxY + PAD, pos: pos, edges: g.edges.map((e) => treeEdge(pos, e, nh)), order: order };
    }

    /* Ring: walk the edges once, then drop every node evenly around a circle. */
    function layoutRing(g, nh) {
      const n = g.names.length;
      const adj = [];
      for (let i = 0; i < n; i++) adj.push([]);
      for (let i = 0; i < g.edges.length; i++) adj[g.edges[i].a].push(g.edges[i].b);
      const seen = [], order = [];
      const walk = (i) => {
        if (seen[i] || order.length > n * 3) return;
        seen[i] = true;
        order.push(i);
        adj[i].forEach(walk);
      };
      walk(0);
      for (let i = 0; i < n; i++) if (!seen[i]) { seen[i] = true; order.push(i); }
      const R = Math.max(NW * 1.05, (n * (NW + 26)) / (2 * Math.PI));
      const cx = R + NW / 2 + PAD;
      const cy = R + nh / 2 + PAD;
      const pos = [];
      order.forEach((i, k) => {
        const ang = -Math.PI / 2 + (k * 2 * Math.PI) / order.length;
        pos[i] = { x: cx + R * Math.cos(ang) - NW / 2, y: cy + R * Math.sin(ang) - nh / 2 };
      });
      const nodeBox = (i) => {
        const p = pos[i];
        return { left: p.x, top: p.y, right: p.x + NW, bottom: p.y + nh };
      };
      const edges = g.edges.map((e) => {
        const a = pos[e.a], b = pos[e.b];
        const x1 = a.x + NW / 2, y1 = a.y + nh / 2, x2 = b.x + NW / 2, y2 = b.y + nh / 2;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        const qx = mx + (cx - mx) * 0.45, qy = my + (cy - my) * 0.45;
        const rawAt = (t) => quadPoint({ x: x1, y: y1 }, { x: qx, y: qy }, { x: x2, y: y2 }, t);
        const range = trimCurve(rawAt, nodeBox(e.a), nodeBox(e.b));
        const sliced = quadSlice({ x: x1, y: y1 }, { x: qx, y: qy }, { x: x2, y: y2 }, range.t0, range.t1);
        const pointAt = (t) => quadPoint(sliced.p0, sliced.c, sliced.p2, t);
        const mid = pointAt(0.5);
        return {
          d: 'M' + sliced.p0.x + ',' + sliced.p0.y + ' Q' + sliced.c.x + ',' + sliced.c.y + ' ' + sliced.p2.x + ',' + sliced.p2.y,
          lx: mid.x, ly: mid.y, dashed: e.dashed, labelAt: pointAt,
        };
      });
      return { kind: 'ring', W: cx + R + NW / 2 + PAD, H: cy + R + nh / 2 + PAD, pos: pos, edges: edges, order: order };
    }

    /* Radial: the widest fan-out node becomes the hub, its targets ring it. */
    function layoutRadial(g, nh) {
      const n = g.names.length;
      const outDeg = [];
      for (let i = 0; i < n; i++) outDeg.push(0);
      for (let i = 0; i < g.edges.length; i++) outDeg[g.edges[i].a]++;
      let hub = 0;
      for (let i = 1; i < n; i++) if (outDeg[i] > outDeg[hub]) hub = i;
      const spokes = [];
      for (let i = 0; i < g.edges.length; i++) {
        const e = g.edges[i];
        if (e.a === hub && spokes.indexOf(e.b) === -1) spokes.push(e.b);
      }
      if (spokes.length < 3) return null;
      const rest = [];
      for (let i = 0; i < n; i++) if (i !== hub && spokes.indexOf(i) === -1) rest.push(i);
      const R = Math.max(165, spokes.length * 54);
      const cx = R + NW / 2 + PAD;
      const cy = R + nh / 2 + PAD;
      const pos = [];
      pos[hub] = { x: cx - NW / 2, y: cy - nh / 2 };
      spokes.forEach((i, k) => {
        const ang = -Math.PI / 2 + (k * 2 * Math.PI) / spokes.length;
        pos[i] = { x: cx + R * Math.cos(ang) - NW / 2, y: cy + R * Math.sin(ang) - nh / 2 };
      });
      const bottom = cy + R + nh / 2 + 40;
      rest.forEach((i, k) => { pos[i] = { x: PAD + k * (NW + 24), y: bottom }; });
      let W = cx + R + NW / 2 + PAD;
      if (rest.length) W = Math.max(W, PAD * 2 + rest.length * (NW + 24) - 24);
      const H = rest.length ? bottom + nh + PAD : cy + R + nh / 2 + PAD;
      return { kind: 'radial', W: W, H: H, pos: pos, edges: g.edges.map((e) => straightEdge(pos, e, nh)), order: [hub].concat(spokes).concat(rest) };
    }

    /* Folded chain: one long row becomes 2-3 rows joined by a wrap. */
    function layoutFolded(g, nh) {
      const n = g.names.length;
      const indeg = [], adj = [];
      for (let i = 0; i < n; i++) { indeg.push(0); adj.push([]); }
      for (let i = 0; i < g.edges.length; i++) { indeg[g.edges[i].b]++; adj[g.edges[i].a].push(g.edges[i].b); }
      let head = -1;
      for (let i = 0; i < n; i++) if (indeg[i] === 0) { head = i; break; }
      if (head < 0) return null;
      const seen = [], order = [];
      let cur = head;
      while (cur != null && !seen[cur]) { seen[cur] = true; order.push(cur); cur = adj[cur].length ? adj[cur][0] : null; }
      for (let i = 0; i < n; i++) if (!seen[i]) order.push(i);
      const cols = order.length <= 6 ? 3 : 4;
      const rows = Math.ceil(order.length / cols);
      const W = PAD * 2 + cols * NW + (cols - 1) * GX;
      const H = PAD * 2 + rows * nh + (rows - 1) * FOLD_ROW_GAP;
      const pos = [];
      order.forEach((i, k) => {
        pos[i] = { x: PAD + (k % cols) * (NW + GX), y: PAD + Math.floor(k / cols) * (nh + FOLD_ROW_GAP) };
      });
      const edges = g.edges.map((e) => {
        const a = pos[e.a], b = pos[e.b];
        if (Math.abs(a.y - b.y) < 1 && b.x > a.x) return lrEdge(pos, e, nh);
        const x1 = a.x + NW / 2, y1 = a.y + nh;
        const x2 = b.x + NW / 2, y2 = b.y;
        const my = (y1 + y2) / 2;
        return {
          d: 'M' + x1 + ',' + y1 + ' C' + x1 + ',' + my + ' ' + x2 + ',' + my + ' ' + x2 + ',' + y2, lx: (x1 + x2) / 2, ly: my, dashed: e.dashed,
          labelAt: (t) => {
            const p = bezierPoint({ x: x1, y: y1 }, { x: x1, y: my }, { x: x2, y: my }, { x: x2, y: y2 }, t);
            return { x: p.x, y: p.y };
          },
        };
      });
      return { kind: 'folded', W: W, H: H, pos: pos, edges: edges, order: order };
    }

    function layoutFlow(g) {
      const kind = classifyFlow(g);
      const sizing = flowSizing(g);
      const nh = sizing.nh;
      let out = null;
      try {
        if (kind === 'ring') out = layoutRing(g, nh);
        else if (kind === 'radial') out = layoutRadial(g, nh);
        else if (kind === 'folded') out = layoutFolded(g, nh);
        else if (kind === 'tree') out = layoutTree(g, nh);
      } catch (e) { out = null; }
      if (!out) out = layoutLayered(g, nh);
      out.nh = nh;
      out.sizing = sizing;
      return out;
    }

    let arrowSeq = 0;
    function arrowDefs(id) {
      return h('defs', null, h('marker', { id: id || 'ilab-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' },
        h('path', { d: 'M0,1 L9,5 L0,9 z', fill: T.brand })));
    }

    /* One renderer for both halves: `animated` only decides the initial paint and
       whether the travelling dot exists, so the frame function owns every later change.
       Edges paint under the boxes, so geometry may run centre-to-centre. */
    function flowShapes(g, layout, animated) {
      const pos = layout.pos;
      const nh = layout.nh || NODE_MIN_H;
      const blocks = layout.sizing ? layout.sizing.blocks : g.names.map((_, i) => nodeBlock(g, i));
      const paths = [], labels = [], nodes = [], dots = [];
      const nodeBoxes = [];
      for (let i = 0; i < g.names.length; i++) {
        const p = pos[i] || { x: PAD, y: PAD };
        nodeBoxes.push({ left: p.x, top: p.y, right: p.x + NW, bottom: p.y + nh });
      }
      const labelBoxes = [];
      const overlaps = (a, b, pad) => a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
      const edgePoints = layout.edges.map((geo) => {
        const pts = [];
        for (let k = 0; k <= 160; k++) pts.push(geo.labelAt(k / 160));
        return pts;
      });
      /* The last ~10 units before the target are occupied by the arrowhead. */
      const arrowPoints = edgePoints.map((pts) => {
        const out = [pts[pts.length - 1]];
        let dist = 0;
        for (let k = pts.length - 2; k >= 0; k--) {
          dist += Math.hypot(pts[k + 1].x - pts[k].x, pts[k + 1].y - pts[k].y);
          if (dist > 10.5) break;
          out.push(pts[k]);
        }
        return out;
      });
      /* Labels are placed in the free space beside an edge, never on it. The
         old midpoint-first approach let its halo mask only glyph ink, while the
         stroke and the looping packet still cut through the text. */
      function placeLabel(geo, lines, edgeIndex) {
        const width = Math.max.apply(null, lines.map((line) => textWidth(line, LABEL_FONT)));
        const rows = lines.length;
        const boxAt = (pt) => ({
          left: pt.x - width / 2, right: pt.x + width / 2,
          top: pt.y - (rows - 1) * LABEL_LINE / 2 - LABEL_FONT * 0.8,
          bottom: pt.y + (rows - 1) * LABEL_LINE / 2 + LABEL_FONT * 0.25,
        });
        function clear(box) {
          if (box.left < 2 || box.right > layout.W - 2 || box.top < 2 || box.bottom > layout.H - 2) return false;
          if (nodeBoxes.some((nb) => overlaps(box, nb, 3))) return false;
          if (labelBoxes.some((lb) => overlaps(box, lb, 4))) return false;
          for (let j = 0; j < edgePoints.length; j++) {
            for (let k = 0; k < edgePoints[j].length; k++) {
              if (insideBox(edgePoints[j][k], box, 3)) return false;
            }
            for (let k = 0; k < arrowPoints[j].length; k++) {
              if (insideBox(arrowPoints[j][k], box, 2.5)) return false;
            }
          }
          return true;
        }
        function penalty(box) {
          let score = 0;
          score += Math.max(0, 2 - box.left) * 400 + Math.max(0, box.right - (layout.W - 2)) * 400;
          score += Math.max(0, 2 - box.top) * 400 + Math.max(0, box.bottom - (layout.H - 2)) * 400;
          nodeBoxes.forEach((nb) => {
            if (!overlaps(box, nb, 3)) return;
            const w = Math.min(box.right, nb.right + 3) - Math.max(box.left, nb.left - 3);
            const h = Math.min(box.bottom, nb.bottom + 3) - Math.max(box.top, nb.top - 3);
            score += 40 + Math.max(0, w) * Math.max(0, h) * 20;
          });
          labelBoxes.forEach((lb) => {
            if (!overlaps(box, lb, 4)) return;
            const w = Math.min(box.right, lb.right + 4) - Math.max(box.left, lb.left - 4);
            const h = Math.min(box.bottom, lb.bottom + 4) - Math.max(box.top, lb.top - 4);
            score += 60 + Math.max(0, w) * Math.max(0, h) * 30;
          });
          for (let j = 0; j < edgePoints.length; j++) {
            let hits = 0;
            for (let k = 0; k < edgePoints[j].length; k++) if (insideBox(edgePoints[j][k], box, 3)) hits++;
            score += hits * 5;
            let arrows = 0;
            for (let k = 0; k < arrowPoints[j].length; k++) if (insideBox(arrowPoints[j][k], box, 2.5)) arrows++;
            score += arrows * 18;
          }
          return score;
        }
        const fractions = [0.5, 0.44, 0.56, 0.38, 0.62, 0.32, 0.68, 0.26, 0.74, 0.2, 0.8, 0.14, 0.86];
        const baseOffset = Math.max(11, (rows - 1) * LABEL_LINE + 6.5);
        const extraOffsets = [0, 4, 9, 15, 22, 30, 39, 49, 61, 75];
        let best = null;
        for (let fi = 0; fi < fractions.length; fi++) {
          const t = fractions[fi];
          const p = geo.labelAt(t);
          const eps = 0.012;
          const pa = geo.labelAt(Math.max(0, t - eps));
          const pb = geo.labelAt(Math.min(1, t + eps));
          let tx = pb.x - pa.x, ty = pb.y - pa.y;
          const tlen = Math.hypot(tx, ty);
          if (tlen < 1e-6) { tx = 1; ty = 0; }
          const nx = ty / (tlen || 1), ny = -tx / (tlen || 1);
          /* Prefer the upper side; for vertical tangents prefer the right. */
          let sideOrder = [1, -1];
          if (ny > 0.2) sideOrder = [-1, 1];
          for (let oi = 0; oi < extraOffsets.length; oi++) {
            const dist = baseOffset + extraOffsets[oi];
            for (let si = 0; si < sideOrder.length; si++) {
              const side = sideOrder[si];
              const pt = { x: p.x + nx * dist * side, y: p.y + ny * dist * side };
              const box = boxAt(pt);
              if (clear(box)) {
                labelBoxes.push(box);
                return pt;
              }
              if (!best) best = { pt: pt, box: box, score: Infinity };
              const score = penalty(box);
              if (score < best.score) best = { pt: pt, box: box, score: score };
            }
          }
        }
        /* Dense graphs can exhaust every normal-offset slot. Before accepting
           an overlap, scan the canvas for the clear slot nearest this edge. */
        const ownPoints = edgeIndex != null && edgePoints[edgeIndex] ? edgePoints[edgeIndex] : edgePoints[0];
        const blockH = (rows - 1) * LABEL_LINE + LABEL_FONT * 1.05;
        let gridBest = null;
        for (let top = 2; top + blockH <= layout.H - 2; top += 8) {
          for (let left = 2; left + width <= layout.W - 2; left += 8) {
            const anchor = { x: left + width / 2, y: top + (rows - 1) * LABEL_LINE / 2 + LABEL_FONT * 0.8 };
            const box = boxAt(anchor);
            if (!clear(box)) continue;
            let dist2 = Infinity;
            for (let k = 0; k < ownPoints.length; k++) {
              const dx = ownPoints[k].x - anchor.x, dy = ownPoints[k].y - anchor.y;
              dist2 = Math.min(dist2, dx * dx + dy * dy);
            }
            if (!gridBest || dist2 < gridBest.dist2) gridBest = { pt: anchor, box: box, dist2: dist2 };
          }
        }
        if (gridBest) {
          labelBoxes.push(gridBest.box);
          return gridBest.pt;
        }
        labelBoxes.push(best.box);
        return best.pt;
      }
      layout.edges.forEach((geo, i) => {
        const e = g.edges[i];
        paths.push(h('path', {
          key: 'e' + i, 'data-edge': i, 'data-dashed': e.dashed ? '1' : '0',
          d: geo.d, fill: 'none', stroke: T.brand, strokeWidth: 1.4,
          strokeDasharray: e.dashed ? '5 4' : 'none', opacity: animated ? 0 : 1,
        }));
        if (e.label) {
          const lines = wrapText(e.label, GX - 8, LABEL_FONT);
          const at = placeLabel(geo, lines, i);
          labels.push(h('text', {
            key: 'l' + i, 'data-label': i, x: at.x, y: at.y - (lines.length - 1) * LABEL_LINE / 2,
            textAnchor: 'middle', fontSize: LABEL_FONT, fill: T.dim, opacity: animated ? 0 : 1,
            stroke: T.bg, strokeWidth: 2.5, strokeLinejoin: 'round', style: { paintOrder: 'stroke' },
          }, lines.length === 1
            ? lines[0]
            : lines.map((line, k) => h('tspan', { key: 'lt' + k, x: at.x, dy: k ? LABEL_LINE : 0 }, line))));
        }
      });
      for (let i = 0; i < g.names.length; i++) {
        const p = pos[i] || { x: PAD, y: PAD };
        const marker = (g.markers && g.markers[i]) || '';
        const tone = nodeTone(marker);
        const stroke = tone === 'err' ? T.err : tone === 'start' ? T.brand : tone === 'done' ? T.ok : T.line2;
        const block = blocks[i] || { nameLines: [g.names[i] || ''], markerLines: [], visualH: NODE_FONT };
        const cx = p.x + NW / 2;
        const top = p.y + (nh - block.visualH) / 2;
        const nameY = top + 10;
        const markerY = top + (block.nameLines.length - 1) * NODE_LINE + NODE_FONT + 3 + 8;
        const nameText = h('text', {
          x: cx, y: nameY, textAnchor: 'middle', fontSize: NODE_FONT, fill: T.ink,
        }, block.nameLines.length === 1
          ? block.nameLines[0]
          : block.nameLines.map((line, k) => h('tspan', { key: 'nt' + k, x: cx, dy: k ? NODE_LINE : 0 }, line)));
        const markerText = block.markerLines.length
          ? h('text', {
            x: cx, y: markerY, textAnchor: 'middle', fontSize: MARKER_FONT, fill: T.dim,
          }, block.markerLines.length === 1
            ? block.markerLines[0]
            : block.markerLines.map((line, k) => h('tspan', { key: 'mt' + k, x: cx, dy: k ? MARKER_LINE : 0 }, line)))
          : null;
        nodes.push(h('g', { key: 'n' + i, 'data-node': i, opacity: animated ? 0 : 1 },
          h('rect', {
            x: p.x, y: p.y, width: NW, height: nh, rx: 9, fill: T.bg2,
            stroke: stroke, 'data-stroke': stroke, strokeDasharray: tone === 'weak' ? '4 3' : 'none', strokeWidth: 1,
          }),
          nameText,
          markerText));
      }
      if (animated) {
        layout.edges.forEach((geo, i) => {
          dots.push(h('circle', { key: 'd' + i, 'data-dot': i, r: 3.2, fill: T.brand, opacity: 0 }));
        });
      }
      /* Dots paint under nodes; labels paint last, clear of every path, box and
         arrowhead, so haloes are only a safety net and never the layout fix. */
      return paths.concat(dots, nodes, labels);
    }

    /* ---------------------------------------------- 1b. flow motion */
    const NODE_SLOT = 380, NODE_FADE = 260, EDGE_LAG = 228, EDGE_STAGGER = 34, EDGE_DRAW = 520, PACKET_PERIOD = 1500;

    function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function easeOut(x) { return 1 - Math.pow(1 - x, 3); }
    function easeInOut(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

    function flowSchedule(g, order) {
      const nodeStart = [], edgeStart = [];
      let t = 0;
      order.forEach((i) => { nodeStart[i] = t; t += NODE_SLOT; });
      for (let i = 0; i < g.edges.length; i++) {
        const src = nodeStart[g.edges[i].a] != null ? nodeStart[g.edges[i].a] : 0;
        const dst = nodeStart[g.edges[i].b] != null ? nodeStart[g.edges[i].b] : 0;
        /* Do not stamp an arrowhead at a spot that has not faded in yet. */
        edgeStart[i] = Math.max(src + EDGE_LAG + i * EDGE_STAGGER, dst - EDGE_DRAW);
      }
      let drawEnd = t;
      for (let i = 0; i < g.edges.length; i++) drawEnd = Math.max(drawEnd, edgeStart[i] + EDGE_DRAW);
      return { nodeStart: nodeStart, edgeStart: edgeStart, drawEnd: drawEnd };
    }

    function buildFlowHandles(root, markerId) {
      if (!root || !root.querySelectorAll) return null;
      const nodeEls = Array.prototype.slice.call(root.querySelectorAll('[data-node]'));
      const edgeEls = Array.prototype.slice.call(root.querySelectorAll('[data-edge]'));
      const handles = { nodes: [], edges: [] };
      const fallbackMarker = markerId ? 'url(#' + markerId + ')' : 'url(#ilab-arrow)';
      nodeEls.forEach((el) => {
        handles.nodes.push({ g: el, box: el.querySelector ? el.querySelector('rect') : null });
      });
      edgeEls.forEach((path) => {
        const id = path.getAttribute('data-edge');
        const existingMarker = typeof path.getAttribute === 'function' ? path.getAttribute('marker-end') : null;
        handles.edges.push({
          path: path,
          len: typeof path.getTotalLength === 'function' ? path.getTotalLength() : 0,
          dashed: path.getAttribute('data-dashed') === '1',
          label: root.querySelector('[data-label="' + id + '"]'),
          dot: root.querySelector('[data-dot="' + id + '"]'),
          pointAt: (len) => path.getPointAtLength(len),
          /* A caller-supplied id is authoritative: a path left over from an
             earlier card may still carry a stale marker URL. */
          marker: markerId ? fallbackMarker : (existingMarker || fallbackMarker),
          marked: !!existingMarker,
        });
      });
      return handles;
    }

    /* The whole animation is this pure function of time. Freezing it at drawEnd
       is how reduced motion and the "off" setting render the settled diagram. */
    function applyFlowFrame(handles, sched, t, looping) {
      if (!handles) return;
      for (let i = 0; i < handles.nodes.length; i++) {
        const node = handles.nodes[i];
        const k = easeOut(clamp01((t - sched.nodeStart[i]) / NODE_FADE));
        node.g.setAttribute('opacity', k.toFixed(3));
        if (node.box) {
          /* the resting stroke is whatever the marker tone asked for */
          const rest = node.box.getAttribute('data-stroke') || T.line2;
          node.box.setAttribute('stroke', k > 0.985 ? rest : T.brand);
          node.box.setAttribute('stroke-width', k > 0.985 ? '1' : '1.6');
        }
      }
      for (let i = 0; i < handles.edges.length; i++) {
        const edge = handles.edges[i];
        const k = easeInOut(clamp01((t - sched.edgeStart[i]) / EDGE_DRAW));
        if (edge.dashed) {
          /* a dashed path cannot be revealed by dash offset without destroying the
             pattern, so it fades while the solid edges draw */
          edge.path.setAttribute('stroke-dasharray', '5 4');
          edge.path.setAttribute('stroke-dashoffset', '0');
          edge.path.setAttribute('opacity', k.toFixed(3));
        } else {
          edge.path.setAttribute('stroke-dasharray', String(edge.len));
          edge.path.setAttribute('stroke-dashoffset', String(edge.len * (1 - k)));
          edge.path.setAttribute('opacity', '1');
        }
        /* An SVG marker paints even when the stroke is fully offset away, so the
           arrowhead is stamped only once its edge has finished drawing. */
        if (k > 0.985) {
          if (!edge.marked) { edge.path.setAttribute('marker-end', edge.marker || 'url(#ilab-arrow)'); edge.marked = true; }
        } else if (edge.marked) {
          edge.path.removeAttribute('marker-end');
          edge.marked = false;
        }
        if (edge.label) edge.label.setAttribute('opacity', clamp01((k - 0.4) / 0.6).toFixed(3));
        if (edge.dot) {
          if (!looping || t < sched.drawEnd) {
            edge.dot.setAttribute('opacity', '0');
          } else {
            const phase = (((t - sched.drawEnd) / PACKET_PERIOD) + i * 0.11) % 1;
            const pt = edge.pointAt(edge.len * easeInOut(phase));
            edge.dot.setAttribute('cx', String(pt.x));
            edge.dot.setAttribute('cy', String(pt.y));
            edge.dot.setAttribute('opacity', '1');
          }
        }
      }
    }

    function readReducedMotion() {
      try {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      } catch (e) { return false; }
    }

    /* ---------------------------- export: PNG / GIF ----------------------------
       The clipboard only accepts image/png, so "copy" ships the settled frame and the
       animated version is a downloaded GIF. Both paths inline the computed colours and
       fonts first, because a serialized SVG is detached from the page CSS and its
       var(--dsw-*) tokens would not resolve. */
    /* Chromium reports color-mix() results as `color(srgb r g b)`; the SVG
       image renderer used for PNG export does not accept that spelling, so
       normalise it to plain rgb()/rgba() before serialising the clone. */
    function svgExportColor(value) {
      const s = String(value == null ? '' : value);
      const m = s.match(/^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)$/);
      if (!m) return s;
      const channel = (v) => Math.max(0, Math.min(255, Math.round(Number(v) * 255)));
      const r = channel(m[1]), g = channel(m[2]), b = channel(m[3]);
      return m[4] !== undefined
        ? 'rgba(' + r + ', ' + g + ', ' + b + ', ' + Math.max(0, Math.min(1, Number(m[4]))) + ')'
        : 'rgb(' + r + ', ' + g + ', ' + b + ')';
    }

    function inlineSvgForExport(svg) {
      const clone = svg.cloneNode(true);
      const srcEls = [svg].concat(Array.prototype.slice.call(svg.querySelectorAll('*')));
      const dstEls = [clone].concat(Array.prototype.slice.call(clone.querySelectorAll('*')));
      for (let i = 0; i < srcEls.length; i++) {
        const src = srcEls[i], dst = dstEls[i];
        if (!dst || !src.getBoundingClientRect) continue;
        let cs = null;
        try { cs = window.getComputedStyle(src); } catch (e) { cs = null; }
        if (!cs) continue;
        if (cs.fill) dst.setAttribute('fill', svgExportColor(cs.fill));
        if (cs.stroke) dst.setAttribute('stroke', svgExportColor(cs.stroke));
        /* The cloned element still carries inline fill/stroke with var() or
           color-mix(); in a detached SVG those declarations become invalid at
           computed-value time and inherit black. Attributes above are already
           the resolved colours, so drop only those two inline properties. */
        try {
          if (dst.style) {
            dst.style.removeProperty('fill');
            dst.style.removeProperty('stroke');
            if (!dst.getAttribute('style')) dst.removeAttribute('style');
          }
        } catch (e) {}
        if (dst.tagName && dst.tagName.toLowerCase() === 'text') {
          dst.setAttribute('font-family', cs.fontFamily);
          dst.setAttribute('font-size', cs.fontSize);
          dst.setAttribute('font-weight', cs.fontWeight);
        }
      }
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.removeAttribute('style');
      return clone;
    }

    function svgSize(svg) {
      const vb = String((svg && svg.getAttribute('viewBox')) || '').split(/[\s,]+/).map(Number);
      return { w: Math.max(1, Math.round(vb[2] || 640)), h: Math.max(1, Math.round(vb[3] || 240)) };
    }

    function drawSvgToCtx(svg, ctx, bg, cw, ch) {
      return new Promise((resolve, reject) => {
        const clone = inlineSvgForExport(svg);
        const box = svgSize(svg);
        clone.setAttribute('width', String(box.w));
        clone.setAttribute('height', String(box.h));
        let xml = '';
        try { xml = new XMLSerializer().serializeToString(clone); } catch (e) { reject(e); return; }
        const img = new Image();
        img.onload = () => {
          ctx.fillStyle = bg || '#ffffff';
          ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          resolve();
        };
        img.onerror = () => reject(new Error('svg raster failed'));
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
      });
    }

    function canvasToBlob(canvas) {
      return new Promise((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
      });
    }

    function cssBackground(el) {
      try {
        const cs = window.getComputedStyle(el);
        if (cs && cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)') return cs.backgroundColor;
      } catch (e) {}
      return '#ffffff';
    }

    function downloadBlob(blob, name) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} }, 4000);
    }

    /* @flow-gif-encoder:begin */
    function gifPalette(hist, max) {
      const entries = [];
      hist.forEach((count, key) => entries.push({ r: (key >> 16) & 255, g: (key >> 8) & 255, b: key & 255, n: count }));
      if (!entries.length) return [[0, 0, 0], [255, 255, 255]];
      let boxes = [entries];
      while (boxes.length < max) {
        let pick = -1, score = -1, channel = 'r';
        for (let i = 0; i < boxes.length; i++) {
          const box = boxes[i];
          if (box.length < 2) continue;
          let rmin = 255, rmax = 0, gmin = 255, gmax = 0, bmin = 255, bmax = 0;
          for (let j = 0; j < box.length; j++) {
            const e = box[j];
            if (e.r < rmin) rmin = e.r; if (e.r > rmax) rmax = e.r;
            if (e.g < gmin) gmin = e.g; if (e.g > gmax) gmax = e.g;
            if (e.b < bmin) bmin = e.b; if (e.b > bmax) bmax = e.b;
          }
          const dr = rmax - rmin, dg = gmax - gmin, db = bmax - bmin;
          const s = Math.max(dr, dg, db) * Math.log(box.length + 1);
          if (s > score) { score = s; pick = i; channel = dr >= dg && dr >= db ? 'r' : dg >= db ? 'g' : 'b'; }
        }
        if (pick < 0) break;
        const box = boxes[pick].slice().sort((a, b) => a[channel] - b[channel]);
        const mid = box.length >> 1;
        boxes.splice(pick, 1, box.slice(0, mid), box.slice(mid));
      }
      return boxes.map((box) => {
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < box.length; i++) { r += box[i].r * box[i].n; g += box[i].g * box[i].n; b += box[i].b * box[i].n; n += box[i].n; }
        return n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)] : [0, 0, 0];
      });
    }

    function gifLzw(indices, minCode) {
      const clear = 1 << minCode, eoi = clear + 1;
      let size = minCode + 1, next = eoi + 1;
      let dict = new Map();
      const out = [];
      let acc = 0, bits = 0;
      const emit = (code) => {
        acc |= code << bits;
        bits += size;
        while (bits >= 8) { out.push(acc & 255); acc >>= 8; bits -= 8; }
      };
      emit(clear);
      let prefix = -1;
      for (let i = 0; i < indices.length; i++) {
        const k = indices[i];
        if (prefix < 0) { prefix = k; continue; }
        const key = prefix * 4096 + k;
        const found = dict.get(key);
        if (found !== undefined) { prefix = found; continue; }
        emit(prefix);
        if (next < 4096) {
          dict.set(key, next);
          next++;
          if (next > (1 << size) && size < 12) size++;
        } else {
          emit(clear);
          dict = new Map();
          size = minCode + 1;
          next = eoi + 1;
        }
        prefix = k;
      }
      if (prefix >= 0) emit(prefix);
      emit(eoi);
      if (bits > 0) out.push(acc & 255);
      return out;
    }

    /* frames: array of RGBA Uint8ClampedArray, all width*height*4 long. */
    function gifEncode(frames, width, height, delayCs) {
      const hist = new Map();
      for (let f = 0; f < frames.length; f++) {
        const px = frames[f];
        for (let i = 0; i < px.length; i += 8) {
          const key = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2];
          hist.set(key, (hist.get(key) || 0) + 1);
        }
      }
      const palette = gifPalette(hist, 256);
      const cache = new Map();
      const indexOf = (r, g, b) => {
        const key = (r << 16) | (g << 8) | b;
        const hit = cache.get(key);
        if (hit !== undefined) return hit;
        let best = 0, bestD = Infinity;
        for (let i = 0; i < palette.length; i++) {
          const p = palette[i];
          const dr = p[0] - r, dg = p[1] - g, db = p[2] - b;
          const d = dr * dr * 2 + dg * dg * 4 + db * db;
          if (d < bestD) { bestD = d; best = i; }
        }
        cache.set(key, best);
        return best;
      };
      const out = [];
      const push = (v) => { out.push(v & 255); };
      const push16 = (v) => { out.push(v & 255, (v >> 8) & 255); };
      const magic = 'GIF89a';
      for (let i = 0; i < magic.length; i++) push(magic.charCodeAt(i));
      push16(width); push16(height);
      push(0xF7); push(0); push(0);
      for (let i = 0; i < 256; i++) {
        const p = palette[i] || [0, 0, 0];
        push(p[0]); push(p[1]); push(p[2]);
      }
      push(0x21); push(0xFF); push(0x0B);
      const ns = 'NETSCAPE2.0';
      for (let i = 0; i < ns.length; i++) push(ns.charCodeAt(i));
      push(0x03); push(0x01); push16(0); push(0);
      for (let f = 0; f < frames.length; f++) {
        const px = frames[f];
        const idx = new Uint8Array(width * height);
        for (let i = 0, p = 0; i < px.length; i += 4, p++) idx[p] = indexOf(px[i], px[i + 1], px[i + 2]);
        push(0x21); push(0xF9); push(0x04); push(0x04); push16(delayCs); push(0); push(0);
        push(0x2C); push16(0); push16(0); push16(width); push16(height); push(0);
        const data = gifLzw(idx, 8);
        push(8);
        for (let i = 0; i < data.length; i += 255) {
          const end = Math.min(i + 255, data.length);
          push(end - i);
          for (let j = i; j < end; j++) push(data[j]);
        }
        push(0);
      }
      push(0x3B);
      return new Uint8Array(out);
    }
    /* @flow-gif-encoder:end */

    async function buildFlowGif(hostEl, wrapEl, parsed) {
      const svg = hostEl && hostEl.querySelector('svg');
      if (!svg) throw new Error('no svg');
      const bg = cssBackground(wrapEl);
      const box = svgSize(svg);
      const scale = Math.min(2, 1000 / box.w);
      const cw = Math.max(1, Math.round(box.w * scale));
      const ch = Math.max(1, Math.round(box.h * scale));
      const canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext('2d');
      const holder = document.createElement('div');
      holder.setAttribute('style', 'position:fixed;left:-20000px;top:0;opacity:0;pointer-events:none');
      const clone = svg.cloneNode(true);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      holder.appendChild(clone);
      document.body.appendChild(holder);
      const markerEl = clone.querySelector ? clone.querySelector('marker') : null;
      const handles = buildFlowHandles(clone, markerEl && markerEl.getAttribute ? markerEl.getAttribute('id') : '');
      const sched = parsed.sched;
      const span = Math.min(2600, sched.drawEnd + PACKET_PERIOD);
      const fps = span > 2200 ? 8 : 10;
      const count = Math.max(6, Math.round((span / 1000) * fps));
      const delayCs = Math.round(100 / fps);
      const frames = [];
      try {
        for (let i = 0; i <= count; i++) {
          applyFlowFrame(handles, sched, (i / count) * span, true);
          await drawSvgToCtx(clone, ctx, bg, cw, ch);
          frames.push(ctx.getImageData(0, 0, cw, ch).data);
        }
      } finally {
        if (holder.parentNode) holder.parentNode.removeChild(holder);
      }
      return new Blob([gifEncode(frames, cw, ch, delayCs)], { type: 'image/gif' });
    }

    function FlowCard(props) {
      const parsed = props.parsed;
      const mode = props.mode;
      const cardRef = React.useRef(null);
      const hostRef = React.useRef(null);
      const pausedRef = React.useRef(false);
      const arrowIdRef = React.useRef('');
      if (!arrowIdRef.current) arrowIdRef.current = 'ilab-arrow-' + (++arrowSeq);
      const [paused, setPaused] = React.useState(false);
      const [reduced, setReduced] = React.useState(readReducedMotion);
      const [note, setNote] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const [scrollInfo, setScrollInfo] = React.useState({ overflow: false, atEnd: false });
      const [flowFocused, setFlowFocused] = React.useState(false);
      const noteTimer = React.useRef(0);
      const animate = mode === 'auto' && !reduced;

      const syncFlowScroll = () => {
        const el = hostRef.current;
        if (!el) return;
        const overflow = el.scrollHeight > el.clientHeight + 4;
        const atEnd = !overflow || el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
        setScrollInfo((prev) => (prev.overflow === overflow && prev.atEnd === atEnd ? prev : { overflow: overflow, atEnd: atEnd }));
      };

      /* A tall TREE used to be fitted into a 320px-high SVG, shrinking 13px labels
         to ~5px. Keep the SVG at its natural height and scroll the overflow instead.
         Wide diagrams still fit their card width. */
      React.useEffect(() => {
        const el = hostRef.current;
        if (!el) return undefined;
        let raf = 0;
        const schedule = () => {
          if (raf) cancelAnimationFrame(raf);
          raf = requestAnimationFrame(syncFlowScroll);
        };
        schedule();
        let ro = null;
        try {
          if (window.ResizeObserver) {
            ro = new ResizeObserver(schedule);
            ro.observe(el);
          }
        } catch (e) { ro = null; }
        window.addEventListener('resize', schedule);
        return () => {
          if (raf) cancelAnimationFrame(raf);
          if (ro) ro.disconnect();
          window.removeEventListener('resize', schedule);
        };
      }, [parsed]);

      const flash = (text) => {
        setNote(text);
        if (noteTimer.current) clearTimeout(noteTimer.current);
        noteTimer.current = setTimeout(() => setNote(''), 1900);
      };
      React.useEffect(() => () => { if (noteTimer.current) clearTimeout(noteTimer.current); }, []);

      React.useEffect(() => {
        let mq = null;
        try { mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null; } catch (e) { mq = null; }
        if (!mq) return undefined;
        const sync = () => setReduced(!!mq.matches);
        sync();
        if (mq.addEventListener) mq.addEventListener('change', sync);
        return () => { if (mq.removeEventListener) mq.removeEventListener('change', sync); };
      }, []);

      React.useEffect(() => {
        const root = hostRef.current;
        if (!root) return undefined;
        const handles = buildFlowHandles(root, arrowIdRef.current);
        const sched = parsed.sched;
        const draw = (t) => applyFlowFrame(handles, sched, t, animate && !pausedRef.current);
        if (mode === 'off' || reduced) { draw(sched.drawEnd + 1); return undefined; }
        let raf = 0, last = 0, t = 0, visible = true, stopped = false;
        const step = (now) => {
          if (stopped) return;
          if (!last) last = now;
          const dt = Math.max(0, Math.min(now - last, 64));
          last = now;
          if (visible && !pausedRef.current) t += dt;
          draw(t);
          if (!animate && t >= sched.drawEnd) return;
          raf = window.requestAnimationFrame(step);
        };
        raf = window.requestAnimationFrame(step);
        let io = null;
        try {
          io = new IntersectionObserver((entries) => {
            visible = entries.some((en) => en.isIntersecting);
          }, { threshold: 0.1 });
          io.observe(root);
        } catch (e) { io = null; }
        return () => {
          stopped = true;
          if (raf) { try { window.cancelAnimationFrame(raf); } catch (e) {} }
          if (io) io.disconnect();
        };
      }, [parsed, animate, reduced, mode]);

      const toggle = () => {
        pausedRef.current = !pausedRef.current;
        setPaused(pausedRef.current);
      };
      const pauseBtn = animate
        ? h('button', {
          type: 'button', onClick: toggle, 'aria-pressed': paused,
          'aria-label': paused ? '播放动效' : '暂停动效',
          title: paused ? '播放动效' : '暂停动效',
          style: Object.assign({}, S.btn, { marginLeft: 10, padding: '3px 8px', fontSize: 11 }),
        }, paused ? '播放' : '暂停')
        : null;

      const copyPng = async () => {
        try {
          const root = hostRef.current;
          const svg = root && root.querySelector('svg');
          if (!svg) return;
          const box = svgSize(svg);
          const scale = Math.min(2, 1800 / box.w);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(box.w * scale);
          canvas.height = Math.round(box.h * scale);
          await drawSvgToCtx(svg, canvas.getContext('2d'), cssBackground(cardRef.current), canvas.width, canvas.height);
          const blob = await canvasToBlob(canvas);
          /* Host first: inside Desktop the Host writes the OS clipboard natively, which
             reaches apps that ignore the browser's image/png clipboard entry. The Host
             also parks the PNG in ~/.dsh/outbox/presentation-modes/. */
          let viaHost = '';
          let savedPath = '';
          try {
            const res = await fetch('api/presentation-modes/clipboard', { method: 'POST', body: blob });
            const data = await res.json();
            if (data && data.ok) {
              savedPath = String(data.path || '');
              if (data.via === 'electron') viaHost = 'electron';
            }
          } catch (e) { viaHost = ''; }
          if (viaHost) { flash('已复制 PNG'); return; }
          let copied = false;
          try {
            if (navigator.clipboard && window.ClipboardItem) {
              await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
              copied = true;
            }
          } catch (e) { copied = false; }
          if (copied) { flash('已复制 PNG'); return; }
          if (savedPath) { flash('已存到 outbox'); return; }
          downloadBlob(blob, 'flow.png');
          flash('已下载 PNG');
        } catch (e) { flash('复制失败'); }
      };

      const saveGif = async () => {
        if (busy) return;
        setBusy(true);
        flash('生成动图中…');
        try {
          const blob = await buildFlowGif(hostRef.current, cardRef.current, parsed);
          downloadBlob(blob, 'flow.gif');
          flash('已下载 GIF');
        } catch (e) { flash('动图生成失败'); }
        setBusy(false);
      };

      const tools = h('span', { style: { display: 'flex', alignItems: 'center', gap: 6, marginLeft: 10, flex: '0 0 auto' } },
        h('button', {
          type: 'button', onClick: copyPng, title: '复制为 PNG 图片，并留一份到 ~/.dsh/outbox',
          style: Object.assign({}, S.btn, { padding: '3px 8px', fontSize: 11 }),
        }, '复制'),
        h('button', {
          type: 'button', onClick: saveGif, disabled: busy, title: '下载循环动图 GIF',
          style: Object.assign({}, busy ? S.btnOff : S.btn, { padding: '3px 8px', fontSize: 11 }),
        }, busy ? '生成中' : '动图'),
        pauseBtn);

      const kindLabel = 'FLOW · ' + String((parsed.layout && parsed.layout.kind) || 'layered').toUpperCase();
      const showScrollHint = scrollInfo.overflow && !scrollInfo.atEnd;
      return h('div', { ref: cardRef, style: S.wrap },
        head(note || 'flow', kindLabel, tools),
        h('div', { style: Object.assign({}, S.body, { position: 'relative' }) },
          h('div', {
            ref: hostRef,
            'data-flow-viewport': '',
            onScroll: syncFlowScroll,
            onFocus: (e) => {
              try { setFlowFocused(e.currentTarget.matches(':focus-visible')); } catch (err) { setFlowFocused(true); }
            },
            onBlur: () => setFlowFocused(false),
            tabIndex: scrollInfo.overflow ? 0 : undefined,
            role: scrollInfo.overflow ? 'region' : undefined,
            'aria-label': scrollInfo.overflow ? '流程图，可上下滚动查看全部' : undefined,
            style: {
              maxHeight: 420, overflowY: 'auto', overflowX: 'hidden', overscrollBehavior: 'contain',
              outline: flowFocused ? '2px solid ' + T.brand : 'none', outlineOffset: 2,
            },
          },
            h('svg', {
              viewBox: '0 0 ' + parsed.layout.W + ' ' + parsed.layout.H, width: '100%', role: 'img',
              'aria-label': 'flow diagram',
              /* maxWidth keeps a 3-node diagram from being blown up to card width;
                 height stays natural so tall trees keep their 13px labels. */
              style: { display: 'block', maxWidth: parsed.layout.W + 'px', margin: '0 auto' },
            },
              arrowDefs(arrowIdRef.current),
              h('g', null, flowShapes(parsed.g, parsed.layout, animate)))),
          showScrollHint ? h('div', {
            'aria-hidden': true,
            'data-flow-fade': '',
            style: {
              position: 'absolute', left: 13, right: 13, bottom: 12, height: 72,
              background: 'linear-gradient(180deg, rgba(255,255,255,0), ' + T.bg + ' 78%)',
              pointerEvents: 'none', borderRadius: '0 0 9px 9px',
            },
          }) : null,
          showScrollHint ? h('div', {
            'aria-hidden': true,
            'data-flow-hint': '',
            style: {
              position: 'absolute', left: '50%', bottom: 18, transform: 'translateX(-50%)',
              background: T.bg, border: '1px solid ' + T.line2, borderRadius: 999,
              padding: '3px 9px', fontSize: 11, lineHeight: '16px', color: T.dim,
              boxShadow: '0 2px 8px rgba(15,23,42,.08)', pointerEvents: 'none', whiteSpace: 'nowrap',
            },
          }, '向下滚动查看全部') : null));
    }

    function metaMotion(meta) {
      const token = String(meta || '').trim().toLowerCase();
      if (token === 'static' || token === 'off') return 'off';
      if (token === 'once' || token === 'play' || token === 'animate') return 'once';
      if (token === 'loop' || token === 'gif') return 'auto';
      return '';
    }

    function FlowLayer(props) {
      const pref = useMotionMode();
      const code = props && props.code != null ? props.code : props && props.fence ? props.fence.code : '';
      const parsed = React.useMemo(() => {
        try {
          const g = parseFlow(code);
          if (!(g.names.length >= 2 && g.edges.length > 0)) return null;
          const layout = layoutFlow(g);
          return { g: g, layout: layout, sched: flowSchedule(g, layout.order) };
        } catch (e) { return null; }
      }, [code]);
      if (!(props && props.force) && !flagOn('flow')) return (props && props.children) || null;
      if (!parsed) return (props && props.children) || null;
      /* Chat renders the raw fence while the message streams, then the settled
         view — the same contract its own `math` layer uses. */
      if (props && props.streaming) return (props && props.children) || null;
      try {
        return h(FlowCard, { parsed: parsed, mode: metaMotion(props && props.meta) || pref });
      } catch (e) {
        return (props && props.children) || null;
      }
    }

    /* ---------------------------------------------- 2. choice card */
    /* ---------------------------------------------- 3. approval card */
    function splitHunk(text) {
      const lines = String(text || '').split('\n');
      const hasHead = lines.length > 1 && lines[0].charAt(0) === '@';
      return { header: hasHead ? lines[0] : '', lines: hasHead ? lines.slice(1) : lines };
    }

    /* ---------------- matrix fence: rendered comparison ---------------- */
    function parseMatrixText(code) {
      const out = { dims: [], rows: [], verdict: '', reverse: '' };
      String(code || '').split('\n').forEach((raw) => {
        const t = raw.trim();
        if (!t) return;
        if (/^dims?\s*[:：]/i.test(t)) {
          out.dims = t.replace(/^dims?\s*[:：]\s*/i, '').split('|').map((x) => x.trim()).filter(Boolean);
          return;
        }
        if (/^verdict\s*[:：]/i.test(t)) { out.verdict = t.replace(/^verdict\s*[:：]\s*/i, '').trim(); return; }
        if (/^reverse\s*[:：]/i.test(t)) { out.reverse = t.replace(/^reverse\s*[:：]\s*/i, '').trim(); return; }
        const a = t.search(/[:：]/);
        if (a < 0) return;
        const name = t.slice(0, a).trim();
        const cells = t.slice(a + 1).split('|').map((x) => x.trim());
        if (name) out.rows.push({ name: name, cells: cells });
      });
      return out;
    }

    function MatrixFence(props) {
      try {
        const m = parseMatrixText(props && props.code);
        const okShape = m.dims.length >= 2 && m.dims.length <= 5 && m.rows.length >= 2 && m.rows.length <= 5
          && m.rows.every((r) => r.cells.length === m.dims.length);
        if (!okShape) return (props && props.children) || null;
        const cellBase = { boxSizing: 'border-box', padding: '8px 10px', fontSize: 12.5, lineHeight: 1.45, color: T.ink, borderTop: '1px solid ' + T.line, overflowWrap: 'anywhere', wordBreak: 'break-word', whiteSpace: 'normal', verticalAlign: 'top', textAlign: 'left' };
        const headCell = Object.assign({}, cellBase, { borderTop: 'none', fontSize: 11, color: T.dim, fontWeight: 600 });
        /* The table's auto layout gives extra width to the columns whose content
           needs it, instead of charging every dimension the same 1fr share.
           Responsive floors keep short columns readable without overflowing
           the card on narrow screens. */
        const minCol = (i) => (i === 0 ? 'clamp(48px, 15vw, 80px)' : 'clamp(28px, 12vw, 64px)');
        const cellAt = (i, extra) => Object.assign({}, cellBase, { minWidth: minCol(i) }, extra);
        const headAt = (i) => Object.assign({}, headCell, { minWidth: minCol(i) });
        return h('div', { style: S.wrap },
          head('matrix', 'MATRIX'),
          h('div', { style: { padding: '10px 14px 14px' } },
            h('table', { style: { width: '100%', tableLayout: 'auto', borderCollapse: 'collapse' } },
              h('thead', null,
                h('tr', null,
                  h('td', { style: headAt(0), 'aria-hidden': true }),
                  m.dims.map((d, i) => h('th', { key: 'h' + i, scope: 'col', style: headAt(i + 1) }, d)))),
              h('tbody', null,
                m.rows.map((r, i) => h('tr', { key: 'n' + i },
                  h('th', { scope: 'row', style: cellAt(0, { fontWeight: 600 }) }, r.name),
                  r.cells.map((c, j) => h('td', { key: 'c' + i + '-' + j, style: cellAt(j + 1) }, c)))))),
            m.verdict ? h('div', { style: { marginTop: 12, padding: '8px 11px', borderRadius: 8, background: T.bg2, border: '1px solid ' + T.brand, fontSize: 13, fontWeight: 600, color: T.ink } }, m.verdict) : null,
            m.reverse ? h('div', { style: { marginTop: 6, fontSize: 11.5, color: T.dim } }, m.reverse) : null));
      } catch (e) {
        return (props && props.children) || null;
      }
    }

    /* ---------------- fence-hosted demos: inline, never inside a folded tool group ---------------- */
    function parseCardText(code) {
      const spec = { title: '', note: '', options: [] };
      String(code || '').split('\n').forEach((raw) => {
        const t = raw.trim();
        if (!t) return;
        if (t.charAt(0) === '-' || t.charAt(0) === '*') { spec.options.push(t.slice(1).trim()); return; }
        const m = t.match(/^(title|note|标题|备注)\s*[:：]\s*(.*)$/);
        if (m) { spec[m[1] === 'title' || m[1] === '标题' ? 'title' : 'note'] = m[2].trim(); return; }
        if (!spec.title) spec.title = t;
      });
      if (!spec.title) spec.title = '选一个';
      return spec;
    }

    function parseDiffText(code) {
      const hunks = [];
      let cur = null;
      let title = '';
      String(code || '').split('\n').forEach((raw) => {
        const t = raw.trim();
        if (!cur && /^title\s*[:：]/.test(t)) { title = t.replace(/^title\s*[:：]\s*/, ''); return; }
        if (t.indexOf('@@') === 0) { cur = [t]; hunks.push(cur); return; }
        if (cur) cur.push(raw);
      });
      return { title: title || '要保留哪些改动', hunks: hunks.map((x) => x.join('\n')) };
    }

    function parseBoardText(code) {
      const cols = [];
      let cur = null;
      String(code || '').split('\n').forEach((raw) => {
        const t = raw.trim();
        if (!t) return;
        if (t.charAt(0) === '#') { cur = { title: t.slice(1).trim(), items: [] }; cols.push(cur); return; }
        const parts = t.split('|');
        if (!cur) { cur = { title: '未分组', items: [] }; cols.push(cur); }
        cur.items.push([(parts[0] || '').trim(), (parts[1] || '').trim()]);
      });
      return cols;
    }

    function BoardFence(props) {
      if (!flagOn('board')) return (props && props.children) || null;
      try {
        const cols = parseBoardText(props && props.code);
        if (!cols.length) return (props && props.children) || null;
        return h('div', { style: S.wrap },
          head('labboard', 'BOARD'),
          h('div', { style: { padding: '14px 16px', display: 'flex', gap: 14, alignItems: 'flex-start' } },
            cols.map((c, i) => h('div', { key: i, style: { flex: '1 1 0', minWidth: 0 } },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 7, marginBottom: 9 } },
                h('span', { style: { width: 7, height: 7, borderRadius: 4, display: 'inline-block', background: i === 0 ? T.brand : (i === cols.length - 1 ? T.ok : T.dim) } }),
                h('span', { style: { fontWeight: 600, fontSize: 12.5, color: T.ink } }, c.title),
                h('span', { style: { color: T.dim, fontSize: 11.5 } }, String(c.items.length))),
              c.items.map((it, j) => h('div', { key: j, style: { border: '1px solid ' + T.line, borderRadius: 9, padding: '8px 10px', marginBottom: 7, background: T.bg2 } },
                h('div', { style: { fontSize: 12.5, color: T.ink, fontWeight: 500 } }, it[0]),
                it[1] ? h('div', { style: { fontSize: 11, color: T.dim, marginTop: 2 } }, it[1]) : null))))));
      } catch (e) { return (props && props.children) || null; }
    }

    /* ---------------- checklist fence ---------------- */
    var CHECK_TONE = { open: T.dim, doing: T.brand, blocked: T.err, done: T.ok, dropped: T.dim };

    function parseChecklistText(code) {
      const out = { sections: [] };
      let cur = { title: '', items: [] };
      out.sections.push(cur);
      String(code || '').split('\n').forEach((raw) => {
        const t = raw.trim();
        if (!t) return;
        if (t.charAt(0) === '#') { cur = { title: t.replace(/^#+\s*/, ''), items: [] }; out.sections.push(cur); return; }
        const m = t.match(/^[-*]\s*\[(.)\]\s*(.*)$/);
        if (m) {
          const mk = m[1].toLowerCase();
          const status = mk === 'x' ? 'done' : mk === '~' ? 'doing' : mk === '!' ? 'blocked' : mk === '-' ? 'dropped' : 'open';
          cur.items.push({ text: m[2].trim(), status: status });
          return;
        }
        const plain = t.match(/^[-*]\s*(.*)$/);
        if (plain) cur.items.push({ text: plain[1].trim(), status: 'open' });
      });
      out.sections = out.sections.filter((x) => x.items.length > 0);
      return out;
    }

    function ChecklistFence(props) {
      if (!(props && props.force) && !flagOn('checklist')) return (props && props.children) || null;
      try {
        const spec = parseChecklistText(props && props.code);
        const total = spec.sections.reduce((n, x) => n + x.items.length, 0);
        if (!total) return (props && props.children) || null;
        let done = 0;
        spec.sections.forEach((x) => x.items.forEach((it) => { if (it.status === 'done') done++; }));
        const pct = Math.round((done / total) * 100);
        const glyph = (s) => (s === 'done' ? '☑' : s === 'doing' ? '◐' : s === 'blocked' ? '!' : s === 'dropped' ? '–' : '☐');
        const row = (item, ii) => {
          const isDone = item.status === 'done';
          return h('div', {
            key: ii,
            style: { display: 'flex', alignItems: 'flex-start', gap: 9, padding: '7px 10px', border: '1px solid ' + T.line, borderRadius: 8, marginBottom: 6 },
          },
            h('span', { style: { color: isDone ? T.ok : CHECK_TONE[item.status], font: '600 13px/18px ' + MONO, width: 16, flex: '0 0 16px' } }, glyph(item.status)),
            h('span', { style: { fontSize: 13, lineHeight: '18px', textDecoration: isDone ? 'line-through' : 'none', color: isDone ? T.dim : T.ink } }, item.text));
        };
        return h('div', { style: S.wrap },
          head(done + '/' + total, 'LAB'),
          h('div', { style: { padding: '10px 14px 0' } },
            h('div', { style: { height: 4, borderRadius: 2, background: T.bg2, overflow: 'hidden' } },
              h('div', { style: { width: pct + '%', height: '100%', background: T.brand } }))),
          h('div', { style: { padding: '8px 14px 12px' } },
            spec.sections.map((x, si) => h('div', { key: si },
              x.title ? h('div', { style: { fontSize: 11.5, fontWeight: 600, color: T.dim, letterSpacing: '0.04em', margin: '8px 0 6px' } }, x.title) : null,
              x.items.map((it, ii) => row(it, ii))))),
          h('div', { style: S.foot }, h('span', null, '只读进度 · 状态由内容决定')));
      } catch (e) { return (props && props.children) || null; }
    }

    /* ---------------- compare fence: before/after evidence ---------------- */
    const COMPARE_BEFORE = '#b42318', COMPARE_AFTER = '#067647';

    function parseCompareText(code) {
      const out = { before: null, after: null };
      String(code || '').split('\n').forEach((raw) => {
        const t = raw.trim();
        if (!t) return;
        const m = t.match(/^(before|after)\s*[:：]\s*(.*)$/i);
        if (!m) return;
        const key = m[1].toLowerCase();
        if (out[key]) return;
        const body = m[2];
        const bar = body.indexOf('|');
        let path = (bar >= 0 ? body.slice(0, bar) : body).trim();
        const caption = bar >= 0 ? body.slice(bar + 1).trim() : '';
        path = path.replace(/^["'`]+|["'`]+$/g, '');
        if (path) out[key] = { path: path, caption: caption };
      });
      return out;
    }

    /* DSH's authenticated file route already backs Markdown images; reuse it
       instead of opening a second image-serving route in this plugin. */
    function compareFileUrl(path) {
      const p = String(path || '');
      if (!p || /^[/\\]{2}/.test(p) || (!/^[A-Za-z]:[\\/]/.test(p) && !p.startsWith('/'))) return '';
      try {
        return new URL('api/file?path=' + encodeURIComponent(p), document.baseURI).href;
      } catch (e) { return ''; }
    }

    function compareBar(kind, caption) {
      const label = kind === 'before' ? 'BEFORE' : 'AFTER';
      return h('div', {
        'data-bar': kind,
        style: {
          background: kind === 'before' ? COMPARE_BEFORE : COMPARE_AFTER,
          color: '#fff', borderRadius: 6, padding: '5px 10px',
          fontSize: 12, lineHeight: '17px', fontWeight: 600, overflowWrap: 'anywhere',
        },
      }, label + (caption ? ' — ' + caption : ''));
    }

    function CompareCard(props) {
      const before = props.before, after = props.after;
      const [failed, setFailed] = React.useState({ before: false, after: false });
      const [widths, setWidths] = React.useState({ before: 0, after: 0 });
      const record = (side, width) => {
        setWidths((prev) => {
          if (prev[side] === width) return prev;
          const next = Object.assign({}, prev);
          next[side] = width;
          return next;
        });
      };
      const fail = (side) => setFailed((prev) => (prev[side] ? prev : Object.assign({}, prev, { [side]: true })));
      const warn = widths.before && widths.after && Math.abs(widths.before - widths.after) > 1
        ? '两张图宽度不一致：' + widths.before + 'px / ' + widths.after + 'px；对照可能不可比。'
        : '';
      const side = (kind, item) => h('div', { key: kind, 'data-side': kind, style: { marginTop: kind === 'after' ? 14 : 0 } },
        compareBar(kind, item.caption),
        failed[kind]
          ? h('div', { style: { marginTop: 6, padding: '10px 12px', border: '1px dashed ' + T.err, borderRadius: 6, color: T.err, fontSize: 12, lineHeight: 1.5, overflowWrap: 'anywhere' } }, '图片加载失败：' + item.path)
          : h('img', {
            src: item.url,
            alt: (kind === 'before' ? 'before' : 'after') + (item.caption ? ': ' + item.caption : ''),
            onLoad: (e) => record(kind, e.currentTarget.naturalWidth || 0),
            onError: () => fail(kind),
            style: { display: 'block', width: '100%', height: 'auto', marginTop: 6, borderRadius: 6, border: '1px solid ' + T.line, background: T.bg },
          }));
      return h('div', { 'data-compare': '', style: S.wrap },
        head('compare', 'COMPARE'),
        h('div', { style: { padding: '12px 13px 14px' } },
          warn ? h('div', { 'data-compare-warn': '', style: { marginBottom: 10, fontSize: 11.5, lineHeight: 1.5, color: T.err } }, warn) : null,
          side('before', before),
          side('after', after)));
    }

    function CompareFence(props) {
      if (!(props && props.force) && !flagOn('compare')) return (props && props.children) || null;
      if (props && props.streaming) return (props && props.children) || null;
      try {
        const spec = parseCompareText(props && props.code);
        if (!spec.before || !spec.after) return (props && props.children) || null;
        const beforeUrl = compareFileUrl(spec.before.path);
        const afterUrl = compareFileUrl(spec.after.path);
        if (!beforeUrl || !afterUrl) return (props && props.children) || null;
        return h(CompareCard, {
          key: beforeUrl + '|' + afterUrl,
          before: { path: spec.before.path, caption: spec.before.caption, url: beforeUrl },
          after: { path: spec.after.path, caption: spec.after.caption, url: afterUrl },
        });
      } catch (e) {
        return (props && props.children) || null;
      }
    }

    /* ---------------- mindmap fence: outline -> static SVG (right / both) ---------------- */
    /* Layout is a client-wide preference: the Host prompt only needs to know
       the outline syntax, while the plugin page picks right-only (default) or
       both sides. Nothing here calls the model or the network. */
    var MINDMAP_LAYOUT_KEY = 'presentation-modes.mindmap.layout.v1';
    var MINDMAP_LAYOUT_DEFAULT = 'right';
    var MINDMAP_LAYOUT_OPTS = [
      { key: 'right', label: '单侧向右' },
      { key: 'both', label: '双侧平衡' },
    ];
    var MINDMAP_MAX_NODES = 30;
    var MINDMAP_MAX_DEPTH = 3;
    var MINDMAP_MAX_BRANCHES = 8;
    var MINDMAP_MAX_WIDTH = 1450;
    var MINDMAP_MIN_SCALE = 0.88;
    var MINDMAP_FONT = '"Microsoft YaHei", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif';
    var MINDMAP_PALETTE = [
      { base: '#3478d4' },
      { base: '#c87221' },
      { base: '#1b8d68' },
      { base: '#7a56cc' },
      { base: '#c94b68' },
      { base: '#1f8a9e' },
    ];
    var MINDMAP_TEXT = [
      { weight: 700, size: 17, lineH: 25, padX: 24, padY: 14, maxW: 250, minW: 0, center: true },
      { weight: 600, size: 14, lineH: 21, padX: 17, padY: 8, maxW: 172, minW: 82, center: true },
      { weight: 600, size: 13, lineH: 20, padX: 3, padY: 4, maxW: 152, minW: 0, center: false },
      { weight: 500, size: 12.5, lineH: 19, padX: 3, padY: 3, maxW: 168, minW: 0, center: false },
    ];

    function loadMindmapLayout() {
      try {
        var v = window.localStorage.getItem(MINDMAP_LAYOUT_KEY);
        if (v === 'right' || v === 'both') return v;
      } catch (e) {}
      return MINDMAP_LAYOUT_DEFAULT;
    }

    function setMindmapLayout(value) {
      var next = value === 'both' ? 'both' : 'right';
      try { window.localStorage.setItem(MINDMAP_LAYOUT_KEY, next); } catch (e) {}
      state.listeners.slice().forEach((fn) => { try { fn(); } catch (e) {} });
    }

    function useMindmapLayout() {
      const [layout, setLayout] = React.useState(loadMindmapLayout);
      React.useEffect(() => {
        const fn = () => setLayout(loadMindmapLayout());
        state.listeners.push(fn);
        return () => { state.listeners = state.listeners.filter((x) => x !== fn); };
      }, []);
      return layout;
    }

    function mindmapSiblingGap(childDepth) {
      return childDepth === 1 ? 24 : childDepth === 2 ? 12 : 8;
    }

    function mindmapGapBefore(depth) {
      return depth === 1 ? 58 : depth === 2 ? 46 : 36;
    }

    /* A single root is required. Each later line attaches to the nearest
       previous line with a smaller indent (the same stack rule Mermaid uses).
       Bullets are optional so a Markdown-looking outline is accepted too. */
    function parseMindmap(code) {
      const rows = String(code == null ? '' : code).replace(/\r\n?/g, '\n').split('\n')
        .map((raw) => raw.replace(/\t/g, '  '))
        .filter((raw) => raw.trim().length > 0)
        .map((raw) => {
          const m = raw.match(/^(\s*)(?:[-*]\s+)?(.*)$/);
          return { indent: m[1].length, text: m[2].trim() };
        })
        .filter((row) => row.text.length > 0);
      if (!rows.length) return null;
      const root = { text: rows[0].text, depth: 0, branch: -1, children: [] };
      const stack = [{ indent: rows[0].indent, node: root }];
      let count = 1;
      for (let i = 1; i < rows.length; i += 1) {
        const row = rows[i];
        if (row.indent <= stack[0].indent) return null;
        while (stack.length > 1 && row.indent <= stack[stack.length - 1].indent) stack.pop();
        const top = stack[stack.length - 1];
        if (row.indent <= top.indent) return null;
        const depth = top.node.depth + 1;
        if (depth > MINDMAP_MAX_DEPTH) return null;
        const branch = top.node.depth === 0 ? root.children.length : top.node.branch;
        if (top.node.depth === 0 && branch >= MINDMAP_MAX_BRANCHES) return null;
        count += 1;
        if (count > MINDMAP_MAX_NODES) return null;
        const node = { text: row.text, depth: depth, branch: branch, children: [] };
        top.node.children.push(node);
        stack.push({ indent: row.indent, node: node });
      }
      return root.children.length ? root : null;
    }

    function mindmapMeasureNode(node) {
      const s = MINDMAP_TEXT[Math.min(node.depth, MINDMAP_TEXT.length - 1)];
      const lines = wrapText(node.text, s.maxW, s.size);
      const lineW = Math.max.apply(null, lines.map((line) => textWidth(line, s.size)));
      node.style = s;
      node.lines = lines;
      node.w = Math.max(s.minW, Math.ceil(lineW + s.padX * 2 + 2));
      node.h = lines.length * s.lineH + s.padY * 2;
      if (!node.children.length) {
        node.blockH = node.h;
        return node.blockH;
      }
      let childrenH = 0;
      node.children.forEach((child, index) => {
        if (index) childrenH += mindmapSiblingGap(child.depth);
        childrenH += mindmapMeasureNode(child);
      });
      node.blockH = Math.max(node.h, childrenH);
      return node.blockH;
    }

    function mindmapSideHeight(list) {
      let h = 0;
      list.forEach((node, index) => {
        if (index) h += 24;
        h += node.blockH;
      });
      return h;
    }

    /* Keep original order: the right side gets a prefix, the left side the
       suffix. Pick the split with the smallest height difference; ties prefer
       a split close to the middle. */
    function mindmapBalanceSplit(branches) {
      if (branches.length < 2) return branches.length;
      let bestK = 1, bestDiff = Infinity, bestOff = Infinity;
      for (let k = 1; k < branches.length; k += 1) {
        const diff = Math.abs(mindmapSideHeight(branches.slice(0, k)) - mindmapSideHeight(branches.slice(k)));
        const off = Math.abs(k - branches.length / 2);
        if (diff < bestDiff - 0.01 || (Math.abs(diff - bestDiff) <= 0.01 && off < bestOff)) {
          bestK = k;
          bestDiff = diff;
          bestOff = off;
        }
      }
      return bestK;
    }

    function mindmapPaint(node, color) {
      node.color = color;
      node.children.forEach((child) => mindmapPaint(child, color));
    }

    function layoutMindmap(root, mode) {
      if (!root) return null;
      mindmapMeasureNode(root);
      const branches = root.children;
      branches.forEach((branch, index) => {
        branch.branchIndex = index;
        mindmapPaint(branch, MINDMAP_PALETTE[index % MINDMAP_PALETTE.length]);
      });
      const both = mode === 'both';
      const split = both ? mindmapBalanceSplit(branches) : branches.length;
      const rightBranches = branches.slice(0, split);
      const leftBranches = both ? branches.slice(split) : [];

      const colW = [];
      const visit = (node) => {
        if (node.depth > 0) colW[node.depth] = Math.max(colW[node.depth] || 0, node.w);
        node.children.forEach(visit);
      };
      visit(root);
      let maxDepth = 0;
      for (let d = 1; d < colW.length; d += 1) if (colW[d] > 0) maxDepth = d;

      const padX = 20, padY = 20;
      const rightH = mindmapSideHeight(rightBranches);
      const leftH = mindmapSideHeight(leftBranches);
      const contentH = Math.max(rightH, leftH, root.h, 1);
      const height = Math.ceil(padY * 2 + contentH);
      const rootCenterY = padY + contentH / 2;
      root.y = rootCenterY - root.h / 2;
      root.side = 'center';

      const rightX = [];
      const leftRightX = [];
      let width;
      if (leftBranches.length) {
        let reach = 0;
        for (let d = 1; d <= maxDepth; d += 1) reach += mindmapGapBefore(d) + (colW[d] || 0);
        const rootCenterX = padX + reach + root.w / 2;
        root.x = rootCenterX - root.w / 2;
        let cur = rootCenterX + root.w / 2;
        for (let d = 1; d <= maxDepth; d += 1) {
          cur += mindmapGapBefore(d);
          rightX[d] = cur;
          cur += colW[d] || 0;
        }
        cur = rootCenterX - root.w / 2;
        for (let d = 1; d <= maxDepth; d += 1) {
          cur -= mindmapGapBefore(d);
          leftRightX[d] = cur;
          cur -= colW[d] || 0;
        }
        width = Math.ceil(root.w + 2 * reach + 2 * padX);
      } else {
        root.x = padX;
        let cur = root.x + root.w;
        for (let d = 1; d <= maxDepth; d += 1) {
          cur += mindmapGapBefore(d);
          rightX[d] = cur;
          cur += colW[d] || 0;
        }
        width = Math.ceil(cur + padX);
      }

      function place(node, top, side) {
        node.side = side;
        node.y = top + (node.blockH - node.h) / 2;
        node.x = side === 'right' ? rightX[node.depth] : leftRightX[node.depth] - node.w;
        if (!node.children.length) return;
        const gap = mindmapSiblingGap(node.depth + 1);
        let total = 0;
        node.children.forEach((child, index) => {
          if (index) total += gap;
          total += child.blockH;
        });
        let y = top + (node.blockH - total) / 2;
        node.children.forEach((child, index) => {
          if (index) y += gap;
          place(child, y, side);
          y += child.blockH;
        });
      }

      function stackSide(list, side, totalH) {
        let y = rootCenterY - totalH / 2;
        list.forEach((node, index) => {
          if (index) y += 24;
          place(node, y, side);
          y += node.blockH;
        });
      }
      stackSide(rightBranches, 'right', rightH);
      stackSide(leftBranches, 'left', leftH);

      return {
        width: width, height: height, rootCenterY: rootCenterY,
        mode: both ? 'both' : 'right',
        appliedMode: leftBranches.length ? 'both' : 'right',
        root: root, branches: branches, right: rightBranches, left: leftBranches,
        maxDepth: maxDepth,
      };
    }

    function mindmapEdgePath(parent, child) {
      const right = child.side !== 'left';
      const sx = right
        ? (parent.depth === 0 ? parent.x + parent.w : parent.x + parent.w + 4)
        : (parent.depth === 0 ? parent.x : parent.x - 4);
      const sy = parent.y + parent.h / 2;
      const ex = right ? child.x - 4 : child.x + child.w + 4;
      const ey = child.y + child.h / 2;
      const span = Math.abs(ex - sx);
      const bend = Math.max(22, Math.min(span * 0.5, 58));
      const c1 = right ? sx + bend : sx - bend;
      const c2 = right ? ex - bend : ex + bend;
      return 'M ' + [sx, sy].map((n) => n.toFixed(2)).join(' ')
        + ' C ' + [c1, sy, c2, ey, ex, ey].map((n) => n.toFixed(2)).join(' ');
    }

    function roundMindmap(n) { return Math.round(n * 100) / 100; }

    function mindmapSvg(layout) {
      const nodes = [];
      const edges = [];
      const walk = (node) => {
        nodes.push(node);
        node.children.forEach((child) => {
          edges.push({ parent: node, child: child });
          walk(child);
        });
      };
      walk(layout.root);

      const edgeNodes = edges.map(({ parent, child }, index) => h('path', {
        key: 'e' + index, d: mindmapEdgePath(parent, child), fill: 'none',
        stroke: child.color.base,
        strokeWidth: child.depth === 1 ? 2 : child.depth === 2 ? 1.8 : 1.55,
        strokeLinecap: 'round', opacity: 0.86,
        'data-edge': parent.text + '→' + child.text,
      }));

      const nodeNodes = nodes.map((node, index) => {
        const s = node.style;
        const isRoot = node.depth === 0;
        const isPill = node.depth <= 1;
        const tx = s.center ? node.x + node.w / 2 : node.x + s.padX;
        const parts = [];
        if (isPill) {
          const pill = isRoot
            ? { fill: T.brand, style: { filter: 'drop-shadow(0 3px 4px rgba(30, 27, 75, 0.22))' } }
            : {
              fill: T.bg2, stroke: node.color.base,
              style: {
                fill: 'color-mix(in srgb, ' + node.color.base + ' 11%, ' + T.bg + ')',
                stroke: 'color-mix(in srgb, ' + node.color.base + ' 46%, ' + T.line + ')',
              },
            };
          parts.push(h('rect', Object.assign({
            key: 'box', x: roundMindmap(node.x), y: roundMindmap(node.y),
            width: node.w, height: node.h, rx: isRoot ? 14 : 10,
            strokeWidth: isRoot ? 0 : 1,
          }, pill)));
        }
        node.lines.forEach((line, li) => {
          parts.push(h('text', {
            key: 't' + li, x: roundMindmap(tx), y: roundMindmap(node.y + s.padY + s.lineH * (li + 0.5)),
            textAnchor: s.center ? 'middle' : 'start', dominantBaseline: 'central',
            fontSize: s.size, fontWeight: s.weight, fill: isRoot ? T.bg : T.ink,
          }, line));
        });
        if (node.depth >= 2) {
          parts.push(h('line', {
            key: 'u', x1: roundMindmap(node.x), x2: roundMindmap(node.x + node.w),
            y1: roundMindmap(node.y + node.h - 1.6), y2: roundMindmap(node.y + node.h - 1.6),
            stroke: node.color.base, strokeWidth: node.depth === 2 ? 2.4 : 1.8,
            strokeLinecap: 'round', opacity: node.depth === 2 ? 0.92 : 0.72,
          }));
        }
        return h('g', {
          key: 'n' + index, 'data-node': node.text, 'data-depth': node.depth, 'data-side': node.side,
        }, parts);
      });

      return h('svg', {
        viewBox: '0 0 ' + layout.width + ' ' + layout.height, role: 'img',
        'aria-label': '脑图：' + layout.root.text, fontFamily: MINDMAP_FONT,
        style: {
          display: 'block', width: '100%', height: 'auto',
          maxWidth: layout.width + 'px',
          minWidth: Math.ceil(layout.width * MINDMAP_MIN_SCALE) + 'px',
          margin: '0 auto', overflow: 'visible',
        },
      },
        h('g', { fill: 'none', strokeLinecap: 'round' }, edgeNodes),
        h('g', null, nodeNodes));
    }

    /* XMind 2021 accepts a tab-indented plain-text outline when pasted: one
       tab per depth level, no Markdown markers, exactly one line per node.
       Keep the payload free of leading/trailing newlines or empty lines, so
       any empty topic in XMind can only come from the target map itself. */
    function mindmapOutline(root) {
      if (!root) return '';
      const lines = [];
      const walk = (node) => {
        const label = String(node.text == null ? '' : node.text)
          .replace(/[\t\r\n]+/g, ' ').trim();
        lines.push('\t'.repeat(Math.max(0, node.depth)) + label);
        node.children.forEach(walk);
      };
      walk(root);
      return lines.join('\n');
    }

    async function copyPlainText(text) {
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch (e) { copied = false; }
      if (copied) return true;
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        ta.style.top = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = !!(document.execCommand && document.execCommand('copy'));
        document.body.removeChild(ta);
        return ok;
      } catch (e) { return false; }
    }

    function MindmapFence(props) {
      const layoutPref = useMindmapLayout();
      const [flash, setFlash] = React.useState('');
      const [busy, setBusy] = React.useState(false);
      const flashTimer = React.useRef(0);
      const cardRef = React.useRef(null);
      const code = props && props.code != null ? props.code : props && props.fence ? props.fence.code : '';
      const layout = React.useMemo(() => {
        try {
          const root = parseMindmap(code);
          if (!root) return null;
          const laid = layoutMindmap(root, layoutPref);
          return laid && laid.width <= MINDMAP_MAX_WIDTH ? laid : null;
        } catch (e) { return null; }
      }, [code, layoutPref]);
      React.useEffect(() => () => {
        if (flashTimer.current) clearTimeout(flashTimer.current);
      }, []);
      const showFlash = (value) => {
        setFlash(value);
        if (flashTimer.current) clearTimeout(flashTimer.current);
        flashTimer.current = setTimeout(() => setFlash(''), 2000);
      };
      if (!(props && props.force) && !flagOn('mindmap')) return (props && props.children) || null;
      if (!layout) return (props && props.children) || null;

      const copyOutline = async () => {
        const ok = await copyPlainText(mindmapOutline(layout.root));
        showFlash(ok ? 'outline-ok' : 'outline-fail');
      };

      const copyImage = async () => {
        if (busy) return;
        setBusy(true);
        try {
          const rootEl = cardRef.current;
          const svg = rootEl && rootEl.querySelector('svg');
          if (!svg) throw new Error('no svg');
          const box = svgSize(svg);
          const scale = Math.min(2, 1800 / box.w);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(box.w * scale));
          canvas.height = Math.max(1, Math.round(box.h * scale));
          await drawSvgToCtx(svg, canvas.getContext('2d'), cssBackground(rootEl), canvas.width, canvas.height);
          const blob = await canvasToBlob(canvas);
          /* Reuse the flow clipboard path: Electron writes the OS clipboard
             natively (CF_DIB / NSPasteboard) and also parks a PNG in outbox. */
          let viaHost = '';
          let savedPath = '';
          try {
            const res = await fetch('api/presentation-modes/clipboard', { method: 'POST', body: blob });
            const data = await res.json();
            if (data && data.ok) {
              savedPath = String(data.path || '');
              if (data.via === 'electron') viaHost = 'electron';
            }
          } catch (e) { viaHost = ''; }
          if (viaHost) { showFlash('png-ok'); return; }
          let copied = false;
          try {
            if (navigator.clipboard && window.ClipboardItem) {
              await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
              copied = true;
            }
          } catch (e) { copied = false; }
          if (copied) { showFlash('png-ok'); return; }
          if (savedPath) { showFlash('png-saved'); return; }
          downloadBlob(blob, 'mindmap.png');
          showFlash('png-download');
        } catch (e) {
          showFlash('png-fail');
        } finally {
          setBusy(false);
        }
      };

      const badge = 'MINDMAP · ' + (layout.appliedMode === 'both' ? 'BOTH' : 'RIGHT');
      const outlineLabel = flash === 'outline-ok' ? '已复制' : flash === 'outline-fail' ? '复制失败' : '复制大纲';
      const pngLabel = busy ? '生成中…'
        : flash === 'png-ok' ? '已复制'
          : flash === 'png-fail' ? '复制失败'
            : flash === 'png-saved' ? '已存 outbox'
              : flash === 'png-download' ? '已下载' : '复制图片';
      const actions = h('span', { style: { display: 'flex', alignItems: 'center', gap: 6, marginLeft: 10, flex: '0 0 auto' } },
        h('button', {
          type: 'button', onClick: copyOutline,
          title: '复制 Tab 缩进整棵大纲（含根），可直接粘贴到 XMind 画布',
          'aria-label': '复制 Tab 缩进整棵大纲（含根），可直接粘贴到 XMind 画布',
          style: Object.assign({}, flash === 'outline-fail' ? S.btnOff : S.btn, { padding: '3px 8px', fontSize: 11 }),
        }, outlineLabel),
        h('button', {
          type: 'button', onClick: copyImage, disabled: busy,
          title: '复制为 PNG 图片，可粘贴到 XMind 作为图片',
          'aria-label': '复制为 PNG 图片，可粘贴到 XMind 作为图片',
          style: Object.assign({}, busy || flash === 'png-fail' ? S.btnOff : S.btn, { padding: '3px 8px', fontSize: 11 }),
        }, pngLabel));
      return h('div', { ref: cardRef, style: S.wrap },
        head('mindmap', badge, actions),
        h('div', {
          tabIndex: 0, role: 'region', 'aria-label': '脑图（可横向滚动）',
          style: { padding: '12px 16px', overflowX: 'auto' },
        }, mindmapSvg(layout)));
    }

    /* ---------------- enablement store (plugin page toggles) ---------------- */
    var PLUGIN_KEY = 'dsh-presentation-modes';
    var STORE_KEY = 'presentation-modes.enabled.v1';
    var DEFAULTS = { matrix: true, flow: true, board: true, checklist: true, compare: true, mindmap: true };
    var META = [
      { key: 'matrix', name: '对比矩阵', host: 'fence · matrix', graduated: true, desc: '候选 × 维度对照，Dimensions / Matrix / Verdict / Stop。' },
      { key: 'flow', name: '流程图', host: 'fence · flow', graduated: true, desc: 'A -> B | 标签，画出方框与箭头。' },
      { key: 'board', name: '交付看板', host: 'fence · labboard', graduated: true, desc: '按 `# 列名` + `标题 | 说明` 画出的多列卡片。' },
      { key: 'checklist', name: '清单', host: 'fence · checklist', graduated: true, desc: '五态条目 + 进度条，只读展示进度。' },
      { key: 'compare', name: '对比图', host: 'fence · compare', graduated: false, desc: 'before / after 两张同视口截图 + caption，改前改后上下对照。' },
      { key: 'mindmap', name: '脑图', host: 'fence · mindmap', graduated: false, desc: '单根缩进大纲，渲染成静态 SVG 脑图；布局默认单侧向右。' },
    ];
    var state = { flags: null, listeners: [] };

    function loadFlags() {
      if (state.flags) return state.flags;
      var next = Object.assign({}, DEFAULTS);
      try {
        var raw = window.localStorage.getItem(STORE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          for (var k in next) if (parsed && typeof parsed[k] === 'boolean') next[k] = parsed[k];
        }
      } catch (e) {}
      state.flags = next;
      return next;
    }

    function setFlag(key, on) {
      var flags = Object.assign({}, loadFlags());
      flags[key] = !!on;
      state.flags = flags;
      try { window.localStorage.setItem(STORE_KEY, JSON.stringify(flags)); } catch (e) {}
      pushFlags(flags);
      state.listeners.slice().forEach((fn) => { try { fn(); } catch (e) {} });
    }

    function pushFlags(flags) {
      try {
        fetch('api/presentation-modes/enabled', {
          method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ flags: flags }),
        }).catch(() => {});
      } catch (e) {}
    }

    function hydrateFlags() {
      try {
        fetch('api/presentation-modes/enabled', {
          method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
        })
          .then((r) => r.json())
          .then((d) => {
            if (!d || !d.ok || !d.flags) return;
            const merged = Object.assign({}, loadFlags());
            Object.keys(merged).forEach((k) => { if (typeof d.flags[k] === 'boolean') merged[k] = d.flags[k]; });
            state.flags = merged;
            try { window.localStorage.setItem(STORE_KEY, JSON.stringify(merged)); } catch (e) {}
            state.listeners.slice().forEach((fn) => { try { fn(); } catch (e) {} });
          })
          .catch(() => {});
      } catch (e) {}
    }

    function useFlag(key) {
      const [on, setOn] = React.useState(loadFlags()[key] !== false);
      React.useEffect(() => {
        const fn = () => setOn(loadFlags()[key] !== false);
        state.listeners.push(fn);
        return () => { state.listeners = state.listeners.filter((x) => x !== fn); };
      }, [key]);
      return on;
    }

    function flagOn(key) { return loadFlags()[key] !== false; }

    /* Motion is a client-only preference: it never reaches the Host, because the
       fence gate and the injection block do not depend on it. */
    var MOTION_KEY = 'presentation-modes.motion.v1';
    var MOTION_DEFAULT = 'auto';
    var MOTION_OPTS = [
      { key: 'off', label: '关' },
      { key: 'once', label: '单次' },
      { key: 'auto', label: '循环' },
    ];

    function loadMotion() {
      try {
        var v = window.localStorage.getItem(MOTION_KEY);
        if (v === 'off' || v === 'once' || v === 'auto') return v;
      } catch (e) {}
      return MOTION_DEFAULT;
    }

    function setMotion(value) {
      try { window.localStorage.setItem(MOTION_KEY, value); } catch (e) {}
      state.listeners.slice().forEach((fn) => { try { fn(); } catch (e) {} });
    }

    function useMotionMode() {
      const [mode, setMode] = React.useState(loadMotion);
      React.useEffect(() => {
        const fn = () => setMode(loadMotion());
        state.listeners.push(fn);
        return () => { state.listeners = state.listeners.filter((x) => x !== fn); };
      }, []);
      return mode;
    }

    function ConfigPanel(props) {
      const [tick, setTick] = React.useState(0);
      const [preview, setPreview] = React.useState(null);
      React.useEffect(() => {
        const fn = () => setTick((n) => n + 1);
        state.listeners.push(fn);
        return () => { state.listeners = state.listeners.filter((x) => x !== fn); };
      }, []);
      const flags = loadFlags();
      const on = META.filter((m) => flags[m.key] !== false).length;
      const grad = META.filter((m) => m.graduated && flags[m.key] !== false).length;
      if (props && props.view === 'summary') {
        return h('span', { style: { fontSize: 12, color: T.dim } }, on + ' / ' + META.length + ' 个交互方式开启 · 转正 ' + grad);
      }
      return h('div', { style: { marginTop: 18 } },
        h('div', { style: { fontSize: 13, fontWeight: 600, color: T.ink, marginBottom: 2 } }, '交互方式'),
        h('div', { style: { fontSize: 11.5, color: T.dim, marginBottom: 10 } }, '开关立即生效，不需要重启；关闭后该形态退回文字或 markdown。'),
        META.map((m) => {
          const on = flags[m.key] !== false;
          return h('div', { key: m.key, style: { display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderTop: '1px solid ' + T.line } },
            h('button', {
              type: 'button', onClick: () => setPreview(m.key), title: '点击看大图',
              style: { padding: 0, border: '1px solid ' + T.line, borderRadius: 8, background: T.bg2, cursor: 'zoom-in', flex: '0 0 auto', lineHeight: 0 },
            }, h(MiniThumbSafe, { which: m.key })),
            h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 7 } },
                h('span', { style: { fontSize: 13, fontWeight: 500, color: T.ink } }, m.name),
                h('span', { style: { font: '700 9.5px/1 ' + MONO, letterSpacing: '0.06em', padding: '3px 6px', borderRadius: 999, color: m.graduated ? T.ok : T.brand, border: '1px solid ' + (m.graduated ? T.ok : T.brand) } }, m.graduated ? '转正' : 'LAB')),
              h('div', { style: { fontSize: 11, color: T.dim, marginTop: 3 } }, m.desc + ' · ' + m.host)),
            h('button', {
              type: 'button', role: 'switch', 'aria-checked': on, onClick: () => setFlag(m.key, !on),
              style: { width: 38, height: 20, borderRadius: 10, border: '1px solid ' + (on ? T.brand : T.line2), background: on ? T.brand : T.bg2, cursor: 'pointer', flex: '0 0 38px', position: 'relative', padding: 0 },
            }, h('span', { style: { position: 'absolute', top: 2, left: on ? 20 : 2, width: 14, height: 14, borderRadius: 7, background: on ? T.bg : T.dim, transition: 'left 120ms ease-out' } })));
        }),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderTop: '1px solid ' + T.line } },
          h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
            h('div', { style: { fontSize: 13, fontWeight: 500, color: T.ink } }, '流程图画法'),
            h('div', { style: { fontSize: 11, color: T.dim, marginTop: 3 } },
              '画出后由光点沿边循环；尊重系统「减少动态效果」。fence 里加 loop / once / static 可单独覆盖。')),
          h('div', { style: { display: 'flex', gap: 6, flex: '0 0 auto' } },
            MOTION_OPTS.map((o) => {
              const active = loadMotion() === o.key;
              return h('button', {
                key: o.key, type: 'button', 'aria-pressed': active, onClick: () => setMotion(o.key),
              style: Object.assign({}, active ? S.btnOn : S.btn, { fontSize: 11.5, padding: '4px 9px' }),
              }, o.label);
            }))),
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderTop: '1px solid ' + T.line } },
          h('div', { style: { flex: '1 1 auto', minWidth: 0 } },
            h('div', { style: { fontSize: 13, fontWeight: 500, color: T.ink } }, '脑图布局'),
            h('div', { style: { fontSize: 11, color: T.dim, marginTop: 3 } },
              '默认单侧向右；可切为双侧平衡。切换立即生效，fence 内不用写参数。')),
          h('div', { style: { display: 'flex', gap: 6, flex: '0 0 auto' } },
            MINDMAP_LAYOUT_OPTS.map((o) => {
              const active = loadMindmapLayout() === o.key;
              return h('button', {
                key: o.key, type: 'button', 'aria-pressed': active, onClick: () => setMindmapLayout(o.key),
                style: Object.assign({}, active ? S.btnOn : S.btn, { fontSize: 11.5, padding: '4px 9px' }),
              }, o.label);
            }))),
        preview ? h(PreviewOverlay, { which: preview, onClose: () => setPreview(null) }) : null);
    }


    var SAMPLES = {
      flow: 'CDN -> 网关 | 命中即返回\n网关 -> 应用 | 转发请求\n应用 --> 队列 | 异步落盘',
      board: '#待确认\n风格方案 | 二选一\n#进行中\n看板接入 | 0.5 人日\n#已交付\nflow 转正 | 已完成',
      checklist: '# 验证\n- [x] 已完成项\n- [~] 进行中项\n- [ ] 未开始项',
      mindmap: '脑图样例\n  输入\n    缩进大纲\n  布局\n    单侧向右\n    双侧平衡\n  回退\n    嵌套列表\n  边界\n    静态 SVG',
    };

    var PREVIEW_FOR = {
      flow: FlowLayer, board: BoardFence, checklist: ChecklistFence, mindmap: MindmapFence,
    };

    function MiniThumbSafe(props) {
      try { return MiniThumb(props); } catch (e) { return null; }
    }

    function MiniThumb(props) {
      const which = props && props.which;
      const box = { width: 116, height: 68, display: 'block' };
      if (which === 'matrix') {
        const cell = (x, y, w, hh, fill) => h('rect', { key: x + ':' + y, x: x, y: y, width: w, height: hh, rx: 2.5, fill: fill || 'none', stroke: fill ? 'none' : T.line2 });
        return h('svg', { viewBox: '0 0 116 68', style: box, 'aria-hidden': true },
          cell(6, 6, 104, 4, T.brand), cell(6, 16, 30, 20), cell(40, 16, 22, 20), cell(66, 16, 22, 20), cell(92, 16, 18, 20),
          cell(6, 40, 30, 8, T.dim), cell(40, 40, 22, 8, T.line), cell(66, 40, 22, 8, T.line), cell(92, 40, 18, 8, T.line),
          cell(6, 52, 30, 8, T.dim), cell(40, 52, 22, 8, T.line), cell(66, 52, 22, 8, T.line), cell(92, 52, 18, 8, T.line));
      }
      if (which === 'flow') {
        return h('svg', { viewBox: '0 0 116 68', style: box, 'aria-hidden': true },
          h('rect', { x: 2, y: 26, width: 26, height: 16, rx: 4, fill: 'none', stroke: T.line2 }),
          h('rect', { x: 45, y: 26, width: 26, height: 16, rx: 4, fill: 'none', stroke: T.line2 }),
          h('rect', { x: 88, y: 10, width: 26, height: 16, rx: 4, fill: 'none', stroke: T.line2 }),
          h('rect', { x: 88, y: 42, width: 26, height: 16, rx: 4, fill: 'none', stroke: T.line2 }),
          h('path', { d: 'M28 34 H45', stroke: T.brand, strokeWidth: 1.6 }),
          h('path', { d: 'M71 34 C80 34 80 18 88 18', stroke: T.brand, strokeWidth: 1.6, fill: 'none' }),
          h('path', { d: 'M71 34 C80 34 80 50 88 50', stroke: T.brand, strokeWidth: 1.6, fill: 'none', strokeDasharray: '4 3' }));
      }
      if (which === 'board') {
        const col = (x, tone, n) => h('g', { key: x },
          h('rect', { x: x, y: 4, width: 8, height: 3, rx: 1.5, fill: tone }),
          ...Array.from({ length: n }, (_, i) => h('rect', { key: i, x: x - 4, y: 14 + i * 18, width: 38, height: 13, rx: 3, fill: 'none', stroke: T.line2 })));
        return h('svg', { viewBox: '0 0 116 68', style: box, 'aria-hidden': true },
          col(10, T.brand, 2), col(50, T.dim, 2), col(90, T.ok, 2));
      }
      if (which === 'checklist') {
        const row = (y, done) => h('g', { key: y },
          h('rect', { x: 6, y: y, width: 10, height: 10, rx: 2, fill: done ? T.ok : 'none', stroke: done ? T.ok : T.line2 }),
          h('rect', { x: 22, y: y + 2, width: done ? 52 : 68, height: 6, rx: 3, fill: done ? T.dim : T.line, opacity: done ? 0.55 : 1 }));
        return h('svg', { viewBox: '0 0 116 68', style: box, 'aria-hidden': true },
          h('rect', { x: 6, y: 2, width: 104, height: 4, rx: 2, fill: T.bg2 }),
          h('rect', { x: 6, y: 2, width: 36, height: 4, rx: 2, fill: T.brand }),
          row(16, true), row(34, false), row(52, false));
      }
      if (which === 'compare') {
        return h('svg', { viewBox: '0 0 116 68', style: box, 'aria-hidden': true },
          h('rect', { x: 6, y: 4, width: 104, height: 8, rx: 2, fill: COMPARE_BEFORE }),
          h('rect', { x: 6, y: 16, width: 104, height: 14, rx: 2, fill: 'none', stroke: T.line2 }),
          h('rect', { x: 6, y: 36, width: 104, height: 8, rx: 2, fill: COMPARE_AFTER }),
          h('rect', { x: 6, y: 48, width: 104, height: 14, rx: 2, fill: 'none', stroke: T.line2 }));
      }
      if (which === 'mindmap') {
        const branch = (y) => h('g', { key: y },
          h('path', { d: 'M38 34 C46 34 46 ' + y + ' 54 ' + y, stroke: T.line2, strokeWidth: 1.6, fill: 'none' }),
          h('rect', { x: 54, y: y - 5, width: 26, height: 10, rx: 3, fill: 'none', stroke: T.line2 }),
          h('path', { d: 'M80 ' + y + ' H90', stroke: T.line2, strokeWidth: 1.6 }),
          h('rect', { x: 90, y: y - 3, width: 16, height: 6, rx: 2, fill: T.line }));
        return h('svg', { viewBox: '0 0 116 68', style: box, 'aria-hidden': true },
          h('rect', { x: 8, y: 28, width: 30, height: 12, rx: 4, fill: T.brand }),
          branch(16), branch(34), branch(52));
      }
      return null;
    }

    var NO_RENDERER = {
      matrix: '对比矩阵由 fence · matrix 渲染成表；关闭该开关时退回 markdown 四块（Dimensions / Matrix / Verdict / Stop），可自由复制。',
      compare: '对比图由 fence · compare 渲染：before / after 各一行绝对路径（由 screenshot skill 写入 outbox）；关闭该开关时退回两张 markdown 图 + 一行结论。',
    };

    function PreviewOverlay(props) {
      const which = props && props.which;
      const Comp = PREVIEW_FOR[which];
      return h('div', {
        style: { position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 },
        onClick: props && props.onClose,
        role: 'presentation',
      },
        h('div', {
          style: { background: T.bg, color: T.ink, borderRadius: 14, padding: 18, width: 'min(760px, 94vw)', maxHeight: '84vh', overflow: 'auto', border: '1px solid ' + T.line },
          onClick: (e) => e.stopPropagation(),
          role: 'dialog', 'aria-modal': 'true',
        },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 } },
            h('span', { style: S.badge }, '预览'),
            h('span', { style: { fontSize: 12, color: T.dim } }, String(which)),
            h('button', { type: 'button', onClick: props && props.onClose, style: Object.assign({}, S.btn, { marginLeft: 'auto' }) }, '关闭')),
          Comp ? h(Comp, { code: SAMPLES[which], force: true }) : h('div', { style: { fontSize: 13, lineHeight: 1.7, color: T.dim, padding: '6px 2px' } }, NO_RENDERER[which] || '该形态没有内联预览。')));
    }

    hydrateFlags();

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
          name: 'conversation.chat.markdown.fence', id: 'lab-matrix', key: 'matrix', order: 9,
        }, MatrixFence));
        ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
          name: 'conversation.chat.markdown.fence', id: 'lab-flow', key: 'flow', order: 10,
        }, FlowLayer));
        ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
          name: 'conversation.chat.markdown.fence', id: 'lab-checklist', key: 'checklist', order: 14,
        }, ChecklistFence));
        ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
          name: 'conversation.chat.markdown.fence', id: 'lab-board-fence', key: 'labboard', order: 13,
        }, BoardFence));
        ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
          name: 'conversation.chat.markdown.fence', id: 'lab-compare', key: 'compare', order: 15,
        }, CompareFence));
        ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
          name: 'conversation.chat.markdown.fence', id: 'lab-mindmap', key: 'mindmap', order: 16,
        }, MindmapFence));
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config', key: PLUGIN_KEY,
        }, ConfigPanel));
      },
    };
  },
});
