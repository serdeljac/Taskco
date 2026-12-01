import { afterEach } from "vitest";
import { cleanup, configure } from "@testing-library/react";

// How long a test waits for something to appear. The default is one second, which a busy machine can pass without
// anything being wrong. A test that passes is no slower for it: it stops waiting as soon as the thing is there
configure({ asyncUtilTimeout: 5000 });

afterEach(() => {
    cleanup();
});
