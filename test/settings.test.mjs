import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFlowClient, vnodeText, findVnodes } from './flow-client.mjs';

const api = loadFlowClient();

test('ConfigPanel presents all six modes as equals without maturity badges', () => {
  for (const key of ['matrix', 'flow', 'board', 'checklist', 'compare', 'mindmap']) {
    api.setFlag(key, true);
  }
  const panel = api.ConfigPanel({});
  const text = vnodeText(panel);
  for (const name of ['对比矩阵', '流程图', '交付看板', '清单', '对比图', '脑图']) {
    assert.ok(text.includes(name), 'missing mode row: ' + name);
  }
  assert.equal(text.includes('转正'), false, 'the graduated badge must be gone');
  assert.equal(/\bLAB\b/.test(text), false, 'the LAB badge must be gone');
  assert.equal(findVnodes(panel, (n) => n.props && n.props.role === 'switch').length, 6);

  const summary = vnodeText(api.ConfigPanel({ view: 'summary' }));
  assert.equal(summary, '6 / 6 个交互方式开启');
  assert.equal(summary.includes('转正'), false);
});
