import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  template: `
    <form class="card" (ngSubmit)="submit()">
      <h2>Cont nou</h2>
      <input name="nume" placeholder="Nume" [(ngModel)]="nume" required />
      <input name="email" type="email" placeholder="Email" [(ngModel)]="email" required />
      <input name="parola" type="password" placeholder="Parolă (min. 6 caractere)" [(ngModel)]="parola" required />
      @if (eroare()) { <p class="err">{{ eroare() }}</p> }
      <button type="submit">Creează cont</button>
      <a routerLink="/login">Ai deja cont? Autentifică-te</a>
    </form>
  `,
})
export class Register {
  private auth = inject(AuthService);
  private router = inject(Router);
  nume = '';
  email = '';
  parola = '';
  eroare = signal('');

  async submit() {
    try {
      await this.auth.register(this.nume, this.email, this.parola);
      this.router.navigateByUrl('/');
    } catch (e: any) {
      this.eroare.set(e.message ?? 'Eroare la înregistrare');
    }
  }
}
