# Taskco — Learning path

**Current step:** 8 — deployment, prepared on 2026-11-20 in [`step-8-prep.md`](./step-8-prep.md),
its ten questions decided on 2026-11-20 and 2026-11-21: see step 8 below. **Step 7, the frontend, is
done**, and how it went follows. Slice 7a — registering, logging in, projects — is **built**, on
branch `step-7a`, 2026-10-24 to 2026-11-03, as specified in [`step-7a.md`](./step-7a.md): the first
thing that shows a person any of the backend. Stjepan typed its six firsts; every flow in its "done
looks like" was checked in a browser. Stjepan went over the commits on 2026-11-03, and the review
followed the same day, in [`step-7a-review.md`](./step-7a-review.md): four items, all fixed by 2026-11-05 — see
the progress log — and **merged into `main`** on 2026-11-05, as a fast-forward of thirty-one commits.
Slice 7b — a project's tasks — is **built**, on branch `step-7b`, 2026-11-05, as specified in
[`step-7b.md`](./step-7b.md): open a project, see and create its tasks, change a task on its own
page, rename. Stjepan typed its two firsts. Stjepan went over the commits the same day, and the
review followed, in [`step-7b-review.md`](./step-7b-review.md): three items. The two on a task's
page were fixed the same day; the third waits for 7e. **Merged into `main`** on 2026-11-05, as a
fast-forward of twenty commits. `main` was not pushed then: `origin/main` ended at 7a's specification.
Slice 7c — a task's subtasks — is **built**, on branch `step-7c`, 2026-11-05 to 2026-11-06, as
specified in [`step-7c.md`](./step-7c.md): a task's subtasks, New subtask, a subtask's page, asking
before a task's date clears subtask dates, and deleting. Stjepan typed its first, F1. Every flow was
checked in a browser. Stjepan went over the commits on 2026-11-06, and the review followed the same
day, in [`step-7c-review.md`](./step-7c-review.md): six items. Five were fixed the same day, three of
them typed by Stjepan, in F1; the sixth, a timezone only the API can set, waits. Stjepan
accepted the five choices in design section 16 the same day. **Merged into `main`** on 2026-11-06,
as a fast-forward of twenty-two commits, and not pushed. Slice 7d — dragging a task, and a subtask,
to a new place — is **built**, on branch `step-7d`, 2026-11-06 to 2026-11-08, as specified in
[`step-7d.md`](./step-7d.md): the Lead drags tasks and subtasks by a handle, with the mouse or the
keyboard. Stjepan typed its two firsts and C8. Every flow was checked in a browser on 2026-11-08.
**Merged into `main`** on 2026-11-14, at Stjepan's word, with no review written: a merge commit,
since Docker part 1 had reached `main` first, and both had changed the docs. **From 2026-11-14, by
Stjepan:** slices get no review and no going over the commits. For every step, Claude gives the
code and the exact place for it, and Stjepan types, runs and commits it. **From 2026-11-19, by
Stjepan:** Claude edits the `.md` docs itself; Stjepan still runs every git command. Slice 7e —
invites, members, handing over, and a project being deleted — is **built**, on branch `step-7e`,
2026-11-14 to 2026-11-19, in six pieces with no spec file; Stjepan typed every one. Every flow was
checked in a browser on 2026-11-19, and 7e was merged into `main` the same day, a fast-forward.
Slice 7f — routines: the page, creating one, Done and Undo, with streaks — is **built**, on branch
`step-7f`, 2026-11-19 to 2026-11-20, in three pieces; Stjepan typed every one, and every flow was
checked in a browser on 2026-11-20, and merged into `main` the same day. Slice 7g — the Account
page, handing over what the person leads, and deleting the account — is **built**, on branch
`step-7g`, 2026-11-20, in two pieces; Stjepan typed both, and every flow was checked in a browser
the same day. With it, step 7 is done: every flow the design has an endpoint for has a screen.
7g was merged into `main` the same day, and `main` pushed to GitHub. A doc pass on 2026-11-20 found
what the code still assumes about this machine; [`open-items.md`](./open-items.md), under
Deployment. **Then step 8, deployment**, below: prepared on 2026-11-20, its questions decided by
2026-11-21, and slice 8a specified on 2026-11-21 in [`step-8a.md`](./step-8a.md). **A review on
2026-11-25**, before 8a's first line, is in [`pre-deployment-review.md`](./pre-deployment-review.md):
it changes 8a's limits. **8a is built**, 2026-11-30, by Claude, on branch `step-8a`. The small
safety fixes follow it there. So do the
three features that need no email. Next: 8b.

**Alongside step 7: Docker, part 1** — Postgres in a container — is **built**, on branch
`step-docker`, 2026-11-12 to 2026-11-14, as specified in [`step-docker.md`](./step-docker.md).
Stjepan typed all four pieces, after six practice lessons outside the repo. The API, the tests, the
migrations and the seed use the container, on port 5433; the Windows Postgres stays on 5432, unused.
**Merged into `main`** on 2026-11-14, at Stjepan's word, as a fast-forward of seven commits, with no
review written; not pushed then.

Steps 5 and 6 — the HTTP layer and authentication — are complete: built on branch `step-5` from
2026-10-10 to 2026-10-22, reviewed and fixed on 2026-10-24 in [`step-5-review.md`](./step-5-review.md),
and merged into `main` the same day, as a fast-forward. Step 5 is 36 endpoints over every function in
`queries.ts`, with migration `021`; step 6 is migrations `022` and `023`. Four hundred and three tests.

Companion to [`design-decisions.md`](./design-decisions.md), which holds *what* is being built and
why. This file holds *how the building proceeds* and *what to learn at each stage*.

Checkpoint reviews live in their own files: [`slice-a-review.md`](./slice-a-review.md),
[`slice-b-review.md`](./slice-b-review.md), [`slice-c-review.md`](./slice-c-review.md),
[`step-4b-review.md`](./step-4b-review.md), [`step-4c-review.md`](./step-4c-review.md),
[`step-5-review.md`](./step-5-review.md), which covers step 6 as well, and
[`step-7a-review.md`](./step-7a-review.md), [`step-7b-review.md`](./step-7b-review.md) and
[`step-7c-review.md`](./step-7c-review.md). Step 5's
preparation is in
[`step-5-prep.md`](./step-5-prep.md), and step 7's in [`step-7-prep.md`](./step-7-prep.md), dated the
same way.
[`reference.md`](./reference.md) is the lookup sheet — files, schema, commands, error codes.
[`open-items.md`](./open-items.md) is the one place that says whether something is still open.

---

## Purpose

Build Taskco to professional standards as a way of gaining engineering experience. The app running
matters less than understanding why it is built the way it is. Real-world use is optional.

Claude's role is mentor: specify each step, explain the concepts, give the code, and say what it
does. Stjepan types it, reviews what was built, and decides. *Changed 2026-10-22, and back on
2026-11-08* — see the rules below.

---

## How each step works

1. **Claude specifies the step** — what it must do, what "done" looks like, which concepts are
   involved, and what usually goes wrong.
2. **Claude gives the code; Stjepan types it in**, test-first: each test is seen failing for the
   expected reason, then the code makes it pass, then the whole suite and the type check run. One
   commit per endpoint, or per idea, on the step's branch, pushed only when Stjepan chooses.
   *Since 2026-11-08*, below.
3. **Claude stops at the next new migration.** A migration is forward-only and lands in two
   databases, so it is where Stjepan decides before anything is written.
4. **Stjepan goes over the commits**, one at a time, and asks about anything he cannot explain.
   *Not for slices since 2026-11-14*, below.
5. **The step gets its review** — for correctness, for structure, against the standards below, and
   against `design-decisions.md`. *Not for slices since 2026-11-14*, below.
6. **Anything learned gets recorded** — in that document if it changes a decision, in the progress
   log here otherwise.

*Changed 2026-10-22.* Until then, step 2 was "Claude gives the code" and step 3 "Stjepan types each
piece in by hand". He changed it to start developing sooner: typing every line had become the
slowest part, and three rounds of hand-typing one route kept landing it below the 404 handler.

*For step 7, decided 2026-10-24:* step 2 splits. Stjepan writes the first of each kind of thing —
its test, then its code — from Claude's specification, with `path:line` for each piece. Claude
writes every copy, as above. Design section 16.

*Changed 2026-11-08, in slice 7d, by Stjepan:* "do not code for me, only tell me what we're adding to
the project." Claude writes nothing into the project's code, copies included. Step 2 is now:
**Claude says what is being added and gives the code**, with exactly where each piece goes — a line
number, or the whole file when a change touches several places — tried first in a throwaway copy of
`web/` outside the project; **Stjepan types it**, runs the tests and the type check, and commits.
C4 to C7 of slice 7d, written by Claude that day before the change, were kept for Stjepan to go
over. The docs are drafted by Claude only when Stjepan asks, and left uncommitted for him to read.

*Changed 2026-11-14, by Stjepan:* slices get no review and no going over the commits, so steps 4
and 5 above are skipped. For every step Claude gives the code and the exact place for it, and
Stjepan types, runs and commits it.

*Changed 2026-11-19, by Stjepan:* Claude edits the `.md` docs itself, which replaces the last
sentence of the 2026-11-08 change above. Stjepan still runs every git command.

*Changed 2026-11-30, by Stjepan:* "go ahead and make the changes yourself. I need to finish this
entire project quickly, but tell me in simple terms, what you are changing/adding". Claude writes the
code and the tests into the files, test-first, and says in simple terms what changed. Commits stay
Stjepan's.

### Rules

- **Nothing is built without explicit confirmation first.**
- **Concepts get explained. Syntax gets looked up.** Guessing at an unfamiliar concept is wasted
  time; looking up a method signature is not.
- **Stuck for twenty minutes is learning. Stuck for three hours is attrition.** Say so and ask for
  more — up to and including writing it together. There is nothing to prove by struggling.
