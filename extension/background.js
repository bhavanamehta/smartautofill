const STORAGE_KEY = 'smartAutofillEntriesV1';

async function readAllEntries() {
  const result = await chrome.storage.local.get([STORAGE_KEY]);
  return Array.isArray(result[STORAGE_KEY]) ? result[STORAGE_KEY] : [];
}

async function writeAllEntries(entries) {
  await chrome.storage.local.set({ [STORAGE_KEY]: entries });
}

function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function vectorize(tokens) {
  const vector = new Map();
  for (const token of tokens) {
    vector.set(token, (vector.get(token) || 0) + 1);
  }
  return vector;
}

function cosineSimilarity(a, b) {
  let dot = 0;
  let aMag = 0;
  let bMag = 0;
  for (const [, value] of a) aMag += value * value;
  for (const [, value] of b) bMag += value * value;
  const smaller = a.size < b.size ? a : b;
  const larger = a.size < b.size ? b : a;
  for (const [key, aVal] of smaller) {
    const bVal = larger.get(key) || 0;
    dot += aVal * bVal;
  }
  if (aMag === 0 || bMag === 0) return 0;
  return dot / (Math.sqrt(aMag) * Math.sqrt(bMag));
}

function buildFieldText(context) {
  const parts = [];
  if (context.name) parts.push(context.name);
  if (context.id) parts.push(context.id);
  if (context.type) parts.push(context.type);
  if (context.placeholder) parts.push(context.placeholder);
  if (context.label) parts.push(context.label);
  if (context.surroundingText) parts.push(context.surroundingText);
  return parts.join(' ').slice(0, 500);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.type === 'SMART_AUTOFILL_QUERY') {
    (async () => {
      const entries = await readAllEntries();
      const fieldText = buildFieldText(message.context || {});
      const fieldVec = vectorize(tokenize(fieldText));
      const scored = entries.map(entry => {
        const entryVec = vectorize(tokenize(entry.contextText));
        const score = cosineSimilarity(fieldVec, entryVec);
        return { entry, score };
      });
      scored.sort((a, b) => b.score - a.score);
      const top = scored.filter(s => s.score > 0).slice(0, 5).map(s => ({
        value: s.entry.value,
        fieldKey: s.entry.fieldKey,
        url: s.entry.url,
        score: Number(s.score.toFixed(4)),
        timestamp: s.entry.timestamp
      }));
      sendResponse({ suggestions: top });
    })();
    return true;
  }

  if (message && message.type === 'SMART_AUTOFILL_SAVE') {
    (async () => {
      const { fieldKey, value, context } = message;
      if (!value || typeof value !== 'string') {
        sendResponse({ ok: false });
        return;
      }
      const entries = await readAllEntries();
      const contextText = buildFieldText(context || {});
      entries.push({
        id: crypto.randomUUID(),
        fieldKey: String(fieldKey || ''),
        value: value.slice(0, 2000),
        contextText,
        url: (context && context.url) || (sender && sender.tab && sender.tab.url) || '',
        timestamp: Date.now()
      });
      await writeAllEntries(entries.slice(-5000));
      sendResponse({ ok: true });
    })();
    return true;
  }
});

chrome.runtime.onInstalled.addListener(() => {
  // Placeholder for future migrations
});

