<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


# Project Architecture Guide

This file is the default instruction set for humans and AI agents working in this
repository, and it doubles as a template for new projects that use the same
architecture.

The goal is simple: every feature should have one predictable home for its types,
validation, server logic, API route, data hooks, UI, and shared pieces. Follow the
existing pattern instead of inventing a new one.

> Use generic names such as `feature`, `resource`, `record`, or `item` when
> describing the pattern. Do not copy domain-specific names from an existing
> product into a new project.

---

## 1. Stack and libraries

| Concern | Standard |
| --- | --- |
| Framework | Next.js App Router |
| Language | TypeScript, strict mode |
| UI | React, Tailwind CSS, shadcn/ui, Radix UI, `lucide-react` |
| Server state | TanStack Query v5 |
| Validation | Zod |
| Database (optional) | Prisma |
| Authentication (when needed) | `jose`, `bcryptjs` |
| Dates | `date-fns` |
| Charts | `recharts` |
| Drag and drop | `@dnd-kit/core` |
| Realtime (when needed) | `socket.io` |
| Exports and reports (when needed) | `exceljs`, `jspdf`, `jspdf-autotable`, `html2canvas-pro` |
| Styling helpers | `clsx`, `tailwind-merge`, `class-variance-authority` |
| Package manager | pnpm |

Prisma is optional. If a project has no database, skip the Prisma steps and keep
data access inside `lib/<feature>.ts` using the project's API or SDK instead.

---

## 2. Non-negotiable rules

1. A feature is a vertical slice: types, validation, server logic, API, hooks, and
   view all use the same feature name.
2. `app/` contains routing and API entry points only. Pages stay thin.
3. `view/` composes feature UI. It may use hooks, but it does not fetch directly
   and never touches the database.
4. `hooks/` owns all client-side server state through TanStack Query.
5. `app/api/` validates the request, checks authorization, and delegates to `lib/`.
6. `lib/` owns server-side business logic and integrations.
7. `validations/` is the single source of truth for request payload shapes.
8. `types/` holds shared contracts. Do not duplicate a type that can be inferred
   from a Zod schema.
9. `utils/` contains pure helpers only. No React, Next.js, Prisma, or environment
   access.
10. `components/` contains reusable UI. Feature-specific UI stays in `view/`.
11. `contexts/` is for shared client state. Do not use it as a cache for server
    data that belongs in TanStack Query.
12. `providers/` contains app-wide wrappers only.
13. Never import server-only code into a client component.
14. New code must use `validations/` (plural), `view/<area>/<feature>/index.tsx`,
    and the hook folder format defined below.

---

## 3. The ten folders

`src/` has exactly ten top-level folders:

| # | Folder | Responsibility |
| --- | --- | --- |
| 1 | `app/` | Routes, layouts, route groups, and API route handlers |
| 2 | `components/` | Reusable presentational UI and layout components |
| 3 | `contexts/` | Shared React state and context providers |
| 4 | `hooks/` | TanStack Query queries and mutations, grouped by feature |
| 5 | `lib/` | Server-side business logic, integrations, auth, Prisma, fetch helper |
| 6 | `providers/` | App-wide providers mounted in the root layout |
| 7 | `types/` | Shared TypeScript types, DTOs, and API contracts |
| 8 | `utils/` | Pure framework-free helper functions |
| 9 | `validations/` | Zod schemas for requests and forms |
| 10 | `view/` | Feature-level UI composition |

### Dependency direction

```text
app (routing)
  └─> view (UI composition)
        ├─> components (presentational UI)
        ├─> contexts (shared client state)
        ├─> hooks (client data)
        │     └─> lib/fetch-json ──HTTP──> app/api
        │                                      └─> validations
        │                                      └─> lib (server logic)
        │                                            └─> prisma (optional)
        └─> utils

types, validations, and utils are shared leaves.
providers wrap the application; they do not contain feature logic.
```

Do not import upward. For example, `lib/` must not import from `view/`, and
`utils/` must not import from `hooks/`.

