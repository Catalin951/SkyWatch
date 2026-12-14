import Graphic from '@arcgis/core/Graphic';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import Point from '@arcgis/core/geometry/Point';
import PopupTemplate from '@arcgis/core/PopupTemplate';
import ClassBreaksRenderer from '@arcgis/core/renderers/ClassBreaksRenderer';
import SimpleFillSymbol from '@arcgis/core/symbols/SimpleFillSymbol';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import { ScoredSpot } from '../models/spot';

/** Score classes shared by the map symbols and the side panel badges. */
export const SCORE_CLASSES = [
  { min: 70, max: 100, label: 'Excelent (70–100)', css: 'good', color: [46, 204, 113] },
  { min: 50, max: 69.99, label: 'Bun (50–69)', css: 'ok', color: [241, 196, 15] },
  { min: 0, max: 49.99, label: 'Slab (0–49)', css: 'poor', color: [231, 76, 60] },
] as const;

export function scoreCssClass(score: number): string {
  return SCORE_CLASSES.find((c) => score >= c.min)?.css ?? 'poor';
}

/** Light pollution polygons coloured by Bortle class (T7). */
export function createPollutionLayer(url: string): FeatureLayer {
  const fill = (color: number[]) =>
    new SimpleFillSymbol({ color: [...color, 0.45], outline: { color: [0, 0, 0, 0], width: 0 } });
  return new FeatureLayer({
    url,
    title: 'Poluare luminoasă (clasa Bortle)',
    renderer: new ClassBreaksRenderer({
      field: 'clasa_bortle',
      classBreakInfos: [
        { minValue: 1, maxValue: 3, label: '1–3: cer întunecat', symbol: fill([39, 174, 96]) },
        { minValue: 4, maxValue: 5, label: '4–5: rural / suburban', symbol: fill([241, 196, 15]) },
        { minValue: 6, maxValue: 7, label: '6–7: suburban luminos', symbol: fill([230, 126, 34]) },
        { minValue: 8, maxValue: 9, label: '8–9: oraș', symbol: fill([192, 57, 43]) },
      ],
    }),
    popupTemplate: new PopupTemplate({ title: 'Clasa Bortle {clasa_bortle}' }),
  });
}

/** Client-side layer with one point per spot and its score, coloured by score class (T7). */
export function createScoredSpotsLayer(scored: ScoredSpot[]): FeatureLayer {
  const graphics = scored.map(
    (s, index) =>
      new Graphic({
        geometry: new Point({ latitude: s.spot.latitude, longitude: s.spot.longitude }),
        attributes: {
          ObjectID: index + 1,
          spotId: s.spot.id,
          name: s.spot.name,
          type: s.spot.type,
          bortle: s.spot.bortle,
          cloudCover: s.cloudCover,
          moonPercent: Math.round(s.moon.effectiveIllumination * 100),
          score: s.score,
        },
      }),
  );
  return new FeatureLayer({
    title: 'Locuri de observare (scor 0–100)',
    source: graphics,
    objectIdField: 'ObjectID',
    geometryType: 'point',
    spatialReference: { wkid: 4326 },
    fields: [
      { name: 'ObjectID', type: 'oid' },
      { name: 'spotId', type: 'string' },
      { name: 'name', type: 'string', alias: 'Nume' },
      { name: 'type', type: 'string', alias: 'Tip' },
      { name: 'bortle', type: 'integer', alias: 'Clasa Bortle' },
      { name: 'cloudCover', type: 'double', alias: 'Nori (%)' },
      { name: 'moonPercent', type: 'integer', alias: 'Lumina lunii (%)' },
      { name: 'score', type: 'integer', alias: 'Scor' },
    ],
    renderer: new ClassBreaksRenderer({
      field: 'score',
      classBreakInfos: SCORE_CLASSES.map((c) => ({
        minValue: c.min,
        maxValue: c.max,
        label: c.label,
        symbol: new SimpleMarkerSymbol({
          style: 'circle',
          size: 13,
          color: [...c.color],
          outline: { color: [255, 255, 255, 0.9], width: 1.2 },
        }),
      })),
    }),
    popupTemplate: new PopupTemplate({
      title: '{name}',
      content:
        'Tip: {type}<br>Clasa Bortle: {bortle}<br>Nori: {cloudCover}%<br>' +
        'Lumina lunii: {moonPercent}%<br><b>Scor: {score} / 100</b>',
    }),
  });
}
