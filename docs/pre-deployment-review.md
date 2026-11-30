# Before deployment — review

Written 2026-11-25, of `main` at `98b040b`, after slice 8a was specified in
[`step-8a.md`](./step-8a.md) and before any of it is built. Stjepan asked for every doc and every
file to be read for inconsistencies, issues and bugs left out, before Taskco leaves this machine. It
reads the code against the docs, and 8a's plan and design section 17 against what a server on the
internet will meet.

**This file does not track status.** Whether an item is still open is answered in
[`open-items.md`](./open-items.md), by the name in the tables below.

**What was run**, on 2026-11-25. Everything else is marked *reasoned*.

- Both suites: 464 tests at the root, against the container, in 31 seconds; 207 in `web/`.
- Both type checks, and `web/`'s build.
- `npm audit` in both folders. It found what `dependency-advisories` already lists, and nothing
  more.
- The container's Postgres timezone names, 487 of them, against the names Node 24.22.3 and Chrome
  156 give for a zone. Chrome ran in the Claude app's built-in browser.
- Inside the container: which timezone packages it has, and where Postgres reads its zones from.
- `node --env-file` naming a file that does not exist, on Node 24.22.3.
- `node --version`, and the built `web/dist/index.html`.

---

## Everything this review raised

### Before Taskco is reachable by anyone

| # | Name | What | Where |
|---|---|---|---|
| 1 | `browser-offers-zones-postgres-lacks` | Not new, and worse than its row said. Chrome gives old names for current zones, `Asia/Calcutta` for `Asia/Kolkata`, and Postgres refuses 18 of them. Registering fails for anyone whose computer is set to one, and the page offers no other choice. Run | `RegisterPage.tsx`, `registerUser` |
| 2 | `login-limit-counts-after-the-hash` | 8a adds a failure to the count only once its hash has failed, 40 ms later. Guesses sent together all find the count at zero. *Reasoned*, from the plan | `step-8a.md`, P12 |
| 3 | `login-limit-misses-one-password-many-emails` | Both counts include the email. One password tried against ten thousand emails reaches neither. The preparation's count by visitor alone was dropped without a reason. *Reasoned* | design §17, `step-8a.md` P11 |
| 4 | `ipv6-visitor-is-many-addresses` | One IPv6 connection holds millions of addresses, so "per visitor" stops nothing once the domain has an IPv6 record. *Reasoned* | `step-8a.md`, P11 |
| 5 | `limit-counts-never-swept` | "Cleared as their windows pass" names no code that clears them. A key never seen again stays in memory for good. *Reasoned* | design §17, `step-8a.md` P11 |
| 6 | `invites-reveal-accounts-without-a-limit` | Inviting an address answers `no-account` when nobody has it, with no limit, to anyone logged in. That goes around the account limit, and lets anyone send invites under any project name | `createInvite`, `POST /projects/:projectId/invites` |
| 7 | `one-code-two-sentences` | 8a gives `too-many-attempts` one sentence on the login page and another on the register page. `words.ts` holds one per code, and `errors.ts` says a code names one reason | `step-8a.md` choice 10, `api/words.ts` |
| 8 | `no-security-headers` | Nothing sets the headers browsers use to refuse framing, sniffing and plain HTTP. No doc mentions them | `site.ts` or the Caddyfile, 8b |

### For 8b and 8c

| # | Name | What | Where |
|---|---|---|---|
| 9 | `published-ports-skip-the-firewall` | A port Docker publishes is opened past the server's firewall. *Reasoned* | the production `compose.yaml`, 8b |
| 10 | `deploy-key-is-as-good-as-root` | A user that can run Docker can do anything on the server, so the `deploy` key is a root key unless something narrows it. *Reasoned* | design §17, `deploying-a-version` |
| 11 | `deploys-can-overlap` | Two pushes to `main` close together start two deploys, and two `migrate` runs, at once. *Reasoned* | the workflow, 8c; `migrate.ts` |
| 12 | `ci-has-no-env-test` | `npm run migrate:test` stops at once without `.env.test`, which is not in git. CI's Postgres also needs its role and database made by a step. Run | `package.json`, the workflow |
| 13 | `no-production-database-setup` | `docker/init-db.sql` makes `taskco_dev` and `taskco_test`. Production's `taskco` has nothing to make it | `docker/`, 8b |
| 14 | `logs-grow-without-limit` | Docker keeps every log line by default, and a small server's disk fills. *Reasoned* | the production `compose.yaml`, 8b |
| 15 | `image-node-older-than-this-machine` | The image is pinned to Node 24.15.0; this machine, where every test runs, has 24.22.3. Run | design §17, `the-image` |
| 16 | `backups-carry-every-hash` | A night's dump holds every email and password hash, and copied off the server it is a copy of all of them. Restoring needs `taskco_app` to exist first. *Reasoned* | design §17, `backups`, 8d |
| 17 | `failed-migration-deploy-untried` | The docs reason that a failing migration stops a deploy with the old API still up. Nobody has run it | 8b |