---

## 4. Folder-by-folder rules

### 4.1 `app/`

Use `app/` for routing concerns only:

- `page.tsx` — a thin route entry that renders a view.
- `layout.tsx` — shells, route-group layouts, auth guards, and provider mounting.
- `route.ts` — API handlers for `GET`, `POST`, `PATCH`, `PUT`, and `DELETE`.
- `loading.tsx`, `error.tsx`, `not-found.tsx` — route-level states when useful.

Route pages should look like this:

```tsx
import { ResourcesView } from "@/view/dashboard/resources";

export default function ResourcesPage() {
  return <ResourcesView />;
}
```

API route handlers should follow this order:

1. Read the request.
2. Check the session or authorization.
3. Parse the body safely.
4. Validate with a Zod schema from `validations/`.
5. Call a function in `lib/`.
6. Return a typed JSON response.

Do not put business rules, database queries, or large UI blocks in `app/`.

### 4.2 `components/`

Use this folder for UI that is reused across features:

- `components/ui/` — shadcn/ui primitives and low-level controls.
- `components/layout/` — navigation, shells, guards, and page chrome.
- `components/<name>.tsx` — shared feature components such as dialogs, pickers,
  cards, and empty states.

Rules:

- File names use `kebab-case.tsx`; exports use `PascalCase`.
- Prefer props and callbacks. Reusable components should not own data fetching.
- If a component is only used by one feature, keep it inside that feature's
  `view/` folder.
- Add `"use client"` only when the component uses state, effects, browser APIs, or
  client hooks.
- Do not hand-edit generated `ui/` primitives unless the change is intentional and
  belongs to the design system.

### 4.3 `contexts/`

Use `contexts/` for client state that must be shared across distant components:

- session or auth state
- selected item, theme preference, sidebar state
- multi-step flows that span views

Each context file should export a typed provider and a consumer hook:

```tsx
"use client";

import * as React from "react";

type ResourceContextValue = {
  selectedId: string | null;
  select: (id: string | null) => void;
};

const ResourceContext = React.createContext<ResourceContextValue | null>(null);

export function ResourceProvider({ children }: { children: React.ReactNode }) {
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const value = React.useMemo(
    () => ({ selectedId, select: setSelectedId }),
    [selectedId],
  );

  return (
    <ResourceContext.Provider value={value}>
      {children}
    </ResourceContext.Provider>
  );
}

export function useResourceContext() {
  const context = React.useContext(ResourceContext);
  if (!context) {
    throw new Error("useResourceContext must be used within ResourceProvider.");
  }
  return context;
}
```

Do not store a duplicate copy of server data in context. Use TanStack Query for
that.

### 4.4 `hooks/`

Use one folder per feature, split into `queries/` and `mutations/`:

```text
src/hooks/<feature>/
├── queries/
│   ├── use<Feature>s.ts
│   └── use<Feature>.ts
└── mutations/
    ├── useCreate<Feature>.ts
    ├── useUpdate<Feature>.ts
    └── useDelete<Feature>.ts
```

Rules:

- One hook per file. The file name must match the exported hook name.
- Query hooks use `useQuery`, `useInfiniteQuery`, or `useSuspenseQuery`.
- Mutation hooks use `useMutation`.
- All requests go through `fetchJson` from `@/lib/fetch-json`.
- Query keys start with the feature name:
  - `["resources"]`
  - `["resources", id]`
  - `["resources", filters]`
- Mutations invalidate every affected key in `onSuccess`.
- Do not add JSX, local form state, or presentation logic to hooks.
- Do not fetch with `useEffect`. TanStack Query owns fetching and caching.

### 4.5 `lib/`

Use `lib/` for server-side and integration code:

- `lib/prisma.ts` — Prisma singleton and database client.
- `lib/auth.ts`, `lib/auth-session.ts` — session and authorization helpers.
- `lib/fetch-json.ts` — shared client-safe fetch wrapper.
- `lib/<feature>.ts` — feature services, queries, mappings, and business rules.
- `lib/<feature>-excel.ts`, `lib/<feature>-pdf.ts` — export builders.

