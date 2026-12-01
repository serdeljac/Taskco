# Taskco — Design Decisions

**Status:** design complete, stack chosen, the backend built — slices A, B and C, steps 4b and 4c,
and steps 5 and 6, the HTTP layer and authentication — each with its review done, and merged.
Step 7, the frontend, prepared in [`step-7-prep.md`](./step-7-prep.md) with its ten questions
decided on 2026-10-24, is built in seven slices, 7a to 7g, from 2026-10-24 to 2026-11-20, and
merged — section 16. Step 8, deployment, is prepared in [`step-8-prep.md`](./step-8-prep.md), and
its ten questions were decided on 2026-11-20 and 2026-11-21 — section 17. Last updated 2026-11-21.

A running record of what has been decided, what is still open, and why. Decisions are added
here as they are made, not reconstructed afterwards. When an open question gets answered, it
moves up into the decided sections.

Companion file: [`learning-path.md`](./learning-path.md) — how the build proceeds, step by step.
This file holds *what* is being built and why; that one holds *how*.

Section 14 records how the HTTP layer was built, answering the seven questions step 5 raised before
its first line. Section 16 collects step 7's answers as they are made. Section 12 holds four details
still to settle against real code.

---

## 1. What Taskco is

A task-management web app where multiple people collaborate on shared projects.

Any user can create a project. The creator becomes its **Lead** and can invite others, who join
as **Associates** with limited control.

Alongside projects, a separate personal surface: **daily routines**, private to one user and
belonging to no project.

Built primarily as a vehicle for learning how to plan software, so the reasoning behind each
decision is a deliverable alongside the code.

### A free SaaS first

Decided 2026-11-30, by Stjepan: "Free SaaS first". Taskco is to be a service that strangers sign up
to, run for them, and free. A web app is the kind of software; SaaS is the way of providing it.
Accounts and data kept apart are built. What it still needs is in `open-items.md`: the limits, hosting
and backups, the four features of section 17, and the rows under "A free SaaS".

*Not chosen now — paid, per person:* a payment provider, plans and limits, against the non-goal below.
It can be added later without reworking what is there.

*Not chosen now — paid, per company:* workspaces that own projects, above everything here. It changes
the data the most, and costs more to add once there are real users.

### Non-goals

Decided against, not deferred. Listed here so they are not relitigated later by someone reading the
open questions as a backlog.

- **Recurring tasks inside projects.** Repetition belongs to personal routines only. Projects are
  work that completes; routines are habits that continue. Two surfaces, two rules, no overlap.
  *Accepted cost:* shared recurring obligations — a weekly status report, a monthly invoice — have
  nowhere to live. The Lead recreates them by hand, or someone tracks them as a private routine
  where the team cannot see it and nobody can be assigned.
- **Subscription tiers and billing.** Would have added a payment provider, asynchronous plan state
  the app does not control, a second authorization system (entitlements, which answer to billing
  rather than to role), and the downgrade problem.
- **Dependencies between tasks.** No stored links saying one task must finish before another can
  start. Sequencing is expressed by the *On Hold* status plus a note, which a person reads.
  *Accepted cost:* the app cannot answer "what is ready to work on," cannot unblock a task
  automatically when its predecessor completes, and cannot display the order of work anywhere.
  Deferring is cheap — it is an ordinary join table between tasks and tasks, with no accumulated
  history lost by waiting — but it would also introduce the first graph in the app, and with it
  cycle detection, since nothing structurally prevents A waiting on B waiting on C waiting on A.
- **Nesting below subtasks.** A subtask cannot have subtasks. Fixing depth at two levels keeps every
  operation a simple join rather than a recursive query, and keeps deletion, completion, filtering
  and progress from acquiring recursive semantics.

---

## 2. The shape of the data

Seven kinds of record:

| Record | Belongs to | Notes |
|---|---|---|
| **User** | — | A person with an account. Holds their timezone, and while the account is being deleted, the date it will be removed. |
| **Project** | — | Created by a user, who becomes Lead. |
| **Membership** | user + project | One per person-per-project. Holds the role. Soft-deleted when it ends, so former members stay recoverable. |
| **Task** | one project | |
| **Subtask** | one task | One level deep only. Max 50 per task. |
| **Routine** | one user | Outside the project model entirely. See section 8. |
| **Completion** | one routine | One row per day the routine was done. |

**Membership is a join table.** Users and projects are both top-level; neither is nested inside
the other. The role lives on the membership because it belongs to neither side — you can be a
Lead on one project and an Associate on another.

Users are referenced by an internal id that never changes. Never by email or name.

**Ids are `bigint` identity columns**, decided 2026-09-05 while writing the first migration. Every
table and every foreign key inherits this, which is why it was settled before the first one was
written rather than after. Sequential integers are compact, cheap to index, and readable in query
output while the database is still being learned — which is worth real money right now.
*Accepted cost:* ids are guessable and leak magnitude. `/projects/47` implies forty-six others
exist. That matters for a public product; this is explicitly not one, and the design doc's actual
requirement — an internal id that never changes and is never an email or a name — is met either way.
*If it ever needs revisiting*, the alternative is `uuidv7()`, which Postgres 18 provides natively.

**Ids arrive in JavaScript as strings, not numbers.** Learned 2026-09-06, building slice A. A
`bigint` can exceed what JavaScript represents exactly, so the driver returns it as a string rather
than silently losing precision. This is correct and it propagates upward: the HTTP layer will
serialise ids as strings and the frontend will receive strings. Anywhere someone writes `id === 1`
instead of `id === "1"`, the comparison silently never matches. Nothing about this is a workaround —
an id is a label to compare, never a number to do arithmetic on, which is the same reason the design
says to reference things by id in the first place.

**Column-level decisions**, settled 2026-09-05 as the first real tables were written:

- **Email uniqueness is enforced on `lower(email)`**, by a unique index rather than by application
  code. Two addresses differing only in capitalisation cannot both exist, whatever any query
  forgets to normalise. The address is stored as the user typed it.
- **Role is a `text` column with a `CHECK` constraint**, not a Postgres enum type. Equally strict,
  readable in raw query output, and changing the set of roles later is an ordinary migration rather
  than a multi-step alteration of a type other tables may depend on.

---

## 3. Users, projects, membership

- Any user can create a project. The creator is the Lead.
- The Lead **is a member**, with role = lead. Not a separate list.
- **One *active* membership per person per project**, enforced by a partial unique index — unique on
  (user, project) *where the membership has not ended*. Revised 2026-09-05, while writing the schema.
  The original rule was simply "one per person per project," which cannot coexist with the two rules
  either side of it: memberships are soft-deleted, and a Lead can re-invite someone who left. A
  person who leaves and returns legitimately has two rows, one of them ended. Exempting ended rows
  preserves the membership history the re-invite convenience depends on, while still making a
  duplicate *active* membership impossible to write.
- No subscription tiers. Considered and deliberately dropped — billing would have added a payment
  provider, asynchronous plan state, a second authorization system, and the downgrade problem,
  none of which serve the goal of this project.
- "Solo" is not a project type. It is a project that currently has one member. The rule underneath
  is the same in both cases: an assignee must be a member of the project.
- **Project names need not be unique** — not across Taskco, and not among one person's projects.
  Decided 2026-10-24, the same decision as duplicate task titles (slice B) and routine names (step
  4c). Ben may lead two projects called "Garden".
  *Why:* a name belongs to a project, and projects change hands. If names had to be unique per Lead,
  Ana handing her "Garden" to Ben, who already leads one, would have to be refused, or one of them
  renamed. And two of the same name can be meant: this year's garden and next year's.
  *The screen helps instead of refusing:* while someone types a new project's name, a gentle hint
  says they already have one by that name — section 16. It never blocks the form, and the server
  checks nothing.

---

## 4. Permissions

Permission depends on two things: the person's **role** in the project, and the **project's
lifecycle state**. It does not depend on who a task is assigned to.

| Who | Can do |
|---|---|
| Lead | Everything in the project |
| Associate | Change status and edit notes, on any task or subtask in the project |
| Associate, while the project is pending deletion | Nothing — no read, no write |
| Lead, while the project is pending deletion | Read only, plus clearing the deletion date |

**This is role-level, not row-level.** "Can this user change a status?" is answerable from their
membership alone, without loading the task. Assignment was originally going to gate permissions,
which would have made every check depend on the specific row being acted on; removing that was the
largest single simplification in the design.

Associates therefore cannot: create or delete tasks or subtasks, change due dates, change priority,
change assignment, invite anyone, or alter the project.

All permissions are enforced on the server. Hiding a button in the interface is a courtesy to the
user, not security.

---

## 5. Invites

An invite is **its own record**, not an event — it waits, it has a state, it can expire, so it
needs somewhere to exist.

It holds: the project, the recipient's email, the sender's user id, when it was created, and when
it expires. **No role and no status** — both were in this list until 2026-09-28; the reasoning for
dropping them is below.

- **Targeted, not an open link.** The Lead selects a specific user by email address.
- Only existing Taskco users can be invited. If no account matches: "No email found."
- Expires **3 days** after creation.
- **The server sets all timestamps.** The client sends intent; the server derives facts.
- Expiry is **derived**, not swept by a background job: an invite is expired if it is still pending
  and its expiry date has passed.
- **One pending invite per project per email address**, enforced by a database constraint.
- Accepting sends the *invite id*, never a project name and never the user's own identity. The
  server takes identity from the session, then checks the invite is pending, addressed to that
  person, and unexpired.
- **Declined or expired:** destroyed silently, no notification.
- **Accepted:** the membership is created and the invite destroyed, in one transaction. The Lead is
  notified.

### Four decisions, settled 2026-09-28 while scoping slice C

**An invite offers no role. There is no role column.** Every invite makes an Associate.

Offering the Lead role would mean accepting an invite silently demotes whoever currently leads the
project — and because the one-Lead index is checked as each row is written, the demotion would have
to happen before the promotion, inside the acceptance transaction. Section 6 already covers handing
over leadership, and covers it better: transfer is immediate, restricted to existing members, and
justified precisely because *"promotion without consent is acceptable here because an exit
exists"* and *"they already opted into the project."* An invited outsider has opted into nothing,
and the outgoing Lead would be demoted by someone else's click three days later.

*Rejected — a role column defaulting to `'associate'`:* a column that can only hold one value is a
question the schema keeps asking and always answers the same way. It also invites someone to allow
the other value later without noticing what it collides with.

**The email is matched case-insensitively, in three places:** the lookup that decides whether an
account exists, the uniqueness constraint, and the check at acceptance that the invite is addressed
to the person accepting it. Stored as typed, compared lowered — the same rule section 2 sets for
users, enforced the same way, by a unique index on `(project_id, lower(email))`.

This is where the `lower(email)` index from migration 002 finally gets a customer. Without it, a
Lead typing `ana@example.com` is told "No email found" about an account stored as `Ana@Example.com`.

**The expiry is stored, not computed from the creation time.** A value is only safe to derive if
every input is stored, and `created_at + 3 days` hides an input: the `3`, which lives in code. If
the rule ever changes, a computed expiry would retroactively move the deadline on every invite
already in flight — altering a promise after it was made. Stored, the old invites keep the deadline
they were issued with and the new rule applies to new ones.

This does not soften "expiry is derived, not swept." Two different senses of *derived* sit a
paragraph apart: the **state** is derived, at read time, from the stored **moment**. Every derived
thing in this design has that shape — the routine done today, the deletion banner, this.

**There is no status column.** Trace the paths: declined and expired invites are destroyed,
accepted ones are destroyed, so `confirmed` is written and deleted inside one transaction and no
query can ever observe it. Every row on disk says pending. The row existing *is* the invite
pending, and existence plus `expires_at` gives all three states a reader needs — actionable,
expired, gone.

*Rejected — keeping it for the future:* if declined invites are ever kept, so the Lead can tell
"they refused" from "they never looked," a status becomes real and arrives as a migration. Adding a
column because something reads it is the right reason; adding one in case is how a filter that
excludes nothing ends up in every query, looking load-bearing.

