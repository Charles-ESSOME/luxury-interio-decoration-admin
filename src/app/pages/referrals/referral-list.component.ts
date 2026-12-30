import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { firstValueFrom } from 'rxjs';
import {
  ReferralManagementService, ReferralLinkList, ReferralRow, ReferralStats, ReferralSettings, ReferralFilters,
  REFERRAL_STATUS_LABEL, REFERRAL_STATUS_CLASS
} from '../../core/services/referral-management.service';

@Component({
  selector: 'app-referral-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterLink, MatIconModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatSlideToggleModule, MatTooltipModule
  ],
  template: `
    <div class="space-y-6">
      <header class="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 class="text-3xl font-bold text-slate-800">Parrainages</h1>
          <p class="text-slate-500">Qui a parrainé qui, sur quelle commande, et combien de bonus est dû.</p>
        </div>
        <div class="flex gap-2">
          <button mat-stroked-button (click)="showSettings = !showSettings" class="rounded-full px-5">
            <mat-icon>tune</mat-icon> Réglages
          </button>
          <button mat-flat-button color="primary" (click)="exportCsv()" [disabled]="isExporting" class="rounded-full px-5">
            <mat-icon>download</mat-icon> Export CSV
          </button>
        </div>
      </header>

      <div *ngIf="error" class="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100">{{ error }}</div>

      <!-- Indicateurs -->
      <div *ngIf="stats" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <p class="text-xs uppercase tracking-wider text-slate-400 font-semibold">CA parrainé du mois</p>
          <p class="text-2xl font-bold text-slate-800 mt-1">{{ stats.monthRevenue | number:'1.0-0' }} FCFA</p>
        </div>
        <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <p class="text-xs uppercase tracking-wider text-slate-400 font-semibold">Commandes parrainées du mois</p>
          <p class="text-2xl font-bold text-slate-800 mt-1">{{ stats.monthOrders }}</p>
        </div>
        <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <p class="text-xs uppercase tracking-wider text-slate-400 font-semibold">Bonus en attente</p>
          <p class="text-2xl font-bold text-amber-600 mt-1">{{ stats.pendingBonus | number:'1.0-0' }} FCFA</p>
          <p class="text-xs text-slate-400">{{ stats.pendingCount }} commande(s) non livrée(s)</p>
        </div>
        <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <p class="text-xs uppercase tracking-wider text-slate-400 font-semibold">Avoirs en circulation</p>
          <p class="text-2xl font-bold text-slate-800 mt-1">{{ stats.creditOutstanding | number:'1.0-0' }} FCFA</p>
          <p class="text-xs text-slate-400">{{ stats.validatedBonus | number:'1.0-0' }} FCFA validés au total</p>
        </div>
      </div>

      <!-- Top parrains -->
      <div *ngIf="stats?.topReferrers?.length" class="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <h2 class="text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">Top 5 des parrains</h2>
        <div class="grid grid-cols-1 md:grid-cols-5 gap-3">
          <a *ngFor="let t of stats!.topReferrers; let i = index" [routerLink]="['/referrals/referrers', t.id]"
             class="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors block">
            <p class="text-xs text-slate-400">#{{ i + 1 }}</p>
            <p class="font-semibold text-slate-800 truncate">{{ t.name }}</p>
            <p class="text-xs text-slate-500">{{ t.orders }} commande(s) · {{ t.bonus | number:'1.0-0' }} FCFA</p>
          </a>
        </div>
      </div>

      <!-- Réglages -->
      <div *ngIf="showSettings && settings" class="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <h2 class="text-lg font-bold text-slate-800">Réglages du programme</h2>
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <mat-slide-toggle [(ngModel)]="settings.enabled">Programme actif</mat-slide-toggle>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Bonus (%, hors livraison)</mat-label>
            <input matInput type="number" min="0" max="100" [(ngModel)]="settings.bonusPercent">
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Mémorisation du lien (jours)</mat-label>
            <input matInput type="number" min="1" max="365" [(ngModel)]="settings.trackingDays">
          </mat-form-field>
          <mat-slide-toggle [(ngModel)]="settings.firstOrderOnly">Première commande du filleul seulement</mat-slide-toggle>
        </div>
        <div class="flex justify-end gap-3 items-center">
          <span *ngIf="settingsSaved" class="text-green-600 text-sm">Réglages enregistrés</span>
          <button mat-flat-button color="primary" (click)="saveSettings()" [disabled]="isSavingSettings">Enregistrer</button>
        </div>
        <p class="text-xs text-slate-400">Les nouveaux réglages ne s'appliquent qu'aux parrainages créés ensuite.</p>
      </div>

      <!-- Clients rattachés -->
      <div *ngIf="links?.total" class="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
        <div class="p-5 border-b border-slate-100">
          <h2 class="text-lg font-bold text-slate-800">Clients parrainés ({{ links!.total }})</h2>
          <p class="text-sm text-slate-500">Rattachés dès l'ouverture du lien avec un compte, même sans commande.</p>
        </div>
        <table class="w-full text-left">
          <thead class="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold">
            <tr><th class="px-4 py-3">Date</th><th class="px-4 py-3">Filleul</th><th class="px-4 py-3">Parrain</th><th class="px-4 py-3">Commande</th></tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr *ngFor="let l of links!.data">
              <td class="px-4 py-3 text-sm text-slate-500">{{ l.date | date:'dd/MM/yyyy' }}</td>
              <td class="px-4 py-3"><div class="font-medium text-slate-800">{{ l.name }}</div><div class="text-xs text-slate-400">{{ l.email }}</div></td>
              <td class="px-4 py-3">
                <a *ngIf="l.referrer" [routerLink]="['/referrals/referrers', l.referrer.id]" class="font-medium text-slate-800 hover:text-admin-accent">{{ l.referrer.name }}</a>
                <div class="text-xs text-slate-400 font-mono">{{ l.referrer?.code }}</div>
              </td>
              <td class="px-4 py-3 text-sm">{{ l.hasOrdered ? 'A commandé' : 'Pas encore' }}</td>
            </tr>
          </tbody>
        </table>
        <div *ngIf="links!.totalPages > 1" class="flex justify-between items-center p-4 border-t border-slate-100 text-sm">
          <button mat-button [disabled]="links!.page <= 1" (click)="loadLinks(links!.page - 1)"><mat-icon>chevron_left</mat-icon> Précédent</button>
          <span class="text-slate-500">Page {{ links!.page }} / {{ links!.totalPages }}</span>
          <button mat-button [disabled]="links!.page >= links!.totalPages" (click)="loadLinks(links!.page + 1)">Suivant <mat-icon iconPositionEnd>chevron_right</mat-icon></button>
        </div>
      </div>

      <!-- Filtres -->
      <div class="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 flex-wrap">
        <mat-form-field appearance="outline" class="w-48" subscriptSizing="dynamic">
          <mat-label>Statut</mat-label>
          <mat-select [(ngModel)]="filters.status" (selectionChange)="reload()">
            <mat-option value="">Tous</mat-option>
            <mat-option value="pending">En attente</mat-option>
            <mat-option value="validated">Validé</mat-option>
            <mat-option value="cancelled">Annulé</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-44" subscriptSizing="dynamic">
          <mat-label>Du</mat-label>
          <input matInput type="date" [(ngModel)]="filters.from" (change)="reload()">
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-44" subscriptSizing="dynamic">
          <mat-label>Au</mat-label>
          <input matInput type="date" [(ngModel)]="filters.to" (change)="reload()">
        </mat-form-field>
        <button mat-stroked-button *ngIf="filters.status || filters.from || filters.to || filters.referrerId" (click)="resetFilters()" class="h-[48px]">
          <mat-icon>clear</mat-icon> Réinitialiser
        </button>
        <span class="ml-auto text-sm text-slate-500">{{ total }} commande(s) parrainée(s)</span>
      </div>

      <!-- Liste -->
      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
        <div *ngIf="isLoading" class="p-12 text-center"><mat-icon class="animate-spin text-4xl text-admin-accent">sync</mat-icon></div>
        <table *ngIf="!isLoading && rows.length" class="w-full text-left">
          <thead class="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold">
            <tr>
              <th class="px-4 py-3">Date</th>
              <th class="px-4 py-3">Parrain</th>
              <th class="px-4 py-3">Filleul</th>
              <th class="px-4 py-3">Commande</th>
              <th class="px-4 py-3 text-right">Montant</th>
              <th class="px-4 py-3 text-right">Bonus</th>
              <th class="px-4 py-3">Statut</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr *ngFor="let r of rows" class="hover:bg-slate-50/60">
              <td class="px-4 py-3 text-sm text-slate-500">{{ r.createdAt | date:'dd/MM/yyyy' }}</td>
              <td class="px-4 py-3">
                <a *ngIf="r.referrerId" [routerLink]="['/referrals/referrers', r.referrerId._id]" class="font-medium text-slate-800 hover:text-admin-accent">
                  {{ r.referrerId.profile?.firstName }} {{ r.referrerId.profile?.lastName }}
                </a>
                <div class="text-xs text-slate-400 font-mono">{{ r.code }}</div>
              </td>
              <td class="px-4 py-3">
                <div class="font-medium text-slate-800">{{ r.refereeName || '—' }}</div>
                <div class="text-xs text-slate-400">{{ r.refereeEmail }}</div>
              </td>
              <td class="px-4 py-3">
                <a [routerLink]="['/orders', r.orderId]" class="font-mono text-sm text-admin-accent hover:underline">#{{ shortId(r.orderId) }}</a>
              </td>
              <td class="px-4 py-3 text-right text-sm">{{ r.orderAmount | number:'1.0-0' }} FCFA</td>
              <td class="px-4 py-3 text-right font-bold text-slate-800">{{ r.bonusAmount | number:'1.0-0' }} FCFA
                <div class="text-[10px] font-normal text-slate-400">{{ r.bonusPercent }} %</div>
              </td>
              <td class="px-4 py-3">
                <span class="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider" [ngClass]="statusClass[r.status]">{{ statusLabel[r.status] }}</span>
              </td>
              <td class="px-4 py-3 text-right whitespace-nowrap">
                <button mat-icon-button (click)="toggleHistory(r._id)" matTooltip="Historique">
                  <mat-icon>history</mat-icon>
                </button>
                <button mat-icon-button color="warn" *ngIf="r.status !== 'cancelled'" (click)="cancel(r)" matTooltip="Annuler ce parrainage">
                  <mat-icon>block</mat-icon>
                </button>
              </td>
            </tr>
            <ng-container *ngFor="let r of rows">
              <tr *ngIf="openHistory === r._id" class="bg-slate-50">
                <td colspan="8" class="px-6 py-3">
                  <p class="text-xs font-semibold text-slate-500 uppercase mb-2">Historique</p>
                  <ul class="text-sm text-slate-600 space-y-1">
                    <li *ngFor="let h of r.history">
                      {{ h.at | date:'dd/MM/yyyy HH:mm' }} — <strong>{{ statusLabel[h.status] }}</strong>
                      <span *ngIf="h.reason"> ({{ h.reason }})</span>
                      <span class="text-slate-400"> · {{ h.actor === 'system' ? 'automatique' : 'administrateur' }}</span>
                    </li>
                  </ul>
                </td>
              </tr>
            </ng-container>
          </tbody>
        </table>
        <div *ngIf="!isLoading && !rows.length" class="p-16 text-center text-slate-400">
          <mat-icon class="text-5xl mb-2">group_add</mat-icon>
          <p class="text-lg font-medium text-slate-600">Aucune commande parrainée pour le moment</p>
          <p class="text-sm mt-1">Elles apparaîtront ici dès qu'un filleul paie une commande.</p>
        </div>
        <div *ngIf="totalPages > 1" class="flex justify-between items-center p-4 border-t border-slate-100 text-sm">
          <button mat-button [disabled]="page <= 1" (click)="goTo(page - 1)"><mat-icon>chevron_left</mat-icon> Précédent</button>
          <span class="text-slate-500">Page {{ page }} / {{ totalPages }}</span>
          <button mat-button [disabled]="page >= totalPages" (click)="goTo(page + 1)">Suivant <mat-icon iconPositionEnd>chevron_right</mat-icon></button>
        </div>
      </div>
    </div>
  `
})
export class ReferralListComponent implements OnInit {
  stats?: ReferralStats;
  settings?: ReferralSettings;
  links?: ReferralLinkList;
  rows: ReferralRow[] = [];
  filters: ReferralFilters = { status: '', from: '', to: '' };
  page = 1;
  total = 0;
  totalPages = 1;
  isLoading = false;
  isExporting = false;
  isSavingSettings = false;
  settingsSaved = false;
  showSettings = false;
  openHistory?: string;
  error?: string;
  statusLabel = REFERRAL_STATUS_LABEL;
  statusClass = REFERRAL_STATUS_CLASS;