Rules:

- Add `import "server-only";` to modules that must never run in the browser
  (`prisma`, auth, secrets, filesystem, server SDKs).
- `fetch-json.ts` is client-safe; `prisma.ts` and auth modules are server-only.
- Return plain DTOs from server functions. Do not leak generated database models
  into the client.
- Keep pure formatting and math out of `lib/`; put those in `utils/`.
- If Prisma is not part of the project, keep the same function signatures but call
  the external API or SDK from `lib/<feature>.ts`.

### 4.6 `providers/`

Use `providers/` for providers that wrap the entire application:

- `QueryProvider.tsx` — TanStack Query client and defaults.
- `ThemeProvider.tsx` — theme management.
- Future global providers such as toast, analytics, or feature flags.

Rules:

- Add `"use client"` at the top.
- Mount providers in `app/layout.tsx`.
- Providers should not contain feature business logic.
- Keep query defaults in `QueryProvider`, not scattered across hooks.

### 4.7 `types/`

Use `types/` for shared TypeScript contracts:

- `types/api.ts` — cross-feature API envelopes and shared DTOs.
- `types/<feature>.ts` — feature-specific types.
- `types/<domain>.ts` — shared domain models when they do not belong to one feature.

Rules:

- No runtime code.
- Prefer `z.infer<typeof schema>` for request and form types.
- Keep one canonical type per concept. Do not create a second type with the same
  shape under a different name.
- Export types that cross a folder boundary; keep purely local types beside their
  hook or component.

### 4.8 `utils/`

Use `utils/` for pure, reusable functions:

- formatting and parsing
- sorting and grouping
- calculations
- color and label helpers
- small deterministic transformations

Rules:

- No React, Next.js, Prisma, `server-only`, or environment access.
- Prefer pure functions with explicit inputs and outputs.
- `src/lib/utils.ts` is the shadcn `cn` helper. Feature-specific helpers belong in
  `src/utils/`, not in `lib/utils.ts`.

### 4.9 `validations/`

Use `validations/` for Zod schemas:

- one file per feature, named after the feature
- create, update, query, and action schemas in the same file when related
- inferred input types exported beside the schema

Rules:

- Always validate request bodies at the API boundary with `safeParse`.
- Use explicit messages on required fields.
- Return the first issue message, or a structured issue list if the client needs
  field-level errors.
- Do not import Prisma or business logic into a validation file.
- Do not duplicate a schema as a hand-written type. Derive it with `z.infer`.

### 4.10 `view/`

Use `view/` for feature-level UI composition:

```text
src/view/<area>/<feature>/
├── index.tsx
├── <subcomponent>.tsx
└── ...
```

- `view/dashboard/<feature>/index.tsx` exports `<Feature>View`.
- `view/auth/<feature>/index.tsx` exports `<Feature>View`.
- Shared helpers for an area live in `view/<area>/common.tsx`.
- Add `"use client"` when the view uses hooks, state, effects, or browser APIs.
- Keep feature-specific dialogs, cards, and sections in the same folder.
- Move a component to `components/` only when another feature needs it.
- The view orchestrates data and UI. It must not call `fetch` directly or import
  Prisma.

---

## 5. Data flow

A typical read follows this path:

```text
app/<route>/page.tsx
  -> view/<area>/<feature>/index.tsx
    -> hooks/<feature>/queries/use<Feature>s.ts
      -> lib/fetch-json.ts
        -> GET /api/<feature>
          -> app/api/<feature>/route.ts
            -> validations/<feature>.ts
            -> lib/<feature>.ts
              -> prisma (optional)
```

A typical write follows this path:

```text
form or action in view/
  -> hooks/<feature>/mutations/useCreate<Feature>.ts
    -> POST /api/<feature>
      -> app/api/<feature>/route.ts
        -> validations/<feature>.ts
        -> lib/<feature>.ts
          -> prisma (optional)
  -> onSuccess invalidates affected query keys
  -> TanStack Query refetches the view
```

