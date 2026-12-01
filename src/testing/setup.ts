import "./env.js";
import { pool } from "../db.js";
import { clearLimits } from "../limits.js";
import { beforeEach, afterAll } from "vitest";

beforeEach(async () => {
    //Kept in memory, so one test's logins and new accounts would count against the next one's
    clearLimits();

    await pool.query(
        "truncate table memberships, projects, users restart identity cascade"
    );
});

afterAll(async () => {
    await pool.end();
});