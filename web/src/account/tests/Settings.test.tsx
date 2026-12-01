import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { routes } from "../../routes";
import { standInApi, type Answer } from "../../testing/standInApi";

// /account for someone in the given timezone, who leads nothing. A change of timezone changes what
// GET /account says, as the API does; any answer can be replaced by a test's own
async function showAccount(answers: Record<string, Answer> = {}, zone = "Europe/Zagreb") {
    let timezone = zone;
    const user = () => ({ id: "1", email: "lead@example.com", timezone });
    const fetch = standInApi({
        "GET /account": () => [200, { user: user() }],
        "GET /projects": [200, { projects: [] }],
        "PUT /account/timezone": () => {
            timezone = "America/Vancouver";
            return [200, { user: user() }];
        },
        "PUT /account/password": [204],
        ...answers,
    });
    const router = createMemoryRouter(routes, { initialEntries: ["/account"] });
    render(<RouterProvider router={router} />);
    await screen.findByRole("heading", { name: "Account" });
    return { fetch, router };
}

function sent(fetch: Awaited<ReturnType<typeof showAccount>>["fetch"], url: string) {
    return fetch.mock.calls.filter(([to]) => to === url).map(([, init]) => JSON.parse(String(init?.body)));
}

async function changePassword(current: string, next: string) {
    await userEvent.type(screen.getByLabelText("Current password"), current);
    await userEvent.type(screen.getByLabelText("New password"), next);
    await userEvent.click(screen.getByRole("button", { name: "Change password" }));
}

describe("the account's timezone", () => {
    it("shows the one it is, and saves another", async () => {
        const { fetch } = await showAccount();
        expect(screen.getByLabelText("Timezone")).toHaveProperty("value", "Europe/Zagreb");

        await userEvent.selectOptions(screen.getByLabelText("Timezone"), "America/Vancouver");
        await userEvent.click(screen.getByRole("button", { name: "Save timezone" }));

        expect(await screen.findByText("Timezone saved.")).toBeDefined();
        expect(sent(fetch, "/api/account/timezone")).toEqual([{ timezone: "America/Vancouver" }]);
        expect(screen.getByLabelText("Timezone")).toHaveProperty("value", "America/Vancouver");
    });

    it("shows a timezone the browser's own list lacks", async () => {
        await showAccount({}, "Etc/Made_Up");

        expect(screen.getByLabelText("Timezone")).toHaveProperty("value", "Etc/Made_Up");
    });

    it("says why when the API refuses", async () => {
        await showAccount({ "PUT /account/timezone": [409, { error: "refused", code: "unknown-timezone" }] });

        await userEvent.click(screen.getByRole("button", { name: "Save timezone" }));

        expect(await screen.findByText("Taskco doesn't know that timezone. Choose another.")).toBeDefined();
    });
});

describe("changing the password", () => {
    it("sends both, says the other devices are logged out, and empties the fields", async () => {
        const { fetch, router } = await showAccount();

        await changePassword("taskco-demo", "a new phrase");

        expect(await screen.findByText("Password changed. Your other devices are logged out.")).toBeDefined();
        expect(sent(fetch, "/api/account/password")).toEqual([{ currentPassword: "taskco-demo", newPassword: "a new phrase" }]);
        await waitFor(() => expect(screen.getByLabelText("Current password")).toHaveProperty("value", ""));
        expect(screen.getByLabelText("New password")).toHaveProperty("value", "");
        expect(router.state.location.pathname).toBe("/account");
    });

    it.each([
        ["short", "A password needs 8 to 128 characters."],
        ["LEAD@example.com", "Your password can't be your email."],
    ])("refuses the new password %s before anything is sent", async (next, words) => {
        const { fetch } = await showAccount();

        await changePassword("taskco-demo", next);

        expect(await screen.findByText(words)).toBeDefined();
        expect(sent(fetch, "/api/account/password")).toEqual([]);
    });

    it.each<[number, string, string]>([
        [409, "wrong-password", "That isn't your current password."],
        [429, "too-many-attempts", "Too many attempts. Try again in 15 minutes."],
    ])("says why when the API answers %i %s", async (status, code, words) => {
        await showAccount({ "PUT /account/password": [status, { error: "refused", code }] });

        await changePassword("not-it", "a new phrase");

        expect(await screen.findByText(words)).toBeDefined();
    });
});
