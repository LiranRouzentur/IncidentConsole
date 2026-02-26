import { Routes } from '@angular/router';

/** Top-level routes. Lazy-loads the console feature. All unknown paths redirect to /console. */
export const routes: Routes = [
  {
    path: 'console',
    loadChildren: () => import('./features/console/console.routes').then(m => m.CONSOLE_ROUTES),
  },
  { path: '', redirectTo: 'console', pathMatch: 'full' },
  { path: '**', redirectTo: 'console' },
];