### Small, and worth closing with 8a

| # | Name | What | Where |
|---|---|---|---|
| 18 | `unreachable-words-are-for-developers` | "Taskco can't be reached. Is the server running?" is a question for whoever runs the server, shown to everyone | `api/words.ts` |
| 19 | `today-throws-for-a-zone-the-browser-lacks` | Not new. A project's delete-mode banner throws for such a zone too, as it writes the day in the Lead's timezone | `BeingDeleted.tsx` |

Seven open items already in `open-items.md` are each a line or two, and cheaper now than once
Taskco is live: `demo-logins-in-a-comment`, `db-error-names-wrong-variable`,
`empty-migration-recorded-as-applied`, `handle-click-is-a-drag`, `expired-invites-are-never-removed`,
`env-example-omits-env-test`, and `titles-and-notes-have-no-length-limit`. Section 4 says why each
matters more once Taskco deploys itself.

**Items 2 to 5 and 7 are worth deciding before 8a is built**, since they change its pieces P11 to
P13. **Item 1** keeps real people from registering, and is small enough to join 8a. Items 6 and 8
belong before Taskco opens to others, and 8b is the natural place for 8. Items 9 to 17 are for 8b,
8c and 8d to plan in. Section 5 lists where the docs disagreed, and what was corrected the same day.

### Looked at, and fine

- **A flood of logins queues rather than exhausting memory.** *Reasoned:* `argon2` from
  `node:crypto` runs in Node's thread pool, four at a time by default, so at most four 19 MiB hashes
  run at once.
- **The login page's "Try again in 15 minutes"** is said even when less of the lock is left. Close
  enough for words; the `Retry-After` header carries the exact number.
- **A cookie still named `taskco_session`**, once P4 renames it, is sent alongside the new one and
  ignored. Anyone logged in before is logged out, once. Nobody but Stjepan is affected.
- **The built frontend works from any address.** `web/dist/index.html` asks for `/assets/…` from the
  root, so `/projects/7` loads the same files as `/`. Run: the build, and its `index.html` read.
- **The deploy check logs in through curl**, which sends no `Sec-Fetch-Site`, so the Fetch Metadata
  check lets it through.

---

## 1. Registering, and the browser's own timezone

*(item 1)* `browser-offers-zones-postgres-lacks` was accepted on 2026-11-12 as a gap in the register
page's list, the one shown when the browser names no zone. It is wider than that.

**Run.** Chrome 156 and Node 24.22.3 give the same answers. Asked for a zone by its current name,
each answers with an older one:

| Zone set on the computer | Name the browser gives | Postgres knows it |
|---|---|---|
| `Asia/Kolkata` | `Asia/Calcutta` | no |
| `Europe/Kyiv` | `Europe/Kiev` | no |
| `Asia/Ho_Chi_Minh` | `Asia/Saigon` | no |
| `Asia/Kathmandu` | `Asia/Katmandu` | no |
| `Asia/Yangon` | `Asia/Rangoon` | no |
| `America/Argentina/Buenos_Aires` | `America/Buenos_Aires` | no |
| `America/Nuuk` | `America/Godthab` | no |
| `America/Indiana/Indianapolis` | `America/Indianapolis` | no |
| `Europe/Zagreb` | `Europe/Zagreb` | yes |

Of the names `Intl` lists, 18 are not among the container's 487. **Run**, inside the container:
Postgres was built to read Debian's own timezone files, and Debian keeps the old names in a package
of their own, `tzdata-legacy`, which the image does not install. `Asia/Calcutta` is not on its disk.

**What a person sees.** Someone in India, Ukraine or Vietnam, using Chrome, fills in the register
page and gets "Your browser's timezone isn't one Taskco knows." The page asks for a zone only when
the browser names none, so there is nothing to change and no way to register. Production runs the
same image, so it is the same there.

**Recommended:**

- **On the server**, `registerUser` turns the 18 old names into current ones before saving, from a
  list written once. It is the one place every caller passes through, and the timezone change from
  design section 17 will need it too.
- **On the register page**, an `unknown-timezone` answer shows the list of zones, as when the browser
  names none, so a name nobody foresaw still has a way through.

