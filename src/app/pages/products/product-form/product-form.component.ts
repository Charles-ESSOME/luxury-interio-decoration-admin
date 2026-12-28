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
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MessageService } from 'primeng/api';
import { firstValueFrom } from 'rxjs';
import { ProductService, Product } from '../../../core/services/product.service';
import { CategoryManagementService, Category } from '../../../core/services/category-management.service';
import { OCCASIONS } from '../../../core/config/occasions';
import { UploadService } from '../../../core/services/upload.service';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, RouterLink,
    MatFormFieldModule, MatInputModule, MatButtonModule, MatSelectModule,
    MatIconModule, MatTabsModule, MatSlideToggleModule, MatDividerModule, MatTooltipModule
  ],
  template: `
    <div class="max-w-5xl mx-auto space-y-6 pb-20">
      
      <!-- HEADER -->
      <header class="flex items-center justify-between gap-4 sticky top-0 z-10 py-4" [class.border-slate-200]="true" [class.shadow-sm]="true" style="background-color: var(--app-bg);">
        <div class="flex items-center gap-4">
          <button mat-icon-button routerLink="/products" class="!bg-white !border !border-slate-200 !shadow-sm !rounded-xl text-slate-600 hover:text-admin-accent transition-colors">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div>
            <h1 class="text-3xl font-bold text-slate-800 tracking-tight">{{ isEditMode ? 'Modifier le Produit' : 'Nouveau Produit' }}</h1>
            <p class="text-sm text-slate-500 font-medium">Edition des images, variantes, SEO et stock.</p>
          </div>
        </div>
        <div class="flex items-center gap-3" *ngIf="!isLoading">
          <button mat-stroked-button color="warn" *ngIf="isEditMode" (click)="deleteProduct()" [disabled]="isSubmitting" class="!rounded-xl">
            <mat-icon>delete</mat-icon> Supprimer
          </button>
          <button mat-flat-button color="primary" [disabled]="productForm.invalid || isSubmitting" (click)="onSubmit()" class="!px-8 !rounded-xl !h-[48px] shadow-md shadow-admin-accent/20">
            <mat-icon *ngIf="!isSubmitting">save</mat-icon>
            <mat-icon *ngIf="isSubmitting" class="animate-spin">sync</mat-icon>
            Enregistrer
          </button>
        </div>
      </header>

      <div *ngIf="isLoading" class="flex flex-col items-center justify-center p-20 gap-4 bg-white rounded-3xl border border-slate-100 shadow-sm">
        <mat-icon class="animate-spin text-4xl text-admin-accent">sync</mat-icon>
        <p class="text-slate-500 font-medium">Récupération des données du produit...</p>
      </div>

      <form [formGroup]="productForm" *ngIf="!isLoading" class="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <mat-tab-group color="primary" class="premium-tabs" animationDuration="0ms">
          
          <!-- TAB: GÉNÉRAL -->
          <mat-tab>
            <ng-template mat-tab-label><mat-icon class="mr-2">info</mat-icon> Informations</ng-template>
            <div class="p-8 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
              
              <div class="md:col-span-2">
                <h3 class="text-sm font-bold uppercase tracking-widest text-slate-400 mb-4 border-b border-slate-100 pb-2">Détails principaux</h3>
              </div>

              <mat-form-field appearance="outline" class="md:col-span-2">
                <mat-label>Nom du produit</mat-label>
                <input matInput formControlName="name" placeholder="Ex: Coffret Saint-Valentin" (blur)="generateSlug()">
                <mat-error *ngIf="productForm.get('name')?.hasError('required')">Le nom est obligatoire</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" class="md:col-span-2">
                <mat-label>Slug (URL)</mat-label>
                <input matInput formControlName="slug" placeholder="coffret-saint-valentin" class="font-mono text-admin-accent mix-blend-multiply">
              </mat-form-field>

              <mat-form-field appearance="outline" class="md:col-span-2">
                <mat-label>Description détaillée</mat-label>
                <textarea matInput formControlName="description" rows="5" placeholder="Décrivez les propriétés et avantages de ce produit..."></textarea>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Catégorie</mat-label>
                <mat-select formControlName="categoryId">
                  <mat-option *ngFor="let cat of categories" [value]="cat._id">{{ cat.name }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Occasions</mat-label>
                <mat-select formControlName="occasions" multiple>
                  <mat-option *ngFor="let occasion of occasionOptions" [value]="occasion.value">{{ occasion.label }}</mat-option>
                </mat-select>
                <mat-hint>Le produit apparaît sur la page de chaque occasion choisie.</mat-hint>
              </mat-form-field>

              <div class="flex flex-col gap-4 md:col-span-2">
                <div class="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-100 transition-colors hover:bg-slate-50">
                  <div>
                    <span class="font-bold text-slate-700 block">Personnalisable</span>
                    <span class="text-xs text-slate-400">Le client doit écrire son texte (prénoms, date, message) avant de commander.</span>
                  </div>
                  <mat-slide-toggle formControlName="isPersonalizable" color="primary"></mat-slide-toggle>
                </div>

                <div class="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-100 transition-colors hover:bg-slate-50">
                  <div>
                    <span class="font-bold text-slate-700 block">Actif sur le site</span>
                    <span class="text-xs text-slate-400">Le produit est visible par les clients.</span>
                  </div>
                  <mat-slide-toggle formControlName="isActive" color="primary"></mat-slide-toggle>
                </div>

                <div class="flex items-center justify-between p-4 bg-amber-50/30 rounded-2xl border border-amber-100 transition-colors hover:bg-amber-50/50">
                  <div>
                    <span class="font-bold text-amber-700 block text-admin-accent">Produit Vedette</span>
                    <span class="text-xs text-amber-600/70">Mise en avant sur la page d'accueil.</span>
                  </div>
                  <mat-slide-toggle formControlName="isFeatured" color="accent"></mat-slide-toggle>
                </div>
              </div>

            </div>
          </mat-tab>

          <!-- TAB: PRIX & STOCK -->
          <mat-tab>
            <ng-template mat-tab-label><mat-icon class="mr-2">sell</mat-icon> Tarification & Stock</ng-template>
            <div class="p-8 space-y-6">
              
              <div class="bg-blue-50/50 border border-blue-100 p-5 rounded-2xl text-blue-800 text-sm flex gap-4 items-start shadow-sm">
                <mat-icon class="text-blue-500 mt-0.5">lightbulb</mat-icon>
                <div>
                  <p class="font-bold mb-1">Comment fonctionne la tarification ?</p>
                  <p class="text-blue-700/80">Si vous déclarez des <b>variantes</b> (onglet suivant), les prix et stocks définis ici seront ignorés. Le système utilisera ceux de chaque variante. Remplissez cette section uniquement si ce produit est <b>unique</b> (ex: Un pack de friandises en un seul format).</p>
                </div>
              </div>
              
              <div class="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                <div class="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <h4 class="font-bold text-slate-700 mb-4 flex items-center gap-2">
                    <mat-icon class="text-slate-400 text-sm">payments</mat-icon> Prix de base
                  </h4>
                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Montant en FCFA</mat-label>
                    <input matInput type="number" formControlName="price" placeholder="0">
                    <mat-icon matPrefix class="text-slate-400 mr-2">sell</mat-icon>
                  </mat-form-field>
                </div>

                <div class="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <h4 class="font-bold text-slate-700 mb-4 flex items-center gap-2">
                    <mat-icon class="text-slate-400 text-sm">inventory_2</mat-icon> Stock disponible
                  </h4>
                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Quantité</mat-label>
                    <input matInput type="number" formControlName="stock" placeholder="0">
                  </mat-form-field>
                </div>
              </div>
            </div>
          </mat-tab>

          <!-- TAB: IMAGES -->
          <mat-tab>
            <ng-template mat-tab-label><mat-icon class="mr-2">collections</mat-icon> Galerie</ng-template>
            <div class="p-8 bg-slate-50/30 min-h-[400px]">
              
              <div formArrayName="images" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                <!-- Image Cards -->
                <div *ngFor="let img of imagesArray.controls; let i=index" [formGroupName]="i" 
                     class="group relative bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all hover:-translate-y-1">
                  
                  <div class="absolute top-2 left-2 z-10" *ngIf="img.get('isPrimary')?.value">
                    <span class="bg-admin-accent text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full shadow-md">Principale</span>
                  </div>

                  <button type="button" mat-mini-fab color="warn" class="!absolute !top-2 !right-2 !scale-0 group-hover:!scale-100 transition-transform !z-10 shadow-md" (click)="removeImage(i)" matTooltip="Supprimer l'image">
                    <mat-icon>delete</mat-icon>
                  </button>

                  <div class="w-full aspect-square bg-slate-100 flex items-center justify-center relative overflow-hidden group-hover:opacity-90 transition-opacity cursor-pointer"
                       (click)="!uploadingImages[i] && fileInput.click()">
                    
                    <input type="file" hidden #fileInput (change)="onFileSelected($event, i)" accept="image/*">
                    
                    <img *ngIf="img.get('url')?.value && !uploadingImages[i]" [src]="img.get('url')?.value" class="w-full h-full object-cover">
                    
                    <mat-icon *ngIf="!img.get('url')?.value && !uploadingImages[i]" class="text-slate-300 !text-6xl !w-16 !h-16">add_photo_alternate</mat-icon>

                    <div *ngIf="uploadingImages[i]" class="absolute inset-0 bg-white/80 flex flex-col items-center justify-center backdrop-blur-sm z-20">
                      <mat-icon class="animate-spin text-admin-accent !text-4xl">sync</mat-icon>
                      <span class="text-xs font-bold text-slate-600 mt-2">Upload...</span>
                    </div>
                  </div>

                  <div class="p-5 space-y-4">
                    <mat-form-field appearance="outline" class="w-full !text-sm" subscriptSizing="dynamic">
                      <mat-label>URL de l'image (https://...)</mat-label>
                      <input matInput formControlName="url">
                    </mat-form-field>
                    
                    <div class="flex items-center justify-between pt-1 border-t border-slate-100">
                      <span class="text-sm font-medium text-slate-600">Définir comme principale</span>
                      <mat-slide-toggle formControlName="isPrimary" (change)="setPrimaryImage(i)" color="primary"></mat-slide-toggle>
                    </div>
                  </div>
                </div>

                <!-- Add Button Card -->
                <button type="button" (click)="addImage()" class="w-full aspect-[3/4] rounded-3xl border-2 border-dashed border-slate-200 hover:border-admin-accent hover:bg-admin-accent/5 flex flex-col items-center justify-center gap-3 text-slate-400 hover:text-admin-accent transition-all">
                  <div class="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center group-hover:bg-admin-accent/10">
                    <mat-icon class="!text-3xl">add_photo_alternate</mat-icon>
                  </div>
                  <span class="font-bold text-sm">Ajouter une image</span>
                </button>
              </div>

            </div>
          </mat-tab>

          <!-- TAB: VARIANTES -->
          <mat-tab>
            <ng-template mat-tab-label><mat-icon class="mr-2">style</mat-icon> Variantes</ng-template>
            <div class="p-8 space-y-6">

              <div class="flex items-center justify-between mb-6 border-b border-slate-100 pb-4">
                <div>
                  <h3 class="font-bold text-slate-800 text-lg">Déclinaisons du produit</h3>
                  <p class="text-slate-500 text-sm">Tailles, couleurs, volumes etc. Chaque variante a son propre stock et prix.</p>
                </div>
                <button type="button" mat-flat-button color="primary" class="!rounded-xl" (click)="addVariant()">
                  <mat-icon>add</mat-icon> Ajouter
                </button>
              </div>

              <div formArrayName="variants" class="space-y-4">
                <div *ngIf="variantsArray.length === 0" class="p-12 text-center text-slate-400 bg-slate-50/50 rounded-3xl border border-dashed border-slate-200">
                   <mat-icon class="text-5xl mb-4 text-slate-300">style</mat-icon>
                   <p class="font-medium text-slate-600">Aucune variante.</p>
                   <p class="text-sm">Ce produit sera vendu comme un article unique.</p>
                </div>

                <div *ngFor="let variant of variantsArray.controls; let i=index" [formGroupName]="i" 
                     class="p-5 border border-slate-200 rounded-3xl bg-white shadow-sm relative group hover:border-admin-accent/40 transition-colors">
                  
                  <button type="button" mat-mini-fab color="warn" class="!absolute !-top-3 !-right-3 !scale-0 group-hover:!scale-100 transition-transform !z-10 shadow-md" (click)="removeVariant(i)">
                    <mat-icon>close</mat-icon>
                  </button>

                  <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>Attribut (ex: Taille: L, Couleur: Or)</mat-label>
                      <input matInput formControlName="label" placeholder="Volume: 100ml">
                      <mat-icon matSuffix class="text-slate-400">tune</mat-icon>
                    </mat-form-field>
                    
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>Réf / SKU</mat-label>
                      <input matInput formControlName="sku" placeholder="PARFUM-100ML" class="font-mono text-admin-accent">
                    </mat-form-field>

                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>Prix de vente (FCFA)</mat-label>
                      <input matInput type="number" formControlName="price">
                    </mat-form-field>

                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>Stock</mat-label>
                      <input matInput type="number" formControlName="stock">
                    </mat-form-field>
                  </div>
                </div>
              </div>

            </div>
          </mat-tab>

          <!-- TAB: SEO -->
          <mat-tab>
            <ng-template mat-tab-label><mat-icon class="mr-2">search</mat-icon> Référencement (SEO)</ng-template>
            <div class="p-8 max-w-3xl">
              
              <div class="bg-green-50/50 border border-green-100 p-5 rounded-2xl text-green-800 text-sm flex gap-4 items-start shadow-sm mb-8">
                <mat-icon class="text-green-500 mt-0.5">travel_explore</mat-icon>
                <div>
                  <p class="font-bold mb-1">Optimisation pour les moteurs de recherche</p>
                  <p class="text-green-700/80">Définissez ces informations pour améliorer la façon dont votre produit apparaît sur Google ou lorsqu'il est partagé sur les réseaux sociaux. S'ils sont vides, le système utilisera le nom et la description du produit.</p>
                </div>
              </div>

              <div class="space-y-6">
                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Titre SEO (Meta Title)</mat-label>
                  <input matInput formControlName="seoTitle" placeholder="Titre accrocheur de 60 caractères max.">
                  <mat-hint align="end">{{ productForm.get('seoTitle')?.value?.length || 0 }} / 60</mat-hint>
                </mat-form-field>

                <mat-form-field appearance="outline" class="w-full">
                  <mat-label>Description SEO (Meta Description)</mat-label>
                  <textarea matInput formControlName="seoDescription" rows="3" placeholder="Résumé persuasif, idéal de 155 caractères..."></textarea>
                  <mat-hint align="end">{{ productForm.get('seoDescription')?.value?.length || 0 }} / 160</mat-hint>
                </mat-form-field>

                <div class="pt-4 border-t border-slate-100">
                  <mat-form-field appearance="outline" class="w-full">
                    <mat-label>Mots-clés / Tags (séparés par des virgules)</mat-label>
                    <input matInput (blur)="onTagsBlur($event)" placeholder="coffret, amour, chocolat">
                    <mat-icon matSuffix class="text-slate-400">sell</mat-icon>
                    <mat-hint>Validé quand vous quittez le champ.</mat-hint>
                  </mat-form-field>

                  <div class="flex flex-wrap gap-2 mt-4" *ngIf="productForm.get('tags')?.value?.length">
                    <span *ngFor="let tag of productForm.get('tags')?.value" class="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-sm font-medium border border-slate-200">
                      {{ tag }}
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </mat-tab>

        </mat-tab-group>
      </form>
    </div>
  `,
  styles: [`
    :host { display: block; background: var(--app-bg); min-height: 100vh; }
    ::ng-deep .premium-tabs .mat-mdc-tab-body-wrapper {
      background-color: transparent !important;
    }
    ::ng-deep .premium-tabs .mat-mdc-tab-group {
      --mat-tab-header-active-label-text-color: var(--color-admin-accent);
      --mat-tab-header-active-ripple-color: var(--color-admin-accent);
      --mat-tab-header-inactive-label-text-color: var(--text-muted);
      --mdc-tab-indicator-active-indicator-color: var(--color-admin-accent);
    }
    ::ng-deep .premium-tabs .mat-mdc-tab-header {
      background: var(--surface);
      border-bottom: 1px solid var(--border-soft);
      padding: 0 1rem;
    }
    ::ng-deep .premium-tabs .mdc-tab {
      height: 64px;
      letter-spacing: 0.025em;
      font-weight: 600;
    }
    ::ng-deep .premium-tabs .mdc-tab-indicator__content--underline {
      border-width: 3px !important;
      border-radius: 3px 3px 0 0;
    }
  `]
})
export class ProductFormComponent implements OnInit {
  productForm: FormGroup;
  isEditMode = false;
  productId?: string;
  isSubmitting = false;
  isLoading = false;
  readonly occasionOptions = OCCASIONS;
  categories: Category[] = [];
  uploadingImages: boolean[] = [];

