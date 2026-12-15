/** An observation spot, as stored in the Locuri_Observare layer. */
export interface Spot {
  id: string;
  name: string;
  type: string;
  /** Bortle class of the area (1 = darkest sky, 9 = city centre); null when unknown. */
  bortle: number | null;
  latitude: number;
  longitude: number;
}

/** A spot proposed by a user, waiting for an admin decision (T15). */
export interface ProposedSpot extends Spot {
  /** Firebase uid of the user who proposed it (propus_de). */
  proposedBy: string | null;
}

export interface MoonInfo {
  /** Illuminated fraction of the moon disc, 0..1. */
  illumination: number;
  /** Altitude above the horizon, in radians. */
  altitude: number;
  /** Illumination that actually brightens the sky: 0 when the moon is below the horizon. */
  effectiveIllumination: number;
}

export interface ScoredSpot {
  spot: Spot;
  /** Forecast cloud cover in %, or null when the forecast does not cover the chosen time. */
  cloudCover: number | null;
  moon: MoonInfo;
  /** Sky quality score, 0..100. */
  score: number;
}