Keep the direction consistent. Do not skip layers because it is faster in the
moment; skipping layers is how features become hard to move or test.

---

## 6. New feature playbook

Use this checklist for every new feature. Replace `<feature>` with a singular
lowercase name and `<Feature>` with its PascalCase form.

### Step 1 — Name the feature

Pick one name and use it everywhere:

- route segment: `/api/<feature>`, `/<feature>`
- hook folder: `hooks/<feature>/`
- schema file: `validations/<feature>.ts`
- type file: `types/<feature>.ts`
- service file: `lib/<feature>.ts`
- view folder: `view/<area>/<feature>/`

### Step 2 — Define the contract

Add shared types in `types/<feature>.ts`. Include only what crosses a boundary:
API responses, DTOs, form payloads, and view models.

### Step 3 — Define validation

Add Zod schemas in `validations/<feature>.ts`:

- `create<Feature>Schema`
- `update<Feature>Schema`
- query or action schemas when needed

Export input types with `z.infer`.

### Step 4 — Add the data model (optional)

If the project uses Prisma:

1. Add or update the model in `prisma/schema.prisma`.
2. Create a migration.
3. Update the seed if the feature needs baseline data.
4. Regenerate the client.

If the project has no database, skip this step.

### Step 5 — Add server logic

Create `lib/<feature>.ts`. Put authorization-aware reads, writes, transactions,
mapping, and business rules here. Mark the file server-only when appropriate.

### Step 6 — Add API routes

Create:

```text
src/app/api/<feature>/route.ts
src/app/api/<feature>/[id]/route.ts
```

Follow the handler order in section 4.1. Validate every body. Return
`{ error: "..." }` for failures.

### Step 7 — Add query hooks

Create `hooks/<feature>/queries/use<Feature>s.ts` for the collection and
`use<Feature>.ts` for a single record when needed.

### Step 8 — Add mutation hooks

Create `hooks/<feature>/mutations/useCreate<Feature>.ts`,
`useUpdate<Feature>.ts`, and `useDelete<Feature>.ts` as needed. Invalidate the
collection and detail query keys on success.

### Step 9 — Build the view

Create `view/<area>/<feature>/index.tsx` and export `<Feature>View`. Compose the
loading, error, empty, and success states. Keep feature-local components in the
same folder.

### Step 10 — Add the route page

Create `app/<group>/<feature>/page.tsx` and render the view. The page should stay
under ten lines.

### Step 11 — Add shared pieces only when justified

- Reused by two or more features: move the component to `components/`.
- Shared client state across distant components: add a context.
- App-wide wrapper: add a provider.
- Pure helper: add it to `utils/`.

### Step 12 — Verify

- `pnpm lint` passes.
- `npx tsc --noEmit` passes.
- The feature works on a fresh load and after a mutation.
- Loading, error, and empty states are handled.
- Unauthorized requests return `401`, forbidden requests return `403`.
- No server-only module is imported by a client component.
- Query invalidation refreshes every affected list and detail view.

### File checklist

```text
src/types/<feature>.ts
src/validations/<feature>.ts
prisma/schema.prisma                         # optional
src/lib/<feature>.ts
src/app/api/<feature>/route.ts
src/app/api/<feature>/[id]/route.ts          # when detail routes exist
src/hooks/<feature>/queries/use<Feature>s.ts
src/hooks/<feature>/queries/use<Feature>.ts  # when detail queries exist
src/hooks/<feature>/mutations/useCreate<Feature>.ts
src/hooks/<feature>/mutations/useUpdate<Feature>.ts
src/hooks/<feature>/mutations/useDelete<Feature>.ts
src/view/<area>/<feature>/index.tsx
src/app/<group>/<feature>/page.tsx
src/components/<shared-component>.tsx        # only when reused
```

---

## 7. Reference skeletons

