import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { lastValueFrom, map, Observable } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { extractArrayPayload, extractPagedPayload, PagedResponse } from '../utils/http-response.util';

export interface ProductImage {
  url: string;
  alt?: string;
  isPrimary: boolean;
}

export interface ProductVariant {
  sku: string;
  attributes: { [key: string]: string };
  price: number;
  stock: number;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price?: number;
  stock?: number;
  categoryId: string;
  images: ProductImage[];
  variants: ProductVariant[];
  seoTitle?: string;
  seoDescription?: string;
  tags: string[];
  occasions?: string[];
  isPersonalizable?: boolean;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private readonly baseUrl = apiUrl('/products');

  constructor(private http: HttpClient) {}

  getProducts(page = 1, limit = 20, search?: string, category?: string, status: string = 'all'): Observable<PagedResponse<Product>> {
    let url = `${this.baseUrl}?page=${page}&limit=${limit}&status=${status}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (category) url += `&category=${encodeURIComponent(category)}`;
    return this.http.get<unknown>(url).pipe(
      map((response) => extractPagedPayload<Product>(response, ['data', 'items', 'results', 'products']))
    );
  }

 async getProductById(id: string): Promise<Product> {
    return await lastValueFrom(this.http.get<Product>(`${this.baseUrl}/${id}`));
  }

  async createProduct(product: Partial<Product>): Promise<Product> {
    return await lastValueFrom(this.http.post<Product>(this.baseUrl, product));
  }

  async updateProduct(id: string, product: Partial<Product>): Promise<Product> {
    return await lastValueFrom(this.http.patch<Product>(`${this.baseUrl}/${id}`, product));
  }

  deleteProduct(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
