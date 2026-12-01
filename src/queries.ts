import { pool } from "./db.js";
import type { PoolClient } from "pg";
import { createHash, randomBytes } from "node:crypto";
import { countStreak } from "./streak.js";
import { NotFound, Refused } from "./errors.js";
import { currentZoneName } from "./timezones.js";
import { hashPassword, verifyPassword, hashForNobody } from "./passwords.js";

export type User = {
    id: string;
    email: string;
    timezone: string;
    created_at: Date;
    deletion_scheduled_at: Date | null;
};

export type Project = {
    id: string;
    name: string;
    created_at: Date;
    deletion_scheduled_at: Date | null;
};

export type TaskStatus = "not_started" | "in_progress" | "on_hold" | "completed";

export type Priority = "low" | "med" | "high";

export type Task = {
    id: string;
    project_id: string;
    title: string;
    status: TaskStatus;
    priority: Priority | null;
    due_date: string | null;
    notes: string | null;
    position: number;
    created_at: Date;
    deleted_at: Date | null;
    assignee_membership_id: string | null;
};

export type Subtask = {
    id: string;
    task_id: string;
    title: string;
    status: TaskStatus;
    priority: Priority | null;
    due_date: string | null;
    notes: string | null;
    position: number;
    created_at: Date;
    deleted_at: Date | null;
    assignee_membership_id: string | null;
};

export type Role = "lead" | "associate";

export type ProjectForUser = Project & { role: Role };

export type Member = {
    membership_id: string;
    user_id: string;
    email: string;
    role: Role;
    joined_at: Date;
};

export type Invite = {
    id: string;
    project_id: string;
    email: string;
    invited_by_user_id: string;
    created_at: Date;
    expires_at: Date;
};


//An invite as the person it is addressed to lists it. They are not in the project yet, so its name and its
//sender's address come with it: an id alone would tell them nothing
export type InviteForUser = Invite & {
    project_name: string;
    invited_by_email: string;
};

export type Routine = {
    id: string;
    user_id: string;
    name: string;
    weekdays: number[];
    created_at: Date;
};

export type RoutineToday = Routine & {
    due_today: boolean;
    done_today: boolean;
};






/***********************************
    USERS
***********************************/

// Every column of users except password_hash, which never leaves this file
const userColumns = "id, email, timezone, created_at, deletion_scheduled_at";

export async function createUser(email: string, timezone: string): Promise<User> {

    const { rows } = await pool.query<User>(
        `
        insert into users (email, timezone)
        values ($1, $2)
        returning ${userColumns}
        `,
        [email, timezone]
    );

    const user = rows[0];

    if (!user) {
        throw new Error("createUser: the insert returned no row");
    }
    return user; 
}

export async function registerUser(account: {
    email: string;
    password: string;
    timezone: string;
}): Promise<User> {
    refusePasswordThatIsEmail(account);

    const passwordHash = await hashPassword(account.password);

    try {
        const { rows } = await pool.query<User>(
            `insert into users (email, timezone, password_hash)
            values ($1, $2, $3)
            returning ${userColumns}`,
            [account.email, currentZoneName(account.timezone), passwordHash]
        );

        const user = rows[0];
        if (!user) {
            throw new Error("registerUser: the insert returned no row");
        }
        return user;
    } catch (error) {
        // The two rules only the database can hold, turned into sentences. Checking first in code would race;
        // letting the insert refuse cannot
        const constraint = (error as { constraint?: string }).constraint;

        if (constraint === "users_email_lower_idx") {
            throw new Refused("email-taken", "registerUser: an account already uses that email");
        }
        if (constraint === "users_timezone_known") {
            throw new Refused("unknown-timezone", "registerUser: that timezone is not one the server knows");
        }
        throw error;
    }
}

export async function getUser(userId: string): Promise<User> {
    const { rows } = await pool.query<User>(
        `select ${userColumns}
        from users
        where id = $1`,
        [userId]
    );

    const user = rows[0];
    if (!user) {
        throw new NotFound("getUser: account not found");
    }
    return user;
}

export async function setTimezone(change: { userId: string; timezone: string }): Promise<User> {
    try {
        const { rows } = await pool.query<User>(
            `update users
            set timezone = $1
            where id = $2
            returning ${userColumns}`,
            [currentZoneName(change.timezone), change.userId]
        );

        const user = rows[0];
        if (!user) {
            throw new NotFound("setTimezone: account not found");
        }
        return user;
    } catch (error) {
        if ((error as { constraint?: string }).constraint === "users_timezone_known") {
            throw new Refused("unknown-timezone", "setTimezone: that timezone is not one the server knows");
        }
        throw error;
    }
}

