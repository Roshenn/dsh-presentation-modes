import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFlowClient, vnodeText, findVnodes } from './flow-client.mjs';

const api = loadFlowClient();

const SAMPLE = [
  '脑图模式 · 设计草案',
  '  输入',
  '    缩进大纲',
  '    项目符号可省',
  '    单根校验',
  '  布局',
  '    根节点居中',
  '    一级分支按子树高度左右分配',
  '      两侧总高度接近',
  '      保持原有顺序',
  '    曲线连接',
  '  视觉',
  '    根节点：实心品牌色',
  '    一级分支：浅色胶囊',
  '    深层节点：文字 + 彩线',
  '  行为',
  '    静态 SVG',
  '    不折叠、不缩放',
  '  接入',
  '    第六个 fence：mindmap',
  '    开关、预览与缩略图',
  '    关闭回退：嵌套列表',
].join('\n');

const WIDE = [
  '这是一个很长的根节点标题用来把脑图画布尽量撑宽一些并测试回退',
  '  第一个非常长的分支标题用于撑开第一列',
  '    第一个非常长的子节点标题用于撑开第二列',
  '      第一个非常长的第三层节点标题用于继续撑开第三列',
  '  第二个非常长的分支标题用于撑开第一列',
  '    第二个非常长的子节点标题用于撑开第二列',
  '      第二个非常长的第三层节点标题用于继续撑开第三列',
].join('\n');

function allNodes(node, out = []) {
  out.push(node);
  node.children.forEach((child) => allNodes(child, out));
  return out;
}

function assertLayoutGeometry(layout) {
  const nodes = allNodes(layout.root);
  nodes.forEach((node) => {
    for (const key of ['x', 'y', 'w', 'h']) assert.ok(Number.isFinite(node[key]), node.text + ' ' + key);
    assert.ok(node.x >= -0.01, node.text + ' overflows left');
    assert.ok(node.y >= -0.01, node.text + ' overflows top');
    assert.ok(node.x + node.w <= layout.width + 0.01, node.text + ' overflows right');
    assert.ok(node.y + node.h <= layout.height + 0.01, node.text + ' overflows bottom');
  });
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i], b = nodes[j];
      const overlaps = a.x < b.x + b.w - 0.5 && a.x + a.w > b.x + 0.5
        && a.y < b.y + b.h - 0.5 && a.y + a.h > b.y + 0.5;
      assert.ok(!overlaps, 'overlap: ' + a.text + ' / ' + b.text);
    }
  }
}

function edgeIsToTheRight(parent, child) {
  return child.x > parent.x + parent.w;
}

function edgeIsToTheLeft(parent, child) {
  return child.x + child.w < parent.x;
}

test('mindmap layout preference defaults to right-only and stores both', () => {
  assert.equal(api.loadMindmapLayout(), 'right');
  api.setMindmapLayout('both');
  assert.equal(api.loadMindmapLayout(), 'both');
  api.setMindmapLayout('right');
  assert.equal(api.loadMindmapLayout(), 'right');
  api.setMindmapLayout('bogus');
  assert.equal(api.loadMindmapLayout(), 'right');
});

test('parseMindmap builds one single-root tree and ignores optional bullets/tabs', () => {
  const root = api.parseMindmap(SAMPLE);
  assert.ok(root);
  assert.equal(root.text, '脑图模式 · 设计草案');
  assert.deepEqual(Array.from(root.children, (c) => c.text), ['输入', '布局', '视觉', '行为', '接入']);
  const nodes = allNodes(root);
  assert.equal(nodes.length, 22);
  assert.deepEqual(nodes.reduce((acc, n) => { acc[n.depth] = (acc[n.depth] || 0) + 1; return acc; }, {}), {
    0: 1, 1: 5, 2: 14, 3: 2,
  });
  assert.equal(root.children[1].children[1].children.length, 2);

  const alt = api.parseMindmap(['- 根', '\t- 分支 A', '\t\t* 子项 1', '', '\t- 分支 B'].join('\n'));
  assert.ok(alt);
  assert.equal(alt.text, '根');
  assert.deepEqual(Array.from(alt.children, (c) => c.text), ['分支 A', '分支 B']);
  assert.deepEqual(Array.from(alt.children[0].children, (c) => c.text), ['子项 1']);
});

test('parseMindmap rejects malformed outlines and the hard limits', () => {
  assert.equal(api.parseMindmap(''), null);
  assert.equal(api.parseMindmap('只有根'), null);
  assert.equal(api.parseMindmap('根\n另一个根'), null);
  assert.equal(api.parseMindmap('  根\n  子'), null);
  const manyBranches = ['根', ...Array.from({ length: 9 }, (_, i) => '  分支' + i)].join('\n');
  assert.equal(api.parseMindmap(manyBranches), null);
  const manyNodes = ['根', ...Array.from({ length: 8 }, (_, i) => '  分支' + i)].join('\n')
    + '\n' + Array.from({ length: 24 }, (_, i) => '    子节点' + i).join('\n');
  assert.equal(api.parseMindmap(manyNodes), null);
  assert.equal(api.parseMindmap('根\n  一级\n    二级\n      三级\n        四级'), null);
  const blankBullet = api.parseMindmap('根\n  - \n  分支');
  assert.ok(blankBullet);
  assert.deepEqual(Array.from(blankBullet.children, (c) => c.text), ['分支']);
});

