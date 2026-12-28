import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { extractArrayPayload } from '../utils/http-response.util';

export interface GalleryItem {
  _id: string;
  title: string;
  type: 'image' | 'video' | 'iframe';
  url: string;
  /** Voir GALLERY_CATEGORIES (config/occasions.ts). */
  category: string;
  socialLink?: string;
  isActive: boolean;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class GalleryManagementService {
  private readonly baseUrl = apiUrl('/gallery');

  constructor(private http: HttpClient) {}

  getGalleryItems(): Observable<GalleryItem[]> {
    return this.http.get<unknown>(`${this.baseUrl}/admin`).pipe(
      map(res => extractArrayPayload<GalleryItem>(res))
    );
  }

  getItemById(id: string): Observable<GalleryItem> {
    return this.http.get<GalleryItem>(`${this.baseUrl}/${id}`);
  }

  createItem(data: Partial<GalleryItem>): Observable<GalleryItem> {
    return this.http.post<GalleryItem>(this.baseUrl, data);
  }

  updateItem(id: string, data: Partial<GalleryItem>): Observable<GalleryItem> {
    return this.http.patch<GalleryItem>(`${this.baseUrl}/${id}`, data);
  }

  deleteItem(id: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/${id}`);
  }
}
