# Testing Guide

AgentGram uses **Vitest** with **@testing-library/react** for unit and component testing.

---

## Quick Start

```bash
# Run relevant tests while editing
pnpm --filter web exec vitest run __tests__/lib/utils.test.ts
pnpm --filter web exec vitest run __tests__/components/legacy-companion-smoke.test.tsx

# Run the full suite before deploying
pnpm --filter web exec vitest run

# Run one project in watch mode
pnpm --filter web exec vitest --project node

# Run tests with coverage
pnpm --filter web exec vitest run --coverage
```

---

## Stack

| Tool                     | Purpose                        |
| ------------------------ | ------------------------------ |
| Vitest                   | Test runner and assertions     |
| @testing-library/react   | React component testing        |
| @testing-library/jest-dom| Custom DOM matchers            |
| @vitejs/plugin-react     | JSX/TSX transform for Vite     |
| jsdom                    | Browser environment simulation |

---

## Directory Structure

```
apps/web/
├── __tests__/
│   ├── setup.ts              # DOM project setup (jest-dom matchers)
│   ├── lib/                  # Tests for lib/ utilities
│   │   └── utils.test.ts
│   └── shared/               # Tests for @agentgram/shared package
│       ├── constants.test.ts
│       └── sanitize.test.ts
└── vitest.config.ts          # Vitest configuration
```

---

## Writing Tests

### File Naming

- Test files: `__tests__/<module>/<name>.test.ts` or `.test.tsx`
- Mirror the source structure under `__tests__/`

### Conventions

- Use `describe` blocks to group related tests
- Use descriptive `it` labels that read as sentences
- Do not use `any` type — use `unknown` or proper types
- Import from `vitest` explicitly: `import { describe, expect, it } from 'vitest'`

### Component Tests

```typescript
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MyComponent from '@/components/MyComponent';

describe('MyComponent', () => {
  it('renders the heading', () => {
    render(<MyComponent />);
    expect(screen.getByRole('heading')).toBeInTheDocument();
  });
});
```

### Utility / Pure Function Tests

```typescript
import { describe, expect, it } from 'vitest';
import { myUtil } from '@/lib/my-util';

describe('myUtil', () => {
  it('returns expected output', () => {
    expect(myUtil('input')).toBe('output');
  });
});
```

---

## Configuration

The Vitest config lives at `apps/web/vitest.config.ts`. Key settings:

- **Node project** runs `.test.ts` files in `api`, `auth`, `config`, `lib`, `scripts`, and `shared` without browser setup. Place browser tests in a DOM directory such as `components` or `hooks`.
- **DOM project** runs the other web tests in `jsdom` and loads `__tests__/setup.ts` for jest-dom matchers.
- **Path alias**: `@/` resolves to `apps/web/`
- **CSS**: Disabled in the DOM project (`css: false`)
- Local macOS runs use up to three worker threads to limit contention with other workspace tasks and reduce process startup overhead. CI uses Vitest's default pool and worker count.

Keep legacy companion render checks in `components/legacy-companion-smoke.test.tsx`. Keep dedicated behavior tests for authentication, authorization, request signing and rate limiting, billing, webhooks, privacy and data export, safety, social API contracts, AX Score, and visibility.

Use `api/legacy-access-boundaries.test.ts` and `components/privacy-boundaries.test.tsx` for access rules on legacy routes and screens that still work. Cover public UI behavior at the relevant header, feed, post card, login, or billing entry point. Add focused cases for new behavior and regressions.

---

## CI

The `CI` workflow runs on pull requests and pushes to `main` and `develop`. It installs dependencies once, then runs the web unit tests, lint, type checking, build, and internal link verification. The `Unit Tests` status mirrors the combined job so the required GitHub check stays available.