The examples below use `resource` as a generic feature name. Rename every symbol
and path to match the real feature.

### 7.1 Validation schema

```ts
import { z } from "zod";

export const createResourceSchema = z.object({
  name: z.string().trim().min(1, "name is required."),
  description: z.string().trim().optional(),
});

export const updateResourceSchema = createResourceSchema.partial();

export type CreateResourceInput = z.infer<typeof createResourceSchema>;
export type UpdateResourceInput = z.infer<typeof updateResourceSchema>;
```

### 7.2 Shared type

```ts
export type Resource = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
};
```

### 7.3 Server service

```ts
import "server-only";

import { prisma } from "@/lib/prisma";
import type { CreateResourceInput } from "@/validations/resource";

export async function listResources() {
  return prisma.resource.findMany({
    orderBy: { createdAt: "desc" },
  });
}

export async function createResource(input: CreateResourceInput) {
  return prisma.resource.create({ data: input });
}
```

If the project does not use Prisma, replace the Prisma calls with the project's
data source. Keep the function signatures and return DTOs the same.

### 7.4 API route

```ts
import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { createResource, listResources } from "@/lib/resource";
import { createResourceSchema } from "@/validations/resource";

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    return NextResponse.json(await listResources());
  } catch {
    return NextResponse.json(
      { error: "Unable to load resources." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentUser(request);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = createResourceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
        { status: 400 },
      );
    }

    return NextResponse.json(await createResource(parsed.data), { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create resource." },
      { status: 500 },
    );
  }
}
```

### 7.5 Query hook

```ts
import { useQuery } from "@tanstack/react-query";

import { fetchJson } from "@/lib/fetch-json";
import type { Resource } from "@/types/resource";

export function useResources() {
  return useQuery({
    queryKey: ["resources"],
    queryFn: () => fetchJson<Resource[]>("/api/resources"),
  });
}
```

### 7.6 Mutation hook

```ts
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { fetchJson } from "@/lib/fetch-json";
import type { Resource } from "@/types/resource";
import type { CreateResourceInput } from "@/validations/resource";

export function useCreateResource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateResourceInput) =>
      fetchJson<Resource>("/api/resources", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources"] });
    },
  });
}
```

### 7.7 View

```tsx
"use client";

import { useResources } from "@/hooks/resources/queries/useResources";

export function ResourcesView() {
  const { data, isError, isLoading } = useResources();

  if (isLoading) return <p>Loading resources...</p>;
  if (isError) return <p>Unable to load resources.</p>;

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Resources</h1>
      <ul className="space-y-2">
        {data?.map((resource) => (
          <li key={resource.id}>{resource.name}</li>
        ))}
      </ul>
    </section>
  );
}
```

### 7.8 Page

```tsx
import { ResourcesView } from "@/view/dashboard/resources";

export default function ResourcesPage() {
  return <ResourcesView />;
}
```

### 7.9 Provider

```tsx
"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type PropsWithChildren } from "react";

export function QueryProvider({ children }: PropsWithChildren) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
```

---

## 8. Library conventions

### TanStack Query

- Use `useQuery` for reads, `useInfiniteQuery` for paginated reads, and
  `useMutation` for writes.
- Put the feature name first in every query key.
- Include filters and identifiers in the key, for example
  `["resources", { status, search }]`.
- Keep the `QueryClient` in `providers/QueryProvider.tsx`.
- Set `staleTime` globally and override it only when a feature needs different
  freshness.
- Use `refetchInterval` only for data that is genuinely live. Avoid aggressive
  polling by default.
- Use optimistic updates only when rollback behavior is defined. Otherwise
  invalidate and refetch.
- Never call a hook conditionally. Split components or hooks instead.

### Zod

- Define schemas in `validations/`, not in route handlers or components.
- Use `safeParse` at trust boundaries. Do not trust `request.json()`.
- Return a clear message:
  `parsed.error.issues[0]?.message ?? "Invalid payload."`
