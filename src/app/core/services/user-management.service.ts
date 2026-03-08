import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { extractPagedPayload } from '../utils/http-response.util';

export interface AdminUser {
  _id: string;
  email: string;
  role: 'client' | 'admin';
  profile: { firstName: string; lastName: string; phone?: string };
  isActive: boolean;
  createdAt: string;
}

export interface UserListResponse {
  data: AdminUser[];
  total: number;
  page: number;
  totalPages: number;
}

@Injectable({ providedIn: 'root' })
export class UserManagementService {
  private readonly baseUrl = apiUrl('/users');

  constructor(private http: HttpClient) {}

  getUsers(page = 1, limit = 20, search?: string, role?: string, isActive?: boolean): Observable<UserListResponse> {
    let url = `${this.baseUrl}?page=${page}&limit=${limit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (role) url += `&role=${role}`;
    if (isActive !== undefined) url += `&isActive=${isActive}`;
    
    return this.http.get<unknown>(url).pipe(
      map((response) => extractPagedPayload<AdminUser>(response, ['data', 'items', 'results', 'users']))
    );
  }

  updateRole(id: string, role: string): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`${this.baseUrl}/${id}/role`, { role });
  }

  toggleActive(id: string): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`${this.baseUrl}/${id}/toggle-active`, {});
  }
}