- **Claude gives the code, test-first; Stjepan types it, and commits it.** Every commit must be one
  he can read on its own: small, with a message that says why, and its tests seen failing first.
  *Changed 2026-11-08:* from 2026-10-22 this rule read "Claude writes the code, test-first; Stjepan
  reviews it," with the first of each kind of thing Stjepan's in step 7. *Changed 2026-10-22, before
  that:* it read "Claude gives the code; Stjepan types it in," with Claude never editing the source
  files. *Corrected 2026-09-30, before that:* it read "no code gets written for Stjepan by default,"
  which was never how the work was done.

### Starting a fresh session

Read `design-decisions.md` first, then this file. Check "Current step" above, then **ask what has
actually been built** before specifying anything. This file records the plan, not the state of the
working tree, and the two drift apart the moment anything happens out of order.

---

## Prior knowledge

**Comfortable:** JavaScript, HTML, CSS.

**New:** React, TypeScript, SQL, SASS, Node, Express, PostgreSQL, testing, and everything about how
a server is structured.

Assume competence at writing code. Assume no experience at deciding what code to write.

---

## What "professional" means here

The stated goal is to build this professionally. That has to be a standard something can fail
against, or it collapses into "it works" — which is the bar already cleared.

- **No secrets in git.** Connection strings and keys live in `.env`, which is git-ignored. If one is
  ever committed, it is compromised and must be rotated, not just deleted.
- **Migrations are forward-only.** Once a migration file has been applied, it is never edited. A
  mistake is corrected by a new migration, because editing an applied one means every environment
  now has a different schema than the file claims.
- **Constraints live in the database** wherever the database can express them. Application code that
  "remembers" a rule is a rule that will eventually be forgotten.
- **Tests assert failures, not just successes.** A test that only proves the happy path proves very
  little. The valuable test is the one where a constraint *rejects* something.
- **Commits are small enough to review** and their messages say why, not what. The diff already says
  what.
- **No commented-out code.** Git remembers it. Commented code is a note to nobody.
- **Nothing is copied in without understanding it.** If a snippet works and it is not clear why,
  that is a question, not a solution.

---

## Build order

Riskiest and most load-bearing first, sliced so that each step ends in something provable rather
than something merely written.

**On visible output:** there is no screen until step 7. Step 2 is the earliest point at which
anything is provably real, and it will be a passing test rather than something to look at. An
optional throwaway HTML page is noted at step 3 for morale — it is a debugging tool, not the
frontend.

---

### Step 1 — Environment

**Goal:** a Node project in TypeScript, a running PostgreSQL database, and a migration runner
written by hand.

**Why first:** everything is blocked on it, and it is the least interesting step in the project.
That combination is normal and worth naming, because the temptation is to rush it and pay later.

**Decisions already made:**

- **Postgres runs locally, installed natively on Windows.** Revised 2026-09-04. This step originally
  said Docker. The machine is Windows 11 Home, which has no Hyper-V, so Docker Desktop requires the
  WSL2 backend — meaning WSL, a reboot, and Docker Desktop all installed before the first line of
  code, with virtualization-disabled-in-BIOS as a failure mode that cannot be debugged from inside
  the OS. What Docker actually buys is a disposable environment and parity with production, and both
  of those pay off at deployment, which is past step 7. Steps 2–4 are SQL, constraints and
  transactions, and those are identical whatever the database runs inside.
  *Accepted cost:* the database is a permanent Windows service rather than a box that can be thrown
  away, so "start clean" means dropping and recreating databases by hand. The container model is
  deferred rather than dropped; it gets a step of its own when there is something to deploy.
  *Revisited 2026-11-12:* the machine now runs Windows 11 Pro, with WSL 2 and Docker Desktop
  installed and never used, so the install risk above has gone. Stjepan asked to learn Docker by
  setting it up himself. Part 1, Postgres in a container, is brought forward, and specified in
  [`step-docker.md`](./step-docker.md). Part 2, the API and the frontend in containers, still waits
  for something to deploy. *Built 2026-11-14:* see the progress log.
  *Retreat clause:* if the installer fights, Neon's free hosted tier works — accepting that every
  query becomes a network round trip, which is felt in the test suite from step 2 onward.
- **Two databases from the start — `taskco_dev` and `taskco_test`** — with the connection string in
  `.env` deciding which one is in use. Added 2026-09-04. The reason belongs to step 2: tests that
  prove a constraint *rejects* something must create rows, break them and clean up, and doing that
  against the database being clicked around in by hand produces two failures. The obvious one is
  losing work. The dangerous one is a suite that passes because of a row left behind days earlier.
  Costs a minute now; retrofitting means untangling every test that assumed a shared database.
- **The application connects as its own role**, not as the `postgres` superuser, scoped to those two
  databases. The distinction is free on a laptop with one app and stops being free the moment there
  is a server — by which point the connection string is in several places.
- **The migration runner is written by hand**, in roughly forty lines: read the files in order,
  check which have already been applied, apply the rest, record them. Building it demystifies
  migrations permanently and keeps the SQL raw. A library here would hide the concept being learned.
- **TypeScript runs through `tsx`, with `tsc --noEmit` as a separate check.** Node cannot execute
  `.ts` directly; something must strip the types first. Node 22 can do this natively behind a flag,
  but it rejects some TypeScript features and reports the refusal in terms aimed at people who
  already know the language. Two tools with one job each keeps "does this run" and "are my types
  right" as independent questions — and it is worth knowing early that the runner executes even when
  the types are wrong.

**Done looks like:** a TypeScript file that connects to the database, runs a trivial query, prints
the result, and exits cleanly. One migration has been applied, and running the runner a second time
does nothing.

**Also in this step:** `.env` with the connection string, `.env` in `.gitignore`, and a
`.gitattributes` file to settle line endings — git has been warning about CRLF conversion on every
commit, which is harmless now and stops being harmless once there are shell scripts.

**Concepts involved:**
- What a runtime is, and how Node differs from the browser
- How TypeScript compiles, and what `tsconfig` actually controls
- Connection strings, and why credentials never live in source control
- What a migration is, and why schema changes are files rather than clicks

**Known traps:** running TypeScript directly on Node is fiddlier than it should be — expect to spend
time on module settings, and ask rather than grinding. Also: a migration runner that reapplies files
it has already run, and assuming the database is reachable without checking.

---

### Step 2 — Slice A: identity and membership

**Goal:** users, projects and memberships — schema *and* queries *and* tests, together.

**Why sliced this way:** writing eight tables before running a single query is the longest possible
feedback loop applied to the subject most worth learning. A foreign key is understood far better
after a join fails than by reading about one. Each slice is schema, then queries against it, then
proof.

This slice first because it is the join table — the piece of the design that took the longest to
arrive at, and the one everything else hangs from.

**Done looks like:** a user can be created, a project can be created, a member can be added, and
"what projects am I in" returns the right answer. Plus a test proving the database *refuses* to add
the same person to a project twice.

**Concepts involved:**
- Primary keys, and why they are not the same as anything a user sees
- Foreign keys, and what happens to children when a parent is deleted
- Unique constraints — one membership per person per project
- Indexes, and why "what projects am I in" needs one
- Joins
- Parameterized queries, and why string concatenation into SQL is the classic vulnerability
- What a test asserts, and why the failure case matters more than the success case

**Every query takes a user id as a parameter, starting now.** Where that id comes from is a separate
question — hardcode it for the moment. This is deliberate: it builds the habit of asking "whose
data?" from the first line, without needing authentication to exist yet. See step 6.

---

### Checkpoint — review the design against reality

After slice A, re-read `design-decisions.md` and record what turned out to be wrong.

It will contain mistakes. That is not a failure of the design process — it is the reason for
building at all. Decisions that survived contact are now trustworthy; ones that did not get
corrected in the document with a note on why.

---

### Step 3 — Slice B: tasks and subtasks

**Goal:** tasks and subtasks, with positions, the due-date rule, and the parent-date cascade.

**Done looks like:** tasks can be created, ordered, and reordered by writing a single row. A subtask
cannot be given a due date beyond its parent's. Moving a parent's date earlier clears the offending
subtask dates — in one transaction, all or nothing.

**Concepts involved:**
- Transactions, and why the cascade must be one
- Nullable columns, and the difference between "no priority" and "priority is Low"
- Dates versus timestamps, and why due dates carry no timezone
- Integer positions with gaps, midpoint insertion, and rebalancing on exhaustion
- Soft deletion, and the single place that defines "visible tasks"

**Optional, for morale:** a throwaway HTML page that lists projects and tasks. An hour's work, no
framework, deleted later. It is a debugging tool, and there is nothing unprofessional about wanting
to see something.

---

### Step 4 — Slice C: the assignee, invites, delete mode

**Goal:** the assignee column the design now knows how to enforce, and the two lifecycle rules that
model something waiting.

**Rescoped 2026-09-27.** This step used to carry routines as well, and account deletion sat
implicitly inside "delete mode." Both moved out — see the two steps below. What is left is one
lesson taught twice: an invite waits and its expiry is derived; a project in delete mode waits and
its banner is derived. The two also interlock, because a pending invite is refused against the
project's state at the moment it is accepted, so they cannot sensibly be built apart.

**Done looks like:** a task can be assigned, and the database refuses an assignee whose membership
belongs to another project. An invite can be created, accepted, and refused when expired — with
expiry derived rather than swept. A project can enter delete mode, be undone, and be deleted
permanently now.

**Concepts involved:**
- Composite foreign keys, and forcing two rows to agree about a third fact
- Modelling something that waits: state fields and legal transitions
- Derived state versus stored state
- A second condition joining the first in the one place that decides what is visible

---

### Step 4b — Transfer of leadership and account deletion

**Goal:** the largest lifecycle flow in the design, which composes what step 4 built.

**Why separate.** Account deletion needs delete mode working first, then walks the Lead through
every project they lead, offering transfer or deletion for each, and removes their memberships
elsewhere through the shared remove-member operation. Transfer has its own trap already recorded:
the one-Lead index is checked as each row is written, not at commit, so the outgoing Lead must be
demoted before the new one is promoted, inside one transaction.

**Done looks like:** leadership moves between members immediately, a project with no other members
can only be deleted, and reopening an account within 30 days cancels delete mode on the projects
it still leads.

---

### Step 4c — Routines

**Goal:** the personal surface: a definition, a log, and streaks computed from it.

