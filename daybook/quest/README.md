# Bloom

A training journal for the Red Hill plan: one lily a week. No build step; open it from any static server.

- `core.js` the plan and all the rules, with no page access. Tests: `node --test tests/bloom.test.cjs` from the repo root.
- `flower.js` the 3D lily (three.js r128, in `vendor/`).
- `app.js`, `style.css`, `index.html` the screens.
- `sw.js` offline copy. Bump `CACHE` when `vendor/`, `fonts/` or `icons/` change.

Sessions and pages live in localStorage (`daybook-quest-v1`), photos in IndexedDB (`bloom`), on the device only.
On localhost, `?day=2027-01-10` shows the app on another day.
