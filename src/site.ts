import express, { type Express } from "express";
import path from "node:path";
import { app, handleErrors } from "./app.js";

// The whole of Taskco on one address: the API under /api, the path a browser uses through Vite's proxy and once hosted,
// and the built pages when there are some. The API's tests import app directly, so they call it without the prefix
export function site(settings: { webDist?: string; trustProxy?: number }): Express {
    const server = express();
    server.disable("x-powered-by");

    // How many proxies stand in front. Behind one, req.ip is the proxy's address for everyone unless this says so
    if (settings.trustProxy !== undefined) {
        server.set("trust proxy", settings.trustProxy);
    }

    server.use("/api", app);

    if (settings.webDist !== undefined) {
        const root = path.resolve(settings.webDist);

        server.use(express.static(root, { index: false, redirect: false }));

        // An address with no file extension is a page, which React Router draws. One with an extension is a file that
        // is not there: the page in its place would break a browser still holding the last version
        server.get("/{*splat}", (req, res, next) => {
            if (path.posix.extname(req.path) !== "") {
                next();
                return;
            }
            res.sendFile("index.html", { root });
        });
    }

    // Anything else names nothing. JSON, like every other answer, rather than Express's own page
    server.use((req, res) => {
        res.status(404).json({ error: "Not found", code: "not-found" });
    });

    server.use(handleErrors);

    return server;
}