**Why separate.** Routines share nothing with the project model — no membership, no positions, no
soft deletion — so they can neither teach nor block the rest. They also teach a different lesson:
computing over a log rather than mutating a counter.

**Not blocked by authentication.** An earlier note here claimed streaks had to wait for sessions,
because "today" depends on who is asking. That was wrong: the timezone lives on the user's row, and
every query in this project has taken a user id since slice A. This step can be built whenever.

**Done looks like:** a routine can be defined and completed, and a streak can be computed from the
log — resolved through the asker's timezone, so it does not break at the server's midnight.

---

### Step 5 — The HTTP layer

**Goal:** Express, request validation with Zod, and the first real endpoints.

**Done looks like:** endpoints that create and read projects and tasks, with validation on every
incoming body and permission checks present from the first line rather than added afterwards.

**The rules here are already decided** in `design-decisions.md`: the client sends intent and the
server derives facts; identity comes from the session and never from the request body; permission is
enforced on the server regardless of what the interface shows.

The stubbed user id from step 2 is still stubbed — it now comes from a placeholder in the request
pipeline rather than from a constant, which is the shape authentication will slot into.

**Concepts involved:**
- What a request and response actually are
- Middleware, and why it is a pipeline
- Validation at the boundary
- Turning a failed database constraint into a meaningful response — the alternative is forty
  try/catch blocks

**Prepared 2026-10-09**, in [`step-5-prep.md`](./step-5-prep.md), read against `main` after step 4c
merged. It found seven questions to answer before the first line — among them where the stubbed id
comes from, given that a constant cannot be an Associate in a test, and how 43 thrown sentences
become status codes — plus a proposed order of eight pieces, and thirteen traps, nine of them run
against Express 5, Zod 4 and `taskco_test`. It proposes keeping this step to four endpoints and
moving the rest into a step 5b. *Not taken:* on 2026-10-10 the step was built one endpoint at a
time instead, and on 2026-10-22 it was finished as one step — every function, no step 5b. How each
of the seven questions was answered is in `design-decisions.md`, section 14.

---

### Step 6 — Authentication

**Goal:** register, log in, and be identified on later requests. The stub is replaced by a real
session.

**Why here rather than earlier:** the reason to do auth early is that permissions depend on identity,
and endpoints that do not know who is asking train the habit of writing "give me all the tasks"
instead of "give me this person's tasks" — which is a data leak waiting for the one query someone
forgets to convert.

But that safety comes from *the user id being a parameter everywhere*, not from the session being
real. Steps 2 through 5 already have that. So the discipline arrives on day one and the complexity
waits until it is not the fourth new thing at once.

**Decided 2026-10-22:** session cookies, and Argon2id from Node's own `node:crypto`. And logging in
to an account being deleted reopens it. Built the same day; `design-decisions.md`, section 15.

---

### Step 7 — The frontend

React, Vite, TypeScript and SASS, hand-coded as its own learning exercise once the backend is real.
Deliberately last.

**Prepared 2026-10-24**, in [`step-7-prep.md`](./step-7-prep.md), after steps 5 and 6 merged. It
found ten questions to answer before the first line. Among them: who writes the code, since "hand-coded"
above and the rules since 2026-10-22 disagree; and how the browser reaches the API, since a page on
Vite's own port cannot reach it at all today. It proposes slicing the step by what a person can do —
7a is registering, logging in and the projects list — and lists thirteen traps, most of them run in a
browser against the real API.

**Decided 2026-10-24:** "hand-coded" now means the first of each kind of thing — a component, a
form, a route, a loader, a SASS module, a test — typed by Stjepan, and every copy written by Claude.
The other nine questions were decided the same day, each as the preparation recommended:

- one origin, through Vite's proxy, with the API under `/api`;
- a Fetch Metadata check;
- seven slices, each specified when it is reached;
- a `web/` folder;
- React Router in Data mode;
- hand-written wire types;
- refusal codes;
- a banner for delete mode;
- component tests.

All in design section 16.

**Slice 7a specified 2026-10-24**, in [`step-7a.md`](./step-7a.md): what a person can do at its end,
eighteen pieces in order — twelve for Claude, and six firsts for Stjepan to type, meeting seven new
kinds of thing — the codes every error answer will carry, and four traps found by running the pinned
toolchain together.

**Slice 7a built 2026-10-24 to 2026-11-03**, on branch `step-7a`, reviewed, fixed, and merged into
`main` on 2026-11-05. See the progress log.

**Slice 7b specified 2026-11-05**, in [`step-7b.md`](./step-7b.md): a project's tasks. Thirteen
pieces — eleven for Claude, starting with renaming on the server, and two firsts for Stjepan: a route
with a parameter and a link, and a fetcher. Stjepan decided three questions the same day: tasks and
projects can be renamed, a task is changed on its own page, and the subtask-date warning waits for
7c. Five traps, found by trying the new React Router pieces together first.

**Slice 7b built 2026-11-05**, on branch `step-7b`, reviewed, fixed, and merged into `main` the same
day. See the progress log.

**Slice 7c specified 2026-11-05**, in [`step-7c.md`](./step-7c.md): a task's subtasks. Eleven pieces —
ten for Claude, starting with renaming subtasks, "not before today" and the count of subtask dates a
task's new date would clear, all on the server, and one first for Stjepan: an action that asks
before it acts, the warning before those dates are cleared. Stjepan decided two questions the same
day: reordering subtasks waits for 7d's dragging, and deleting comes now, after a confirm.

**Slice 7c built 2026-11-05 to 2026-11-06**, on branch `step-7c`, then reviewed, fixed, and merged
into `main` on 2026-11-06. See the progress log.

**Slice 7d specified 2026-11-06**, in [`step-7d.md`](./step-7d.md): dragging a task, and a subtask,
to a new place. Eleven pieces — nine for Claude, starting with moving subtasks on the server and
the room a new subtask needs, and two firsts for Stjepan: installing dnd-kit, and the first list
dragged into a new order. Stjepan decided four questions the same day: classic dnd-kit, a handle on
each row, the new order shown at once, and trying it first. Five traps, found by trying dnd-kit in
a throwaway copy of `web/` and the server in a throwaway test.

**Slice 7d built 2026-11-06 to 2026-11-08**, on branch `step-7d`, and checked in a browser.
Merged into `main` on 2026-11-14 with no review, by that day's rule. See the progress log.

**Slices 7e, 7f and 7g built 2026-11-14 to 2026-11-20**, with no spec files: design section 16 and
the preparation were the plan, and Stjepan typed every piece. Each was checked in a browser and
merged into `main` the day it was finished. See the progress log. **Step 7 is done.**

---

### Step 8 — Deployment

**Goal:** Taskco running somewhere other than this machine — a host chosen, the API and the
frontend in containers as Docker part 2, and the purge on a schedule.

**Prepared 2026-11-20**, in [`step-8-prep.md`](./step-8-prep.md), like steps 5 and 7. Its rehearsal
ran in a throwaway copy outside the repo: a production image, and Postgres, a one-shot migrate, the
API and Caddy in containers, serving HTTPS on `localhost`. It raises ten questions, the first being
where Taskco runs, and recommends a rented Linux server with Compose and Caddy, with Render as the
retreat. It proposes five slices — 8a, the code, and 8b, Docker part 2, both on this machine; 8c,
the server; 8d, backups and the purge; 8e, CI, optional — and lists the traps the rehearsal met.

**Decided 2026-11-20 and 2026-11-21**, one question at a time, in design section 17. Seven were
taken as recommended. Questions 2, 5 and 7 went another way:
- **A new domain** for Taskco, not a subdomain of one already owned.
- **Every push deploys itself.** GitHub tests every branch, and `main` deploys once its tests pass,
  so CI is part of step 8, not optional.
- **Four missing features are built before Taskco opens:** changing the timezone, export, changing
  and resetting a password, and checking an email address. The last two make Taskco send email.
- **Logins are limited by Stjepan's own rules:** a password may not be the email; eight wrong
  passwords lock for fifteen minutes; and new accounts are limited too.

**The order that follows**, each slice specified when it is reached:

| Slice | What |
|---|---|
| 8a | the code changes, on this machine: the ten in section 17, the password rule, the login and account limits, and the purge timer |
| 8b | Docker part 2, on this machine: the image, and Compose with Caddy and its password prompt |
| 8c | the server: the domain, SSH, the firewall, Docker, its `.env`, CI on every branch, and automatic deploys with the check after them. Taskco is online, for Stjepan only, behind Caddy's prompt |
| 8d | backups: the nightly dump, copied off the server, and a restore rehearsed |
| then | the four features, as slices of their own, each going live as it is merged |
| last | Taskco opens: the prompt is removed |

**Slice 8a specified 2026-11-21**, in [`step-8a.md`](./step-8a.md): fourteen pieces, all typed by
Stjepan. It opens with three pieces of housekeeping: the security fixes, the test guard moved out
of `src/testing`, and the seed's guard. Then the cookie renamed, the password rule, the health
check, the outer server as `site.ts`, settings from the environment, build and start, the purge
timer, and the two limits. Twelve choices made while specifying are listed for Stjepan's review,
among them the health check in `app.ts` rather than on the outer server. Five traps were run in a
throwaway copy first; the worst, counts that outlive a test, is why every limit is cleared before
each test.

**Reviewed 2026-11-25, before 8a is built**, in
[`pre-deployment-review.md`](./pre-deployment-review.md), at Stjepan's request: every doc and file
read for what deployment would meet. Nineteen items. The largest: Chrome names some zones by old
names Postgres refuses, so people in India, Ukraine and Vietnam cannot register. Five change 8a's
limits before they are built, and nine are for the server, in 8b to 8d. Each has a row in
`open-items.md`, and each waits for Stjepan's decision.

What was already known before the preparation:

- **Hosting is open**, in design section 11, and carries one constraint from section 16: the built
  frontend and the API are served from one origin.
- **HTTPS is needed**, because the session cookie is `Secure`: `secure-cookie-needs-a-secure-origin`.
- **What the code still assumes about this machine** was found by a doc pass on 2026-11-20 and is
  listed in [`open-items.md`](./open-items.md), under Deployment. Among the older items,
  `login-not-rate-limited` says it must be fixed before the server is reachable by anyone else, and
  `purge-runs-only-by-hand`, `session-cookie-has-no-host-prefix`,
  `browser-offers-zones-postgres-lacks` and `app-password-written-three-times` all wait for hosting.
