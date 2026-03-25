import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { CategoryManagementService } from '../../../core/services/category-management.service';

@Component({
  selector: 'app-category-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule
  ],
  template: `
    <div class="max-w-4xl mx-auto space-y-8 py-4">
      <header class="flex items-center gap-4">
        <button mat-icon-button routerLink="/categories">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <div>
          <h1 class="text-3xl font-bold text-slate-800">{{ isEdit ? 'Modifier la Catégorie' : 'Nouvelle Catégorie' }}</h1>
          <p class="text-slate-500">Définissez une catégorie pour organiser vos produits.</p>
        </div>
      </header>

      <div class="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
        <div *ngIf="error" class="mb-4 p-4 bg-red-50 text-red-600 rounded-lg border border-red-100">{{ error }}</div>
        
        <form [formGroup]="categoryForm" (ngSubmit)="saveCategory()" class="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <mat-form-field appearance="outline" class="md:col-span-2">
            <mat-label>Nom de la catégorie</mat-label>
            <input matInput formControlName="name" placeholder="Ex: Dreadlocks Premium" (blur)="generateSlug()">
          </mat-form-field>

          <mat-form-field appearance="outline" class="md:col-span-2">
            <mat-label>Slug (URL)</mat-label>
            <input matInput formControlName="slug" placeholder="ex-dreadlocks-premium">
          </mat-form-field>

          <mat-form-field appearance="outline" class="md:col-span-2">
            <mat-label>Description</mat-label>
            <textarea matInput formControlName="description" rows="3" placeholder="Description de la catégorie"></textarea>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Image de couverture (URL)</mat-label>
            <input matInput formControlName="image" placeholder="https://...">
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Ordre d'affichage</mat-label>
            <input matInput type="number" formControlName="sortOrder">
          </mat-form-field>

          <div class="flex items-center justify-between p-4 bg-slate-50 rounded-xl md:col-span-2">
            <span class="font-medium text-slate-700">Catégorie Active ?</span>
            <mat-slide-toggle formControlName="isActive" color="primary"></mat-slide-toggle>
          </div>

          <div class="md:col-span-2 border-t border-slate-100 pt-6 flex justify-end gap-4">
            <button mat-stroked-button type="button" routerLink="/categories">Annuler</button>
            <button mat-flat-button color="primary" type="submit" [disabled]="categoryForm.invalid || loading">
              <mat-icon *ngIf="!loading">save</mat-icon>
              <mat-icon *ngIf="loading" class="animate-spin">sync</mat-icon>
              {{ isEdit ? 'Enregistrer les modifications' : 'Créer la catégorie' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class CategoryFormComponent implements OnInit {
  categoryForm: FormGroup;
  isEdit = false;
  loading = false;
  error?: string;
  categoryId?: string;

  constructor(
    private fb: FormBuilder,
    private categoryService: CategoryManagementService,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.categoryForm = this.fb.group({
      name: ['', Validators.required],
      slug: ['', Validators.required],
      description: [''],
      image: [''],
      sortOrder: [0],
      isActive: [true]
    });
  }

  async ngOnInit() {
    this.categoryId = this.route.snapshot.paramMap.get('id') || undefined;
    if (this.categoryId) {
      this.isEdit = true;
      await this.loadCategory(this.categoryId);
    }
  }

  async loadCategory(id: string) {
    try {
      const cat = await firstValueFrom(this.categoryService.getCategoryById(id));
      this.categoryForm.patchValue(cat);
      this.cdr.detectChanges();
    } catch {
      this.error = 'Impossible de charger la catégorie.';
      this.cdr.detectChanges();
    }
  }

  generateSlug() {
    if (this.isEdit) return;
    const name = this.categoryForm.get('name')?.value;
    if (name) {
      const slug = name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\\u0300-\\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
      this.categoryForm.patchValue({ slug });
    }
  }

  async saveCategory() {
    if (this.categoryForm.invalid) return;

    this.loading = true;
    this.error = undefined;

    try {
      const data = this.categoryForm.value;
      if (this.isEdit && this.categoryId) {
        await firstValueFrom(this.categoryService.updateCategory(this.categoryId, data));
      } else {
        await firstValueFrom(this.categoryService.createCategory(data));
      }
      this.router.navigate(['/categories']);
    } catch {
      this.error = "Erreur lors de l'enregistrement.";
    } finally {
      this.loading = false;
    }
  }
}
