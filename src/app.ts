import express, { type ErrorRequestHandler, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import {
    listProjectsForUser,
    listRoutines,
    listInvitesForUser,
    createProject,
    createRoutine,
    listTasks,
    createTask,
    deleteProject,
    renameProject,
    restoreProject,
    deleteProjectNow,
    listMembers,
    removeMember,
    transferLeadership,
    createInvite,
    acceptInvite,
    declineInvite,
    findTaskProject,
    setTaskStatus,
    setTaskPriority,
    setTaskNotes,
    renameTask,
    countSubtaskDatesCleared,
    setTaskDueDate,
    setTaskAssignee,
    moveTask,
    deleteTask,
    listSubtasks,
    createSubtask,
    findSubtaskProject,
    setSubtaskStatus,
    setSubtaskPriority,
    setSubtaskNotes,
    renameSubtask,
    moveSubtask,
    setSubtaskDueDate,
    setSubtaskAssignee,
    deleteSubtask,
    completeRoutine,
    undoCompletion,
    getStreak,
    deleteAccount,
    findSessionUser,
    registerUser,
    createSession,
    logIn,
    getUser,
    endSession,
    setTimezone,
    changePassword,
    exportProject,
    type ProjectForUser,
} from "./queries.js";
import { pool } from "./db.js";
import { NotFound, Refused } from "./errors.js";
import { toCsv } from "./csv.js";
import { startInvite, startLogin, startPasswordCheck, startRegistration, visitorKey } from "./limits.js";

//Tells TypeScript what res.locals holds. Without this it’s any, which TypeScript never checks.
//userId and sessionToken are set by "who is asking", for every route below it.
//project is set only by requireMember and requireLead, so only a route that names one of them may read it
declare global {
    namespace Express {
        interface Locals {
            userId: string;
            sessionToken: string;
            project: ProjectForUser;
        }
    }
}

//An id is 1 to 18 digits with no leading zero. Anything else would reach Postgres as an error, not as an id
const idPattern = /^[1-9][0-9]{0,17}$/;

//The same rule, for an id sent in a body
const id = z.string().regex(idPattern);

//	Creates the app
export const app = express();

//Stops Express adding an X-Powered-By: Express header to every response
app.disable("x-powered-by");

//A browser marks every request with where it was started, in Sec-Fetch-Site; Taskco's own pages send same-origin.
//A request that changes something, started anywhere else — another site, or another app on this machine — is refused
//before anything else runs. No header at all (curl, the tests, a browser too old to send it) passes
const readOnlyMethods = new Set(["GET", "HEAD", "OPTIONS"]);

app.use((req, res, next) => {
    const startedOn = req.get("Sec-Fetch-Site");

    if (!readOnlyMethods.has(req.method) && startedOn !== undefined && startedOn !== "same-origin") {
        res.status(403).json({ error: "This request came from another site", code: "other-origin" });
        return;
    }

    next();
});

//Postgres cannot store the character \u0000 in text, so a body holding one anywhere is refused as it is read
function refuseNul(_key: string, value: unknown): unknown {
    if (typeof value === "string" && value.includes("\u0000")) {
        throw new SyntaxError("The body holds a NUL character");
    }
    return value;
}

app.use(express.json({ reviver: refuseNul }));

/***********************************
    LOGGING IN
***********************************/

//The cookie that carries a session's token. The browser sends it back on every request to this server
const sessionCookie = "__Host-taskco_session";

//HttpOnly: page scripts cannot read it. Secure: it travels only over HTTPS, which browsers also allow localhost.
//SameSite=Strict: a request another site starts never carries it. The name's __Host- makes a browser refuse the cookie
//unless it is Secure, for the whole site and for this host alone, so a sibling subdomain cannot set one in its place
const sessionCookieOptions = { httpOnly: true, secure: true, sameSite: "strict", path: "/" } as const;

//Lasts as long as the session it carries: thirty days. A browser keeps one cookie of this name, so the session the
//request arrived with, if any, can never be sent from it again. It ends here rather than living out its thirty days
async function replaceSessionCookie(req: Request, res: Response, token: string): Promise<void> {
    const replaced = readCookie(req, sessionCookie);

    if (replaced) {
        await endSession(replaced);
    }

    res.cookie(sessionCookie, token, { ...sessionCookieOptions, maxAge: 30 * 24 * 60 * 60 * 1000 });
}

//The value of one cookie in a Cookie header, which holds them all: "theme=dark; __Host-taskco_session=abc"
function readCookie(req: Request, name: string): string | undefined {
    for (const pair of (req.get("Cookie") ?? "").split(";")) {
        const [key, ...value] = pair.trim().split("=");
        if (key === name) return value.join("=");
    }
    return undefined;
}

//The timezone is the browser's own; Postgres decides whether it knows the name
const newAccount = z.strictObject({
    email: z.email().max(254),
    password: z.string().min(8).max(128),
    timezone: z.string().min(1).max(100),
});

//For whatever watches the server, which has no account: 200 while the API and its database both answer
app.get("/health", async (req, res) => {
    await pool.query("select 1");
    res.json({ ok: true });
});

//The routes anyone may use, logged in or not. They sit above "who is asking", so it never runs for them.
//Registering logs the new account in at once
app.post("/users", async (req, res) => {
    const body = newAccount.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    const wait = startRegistration(visitorKey(req.ip), Date.now());

    if (wait > 0) {
        res.set("Retry-After", String(wait));
        res.status(429).json({ error: "Too many new accounts from here. Try again later", code: "too-many-accounts" });
        return;
    }

    const user = await registerUser(body.data);
    await replaceSessionCookie(req, res, await createSession(user.id));
    res.status(201).json({ user });
});

//No rules about the shape of either field here: anything that does not match an account is the same wrong answer
const credentials = z.strictObject({
    email: z.string().max(254),
    password: z.string().max(128),
});

//A wrong password and an email nobody has get the same words, so this cannot be used to learn who has an account
app.post("/sessions", async (req, res) => {
    const body = credentials.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    //Counted before the password is checked, so guesses sent all at once are counted too
    const login = startLogin({ visitor: visitorKey(req.ip), email: body.data.email }, Date.now());

    if (login.wait > 0) {
        res.set("Retry-After", String(login.wait));
        res.status(429).json({ error: "Too many attempts. Try again later", code: "too-many-attempts" });
        return;
    }

    let session: Awaited<ReturnType<typeof logIn>>;

    try {
        session = await logIn(body.data);
    } catch (error) {
        login.abandoned();
        throw error;
    }

    if (session) {
        login.succeeded();
    }

    if (!session) {
        res.status(401).json({ error: "The email or password is wrong", code: "wrong-email-or-password" });
        return;
    }

    await replaceSessionCookie(req, res, session.token);
    res.status(201).json({ user: session.user });
});


/***********************************
    WHO IS ASKING, AND MAY THEY
***********************************/

//Who is asking: the account whose live session the cookie names. This runs before every route below it; no cookie,
//or one naming no live session → 401. Otherwise it stores the account's id and next() moves on to the route
app.use(async (req, res, next) => {
    const token = readCookie(req, sessionCookie);
    const userId = token ? await findSessionUser(token) : undefined;

    if (!token || !userId) {
        res.status(401).json({ error: "Log in first", code: "not-logged-in" });
        return;
    }

    res.locals.userId = userId;
    res.locals.sessionToken = token;
    next();
});

//An id in the path that cannot be an id names nothing: 404, before it can reach Postgres as an error
for (const name of ["projectId", "taskId", "subtaskId", "userId", "inviteId", "routineId"]) {
    app.param(name, (req, res, next, value) => {
        if (!idPattern.test(value)) {
            res.status(404).json({ error: "Not found", code: "not-found" });
            return;
        }
        next();
    });
}

//The ids a path can name that lead to a project
type PathIds = { projectId?: string; taskId?: string; subtaskId?: string };

//The project a path is about: named in it, or found through the task or subtask it names. Their project is never taken from the
//path, so a request cannot pass the check for one project while acting on a task in another
async function projectIdOf(params: PathIds): Promise<string | undefined> {
    if (params.projectId) return params.projectId;
    if (params.taskId) return findTaskProject(params.taskId);
    if (params.subtaskId) return findSubtaskProject(params.subtaskId);
    return undefined;
}

//May they? The project a request is about, as the asker sees it — with their role in it — or undefined when they cannot see it.
//It is looked up in the asker's own project list, so who can see a project stays written once, in listProjectsForUser
async function projectFor(params: PathIds, userId: string): Promise<ProjectForUser | undefined> {
    const projectId = await projectIdOf(params);
    const projects = await listProjectsForUser(userId);
    return projects.find((p) => p.id === projectId);
}

//For anyone in the project. Someone who cannot see it gets 404: the same answer as a project that does not exist.
//Written as a generic function rather than a RequestHandler so the route after it keeps the exact types of its own path
async function requireMember<P extends PathIds>(req: Request<P>, res: Response, next: NextFunction): Promise<void> {
    const project = await projectFor(req.params, res.locals.userId);

    if (!project) {
        res.status(404).json({ error: "Not found", code: "not-found" });
        return;
    }

    res.locals.project = project;
    next();
}

//For the Lead only. An Associate gets 403: they can already see the project, so "not found" would be a lie they can disprove
async function requireLead<P extends PathIds>(req: Request<P>, res: Response, next: NextFunction): Promise<void> {
    const project = await projectFor(req.params, res.locals.userId);

    if (!project) {
        res.status(404).json({ error: "Not found", code: "not-found" });
        return;
    }

    if (project.role !== "lead") {
        res.status(403).json({ error: "Only the project's Lead can do that", code: "lead-only" });
        return;
    }

    res.locals.project = project;
    next();
}


/***********************************
    PROJECTS
***********************************/

//The endpoint. GET /projects runs your function with the stored id and sends the list back, wrapped as { projects: [...] }
app.get("/projects", async (req, res) => {
    const projects = await listProjectsForUser(res.locals.userId);
    res.json({ projects });
});

//How long text may be. The web pages' fields stop at the same lengths
const name = z.string().trim().min(1).max(100);
const title = z.string().trim().min(1).max(200);
const notes = z.string().max(10_000);

const newProject = z.strictObject({
    name,
});

app.post("/projects", async (req, res) => {
    const body = newProject.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    const project = await createProject(body.data.name, res.locals.userId);
    res.status(201).json({ project });
});

//A new name, by the same rule as a new project's: trimmed, and not blank
const projectName = z.strictObject({
    name,
});

app.put("/projects/:projectId/name", requireLead, async (req, res) => {
    const body = projectName.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await renameProject({ projectId: req.params.projectId, name: body.data.name });
    res.status(204).end();
});

//Delete mode: thirty days in which the Lead can still undo it. The waiting deletion is its own small resource, so undoing it is a DELETE
app.post("/projects/:projectId/deletion", requireLead, async (req, res) => {
    const { scheduledFor } = await deleteProject(res.locals.project.id);
    res.status(201).json({ scheduledFor });
});

//The Lead still sees a project being deleted, inside its thirty days, so requireLead lets them through to undo it
app.delete("/projects/:projectId/deletion", requireLead, async (req, res) => {
    await restoreProject(res.locals.project.id);
    res.status(204).end();
});

//"Delete permanently now": a choice made instead of delete mode, so it is refused once delete mode has begun
app.delete("/projects/:projectId", requireLead, async (req, res) => {
    await deleteProjectNow(res.locals.project.id);
    res.status(204).end();
});


const statusWords = { not_started: "Not Started", in_progress: "In Progress", on_hold: "On Hold", completed: "Completed" };
const priorityWords = { low: "Low", med: "Med", high: "High" };

//The project's tasks as a file. requireLead lets the Lead of a project being deleted through, which is when it matters most
app.get("/projects/:projectId/export", requireLead, async (req, res) => {
    const rows = await exportProject(res.locals.project.id);

    const csv = toCsv([
        ["Type", "Title", "Task", "Status", "Priority", "Due date", "Assigned to", "Notes"],
        ...rows.map((row) => [
            row.kind === "task" ? "Task" : "Subtask",
            row.title,
            row.task_title,
            statusWords[row.status],
            row.priority && priorityWords[row.priority],
            row.due_date,
            row.assignee,
            row.notes,
        ]),
    ]);

    //Characters a file's name cannot hold, on one system or another
    res.attachment(`${res.locals.project.name.replace(/[\\/:*?"<>|\x00-\x1f]/g, "-")}.csv`);
    res.set("Cache-Control", "no-store");
    res.type("text/csv").send(csv);
});


/***********************************
    MEMBERS
***********************************/

//Who is in the project now. Each member's membership_id is what a task's assignee is set to
app.get("/projects/:projectId/members", requireMember, async (req, res) => {
    const members = await listMembers({ projectId: res.locals.project.id, userId: res.locals.userId });
    res.json({ members });
});

//The Lead may remove anyone but themselves; anyone else may only remove themselves, which is leaving
app.delete("/projects/:projectId/members/:userId", requireMember, async (req, res) => {
    const userId = req.params.userId;
    const leaving = userId === res.locals.userId;

    if (res.locals.project.role !== "lead" && !leaving) {
        res.status(403).json({ error: "Only the project's Lead can do that", code: "lead-only" });
        return;
    }

    await removeMember({ projectId: res.locals.project.id, userId });
    res.status(204).end();
});

const transfer = z.strictObject({
    toUserId: id,
    outgoing: z.enum(["stay", "leave"]),
});

//Hands the project to another member at once. The old Lead chooses to stay as an Associate or to leave
app.post("/projects/:projectId/transfer", requireLead, async (req, res) => {
    const body = transfer.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await transferLeadership({
        projectId: res.locals.project.id,
        toUserId: body.data.toUserId,
        outgoing: body.data.outgoing,
    });
    res.status(204).end();
});


/***********************************
    INVITES
***********************************/

app.get("/invites", async (req, res) => {
    const invites = await listInvitesForUser(res.locals.userId);
    res.json({ invites });
});

//254 characters is the longest address an email system will carry
const newInvite = z.strictObject({
    email: z.email().max(254),
});

//The Lead invites an existing user by address. Who sent it is the asker, never something the body can say
app.post("/projects/:projectId/invites", requireLead, async (req, res) => {
    const body = newInvite.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    const wait = startInvite(res.locals.userId, Date.now());

    if (wait > 0) {
        res.set("Retry-After", String(wait));
        res.status(429).json({ error: "Too many invites. Try again later", code: "too-many-invites" });
        return;
    }

    const invite = await createInvite({
        projectId: res.locals.project.id,
        email: body.data.email,
        invitedByUserId: res.locals.userId,
    });
    res.status(201).json({ invite });
});

//The request names only the invite. acceptInvite checks it is addressed to the asker, so someone else's invite is "not found"
app.post("/invites/:inviteId/accept", async (req, res) => {
    const { projectId } = await acceptInvite({ inviteId: req.params.inviteId, userId: res.locals.userId });
    res.json({ projectId });
});

//Declining destroys the invite and tells nobody. Only the person it is addressed to can decline it
app.delete("/invites/:inviteId", async (req, res) => {
    await declineInvite({ inviteId: req.params.inviteId, userId: res.locals.userId });
    res.status(204).end();
});


/***********************************
    TASKS
***********************************/

app.get("/projects/:projectId/tasks", requireMember, async (req, res) => {
    const tasks = await listTasks({ projectId: res.locals.project.id, userId: res.locals.userId });
    res.json({ tasks });
});

//A calendar day Postgres can hold: its calendar has no year 0000
const day = z.iso.date().refine((date) => !date.startsWith("0000"), { message: "There is no year 0000" });

const newTask = z.strictObject({
    title,
    dueDate: day.optional(),
});

app.post("/projects/:projectId/tasks", requireLead, async (req, res) => {
    const body = newTask.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    const task = await createTask({
        projectId: res.locals.project.id,
        title: body.data.title,
        dueDate: body.data.dueDate,
    });
    res.status(201).json({ task });
});

const taskStatus = z.strictObject({
    status: z.enum(["not_started", "in_progress", "on_hold", "completed"]),
});

//Status and notes are the two things an Associate may change
app.put("/tasks/:taskId/status", requireMember, async (req, res) => {
    const body = taskStatus.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await setTaskStatus({ taskId: req.params.taskId, status: body.data.status });
    res.status(204).end();
});

//null is "Not set": nobody has decided yet, which is different from Low
const taskPriority = z.strictObject({
    priority: z.enum(["low", "med", "high"]).nullable(),
});

app.put("/tasks/:taskId/priority", requireLead, async (req, res) => {
    const body = taskPriority.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await setTaskPriority({ taskId: req.params.taskId, priority: body.data.priority });
    res.status(204).end();
});

//Blank notes are stored as empty, by setTaskNotes, so "no notes" has one spelling
const taskNotes = z.strictObject({
    notes: notes.nullable(),
});

app.put("/tasks/:taskId/notes", requireMember, async (req, res) => {
    const body = taskNotes.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await setTaskNotes({ taskId: req.params.taskId, notes: body.data.notes });
    res.status(204).end();
});

//A new title, by the same rule as a new task's: trimmed, and not blank
const taskTitle = z.strictObject({
    title,
});

app.put("/tasks/:taskId/title", requireLead, async (req, res) => {
    const body = taskTitle.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await renameTask({ taskId: req.params.taskId, title: body.data.title });
    res.status(204).end();
});

//A calendar day, or null for "TBD"
const dueDate = z.strictObject({
    dueDate: day.nullable(),
});

//Moving a date earlier clears the subtask dates now past it, in the same transaction; the answer says how many
app.put("/tasks/:taskId/due-date", requireLead, async (req, res) => {
    const body = dueDate.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    const { clearedSubtasks } = await setTaskDueDate({ taskId: req.params.taskId, dueDate: body.data.dueDate });
    res.json({ clearedSubtasks });
});

//Before a task's date moves: how many subtask dates the new one would clear, so the Lead can be asked first. The date
//comes in the query, since a GET has no body; a refused one answers invalid-body all the same
const dueDateClears = z.object({
    dueDate: day,
});

app.get("/tasks/:taskId/due-date-clears", requireLead, async (req, res) => {
    const query = dueDateClears.safeParse(req.query);

    if (!query.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: query.error.issues });
        return;
    }

    const clears = await countSubtaskDatesCleared({ taskId: req.params.taskId, dueDate: query.data.dueDate });
    res.json({ clears });
});

