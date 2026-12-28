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
import { GALLERY_CATEGORIES, galleryCategoryLabel } from '../../../core/config/occasions';
import { GalleryManagementService, GalleryItem } from '../../../core/services/gallery-management.service';

@Component({
  selector: 'app-gallery-list',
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
          <h1 class="text-3xl font-bold text-slate-800">Gestion de la Galerie</h1>
          <p class="text-slate-500">Gérez les photos d'inspiration et les vidéos des réseaux sociaux.</p>
        </div>
        <button pButton type="button" label="Ajouter un média" icon="pi pi-plus" [routerLink]="['/gallery/new']"></button>
      </header>

      <!-- Filters Bar -->
      <div class="filter-bar">
        <mat-form-field appearance="outline" class="flex-1 min-w-[200px]">
          <mat-label>Rechercher...</mat-label>
          <input matInput [(ngModel)]="searchQuery" (ngModelChange)="applyFilters()" placeholder="Titre du média...">
          <mat-icon matSuffix>search</mat-icon>
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-44">
          <mat-label>Type</mat-label>
          <mat-select [(ngModel)]="typeFilter" (selectionChange)="applyFilters()">
            <mat-option value="">Tous les types</mat-option>
            <mat-option value="image">Image</mat-option>
            <mat-option value="video">Vidéo</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-44">
          <mat-label>Catégorie</mat-label>
          <mat-select [(ngModel)]="categoryFilter" (selectionChange)="applyFilters()">
            <mat-option value="">Toutes</mat-option>
            <mat-option *ngFor="let cat of categories" [value]="cat.value">{{ cat.label }}</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-44">
          <mat-label>État</mat-label>
          <mat-select [(ngModel)]="statusFilter" (selectionChange)="applyFilters()">
            <mat-option value="">Tous</mat-option>
            <mat-option value="active">Actifs</mat-option>
            <mat-option value="inactive">Inactifs</mat-option>
          </mat-select>
        </mat-form-field>
        <button mat-stroked-button (click)="resetFilters()" *ngIf="searchQuery || typeFilter || categoryFilter || statusFilter">
          <mat-icon>clear</mat-icon> Réinitialiser
        </button>
      </div>

      <p-message *ngIf="error" severity="error">{{ error }}</p-message>

      <div class="table-shell border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div *ngIf="isLoading" class="p-10 grid justify-items-center gap-3">
          <p-progressSpinner strokeWidth="4" ariaLabel="loading"></p-progressSpinner>
          <p class="text-slate-500">Chargement de la galerie...</p>
        </div>

        <p-table
          *ngIf="!isLoading"
          [value]="filteredItems"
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
              <th style="width: 10rem">Média</th>
              <th pSortableColumn="title">Titre <p-sortIcon field="title"></p-sortIcon></th>
              <th pSortableColumn="category">Catégorie <p-sortIcon field="category"></p-sortIcon></th>
              <th pSortableColumn="type">Type <p-sortIcon field="type"></p-sortIcon></th>
              <th pSortableColumn="isActive">État <p-sortIcon field="isActive"></p-sortIcon></th>
              <th style="width: 9rem">Actions</th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-row>
            <tr>
              <td>
                <div class="w-20 h-20 rounded-lg bg-slate-100 overflow-hidden border border-slate-200">
                  <ng-container [ngSwitch]="row.type">
                    <img *ngSwitchCase="'image'" [src]="row.url" class="w-full h-full object-cover">
                    <div *ngSwitchDefault class="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-white p-2">
                      <i class="pi pi-video text-xl mb-1"></i>
                      <span class="text-[10px]">Vidéo</span>
                    </div>
                  </ng-container>
                </div>
              </td>
              <td><span class="font-semibold text-slate-800">{{ row.title }}</span></td>
              <td><p-tag [value]="categoryLabel(row.category)" severity="secondary"></p-tag></td>
              <td>
                <span class="flex items-center gap-1 text-sm text-slate-500">
                  <i [class]="row.type === 'image' ? 'pi pi-image' : 'pi pi-video'"></i>
                  {{ row.type }}
                </span>
              </td>
              <td>
                <p-tag [value]="row.isActive ? 'Actif' : 'Inactif'" [severity]="row.isActive ? 'success' : 'warn'"></p-tag>
              </td>
              <td>
                <div class="flex gap-1">
                  <button pButton type="button" icon="pi pi-pencil" [text]="true" [rounded]="true" [routerLink]="['/gallery/edit', row._id]"></button>
                  <button pButton type="button" icon="pi pi-trash" [text]="true" [rounded]="true" severity="danger" [disabled]="deletingId === row._id" (click)="deleteItem(row._id)"></button>
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="6">
                <div class="p-12 text-center text-slate-500">
                  <i class="pi pi-images text-3xl mb-2"></i>
                  <p>Aucun média trouvé dans la galerie.</p>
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
      border: 1px solid #e2e8f0;
      border-radius: 1rem;
      padding: 1rem 1.25rem;
    }
  `]
})
export class GalleryListComponent implements OnInit {
  readonly categories = GALLERY_CATEGORIES;
  readonly categoryLabel = galleryCategoryLabel;
  items: GalleryItem[] = [];
  filteredItems: GalleryItem[] = [];
  isLoading = false;
  error?: string;
  deletingId?: string;

  searchQuery = '';
  typeFilter = '';
  categoryFilter = '';
  statusFilter = '';

  constructor(
    private galleryService: GalleryManagementService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadItems();
  }

  async loadItems() {
    this.error = undefined;
    this.isLoading = true;
    try {
      this.items = await firstValueFrom(this.galleryService.getGalleryItems());
      this.applyFilters();
    } catch {
      this.error = 'Impossible de charger la galerie.';
      this.items = [];
      this.filteredItems = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  applyFilters() {
    let result = [...this.items];
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(i => i.title.toLowerCase().includes(q));
    }
    if (this.typeFilter) result = result.filter(i => i.type === this.typeFilter);
    if (this.categoryFilter) result = result.filter(i => i.category === this.categoryFilter);
    if (this.statusFilter === 'active') result = result.filter(i => i.isActive);
    if (this.statusFilter === 'inactive') result = result.filter(i => !i.isActive);
    this.filteredItems = result;
  }

  resetFilters() {
    this.searchQuery = '';
    this.typeFilter = '';
    this.categoryFilter = '';
    this.statusFilter = '';
    this.applyFilters();
  }

  async deleteItem(id: string) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce média ?')) return;
    this.deletingId = id;
    try {
      await firstValueFrom(this.galleryService.deleteItem(id));
      await this.loadItems();
    } catch {
      this.error = 'Suppression impossible pour le moment.';
    } finally {
      this.deletingId = undefined;
    }
  }
}
