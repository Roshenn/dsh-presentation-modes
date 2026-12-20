import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFlowClient, vnodeText, vnodeToSvg } from './flow-client.mjs';

const api = loadFlowClient();

const EXACT = [
  '原文锚点 + 人工覆盖 -> 有效文档',
  '有效文档 -> 长卷 / 篇幕 / 章级点图',
  '拖拽 / 表单 / 键盘 -> 语义命令 -> 计划与校验(预览=提交) -> 有效文档 | 二次事务',
].join('\n');

const norm = (value) => JSON.parse(JSON.stringify(value));
function parse(code) { return api.parseFlow(code); }
function layout(code) {
  const g = parse(code);
  const l = api.layoutFlow(g);
  return { g, l };
}
function labelsOf(code) {
  const { g, l } = layout(code);
  return api.flowShapes(g, l, false).filter((v) => v.props && v.props['data-label'] != null);
}
function labelLines(v) {
  return v.children.map((c) => vnodeText(c));
}
function textWidthForBox(text, size) {
  let w = 0;
  for (const ch of String(text)) w += api.charWidth(ch, size);
  return w;
}
function labelBox(textNode) {
  const lines = labelLines(textNode);
  const width = Math.max(...lines.map((line) => textWidthForBox(line, api.LABEL_FONT)));
  const x = Number(textNode.props.x);
  const y = Number(textNode.props.y);
  const rows = lines.length;
  return {
    left: x - width / 2,
    right: x + width / 2,
    /* The first <text> baseline is the top line; later tspans add dy. */
    top: y - api.LABEL_FONT * 0.8,
    bottom: y + (rows - 1) * api.LABEL_LINE + api.LABEL_FONT * 0.25,
  };
}
function overlaps(a, b, pad = 0) {
  return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
}
function nodeBoxes(l) {
  return l.pos.map((p) => ({ left: p.x, top: p.y, right: p.x + api.NW, bottom: p.y + l.nh }));
}
function edgeSamples(geo, count = 80) {
  const pts = [];
  for (let i = 0; i <= count; i++) pts.push(geo.labelAt(i / count));
  return pts;
}
function inside(pt, box, pad = 0) {
  return pt.x > box.left - pad && pt.x < box.right + pad && pt.y > box.top - pad && pt.y < box.bottom + pad;
}

function assertEdgeGeometry(code, label = '') {
  const { g, l } = layout(code);
  const shapes = api.flowShapes(g, l, true);
  const boxes = nodeBoxes(l);
  const labels = shapes.filter((v) => v.props && v.props['data-label'] != null);
  const dots = shapes.filter((v) => v.props && v.props['data-dot'] != null);
  const nodes = shapes.filter((v) => v.props && v.props['data-node'] != null);
  const positions = new Map(shapes.map((v, i) => [v, i]));

  // Dots must paint below every node and every label: labels stay legible at any
  // packet phase and a travelling dot never rides over a box.
  for (const d of dots) {
    for (const n of nodes) assert.ok(positions.get(d) < positions.get(n), label + ': dot paints above a node');
    for (const t of labels) assert.ok(positions.get(d) < positions.get(t), label + ': dot paints above a label');
  }

  // No edge may run through a node it does not start or end at.
  l.edges.forEach((geo, i) => {
    const e = g.edges[i];
    const samples = edgeSamples(geo, 140);
    for (const pt of samples) {
      boxes.forEach((b, k) => {
        if (k === e.a || k === e.b) return;
        // A small inset tolerates a curve grazing a corner by a fraction of a px.
        assert.ok(!(pt.x > b.left + 1 && pt.x < b.right - 1 && pt.y > b.top + 1 && pt.y < b.bottom - 1),
          `${label}: edge ${i} (${g.names[e.a]} -> ${g.names[e.b]}) crosses node ${k} ${g.names[k]}`);
      });
    }
  });

  labels.forEach((t) => {
    const b = labelBox(t);
    const idx = Number(t.props['data-label']);
    assert.ok(b.left >= 1.5 && b.right <= l.W - 1.5 && b.top >= 1.5 && b.bottom <= l.H - 1.5,
      `${label}: label ${idx} outside canvas (${JSON.stringify(b)} in ${l.W}x${l.H})`);
    boxes.forEach((nb, k) => {
      assert.ok(!overlaps(b, nb, 2), `${label}: label ${idx} overlaps node ${k} ${g.names[k]}`);
    });
    labels.forEach((other, j) => {
      if (other === t) return;
      assert.ok(!overlaps(b, labelBox(other), 3), `${label}: labels ${idx} and ${j} overlap`);
    });
    // Label must sit clear of every edge, including its own; this is what makes
    // the travelling packet and halo unable to strike through the text.
    l.edges.forEach((geo, ei) => {
      edgeSamples(geo, 160).forEach((pt) => {
        assert.ok(!inside(pt, b, 2.5), `${label}: label ${idx} overlaps edge ${ei} path`);
      });
    });
    // Arrowheads are about 10 units long; keep them out of the label box.
    const own = l.edges[idx];
    if (own) {
      edgeSamples(own, 250).slice(-30).forEach((pt) => {
        assert.ok(!inside(pt, b, 2.5), `${label}: label ${idx} touches its arrowhead`);
      });
    }
  });
  return { g, l, shapes, boxes, labels };
}

