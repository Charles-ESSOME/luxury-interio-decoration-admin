import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { StatsService, DashboardStats } from '../../core/services/stats.service';
import { ReferralManagementService, ReferralStats } from '../../core/services/referral-management.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterLink],
  template: `
    <div class="space-y-8">
      <header class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 class="text-3xl font-bold text-slate-800">{{ greeting }} 👋</h1>
          <p class="text-slate-500">Voici un résumé de l'activité de votre boutique Luxury Interior Decoration.</p>
        </div>
        <div class="flex gap-3">
          <a routerLink="/products/new" class="inline-flex items-center gap-2 px-4 py-2 bg-admin-accent text-white rounded-xl text-sm font-semibold hover:opacity-90 transition-all shadow-sm">
            <mat-icon class="text-[18px] h-5 w-5">add</mat-icon> Nouveau Produit
          </a>
          <a routerLink="/orders" class="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-xl text-sm font-semibold hover:bg-slate-700 transition-all shadow-sm">
            <mat-icon class="text-[18px] h-5 w-5">shopping_bag</mat-icon> Commandes
          </a>
        </div>
      </header>

      <!-- Loading State -->
      <div *ngIf="isLoading" class="flex justify-center py-20">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-admin-accent"></div>
      </div>

      <!-- Stats Grid -->
      <div *ngIf="!isLoading && stats" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div class="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-2xl shadow-lg flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div class="w-12 h-12 rounded-xl bg-white/20 text-white flex items-center justify-center">
            <mat-icon>payments</mat-icon>
          </div>
          <div>
            <p class="text-sm font-medium text-blue-100">CA Total</p>
            <p class="text-2xl font-bold text-white">{{ stats.totalRevenue?.toLocaleString('fr-FR') }} FCFA</p>
          </div>
        </div>

        <div class="bg-gradient-to-br from-orange-400 to-orange-500 p-6 rounded-2xl shadow-lg flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div class="w-12 h-12 rounded-xl bg-white/20 text-white flex items-center justify-center">
            <mat-icon>shopping_bag</mat-icon>
          </div>
          <div>
            <p class="text-sm font-medium text-orange-100">Commandes du mois</p>
            <p class="text-2xl font-bold text-white">{{ stats.monthlyOrders }}</p>
          </div>
        </div>

        <div class="bg-gradient-to-br from-green-500 to-emerald-600 p-6 rounded-2xl shadow-lg flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div class="w-12 h-12 rounded-xl bg-white/20 text-white flex items-center justify-center">
            <mat-icon>event_available</mat-icon>
          </div>
          <div>
            <p class="text-sm font-medium text-green-100">Réservations du mois</p>
            <p class="text-2xl font-bold text-white">{{ stats.monthlyBookings }}</p>
          </div>
        </div>

        <div class="bg-gradient-to-br from-purple-500 to-indigo-600 p-6 rounded-2xl shadow-lg flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div class="w-12 h-12 rounded-xl bg-white/20 text-white flex items-center justify-center">
            <mat-icon>inventory_2</mat-icon>
          </div>
          <div>
            <p class="text-sm font-medium text-purple-100">Produits au catalogue</p>
            <p class="text-2xl font-bold text-white">{{ stats.totalProducts }}</p>
          </div>
        </div>
      </div>

      <!-- Parrainage -->
      <div *ngIf="!isLoading && referralStats" class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div class="flex justify-between items-center mb-4">
          <h2 class="text-xl font-bold text-slate-800 flex items-center gap-2"><mat-icon class="text-admin-accent">group_add</mat-icon> Parrainage</h2>
          <button class="text-admin-accent hover:underline text-sm font-medium" routerLink="/referrals">Voir le détail</button>
        </div>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div><p class="text-xs uppercase text-slate-400 font-semibold">CA parrainé du mois</p>
            <p class="text-xl font-bold text-slate-800">{{ referralStats.monthRevenue?.toLocaleString('fr-FR') }} FCFA</p></div>
          <div><p class="text-xs uppercase text-slate-400 font-semibold">Commandes parrainées</p>
            <p class="text-xl font-bold text-slate-800">{{ referralStats.monthOrders }}</p></div>
          <div><p class="text-xs uppercase text-slate-400 font-semibold">Avoirs en circulation</p>
            <p class="text-xl font-bold text-amber-600">{{ referralStats.creditOutstanding?.toLocaleString('fr-FR') }} FCFA</p></div>
          <div><p class="text-xs uppercase text-slate-400 font-semibold">Top parrains</p>
            <p *ngIf="!referralStats.topReferrers?.length" class="text-sm text-slate-400">Aucun pour l'instant</p>
            <ol class="text-sm text-slate-700 list-decimal list-inside">
              <li *ngFor="let t of referralStats.topReferrers" class="truncate">
                <a [routerLink]="['/referrals/referrers', t.id]" class="hover:text-admin-accent">{{ t.name }}</a> <span class="text-slate-400">({{ t.orders }})</span>
              </li>
            </ol></div>
        </div>
      </div>

      <!-- Erreur -->
      <div *ngIf="error" class="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100">
        {{ error }}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8" *ngIf="!isLoading && stats">
        <!-- Recent Orders -->
        <div class="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div class="p-6 border-b border-slate-100 flex justify-between items-center">
            <h2 class="text-xl font-bold text-slate-800">Commandes Récentes</h2>
            <button class="text-admin-accent hover:underline text-sm font-medium" routerLink="/orders">Voir tout</button>
          </div>
          <div class="p-0">
             <div *ngIf="!stats.recentOrders?.length" class="text-center py-10 text-slate-400">
               <mat-icon class="text-5xl mb-2">inbox</mat-icon>
               <p>Aucune commande récente à afficher.</p>
             </div>
             <div *ngIf="stats.recentOrders?.length" class="overflow-x-auto">
               <table class="w-full text-left">
                  <thead class="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                    <tr>
                      <th class="px-6 py-4">Client</th>
                      <th class="px-6 py-4">Status</th>
                      <th class="px-6 py-4">Montant</th>
                      <th class="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    <tr *ngFor="let order of stats.recentOrders" class="hover:bg-slate-50">
                      <td class="px-6 py-4">
                        <div class="font-medium text-slate-800">{{ order.shippingAddress.firstName }} {{ order.shippingAddress.lastName }}</div>
                        <div class="text-xs text-slate-400">{{ order.createdAt | date:'short' }}</div>
                      </td>
                      <td class="px-6 py-4">
                        <span class="px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter"
                              [ngClass]="getStatusClass(order.status)">
                          {{ translateStatus(order.status) }}
                        </span>
                      </td>
                      <td class="px-6 py-4 font-bold text-slate-800">{{ order.totalAmount?.toLocaleString('fr-FR') }} FCFA</td>
                      <td class="px-6 py-4 text-right">
                        <button mat-icon-button color="primary" [routerLink]="['/orders', order._id]">
                          <mat-icon class="text-sm">visibility</mat-icon>
                        </button>
                      </td>
                    </tr>
                  </tbody>
               </table>
             </div>
          </div>
        </div>

        <!-- Upcoming Sessions -->
        <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div class="p-6 border-b border-slate-100 flex justify-between items-center">
            <h2 class="text-xl font-bold text-slate-800">Prochaines Séances</h2>
            <button class="text-admin-accent hover:underline text-sm font-medium" routerLink="/bookings">Voir tout</button>
          </div>
          <div class="p-0">
            <div *ngIf="!stats.nextBookings?.length" class="text-center py-10 text-slate-400">
               <mat-icon class="text-5xl mb-2">event_busy</mat-icon>
               <p>Aucun rendez-vous à venir.</p>
             </div>
             <div *ngIf="stats.nextBookings?.length" class="divide-y divide-slate-100">
                <div *ngFor="let booking of stats.nextBookings" class="p-4 hover:bg-slate-50 flex items-center gap-4">
                  <div class="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex flex-col items-center justify-center border border-indigo-100">
                    <span class="text-[10px] font-bold uppercase leading-none">{{ booking.date | date:'MMM' }}</span>
                    <span class="text-sm font-bold leading-none">{{ booking.date | date:'dd' }}</span>
                  </div>
                  <div class="flex-1">
                    <p class="font-bold text-slate-800 text-sm truncate">{{ booking.serviceName || 'Prestation' }}</p>
                    <p class="text-xs text-slate-400">{{ booking.startTime }} - {{ booking.clientName || 'Inconnu' }}</p>
                  </div>
                  <mat-icon class="text-slate-300">chevron_right</mat-icon>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
  `]
})
export class DashboardComponent implements OnInit {
  stats?: DashboardStats;
  referralStats?: ReferralStats;
  isLoading = true;
  error?: string;
  greeting = 'Bonjour';