  constructor(private service: ReferralManagementService, private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await Promise.all([this.loadStats(), this.loadSettings(), this.loadLinks(), this.load()]);
  }

  shortId(id: string) { return id.slice(-6).toUpperCase(); }

  async loadStats() {
    try { this.stats = await firstValueFrom(this.service.getStats()); } catch { this.error = 'Impossible de charger les indicateurs.'; }
    this.cdr.detectChanges();
  }

  async loadSettings() {
    try { this.settings = await firstValueFrom(this.service.getSettings()); } catch { /* affiché au besoin */ }
    this.cdr.detectChanges();
  }

  async loadLinks(page = 1) {
    try { this.links = await firstValueFrom(this.service.listLinks(page)); } catch { /* toast géré par l'intercepteur */ }
    this.cdr.detectChanges();
  }

  async load() {
    this.isLoading = true;
    this.error = undefined;
    try {
      const res = await firstValueFrom(this.service.list(this.filters, this.page));
      this.rows = res.data;
      this.total = res.total;
      this.totalPages = res.totalPages || 1;
    } catch {
      this.error = 'Impossible de charger les parrainages.';
      this.rows = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  reload() { this.page = 1; return this.load(); }
  goTo(p: number) { this.page = p; return this.load(); }
  resetFilters() { this.filters = { status: '', from: '', to: '' }; return this.reload(); }
  toggleHistory(id: string) { this.openHistory = this.openHistory === id ? undefined : id; }

  async cancel(r: ReferralRow) {
    const reason = window.prompt('Motif de l\'annulation de ce parrainage (obligatoire) :');
    if (!reason?.trim()) return;
    try {
      await firstValueFrom(this.service.cancel(r._id, reason.trim()));
      await Promise.all([this.load(), this.loadStats()]);
    } catch { /* toast géré par l'intercepteur */ }
  }

  async exportCsv() {
    this.isExporting = true;
    try {
      const blob = await firstValueFrom(this.service.exportCsv(this.filters));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `parrainages-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { this.error = 'Export impossible.'; }
    this.isExporting = false;
    this.cdr.detectChanges();
  }

  async saveSettings() {
    if (!this.settings) return;
    this.isSavingSettings = true;
    this.settingsSaved = false;
    try {
      const { enabled, bonusPercent, firstOrderOnly, trackingDays } = this.settings;
      this.settings = await firstValueFrom(this.service.updateSettings({
        enabled, bonusPercent: Number(bonusPercent), firstOrderOnly, trackingDays: Number(trackingDays)
      }));
      this.settingsSaved = true;
    } catch { /* toast géré par l'intercepteur */ }
    this.isSavingSettings = false;
    this.cdr.detectChanges();
  }
}
