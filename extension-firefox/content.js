const OVERLAY_CLASS = 'smartautofill-overlay';
const ITEM_CLASS = 'smartautofill-item';

function getLabelForElement(el) {
  try {
    if (!el) return '';
    if (el.id) {
      const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (lbl && lbl.textContent) return lbl.textContent.trim();
    }
    let parent = el.parentElement;
    for (let i = 0; i < 2 && parent; i++, parent = parent.parentElement) {
      const lbl = parent.querySelector('label');
      if (lbl && lbl.textContent) return lbl.textContent.trim();
    }
  } catch {}
  return '';
}

function extractContext(input) {
  const rect = input.getBoundingClientRect();
  const around = document.elementFromPoint(rect.left, rect.top);
  const surroundingText = around && around.closest('form') ? (around.closest('form').innerText || '').slice(0, 300) : '';
  return {
    name: input.name || '',
    id: input.id || '',
    type: input.type || input.tagName.toLowerCase(),
    placeholder: input.placeholder || '',
    label: getLabelForElement(input),
    surroundingText,
    url: location.href
  };
}

function getFieldKey(input) {
  return [location.hostname, input.name || '', input.id || '', input.type || input.tagName.toLowerCase()].join('::');
}

function createOverlay() {
  let overlay = document.createElement('div');
  overlay.className = OVERLAY_CLASS;
  overlay.style.position = 'absolute';
  overlay.style.zIndex = '2147483647';
  overlay.style.background = '#fff';
  overlay.style.border = '1px solid #d0d7de';
  overlay.style.borderRadius = '6px';
  overlay.style.boxShadow = '0 8px 24px rgba(140,149,159,0.2)';
  overlay.style.maxWidth = '420px';
  overlay.style.minWidth = '240px';
  overlay.style.fontFamily = 'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, Arial';
  overlay.style.fontSize = '13px';
  overlay.style.color = '#24292f';
  overlay.style.overflow = 'hidden';
  overlay.style.display = 'none';
  document.documentElement.appendChild(overlay);
  return overlay;
}

let overlay = createOverlay();
let currentInput = null;
let currentSuggestions = [];
let highlightedIndex = -1;

function positionOverlay(input) {
  const rect = input.getBoundingClientRect();
  overlay.style.top = `${Math.round(rect.bottom + window.scrollY)}px`;
  overlay.style.left = `${Math.round(rect.left + window.scrollX)}px`;
  overlay.style.display = 'block';
}

function hideOverlay() {
  overlay.style.display = 'none';
  overlay.innerHTML = '';
  highlightedIndex = -1;
}

function renderSuggestions() {
  overlay.innerHTML = '';
  for (let i = 0; i < currentSuggestions.length; i++) {
    const s = currentSuggestions[i];
    const item = document.createElement('div');
    item.className = ITEM_CLASS;
    item.textContent = s.value;
    item.style.padding = '8px 10px';
    item.style.cursor = 'pointer';
    item.style.borderTop = i === 0 ? 'none' : '1px solid #eee';
    if (i === highlightedIndex) item.style.background = '#f6f8fa';
    item.addEventListener('mouseenter', () => { highlightedIndex = i; renderSuggestions(); });
    item.addEventListener('mousedown', (e) => {
      e.preventDefault();
      applySuggestion(i);
    });
    overlay.appendChild(item);
  }
  if (currentSuggestions.length === 0) hideOverlay();
}

function applySuggestion(index) {
  if (!currentInput) return;
  const s = currentSuggestions[index];
  if (!s) return;
  currentInput.focus();
  currentInput.value = s.value;
  currentInput.dispatchEvent(new Event('input', { bubbles: true }));
  currentInput.dispatchEvent(new Event('change', { bubbles: true }));
  hideOverlay();
}

async function querySuggestions(input) {
  const context = extractContext(input);
  const res = await chrome.runtime.sendMessage({ type: 'SMART_AUTOFILL_QUERY', context });
  currentSuggestions = Array.isArray(res && res.suggestions) ? res.suggestions : [];
  renderSuggestions();
}

function shouldCapture(input) {
  if (!input) return false;
  if (input.type === 'password') return false;
  if (input.closest('[contenteditable="true"]')) return false;
  return input.matches('input, textarea');
}

function onFocus(e) {
  const target = e.target;
  if (!shouldCapture(target)) return;
  currentInput = target;
  positionOverlay(target);
  querySuggestions(target);
}

function onInput(e) {
  const target = e.target;
  if (!shouldCapture(target)) return;
  if (!target.value) return hideOverlay();
  positionOverlay(target);
  querySuggestions(target);
}

function onBlur(e) {
  const target = e.target;
  if (!shouldCapture(target)) return;
  const value = String(target.value || '').trim();
  if (!value) return hideOverlay();
  const context = extractContext(target);
  const fieldKey = getFieldKey(target);
  chrome.runtime.sendMessage({ type: 'SMART_AUTOFILL_SAVE', fieldKey, value, context });
  setTimeout(hideOverlay, 150);
}

function onKeydown(e) {
  if (overlay.style.display === 'none') return;
  if (e.key === 'ArrowDown') {
    highlightedIndex = Math.min(currentSuggestions.length - 1, highlightedIndex + 1);
    renderSuggestions();
    e.preventDefault();
  } else if (e.key === 'ArrowUp') {
    highlightedIndex = Math.max(0, highlightedIndex - 1);
    renderSuggestions();
    e.preventDefault();
  } else if (e.key === 'Enter') {
    if (highlightedIndex >= 0) {
      applySuggestion(highlightedIndex);
      e.preventDefault();
    }
  } else if (e.key === 'Escape') {
    hideOverlay();
    e.preventDefault();
  }
}

addEventListener('focusin', onFocus, true);
addEventListener('input', onInput, true);
addEventListener('focusout', onBlur, true);
addEventListener('keydown', onKeydown, true);