/* ------------------------------------------------------------------ parsing */

test('exact screenshot fence: chains become nodes and hops, label stays on the last hop', () => {
  const g = parse(EXACT);
  assert.deepEqual(norm(g.names), ['原文锚点 + 人工覆盖', '有效文档', '长卷 / 篇幕 / 章级点图', '拖拽 / 表单 / 键盘', '语义命令', '计划与校验']);
  assert.deepEqual(norm(g.markers), ['', '', '', '', '', '预览=提交']);
  assert.deepEqual(norm(g.edges.map((e) => [e.a, e.b])), [[0, 1], [1, 2], [3, 4], [4, 5], [5, 1]]);
  assert.deepEqual(norm(g.edges.map((e) => e.label)), ['', '', '', '', '二次事务']);
  const { l } = layout(EXACT);
  assert.equal(l.kind, 'layered');
  assert.equal(l.edges.length, 5);
});

test('a multi-hop chain without a label becomes a chain, not an arrow-shaped node', () => {
  const g = parse('A -> B -> C -> D');
  assert.deepEqual(norm(g.names), ['A', 'B', 'C', 'D']);
  assert.deepEqual(norm(g.edges.map((e) => [e.a, e.b, e.label, e.dashed])), [[0, 1, '', false], [1, 2, '', false], [2, 3, '', false]]);
});

test('a trailing label belongs only to the last hop', () => {
  const g = parse('A -> B -> C | 尾');
  assert.deepEqual(norm(g.edges.map((e) => [e.a, e.b, e.label])), [[0, 1, ''], [1, 2, '尾']]);
});

test('label text is cut before arrows are tokenised, so arrows/pipes/colons in labels survive', () => {
  for (const label of ['提交 -> 审核', '第一步: 校验 | 第二步: 提交', 'x: y | z']) {
    const g = parse('A -> B -> C | ' + label);
    assert.deepEqual(norm(g.names), ['A', 'B', 'C']);
    assert.equal(g.edges.length, 2);
    assert.equal(g.edges[1].label, label);
  }
});

test('mixed arrow operators keep per-hop dash state', () => {
  const g = parse('A -> B --> C => D');
  assert.deepEqual(norm(g.edges.map((e) => [e.a, e.b, e.dashed])), [[0, 1, false], [1, 2, true], [2, 3, false]]);
});

test('fan-out works both at the end of a chain and in the middle', () => {
  let g = parse('A -> B -> C & D | 分叉');
  assert.deepEqual(norm(g.names), ['A', 'B', 'C', 'D']);
  assert.deepEqual(norm(g.edges.map((e) => [e.a, e.b, e.label])), [[0, 1, ''], [1, 2, '分叉'], [1, 3, '分叉']]);
  g = parse('A -> B & C -> D');
  assert.deepEqual(norm(g.edges.map((e) => [e.a, e.b])), [[0, 1], [0, 2], [1, 3], [2, 3]]);
});