  constructor(
    private fb: FormBuilder,
    private productService: ProductService,
    private categoryService: CategoryManagementService,
    private route: ActivatedRoute,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private messageService: MessageService,
    private uploadService: UploadService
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
      occasions: [[]],
      isPersonalizable: [false],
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
      // Setup default empty structures for smoother UX if valid
      this.addImage(); // One empty image block to start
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
    try {
      const product: Product = await this.productService.getProductById(this.productId);
      
      // Store the real mongo ID so that updates and deletions work correctly
      // since the router parameter might be the product's slug instead of its ID.
      this.productId = product._id;
      
      // Clear arrays
      while (this.imagesArray.length) this.imagesArray.removeAt(0);
      while (this.variantsArray.length) this.variantsArray.removeAt(0);
      this.uploadingImages = [];

      // Extract categoryId string if it's a populated object
      const categoryIdStr = typeof product.categoryId === 'object' && product.categoryId !== null 
          ? (product.categoryId as any)._id 
          : product.categoryId;

      // Patch base values
      this.productForm.patchValue({
          ...product,
          categoryId: categoryIdStr
      } as any);

      // Reconstruct images
      if (product.images) {
        product.images.forEach((img: any) => {
          this.imagesArray.push(this.fb.group({
            url: [img.url],
            alt: [img.alt || ''],
            isPrimary: [img.isPrimary]
          }));
          this.uploadingImages.push(false);
        });
      }

      // Reconstruct variants
      if (product.variants) {
        product.variants.forEach((v: any) => {
          // Flatten attributes for simplicity in form
          const label = Object.entries(v.attributes || {}).map(([k, val]) => `${k}: ${val}`).join(', ');
          this.variantsArray.push(this.fb.group({
            sku: [v.sku],
            price: [v.price],
            stock: [v.stock],
            label: [label]
          }));
        });
      }
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger ce produit.', life: 5000 });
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
    this.uploadingImages.push(false);
  }

  removeImage(index: number) {
    this.imagesArray.removeAt(index);
    this.uploadingImages.splice(index, 1);
    //...
    if (this.imagesArray.length > 0 && !this.imagesArray.controls.some(c => c.get('isPrimary')?.value)) {
      this.imagesArray.at(0).get('isPrimary')?.setValue(true);
    }
  }

  setPrimaryImage(index: number) {
    this.imagesArray.controls.forEach((control, i) => {
      control.get('isPrimary')?.setValue(i === index);
    });
  }

  async onFileSelected(event: any, index: number) {
    const file: File = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Fichier trop lourd (5MB max).' });
        return;
      }
      this.uploadingImages[index] = true;
      try {
        const url = await this.uploadService.uploadFileAsync(file);
        this.imagesArray.at(index).patchValue({ url });
        this.messageService.add({ severity: 'success', summary: 'Succès', detail: 'Image uploadée.' });
      } catch (err) {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Échec de upload.' });
      } finally {
        this.uploadingImages[index] = false;
        event.target.value = ''; // reset file input
        this.cdr.detectChanges();
      }
    }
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
    
