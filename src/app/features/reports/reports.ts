import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { UiEmptyState } from '../../shared/ui/empty-state/empty-state';
import { UiIcon } from '../../shared/ui/icon/icon';

/** Rapports et statistiques (module en préparation : redirige vers les indicateurs existants). */
@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [RouterLink, UiEmptyState, UiIcon],
  templateUrl: './reports.html',
  styleUrl: './reports.css'
})
export class ReportsComponent {}
