import {
    createUserWithEmailAndPassword,
    EmailAuthProvider,
    linkWithCredential,
    onIdTokenChanged,
    reauthenticateWithCredential,
    sendPasswordResetEmail,
    signInAnonymously,
    signInWithEmailAndPassword,
    signOut,
    updatePassword,
    User,
} from 'firebase/auth';
import { auth } from './firebase-config';

export interface Account {
    uid: string;
    email: string | null;
}

export type Role = 'user' | 'admin' | 'owner';

let pendingAnonymousSignIn: Promise<User | null> | null = null;

/**
 * Returns the current user, restoring a saved session if there is one.
 * Falls back to an anonymous user, so the app works without logging in.
 */
export async function getAuthUser(): Promise<User | null> {
    // Must come first: signInAnonymously replaces a logged-in user.
    await auth.authStateReady();
    if (auth.currentUser) {
        return auth.currentUser;
    }

    if (!pendingAnonymousSignIn) {
        pendingAnonymousSignIn = signInAnonymously(auth)
            .then((credential) => credential.user)
            .catch((error) => {
                console.log("Error in signInAnonymously", error.code, error.message);
                return null;
            })
            .finally(() => {
                pendingAnonymousSignIn = null;
            });
    }
    return pendingAnonymousSignIn;
}

export async function getUID(): Promise<string | undefined> {
    return (await getAuthUser())?.uid;
}

export async function logIn(email: string, password: string): Promise<void> {
    await signInWithEmailAndPassword(auth, email, password);
}

/**
 * Creates an account. An anonymous user is upgraded in place, which keeps the
 * uid and with it any tournament access and match events tied to it.
 */
export async function register(email: string, password: string): Promise<void> {
    await auth.authStateReady();
    if (auth.currentUser?.isAnonymous) {
        await linkWithCredential(auth.currentUser, EmailAuthProvider.credential(email, password));
    } else {
        await createUserWithEmailAndPassword(auth, email, password);
    }
}

export async function resetPassword(email: string): Promise<void> {
    try {
        await sendPasswordResetEmail(auth, email);
    } catch (error) {
        // Don't reveal whether an address has an account.
        if ((error as { code?: string }).code !== 'auth/user-not-found') {
            throw error;
        }
    }
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const user = auth.currentUser;
    if (!user?.email) {
        throw new Error('Not logged in');
    }
    // Firebase requires a recent login, and this stops someone using an unlocked device.
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
    await updatePassword(user, newPassword);
}

/**
 * The role of the logged-in user, for deciding what to show. The backend does
 * its own check. Refreshes the token, since a saved one may hold an old role.
 */
export async function getRole(): Promise<Role> {
    const role = (await auth.currentUser?.getIdTokenResult(true))?.claims.role;
    return role === 'admin' || role === 'owner' ? role : 'user';
}

export async function logOut(): Promise<void> {
    await signOut(auth);
}

/**
 * Calls back with the logged-in account, or null for anonymous visitors.
 * Uses onIdTokenChanged because onAuthStateChanged does not fire when an
 * anonymous user is upgraded (the uid stays the same).
 */
export function subscribeToAccount(callback: (account: Account | null) => void): () => void {
    return onIdTokenChanged(auth, (user) => {
        callback(user && !user.isAnonymous ? { uid: user.uid, email: user.email } : null);
    });
}

export function authErrorMessage(error: unknown): string {
    switch ((error as { code?: string } | null)?.code) {
        case 'auth/invalid-credential':
        case 'auth/user-not-found':
        case 'auth/wrong-password':
            return 'Wrong email or password.';
        case 'auth/email-already-in-use':
            return 'This email already has an account. Log in instead.';
        case 'auth/invalid-email':
            return 'Enter a valid email address.';
        case 'auth/weak-password':
            return 'Use a password with at least 6 characters.';
        case 'auth/password-does-not-meet-requirements':
            return 'The password does not meet the requirements. Try a longer one with mixed characters.';
        case 'auth/user-disabled':
            return 'This account has been disabled.';
        case 'auth/too-many-requests':
            return 'Too many attempts. Wait a moment and try again.';
        case 'auth/network-request-failed':
            return 'No connection. Check your network and try again.';
        case 'auth/operation-not-allowed':
            return 'Email login is not available right now.';
        default:
            return 'Something went wrong. Try again.';
    }
}