**A consequence that needs code, not a constraint.** Nothing sweeps expired invites, so a dead row
keeps occupying its project-and-address slot and blocks re-inviting that person. The tempting fix —
a partial index on unexpired invites — is impossible: Postgres requires an index predicate to be
immutable, and `now()` is not. So creating an invite deletes any existing invite for that project
and address first, in the same transaction.

*Corrected 2026-10-09:* this paragraph used to call that "the same wall as a `CHECK` that wants to
refuse a future date". It is not the same wall. Postgres *enforces* immutability on an index
predicate, and only *assumes* it of a check — see section 13 and the step 4c review, section 7.

The recipient is stored as an email rather than a user id because an invite may eventually be
addressed to someone who has not registered yet. This is the one place email is the correct
reference. The membership created on acceptance stores the user id.

*Accepted consequence:* because declined and expired invites are both destroyed, the Lead cannot
tell "they refused" from "they never looked."

*Accepted consequence:* because accepted invites are destroyed, there is no record of who invited
whom.

---

## 6. Leaving, transferring, deleting

### One Lead
A project has exactly one Lead at all times. There is no co-lead and no vacant state.

**How it is enforced**, decided 2026-09-13 while fixing the slice A review. "Exactly one" is two rules,
and they need different mechanisms:

- **At most one** is a partial unique index: unique on the project, among memberships that are leads
  and have not ended. The database refuses a second active Lead whichever code writes the row.
- **At least one** cannot be a constraint, because no constraint can require that a row exists. The
  shared remove-member operation refuses to end the Lead's membership, so a Lead leaves only after
  transferring leadership.

*Rejected — having remove-member return a "no" instead of throwing an error:* a caller can ignore a
returned value and carry on as though the Lead had been removed. An error cannot be silently ignored.

*Consequence for transfer, when it is built:* the index is checked as each row is written, not at
commit, so transfer must demote the outgoing Lead before promoting the new one, in one transaction.

### Transfer of leadership
- **Only an existing member can be made Lead**, and the change is **immediate** — no acceptance step
  and no link.
- The new Lead is notified. This is a notification, not a request; they may not be logged in when it
  fires, so nothing may depend on it being seen. The durable signal is their role in the members
  list.
- Promotion without consent is acceptable here *because an exit exists*: the new Lead can pass
  leadership to another member, or delete the project if they are alone in it. An obligation you can
  put down is not a trap. It is also why transfer is restricted to members — they already opted into
  the project.
- The outgoing Lead chooses to **stay as an associate** or **leave the project**.
- Other members' roles are unaffected.

**Built in step 4b**, 2026-10-03, as `transferLeadership({ projectId, toUserId, outgoing })`. It
takes no "from": it finds the current Lead itself, so a caller cannot name the wrong one, and a
project with no Lead row is a project that does not exist. It locks the Lead's membership and then
the new Lead's, demotes, then promotes — the order section 6 recorded in slice A, because the
one-Lead index is checked as each row is written. `outgoing: "leave"` ends the old Lead's
membership through the shared operation below, in the same transaction. Like every other change to
a project's roles, it is refused while the project is being deleted.

### Removing a member
One shared operation, called by every path that removes someone — a Lead removing an associate, a
member leaving voluntarily, an outgoing Lead choosing to leave, or account deletion.

- The membership is **soft-deleted**: the row is kept and the date it ended is recorded.
- Any task or subtask they were assigned to has its assignee set to **None**.
- This maintains the invariant: *an assignee must be a current member of the project.*

**Built as `endMembership`**, 2026-10-03: a helper that takes the caller's client rather than the
pool, so it can only run inside someone else's transaction — the same shape as `renumberTasks`.
`removeMember` wraps it in a transaction and the delete-mode check; `transferLeadership` calls it
when the outgoing Lead leaves; `deleteAccount` calls it for every membership elsewhere.

### Membership history
Because memberships are soft-deleted rather than removed, "everyone who has ever been in this
project" is just the memberships including ended ones. The Lead can see former members and re-invite
one in a single click, without having to remember who they were.

This is why the record lives on the membership rather than on invites: invites are destroyed on
acceptance, so they cannot answer the question.

**A purged user drops out of the history entirely**, and the Lead loses the convenience for that one
person. "Delete my account" and "re-invite whoever left" want opposite things, and the deletion
request wins.

### Delete mode
One mechanism, shared by every deletion. Entered by deleting a project directly, or by deleting an
account that leads it.

- Requires confirmation first.
- **30 days**, then the project and all its data are removed.
- The confirmation also offers **delete permanently now**. This is a per-deletion choice, never a
  setting — a standing preference would silently remove the safety net from future deletions made in
  a different frame of mind.
- **Can be undone** at any point in the window, but only while the Lead's account is active.
- Members cannot see the project. They get a notification of its status, telling them to contact the
  Lead.
- The Lead cannot change tasks or roles, and cannot send invites.
- Pending invites are rejected on acceptance even if their link is still valid — checked against the
  project's state at acceptance time, so nothing needs sweeping.
- The Lead can still export.

**What "pending deletion" allows**, settled 2026-09-30. Section 4 said no member could read or
write, and this section says the Lead can export and undo. Both could not be true, since export
reads every task. The resolution: the deletion date governs the project's *contents*, and the Lead
keeps the project's *lifecycle*.

- While `deletion_scheduled_at` is set, **nothing about the project can be altered** — no task,
  subtask, membership or invite — with exactly one exception: clearing that date.
- **Associates cannot see the project at all.** It leaves their list.
- **The Lead can still read it**, and export it, and undo. Without that the thirty days are a
  countdown nobody can stop rather than a safety net. *Step 7, decided 2026-10-24:* the screen shows
  a banner with undo and nothing else until export is built — section 16.

*Consequence:* "what projects am I in" stops having one answer. A project being deleted is gone for
an associate and present, marked, for the Lead — so the filter lives in the query, where the
asker is known, and cannot move into a view. That is worth saying plainly, because tasks went the
other way: task visibility depends only on the row, so a view can hold it. The pattern does not
generalise, and the reason is whether the answer depends on who is asking.

**When the thirty days run out**, settled 2026-10-03, closing the first item of the slice C review.
Until then the date did nothing: past it, the Lead still saw the project and could still restore
it, and every row stayed on disk. That is two problems, and they need different mechanisms.

- **What the app answers is derived.** A project whose `deletion_scheduled_at` has passed is
  *gone*. The Lead's list drops it and `restoreProject` refuses it. Nothing else had to change:
  the views, the writers and `addMember` all refuse whenever the date is set, which covers waiting
  and gone alike. The boundary is `> now()` for "still inside the window" and `<= now()` for
  "gone" — exact complements, so there is no moment a project is neither restorable nor removable.
- **Removing the rows is a purge.** No query can destroy rows by reading them, so
  `purgeDeletedProjects` deletes every project past its date, and `on delete cascade` takes its
  memberships, tasks, subtasks and invites. Until there is a server it runs when someone types
  `npm run purge`; once there is one, a timer or the host's scheduler calls the same function.

*Why this is not the sweep section 13 warns against.* A job that changes what the app *answers* is
the dangerous kind: the app answers wrongly for as long as the job is late. This one runs after the
answer has already changed. Whether it runs on the first of the month, the twentieth or never,
nobody sees anything different — lateness costs disk space and delays the promise that the data is
removed. It is cleanup, not state.

*Rejected — never deleting, only hiding:* breaks this section's promise that the project and all
its data are removed.

*Rejected — purging as a side effect of reads:* makes reading data destroy data, and puts a delete
inside whichever request happens to look.

*Accepted cost:* until something runs the purge on a schedule, a project past its date is gone from
every answer and still on disk.

### Deleting an account
- The user is first shown **a list of every project they lead**, each with a dropdown of that
  project's members, a change button, and a confirmation.
- For each project they may **transfer it to a member** or **delete it**. Some projects should die
  with their owner.
- If a project has no other members the dropdown is disabled and reads "No members," so that project
  can only be deleted.
- Projects not transferred enter **delete mode**.
- **Memberships in other people's projects are removed immediately**, via the shared remove-member
  operation.
- The account is deactivated, not erased. Reopening within 30 days cancels delete mode on the
  projects they still lead.
- Personal **routines are purged with the account**. They belong to no other person and no project.

*Accepted asymmetry:* reopening restores the projects they led, but **not** their memberships in
other people's projects — those were removed at request time and need re-invitation. The membership
history is what makes that one click rather than an act of memory.

**Built in step 4b**, 2026-10-03 to 2026-10-08. `users` gained `deletion_scheduled_at`, with the
same meaning it has on `projects`: the moment the account will be removed, empty while it is
active. Four decisions came with it.

- **Transfers happen one at a time, before the account is deleted**, each through
  `transferLeadership` — the per-row change button above. `deleteAccount` then puts every project
  the user still leads into delete mode, on the account's own date: both are written as
  `now() + interval '30 days'` inside one transaction, and `now()` does not move within a
  transaction. A project already being deleted keeps its earlier date.
- **Memberships in other people's projects end even when that project is in delete mode.** This is
  the one exception to "nothing about the project can be altered" while it waits, and it follows
  the rule under Membership history: when an account deletion and the history want different
  things, the deletion request wins.
- **Reopening cancels delete mode on every project the user still leads that is inside its window**
  — including one they deleted on its own before deleting the account. Decided 2026-10-03, taking
  this section's wording literally. A project already past its date stays gone, the same rule
  `restoreProject` follows.
  *Rejected — restoring only what the account deletion put into delete mode:* it needs a stored
  reason on every project in delete mode. And the two mistakes are not symmetrical: bringing back
  too much costs the Lead one click to delete it again, while bringing back too little destroys data
  that can never be recovered.
  *Accepted cost:* a project deleted deliberately a week before the account comes back with it.
- **The account purge waits for the projects.** Deleting a user cascades to their memberships, so
  purging a Lead before their project would leave that project with no Lead for a moment — "at least
  one" is code, here as everywhere. `purgeDeletedAccounts` skips anyone who still leads a project,
  and `npm run purge` runs the project purge first, so both normally go in one run.

"Undo only while the Lead's account is active", from Delete mode above, is now real:
`restoreProject` refuses a project whose current Lead has an account being deleted.

### Export
- The Lead can export the project's tasks to **CSV at any time**. The delete confirmation mentions
  this.
- Associates cannot export. They must ask the Lead for the file.

---

## 7. Tasks and subtasks

### Fields
Due date, notes, and priority are all optional. Plus status and assignee.

**A title can be changed, by the Lead**, decided 2026-11-05 for slice 7b — and so can a project's
name. A typo should not cost deleting and creating again. Subtasks follow in 7c. See section 16.

**Notes are a `text` column on tasks and on subtasks**, added 2026-09-17 after the slice B review
found the field described here and missing from the schema. Blank text is refused, so "no notes" has
exactly one spelling — empty — and nothing has to ask twice.

*Rejected — a separate notes table:* a note row would have to belong to either a task or a subtask,
which means two nullable pointers and a rule that exactly one is filled, plus a second question in
every query. That shape earns its keep only if notes become a thread with authors and timestamps,
which is a different feature from the field this design describes.

### Status
Four values: **Not Started**, **In Progress**, **On Hold**, **Completed**.

- *On Hold* means the task must wait before being worked on.
- Task status does **not** cascade to subtasks.

### Priority
Three values — **Low**, **Med**, **High** — and **no default**. A task has no priority until someone
sets one.

Three levels rather than five: with five, people cluster on the middle and leave the extremes
unused, which is three levels with extra steps.

No default because a default is what most items end up as, so whatever it is becomes the meaning of
"nobody has looked at this yet." Defaulting to Low would mark untriaged work as judged unimportant
and sink it to the bottom of any priority sort, which is where things get forgotten. Leaving it
unset keeps *evaluated* distinguishable from *not evaluated* — the same distinction that made Omit
a flag rather than a status, and TBD different from a date nobody set.

An empty priority reads as a question. "Low" reads as an answer.

**Stored as `null`, shown as "Not set."** Confirmed 2026-09-13, while building slice B, when storing a
`'not_set'` value was considered. It is the same rule as "TBD" for dates: the word belongs on screen,
and empty is how the database says empty — a `date` column could not hold the text anyway, so a
stored word would give the app two ways of saying one thing. A stored `'not_set'` would also look like
a fourth priority to anything that lists or counts them, and TypeScript would stop flagging the empty
case that `Priority | null` forces code to handle.

