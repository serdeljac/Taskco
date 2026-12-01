export type Settings = { host: string; port: number; trustProxy?: number; webDist?: string };

// What the server reads from the environment. With nothing set, it is what development needs. A number that is not one
// stops the server as it starts, rather than leaving it listening nowhere, or trusting a proxy that is not there
export function readSettings(env: Record<string, string | undefined>): Settings {
    return {
        host: env.HOST || "127.0.0.1",
        port: wholeNumber("PORT", env.PORT) ?? 3000,
        trustProxy: wholeNumber("TRUST_PROXY", env.TRUST_PROXY),
        webDist: env.WEB_DIST || undefined,
    };
}

function wholeNumber(name: string, value: string | undefined): number | undefined {
    if (!value) {
        return undefined;
    }
    if (!/^\d+$/.test(value) || Number(value) > 65535) {
        throw new Error(`${name} must be a whole number, and is "${value}"`);
    }
    return Number(value);
}
