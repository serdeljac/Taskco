import { describe, it, expect } from "vitest";
import { Limit, emailKey, visitorKey, startLogin, startRegistration, loginsByVisitor, sweepLimits } from "../limits.js";


//A clock the tests move by hand. One minute is 60 of its seconds
const start = Date.UTC(2026, 10, 30, 12, 0, 0);
const minutes = (count: number) => start + count * 60_000;


describe("Limit", () => {
    const eight = () => new Limit({ most: 8, windowMinutes: 15, lockMinutes: 15 });

    it("locks on the eighth attempt, though none has been answered yet", () => {
        const limit = eight();

        for (let i = 0; i < 8; i++) {
            expect(limit.wait("ana", start)).toBe(0);
            limit.add("ana", start);
        }

        expect(limit.wait("ana", start)).toBe(15 * 60);
    });

    it("starts from zero once the lock has passed", () => {
        const limit = eight();
        for (let i = 0; i < 8; i++) limit.add("ana", minutes(5));

        expect(limit.wait("ana", minutes(19))).toBe(60);
        expect(limit.wait("ana", minutes(20))).toBe(0);

        for (let i = 0; i < 7; i++) limit.add("ana", minutes(20));
        expect(limit.wait("ana", minutes(20))).toBe(0);
    });

    it("starts from zero once the window has passed without reaching the lock", () => {
        const limit = eight();
        for (let i = 0; i < 7; i++) limit.add("ana", start);

        limit.add("ana", minutes(15));

        expect(limit.wait("ana", minutes(15))).toBe(0);
    });

    it("takes back one attempt, leaving the others counted", () => {
        const limit = eight();
        for (let i = 0; i < 7; i++) limit.add("ana", start);
        const eighth = limit.add("ana", start);

        eighth.takeBack();
        expect(limit.wait("ana", start)).toBe(0);

        limit.add("ana", start);
        expect(limit.wait("ana", start)).toBe(15 * 60);
    });

    it("takes nothing back from a count that has started again", () => {
        const limit = eight();
        const old = limit.add("ana", start);
        for (let i = 0; i < 7; i++) limit.add("ana", minutes(20));

        old.takeBack();
        limit.add("ana", minutes(20));

        expect(limit.wait("ana", minutes(20))).toBe(15 * 60);
    });

    it("forgets a key when it is cleared, and leaves another key alone", () => {
        const limit = eight();
        for (let i = 0; i < 8; i++) {
            limit.add("ana", start);
            limit.add("ben", start);
        }

        limit.clear("ana");

        expect(limit.wait("ana", start)).toBe(0);
        expect(limit.wait("ben", start)).toBe(15 * 60);
    });

    it("sweeps the counts that are over, and keeps the rest", () => {
        const limit = eight();
        limit.add("over", start);
        for (let i = 0; i < 8; i++) limit.add("locked", minutes(14));
        limit.add("new", minutes(14));

        limit.sweep(minutes(15));

        expect(limit.size).toBe(2);
        limit.sweep(minutes(29));
        expect(limit.size).toBe(0);
    });
});