Only the Lead can set priority.

*Dropped — Omit:* originally a fifth status, then a flag, now removed. It existed to set a task
aside without losing it, and soft deletion already provides that recovery path. The only thing lost
is the distinction between "set aside but visible" and "in the trash," which is presentation rather
than modelling. It can return later as a flag with no rework.

### Deletion
Tasks are **soft-deleted**: a deletion date is recorded, the row is not removed. This makes a trash
view, restore, and orphan-free subtasks all cheap to add later.

**A deletion date is a moment that has happened**: not before the row was created (migration `014`),
and not in the future (migration `020`). The same two locks hold a membership's `ended_at`. The
second was believed impossible until the step 4c review tried it — see section 13.

**One place decides what "the visible tasks in this project" means**, and every screen reads
through it. Without this discipline, soft deletion turns into every query carrying four filters
and the bug being the one place that forgot one.

**That place is a database view, `visible_tasks`.** Decided 2026-09-13, building slice B. Every query
that reads tasks selects from the view; only writes touch `tasks` directly. When slice C adds delete
mode, "visible" gains a second condition, and only the view changes.

*Rejected — a `deleted_at is null` filter in each query:* one reading query today, several by the end
of slice B, and each would have to remember it.

*Accepted cost:* a view's `select *` is expanded when the view is created, so a column added to
`tasks` later does not appear in `visible_tasks` until a migration re-creates the view.

### Assignee
**Assignment is organizational only.** It records who is expected to do the work and has no effect
on permissions.

- A task defaults to the Lead. The Lead may set it to **None**, meaning nobody specific.
- A subtask inherits the task's assignee at the moment it is created — including None.
- That inheritance is a **default at creation, not a live link.** Reassigning a task later does not
  move its existing subtasks.
- Only the Lead can change an assignment, since associates are limited to status and notes.
- An assignee must be a current member of the project.

**How "a current member" is enforced**, decided 2026-09-27, resolving the open question raised on
2026-09-13. The sentence is two rules, and they need different mechanisms — the same shape as
"exactly one Lead" in section 6.

- **In this project** is a lock. **A task stores a membership id, not a user id.** A membership row
  already holds both facts — which person, and which project — so the task references the
  relationship rather than the person. A composite foreign key from `tasks (assignee_membership_id,
  project_id)` to `memberships (id, project_id)` then makes the database refuse an assignee whose
  membership belongs to a different project. This requires an explicit unique constraint on
  `memberships (id, project_id)`, which is redundant — `id` is already the primary key — but a
  foreign key must name a declared unique constraint on exactly the columns it points at.
- **Still current** cannot be a lock. Leaving sets `ended_at`; the row stays, so every foreign key
  that was satisfied before is still satisfied after. A foreign key checks that a row *exists* and
  cannot see what is inside it. So the shared remove-member operation sets the assignee of every
  task and subtask that person held to **None**, and it must do that in the same transaction that
  ends the membership — a crash between the two leaves exactly the state the rule forbids.

*Why not a plain foreign key to `users`:* it answers "does this person exist," which was never the
question. Both halves of the rule would then live in code, including the half the database can hold.

*Why not a foreign key to the partial unique index on active memberships:* Postgres refuses to point
a foreign key at a partial index, and correctly — a guarantee that holds for only some rows is not
a guarantee.

*Subtasks get the lock's weaker form.* The composite key needs a `project_id` on the referring row,
and a subtask deliberately has none, so that it cannot disagree with its task about its project.
Buying the lock would mean giving that up. A subtask's assignee therefore gets a plain foreign key
to `memberships` plus a check in code that the membership belongs to the parent task's project —
the same division as the subtask due-date rule, which lives in code for the same reason: it depends
on the parent, and the parent is another row.

*Consequences.* None is stored as `null`, the same rule as an unset priority or an empty due date.
`createTask` must read `memberships` to find the Lead's membership for the default assignee.
`removeMember` becomes transactional, which it is not today.

### Subtasks
- One level only. A subtask cannot have subtasks.
- Maximum **50 per task**. Unbounded lists break queries, payloads and rendering.
- Same fields as tasks.
- A subtask's due date must be set between today and the parent task's due date, or left empty.
- **Validated when the date is changed, not continuously** — so a subtask going overdue does not
  become unsavable.
- If the parent's due date moves earlier, subtask dates that now exceed it are **cleared**. The
  Lead sees a confirmation prompt naming how many will be affected before this happens.
- **"TBD" is a word on screen for an empty date field.** It is not a stored value.

**Where the due-date rule lives**, decided 2026-09-15 while building slice B: in application code, in
one helper that every writer of a subtask date calls. A `CHECK` cannot express it, because the
parent's date is in another row.

*Rejected — a database trigger:* it would hold the rule whoever writes, which is the argument that
put the one-Lead rule in an index. But the other half of this rule — clearing subtask dates when the
parent moves earlier — is a multi-row repair that has to live in code regardless, and splitting one
rule across a trigger and TypeScript is harder to follow than keeping it in one place.
*Accepted cost:* a writer that bypasses those functions can break the rule.

*Deferred:* the "not earlier than today" half. Today depends on the asker's timezone, and the code
does not know who is asking until sessions exist in step 6.

**The cascade** is one transaction: the task's new date and the clearing of its subtasks' dates land
together or not at all. It reports how many dates it cleared, which is what the Lead's confirmation
prompt counts.

### Views
**List first, board later.** The statuses are board-shaped, and a board is expected eventually.

### Ordering
**Position is stored, not derived from a sort.** Each task carries an integer `position`.

Chosen because the two directions are not symmetrical: a sort by due date or priority can be added
at any time for free, since it sorts data that already exists. Manual ordering cannot — adding it
later means inventing positions for every existing task and rebuilding the list around dragging.
One door stays open forever, the other has a deadline.

- **Integers, widely spaced** — around 65536 apart. Integers are exact, so two tasks can never end
  up almost-equal, and the midpoint is plain division.
- **Scoped, not global.** A task's position is meaningful within its project; a subtask's within its
  parent task. This is what makes the board cheap later: within a status column, show that column's
  tasks in the same position order. Dragging between columns changes status and leaves position
  alone.
- **A move writes one row.** The new position is the midpoint of its two neighbours, so nothing else
  changes. Cost is independent of list length.
- **Exhaustion is detected, not predicted.** After computing a candidate position, check that it is
  strictly between the rows above and below. If it is, write it. If not, there was no room:
  renumber that one list back to clean spacing and place the task — both in the same transaction,
  so the list is never half-renumbered.
- Test the *result*, not the gap. A threshold like "gap below 2" is a proxy for "there is no room,"
  and proxies drift out of sync with the thing they stand for when the surrounding code changes.
- **Every move goes through one operation** — "place this task between these two." Drags, inserts,
  and the board's cross-column moves all call it. Nothing else in the app touches a position value.
- Rebalancing is scoped to a single project's tasks or a single task's subtasks. Never the table.
- Dragging is disabled whenever a field sort is active, since "put this here" and "the app decides
  placement" cannot both be true.

**Built in slice B, 2026-09-14.** The operation is `moveTask({ taskId, afterTaskId, beforeTaskId })`:
the caller names the two neighbours the task lands between, which is what a drag already knows. Either
neighbour may be left out: no `after` means the top of the list, no `before` means the bottom. A new
task appends to the end at `max(position) + 65536` for that project, worked out inside the insert, so
nothing can slip in between reading the maximum and writing the row. Positions are `integer`, so
unlike ids they arrive in JavaScript as numbers — a position is a number to do arithmetic on, which
is exactly what an id is not. Renumbering covers the project's soft-deleted tasks as well, so a
restored task still sits where it was.

*Rejected — consecutive integers (1, 2, 3):* one drag rewrites every row below the insertion point,
and two people dragging at once each compute a full renumbering from what they saw, so the second
save silently overwrites the first.

*Rejected — string / fractional keys, which never exhaust:* they earn their keep when clients must
generate positions with no server to ask (offline or local-first), when the same list is reordered
concurrently often enough that whole-list rebalances contend, or when lists are large enough that a
rebalance is unaffordable. None applies here. They also fail silently if the database sorts text by
locale rules rather than byte values.

---

## 8. Dates and time

Applies app-wide, not just to tasks.

**A due date is a calendar label, not a moment.** "Due Friday" means the square on the calendar, and
it has no timezone. It is stored as a plain date and never converted — converting it would turn a
task due Friday in Zagreb into one due Thursday afternoon in Los Angeles, which is not what anyone
meant.

**Dates arrive in JavaScript as text, not as `Date` objects.** Learned 2026-09-13, building slice B.
By default `pg` turns a `date` column into a JavaScript `Date`, which cannot hold a day on its own: it
picks midnight on the clock of whatever machine is running. The same due date left a laptop in
Vancouver as `2026-09-18T07:00:00.000Z`, and would leave a server in Zagreb as
`2026-09-17T22:00:00.000Z`. `db.ts` tells `pg` to hand dates over as the text the database sent,
`"2026-09-18"`, and because every file reads through that pool, the rule holds everywhere. Same
reasoning as ids arriving as strings: a due date is a label, and converting a label is how it changes.

**A timestamp is a moment.** Created-at, completed-at, invite expiry, scheduled deletion. Stored in
UTC, rendered in the timezone of whoever is looking.

**Timezone lives on the user**, defaulted from the browser at signup and changeable in settings. It
is never copied onto a task or any other record. Copying a mutable attribute of one entity onto a
different entity — and freezing it there — is the same mistake as keying memberships on an email
address: it goes stale the moment the original changes, and here it would go stale every time
someone travelled or a task was reassigned.

**A timezone must be one Postgres knows**, a lock since migration `020`, decided 2026-10-09 after the
step 4c review. Until then any text went in, which was only a lie about data until `user_today`
started converting through it: from step 4c, one user's bad timezone failed every routine read for
that user, and any read of everyone's today for everybody. The check calls `is_known_timezone`,
which asks `pg_timezone_names` — strictly, so `europe/zagreb` is refused although Postgres would
convert with it. A browser reports the exact name, so strictness costs a real user nothing.
*Rejected — checking the name in `createUser`:* fast, but a sign, and the settings screen that
changes a timezone would be a second writer that must remember it. *Accepted cost:* about 20 ms for
every new user, because Postgres builds `pg_timezone_names` afresh each time it is read; the test
suite, which creates 182 users, went from 7.5 to 12 seconds.

**"Today" always means today for the person asking**, resolved through their timezone. This is the
one rule behind three separate questions:

- The subtask rule that a due date must fall between today and the parent's due date.
- Whether a task due the 14th is overdue yet.
- Whether a routine counts as done today, and whether a streak survives.

Streaks are the sensitive one — a streak that resets at the server's midnight instead of the user's
breaks at 7pm, and users read that as the app being broken.

**The rule has one home**, built in step 4c: a view, `user_today`, giving every user's today as
`(now() at time zone timezone)::date`. It is the same move as `visible_tasks` — one place decides,
and every query reads through it — with one difference worth noticing: this view's answer changes
with nothing written, because a view stores no rows and `now()` is fresh on every read. The subtask
and overdue questions above can read through it when they are built.

---

## 9. Daily routines

A separate surface from projects. Private to one user, never shared, never assignable, not part of
any project.

**Why separate.** A project task is work that *completes* and then leaves the list. A routine never
completes — the point is continuing it. They are different objects with different definitions of
success, and forcing them into one model is what makes recurrence awkward in most task apps.

**Shape: a definition plus a log.**

- **Routine** — belongs to a user. A name and a recurrence rule, e.g. "every weekday."
- **Completion** — one row per routine per day it was actually done.

No status field, no assignee, no due date, no subtasks.

Whether today's routine is done is **derived**: is there a completion row dated today? Streaks and
history fall out of the log without being designed for.

**Occurrences are never generated.** The future is computed from the rule; the past is read from the
log. Completing a routine *adds a fact* rather than mutating one, so nothing has to be reset at
midnight.

*Rejected — routines as tasks with no project:* would make a task's project reference optional, and
optional ownership leaks into every list query and permission check as a second case that code can
silently forget to handle.

