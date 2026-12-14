import { Injectable } from '@angular/core';
import { onValue, ref, remove, set } from 'firebase/database';
import { db } from '../core/firebase';
import { nextMorning } from '../shared/time';
import { CheckinRecord, CheckinState, activeCheckins } from './checkin-state';

export type { CheckinState } from './checkin-state';

/** Live "Observ aici diseară" check-ins (T14). */
@Injectable({ providedIn: 'root' })
export class CheckinsService {
  /** Calls `listener` now and on every change; returns the function that stops listening. */
  watch(spotId: string, listener: (state: CheckinState) => void): () => void {
    return onValue(ref(db, `checkins/${spotId}`), (snapshot) => listener(activeCheckins(snapshot.val())));
  }

  checkIn(spotId: string, uid: string, now = new Date()): Promise<void> {
    const record: CheckinRecord = { ora_sosire: now.getTime(), expira_la: nextMorning(now).getTime() };
    return set(ref(db, `checkins/${spotId}/${uid}`), record);
  }

  cancel(spotId: string, uid: string): Promise<void> {
    return remove(ref(db, `checkins/${spotId}/${uid}`));
  }
}
