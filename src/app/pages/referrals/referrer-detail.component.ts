import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { firstValueFrom } from 'rxjs';
import {
  ReferralManagementService, ReferrerDetail,
  REFERRAL_STATUS_LABEL, REFERRAL_STATUS_CLASS, CREDIT_TYPE_LABEL
} from '../../core/services/referral-management.service';

@Component({
  selector: 'app-referrer-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatButtonModule],
  template: `
    <div class="space-y-6">
      <a routerLink="/referrals" class="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-admin-accent">
        <mat-icon class="text-base h-5 w-5">arrow_back</mat-icon> Retour aux parrainages
      </a>
      <div *ngIf="error" class="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100">{{ error }}</div>
      <div *ngIf="isLoading" class="p-12 text-center"><mat-icon class="animate-spin text-4xl text-admin-accent">sync</mat-icon></div>

      <ng-container *ngIf="detail">
        <header class="flex justify-between items-start flex-wrap gap-4">
          <div>
            <h1 class="text-3xl font-bold text-slate-800">{{ detail.user.profile?.firstName }} {{ detail.user.profile?.lastName }}</h1>
            <p class="text-slate-500">{{ detail.user.email }} · {{ detail.user.profile?.phone }}</p>
            <p class="mt-2">
              <span class="font-mono font-bold text-admin-accent bg-admin-accent/10 px-3 py-1 rounded-md">{{ detail.user.referralCode || 'Pas encore de code' }}</span>
              <span class="ml-2 px-3 py-1 rounded-full text-xs font-bold uppercase" [ngClass]="detail.user.referralActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'">
                {{ detail.user.referralActive ? 'Code actif' : 'Code désactivé' }}
              </span>
            </p>
          </div>
          <div class="flex gap-2">
            <button mat-stroked-button (click)="toggleCode()">{{ detail.user.referralActive ? 'Désactiver le code' : 'Réactiver le code' }}</button>
            <button mat-flat-button color="primary" (click)="adjust()">Ajuster l'avoir</button>
          </div>
        </header>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <p class="text-xs uppercase text-slate-400 font-semibold">Solde d'avoir</p>
            <p class="text-2xl font-bold text-slate-800 mt-1">{{ detail.user.creditBalance | number:'1.0-0' }} FCFA</p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <p class="text-xs uppercase text-slate-400 font-semibold">Bonus validés</p>
            <p class="text-2xl font-bold text-green-600 mt-1">{{ detail.totals.validated | number:'1.0-0' }} FCFA</p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <p class="text-xs uppercase text-slate-400 font-semibold">Bonus en attente</p>
            <p class="text-2xl font-bold text-amber-600 mt-1">{{ detail.totals.pending | number:'1.0-0' }} FCFA</p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <p class="text-xs uppercase text-slate-400 font-semibold">Comptes parrainés</p>
            <p class="text-2xl font-bold text-slate-800 mt-1">{{ detail.referredAccounts }}</p>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
          <h2 class="p-5 text-lg font-bold text-slate-800 border-b border-slate-100">Commandes parrainées</h2>
          <table class="w-full text-left" *ngIf="detail.referrals.length">
            <thead class="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
              <tr><th class="px-4 py-3">Date</th><th class="px-4 py-3">Filleul</th><th class="px-4 py-3">Commande</th><th class="px-4 py-3 text-right">Montant</th><th class="px-4 py-3 text-right">Bonus</th><th class="px-4 py-3">Statut</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr *ngFor="let r of detail.referrals">
                <td class="px-4 py-3 text-sm text-slate-500">{{ r.createdAt | date:'dd/MM/yyyy' }}</td>
                <td class="px-4 py-3"><div class="font-medium">{{ r.refereeName }}</div><div class="text-xs text-slate-400">{{ r.refereeEmail }}</div></td>
                <td class="px-4 py-3"><a [routerLink]="['/orders', r.orderId]" class="font-mono text-sm text-admin-accent hover:underline">#{{ r.orderId.slice(-6).toUpperCase() }}</a></td>
                <td class="px-4 py-3 text-right text-sm">{{ r.orderAmount | number:'1.0-0' }} FCFA</td>
                <td class="px-4 py-3 text-right font-bold">{{ r.bonusAmount | number:'1.0-0' }} FCFA</td>
                <td class="px-4 py-3"><span class="px-3 py-1 rounded-full text-xs font-bold uppercase" [ngClass]="statusClass[r.status]">{{ statusLabel[r.status] }}</span></td>
              </tr>
            </tbody>
          </table>
          <p *ngIf="!detail.referrals.length" class="p-8 text-center text-slate-400">Aucune commande parrainée.</p>
        </div>

        <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
          <h2 class="p-5 text-lg font-bold text-slate-800 border-b border-slate-100">Mouvements d'avoir</h2>
          <table class="w-full text-left" *ngIf="detail.transactions.length">
            <thead class="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
              <tr><th class="px-4 py-3">Date</th><th class="px-4 py-3">Mouvement</th><th class="px-4 py-3">Note</th><th class="px-4 py-3 text-right">Montant</th><th class="px-4 py-3 text-right">Solde après</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr *ngFor="let t of detail.transactions">
                <td class="px-4 py-3 text-sm text-slate-500">{{ t.createdAt | date:'dd/MM/yyyy HH:mm' }}</td>
                <td class="px-4 py-3 text-sm">{{ creditLabel[t.type] || t.type }}</td>
                <td class="px-4 py-3 text-sm text-slate-500">{{ t.note }} <span *ngIf="t.actor !== 'system'" class="text-xs text-slate-400">(admin)</span></td>
                <td class="px-4 py-3 text-right font-bold" [class.text-green-600]="t.amount > 0" [class.text-red-600]="t.amount < 0">{{ t.amount > 0 ? '+' : '' }}{{ t.amount | number:'1.0-0' }} FCFA</td>
                <td class="px-4 py-3 text-right text-sm">{{ t.balanceAfter | number:'1.0-0' }} FCFA</td>
              </tr>
            </tbody>
          </table>
          <p *ngIf="!detail.transactions.length" class="p-8 text-center text-slate-400">Aucun mouvement.</p>
        </div>
      </ng-container>
    </div>
  `
})
export class ReferrerDetailComponent implements OnInit {
  detail?: ReferrerDetail;
  isLoading = false;
  error?: string;
  statusLabel = REFERRAL_STATUS_LABEL;
  statusClass = REFERRAL_STATUS_CLASS;
  creditLabel = CREDIT_TYPE_LABEL;