**Build order:** their own slice, whenever. Confirmed 2026-09-27 while scoping slice C. Routines
share nothing with the project model, so they can neither teach nor block the hard part — which
also means nothing is gained by bundling them with work that does.

*Not blocked by authentication,* although it looks as though they should be. Streaks resolve
"today" through the asker's timezone, and that timezone is a column on the user's row; every query
in this project has taken a user id since slice A. Sessions change where the id comes from, not
whether it is available.

*Accepted consequence:* this does not remove recurrence from projects permanently. "Weekly status
report" is real recurring project work. If it comes up, the materialize-versus-rule question
returns — and deferring it is only cheap until recurring project data exists.

**Built in step 4c**, 2026-10-08. Decisions made while building it:

- **The recurrence rule is a set of weekdays**, numbered 1 for Monday to 7 for Sunday — the ISO
  numbering Postgres's `isodow` uses — stored as an `integer[]` with a check that it is non-empty
  and holds only 1 to 7. That covers "every day", "weekdays" and "Mon/Wed/Fri". *Not covered:*
  "every other day" or "monthly", which need a start date and an interval, and can arrive as a
  second kind of rule if they are ever wanted.
- **One completion per routine per day is a lock**: `completions` has no id of its own, and its
  primary key is `(routine_id, done_on)`.
- **The server dates a completion**, as today on the owner's calendar. The client says "done", never
  when — section 13's rule about time. There is no backdating. Completing twice in a day does
  nothing the second time, and undo removes only today's completion; yesterday is history.
- **"Due today" and "done today" are both derived on every read**, from the weekdays and the log.
  Nothing is reset at midnight, as this section promised.
- **A streak follows five rules**, agreed 2026-10-08: it is the run of consecutive *scheduled* days,
  counting back from today, on which the routine was done; unscheduled days neither count nor break
  it, so a weekday routine survives the weekend; today does not break it until today is over; the
  count stops at the day the routine was created; and a completion on an unscheduled day is kept but
  not counted.
- **The streak is a pure function**, `countStreak` in `src/streak.ts`: plain values in, a number out,
  no database. `getStreak` fetches its inputs. That split is what lets its tests use fixed dates and
  give the same answer on any day — a rule tested against the real clock is a rule tested on
  whatever day the suite happens to run.
- **Routines go with the account.** Their foreign key to `users` cascades, and completions cascade
  from routines, so the account purge takes both — section 6's "routines are purged with the
  account".

*Accepted cost:* a streak is computed with the routine's *current* days and the owner's *current*
timezone, across its whole history. Nothing can change the days yet, so the first cannot happen;
the second can, and section 8 already chose it — the timezone lives on the user and is never copied
onto anything, completions included.

## 10. Notifications

- In-app floating popup only. **No email.** Deferred deliberately. *Revised 2026-11-21, by
  Stjepan:* Taskco will send email for two things, resetting a forgotten password and checking an
  address is its owner's — section 17. Notifications stay in-app.
- The project-deletion banner is **derived** from the project's scheduled deletion date. No stored
  notification records are needed, because the fact is already recorded.
- The durable signal that an invite was accepted is the new member appearing in the members list.
  The popup is decoration and nothing should depend on it being seen.

---

## 11. Stack

Chosen 2026-09-01.

**Most of this is unfamiliar.** React, TypeScript, SQL and SASS are learning targets, not existing
skills; comfort is in JavaScript, HTML and CSS. Everything under Backend and Testing is new. Build
guidance should assume the *concepts* are new and explain them; syntax can be looked up.

**How the build proceeds:** one step at a time. Each step is specified — what it must do, what
"done" looks like, what to watch for. *Changed 2026-10-22:* Claude writes the tests and the code
into the files, test-first, one commit per endpoint on the step's branch, and stops at the next new
migration; Stjepan reviews the commits. Until then Claude gave the code and Stjepan typed it in.
*Changed back 2026-11-08, by Stjepan:* Claude gives the code and its exact place, and Stjepan types
it; since 2026-11-14 slices get no review — [`learning-path.md`](./learning-path.md), "How each step
works". Nothing is built without explicit confirmation first.

### Frontend
| Piece | Role |
|---|---|
| React | UI |
| Vite | Build tool and dev server — not a framework |
| TypeScript | |
| SASS | Styling |
| React Router | Routing. Vite ships none. Data mode — section 16 |
| `fetch` | Data fetching to start. TanStack Query only if hand-managing loading states becomes painful |
| dnd-kit | Drag ordering. Not needed until there is a list to drag |

### Backend
| Piece | Role |
|---|---|
| Node.js | Runtime |
| Express | HTTP framework |
| TypeScript | Same language both sides, so task/membership/role types are written once. *Corrected 2026-10-24:* not at the wire, where every `Date` arrives as text; the frontend keeps its own types — section 16 |
| `pg` | Postgres driver. Raw SQL, no ORM |
| Zod | Request validation — where "the client sends intent, the server derives facts" becomes code |
| `tsx` | Runs `.ts` files on Node. Type *checking* is a separate command, `tsc --noEmit` |

### Database
**PostgreSQL.** Its constraints are what make the "bad states unrepresentable" decisions real: the
one-membership-per-person rule, the assignee-must-be-a-member invariant, and one-pending-invite-per
-address are all enforced by the database rather than trusted to application code.

*Revised 2026-09-13, settled 2026-09-27:* not all of these are a constraint alone. "Exactly one Lead"
is a constraint for *at most one* plus application code for *at least one* (section 6), and the
assignee rule splits the same way — a composite foreign key for *in this project*, application code
for *has not left*, because leaving mutates a column no foreign key can see (section 7).

Schema is hand-written SQL migration files.

*Where it runs, revised 2026-11-14:* in a Docker container on this machine, `postgres:18.6-trixie`,
on port 5433, with both databases in one container — Docker part 1,
[`step-docker.md`](./step-docker.md). Until then it was installed natively on Windows, which still
runs on 5432, unused. The API and the frontend still run on Windows.

### Testing
**Vitest** and **Supertest**. Not optional: the backend is being built before any interface, so
tests are the only thing that will exercise the model. Without them the code would be written and
never called. *The frontend, decided 2026-10-24:* Vitest with `jsdom` and Testing Library — section
16.

### Rejected
*Next.js* — bundles frontend and backend together. Vite keeps them as separate programs, which suits
building the backend first.

*An ORM (Prisma, Drizzle)* — the reasonable professional default and the wrong choice here. Its
purpose is to hide SQL, and SQL is a stated learning goal. Writing the schema by hand is what turns
the design decisions into something concrete. *Escape hatch if the boilerplate grates:* Kysely, a
typed query builder that still reads like SQL.

*SQLite* — simpler and zero-setup, but avoids concurrency and constraint work that is the point.

### Still open
Hosting — which now carries one constraint, from section 16: the built frontend and the API are
served from one origin. *Prepared 2026-11-20*, in [`step-8-prep.md`](./step-8-prep.md), question 1,
with its reasoning and the prices looked up. *Decided 2026-11-20:* a rented Linux server, running
Compose — section 17.

*Resolved 2026-10-22:* authentication — session cookies, and Argon2id from Node's own `node:crypto`,
with no package. Section 15.

*Resolved 2026-09-04:* the migration runner is written by hand rather than taken from a library, and
Postgres runs natively on Windows rather than in Docker. Both are recorded with their reasoning in
[`learning-path.md`](./learning-path.md), step 1. *Revised 2026-11-14:* Postgres moved into a
container, once the machine could run Docker without the install risk step 1 named, and because
Stjepan asked to learn it. Putting the API and the frontend in containers too, part 2, waits for
hosting.

---

## 12. Open questions

*Resolved 2026-10-22:* the seven questions raised on 2026-10-09 before step 5 — `step-5-scope`,
`stub-identity`, `error-kinds`, `permission-check`, `one-place-for-project-access`,
`response-shape` and `unknown-body-keys`. Each was worked through in
[`step-5-prep.md`](./step-5-prep.md); the answers, three of them different from what it
recommended, are in section 14.

**At build time.** The numbered items below are decided in principle and marked *(at build time)* —
only the detail is open, and it is cheaper to settle against real code than in the abstract. Refer
to these by name; the numbers are not stable, since resolved items are removed.

*Resolved 2026-09-27:* how "an assignee must be a current member" is enforced. The answer is in
section 7, under Assignee.

1. *Resolved 2026-11-30:* how the CSV flattens the task/subtask tree — section 17, as built.
2. **Rate limiting invites.** Limit how many *distinct* addresses one person can invite in a window,
   to stop the "No email found" response being used to harvest which addresses have accounts.
   *(at build time)*
3. **Purging.** Soft deletion means nothing is ever truly gone. Projects past their deletion date
   now have a purge, `purgeDeletedProjects` (section 6), run by hand until there is a server.
   Accounts have one too, `purgeDeletedAccounts`, which waits for the projects they lead (section 6).
   Soft-deleted tasks, ended memberships and expired invites still accumulate, and the same script
   is the natural place for them. *(at build time)*
4. **Email notifications.** In-app popups only for now; email is a deliberate deferral, not a
   non-goal. *(at build time)*

---

## 13. Principles being applied

The reusable part. These outlast this app.

- **Make bad states impossible to write**, rather than forbidden by a rule you have to remember. A
  rule you must remember is a bug waiting for the day you forget.
- **The client sends intent; the server derives facts** — especially identity and time. Never let
  the browser say who it is or what time it is.
- **Reference things by id.** Names and emails change; identities do not.
- **Anything that waits needs a record.** If you catch yourself saying "pending," it is a record.
- **Prefer computing an answer from stored facts** over running background jobs that change stored
  facts. Fewer moving parts, nothing to fall out of sync.
- **A job that only removes what every answer already treats as gone is cleanup, not state.**
  Derive the answer first; then a late or missed run costs disk space, never correctness.
- **Separate the rule from the fetching.** A rule that takes plain values can be tested with fixed
  inputs, on any day; the query that feeds it only has to fetch them.
- **Prefer adding a fact over destroying one.** Destroyed information is the only mistake that is
  not a migration.
- **When several features need the same underlying operation, build the operation once.** Writing
  it three times means getting it wrong in the one you tested least.
- **A fact that belongs to neither side of a relationship means the relationship is itself a
  thing** — and needs its own record.
- **But do not reach for join tables everywhere.** The test is whether *both* sides can have many
  of the other. A task has exactly one project, so it just carries a reference.
- **A feature that drags a whole subsystem behind it is not a feature.** Recognizing that early is
  how scope stays honest.
- **Test the outcome, not a proxy for it.** A threshold that approximates the condition you care
  about will drift away from it as the surrounding code changes. Check the real thing.
- **Making a costly operation rare beats engineering it out of existence.** Usually cheaper, usually
  simpler, and the remaining cost stops mattering.
- **When two options are asymmetrical, take the one that keeps the door open.** One direction is
  free forever; the other has a deadline.
- **A calendar label is not a moment.** Dates and timestamps look alike and behave completely
  differently; converting one as though it were the other is how "due Friday" becomes Thursday.
- **Don't freeze one entity's mutable attribute onto another entity.** It goes stale as soon as the
  original changes, and nothing tells you it has.
- **A per-action choice is not a standing preference.** A setting is a decision about every future
  case, made while thinking about only one of them.
- **An obligation is only safe to hand over unasked if the recipient can put it down.** Consent
  matters in proportion to how stuck someone gets without it.
- **"At most" is a constraint; "at least" is code.** No constraint can require that a row exists, so
  "exactly one" is always two mechanisms — and the lower bound is the one that can be forgotten.
- **Prove the problem before building the fix.** A failing test shows a gap is real before anything
  closes it. Checking first is also how a mistaken problem gets caught before code is written for it.
- **A check runs once, when the row is written.** Use one for an answer that cannot change later —
  "not in the future" cannot — and a foreign key or code for one that can. And try a limit before
  building around it: for a month this project believed a check could not call `now()`, and nobody
  had asked Postgres.
- **Keep a secret's hash, never the secret.** Passwords and session tokens are both stored hashed,
  so a copy of the database logs nobody in.
