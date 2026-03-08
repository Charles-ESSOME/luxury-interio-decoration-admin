import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { extractArrayPayload } from '../utils/http-response.util';

export interface BlogPost {
  _id?: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  author: string;
  mainImage?: string;
  tags: string[];
  isActive: boolean;
  views?: number;
  createdAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class BlogManagementService {
  private readonly baseUrl = apiUrl('/blog');

  constructor(private http: HttpClient) { }

  getAllPosts(): Observable<BlogPost[]> {
    return this.http.get<unknown>(`${this.baseUrl}/admin/all`).pipe(
      map(response => extractArrayPayload<BlogPost>(response, ['data', 'items', 'results', 'posts']))
    );
  }

  getPostBySlug(slug: string): Observable<BlogPost> {
    return this.http.get<BlogPost>(`${this.baseUrl}/${slug}`);
  }

  getPostById(id: string): Observable<BlogPost> {
    return this.http.get<BlogPost>(`${this.baseUrl}/${id}`);
  }

  createPost(post: Partial<BlogPost>): Observable<BlogPost> {
    return this.http.post<BlogPost>(this.baseUrl, post);
  }

  updatePost(id: string, post: Partial<BlogPost>): Observable<BlogPost> {
    return this.http.patch<BlogPost>(`${this.baseUrl}/${id}`, post);
  }

  deletePost(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