test('a plus or comma in the source stays literal; separators work inside markers', () => {
  let g = parse('原文锚点 + 人工覆盖 -> 有效文档');
  assert.deepEqual(norm(g.names), ['原文锚点 + 人工覆盖', '有效文档']);
  g = parse('A -> B -> C(入口, 开始)');
  assert.deepEqual(norm(g.names), ['A', 'B', 'C']);
  assert.deepEqual(norm(g.markers), ['', '', '入口, 开始']);
});

test('parentheses protect arrows, pipes, colons and separators inside node text', () => {
  let g = parse('A -> B(重试->成功) -> C');
  assert.deepEqual(norm(g.names), ['A', 'B', 'C']);
  assert.equal(g.markers[1], '重试->成功');
  g = parse('A -> B(时间: 上午) -> C');
  assert.equal(g.markers[1], '时间: 上午');
  g = parse('A -> 计划(预览: 提交)');
  assert.equal(g.edges.length, 1);
  assert.equal(g.names[1], '计划');
  assert.equal(g.markers[1], '预览: 提交');
});

test('markers do not fork node identity; an empty marker is filled by a later mention', () => {
  let g = parse('A(入口) -> B\nA -> C');
  assert.deepEqual(norm(g.names), ['A', 'B', 'C']);
  assert.equal(g.markers[0], '入口');
  assert.deepEqual(norm(g.edges.map((e) => [e.a, e.b])), [[0, 1], [0, 2]]);
  g = parse('A(入口) -> B\nA(失败) -> C');
  assert.equal(g.markers[0], '入口');
  g = parse('A -> B\nA(入口) -> C');
  assert.equal(g.markers[0], '入口');
});

test('prototype-key node names still work', () => {
  const g = parse('constructor -> toString');
  assert.deepEqual(norm(g.names), ['constructor', 'toString']);
  assert.deepEqual(norm(g.edges.map((e) => [e.a, e.b])), [[0, 1]]);
});

test('invalid hops are rejected instead of becoming phantom nodes', () => {
  for (const bad of [
    'A -> -> B', 'A ->', '-> B', 'A -> B ->', 'A ---> B', 'A ==> B', 'A ->> B',
    'A -> B ---> C', 'A ---> B -> C', 'A -> B ==> C', 'A -> B ->> C', 'A -> B --> C ---> D',
  ]) {
    const g = parse(bad);
    assert.equal(g.edges.length, 0, bad);
    assert.equal(g.names.length, 0, bad);
  }
});

test('arrow-like punctuation inside a label stays literal', () => {
  const g = parse('A -> B | 说明 ==> 重要');
  assert.deepEqual(norm(g.names), ['A', 'B']);
  assert.equal(g.edges.length, 1);
  assert.equal(g.edges[0].label, '说明 ==> 重要');
});

test('duplicate targets within a hop produce one edge', () => {
  let g = parse('A -> B & B');
  assert.equal(g.edges.length, 1);
  g = parse('H -> A & B & C & A');
  assert.equal(g.edges.length, 3);
});

test('repeated lines and labels on the same pair do not duplicate edges or distort structure', () => {
  let g = parse('H -> A & B & C\nH -> A');
  assert.equal(g.edges.length, 3);
  assert.equal(api.classifyFlow(g), 'tree');
  g = parse('H -> A & B & C\nH -> A | 备注');
  assert.equal(api.classifyFlow(g), 'tree');
  g = parse('A -> B -> C -> D -> E -> F\nA -> B');
  assert.equal(g.edges.length, 5);
  assert.equal(api.classifyFlow(g), 'folded');
  g = parse('A -> B | 同一条\nA -> B | 同一条');
  assert.equal(g.edges.length, 1);
});

test('a 2-node cycle is recognised as a ring and stays compact', () => {
  let g = parse('A -> B -> A');
  assert.deepEqual(norm(g.edges.map((e) => [e.a, e.b])), [[0, 1], [1, 0]]);
  assert.equal(api.classifyFlow(g), 'ring');
  const l = api.layoutFlow(g);
  assert.equal(l.kind, 'ring');
  assert.ok(l.W < 700, `2-cycle width regressed: ${l.W}`);
});

