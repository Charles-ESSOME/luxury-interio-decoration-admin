import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { BookingService, Booking, BookingStatus } from '../../../core/services/booking.service';

@Component({
  selector: 'app-booking-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatIconModule, MatButtonModule, MatMenuModule,
    MatFormFieldModule, MatInputModule, MatSelectModule
  ],
  template: `
    <div class="space-y-6">
      <header>
        <h1 class="text-3xl font-bold text-slate-800">Agenda des Réservations</h1>
        <p class="text-slate-500">Gérez les rendez-vous et le planning du salon.</p>
      </header>

      <!-- Stat cards -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="stat-card bg-amber-50 border-amber-200">
          <span class="stat-value text-amber-600">{{ getCountByStatus('pending') }}</span>
          <span class="stat-label">En attente</span>
        </div>
        <div class="stat-card bg-blue-50 border-blue-200">
          <span class="stat-value text-blue-600">{{ getCountByStatus('confirmed') }}</span>
          <span class="stat-label">Confirmées</span>
        </div>
        <div class="stat-card bg-green-50 border-green-200">
          <span class="stat-value text-green-600">{{ getCountByStatus('completed') }}</span>
          <span class="stat-label">Terminées</span>
        </div>
        <div class="stat-card bg-orange-50 border-orange-200">
          <span class="stat-value text-orange-600">{{ getCountByStatus('cancel_requested') }}</span>
          <span class="stat-label">Demandes Annul.</span>
        </div>
        <div class="stat-card bg-red-50 border-red-200">
          <span class="stat-value text-red-600">{{ getCountByStatus('cancelled') }}</span>
          <span class="stat-label">Annulées</span>
        </div>
      </div>

      <!-- Filters Bar -->
      <div class="filter-bar">
        <mat-form-field appearance="outline" class="flex-1 min-w-[200px]">
          <mat-label>Rechercher un client...</mat-label>
          <input matInput [(ngModel)]="searchQuery" (ngModelChange)="applyFilters()" placeholder="Nom du client...">
          <mat-icon matSuffix>search</mat-icon>
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-48">
          <mat-label>Statut</mat-label>
          <mat-select [(ngModel)]="statusFilter" (selectionChange)="applyFilters()">
            <mat-option value="">Tous les statuts</mat-option>
            <mat-option value="pending">En attente</mat-option>
            <mat-option value="confirmed">Confirmées</mat-option>
            <mat-option value="cancel_requested">Demandes Annul.</mat-option>
            <mat-option value="completed">Terminées</mat-option>
            <mat-option value="cancelled">Annulées</mat-option>
          </mat-select>
        </mat-form-field>
        <button mat-stroked-button (click)="resetFilters()" *ngIf="searchQuery || statusFilter">
          <mat-icon>clear</mat-icon> Réinitialiser
        </button>
      </div>

      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div *ngIf="isLoading" class="p-8 text-center text-slate-500">Chargement des réservations...</div>
        <div *ngIf="error" class="p-4 bg-red-50 text-red-600 border-b border-red-100">{{ error }}</div>
        <table mat-table [dataSource]="filteredBookings" class="w-full">
          <ng-container matColumnDef="date">
            <th mat-header-cell *matHeaderCellDef>Date &amp; Heure</th>
            <td mat-cell *matCellDef="let row">
              <div class="font-bold text-slate-800">{{row.slotDate | date:'mediumDate'}}</div>
              <div class="text-xs text-admin-accent font-medium">{{row.slotTime}}</div>
            </td>
          </ng-container>

          <ng-container matColumnDef="client">
            <th mat-header-cell *matHeaderCellDef>Client</th>
            <td mat-cell *matCellDef="let row">
              <div class="font-medium text-slate-800">{{row.clientName}}</div>
              <div class="text-xs text-slate-400">{{row.clientPhone}}</div>
            </td>
          </ng-container>

          <ng-container matColumnDef="service">
            <th mat-header-cell *matHeaderCellDef>Prestation</th>
            <td mat-cell *matCellDef="let row">
              <div class="text-sm font-medium">{{row.serviceId?.name || 'Service supprimé'}}</div>
              <div class="text-xs text-slate-400">{{row.durationMin}} min — <span class="font-semibold text-slate-600">{{row.serviceId?.price?.toLocaleString('fr-FR') || '?'}} FCFA</span></div>
            </td>
          </ng-container>

          <ng-container matColumnDef="payment">
            <th mat-header-cell *matHeaderCellDef>Paiement</th>
            <td mat-cell *matCellDef="let row">
              <div *ngIf="row.paymentStatus" class="space-y-1">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                      [ngClass]="getPaymentStatusClass(row.paymentStatus)">
                  {{translatePaymentStatus(row.paymentStatus)}}
                </span>
                <div *ngIf="row.amountPaid" class="text-sm font-bold text-slate-800">{{row.amountPaid?.toLocaleString('fr-FR')}} FCFA</div>
                <div *ngIf="row.paymentType" class="text-[10px] text-slate-400 font-medium uppercase">{{row.paymentType === 'deposit' ? 'Avance 25%' : 'Total'}}</div>
                <div *ngIf="row.paymentTransactionId" class="text-[10px] text-slate-400 font-mono">Tx: {{row.paymentTransactionId}}</div>
              </div>
              <span *ngIf="!row.paymentStatus" class="text-xs text-slate-300 italic">—</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Statut</th>
            <td mat-cell *matCellDef="let row">
              <div class="flex flex-col gap-1">
                <span class="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block w-fit"
                      [ngClass]="getStatusClass(row.status)">
                  {{translateStatus(row.status)}}
                </span>
                <div *ngIf="row.status === 'cancel_requested' && row.cancelReason" 
                     class="text-[10px] bg-orange-50 text-orange-800 p-1.5 rounded border border-orange-100 italic max-w-[150px]">
                  "{{row.cancelReason}}"
                </div>
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let row">
               <button mat-icon-button [matMenuTriggerFor]="menu" [disabled]="updatingId === row._id">
                 <mat-icon>more_vert</mat-icon>
               </button>
                <mat-menu #menu="matMenu">
                  <!-- Actions Spéciales pour Demandes d'Annulation -->
                  <ng-container *ngIf="row.status === 'cancel_requested'">
                    <button mat-menu-item (click)="updateStatus(row._id, 'cancelled')" class="text-red-600">
                      <mat-icon class="text-red-600">check_circle</mat-icon> <span>Valider l'annulation</span>
                    </button>
                    <button mat-menu-item (click)="updateStatus(row._id, 'confirmed')">
                      <mat-icon>undo</mat-icon> <span>Refuser (Garder RDV)</span>
                    </button>
                  </ng-container>

                  <!-- Actions Classiques -->
                  <ng-container *ngIf="row.status !== 'cancel_requested'">
                    <button mat-menu-item (click)="updateStatus(row._id, 'confirmed')" *ngIf="row.status === 'pending'">
                      <mat-icon>check_circle</mat-icon> <span>Confirmer</span>
                    </button>
                    <button mat-menu-item (click)="updateStatus(row._id, 'completed')" *ngIf="row.status === 'confirmed'">
                      <mat-icon>task_alt</mat-icon> <span>Terminer</span>
                    </button>
                    <button mat-menu-item (click)="updateStatus(row._id, 'cancelled')" *ngIf="row.status !== 'completed' && row.status !== 'cancelled'">
                      <mat-icon>cancel</mat-icon> <span>Annuler</span>
                    </button>
                  </ng-container>
                </mat-menu>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        <div *ngIf="filteredBookings.length === 0 && !isLoading" class="p-20 text-center text-slate-400">
          <mat-icon class="text-6xl mb-4">calendar_today</mat-icon>
          <p>Aucune réservation trouvée pour ces critères.</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .filter-bar {
      display: flex;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 1rem;
      padding: 1rem 1.25rem;
    }
    .stat-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 1rem;
      border-radius: 1rem;
      border: 1px solid;
      gap: 0.25rem;
    }
    .stat-value {
      font-size: 2rem;
      font-weight: 800;
      line-height: 1;
    }
    .stat-label {
      font-size: 0.75rem;
      color: #64748b;
      font-weight: 500;
    }
  `]
})
export class BookingListComponent implements OnInit {
  bookings: Booking[] = [];
  filteredBookings: Booking[] = [];
  displayedColumns = ['date', 'client', 'service', 'payment', 'status', 'actions'];
  isLoading = false;
  error?: string;
  updatingId?: string;