*Rejected — installing the old names into Postgres:* a custom Postgres image to build and keep up
to date, for names the timezone database itself calls out of date.

## 2. The login limit, as 8a plans it

Four gaps in P11 and P12, all *reasoned* from the plan, since nothing is built yet.

**Guesses sent together** *(item 2)*. P12 checks the count, hashes the password, and adds the
failure. A request reads the count the moment it arrives, but adds to it only 40 ms later, so a
hundred guesses sent at once all read zero. Each gets its hash, and eight becomes a hundred.

- *Recommended:* count the attempt before hashing. A success then clears the visitor-and-email count,
  as planned.

**One password, many emails** *(item 3)*. Section 17's two counts are by visitor and email together,
and by email alone. Trying one leaked password against ten thousand addresses is one try per
address, and reaches neither. That is the usual attack on a login form, since passwords are reused.
The preparation recommended counting "by address and by the address with the email together"; the
decision kept the second, added the email alone, and gave no reason for leaving the first out.

- *Recommended:* a third count, failed logins by visitor alone, with a higher number than eight.
  Fifty an hour is one starting point, and the number is Stjepan's.

**IPv6** *(item 4)*. "A visitor" is an address. An IPv6 home connection is usually given at least
2^64 addresses, so once the domain has an IPv6 record, one person is as many visitors as they like:
eight tries each, five accounts each.

- *Recommended:* count an IPv6 address by its first 64 bits, the part one connection controls, and
  an IPv4 address whole. `req.ip` can also read `::ffff:` before an IPv4 address, which should count
  as that IPv4 address.

**Counts that are never cleared** *(item 5)*. Section 17 keeps each count in a `Map`, "cleared as
their windows pass". A count is only looked at when its key comes back, so a key never seen again
stays. Every new email tried and every new address adds one, for as long as the process runs.

- *Recommended:* the purge timer, or a timer of its own, removes every count whose window has passed.

## 3. Invites, codes and headers

**Invites** *(item 6)*. `POST /projects/:projectId/invites` answers 409 `no-account` for an address
with no account. Anyone can register, make a project, and ask about any number of addresses, which
is what the five-accounts-an-hour limit was accepted to slow down (`registration-reveals-accounts`).
The same route lets anyone put any project name, of any length, in front of any account.

- *Recommended:* limit invites per Lead, as design section 12 already asked, before Taskco opens to
  others. A count like the account limit is enough.

**One code, two sentences** *(item 7)*. Choice 10 in `step-8a.md` gives `too-many-attempts` "Too
many attempts. Try again in 15 minutes." on the login page and "Too many new accounts from here. Try
again in an hour." on the register page. `wordsFor` holds one sentence per code, and the register
page sends every code but `invalid-body` to it. `errors.ts` says a code names a reason, and these are
two reasons.

- *Recommended:* two codes, `too-many-attempts` for logging in and `too-many-accounts` for
  registering, each with its own words.

**Security headers** *(item 8)*. Nothing sets any of these, and no doc mentions them:

- one telling the browser to use HTTPS from now on;
- one telling it not to guess a file's type;
- one refusing to be shown inside another site's frame;
- one keeping the address out of what links send onward;
- and a content security policy.

*Reasoned:* `SameSite=Strict` already stops a framed page from sending the session cookie, so the
frame is the smaller risk. They are still the first thing any scan of a public site looks for.

- *Recommended:* one `header` block in the Caddyfile in 8b, so every answer has them, files and API
  alike.

## 4. Deploying

All *reasoned* except item 12 and item 15, which were run.

**Ports** *(item 9)*. Docker writes its own firewall rules for every published port, ahead of the
server's firewall. A `ports:` line on `db` or `api` in the production Compose file opens it to the
internet whatever the firewall says.

- *Recommended:* only Caddy publishes, 80 and 443. `db` and `api` talk over Compose's own network.

**The deploy key** *(item 10)*. Section 17 says the `deploy` user "can do nothing but run Compose in
Taskco's folder". Running Compose takes the Docker socket, and the Docker socket can start a
container with the whole server's disk in it. The key in GitHub's secrets is then a key to
everything, unless the server narrows it.

- *Recommended:* in the `deploy` user's `authorized_keys`, a forced command that runs one deploy
  script, whatever the connection asks for. The secrets go in a GitHub Environment that only `main`
  can use, so a workflow on another branch cannot read them.

**Two deploys at once** *(item 11)*. Each push to `main` starts its own run, and two close together
run side by side: two builds, and two `migrate` containers applying the same new file.
`migrate.ts` takes no lock.

