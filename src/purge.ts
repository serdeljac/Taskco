import "dotenv/config";
import { pool } from "./db.js";
import { purgeAll } from "./queries.js";

const purged = await purgeAll();

console.log(
    `purged ${purged.projects} project(s) and ${purged.accounts} account(s) past their deletion date, ` +
        `and ${purged.sessions} session(s) past their end`
);

await pool.end();
