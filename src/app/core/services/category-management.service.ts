import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { extractArrayPayload } from '../utils/http-response.util';

export interface Category {
  _id?: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  sortOrder?: number;
  isActive: boolean;
  parentId?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CategoryManagementService {
  private readonly baseUrl = apiUrl('/categories');

  constructor(private http: HttpClient) { }

  getCategories(): Observable<Category[]> {
    return this.http.get<unknown>(this.baseUrl).pipe(
      map(response => extractArrayPayload<Category>(response, ['data', 'items', 'results', 'categories']))
    );
  }

  getCategoryById(id: string): Observable<Category> {
    return this.http.get<Category>(`${this.baseUrl}/${id}`);
  }

  createCategory(category: Partial<Category>): Observable<Category> {
    return this.http.post<Category>(this.baseUrl, category);
  }

  updateCategory(id: string, category: Partial<Category>): Observable<Category> {
    return this.http.patch<Category>(`${this.baseUrl}/${id}`, category);
  }

  deleteCategory(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
