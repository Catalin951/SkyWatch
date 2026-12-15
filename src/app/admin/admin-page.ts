import { AfterViewInit, Component, ElementRef, OnDestroy, inject, signal, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import ArcGISMap from '@arcgis/core/Map';
import Graphic from '@arcgis/core/Graphic';
import Point from '@arcgis/core/geometry/Point';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import SimpleMarkerSymbol from '@arcgis/core/symbols/SimpleMarkerSymbol';
import MapView from '@arcgis/core/views/MapView';
import { AuthService } from '../auth/auth.service';
import { ProposedSpot, Spot } from '../models/spot';
import { SpotsService } from '../services/spots/spots.service';
import { BORTLE_CLASSES, DUPLICATE_DISTANCE_KM, NearestSpot, nearestSpot, toBortle } from './review';

interface ProposalRow {
  proposal: ProposedSpot;
  proposerName: string;
  nearest: NearestSpot | null;
  bortle: number | null;
}

/** Admin page: approve or reject the spots proposed by users (T15). */
@Component({
  selector: 'app-admin-page',
  imports: [FormsModule, DecimalPipe],
  templateUrl: './admin-page.html',
  styleUrl: './admin-page.scss',
})
export class AdminPage implements AfterViewInit, OnDestroy {
  private readonly spots = inject(SpotsService);
  private readonly auth = inject(AuthService);

  private readonly mapDiv = viewChild.required<ElementRef<HTMLDivElement>>('mapDiv');
  private view?: MapView;
  private readonly approvedLayer = new GraphicsLayer({ title: 'Locuri aprobate' });
  private readonly proposalsLayer = new GraphicsLayer({ title: 'Propuneri' });

  protected readonly usingSampleData = this.spots.usingSampleData;
  protected readonly bortleClasses = BORTLE_CLASSES;
  protected readonly duplicateKm = DUPLICATE_DISTANCE_KM;
  protected readonly rows = signal<ProposalRow[]>([]);
  protected readonly loading = signal(true);
  protected readonly message = signal('');
  protected readonly selectedId = signal<string | null>(null);
  protected readonly confirmingRejectId = signal<string | null>(null);
  protected readonly workingId = signal<string | null>(null);

  async ngAfterViewInit() {
    this.view = new MapView({
      container: this.mapDiv().nativeElement,
      map: new ArcGISMap({ basemap: 'dark-gray-vector', layers: [this.approvedLayer, this.proposalsLayer] }),
      center: [26.1025, 44.4268],
      zoom: 7,
    });
    this.view.on('click', async (event) => {
      const hit = await this.view!.hitTest(event, { include: [this.proposalsLayer] });
      const result = hit.results.find((r) => r.type === 'graphic');
      const id = result?.type === 'graphic' ? result.graphic.attributes?.['id'] : undefined;
      if (id) {
        this.select(id);
      }
    });
    await this.load();
  }

  ngOnDestroy() {
    this.view?.destroy();
  }

  protected async load() {
    this.loading.set(true);
    this.message.set('');
    try {
      const [proposals, approved] = await Promise.all([this.spots.getProposedSpots(), this.spots.getApprovedSpots()]);
      const names = await this.proposerNames(proposals);
      this.rows.set(
        proposals.map((proposal) => ({
          proposal,
          proposerName: (proposal.proposedBy && names.get(proposal.proposedBy)) || proposal.proposedBy || 'necunoscut',
          nearest: nearestSpot(proposal, approved),
          bortle: toBortle(proposal.bortle),
        })),
      );
      this.drawApproved(approved);
      this.drawProposals();
    } catch (error) {
      this.message.set(`Propunerile nu au putut fi încărcate: ${errorText(error)}`);
    } finally {
      this.loading.set(false);
    }
  }

  protected select(id: string) {
    this.selectedId.set(id);
    this.drawProposals();
    const row = this.rows().find((r) => r.proposal.id === id);
    if (row) {
      void this.view?.goTo({ target: toPoint(row.proposal), zoom: 12 });
      document.getElementById(`proposal-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  protected setBortle(row: ProposalRow, value: unknown) {
    row.bortle = toBortle(value);
  }

  protected async approve(row: ProposalRow) {
    if (row.bortle === null) {
      return;
    }
    const bortle = row.bortle;
    await this.review(row, () => this.spots.approveProposal(row.proposal.id, bortle), 'a fost aprobat și apare acum pe hartă');
  }

  protected async reject(row: ProposalRow) {
    this.confirmingRejectId.set(null);
    await this.review(row, () => this.spots.rejectProposal(row.proposal.id), 'a fost respins și șters');
  }

  private async review(row: ProposalRow, action: () => Promise<void>, done: string) {
    this.workingId.set(row.proposal.id);
    this.message.set('');
    try {
      await action();
      this.rows.update((rows) => rows.filter((r) => r !== row));
      if (this.selectedId() === row.proposal.id) {
        this.selectedId.set(null);
      }
      this.drawProposals();
      this.message.set(`„${row.proposal.name}” ${done}.`);
    } catch (error) {
      this.message.set(`Nu s-a putut salva: ${errorText(error)}`);
    } finally {
      this.workingId.set(null);
    }
  }

  private async proposerNames(proposals: ProposedSpot[]): Promise<Map<string, string>> {
    const uids = [...new Set(proposals.map((p) => p.proposedBy).filter((uid): uid is string => !!uid))];
    const entries = await Promise.all(
      uids.map(async (uid) => [uid, await this.auth.getUserName(uid).catch(() => null)] as const),
    );
    return new Map(entries.filter((entry): entry is readonly [string, string] => entry[1] !== null));
  }

  private drawApproved(approved: Spot[]) {
    this.approvedLayer.removeAll();
    this.approvedLayer.addMany(
      approved.map(
        (spot) =>
          new Graphic({
            geometry: toPoint(spot),
            symbol: new SimpleMarkerSymbol({ size: 7, color: [140, 150, 180, 0.7], outline: { width: 0 } }),
          }),
      ),
    );
  }

  private drawProposals() {
    const selected = this.selectedId();
    this.proposalsLayer.removeAll();
    this.proposalsLayer.addMany(
      this.rows().map(
        ({ proposal }) =>
          new Graphic({
            geometry: toPoint(proposal),
            attributes: { id: proposal.id },
            symbol: new SimpleMarkerSymbol({
              style: 'diamond',
              size: proposal.id === selected ? 20 : 14,
              color: [255, 159, 67],
              outline: { color: [255, 255, 255], width: proposal.id === selected ? 2.5 : 1 },
            }),
          }),
      ),
    );
  }
}

function toPoint(spot: Spot): Point {
  return new Point({ latitude: spot.latitude, longitude: spot.longitude });
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