- **End-to-end tests**, which section 16 put off to 7g, and 7g did not take up.

---

## Pace and estimates

**Available:** 4–5 hours on weekday evenings, around 10 across the weekend, alongside full-time work
elsewhere. Roughly 30 hours a week at the top end.

| Step | Estimate | Notes |
|---|---|---|
| 1. Environment | 5–10 h | Wide range because Docker on Windows either works in twenty minutes or eats an afternoon |
| 2. Slice A | 10–15 h | SQL, joins, constraints and testing all arrive at once. The steepest step |
| Checkpoint | ~1 h | |
| 3. Slice B | 12–18 h | Conceptually the hardest data work: positions, transactions, the cascade |
| 4. Slice C | 10–15 h | The assignee, invites and delete mode. Repetition of A and B, plus state modelling |
| 4b. Transfer and account deletion | 8–12 h | Composes delete mode. The largest single flow in the design |
| 4c. Routines | 6–10 h | A definition and a log. Shares nothing with the rest |
| 5. HTTP layer | 12–20 h | All new. Middleware is a genuine concept, not a syntax detail |
| 6. Authentication | 10–15 h | |
| **Backend total** | **60–95 h** | |
| 7. Frontend | 60–100+ h | Learning React, TypeScript and SASS while building every screen |
| 8. Deployment | 20–34 h | From its preparation: 8c, the server, is the widest — a server, DNS and certificates each work in minutes or eat an evening. The four features decided on 2026-11-21 are on top, estimated when each is prepared. 8a was estimated again when specified, at 10–14 h against the preparation's 8–12, and CI, once an optional 8e, is now inside 8c |

**These estimates are a stuck-detector, not a deadline.** Their only job is to signal when something
has gone wrong. If step 1 is at hour twenty-five, the problem is not speed — it is that something
needs explaining, and that is the moment to ask rather than grind. Estimates made by someone
learning are unreliable by nature, which is exactly why the *ratio* matters more than the number.

**On pace:** thirty hours a week on top of a full-time job is a sprint, and this is a months-long
project. The plan does not require that rate. A slower pace that survives to step 7 beats a fast one
that stops at step 4.

---

## Progress log

Append one line per completed step: what was built, what was learned, anything that changed a
decision in `design-decisions.md`.

**Step 1 — Environment.** Completed 2026-09-05. PostgreSQL 18 installed natively on Windows;
`taskco_dev` and `taskco_test` owned by a `taskco_app` role holding no cluster privileges beyond
login. Node project on ESM with `strict` TypeScript, `tsx` as the runner and `tsc --noEmit` as a
separate check. A pool module that fails at startup if `DATABASE_URL` is missing, and a hand-written
migration runner that applies files in sorted order inside one transaction per migration, recording
each in a `schema_migrations` table it creates itself.

*Changed decisions:* Docker dropped for a native install — reasoning in step 1 above. Ids settled as
`bigint` identity — reasoning in `design-decisions.md`, section 2.

*Learned, in rough order of how much time it cost:* that a process inherits its environment at
launch and never sees later changes — which is why a PATH edit appears not to work until the editor
itself restarts, and the same reason `dotenv` has to be the first import. That psql's `-#` prompt
means an unfinished statement, and that `\q` discards it silently. That Postgres answers "password
authentication failed" whether the password is wrong *or the role does not exist*, deliberately, so
the error names the wrong problem. That a transaction has to run on one checked-out client, because
a pool will otherwise scatter `begin` and `commit` across different connections. That `npm` silently
ignores unrecognised top-level keys in `package.json`, so a misplaced script produces no warning at
all — just a command that isn't there.

**Step 2 — Slice A: identity and membership.** Completed 2026-09-06. Migrations 002–005: `users`
gained email and timezone with a unique index on `lower(email)`; `projects` and `memberships` were
created; blank text was forbidden in three columns. Five queries in one file — the only file in the
project that writes SQL — with `createProject` writing the project and its lead membership in one
transaction. Vitest wired to `taskco_test` behind a guard that refuses any database whose name does
not end in `_test`, with the tables truncated before every test. Eight tests, four of which assert
that the database **refuses** something.

*Changed decisions:* the membership uniqueness rule, and ids arriving as strings. Both in
`design-decisions.md`, section 2 and section 3.

*Checkpoint:* [`slice-a-review.md`](./slice-a-review.md) — twelve open items, **none of which came
from a failing test.** Every test passed before the review and after it. They came from reading each
file and asking what it actually guarantees, which turned out to be the technique the checkpoint
needed and the plan never described.

*Learned, in rough order of how much time it cost:* that ESM evaluates every import before any
module body runs, so a `config()` call cannot precede an import no matter where it sits in the file.
That `not null` accepts the empty string, so a required text column is not a filled-in one. That a
`CHECK` sees only the row being written, through immutable functions only — putting other tables and
`now()` permanently out of its reach. That "at most one" is a constraint and "at least one" cannot
be, because no constraint can require a row to exist. And that a test which has never failed has not
been shown to be watching anything — proven by deleting one `where` clause and watching exactly one
test go red.

*Corrected 2026-10-09:* the `CHECK` lesson above was half wrong. A check cannot hold a subquery, and
it does see only the row being written — but Postgres only *assumes* the answer never changes for
that row; it does not enforce it. A check may call `now()`, or a function that reads another table.
It runs once, when the row is written, so it is safe only when its answer cannot flip later: "not in
the future" cannot, which is why migration `020` could make it a lock. See
[`step-4c-review.md`](./step-4c-review.md), section 7.

**Before slice B — review fixes.** Completed 2026-09-13 on branch `slice-a-fixes`, five commits, each
test-first. Migration `006` limits a project to one active Lead, and `removeMember` refuses to remove
the Lead, so "exactly one Lead" is now two mechanisms. The test guard reads the database name from the
parsed address, in a function with tests of its own. `addMember` and `removeMember` take labelled ids.
`noUncheckedIndexedAccess` is on. Thirteen tests.

*Changed decisions:* how the one-Lead rule is enforced, in `design-decisions.md` section 6. Review item
3 dropped as mistaken — the correction is in `slice-a-review.md`, section 5. And the assignee rule is
reopened as an open question, because the way section 11 says it is enforced cannot work.

*Learned, in rough order of how much time it cost:* what a test actually exercises — real code against
a real database, fed made-up values, with the tables emptied *before* each test rather than after, so
the last test's rows stay behind to be looked at. That a migration runs once and leaves rules in the
database, which then act on every row written. That `.rejects` checks for a refusal and cannot cause
one, which is why a test written before its rule stays red until the rule exists. That two rules can
refuse with the same code, so naming the constraint is what shows *which* rule refused — proven by
adding the existing Lead again and watching the test still pass on the code alone. That commenting out
the `update` while adding the Lead check broke a slice A test: the older tests caught what the new one
was not looking at. That `truncate ... cascade` follows foreign keys, which made one of the review's
own items wrong — found by checking before building the fix. That a string has no parts until
`new URL()` builds an object from it. And that TypeScript cannot see the database: it knows what a
list holds but never how many, and it checks nothing typed `any`.

**Step 3 — Slice B: tasks and subtasks.** Completed 2026-09-18 on branch `slice-b`. Migrations
007–013: `tasks` and `subtasks` with status, priority, due date, notes, soft deletion read through two
views, and stored positions. Eleven functions in `queries.ts`, among them `moveTask` — midpoint
placement, exhaustion detected by testing the result, renumbering in one transaction — and
`setTaskDueDate`, which clears subtask dates past the new one in the same transaction. A seed script
and a throwaway page render `taskco_dev` in a browser. Fifty-six tests. The checkpoint is
[`slice-b-review.md`](./slice-b-review.md): fourteen items, two fixed before merging — a deleted task
could still be changed, and a task could be moved into another project's order — and neither was
found by a failing test.

*Changed decisions:* the assignee deferred out of slice B; priority stored empty and shown as "Not
set"; dates arriving as text; one view deciding what is visible; the shape of `moveTask`; the subtask
due-date rule kept in code, with its "not before today" half waiting for step 6; notes added after
the review found them in the design and missing from the schema. All in `design-decisions.md`.

*Learned, in rough order of how much time it cost:* what `.rejects` does, and why a test written
before its rule fails first — which took several explanations and a longhand rewrite as `try`/`catch`
to land. That `pg` turns a `date` into midnight on the machine's clock, so "due the 18th" left
Vancouver as `07:00Z` and would have left Zagreb on the 17th. That a view stores no rows and fixes its
column list the day it is made. That adding a required column breaks every writer at once, which is
how the first `23502` arrived. That gaps between positions make a move one row, that running out of
room is found by testing the result rather than measuring the gap, and that an `id` tiebreaker can
hide the very bug a test is looking for. That rules come as locks and signs: a `check` sees one row,
so anything that counts rows or reads a parent lives in code and only guards the writes that go
through it. And that a checkpoint review is a list of claims that can each be checked — which found
notes missing from the schema, and two real bugs that fifty passing tests had nothing to say about.

**After slice B — the fixes pass.** Completed 2026-09-27, directly on `main`. Five items closed and
one migration: a subtask under a deleted task could still take notes; `removeMember` checked the
role and ended the membership in two separate trips; the count of cleared subtask dates included
rows the Lead could not see; positions only ever climbed, until the integer ceiling refused the
write; and the cascade from projects down to subtasks had never once fired. Migration `014` forbids
a soft delete dated before its row was created. Sixty-nine tests. Slice C was rescoped the same day,
with routines moved to step 4c and transfer and account deletion to step 4b.

*Learned:* that a transaction gives atomicity, not isolation — a writer can still land between two
statements inside one, and `for update` is what stops it. That hidden is not exempt: skipping
deleted subtasks when clearing dates would let a restored one come back already breaking the rule.
That one statement is atomic for free and three are not, which is why `createTask` gained a
transaction the moment it stopped being one statement. That a cascade runs from parent to child
only, so deleting a project takes the membership and leaves the person. And that a migration's
checks cannot go red first, because the migration has to be applied before a test can watch it
refuse anything.

