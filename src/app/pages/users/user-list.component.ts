import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { MessageModule } from 'primeng/message';
import { UserManagementService, AdminUser } from '../../core/services/user-management.service';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [
    CommonModule, 
    MatTableModule, 
    MatIconModule, 
    MatButtonModule, 
    MatMenuModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatPaginatorModule,
    FormsModule,
    MessageModule
  ],
  template: `
    <div class="space-y-6">
      <header class="flex justify-between items-center gap-4 flex-wrap">
        <div>
          <h1 class="text-3xl font-bold text-slate-800">Gestion des Utilisateurs</h1>
          <p class="text-slate-500">Gérez les comptes clients et les accès administrateurs.</p>
        </div>
      </header>

      <!-- Search and Filters -->
      <div class="bg-surface p-4 rounded-xl shadow-sm border border-slate-100 flex gap-4 flex-wrap items-center">
        <mat-form-field appearance="outline" class="flex-1 min-w-[300px] search-field">
          <mat-label>Rechercher un utilisateur</mat-label>
          <input matInput [(ngModel)]="searchQuery" (ngModelChange)="onSearchChange($event)" placeholder="Nom, Email ou Téléphone...">
          <mat-icon matPrefix>search</mat-icon>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-48">
          <mat-label>Rôle</mat-label>
          <mat-select [(ngModel)]="roleFilter" (selectionChange)="onFilterChange()">
            <mat-option value="">Tous les rôles</mat-option>
            <mat-option value="admin">Admin</mat-option>
            <mat-option value="client">Client</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-48">
          <mat-label>Statut</mat-label>
          <mat-select [(ngModel)]="statusFilter" (selectionChange)="onFilterChange()">
            <mat-option value="all">Tous les statuts</mat-option>
            <mat-option value="active">Actif</mat-option>
            <mat-option value="inactive">Suspendu</mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      <div class="table-shell border border-slate-100 overflow-hidden">
        <div *ngIf="isLoading" class="p-8 text-center text-slate-500 flex flex-col items-center gap-2">
           <mat-icon class="animate-spin">sync</mat-icon>
           <span>Chargement des utilisateurs...</span>
        </div>
        
        <p-message *ngIf="error" severity="error">{{ error }}</p-message>
        
        <table mat-table [dataSource]="users" class="w-full" *ngIf="!isLoading">
          <ng-container matColumnDef="avatar">
            <th mat-header-cell *matHeaderCellDef></th>
            <td mat-cell *matCellDef="let row">
              <div *ngIf="row.profile?.avatar" class="w-10 h-10 rounded-full bg-cover bg-center my-2" [style.backgroundImage]="'url(' + row.profile.avatar + ')'"></div>
              <div *ngIf="!row.profile?.avatar" class="w-10 h-10 rounded-full bg-admin-accent flex items-center justify-center text-white font-bold text-sm my-2">
                {{ (row.profile?.firstName || row.email)[0].toUpperCase() }}
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="name">
            <th mat-header-cell *matHeaderCellDef>Utilisateur</th>
            <td mat-cell *matCellDef="let row">
              <div class="font-medium text-slate-800">{{ row.profile?.firstName }} {{ row.profile?.lastName }}</div>
              <div class="text-xs text-slate-400">{{ row.email }}</div>
            </td>
          </ng-container>

          <ng-container matColumnDef="role">
            <th mat-header-cell *matHeaderCellDef>Rôle</th>
            <td mat-cell *matCellDef="let row">
              <span class="px-3 py-1 rounded-full text-xs font-bold uppercase"
                [ngClass]="row.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600'">
                {{ row.role }}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Statut</th>
            <td mat-cell *matCellDef="let row">
              <span class="px-3 py-1 rounded-full text-xs font-bold"
                [ngClass]="row.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'">
                {{ row.isActive ? 'Actif' : 'Suspendu' }}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="date">
            <th mat-header-cell *matHeaderCellDef>Inscrit le</th>
            <td mat-cell *matCellDef="let row" class="text-sm text-slate-500">{{ row.createdAt | date:'mediumDate' }}</td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let row">
              <button mat-icon-button [matMenuTriggerFor]="menu" [disabled]="updatingId === row._id">
                <mat-icon>more_vert</mat-icon>
              </button>
              <mat-menu #menu="matMenu">
                <button mat-menu-item (click)="setRole(row._id, 'admin')" *ngIf="row.role !== 'admin'">
                  <mat-icon>admin_panel_settings</mat-icon> <span>Passer admin</span>
                </button>
                <button mat-menu-item (click)="setRole(row._id, 'client')" *ngIf="row.role === 'admin'">
                  <mat-icon>person</mat-icon> <span>Rétrograder client</span>
                </button>
                <button mat-menu-item (click)="toggleActive(row._id)">
                  <mat-icon>{{ row.isActive ? 'block' : 'check_circle' }}</mat-icon>
                  <span>{{ row.isActive ? 'Suspendre' : 'Réactiver' }}</span>
                </button>
              </mat-menu>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>

        <div *ngIf="users.length === 0 && !isLoading" class="p-20 text-center text-slate-400">
          <mat-icon class="text-6xl mb-4">people</mat-icon>
          <p>Aucun utilisateur trouvé.</p>
        </div>

        <mat-paginator
          [length]="totalUsers"
          [pageSize]="pageSize"
          [pageSizeOptions]="[10, 20, 50]"
          (page)="handlePageEvent($event)"
          aria-label="Sélectionnez la page">
        </mat-paginator>
      </div>
    </div>
  `,
  styles: [`
    .search-field ::ng-deep .mat-mdc-text-field-wrapper {
      background-color: var(--surface) !important;
    }
    .table-shell {
      background-color: var(--surface);
      border-radius: 1rem;
    }
  `]
})
export class UserListComponent implements OnInit {
  users: AdminUser[] = [];
  displayedColumns = ['avatar', 'name', 'role', 'status', 'date', 'actions'];
  isLoading = false;
  error?: string;
  updatingId?: string;

