const inputJson = document.getElementById('inputJson');
const outputJson = document.getElementById('outputJson');
const statusMessage = document.getElementById('statusMessage');
const formatButton = document.getElementById('formatButton');
const minifyButton = document.getElementById('minifyButton');
const copyButton = document.getElementById('copyButton');
const clearButton = document.getElementById('clearButton');
const sampleButton = document.getElementById('sampleButton');
const indentSize = document.getElementById('indentSize');

const sampleJson = {
  app: 'json-formatter',
  version: 1,
  features: ['validate', 'beautify', 'minify', 'copy'],
  metadata: {
    deployedWith: 'GitHub Pages',
    responsive: true,
    updatedAt: '2026-03-06'
  }
};

let inputTimer;
let copyFeedbackTimer;

function setStatus(message, type = 'idle') {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
}

function setCopyEnabled(isEnabled) {
  copyButton.disabled = !isEnabled;
  copyButton.classList.remove('is-copied');

  if (!isEnabled) {
    window.clearTimeout(copyFeedbackTimer);
  }
}

function clearVisualState() {
  inputJson.classList.remove('invalid');
  outputJson.classList.remove('valid-output');
}

function formatPath(parentPath, key) {
  return `${parentPath}[${JSON.stringify(key)}]`;
}

function findDuplicateKeys(jsonText) {
  let index = 0;
  const duplicates = new Map();

  function skipWhitespace() {
    while (index < jsonText.length && /\s/.test(jsonText[index])) {
      index += 1;
    }
  }

  function parseString() {
    const start = index;
    index += 1;

    while (index < jsonText.length) {
      if (jsonText[index] === '\\') {
        index += 2;
        continue;
      }

      if (jsonText[index] === '"') {
        index += 1;
        return JSON.parse(jsonText.slice(start, index));
      }

      index += 1;
    }

    throw new Error('Unterminated string while detecting duplicate keys.');
  }

  function parseNumber() {
    if (jsonText[index] === '-') {
      index += 1;
    }

    if (jsonText[index] === '0') {
      index += 1;
    } else {
      while (/[0-9]/.test(jsonText[index])) {
        index += 1;
      }
    }

    if (jsonText[index] === '.') {
      index += 1;
      while (/[0-9]/.test(jsonText[index])) {
        index += 1;
      }
    }

    if (jsonText[index] === 'e' || jsonText[index] === 'E') {
      index += 1;
      if (jsonText[index] === '+' || jsonText[index] === '-') {
        index += 1;
      }

      while (/[0-9]/.test(jsonText[index])) {
        index += 1;
      }
    }
  }

  function parseLiteral(literal) {
    index += literal.length;
  }

  function parseArray(path) {
    index += 1;
    skipWhitespace();

    if (jsonText[index] === ']') {
      index += 1;
      return;
    }

    let itemIndex = 0;

    while (index < jsonText.length) {
      parseValue(`${path}[${itemIndex}]`);
      itemIndex += 1;
      skipWhitespace();

      if (jsonText[index] === ',') {
        index += 1;
        skipWhitespace();
        continue;
      }

      index += 1;
      return;
    }
  }

  function parseObject(path) {
    index += 1;
    skipWhitespace();

    if (jsonText[index] === '}') {
      index += 1;
      return;
    }

    const keyCounts = new Map();

    while (index < jsonText.length) {
      const key = parseString();
      const keyPath = formatPath(path, key);
      const nextCount = (keyCounts.get(key) || 0) + 1;
      keyCounts.set(key, nextCount);

      if (nextCount > 1) {
        duplicates.set(keyPath, nextCount);
      }

      skipWhitespace();
      index += 1;
      skipWhitespace();
      parseValue(keyPath);
      skipWhitespace();

      if (jsonText[index] === ',') {
        index += 1;
        skipWhitespace();
        continue;
      }

      index += 1;
      return;
    }
  }

  function parseValue(path) {
    skipWhitespace();

    if (jsonText[index] === '{') {
      parseObject(path);
      return;
    }

    if (jsonText[index] === '[') {
      parseArray(path);
      return;
    }

    if (jsonText[index] === '"') {
      parseString();
      return;
    }

    if (jsonText[index] === '-' || /[0-9]/.test(jsonText[index])) {
      parseNumber();
      return;
    }

    if (jsonText.startsWith('true', index)) {
      parseLiteral('true');
      return;
    }

    if (jsonText.startsWith('false', index)) {
      parseLiteral('false');
      return;
    }

    if (jsonText.startsWith('null', index)) {
      parseLiteral('null');
    }
  }

  parseValue('$');
  return Array.from(duplicates, ([path, count]) => ({ path, count }));
}