- **Name the check on the line it guards.** A rule applied out of sight is one whose absence
  nobody notices in review; a check named on the route's own line shows when it is missing.

---

## 14. The HTTP layer

Built in step 5, 2026-10-10 to 2026-10-22, on branch `step-5`: Express 5, Zod 4, and 36 endpoints
over every function in `queries.ts`, each tested through HTTP with Supertest. The seven questions
raised in [`step-5-prep.md`](./step-5-prep.md) are answered here, by name.

### What a request goes through, in order

1. **Who is asking** — 401 without a live session. Until step 6, an `X-User-Id` header; section 15.
2. **Is every id in the path an id** — 404 for `abc`, before it can reach Postgres as `22P02`.
3. **May they** — 404 when the asker cannot see the project; 403 when they can but are not its
   Lead.
4. **Is the body right** — 400, with Zod's issues.
5. **The query runs** — and a refusal comes back as 404 or 409.

The order is part of the logic: an Associate is told they cannot do something before being told
their title is blank, and a test holds that order in place.

### `step-5-scope` — one endpoint at a time

Decided 2026-10-10, in place of the preparation's four endpoints and a step 5b. Each endpoint was
built test-first and committed alone, the later ones copying the shape of the first. Every function
in `queries.ts` that a person acts through has an endpoint; the purges and `createUser` do not —
the purges are a job, and creating a user belongs to step 6's registration.

### `stub-identity` — the `X-User-Id` header

The one piece of middleware that reads it puts the id on `res.locals.userId`, and every route reads
only that. It breaks section 13's rule — identity from the session, never from the request — on
purpose, in one place, because a constant could never be an Associate in a test. Step 6 replaces
the inside of that one function. *Accepted cost:* until then anyone who can reach the server can be
anyone, so it listens on `127.0.0.1` only. Logged as `stub-identity-trusts-any-id`.

*Replaced in step 6*, 2026-10-22, as planned: only the inside of that one function changed, and no
route did. Section 15.

### `error-kinds` — refusals carry a kind, not just words

`src/errors.ts` holds two classes: `NotFound`, when what was named does not exist for the asker, and
`Refused`, when it exists and a rule says no. `queries.ts` throws them with the same messages as
before, so every test that matches a message still holds; it knows nothing about HTTP. The error
handler, and only it, turns a kind into a status:

| Error | Status | Body |
|---|---|---|
| Broken JSON | 400 | "The request body is not valid JSON" |
| A body over 100 kB | 413 | "The request body is too large" |
| `NotFound` | 404 | "Not found" — the same words as a path that does not exist |
| `Refused` | 409 | the message, without the name of the function that refused |
| Anything else | 500 | "Something went wrong"; the whole error goes to the terminal |

One 409 for every refusal keeps the client to one case. The six messages that say "not found, or in
the wrong state" became `Refused`: by the time a request reaches them, the access check has already
answered for a project or account that does not exist.

*Not built:* the preparation mapped a database's own refusals too — `23505` to 409, `23514` to 400.
No test can reach either on purpose, so they still answer 500; `races-answer-500`.

### `permission-check` — asked in the HTTP layer, on each route's own line

`requireMember` and `requireLead` are named on the line of every route that touches a project. A
route that forgot its check shows it there in review, and if it reads `res.locals.project` anyway it
crashes rather than letting anyone in. They are generic functions rather than plain middleware,
because typed as plain middleware they made Express forget the types of the route's own path.

*Accepted cost:* it is a sign. `queries.ts` stays callable by anything; the HTTP layer is only the one
door users have. The check and the write are also two statements — `check-then-act-in-the-http-layer`.

### `one-place-for-project-access` — still `listProjectsForUser`, without a view

*Different from the preparation*, which proposed a view over memberships, `project_access`, as
migration `021` — a number that went to the member list's index instead. Instead the access check looks the project up in the asker's own project list,
which now carries their role in each. Who can see a project is still written once, in
`listProjectsForUser`'s `where` clause, and nothing needed a migration. Section 6's claim that this
rule "cannot move into a view" was therefore never tested, and stands.

*Accepted cost:* every project-scoped request loads the asker's whole project list —
`access-check-reads-whole-project-list`.

### A task's project is found through the task

Task and subtask paths name only the task or subtask: `/tasks/:taskId/status`,
`/subtasks/:subtaskId/notes`. The access check finds the project through it, with `findTaskProject`
and `findSubtaskProject`, both reading through the views. A request can never pass the check for one
project while acting on a task in another, which was the trap the preparation recorded for a path
like `/projects/1/tasks/9`. A deleted task, or one in a project being deleted, has no project to find,
and is 404.

### One path for each thing that changes

`PUT /tasks/:taskId/status`, `/notes`, `/priority`, `/due-date`, `/assignee`, `/position` — and the
same for subtasks — rather than one `PATCH` carrying any of them. Section 4 gives permission per field:
status and notes for any member, everything else for the Lead. One path per field makes that one
`requireMember` or `requireLead` per route, which reads as section 4's table does.

### Waiting things are small resources

A project's deletion is `POST` and `DELETE` on `/projects/:projectId/deletion`; an account's on
`/account/deletion`; today's completion of a routine is `PUT` and `DELETE` on
`/routines/:routineId/completions/today`. Undoing is always a `DELETE` of what was created, and the
client never names a moment: the path says "today", and the server decides which day that is.

### `response-shape` — lists wrapped, rows forwarded

*Different from the preparation*, which proposed building every response field by field. Lists are
wrapped, as it said — `{ tasks: [...] }` — so something can be added beside a list later without
breaking whoever reads it, and single things are wrapped the same way, `{ task }`. But rows leave as
the queries return them: `snake_case` keys, timestamps as ISO strings. The one table with something
to hide, `users`, is never returned whole — `listMembers` names its columns — so step 6's password
hash has no way out through what exists today.

*Accepted cost:* `project-type-drift` now reaches clients — a column added to a table reaches every
client the day it is migrated. Worth revisiting when step 7 shows what the frontend needs.

### `unknown-body-keys` — refused

Every body is a `z.strictObject`. A body naming something the server derives — `userId`,
`invitedByUserId`, a `projectId` beside a path that already names one — is a 400, and tests say so.

### `hypermedia` — answers carry data, not links

*Recorded 2026-11-21, after the fact.* This choice was made by default in step 5 and never
discussed: no preparation, review or decision mentioned REST, hypermedia or links in answers.

Taskco's API is a REST API at level 2 of the Richardson Maturity Model. Every thing has an address,
`/tasks/7`, and every request uses the method that matches what it does: `GET` shows, `POST`
creates, `PUT` changes, `DELETE` deletes. It is not fully RESTful in Roy Fielding's strict sense,
level 3: its answers carry data only. They carry no links saying what the asker may do next, or
where to send it.

So the web pages hold their own copy of what the server already knows. Two examples:

- **The rules:** the task page shows Delete when the asker's role is `"lead"`.
- **The addresses:** the page builds `/tasks/` and the task's id itself.

A fully RESTful answer would carry a delete link only for the Lead, and the page would show Delete
because the link is there.

*Why data-only stays the choice, had it been weighed:*

- Links pay off when many different clients share one API and cannot all change at once. Taskco has
  one client, its own pages, in the same repository, so a rule changed in both places is one commit.
- Links cost work on every answer: what this asker may do with each task in a list.
- React Router, Express and their guides all assume data-only answers.

*Accepted cost:* a rule such as "only the Lead deletes" is written twice — `requireLead` in `app.ts`,
and the role check in the page — and nothing keeps the two in step. If they disagree, the page shows
a button the server refuses. That is a confusing screen, not a hole: the server checks every
request whatever the page showed.

---

## 15. Authentication

Built in step 6, 2026-10-22, on branch `step-5`. Three decisions were Stjepan's, taken that day:
session cookies, Argon2id from Node itself, and logging in reopens an account being deleted. The
rest follow from them.

### Who is asking: a session, named by a cookie

Logging in creates a **session**: a row in `sessions` holding the SHA-256 hash of a random 32-byte
token, whose account it is, and when it ends — thirty days after it began. The token itself goes to
the browser in a cookie, `taskco_session`, and nowhere else. "Who is asking" hashes the token the
cookie carries and looks for a live session; finding none is 401, "Log in first".

The cookie is **HttpOnly**, so page scripts cannot read it and a script injected into a page cannot
steal it; **Secure**, so it travels only over HTTPS — which browsers, and `curl`, also allow for
`localhost` and `127.0.0.1`; and **SameSite=Strict**, so a request another site starts never
carries it, which is this app's defence against cross-site request forgery. Bodies are JSON as well,
which a form on another site cannot send. *Corrected 2026-10-24, after the step 5 review:* three
`POST`s have no body, and `SameSite` counts another app on `localhost`, or a sibling subdomain, as the
same site. A Fetch Metadata check was decided for them — section 16 — and built in slice 7a,
`1a9703d`.

*Rejected — a signed token (JWT):* nothing stored, so logging out cannot end it before it expires;
ending it early takes a list of revoked tokens, which is a sessions table again. And the client must
keep it somewhere page scripts can read, or in a cookie, where it gains nothing over a session.

*Rejected — keeping the raw token:* a copy of the database would then log anyone in. Migration `023`
makes that a lock: `token_hash` must be 64 hex characters.

**Logging out ends one session** — the one the request was sent with. The account's sessions on
other devices go on.

### Passwords: Argon2id, from `node:crypto`

OWASP's first choice, and Node 24.7 added it to `node:crypto`, so nothing is installed. The settings
are OWASP's minimum — 19 MiB of memory, two passes, one lane — about 40 ms per password on this
laptop. The stored string is the PHC format, `$argon2id$v=19$m=19456,t=2,p=1$<salt>$<hash>`: it
records the salt *and the settings*, so raising them later leaves every older password checkable.
That is section 5's rule about the invite expiry again — a value is only safe to derive if every
input is stored.

*Rejected — bcrypt:* a package to install, and it silently ignores everything past 72 bytes.

Migration `022` makes "only a hash" a lock: `password_hash` must start `$argon2id$`, so a password
cannot be stored as plain text by mistake. The column may be empty: an account with no password
cannot log in with one. That is every account the tests and `createUser` make, which keeps the
suite from spending 40 ms on every user it creates.

**Password rules**: 8 to 128 characters, nothing else — NIST's guidance, which asks for length and
against composition rules.

### What a login reveals

A wrong password, an email nobody has, an account with no password and one past its deletion date
all answer the same 401, in the same words — "The email or password is wrong" — and in the same
time: an unknown email is checked against a hash of nobody's password, so the answer is not faster.

*Accepted:* registering does reveal an account. `POST /users` with a taken address answers 409, "an
account already uses that email", because a sign-up form that pretends to succeed helps nobody.
Section 12's rate limit is the defence for both doors, and is not built.

### Logging in reopens an account being deleted

Decided 2026-10-22. Coming back is the undo, as most services do it: logging in inside the thirty
days clears the account's date and brings back the projects it leads, through `reopenAccount`.
Deleting an account **ends every one of its sessions**, so nothing logged in before the deletion
comes back with the reopening — a lost laptop's session included. And while it waits, the account has
no session that counts, so it cannot act at all.

*Consequence:* `DELETE /account/deletion`, built in step 5, could never be reached, and was removed.

*Rejected — log in only to reopen:* a session that every endpoint but one refuses is a third state
to check on every request, for a choice the login form can already ask.

### Not built

Changing or resetting a password, verifying an email address, and limiting how often someone may
try to log in. Each is an open item.

---

## 16. The frontend

Step 7. Prepared 2026-10-24 in [`step-7-prep.md`](./step-7-prep.md), which raised ten questions. Each
answer is recorded here as it is made.

### `who-writes-the-frontend` — the first of each kind by hand

Decided 2026-10-24, by Stjepan. **Stjepan writes the first of each kind of thing; Claude writes the
copies.** A kind is a concept met for the first time. In slice 7a they are:

- a component that shows what it is given;
- one that keeps state;
- a route;
- a loader that fetches;
- an action that submits a form — added when 7a was specified, in [`step-7a.md`](./step-7a.md),
  since Data mode brings it;
- a SASS module;
- a component test.