describe("startLogin", () => {
    const login = (visitor: string, email: string, now = start) => startLogin({ visitor, email }, now);

    it("locks one visitor guessing at one email, and not the email's owner elsewhere", () => {
        for (let i = 0; i < 8; i++) expect(login("1.1.1.1", "ana@example.com").wait).toBe(0);

        expect(login("1.1.1.1", "ANA@example.com").wait).toBe(15 * 60);
        expect(login("2.2.2.2", "ana@example.com").wait).toBe(0);
    });

    it("locks an email guessed at fifty times within an hour, from any number of visitors", () => {
        for (let i = 0; i < 50; i++) login(`1.1.1.${i}`, "ana@example.com");

        expect(login("2.2.2.2", "ana@example.com").wait).toBe(15 * 60);
        expect(login("2.2.2.2", "ben@example.com").wait).toBe(0);
    });

    it("locks a visitor after fifty attempts within an hour, whichever emails", () => {
        for (let i = 0; i < 50; i++) login("1.1.1.1", `person${i}@example.com`);

        expect(login("1.1.1.1", "new@example.com").wait).toBe(15 * 60);
    });

    it("counts a refused attempt nowhere, so one locked visitor cannot lock the email for everyone", () => {
        for (let i = 0; i < 200; i++) login("1.1.1.1", "ana@example.com");

        expect(login("2.2.2.2", "ana@example.com").wait).toBe(0);
    });

    it("clears the visitor and email on success, and takes its own one back from the other two", () => {
        for (let i = 0; i < 60; i++) login("1.1.1.1", "ana@example.com").succeeded();

        for (let i = 0; i < 8; i++) expect(login("1.1.1.1", "ana@example.com").wait).toBe(0);
        expect(login("1.1.1.1", "ana@example.com").wait).toBe(15 * 60);
    });

    it("leaves the other failures counted on success", () => {
        for (let i = 0; i < 49; i++) login("1.1.1.1", `person${i}@example.com`);
        login("1.1.1.1", "ana@example.com").succeeded();

        expect(login("1.1.1.1", "ana@example.com").wait).toBe(0);
        expect(login("1.1.1.1", "ana@example.com").wait).toBe(15 * 60);
    });
});


describe("startRegistration", () => {
    it("lets a visitor make five accounts within an hour, and the sixth once it has passed", () => {
        for (let i = 0; i < 5; i++) expect(startRegistration("1.1.1.1", minutes(i))).toBe(0);

        expect(startRegistration("1.1.1.1", minutes(10))).toBe(50 * 60);
        expect(startRegistration("2.2.2.2", minutes(10))).toBe(0);
        expect(startRegistration("1.1.1.1", minutes(60))).toBe(0);
    });
});


describe("sweepLimits", () => {
    it("removes what is over from the counts the API keeps", () => {
        startLogin({ visitor: "1.1.1.1", email: "ana@example.com" }, start);
        expect(loginsByVisitor.size).toBe(1);

        sweepLimits(minutes(60));

        expect(loginsByVisitor.size).toBe(0);
    });
});


describe("visitorKey", () => {
    it("reads an IPv4 address in IPv6's form as the IPv4 address it wraps", () => {
        expect(visitorKey("::ffff:93.184.216.34")).toBe(visitorKey("93.184.216.34"));
        expect(visitorKey("::ffff:5db8:d822")).toBe(visitorKey("93.184.216.34"));
    });

    it("tells two IPv4 addresses apart", () => {
        expect(visitorKey("93.184.216.34")).not.toBe(visitorKey("93.184.216.35"));
    });

    it("counts IPv6 addresses with the same first half as one visitor", () => {
        expect(visitorKey("2001:db8:1:2:aaaa::1")).toBe(visitorKey("2001:db8:1:2:bbbb:cccc:dddd:2"));
    });

    it("counts IPv6 addresses whose first halves differ as two", () => {
        expect(visitorKey("2001:db8:1:2::1")).not.toBe(visitorKey("2001:db8:1:3::1"));
    });

    it("reads an address written short as the same one written out", () => {
        expect(visitorKey("2001:DB8::1")).toBe(visitorKey("2001:0db8:0000:0000:0000:0000:0000:0001"));
        expect(visitorKey("fe80::1%eth0")).toBe(visitorKey("fe80::1"));
    });
});


describe("emailKey", () => {
    //Postgres lowers İ, and the Kelvin sign, to plain letters, so every one of these would find the same account
    it("gives one key to every spelling Postgres lowers to the same address", () => {
        expect(emailKey("İİ@example.com")).toBe(emailKey("ii@example.com"));
        expect(emailKey(`${String.fromCodePoint(0x212a)}a@example.com`)).toBe(emailKey("ka@example.com"));
        expect(emailKey("ANA@Example.com")).toBe(emailKey("ana@example.com"));
    });
});
