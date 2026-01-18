# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

# design-decisions (React + TypeScript + Vite)

This repository is a small React + TypeScript app scaffolded with Vite. It includes basic ESLint configs and a feature folder (`src/features/registration`) used for demonstration purposes.

## Quick start (Windows / cmd.exe)

Follow these steps to run the project locally. All commands are shown for Windows `cmd.exe`.

Prerequisites:

- Node.js (recommended: 18.x or 20.x). Check your version with:

```
node --version
```

- npm (bundled with Node). You can also use yarn or pnpm if you prefer — adjust commands accordingly.

1. Install dependencies

```
cd C:\Users\donda\Desktop\design-decisions
npm install
```

2. Start development server (with Hot Module Replacement)

```
npm run dev
```

Open your browser to http://localhost:5173 (Vite's default) to view the app.

3. Build for production

```
npm run build
```

This runs TypeScript project references (`tsc -b`) and then Vite's production build.

4. Preview the production build locally

```
npm run preview
```

5. Lint the project

```
npm run lint
```

Notes about scripts (from `package.json`):

- `dev` — runs the Vite dev server.
- `build` — performs TypeScript build and Vite production build.
- `preview` — serves the production build locally for a quick check.
- `lint` — runs ESLint across the project.

## Project structure (key files)

- `src/main.tsx` — app entry.
- `src/App.tsx` — top-level app component and routes.
- `src/features/registration/RegistrationPage.tsx` — example feature page for the registration flow.
- `src/features/registration/fakeApi.ts` — three API fetch functions (countries, genders, mobile country codes).
- `src/features/registration/pages/` — example sub-pages (Landing, Pattern demo).

These files demonstrate how routing and components are organized in the application.

## API patterns: Cohesion & Coupling diagrams

The registration feature demonstrates three different patterns for fetching data from three separate APIs (`fetchCountries`, `fetchGenders`, `fetchMobileCountryCodes`). Each pattern has different coupling characteristics:

### Pattern 1: Sequential requests + Global page loading

**High coupling** — Frontend is tightly coupled to all three APIs in sequence. Each API call depends on the previous one completing.

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend (UI)                        │
│                    [BLOCKED / LOADING]                       │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           │ Sequential dependency chain
                           │
                  ┌────────▼────────┐
                  │  API: Countries │  (2s delay)
                  └────────┬────────┘
                           │
                           │ waits for completion
                           │
                  ┌────────▼────────┐
                  │  API: Genders   │  (2s delay)
                  └────────┬────────┘
                           │
                           │ waits for completion
                           │
                  ┌────────▼────────┐
                  │  API: Codes     │  (2s delay)
                  └────────┬────────┘
                           │
                           ▼
                   [UI finally renders]
                   Total time: ~6 seconds
```

**Coupling:** Extremely high — UI and each API are interdependent in a chain.  
**Cohesion:** Low — APIs are unrelated but artificially serialized.

---

### Pattern 2: Parallel requests (Promise.all) + Global page loading

**Medium-high coupling** — Frontend is coupled to all three APIs but fetches them in parallel. UI still waits for all to complete.

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend (UI)                        │
│                    [BLOCKED / LOADING]                       │
└──────────────┬──────────────┬──────────────┬────────────────┘
               │              │              │
               │ Parallel     │ Parallel     │ Parallel
               │              │              │
      ┌────────▼────────┐ ┌──▼──────────┐ ┌─▼─────────────┐
      │  API: Countries │ │ API: Genders│ │  API: Codes   │
      │   (2s delay)    │ │  (2s delay) │ │  (2s delay)   │
      └────────┬────────┘ └──┬──────────┘ └─┬─────────────┘
               │              │              │
               └──────────────┴──────────────┘
                              │
                              ▼
                      [UI finally renders]
                      Total time: ~2 seconds
```

**Coupling:** Medium-high — UI still waits for all APIs, but they run independently.  
**Cohesion:** Medium — APIs are independent but UI treats them as a single unit.

---

### Pattern 3: Parallel requests + Local loading per dropdown

**Low coupling** — Frontend renders immediately. Each dropdown is independently coupled to its own API.

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (UI) [RENDERS IMMEDIATELY]       │
│                                                              │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐    │
│  │  Country ▼  │    │  Gender  ▼  │    │  Code    ▼  │    │
│  │  [loading…] │    │  [loading…] │    │  [loading…] │    │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘    │
└─────────┼──────────────────┼──────────────────┼────────────┘
          │                  │                  │
          │ Independent      │ Independent      │ Independent
          │                  │                  │
   ┌──────▼──────┐    ┌──────▼──────┐    ┌─────▼───────┐
   │API: Countries│    │ API: Genders│    │  API: Codes │
   │  (2s delay) │    │  (2s delay) │    │  (2s delay) │
   └──────┬──────┘    └──────┬──────┘    └─────┬───────┘
          │                  │                  │
          └──────────────────┴──────────────────┘
                             │
                Each dropdown updates independently
                UI render time: ~0-50ms (instant!)
                APIs complete: ~2s (in background)
```

**Coupling:** Low — Each dropdown is loosely coupled to its own API; no interdependencies.  
**Cohesion:** High — Each component manages its own loading state independently.

---

### Summary comparison

| Pattern                     | Coupling Level  | Time to Interactive | Time to Fully Ready | User Experience                               |
| --------------------------- | --------------- | ------------------- | ------------------- | --------------------------------------------- |
| Pattern 1 (Sequential)      | **Very High**   | ~6s                 | ~6s                 | Poor — long wait, no feedback                 |
| Pattern 2 (Parallel Global) | **Medium-High** | ~2s                 | ~2s                 | Better — faster, but still blocking           |
| Pattern 3 (Parallel Local)  | **Low**         | ~0-50ms             | ~2s                 | Best — instant UI render, progressive loading |

These patterns are demonstrated in `src/features/registration/RegistrationPage.tsx` with live timing metrics.

## Troubleshooting / common issues

- If `npm install` fails, delete `node_modules` and `package-lock.json` and run `npm install` again:

```
rd /s /q node_modules
del package-lock.json
npm install
```

- If the dev server uses a different port (5173 is default), Vite will print the actual URL in the terminal.
- If TypeScript errors block `npm run build`, open your editor to inspect the error(s) or run `npx tsc -b` locally to see detailed messages.
- If ESLint shows many errors, you can run a subset of files or fix errors incrementally, or adjust the ESLint configuration as needed.

## Helpful tips

- Use an editor with TypeScript support (VS Code recommended). It will provide inline type errors and code navigation.
- To test small changes quickly, run `npm run dev` and edit files — HMR will update the page without a full reload in many cases.
- Explore `src/features/registration` to see component structure, a fake API (`fakeApi.ts`) and a `Spinner.tsx` helper used in the demo.

## More advanced checks (optional)

- Run the TypeScript project build alone:

```
npx tsc -b
```

- Run ESLint with autofix (if configured to allow fixes):

```
npx eslint --fix .
```

---

Below is the original template README content with additional ESLint examples (kept for reference).

## Original template notes

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

### React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

### Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules. Example snippets below show how to opt into type-checked ESLint configs and React-specific lint plugins.

```js
// Example: enable type-checked ESLint rules (snippet for reference)
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
]);
```