  constructor(
    private statsService: StatsService,
    private referralService: ReferralManagementService,
    private cdr: ChangeDetectorRef
  ) { }

  async ngOnInit() {
    const hour = new Date().getHours();
    if (hour < 12) this.greeting = 'Bonjour';
    else if (hour < 18) this.greeting = 'Bon après-midi';
    else this.greeting = 'Bonsoir';

    // Parrainage : affiché seulement s'il se charge, sans bloquer le reste du tableau de bord.
    firstValueFrom(this.referralService.getStats())
      .then(r => { this.referralStats = r; this.cdr.detectChanges(); })
      .catch(() => undefined);

    this.isLoading = true;
    this.error = undefined;
    try {
      this.stats = await firstValueFrom(this.statsService.getDashboardStats());
    } catch {
      this.error = 'Impossible de charger les statistiques. Veuillez réessayer plus tard.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  getStatusClass(status: string) {
    switch (status) {
      case 'delivered': return 'bg-green-100 text-green-700';
      case 'shipped': return 'bg-orange-100 text-orange-700';
      case 'confirmed': return 'bg-blue-100 text-blue-700';
      case 'pending': return 'bg-slate-100 text-slate-600';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-600';
    }
  }

  translateStatus(status: string): string {
    const map: Record<string, string> = {
      pending: 'En attente',
      confirmed: 'Confirmée',
      shipped: 'Expédiée',
      delivered: 'Livrée',
      cancelled: 'Annulée',
      refunded: 'Remboursée'
    };
    return map[status] || status;
  }
}
