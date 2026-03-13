import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { MessageModule } from 'primeng/message';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { BlogManagementService, BlogPost } from '../../../core/services/blog-management.service';

@Component({
  selector: 'app-blog-list',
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
      <header class="blog-header">
        <div>
          <h1 class="text-3xl font-bold text-slate-800">Gestion du Blog</h1>
          <p class="text-slate-500">Gérez vos articles, vlogs et conseils d'entretien.</p>
        </div>

        <button pButton type="button" label="Nouvel article" icon="pi pi-plus" [routerLink]="['/blog/new']"></button>
      </header>

      <p-message *ngIf="error" severity="error">{{ error }}</p-message>

      <div class="table-shell">
        <div *ngIf="isLoading" class="loading-box">
          <p-progressSpinner strokeWidth="4" ariaLabel="loading"></p-progressSpinner>
          <p>Chargement des articles...</p>
        </div>

        <p-table
          *ngIf="!isLoading"
          [value]="posts"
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
                <div class="post-title">{{ row.title }}</div>
                <div class="text-xs text-slate-400 font-mono">{{ row.slug }}</div>
              </td>
              <td>{{ row.author }}</td>
              <td>
                <span class="font-medium">{{ row.views || 0 }}</span>
              </td>
              <td>
                <p-tag
                  [value]="row.isActive ? 'Actif' : 'Inactif'"
                  [severity]="row.isActive ? 'success' : 'warn'"
                ></p-tag>
              </td>
              <td>
                <div class="actions">
                  <button pButton type="button" icon="pi pi-pencil" [text]="true" [rounded]="true" [routerLink]="['/blog/edit', row._id]"></button>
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
    .blog-header {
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
    .post-title {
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
export class BlogListComponent implements OnInit {
  posts: BlogPost[] = [];
  isLoading = false;
  error?: string;
  deletingId?: string;

  constructor(
    private blogService: BlogManagementService,
    private cdr: ChangeDetectorRef
  ) { }

  async ngOnInit() {
    await this.loadPosts();
  }

  async loadPosts() {
    this.error = undefined;
    this.isLoading = true;
    try {
      const data = await firstValueFrom(this.blogService.getAllPosts());
      this.posts = data;
    } catch (err) {
      console.error(err);
      this.error = 'Impossible de charger la liste des articles.';
      this.posts = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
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