- *Recommended:* a `concurrency` group on the deploy job, so the second waits for the first.

**CI and `.env.test`** *(item 12)*. **Run:** `node --env-file` naming a missing file stops with
"not found", and `tsx` passes the option on, so `npm run migrate:test` cannot start on a fresh
machine. `src/testing/env.ts` is fine without the file: `dotenv` loads nothing, quietly, and the
variable the workflow sets is used. CI's Postgres service starts before the repository is checked
out, so `docker/init-db.sql` cannot be mounted into it either.

- *Recommended:* the workflow writes `.env.test` from its own variables, and makes `taskco_app` and
  `taskco_test` with `psql` in a step of its own. `env-example-omits-env-test` closes with it.

**Production's database** *(item 13)*. Section 17 names it `taskco`. `docker/init-db.sql` makes
`taskco_dev` and `taskco_test`, so production needs a setup script of its own, or this one split.

**Logs** *(item 14)*. Docker's default log driver never removes a line. The API logs every 500, and
the purge logs once a day; Caddy's access log, if turned on, logs every request.

- *Recommended:* `max-size` and `max-file` on each service in the production Compose file.

**Node** *(item 15)*. **Run:** `node --version` is `v24.22.3`. Section 17 pins the image to
`node:24.15.0-trixie-slim` and says this machine moves to 24.15, which it did not: it went past it.
The tests then pass on a Node the server never runs.

- *Recommended:* pin the image to the version this machine runs, and move both together.

**Backups** *(item 16)*. A dump is every account's email, password hash and routine. Copied to a
storage service, it is all of them, in someone else's hands. `pg_dump` also leaves out roles, so a
restore into a fresh container fails on `taskco_app` unless the role is made first or the dump is
taken with `--no-owner`.

- *Recommended:* encrypt each dump before it leaves the server, with a key kept off it. Rehearse the
  restore in 8d with `users_timezone_known` in place, since it checks every row as it loads.

**A failing migration** *(item 17)*. The preparation reasons that a failing `migrate` stops the
deploy before the new API starts. Whether the old API is still running at that moment depends on
when Compose stops it, and that was not run.

- *Recommended:* in 8b, deploy a migration that fails on purpose, and watch whether Taskco stays up.

**The small items, and why they matter more once `main` deploys itself:**

- `empty-migration-recorded-as-applied`: an empty file pushed by mistake is recorded in production,
  and the SQL written into it later never runs there.
- `demo-logins-in-a-comment`: three lines naming the seed's logins, in the code that goes live.
- `db-error-names-wrong-variable`: the one message a server with no `DATABASE_URL` prints.
- `expired-invites-are-never-removed`: one more `delete` in 8a's `purgeAll()`, which is being
  written anyway.
- `handle-click-is-a-drag`: one option on each of two pages.
- `titles-and-notes-have-no-length-limit`: before stage 2. A project name of 100 kB is shown in every
  invite it is sent with.
- `unreachable-words-are-for-developers` *(item 18)*: once hosted, "the server" is not the reader's.
  Something like "Taskco can't be reached right now. Try again in a moment."
- `today-throws-for-a-zone-the-browser-lacks` *(item 19)*: `BeingDeleted` writes the day in the
  Lead's timezone through `Intl`, which throws for `Factory` as `todayIn` does.

## 5. Where the docs disagreed

| What | Where | Done |
|---|---|---|
| The image's Node, 24.15.0, and this machine's, 24.22.3 | design §17 `the-image`; `step-8a.md` choice 12 | A dated note in §17; item 15 |
| The preparation's login count by visitor alone, missing from the decision with no reason | `step-8-prep.md` question 7; design §17 | A dated note in §17; item 3 |
| "Can do nothing but run Compose" | design §17 `deploying-a-version` | A dated note in §17; item 10 |
| One code, two sentences, against `errors.ts`'s rule | `step-8a.md` choice 10 | A note at the top of `step-8a.md`; item 7 |
| `browser-offers-zones-postgres-lacks` accepted as a gap in the list alone | `open-items.md` | Its row corrected and reopened; item 1 |
| The learning path's opening paragraph ends at "Next: deployment", with 8a specified only further down | `learning-path.md` | Corrected |
| The learning path's pace for step 8 is the preparation's, 8a at 8–12 hours; `step-8a.md` says 10–14 | `learning-path.md` | Corrected |

The health check's place — `app.ts`, where `step-8a.md` puts it, or the outer server, where section
17's table does — is already choice 1 of `step-8a.md`, for Stjepan's review, and is left there.
