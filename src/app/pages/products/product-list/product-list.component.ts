import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { TableModule, TableLazyLoadEvent } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { ProductService, Product } from '../../../core/services/product.service';
import { CategoryManagementService, Category } from '../../../core/services/category-management.service';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    ButtonModule,
    TableModule,
    TagModule,
    MessageModule,
    ProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatSelectModule
  ],
  template: `
    <div class="space-y-6">
      <header class="products-header">
        <div>
          <h1 class="text-3xl font-bold text-slate-800">Gestion des Produits</h1>
          <p class="text-slate-500">Catalogue, prix, stock et disponibilité en un seul écran.</p>
        </div>

        <button pButton type="button" label="Ajouter un produit" icon="pi pi-plus" [routerLink]="['/products/new']"></button>
      </header>

      <div class="flex flex-col sm:flex-row gap-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
        <mat-form-field appearance="outline" class="flex-1" subscriptSizing="dynamic">
          <mat-label>Rechercher un produit</mat-label>
          <input matInput [(ngModel)]="searchQuery" (ngModelChange)="onSearchChange($event)" placeholder="Ex: Shampoing...">
          <mat-icon matPrefix class="text-slate-400 mr-2">search</mat-icon>
        </mat-form-field>

        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full sm:w-48">
          <mat-label>Catégorie</mat-label>
          <mat-select [(ngModel)]="selectedCategory" (selectionChange)="onFilterChange()">
            <mat-option value="">Toutes les catégories</mat-option>
            <mat-option *ngFor="let cat of categories" [value]="cat._id">{{ cat.name }}</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full sm:w-48">
          <mat-label>État</mat-label>
          <mat-select [(ngModel)]="selectedStatus" (selectionChange)="onFilterChange()">
            <mat-option value="all">Tous les états</mat-option>
            <mat-option value="active">Actif en ligne</mat-option>
            <mat-option value="inactive">Masqué / Inactif</mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      <p-message *ngIf="error" severity="error">{{ error }}</p-message>

      <div class="table-shell">
        <p-table 
          [value]="products"
          [lazy]="true"
          (onLazyLoad)="onLazyLoad($event)"
          [loading]="isLoading"
          [paginator]="true"
          [totalRecords]="totalProducts"
          [rows]="20"
          [rowsPerPageOptions]="[10, 20, 50]"
          [showCurrentPageReport]="true"
          currentPageReportTemplate="{first} à {last} sur {totalRecords}"
          [tableStyle]="{ 'min-width': '62rem' }"
          dataKey="_id"
          responsiveLayout="scroll"
        >
          <ng-template pTemplate="header">
            <tr>
              <th pSortableColumn="name">Produit <p-sortIcon field="name"></p-sortIcon></th>
              <th pSortableColumn="price">Prix <p-sortIcon field="price"></p-sortIcon></th>
              <th pSortableColumn="stock">Stock <p-sortIcon field="stock"></p-sortIcon></th>
              <th>Catégorie</th>
              <th style="width: 9rem">Actions</th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-row>
            <tr>
              <td>
                <div class="product-name">{{ row.name }}</div>
              </td>
              <td class="font-medium">{{ row.price?.toLocaleString('fr-FR') }} FCFA</td>
              <td>
                <p-tag
                  [value]="row.stock + ''"
                  [severity]="row.stock < 1 ? 'danger' : (row.stock < 5 ? 'warn' : 'success')"
                ></p-tag>
              </td>
              <td>{{ row?.categoryId?.name || 'Sans catégorie' }}
                <div *ngIf="!row.isActive" class="text-xs text-red-500 font-bold mt-1">INACTIF</div>
              </td>
              <td>
                <div class="actions">
                  <button pButton type="button" icon="pi pi-pencil" [text]="true" [rounded]="true" [routerLink]="['/products/edit', row.slug]"></button>
                  <button pButton type="button" icon="pi pi-trash" [text]="true" [rounded]="true" severity="danger" [disabled]="deletingId === row._id" (click)="deleteProduct(row._id)"></button>
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="5">
                <div class="empty-state">
                  <i class="pi pi-inbox"></i>
                  <p>Aucun produit disponible.</p>
                </div>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>
  `,
  styles: [`
    .products-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .search-field {
      min-width: 260px;
    }
    .table-shell {
      border: 1px solid var(--border-default);
      border-radius: 1rem;
      overflow: hidden;
      background: var(--surface);
    }
    .loading-box {
      padding: 2.5rem;
      display: grid;
      justify-items: center;
      gap: 0.75rem;
      color: var(--text-muted);
    }
    .product-name {
      font-weight: 600;
      color: var(--text-primary);
    }
    .actions {
      display: flex;
      gap: 0.25rem;
    }
    .empty-state {
      padding: 3rem 1rem;
      text-align: center;
      color: var(--text-muted);
    }
    .empty-state i {
      font-size: 2rem;
      margin-bottom: 0.5rem;
      display: inline-block;
    }
  `]
})
export class ProductListComponent implements OnInit {
  products: Product[] = [];
  isLoading = false;
  error?: string;
  deletingId?: string;

  // Pagination state
  totalProducts = 0;
  pageSize = 20;
  currentPage = 1;

  searchQuery = '';
  selectedCategory = '';
  selectedStatus = 'all';
  categories: Category[] = [];

  private searchSubject = new Subject<string>();

  constructor(
    private productService: ProductService,
    private categoryService: CategoryManagementService,
    private cdr: ChangeDetectorRef
  ) {
    this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged()
    ).subscribe(() => {
      this.currentPage = 1;
      this.loadProducts();
    });
  }

  async ngOnInit() {
    await this.loadCategories();
    await this.loadProducts();
    // loadProducts est appelé automatiquement par le composant PrimeNG p-table (onLazyLoad) lors du montage
  }

  async loadCategories() {
    try {
      this.categories = await firstValueFrom(this.categoryService.getCategories());
    } catch (e) {
      console.error('Erreur chargement categories', e);
    }
  }

  onFilterChange() {
    this.currentPage = 1;
    this.loadProducts();
  }

  onSearchChange(query: string) {
    this.searchSubject.next(query);
  }

  onLazyLoad(event: TableLazyLoadEvent) {
    this.currentPage = Math.floor((event.first ?? 0) / (event.rows ?? this.pageSize)) + 1;
    this.pageSize = event.rows ?? this.pageSize;
    this.loadProducts();
  }

  async loadProducts() {
    this.error = undefined;
    this.isLoading = true;
    try {
      const res = await firstValueFrom(this.productService.getProducts(
        this.currentPage,
        this.pageSize,
        this.searchQuery,
        this.selectedCategory,
        this.selectedStatus
      ));
      this.products = res.data;
      this.totalProducts = res.total;
    } catch {
      this.error = 'Impossible de charger la liste des produits.';
      this.products = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async deleteProduct(id: string) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) return;

    this.deletingId = id;
    try {
      await firstValueFrom(this.productService.deleteProduct(id));
      await this.loadProducts();
    } catch {
      this.error = 'Suppression impossible pour le moment.';
    } finally {
      this.deletingId = undefined;
    }
  }
}
