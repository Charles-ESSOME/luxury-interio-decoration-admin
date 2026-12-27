import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { AuthUser, LoginPayload, LoginResponse } from './auth.types';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly tokenKey = 'admin_token';
  private readonly refreshTokenKey = 'admin_refresh_token';
  private readonly userKey = 'admin_user';
  private readonly isAuthenticatedSubject = new BehaviorSubject<boolean>(this.hasToken());

  readonly isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor(private http: HttpClient) {}

  login(payload: LoginPayload): Observable<AuthUser | null> {
    return this.http.post<LoginResponse>(apiUrl('/auth/login'), payload).pipe(
      tap((response) => {
        const token = response.accessToken;
        if (!token) {
          throw new Error('Token manquant dans la réponse de connexion.');
        }

        const user = response.user ?? null;
        if (!user || user.role !== 'admin') {
          throw new Error('Accès refusé: ce compte n\'est pas administrateur.');
        }

        this.storeTokens(token, response.refreshToken);
        if (user) {
          localStorage.setItem(this.userKey, JSON.stringify(user));
        } else {
          localStorage.removeItem(this.userKey);
        }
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
    this.isAuthenticatedSubject.next(false);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getCurrentUser(): AuthUser | null {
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

    const user = this.getCurrentUser();
    if (user && user.role !== 'admin') {
      this.logout();
      return false;
    }

    return true;
  }
}
