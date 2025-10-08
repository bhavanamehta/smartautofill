# smartautofill

Cross-browser extension that learns what you type into forms and suggests answers for similar fields later.

Install for local development

- Chrome: open `chrome://extensions`, enable Developer Mode, Load unpacked, select `extension/`.
- Firefox: open `about:debugging#/runtime/this-firefox`, Load Temporary Add-on…, choose `extension/manifest.json`.
 - Firefox (if service workers are disabled): open `about:debugging#/runtime/this-firefox`, Load Temporary Add-on…, choose `extension-firefox/manifest.json` (MV2).
- Safari: see below.

Safari (Safari Web Extension)

1. On macOS with Xcode installed, run in this folder:
   `xcrun safari-web-extension-converter ./extension --app-name SmartAutofill --force --no-open`
2. Open the generated Xcode project, set signing, build and run the app; enable the extension in Safari Preferences → Extensions.

Notes

- Data is stored locally via `chrome.storage.local` under key `smartAutofillEntriesV1`.
- Suggestions use cosine similarity over tokenized field context text.
- Password fields are ignored.

Contact for issues or questions: bhavanam@seas.upenn.edu