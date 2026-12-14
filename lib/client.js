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
      head: { display: 'flex', alignItems: 'center', gap: 8, padding: '9px 13px', borderBottom: '1px solid ' + T.line },
      badge: { font: '700 10px/1 -apple-system, sans-serif', letterSpacing: '0.08em', color: T.brand, border: '1px solid ' + T.brand, borderRadius: 999, padding: '3px 7px' },
      title: { fontWeight: 600, fontSize: 14, color: T.ink },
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
    function head(title, note, badge, tail) {
      return h('div', { style: S.head },
        h('span', { style: S.badge }, badge || 'LAB'),
        h('span', { style: S.title }, title || ''),
        note ? h('span', { style: S.note }, note) : null,
        tail || null);
    }

    /* ---------------------------------------------- 1. flow fence */
    function splitTargets(s) { return String(s).split(/\s*(?:&|,|\+|、)\s*/).filter(Boolean); }

    function parseFlow(code) {
      const names = [];
      const index = {};
      const edges = [];
      const idOf = (raw) => {
        const n = String(raw || '').trim();
        if (!n) return -1;
        if (!(n in index)) { index[n] = names.length; names.push(n); }
        return index[n];
      };
      String(code || '').split('\n').forEach((raw) => {
        const line = raw.trim();
        if (!line || line.charAt(0) === '#') return;
        const m = line.match(/^(.+?)\s*(-{1,2}>|=>)\s*(.+?)(?:\s*(?:\||\:)\s*(.*))?$/);
        if (!m) return;
        const label = String(m[4] || '').trim();
        splitTargets(m[3]).forEach((t) => {
          const a = idOf(m[1]);
          const b = idOf(t);
          if (a >= 0 && b >= 0 && a !== b) edges.push({ a: a, b: b, label: label, dashed: m[2].indexOf('--') === 0 });
        });
      });
      return { names: names, edges: edges };
    }

    const NW = 150, NH = 42, GX = 62, GY = 22, PAD = 22;

    function layoutFlow(g) {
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
      const maxDepth = keys[keys.length - 1] || 0;
      let maxRows = 1;
      keys.forEach((k) => { maxRows = Math.max(maxRows, cols[k].length); });
      const W = PAD * 2 + (maxDepth + 1) * NW + maxDepth * GX;
      const H = PAD * 2 + maxRows * NH + (maxRows - 1) * GY;
      const pos = [];
      keys.forEach((k) => {
        const arr = cols[k];
        const blockH = arr.length * NH + (arr.length - 1) * GY;
        const top = (H - blockH) / 2;
        arr.forEach((idx, r) => { pos[idx] = { x: PAD + k * (NW + GX), y: top + r * (NH + GY) }; });
      });
      /* Topological play order: motion must follow causality, not column density. */
      const indeg = [];
      for (let i = 0; i < n; i++) indeg.push(0);
      for (let i = 0; i < g.edges.length; i++) indeg[g.edges[i].b]++;
      const seen = [];
      const order = [];
      const queue = [];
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
      return { W: W, H: H, pos: pos, order: order };
    }

    function edgeGeom(pos, e) {
      const a = pos[e.a], b = pos[e.b];
      if (!a || !b) return null;
      const forward = b.x >= a.x;
      const x1 = forward ? a.x + NW : a.x;
      const x2 = forward ? b.x : b.x + NW;
      const y1 = a.y + NH / 2, y2 = b.y + NH / 2;
      const mx = (x1 + x2) / 2;
      return {
        x1: x1, y1: y1, x2: x2, y2: y2, mx: mx,
        d: 'M' + x1 + ',' + y1 + ' C' + mx + ',' + y1 + ' ' + mx + ',' + y2 + ' ' + x2 + ',' + y2,
      };
    }

    function arrowDefs() {
      return h('defs', null, h('marker', { id: 'ilab-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' },
        h('path', { d: 'M0,1 L9,5 L0,9 z', fill: T.brand })));
    }

    /* One renderer for both halves: `animated` only decides the initial paint and
       whether the travelling dot exists, so the frame function owns every later change. */
    function flowShapes(g, layout, animated) {
      const pos = layout.pos;
      const shapes = [];
      for (let i = 0; i < g.names.length; i++) {
        const p = pos[i];
        const name = g.names[i];
        const txt = name.length > 12 ? name.slice(0, 11) + '…' : name;
        shapes.push(h('g', { key: 'n' + i, 'data-node': i, opacity: animated ? 0 : 1 },
          h('rect', { x: p.x, y: p.y, width: NW, height: NH, rx: 9, fill: T.bg2, stroke: T.line2, strokeWidth: 1 }),
          h('text', { x: p.x + NW / 2, y: p.y + NH / 2 + 5, textAnchor: 'middle', fontSize: 13, fill: T.ink }, txt)));
      }
      g.edges.forEach((e, i) => {
        const geo = edgeGeom(pos, e);
        if (!geo) return;
        shapes.push(h('path', {
          key: 'e' + i, 'data-edge': i, 'data-dashed': e.dashed ? '1' : '0',
          d: geo.d, fill: 'none', stroke: T.brand, strokeWidth: 1.4,
          strokeDasharray: e.dashed ? '5 4' : 'none', opacity: animated ? 0 : 1,
        }));
        if (e.label) {
          shapes.push(h('text', {
            key: 'l' + i, 'data-label': i, x: geo.mx, y: (geo.y1 + geo.y2) / 2 - 6,
            textAnchor: 'middle', fontSize: 10.5, fill: T.dim, opacity: animated ? 0 : 1,
          }, e.label));
        }
        if (animated) shapes.push(h('circle', { key: 'd' + i, 'data-dot': i, r: 3.2, fill: T.brand, opacity: 0 }));
      });
      return shapes;
    }

    function FlowSvg(g, layout) {
      return h('svg', {
        viewBox: '0 0 ' + layout.W + ' ' + layout.H, width: '100%', role: 'img', 'aria-label': 'flow diagram',
        style: { display: 'block', maxHeight: 320 },
      },
        arrowDefs(),
        h('g', null, flowShapes(g, layout, false)));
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
        edgeStart[i] = src + EDGE_LAG + i * EDGE_STAGGER;
      }
      let drawEnd = t;
      for (let i = 0; i < g.edges.length; i++) drawEnd = Math.max(drawEnd, edgeStart[i] + EDGE_DRAW);
      return { nodeStart: nodeStart, edgeStart: edgeStart, drawEnd: drawEnd };
    }

    function buildFlowHandles(root) {
      if (!root || !root.querySelectorAll) return null;
      const nodeEls = Array.prototype.slice.call(root.querySelectorAll('[data-node]'));
      const edgeEls = Array.prototype.slice.call(root.querySelectorAll('[data-edge]'));
      const handles = { nodes: [], edges: [] };
      nodeEls.forEach((el) => {
        handles.nodes.push({ g: el, box: el.querySelector ? el.querySelector('rect') : null });
      });
      edgeEls.forEach((path) => {
        const id = path.getAttribute('data-edge');
        handles.edges.push({
          path: path,
          len: typeof path.getTotalLength === 'function' ? path.getTotalLength() : 0,
          dashed: path.getAttribute('data-dashed') === '1',
          label: root.querySelector('[data-label="' + id + '"]'),
          dot: root.querySelector('[data-dot="' + id + '"]'),
          pointAt: (len) => path.getPointAtLength(len),
          marked: false,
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
          node.box.setAttribute('stroke', k > 0.985 ? T.line2 : T.brand);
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
          if (!edge.marked) { edge.path.setAttribute('marker-end', 'url(#ilab-arrow)'); edge.marked = true; }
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

    function FlowCard(props) {
      const parsed = props.parsed;
      const mode = props.mode;
      const hostRef = React.useRef(null);
      const pausedRef = React.useRef(false);
      const [paused, setPaused] = React.useState(false);
      const [reduced, setReduced] = React.useState(readReducedMotion);
      const animate = mode === 'auto' && !reduced;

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
        const handles = buildFlowHandles(root);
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

      return h('div', { style: S.wrap },
        head('流程图', 'conversation.chat.markdown.fence', animate ? 'FLOW · GIF' : 'FLOW', pauseBtn),
        h('div', { style: S.body },
          h('div', { ref: hostRef },
            h('svg', {
              viewBox: '0 0 ' + parsed.layout.W + ' ' + parsed.layout.H, width: '100%', role: 'img',
              'aria-label': 'flow diagram', style: { display: 'block', maxHeight: 320 },
            },
              arrowDefs(),
              h('g', null, flowShapes(parsed.g, parsed.layout, animate))))));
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

    /* ---------------------------------------------- 4. board view */
    function BoardView(props) {
      const [state, setState] = React.useState({ loading: true, todos: [], error: '' });
      React.useEffect(() => {
        let alive = true;
        const load = async () => {
          try {
            const res = await fetch('api/presentation-modes/board', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ sessionId: props && props.sessionId }),
            });
            const data = await res.json();
            if (!alive) return;
            if (data && data.ok) setState({ loading: false, todos: Array.isArray(data.todos) ? data.todos : [], error: '' });
            else setState({ loading: false, todos: [], error: String((data && data.error) || 'unknown') });
          } catch (e) {
            if (alive) setState({ loading: false, todos: [], error: String((e && e.message) || e) });
          }
        };
        load();
        const timer = setInterval(load, 4000);
        return () => { alive = false; clearInterval(timer); };
      }, [props && props.sessionId]);
      if (!(props && props.force) && !flagOn('board')) return h('div', { style: { padding: 20, color: T.dim, fontSize: 13 } }, '看板已在插件设置里关闭');

      try {
        const groups = [
          { title: '待开始', tone: T.dim, status: 'pending' },
          { title: '进行中', tone: T.brand, status: 'in_progress' },
          { title: '已完成', tone: T.ok, status: 'completed' },
        ];
        const cols = groups.map((g) => {
          const items = (state.todos || []).filter((t) => (t.status || 'pending') === g.status);
          return h('div', { key: g.status, style: { flex: '1 1 0', minWidth: 0 } },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 } },
              h('span', { style: { width: 7, height: 7, borderRadius: 4, display: 'inline-block', background: g.tone } }),
              h('span', { style: { fontWeight: 600, fontSize: 13, color: T.ink } }, g.title),
              h('span', { style: { color: T.dim, fontSize: 12 } }, String(items.length))),
            items.length === 0
              ? h('div', { style: { color: T.dim, fontSize: 11.5, padding: '6px 2px' } }, '—')
              : items.map((it, i) => h('div', { key: i, style: { border: '1px solid ' + T.line, borderRadius: 9, padding: '9px 11px', marginBottom: 8, background: T.bg } },
                  h('div', { style: { fontSize: 13, color: T.ink, fontWeight: 500 } }, String(it.content)),
                  h('div', { style: { fontSize: 11, color: T.dim, marginTop: 3 } }, g.status === 'completed' ? 'done' : g.status === 'in_progress' ? 'doing' : 'open'))));
        });
        const total = (state.todos || []).length;
        const done = (state.todos || []).filter((t) => t.status === 'completed').length;
        return h('div', { style: { padding: '18px 20px' } },
          h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 } },
            h('span', { style: S.badge }, 'BOARD'),
            h('span', { style: { fontWeight: 600, fontSize: 15, color: T.ink } }, '交付看板'),
            h('span', { style: { color: T.dim, fontSize: 12 } }, 'todo_write · 每 4 秒同步')),
          h('div', { style: { color: state.error ? T.err : T.dim, fontSize: 12, marginBottom: 14 } },
            state.error ? '取数失败：' + state.error : (total ? '共 ' + total + ' 项，已完成 ' + done : '还没有 todo —— 调用 todo_write 后这里会出现')),
          h('div', { style: { display: 'flex', gap: 14, alignItems: 'flex-start' } }, cols));
      } catch (e) {
        return h('div', { style: S.err }, '看板渲染失败：' + (e && e.message));
      }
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
        const cellBase = { padding: '8px 10px', fontSize: 12.5, color: T.ink, borderTop: '1px solid ' + T.line, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
        const headCell = Object.assign({}, cellBase, { borderTop: 'none', fontSize: 11, color: T.dim, fontWeight: 600 });
        const grid = 'minmax(88px, 1.2fr) ' + m.dims.map(() => '1fr').join(' ');
        return h('div', { style: S.wrap },
          head('对比矩阵', 'fence · matrix', 'MATRIX'),
          h('div', { style: { padding: '10px 14px 14px' } },
            h('div', { style: { display: 'grid', gridTemplateColumns: grid } },
              h('div', { style: headCell }, ''),
              m.dims.map((d, i) => h('div', { key: 'h' + i, style: headCell }, d)),
              m.rows.map((r, i) => [
                h('div', { key: 'n' + i, style: Object.assign({}, cellBase, { fontWeight: 600 }) }, r.name),
                r.cells.map((c, j) => h('div', { key: 'c' + i + '-' + j, style: cellBase }, c)),
              ])),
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
          head('交付看板', 'fence · labboard', 'BOARD'),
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
      const out = { title: '', sections: [] };
      let cur = { title: '', items: [] };
      out.sections.push(cur);
      String(code || '').split('\n').forEach((raw) => {
        const t = raw.trim();
        if (!t) return;
        if (t.charAt(0) === '#') { cur = { title: t.replace(/^#+\s*/, ''), items: [] }; out.sections.push(cur); return; }
        if (/^title\s*[:：]/.test(t) && !out.title) { out.title = t.replace(/^title\s*[:：]\s*/, ''); return; }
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
          head(spec.title || '清单', done + '/' + total, 'LAB'),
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

    /* ---------------- enablement store (plugin page toggles) ---------------- */
    var PLUGIN_KEY = 'dsh-presentation-modes';
    var STORE_KEY = 'presentation-modes.enabled.v1';
    var DEFAULTS = { matrix: true, flow: true, board: true, checklist: true };
    var META = [
      { key: 'matrix', name: '对比矩阵', host: 'fence · matrix', graduated: true, desc: '候选 × 维度对照，Dimensions / Matrix / Verdict / Stop。' },
      { key: 'flow', name: '流程图', host: 'fence · flow', graduated: true, desc: 'A -> B | 标签，画出方框与箭头。' },
      { key: 'board', name: '交付看板', host: 'conversation.view + fence · labboard', graduated: true, desc: '按 todo_write 的三列任务看板，4 秒同步。' },
      { key: 'checklist', name: '清单', host: 'fence · checklist', graduated: true, desc: '五态条目 + 进度条，只读展示进度。' },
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
        preview ? h(PreviewOverlay, { which: preview, onClose: () => setPreview(null) }) : null);
    }


    var SAMPLES = {
      flow: 'CDN -> 网关 | 命中即返回\n网关 -> 应用 | 转发请求\n应用 --> 队列 | 异步落盘',
      board: '#待确认\n风格方案 | 二选一\n#进行中\n看板接入 | 0.5 人日\n#已交付\nflow 转正 | 已完成',
      checklist: 'title: 回归清单\n# 验证\n- [x] 已完成项\n- [~] 进行中项\n- [ ] 未开始项',
    };

    var PREVIEW_FOR = {
      flow: FlowLayer, board: BoardFence, checklist: ChecklistFence,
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
      return null;
    }

    var NO_RENDERER = {
      matrix: '对比矩阵由 fence · matrix 渲染成表；关闭该开关时退回 markdown 四块（Dimensions / Matrix / Verdict / Stop），可自由复制。',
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
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config', key: PLUGIN_KEY,
        }, ConfigPanel));
        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view', id: 'lab-board', order: 40, label: () => '看板',
        }, BoardView));
      },
    };
  },
});
