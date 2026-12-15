import { Injectable } from '@angular/core';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import Graphic from '@arcgis/core/Graphic';
import Point from '@arcgis/core/geometry/Point';
import { environment } from '../../environments/environment';
import { Spot } from '../models/spot';
import esriConfig from '@arcgis/core/config';

export interface NewObservation {
  /** Sky quality from 1 (poor) to 5 (excellent). */
  quality: number;
  description: string;
  photo: File | null;
}

export interface ObservationView {
  date: Date;
  quality: number;
  description: string;
  photoUrl: string | null;
}

/** Observations with photos, stored in the Observatii layer as features with attachments (T12). */
@Injectable({ providedIn: 'root' })
export class ObservationsService {
  private readonly url = environment.arcgis.layers.observations;
  private layer?: FeatureLayer;

  get configured(): boolean {
    return !!this.url;
  }

  async add(spot: Spot, observation: NewObservation, uid: string): Promise<void> {
    const layer = await this.getLayer();
    const feature = new Graphic({
      geometry: new Point({ latitude: spot.latitude, longitude: spot.longitude }),
      attributes: {
        data_ora: Date.now(),
        calitate_cer: observation.quality,
        descriere: observation.description,
        loc_id: Number(spot.id),
        uid_autor: uid,
      },
    });
    const result = await layer.applyEdits({ addFeatures: [feature] });
    const added = result.addFeatureResults.at(0);
    if (!added || added.error || added.objectId == null) {
      throw new Error(added?.error?.message ?? 'Observația nu a fost salvată.');
    }
    if (observation.photo) {
      const form = new FormData();
      form.append('attachment', observation.photo, observation.photo.name);
      const saved = new Graphic({ attributes: { [layer.objectIdField]: added.objectId } });
      await layer.addAttachment(saved, form);
    }
  }

  /** The latest observations at a spot, newest first, with the first photo of each. */
  async recent(spot: Spot, count = 5): Promise<ObservationView[]> {
    const layer = await this.getLayer();
    const result = await layer.queryFeatures({
      where: `loc_id = ${Number(spot.id)}`,
      outFields: ['*'],
      orderByFields: ['data_ora DESC'],
      num: count,
      returnGeometry: false,
    });
    const ids = result.features.map((f) => f.attributes[layer.objectIdField] as number);
    const attachments = ids.length && layer.capabilities?.data.supportsAttachment
      ? await layer.queryAttachments({ objectIds: ids })
      : {};
    return result.features.map((f) => {
      const id = f.attributes[layer.objectIdField] as number;
      return {
        date: new Date(f.attributes['data_ora']),
        quality: f.attributes['calitate_cer'],
        description: f.attributes['descriere'] ?? '',
        photoUrl: withToken(attachments[String(id)]?.at(0)?.url ?? null),
      };
    });
  }

  private async getLayer(): Promise<FeatureLayer> {
    if (!this.url) {
      throw new Error('Stratul Observatii nu e configurat în environment.ts.');
    }
    this.layer ??= new FeatureLayer({ url: this.url });
    await this.layer.load();
    return this.layer;
  }
}

/** The layer is private, so the image tag needs the API key in the URL to download the photo. */
function withToken(url: string | null): string | null {
  if (!url || !esriConfig.apiKey) {
    return url;
  }
  return `${url}${url.includes('?') ? '&' : '?'}token=${esriConfig.apiKey}`;
}

