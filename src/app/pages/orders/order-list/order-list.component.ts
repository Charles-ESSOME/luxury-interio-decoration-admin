import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { firstValueFrom, Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { OrderService, Order, OrderStatus } from '../../../core/services/order.service';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [
    CommonModule, 
    RouterLink, 
    FormsModule,
    MatTabsModule, 
    MatButtonModule, 
    MatIconModule, 
    MatFormFieldModule, 
    MatInputModule,
    TableModule,
    TagModule
  ],
  template: `
    <div class="space-y-6">
      <header class="flex justify-between items-center gap-4 flex-wrap">
        <div>
          <h1 class="text-3xl font-bold text-slate-800">Gestion des Commandes</h1>
          <p class="text-slate-500">Suivez et gérez les ventes de la boutique.</p>
        </div>
      </header>

      <div class="bg-surface rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        
        <mat-tab-group (selectedTabChange)="onTabChange($event)" color="primary">
          <mat-tab label="Toutes"></mat-tab>
          <mat-tab label="En attente"></mat-tab>
          <mat-tab label="Confirmées"></mat-tab>
          <mat-tab label="Expédiées"></mat-tab>
          <mat-tab label="Livrées"></mat-tab>
          <mat-tab label="Annulées"></mat-tab>
        </mat-tab-group>

        <p-table
          [value]="orders"
          [loading]="isLoading"
          [lazy]="true"
          (onLazyLoad)="onLazyLoad($event)"
          [paginator]="true"
          [rows]="pageSize"
          [totalRecords]="totalOrders"
          [rowsPerPageOptions]="[10, 20, 50]"
          [showCurrentPageReport]="true"
          currentPageReportTemplate="{first} à {last} sur {totalRecords} commandes"
          responsiveLayout="scroll"
          styleClass="p-datatable-sm"
        >
          <ng-template pTemplate="header">
            <tr>
              <th style="width: 10%">ID</th>
              <th pSortableColumn="createdAt" style="width: 15%">Date <p-sortIcon field="createdAt"></p-sortIcon></th>
              <th style="width: 25%">Client</th>
              <th pSortableColumn="totalAmount" style="width: 15%">Montant <p-sortIcon field="totalAmount"></p-sortIcon></th>
              <th style="width: 15%">Statut</th>
              <th style="width: 10%">Actions</th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-row>
            <tr class="hover:bg-slate-50 transition-colors cursor-pointer" [routerLink]="['/orders', row._id]">
              <td><span class="font-mono text-xs text-slate-400">#{{row._id.substring(18)}}</span></td>
              <td>{{row.createdAt | date:'short'}}</td>
              <td>
                <div class="flex flex-col">
                  <span class="font-semibold text-slate-800">{{row.shippingAddress?.firstName}} {{row.shippingAddress?.lastName}}</span>
                  <span class="text-xs text-slate-500">{{row.shippingAddress?.phone}}</span>
                </div>
              </td>
              <td><span class="font-bold text-slate-900">{{row.totalAmount?.toLocaleString('fr-FR')}} FCFA</span></td>
              <td>
                <p-tag [value]="translateStatus(row.status)" [severity]="getSeverity(row.status)"></p-tag>
              </td>
              <td (click)="$event.stopPropagation()">
                <button mat-icon-button [routerLink]="['/orders', row._id]" color="primary">
                  <mat-icon>visibility</mat-icon>
                </button>
              </td>
            </tr>
          </ng-template>

          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="6" class="p-12 text-center text-slate-500">
                <mat-icon class="text-4xl mb-2 opacity-20">shopping_bag</mat-icon>
                <p>Aucune commande trouvée.</p>
              </td>
            </tr>
          </ng-template>
        </p-table>

      </div>
    </div>
  `
})
export class OrderListComponent implements OnInit {
  orders: Order[] = [];
  isLoading = false;
  error?: string;
  currentStatus: string = '';

  // Pagination state
  totalOrders = 0;
  pageSize = 10;
  currentPage = 1;

  constructor(
    private orderService: OrderService,
    private cdr: ChangeDetectorRef
  ) { }

  async ngOnInit() { 
    await this.loadOrders(); 
  }

  onLazyLoad(event: any) {
    this.currentPage = Math.floor((event.first ?? 0) / (event.rows ?? this.pageSize)) + 1;
    this.pageSize = event.rows ?? this.pageSize;
    this.loadOrders();
  }

  async loadOrders() {
    this.isLoading = true;
    try {
      const res = await firstValueFrom(this.orderService.getOrders(this.currentStatus, this.currentPage, this.pageSize));
      this.orders = res.data;
      this.totalOrders = res.total;
    } catch {
      this.error = 'Erreur lors du chargement des commandes.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  onTabChange(event: any) {
    const labels = ['', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    this.currentStatus = labels[event.index];
    this.currentPage = 1;
    this.loadOrders();
  }

  getSeverity(status: string): "success" | "info" | "warn" | "danger" | "secondary" | "contrast" | undefined {
    switch (status) {
      case 'delivered': return 'success';
      case 'shipped': return 'info';
      case 'confirmed': return 'info';
      case 'pending': return 'warn';
      case 'cancelled':
      case 'refunded': return 'danger';
      default: return 'secondary';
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
