import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        strictPort: true,
        proxy: {
            "/api": "http://127.0.0.1:3000",
        },
    },
    test: {
        environment: "jsdom",
        // Longer than the five seconds a test may wait for one thing to appear, in src/testing/setup.ts
        testTimeout: 20000,
        setupFiles: ["./src/testing/setup.ts"],
        // A fetch a test replaced goes back to the real one before the next test
        unstubGlobals: true,
    },
});