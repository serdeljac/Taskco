import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../app.js";
import { cookieFor } from "../testing/session.js";
import { createUser, createProject, createTask, createSubtask } from "../queries.js";


//Ana leads Website, with one task and one subtask, and every path that takes text is named here
async function paths() {
    const ana = await createUser("ana@example.com", "Europe/Zagreb");
    const project = await createProject("Website", ana.id);
    const task = await createTask({ projectId: project.id, title: "Fix the gate" });
    const subtask = await createSubtask({ taskId: task.id, title: "Buy hinges" });

    return {
        cookie: await cookieFor(ana),
        texts: [
            { method: "post", path: "/projects", field: "name", most: 100, rest: {} },
            { method: "put", path: `/projects/${project.id}/name`, field: "name", most: 100, rest: {} },
            { method: "post", path: "/routines", field: "name", most: 100, rest: { weekdays: [1] } },
            { method: "post", path: `/projects/${project.id}/tasks`, field: "title", most: 200, rest: {} },
            { method: "put", path: `/tasks/${task.id}/title`, field: "title", most: 200, rest: {} },
            { method: "post", path: `/tasks/${task.id}/subtasks`, field: "title", most: 200, rest: {} },
            { method: "put", path: `/subtasks/${subtask.id}/title`, field: "title", most: 200, rest: {} },
            { method: "put", path: `/tasks/${task.id}/notes`, field: "notes", most: 10000, rest: {} },
            { method: "put", path: `/subtasks/${subtask.id}/notes`, field: "notes", most: 10000, rest: {} },
        ] as const,
    };
}


describe("how long text may be", () => {
    it("takes text at its limit everywhere, and refuses one character more", async () => {
        //CREATE
        const { cookie, texts } = await paths();

        //TEST
        for (const { method, path, field, most, rest } of texts) {
            const send = (length: number) =>
                request(app)[method](path).set("Cookie", cookie).send({ ...rest, [field]: "x".repeat(length) });

            expect((await send(most)).status, `${path} at ${most}`).toBeLessThan(300);
            expect((await send(most + 1)).status, `${path} over ${most}`).toBe(400);
        }
    });

    it("trims before it counts", async () => {
        //CREATE
        const { cookie } = await paths();

        //TEST
        const response = await request(app)
            .post("/projects")
            .set("Cookie", cookie)
            .send({ name: `  ${"x".repeat(100)}  ` });

        expect(response.status).toBe(201);
    });
});