  searchQuery = '';
  statusFilter = '';

  constructor(
    private bookingService: BookingService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() { await this.loadBookings(); }

  async loadBookings() {
    this.error = undefined;
    this.isLoading = true;
    try {
      const data = await firstValueFrom(this.bookingService.getBookings());
      this.bookings = data;
      this.applyFilters();
    } catch {
      this.error = 'Impossible de charger les réservations.';
      this.bookings = [];
      this.filteredBookings = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  applyFilters() {
    let result = [...this.bookings];
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(b => b.clientName.toLowerCase().includes(q) || b.clientPhone?.includes(q));
    }
    if (this.statusFilter) result = result.filter(b => b.status === this.statusFilter);
    this.filteredBookings = result;
  }

  resetFilters() {
    this.searchQuery = '';
    this.statusFilter = '';
    this.applyFilters();
  }

  getCountByStatus(status: string): number {
    return this.bookings.filter(b => b.status === status as any).length;
  }

  async updateStatus(id: string, status: string) {
    this.updatingId = id;
    try {
      await firstValueFrom(this.bookingService.updateStatus(id, status as BookingStatus));
      await this.loadBookings();
    } catch {
      this.error = 'Échec de mise à jour du statut.';
    } finally {
      this.updatingId = undefined;
    }
  }

  getStatusClass(status: string): Record<string, boolean> {
    return {
      'bg-amber-100 text-amber-700': status === 'pending',
      'bg-blue-100 text-blue-700': status === 'confirmed',
      'bg-green-100 text-green-700': status === 'completed',
      'bg-red-100 text-red-700': status === 'cancelled',
      'bg-orange-100 text-orange-700 border border-orange-200': status === 'cancel_requested'
    };
  }

  translateStatus(status: string): string {
    const map: Record<string, string> = {
      pending: 'En attente',
      confirmed: 'Confirmée',
      completed: 'Terminée',
      cancelled: 'Annulée',
      cancel_requested: 'Demande d\'Annul.'
    };
    return map[status] || status;
  }

  getPaymentStatusClass(status: string): Record<string, boolean> {
    return {
      'bg-green-100 text-green-700': status === 'paid',
      'bg-amber-100 text-amber-700': status === 'pending',
      'bg-red-100 text-red-700': status === 'failed'
    };
  }

  translatePaymentStatus(status: string): string {
    const map: Record<string, string> = {
      pending: '⏳ En attente',
      paid: '✅ Payé',
      failed: '❌ Échoué'
    };
    return map[status] || status;
  }
}
