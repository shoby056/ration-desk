# AGENTS.md: rules for AI in this project

## 1. About the project
A web app for a welfare desk in Karachi. Volunteers register families, add stock and give monthly ration. A supervisor checks "review" cases, and a monthly report shows who was helped.

## 2. Tech and folders
- Next.js (App Router) with TypeScript. Tests with Vitest.
- `app/` holds pages only. `app/page.tsx` is the home page, and each feature gets its own page.
- `lib/ration-desk.ts` holds the business rules only. No React, no page code and no storage code there.
- `tests/` holds one test file per feature, named like `tests/01-families.test.ts`.
- `specs/` holds `spec.md`, `plan.md` and `tasks.md` for each feature, in a numbered folder.

## 3. Commands
- Install: `npm install`
- Run the app: `npm run dev`, then open http://localhost:3000
- Run tests: `npm test`
- Check the build: `npm run build`

## 4. How we work
- Read `AGENTS.md`, `CLIENT-BRIEF.md` and the feature's `spec.md`, `plan.md` and `tasks.md` before changing anything.
- Follow the feature loop: branch, spec, check spec, plan and tasks, failing tests, code, hand check, PR.
- Do one task from `tasks.md` at a time, then stop and tell the user how to check it.
- Write the spec, the plan and the tasks before any feature code. If they disagree with the code, fix the files first.
- Ask the user before installing a package, deleting a file or running a command the user may not understand.
- Never add a rule the client did not ask for. Put new rules in the spec first, then in the plan, then in the code.

## 5. Code rules
- Keep every function name, input and output in `lib/ration-desk.ts` exactly as given.
- Business rules and data only in `lib/`. Pages, forms and buttons only in `app/`.
- Keep each function small, with a clear name, and comment the rule number next to the check it implements (for example `// R8`).
- Every rule function returns a result object, `{ ok: true, ... }` or `{ ok: false, error }`. It never shows anything on the screen and never throws for a refused input.
- Each desk made by `createRationDesk` keeps its own data. Never use module-level variables to hold families, stock, rations or slips.
- Write errors in clear, simple words that a volunteer can act on.
- Save data in the browser with `localStorage` using `getData()` and `createRationDesk(saved)`. Read it inside `useEffect` in a `"use client"` page.
- Do not change `.github/`, `CLIENT-BRIEF.md`, `specs/_templates/` or `specs/_example-library-loans/`.

## 6. Testing rules
- Write the test before the code, run it, and see it fail for the right reason.
- Every acceptance criterion in the spec has at least one test named with its ID, like `"R8-a: ..."`.
- Test the limits too: exactly at the limit, just below and just above.
- Never delete a test, add `.skip` or `.only`, or change an expected answer to make a test pass. If a test is wrong, fix the spec first and say why.
- Every refusal test also checks that nothing changed: nothing saved, stock and slip numbers the same.
- Keep `tests/setup.test.ts`. Import from `@/lib/ration-desk`.
- Run `npm test` after every change. All tests must be green before a task is ticked.

## 7. Git rules
- Never commit or push straight to `main`. One branch per feature, for example `feature/01-families`.
- Commit in this order: spec, then plan and tasks, then tests, then code. Never code before its spec is committed.
- Commit after every task with a short message that names it, like `Task 2: register checks for name, CNIC and phone`.
- Open one pull request per feature, review "Files changed" yourself, then merge.
- Never rewrite history or force-push.

## 8. Safety and data
- Use made-up names, CNICs and phone numbers only. Never use a real person's details; this repository is public.
- Never show a full CNIC on any screen: use `maskCnic()` everywhere (R9).
- Never put secrets, passwords or `.env.local` in Git. Secrets stay in `.env.local` and in Vercel's environment variables.
- Never use a real credit card or a paid plan.
- Ask before deleting files, changing `package.json` or installing anything.

## 9. A task is done when
- The matching tests are green and no old test turned red.
- `npm test` and `npm run build` both pass.
- The task is ticked in `tasks.md`, and the spec, plan, tasks and code still agree.
- The change is committed on the feature branch with a clear message.

## 10. Function names (do not change)
The lead's tests use these. They are written in `lib/ration-desk.ts`.
- Keep every name, input and output in `lib/ration-desk.ts`. Build the insides only.
- `lib/ration-desk.ts` holds the rules only. No React, no localStorage, no database code in it.
- If a change card adds a new input, add it to `lib/ration-desk.ts` and to this list.

- `maskCnic(cnic)`
- `createRationDesk(saved?)`
- `registerFamily(input)`
- `getFamily(cnic)`
- `addStock(item, quantity)`
- `getStock()`
- `getLowStockItems()`
- `distribute(cnic, date, volunteerName)` — `volunteerName` is required, trimmed before validation and saving (V2–V4), stored on the successful `RationRecord`, and returned in the successful result as the same trimmed name (V5).
- `getMonthlyReport(month)`
- `getData()`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
