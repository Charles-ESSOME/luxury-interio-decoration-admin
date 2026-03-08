import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { firstValueFrom } from 'rxjs';
import { OrderService, Order, OrderStatus } from '../../../core/services/order.service';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule
  ],
  template: `
    <div class="max-w-6xl mx-auto space-y-8 pb-12">
      <header class="flex items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <button mat-icon-button routerLink="/orders">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div>
            <h1 class="text-3xl font-bold text-slate-800">Commande #{{ order?._id?.substring(18) }}</h1>
            <p class="text-slate-500">Passée le {{ order?.createdAt | date:'longDate' }} à {{ order?.createdAt | date:'shortTime' }}</p>
          </div>
        </div>
        
        <div class="flex gap-3" *ngIf="order">
          <span class="px-4 py-2 rounded-full text-sm font-bold uppercase tracking-wider"
                [ngClass]="getStatusClass(order.status)">
            {{ order.status }}
          </span>
        </div>
      </header>

      <div *ngIf="isLoading" class="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-100 shadow-sm">
        <mat-icon class="animate-spin text-4xl mb-4">sync</mat-icon>
        <p>Chargement des détails de la commande...</p>
      </div>

      <div *ngIf="error" class="p-8 bg-red-50 text-red-600 rounded-2xl border border-red-100 text-center">
        <mat-icon class="text-4xl mb-2">error_outline</mat-icon>
        <p>{{ error }}</p>
        <button mat-flat-button color="primary" class="mt-4" routerLink="/orders">Retour à la liste</button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8" *ngIf="order && !isLoading">
        <!-- Main Content -->
        <div class="lg:col-span-2 space-y-8">
          
          <!-- Items List -->
          <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div class="p-6 border-b border-slate-100 flex justify-between items-center">
                <h2 class="text-xl font-bold text-slate-800">Articles commandés</h2>
                <span class="text-slate-400 text-sm">{{ order.items.length }} article(s)</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left">
                <thead class="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                  <tr>
                    <th class="px-6 py-4">Produit</th>
                    <th class="px-6 py-4">Variante</th>
                    <th class="px-6 py-4 text-center">Quantité</th>
                    <th class="px-6 py-4 text-right">Prix Unit.</th>
                    <th class="px-6 py-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr *ngFor="let item of order.items">
                    <td class="px-6 py-4">
                      <span class="font-medium text-slate-800">{{ item.productName }}</span>
                    </td>
                    <td class="px-6 py-4 text-slate-500">{{ item.variantLabel || '-' }}</td>
                    <td class="px-6 py-4 text-center">{{ item.qty }}</td>
                    <td class="px-6 py-4 text-right font-mono">{{ item.unitPrice | currency:'EUR' }}</td>
                    <td class="px-6 py-4 text-right font-bold font-mono">{{ (item.unitPrice * item.qty) | currency:'EUR' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="p-6 bg-slate-50 flex flex-col items-end space-y-2">
                <div class="flex justify-between w-full max-w-[200px]">
                    <span class="text-slate-500">Sous-total</span>
                    <span class="font-mono">{{ order.totalAmount - (order.shippingFee || 0) + (order.discount || 0) | currency:'EUR' }}</span>
                </div>
                <div class="flex justify-between w-full max-w-[200px]" *ngIf="order.shippingFee">
                    <span class="text-slate-500">Livraison</span>
                    <span class="font-mono text-green-600">+ {{ order.shippingFee | currency:'EUR' }}</span>
                </div>
                <div class="flex justify-between w-full max-w-[200px]" *ngIf="order.discount">
                    <span class="text-slate-500">Réduction</span>
                    <span class="font-mono text-red-600">- {{ order.discount | currency:'EUR' }}</span>
                </div>
                <div class="flex justify-between w-full max-w-[200px] pt-2 border-t border-slate-200">
                    <span class="font-bold text-slate-800">Total</span>
                    <span class="font-bold text-slate-800 text-xl font-mono">{{ order.totalAmount | currency:'EUR' }}</span>
                </div>
            </div>
          </div>

          <!-- Tracking & Management -->
          <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 space-y-6">
            <h2 class="text-xl font-bold text-slate-800">Expédition & Suivi</h2>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div class="space-y-4">
                    <div class="flex items-center gap-3 text-slate-700">
                        <mat-icon class="text-slate-400">local_shipping</mat-icon>
                        <span class="font-medium">Numéro de suivi</span>
                    </div>
                    <div class="flex gap-2">
                        <mat-form-field appearance="outline" class="w-full">
                            <input matInput [formControl]="trackingControl" placeholder="Ex: FR123456789">
                        </mat-form-field>
                        <button mat-flat-button color="primary" class="h-[56px]" (click)="updateTracking()" [disabled]="isUpdating">
                            <mat-icon *ngIf="!isUpdating">save</mat-icon>
                            <mat-icon *ngIf="isUpdating" class="animate-spin">sync</mat-icon>
                        </button>
                    </div>
                    <p class="text-xs text-slate-400 italic" *ngIf="order.trackingNumber">Dernier enregistré : {{ order.trackingNumber }}</p>
                </div>

                <div class="space-y-4">
                    <div class="flex items-center gap-3 text-slate-700">
                        <mat-icon class="text-slate-400">settings</mat-icon>
                        <span class="font-medium">Actions sur la commande</span>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <button mat-stroked-button color="primary" (click)="changeStatus('confirmed')" [disabled]="order.status !== 'pending' || isUpdating">Confirmer</button>
                        <button mat-stroked-button color="accent" (click)="changeStatus('shipped')" [disabled]="order.status !== 'confirmed' || isUpdating">Expédier</button>
                        <button mat-flat-button color="primary" class="col-span-2" (click)="changeStatus('delivered')" [disabled]="order.status !== 'shipped' || isUpdating">Marquer comme livrée</button>
                        <button mat-button color="warn" class="col-span-2" (click)="changeStatus('cancelled')" [disabled]="order.status === 'delivered' || isUpdating">Annuler la commande</button>
                    </div>
                </div>
            </div>
          </div>
        </div>

        <!-- Sidebar / Sidebar Info -->
        <div class="space-y-8">
          
          <!-- Customer Info -->
          <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 space-y-6">
            <h2 class="text-xl font-bold text-slate-800 flex items-center gap-2">
                <mat-icon class="text-slate-400">person</mat-icon> Client
            </h2>
            <div class="space-y-4">
                <div>
                    <p class="text-xs uppercase tracking-widest text-slate-400 mb-1">Nom Complet</p>
                    <p class="font-semibold text-slate-800 text-lg">{{ order.shippingAddress.firstName }} {{ order.shippingAddress.lastName }}</p>
                </div>
                <div *ngIf="order.userId">
                    <p class="text-xs uppercase tracking-widest text-slate-400 mb-1">Email Client</p>
                    <p class="text-slate-600">{{ order.userId.email }}</p>
                </div>
                <div>
                    <p class="text-xs uppercase tracking-widest text-slate-400 mb-1">Téléphone</p>
                    <p class="text-slate-600">{{ order.shippingAddress.phone }}</p>
                </div>
            </div>
          </div>

          <!-- Shipping Address -->
          <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 space-y-6">
            <h2 class="text-xl font-bold text-slate-800 flex items-center gap-2">
                <mat-icon class="text-slate-400">place</mat-icon> Livraison
            </h2>
            <div class="p-4 bg-slate-50 rounded-xl space-y-2 text-slate-600">
                <p class="font-bold text-slate-800">{{ order.shippingAddress.street }}</p>
                <p>{{ order.shippingAddress.zip }} {{ order.shippingAddress.city }}</p>
                <p>{{ order.shippingAddress.country }}</p>
            </div>
          </div>

          <!-- Payment Info -->
          <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 space-y-4">
            <div class="flex justify-between items-center text-slate-800">
                <span class="font-bold text-lg">Paiement</span>
                <mat-chip-listbox>
                    <mat-chip [color]="order.isPaid ? 'primary' : 'warn'" selected>
                        {{ order.isPaid ? 'Payé' : 'En attente' }}
                    </mat-chip>
                </mat-chip-listbox>
            </div>
            <div class="flex items-center gap-2 text-slate-500">
                <mat-icon class="text-sm h-4 w-4">credit_card</mat-icon>
                <span class="text-sm uppercase">{{ order.paymentMethod }}</span>
            </div>
            <p *ngIf="order.notes" class="text-sm p-3 bg-amber-50 text-amber-800 rounded-lg border border-amber-100 italic">
                <strong>Note :</strong> {{ order.notes }}
            </p>
          </div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    table th { font-weight: 600; }
  `]
})
export class OrderDetailComponent implements OnInit {
  order?: any;
  isLoading = false;
  error?: string;
  isUpdating = false;
  trackingControl = new FormControl('');