test('layoutMindmap right-only puts every branch on the right and keeps the outline order', () => {
  const root = api.parseMindmap(SAMPLE);
  const layout = api.layoutMindmap(root, 'right');
  assert.ok(layout);
  assert.equal(layout.mode, 'right');
  assert.equal(layout.appliedMode, 'right');
  assert.equal(layout.left.length, 0);
  assert.equal(layout.right.length, 5);
  assert.deepEqual(Array.from(layout.right, (branch) => branch.text), ['输入', '布局', '视觉', '行为', '接入']);
  assert.equal(root.side, 'center');
  assert.ok(Math.abs(root.y + root.h / 2 - layout.rootCenterY) < 0.01);
  allNodes(root).filter((node) => node.depth > 0).forEach((node) => assert.equal(node.side, 'right'));
  assertLayoutGeometry(layout);
  root.children.forEach((branch) => {
    assert.ok(edgeIsToTheRight(root, branch), branch.text + ' must sit to the right of root');
    branch.children.forEach((child) => assert.ok(edgeIsToTheRight(branch, child), child.text + ' must sit to the right of ' + branch.text));
  });
});

test('layoutMindmap both sides keeps original order and picks the balanced prefix split', () => {
  const root = api.parseMindmap(SAMPLE);
  const layout = api.layoutMindmap(root, 'both');
  assert.ok(layout);
  assert.equal(layout.mode, 'both');
  assert.equal(layout.appliedMode, 'both');
  assert.equal(layout.left.length, 3);
  assert.equal(layout.right.length, 2);
  assert.deepEqual(Array.from(layout.right, (branch) => branch.text), ['输入', '布局']);
  assert.deepEqual(Array.from(layout.left, (branch) => branch.text), ['视觉', '行为', '接入']);
  assert.ok(Math.abs(root.x + root.w / 2 - layout.width / 2) < 0.01);
  assert.equal(root.side, 'center');
  assert.ok(Math.abs(root.y + root.h / 2 - layout.rootCenterY) < 0.01);
  layout.right.forEach((branch) => {
    assert.equal(branch.side, 'right');
    assert.ok(edgeIsToTheRight(root, branch));
    branch.children.forEach((child) => assert.ok(edgeIsToTheRight(branch, child)));
  });
  layout.left.forEach((branch) => {
    assert.equal(branch.side, 'left');
    assert.ok(edgeIsToTheLeft(root, branch));
    branch.children.forEach((child) => assert.ok(edgeIsToTheLeft(branch, child)));
  });
  assertLayoutGeometry(layout);
});

test('layoutMindmap both falls back to right-only when there is only one branch', () => {
  const root = api.parseMindmap('根\n  分支\n    子项');
  const layout = api.layoutMindmap(root, 'both');
  assert.ok(layout);
  assert.equal(layout.mode, 'both');
  assert.equal(layout.appliedMode, 'right');
  assert.equal(layout.left.length, 0);
  assert.equal(layout.right.length, 1);
  assert.equal(layout.right[0].side, 'right');
  assert.equal(root.side, 'center');
});

test('MindmapFence renders a real SVG and a horizontally scrollable region', () => {
  api.setMindmapLayout('right');
  const tree = api.MindmapFence({ code: SAMPLE, force: true, children: 'RAW' });
  const svg = findVnodes(tree, (n) => n.type === 'svg');
  assert.equal(svg.length, 1);
  assert.equal(svg[0].props.role, 'img');
  assert.equal(svg[0].props['aria-label'], '脑图：脑图模式 · 设计草案');
  assert.ok(String(svg[0].props.style.minWidth).endsWith('px'));
  const regions = findVnodes(tree, (n) => n.props && n.props.role === 'region');
  assert.equal(regions.length, 1);
  assert.equal(regions[0].props.tabIndex, 0);
  assert.equal(regions[0].props.style.overflowX, 'auto');
  const nodeEls = findVnodes(tree, (n) => n.props && n.props['data-node']);
  assert.equal(nodeEls.length, 22);
  assert.equal(nodeEls.filter((n) => n.props['data-side'] === 'right').length, 21);
  assert.equal(nodeEls.filter((n) => n.props['data-side'] === 'center').length, 1);
  assert.equal(vnodeText(tree).includes('脑图模式 · 设计草案'), true);
  assert.deepEqual(Array.from(findVnodes(tree, (n) => n.type === 'button'), (n) => vnodeText(n)), ['复制大纲', '复制图片']);
  const outlineButton = findVnodes(tree, (n) => n.type === 'button' && vnodeText(n) === '复制大纲')[0];
  assert.match(outlineButton.props.title, /Tab/);
  assert.match(outlineButton.props.title, /XMind/);
  assert.match(outlineButton.props.title, /整棵/);
  assert.equal(outlineButton.props['aria-label'].includes('Tab'), true);
  const pngButton = findVnodes(tree, (n) => n.type === 'button' && vnodeText(n) === '复制图片')[0];
  assert.match(pngButton.props.title, /PNG/);

  api.setMindmapLayout('both');
  const both = api.MindmapFence({ code: SAMPLE, force: true, children: 'RAW' });
  const bothNodes = findVnodes(both, (n) => n.props && n.props['data-node']);
  assert.equal(bothNodes.filter((n) => n.props['data-side'] === 'left').length, 11);
  assert.equal(bothNodes.filter((n) => n.props['data-side'] === 'right').length, 10);
  assert.equal(bothNodes.filter((n) => n.props['data-side'] === 'center').length, 1);
  api.setMindmapLayout('right');
});