- Use `z.infer` for input types.
- Prefer `.trim()`, positive-number checks, enums, and explicit messages.
- Do not use `any` to bypass a schema mismatch.

### Prisma (optional)

- Use a singleton in `lib/prisma.ts` with global caching in development.
- Import the generated client; never edit generated files by hand.
- Add `import "server-only";` so the client cannot reach the browser bundle.
- Use migrations for schema changes and seeds for baseline data.
- Use transactions for multi-step writes.
- Map database records to plain DTOs before returning them from `lib/`.
- Never import Prisma or generated types into a client component.
- If Prisma is not used, keep the same data-access boundaries in
  `lib/<feature>.ts`.

### Next.js and React

- Server components are the default. Add `"use client"` only at the boundary that
  needs state, effects, browser APIs, or client hooks.
- Keep `app/` pages thin. Render a view and let the view own composition.
- Use route groups such as `(auth)` and `(dashboard)` to separate layouts.
- Use the `@/` import alias. Avoid long relative paths across top-level folders.
- Use `next/navigation` for routing and `next/headers` for server-side cookies.
- Keep metadata and layout concerns in `app/`.

### UI and styling

- Tailwind CSS is the default styling system.
- Use `cn()` from `@/lib/utils` to combine classes.
- Use shadcn/ui and Radix primitives for accessible controls.
- Use `class-variance-authority` for component variants.
- Use `lucide-react` for icons.
- Use `next-themes` for theme switching.
- Prefer semantic tokens and shared variants over repeated raw color values.
- Inline styles are acceptable only for dynamic values that cannot be expressed
  as classes.

### Authentication and authorization

- Verify sessions on the server in route handlers and protected layouts.
- Use `jose` and `bcryptjs` only on the server.
- Never trust a role or user ID sent by the client.
- Keep tokens in HTTP-only cookies.
- Expose only the user fields the client needs.
- Client auth state belongs in a context; server authorization belongs in
  `lib/auth.ts` and route handlers.

### Other libraries

Add supporting libraries only when a feature needs them:

- `date-fns` for date math and formatting.
- `recharts` for charts.
- `@dnd-kit/core` for drag and drop.
- `socket.io` for realtime updates.
- `exceljs`, `jspdf`, and `html2canvas-pro` for exports and printable reports.

Keep adapters for these libraries in `lib/` or `utils/`, not inside components.

---

## 9. Naming and imports

### Folder and file names

| Item | Convention | Example |
| --- | --- | --- |
| Feature folders | `kebab-case` | `audit-logs/` |
| Route files | fixed Next.js names | `page.tsx`, `layout.tsx`, `route.ts` |
| Components | `kebab-case.tsx`, `PascalCase` export | `resource-picker.tsx` |
| Contexts | `PascalCase.tsx` | `AuthContext.tsx` |
| Providers | `PascalCase.tsx` | `QueryProvider.tsx` |
| Hooks | `use<Thing>.ts` | `useCreateResource.ts` |
| Views | `index.tsx`, `<Feature>View` export | `ResourcesView` |
| Types | `kebab-case.ts` | `resource.ts` |
| Validations | `kebab-case.ts` | `resource.ts` |
| Utilities | `kebab-case.ts` | `format-resource.ts` |

### Import rules

- Use the `@/` alias for cross-folder imports.
- Group imports in this order: external packages, internal modules, type-only
  imports.
- Prefer `import type` for types.
- Import from the exact file. Do not add barrel files except a view's
  `index.tsx` entry point.
- Do not reformat unrelated code while making a focused change.
- Match the existing style of the file you are editing.

### Constants

- Use `UPPER_SNAKE_CASE` for module-level constants.
- Keep shared constants near the feature that owns them.
- Put cross-feature constants in `types/` only when they are part of the contract.

---

## 10. API response conventions

Use a consistent shape:

```ts
// Success
return NextResponse.json(data);

// Created
return NextResponse.json(data, { status: 201 });

// No content
return new NextResponse(null, { status: 204 });

// Error
return NextResponse.json({ error: "Human-readable message." }, { status: 400 });
```

