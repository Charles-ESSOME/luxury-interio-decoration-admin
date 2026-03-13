import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { CategoryManagementService, Category } from '../../../core/services/category-management.service';

@Component({
  selector: 'app-category-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ButtonModule,
    TableModule,
    TagModule,
    MessageModule,
    ProgressSpinnerModule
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

      <p-message *ngIf="error" severity="error">{{ error }}</p-message>

      <div class="table-shell border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div *ngIf="isLoading" class="p-10 grid justify-items-center gap-3">
          <p-progressSpinner strokeWidth="4" ariaLabel="loading"></p-progressSpinner>
          <p class="text-slate-500">Chargement des catégories...</p>
        </div>

        <p-table
          *ngIf="!isLoading"
          [value]="categories"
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
                <p-tag
                  [value]="row.isActive ? 'Actif' : 'Inactif'"
                  [severity]="row.isActive ? 'success' : 'warn'"
                ></p-tag>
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
  `
})
export class CategoryListComponent implements OnInit {
  categories: Category[] = [];
  isLoading = false;
  error?: string;
  deletingId?: string;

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
    } catch {
      this.error = 'Impossible de charger la liste des catégories.';
      this.categories = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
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
