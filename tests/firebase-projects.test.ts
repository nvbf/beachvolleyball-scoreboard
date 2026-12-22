import { expect, it } from "vitest";
import { firebaseConfigFor } from "../src/firebase/firebase-projects";

it("uses the sandbox project for dev and local runs", () => {
    expect(firebaseConfigFor("development").projectId).toBe("scoreboard-sandbox-fc7ac");
    expect(firebaseConfigFor(undefined).projectId).toBe("scoreboard-sandbox-fc7ac");
});
