import { Routes } from '@angular/router';
import { AdminPage } from './admin/admin-page';
import { adminGuard } from './auth/admin.guard';
import { authGuard } from './auth/auth.guard';
import { Login } from './auth/login/login';
import { Register } from './auth/register/register';
import { FavoritesPage } from './favorites/favorites-page';
import { MapComponent } from './map/map';

export const routes: Routes = [
  { path: '', component: MapComponent },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'favorites', component: FavoritesPage, canActivate: [authGuard] },
  { path: 'admin', component: AdminPage, canActivate: [adminGuard] },
  { path: '**', redirectTo: '' },
];
