import { Routes } from '@angular/router';
import { roomGuard } from './core/guards/room.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'lobby/:id',
    canActivate: [roomGuard],
    loadComponent: () =>
      import('./features/lobby/lobby.component').then((m) => m.LobbyComponent),
  },
  {
    path: 'table/:id',
    canActivate: [roomGuard],
    loadComponent: () =>
      import('./features/table/table.component').then((m) => m.TableComponent),
  },
  {
    path: 'summary/:id',
    canActivate: [roomGuard],
    loadComponent: () =>
      import('./features/summary/summary.component').then((m) => m.SummaryComponent),
  },
  { path: '**', redirectTo: '' },
];
