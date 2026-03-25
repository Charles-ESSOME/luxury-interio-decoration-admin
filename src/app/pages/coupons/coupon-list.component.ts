import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { firstValueFrom } from 'rxjs';
import { CouponManagementService, Coupon } from '../../core/services/coupon-management.service';

@Component({
  selector: 'app-coupon-list',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule, MatTableModule, MatIconModule,
    MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTooltipModule
  ],
  template: `
    <div class="space-y-6">
      <header class="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 class="text-3xl font-bold text-slate-800">Promotions & Coupons</h1>
          <p class="text-slate-500">Gérez les codes de réduction de votre boutique.</p>
        </div>
        <button mat-flat-button color="primary" (click)="showForm = !showForm" class="rounded-full px-6">
          <mat-icon>{{ showForm ? 'close' : 'add' }}</mat-icon>
          {{ showForm ? 'Annuler' : 'Nouveau coupon' }}
        </button>
      </header>

      <!-- Create Form -->
      <div *ngIf="showForm" class="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-6 animate-fade-in">
        <h2 class="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
          <mat-icon class="text-admin-accent">local_activity</mat-icon> Créer un Code Promo
        </h2>
        <form [formGroup]="couponForm" (ngSubmit)="createCoupon()" class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <mat-form-field appearance="outline">
            <mat-label>Code (ex: DREAD20)</mat-label>
            <input matInput formControlName="code" style="text-transform:uppercase">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Type de réduction</mat-label>
            <mat-select formControlName="type">
              <mat-option value="percent">Pourcentage (%)</mat-option>
              <mat-option value="fixed">Montant Fixe (FCFA)</mat-option>
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Valeur</mat-label>
            <input matInput type="number" formControlName="value">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Commande min. (FCFA)</mat-label>
            <input matInput type="number" formControlName="minOrder">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Max. utilisations (0 = infini)</mat-label>
            <input matInput type="number" formControlName="maxUses">
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Date d'expiration (optionnel)</mat-label>
            <input matInput type="date" formControlName="expiresAt">
          </mat-form-field>
          <div class="md:col-span-3 flex justify-end">
            <button mat-flat-button color="primary" type="submit" [disabled]="couponForm.invalid || isCreating" class="px-8">
              <mat-icon *ngIf="isCreating" class="animate-spin">sync</mat-icon>
              {{ isCreating ? 'Création...' : 'Créer le coupon' }}
            </button>
          </div>
        </form>
      </div>

      <!-- Filters Bar -->
      <div class="filter-bar bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4 flex-wrap">
        <mat-form-field appearance="outline" class="flex-1 min-w-[200px]" subscriptSizing="dynamic">
          <mat-label>Rechercher un code...</mat-label>
          <input matInput [(ngModel)]="searchQuery" (ngModelChange)="applyFilters()" placeholder="Ex: WINTER25">
          <mat-icon matSuffix class="text-slate-400">search</mat-icon>
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-48" subscriptSizing="dynamic">
          <mat-label>Type</mat-label>
          <mat-select [(ngModel)]="typeFilter" (selectionChange)="applyFilters()">
            <mat-option value="">Tous les types</mat-option>
            <mat-option value="percent">Pourcentage</mat-option>
            <mat-option value="fixed">Montant fixe</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-48" subscriptSizing="dynamic">
          <mat-label>Statut</mat-label>
          <mat-select [(ngModel)]="statusFilter" (selectionChange)="applyFilters()">
            <mat-option value="">Tous les statuts</mat-option>
            <mat-option value="active">Actifs</mat-option>
            <mat-option value="inactive">Inactifs</mat-option>
          </mat-select>
        </mat-form-field>
        <button mat-stroked-button (click)="resetFilters()" *ngIf="searchQuery || typeFilter || statusFilter" class="h-[48px]">
          <mat-icon>clear</mat-icon> Réinitialiser
        </button>
      </div>

      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div *ngIf="isLoading && coupons.length === 0" class="p-12 pl-[50%]">
           <mat-icon class="animate-spin text-4xl text-admin-accent">sync</mat-icon>
        </div>
        <div *ngIf="error" class="p-4 bg-red-50 text-red-600 border-b border-red-100">{{ error }}</div>
        
        <table mat-table [dataSource]="filteredCoupons" class="w-full" *ngIf="filteredCoupons.length > 0">
          <ng-container matColumnDef="code">
            <th mat-header-cell *matHeaderCellDef class="font-semibold text-slate-500 uppercase text-xs tracking-wider">Code</th>
            <td mat-cell *matCellDef="let row">
              <span class="font-mono font-bold text-admin-accent bg-admin-accent/10 px-3 py-1 rounded-md">{{ row.code }}</span>
            </td>
          </ng-container>
          
          <ng-container matColumnDef="type">
            <th mat-header-cell *matHeaderCellDef class="font-semibold text-slate-500 uppercase text-xs tracking-wider">Réduction</th>
            <td mat-cell *matCellDef="let row" class="font-medium">
              {{ row.value }}{{ row.type === 'percent' ? '%' : ' FCFA' }}
            </td>
          </ng-container>
          
          <ng-container matColumnDef="usage">
            <th mat-header-cell *matHeaderCellDef class="font-semibold text-slate-500 uppercase text-xs tracking-wider">Utilisations</th>
            <td mat-cell *matCellDef="let row" class="text-sm text-slate-600">
              <span class="font-bold text-slate-800">{{ row.usedCount }}</span> / {{ row.maxUses === 0 ? '∞' : row.maxUses }}
            </td>
          </ng-container>
          
          <ng-container matColumnDef="expires">
            <th mat-header-cell *matHeaderCellDef class="font-semibold text-slate-500 uppercase text-xs tracking-wider">Expiration</th>
            <td mat-cell *matCellDef="let row" class="text-sm text-slate-500">
              <span *ngIf="row.expiresAt">{{ row.expiresAt | date:'mediumDate' }}</span>
              <span *ngIf="!row.expiresAt" class="italic opacity-50">Aucune</span>
            </td>
          </ng-container>
          
          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef class="font-semibold text-slate-500 uppercase text-xs tracking-wider">Statut</th>
            <td mat-cell *matCellDef="let row">
              <span class="px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest"
                [ngClass]="row.isActive && (!row.expiresAt || isNotExpired(row.expiresAt)) ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'">
                {{ row.isActive && (!row.expiresAt || isNotExpired(row.expiresAt)) ? 'Actif' : 'Inactif' }}
              </span>
            </td>
          </ng-container>
          
          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef class="font-semibold text-slate-500 uppercase text-xs tracking-wider text-right">Actions</th>
            <td mat-cell *matCellDef="let row" class="text-right">
              <button mat-icon-button (click)="toggleActive(row._id)" [disabled]="updatingId === row._id" [matTooltip]="row.isActive ? 'Désactiver' : 'Activer'">
                <mat-icon [class.text-green-600]="!row.isActive" [class.text-slate-400]="row.isActive">
                  {{ row.isActive ? 'pause_circle' : 'play_circle' }}
                </mat-icon>
              </button>
              <button mat-icon-button color="warn" (click)="deleteCoupon(row._id)" [disabled]="updatingId === row._id" matTooltip="Supprimer">
                <mat-icon>delete_outline</mat-icon>
              </button>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns" class="bg-slate-50/50"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;" class="hover:bg-slate-50/50 transition-colors"></tr>
        </table>
        
        <div *ngIf="filteredCoupons.length === 0 && !isLoading" class="p-20 text-center text-slate-400">
          <div class="w-20 h-20 rounded-full bg-slate-50 mx-auto flex items-center justify-center mb-4">
             <mat-icon class="text-4xl text-slate-300">local_offer</mat-icon>
          </div>
          <p class="text-lg font-medium text-slate-600">Aucun coupon trouvé</p>
          <p class="text-sm mt-1">Modifiez vos filtres ou créez un nouveau coupon.</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .animate-fade-in { animation: fadeIn 0.3s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class CouponListComponent implements OnInit {
  coupons: Coupon[] = [];
  filteredCoupons: Coupon[] = [];
  displayedColumns = ['code', 'type', 'usage', 'expires', 'status', 'actions'];
  
  showForm = false;
  isLoading = false;
  error?: string;
  updatingId?: string;
  isCreating = false;
  
  couponForm: FormGroup;
  
  searchQuery = '';
  typeFilter = '';
  statusFilter = '';

  constructor(
    private couponService: CouponManagementService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    this.couponForm = this.fb.group({
      code: ['', Validators.required],
      type: ['percent', Validators.required],
      value: [10, [Validators.required, Validators.min(1)]],
      minOrder: [0],
      maxUses: [0],
      expiresAt: [null]
    });
  }

  async ngOnInit() { await this.loadCoupons(); }

  async loadCoupons() {
    this.error = undefined;
    this.isLoading = true;
    try {
      const data = await firstValueFrom(this.couponService.getCoupons());
      this.coupons = data;
      this.applyFilters();
    } catch {
      this.error = 'Impossible de charger les coupons.';
      this.coupons = [];
      this.filteredCoupons = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  applyFilters() {
    let result = [...this.coupons];
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(c => c.code.toLowerCase().includes(q));
    }
    if (this.typeFilter) {
      result = result.filter(c => c.type === this.typeFilter);
    }
    if (this.statusFilter) {
      const isAct = this.statusFilter === 'active';
      result = result.filter(c => isAct ? (c.isActive && this.isNotExpired(c.expiresAt)) : (!c.isActive || !this.isNotExpired(c.expiresAt)));
    }
    this.filteredCoupons = result;
  }

  resetFilters() {
    this.searchQuery = '';
    this.typeFilter = '';
    this.statusFilter = '';
    this.applyFilters();
  }

  isNotExpired(date?: string | Date | null): boolean {
    if (!date) return true;
    return new Date(date) > new Date();
  }

  async createCoupon() {
    if (this.couponForm.invalid || this.isCreating) return;
    this.isCreating = true;
    this.error = undefined;
    try {
      const payload = { ...this.couponForm.value };
      if (payload.code) payload.code = payload.code.toUpperCase();
      await firstValueFrom(this.couponService.createCoupon(payload));
      await this.loadCoupons();
      this.couponForm.reset({ type: 'percent', value: 10, minOrder: 0, maxUses: 0 });
      this.showForm = false;
    } catch {
      this.error = 'Création du coupon impossible. Le code existe peut-être déjà.';
    } finally {
      this.isCreating = false;
    }
  }

  async toggleActive(id: string) {
    this.updatingId = id;
    this.error = undefined;
    try {
      await firstValueFrom(this.couponService.toggleActive(id));
      await this.loadCoupons();
    } catch {
      this.error = 'Impossible de modifier ce coupon.';
    } finally {
      this.updatingId = undefined;
    }
  }

  async deleteCoupon(id: string) {
    if (confirm('Êtes-vous sûr de vouloir supprimer définitivement ce coupon ?')) {
      this.updatingId = id;
      this.error = undefined;
      try {
        await firstValueFrom(this.couponService.deleteCoupon(id));
        await this.loadCoupons();
      } catch {
        this.error = 'Suppression impossible pour le moment.';
      } finally {
        this.updatingId = undefined;
      }
    }
  }
}