For a first, Claude specifies it and explains the concept, with `path:line` for each piece, and
Stjepan types it — test first, as every piece has been built. The suite and the type check run
before it is committed. Every later thing of a kind already met is Claude's, test-first and one
commit per idea, for Stjepan to review, as since 2026-10-22.

*Why:* React, TypeScript and SASS are learning targets, and a concept is learned by writing it once;
the fifth copy teaches nothing the first did not. It is how step 5 began: `GET /projects` was typed by
hand, and `GET /routines` and `GET /invites` were its copies.

*Rejected — typing every line:* the most learning per line, and the slowest, on the largest step. The
reason the way of working changed on 2026-10-22 still holds.

*Rejected — Claude writes it all:* reviewing React without having written any is harder than
reviewing SQL was.

### The other nine, decided 2026-10-24

Stjepan took each recommendation in [`step-7-prep.md`](./step-7-prep.md), which holds the reasoning,
the alternatives, and the runs behind them. What was decided:

- **`api-origin` — one origin, the API under `/api`.** In development, Vite's proxy sends `/api` to
  the server, and `server.ts` mounts the app at `/api`. The path in the browser is the path the
  server routes, and the tests, which import `app`, do not change. *Carried into hosting:* the built
  frontend and the API are served from one origin. *Rejected — CORS:* an allow-list, credentials on
  every call, and a cookie that stops working the day the two sit on different sites.
- **`request-origin-check` — Fetch Metadata, first in the pipeline.** A request that changes
  something — any method but `GET`, `HEAD` and `OPTIONS` — carrying a `Sec-Fetch-Site` other than
  `same-origin` is refused with 403. A request without the header passes. It closes
  `bodyless-posts-trust-samesite-alone`. *Accepted cost:* a browser too old to send the header has
  `SameSite` alone.
- **`step-7-scope` — seven slices, each specified when it is reached.**

  | Slice | What a person can do |
  |---|---|
  | 7a | register, log in, see and create projects |
  | 7b | tasks |
  | 7c | subtasks |
  | 7d | dragging |
  | 7e | invites, members and delete mode |
  | 7f | routines |
  | 7g | deleting an account |
- **`frontend-layout` — a `web/` folder in this repository**, with its own `package.json`,
  `tsconfig.json`, Vite and Vitest setup. The root stays the API, and its Vitest config collects only
  `src`'s tests. *Rejected:* npm workspaces, for now; a second repository.
- **`routing-and-loading` — React Router in Data mode**, with `fetch` underneath. Routes declare
  loaders and actions; loading is not an effect. TanStack Query stays where section 11 put it.
  *Rejected:* Declarative mode, where every screen hand-manages its own loading; Framework mode, for
  the reason Next.js was rejected.
- **`wire-types` — a hand-written file of the types the API sends**, in `web/`. Ids and timestamps
  are strings, and a due date is a named alias of `string`. Section 11's "written once" does not
  hold at the wire, where every `Date` becomes text. *Accepted cost:* a renamed column breaks the
  frontend silently. Zod at the boundary is the step up if that bites.
- **`refusal-words` — every refusal carries a stable code.** `Refused` gains a code beside its
  message, the error handler sends `{ error, code }`, and the frontend turns codes into its own
  words, with one general sentence for a code it does not know. The browser also checks the form
  rules it can — eight characters for a password, a name that is not blank — in its own words. Zod
  stays the server's check.
- **`delete-mode-screen` — a banner, and no tasks.** The Lead's page for a project being deleted says
  when, and offers "Undo" and "Delete now". Section 6's "the Lead can still read it" waits for
  export, which is what reading is for.
- **`frontend-tests` — component tests**, in Vitest with `jsdom` and Testing Library, written first,
  for anything with behaviour, with `fetch` replaced by a stand-in. Each slice ends with its flows
  checked by hand in a browser. End-to-end is reconsidered at 7g. *Not taken up at 7g, 2026-11-20:*
  nothing was decided, and the question is carried into deployment's preparation.

**Built in slice 7a**, 2026-10-24 to 2026-11-03, on branch `step-7a`: `api-origin`,
`request-origin-check`, `frontend-layout`, `routing-and-loading`, `wire-types`, `refusal-words` and
`frontend-tests`, for registering, logging in, and seeing and creating projects. `delete-mode-screen`
waits for slice 7e. What each file does is in the reference, under step 7a.

### Where a rule is checked, on a screen

Decided 2026-10-24, with duplicate project names (section 3). Two kinds of rule, two places:

- **A rule the browser can check from what it already has** — a blank name, a password under eight
  characters, or a name that matches one already on the dashboard — is shown while typing, or on
  submit, with no request.
- **A rule only the server can answer** — an email already taken, a project being deleted — is
  answered after submitting, by the server, which is the only one that knows for sure. Another
  device may have changed things a second earlier.

**The duplicate-name hint is the first of the first kind that does not refuse.** As a new project's
name is typed, `NewProject` compares it with the names in the dashboard's list, ignoring case and
surrounding spaces. On a match it says "You already have a project called Garden." The Create button
still works. Slice 7a, piece F6. *Decided 2026-11-02, by Stjepan:* once a name is sent, the form
closes, as Cancel does; left open, it kept the name just created, and the hint showed at once.

### A browser that names no timezone

Decided 2026-11-03, by Stjepan, while slice 7a was checked in a browser. Section 8 defaults the
timezone from the browser at signup. A browser can name none: this machine is set to *British
Columbia Standard Time*, a Windows zone too new for the timezone data in Node and in Chromium, and
`Intl` gives `undefined`. Registering sent no timezone, and the API refused the body.

**When the browser names no zone, the register page asks.** It says the browser doesn't say which
timezone you're in, and shows every zone the browser knows, with a guess from the clock at the top
and chosen already: "UTC-8 (a guess from this computer's clock)", sent as `Etc/GMT+8`, its sign
reversed as the timezone database writes it. Whatever is chosen is sent. A browser that names its
zone asks nothing.

*How it got here.* The first answer, the same day, was the guess alone, sent without asking. The
7a review found it wrong from the start on this machine: the timezone data that cannot name the zone
also puts the browser's clock an hour behind Windows', so the guess was `Etc/GMT+8` where
`America/Vancouver`, UTC−7, was right. Nothing in the browser can see the right offset, so Stjepan
chose the list — item 1 of [`step-7a-review.md`](./step-7a-review.md),
`clock-timezone-follows-a-wrong-clock`.

*Rejected — the guess alone:* wrong here, and nothing could change it afterwards until
`no-timezone-change`. *Rejected — UTC:* simplest, and "today" would start at 5pm here.

### Slice 7b — three decisions

Decided 2026-11-05, by Stjepan, each as recommended, while [`step-7b.md`](./step-7b.md) was
specified.

- **`no-renaming` — the Lead may rename a task and a project.** One function and one endpoint each,
  no migration, refused like every other writer while the project is being deleted. A typo should
  not mean deleting and creating again. Subtasks wait for 7c, where they first appear on screen.
  *Rejected — tasks only:* a project's name has typos too. *Rejected — no renaming:* the cost of a
  typo is the whole task, its notes and its subtasks.
- **A task is changed on its own page**, `/projects/:projectId/tasks/:taskId`, opened from the list
  and shown under it. Each field saves on its own, as the API's endpoints do. *Rejected — controls
  in every row of the list:* quicker to reach, crowded with five fields, and 7c's subtasks would
  need a home anyway.
- **The warning before a task's date clears subtask dates waits for 7c**, with the subtask rule's
  "not before today". Both are about subtasks, which a person first sees in 7c. *Accepted cost:*
  until then, moving a task's date earlier clears its subtasks' later dates without asking, as the
  API always has.

**Built in slice 7b**, 2026-11-05, on branch `step-7b`: a project's page and a task's page, renaming
for the Lead, and each of a task's fields changed in place. Two choices made while building, for
Stjepan's review:

- **A choice saves at once; typed text waits for a button.** Status, priority and assignee save the
  moment one is picked. The due date, the notes and a new name have a Save button: a date box
  reports every digit of the year as it is typed, so saving on change would send 0002, 0020 and
  0202 on the way to 2026.
- **A task id not in the list shows the project, with "There's no task here."** under the list,
  rather than the whole page's "There's no page here.": the task page reads the project's data and
  has no loader of its own to throw a 404 from.

### Slice 7c — two decisions

Decided 2026-11-05, by Stjepan, each as recommended, while [`step-7c.md`](./step-7c.md) was
specified.

- **Reordering subtasks waits for 7d**, with dragging, which tasks get there too, so subtasks stay in
  the order they were created until then. *Rejected — up and down buttons now:* a second way to move
  things, and a backend addition, a slice before the first. `no-subtask-moves` moves to 7d.
- **The Lead deletes a task or a subtask, after a confirm, from 7c.** Deletion is soft — section 7 —
  so a trash to restore from can come later. *Rejected — not yet:* until then a mistake could only be
  renamed, and a task has room for fifty subtasks.

**Built in slice 7c**, 2026-11-05 to 2026-11-06, on branch `step-7c`: a task's subtasks on its page,
New subtask, a subtask's own page, asking before a task's date clears subtask dates, and deleting.
Choices made while building, each accepted by Stjepan on 2026-11-06:

- **Every date asks, not only an earlier one.** The action does not know the task's old date, and a
  task with no date can clear subtask dates when it is given one, so any date is counted first. A
  date that clears none saves at once, at the cost of one more request. An emptied date, TBD, asks
  nothing: it sets no limit.
- **The question stays the server's.** The page holds the task's subtasks and could count them
  itself, but which dates a new date clears is decided in one place, `setTaskDueDate`, and
  `countSubtaskDatesCleared` is held equal to it by a test. So the action asks the server, and
  Save anyway is the same form sent again with `confirmed`.
- **Deleting asks in the browser.** Nothing is counted, so the question needs no server: the button
  opens it, and Delete sends the form with the method `DELETE`, which the page's action reads. It
  then goes up a page, a task to its project and a subtask to its task. "Its subtasks go with it"
  is said only when the task has some.
- **Cancel holds the focus while Delete asks**, so Enter does not delete, and the button takes the
  focus back after, as New project does.
- **A page folder keeps its tests in `tests/` and its styles in `style/`**, Stjepan's, 2026-11-06,
  for readability. `account/`, `api/` and the `.test.ts` files stay beside what they test.

### Slice 7d — four decisions

Decided 2026-11-06, by Stjepan, each as recommended, while [`step-7d.md`](./step-7d.md) was
specified.

