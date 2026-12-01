import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../app.js";
import { cookieFor } from "../testing/session.js";
import {
    createUser,
    createProject,
    addMember,
    createTask,
    createSubtask,
    deleteProject,
    deleteTask,
    deleteSubtask,
    listMembers,
    moveTask,
    setTaskAssignee,
    setTaskNotes,
    setTaskPriority,
    setTaskStatus,
} from "../queries.js";


const header = "Type,Title,Task,Status,Priority,Due date,Assigned to,Notes";

//Ana leads Website, and Ben is an Associate in it
async function website() {
    const ana = await createUser("ana@example.com", "Europe/Zagreb");
    const ben = await createUser("ben@example.com", "Europe/Zagreb");
    const project = await createProject("Website", ana.id);
    await addMember({ projectId: project.id, userId: ben.id, role: "associate" });
    return { ana, ben, project };
}

async function exported(project: { id: string }, user: { id: string }) {
    return request(app)
        .get(`/projects/${project.id}/export`)
        .set("Cookie", await cookieFor(user));
}

//The file's lines, without the mark at its start that tells Excel it is UTF-8
function lines(text: string): string[] {
    expect(text.charCodeAt(0)).toBe(0xfeff);
    return text.slice(1).trimEnd().split("\r\n");
}


describe("GET /projects/:projectId/export", () => {
    it("gives the Lead one row for each task, with its subtasks under it, in the list's order", async () => {
        //CREATE
        const { ana, ben, project } = await website();
        const gate = await createTask({ projectId: project.id, title: "Fix the gate", dueDate: "2026-12-20" });
        const paint = await createTask({ projectId: project.id, title: "Paint" });
        await createSubtask({ taskId: gate.id, title: "Buy hinges", dueDate: "2026-12-18" });
        await setTaskStatus({ taskId: gate.id, status: "in_progress" });
        await setTaskPriority({ taskId: gate.id, priority: "high" });
        await setTaskNotes({ taskId: gate.id, notes: "The left one" });
        const members = await listMembers({ projectId: project.id, userId: ana.id });
        await setTaskAssignee({ taskId: paint.id, membershipId: members.find((m) => m.user_id === ben.id)!.membership_id });
        await moveTask({ taskId: paint.id, beforeTaskId: gate.id });

        //TEST
        const response = await exported(project, ana);

        expect(response.status).toBe(200);
        expect(lines(response.text)).toEqual([
            header,
            "Task,Paint,,Not Started,,,ben@example.com,",
            "Task,Fix the gate,,In Progress,High,2026-12-20,ana@example.com,The left one",
            "Subtask,Buy hinges,Fix the gate,Not Started,,2026-12-18,ana@example.com,",
        ]);
    });

    it("is a file to save, named after the project, and never kept by a cache", async () => {
        //CREATE
        const { ana, project } = await website();

        //TEST
        const response = await exported(project, ana);

        expect(response.headers["content-type"]).toBe("text/csv; charset=utf-8");
        expect(response.headers["content-disposition"]).toBe('attachment; filename="Website.csv"');
        expect(response.headers["cache-control"]).toBe("no-store");
        expect(lines(response.text)).toEqual([header]);
    });

    it("makes a file name of a project name that could not be one", async () => {
        //CREATE
        const { ana } = await website();
        const project = await createProject('a/b\\c:"d" Čaša', ana.id);

        //TEST
        const response = await exported(project, ana);

        expect(response.status).toBe(200);
        expect(decodeURIComponent(response.headers["content-disposition"]!)).toContain("a-b-c--d- Čaša.csv");
    });

    it("quotes commas, quotes and line breaks", async () => {
        //CREATE
        const { ana, project } = await website();
        const task = await createTask({ projectId: project.id, title: 'Nuts, bolts and "screws"' });
        await setTaskNotes({ taskId: task.id, notes: "one\ntwo" });

        //TEST
        const response = await exported(project, ana);

        expect(response.text).toContain('Task,"Nuts, bolts and ""screws""",,Not Started,,,ana@example.com,"one\ntwo"\r\n');
    });

    it.each(["=1+1", "+1", "-1", "@SUM(A1)", "\t=1"])("stops a spreadsheet reading %j as a formula", async (notes) => {
        //CREATE
        const { ana, project } = await website();
        const task = await createTask({ projectId: project.id, title: "Paint" });
        //Straight to the table: setTaskNotes trims, so a leading tab would not be there to test
        await (await import("../db.js")).pool.query("update tasks set notes = $1 where id = $2", [notes, task.id]);

        //TEST
        const response = await exported(project, ana);

        expect(response.text).toContain(`ana@example.com,'${notes}\r\n`);
    });

    it("leaves out what was deleted, and the subtasks of a deleted task", async () => {
        //CREATE
        const { ana, project } = await website();
        const kept = await createTask({ projectId: project.id, title: "Kept" });
        const gone = await createTask({ projectId: project.id, title: "Gone" });
        await createSubtask({ taskId: gone.id, title: "Under gone" });
        const sub = await createSubtask({ taskId: kept.id, title: "Deleted subtask" });
        await deleteSubtask(sub.id);
        await deleteTask(gone.id);

        //TEST
        const response = await exported(project, ana);

        expect(lines(response.text)).toHaveLength(2);
        expect(response.text).toContain("Kept");
    });

    it("leaves out other projects' tasks", async () => {
        //CREATE
        const { ana, project } = await website();
        const other = await createProject("Garden", ana.id);
        await createTask({ projectId: other.id, title: "Weed" });

        //TEST
        expect(lines((await exported(project, ana)).text)).toEqual([header]);
    });

    it("still gives the Lead everything while the project is being deleted", async () => {
        //CREATE
        const { ana, project } = await website();
        const task = await createTask({ projectId: project.id, title: "Paint" });
        await createSubtask({ taskId: task.id, title: "Buy paint" });
        await deleteProject(project.id);

        //TEST
        const response = await exported(project, ana);

        expect(response.status).toBe(200);
        expect(lines(response.text)).toHaveLength(3);
    });

    it("answers 403 to an Associate", async () => {
        //CREATE
        const { ben, project } = await website();

        //TEST
        expect((await exported(project, ben)).status).toBe(403);
    });

    it("answers 404 to an Associate while it is being deleted, and to someone outside it", async () => {
        //CREATE
        const { ben, project } = await website();
        const cara = await createUser("cara@example.com", "Europe/Zagreb");

        //TEST
        expect((await exported(project, cara)).status).toBe(404);
        await deleteProject(project.id);
        expect((await exported(project, ben)).status).toBe(404);
    });

    it("refuses a request that does not say who is asking", async () => {
        //TEST
        expect((await request(app).get("/projects/1/export")).status).toBe(401);
    });
});
