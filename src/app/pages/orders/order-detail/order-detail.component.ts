import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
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
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  template: `
    <div class="max-w-6xl mx-auto space-y-8 pb-12">
      <!-- Back + Title -->
      <header class="flex items-center justify-between gap-4 flex-wrap">
        <div class="flex items-center gap-4">
          <button mat-icon-button routerLink="/orders" class="!bg-white !border !border-slate-200 !shadow-sm !rounded-xl">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div>
            <h1 class="text-2xl font-bold text-slate-800">Commande <span class="font-mono text-admin-accent">#{{ order?._id?.substring(18) }}</span></h1>
            <p class="text-slate-400 text-sm mt-0.5">Passée le {{ order?.createdAt | date:'fullDate' }} à {{ order?.createdAt | date:'shortTime' }}</p>
          </div>
        </div>
        <span *ngIf="order" class="px-5 py-2 rounded-full text-sm font-bold uppercase tracking-widest shadow-sm"
              [ngClass]="getStatusClass(order.status)">
          {{ translateStatus(order.status) }}
        </span>
      </header>

      <!-- Loading -->
       @if (isLoading) {
        <div  class="flex items-center justify-center p-20">
        <mat-spinner diameter="48"></mat-spinner>
      </div>
       }

      <!-- Error -->
       @if(error) {
         <div class="p-8 bg-red-50 text-red-600 rounded-2xl border border-red-100 text-center">
           <mat-icon class="text-4xl mb-2">error_outline</mat-icon>
           <p>{{ error }}</p>
           <button mat-flat-button color="primary" class="mt-4" routerLink="/orders">Retour à la liste</button>
         </div>
       }
       @if(order?._id){
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">

        <!-- LEFT — Main Content -->
        <div class="lg:col-span-2 space-y-6">

          <!-- ORDER TIMELINE -->
          <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h2 class="text-base font-bold text-slate-700 mb-6 flex items-center gap-2">
              <mat-icon class="text-admin-accent text-sm">timeline</mat-icon>
              Progression de la commande
            </h2>
            <div class="flex items-center gap-0">
              <ng-container *ngFor="let step of getTimeline(); let i = index; let last = last">
                <div class="flex flex-col items-center gap-2 text-center w-full">
                  <div class="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all"
                    [ngClass]="step.done ? 'bg-admin-accent border-admin-accent text-white shadow-md' : step.current ? 'border-admin-accent text-admin-accent bg-white animate-pulse' : 'border-slate-200 text-slate-300 bg-white'">
                    <mat-icon *ngIf="step.done" class="text-sm">check</mat-icon>
                    <mat-icon *ngIf="!step.done" class="text-sm">{{ step.icon }}</mat-icon>
                  </div>
                  <p class="text-xs font-medium" [class.text-slate-800]="step.done || step.current" [class.text-slate-300]="!step.done && !step.current">{{ step.label }}</p>
                </div>
                <div *ngIf="!last" class="h-0.5 w-full flex-1 mb-6" [class.bg-admin-accent]="step.done" [class.bg-slate-100]="!step.done"></div>
              </ng-container>
            </div>
          </div>

          <!-- ITEMS -->
          <div class="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div class="px-6 py-4 border-b border-slate-50 flex justify-between items-center">
              <h2 class="font-bold text-slate-800">Articles commandés</h2>
              <span class="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium">{{ order.items.length }} article(s)</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left">
                <thead class="bg-slate-50 text-slate-400 text-xs uppercase tracking-wider">
                  <tr>
                    <th class="px-6 py-3">Produit</th>
                    <th class="px-6 py-3">Variante</th>
                    <th class="px-6 py-3 text-center">Qté</th>
                    <th class="px-6 py-3 text-right">Prix unitaire</th>
                    <th class="px-6 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-50">
                  <tr *ngFor="let item of order.items" class="hover:bg-slate-50/50 transition-colors">
                    <td class="px-6 py-4">
                      <span class="font-semibold text-slate-800">{{ item.productName }}</span>
                      <span *ngIf="item.personalization" class="block mt-1 text-sm text-admin-accent whitespace-pre-line">Texte à inscrire : {{ item.personalization }}</span>
                    </td>
                    <td class="px-6 py-4 text-slate-400 text-sm">{{ item.variantLabel || '—' }}</td>
                    <td class="px-6 py-4 text-center">
                      <span class="bg-slate-100 text-slate-700 font-bold px-3 py-1 rounded-lg text-sm">{{ item.qty }}</span>
                    </td>
                    <td class="px-6 py-4 text-right text-slate-500 text-sm">{{ item.unitPrice?.toLocaleString('fr-FR') }} FCFA</td>
                    <td class="px-6 py-4 text-right font-bold text-slate-800">{{ (item.unitPrice * item.qty)?.toLocaleString('fr-FR') }} FCFA</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Totals -->
            <div class="p-6 bg-slate-50/70 border-t border-slate-100 flex justify-end">
              <div class="space-y-2 min-w-[240px]">
                <div class="flex justify-between text-sm text-slate-500">
                  <span>Sous-total</span>
                  <span>{{ (order.subtotal ?? (order.totalAmount - (order.shippingFee || 0) + (order.discount || 0) + (order.creditUsed || 0)))?.toLocaleString('fr-FR') }} FCFA</span>
                </div>
                <div class="flex justify-between text-sm text-slate-500" *ngIf="order.shippingFee">
                  <span>Livraison</span>
                  <span class="text-green-600">+ {{ order.shippingFee?.toLocaleString('fr-FR') }} FCFA</span>
                </div>
                <div class="flex justify-between text-sm text-red-500" *ngIf="order.discount">
                  <span>Réduction</span>
                  <span>– {{ order.discount?.toLocaleString('fr-FR') }} FCFA</span>
                </div>
                <div class="flex justify-between text-sm text-amber-600" *ngIf="order.creditUsed">
                  <span>Avoir parrainage utilisé</span>
                  <span>– {{ order.creditUsed?.toLocaleString('fr-FR') }} FCFA</span>
                </div>
                <div class="flex justify-between pt-3 border-t border-slate-200">
                  <span class="font-bold text-slate-800">Total</span>
                  <span class="font-bold text-lg text-slate-900">{{ order.totalAmount?.toLocaleString('fr-FR') }} FCFA</span>
                </div>
              </div>
            </div>
            <div *ngIf="order.referralCode" class="px-6 py-4 border-t border-slate-100 flex items-center gap-3 text-sm text-slate-600 flex-wrap">
              <mat-icon class="text-admin-accent">group_add</mat-icon>
              Commande parrainée avec le code
              <span class="font-mono font-bold text-admin-accent bg-admin-accent/10 px-2 py-0.5 rounded">{{ order.referralCode }}</span>
              <a *ngIf="order.referrerId" [routerLink]="['/referrals/referrers', order.referrerId]" class="text-admin-accent hover:underline">Voir le parrain</a>
            </div>
          </div>

          <!-- SHIPPING & TRACKING -->
          <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-5">
            <h2 class="font-bold text-slate-800 flex items-center gap-2">
              <mat-icon class="text-slate-400 text-sm">local_shipping</mat-icon> Expédition &amp; Suivi
            </h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div class="space-y-3">
                <p class="text-xs uppercase tracking-widest text-slate-400">Numéro de suivi</p>
                <div class="flex gap-2">
                  <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
                    <input matInput [formControl]="trackingControl" placeholder="Ex: FR123456789">
                  </mat-form-field>
                  <button mat-flat-button color="primary" class="h-[56px] px-4" (click)="updateTracking()" [disabled]="isUpdating">
                    <mat-icon>save</mat-icon>
                  </button>
                </div>
                <p *ngIf="order.trackingNumber" class="text-xs text-slate-400 italic">Actuel : {{ order.trackingNumber }}</p>
              </div>

              <div class="space-y-3">
                <p class="text-xs uppercase tracking-widest text-slate-400">Actions</p>
                <div class="grid grid-cols-2 gap-2">
                  <button mat-stroked-button color="primary" (click)="changeStatus('confirmed')" [disabled]="order.status !== 'pending' || isUpdating">
                    <mat-icon>check_circle</mat-icon> Confirmer
                  </button>
                  <button mat-stroked-button (click)="changeStatus('shipped')" [disabled]="order.status !== 'confirmed' || isUpdating">
                    <mat-icon>local_shipping</mat-icon> Expédier
                  </button>
                  <button mat-flat-button color="primary" class="col-span-2" (click)="changeStatus('delivered')" [disabled]="order.status !== 'shipped' || isUpdating">
                    <mat-icon>inventory</mat-icon> Marquer Livré
                  </button>
                  <button mat-button color="warn" class="col-span-2" (click)="changeStatus('cancelled')" [disabled]="order.status === 'delivered' || isUpdating">
                    <mat-icon>cancel</mat-icon> Annuler
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT — Sidebar -->
        <div class="space-y-5">

          <!-- Client -->
          <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 rounded-full bg-gradient-to-br from-admin-accent/20 to-admin-accent/40 flex items-center justify-center text-admin-accent font-bold text-lg shadow-inner">
                {{ (order.shippingAddress?.firstName || order.userId?.email || '?')[0].toUpperCase() }}
              </div>
              <div>
                <h3 class="font-bold text-slate-800">{{ order.shippingAddress?.firstName }} {{ order.shippingAddress?.lastName }}</h3>
                <p class="text-xs text-slate-400">{{ order.userId?.email || 'Commande invitée' }}</p>
              </div>
            </div>
            <mat-divider></mat-divider>
            <div class="space-y-3 text-sm">
              <div>
                <p class="text-xs uppercase tracking-widest text-slate-400 mb-1">Téléphone</p>
                <a [href]="'tel:' + order.shippingAddress?.phone" class="text-slate-700 font-medium hover:text-admin-accent transition-colors">
                  {{ order.shippingAddress?.phone }}
                </a>
              </div>
            </div>
          </div>

          <!-- Shipping Address -->
          <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-3">
            <h3 class="font-bold text-slate-700 flex items-center gap-2">
              <mat-icon class="text-slate-400 text-base">place</mat-icon> Adresse de livraison
            </h3>
            <div class="text-sm text-slate-600 bg-slate-50 rounded-xl p-4 space-y-1">
              <p class="font-semibold text-slate-800">{{ order.shippingAddress?.street }}</p>
              <p>{{ order.shippingAddress?.zip }} {{ order.shippingAddress?.city }}</p>
              <p>{{ order.shippingAddress?.country }}</p>
            </div>
          </div>

          <!-- Payment -->
          <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
            <h3 class="font-bold text-slate-700 flex items-center gap-2">
              <mat-icon class="text-slate-400 text-base">credit_card</mat-icon> Paiement
            </h3>
            <div class="flex items-center justify-between">
              <span class="text-sm text-slate-500 uppercase">{{ translatePaymentMethod(order.paymentMethod) }}</span>
              <span class="px-3 py-1 rounded-full text-xs font-bold"
                [class.bg-green-100]="order.isPaid" [class.text-green-700]="order.isPaid"
                [class.bg-amber-100]="!order.isPaid" [class.text-amber-700]="!order.isPaid">
                {{ order.isPaid ? '✓ Payé' : '⏳ En attente' }}
              </span>
            </div>
            <div *ngIf="order.isPaid && ['cancelled', 'refunded'].includes(order.status)" class="text-sm p-3 bg-red-50 text-red-700 rounded-xl border border-red-100">
              Cette commande est {{ order.status === 'cancelled' ? 'annulée' : 'remboursée' }}, mais un paiement a été reçu. Vérifiez que le client a bien été remboursé.
            </div>
            <div *ngIf="countPayments() > 1" class="text-sm p-3 bg-red-50 text-red-700 rounded-xl border border-red-100">
              Le client a payé {{ countPayments() }} fois cette commande. Remboursez le paiement en trop.
            </div>
            <dl *ngIf="order.saspay || order.saspayAttempts?.length || order.paymentRef" class="text-sm space-y-2">
              <div *ngIf="!order.isPaid && paymentState() as state" class="flex justify-between gap-4">
                <dt class="text-slate-500">État</dt>
                <dd class="text-slate-800 text-right">{{ state }}</dd>
              </div>
              <div *ngIf="paymentNetwork() as network" class="flex justify-between gap-4">
                <dt class="text-slate-500">Moyen utilisé</dt>
                <dd class="text-slate-800 text-right">{{ translateNetwork(network) }}</dd>
              </div>
              <div *ngIf="lastAttempt() as attempt" class="flex justify-between gap-4">
                <dt class="text-slate-500">Numéro</dt>
                <dd class="text-slate-800 text-right">{{ attempt.phone }}</dd>
              </div>
              <div *ngIf="order.paymentRef">
                <dt class="text-slate-500">Référence</dt>
                <dd class="font-mono text-xs text-slate-800 break-all mt-0.5">{{ order.paymentRef === 'CREDIT' ? 'Avoir de parrainage' : order.paymentRef }}</dd>
              </div>
            </dl>
            <div *ngIf="order.notes" class="text-sm p-3 bg-amber-50 text-amber-800 rounded-xl border border-amber-100 italic">
              <strong>Note :</strong> {{ order.notes }}
            </div>
          </div>
        </div>

      </div>
    }
    </div>
  `,
  styles: [`
    :host { display: block; }
    mat-spinner { margin: auto; }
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
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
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
    this.cdr.detectChanges();
    try {
      this.order = await firstValueFrom(this.orderService.getOrderById(id));
      console.log("order details: ", this.order);

      if (this.order?.trackingNumber) {
        this.trackingControl.setValue(this.order.trackingNumber);
      }
    } catch {
      this.error = 'Impossible de récupérer les détails de la commande.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
    console.log(this.isLoading);
    
  }

  getTimeline(): { label: string; icon: string; done: boolean; current: boolean }[] {
    const statuses = ['pending', 'confirmed', 'shipped', 'delivered'];
    const labels = ['En attente', 'Confirmée', 'Expédiée', 'Livrée'];
    const icons = ['hourglass_empty', 'check_circle', 'local_shipping', 'inventory'];
    const idx = statuses.indexOf(this.order?.status);
    return statuses.map((s, i) => ({
      label: labels[i],
      icon: icons[i],
      done: i < idx || (this.order?.status === 'delivered' && i <= idx),
      current: i === idx && this.order?.status !== 'delivered'
    }));
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'pending': return 'bg-amber-100 text-amber-700';
      case 'confirmed': return 'bg-blue-100 text-blue-700';
      case 'shipped': return 'bg-orange-100 text-orange-700';
      case 'delivered': return 'bg-green-100 text-green-700';
      case 'cancelled':
      case 'refunded': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-600';
    }
  }

  translateStatus(status: string): string {
    const map: Record<string, string> = { pending: 'En attente', confirmed: 'Confirmée', shipped: 'Expédiée', delivered: 'Livrée', cancelled: 'Annulée', refunded: 'Remboursée' };
    return map[status] || status;
  }

  translatePaymentMethod(method: string): string {
    const map: Record<string, string> = { saspay: 'SasPay', om_momo: 'Mobile Money', card: 'Carte Bancaire', paypal: 'PayPal', stripe: 'Stripe', on_delivery: 'À la livraison' };
    return map[method] || method;
  }

  /** Demande Mobile Money réussie, sinon la plus récente si elle suit l'ouverture de la page SasPay. */
  lastAttempt(): any {
    const attempts: any[] = this.order?.saspayAttempts ?? [];
    const paid = attempts.find((a) => a.status === 'SUCCESS');
    if (paid || this.order?.isPaid) return paid;
    const last = attempts[attempts.length - 1];
    return last && (!this.order.saspay || last.createdAt >= this.order.saspay.createdAt) ? last : undefined;
  }

  paymentNetwork(): string | undefined {
    return this.lastAttempt()?.network ?? this.order?.saspay?.network;
  }

  /** Dernier état connu d'une commande encore impayée. */
  paymentState(): string | undefined {
    const attempt = this.lastAttempt();
    if (attempt) return ['FAILED', 'CANCELLED'].includes(attempt.status) ? 'Paiement échoué' : 'En attente de validation du client';
    return this.order?.saspay ? this.translateSaspayState(this.order.saspay) : undefined;
  }

  countPayments(): number {
    const direct = (this.order?.saspayAttempts ?? []).filter((a: any) => a.status === 'SUCCESS').length;
    return direct + (this.order?.saspay?.status === 'PAID' ? 1 : 0);
  }

  translateSaspayState(saspay: { status: string; transactionStatus?: string }): string {
    if (saspay.status === 'EXPIRED' || saspay.status === 'CANCELLED') return 'Page de paiement expirée';
    if (saspay.transactionStatus === 'FAILED' || saspay.transactionStatus === 'CANCELLED') return 'Paiement échoué';
    if (saspay.transactionStatus === 'PENDING') return 'En attente de validation du client';
    return 'Page de paiement ouverte';
  }

  translateNetwork(network: string): string {
    const map: Record<string, string> = { mtn_cm: 'MTN MoMo', orange_cm: 'Orange Money', card: 'Carte bancaire' };
    return map[network] || network;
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
      this.cdr.detectChanges();
    }
  }

  async changeStatus(status: string) {
    if (!this.order?._id) return;
    if (!confirm(`Confirmer le changement de statut en "${this.translateStatus(status)}" ?`)) return;
    this.isUpdating = true;
    try {
      await firstValueFrom(this.orderService.updateStatus(this.order._id, status as OrderStatus));
      await this.loadOrder(this.order._id);
    } catch {
      alert('Erreur lors du changement de statut.');
    } finally {
      this.isUpdating = false;
      this.cdr.detectChanges();
    }
  }
}