Status codes:

| Code | Use |
| --- | --- |
| `200` | Successful read or update |
| `201` | Resource created |
| `204` | Successful delete with no body |
| `400` | Invalid payload or query |
| `401` | Missing or invalid session |
| `403` | Authenticated but not allowed |
| `404` | Record not found |
| `409` | Conflict such as duplicate or invalid state transition |
| `500` | Unexpected server failure |

`fetchJson` reads `body.error` and throws an `Error` with that message. Views
should show a friendly error state rather than exposing raw exceptions.

---

## 11. Do and do not

| Do | Do not |
| --- | --- |
| Keep pages thin and render a view | Put large JSX or business logic in `page.tsx` |
| Fetch through TanStack Query hooks | Call `fetch` directly in a view or component |
| Validate every request with Zod | Trust the request body or query string |
| Use `lib/` for server logic | Import Prisma into a client component |
| Invalidate affected query keys after a mutation | Manually keep unrelated caches in sync |
| Derive types from schemas | Duplicate a schema as a hand-written type |
| Keep `utils/` pure | Put React, Prisma, or environment access in `utils/` |
| Add `"use client"` only where needed | Mark every file as a client component |
| Use `@/` imports | Use deep `../../..` paths across folders |
| Put shared UI in `components/` | Put one-feature UI in `components/` |
| Use context for shared client state | Use context as a server-data cache |
| Return DTOs from the server | Leak generated database models to the client |
| Handle loading, error, and empty states | Assume data is always present |

---

## 12. Definition of done

A feature is complete when:

- [ ] It follows the ten-folder structure and the feature playbook.
- [ ] Types and Zod schemas are defined and reused.
- [ ] API routes validate input and enforce authorization.
- [ ] Server logic lives in `lib/`, not in route handlers or views.
- [ ] Query and mutation hooks use TanStack Query and `fetchJson`.
- [ ] Mutations invalidate every affected query key.
- [ ] The view handles loading, error, and empty states.
- [ ] The page is a thin route entry.
- [ ] No server-only module reaches the client bundle.
- [ ] `pnpm lint` passes.
- [ ] `npx tsc --noEmit` passes.
- [ ] `pnpm build` passes when the project is ready to ship.
- [ ] New environment variables are documented and never committed.
- [ ] Existing tests pass, and new tests are added when the project has a test
      runner.

---

## 13. Example feature tree

```text
src/
├── app/
│   ├── (dashboard)/
│   │   └── resources/
│   │       └── page.tsx
│   └── api/
│       └── resources/
│           ├── route.ts
│           └── [id]/
│               └── route.ts
├── components/
│   ├── layout/
│   ├── ui/
│   └── resource-picker.tsx
├── contexts/
│   └── ResourceContext.tsx
├── hooks/
│   └── resources/
│       ├── queries/
│       │   ├── useResource.ts
│       │   └── useResources.ts
│       └── mutations/
│           ├── useCreateResource.ts
│           ├── useUpdateResource.ts
│           └── useDeleteResource.ts
├── lib/
│   ├── auth.ts
│   ├── fetch-json.ts
│   ├── prisma.ts
│   └── resource.ts
├── providers/
│   ├── QueryProvider.tsx
│   └── ThemeProvider.tsx
├── types/
│   ├── api.ts
│   └── resource.ts
├── utils/
│   └── format-resource.ts
├── validations/
│   └── resource.ts
└── view/
    └── dashboard/
        └── resources/
            ├── index.tsx
            └── resource-dialog.tsx
```

Root-level support files:

```text
prisma/          # schema, migrations, and seeds (optional)
public/          # static assets
generated/       # generated clients; never edit by hand
.env             # local secrets; never commit
package.json
tsconfig.json
eslint.config.mjs
next.config.ts
```

When in doubt, copy the closest existing feature and rename every layer
consistently. Consistency is more valuable than a new pattern.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