**Step 4 — Slice C: the assignee, invites, delete mode.** Completed 2026-09-30, directly on `main` —
the `slice-c` branch was created and never used. Migrations 015–017. A task's assignee is a
*membership*, not a user, and a composite foreign key makes an assignee from another project
unwritable; a subtask, having no `project_id`, gets a plain reference and a check in code.
`invites` holds no role and no status column, stores its expiry, and compares the address lowered —
the first customer for migration 002's index. `deletion_scheduled_at` puts a project into delete
mode, and both views now exclude it. Nine new functions and two helpers in `queries.ts`. One hundred
and ten tests. The checkpoint is [`slice-c-review.md`](./slice-c-review.md): nine items, none from a
failing test — the third review in a row where reading found more than the suite.

*Changed decisions:* how "an assignee must be a current member" is enforced, split into a lock and a
sign; an invite offers no role and has no status column; the expiry stored rather than computed;
sections 4 and 6 reconciled, so the deletion date governs the project's contents and the Lead keeps
its lifecycle; project visibility kept out of the views, because it depends on who is asking. All
in `design-decisions.md`.

*Learned, in the order the slice met them:* that a foreign key must point at a declared unique
constraint on exactly its columns, which is why `memberships (id, project_id)` needed one although
`id` alone is already unique — and that `on delete set null` needs a column list, or it empties
`project_id` too and the delete fails. That a scalar subquery finding two rows is a runtime error,
so defaulting a task to the Lead is only safe because migration `006` guarantees there is one. That
a value is only safe to derive if every input is stored, and `created_at + 3 days` hides the `3`.
That an index predicate, like a `check`, must be immutable, so "one unexpired invite per address"
cannot be an index. That "not yours" and "not found" should be the same answer. That `for share`
lets many writers hold a row that `for update` would make them queue for. And that one view
deciding visibility pays: six writers refused a project being deleted without being edited, while
`setTaskNotes`, filtering the table directly, kept writing until a test caught it.

*Corrected 2026-10-09:* "an index predicate, like a `check`, must be immutable" — the index half is
true, and Postgres refuses `now()` there with `42P17`. The "like a `check`" half is not: checks are
only assumed to be immutable.

**After slice C — the fixes pass.** Completed 2026-10-03 on branch `slice-c-fixes`. Three items
closed. `acceptInvite` refuses someone who has become a member since the invite was sent, with a
sentence instead of `23505`. A code review of every file found `setTaskDueDate` still changing
dates — and clearing subtask dates — in a project being deleted; the slice B and slice C reviews had
both listed it as protected by the view, and neither had read its `where` clause. And the thirty
days now mean something: past its date a project is gone from every answer, and
`purgeDeletedProjects`, run by hand as `npm run purge`, removes the rows. One hundred and seventeen
tests, and four new open items logged.

*Changed decisions:* scheduled deletion split into a derived answer and a purge, with a principle
added to section 13 — a job that only removes what every answer already treats as gone is cleanup,
not state. And how the work proceeds: Claude gives the code and Stjepan types it in, corrected in
the rules above after this file had said the opposite.

*Learned:* that a test which passes from the start has never been shown to watch anything, so it
gets broken on purpose — removing `ended_at is null` — and seen to go red. That the right refusal
can wear the wrong words: `23505` from an index is correct and unhelpful. That a review's claim is
only as good as the line someone actually read. That `null > now()` is unknown rather than false,
so `> now()` covers "not being deleted" for free. That deriving an answer and destroying rows are
two problems, and a late job is harmless once the answer no longer depends on it. And that the test
count is a check of its own: 113 where 112 was expected is how a duplicated test showed itself —
while a command pasted into a source file reached a commit because the suite was not run before
committing.

**Step 4b — Transfer of leadership and account deletion.** Completed 2026-10-08 on branch
`step-4b`, in two commits. `transferLeadership` hands a project to an existing member, demoting the
old Lead before promoting the new one, and lets the old Lead stay or leave. Removing a member became
`endMembership`, one helper that `removeMember`, a leaving Lead and account deletion all call.
Migration `018` gave accounts a deletion date; `deleteAccount` puts every project the user still
leads into delete mode on that date and ends their memberships elsewhere, `reopenAccount` undoes it
inside the window, `restoreProject` now refuses while the Lead's account is going, and
`purgeDeletedAccounts` joins the hand-run purge, after the projects. The tests moved from one file
into `src/test_queries`, one file per table, laid out as `//CREATE` and `//TEST`. One hundred and
twenty-eight tests; three open items closed and four logged.

*Changed decisions:* reopening an account brings back every project the user still leads inside its
window, including one deleted on its own beforehand — the literal reading of section 6, chosen
because bringing back too much costs a click and bringing back too little destroys data. Transfers
happen one at a time before an account is deleted. Memberships in other people's projects end even
when that project is in delete mode. And an account is purged only once the projects it led are
gone. All in `design-decisions.md`, section 6.

*Learned, in the order the step met them:* that a refactor is proven by the tests that already
exist — six `removeMember` tests stayed green while its body moved into `endMembership`. That the
one-Lead index is checked row by row, so swapping the demote and the promote fails with `23505`.
That `now()` is fixed for a whole transaction, which is what gives an account and its projects the
same date without passing one along. That a subquery inside an `update` can refer to the row being
updated, which is how `restoreProject` asks about the Lead without a second statement. That a
JavaScript `Date` keeps milliseconds and Postgres keeps microseconds, so comparing two moments in
JavaScript can call different dates equal — proven by moving one a microsecond and watching only the
SQL comparison notice. And that moving tests in the same commit as a feature hides the new tests
inside two thousand moved lines; a move wants its own commit, before the build.

**After step 4b — the review and its two fixes.** Completed 2026-10-08, then merged into `main`.
The checkpoint is [`step-4b-review.md`](./step-4b-review.md): five items, and for the first time
every behaviour it claims was run against the database before it was written down. The worst: a
project could be handed to an account being deleted, which the purge would then skip for ever.
`transferLeadership` now refuses that, and the frozen-project decision has a test pinning it. The
shuffled suite passed on three seeds, closing `test-independence-unproven` after a month open. One
hundred and thirty tests.

*Learned:* that a test which passes the first time is proven by breaking the code on purpose in the
one way it exists to catch — and that the red from that experiment is the success, not a failure.
That when a row a statement is waiting on changes, Postgres checks it against the `where` clause
again, which is how a transfer racing another transfer comes back as "project not found". That the
type check and the tests answer different questions, so the cheaper one runs first. And that a merge
nobody watched succeed may not have happened: `git switch main` twice left step 4b off `main` until
`git log` said so.

**Step 4c — Routines.** Completed 2026-10-08 on branch `step-4c`, in two commits. Migration `019`:
`routines`, with the weekdays they are scheduled on, and `completions`, one row per routine per day
by primary key, both going with the account; and the view `user_today`, the one place that says what
today is for each user. `createRoutine`, `listRoutines` with "due today" and "done today",
`completeRoutine`, which takes no date and returns the one it used, and `undoCompletion`, for today
only. Streaks follow five rules agreed before a line was written, in `countStreak`, a pure function
in `src/streak.ts` that `getStreak` feeds. One hundred and forty-six tests in nine files; one open
item closed and three logged.

*Changed decisions:* the recurrence rule is a set of weekdays; the server dates every completion;
completing twice does nothing; the five streak rules; and the streak computed by a function that
never touches the database. All in `design-decisions.md`, section 9, with the new view in section 8.

*Learned, in the order the step met them:* that a column can hold a list, and `<@` asks whether one
list sits inside another. That a primary key can be two columns, when the pair is what identifies the
row. That a view can hold a rule about time — `user_today` changes at each user's midnight with
nothing written. That two users twenty-five hours apart can never share a calendar day, which makes a
timezone test that cannot pass by luck. That `on conflict do nothing` turns a second tap into nothing
rather than an error. That a rule written as a pure function can be tested with fixed dates, on any
day. That date arithmetic on a label belongs in UTC, where every day is twenty-four hours. And that
`timezone-accepts-any-text`, logged in slice A as a lie about data, became a real failure the moment
something converted through the timezone.

**After step 4c — the review and its two fixes.** Completed 2026-10-09 on branch `step-4c`, then
merged into `main` the same day. The
checkpoint is [`step-4c-review.md`](./step-4c-review.md): four items, every claim but one run against
the database first. One user's bad timezone turned out to break any read of *everyone's* today. And
trying a fix for that showed something the project had believed since slice A was wrong: Postgres
accepted a `CHECK` that calls `now()`. Migration `020` made the timezone a lock — a check calling a
function that asks `pg_timezone_names` — and gave `ended_at` and `deleted_at` the "not in the future"
checks they had been told they could never have. Seven passages in the docs were corrected. One
hundred and fifty tests, in about twelve seconds instead of seven and a half; three items closed.

*Learned:* that Postgres *enforces* immutability where it must — an index predicate refuses `now()`
with `42P17` — and only *assumes* it of a check, which it runs once, when the row is written. So a
check is safe exactly when its answer cannot flip later, and "not in the future" cannot. That a
`CHECK` cannot hold a subquery but can call a function that does, and that `stable` is the honest
label for a function that reads data. That adding a check validates every row already there —
including the rows the last red test run left in `taskco_test`, which is how the migration first
refused to apply. That a lock has a price you can measure: 20 ms per user, five seconds on the
suite. And that a claim nobody had tried can sit in five documents for a month; trying it took one
rolled-back transaction.