// The account's other sessions end with the old password: whoever else had it loses their way in. token names the
// session that stays, the one the change was asked from
export async function changePassword(change: {
    userId: string;
    token: string;
    currentPassword: string;
    newPassword: string;
}): Promise<void> {
    const { rows } = await pool.query<{ email: string; password_hash: string | null }>(
        `select email, password_hash from users where id = $1`,
        [change.userId]
    );

    const account = rows[0];

    if (!account?.password_hash || !(await verifyPassword(change.currentPassword, account.password_hash))) {
        throw new Refused("wrong-password", "changePassword: the current password is wrong");
    }

    refusePasswordThatIsEmail({ email: account.email, password: change.newPassword });

    const passwordHash = await hashPassword(change.newPassword);
    const client = await pool.connect();

    try {
        await client.query("begin");

        // Only over the password just checked: of two changes at once, the second finds it already gone
        const changed = await client.query(
            `update users
            set password_hash = $1
            where id = $2
            and password_hash = $3
            and deletion_scheduled_at is null`,
            [passwordHash, change.userId, account.password_hash]
        );

        if (changed.rowCount === 0) {
            throw new Refused("wrong-password", "changePassword: the password or the account changed meanwhile");
        }

        await client.query(
            `delete from sessions
            where user_id = $1
            and token_hash <> $2`,
            [change.userId, hashToken(change.token)]
        );

        await client.query("commit");
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

export async function deleteAccount(userId: string): Promise<{ scheduledFor: Date }> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        const { rows } = await client.query<{ deletion_scheduled_at: Date }>(
            `update users
            set deletion_scheduled_at = now() + interval '30 days'
            where id = $1
            and deletion_scheduled_at is null
            returning deletion_scheduled_at`,
            [userId]
        );

        const scheduled = rows[0];
        if (!scheduled) {
            throw new Refused("account-being-deleted", "deleteAccount: account not found, or already being deleted");
        }

        // Every session ends now. Logging in again reopens the account, and must not bring an old session back with it
        await client.query(`delete from sessions where user_id = $1`, [userId]);

        // Waits for any transfer of these projects to finish. The update below then reads who leads them now, so a
        // project handed over a moment ago is not deleted with its old Lead's account
        await client.query(
            `select id from projects
            where id in (
                select project_id from memberships
                where user_id = $1
                and role = 'lead'
                and ended_at is null
            )
            order by id
            for update`,
            [userId]
        );

        await client.query(
            `update projects
            set deletion_scheduled_at = now() + interval '30 days'
            where deletion_scheduled_at is null
            and id in (
                select project_id from memberships
                where user_id = $1
                and role = 'lead'
                and ended_at is null
            )`,
            [userId]
        );

        const elsewhere = await client.query<{ project_id: string }>(
            `select project_id from memberships
            where user_id = $1
            and role = 'associate'
            and ended_at is null`,
            [userId]
        );

        for (const membership of elsewhere.rows) {
            await endMembership(client, { projectId: membership.project_id, userId });
        }

        await client.query("commit");
        return { scheduledFor: scheduled.deletion_scheduled_at };
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

export async function reopenAccount(userId: string): Promise<void> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        const reopened = await client.query(
            `update users
            set deletion_scheduled_at = null
            where id = $1
            and deletion_scheduled_at > now()`,
            [userId]
        );

        if (reopened.rowCount === 0) {
            throw new Refused("account-not-reopenable", "reopenAccount: account not found, or not inside its deletion window");
        }

        await client.query(
            `update projects
            set deletion_scheduled_at = null
            where deletion_scheduled_at > now()
            and id in (
                select project_id from memberships
                where user_id = $1
                and role = 'lead'
                and ended_at is null
            )`,
            [userId]
        );

        await client.query("commit");
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

export async function purgeDeletedAccounts(): Promise<{ purged: number }> {
    const { rows } = await pool.query<{ id: string }>(
        `delete from users u
        where u.deletion_scheduled_at <= now()
        and not exists (
            select 1 from memberships m
            where m.user_id = u.id
            and m.role = 'lead'
            and m.ended_at is null
        )
        returning u.id`
    );

    return { purged: rows.length };
}

/***********************************
    SESSIONS
***********************************/

// The table holds only this hash. The token itself exists in the asker's cookie and nowhere else
function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
}

// passwordHash is the hash a login was just checked against: a password changed since gets no session
export async function createSession(userId: string, passwordHash?: string): Promise<string> {
    const token = randomBytes(32).toString("base64url");

    // The lock waits for a deletion of this account to finish. Without it, a login that began just before would leave a
    // session the deletion never saw, and reopening the account later would bring that session back
    const created = await pool.query(
        `insert into sessions (token_hash, user_id, expires_at)
        select $1, id, now() + interval '30 days'
        from users
        where id = $2
        and deletion_scheduled_at is null
        and ($3::text is null or password_hash = $3)
        for share`,
        [hashToken(token), userId, passwordHash ?? null]
    );

    if (created.rowCount === 0) {
        const account = passwordHash === undefined ? undefined : await getUser(userId);

        if (account?.deletion_scheduled_at === null) {
            throw new Refused("wrong-password", "createSession: the password has changed");
        }
        throw new Refused("account-being-deleted", "createSession: account not found, or being deleted");
    }

    return token;
}

// A wrong password, an email nobody has, an account with no password and an account past its date all give the
// same answer, in the same time: nothing. Logging in to an account inside its thirty days reopens it
export async function logIn(attempt: {
    email: string;
    password: string;
}): Promise<{ token: string; user: User } | undefined> {
    const { rows } = await pool.query<{ id: string; password_hash: string | null; being_deleted: boolean; gone: boolean }>(
        `select id, password_hash,
            deletion_scheduled_at is not null as being_deleted,
            coalesce(deletion_scheduled_at <= now(), false) as gone
        from users
        where lower(email) = lower($1)`,
        [attempt.email]
    );

    const found = rows[0];

    if (!found || !found.password_hash || found.gone) {
        await verifyPassword(attempt.password, await hashForNobody());
        return undefined;
    }

    if (!(await verifyPassword(attempt.password, found.password_hash))) {
        return undefined;
    }

    if (found.being_deleted) {
        try {
            await reopenAccount(found.id);
        } catch (error) {
            // Two logins at once both read the account as being deleted, and only the first can reopen it. If the
            // account is open now, what this login came to do is done; if it is not, the refusal stands
            const open = error instanceof Refused && (await getUser(found.id)).deletion_scheduled_at === null;
            if (!open) {
                throw error;
            }
        }
    }

    try {
        const token = await createSession(found.id, found.password_hash);
        return { token, user: await getUser(found.id) };
    } catch (error) {
        // Changed while this login was being checked, so what was typed is now a wrong password like any other
        if (error instanceof Refused && error.code === "wrong-password") {
            return undefined;
        }
        throw error;
    }
}

export async function findSessionUser(token: string): Promise<string | undefined> {
    const { rows } = await pool.query<{ user_id: string }>(
        `select s.user_id
        from sessions s
        join users u on u.id = s.user_id
        where s.token_hash = $1
        and s.expires_at > now()
        and u.deletion_scheduled_at is null`,
        [hashToken(token)]
    );
    return rows[0]?.user_id;
}

export async function endSession(token: string): Promise<void> {
    await pool.query(`delete from sessions where token_hash = $1`, [hashToken(token)]);
}

// Cleanup, not state: findSessionUser already ignores a session past its end, so this only frees the rows
export async function purgeExpiredSessions(): Promise<{ purged: number }> {
    const { rows } = await pool.query<{ token_hash: string }>(
        `delete from sessions
        where expires_at <= now()
        returning token_hash`
    );

    return { purged: rows.length };
}



/***********************************
    PURGE
***********************************/

// Everything past its date. Projects come first: an account waits for the projects it leads to go
export async function purgeAll(): Promise<{ projects: number; accounts: number; sessions: number }> {
    const projects = await purgeDeletedProjects();
    const accounts = await purgeDeletedAccounts();
    const sessions = await purgeExpiredSessions();

    return { projects: projects.purged, accounts: accounts.purged, sessions: sessions.purged };
}


/***********************************
    MEMBERS
***********************************/

export async function addMember(member: {
    projectId: string;
    userId: string;
    role: Role;
}): Promise<void> {
    const added = await pool.query(
        `insert into memberships (user_id, project_id, role)
        select $1, $2, $3
        where exists (
            select 1 from projects
            where id = $2
            and deletion_scheduled_at is null
        )`,
        [member.userId, member.projectId, member.role]
    );

    if (added.rowCount === 0) {
        throw new Refused("project-being-deleted", "addMember: project not found, or being deleted");
    }
}

export async function removeMember(member: { projectId: string; userId: string }): Promise<void> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        await refuseIfProjectIsBeingDeleted(client, member.projectId);
        await endMembership(client, member);

        await client.query("commit");
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

export async function transferLeadership(transfer: {
    projectId: string;
    toUserId: string;
    outgoing: "stay" | "leave";
}): Promise<void> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        // Waits for a deletion of the new Lead's account to finish, so what is read below is how it ended. First, while
        // this transfer holds nothing: one that waited here holding a project could deadlock with a deletion wanting it
        await client.query(`select 1 from users where id = $1 for share`, [transfer.toUserId]);

        await refuseIfProjectIsBeingDeleted(client, transfer.projectId);

        const current = await client.query<{ id: string; user_id: string }>(
            `select id, user_id from memberships
            where project_id = $1
            and role = 'lead'
            and ended_at is null
            for update`,
            [transfer.projectId]
        );

        const lead = current.rows[0];

        if (!lead) {
            throw new NotFound("transferLeadership: project not found");
        }

        const next = await client.query<{ id: string; role: Role; leaving: boolean }>(
            `select m.id, m.role, u.deletion_scheduled_at is not null as leaving
            from memberships m
            join users u on u.id = m.user_id
            where m.project_id = $1
            and m.user_id = $2
            and m.ended_at is null
            for update of m`,
            [transfer.projectId, transfer.toUserId]
        );

        const recipient = next.rows[0];

        if (!recipient) {
            throw new Refused("new-lead-not-a-member", "transferLeadership: the new Lead must be a current member of the project");
        }

        if (recipient.leaving) {
            throw new Refused("new-lead-being-deleted", "transferLeadership: the new Lead's account is being deleted");
        }

        if (recipient.role === "lead") {
            throw new Refused("already-lead", "transferLeadership: they already lead this project");
        }

        await client.query(
            `update memberships
            set role = 'associate'
            where id = $1`,
            [lead.id]
        );

        await client.query(
            `update memberships
            set role = 'lead'
            where id = $1`,
            [recipient.id]
        );

        if (transfer.outgoing === "leave") {
            await endMembership(client, { projectId: transfer.projectId, userId: lead.user_id });
        }

        await client.query("commit");
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}



