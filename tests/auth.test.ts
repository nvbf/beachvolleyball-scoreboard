import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    createUserWithEmailAndPassword,
    linkWithCredential,
    onIdTokenChanged,
    reauthenticateWithCredential,
    sendPasswordResetEmail,
    signInAnonymously,
    signInWithEmailAndPassword,
    signOut,
    updatePassword,
} from "firebase/auth";
import { authErrorMessage, changePassword, getRole, getUID, logIn, logOut, register, resetPassword, subscribeToAccount } from "../src/firebase/auth";

const { auth } = vi.hoisted(() => ({
    auth: { currentUser: null as any, authStateReady: vi.fn() },
}));

vi.mock("../src/firebase/firebase-config", () => ({ auth }));
vi.mock("firebase/auth", () => ({
    createUserWithEmailAndPassword: vi.fn(),
    EmailAuthProvider: { credential: (email: string, password: string) => ({ email, password }) },
    linkWithCredential: vi.fn(),
    onIdTokenChanged: vi.fn(),
    reauthenticateWithCredential: vi.fn(),
    updatePassword: vi.fn(),
    sendPasswordResetEmail: vi.fn(),
    signInAnonymously: vi.fn(),
    signInWithEmailAndPassword: vi.fn(),
    signOut: vi.fn(),
}));

const anonymous = { uid: "anon", isAnonymous: true, email: null };
const loggedIn = { uid: "member", isAnonymous: false, email: "a@b.no" };

beforeEach(() => {
    vi.resetAllMocks();
    auth.currentUser = null;
    auth.authStateReady.mockResolvedValue(undefined);
    vi.spyOn(console, "log").mockImplementation(() => {});
});

describe("getUID", () => {
    it("waits for a saved login instead of replacing it with an anonymous user", async () => {
        auth.authStateReady.mockImplementation(async () => { auth.currentUser = loggedIn; });
        expect(await getUID()).toBe("member");
        expect(signInAnonymously).not.toHaveBeenCalled();
    });

    it("falls back to one anonymous user for concurrent callers", async () => {
        vi.mocked(signInAnonymously).mockResolvedValue({ user: anonymous } as any);
        expect(await Promise.all([getUID(), getUID()])).toEqual(["anon", "anon"]);
        expect(signInAnonymously).toHaveBeenCalledTimes(1);
    });

    it("can retry after anonymous sign-in fails", async () => {
        vi.mocked(signInAnonymously).mockRejectedValueOnce({ code: "auth/network-request-failed" });
        expect(await getUID()).toBeUndefined();
        vi.mocked(signInAnonymously).mockResolvedValue({ user: anonymous } as any);
        expect(await getUID()).toBe("anon");
    });
});

describe("register", () => {
    it("upgrades an anonymous user so the uid is kept", async () => {
        auth.currentUser = anonymous;
        await register("a@b.no", "secret1");
        expect(linkWithCredential).toHaveBeenCalledWith(anonymous, { email: "a@b.no", password: "secret1" });
        expect(createUserWithEmailAndPassword).not.toHaveBeenCalled();
    });

    it("creates a new account when there is no user yet", async () => {
        await register("a@b.no", "secret1");
        expect(createUserWithEmailAndPassword).toHaveBeenCalledWith(auth, "a@b.no", "secret1");
    });
});

it("logs in and out", async () => {
    await logIn("a@b.no", "secret1");
    expect(signInWithEmailAndPassword).toHaveBeenCalledWith(auth, "a@b.no", "secret1");
    await logOut();
    expect(signOut).toHaveBeenCalledWith(auth);
});

it("does not reveal unknown addresses on password reset, but passes on other errors", async () => {
    vi.mocked(sendPasswordResetEmail).mockRejectedValueOnce({ code: "auth/user-not-found" });
    await expect(resetPassword("a@b.no")).resolves.toBeUndefined();
    vi.mocked(sendPasswordResetEmail).mockRejectedValueOnce({ code: "auth/invalid-email" });
    await expect(resetPassword("a")).rejects.toEqual({ code: "auth/invalid-email" });
});

it("reports anonymous users as not logged in", () => {
    const callback = vi.fn();
    subscribeToAccount(callback);
    const listener = vi.mocked(onIdTokenChanged).mock.calls[0][1] as (user: any) => void;
    listener(anonymous);
    listener(loggedIn);
    expect(callback.mock.calls).toEqual([[null], [{ uid: "member", email: "a@b.no" }]]);
});

it("explains known errors and has a fallback", () => {
    expect(authErrorMessage({ code: "auth/invalid-credential" })).toBe("Wrong email or password.");
    expect(authErrorMessage(new Error("x"))).toBe("Something went wrong. Try again.");
});

describe("changePassword", () => {
    it("checks the current password before setting the new one", async () => {
        auth.currentUser = loggedIn;
        await changePassword("old", "new123");
        expect(reauthenticateWithCredential).toHaveBeenCalledWith(loggedIn, { email: "a@b.no", password: "old" });
        expect(updatePassword).toHaveBeenCalledWith(loggedIn, "new123");
    });

    it("keeps the password when the current one is wrong", async () => {
        auth.currentUser = loggedIn;
        vi.mocked(reauthenticateWithCredential).mockRejectedValue({ code: "auth/invalid-credential" });
        await expect(changePassword("bad", "new123")).rejects.toEqual({ code: "auth/invalid-credential" });
        expect(updatePassword).not.toHaveBeenCalled();
    });
});

it("reads the role from a fresh token and ignores unknown values", async () => {
    const getIdTokenResult = vi.fn().mockResolvedValue({ claims: { role: "admin" } });
    auth.currentUser = { ...loggedIn, getIdTokenResult };
    expect(await getRole()).toBe("admin");
    expect(getIdTokenResult).toHaveBeenCalledWith(true);
    getIdTokenResult.mockResolvedValue({ claims: { role: "bogus" } });
    expect(await getRole()).toBe("user");
});