**Step 5 — The HTTP layer.** Built 2026-10-10 to 2026-10-22 on branch `step-5`, not yet reviewed,
merged or pushed. The first five endpoints and the error handler were typed by hand from 2026-10-10
to 2026-10-12 — `GET /projects` and its copies `GET /routines` and `GET /invites`, `POST /projects`
and `POST /routines`, a JSON 404 and a four-parameter error handler, one hundred and seventy-two
tests. `GET /projects/:projectId/tasks` and the start of `POST /projects/:projectId/tasks` followed
by hand on 2026-10-21 and 2026-10-22. Then the way of working changed, and the rest was written in
one session, in thirty-four commits: refusals with kinds in `src/errors.ts`, `requireMember` and
`requireLead`, and endpoints for every remaining function — projects and delete mode, members and
transfer, invites, every task and subtask field, moves, routines' completions and streaks, and the
account. Eight new functions in `queries.ts`: `listMembers`, `setTaskStatus`, `setTaskPriority`,
`setSubtaskStatus`, `setSubtaskPriority`, `deleteSubtask`, `findTaskProject` and
`findSubtaskProject`; and `listProjectsForUser` now carries the asker's role. 36 endpoints, three
hundred and forty-seven tests in eighteen files, passing in file order and shuffled. No migration:
the build stopped where the next one would be needed. Three open items closed and ten logged.

*Changed decisions:* the seven step 5 questions answered, three of them differently from the
preparation — one endpoint at a time and no step 5b; no `project_access` view, because the access
check reads the asker's own project list; and rows forwarded rather than built field by field. All
in `design-decisions.md`, section 14. And how the work proceeds: Claude writes the code and Stjepan
reviews it, corrected in the rules above.

*Learned, in the order the step met them:* that a request is a pipeline, and Express runs it in the
order things were added — so a route below the "Not found" handler is never reached, which three
rounds of typing one route proved, each time with `expected 404 to be 200`. That a test which passes
before its route exists is passing for the wrong reason: the two 404 tests for tasks were green with
no route at all, and were only shown watching the check once the route was reachable and the check
was removed on purpose. That an error handler is recognised by having four parameters, which
TypeScript cannot see. That a refusal needs a kind and not just words, so a status can be chosen
without reading a sentence that was written for a person. That 404 and 403 answer different
questions — "you cannot see it" and "you can see it, but may not do this" — and an Associate gets the
second because pretending a project they can see is not there is a lie they can disprove. That
middleware typed loosely makes Express forget the route's own path types, and a generic function
keeps them. That an id in a path is any text until something says otherwise, and `app.param` says it
once for every route. That a task's project must be found through the task, never taken from the
path. And that a move wants its own commit: regrouping `app.ts` moved four hundred lines and changed
none, which is easy to show only when nothing else is in the diff.

**After step 5 — migration `021`.** 2026-10-22, on Stjepan's go-ahead, since a migration is where the
build had been told to stop. `memberships_project_id_idx` indexes `project_id`, which
`listMembers` reads by and the cascade from a deleted project follows. Applied to both databases;
three hundred and forty-seven tests.

*Learned:* that an index's worth shows only on data shaped like real use. On 20,000 memberships all
led by one user, Postgres 18 needed no new index at all: it skip-scanned `(user_id, project_id)`,
searching once per user — twice. Spread across 500 users it read the whole table instead, 337
pages for one row, and with the index, 6. And so the slice A claim that "an index is only usable
from its leading column" was wrong in Postgres 18, though its conclusion held.

**Step 6 — Authentication.** Built 2026-10-22 on branch `step-5`, in seven commits, not yet reviewed,
merged or pushed. `src/passwords.ts` hashes with Argon2id from `node:crypto` into a string that
records its own settings. Migration `022` gives `users` a `password_hash`, which must be an
Argon2id hash or empty; `023` creates `sessions`, which holds only a token's hash. `registerUser`,
`logIn`, `createSession`, `findSessionUser`, `endSession`, `getUser` and
`purgeExpiredSessions` in `queries.ts`. "Who is asking" reads the `taskco_session` cookie, and
`X-User-Id` is gone — with it `DELETE /account/deletion`, which an account being deleted could no
longer reach. Four endpoints: `POST /users`, `POST /sessions`, `DELETE /sessions/current` and
`GET /account`. The seed's accounts log in with "taskco-demo". Three hundred and ninety-four tests in
twenty-one files; checked once more against a running server with `curl`, in bash and in
PowerShell.

*Changed decisions:* session cookies, Argon2id, and logging in reopens an account — all in
`design-decisions.md`, section 15. `@types/node` moved to 24, to match the Node that runs the code.

*Learned:* that the safest token to store is one you cannot use, and the same for a password: the
database keeps hashes, and checks insist on it. That a stored hash should carry its own settings,
the invite expiry's rule again. That a login must answer a wrong password and an unknown email in the
same words *and the same time*. That an account deleted while its sessions live on is only asleep:
reopening it brought a lost laptop's session back, until `deleteAccount` ended them — a test showed
it, `expected '1' to be undefined`. That the order of the pipeline is the whole of "public": the two
routes anyone may use are simply above "who is asking". That a test leaning on the old stand-in — a
crash caused by asking as user 99, who did not exist — has to change when the stand-in goes, because
a real session cannot belong to nobody. And that stopping a background server leaves node listening
on Windows, so the port is checked and freed every time.

**After steps 5 and 6 — the review.** Written 2026-10-24, as one review for both, in
[`step-5-review.md`](./step-5-review.md): ten items, every behaviour run against `taskco_test`
through the real app except those marked as reasoned. Three are worth fixing before merging:
two logins at once to an account being deleted answer one of them 409; the parser's own 415s answer
500; and a task named as its own neighbour is moved, answering 204. Three more wait for step 7's
preparation — where the frontend's requests come from, what the three bodyless `POST`s trust, and
the three answers a Lead gets in delete mode — and one for purging. The suite passed shuffled, seed
2410, and failed login times came out equal to within a millisecond or two. The two entries above say
the branch was not pushed; it was, on 2026-10-22 at 22:23. Not yet fixed or merged.

*Learned:* that `SameSite` compares sites, not origins, and a site ignores the port, so every app on
`localhost` is the same site as every other. That a purge is cleanup only if *every* answer already
treats the row as gone, and registering an address did not. That a race needs no load to happen
when each request spends 40 ms hashing first — a double-click is two requests side by side. That a
trap named in the preparation can be closed for the cases someone tried and stay open for the rest
of its kind. And that a route can be right about the rule and still answer three different ways,
depending on which id its path starts from.

**After the review — the fixes.** 2026-10-24, on branch `step-5`, in four commits, each test seen
failing first. Two logins at once into an account being deleted both get in: `logIn` goes on when
its reopening is refused but the account is open by then. Logging in or registering ends the session
whose cookie it replaces, and a wrong password leaves it alone. `handleErrors` answers any error that
carries its own 4xx with that status — the parser's two 415s, and a path escape Express cannot
decode, which the review had not found. And `moveTask` refuses a task named as its own neighbour.
Four items closed; four hundred and three tests. Merged into `main` the same day, as a
fast-forward — the suite and the type check run again on `main` — and not pushed.

*Learned:* that a red test is only evidence if it is red in the right place. The first test for the
race went red with the right message from the wrong call — the test's own reopening, not the login's —
because Postgres on Windows is slow to open a connection, so the login won by waiting less. Reading
which line the stack named found it. That a race test needs the conditions of a running server, and
here that was one line opening two connections; without it the test passed with or without the fix.
That a test passing from the start — a wrong password leaves the old session alone — is shown to be
watching by breaking the code in the one way it guards against. And that fixing a kind of error, not
an instance, means asking what else carries a status: Express's own router did.

**Step 7, slice 7a — registering, logging in, projects.** Built 2026-10-24 to 2026-11-03 on branch
`step-7a`, in twenty-two commits, not yet reviewed; `origin/step-7a` ends at the removal of `web/`.
Four changes to the server came first. The root's test run collects only `src`. The API is served
under `/api`. A write started on another site is refused with 403 before anything else runs. Every
refusal carries a code, and every error answer is `{ error, code }`, so thirty-nine HTTP tests changed
to expect it. Then `web/`: Claude set it up, and removed it again, because a setup Stjepan had never
seen counted as a first. Stjepan set it up himself, and typed the six firsts, test first:
`ProjectList`, its SASS module, `/login`'s route, its action, `/`'s loader, and `NewProject`. The last
was walked through in five steps, and ended in a choice of his: the form closes once a name is sent.
Claude wrote the copies: the API client and its words, who is logged in, creating a project and
showing its refusal, registering, and three more SASS modules. Four hundred and nine tests at the
root and forty-seven in `web/`, and both type checks are clean. Every flow in the slice's "done looks
like" was checked in a browser against `taskco_dev`, with `curl` for a write from another site. Four
items closed and one opened, `new-project-refusal-outlives-typing`.

*Learned:* that state lasts as long as its component. A field taken off the page forgets what was
typed by itself, but state in a component that stays on the page has to be reset by hand, and
Cancel ended up resetting three things. That a value worked out on every draw cannot fall out of step
with what it comes from, which is why the duplicate-name hint is not state. That an action runs in
the browser, so "refused before anything is sent" can live there. That a redirect a loader would make
anyway is invisible to every test. And that a browser can name no timezone at all. This machine's
Windows zone is too new for the timezone data in Node and in Chromium. So registering sent none, and
the page blamed the address. The test had passed because Node named none either, on both sides of
the comparison. The fix was found in the browser, not the suite.

**After slice 7a — the review.** Written 2026-11-03, after Stjepan went over the commits, in
[`step-7a-review.md`](./step-7a-review.md): four items, each run before it was written down. The
timezone guessed from the clock was wrong from the start on this machine. The browser's clock is an
hour behind Windows', so it guessed `Etc/GMT+8` where `America/Vancouver`, UTC−7, was right. That
needs Stjepan's decision. Three are small: an unknown address says "Something went wrong", `/logout`
typed in shows a blank page, and New project drops the keyboard's focus. Both suites passed shuffled,
seed 703. Four claims in the docs about the guess are corrected. Not yet fixed or merged.

*Learned:* that a fallback is only as good as what it falls back on. The timezone data that could not
name the zone also could not tell the right time, so the clock was wrong before Taskco read it. That
it showed only by comparing the browser's clock with the taskbar's. And that the claim "Vite's proxy
answers 502 when the server is down" had been tested only with a stand-in, until the proxy was
pointed at a port where nothing listened.

