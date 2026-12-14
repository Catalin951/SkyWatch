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
      <input name="name" placeholder="Nume" [(ngModel)]="name" required />
      <input name="email" type="email" placeholder="Email" [(ngModel)]="email" required />
      <input name="password" type="password" placeholder="Parolă (min. 6 caractere)" [(ngModel)]="password" required />
      @if (error()) { <p class="err">{{ error() }}</p> }
      <button type="submit">Creează cont</button>
      <a routerLink="/login">Ai deja cont? Autentifică-te</a>
    </form>
  `,
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected name = '';
  protected email = '';
  protected password = '';
  protected readonly error = signal('');

  async submit() {
    try {
      await this.auth.register(this.name, this.email, this.password);
      this.router.navigateByUrl('/');
    } catch (e: any) {
      this.error.set(e.message ?? 'Eroare la înregistrare');
    }
  }
}
