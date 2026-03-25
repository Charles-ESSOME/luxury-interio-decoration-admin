import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Subject, debounceTime, distinctUntilChanged } from 'rxjs';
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
import { BlogManagementService, BlogPost } from '../../../core/services/blog-management.service';

@Component({
  selector: 'app-blog-list',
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
          <h1 class="text-3xl font-bold text-slate-800">Gestion du Blog</h1>
          <p class="text-slate-500">Gérez vos articles, vlogs et conseils d'entretien.</p>
        </div>
        <button pButton type="button" label="Nouvel article" icon="pi pi-plus" [routerLink]="['/blog/new']"></button>
      </header>

      <!-- Filters Bar -->
      <div class="filter-bar">
        <mat-form-field appearance="outline" class="flex-1 min-w-[200px]">
          <mat-label>Rechercher un article...</mat-label>
          <input matInput [(ngModel)]="searchQuery" (ngModelChange)="applyFilters()" placeholder="Titre, auteur...">
          <mat-icon matSuffix>search</mat-icon>
        </mat-form-field>

        <mat-form-field appearance="outline" class="w-48">
          <mat-label>État</mat-label>
          <mat-select [(ngModel)]="statusFilter" (selectionChange)="applyFilters()">
            <mat-option value="">Tous</mat-option>
            <mat-option value="active">Actifs</mat-option>
            <mat-option value="inactive">Inactifs</mat-option>
          </mat-select>
        </mat-form-field>

        <button mat-stroked-button (click)="resetFilters()" *ngIf="searchQuery || statusFilter">
          <mat-icon>clear</mat-icon> Réinitialiser
        </button>
      </div>

      <p-message *ngIf="error" severity="error">{{ error }}</p-message>

      <div class="table-shell">
        <div *ngIf="isLoading" class="loading-box">
          <p-progressSpinner strokeWidth="4" ariaLabel="loading"></p-progressSpinner>
          <p>Chargement des articles...</p>
        </div>

        <p-table
          *ngIf="!isLoading"
          [value]="filteredPosts"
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
              <th pSortableColumn="title">Titre <p-sortIcon field="title"></p-sortIcon></th>
              <th pSortableColumn="author">Auteur <p-sortIcon field="author"></p-sortIcon></th>
              <th pSortableColumn="views">Vues <p-sortIcon field="views"></p-sortIcon></th>
              <th pSortableColumn="isActive">État <p-sortIcon field="isActive"></p-sortIcon></th>
              <th style="width: 9rem">Actions</th>
            </tr>
          </ng-template>

          <ng-template pTemplate="body" let-row>
            <tr>
              <td>
                <div class="font-semibold text-slate-800">{{ row.title }}</div>
                <div class="text-xs text-slate-400 font-mono">{{ row.slug }}</div>
              </td>
              <td>{{ row.author }}</td>
              <td><span class="font-medium">{{ row.views || 0 }}</span></td>
              <td>
                <p-tag
                  [value]="row.isActive ? 'Actif' : 'Inactif'"
                  [severity]="row.isActive ? 'success' : 'warn'"
                ></p-tag>
              </td>
              <td>
                <div class="flex gap-1">
                  <button pButton type="button" icon="pi pi-pencil" [text]="true" [rounded]="true" [routerLink]="['/blog/edit', row?.slug]"></button>
                  <button pButton type="button" icon="pi pi-trash" [text]="true" [rounded]="true" severity="danger" [disabled]="deletingId === row._id" (click)="deletePost(row._id)"></button>
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template pTemplate="emptymessage">
            <tr>
              <td colspan="5">
                <div class="empty-state">
                  <i class="pi pi-inbox"></i>
                  <p>Aucun article trouvé.</p>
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
export class BlogListComponent implements OnInit {
  posts: BlogPost[] = [];
  filteredPosts: BlogPost[] = [];
  isLoading = false;
  error?: string;
  deletingId?: string;

  searchQuery = '';
  statusFilter = '';

  constructor(
    private blogService: BlogManagementService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.loadPosts();
  }

  async loadPosts() {
    this.error = undefined;
    this.isLoading = true;
    try {
      const data = await firstValueFrom(this.blogService.getAllPosts());
      this.posts = data;
      this.applyFilters();
    } catch (err) {
      this.error = 'Impossible de charger la liste des articles.';
      this.posts = [];
      this.filteredPosts = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  applyFilters() {
    let result = [...this.posts];
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(p => p.title.toLowerCase().includes(q) || p.author?.toLowerCase().includes(q));
    }
    if (this.statusFilter === 'active') result = result.filter(p => p.isActive);
    if (this.statusFilter === 'inactive') result = result.filter(p => !p.isActive);
    this.filteredPosts = result;
  }

  resetFilters() {
    this.searchQuery = '';
    this.statusFilter = '';
    this.applyFilters();
  }

  async deletePost(id: string) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet article ?')) return;
    this.deletingId = id;
    try {
      await firstValueFrom(this.blogService.deletePost(id));
      await this.loadPosts();
    } catch {
      this.error = 'Suppression impossible pour le moment.';
    } finally {
      this.deletingId = undefined;
    }
  }
}
