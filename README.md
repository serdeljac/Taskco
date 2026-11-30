# Taskco

A multi-user task manager for people who share projects. Each project has one Lead, who plans the work, and Associates, who update it. Tasks have subtasks, due dates, priorities, notes and an assignee, and the Lead drags them into order. Beside the projects, each person has private daily routines with streaks. I built it to learn backend engineering: I made the engineering decisions and logged the reasoning. Claude Code supplied the code. I typed, tested and committed it, except for most of the HTTP layer, the login code and parts of the front end, which it wrote directly ([details](#how-ai-was-used)).

**Status:** in progress, deployment next. Every flow with an API endpoint has a screen. Not built yet: login rate limits, changing or resetting a password, email verification, CSV export and changing your timezone. [docs/open-items.md](docs/open-items.md) tracks every known gap.

## Stack

| Part | Built with |
|---|---|
| Front end | React 19, TypeScript, React Router 8 (data mode), dnd-kit, Sass modules, Vite |
| API | Node.js, Express 5, TypeScript, Zod, `pg` with raw SQL |
| Database | PostgreSQL 18 in Docker Compose: 9 tables, 23 migrations |
| Tests | Vitest, Supertest, React Testing Library: 671 tests |

The API has 44 endpoints.

## Technical decisions

Every decision, with the alternatives it beat and what it costs, is in [docs/design-decisions.md](docs/design-decisions.md). Five worth opening:

1. **The database enforces the rules it can express.** A partial unique index allows [one Lead per project](migrations/006_limit_one_lead_per_project.sql). A task stores a membership id, and a [composite foreign key](migrations/015_add_task_assignee.sql) refuses an assignee from another project. What a constraint cannot say, such as "still a member", lives in one shared function. The reasoning is under [Assignee](docs/design-decisions.md#assignee), and the tests check that bad rows are [refused by the database](src/test_queries/2_memberships.test.ts).
2. **Moving a task writes one row.** Positions are integers 65,536 apart, and a move takes the midpoint of its two neighbours. When no whole number is left between them, that one list is renumbered in the same transaction. See [Ordering](docs/design-decisions.md#ordering) and `moveTask` in [src/queries.ts](src/queries.ts).
3. **The order of checks is fixed.** Who is asking, then whether the id is valid, then whether they may, then whether the body is right. Someone outside a project gets a 404, so the API does not confirm that it exists. `requireMember` or `requireLead` is named on each project route's own line in [src/app.ts](src/app.ts), where a missing check shows in review. See [What a request goes through](docs/design-decisions.md#what-a-request-goes-through-in-order).
4. **Passwords and session tokens are stored only as hashes.** Passwords use Argon2id from `node:crypto`, and a session is the SHA-256 of its token. Check constraints in migrations [022](migrations/022_add_password_hash.sql) and [023](migrations/023_create_sessions.sql) reject anything that does not have the shape of a hash. A failed login gives the same answer whether or not the account exists. See [Authentication](docs/design-decisions.md#15-authentication).
5. **Refusals carry a code.** When a rule says no, the API answers 409 with a stable code from [src/errors.ts](src/errors.ts), and the page puts it into words in [web/src/api/words.ts](web/src/api/words.ts). The API can reword a message without changing what the page says.

## Run it

You need Node 24.7 or newer and Docker.

1. Copy `.env.example` to `.env` and choose two passwords. The one in `DATABASE_URL` must match `TASKCO_APP_PASSWORD`.
2. Create `.env.test` with the same `DATABASE_URL`, ending in `taskco_test` instead of `taskco_dev`.
3. Start the database and the API:

```sh
npm ci
docker compose up -d --wait
npm run migrate
npm run migrate:test
npm run seed
npm run dev
```

4. In a second terminal, start the front end and open http://localhost:5173:

```sh
cd web
npm ci
npm run dev
```

`npm run seed` empties the development database, fills it with a demo project, and prints two demo logins.

## Test it

```sh
npm test
npm run typecheck
```

Run both commands in the root and again in `web/`. The root has 464 tests, which run against a real PostgreSQL and refuse any database whose name does not end in `_test`. `web/` has 207 component and unit tests, which need no database.

## How AI was used

I made the engineering decisions, and Claude Code supplied the code. Learning that way was the purpose of the project. The rules, and every change to them, are public in [docs/learning-path.md](docs/learning-path.md#how-each-step-works):

- **Claude Code** specifies each step, explains the concepts, recommends options and gives the code. It also drafts the docs.
- **I** decide, then type the code in, run the tests and commit. Some decisions went against the recommendation. For example, Claude recommended going online before the four missing account and export features, and I chose to build them before Taskco opens to anyone else ([section 17](docs/design-decisions.md#17-deployment)).
- **The exception** is 22 October to 8 November 2026, when Claude also wrote code into the files: most of the HTTP layer, authentication, and in the first four front-end slices everything but the first of each kind of thing, which I wrote from its specification. I went over the commits of the first three front-end slices one at a time. On 8 November I asked it to stop, and I have typed every piece since.

198 of the repository's first 283 commits carry a `Co-Authored-By: Claude` line.