test('duplicate fan-out does not fake a radial hub', () => {
  const g = parse('H -> A & B & C & A');
  assert.equal(api.classifyFlow(g), 'tree');
});

/* --------------------------------------------------------------- text wrap */

test('the screenshot node label wraps without a one-character orphan', () => {
  const lines = api.wrapText('长卷 / 篇幕 / 章级点图', api.NW - 28, 13);
  assert.ok(lines.length >= 2);
  assert.ok(lines.every((line) => textWidthForBox(line, 13) <= api.NW - 28 + 0.01), JSON.stringify(lines));
  assert.ok(lines.every((line) => [...line].filter((ch) => !/\s/.test(ch)).length >= 2), JSON.stringify(lines));
  assert.equal(lines.join('').replace(/\s+/g, ''), '长卷/篇幕/章级点图');
});

test('label wrapping avoids one-character orphans too', () => {
  for (const s of ['回退人工覆盖', '一二三四五六', '这是一条比较长的标签文字甲']) {
    const lines = api.wrapText(s, 54, api.LABEL_FONT);
    assert.ok(lines.every((line) => [...line].filter((ch) => !/\s/.test(ch)).length >= 2), s + ' -> ' + JSON.stringify(lines));
    assert.ok(lines.every((line) => textWidthForBox(line, api.LABEL_FONT) <= 54 + 0.01), s + ' -> ' + JSON.stringify(lines));
  }
});

/* --------------------------------------------------------- geometry / layout */

test('screenshot fence renders all six nodes inside a compact, readable canvas', () => {
  const { g, l } = layout(EXACT);
  assert.equal(l.nh, 47);
  assert.ok(l.W <= 700, `natural width ${l.W} would shrink 13px text below 12px at a 676px card`);
  assert.ok(l.H <= 420, `height ${l.H} would need the vertical scroll viewport`);
  assert.equal(l.pos.length, 6);
  // All six boxes stay separate in every direction.
  const boxes = nodeBoxes(l);
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      assert.ok(!overlaps(boxes[i], boxes[j], 0), `nodes ${i} and ${j} overlap`);
    }
  }
});

test('screenshot fence labels sit clear of nodes, edges, arrowheads and packets', () => {
  const { g, l } = assertEdgeGeometry(EXACT, 'exact');
  const label = labelsOf(EXACT)[0];
  assert.equal(vnodeText(label), '二次事务');
  assert.equal(g.edges[g.edges.findIndex((e) => e.label === '二次事务')].b, 1);
});

test('singleton columns align to their neighbours instead of bending a row', () => {
  const code = 'A -> B\nB -> C\nD -> E';
  const { g, l } = layout(code);
  assert.equal(l.kind, 'layered');
  assert.ok(Math.abs((l.pos[2].y + l.nh / 2) - (l.pos[1].y + l.nh / 2)) < 0.75, 'C should align with B');
  assert.ok(Math.abs((l.pos[4].y + l.nh / 2) - (l.pos[3].y + l.nh / 2)) < 0.75, 'E should align with D');
  assertEdgeGeometry(code, 'aligned');
});

test('4- and 6-column layered graphs stay inside the natural reading width', () => {
  for (const code of [
    'A -> B -> C -> D\nX -> C',
    'A -> B -> C -> D -> E -> F\nX -> C',
    'A -> B -> C -> D -> E -> F\nA -> D',
  ]) {
    const { l } = layout(code);
    assert.equal(l.kind, 'layered');
    assert.ok(l.W <= 700, `${code.split('\n')[0]}... -> W=${l.W}`);
    assertEdgeGeometry(code, 'wide layered');
  }
});