//An assignee is a membership, from the members list, or null for nobody
const assignee = z.strictObject({
    membershipId: id.nullable(),
});

app.put("/tasks/:taskId/assignee", requireLead, async (req, res) => {
    const body = assignee.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await setTaskAssignee({ taskId: req.params.taskId, membershipId: body.data.membershipId });
    res.status(204).end();
});

//A move names the neighbours the task lands between, which is what a drag knows. No after means the top; no before, the bottom
const position = z
    .strictObject({
        afterTaskId: id.optional(),
        beforeTaskId: id.optional(),
    })
    .refine((body) => body.afterTaskId || body.beforeTaskId, { message: "Name at least one neighbour" });

app.put("/tasks/:taskId/position", requireLead, async (req, res) => {
    const body = position.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await moveTask({
        taskId: req.params.taskId,
        afterTaskId: body.data.afterTaskId,
        beforeTaskId: body.data.beforeTaskId,
    });
    res.status(204).end();
});

//A soft delete: the row stays, with the moment it was deleted, and its subtasks are hidden with it
app.delete("/tasks/:taskId", requireLead, async (req, res) => {
    await deleteTask(req.params.taskId);
    res.status(204).end();
});


/***********************************
    SUBTASKS
***********************************/

app.get("/tasks/:taskId/subtasks", requireMember, async (req, res) => {
    const subtasks = await listSubtasks({ taskId: req.params.taskId, userId: res.locals.userId });
    res.json({ subtasks });
});