**After the review — the fixes.** 2026-11-03 to 2026-11-05, on branch `step-7a`, each test seen
failing first, and each checked in a browser. When the browser names no timezone, the register page
now asks, with the clock's guess chosen already. Stjepan chose that over the guess alone, which the
review had found wrong here. An unknown address says "There's no page here." with a link to the
projects. `/logout` typed in goes on to `/`. And New project keeps the keyboard's focus, typed by
Stjepan. Four items closed. The review's reasoned half of the last item is
`hint-status-may-go-unannounced`, still open with `new-project-refusal-outlives-typing`. Fifty tests
in `web/`. Merged into `main` on 2026-11-05, as a fast-forward — both suites and both type checks
run again on `main` — and not pushed.

*Learned:* that focus is part of what a component shows. Take the pressed button off the page and
focus has nowhere to go. And `autoFocus` alone would grab it on the first page load too, so
New project takes it back only once the form has been open.

**Step 7, slice 7b — a project's tasks.** Built 2026-11-05 on branch `step-7b`, not yet reviewed.
Renaming came first on the server: `renameTask` and `renameProject`, each with its Lead's endpoint,
four hundred and twenty-six tests at the root. Then the frontend. Stjepan typed the two firsts.
F1 was the first route with a parameter and the first link: a project's name on `/` opens
`/projects/7`. F2 was the first fetcher: a task's status, saved the moment it is chosen without
leaving the page. Claude wrote the rest:
- the project page in full, with its members;
- New task, for the Lead;
- the task page, nested under the list and reading the project's data;
- its action, split out of F2 so F2 was the fetcher alone;
- priority, due date, assignee and notes;
- renaming on screen;
- the styles.

`src/preview.ts` was deleted. Eighty-nine tests in `web/`, and every flow checked in a browser as
the seed's Lead. One item closed, `preview-queries-per-task`. One opened,
`vite-watcher-misses-changes`: three times the dev server kept serving a file older than the one on
disk.

*Learned:* that a route's parameter is text, and that "this project" has to be found in a list the
API already sends, since there is no `GET /projects/:id`. That a page which only changes its
parameter keeps its forms, so a form drawn from `defaultValue` shows the last task's values until it
is keyed by the task's id. That a fetcher saves in place and still reloads everything on the page.
That a date box reports every digit of the year, so it saves with a button. And that a file once
put in the wrong place — `ProjectsPage` for `ProjectPage`, one letter apart — fails as a type error
in a file nobody touched.

**After slice 7b — the review.** Written 2026-11-05, after Stjepan went over the commits, in
[`step-7b-review.md`](./step-7b-review.md): three items, each run first in a throwaway test.
- A refused change leaves the field showing the value refused, while the list shows the server's.
- A refusal on one task still shows after another is opened.
- A project being deleted opens for its Lead as if it were empty, with buttons the API refuses. That
  one waits for 7e's delete-mode screen.

Both suites passed shuffled, seed 1105. `step-7b.md`'s count of reloads after a change was one short,
and is corrected. Not yet fixed or merged.

*Learned:* that keying a form by the task draws the form afresh, but not the fetcher the page holds,
so what a fetcher answered outlives the task it was about. That a field showing what the person chose
is only right while the server agrees: after a refusal, the truth is the task's, which the page
already has. And that no test had refused a change and then looked at the field, which is why
neither showed while building.

**After the 7b review — the fixes.** 2026-11-05, on branch `step-7b`, by Claude at Stjepan's request,
the status field being his F2's.
- A task's fields became `TaskFields`, keyed by the task's id, so each task has fetchers of its own.
- Status, priority and assignee show what is being sent while it is on its way, and otherwise the
  task's own value. So a refusal puts them back to what the server has.
- A typed date and notes stay as typed after a refusal, so they can be sent again.

Two items closed, five tests added, ninety-four in `web/`. Merged into `main` the same day, as a
fast-forward — both suites and both type checks run again on `main` — and not pushed.

**Step 7, slice 7c — a task's subtasks.** Built 2026-11-05 to 2026-11-06 on branch `step-7c`, not
yet reviewed. Three changes on the server came first:
- `renameSubtask`, with its Lead's endpoint;
- "not before today" for a subtask's date, read from `user_today`, with a new refusal,
  `subtask-due-before-today`;
- `countSubtaskDatesCleared` and `GET /tasks/:taskId/due-date-clears`, the count before a task's
  date moves, writing nothing.

Four hundred and forty-six tests at the root. Then the frontend. Claude wrote:
- a subtask's type and words, and `todayIn`, today in the account's timezone;
- the task page's subtasks, from a loader of its own;
- New subtask, whose date box offers only today to the task's date;
- a subtask's page, nested in the task's, sharing the task's fields;
- deleting a task or a subtask, after a question;
- the styles.

Stjepan typed the first, F1, in six steps, test first: the first action that asks before it acts.
Moving a task's date asks how many subtask dates it would clear, and the page asks, with Save anyway
and Cancel. He also moved the pages' tests into `tests/` and their styles into `style/`. One hundred
and twenty-three tests in `web/`. Every flow was checked in a browser as the seed's Lead, on a task
made for it and deleted after. Three items closed — `not-before-today-not-built`,
`due-date-confirmation-not-built`, `no-renaming` — and two opened, `confirm-outlives-a-changed-date`
and `clears-words-say-1-subtasks`.

*Learned:* that an action can answer with a question instead of acting, and the answer reaches the
page the way a refusal does, as the fetcher's data. That only the button pressed adds its name and
value to a form, which is how Save anyway says the question was answered. That a button inside a
form sends it unless it says `type="button"`. That Cancel had two things to undo with two owners:
the box is the component's own state, put back with `setDraft`, and the question is the fetcher's,
which stays until the next answer, so `fetcher.reset()` takes it away. That a new question breaks
tests that never knew it existed: two older tests had no answer for it, and one stayed green for the
wrong reason. That a test passing from the start is shown watching by a break, and the break has to
be put back: the red after `clears >= 0` was the break still in place. And that real data finds what
the example does not: the examples cleared two dates, and the first browser run cleared one, "1
subtasks".

**After slice 7c — the review.** Written 2026-11-06, after Stjepan went over the commits, in
[`step-7c-review.md`](./step-7c-review.md): six items, each run first in a throwaway test or seen in
the browser.
- A date typed while the question shows keeps the old count, and Save anyway saves it unasked.
- After Cancel or Save anyway, the keyboard's focus falls to the page.
- "1 subtasks".
- An open subtask's date box keeps a date the server cleared when its task's date moved.
- A refused delete's words come back after Cancel.
- A timezone Postgres knows and the browser does not, `Factory`, breaks a subtask's page.

The first four are worth fixing before merging, all in `DueDateField.tsx`. Both suites passed
shuffled, seed 1106. Not yet fixed or merged.

*Learned:* that state kept for one reason keeps a value for every reason. The date box holds what was
typed so a refusal does not lose it, and so it also kept a date the server had since cleared. That
focus needs handing on wherever a pressed button leaves the page: Delete did it, and the question
written in the same slice did not. And that a lock and a screen can check against different lists:
Postgres knows 598 zones, the browser one fewer.

**After the 7c review — the fixes.** 2026-11-06, on branch `step-7c`, each test seen failing first.
Claude fixed two:
- An open subtask's date box follows the server's date when it changes. The review had suggested
  keying the field instead; tried, that dropped the keyboard's focus after every save, so the box is
  set while drawing, and the review carries a dated correction.
- Opening Delete's question again lets an old refusal go.

Stjepan typed the three in F1:
- typing a new date takes the question away, so Save date asks again;
- the focus goes back to the date box after Cancel and Save anyway, through the project's first ref;
- the question's words fit one subtask or several, as `clearsWords` in `words.ts`.

Five items closed; `today-throws-for-a-zone-the-browser-lacks` waits. One hundred and twenty-eight
tests in `web/`, in file order and shuffled, seed 1107. Merged into `main` the same day, as a
fast-forward — both suites and both type checks run again on `main` — and not pushed.

*Learned:* that a ref is how a component reaches the real element on the page, for what state cannot
say, like where the keyboard's focus goes. That moving the focus as a submit button is clicked does
not stop the form, so it is already safe when the button leaves. That a cure written in a review is a
claim like any other: the key it suggested fixed the date and broke the focus, which only trying it
showed. And that a field's state can follow what the server has without being drawn afresh, by
remembering the server's last value and taking a new one while drawing.

**Step 7, slice 7d — dragging a task, and a subtask.** Built 2026-11-06 to 2026-11-08 on branch
`step-7d`, not yet reviewed. On the server first, on the Desktop: `moveSubtask` and
`PUT /subtasks/:subtaskId/position`, a copy of `moveTask` scoped to the subtask's task, with
`neighbour-in-another-task`; and `createSubtask` making room before it inserts, as `createTask`
does. Four hundred and sixty-three tests at the root. Then C3, a task's move in the project page's
action. Then the laptop, which needed Node 24 for `argon2` and migrations `014` to `023` in both
databases before the server would run there.

Stjepan typed the firsts. F1 installed classic dnd-kit, pinned exactly. F2, the first list dragged
into a new order, went in five steps, each test first:
- a handle on each row, in a column of its own;
- the rows handed to dnd-kit, `DndContext`, `SortableContext` and `useSortable`;
- the first drag, by keyboard, sending the two neighbours through a fetcher;
- dragged to the top or the bottom, sending only the neighbour there is;
- Escape sending nothing, and a title still opening its task.

Claude wrote C4 to C7 into the files:
- the new order shown while a move is on its way, and a refusal putting the row back;
- a screen reader told in Taskco's words, by title;
- no handles for an Associate;
- the drag pieces shared, then the same for a task's subtasks, through the task page's action.

Then the rule changed, and Stjepan typed C8 from Claude's code: the row slides under the pointer,
and the handle and the lifted row are styled. Every flow was checked in a browser as the seed's
Lead and its Associate. One hundred and fifty-six tests in `web/`, three full runs and one shuffled,
seed 1110; the build is clean. Two items closed, `no-subtask-moves` and
`subtask-positions-unguarded`; two opened, `handle-click-is-a-drag` and
`demo-logins-in-a-comment`.

*Changed decisions:* who writes the code, above, by Stjepan. The choices made while building are in
design section 16, for his review.

