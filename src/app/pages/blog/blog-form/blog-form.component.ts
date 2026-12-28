import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MessageService } from 'primeng/api';
import { BlogManagementService } from '../../../core/services/blog-management.service';
import { UploadService } from '../../../core/services/upload.service';

@Component({
  selector: 'app-blog-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    MatChipsModule
  ],
  template: `
    <div class="max-w-4xl mx-auto space-y-8 py-4">
      <header class="flex items-center gap-4">
        <button mat-icon-button routerLink="/blog">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <div>
          <h1 class="text-3xl font-bold text-slate-800">{{ isEdit ? 'Modifier l\\'article' : 'Nouvel Article' }}</h1>
          <p class="text-slate-500">Rédigez et publiez du contenu pour votre blog.</p>
        </div>
      </header>

      <div class="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
        
        <form [formGroup]="postForm" (ngSubmit)="savePost()" class="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <mat-form-field appearance="outline" class="md:col-span-2">
            <mat-label>Titre de l'article</mat-label>
            <input matInput formControlName="title" placeholder="Ex: Quel cadeau pour la Saint-Valentin ?" (blur)="generateSlug()">
          </mat-form-field>

          <mat-form-field appearance="outline" class="md:col-span-2">
            <mat-label>Slug (URL)</mat-label>
            <input matInput formControlName="slug" placeholder="ex-titre-article">
          </mat-form-field>

          <mat-form-field appearance="outline" class="md:col-span-2">
            <mat-label>Résumé court</mat-label>
            <textarea matInput formControlName="excerpt" rows="2" placeholder="Une brève description pour la liste..."></textarea>
          </mat-form-field>

          <mat-form-field appearance="outline" class="md:col-span-2">
            <mat-label>Contenu (HTML/Markdown)</mat-label>
            <textarea matInput formControlName="content" rows="12" placeholder="Écrivez votre article ici..."></textarea>
          </mat-form-field>

          <div class="md:col-span-2">
            <span class="block text-sm font-medium text-slate-700 mb-2">Image principale</span>
            <div class="w-full max-w-sm aspect-video bg-slate-100 rounded-2xl border border-slate-200 overflow-hidden relative cursor-pointer group flex items-center justify-center hover:opacity-90 transition-opacity"
                 (click)="!uploadingImage && fileInput.click()">
              
              <input type="file" hidden #fileInput (change)="onFileSelected($event)" accept="image/*">
              
              <img *ngIf="postForm.get('mainImage')?.value && !uploadingImage" [src]="postForm.get('mainImage')?.value" class="w-full h-full object-cover">
              
              <mat-icon *ngIf="!postForm.get('mainImage')?.value && !uploadingImage" class="text-slate-300 !text-6xl !w-16 !h-16">add_photo_alternate</mat-icon>

              <div *ngIf="uploadingImage" class="absolute inset-0 bg-white/80 flex flex-col items-center justify-center backdrop-blur-sm z-20">
                <mat-icon class="animate-spin text-admin-accent !text-4xl">sync</mat-icon>
                <span class="text-xs font-bold text-slate-600 mt-2">Upload...</span>
              </div>
            </div>
            
            <mat-form-field appearance="outline" class="w-full mt-4" subscriptSizing="dynamic">
              <mat-label>Ou collez directement l'URL de l'image (https://...)</mat-label>
              <input matInput formControlName="mainImage">
            </mat-form-field>
          </div>

          <mat-form-field appearance="outline">
            <mat-label>Auteur</mat-label>
            <input matInput formControlName="author">
          </mat-form-field>

          <div class="flex items-center justify-between p-4 bg-slate-50 rounded-xl md:col-span-2">
            <span class="font-medium text-slate-700">Article Actif & Visible ?</span>
            <mat-slide-toggle formControlName="isActive" color="primary"></mat-slide-toggle>
          </div>

          <div class="md:col-span-2 border-t border-slate-100 pt-6 flex justify-end gap-4">
            <button mat-stroked-button type="button" routerLink="/blog">Annuler</button>
            <button mat-flat-button color="primary" type="submit" [disabled]="postForm.invalid || loading">
              <mat-icon *ngIf="!loading">save</mat-icon>
              <mat-icon *ngIf="loading" class="animate-spin">sync</mat-icon>
              {{ isEdit ? 'Enregistrer les modifications' : 'Publier l\\'article' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class BlogFormComponent implements OnInit {
  postForm: FormGroup;
  isEdit = false;
  loading = false;
  uploadingImage = false;
  postId?: string;

  constructor(
    private fb: FormBuilder,
    private blogService: BlogManagementService,
    private route: ActivatedRoute,
    private router: Router,
    private messageService: MessageService,
    private uploadService: UploadService
  ) {
    this.postForm = this.fb.group({
      title: ['', Validators.required],
      slug: ['', Validators.required],
      content: ['', Validators.required],
      excerpt: [''],
      author: ['LUNÉA'],
      mainImage: [''],
      tags: [[]],
      isActive: [true]
    });
  }

  async ngOnInit() {
    this.postId = this.route.snapshot.paramMap.get('id') || undefined;
    if (this.postId) {
      this.isEdit = true;
      await this.loadPost(this.postId);
    }
  }

  async loadPost(id: string) {
    try {
      const post = await firstValueFrom(this.blogService.getPostById(id));
      this.postId = post._id;
      this.postForm.patchValue(post);
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Erreur', detail: 'Impossible de charger l\'article.' });
    }
  }

  generateSlug() {
    if (this.isEdit) return;
    const title = this.postForm.get('title')?.value;
    if (title) {
      const slug = title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
      this.postForm.patchValue({ slug });
    }
  }

  async savePost() {
    if (this.postForm.invalid) return;

    this.loading = true;

    try {
      const data = this.postForm.value;
      if (this.isEdit && this.postId) {
        await firstValueFrom(this.blogService.updatePost(this.postId, data));
      } else {
        await firstValueFrom(this.blogService.createPost(data));
      }
      this.messageService.add({ severity: 'success', summary: 'Succès', detail: 'Article enregistré avec succès.' });
      this.router.navigate(['/blog']);
    } catch {
      // Global Interceptor gère les erreurs API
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
        this.postForm.patchValue({ mainImage: url });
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
