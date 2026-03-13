import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormArray } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDividerModule } from '@angular/material/divider';
import { firstValueFrom } from 'rxjs';
import { ProductService } from '../../../core/services/product.service';
import { CategoryManagementService, Category } from '../../../core/services/category-management.service';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatIconModule,
    MatTabsModule,
    MatSlideToggleModule,
    MatDividerModule,
    ProgressSpinnerModule
  ],
  template: `
    <div class="max-w-5xl mx-auto space-y-8 pb-12">
      <header class="flex items-center gap-4">
        <button mat-icon-button routerLink="/products" class="bg-surface border border-slate-100 shadow-sm">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <div>
          <h1 class="text-3xl font-bold text-slate-800 tracking-tight">{{ isEditMode ? 'Modifier le Produit' : 'Nouveau Produit' }}</h1>
          <p class="text-slate-500">Edition avancée : images, variantes et SEO.</p>
        </div>
      </header>

      <div class="table-shell border border-slate-100 shadow-sm overflow-hidden">
        <div *ngIf="isLoading" class="p-20 flex flex-col items-center justify-center gap-4">
          <p-progressSpinner strokeWidth="4"></p-progressSpinner>
          <p class="text-slate-500 font-medium">Récupération des données...</p>
        </div>
        
        <div *ngIf="error" class="p-6 bg-red-50/50 text-red-600 border-b border-red-100 flex items-center gap-3">
          <mat-icon>error_outline</mat-icon>
          <span class="font-medium">{{ error }}</span>
        </div>

        <form [formGroup]="productForm" (ngSubmit)="onSubmit()" *ngIf="!isLoading">
          <mat-tab-group color="primary">
            
            <!-- INFORMATIONS GÉNÉRALES -->
            <mat-tab label="Général">
              <div class="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                <mat-form-field appearance="outline" class="md:col-span-2">
                  <mat-label>Nom du produit</mat-label>
                  <input matInput formControlName="name" placeholder="Ex: Dread Extensions" (blur)="generateSlug()">
                  <mat-error *ngIf="productForm.get('name')?.hasError('required')">Le nom est obligatoire</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline" class="md:col-span-2">
                  <mat-label>Slug (URL)</mat-label>
                  <input matInput formControlName="slug" placeholder="ex-dread-extensions">
                </mat-form-field>

                <mat-form-field appearance="outline" class="md:col-span-2">
                  <mat-label>Description</mat-label>
                  <textarea matInput formControlName="description" rows="6" placeholder="Description détaillée du produit"></textarea>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Catégorie</mat-label>
                  <mat-select formControlName="categoryId">
                    <mat-option *ngFor="let cat of categories" [value]="cat._id">{{ cat.name }}</mat-option>
                  </mat-select>
                </mat-form-field>

                <div class="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                  <span class="font-medium text-slate-700">Produit Vedette ?</span>
                  <mat-slide-toggle formControlName="isFeatured" color="primary"></mat-slide-toggle>
                </div>

                <div class="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                  <span class="font-medium text-slate-700">Actif sur le site ?</span>
                  <mat-slide-toggle formControlName="isActive" color="primary"></mat-slide-toggle>
                </div>
              </div>
            </mat-tab>

            <!-- PRIX ET STOCK (SI PAS DE VARIANTES) -->
            <mat-tab label="Prix & Stock">
              <div class="p-8 space-y-6">
                <div class="bg-blue-50 p-4 rounded-xl text-blue-700 text-sm flex gap-3 items-center">
                  <mat-icon>info</mat-icon>
                  <span>Si vous utilisez des <b>variantes</b>, les prix et stocks seront gérés dans l'onglet correspondant.</span>
                </div>
                
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <mat-form-field appearance="outline">
                    <mat-label>Prix de base (€)</mat-label>
                    <input matInput type="number" formControlName="price" placeholder="0.00">
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>Stock total</mat-label>
                    <input matInput type="number" formControlName="stock" placeholder="0">
                  </mat-form-field>
                </div>
              </div>
            </mat-tab>

            <!-- GESTION DES IMAGES -->
            <mat-tab label="Images">
              <div class="p-8 space-y-6">
                <div formArrayName="images" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div *ngFor="let img of imagesArray.controls; let i=index" [formGroupName]="i" 
                       class="p-4 border border-slate-200 rounded-xl flex flex-col gap-4 bg-surface relative group">
                    
                    <button type="button" mat-icon-button color="warn" class="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity" (click)="removeImage(i)">
                      <mat-icon>delete</mat-icon>
                    </button>

                    <div class="w-full aspect-video rounded-lg bg-white overflow-hidden border border-slate-100 flex items-center justify-center">
                      <img *ngIf="img.get('url')?.value" [src]="img.get('url')?.value" class="w-full h-full object-cover">
                      <mat-icon *ngIf="!img.get('url')?.value" class="text-slate-300 text-4xl">image</mat-icon>
                    </div>

                    <mat-form-field appearance="outline" class="w-full">
                      <mat-label>URL de l'image</mat-label>
                      <input matInput formControlName="url" placeholder="https://...">
                    </mat-form-field>

                    <div class="flex items-center justify-between">
                      <mat-slide-toggle formControlName="isPrimary" (change)="setPrimaryImage(i)">Image Principale</mat-slide-toggle>
                    </div>
                  </div>
                </div>

                <button type="button" mat-stroked-button color="primary" class="w-full py-2" (click)="addImage()">
                  <mat-icon>add</mat-icon> Ajouter une image
                </button>
              </div>
            </mat-tab>

            <!-- GESTION DES VARIANTES -->
            <mat-tab label="Variantes">
              <div class="p-8 space-y-6">
                <div formArrayName="variants" class="space-y-4">
                  <div *ngFor="let variant of variantsArray.controls; let i=index" [formGroupName]="i" 
                       class="p-6 border border-slate-200 rounded-2xl grid grid-cols-1 md:grid-cols-4 gap-4 bg-surface items-start relative group">
                    
                    <button type="button" mat-icon-button color="warn" class="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity" (click)="removeVariant(i)">
                      <mat-icon>delete</mat-icon>
                    </button>

                    <mat-form-field appearance="outline">
                      <mat-label>SKU</mat-label>
                      <input matInput formControlName="sku" placeholder="DREAD-BLOND-L">
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>Prix (€)</mat-label>
                      <input matInput type="number" formControlName="price">
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>Stock</mat-label>
                      <input matInput type="number" formControlName="stock">
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>Attribut (ex: XL, Rouge)</mat-label>
                      <input matInput formControlName="label" placeholder="Taille: L">
                    </mat-form-field>
                  </div>
                </div>

                <button type="button" mat-stroked-button color="primary" class="w-full py-2" (click)="addVariant()">
                  <mat-icon>add</mat-icon> Ajouter une variante
                </button>
              </div>
            </mat-tab>

            <!-- SEO -->
            <mat-tab label="SEO">
              <div class="p-8 space-y-6">
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Titre SEO (Meta Title)</mat-label>
                  <input matInput formControlName="seoTitle" placeholder="Titre affiché dans Google">
                </mat-form-field>

                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Description SEO (Meta Description)</mat-label>
                  <textarea matInput formControlName="seoDescription" rows="4" placeholder="Résumé pour les moteurs de recherche"></textarea>
                </mat-form-field>

                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Tags (séparés par des virgules)</mat-label>
                  <input matInput (blur)="onTagsBlur($event)" placeholder="locks, blond, premium">
                  <mat-hint>Appuyez sur Entrée ou sortez du champ pour valider</mat-hint>
                </mat-form-field>
              </div>
            </mat-tab>

          </mat-tab-group>

          <div class="p-6 bg-surface border-t border-slate-100 flex justify-end gap-4">
            <button mat-stroked-button type="button" routerLink="/products">Annuler</button>
            <button mat-flat-button color="primary" [disabled]="productForm.invalid || isSubmitting" type="submit">
              <mat-icon *ngIf="!isSubmitting">save</mat-icon>
              <mat-icon *ngIf="isSubmitting" class="animate-spin">sync</mat-icon>
              {{ isEditMode ? 'Enregistrer les modifications' : 'Créer le produit' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .table-shell {
      background-color: var(--surface);
      border-radius: 1.5rem;
    }
    ::ng-deep .mat-mdc-tab-body-wrapper {
      background-color: transparent !important;
    }
    ::ng-deep .mat-mdc-tab-group {
      --mat-tab-header-active-label-text-color: var(--admin-accent);
      --mat-tab-header-active-ripple-color: var(--admin-accent);
      --mat-tab-header-inactive-label-text-color: var(--text-muted);
    }
  `]
})
export class ProductFormComponent implements OnInit {
  productForm: FormGroup;
  isEditMode = false;
  productId?: string;
  isSubmitting = false;
  isLoading = false;
  error?: string;
  categories: Category[] = [];

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private categoryService: CategoryManagementService,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.productForm = this.fb.group({
      name: ['', Validators.required],
      slug: ['', Validators.required],
      description: [''],
      price: [0, [Validators.min(0)]],
      stock: [0, [Validators.min(0)]],
      categoryId: ['', Validators.required],
      images: this.fb.array([]),
      variants: this.fb.array([]),
      isFeatured: [false],
      isActive: [true],
      seoTitle: [''],
      seoDescription: [''],
      tags: [[]]
    });
  }

  async ngOnInit() {
    this.isLoading = true;
    await this.loadCategories();
    
    this.productId = this.route.snapshot.params['id'];
    if (this.productId) {
      this.isEditMode = true;
      await this.loadProduct();
    } else {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async loadCategories() {
    try {
      this.categories = await firstValueFrom(this.categoryService.getCategories());
    } catch (err) {
      console.error('Failed to load categories', err);
    }
  }

  async loadProduct() {
    if (!this.productId) return;
    this.error = undefined;
    try {
      const product = await firstValueFrom(this.productService.getProductById(this.productId));
      
      // Clear arrays
      while (this.imagesArray.length) this.imagesArray.removeAt(0);
      while (this.variantsArray.length) this.variantsArray.removeAt(0);

      // Patch base values
      this.productForm.patchValue(product);

      // Reconstruct images
      if (product.images) {
        product.images.forEach(img => {
          this.imagesArray.push(this.fb.group({
            url: [img.url],
            alt: [img.alt || ''],
            isPrimary: [img.isPrimary]
          }));
        });
      }

      // Reconstruct variants
      if (product.variants) {
        product.variants.forEach(v => {
          // Flatten attributes for simplicity in form
          const label = Object.entries(v.attributes).map(([k, val]) => `${k}: ${val}`).join(', ');
          this.variantsArray.push(this.fb.group({
            sku: [v.sku],
            price: [v.price],
            stock: [v.stock],
            label: [label]
          }));
        });
      }
    } catch {
      this.error = 'Impossible de charger ce produit.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  get imagesArray() { return this.productForm.get('images') as FormArray; }
  get variantsArray() { return this.productForm.get('variants') as FormArray; }

  addImage() {
    this.imagesArray.push(this.fb.group({
      url: ['', Validators.required],
      alt: [''],
      isPrimary: [this.imagesArray.length === 0]
    }));
  }

  removeImage(index: number) {
    this.imagesArray.removeAt(index);
    if (this.imagesArray.length > 0 && !this.imagesArray.controls.some(c => c.get('isPrimary')?.value)) {
      this.imagesArray.at(0).get('isPrimary')?.setValue(true);
    }
  }

  setPrimaryImage(index: number) {
    this.imagesArray.controls.forEach((control, i) => {
      control.get('isPrimary')?.setValue(i === index);
    });
  }

  addVariant() {
    this.variantsArray.push(this.fb.group({
      sku: ['', Validators.required],
      price: [0, Validators.required],
      stock: [0, Validators.required],
      label: [''] // Temporary label to hold attributes
    }));
  }

  removeVariant(index: number) {
    this.variantsArray.removeAt(index);
  }

  generateSlug() {
    if (this.isEditMode) return;
    const name = this.productForm.get('name')?.value;
    if (name) {
      const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
      this.productForm.patchValue({ slug });
    }
  }

  onTagsBlur(event: any) {
    const val = event.target.value;
    if (val) {
      const tags = val.split(',').map((t: string) => t.trim()).filter((t: string) => t !== '');
      this.productForm.patchValue({ tags });
    }
  }

  async onSubmit() {
    if (this.productForm.invalid) return;

    this.isSubmitting = true;
    this.error = undefined;
    
    // Prepare data
    const raw = this.productForm.value;
    
    // Convert variants label back to attributes object
    const preparedVariants = raw.variants.map((v: any) => {
      const attr: any = {};
      if (v.label) {
        v.label.split(',').forEach((pair: string) => {
          const [k, val] = pair.split(':').map(s => s.trim());
          if (k && val) attr[k] = val;
        });
      }
      return { sku: v.sku, price: v.price, stock: v.stock, attributes: attr };
    });

    const payload = { ...raw, variants: preparedVariants };

    try {
      if (this.isEditMode && this.productId) {
        await firstValueFrom(this.productService.updateProduct(this.productId, payload));
      } else {
        await firstValueFrom(this.productService.createProduct(payload));
      }
      this.router.navigate(['/products']);
    } catch (err) {
      this.error = 'Une erreur est survenue lors de l\'enregistrement.';
    } finally {
      this.isSubmitting = false;
    }
  }
}