export async function listMembers(filter: { projectId: string; userId: string }): Promise<Member[]> {
    const { rows } = await pool.query<Member>(
        `select m.id as membership_id, m.user_id, u.email, m.role, m.created_at as joined_at
        from memberships m
        join users u on u.id = m.user_id
        where m.project_id = $1
        and m.ended_at is null
        and exists (
            select 1 from memberships asker
            where asker.project_id = $1
            and asker.user_id = $2
            and asker.ended_at is null
        )
        order by m.created_at, m.id`,
        [filter.projectId, filter.userId]
    );
    return rows;
}



/***********************************
    PROJECTS
***********************************/

export async function createProject(name: string, userId: string): Promise<Project> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        // Waits for a deletion of this account to finish, and makes one that starts now wait for this project
        const account = await client.query<{ leaving: boolean }>(
            `select deletion_scheduled_at is not null as leaving
            from users
            where id = $1
            for share`,
            [userId]
        );

        if (account.rows[0]?.leaving) {
            throw new Refused("account-being-deleted", "createProject: the account is being deleted");
        }

        const { rows } = await client.query<Project>(
            `insert into projects (name)
            values ($1)
             returning *`,
            [name]
        );

        const project = rows[0];
        if (!project) {
            throw new Error("createProject: the insert returned no row");
        }

        await client.query(
            `insert into memberships (user_id, project_id, role)
            values ($1, $2, 'lead')`,
            [userId, project.id]
        );

        await client.query("commit");
        return project;
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

export async function listProjectsForUser(userId: string): Promise<ProjectForUser[]> {
    const { rows } = await pool.query<ProjectForUser>(
        `select p.*, m.role
        from projects p
        join memberships m on m.project_id = p.id
        where m.user_id = $1
        and m.ended_at is null
        and (
            p.deletion_scheduled_at is null
            or (m.role = 'lead' and p.deletion_scheduled_at > now())
        )
        order by p.created_at, p.id`,
        [userId]
    );
    return rows;
}

//Refused while the project is being deleted, like every other writer. A blank name is refused by projects_name_not_blank
export async function renameProject(change: {
    projectId: string;
    name: string;
}): Promise<void> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        await refuseIfProjectIsBeingDeleted(client, change.projectId);

        const updated = await client.query(
            `update projects
            set name = $1
            where id = $2`,
            [change.name, change.projectId]
        );

        if (updated.rowCount === 0) {
            throw new NotFound("renameProject: project not found");
        }

        await client.query("commit");
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

export async function deleteProject(projectId: string): Promise<{ scheduledFor: Date }> {
    const { rows } = await pool.query<{ deletion_scheduled_at: Date }>(
        `update projects
        set deletion_scheduled_at = now() + interval '30 days'
        where id = $1
        and deletion_scheduled_at is null
        returning deletion_scheduled_at`,
        [projectId]
    );

    const scheduled = rows[0];
    if (!scheduled) {
        throw new Refused("project-being-deleted", "deleteProject: project not found, or already being deleted");
    }

    return { scheduledFor: scheduled.deletion_scheduled_at };
}

export async function restoreProject(projectId: string): Promise<void> {
    const restored = await pool.query(
        `update projects
        set deletion_scheduled_at = null
        where id = $1
        and deletion_scheduled_at > now()
        and not exists (
            select 1 from memberships m
            join users u on u.id = m.user_id
            where m.project_id = projects.id
            and m.role = 'lead'
            and m.ended_at is null
            and u.deletion_scheduled_at is not null
        )`,
        [projectId]
    );

    if (restored.rowCount === 0) {
        throw new Refused(
            "project-not-restorable",
            "restoreProject: project not found, not inside its deletion window, or its Lead's account is being deleted"
        );
    }
}