- **Classic dnd-kit**: `@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0 and `@dnd-kit/utilities`
  3.2.2, pinned exactly. *Rejected — `@dnd-kit/react` 0.5.3:* still before 1.0, and changing month to
  month.
- **A row is dragged by a handle**, not by the whole row, since its title is a link. *Rejected — the
  whole row:* a press on the title would have to be told apart from a drag.
- **The new order shows at once** while a move is on its way, and otherwise the server's, as a
  choice has since 7b. A refusal puts the row back. *Rejected — waiting for the server:* the row
  would jump back, then forward.
- **dnd-kit was tried before 7d was specified**, in a throwaway copy of `web/`, downloaded into it
  only and deleted afterwards. Stjepan installs it in the project as 7d's first piece.

**Built in slice 7d**, 2026-11-06 to 2026-11-08, on branch `step-7d`: the Lead drags a project's
tasks, and a task's subtasks, to a new place by a handle, with the mouse or the keyboard. Choices
made while building, for Stjepan's review:

- **The handle has a column of its own, "Move"**, Stjepan's, in F2, so the title's column holds the
  title alone. *Rejected — the handle inside the title's cell:* the same table for both roles, but
  two things to press in one cell.
- **The drag pieces are shared, not copied.** The row with its handle is `SortableRow`, in
  `tasks/`; the neighbours a drop sends, `neighboursAfterDrop`, and the order shown while a move is
  on its way, `inOrderSent`, are in `tasks/order.ts`; the rows' sizes in a test are
  `testing/rowSizes.ts`. Both lists use them, so the two cannot drift apart, and their styles are
  written once. The spec said copies; F2's `TaskRow` became a `SortableRow` around `TaskCells`.
- **A drop works out its neighbours from the order shown**, not the server's, so a second move made
  while the first is on its way names the rows the Lead can see.
- **A refused move is said above the list**, in Taskco's words, as a field's refusal is said by the
  field. The row goes back by itself when the page's data reloads, since the order shown is the
  server's once nothing is on its way.
- **A screen reader hears five things, by title:** picked up, over another row, dropped over one or
  where it was, and put back; nothing for a row over itself, which it is the moment it is picked up.
  The words are `dragWords` in `tasks/words.ts`, built from any rows with an id and a title.
- **An Associate's table has no Move column and no `DndContext`**: the API refuses their move, so
  nothing on the page offers one. Its test checks what an Associate sees, not that dnd-kit is
  absent: dnd-kit draws its screen-reader text a moment after the page, so a check that it never
  appears could pass before it had the chance to.
- **A row slides by `translate`, in a list that only moves up and down.** `CSS.Translate` moves a
  row; `CSS.Transform` would also stretch it to the height of the row it is over, and rows differ in
  height when a title wraps. `verticalListSortingStrategy` moves rows up and down only. In a browser,
  a lifted row's cells kept their widths.
- **The lifted row is drawn above the others** with a shadow, `position: relative` and a `z-index`;
  the handle is a grey grip with a hand for a cursor and a focus ring for the keyboard, in
  `tasks/style/SortableRow.module.scss`.

**Built in slice 7e**, 2026-11-14 to 2026-11-19, on branch `step-7e`: invites, accepting and
declining them, removing a member and leaving, handing a project over, and deleting a project with
its banner. Choices made while building:

- **"Delete now" is in the question, not the banner.** `delete-mode-screen` above says the banner
  offers it, but `DELETE /projects/:projectId` refuses a project already in delete mode, and Delete
  mode in section 6 puts it in the confirmation. When asked, the Lead chooses Delete in 30 days,
  Delete now, or Cancel; the banner offers Undo alone. *Rejected — the banner's Delete now:* a
  change to `deleteProjectNow`, for a second way to reach what the question already offers.
- **Invites show above the projects, on `/`**, not on a page of their own: they are few, and
  short-lived.
- **Removing and leaving are one request and one component, `Delete`**, which gained three optional
  props rather than being copied. The Lead sees Remove beside everyone but themselves; anyone else
  sees Leave project beside their own name alone.
- **Handing over asks first**, naming who leads next and what becomes of the old Lead, since only
  the new Lead could hand it back. It is hidden when nobody else is in the project.
- **A project being deleted asks the API for nothing** beyond what `GET /projects` already says: its
  page is the banner, built from `deletion_scheduled_at`, with the day in the Lead's own timezone.
- **The invite field is labelled "Invite by email", not "Email"**: older tests find the login page
  by a field called Email.
- **Tests written before invites still pass** through `unlessListed` in `standInApi`, instead of six
  test files each gaining an answer for `GET /invites`.

**Built in slice 7f**, 2026-11-19 to 2026-11-20, on branch `step-7f`: the routines page, creating a
routine, and marking one done today or undoing it. Choices made while building:

- **A streak is one request per routine, all sent at once.** `GET /routines` carries no streak, and
  the page asks `GET /routines/:routineId/streak` for each. A person keeps a handful, and nothing
  on the server changed. *Rejected — the streak inside `GET /routines`:* one request, but a change
  to `listRoutines` and its tests, for a saving nobody would see yet.
- **Routines have their own page, `/routines`, reached from the header**, where Projects is now a
  link too. *Rejected — routines on `/`, beside the projects:* section 9 calls them a separate
  surface, and `/` already holds invites and projects.
- **Done is offered only on a day the routine is for.** The API takes a completion on any day, and
  keeps it, but the streak does not count it; a button there would promise something it does not
  do. Undo shows whenever today is done.
- **A new routine starts ticked for every day**, so the shortest way through is a name and Create.
- **No editing or deleting** a routine: the API has neither, `routines-cannot-be-edited-or-deleted`.

**Built in slice 7g**, 2026-11-20, on branch `step-7g`: the Account page, handing each project the
person leads to a member, and deleting the account. With it, every flow in this design that has an
endpoint has a screen. Choices made while building:

- **The Account page is reached from the email in the header**, which already named the account.
- **Handing over from the Account page keeps the person on as an Associate.** If they keep the
  account after all, nothing is lost; if they delete it, `deleteAccount` ends that membership with
  the rest. *Rejected — leaving at once:* the same end if they go, and a membership lost if they
  change their mind.
- **No "delete this project" on the list.** Section 6 offers transfer or delete per project, but a
  project not handed over goes into delete mode with the account anyway, on the account's date, and
  comes back with it if the person logs in again. A project the person wants gone at once has its
  own Delete now, on its page.
- **After deleting, the person lands on `/login`**, since every session has ended. Nothing there
  says the account was deleted: the page they just left said what would happen, and logging in
  within thirty days is the way back.

---

## 17. Deployment

Step 8. Prepared 2026-11-20 in [`step-8-prep.md`](./step-8-prep.md), which raised ten questions and
holds the reasoning, the alternatives, and the rehearsal behind each. Each answer is recorded here
as it is made.

### `hosting` — a rented Linux server

Decided 2026-11-20, by Stjepan, as recommended. Taskco runs on a small rented Linux server (a VPS)
under Docker Compose, as the database does on this machine. There are three containers: Postgres,
the API, and Caddy in front for HTTPS.

*Why:* step 8 is Docker part 2 by the learning path's own plan, and real-world use is optional, so
the choice that teaches most wins, at about the price of the others. Production also runs the same
`postgres:18.6-trixie` image as this machine, with the same 487 timezone names.

*Accepted cost:* the server's upkeep is Stjepan's — system updates, the firewall, backups, and a
restore that works.

*Retreat clause:* if setting the server up fights back for more than an evening, Render takes the
same image, with its own Postgres.

*Rejected — a container platform* such as Render, Railway or Fly.io: about twice the monthly cost,
and nothing learned about servers, production Compose or backups. Its Postgres version and timezone
names would be the platform's.

*Rejected — Vercel:* Express would run as functions, so `server.ts` would change shape, and Docker
part 2 would disappear.

The provider is chosen when the server is rented, in slice 8c. The preparation priced Hetzner's
smallest server.

### `address` — a new domain, for Taskco alone

Decided 2026-11-20, by Stjepan. The preparation recommended a subdomain of a domain he already owns.
Taskco gets a domain of its own, which Stjepan buys. One DNS record points it at the server, and
Caddy fetches the certificate for that name.

*Accepted cost:* a yearly fee, and one more account to keep, at the registrar.

*Rejected — a subdomain of a domain already owned:* free, and one record at a provider already in
use.

The name and the registrar are chosen when it is bought, before slice 8c. The cookie needs no change
for it: it names no domain, so it belongs to whichever address set it.

### `who-serves-the-frontend` — Express

Decided 2026-11-21, by Stjepan, as recommended. Express serves the built frontend from `web/dist`,
and Caddy only does HTTPS and passes every request on. A request goes:

1. to the API, for anything under `/api`, as today;
2. then to a file in `web/dist`, if one has that path;
3. then, for an address with no file extension, such as `/projects/7`, to `index.html`, so React
   Router draws the page.

Anything else is a 404. That is the cure for a trap the preparation ran: a catch-all answered a
missing `/assets/…` file with the page, which breaks a browser still holding the last version.

*Why:* one image is the whole app. It runs the same behind Caddy, on Render if the retreat clause is
used, and in a Supertest test.

*Accepted cost:* Node hands out files more slowly than Caddy. That is invisible at this size.

*Rejected — Caddy serves the files:* the built files would have to reach Caddy's container, through
a second image or a volume both share.

### `the-image` — only what runs Taskco

Decided 2026-11-21, by Stjepan, as recommended. One image, built by a Dockerfile in three stages:

1. **The API is compiled.** `tsc` uses a `tsconfig.build.json` that leaves out `src/**/*.test.ts`
   and `src/testing`.
2. **`web/` is built** with `vite build`.
3. **A clean stage** installs only the runtime packages — Express, `pg`, Zod and `dotenv`. Then it
   takes the compiled `dist/`, `migrations/` and `web/dist` from the stages before.

The image runs as its `node` user, not as root, with `node dist/server.js`.

- **Node is pinned to `node:24.15.0-trixie-slim`.** A dependency of `jsdom` asks for Node 24.15,
  and `trixie` is the Debian release the Postgres image uses. This machine moves to 24.15 as well.
  *Noted 2026-11-25, by the [pre-deployment review](./pre-deployment-review.md):* this machine runs
  24.22.3, past 24.15, so the pinned image is older than the Node every test runs on —
  `image-node-older-than-this-machine`, for Stjepan's decision.
- **`package.json` gains `build` and `start`**, so the same commands work outside a container.
- **A `.dockerignore` keeps out** every `node_modules` and `dist`, the `.env` files, `.git` and
  `docs`.

The preparation's trial built this shape, on Node 24.14.1, at 352 MB.

*Rejected — one stage holding everything:* TypeScript, `tsx`, Vite and the test libraries would ship
to production, making a larger image with more to keep updated, for nothing that runs.

### `deploying-a-version` — automatically, when `main` is pushed

Decided 2026-11-21, by Stjepan: "I want any changes and updates to be made when GitHub is updated.
I don't want to import files manually." The preparation had recommended building on the server by
hand, three commands at a time.

A GitHub Actions workflow, in `.github/workflows/`, runs on every push to **any branch**:

1. **It tests.** On a fresh machine, with a Postgres service container of the same image, it runs
   both test suites, both type checks, and `web/`'s build. A branch shows passed or failed on
   GitHub before it is merged. *Added the same day, by Stjepan:* "test every branch".
2. **It stops if anything fails.** On `main`, the server keeps the version it has, and GitHub
   reports the failure.
3. **On `main` only, if everything passes, it deploys.** It logs in to the server over SSH and runs
   the same three steps a person would: `git pull`, then `docker compose build`, then
   `docker compose up -d`. The one-shot `migrate` service applies any new migration before the new
   API starts.

*What follows:*

- **Pushing to `main` is releasing.** The way of working is: build on a slice's branch, push it, see
  it pass on GitHub, merge it into `main`, push. Everyone using Taskco has the new version on their
  next page load. A branch deploys nothing until it is merged into `main` and pushed.
- **CI is no longer optional.** It is the gate in front of every deploy, so the preparation's
  optional slice 8e moves into step 8 proper. Question 10 still asks about the check after a
  deploy.
- **The image is built on the server**, from the pulled code, so no registry is needed.

*Accepted cost:* GitHub holds a key that can log in to the server. It is a separate `deploy` user's
key, kept in the repository's secrets, and that user can do nothing but run Compose in Taskco's
folder. The server's `.env`, with the production passwords, never goes to GitHub.
*Noted 2026-11-25, by the [pre-deployment review](./pre-deployment-review.md):* "nothing but run
Compose" holds only if the server makes it so. Running Compose takes the Docker socket, which is as
good as root, so the key does only that when `authorized_keys` ties it to one deploy script —
`deploy-key-is-as-good-as-root`, for 8c.

*Rejected — building on the server by hand:* the preparation's recommendation, and what Stjepan
ruled out.

*Rejected — building the image in GitHub Actions and pushing it to a registry for the server to
pull:* the server would download a finished image instead of building one, at the price of a
registry and its login on both sides. Worth it if building on the server ever proves too slow.

### `secrets-on-the-host` — new passwords, on the server only

Decided 2026-11-21, by Stjepan, as recommended.

- **New passwords for production**, generated, of letters and digits only. Docker part 1 found that
  `$` breaks Compose, and `@`, `:` and `/` would break `DATABASE_URL`.
- **They live in a `.env` beside `compose.yaml` on the server**, readable only by its owner. They
  are never in git, and never on this machine. GitHub holds only what deploying needs: the `deploy`
  user's key and the server's address.
- **The production database is called `taskco`.** Its name ends in neither `_test` nor `_dev`, so
  the tests' guard refuses it, and so will the seed's, once slice 8a gives the seed one.
- **`taskco_app`'s password is written once on the server.** `compose.yaml` builds `DATABASE_URL`
  from `TASKCO_APP_PASSWORD`, which closes `app-password-written-three-times` for production. This
  machine keeps its three copies.

### `before-it-is-reachable` — what changes in the code first

Decided 2026-11-21, by Stjepan, in parts.

**Ten changes, all in slice 8a**, made and tested on this machine before any server exists. Taken
as recommended:

| Item | The change |
|---|---|
| `server-listens-on-localhost-only` | `HOST` and `PORT` from the environment, with today's values as the defaults |
| `no-health-check` | `GET /api/health`, above the mount, answering 200 once `select 1` does |
| `server-dies-when-the-database-goes` | a listener on the pool's `error` that logs it |
| `no-shutdown-on-sigterm` | on `SIGTERM`: stop taking requests, finish the open ones, close the pool, exit |
| `seed-has-no-guard` | the seed refuses a database whose name does not end in `_dev` |
| `nothing-serves-the-built-frontend` | `who-serves-the-frontend`, above |
| `no-production-start` | `the-image`, above |
| `dependency-advisories` | `zod` 4.6.7 and `body-parser` 2.4.0 through the lock file; `vite` 8.3.8, pinned in `web/` |
| `session-cookie-has-no-host-prefix` | the cookie becomes `__Host-taskco_session` |
| `trust proxy` | set from the environment: `1` behind Caddy, off on this machine |

**A password may not be the email.** Added by Stjepan the same day. Registering refuses a password
equal to the account's email, compared ignoring case, with a code of its own. The server checks it,
and the register page checks it too, in its own words. Registering is the only place a password is
set today. A future password change gets the same check.

**The login limit**, decided by Stjepan the same day:

- Each wrong password adds one to a count, kept on the server.
- The eighth wrong password starts a fifteen-minute lock.
- During the lock, every login is refused, the right password too, or the lock would protect
  nothing. The answer is 429, with the code `too-many-attempts` and a `Retry-After` header.
- After the fifteen minutes, the count starts again from zero.
- A successful login clears the count.

*Decided 2026-11-26, by Stjepan, after the [pre-deployment review](./pre-deployment-review.md):*
**a login counts as it arrives**, before its password is checked. Counted only once a password was
found wrong, 40 ms later, a hundred logins sent at once would all find the count at zero, and all be
checked. So every login adds one as it arrives, and the ninth is refused while the first eight are
still being checked. A right password then clears the visitor-and-email count, and takes back the
one it added to the email-alone count, so the owner's own logins never count towards fifty.
*Rejected — counting after the check:* the plan as first written; a script sending its guesses all
at once would go around the lock. `login-limit-counts-after-the-hash`.

**Two counts**, decided by Stjepan the same day, as recommended:

- **By visitor and email together:** the eight-in-fifteen-minutes limit above. One connection
  guessing at one account is stopped, and the account's owner, on their own connection, is not
  locked out by it.
- **By the email alone:** fifty wrong passwords for one email within an hour, from any number of
  visitors, lock that email for fifteen minutes for everyone. Only a large attack, from many
  connections at once, reaches it. A stranger cannot lock someone out casually: they would have to
  get through eight-at-a-time from many addresses.

*Rejected — the email alone, at eight:* anyone who knows an address could lock its owner out at
will.

*Rejected — visitor and email alone:* an attacker with many connections gets eight tries from each.

*Noted 2026-11-25, by the [pre-deployment review](./pre-deployment-review.md):* the preparation
also counted failed logins by visitor alone, and neither count above takes its place: one password
tried against many emails is one try per email, and reaches neither. Nothing here rejects it —
`login-limit-misses-one-password-many-emails`, for Stjepan's decision. The same review found three
more things P11 and P12 should settle before they are built: `login-limit-counts-after-the-hash`,
`ipv6-visitor-is-many-addresses` and `limit-counts-never-swept`.

**A third count, by the visitor alone**, decided 2026-11-26, by Stjepan, after the review: fifty
logins with a wrong password from one visitor within an hour lock that visitor for fifteen minutes,
whichever emails they tried. Like the other two, a login counts as it arrives, and a right password
takes its own one back. A locked visitor gets the same 429 and `too-many-attempts`. So a list of
leaked email-and-password pairs, tried once each from one address, stops at fifty.

*Accepted cost:* people behind one address — an office, a phone network — share this count. Fifty
wrong passwords in an hour from one place is far more than people mistyping.

*Rejected — no third count:* the gap the review found, `login-limit-misses-one-password-many-emails`.

**What counts as one visitor**, decided 2026-11-26, by Stjepan, after the review. An IPv4 address
counts whole. An IPv6 address counts by its first half, its first 64 bits: a home connection is
given a block of IPv6 addresses whose first half is fixed, and its devices choose the second half
freely. Counted whole, each new second half would start from zero, and no limit would hold. An IPv4
address written in IPv6's form, `::ffff:93.184.216.34`, counts as `93.184.216.34`. It holds for all
four counts: the three for logins and the one for new accounts.

*Accepted cost:* everyone in one IPv6 home shares a count, as everyone in one IPv4 home already
does.

*Rejected — no IPv6 record for the domain:* the counts would need no change, and would break
quietly the day the record is added. `ipv6-visitor-is-many-addresses`.

**Hand-written**, decided by Stjepan the same day, as recommended. The two counts — three since
2026-11-26 — are kept in the server's memory, in a `Map` each, and cleared as their windows pass, as passwords and cookies were
done without a package. A restart, every deploy included, forgets them. With one server process,
that is harmless.

*Rejected — `express-rate-limit`:* the usual choice, but two counts and a lock that refuses even the
right password need more configuration than its examples show, and it hides the idea.

**As built in 8a**, 2026-11-30. Four details the decisions left open:

- **A login that must wait is counted nowhere.** Otherwise one locked visitor could go on guessing
  until the email's own count reached fifty, and lock its owner out.
- **A window starts at its first attempt**, and the count starts again when it ends. *Accepted cost:*
  seven late in one window and seven early in the next are fourteen in under fifteen minutes.
- **A login the server could not check** — the database was down — is taken back from all three.
- **An email is counted by what Postgres's `lower()` makes of it**, `emailKey`, so a spelling with İ
  for i is the same email.

Registering past the limit answers `too-many-accounts`, not `too-many-attempts` as decided below: a
code names one reason. Decided 2026-11-30, by Stjepan, with a timer that sweeps old counts.

**New accounts: five per visitor per hour**, decided by Stjepan the same day, as recommended.
`POST /users` counts by the visitor's address, in the same hand-written way, and the sixth within an
hour is refused with `too-many-attempts`. It stops a program filling the database, and slows anyone
using registering to find which emails have an account — the defence that
`registration-reveals-accounts` was accepted on.

**Four missing features are built before Taskco goes online**, decided by Stjepan the same day. The
preparation had recommended going online without them, since use is optional. Stjepan: "All four
should be built."

| Item | What it needs |
|---|---|
| `no-timezone-change` | one function, one endpoint, and a field on the Account page. No migration |
| `export-not-built` | design section 12's first question, how a CSV flattens tasks and subtasks, answered first. Then an endpoint and a button for the Lead, meeting `lead-cannot-read-tasks-in-delete-mode` on the way |
| `no-password-change-or-reset` | changing a password while logged in, which needs the old one and no email. Resetting a forgotten one, which needs email: a one-time code, stored hashed like a session token, in a table of its own — a migration |
| `email-not-verified` | a code sent to the address, and a date on `users` once it is used — a migration. What an unverified account may do is decided with it |

*What follows:*

- **Taskco sends email**, which section 10 deferred. That means an email-sending service, and
  records on the new domain proving its mail is genuine. Which service is chosen when that slice is
  prepared.
- **Revised the same day, by Stjepan: online in two stages.** The ten changes are about safety, and
  must come before Taskco is reachable. The four features are about completeness for real users.
  1. **Online, for Stjepan only.** Slice 8c puts Taskco on the server, with the ten changes in.
     That is where Docker part 2, the server, HTTPS and the automatic deploys are proven.
  2. **The four are built while it runs**, as slices of their own, each prepared and typed as step
     7's were. Each goes live by itself once merged into `main`. The two that send email need the
     domain and the server anyway.

  Taskco opens to other people only once all four are live.

- **Stage 1 is locked**, decided by Stjepan the same day, as recommended. Caddy asks for a username
  and password, the browser's own basic-auth box, before anything is shown. Only Stjepan has it,
  and Caddy keeps it hashed. Keeping the address private would not be enough: every certificate is
  published in public logs, and programs visit new sites within hours. The check after a deploy
  sends the same credentials, from GitHub's secrets. Opening Taskco means deleting the lock from
  the Caddyfile.

**Invites and lengths**, built 2026-11-30, after Stjepan asked for the safety fixes. The numbers are
Claude's, for his review: twenty invites an hour for one person, answering section 12's second
question with a simple count rather than one of distinct addresses; names up to 100 characters, titles
200, notes 10,000. *Accepted cost:* text already longer stays, and is refused only when saved again.

**Three of the four features, as built**, 2026-11-30, before the first deploy rather than after it,
decided by Stjepan that day, with the layout and the logging out below.

- **Export is one row for each task and one for each subtask**, under its task, in the list's order. A
  `Type` column says which, and a subtask's `Task` column names its parent. *Rejected — one row for a
  task, its subtasks in one cell:* shorter, and it cannot be sorted or filtered. A cell a spreadsheet
  would run as a formula starts with an apostrophe.
- **A new password logs the account's other devices out**, and keeps the one it was changed from. It
  asks for the current password, with eight guesses in fifteen minutes, counted by account. A login
  with the old password that overlaps the change gets no session.
- **A new timezone** is converted from an old name, as registering does. "Today" and every streak
  follow it at once, the cost section 9 already accepted.

Resetting a password and checking an address wait for email.

### `purge-schedule` — a timer inside the API

Decided 2026-11-21, by Stjepan, as recommended. The API runs `purgeDeletedProjects`,
`purgeDeletedAccounts` and `purgeExpiredSessions` once when it starts, then every twenty-four hours,
and logs what each removed. That is section 6's "a timer … calls the same function". `npm run purge`
stays, for running it by hand. Built in slice 8a.

- **Every deploy purges**, since it restarts the API. That also makes up for a restart that cut a
  day short.
- **With one process, two purges never overlap.**
- **`gone-account-still-holds-its-address` is accepted.** An account past its date keeps its email
  reserved for at most a day longer, until the next purge. Nobody can register that email
  meanwhile; nothing else follows from it.
- **Expired invites,** which section 12 says the same purge should take, still wait.

*Rejected — the server's cron, running the purge in a one-off container every night:* one more thing
to set up and look after on the server, outside the image, for the same result.

### `backups` — a nightly dump, kept off the server, and a restore rehearsed

Decided 2026-11-21, by Stjepan, as recommended. Built in slice 8d.

1. **Every night, `pg_dump`** copies the `taskco` database from the `db` container into one file
   on the server. A dump is consistent while Taskco runs. The last fourteen nights are kept.
2. **Each night's file is copied off the server automatically**, to a separate storage service. A
   copy that stays on the server dies with it. The service is chosen when 8d is built.
3. **The restore is rehearsed once:** a night's file is loaded into a throwaway container, and
   logged in to. A backup is not proven until it has been restored.

*Rejected — the provider's whole-server backups instead:* they copy the disk, so a database caught
mid-write may need repair after a restore. They may still be added beside the dump.

### `checks` — the live site checked after every deploy

Decided 2026-11-21, by Stjepan, as recommended. CI was settled by `deploying-a-version`: every branch
is tested, and nothing deploys unless its tests pass. What is added here is the moment after a
deploy.

- **The deploy job checks the live site.** Through Caddy's password prompt, it asks
  `/api/health`, logs in as an account kept for this check, asks `GET /api/account`, and logs out.
  A failure is reported by GitHub. The account's password and the prompt's are in GitHub's secrets.
- **No automatic rollback.** A failed check means the new version is already live. It is fixed
  forward: a fix pushed to `main` deploys over it.
- **No Playwright yet.** Section 16 put end-to-end testing off to 7g, and it is put off again: a new
  tool with browsers of its own, for a project whose flows are checked by hand at each slice's end.

With this, all ten of the preparation's questions are decided.
