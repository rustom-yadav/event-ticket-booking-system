# Conventions

How to write and commit code. The task loop is in [AGENTS.md](../AGENTS.md). Product behavior stays in the assessment PDF.

## Layout

- `backend/` — Express API, TypeScript
- `frontend/` — React app, TypeScript, Tailwind
- `docs/` — working instructions
- `prompts/` — AI session history, stored as the tool exported it

## Code

- Application source is TypeScript.
- Persist data in MongoDB. The running app uses a real database.
- Keep each module focused on one responsibility.
- Name types and functions with the domain words of the current task.
- Comment only to explain a non-obvious reason.
- Reject invalid input with a clear error and leave stored data unchanged.
- Stay inside the current task. Further endpoints, screens, and abstractions belong to the task that asks for them.

## Lint

Prettier formats the workspace. ESLint checks `backend/` and `frontend/` from the root config. ESLint does not format.

- Run `pnpm lint` to check. Run `pnpm format` to write formatting.
- `eslint-config-prettier` is last in `eslint.config.mjs`. It turns off rules that fight Prettier.
- Do not add `eslint-plugin-prettier`.

## Tests

Backend behavior and frontend behavior are each committed red, then green, then refactor when a refactor is needed.

- The shell task in each milestone installs the test runner before the first behavior test. That install is a `chore` commit. The milestone file lists those commits.
- Write the failing behavior test after the runner can execute it. The test fails because the behavior is missing, not because the test command is missing.
- Then write the code that makes that test pass.
- Refactor only while tests stay green. Skip the refactor commit when the green code is already clear.
- One test asserts one behavior.

## Time

Tests must not depend on the machine timezone. A laptop and a GitHub runner can disagree, and Windows does not reliably honor `TZ`.

- Every instant is UTC. Write it as an ISO string ending in `Z`, or build it with `Date.UTC`. Do not use `new Date(year, month, day)` or a timestamp without `Z`. Those follow the machine timezone.
- Freeze the clock at one UTC instant, such as `2026-06-15T12:00:00.000Z`. Past and future are before and after that instant.
- A date-only value is a UTC day. The start is `YYYY-MM-DDT00:00:00.000Z`. The end is `YYYY-MM-DDT23:59:59.999Z`.
- Assert an instant by its ISO string, including a `<time dateTime>` attribute. Do not assert locale-formatted clock text.

## Commits

Commit only after the developer approves that change. After the task's last commit, wait for the next task, as in [AGENTS.md](../AGENTS.md).

A behavior task is separate commits, in this order. Scope is `backend` or `frontend`, matching where the code lives:

1. `test(backend):` or `test(frontend):` the failing test
2. `feat(backend):` or `feat(frontend):`, or `fix` with the same scope, for the code that turns it green
3. `refactor(backend):` or `refactor(frontend):` cleanup, only if needed

Leave those commits separate so the history shows red-green-refactor. Each one waits for its own approval.

The subject is imperative. Type is `test`, `feat`, `fix`, `refactor`, `docs`, or `chore`.

Add a scope only for application code: `backend` or `frontend`. A register handler is `feat(backend):`. A login screen is `feat(frontend):`. A docs or repo change has no scope: `docs: add commit rules`.

The body says why the change exists. When an AI wrote any of it, the body also says what the AI did.

A commit an AI touched ends with two empty lines and a co-author trailer:

```
feat(backend): add the register endpoint

AI drafted the route boilerplate. Validation was filled in against the failing test.


Co-authored-by: Cursor Grok <cursor-grok@users.noreply.github.com>
```

Use that trailer for work done in Cursor with Grok. When another AI tool wrote the change, name that tool in the same trailer format.

Keep secrets out of commits, including `.env` and credential files.

## AI history

Keep each AI session in `prompts/` exactly as the tool saved it. Redact credentials, personal information, and local file paths. Leave the rest of the transcript intact.

## Docs

Working docs stay instructions. Link the assessment PDF instead of copying requirements into markdown.
