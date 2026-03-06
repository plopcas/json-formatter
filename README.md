# JSON Formatter & Beautifier

A small static utility app that validates, formats, and minifies JSON directly in the browser.

## Features

- Paste raw JSON into the left pane
- Automatically validates and formats valid JSON in the right pane
- Shows parse errors for invalid JSON
- Warns when duplicate object keys are present and explains that only the last value is preserved
- Supports minifying JSON
- Copy formatted output to the clipboard
- Responsive layout for desktop and mobile

## Local usage

Because this is a static app, you can open `index.html` directly in a browser.

If you prefer a local server, you can use any static file server.

## Smoke test

If you have Node.js installed, you can run a lightweight smoke test with:

- `node script.smoke.js`

## GitHub Pages deployment

This repo is set up as a static site with no build step.

To publish with GitHub Pages:

1. Push the repository to GitHub.
2. In the repository settings, open **Pages**.
3. Set the source to the main branch and the **root** folder.
4. Save the settings.

GitHub Pages will then serve the app from the repository site URL.

## Files

- `index.html` — app structure
- `styles.css` — layout and styling
- `script.js` — validation and formatting behavior