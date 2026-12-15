import esriConfig from '@arcgis/core/config';
import { environment } from '../../environments/environment';

/**
 * Applies the ArcGIS API key once, when the app starts, so every page (map, favorites, admin)
 * can read the private layers, even when it is opened directly by its URL.
 */
export function configureArcgis(): void {
  if (environment.arcgis.apiKey) {
    esriConfig.apiKey = environment.arcgis.apiKey;
  }
}
