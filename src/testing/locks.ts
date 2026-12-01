import { expect } from "vitest";
import { pool } from "../db.js";

// Waits until this many of the database's connections are waiting for a lock another one holds, so a test can put
// two functions side by side at an exact moment
export async function waitForLocks(count: number): Promise<void> {
    await expect
        .poll(
            async () => {
                const { rows } = await pool.query<{ waiting: number }>(
                    `select count(*)::int as waiting
                    from pg_stat_activity
                    where datname = current_database()
                    and wait_event_type = 'Lock'`
                );
                return rows[0]?.waiting;
            },
            { timeout: 4000 }
        )
        .toBe(count);
}

// Runs a test while one row is locked, and lets the row go whatever happens
export async function whileHolding(
    table: "users" | "projects" | "memberships",
    id: string,
    test: (release: () => Promise<void>) => Promise<void>
): Promise<void> {
    const hold = await pool.connect();

    try {
        await hold.query("begin");
        await hold.query(`select 1 from ${table} where id = $1 for update`, [id]);
        await test(async () => {
            await hold.query("commit");
        });
    } finally {
        await hold.query("rollback");
        hold.release();
    }
}