//A subtask is made from the same two fields as a task, so it is checked by the same rule
app.post("/tasks/:taskId/subtasks", requireLead, async (req, res) => {
    const body = newTask.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    const subtask = await createSubtask({
        taskId: req.params.taskId,
        title: body.data.title,
        dueDate: body.data.dueDate,
        userId: res.locals.userId,
    });
    res.status(201).json({ subtask });
});

//A subtask's fields follow its task's rules: status and notes for any member, everything else for the Lead
app.put("/subtasks/:subtaskId/status", requireMember, async (req, res) => {
    const body = taskStatus.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await setSubtaskStatus({ subtaskId: req.params.subtaskId, status: body.data.status });
    res.status(204).end();
});

app.put("/subtasks/:subtaskId/priority", requireLead, async (req, res) => {
    const body = taskPriority.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await setSubtaskPriority({ subtaskId: req.params.subtaskId, priority: body.data.priority });
    res.status(204).end();
});

app.put("/subtasks/:subtaskId/notes", requireMember, async (req, res) => {
    const body = taskNotes.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await setSubtaskNotes({ subtaskId: req.params.subtaskId, notes: body.data.notes });
    res.status(204).end();
});

//A new title, by the same rule as a task's
app.put("/subtasks/:subtaskId/title", requireLead, async (req, res) => {
    const body = taskTitle.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await renameSubtask({ subtaskId: req.params.subtaskId, title: body.data.title });
    res.status(204).end();
});

