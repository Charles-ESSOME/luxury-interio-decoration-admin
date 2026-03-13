import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { firstValueFrom } from 'rxjs';
import { BookingService, Booking, BookingStatus } from '../../../core/services/booking.service';

@Component({
  selector: 'app-booking-list',
  standalone: true,
  imports: [CommonModule, MatTableModule, MatIconModule, MatButtonModule, MatMenuModule],
  template: `
    <div class="space-y-6">
      <header>
        <h1 class="text-3xl font-bold text-slate-800">Agenda des Réservations</h1>
        <p class="text-slate-500">Gérez les rendez-vous et le planning du salon.</p>
      </header>

      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div *ngIf="isLoading" class="p-8 text-center text-slate-500">Chargement des réservations...</div>
        <div *ngIf="error" class="p-4 bg-red-50 text-red-600 border-b border-red-100">{{ error }}</div>
        <table mat-table [dataSource]="bookings" class="w-full">
          <ng-container matColumnDef="date">
            <th mat-header-cell *matHeaderCellDef>Date & Heure</th>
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
              <div class="text-xs text-slate-400">{{row.durationMin}} min</div>
            </td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Statut</th>
            <td mat-cell *matCellDef="let row">
              <span class="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
                    [ngClass]="getStatusClass(row.status)">
                {{row.status}}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let row">
               <button mat-icon-button [matMenuTriggerFor]="menu" [disabled]="updatingId === row._id">
                 <mat-icon>more_vert</mat-icon>
               </button>
               <mat-menu #menu="matMenu">
                 <button mat-menu-item (click)="updateStatus(row._id, 'confirmed')" *ngIf="row.status === 'pending'">
                   <mat-icon>check_circle</mat-icon> <span>Confirmer</span>
                 </button>
                 <button mat-menu-item (click)="updateStatus(row._id, 'completed')" *ngIf="row.status === 'confirmed'">
                   <mat-icon>task_alt</mat-icon> <span>Terminé</span>
                 </button>
                 <button mat-menu-item (click)="updateStatus(row._id, 'cancelled')" *ngIf="row.status !== 'completed'">
                   <mat-icon>cancel</mat-icon> <span>Annuler</span>
                 </button>
               </mat-menu>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        <div *ngIf="bookings.length === 0 && !isLoading" class="p-20 text-center text-slate-400">
          <mat-icon class="text-6xl mb-4">calendar_today</mat-icon>
          <p>Aucune réservation prévue pour le moment.</p>
        </div>
      </div>
    </div>
  `
})
export class BookingListComponent implements OnInit {
  bookings: Booking[] = [];
  displayedColumns = ['date', 'client', 'service', 'status', 'actions'];
  isLoading = false;
  error?: string;
  updatingId?: string;

  constructor(
    private bookingService: BookingService,
    private cdr: ChangeDetectorRef
  ) { }

  async ngOnInit() { await this.loadBookings(); }

  async loadBookings() {
    this.error = undefined;
    this.isLoading = true;
    try {
      const data = await firstValueFrom(this.bookingService.getBookings());
      this.bookings = data;
    } catch {
      this.error = 'Impossible de charger les réservations.';
      this.bookings = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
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
      'bg-slate-100 text-slate-600': status === 'pending',
      'bg-blue-100/10 text-blue-600': status === 'confirmed',
      'bg-green-100/10 text-green-600': status === 'completed',
      'bg-red-100/10 text-red-600': status === 'cancelled'
    };
  }
}