    const raw = this.productForm.value;
    
    // Map variant string label back to attributes
    const preparedVariants = raw.variants.map((v: any) => {
      const attr: any = {};
      if (v.label) {
        v.label.split(',').forEach((pair: string) => {
          const split = pair.split(':');
          if (split.length >= 2) {
            attr[split[0].trim()] = split.slice(1).join(':').trim();
          } else {
             attr['Attribut'] = split[0].trim();
          }
        });
      }
      return { sku: v.sku, price: v.price, stock: v.stock, attributes: attr };
    });

    const payload = { ...raw, variants: preparedVariants };

    try {
      if (this.isEditMode && this.productId) {
        await this.productService.updateProduct(this.productId, payload);
        this.messageService.add({ severity: 'success', summary: 'Succès', detail: 'Le produit a été modifié avec succès.', life: 3000 });
      } else {
        await this.productService.createProduct(payload);
        this.messageService.add({ severity: 'success', summary: 'Succès', detail: 'Le nouveau produit a été créé avec succès.', life: 3000 });
      }
      this.router.navigate(['/products']);
    } catch (err) {
      // Error is handled globally by Interceptor
    } finally {
      this.isSubmitting = false;
    }
  }

  async deleteProduct() {
     if (!this.productId) return;
     if (confirm('Voulez-vous vraiment supprimer ce produit ? Cette action est irréversible.')) {
        this.isSubmitting = true;
        try {
           await this.productService.deleteProduct(this.productId);
           this.messageService.add({ severity: 'success', summary: 'Succès', detail: 'Le produit a été supprimé.', life: 3000 });
           this.router.navigate(['/products']);
        } catch {
           // Error handled globally
        } finally {
           this.isSubmitting = false;
        }
     }
  }
}