export async function deleteProjectNow(projectId: string): Promise<void> {
    const deleted = await pool.query(
        `delete from projects
        where id = $1
        and deletion_scheduled_at is null`,
        [projectId]
    );

    if (deleted.rowCount === 0) {
        throw new Refused("project-being-deleted", "deleteProjectNow: project not found, or already being deleted");
    }
}

export async function purgeDeletedProjects(): Promise<{ purged: number }> {
    const { rows } = await pool.query<{ id: string }>(
        `delete from projects
        where deletion_scheduled_at <= now()
        returning id`
    );

    return { purged: rows.length };
}


/***********************************
    TASKS
***********************************/

export type ExportRow = {
    kind: "task" | "subtask";
    title: string;
    task_title: string | null;
    status: TaskStatus;
    priority: Priority | null;
    due_date: string | null;
    assignee: string | null;
    notes: string | null;
};

// Every task, with its subtasks under it, in the list's order. Around the views on purpose, the only read that is: they
// hide a project being deleted from everyone, and its Lead may export it until it goes. So both deleted_at are here
export async function exportProject(projectId: string): Promise<ExportRow[]> {
    const { rows } = await pool.query<ExportRow>(
        `select i.kind, i.title, i.task_title, i.status, i.priority, i.due_date, u.email as assignee, i.notes
        from (
            select 'task' as kind, t.title, null as task_title, t.status, t.priority, t.due_date, t.notes,
                t.assignee_membership_id, t.position as task_position, t.id as task_id, 0 as position, 0::bigint as id
            from tasks t
            where t.project_id = $1
            and t.deleted_at is null
            union all
            select 'subtask', s.title, t.title, s.status, s.priority, s.due_date, s.notes,
                s.assignee_membership_id, t.position, t.id, s.position, s.id
            from subtasks s
            join tasks t on t.id = s.task_id
            where t.project_id = $1
            and t.deleted_at is null
            and s.deleted_at is null
        ) i
        left join memberships m on m.id = i.assignee_membership_id
        left join users u on u.id = m.user_id
        order by i.task_position, i.task_id, i.kind desc, i.position, i.id`,
        [projectId]
    );
    return rows;
}

