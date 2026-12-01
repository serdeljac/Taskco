import { describe, it, expect } from "vitest";
import { readSettings } from "../settings.js";


describe("readSettings", () => {
    it("gives development's settings when nothing is set", () => {
        expect(readSettings({})).toEqual({ host: "127.0.0.1", port: 3000 });
    });

    it("reads each setting", () => {
        expect(readSettings({ HOST: "0.0.0.0", PORT: "8080", TRUST_PROXY: "1", WEB_DIST: "web/dist" })).toEqual({
            host: "0.0.0.0",
            port: 8080,
            trustProxy: 1,
            webDist: "web/dist",
        });
    });

    it.each(["PORT", "TRUST_PROXY"])("refuses a %s that is not a whole number", (name) => {
        expect(() => readSettings({ [name]: "true" })).toThrow(`${name} must be a whole number`);
    });
});
