/* Load the browser module in a Node VM so regression tests exercise the real
   parse/layout/render code. The only source transform exposes private functions
   on a test-only key; the production export shape is unchanged. */
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL as NodeURL } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = join(ROOT, 'lib', 'client.js');

const TEST_NAMES = [
  'parseFlow', 'parseNode', 'classifyFlow', 'hasCycle', 'topoOrder',
  'flowSizing', 'layoutFlow', 'layoutLayered', 'layoutTree', 'layoutRing', 'layoutRadial', 'layoutFolded',
  'flowShapes', 'flowSchedule', 'buildFlowHandles', 'applyFlowFrame',
  'arrowDefs',
  'wrapText', 'wrapTokens', 'textWidth', 'charWidth', 'bezierPoint', 'quadPoint',
  'NW', 'NODE_MIN_H', 'GX', 'GY', 'PAD', 'LABEL_FONT', 'LABEL_LINE',
  'FlowLayer', 'MatrixFence', 'BoardFence', 'ChecklistFence', 'CompareFence',
  'parseMindmap', 'layoutMindmap', 'mindmapMarkdown', 'MindmapFence', 'loadMindmapLayout', 'setMindmapLayout',
  'setFlag', 'ConfigPanel', 'svgExportColor',
];

function makeReact() {
  const h = (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) });
  return {
    createElement: h,
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useEffect: () => {},
    useLayoutEffect: () => {},
    useMemo: (fn) => fn(),
    useCallback: (fn) => fn,
    useRef: (value) => ({ current: value }),
    Fragment: Symbol('Fragment'),
  };
}

class TestURL extends NodeURL {}
TestURL.createObjectURL = () => '';
TestURL.revokeObjectURL = () => {};

export function loadFlowClient() {
  let source = readFileSync(SOURCE, 'utf8').replace(/\r\n/g, '\n');
  const marker = "    return {\n      inject: ['slots'],";
  if (!source.includes(marker)) throw new Error('client export marker not found');
  source = source.replace(marker, `    return {\n      __flowTest: { ${TEST_NAMES.join(', ')} },\n      inject: ['slots'],`);

  let factory = null;
  const storage = new Map();
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    queueMicrotask,
    fetch: () => Promise.resolve({ json: () => Promise.resolve({ ok: true, flags: {} }) }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    document: { baseURI: 'http://localhost/', createElement: () => ({}) },
    navigator: {},
    URL: TestURL,
    Blob: class Blob {},
    window: {
      __ModuleLoader__: { load(def) { factory = def.factory; } },
      localStorage: {
        getItem: (key) => storage.has(String(key)) ? storage.get(String(key)) : null,
        setItem: (key, value) => { storage.set(String(key), String(value)); },
        removeItem: (key) => { storage.delete(String(key)); },
      },
      addEventListener: () => {},
      removeEventListener: () => {},
      matchMedia: () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }),
    },
  };
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: SOURCE });
  if (!factory) throw new Error('client factory was not registered');
  const exports = factory((id) => {
    if (id === 'react') return makeReact();
    throw new Error('unexpected require: ' + id);
  });
  if (!exports || !exports.__flowTest) throw new Error('test export missing');
  const api = exports.__flowTest;
  api.apply = exports.apply;
  api.inject = exports.inject;
  return api;
}

/* Traverse the tiny React-element tree that the fake createElement builds. */
export function findVnodes(root, predicate, out = []) {
  if (!root || typeof root !== 'object') return out;
  if (Array.isArray(root)) {
    for (const item of root) findVnodes(item, predicate, out);
    return out;
  }
  if (predicate(root)) out.push(root);
  if (root.children) findVnodes(root.children, predicate, out);
  return out;
}

export function vnodeText(v) {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return v.map(vnodeText).join('');
  if (v.children) return v.children.map(vnodeText).join('');
  return '';
}

/* Serialise flowShapes() output into an SVG fragment so a browser can inspect
   the exact geometry the plugin paints. Only the subset used by flow shapes is
   implemented; it is deliberately a test utility, not a renderer. */
function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
export function vnodeToSvg(v) {
  if (v == null || typeof v === 'boolean') return '';
  if (typeof v === 'string' || typeof v === 'number') return esc(v);
  if (Array.isArray(v)) return v.map(vnodeToSvg).join('');
  const t = typeof v.type === 'string' ? v.type : null;
  if (!t) return (v.children || []).map(vnodeToSvg).join('');
  let attrs = '';
  for (const [key, value] of Object.entries(v.props || {})) {
    if (key === 'key' || key === 'children') continue;
    if (value == null || typeof value === 'object' || typeof value === 'function') continue;
    attrs += ` ${key === 'strokeWidth' ? 'stroke-width' : key === 'strokeDasharray' ? 'stroke-dasharray' : key === 'strokeDashoffset' ? 'stroke-dashoffset' : key === 'textAnchor' ? 'text-anchor' : key === 'fontSize' ? 'font-size' : key}="${esc(value)}"`;
  }
  const kids = vnodeToSvg(v.children || []);
  return `<${t}${attrs}>${kids}</${t}>`;
}
