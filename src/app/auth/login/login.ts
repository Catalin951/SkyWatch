import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <form class="card" (ngSubmit)="submit()">
      <h2>Autentificare</h2>
      <input name="email" type="email" placeholder="Email" [(ngModel)]="email" required />
      <input name="parola" type="password" placeholder="Parolă" [(ngModel)]="parola" required />
      @if (eroare()) { <p class="err">{{ eroare() }}</p> }
      <button type="submit">Intră în cont</button>
      <a routerLink="/register">Nu ai cont? Înregistrează-te</a>
    </form>
  `,
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);
  email = '';
  parola = '';
  eroare = signal('');

  async submit() {
    try {
      await this.auth.login(this.email, this.parola);
      this.router.navigateByUrl('/');
    } catch (e: any) {
      this.eroare.set(e.message ?? 'Eroare la autentificare');
    }
  }
}
