import { AfterViewInit, Component, ElementRef, OnDestroy, inject, signal, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import esriConfig from '@arcgis/core/config';
import ArcGISMap from '@arcgis/core/Map';
import Graphic from '@arcgis/core/Graphic';
import Circle from '@arcgis/core/geometry/Circle';
import Point from '@arcgis/core/geometry/Point';
import FeatureLayer from '@arcgis/core/layers/FeatureLayer';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import SimpleFillSymbol from '@arcgis/core/symbols/SimpleFillSymbol';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import TextSymbol from '@arcgis/core/symbols/TextSymbol';
import MapView from '@arcgis/core/views/MapView';
import Legend from '@arcgis/core/widgets/Legend';
import Locate from '@arcgis/core/widgets/Locate';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { ScoredSpot, Spot } from '../models/spot';
import { RouteInfo, RoutingService } from '../services/routing/routing.service';
import { ScoreService } from '../services/score/score.service';
import { SpotsService } from '../services/spots/spots.service';
import { getUserLocation } from '../shared/geo';
import { defaultObservationTime, toLocalInputValue } from '../shared/time';
import { createPollutionLayer, createScoredSpotsLayer, scoreCssClass } from './map-layers';
import { SpotPanel } from './spot-panel/spot-panel';

/** Below this best score the recommendation says the sky is not worth it (activity diagram). */
const MIN_RECOMMENDED_SCORE = 50;
const BUCHAREST = { latitude: 44.4268, longitude: 26.1025 };

@Component({
  selector: 'app-map',
  imports: [FormsModule, DecimalPipe, SpotPanel],
  templateUrl: './map.html',
  styleUrl: './map.scss',
})
export class MapComponent implements AfterViewInit, OnDestroy {
  private readonly spots = inject(SpotsService);
  private readonly scores = inject(ScoreService);
  private readonly routing = inject(RoutingService);
  protected readonly auth = inject(AuthService);

  private readonly mapDiv = viewChild.required<ElementRef<HTMLDivElement>>('mapDiv');
  private view?: MapView;
  private spotsLayer?: FeatureLayer;
  /** User position, search radius, top 3 markers and the route. */
  private readonly overlay = new GraphicsLayer({ title: 'Rezultate', listMode: 'hide' });
  private scoredById = new Map<string, ScoredSpot>();
  private userPoint?: Point;

  protected readonly usingSampleData = this.spots.usingSampleData;
  protected readonly radiusOptions = [10, 25, 50, 100, 150];
  protected readonly minTime = toLocalInputValue(new Date(Date.now() - 60 * 60 * 1000));
  protected readonly maxTime = toLocalInputValue(new Date(Date.now() + 6 * 24 * 60 * 60 * 1000));

  protected readonly observationTime = signal(defaultObservationTime());
  protected readonly radiusKm = signal(50);
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly topSpots = signal<ScoredSpot[]>([]);
  protected readonly route = signal<RouteInfo | null>(null);
  protected readonly selected = signal<ScoredSpot | null>(null);
  protected readonly pickingProposal = signal(false);
  protected readonly proposalPoint = signal<Point | null>(null);
  protected proposalName = '';
  protected proposalType = 'belvedere';

  protected readonly scoreClass = scoreCssClass;

  async ngAfterViewInit() {
    if (environment.arcgis.apiKey) {
      esriConfig.apiKey = environment.arcgis.apiKey;
    }
    const map = new ArcGISMap({ basemap: 'dark-gray-vector' });
    if (environment.arcgis.layers.lightPollution) {
      map.add(createPollutionLayer(environment.arcgis.layers.lightPollution));
    }
    map.add(this.overlay);

    this.view = new MapView({
      container: this.mapDiv().nativeElement,
      map,
      center: [BUCHAREST.longitude, BUCHAREST.latitude],
      zoom: 8,
    });
    this.view.ui.add(new Legend({ view: this.view }), 'bottom-right');
    this.view.ui.add(new Locate({ view: this.view }), 'top-left');
    this.view.on('click', (event) => void this.onMapClick(event.mapPoint, event));

    await this.refreshScores();
  }

  ngOnDestroy() {
    this.view?.destroy();
  }

  protected async onTimeChange(value: string) {
    this.observationTime.set(value);
    this.topSpots.set([]);
    this.route.set(null);
    this.overlay.removeAll();
    await this.refreshScores();
  }

  /** "Recomandare top 3 locuri", following the activity diagram from the documentation (T8, T9). */
  protected async findBestSpots() {
    this.message.set('');
    this.topSpots.set([]);
    this.route.set(null);
    this.overlay.removeAll();

    let position: { latitude: number; longitude: number };
    try {
      position = await getUserLocation();
    } catch {
      this.message.set('Activați locația ca să primiți recomandări.');
      return;
    }
    this.userPoint = new Point(position);
    const radiusKm = this.radiusKm();

    this.busy.set(true);
    try {
      const inRadius = await this.spots.getSpotsWithinRadius(position.latitude, position.longitude, radiusKm);
      this.drawSearchArea(this.userPoint, radiusKm);
      if (inRadius.length === 0) {
        this.message.set(`Niciun loc în raza de ${radiusKm} km.`);
        return;
      }
      const scored = (await this.scores.scoreSpots(inRadius, this.time())).sort((a, b) => b.score - a.score);
      const best = scored.at(0)!;
      if (best.score < MIN_RECOMMENDED_SCORE) {
        this.message.set(`Cer nefavorabil diseară: cel mai bun scor din rază e ${best.score}.`);
        return;
      }
      const top = scored.slice(0, 3);
      this.topSpots.set(top);
      this.drawTopSpots(top);
    } catch (error) {
      this.message.set(`Recomandarea a eșuat: ${errorText(error)}`);
    } finally {
      this.busy.set(false);
    }
  }

  /** Removes the drawn route from the map and hides the travel info. */
  protected clearRoute() {
    const current = this.route();
    if (current) {
      this.overlay.remove(current.graphic);
    }
    this.route.set(null);
  }

  /** Route from the user to the chosen spot (extension of the recommendation use case). */
  protected async showRoute(scored: ScoredSpot) {
    if (!this.userPoint) {
      return;
    }
    this.busy.set(true);
    this.message.set('');
    try {
      const info = await this.routing.solve(this.userPoint, toPoint(scored.spot));
      const previous = this.route();
      if (previous) {
        this.overlay.remove(previous.graphic);
      }
      this.overlay.add(info.graphic);
      this.route.set(info);
      await this.view?.goTo(info.graphic);
    } catch (error) {
      this.message.set(`Ruta nu a putut fi calculată: ${errorText(error)}`);
    } finally {
      this.busy.set(false);
    }
  }

  protected focusSpot(scored: ScoredSpot) {
    this.selected.set(scored);
    void this.view?.goTo({ target: toPoint(scored.spot), zoom: 11 });
  }

  protected startProposal() {
    this.pickingProposal.set(true);
    this.message.set('Dă click pe hartă unde e locul pe care vrei să-l propui.');
  }

  protected cancelProposal() {
    this.pickingProposal.set(false);
    this.proposalPoint.set(null);
    this.message.set('');
  }

  protected async submitProposal() {
    const point = this.proposalPoint();
    const uid = this.auth.user()?.uid;
    if (!point || !uid || !this.proposalName.trim()) {
      return;
    }
    this.busy.set(true);
    try {
      await this.spots.proposeSpot(
        { name: this.proposalName.trim(), type: this.proposalType, latitude: point.latitude!, longitude: point.longitude! },
        uid,
      );
      this.message.set('Mulțumim! Locul apare pe hartă după ce îl aprobă un administrator.');
      this.proposalPoint.set(null);
      this.proposalName = '';
    } catch (error) {
      this.message.set(`Propunerea nu a fost salvată: ${errorText(error)}`);
    } finally {
      this.busy.set(false);
    }
  }

  private time(): Date {
    return new Date(this.observationTime());
  }

  /** Scores every approved spot for the chosen time and redraws the coloured spots layer (T7). */
  private async refreshScores() {
    if (!this.view) {
      return;
    }
    this.busy.set(true);
    try {
      const scored = await this.scores.scoreSpots(await this.spots.getApprovedSpots(), this.time());
      this.scoredById = new Map(scored.map((s) => [s.spot.id, s]));
      const layer = createScoredSpotsLayer(scored);
      if (this.spotsLayer) {
        this.view.map?.remove(this.spotsLayer);
      }
      this.view.map?.add(layer, this.view.map.layers.indexOf(this.overlay));
      this.spotsLayer = layer;
      const selectedId = this.selected()?.spot.id;
      this.selected.set(selectedId ? (this.scoredById.get(selectedId) ?? null) : null);
    } catch (error) {
      this.message.set(`Scorurile nu au putut fi calculate: ${errorText(error)}`);
    } finally {
      this.busy.set(false);
    }
  }

  private async onMapClick(mapPoint: Point | null | undefined, event: Parameters<MapView['hitTest']>[0]) {
    if (this.pickingProposal()) {
      this.pickingProposal.set(false);
      this.proposalPoint.set(mapPoint ?? null);
      this.message.set('');
      return;
    }
    if (!this.view || !this.spotsLayer) {
      return;
    }
    const hit = await this.view.hitTest(event, { include: [this.spotsLayer] });
    const graphicHit = hit.results.find((r) => r.type === 'graphic');
    const spotId = graphicHit?.type === 'graphic' ? graphicHit.graphic.attributes?.['spotId'] : undefined;
    if (spotId) {
      this.selected.set(this.scoredById.get(spotId) ?? null);
    }
  }

  private drawSearchArea(center: Point, radiusKm: number) {
    this.overlay.addMany([
      new Graphic({
        geometry: new Circle({ center, radius: radiusKm, radiusUnit: 'kilometers', geodesic: true }),
        symbol: new SimpleFillSymbol({
          color: [64, 156, 255, 0.08],
          outline: { color: [64, 156, 255, 0.8], width: 1.5, style: 'dash' },
        }),
      }),
      new Graphic({
        geometry: center,
        symbol: new SimpleMarkerSymbol({ color: [64, 156, 255], size: 10, outline: { color: [255, 255, 255], width: 2 } }),
      }),
    ]);
  }

  private drawTopSpots(top: ScoredSpot[]) {
    top.forEach((scored, index) => {
      const point = toPoint(scored.spot);
      this.overlay.addMany([
        new Graphic({
          geometry: point,
          symbol: new SimpleMarkerSymbol({ style: 'circle', size: 26, color: [0, 0, 0, 0], outline: { color: [255, 255, 255], width: 2 } }),
        }),
        new Graphic({
          geometry: point,
          symbol: new TextSymbol({
            text: String(index + 1),
            color: [255, 255, 255],
            haloColor: [0, 0, 0],
            haloSize: 1.5,
            yoffset: 16,
            font: { size: 12, weight: 'bold' },
          }),
        }),
      ]);
    });
    void this.view?.goTo(this.overlay.graphics.toArray());
  }
}

function toPoint(spot: Spot): Point {
  return new Point({ latitude: spot.latitude, longitude: spot.longitude });
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
