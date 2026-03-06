const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createElement() {
  return {
    value: '',
    disabled: false,
    textContent: '',
    className: '',
    attributes: {},
    classList: {
      add() {},
      remove() {}
    },
    addEventListener() {},
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    focus() {}
  };
}

const elementIds = [
  'inputJson',
  'outputJson',
  'statusMessage',
  'formatButton',
  'minifyButton',
  'copyButton',
  'clearButton',
  'sampleButton',
  'indentSize'
];

const elements = Object.fromEntries(elementIds.map((id) => [id, createElement()]));
elements.indentSize.value = '2';

const context = {
  console,
  document: {
    getElementById(id) {
      return elements[id];
    }
  },
  navigator: {
    clipboard: {
      async writeText() {}
    }
  },
  setTimeout,
  clearTimeout,
  window: {
    setTimeout,
    clearTimeout
  }
};

vm.createContext(context);

const scriptSource = fs.readFileSync(path.join(__dirname, 'script.js'), 'utf8');
vm.runInContext(
  `${scriptSource}\nthis.__testHooks = { handleJsonTransform, inputJson, outputJson, statusMessage, findDuplicateKeys };`,
  context
);

const { handleJsonTransform, inputJson, outputJson, statusMessage, findDuplicateKeys } = context.__testHooks;

inputJson.value = '{"name":"ok","nested":{"a":1}}';
handleJsonTransform('format');
assert.match(outputJson.value, /"nested": \{/);
assert.equal(statusMessage.className, 'status-message success');

const duplicates = findDuplicateKeys('{"app":1,"app":2,"nested":{"x":1,"x":2}}');
assert.equal(
  JSON.stringify(duplicates),
  JSON.stringify([
    { path: '$["app"]', count: 2 },
    { path: '$["nested"]["x"]', count: 2 }
  ])
);

inputJson.value = '{"app":1,"app":2}';
handleJsonTransform('format');
assert.match(statusMessage.textContent, /duplicate keys/i);
assert.equal(statusMessage.className, 'status-message warning');

console.log('script smoke test passed');

