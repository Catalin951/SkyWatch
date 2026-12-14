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
      <input name="password" type="password" placeholder="Parolă" [(ngModel)]="password" required />
      @if (error()) { <p class="err">{{ error() }}</p> }
      <button type="submit">Intră în cont</button>
      <a routerLink="/register">Nu ai cont? Înregistrează-te</a>
    </form>
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected email = '';
  protected password = '';
  protected readonly error = signal('');

  async submit() {
    try {
      await this.auth.login(this.email, this.password);
      this.router.navigateByUrl('/');
    } catch (e: any) {
      this.error.set(e.message ?? 'Eroare la autentificare');
    }
  }
}
