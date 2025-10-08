const STORAGE_KEY = 'smartAutofillEntriesV1';

async function readAll() {
  const data = await chrome.storage.local.get([STORAGE_KEY]);
  return Array.isArray(data[STORAGE_KEY]) ? data[STORAGE_KEY] : [];
}

async function clearAll() {
  await chrome.storage.local.set({ [STORAGE_KEY]: [] });
}

function render(entries) {
  const tbody = document.getElementById('rows');
  tbody.innerHTML = '';
  for (const e of entries.slice().reverse()) {
    const tr = document.createElement('tr');
    const when = new Date(e.timestamp || 0).toLocaleString();
    tr.innerHTML = `
      <td><code>${escapeHtml(e.fieldKey || '')}</code></td>
      <td>${escapeHtml(e.value || '')}</td>
      <td><small>${escapeHtml((e.contextText || '').slice(0, 160))}</small></td>
      <td><a href="${escapeAttr(e.url || '')}" target="_blank">${escapeHtml((e.url || '').slice(0, 60))}</a></td>
      <td>${when}</td>
    `;
    tbody.appendChild(tr);
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function escapeAttr(s) {
  return String(s).replace(/["']/g, c => (c === '"' ? '&quot;' : '&#39;'));
}

async function refresh() {
  const entries = await readAll();
  render(entries);
}

document.getElementById('refresh').addEventListener('click', refresh);
document.getElementById('clear').addEventListener('click', async () => {
  if (!confirm('Clear all saved entries?')) return;
  await clearAll();
  await refresh();
});
document.getElementById('export').addEventListener('click', async () => {
  const data = await readAll();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'smartautofill-export.json';
  a.click();
  URL.revokeObjectURL(url);
});

refresh();

