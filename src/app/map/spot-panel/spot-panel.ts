import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../auth/auth.service';
import { CheckinsService } from '../../checkins/checkins.service';
import { FavoritesService } from '../../favorites/favorites.service';
import { ScoredSpot } from '../../models/spot';
import { ObservationView, ObservationsService } from '../../observations/observations.service';
import { scoreCssClass } from '../map-layers';

/** Details of the selected spot plus the actions that need an account (T12, T13, T14). */
@Component({
  selector: 'app-spot-panel',
  imports: [FormsModule, DatePipe, DecimalPipe],
  templateUrl: './spot-panel.html',
  styleUrl: './spot-panel.scss',
})
export class SpotPanel {
  readonly scored = input.required<ScoredSpot>();
  readonly closed = output<void>();

  protected readonly auth = inject(AuthService);
  private readonly favorites = inject(FavoritesService);
  private readonly checkins = inject(CheckinsService);
  protected readonly observations = inject(ObservationsService);

  protected readonly isFavorite = computed(() => this.favorites.ids().has(this.scored().spot.id));
  protected readonly checkinCount = signal(0);
  protected readonly checkedIn = signal(false);
  protected readonly recent = signal<ObservationView[]>([]);
  protected readonly feedback = signal('');
  protected readonly saving = signal(false);
  protected readonly showForm = signal(false);
  protected readonly scoreClass = scoreCssClass;

  protected quality = 4;
  protected description = '';
  private photo: File | null = null;

  constructor() {
    // Live check-in counter for the selected spot.
    effect((onCleanup) => {
      const spotId = this.scored().spot.id;
      const uid = this.auth.user()?.uid ?? null;
      const stop = this.checkins.watch(spotId, (state) => {
        this.checkinCount.set(state.activeCount);
        this.checkedIn.set(uid !== null && state.activeUids.includes(uid));
      });
      onCleanup(stop);
    });
    // Latest observations, reloaded when another spot is selected.
    effect(() => {
      this.scored().spot.id;
      this.feedback.set('');
      this.showForm.set(false);
      void this.loadRecent();
    });
  }

  protected async toggleFavorite() {
    await this.run(() => this.favorites.toggle(this.scored().spot.id));
  }

  protected async toggleCheckin() {
    const uid = this.auth.user()?.uid;
    if (!uid) {
      return;
    }
    const spotId = this.scored().spot.id;
    await this.run(() => (this.checkedIn() ? this.checkins.cancel(spotId, uid) : this.checkins.checkIn(spotId, uid)));
  }

  protected onPhotoSelected(event: Event) {
    this.photo = (event.target as HTMLInputElement).files?.item(0) ?? null;
  }

  protected async submitObservation() {
    const uid = this.auth.user()?.uid;
    if (!uid) {
      return;
    }
    const saved = await this.run(() =>
      this.observations.add(
        this.scored().spot,
        { quality: Number(this.quality), description: this.description.trim(), photo: this.photo },
        uid,
      ),
    );
    if (saved) {
      this.feedback.set('Observația a fost salvată.');
      this.description = '';
      this.photo = null;
      this.showForm.set(false);
      await this.loadRecent();
    }
  }

  private async loadRecent() {
    if (!this.observations.configured) {
      this.recent.set([]);
      return;
    }
    try {
      this.recent.set(await this.observations.recent(this.scored().spot));
    } catch {
      this.recent.set([]);
    }
  }

  /** Runs an action, shows its error in the panel; returns whether it succeeded. */
  private async run(action: () => Promise<void>): Promise<boolean> {
    this.saving.set(true);
    this.feedback.set('');
    try {
      await action();
      return true;
    } catch (error) {
      this.feedback.set(error instanceof Error ? error.message : String(error));
      return false;
    } finally {
      this.saving.set(false);
    }
  }
}
