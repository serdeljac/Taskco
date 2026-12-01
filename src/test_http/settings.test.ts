import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../app.js";
import { pool } from "../db.js";
import { cookieFor } from "../testing/session.js";
import { waitForLocks, whileHolding } from "../testing/locks.js";
import { createUser, registerUser, getUser, logIn, createSession, findSessionUser, changePassword } from "../queries.js";


const old = "correct horse battery";
const fresh = "a different phrase";

//Ana has registered with a password
async function registerAna() {
    return registerUser({ email: "ana@example.com", password: old, timezone: "Europe/Zagreb" });
}

function put(path: string, cookie: string, body: object) {
    return request(app).put(path).set("Cookie", cookie).send(body);
}


describe("PUT /account/timezone", () => {
    it("changes the asker's timezone, and nobody else's", async () => {
        //CREATE
        const ana = await createUser("ana@example.com", "Europe/Zagreb");
        const ben = await createUser("ben@example.com", "Europe/Zagreb");

        //TEST
        const response = await put("/account/timezone", await cookieFor(ana), { timezone: "America/Vancouver" });

        expect(response.status).toBe(200);
        expect(response.body.user).toMatchObject({ id: ana.id, timezone: "America/Vancouver" });
        expect(response.body.user).not.toHaveProperty("password_hash");
        expect((await getUser(ben.id)).timezone).toBe("Europe/Zagreb");
    });

    it("takes an old name a browser gives", async () => {
        //CREATE
        const ana = await createUser("ana@example.com", "Europe/Zagreb");

        //TEST
        await put("/account/timezone", await cookieFor(ana), { timezone: "Asia/Calcutta" });

        expect((await getUser(ana.id)).timezone).toBe("Asia/Kolkata");
    });

    it("answers 409 for one the server does not know, and changes nothing", async () => {
        //CREATE
        const ana = await createUser("ana@example.com", "Europe/Zagreb");

        //TEST
        const response = await put("/account/timezone", await cookieFor(ana), { timezone: "Mars/Olympus" });

        expect(response.status).toBe(409);
        expect(response.body.code).toBe("unknown-timezone");
        expect((await getUser(ana.id)).timezone).toBe("Europe/Zagreb");
    });

    it("refuses a body that names someone else", async () => {
        //CREATE
        const ana = await createUser("ana@example.com", "Europe/Zagreb");

        //TEST
        const response = await put("/account/timezone", await cookieFor(ana), { timezone: "Europe/Paris", userId: "2" });

        expect(response.status).toBe(400);
    });

    it("refuses a request that does not say who is asking", async () => {
        //TEST
        expect((await request(app).put("/account/timezone").send({ timezone: "Europe/Paris" })).status).toBe(401);
    });
});


describe("PUT /account/password", () => {
    it("changes the password: the new one logs in, and the old one does not", async () => {
        //CREATE
        const ana = await registerAna();

        //TEST
        const response = await put("/account/password", await cookieFor(ana), { currentPassword: old, newPassword: fresh });

        expect(response.status).toBe(204);
        expect(await logIn({ email: "ana@example.com", password: old })).toBeUndefined();
        expect((await logIn({ email: "ana@example.com", password: fresh }))?.user.id).toBe(ana.id);
    });

    it("keeps this session, ends the account's others, and leaves everyone else's", async () => {
        //CREATE
        const ana = await registerAna();
        const ben = await createUser("ben@example.com", "Europe/Zagreb");
        const here = await cookieFor(ana);
        const elsewhere = await createSession(ana.id);
        const bens = await createSession(ben.id);

        //TEST
        await put("/account/password", here, { currentPassword: old, newPassword: fresh });

        expect((await request(app).get("/account").set("Cookie", here)).status).toBe(200);
        expect(await findSessionUser(elsewhere)).toBeUndefined();
        expect(await findSessionUser(bens)).toBe(ben.id);
    });

    it("answers 409 to a wrong current password, changes nothing, and ends no session", async () => {
        //CREATE
        const ana = await registerAna();
        const elsewhere = await createSession(ana.id);

        //TEST
        const response = await put("/account/password", await cookieFor(ana), { currentPassword: "wrong one", newPassword: fresh });

        expect(response.status).toBe(409);
        expect(response.body.code).toBe("wrong-password");
        expect(await findSessionUser(elsewhere)).toBe(ana.id);
        expect(await logIn({ email: "ana@example.com", password: old })).toBeDefined();
    });

    it("answers 409 for a new password that is the email", async () => {
        //CREATE
        const ana = await registerAna();

        //TEST
        const response = await put("/account/password", await cookieFor(ana), {
            currentPassword: old,
            newPassword: "ANA@example.com",
        });

        expect(response.status).toBe(409);
        expect(response.body.code).toBe("password-is-email");
    });

    it.each(["short", "x".repeat(129)])("refuses a new password too short or too long", async (newPassword) => {
        //CREATE
        const ana = await registerAna();

        //TEST
        const response = await put("/account/password", await cookieFor(ana), { currentPassword: old, newPassword });

        expect(response.status).toBe(400);
    });

    it("answers the ninth guess at the current password 429, from any session, and not another account's", async () => {
        //CREATE
        const ana = await registerAna();
        const ben = await registerUser({ email: "ben@example.com", password: old, timezone: "Europe/Zagreb" });

        //TEST
        const guess = { currentPassword: "wrong one", newPassword: fresh };
        for (let i = 0; i < 8; i++) expect((await put("/account/password", await cookieFor(ana), guess)).status).toBe(409);

        const response = await put("/account/password", await cookieFor(ana), { currentPassword: old, newPassword: fresh });
        expect(response.status).toBe(429);
        expect(response.body.code).toBe("too-many-attempts");
        expect(Number(response.get("Retry-After"))).toBeGreaterThan(880);

        expect((await put("/account/password", await cookieFor(ben), guess)).status).toBe(409);
    });

    it("starts counting again after a right current password", async () => {
        //CREATE
        const ana = await registerAna();
        const cookie = await cookieFor(ana);
        const guess = { currentPassword: "wrong one", newPassword: fresh };
        for (let i = 0; i < 7; i++) await put("/account/password", cookie, guess);

        //TEST
        expect((await put("/account/password", cookie, { currentPassword: old, newPassword: fresh })).status).toBe(204);
        for (let i = 0; i < 8; i++) expect((await put("/account/password", cookie, guess)).status).toBe(409);
    });

    it("gives no session to a login with the old password that overlaps the change", async () => {
        //CREATE
        const ana = await registerAna();
        const token = await createSession(ana.id);

        //Holding the account stops the change at its write; the login then checks the old password, and waits behind it
        await whileHolding("users", ana.id, async (release) => {
            const changing = changePassword({ userId: ana.id, token, currentPassword: old, newPassword: fresh });
            await waitForLocks(1);
            const loggingIn = logIn({ email: "ana@example.com", password: old });
            await waitForLocks(2);

            await release();
            await changing;

            //TEST
            expect(await loggingIn).toBeUndefined();
            expect((await pool.query("select token_hash from sessions")).rows).toHaveLength(1);
        });
    });

    it("refuses a request that does not say who is asking", async () => {
        //TEST
        const response = await request(app).put("/account/password").send({ currentPassword: old, newPassword: fresh });

        expect(response.status).toBe(401);
    });
});