test('label geometry stays clear in tree, ring, radial and folded layouts', () => {
  const cases = [
    ['basic label', 'A -> B | 二次事务'],
    ['tree', 'A -> B | 上分支\nA -> C | 下分支\nB -> D | 深一层\nC -> E | 深二层'],
    ['ring', 'A -> B | 一\nB -> C | 二\nC -> A | 三'],
    ['ring with long labels', 'D -> B | 提交\nB -> C | 草稿保存预览\nC -> B | 二次事务'],
    ['radial', 'Hub -> A | 上分支标签\nHub -> B | 右分支标签\nHub -> C | 下分支标签\nHub -> D | 左分支标签'],
    ['folded chain', 'A -> B -> C -> D -> E -> F -> G'],
    ['layered fallback stress', 'E -> C\nD -> C | 回退人工覆盖\nA -> B | 人工覆盖\nB -> C\nD -> E | 二次事务'],
    ['dense label fallback', 'N0 -> N2 | 回填确认\nN1 -> N2 | 提交\nN0 -> N3 | 失败重试\nN3 -> N4\nN2 -> N5 | 草稿保存\nN3 -> N5 | 完成\nN3 -> N6\nN5 -> N6 | 回填确认\nN5 -> N7\nN1 -> N7\nN6 -> N8 | 草稿保存\nN0 -> N8 | 语义命令'],
  ];
  for (const [name, code] of cases) assertEdgeGeometry(code, name);
});

test('layered skip edges route around intermediate nodes', () => {
  const code = 'A -> B\nB -> C\nC -> D\nD -> E\nX -> C';
  assertEdgeGeometry(code, 'skip edge');
});

test('a same-band skip whose top lane is blocked still routes through a gutter', () => {
  const code = 'N0 -> N2\nN2 -> N3\nN2 -> N4\nN0 -> N4\nN4 -> N5\nN5 -> N6\nN1 -> N6';
  const { l } = layout(code);
  assert.equal(l.kind, 'layered');
  assertEdgeGeometry(code, 'blocked top lane');
});

test('radial is reserved for a pure hub-and-spoke star', () => {
  const star = 'Hub -> A\nHub -> B\nHub -> C\nHub -> D';
  const withChord = star + '\nA -> C';
  assert.equal(api.classifyFlow(parse(star)), 'radial');
  assert.equal(api.classifyFlow(parse(withChord)), 'layered');
  assertEdgeGeometry(withChord, 'radial with chord');
});

test('banded layered graphs with diamonds, grids and shortcuts never route through a node', () => {
  const cases = [
    ['4col-diamond', 'A -> B\nA -> C\nB -> D\nC -> E\nD -> F\nE -> F'],
    ['6col-grid', 'A -> B\nA -> C\nB -> D\nC -> E\nD -> F\nE -> G\nF -> H\nG -> I\nH -> J\nI -> J'],
    ['6col-shortcut', 'A -> B\nB -> C\nC -> D\nD -> E\nE -> F\nA -> F'],
  ];
  for (const [name, code] of cases) {
    const { g, l } = layout(code);
    assert.equal(l.kind, 'layered', name);
    assert.ok(l.W <= 700, `${name}: W=${l.W}`);
    assertEdgeGeometry(code, name);
  }
});

test('row placement is stable when the same graph arrives in a different line order', () => {
  const lines = ['A -> B', 'A -> C', 'B -> D', 'C -> E', 'D -> F', 'E -> F'];
  const variants = [lines.slice().reverse(), lines.slice(2).concat(lines.slice(0, 2)), lines.slice(1).concat(lines[0])];
  const base = layout(lines.join('\n'));
  const basePos = new Map(base.g.names.map((name, i) => [name, base.l.pos[i]]));
  for (const variant of variants) {
    const next = layout(variant.join('\n'));
    next.g.names.forEach((name, i) => {
      assert.deepEqual(
        { x: next.l.pos[i].x, y: next.l.pos[i].y },
        { x: basePos.get(name).x, y: basePos.get(name).y },
        `${variant.join('; ')} moved ${name}`,
      );
    });
  }
});

test('no label is rendered on top of its own edge in any fixture', () => {
  for (const [name, code] of [
    ['exact', EXACT],
    ['single', 'A -> B | 二次事务'],
    ['tree vertical', 'A -> B\nA -> C\nB -> D | 深一层\nC -> E | 深二层'],
    ['ring', 'A -> B | 一\nB -> C | 二\nC -> A | 三'],
  ]) {
    const labels = labelsOf(code);
    const { l } = layout(code);
    labels.forEach((t) => {
      const b = labelBox(t);
      const idx = Number(t.props['data-label']);
      const pts = edgeSamples(l.edges[idx], 120);
      assert.ok(pts.every((pt) => !inside(pt, b, 1.5)), `${name}: label ${idx} still lies on its edge`);
    });
  }
});

