import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { AuthUser, LoginPayload, LoginResponse } from './auth.types';
import { Permission, SECTIONS } from './permissions';

/** Une session ouverte avant l'arrivée des rôles n'a pas de permissions enregistrées. */
function hasPermission(user: AuthUser | null, permission: Permission): boolean {
  if (!user) return false;
  return user.permissions ? user.permissions.includes(permission) : user.role === 'admin';
}

function hasAdminAccess(user: AuthUser): boolean {
  return user.permissions ? user.permissions.length > 0 : user.role === 'admin';
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly tokenKey = 'admin_token';
  private readonly refreshTokenKey = 'admin_refresh_token';
  private readonly userKey = 'admin_user';
  readonly user = signal<AuthUser | null>(this.readStoredUser());
  private readonly isAuthenticatedSubject = new BehaviorSubject<boolean>(!!localStorage.getItem(this.tokenKey));

  readonly isAuthenticated$ = this.isAuthenticatedSubject.asObservable();
  readonly sections = computed(() => SECTIONS.filter((s) => hasPermission(this.user(), s.permission)));

  constructor(private http: HttpClient) {}

  login(payload: LoginPayload): Observable<AuthUser | null> {
    return this.http.post<LoginResponse>(apiUrl('/auth/login'), payload).pipe(
      tap((response) => {
        const token = response.accessToken;
        if (!token) {
          throw new Error('Token manquant dans la réponse de connexion.');
        }

        const user = response.user ?? null;
        if (!user || !hasAdminAccess(user)) {
          throw new Error('Accès refusé : ce compte n\'a pas accès à l\'administration.');
        }

        this.storeTokens(token, response.refreshToken);
        this.storeUser(user);
        this.isAuthenticatedSubject.next(true);
      }),
      map((response) => response.user ?? null)
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.post<LoginResponse>(apiUrl('/auth/change-password'), { currentPassword, newPassword }).pipe(
      // Les anciens jetons sont refusés après le changement : on garde les nouveaux
      map((response) => {
        if (response.accessToken) this.storeTokens(response.accessToken, response.refreshToken);
      })
    );
  }

  /** Relit le compte : un rôle changé par un administrateur s'applique sans se reconnecter. */
  refreshUser(): Observable<AuthUser> {
    return this.http.get<AuthUser & { _id?: string }>(apiUrl('/auth/me')).pipe(
      map(({ _id, email, role, permissions, profile }) => ({ id: _id, email, role, permissions, profile })),
      tap((user) => this.storeUser(user))
    );
  }

  can(permission: Permission): boolean {
    return hasPermission(this.user(), permission);
  }

  homeUrl(): string {
    return this.sections()[0]?.path ?? '/account/password';
  }

  private storeUser(user: AuthUser): void {
    localStorage.setItem(this.userKey, JSON.stringify(user));
    this.user.set(user);
  }

  private storeTokens(accessToken: string, refreshToken?: string): void {
    localStorage.setItem(this.tokenKey, accessToken);
    if (refreshToken) {
      localStorage.setItem(this.refreshTokenKey, refreshToken);
    } else {
      localStorage.removeItem(this.refreshTokenKey);
    }
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshTokenKey);
    localStorage.removeItem(this.userKey);
    this.user.set(null);
    this.isAuthenticatedSubject.next(false);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  private readStoredUser(): AuthUser | null {
    const raw = localStorage.getItem(this.userKey);
    if (!raw) return null;

    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      localStorage.removeItem(this.userKey);
      return null;
    }
  }

  isAuthenticated(): boolean {
    return this.hasToken();
  }

  private hasToken(): boolean {
    const token = localStorage.getItem(this.tokenKey);
    if (!token) return false;

    const user = this.readStoredUser();
    if (user && !hasAdminAccess(user)) {
      this.logout();
      return false;
    }

    return true;
  }
}
