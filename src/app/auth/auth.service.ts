import { Injectable, signal } from '@angular/core';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { get, ref, set } from 'firebase/database';
import { auth, db } from '../core/firebase';

export type Role = 'user' | 'admin';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(null);
  readonly role = signal<Role | null>(null);
  /** Resolves once Firebase has restored (or not) the previous session. */
  readonly ready: Promise<void>;

  constructor() {
    let markReady!: () => void;
    this.ready = new Promise((resolve) => (markReady = resolve));
    onAuthStateChanged(auth, async (user) => {
      this.user.set(user);
      if (!user) {
        this.role.set(null);
      } else {
        // Database fields keep the names from the documentation: users/{uid}: nume, email, rol.
        const snapshot = await get(ref(db, `users/${user.uid}/rol`));
        this.role.set((snapshot.val() as Role) ?? 'user');
      }
      markReady();
    });
  }

  async register(name: string, email: string, password: string): Promise<void> {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(credential.user, { displayName: name });
    await set(ref(db, `users/${credential.user.uid}`), { nume: name, email, rol: 'user' });
  }

  /** Name (or email) of another user from users/{uid}, e.g. who proposed a spot. */
  async getUserName(uid: string): Promise<string | null> {
    const snapshot = await get(ref(db, `users/${uid}`));
    const profile = snapshot.val() as { nume?: string; email?: string } | null;
    return profile?.nume || profile?.email || null;
  }

  login(email: string, password: string) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  logout() {
    return signOut(auth);
  }
}
