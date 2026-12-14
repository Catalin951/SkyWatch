import { Injectable, effect, inject, signal } from '@angular/core';
import { onValue, ref, remove, set } from 'firebase/database';
import { db } from '../core/firebase';
import { AuthService } from '../auth/auth.service';

/** The signed-in user's saved spots, kept in sync from favorite/{uid}/{spotId} (T13). */
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  private readonly auth = inject(AuthService);
  readonly ids = signal<ReadonlySet<string>>(new Set());

  constructor() {
    effect((onCleanup) => {
      const uid = this.auth.user()?.uid;
      if (!uid) {
        this.ids.set(new Set());
        return;
      }
      const unsubscribe = onValue(ref(db, `favorite/${uid}`), (snapshot) => {
        this.ids.set(new Set(Object.keys(snapshot.val() ?? {})));
      });
      onCleanup(unsubscribe);
    });
  }

  async toggle(spotId: string): Promise<void> {
    const uid = this.auth.user()?.uid;
    if (!uid) {
      throw new Error('Trebuie să fii autentificat.');
    }
    const favoriteRef = ref(db, `favorite/${uid}/${spotId}`);
    if (this.ids().has(spotId)) {
      await remove(favoriteRef);
    } else {
      await set(favoriteRef, true);
    }
  }
}