test('mindmapOutline serialises the whole tree as tab-indented XMind plain text', () => {
  const root = api.parseMindmap('根\n  分支 A\n    子项 1\n    子项 2\n  分支 B');
  assert.equal(api.mindmapOutline(root), [
    '根',
    '\t分支 A',
    '\t\t子项 1',
    '\t\t子项 2',
    '\t分支 B',
  ].join('\n'));
  assert.equal(api.mindmapOutline(null), '');
  const outline = api.mindmapOutline(api.parseMindmap(SAMPLE));
  const lines = outline.split('\n');
  assert.equal(lines[0], '脑图模式 · 设计草案');
  assert.equal(lines[1], '\t输入');
  assert.equal(lines[2], '\t\t缩进大纲');
  assert.equal(lines[8], '\t\t\t两侧总高度接近');
  assert.equal(lines.length, 22);
  assert.equal(lines.every((line) => line.trim().length > 0), true);
  assert.equal(outline.startsWith('\n'), false);
  assert.equal(outline.endsWith('\n'), false);
  assert.equal(outline.includes('\r'), false);
  assert.equal(lines.some((line) => /^\s*[-*#]/.test(line)), false);
  assert.equal(lines.filter((line) => /^\t* /.test(line)).length, 0);
});

test('mindmapOutline normalises tabs and newlines inside a label to spaces', () => {
  const root = api.parseMindmap('根\n  分支 A\n    子项 1\n  分支 B');
  root.children[0].text = '分\t支\nA';
  assert.equal(api.mindmapOutline(root), '根\n\t分 支 A\n\t\t子项 1\n\t分支 B');
});

test('svgExportColor normalises Chromium color(srgb) values for standalone PNG export', () => {
  assert.equal(api.svgExportColor('color(srgb 0.912431 0.941765 0.981451)'), 'rgb(233, 240, 250)');
  assert.equal(api.svgExportColor('color(srgb 0.5 0.25 1 / 0.5)'), 'rgba(128, 64, 255, 0.5)');
  assert.equal(api.svgExportColor('rgb(1, 2, 3)'), 'rgb(1, 2, 3)');
  assert.equal(api.svgExportColor('none'), 'none');
});

test('MindmapFence falls back on invalid, too-wide, and disabled cases', () => {
  api.setMindmapLayout('right');
  const invalid = api.MindmapFence({ code: '只有根', force: true, children: 'RAW-INVALID' });
  assert.equal(vnodeText(invalid), 'RAW-INVALID');

  const wideBoth = api.layoutMindmap(api.parseMindmap(WIDE), 'both');
  const wideRight = api.layoutMindmap(api.parseMindmap(WIDE), 'right');
  assert.ok(wideBoth.width > 1450, 'wide fixture should exceed the both-sides width budget');
  assert.ok(wideRight.width <= 1450, 'wide fixture should still fit right-only');
  api.setMindmapLayout('both');
  const fallback = api.MindmapFence({ code: WIDE, force: true, children: 'RAW-WIDE' });
  assert.equal(vnodeText(fallback), 'RAW-WIDE');
  api.setMindmapLayout('right');
  const fit = api.MindmapFence({ code: WIDE, force: true, children: 'RAW-WIDE' });
  assert.equal(findVnodes(fit, (n) => n.type === 'svg').length, 1);

  api.setFlag('mindmap', false);
  try {
    const disabled = api.MindmapFence({ code: SAMPLE, children: 'RAW-OFF' });
    assert.equal(vnodeText(disabled), 'RAW-OFF');
  } finally {
    api.setFlag('mindmap', true);
  }
});

test('ConfigPanel exposes the global mindmap layout setting and both options', () => {
  api.setMindmapLayout('right');
  const panel = api.ConfigPanel({});
  const text = vnodeText(panel);
  assert.ok(text.includes('脑图'));
  assert.ok(text.includes('脑图布局'));
  assert.ok(text.includes('单侧向右'));
  assert.ok(text.includes('双侧平衡'));
  const bothBtn = findVnodes(panel, (n) => n.type === 'button' && vnodeText(n) === '双侧平衡')[0];
  assert.ok(bothBtn, 'both layout button must exist');
  bothBtn.props.onClick();
  assert.equal(api.loadMindmapLayout(), 'both');
  api.setMindmapLayout('right');
  assert.equal(api.loadMindmapLayout(), 'right');
});
