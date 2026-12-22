import { auth } from "./firebase-config";
import { Role } from "./auth";

export interface UserAccount {
  uid: string;
  email: string;
  role: Role;
}

export class ForbiddenError extends Error {}

async function request(path: string, init?: RequestInit) {
  const idToken = await auth.currentUser?.getIdToken();
  const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/admin/v1${path}`, {
    ...init,
    headers: {
      "Authorization": `Bearer ${idToken}`,
      "Content-Type": "application/json",
    },
  });
  if (response.status === 403) {
    throw new ForbiddenError("Access is denied");
  }
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  return response.json();
}

export async function fetchUsers(): Promise<UserAccount[]> {
  return (await request("/users")).users;
}

export async function setUserRole(uid: string, role: Role): Promise<UserAccount> {
  return request(`/users/${encodeURIComponent(uid)}/role`, {
    method: "PUT",
    body: JSON.stringify({ role }),
  });
}