  constructor(private route: ActivatedRoute, private service: ReferralManagementService, private cdr: ChangeDetectorRef) {}

  ngOnInit() { return this.load(); }

  async load() {
    this.isLoading = true;
    this.error = undefined;
    try {
      this.detail = await firstValueFrom(this.service.getReferrer(this.route.snapshot.paramMap.get('id')!));
    } catch { this.error = 'Impossible de charger ce parrain.'; }
    this.isLoading = false;
    this.cdr.detectChanges();
  }

  async toggleCode() {
    if (!this.detail) return;
    try {
      await firstValueFrom(this.service.toggleCode(this.detail.user.id, !this.detail.user.referralActive));
      await this.load();
    } catch { /* toast géré par l'intercepteur */ }
  }

  async adjust() {
    if (!this.detail) return;
    const raw = window.prompt('Montant à ajouter (négatif pour retirer), en FCFA :');
    const amount = Number(raw);
    if (!raw || !Number.isFinite(amount) || amount === 0) return;
    const reason = window.prompt('Motif de l\'ajustement (obligatoire) :');
    if (!reason?.trim()) return;
    try {
      await firstValueFrom(this.service.adjustCredit(this.detail.user.id, amount, reason.trim()));
      await this.load();
    } catch { /* toast géré par l'intercepteur */ }
  }
}
