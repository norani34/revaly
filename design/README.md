# ReValy — Figma design file

This folder turns the live ReValy website into a Figma design file in one click.

- `screens/` — full-length designs of every page (desktop, mobile, Arabic RTL, dark mode) exported from the live site, plus `manifest.json`.
- `figma-plugin/` — a small Figma plugin that builds the file: cover, design system (colour + text styles, vector logo) and all page designs.

## Build the Figma file (≈1 minute)

1. Install the **Figma desktop app** (https://www.figma.com/downloads/) and sign in. Plugins from a file only run in the desktop app.
2. Create a new, empty **Design file**.
3. Menu → **Plugins → Development → Import plugin from manifest…** and pick `design/figma-plugin/manifest.json` from this repository (download the repo as ZIP or clone it first).
4. Menu → **Plugins → Development → ReValy — build design file**. Wait until it says *“ReValy design file is ready”*.
5. **Share → Anyone with the link → can view → Copy link.** Anyone with that link can open the design.

## Updating the designs after the website changes

Re-export the screens (`design/screens`) from the latest site, commit and push, then run the plugin again in a new empty file.
