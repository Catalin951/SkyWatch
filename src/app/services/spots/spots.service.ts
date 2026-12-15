import { Injectable } from '@angular/core';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import Graphic from '@arcgis/core/Graphic';
import Point from '@arcgis/core/geometry/Point';
import type { QueryProperties } from '@arcgis/core/rest/support/Query';
import { environment } from '../../../environments/environment';
import { ProposedSpot, Spot } from '../../models/spot';
import { distanceKm } from '../../shared/geo';
import { SAMPLE_SPOTS } from './sample-spots';

/** Only approved spots are shown; proposals wait for an admin (T15). */
const APPROVED = "status = 'aprobat'";
const PROPOSED = "status = 'propus'";

export interface SpotProposal {
  name: string;
  type: string;
  latitude: number;
  longitude: number;
}

/** Reads and proposes observation spots (Locuri_Observare), with sample data as a fallback. */
@Injectable({ providedIn: 'root' })
export class SpotsService {
  private readonly spotsUrl = environment.arcgis.layers.observationSpots;
  private readonly pollutionUrl = environment.arcgis.layers.lightPollution;
  private spotsLayer?: FeatureLayer;
  private approvedSpots?: Promise<Spot[]>;

  get usingSampleData(): boolean {
    return !this.spotsUrl;
  }

  getApprovedSpots(): Promise<Spot[]> {
    this.approvedSpots ??= this.spotsUrl
      ? this.queryFeatures(APPROVED, {}).then((result) => result.features.map((f) => toSpot(f, result.objectIdField)))
      : Promise.resolve(SAMPLE_SPOTS);
    return this.approvedSpots;
  }

  async getSpotsWithinRadius(latitude: number, longitude: number, radiusKm: number): Promise<Spot[]> {
    if (!this.spotsUrl) {
      return SAMPLE_SPOTS.filter((spot) => distanceKm(latitude, longitude, spot.latitude, spot.longitude) <= radiusKm);
    }
    const result = await this.queryFeatures(APPROVED, {
      geometry: new Point({ latitude, longitude }),
      distance: radiusKm,
      units: 'kilometers',
    });
    return result.features.map((feature) => toSpot(feature, result.objectIdField));
  }

  /** Adds a spot with status "propus"; it shows up on the map only after an admin approves it. */
  async proposeSpot(proposal: SpotProposal, uid: string): Promise<void> {
    if (!this.spotsUrl) {
      throw new Error('Stratul Locuri_Observare nu e configurat în environment.ts.');
    }
    const geometry = new Point({ latitude: proposal.latitude, longitude: proposal.longitude });
    const bortle = await this.lookupBortle(geometry);
    const feature = new Graphic({
      geometry,
      attributes: { nume: proposal.name, tip: proposal.type, clasa_bortle: bortle, status: 'propus', propus_de: uid },
    });
    const result = await this.getSpotsLayer().applyEdits({ addFeatures: [feature] });
    throwOnEditError(result.addFeatureResults.at(0)?.error);
  }

  /** Proposals waiting for an admin, newest first (T15). The sample data has none. */
  async getProposedSpots(): Promise<ProposedSpot[]> {
    if (!this.spotsUrl) {
      return [];
    }
    const result = await this.queryFeatures(PROPOSED, {});
    return result.features
      .map((feature) => ({
        ...toSpot(feature, result.objectIdField),
        proposedBy: feature.attributes['propus_de'] ?? null,
      }))
      .sort((a, b) => Number(b.id) - Number(a.id));
  }

  /**
   * Approves a proposal: status becomes "aprobat" and the admin sets its Bortle class.
   * Note: the admin role is checked in the app (Firebase); ArcGIS only sees the API key.
   */
  async approveProposal(id: string, bortle: number): Promise<void> {
    const layer = await this.loadedSpotsLayer();
    const result = await layer.applyEdits({
      updateFeatures: [
        new Graphic({ attributes: { [layer.objectIdField]: Number(id), status: 'aprobat', clasa_bortle: bortle } }),
      ],
    });
    throwOnEditError(result.updateFeatureResults.at(0)?.error);
    // The map reloads the approved spots next time it opens, so the new spot shows up.
    this.approvedSpots = undefined;
  }

  /** Rejects a proposal by deleting it: the layer only keeps "propus" and "aprobat" spots (documentation, ch. 2). */
  async rejectProposal(id: string): Promise<void> {
    const layer = await this.loadedSpotsLayer();
    const result = await layer.applyEdits({ deleteFeatures: [{ objectId: Number(id) }] });
    throwOnEditError(result.deleteFeatureResults.at(0)?.error);
  }

  private async loadedSpotsLayer(): Promise<FeatureLayer> {
    if (!this.spotsUrl) {
      throw new Error('Stratul Locuri_Observare nu e configurat în environment.ts.');
    }
    const layer = this.getSpotsLayer();
    await layer.load();
    return layer;
  }

  private getSpotsLayer(): FeatureLayer {
    this.spotsLayer ??= new FeatureLayer({ url: this.spotsUrl });
    return this.spotsLayer;
  }

  private async queryFeatures(where: string, extra: QueryProperties) {
    const layer = await this.loadedSpotsLayer();
    const result = await layer.queryFeatures({
      where,
      outFields: ['*'],
      returnGeometry: true,
      outSpatialReference: { wkid: 4326 },
      ...extra,
    });
    return { features: result.features, objectIdField: layer.objectIdField };
  }

  /** Reads the Bortle class of the light pollution polygon under a point, if that layer is configured. */
  private async lookupBortle(point: Point): Promise<number | null> {
    if (!this.pollutionUrl) {
      return null;
    }
    const pollution = new FeatureLayer({ url: this.pollutionUrl });
    const result = await pollution.queryFeatures({
      geometry: point,
      spatialRelationship: 'intersects',
      outFields: ['clasa_bortle'],
      returnGeometry: false,
    });
    return result.features.at(0)?.attributes['clasa_bortle'] ?? null;
  }
}

function throwOnEditError(error: { message?: string } | null | undefined): void {
  if (error) {
    throw new Error(error.message || 'ArcGIS a refuzat modificarea.');
  }
}

function toSpot(feature: Graphic, objectIdField: string): Spot {
  const attributes = feature.attributes;
  const point = feature.geometry as Point;
  return {
    id: String(attributes[objectIdField]),
    name: attributes['nume'] ?? 'Loc fără nume',
    type: attributes['tip'] ?? '',
    bortle: attributes['clasa_bortle'] ?? null,
    latitude: point.latitude ?? point.y,
    longitude: point.longitude ?? point.x,
  };
}
