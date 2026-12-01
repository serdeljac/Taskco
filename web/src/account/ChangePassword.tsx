import { useFetcher } from "react-router";

// Changing the password, which asks for the current one. The API logs the account's other devices
// out, and the page says so. The fields start afresh then: their key is the moment it was changed
export function ChangePassword({ email }: { email: string }) {
    const fetcher = useFetcher<{ refusal?: string; changedAt?: number } | null>();

    return (
        <fetcher.Form method="post">
            <input type="hidden" name="intent" value="change-password" />
            {/* For the action's check, and so a password manager knows whose password this is */}
            <input type="hidden" name="email" value={email} autoComplete="username" />
            <label>
                Current password
                <input
                    key={fetcher.data?.changedAt}
                    type="password"
                    name="currentPassword"
                    autoComplete="current-password"
                    maxLength={128}
                    required
                />
            </label>
            <label>
                New password
                <input
                    key={fetcher.data?.changedAt}
                    type="password"
                    name="newPassword"
                    autoComplete="new-password"
                    required
                />
            </label>
            <button type="submit">Change password</button>
            {fetcher.data?.refusal && <p role="alert">{fetcher.data.refusal}</p>}
            {fetcher.data?.changedAt && <p role="status">Password changed. Your other devices are logged out.</p>}
        </fetcher.Form>
    );
}
