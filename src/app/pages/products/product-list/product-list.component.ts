import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { ProductService, Product } from '../../../core/services/product.service';

@Component({
  selector: 'app-product-list',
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
      <header class="products-header">
        <div>
          <h1 class="text-3xl font-bold text-slate-800">Gestion des Produits</h1>
          <p class="text-slate-500">Catalogue, prix, stock et disponibilité en un seul écran.</p>
        </div>

        <button pButton type="button" label="Ajouter un produit" icon="pi pi-plus" [routerLink]="['/products/new']"></button>
      </header>

      <p-message *ngIf="error" severity="error">{{ error }}</p-message>

      <div class="table-shell">
        <div *ngIf="isLoading" class="loading-box">
          <p-progressSpinner strokeWidth="4" ariaLabel="loading"></p-progressSpinner>
          <p>Chargement des produits...</p>
        </div>

        <p-table
          *ngIf="!isLoading"
          [value]="products"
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
              <td class="font-medium">{{ row.price | currency:'EUR' }}</td>
              <td>
                <p-tag
                  [value]="row.stock + ''"
                  [severity]="row.stock < 5 ? 'danger' : 'success'"
                ></p-tag>
              </td>
              <td>{{ row.category?.name || 'Sans catégorie' }}</td>
              <td>
                <div class="actions">
                  <button pButton type="button" icon="pi pi-pencil" [text]="true" [rounded]="true" [routerLink]="['/products/edit', row._id]"></button>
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

  constructor(
    private productService: ProductService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadProducts();
  }

  async loadProducts() {
    this.error = undefined;
    this.isLoading = true;
    try {
      const data = await firstValueFrom(this.productService.getProducts());
      this.products = data;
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
