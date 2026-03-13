import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { StatsService, DashboardStats } from '../../core/services/stats.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterLink],
  template: `
    <div class="space-y-8">
      <header class="flex justify-between items-center">
        <div>
          <h1 class="text-3xl font-bold text-slate-800">Tableau de Bord</h1>
          <p class="text-slate-500">Bienvenue dans votre interface de gestion Dread Locks by CM2.</p>
        </div>
        <div *ngIf="stats" class="text-xs text-slate-400 italic">
          Mis à jour le {{ stats.lastUpdated | date:'short' }}
        </div>
      </header>

      <!-- Loading State -->
      <div *ngIf="isLoading" class="flex justify-center py-20">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-admin-accent"></div>
      </div>

      <!-- Stats Grid -->
      <div *ngIf="!isLoading && stats" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div class="w-12 h-12 rounded-xl bg-blue-100/10 text-blue-600 flex items-center justify-center">
            <mat-icon>payments</mat-icon>
          </div>
          <div>
            <p class="text-sm font-medium text-slate-500">CA Total</p>
            <p class="text-2xl font-bold text-slate-800">{{ stats.totalRevenue | currency:'EUR':'symbol' }}</p>
          </div>
        </div>

        <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div class="w-12 h-12 rounded-xl bg-orange-100/10 text-orange-600 flex items-center justify-center">
            <mat-icon>shopping_bag</mat-icon>
          </div>
          <div>
            <p class="text-sm font-medium text-slate-500">Commandes du mois</p>
            <p class="text-2xl font-bold text-slate-800">{{ stats.monthlyOrders }}</p>
          </div>
        </div>

        <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div class="w-12 h-12 rounded-xl bg-green-100/10 text-green-600 flex items-center justify-center">
            <mat-icon>event_available</mat-icon>
          </div>
          <div>
            <p class="text-sm font-medium text-slate-500">Réservations du mois</p>
            <p class="text-2xl font-bold text-slate-800">{{ stats.monthlyBookings }}</p>
          </div>
        </div>

        <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4 transition-transform hover:scale-[1.02]">
          <div class="w-12 h-12 rounded-xl bg-purple-100/10 text-purple-600 flex items-center justify-center">
            <mat-icon>inventory_2</mat-icon>
          </div>
          <div>
            <p class="text-sm font-medium text-slate-500">Produits au catalogue</p>
            <p class="text-2xl font-bold text-slate-800">{{ stats.totalProducts }}</p>
          </div>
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
                          {{ order.status }}
                        </span>
                      </td>
                      <td class="px-6 py-4 font-bold text-slate-900">{{ order.totalAmount | currency:'EUR' }}</td>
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
  isLoading = true;
  error?: string;

  constructor(
    private statsService: StatsService,
    private cdr: ChangeDetectorRef
  ) { }

  async ngOnInit() {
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
}