test('arrowheads terminate on the target box boundary for ring and radial layouts', () => {
  for (const code of [
    'A -> B -> C -> A',
    'Hub -> A\nHub -> B\nHub -> C\nHub -> D',
  ]) {
    const { g, l } = layout(code);
    assert.ok(l.kind === 'ring' || l.kind === 'radial');
    l.edges.forEach((geo, i) => {
      const target = l.pos[g.edges[i].b];
      const nb = { left: target.x, top: target.y, right: target.x + api.NW, bottom: target.y + l.nh };
      const end = geo.labelAt(1);
      const onBoundary = Math.abs(end.x - nb.left) < 0.8 || Math.abs(end.x - nb.right) < 0.8
        || Math.abs(end.y - nb.top) < 0.8 || Math.abs(end.y - nb.bottom) < 0.8;
      const strictlyInside = end.x > nb.left + 1 && end.x < nb.right - 1 && end.y > nb.top + 1 && end.y < nb.bottom - 1;
      assert.ok(onBoundary && !strictlyInside, `${code.split('\n')[0]} edge ${i} endpoint ${JSON.stringify(end)} not on target boundary`);
    });
  }
});

test('flowShapes can be serialised for browser checks', () => {
  const { g, l } = layout(EXACT);
  const svg = vnodeToSvg(api.flowShapes(g, l, false));
  assert.match(svg, /data-node="0"/);
  assert.match(svg, /data-edge="4"/);
  assert.match(svg, /data-label="4"/);
  assert.match(svg, /二次事务/);
});

test('edge schedule waits for the destination node, so no arrow points at empty space', () => {
  const { g, l } = layout(EXACT);
  const sched = api.flowSchedule(g, l.order);
  g.edges.forEach((e, i) => {
    assert.ok(sched.edgeStart[i] + 520 >= sched.nodeStart[e.b] - 0.01,
      `edge ${i} finishes at ${sched.edgeStart[i] + 520}, target ${e.b} starts at ${sched.nodeStart[e.b]}`);
  });
});

test('arrow markers are per-card and a stale marker is cleared before a redraw', () => {
  const defs = api.arrowDefs('ilab-arrow-7');
  assert.equal(defs.children[0].props.id, 'ilab-arrow-7');
  const attrs = {};
  const path = {
    getAttribute(k) {
      if (k === 'data-edge') return '0';
      if (k === 'data-dashed') return '0';
      return attrs[k] == null ? null : attrs[k];
    },
    setAttribute(k, v) { attrs[k] = String(v); },
    removeAttribute(k) { delete attrs[k]; },
    getTotalLength() { return 100; },
    getPointAtLength() { return { x: 5, y: 5 }; },
  };
  const root = {
    querySelectorAll(sel) { return sel === '[data-edge]' ? [path] : []; },
    querySelector() { return null; },
  };
  const handles = api.buildFlowHandles(root, 'ilab-arrow-7');
  assert.equal(handles.edges[0].marker, 'url(#ilab-arrow-7)');
  api.applyFlowFrame(handles, { nodes: [], edgeStart: [0] }, 0, false);
  assert.equal(attrs['marker-end'], undefined);
  api.applyFlowFrame(handles, { nodes: [], edgeStart: [0] }, 600, false);
  assert.equal(attrs['marker-end'], 'url(#ilab-arrow-7)');

  // A path that still carries a marker from a previous frame removes it at t=0.
  attrs['marker-end'] = 'url(#old-card)';
  const stale = api.buildFlowHandles(root, 'new-card');
  api.applyFlowFrame(stale, { nodes: [], edgeStart: [0] }, 0, false);
  assert.equal(attrs['marker-end'], undefined);
  api.applyFlowFrame(stale, { nodes: [], edgeStart: [0] }, 600, false);
  assert.equal(attrs['marker-end'], 'url(#new-card)');
});
