import { isIPv4, isIPv6 } from "node:net";

// How often something may be tried, counted in this process's memory. A restart forgets every count. The time is always
// passed in, so a test can fix it

type Count = { tries: number; startedAt: number; lockedUntil: number | undefined };

export type Attempt = { takeBack: () => void };

export class Limit {
    private readonly counts = new Map<string, Count>();
    private readonly most: number;
    private readonly window: number;
    private readonly lock: number | undefined;

    // most tries within the window, counted from the first. The last of them starts the lock; with no lock given, it
    // lasts until the window ends
    constructor(rule: { most: number; windowMinutes: number; lockMinutes?: number }) {
        this.most = rule.most;
        this.window = rule.windowMinutes * 60_000;
        this.lock = rule.lockMinutes === undefined ? undefined : rule.lockMinutes * 60_000;
    }

    get size(): number {
        return this.counts.size;
    }

    // Seconds until this key may try again, or 0 when it may now
    wait(key: string, now: number): number {
        const until = this.live(key, now)?.lockedUntil;
        return until === undefined ? 0 : Math.ceil((until - now) / 1000);
    }

    add(key: string, now: number): Attempt {
        let count = this.live(key, now);

        if (!count) {
            count = { tries: 0, startedAt: now, lockedUntil: undefined };
            this.counts.set(key, count);
        }

        const counted = count;
        counted.tries++;

        if (counted.tries >= this.most) {
            counted.lockedUntil ??= this.lock === undefined ? counted.startedAt + this.window : now + this.lock;
        }

        return {
            takeBack: () => {
                counted.tries--;
                if (counted.tries < this.most) {
                    counted.lockedUntil = undefined;
                }
            },
        };
    }

    clear(key: string): void {
        this.counts.delete(key);
    }

    clearAll(): void {
        this.counts.clear();
    }

    // Removes every count that is over, so a key never seen again does not stay in memory
    sweep(now: number): void {
        for (const [key, count] of this.counts) {
            if (this.isOver(count, now)) {
                this.counts.delete(key);
            }
        }
    }

    private live(key: string, now: number): Count | undefined {
        const count = this.counts.get(key);
        return count && !this.isOver(count, now) ? count : undefined;
    }

    private isOver(count: Count, now: number): boolean {
        return now >= (count.lockedUntil ?? count.startedAt + this.window);
    }
}

// Design section 17's counts
const loginsByVisitorAndEmail = new Limit({ most: 8, windowMinutes: 15, lockMinutes: 15 });
const loginsByEmail = new Limit({ most: 50, windowMinutes: 60, lockMinutes: 15 });
export const loginsByVisitor = new Limit({ most: 50, windowMinutes: 60, lockMinutes: 15 });
const accountsByVisitor = new Limit({ most: 5, windowMinutes: 60 });
const invitesByUser = new Limit({ most: 20, windowMinutes: 60 });
const passwordChecksByUser = new Limit({ most: 8, windowMinutes: 15, lockMinutes: 15 });

const all = [loginsByVisitorAndEmail, loginsByEmail, loginsByVisitor, accountsByVisitor, invitesByUser, passwordChecksByUser];

// A login, counted as it arrives: counted only once its password was found wrong, a hundred sent at once would all be
// let in. One that must wait is counted nowhere, or a locked visitor could go on to lock the email for everyone.
// Nothing here is async, so no other request runs between the look and the count
export function startLogin(
    login: { visitor: string; email: string },
    now: number
): { wait: number; succeeded: () => void; abandoned: () => void } {
    const email = emailKey(login.email);
    const both = `${login.visitor} ${email}`;

    const wait = Math.max(
        loginsByVisitorAndEmail.wait(both, now),
        loginsByEmail.wait(email, now),
        loginsByVisitor.wait(login.visitor, now)
    );

    if (wait > 0) {
        return { wait, succeeded: () => {}, abandoned: () => {} };
    }

    const byBoth = loginsByVisitorAndEmail.add(both, now);
    const byEmail = loginsByEmail.add(email, now);
    const byVisitor = loginsByVisitor.add(login.visitor, now);

    return {
        wait: 0,
        // The right password: these two were never guessing. Other failures stay counted on the wider counts
        succeeded: () => {
            loginsByVisitorAndEmail.clear(both);
            byEmail.takeBack();
            byVisitor.takeBack();
        },
        // The server could not say whether the password was right, so the attempt says nothing about the asker
        abandoned: () => {
            byBoth.takeBack();
            byEmail.takeBack();
            byVisitor.takeBack();
        },
    };
}

// A new account, counted whether or not it can be made: the seconds to wait, or 0
export function startRegistration(visitor: string, now: number): number {
    const wait = accountsByVisitor.wait(visitor, now);

    if (wait === 0) {
        accountsByVisitor.add(visitor, now);
    }
    return wait;
}

// An invite, counted by who sends it, across all their projects and whether or not it can be made: "no account has that
// address" is an answer too. The seconds to wait, or 0
export function startInvite(userId: string, now: number): number {
    const wait = invitesByUser.wait(userId, now);

    if (wait === 0) {
        invitesByUser.add(userId, now);
    }
    return wait;
}

// A change of password, which asks for the current one. Someone at a computer left logged in could guess at it here,
// where the login counts do not look. A right one clears the count
export function startPasswordCheck(userId: string, now: number): { wait: number; succeeded: () => void } {
    const wait = passwordChecksByUser.wait(userId, now);

    if (wait === 0) {
        passwordChecksByUser.add(userId, now);
    }
    return { wait, succeeded: () => passwordChecksByUser.clear(userId) };
}

export function sweepLimits(now: number): void {
    for (const limit of all) limit.sweep(now);
}

export function clearLimits(): void {
    for (const limit of all) limit.clearAll();
}

// One key for every spelling that Postgres's lower() finds the same account by. It turns some letters into plain ones,
// İ into i, where toLowerCase() leaves a mark after it. No address holds anything but ASCII, so the mark can be dropped
export function emailKey(email: string): string {
    return email.toLowerCase().replace(/[^\x00-\x7f]/g, "");
}

// Who is asking, as far as an address can say: an IPv4 address whole, and an IPv6 address's first half, since a
// connection is given that half and chooses the rest freely
export function visitorKey(address: string | undefined): string {
    const ip = (address ?? "").split("%")[0]!.toLowerCase();

    if (isIPv4(ip) || !isIPv6(ip)) {
        return ip;
    }

    const groups = ipv6Groups(ip);

    // An IPv4 address written in IPv6's form, ::ffff:93.184.216.34, is that IPv4 address
    if (groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff) {
        const [high, low] = [groups[6]!, groups[7]!];
        return [high >> 8, high & 255, low >> 8, low & 255].join(".");
    }

    return groups.slice(0, 4).map((group) => group.toString(16)).join(":");
}

// The eight numbers of an IPv6 address, with whatever "::" leaves out filled in
function ipv6Groups(ip: string): number[] {
    const [before, after] = ip.split("::");

    const numbers = (part: string | undefined): number[] =>
        (part ? part.split(":") : []).flatMap((group) => {
            if (!group.includes(".")) {
                return [parseInt(group, 16)];
            }
            const [a, b, c, d] = group.split(".").map(Number);
            return [a! * 256 + b!, c! * 256 + d!];
        });

    const first = numbers(before);
    const last = numbers(after);
    const missing = Array<number>(8 - first.length - last.length).fill(0);

    return [...first, ...missing, ...last];
}