  // Search & Filter state
  searchQuery = '';
  roleFilter = '';
  statusFilter = 'all';
  
  // Pagination state
  totalUsers = 0;
  pageSize = 20;
  currentPage = 1;

  private searchSubject = new Subject<string>();

  constructor(
    private userService: UserManagementService,
    private cdr: ChangeDetectorRef
  ) {
    this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe(() => {
      this.currentPage = 1;
      this.loadUsers();
    });
  }

  async ngOnInit() { await this.loadUsers(); }

  onSearchChange(query: string) {
    this.searchSubject.next(query);
  }

  onFilterChange() {
    this.currentPage = 1;
    this.loadUsers();
  }

  handlePageEvent(e: PageEvent) {
    this.pageSize = e.pageSize;
    this.currentPage = e.pageIndex + 1;
    this.loadUsers();
  }

  async loadUsers() {
    this.error = undefined;
    this.isLoading = true;
    
    let isActive: boolean | undefined = undefined;
    if (this.statusFilter === 'active') isActive = true;
    if (this.statusFilter === 'inactive') isActive = false;

    try {
      const res = await firstValueFrom(
        this.userService.getUsers(this.currentPage, this.pageSize, this.searchQuery, this.roleFilter, isActive)
      );
      this.users = res.data;
      this.totalUsers = res.total;
    } catch {
      this.error = 'Impossible de charger les utilisateurs.';
      this.users = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async setRole(id: string, role: string) {
    this.updatingId = id;
    try {
      await firstValueFrom(this.userService.updateRole(id, role));
      await this.loadUsers();
    } catch {
      this.error = 'La mise à jour du rôle a échoué.';
    } finally {
      this.updatingId = undefined;
    }
  }

  async toggleActive(id: string) {
    this.updatingId = id;
    try {
      await firstValueFrom(this.userService.toggleActive(id));
      await this.loadUsers();
    } catch {
      this.error = 'Impossible de mettre à jour le statut utilisateur.';
    } finally {
      this.updatingId = undefined;
    }
  }
}
