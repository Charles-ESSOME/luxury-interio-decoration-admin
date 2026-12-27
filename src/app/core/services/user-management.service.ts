import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { UserRole } from '../auth/permissions';
import { extractPagedPayload, PagedResponse } from '../utils/http-response.util';
import { AuditEntry } from './audit.service';

export interface AdminUser {
  _id: string;
  email: string;
  role: UserRole;
  profile?: { firstName?: string; lastName?: string; phone?: string; avatar?: string };
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  /** Présent tant que le titulaire n'a pas choisi son mot de passe. */
  invitedAt?: string;
  googleId?: string;
  creditBalance?: number;
  suspendedReason?: string;
  adminNotes?: string;
}

export interface UserFilters {
  search: string;
  type: '' | 'clients' | 'team';
  role: string;
  isActive: '' | 'true' | 'false';
  sort: 'recent' | 'oldest' | 'name' | 'lastLogin';
}

export interface UserStats {
  totalClients: number;
  newThisMonth: number;
  suspended: number;
  /** null quand le compte connecté ne gère pas l'équipe. */
  team: number | null;
}

export interface UserDetail {
  user: AdminUser;
  stats: { orders: number; totalSpent: number; bookings: number; reviews: number };
  recentOrders: { _id: string; totalAmount: number; status: string; createdAt: string }[];
  recentBookings: { _id: string; slotDate: string; slotTime: string; status: string; serviceId?: { name: string } }[];
  activity: AuditEntry[];
}

export interface AccessLinkResult {
  emailSent: boolean;
  /** Fourni seulement pour une invitation, jamais pour un compte déjà actif. */
  activationUrl?: string;
}

export interface NewUser {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
}

export type UserUpdate = Partial<{ firstName: string; lastName: string; phone: string; adminNotes: string }>;

export function userDisplayName(user: Pick<AdminUser, 'email' | 'profile'>): string {
  return `${user.profile?.firstName ?? ''} ${user.profile?.lastName ?? ''}`.trim() || user.email;
}

export function userStatus(user: AdminUser): { label: string; badge: string } {
  if (!user.isActive) return { label: 'Suspendu', badge: 'bg-red-100 text-red-700' };
  if (user.invitedAt) return { label: 'Invitation en attente', badge: 'bg-amber-100 text-amber-700' };
  return { label: 'Actif', badge: 'bg-green-100 text-green-700' };
}

@Injectable({ providedIn: 'root' })
export class UserManagementService {
  private readonly baseUrl = apiUrl('/users');

  constructor(private http: HttpClient) {}

  list(filters: UserFilters, page: number, limit: number): Observable<PagedResponse<AdminUser>> {
    const params = this.toParams(filters).set('page', page).set('limit', limit);
    return this.http.get<unknown>(this.baseUrl, { params }).pipe(
      map((response) => extractPagedPayload<AdminUser>(response, ['data']))
    );
  }

  stats(): Observable<UserStats> {
    return this.http.get<UserStats>(`${this.baseUrl}/stats`);
  }

  exportCsv(filters: UserFilters): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/export`, { params: this.toParams(filters), responseType: 'blob' });
  }

  detail(id: string): Observable<UserDetail> {
    return this.http.get<UserDetail>(`${this.baseUrl}/${id}`);
  }

  create(user: NewUser): Observable<AccessLinkResult & { user: AdminUser }> {
    return this.http.post<AccessLinkResult & { user: AdminUser }>(this.baseUrl, user);
  }

  update(id: string, changes: UserUpdate): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`${this.baseUrl}/${id}`, changes);
  }

  updateRole(id: string, role: UserRole): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`${this.baseUrl}/${id}/role`, { role });
  }

  updateStatus(id: string, isActive: boolean, reason?: string): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`${this.baseUrl}/${id}/status`, { isActive, ...(reason ? { reason } : {}) });
  }

  revokeSessions(id: string): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/${id}/revoke-sessions`, {});
  }

  sendAccessLink(id: string): Observable<AccessLinkResult> {
    return this.http.post<AccessLinkResult>(`${this.baseUrl}/${id}/access-link`, {});
  }

  private toParams(filters: UserFilters): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value) params = params.set(key, value);
    }
    return params;
  }
}
