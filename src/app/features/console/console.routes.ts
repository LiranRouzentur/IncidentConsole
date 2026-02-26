import { Routes } from '@angular/router';
import { ConsolePageComponent } from './components/console-page/console-page.component';
import { IncidentDetailComponent } from './components/incident-detail/incident-detail.component';

/** Console feature routes — list page at '' and detail page at ':id'. */
export const CONSOLE_ROUTES: Routes = [
  { path: '', component: ConsolePageComponent },
  { path: ':id', component: IncidentDetailComponent },
];
