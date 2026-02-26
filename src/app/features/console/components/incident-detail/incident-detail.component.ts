import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe, TitleCasePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable } from 'rxjs';
import { distinctUntilChanged, map } from 'rxjs/operators';
import { DetailViewModel } from '../../models/console-view-model';
import { DetailFacadeService } from '../../services/detail-facade.service';
import { SeverityClassPipe } from '../../pipes/severity.pipe';

/**
 * Smart container for the /console/:id detail page.
 * Extracts the route param ID and delegates to DetailFacadeService.
 * Provides DetailFacadeService at this component level.
 */
@Component({
  selector: 'app-incident-detail',
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    TitleCasePipe,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    SeverityClassPipe,
  ],
  providers: [DetailFacadeService],
  templateUrl: './incident-detail.component.html',
  styleUrl: './incident-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IncidentDetailComponent implements OnInit {
  /** View model stream bound in the template via `vm$ | async`. */
  vm$!: Observable<DetailViewModel>;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly facade: DetailFacadeService,
  ) {}

  /** Extracts the incident ID from the route and wires up the view model stream. */
  ngOnInit(): void {
    const id$ = this.route.paramMap.pipe(
      map(params => params.get('id')!),
      distinctUntilChanged(),
    );
    this.vm$ = this.facade.getIncidentVm(id$);
  }
}
