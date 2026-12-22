import { Role } from "../firebase/auth";

/**
 * The roles an actor can choose for someone; empty when they can't change them.
 * Mirrors canChangeRole in tournament-sync, which enforces the rules.
 */
export function assignableRoles(actor: Role, target: Role): Role[] {
  if (actor === "owner") return ["user", "admin", "owner"];
  if (actor === "admin" && target !== "owner") return ["user", "admin"];
  return [];
}
