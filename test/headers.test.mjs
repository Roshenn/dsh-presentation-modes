import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFlowClient, vnodeText } from './flow-client.mjs';

const api = loadFlowClient();

function expand(node) {
  if (node == null || typeof node !== 'object') return node;
  if (Array.isArray(node)) return node.map(expand);
  if (typeof node.type === 'function') return expand(node.type(node.props || {}));
  return {
    type: node.type,
    props: node.props || {},
    children: (node.children || []).map(expand).flat(Infinity),
  };
}

function headerText(component, props) {
  const tree = expand(api[component](props));
  assert.ok(tree && tree.children && tree.children.length > 0, component + ' must render a card');
  const header = tree.children[0];
  assert.ok(vnodeText(header).length > 0, component + ' must render a header');
  return vnodeText(header);
}

test('card headers show bare keys and omit the removed Chinese titles', () => {
  const matrix = headerText('MatrixFence', {
    code: 'dims: 成本 | 风险\n方案 A: 低 | 中\n方案 B: 高 | 低',
  });
  const flow = headerText('FlowLayer', { code: 'A -> B', force: true, meta: 'static' });
  const checklist = headerText('ChecklistFence', {
    code: 'title: 旧清单标题\n# 验收\n- [x] 完成\n- [ ] 待办',
    force: true,
  });
  const board = headerText('BoardFence', {
    code: '# 待办\n接入鉴权 | 等确认',
    force: true,
  });
  const compare = headerText('CompareFence', {
    code: 'before: C:\\tmp\\before.png | 改前\nafter: C:\\tmp\\after.png | 改后',
    force: true,
  });
  api.setMindmapLayout('right');
  const mindmap = headerText('MindmapFence', {
    code: '脑图\n  输入\n    缩进大纲',
    force: true,
  });
  api.setMindmapLayout('both');
  const mindmapBoth = headerText('MindmapFence', {
    code: '脑图\n  输入\n    缩进大纲\n  布局\n    双侧平衡',
    force: true,
  });
  api.setMindmapLayout('right');

  assert.equal(matrix, 'MATRIXmatrix');
  assert.ok(flow.startsWith('FLOW · '));
  assert.match(flow, /^FLOW · [A-Z]+flow/);
  assert.ok(!flow.includes('fence'));
  assert.ok(!flow.includes('流程图'));
  assert.equal(checklist, 'CHECKLIST1/2');
  assert.equal(board, 'BOARDlabboard');
  assert.equal(compare, 'COMPAREcompare');
  assert.equal(mindmap, 'MINDMAP · RIGHTmindmap复制大纲复制图片');
  assert.equal(mindmapBoth, 'MINDMAP · BOTHmindmap复制大纲复制图片');

  for (const [name, text] of [
    ['matrix', matrix], ['flow', flow], ['checklist', checklist], ['board', board], ['compare', compare],
    ['mindmap', mindmap], ['mindmap-both', mindmapBoth],
  ]) {
    for (const removed of ['对比矩阵', '流程图', '清单', '交付看板', '对比图', '旧清单标题', '脑图']) {
      assert.ok(!text.includes(removed), name + ' header still shows ' + removed);
    }
    assert.ok(!text.includes('fence'), name + ' header still shows the fence prefix');
  }
});
