# smartautofill

This extension learns what I type into forms and suggests answers when similar fields show up later.

Local develop

- Chrome: `chrome://extensions` → enable Developer Mode → Load unpacked → pick `extension/`.
- Firefox: `about:debugging#/runtime/this-firefox` → Load Temporary Add-on… → pick `extension/manifest.json`.
- Firefox (MV2 fallback): if service workers are disabled, load `extension-firefox/manifest.json`.
- Safari: see below.

Safari (Web Extension)

1. On macOS with Xcode: `xcrun safari-web-extension-converter ./extension --app-name SmartAutofill --force --no-open`
2. Open the Xcode project, set signing, build, run; enable in Safari Preferences → Extensions.

Notes

- Stores data locally in `chrome.storage.local` (`smartAutofillEntriesV1`).
- Suggestions use cosine similarity over tokens from the field context.
- Password fields are ignored.