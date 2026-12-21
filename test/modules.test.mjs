import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFlowClient } from './flow-client.mjs';

test('client apply() registers all six slots without throwing', () => {
  const api = loadFlowClient();
  const registrations = [];
  const ctx = {
    slots: {
      inject(name, fn) { fn(); },
      register(def, component) {
        registrations.push({ def, component });
        return () => {};
      },
    },
  };
  assert.doesNotThrow(() => api.apply(ctx));
  assert.deepEqual(registrations.map((r) => r.def.key), [
    'matrix', 'flow', 'checklist', 'labboard', 'compare', 'mindmap', 'dsh-presentation-modes',
  ]);
  assert.equal(registrations[1].def.name, 'conversation.chat.markdown.fence');
  assert.equal(typeof registrations[1].component, 'function');
  assert.equal(registrations[5].def.name, 'conversation.chat.markdown.fence');
  assert.equal(typeof registrations[5].component, 'function');
});

test('host apply() registers the enabled route, clipboard route and prompt section', async () => {
  const { apply } = await import('../lib/index.js');
  const routes = [];
  const sections = [];
  const ctx = {
    effect(fn) { fn(); },
    connection: { fetch: { register(def) { routes.push(def); return () => {}; } } },
    systemPrompt: { section(def) { sections.push(def); return () => {}; } },
  };
  assert.doesNotThrow(() => apply(ctx));
  assert.deepEqual(routes.map((r) => r.path), [
    '/api/presentation-modes/enabled', '/api/presentation-modes/clipboard',
  ]);
  assert.equal(sections.length, 1);
  assert.equal(typeof sections[0].text, 'function');
  assert.equal(typeof sections[0].text(), 'string');
  assert.ok(routes.every((r) => typeof r.fetch === 'function'));
});
