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

export type Rol = 'user' | 'admin';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(null);
  readonly rol = signal<Rol | null>(null);

  constructor() {
    onAuthStateChanged(auth, async (u) => {
      this.user.set(u);
      if (!u) return this.rol.set(null);
      const snap = await get(ref(db, `users/${u.uid}/rol`));
      this.rol.set((snap.val() as Rol) ?? 'user');
    });
  }

  async register(nume: string, email: string, parola: string) {
    const cred = await createUserWithEmailAndPassword(auth, email, parola);
    await updateProfile(cred.user, { displayName: nume });
    // users/{uid}: nume, email, rol (user / admin)
    await set(ref(db, `users/${cred.user.uid}`), { nume, email, rol: 'user' });
  }

  login(email: string, parola: string) {
    return signInWithEmailAndPassword(auth, email, parola);
  }

  logout() {
    return signOut(auth);
  }
}