//A subtask's new place among its task's subtasks, named by its neighbours, as a task's is
const subtaskPosition = z
    .strictObject({
        afterSubtaskId: id.optional(),
        beforeSubtaskId: id.optional(),
    })
    .refine((body) => body.afterSubtaskId || body.beforeSubtaskId, { message: "Name at least one neighbour" });

app.put("/subtasks/:subtaskId/position", requireLead, async (req, res) => {
    const body = subtaskPosition.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await moveSubtask({
        subtaskId: req.params.subtaskId,
        afterSubtaskId: body.data.afterSubtaskId,
        beforeSubtaskId: body.data.beforeSubtaskId,
    });
    res.status(204).end();
});

//A subtask may not be due after its task. That is checked when the date is set, not continuously
app.put("/subtasks/:subtaskId/due-date", requireLead, async (req, res) => {
    const body = dueDate.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await setSubtaskDueDate({ subtaskId: req.params.subtaskId, dueDate: body.data.dueDate, userId: res.locals.userId });
    res.status(204).end();
});

app.put("/subtasks/:subtaskId/assignee", requireLead, async (req, res) => {
    const body = assignee.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    await setSubtaskAssignee({ subtaskId: req.params.subtaskId, membershipId: body.data.membershipId });
    res.status(204).end();
});

