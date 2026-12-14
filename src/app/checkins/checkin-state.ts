/** One check-in, stored at checkins/{spotId}/{uid} with the field names from the documentation. */
export interface CheckinRecord {
  ora_sosire: number;
  expira_la: number;
}

export interface CheckinState {
  activeCount: number;
  activeUids: string[];
}

/** Keeps only the check-ins that have not expired yet. */
export function activeCheckins(records: Record<string, CheckinRecord> | null, now = Date.now()): CheckinState {
  const activeUids = Object.entries(records ?? {})
    .filter(([, record]) => typeof record?.expira_la === 'number' && record.expira_la > now)
    .map(([uid]) => uid);
  return { activeCount: activeUids.length, activeUids };
}