*Learned, in the order the slice met them:* that a machine is part of the setup: the laptop ran
Node 22, which has no `argon2`, and its databases had stopped at `013`, so the server failed there
and the root's tests with it, while `web/`'s, which touch neither, passed. That a module declaring a
name twice fails to load at all, so 22 test files went red at once for one duplicated import, and
that an instruction to change code is only clear when it says where, by line number, or gives the
whole file. That jsdom measures nothing, so a keyboard drag in a test lands in the wrong place until
the rows are given sizes, and the test without them goes red, which shows it was watching. That a
test which passes from the start is shown watching by a break, and the break that teaches most is
the bug the code exists to prevent: a missing neighbour sent as the text `"undefined"`, a cancel
that sends, the whole row listening for a drag, a page that keeps the order it sent. That a fetch
which never answers holds a move on its way, so a test can see what is shown meanwhile. That a
library can draw part of itself a moment after the page: dnd-kit's screen-reader text appears after
an effect, so a test that read it at once failed in one full run of the suite and passed alone, and
a test that something never appears can pass before it had the chance to. That a row slides by `translate`, and a table
row's cells keep their widths while it does. And that a pointer drag with no distance to cross
starts on a click, so clicking a handle is a whole drag, heard as one.

**Docker, part 1 — Postgres in a container.** Built 2026-11-12 to 2026-11-14 on branch
`step-docker`, as specified in [`step-docker.md`](./step-docker.md), not yet reviewed. Claude tried
every piece in a throwaway setup first. Then Stjepan took six lessons, typed and run in a practice
folder outside the repo: what Docker is, images, containers, ports, volumes, and Compose. Then he
typed the four pieces:
- F1, `compose.yaml`: Postgres 18.6 in a container, on `127.0.0.1:5433`, with its data in a volume
  and the superuser's password read from `.env`;
- F2, `docker/init-db.sql`: `taskco_app` and its two databases, made on the first start, with the
  password read through psql's `\getenv`;
- F3, `.env`, `.env.test` and `.env.example`: the project points at the container;
- F4, a healthcheck, so `up -d --wait` returns once Postgres takes connections, and starting clean
  fits on one line.

F1 was described, as firsts are. From F2 on, at Stjepan's request, each piece came as the exact text
to type, step by step, with what each line does and what to expect. One commit per piece. All 446
tests pass against the container, in 27 seconds against 165 on the Windows Postgres, and the seeded
Lead logs in and sees Website relaunch. Four items opened: `browser-offers-zones-postgres-lacks`,
from the plan, and `app-password-written-three-times`, `server-dies-when-the-database-goes` and
`windows-postgres-still-running`, from building it. Merged into `main` the same day, as a
fast-forward — both suites and both type checks run again on `main`, 446 and 128 tests — and not
pushed.

*Changed decisions:* step 1's native install. Postgres runs in a container now — design section 11.

*Learned:* that an image is fetched once and never changes, and a container is one running copy of
it, so a container can be thrown away while a volume keeps the data. That a port has one owner: the
Windows Postgres held 5432, so the container took 5433. That Compose reads only the file in the
folder it is run from, and names everything after that folder. That a YAML file belongs in an
editor: pasted into PowerShell, its dashes were read as minus signs. That a setup script runs only
on an empty volume, so trying it again means `down -v`. That one password written in three places
can disagree: `.env.test` got the superuser's, and `migrate:test` failed while `migrate` worked.
And that the container trusts anyone already inside it, so `docker compose exec` needs no password,
while the app, coming in through the port, is asked for one.

**Step 7, slice 7e — invites, members, handing over, and deleting a project.** Built 2026-11-14 to
2026-11-19 on branch `step-7e`, in six pieces with no spec file: design section 16 and
[`step-7-prep.md`](./step-7-prep.md) were the plan. The first slice under the 2026-11-14 rule:
Claude gave the code and its place, Stjepan typed every piece, and there was no going over the
commits and no review. One change on the server came first: `listInvitesForUser` now names each
invite's project and who sent it, since the person invited cannot look either up. Four hundred and
sixty-four tests at the root. Then the pages:
- the invites above the projects at `/`, to accept or decline;
- Invite by email, under the members, for the Lead;
- removing a member, and leaving a project, through `Delete`, which gained three optional props;
- handing a project over, which asks first;
- deleting a project, in 30 days or now, from a question at the foot of its page;
- the banner a project being deleted shows its Lead, with Undo.

One hundred and eighty-six tests in `web/`. Every flow was checked in a browser on 2026-11-19 with
the seed's two accounts and a project made for it, and 7e was merged into `main` the same day, as a
fast-forward. One item closed, `deleting-project-opens-as-empty`. Three opened:
`project-list-hides-deletion` from building it, and `lead-not-first-after-transfer` and
`member-questions-sit-beside-the-name` from the browser check.

*Changed decisions:* Delete now is offered in the question, not on the banner, which offers Undo
alone. That and the other choices made while building are in design section 16.

**Step 7, slice 7f — routines.** Built 2026-11-19 to 2026-11-20 on branch `step-7f`, in three pieces
with no spec file, each typed by Stjepan. No change on the server: every routine endpoint had been
there since step 5. `/routines`, reached from the header, where Projects became a link too, shows
each routine with its days, today and its streak. Creating one starts with every day ticked. Done
and Undo work for today, and the streak follows. `createProject.ts` was renamed `CreateProject.ts`
with `git mv`: the imports already spelled it so, which Windows did not mind and a Linux build
would. One hundred and ninety-eight tests in `web/`. Checked in a browser on 2026-11-20, and merged
into `main` the same day.

*Changed decisions:* `streaks-are-one-query-per-routine` was accepted, so the page asks for each
routine's streak, all at once. Done is offered only on a day the routine is for. Both are in design
section 16.

**Step 7, slice 7g — deleting an account.** Built 2026-11-20 on branch `step-7g`, in two pieces with
no spec file, both typed by Stjepan. No change on the server. `/account` is reached from the email
in the header. It lists every project the person leads, and each can be handed to a member, with the
person staying on as an Associate, or reads "No members" when there is nobody to hand it to. Delete
account asks first, then lands on `/login`. Two hundred and seven tests in `web/`. Checked in a
browser on 2026-11-20 with a throwaway account, which found "The project you still lead go with it",
fixed the same day as `one-project-go-with-it`. Merged into `main` the same day, and `main` pushed
to GitHub. One item closed, `account-deletion-list-not-built`. With 7g, step 7 is done: every flow
in the design that has an endpoint has a screen.

*Changed decisions:* handing over from the Account page keeps the person on, and its list has no
"delete this project". Both are in design section 16.

**Before step 8 — a doc pass.** 2026-11-20, after `main` was pushed. Every doc was read against the
code, and everything was run:
- the root's suite against the container, 464 tests in file order and shuffled;
- the 207 tests in `web/`;
- both type checks;
- `web/`'s build.

All passed. Ten items were opened:
- eight under Deployment in [`open-items.md`](./open-items.md), for what the code still assumes
  about this machine — the address the server listens on, nothing serving the built frontend, no
  way to start it without `tsx`, and a seed that empties whatever database it is pointed at among
  them;
- `session-cookie-has-no-host-prefix` and `export-not-built`, both written down before but never
  given a row.

`one-project-go-with-it` was recorded as closed. Stale passages were corrected here, in the design,
in the open items and in the reference.

*Learned:* that a red run can be the machine and not the code. On the Desktop, `web/`'s tests and
type check failed because `web/node_modules` had no dnd-kit, though the lock file names it, while a
clean install of the same commit passed. `npm ci` in `web/` is the cure. It is slice 7d's laptop
lesson from the other side.

**Before slice 8a — a review.** 2026-11-25, of `main` at `98b040b`, at Stjepan's request, in
[`pre-deployment-review.md`](./pre-deployment-review.md). Every doc and file was read, and run:
- both suites, 464 tests at the root against the container and 207 in `web/`;
- both type checks, `web/`'s build, and `npm audit` in both folders;
- the container's timezone names against Chrome 156's and Node 24's.

All passed, and the audit found only `dependency-advisories`. Nineteen items, each with a row in
`open-items.md`:
- `browser-offers-zones-postgres-lacks` reopened, since it blocks registering;
- five for 8a's limits, before they are built;
- invites that reveal accounts, security headers, and a line of words;
- nine for the server, in 8b to 8d;
- and the delete-mode banner, added to `today-throws-for-a-zone-the-browser-lacks`.

Three passages in design section 17 gained dated notes, and `step-8a.md` a note on what waits for
Stjepan.

*Learned:* that a browser's name for a zone can be older than the zone. Chrome answers
`Asia/Calcutta` for a computer set to `Asia/Kolkata`, and the image's Postgres was built without
Debian's old names. So the gap accepted on 2026-11-12 as a gap in a list was on the path every
Chrome user in India takes. That a limit counted after the work it guards can be passed by asking
many times at once, since each request reads the count before any is added. And that a rule
dropped between a preparation and its decision leaves no trace unless the decision says why: the
count by visitor alone was recommended, then simply not there.

**Slice 8a — ready to leave this machine.** 2026-11-30, on branch `step-8a`, written by Claude. All
of P1 to P13, and the review's two choices Stjepan took that day: a timer that sweeps old counts, and
two codes rather than one. 527 tests at the root and 210 in `web/`, in order and, at the root,
shuffled; both type checks and both builds. The built app was run in a browser against
`taskco_test`. Twenty-one lines were broken on purpose, one at a time. A test caught twenty; the
other turned out to do nothing, and was removed.

*Learned:* that a check can pass for the wrong reason. The first time the twenty-one were broken,
every one was "caught", because the copy had no packages and every run failed. A check of the tests
needs a run that passes first. And that Postgres's `lower()` turns two letters outside ASCII, İ and the
Kelvin sign, into plain ones, so one address has many spellings. Counted by spelling, the limit by
email could have been walked around.

**The safety fixes.** 2026-11-30, after 8a, on `step-8a`: old timezone names, the invite limit, and
lengths. 535 tests at the root and 212 in `web/`.

**Stage 3 — the features that need no email.** 2026-11-30, on `step-8a`: changing the timezone and
the password, and export. 565 tests at the root and 223 in `web/`, whose waits are longer now. Checked
in a browser against `taskco_test`.