//A soft delete, like a task's: the row stays, and the place it took under the fifty is free again
app.delete("/subtasks/:subtaskId", requireLead, async (req, res) => {
    await deleteSubtask(req.params.subtaskId);
    res.status(204).end();
});


/***********************************
    ROUTINES
***********************************/

app.get("/routines", async (req, res) => {
    const routines = await listRoutines(res.locals.userId);
    res.json({ routines });
});

const newRoutine = z.strictObject({
    name,
    weekdays: z
        .array(z.number().int().min(1).max(7))
        .min(1)
        .max(7)
        .refine((days) => new Set(days).size === days.length, { message: "Name each day once" }),
});

app.post("/routines", async (req, res) => {
    const body = newRoutine.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    const routine = await createRoutine({
        userId: res.locals.userId,
        name: body.data.name,
        weekdays: body.data.weekdays,
    });
    res.status(201).json({ routine });
});

//The client says "done today", never which day: the server dates it on the owner's own calendar.
//A PUT, because doing it twice leaves the same one completion. Routines are private, so no project check applies
app.put("/routines/:routineId/completions/today", async (req, res) => {
    const { doneOn } = await completeRoutine({ routineId: req.params.routineId, userId: res.locals.userId });
    res.json({ doneOn });
});

//Only today can be undone; yesterday is history
app.delete("/routines/:routineId/completions/today", async (req, res) => {
    await undoCompletion({ routineId: req.params.routineId, userId: res.locals.userId });
    res.status(204).end();
});