function buildDuplicateWarning(duplicates) {
  const preview = duplicates
    .slice(0, 3)
    .map(({ path, count }) => `${path} (${count} entries)`)
    .join(', ');

  const suffix = duplicates.length > 3 ? ' Additional duplicate keys were also found.' : '';
  return `Valid JSON, but duplicate keys were found: ${preview}. Only the last value for each duplicate key is preserved in the formatted output.${suffix}`;
}

function handleJsonTransform(mode = 'format') {
  const rawValue = inputJson.value.trim();

  clearVisualState();

  if (!rawValue) {
    outputJson.value = '';
    setCopyEnabled(false);
    setStatus('Paste valid JSON to see formatted output.', 'idle');
    return;
  }

  try {
    const parsed = JSON.parse(rawValue);
    const indent = mode === 'minify' ? 0 : Number(indentSize.value);
    outputJson.value = JSON.stringify(parsed, null, indent);
    outputJson.classList.add('valid-output');
    setCopyEnabled(true);

    let duplicates = [];

    try {
      duplicates = findDuplicateKeys(rawValue);
    } catch (duplicateError) {
      duplicates = [];
    }

    if (duplicates.length > 0) {
      setStatus(buildDuplicateWarning(duplicates), 'warning');
      return;
    }

    const statusLabel = mode === 'minify' ? 'minified' : 'formatted';
    setStatus(`Valid JSON. Output ${statusLabel} successfully.`, 'success');
  } catch (error) {
    outputJson.value = '';
    inputJson.classList.add('invalid');
    setCopyEnabled(false);
    setStatus(`Invalid JSON: ${error.message}`, 'error');
  }
}

function queueFormat() {
  window.clearTimeout(inputTimer);
  inputTimer = window.setTimeout(() => handleJsonTransform('format'), 150);
}

async function copyOutput() {
  if (!outputJson.value) {
    return;
  }

  try {
    await navigator.clipboard.writeText(outputJson.value);
    window.clearTimeout(copyFeedbackTimer);
    copyButton.classList.add('is-copied');
    copyButton.setAttribute('aria-label', 'Copied formatted JSON');
    copyButton.setAttribute('title', 'Copied');
    copyFeedbackTimer = window.setTimeout(() => {
      copyButton.classList.remove('is-copied');
      copyButton.setAttribute('aria-label', 'Copy formatted JSON');
      copyButton.setAttribute('title', 'Copy formatted JSON');
    }, 1600);
  } catch (error) {
    setStatus('Could not access the clipboard. Please copy manually.', 'error');
  }
}

function clearAll() {
  inputJson.value = '';
  outputJson.value = '';
  setCopyEnabled(false);
  clearVisualState();
  setStatus('Cleared both panes.', 'idle');
  inputJson.focus();
}

function loadSample() {
  inputJson.value = JSON.stringify(sampleJson);
  handleJsonTransform('format');
}

formatButton.addEventListener('click', () => handleJsonTransform('format'));
minifyButton.addEventListener('click', () => handleJsonTransform('minify'));
copyButton.addEventListener('click', copyOutput);
clearButton.addEventListener('click', clearAll);
sampleButton.addEventListener('click', loadSample);
indentSize.addEventListener('change', () => handleJsonTransform('format'));
inputJson.addEventListener('input', queueFormat);

inputJson.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    handleJsonTransform('format');
  }
});