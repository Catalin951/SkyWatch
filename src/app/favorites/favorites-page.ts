import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Spot } from '../models/spot';
import { SpotsService } from '../services/spots/spots.service';
import { FavoritesService } from './favorites.service';

/** "Favoritele mele": the signed-in user's saved spots (T13). */
@Component({
  selector: 'app-favorites-page',
  imports: [RouterLink],
  template: `
    <section class="card">
      <h2>Favoritele mele</h2>
      @if (favoriteSpots().length) {
        <ul>
          @for (spot of favoriteSpots(); track spot.id) {
            <li>
              <span>{{ spot.name }} <small>({{ spot.type }}, Bortle {{ spot.bortle ?? '?' }})</small></span>
              <button (click)="remove(spot)">Șterge</button>
            </li>
          }
        </ul>
      } @else {
        <p>Nu ai locuri favorite încă. Alege un loc pe <a routerLink="/">hartă</a> și apasă „Adaugă la favorite”.</p>
      }
    </section>
  `,
  styles: `
    ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem; }
    li { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
  `,
})
export class FavoritesPage {
  private readonly favorites = inject(FavoritesService);
  private readonly spots = signal<Spot[]>([]);

  protected readonly favoriteSpots = computed(() => {
    const ids = this.favorites.ids();
    return this.spots().filter((spot) => ids.has(spot.id));
  });

  constructor() {
    void inject(SpotsService)
      .getApprovedSpots()
      .then((spots) => this.spots.set(spots));
  }

  protected remove(spot: Spot) {
    void this.favorites.toggle(spot.id);
  }
}