  constructor(
    private route: ActivatedRoute,
    private orderService: OrderService,
    private fb: FormBuilder
  ) {
    this.trackingControl = this.fb.control('');
  }

  async ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) await this.loadOrder(id);
  }

  async loadOrder(id: string) {
    this.isLoading = true;
    this.error = undefined;
    try {
      this.order = await firstValueFrom(this.orderService.getOrderById(id));
      if (this.order.trackingNumber) {
          this.trackingControl.setValue(this.order.trackingNumber);
      }
    } catch {
      this.error = 'Impossible de récupérer les détails de la commande.';
    } finally {
      this.isLoading = false;
    }
  }

  getStatusClass(status: string) {
    switch (status) {
      case 'pending': return 'bg-slate-100 text-slate-600';
      case 'confirmed': return 'bg-blue-100 text-blue-700';
      case 'shipped': return 'bg-orange-100 text-orange-700';
      case 'delivered': return 'bg-green-100 text-green-700';
      case 'cancelled':
      case 'refunded': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-600';
    }
  }

  async updateTracking() {
    if (!this.order?._id) return;
    const tracking = this.trackingControl.value;
    if (!tracking) return;

    this.isUpdating = true;
    try {
      await firstValueFrom(this.orderService.addTracking(this.order._id, tracking));
      await this.loadOrder(this.order._id);
    } catch {
      alert('Erreur lors de la mise à jour du suivi.');
    } finally {
      this.isUpdating = false;
    }
  }

  async changeStatus(status: string) {
    if (!this.order?._id) return;
    if (!confirm(`Changer le statut en ${status} ?`)) return;

    this.isUpdating = true;
    try {
      await firstValueFrom(this.orderService.updateStatus(this.order._id, status as any));
      await this.loadOrder(this.order._id);
    } catch {
      alert('Erreur lors du changement de statut.');
    } finally {
      this.isUpdating = false;
    }
  }
}