export async function createTask(task: {
    projectId: string;
    title: string;
    dueDate?: string;
}): Promise<Task> {

    const client = await pool.connect();

    try {
        await client.query("begin");

        await refuseIfProjectIsBeingDeleted(client, task.projectId);

        const highest = await client.query<{ highest: number }>(
            `select coalesce(max(position), 0) as highest
            from tasks
            where project_id = $1`,
            [task.projectId]
        );

        if ((highest.rows[0]?.highest ?? 0) + 65536 > 2147483647) {
            const ordered = await client.query<{ id: string }>(
                `select id
                from tasks
                where project_id = $1
                order by position, id`,
                [task.projectId]
            );

            await renumberTasks(client, ordered.rows.map((row) => row.id));
        }

        const { rows } = await client.query<Task>(
            `insert into tasks (project_id, title, due_date, position, assignee_membership_id)
            values (
            $1,
            $2,
            $3,
            (select coalesce(max(position), 0) + 65536 from tasks where project_id = $1),
            (select id from memberships
                where project_id = $1
                and role = 'lead'
                and ended_at is null)
            )
            returning *`,
            [task.projectId, task.title, task.dueDate ?? null]
        );

        const created = rows[0];
        if (!created) {
            throw new Error("createTask: the insert returned no row");
        }

        await client.query("commit");
        return created;
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

export async function listTasks(filter: { projectId: string; userId: string }): Promise<Task[]> {
    const { rows } = await pool.query<Task>(
        `select t.*
        from visible_tasks t
        join memberships m on m.project_id = t.project_id
        where t.project_id = $1
        and m.user_id = $2
        and m.ended_at is null
        order by t.position, t.id`,
        [filter.projectId, filter.userId]
    );
    return rows;
}

export async function setTaskDueDate(change: {
    taskId: string;
    dueDate: string | null;
}): Promise<{ clearedSubtasks: number }> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        const updated = await client.query(
            `update tasks
            set due_date = $1
            where id in (select id from visible_tasks where id = $2)`,
            [change.dueDate, change.taskId]
        );

        if (updated.rowCount === 0) {
            throw new NotFound("setTaskDueDate: task not found");
        }

        let clearedSubtasks = 0;

        if (change.dueDate) {
            const cleared = await client.query<{ deleted_at: Date | null }>(
                `update subtasks
                set due_date = null
                where task_id = $1
                and due_date > $2
                returning deleted_at`,
                [change.taskId, change.dueDate]
            );

            clearedSubtasks = cleared.rows.filter((row) => row.deleted_at === null).length;
        }

        await client.query("commit");
        return { clearedSubtasks };
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

//How many of a task's subtask dates a new due date would clear, writing nothing, so the Lead is told before the date
//moves. It counts what setTaskDueDate then reports: the visible subtasks due after the new date
export async function countSubtaskDatesCleared(change: { taskId: string; dueDate: string }): Promise<number> {
    const task = await pool.query(
        `select id
        from visible_tasks
        where id = $1`,
        [change.taskId]
    );

    if (task.rowCount === 0) {
        throw new NotFound("countSubtaskDatesCleared: task not found");
    }

    const { rows } = await pool.query<{ clears: number }>(
        `select count(*)::int as clears
        from visible_subtasks
        where task_id = $1
        and due_date > $2`,
        [change.taskId, change.dueDate]
    );

    return rows[0]?.clears ?? 0;
}

export async function setTaskNotes(change: {
    taskId: string;
    notes: string | null;
}): Promise<void> {
    const notes = change.notes?.trim() || null;

    const updated = await pool.query(
        `update tasks
        set notes = $1
        where id in (select id from visible_tasks where id = $2)`,
        [notes, change.taskId]
    );

    if (updated.rowCount === 0) {
        throw new NotFound("setTaskNotes: task not found");
    }
}

//Through visible_tasks, like every other change to a task: a deleted task, or one in a project being deleted, is not found.
//A blank title is refused by tasks_title_not_blank
export async function renameTask(change: {
    taskId: string;
    title: string;
}): Promise<void> {
    const updated = await pool.query(
        `update tasks
        set title = $1
        where id in (select id from visible_tasks where id = $2)`,
        [change.title, change.taskId]
    );

    if (updated.rowCount === 0) {
        throw new NotFound("renameTask: task not found");
    }
}

export async function setTaskStatus(change: {
    taskId: string;
    status: TaskStatus;
}): Promise<void> {
    const updated = await pool.query(
        `update tasks
        set status = $1
        where id in (select id from visible_tasks where id = $2)`,
        [change.status, change.taskId]
    );

    if (updated.rowCount === 0) {
        throw new NotFound("setTaskStatus: task not found");
    }
}

export async function setTaskPriority(change: {
    taskId: string;
    priority: Priority | null;
}): Promise<void> {
    const updated = await pool.query(
        `update tasks
        set priority = $1
        where id in (select id from visible_tasks where id = $2)`,
        [change.priority, change.taskId]
    );

    if (updated.rowCount === 0) {
        throw new NotFound("setTaskPriority: task not found");
    }
}

export async function findTaskProject(taskId: string): Promise<string | undefined> {
    const { rows } = await pool.query<{ project_id: string }>(
        `select project_id
        from visible_tasks
        where id = $1`,
        [taskId]
    );
    return rows[0]?.project_id;
}

export async function deleteTask(taskID: string): Promise<void> {
    const deleted = await pool.query(
        `update tasks
        set deleted_at = now()
        where id in (select id from visible_tasks where id = $1)`,
        [taskID]
    );

    if (deleted.rowCount === 0) {
        throw new NotFound("deleteTask: task not found");
    }
}

export async function moveTask(move: {
    taskId: string;
    afterTaskId?: string;
    beforeTaskId?: string;
}): Promise<void> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        const { rows } = await client.query<{ id: string; project_id: string; position: number }>(
            `select id, project_id, position
            from visible_tasks
            where id = $1 or id = $2 or id = $3`,
            [move.taskId, move.afterTaskId ?? null, move.beforeTaskId ?? null]
        );

        const moved = rows.find((row) => row.id === move.taskId);
        const after = rows.find((row) => row.id === move.afterTaskId);
        const before = rows.find((row) => row.id === move.beforeTaskId);

        if (!moved) {
            throw new NotFound("moveTask: task not found");
        }

        // A place is named by the tasks around it, and a task is never around itself. Left through, it is placed
        // relative to its own old position: on top of the next task's, or at the top once renumbering looks for it
        if (move.afterTaskId === move.taskId || move.beforeTaskId === move.taskId) {
            throw new Refused("own-neighbour", "moveTask: a task cannot be its own neighbour");
        }

        if ((move.afterTaskId && !after) || (move.beforeTaskId && !before)) {
            throw new Refused("neighbour-not-found", "moveTask: a neighbour was not found");
        }

        const neighbour = after ?? before;

        if (!neighbour) {
            throw new Refused("no-neighbour", "moveTask: give at least one neighbour");
        }

        if (
            (after && after.project_id !== moved.project_id) ||
            (before && before.project_id !== moved.project_id)
        ) {
            throw new Refused("neighbour-in-another-project", "moveTask: the task and its neighbours must be in the same project");
        }

        let candidate: number;

        if (after && before) {
            candidate = Math.floor((after.position + before.position) / 2);
        } else if (before) {
            candidate = Math.floor(before.position / 2);
        } else {
            candidate = neighbour.position + 65536;
        }

        const hasRoom =
            candidate > 0 &&
            candidate <= 2147483647 &&
            (!after || candidate > after.position) &&
            (!before || candidate < before.position);

        if (hasRoom) {
            await client.query(
                `update tasks
                set position = $1
                where id = $2`,
                [candidate, move.taskId]
            );
        } else {
            const ordered = await client.query<{ id: string }>(
                `select id
                from tasks
                where project_id = $1
                and id <> $2
                order by position, id`,
                [moved.project_id, move.taskId]
            );

            const ids = ordered.rows.map((row) => row.id);
            const afterIndex = move.afterTaskId ? ids.indexOf(move.afterTaskId) : -1;
            ids.splice(afterIndex + 1, 0, move.taskId);

            await renumberTasks(client, ids);
        }

        await client.query("commit");
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

export async function setTaskAssignee(change: {
    taskId: string;
    membershipId: string | null;
}): Promise<void> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        const task = await client.query<{ project_id: string }>(
            `select project_id
            from visible_tasks
            where id = $1`,
            [change.taskId]
        );

        const projectId = task.rows[0]?.project_id;

        if (!projectId) {
            throw new NotFound("setTaskAssignee: task not found");
        }

        if (change.membershipId !== null) {
            await refuseUnlessCurrentMember(client, change.membershipId, projectId);
        }

        await client.query(
            `update tasks
            set assignee_membership_id = $1
            where id = $2`,
            [change.membershipId, change.taskId]
        );

        await client.query("commit");
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

/***********************************
    SUBTASKS
***********************************/

export async function createSubtask(subtask: {
    taskId: string;
    title: string;
    dueDate?: string;
    //The asker, whose today the due date may not be before
    userId?: string;
}): Promise<Subtask> {
    
    const parent = await pool.query<{ id: string; assignee_membership_id: string | null }>(
        `select id, assignee_membership_id
        from visible_tasks
        where id = $1`,
        [subtask.taskId]
    );

    const parentTask = parent.rows[0];

    if (!parentTask) {
        throw new NotFound("createSubtask: task not found");
    }

    const counted = await pool.query<{ count: number }>(
        `select count(*)::int as count
        from visible_subtasks
        where task_id = $1`,
        [subtask.taskId]
    );

    if (subtask.dueDate) {
        await refuseDueDateBeforeToday(subtask.userId, subtask.dueDate);
        await refuseDueDateAfterParent(subtask.taskId, subtask.dueDate);
    }

    if ((counted.rows[0]?.count ?? 0) >= 50) {
        throw new Refused("subtask-limit", "createSubtask: a task can have at most 50 subtasks");
    }

    const client = await pool.connect();

    try {
        await client.query("begin");

        //Moving subtasks can lift the last one to the top of the integer range, so, as createTask does, the task's
        //subtasks are renumbered first when the next position would not fit — in the same transaction as the insert
        const highest = await client.query<{ highest: number }>(
            `select coalesce(max(position), 0) as highest
            from subtasks
            where task_id = $1`,
            [subtask.taskId]
        );

        if ((highest.rows[0]?.highest ?? 0) + 65536 > 2147483647) {
            const ordered = await client.query<{ id: string }>(
                `select id
                from subtasks
                where task_id = $1
                order by position, id`,
                [subtask.taskId]
            );

            await renumberSubtasks(client, ordered.rows.map((row) => row.id));
        }

        const { rows } = await client.query<Subtask>(
            `insert into subtasks (task_id, title, due_date, position, assignee_membership_id)
            values (
                $1,
                $2,
                $3,
                (select coalesce(max(position), 0) + 65536 from subtasks where task_id = $1),
                $4
            )
            returning *`,
            [subtask.taskId, subtask.title, subtask.dueDate ?? null, parentTask.assignee_membership_id]
        );

        await client.query("commit");

        const created = rows[0];
        if (!created) {
            throw new Error("createSubtask: the insert returned no row");
        }
        return created;
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

export async function listSubtasks(filter: { taskId: string; userId: string }): Promise<Subtask[]> {
    const { rows } = await pool.query<Subtask>(
        `select s.*
        from visible_subtasks s
        join visible_tasks t on t.id = s.task_id
        join memberships m on m.project_id = t.project_id
        where s.task_id = $1
        and m.user_id = $2
        and m.ended_at is null
        order by s.position, s.id`,
        [filter.taskId, filter.userId]
    );
    return rows;
}

export async function findSubtaskProject(subtaskId: string): Promise<string | undefined> {
    const { rows } = await pool.query<{ project_id: string }>(
        `select t.project_id
        from visible_subtasks s
        join visible_tasks t on t.id = s.task_id
        where s.id = $1`,
        [subtaskId]
    );
    return rows[0]?.project_id;
}

export async function setSubtaskStatus(change: {
    subtaskId: string;
    status: TaskStatus;
}): Promise<void> {
    const updated = await pool.query(
        `update subtasks
        set status = $1
        where id in (
            select s.id
            from visible_subtasks s
            join visible_tasks t on t.id = s.task_id
            where s.id = $2
        )`,
        [change.status, change.subtaskId]
    );

    if (updated.rowCount === 0) {
        throw new NotFound("setSubtaskStatus: subtask not found");
    }
}

export async function setSubtaskPriority(change: {
    subtaskId: string;
    priority: Priority | null;
}): Promise<void> {
    const updated = await pool.query(
        `update subtasks
        set priority = $1
        where id in (
            select s.id
            from visible_subtasks s
            join visible_tasks t on t.id = s.task_id
            where s.id = $2
        )`,
        [change.priority, change.subtaskId]
    );

    if (updated.rowCount === 0) {
        throw new NotFound("setSubtaskPriority: subtask not found");
    }
}

export async function deleteSubtask(subtaskId: string): Promise<void> {
    const deleted = await pool.query(
        `update subtasks
        set deleted_at = now()
        where id in (
            select s.id
            from visible_subtasks s
            join visible_tasks t on t.id = s.task_id
            where s.id = $1
        )`,
        [subtaskId]
    );

    if (deleted.rowCount === 0) {
        throw new NotFound("deleteSubtask: subtask not found");
    }
}

//moveTask for a task's subtasks, design section 7: the subtask lands between the two neighbours it names, at their
//midpoint, writing one row; when there is no room, the task's subtasks are renumbered and it is placed, in the same
//transaction. Its neighbours must be under the same task, and visible, as it must
export async function moveSubtask(move: {
    subtaskId: string;
    afterSubtaskId?: string;
    beforeSubtaskId?: string;
}): Promise<void> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        const { rows } = await client.query<{ id: string; task_id: string; position: number }>(
            `select s.id, s.task_id, s.position
            from visible_subtasks s
            join visible_tasks t on t.id = s.task_id
            where s.id = $1 or s.id = $2 or s.id = $3`,
            [move.subtaskId, move.afterSubtaskId ?? null, move.beforeSubtaskId ?? null]
        );

        const moved = rows.find((row) => row.id === move.subtaskId);
        const after = rows.find((row) => row.id === move.afterSubtaskId);
        const before = rows.find((row) => row.id === move.beforeSubtaskId);

        if (!moved) {
            throw new NotFound("moveSubtask: subtask not found");
        }

        if (move.afterSubtaskId === move.subtaskId || move.beforeSubtaskId === move.subtaskId) {
            throw new Refused("own-neighbour", "moveSubtask: a subtask cannot be its own neighbour");
        }

        if ((move.afterSubtaskId && !after) || (move.beforeSubtaskId && !before)) {
            throw new Refused("neighbour-not-found", "moveSubtask: a neighbour was not found");
        }

        const neighbour = after ?? before;

        if (!neighbour) {
            throw new Refused("no-neighbour", "moveSubtask: give at least one neighbour");
        }

        if ((after && after.task_id !== moved.task_id) || (before && before.task_id !== moved.task_id)) {
            throw new Refused(
                "neighbour-in-another-task",
                "moveSubtask: the subtask and its neighbours must be under the same task"
            );
        }

        let candidate: number;

        if (after && before) {
            candidate = Math.floor((after.position + before.position) / 2);
        } else if (before) {
            candidate = Math.floor(before.position / 2);
        } else {
            candidate = neighbour.position + 65536;
        }

        const hasRoom =
            candidate > 0 &&
            candidate <= 2147483647 &&
            (!after || candidate > after.position) &&
            (!before || candidate < before.position);

        if (hasRoom) {
            await client.query(
                `update subtasks
                set position = $1
                where id = $2`,
                [candidate, move.subtaskId]
            );
        } else {
            //Deleted subtasks are renumbered too, so a restored one comes back where it was
            const ordered = await client.query<{ id: string }>(
                `select id
                from subtasks
                where task_id = $1
                and id <> $2
                order by position, id`,
                [moved.task_id, move.subtaskId]
            );

            const ids = ordered.rows.map((row) => row.id);
            const afterIndex = move.afterSubtaskId ? ids.indexOf(move.afterSubtaskId) : -1;
            ids.splice(afterIndex + 1, 0, move.subtaskId);

            await renumberSubtasks(client, ids);
        }

        await client.query("commit");
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

//Like every other change to a subtask: a deleted subtask, or one under a task that is not visible, is not found.
//A blank title is refused by subtasks_title_not_blank
export async function renameSubtask(change: {
    subtaskId: string;
    title: string;
}): Promise<void> {
    const updated = await pool.query(
        `update subtasks
        set title = $1
        where id = $2
        and deleted_at is null
        and task_id in (select id from visible_tasks)`,
        [change.title, change.subtaskId]
    );

    if (updated.rowCount === 0) {
        throw new NotFound("renameSubtask: subtask not found");
    }
}

export async function setSubtaskNotes(change: {
    subtaskId: string;
    notes: string | null;
}): Promise<void> {
    const notes = change.notes?.trim() || null;

    const updated = await pool.query(
        `update subtasks
        set notes = $1
        where id = $2
        and deleted_at is null
        and task_id in (select id from visible_tasks)`,
        [notes, change.subtaskId]
    );

    if (updated.rowCount === 0) {
        throw new NotFound("setSubtaskNotes: subtask not found");
    }
}

export async function setSubtaskDueDate(change: {
    subtaskId: string;
    dueDate: string | null;
    //The asker, whose today the new date may not be before
    userId?: string;
}): Promise<void> {
    const { rows } = await pool.query<{ task_id: string }>(
        `select s.task_id
        from visible_subtasks s
        join visible_tasks t on t.id = s.task_id
        where s.id = $1`,
        [change.subtaskId]
    );

    const parentTaskId = rows[0]?.task_id;

    if (!parentTaskId) {
        throw new NotFound("setSubtaskDueDate: subtask not found");
    }

    if (change.dueDate) {
        await refuseDueDateBeforeToday(change.userId, change.dueDate);
        await refuseDueDateAfterParent(parentTaskId, change.dueDate);
    }

    await pool.query(
        `update subtasks
        set due_date = $1
        where id = $2`,
        [change.dueDate, change.subtaskId]
    );
}

export async function setSubtaskAssignee(change: {
    subtaskId: string;
    membershipId: string | null;
}): Promise<void> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        const parent = await client.query<{ project_id: string }>(
            `select t.project_id
            from visible_subtasks s
            join visible_tasks t on t.id = s.task_id
            where s.id = $1`,
            [change.subtaskId]
        );

        const parentProjectId = parent.rows[0]?.project_id;

        if (!parentProjectId) {
            throw new NotFound("setSubtaskAssignee: subtask not found");
        }

        if (change.membershipId !== null) {
            await refuseUnlessCurrentMember(client, change.membershipId, parentProjectId);
        }

        await client.query(
            `update subtasks
            set assignee_membership_id = $1
            where id = $2`,
            [change.membershipId, change.subtaskId]
        );

        await client.query("commit");
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}


/***********************************
    INVITES
***********************************/

export async function createInvite(invite: {
    projectId: string;
    email: string;
    invitedByUserId: string;
}): Promise<Invite> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        await refuseIfProjectIsBeingDeleted(client, invite.projectId);

        const recipient = await client.query<{ id: string }>(
            `select id from users
            where lower(email) = lower($1)`,
            [invite.email]
        );

        const recipientId = recipient.rows[0]?.id;

        if (!recipientId) {
            throw new Refused("no-account", "No email found");
        }

        const member = await client.query<{ id: string }>(
            `select id from memberships
            where project_id = $1
            and user_id = $2
            and ended_at is null`,
            [invite.projectId, recipientId]
        );

        if (member.rows.length > 0) {
            throw new Refused("already-a-member", "createInvite: they are already a member of this project");
        }

        await client.query(
            `delete from invites
            where project_id = $1
            and lower(email) = lower($2)`,
            [invite.projectId, invite.email]
        );

        const { rows } = await client.query<Invite>(
            `insert into invites (project_id, email, invited_by_user_id, expires_at)
            values ($1, $2, $3, now() + interval '3 days')
            returning *`,
            [invite.projectId, invite.email, invite.invitedByUserId]
        );

        const created = rows[0];
        if (!created) {
            throw new Error("createInvite: the insert returned no row");
        }

        await client.query("commit");
        return created;
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

export async function acceptInvite(accept: {
    inviteId: string;
    userId: string;
}): Promise<{ projectId: string }> {
    const client = await pool.connect();

    try {
        await client.query("begin");

        const found = await client.query<{ project_id: string; expired: boolean }>(
            `select i.project_id, i.expires_at <= now() as expired
            from invites i
            join users u on lower(u.email) = lower(i.email)
            where i.id = $1
            and u.id = $2
            for update of i`,
            [accept.inviteId, accept.userId]
        );

        const invite = found.rows[0];

        if (!invite) {
            throw new NotFound("acceptInvite: invite not found");
        }

        if (invite.expired) {
            throw new Refused("invite-expired", "acceptInvite: this invite has expired");
        }

        await refuseIfProjectIsBeingDeleted(client, invite.project_id);

        const member = await client.query<{ id: string }>(
            `select id from memberships
            where project_id = $1
            and user_id = $2
            and ended_at is null`,
            [invite.project_id, accept.userId]
        );

        if (member.rows.length > 0) {
            throw new Refused("already-a-member", "acceptInvite: you are already a member of this project");
        }

        await client.query(
            `insert into memberships (user_id, project_id, role)
            values ($1, $2, 'associate')`,
            [accept.userId, invite.project_id]
        );

        await client.query(`delete from invites where id = $1`, [accept.inviteId]);

        await client.query("commit");
        return { projectId: invite.project_id };
    } catch (error) {
        await client.query("rollback");
        throw error;
    } finally {
        client.release();
    }
}

export async function declineInvite(decline: {
    inviteId: string;
    userId: string;
}): Promise<void> {
    const deleted = await pool.query(
        `delete from invites
        where id = $1
        and lower(email) = (select lower(email) from users where id = $2)`,
        [decline.inviteId, decline.userId]
    );

    if (deleted.rowCount === 0) {
        throw new NotFound("declineInvite: invite not found");
    }
}

export async function listInvitesForUser(userId: string): Promise<InviteForUser[]> {
    const { rows } = await pool.query<InviteForUser>(
        `select i.*, p.name as project_name, sender.email as invited_by_email
        from invites i
        join users u on lower(u.email) = lower(i.email)
        join projects p on p.id = i.project_id
        join users sender on sender.id = i.invited_by_user_id
        where u.id = $1
        and i.expires_at > now()
        order by i.created_at, i.id`,
        [userId]
    );
    return rows;
}





/***********************************
    ROUTINES
***********************************/

export async function createRoutine(routine: {
    userId: string;
    name: string;
    weekdays: number[];
}): Promise<Routine> {
    const { rows } = await pool.query<Routine>(
        `insert into routines (user_id, name, weekdays)
        values ($1, $2, $3)
        returning *`,
        [routine.userId, routine.name, routine.weekdays]
    );

    const created = rows[0];
    if (!created) {
        throw new Error("createRoutine: the insert returned no row");
    }
    return created;
}

export async function listRoutines(userId: string): Promise<RoutineToday[]> {
    const { rows } = await pool.query<RoutineToday>(
        `select r.*,
            extract(isodow from t.today) = any(r.weekdays) as due_today,
            exists (
                select 1 from completions c
                where c.routine_id = r.id
                and c.done_on = t.today
            ) as done_today
        from routines r
        join user_today t on t.user_id = r.user_id
        where r.user_id = $1
        order by r.created_at, r.id`,
        [userId]
    );
    return rows;
}

export async function completeRoutine(complete: {
    routineId: string;
    userId: string;
}): Promise<{ doneOn: string }> {
    const found = await pool.query<{ today: string }>(
        `select t.today
        from routines r
        join user_today t on t.user_id = r.user_id
        where r.id = $1
        and r.user_id = $2`,
        [complete.routineId, complete.userId]
    );

    const today = found.rows[0]?.today;

    if (!today) {
        throw new NotFound("completeRoutine: routine not found");
    }

    await pool.query(
        `insert into completions (routine_id, done_on)
        values ($1, $2)
        on conflict (routine_id, done_on) do nothing`,
        [complete.routineId, today]
    );

    return { doneOn: today };
}

export async function undoCompletion(undo: {
    routineId: string;
    userId: string;
}): Promise<void> {
    const deleted = await pool.query(
        `delete from completions
        where routine_id in (select id from routines where id = $1 and user_id = $2)
        and done_on = (select today from user_today where user_id = $2)`,
        [undo.routineId, undo.userId]
    );

    if (deleted.rowCount === 0) {
        throw new Refused("not-completed-today", "undoCompletion: not completed today");
    }
}

export async function getStreak(ask: {
    routineId: string;
    userId: string;
}): Promise<number> {
    const found = await pool.query<{ today: string; started: string; weekdays: number[] }>(
        `select t.today, (r.created_at at time zone u.timezone)::date as started, r.weekdays
        from routines r
        join users u on u.id = r.user_id
        join user_today t on t.user_id = r.user_id
        where r.id = $1
        and r.user_id = $2`,
        [ask.routineId, ask.userId]
    );

    const routine = found.rows[0];

    if (!routine) {
        throw new NotFound("getStreak: routine not found");
    }

    const log = await pool.query<{ done_on: string }>(
        `select done_on from completions where routine_id = $1`,
        [ask.routineId]
    );

    return countStreak({
        today: routine.today,
        started: routine.started,
        weekdays: routine.weekdays,
        doneOn: log.rows.map((row) => row.done_on),
    });
}











/***********************************
    HELPER FUNCTIONS
***********************************/

//Anything that sets a password calls this first. Case is ignored, since an email's is; nothing is trimmed
function refusePasswordThatIsEmail(account: { email: string; password: string }): void {
    if (account.password.toLowerCase() === account.email.toLowerCase()) {
        throw new Refused("password-is-email", "the password cannot be the email");
    }
}

//The other half of the subtask date rule: not before the asker's today, a calendar day in their own timezone, from
//user_today. Checked when a date is set, never continuously, so a subtask going overdue stays savable. It needs the
//asker, so it runs where there is one: every route passes it. A caller with none — the seed, or a test of another
//rule — sets no today to check against
async function refuseDueDateBeforeToday(userId: string | undefined, dueDate: string): Promise<void> {
    if (userId === undefined) {
        return;
    }

    const { rows } = await pool.query<{ today: string }>(
        `select today::text as today
        from user_today
        where user_id = $1`,
        [userId]
    );

    const today = rows[0]?.today;

    if (today && dueDate < today) {
        throw new Refused("subtask-due-before-today", "a subtask cannot be due before today");
    }
}

async function refuseDueDateAfterParent(taskId: string, dueDate: string): Promise<void> {
    const { rows } = await pool.query<{ due_date: string | null }>(
        `select due_date
        from tasks
        where id = $1`,
        [taskId]
    );

    const parentDueDate = rows[0]?.due_date;

    if (parentDueDate && dueDate > parentDueDate) {
        throw new Refused("subtask-due-after-task", "a subtask cannot be due after its task");
    }
}

async function renumberTasks(client: PoolClient, ids: string[]): Promise<void> {
    for (const [index, id] of ids.entries()) {
        await client.query(
            `update tasks
            set position = $1
            where id = $2`,
            [(index + 1) * 65536, id]
        );
    }
}

//renumberTasks for one task's subtasks: clean spacing again, in the order given
async function renumberSubtasks(client: PoolClient, ids: string[]): Promise<void> {
    for (const [index, id] of ids.entries()) {
        await client.query(
            `update subtasks
            set position = $1
            where id = $2`,
            [(index + 1) * 65536, id]
        );
    }
}

async function refuseUnlessCurrentMember(
    client: PoolClient,
    membershipId: string,
    projectId: string
): Promise<void> {
    const { rows } = await client.query<{ id: string }>(
        `select id from memberships
        where id = $1
        and project_id = $2
        and ended_at is null
        for update`,
        [membershipId, projectId]
    );

    if (rows.length === 0) {
        throw new Refused("assignee-not-a-member", "the assignee must be a current member of the project");
    }
}

async function refuseIfProjectIsBeingDeleted(
    client: PoolClient,
    projectId: string
): Promise<void> {
    const { rows } = await client.query<{ deletion_scheduled_at: Date | null }>(
        `select deletion_scheduled_at
        from projects
        where id = $1
        for share`,
        [projectId]
    );

    if (rows[0]?.deletion_scheduled_at) {
        throw new Refused("project-being-deleted", "the project is being deleted");
    }
}

async function endMembership(
    client: PoolClient,
    member: { projectId: string; userId: string }
): Promise<void> {
    const { rows } = await client.query<{ id: string; role: Role }>(
        `select id, role from memberships
        where project_id = $1
        and user_id = $2
        and ended_at is null
        for update`,
        [member.projectId, member.userId]
    );

    const membership = rows[0];

    if (!membership) {
        throw new NotFound("removeMember: membership not found");
    }

    if (membership.role === "lead") {
        throw new Refused("cannot-remove-lead", "Cannot remove the project's lead");
    }

    await client.query(
        `update memberships
        set ended_at = now()
        where id = $1`,
        [membership.id]
    );

    await client.query(
        `update tasks
        set assignee_membership_id = null
        where assignee_membership_id = $1`,
        [membership.id]
    );

    await client.query(
        `update subtasks
        set assignee_membership_id = null
        where assignee_membership_id = $1`,
        [membership.id]
    );
}