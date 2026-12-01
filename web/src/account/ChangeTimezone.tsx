import { useFetcher } from "react-router";

// The account's timezone, which decides when its days begin and end: every zone the browser knows,
// with the account's own first if it is not among them. The list starts afresh when the account's
// timezone changes, since the API may save a newer name than the one chosen
export function ChangeTimezone({ timezone }: { timezone: string }) {
    const fetcher = useFetcher<{ refusal?: string; saved?: boolean } | null>();
    const zones = Intl.supportedValuesOf("timeZone");

    return (
        <fetcher.Form method="post">
            <input type="hidden" name="intent" value="change-timezone" />
            <label>
                Timezone
                <select key={timezone} name="timezone" defaultValue={timezone}>
                    {!zones.includes(timezone) && <option value={timezone}>{timezone}</option>}
                    {zones.map((zone) => (
                        <option key={zone} value={zone}>
                            {zone}
                        </option>
                    ))}
                </select>
            </label>
            <button type="submit">Save timezone</button>
            {fetcher.data?.refusal && <p role="alert">{fetcher.data.refusal}</p>}
            {fetcher.data?.saved && <p role="status">Timezone saved.</p>}
        </fetcher.Form>
    );
}
