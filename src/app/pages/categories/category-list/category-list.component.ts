import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { CategoryManagementService, Category } from '../../../core/services/category-management.service';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink, FormsModule,
    ButtonModule, TableModule, TagModule, MessageModule, ProgressSpinnerModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatIconModule, MatButtonModule
  ],
  template: `
    <div class="space-y-6">
      <header class="flex justify-between items-center gap-4 flex-wrap">
        <div>
          <h1 class="text-3xl font-bold text-slate-800">Gestion des Catégories</h1>
          <p class="text-slate-500">Organisez vos produits par types et collections.</p>
        </div>
        <button pButton type="button" label="Nouvelle catégorie" icon="pi pi-plus" [routerLink]="['/categories/new']"></button>
      </header>

      <!-- Filters Bar -->
      <div class="filter-bar">
        <mat-form-field appearance="outline" class="flex-1 min-w-[200px]">
          <mat-label>Rechercher une catégorie...</mat-label>
          <input matInput [(ngModel)]="searchQuery" (ngModelChange)="applyFilters()" placeholder="Nom...">
          <mat-icon matSuffix>search</mat-icon>
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-48">
          <mat-label>État</mat-label>
          <mat-select [(ngModel)]="statusFilter" (selectionChange)="applyFilters()">
            <mat-option value="">Toutes</mat-option>
            <mat-option value="active">Actives</mat-option>
            <mat-option value="inactive">Inactives</mat-option>
          </mat-select>
        </mat-form-field>
        <button mat-stroked-button (click)="resetFilters()" *ngIf="searchQuery || statusFilter">
          <mat-icon>clear</mat-icon> Réinitialiser
        </button>
      </div>

      <p-message *ngIf="error" severity="error">{{ error }}</p-message>

      <div class="table-shell border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div *ngIf="isLoading" class="p-10 grid justify-items-center gap-3">
          <p-progressSpinner strokeWidth="4" ariaLabel="loading"></p-progressSpinner>
          <p class="text-slate-500">Chargement des catégories...</p>
        </div>

        <p-table
          *ngIf="!isLoading"
          [value]="filteredCategories"
          [paginator]="true"
          [rows]="10"
          [rowsPerPageOptions]="[10, 20, 50]"
          [showCurrentPageReport]="true"
          currentPageReportTemplate="{first} à {last} sur {totalRecords}"
          [tableStyle]="{ 'min-width': '62rem' }"
          dataKey="_id"
          responsiveLayout="scroll"
        >
          <ng-template pTemplate="header">
            <tr>
              <th pSortableColumn="name">Nom <p-sortIcon field="name"></p-sortIcon></th>
              <th pSortableColumn="slug">Slug <p-sortIcon field="slug"></p-sortIcon></th>
              <th pSortableColumn="sortOrder">Ordre <p-sortIcon field="sortOrder"></p-sortIcon></th>
              <th pSortableColumn="isActive">État <p-sortIcon field="isActive"></p-sortIcon></th>
              <th style="width: 9rem">Actions</th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-row>
            <tr>
              <td>
                <div class="flex items-center gap-3">
                  <div *ngIf="row.image" class="w-10 h-10 rounded bg-slate-100 bg-cover bg-center" [style.backgroundImage]="'url(' + row.image + ')'"></div>
                  <div *ngIf="!row.image" class="w-10 h-10 rounded bg-slate-100 flex items-center justify-center text-slate-400">
                    <i class="pi pi-image text-xl"></i>
                  </div>
                  <span class="font-semibold text-slate-800">{{ row.name }}</span>
                </div>
              </td>
              <td><span class="font-mono text-xs text-slate-500">{{ row.slug }}</span></td>
              <td>{{ row.sortOrder }}</td>
              <td>
                <p-tag [value]="row.isActive ? 'Active' : 'Inactive'" [severity]="row.isActive ? 'success' : 'warn'"></p-tag>
              </td>
              <td>
                <div class="flex gap-1">
                  <button pButton type="button" icon="pi pi-pencil" [text]="true" [rounded]="true" [routerLink]="['/categories/edit', row._id]"></button>
                  <button pButton type="button" icon="pi pi-trash" [text]="true" [rounded]="true" severity="danger" [disabled]="deletingId === row._id" (click)="deleteCategory(row._id)"></button>
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="5">
                <div class="p-12 text-center text-slate-500">
                  <i class="pi pi-inbox text-3xl mb-2"></i>
                  <p>Aucune catégorie trouvée.</p>
                </div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  styles: [`
    .filter-bar {
      display: flex;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
      background: var(--surface);
    }
  `]
})
export class CategoryListComponent implements OnInit {
  categories: Category[] = [];
  filteredCategories: Category[] = [];
  isLoading = false;
  error?: string;
  deletingId?: string;

  searchQuery = '';
  statusFilter = '';

  constructor(
    private categoryService: CategoryManagementService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadCategories();
  }

  async loadCategories() {
    this.error = undefined;
    this.isLoading = true;
    try {
      const data = await firstValueFrom(this.categoryService.getCategories());
      this.categories = data;
      this.applyFilters();
    } catch {
      this.error = 'Impossible de charger la liste des catégories.';
      this.categories = [];
      this.filteredCategories = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  applyFilters() {
    let result = [...this.categories];
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(c => c.name.toLowerCase().includes(q) || c.slug.includes(q));
    }
    if (this.statusFilter === 'active') result = result.filter(c => c.isActive);
    if (this.statusFilter === 'inactive') result = result.filter(c => !c.isActive);
    this.filteredCategories = result;
  }

  resetFilters() {
    this.searchQuery = '';
    this.statusFilter = '';
    this.applyFilters();
  }

  async deleteCategory(id: string) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette catégorie ?')) return;
    this.deletingId = id;
    try {
      await firstValueFrom(this.categoryService.deleteCategory(id));
      await this.loadCategories();
    } catch {
      this.error = 'Suppression impossible pour le moment.';
    } finally {
      this.deletingId = undefined;
    }
  }
}
