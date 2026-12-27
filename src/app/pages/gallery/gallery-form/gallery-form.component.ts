import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MessageService } from 'primeng/api';
import { GalleryManagementService } from '../../../core/services/gallery-management.service';
import { UploadService } from '../../../core/services/upload.service';

@Component({
  selector: 'app-gallery-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatSlideToggleModule
  ],
  template: `
    <div class="max-w-4xl mx-auto space-y-8 py-4">
      <header class="flex items-center gap-4">
        <button mat-icon-button routerLink="/gallery">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <div>
          <h1 class="text-3xl font-bold text-slate-800">{{ isEdit ? 'Modifier le Média' : 'Ajouter un Média' }}</h1>
          <p class="text-slate-500">Ajoutez des photos ou vidéos pour la vitrine de votre salon.</p>
        </div>
      </header>

      <div class="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
        
        <form [formGroup]="galleryForm" (ngSubmit)="saveItem()" class="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <mat-form-field appearance="outline" class="md:col-span-2">
            <mat-label>Titre de l'image/vidéo</mat-label>
            <input matInput formControlName="title" placeholder="Ex: Salon aux tons chauds">
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Type de média</mat-label>
            <mat-select formControlName="type">
              <mat-option value="image">Image Directe</mat-option>
              <mat-option value="video">Vidéo Sociale (Lien)</mat-option>
              <mat-option value="iframe">Iframe Embed (TikTok/Insta)</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Catégorie</mat-label>
            <mat-select formControlName="category">
              <mat-option value="salon">Salon &amp; Séjour</mat-option>
              <mat-option value="chambre">Chambre &amp; Suite</mat-option>
              <mat-option value="decoration">Art &amp; Décoration</mat-option>
              <mat-option value="conseils">Conseils &amp; Astuces</mat-option>
            </mat-select>
          </mat-form-field>

          <div class="md:col-span-2">
            <span class="block text-sm font-medium text-slate-700 mb-2">Fichier Média (Source)</span>
            
            <!-- Interface Upload pour les Images -->
            <div *ngIf="galleryForm.get('type')?.value === 'image'" class="w-full max-w-sm aspect-video bg-slate-100 rounded-2xl border border-slate-200 overflow-hidden relative cursor-pointer group flex items-center justify-center hover:opacity-90 transition-opacity mb-4"
                 (click)="!uploadingImage && fileInput.click()">
              <input type="file" hidden #fileInput (change)="onFileSelected($event)" accept="image/*">
              <img *ngIf="galleryForm.get('url')?.value && !uploadingImage" [src]="galleryForm.get('url')?.value" class="w-full h-full object-cover">
              <mat-icon *ngIf="!galleryForm.get('url')?.value && !uploadingImage" class="text-slate-300 !text-6xl !w-16 !h-16">add_photo_alternate</mat-icon>
              <div *ngIf="uploadingImage" class="absolute inset-0 bg-white/80 flex flex-col items-center justify-center backdrop-blur-sm z-20">
                <mat-icon class="animate-spin text-admin-accent !text-4xl">sync</mat-icon>
                <span class="text-xs font-bold text-slate-600 mt-2">Upload...</span>
              </div>
            </div>

            <!-- Champ libre pour URL manuelle ou liens Vidéo -->
            <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
              <mat-label *ngIf="galleryForm.get('type')?.value === 'image'">Ou collez l'URL de l'image (https://...)</mat-label>
              <mat-label *ngIf="galleryForm.get('type')?.value !== 'image'">Lien de la vidéo (Youtube, TikTok, IG...)</mat-label>
              <input matInput formControlName="url" placeholder="https://...">
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline" class="md:col-span-2">
            <mat-label>Lien Réseaux Sociaux (Optionnel)</mat-label>
            <input matInput formControlName="socialLink" placeholder="Lien vers le post original">
          </mat-form-field>

          <div class="flex items-center justify-between p-4 bg-slate-50 rounded-xl md:col-span-2">
            <span class="font-medium text-slate-700">Média visible sur le site ?</span>
            <mat-slide-toggle formControlName="isActive" color="primary"></mat-slide-toggle>
          </div>

          <!-- Preview -->
          <div class="md:col-span-2 p-4 border border-dashed border-slate-200 rounded-xl bg-slate-50 flex flex-col items-center">
             <span class="text-xs font-semibold text-slate-400 uppercase mb-4 tracking-wider">Aperçu du média</span>
             <div *ngIf="galleryForm.get('url')?.value" class="w-full max-w-sm rounded-lg shadow-lg overflow-hidden bg-black">
                <img *ngIf="galleryForm.get('type')?.value === 'image'" [src]="galleryForm.get('url')?.value" class="w-full h-auto">
                <div *ngIf="galleryForm.get('type')?.value !== 'image'" class="p-12 text-center text-white">
                   <mat-icon class="text-4xl">play_circle</mat-icon>
                   <p class="text-sm mt-2">Aperçu vidéo disponible uniquement sur le site client</p>
                </div>
             </div>
             <div *ngIf="!galleryForm.get('url')?.value" class="p-8 text-slate-300 italic text-sm">
                Aucune URL saisie
             </div>
          </div>

          <div class="md:col-span-2 border-t border-slate-100 pt-6 flex justify-end gap-4">
            <button mat-stroked-button type="button" routerLink="/gallery">Annuler</button>
            <button mat-flat-button color="primary" type="submit" [disabled]="galleryForm.invalid || loading">
              <mat-icon *ngIf="!loading">save</mat-icon>
              <mat-icon *ngIf="loading" class="animate-spin">sync</mat-icon>
              {{ isEdit ? 'Enregistrer les modifications' : 'Ajouter à la galerie' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class GalleryFormComponent implements OnInit {
  galleryForm: FormGroup;
  isEdit = false;
  loading = false;
  uploadingImage = false;
  itemId?: string;

  constructor(
    private fb: FormBuilder,
    private galleryService: GalleryManagementService,
    private route: ActivatedRoute,
    private router: Router,
    private messageService: MessageService,
    private uploadService: UploadService
  ) {
    this.galleryForm = this.fb.group({
      title: ['', Validators.required],
      type: ['image', Validators.required],
      url: ['', Validators.required],
      category: ['salon', Validators.required],
      socialLink: [''],
      isActive: [true]
    });
  }

  async ngOnInit() {
    this.itemId = this.route.snapshot.paramMap.get('id') || undefined;
    if (this.itemId) {
      this.isEdit = true;
      await this.loadItem(this.itemId);
    }
  }

  async loadItem(id: string) {
    try {
      const item = await firstValueFrom(this.galleryService.getItemById(id));
      this.galleryForm.patchValue(item);
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger le média.' });
    }
  }

  async saveItem() {
    if (this.galleryForm.invalid) return;

    this.loading = true;

    try {
      const data = this.galleryForm.value;
      if (this.isEdit && this.itemId) {
        await firstValueFrom(this.galleryService.updateItem(this.itemId, data));
      } else {
        await firstValueFrom(this.galleryService.createItem(data));
      }
      this.messageService.add({ severity: 'success', summary: 'Succès', detail: 'Média enregistré avec succès.' });
      this.router.navigate(['/gallery']);
    } catch {
      // Les erreurs sont interceptées par le ErrorInterceptor
    } finally {
      this.loading = false;
    }
  }

  async onFileSelected(event: any) {
    const file: File = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Fichier trop lourd (5MB max).' });
        return;
      }
      this.uploadingImage = true;
      try {
        const url = await this.uploadService.uploadFileAsync(file);
        this.galleryForm.patchValue({ url: url });
        this.messageService.add({ severity: 'success', summary: 'Succès', detail: 'Image uploadee avec succès.' });
      } catch (err) {
        this.messageService.add({ severity: 'error', summary: 'Erreur', detail: "Echec de l'upload de l'image." });
      } finally {
        this.uploadingImage = false;
        event.target.value = '';
      }
    }
  }
}
