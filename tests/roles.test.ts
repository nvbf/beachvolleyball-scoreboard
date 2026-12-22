import { expect, it } from "vitest";
import { assignableRoles } from "../src/util/roles";

it("lets owners set any role", () => {
    expect(assignableRoles("owner", "user")).toEqual(["user", "admin", "owner"]);
    expect(assignableRoles("owner", "owner")).toEqual(["user", "admin", "owner"]);
});

it("lets admins only add and remove admins", () => {
    expect(assignableRoles("admin", "user")).toEqual(["user", "admin"]);
    expect(assignableRoles("admin", "admin")).toEqual(["user", "admin"]);
    expect(assignableRoles("admin", "owner")).toEqual([]);
});

it("lets users change nothing", () => {
    expect(assignableRoles("user", "user")).toEqual([]);
});
