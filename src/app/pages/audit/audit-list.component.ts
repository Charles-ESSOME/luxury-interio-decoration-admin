import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import { AUDIT_ACTIONS, AuditEntry, AuditService } from '../../core/services/audit.service';
import { FRENCH_PAGINATOR } from '../../core/utils/french-paginator';
import { AuditTimelineComponent } from './audit-timeline.component';

@Component({
  selector: 'app-audit-list',
  standalone: true,
  providers: [FRENCH_PAGINATOR],
  imports: [FormsModule, MatFormFieldModule, MatPaginatorModule, MatSelectModule, AuditTimelineComponent],
  template: `
    <div class="space-y-6">
      <header>
        <h1 class="text-3xl font-bold text-slate-800">Journal d'activité</h1>
        <p class="text-slate-500">Qui a fait quoi sur les comptes clients et l'équipe.</p>
      </header>

      <div class="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <mat-form-field appearance="outline" class="w-72 max-w-full" subscriptSizing="dynamic">
          <mat-label>Type d'action</mat-label>
          <mat-select [(ngModel)]="action" (selectionChange)="load(1)">
            <mat-option value="">Toutes les actions</mat-option>
            @for (item of actions; track item[0]) { <mat-option [value]="item[0]">{{ item[1].label }}</mat-option> }
          </mat-select>
        </mat-form-field>
      </div>

      @if (error()) { <div role="alert" class="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100">{{ error() }}</div> }

      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        @if (entries().length) {
          <app-audit-timeline [entries]="entries()" [showTarget]="true" />
        } @else if (!loading() && !error()) {
          <p class="p-12 text-center text-slate-500">Aucune action enregistrée.</p>
        }
        <mat-paginator [length]="total()" [pageIndex]="page() - 1" [pageSize]="20" [hidePageSize]="true"
          (page)="onPage($event)" aria-label="Pages du journal"></mat-paginator>
      </div>
    </div>
  `
})
export class AuditListComponent implements OnInit {
  readonly actions = Object.entries(AUDIT_ACTIONS);
  readonly entries = signal<AuditEntry[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(false);
  readonly error = signal('');
  action = '';

  constructor(private audit: AuditService) {}

  ngOnInit() { return this.load(1); }

  onPage(event: PageEvent) { return this.load(event.pageIndex + 1); }

  async load(page: number) {
    this.loading.set(true);
    this.error.set('');
    this.page.set(page);
    try {
      const res = await firstValueFrom(this.audit.list(this.action, page));
      this.entries.set(res.data);
      this.total.set(res.total);
    } catch {
      this.error.set('Impossible de charger le journal.');
    } finally {
      this.loading.set(false);
    }
  }
}