//One routine's streak, computed from its log on every request; nothing about it is stored
app.get("/routines/:routineId/streak", async (req, res) => {
    const streak = await getStreak({ routineId: req.params.routineId, userId: res.locals.userId });
    res.json({ streak });
});


/***********************************
    ACCOUNT
***********************************/

//The asker's own account. Transfers come first, one project at a time; whatever the account still leads enters delete mode with it.
//There is no DELETE: an account being deleted has no session that counts, so the way back is logging in, which reopens it
app.post("/account/deletion", async (req, res) => {
    const { scheduledFor } = await deleteAccount(res.locals.userId);
    res.status(201).json({ scheduledFor });
});

//Who is logged in. A frontend asks this first, to know whether to show the login screen
app.get("/account", async (req, res) => {
    const user = await getUser(res.locals.userId);
    res.json({ user });
});

const newTimezone = z.strictObject({
    timezone: z.string().min(1).max(100),
});

app.put("/account/timezone", async (req, res) => {
    const body = newTimezone.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    const user = await setTimezone({ userId: res.locals.userId, timezone: body.data.timezone });
    res.json({ user });
});

const newPassword = z.strictObject({
    currentPassword: z.string().max(128),
    newPassword: z.string().min(8).max(128),
});

//A wrong current password is 409, not 401: the asker is logged in, and a 401 would send them to the login page
app.put("/account/password", async (req, res) => {
    const body = newPassword.safeParse(req.body);

    if (!body.success) {
        res.status(400).json({ error: "The request body is not valid", code: "invalid-body", issues: body.error.issues });
        return;
    }

    const check = startPasswordCheck(res.locals.userId, Date.now());

    if (check.wait > 0) {
        res.set("Retry-After", String(check.wait));
        res.status(429).json({ error: "Too many attempts. Try again later", code: "too-many-attempts" });
        return;
    }

    await changePassword({ userId: res.locals.userId, token: res.locals.sessionToken, ...body.data });
    check.succeeded();
    res.status(204).end();
});

