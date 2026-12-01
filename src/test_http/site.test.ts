import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import request from "supertest";
import { site } from "../site.js";
import { startRegistration } from "../limits.js";


//A tiny built frontend, never web/dist, which may not be built
let webDist: string;

beforeAll(async () => {
    webDist = await mkdtemp(path.join(tmpdir(), "taskco-site-"));
    await mkdir(path.join(webDist, "assets"));
    await writeFile(path.join(webDist, "index.html"), "<title>The page</title>");
    await writeFile(path.join(webDist, "assets", "app.js"), "console.log('the file')");
});

afterAll(async () => {
    await rm(webDist, { recursive: true });
});


describe("site", () => {
    it.each(["/", "/login", "/projects/7"])("answers %s with the page", async (address) => {
        const response = await request(site({ webDist })).get(address);

        expect(response.status).toBe(200);
        expect(response.text).toContain("The page");
    });

    it("answers a file's address with the file", async () => {
        const response = await request(site({ webDist })).get("/assets/app.js");

        expect(response.status).toBe(200);
        expect(response.headers["content-type"]).toContain("javascript");
    });

    it("answers a missing file with 404, not the page", async () => {
        const response = await request(site({ webDist })).get("/assets/missing.js");

        expect(response.status).toBe(404);
        expect(response.body).toEqual({ error: "Not found", code: "not-found" });
    });

    it("sends what is under /api to the API", async () => {
        const health = await request(site({ webDist })).get("/api/health");
        expect(health.body).toEqual({ ok: true });

        const nowhere = await request(site({ webDist })).get("/api/nowhere");
        expect(nowhere.body.code).toBe("not-logged-in");
    });

    it("never hands out a file from outside its folder", async () => {
        const response = await request(site({ webDist })).get("/..%2f..%2fpackage.json");

        expect(response.status).toBeGreaterThanOrEqual(400);
        expect(response.text).not.toContain("dependencies");
    });

    it("answers an address it cannot read with 400, as JSON", async () => {
        const response = await request(site({ webDist })).get("/%zz");

        expect(response.status).toBe(400);
        expect(response.body.code).toBe("unreadable-request");
    });

    it("has no pages when it is given none", async () => {
        const response = await request(site({})).get("/projects/7");

        expect(response.status).toBe(404);
    });

    //Five accounts already made from 1.2.3.4
    async function registerFrom(address: string, trustProxy?: number) {
        for (let i = 0; i < 5; i++) startRegistration("1.2.3.4", Date.now());

        return request(site({ trustProxy }))
            .post("/api/users")
            .set("X-Forwarded-For", address)
            .send({ email: "ana@example.com", password: "correct horse battery", timezone: "Europe/Zagreb" });
    }

    it("believes a proxy about who is asking, when told there is one", async () => {
        expect((await registerFrom("1.2.3.4", 1)).status).toBe(429);
    });

    it("believes only the proxy's own word, not what the visitor wrote before it", async () => {
        expect((await registerFrom("1.2.3.4, 5.6.7.8", 1)).status).toBe(201);
    });

    it("does not believe the header when there is no proxy", async () => {
        expect((await registerFrom("1.2.3.4")).status).toBe(201);
    });
});
