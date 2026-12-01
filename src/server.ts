import "dotenv/config";
import { pool } from "./db.js";
import { sweepLimits } from "./limits.js";
import { purgeAll } from "./queries.js";
import { readSettings } from "./settings.js";
import { site } from "./site.js";

const settings = readSettings(process.env);

// When the database goes away, an idle connection reports it here, and with nobody listening the process would end.
// The pool drops that connection and opens another for the next query
pool.on("error", (error) => {
    console.error(`an idle database connection ended: ${error.message}`);
});

const server = site(settings).listen(settings.port, settings.host, (error?: Error) => {
    if (error) {
        console.error(error);
        process.exit(1);
    }
    console.log(`Taskco is listening on http://${settings.host}:${settings.port}`);
});

// A failure is logged and tried again a day later: a rejection nobody catches would end the process
async function purge(): Promise<void> {
    try {
        const purged = await purgeAll();
        console.log(`purged ${purged.projects} project(s), ${purged.accounts} account(s), ${purged.sessions} session(s)`);
    } catch (error) {
        console.error("the purge failed", error);
    }
}

void purge();

// unref: neither timer keeps the process alive
setInterval(() => void purge(), 24 * 60 * 60 * 1000).unref();
setInterval(() => sweepLimits(Date.now()), 60 * 1000).unref();

// Stopping cleanly: no new requests, the open ones finish, then the database connections close. A container is killed
// ten seconds after it is asked to stop, so a request still open after eight is cut off
let stopping = false;

function stop(): void {
    if (stopping) {
        return;
    }
    stopping = true;

    server.close(() => {
        pool.end().then(
            () => process.exit(0),
            (error: unknown) => {
                console.error(error);
                process.exit(1);
            }
        );
    });

    setTimeout(() => server.closeAllConnections(), 8000).unref();
}

process.on("SIGTERM", stop);
process.on("SIGINT", stop);