//Logging out ends this session only; the account's sessions on other devices go on. The browser is told to forget the cookie
app.delete("/sessions/current", async (req, res) => {
    await endSession(res.locals.sessionToken);
    res.clearCookie(sessionCookie, sessionCookieOptions);
    res.status(204).end();
});


/***********************************
    NOT FOUND, AND ERRORS
***********************************/

app.use((req, res) => {
    res.status(404).json({ error: "Not found", code: "not-found" });
});

export const handleErrors: ErrorRequestHandler = (error, req, res, next) => {
    if (error.type === "entity.parse.failed") {
        res.status(400).json({ error: "The request body is not valid JSON", code: "invalid-json" });
        return;
    }

    if (error.type === "entity.too.large") {
        res.status(413).json({ error: "The request body is too large", code: "body-too-large" });
        return;
    }

    //An error that carries a 4xx of its own says the request is at fault: express.json() given a character set or an
    //encoding it cannot read (415), or Express given a path with an escape it cannot decode (400). Not ours, so not logged
    if (typeof error.status === "number" && error.status >= 400 && error.status < 500) {
        res.status(error.status).json({ error: "The request cannot be read", code: "unreadable-request" });
        return;
    }

    if (error instanceof NotFound) {
        res.status(404).json({ error: "Not found", code: "not-found" });
        return;
    }

    //A refusal's message starts with the function that refused, for whoever reads the terminal. The asker gets the reason
    //in words, and its code, which is what a screen reads to choose its own words
    if (error instanceof Refused) {
        res.status(409).json({ error: error.message.replace(/^\w+: /, ""), code: error.code });
        return;
    }

    console.error(error);
    res.status(500).json({ error: "Something went wrong", code: "server-error" });
};

app.use(handleErrors);
