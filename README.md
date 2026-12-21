# Eclipse SW360 Frontend
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/10706/badge)](https://www.bestpractices.dev/projects/10706)
[![Using Weblate](https://img.shields.io/badge/Using-Weblate-green?style=flat-square&logo=weblate&color=%231fa385)](https://hosted.weblate.org/projects/sw360-frontend/)

This is the main UI interface for SW360 project.

The current implementation is now in test stage and can be used in companion with SW360 20.0.0 beta release.

Please read our code [Code of Conduct](./CODE_OF_CONDUCT.md) before to help with the well being of the community.

For new contributors, please read the [contributing guideline](./CONTRIBUTING.md)

## Project BA BL configuration

Leave `SW360_TEST_PROJECT_BA_BL` unset for the default Playwright environment.
When BA BL is enabled, set it to an option already configured in the test
environment. Test helpers do not change administrator settings.

Deploy with the matching backend BA BL changes. Administrators can maintain
**Project BA BL Options** in **Configurations → Frontend Configurations**.
The list is stored in CouchDB using `ui.project.ba.bl`; adding options requires
no rebuild or restart. Project forms fetch the current list when opened instead
of relying on the general UI configuration cache.

An empty list disables BA BL. With options configured, new projects and
project-creating SBOM imports require a selection. Duplicates inherit the source
BA BL if it is still configured; otherwise select a current option.
The dropdown does not accept free text or select a default. Existing projects
may retain missing/retired values during unrelated edits, but new selections must
be configured values. The backend enforces the same rules for API callers.

**BA BL legacy Additional Data keys** configures exact keys reserved during
migration (`ui.project.ba.bl.legacy.keys`). Coordinate this with the backend
migration guide; do not infer keys or seed the options from unreviewed legacy data.
Use the dedicated BA BL filter after migration, not Additional Data filtering.

## Docker Deployment

For instructions on running SW360 Frontend with Docker or Podman, see
[README_DOCKER.md](README_DOCKER.md).


## SW360 Frontend — Playwright UI Tests

End-to-end UI tests for the SW360 Frontend, powered by [Playwright](https://playwright.dev/).
Tests live in [`tests/e2e/`](./e2e) and are organized by application module.

---

### Prerequisites

- **Node.js** and **pnpm** installed
- A running **SW360 Frontend** (default `http://localhost:3000`) and **backend API** (default `http://localhost:8080`).
  - In headless mode, the frontend dev server starts automatically if it is not already running.
  - For **UI mode** (`--ui`), start the dev server yourself first with `pnpm dev`.

---

### Setup

```bash
# 1. Install dependencies (if not already)
pnpm install

# 2. Install the Playwright browser (Chromium)
npx playwright install chromium

```

---

### Running tests

All commands use the `test:pw*` scripts defined in [`package.json`](../package.json),
which wrap `npx playwright test`.

#### Run everything (headless)

```bash
pnpm test:pw tests/e2e/ --project=chromium
```
For more detailed instructions on running SW360 Frontend testcases, see
[README](./tests/README.md).

---

### Translation
The project Eclipse SW360 supports internationalization. Found translation
missing? A bug? Or want to add your language? Checkout our Project at Weblate
[![Translation status](https://hosted.weblate.org/widget/sw360-frontend/sw360-frontend/open-graph.png)](https://hosted.weblate.org/engage/sw360-frontend/)
