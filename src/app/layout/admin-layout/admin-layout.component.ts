import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/theme/theme.service';

@Component({
    selector: 'app-admin-layout',
    standalone: true,
    imports: [
        CommonModule,
        RouterOutlet,
        RouterLink,
        RouterLinkActive,
        MatSidenavModule,
        MatToolbarModule,
        MatListModule,
        MatIconModule,
        MatButtonModule
    ],
    template: `
    <mat-sidenav-container class="h-screen">
      <mat-sidenav #sidenav mode="side" opened class="w-64 bg-slate-900 text-white border-none" [autoFocus]="false">
        <div class="px-6 pt-6 pb-4">
          <img src="brand/logo_lunea_horizontal.png" alt="LUNÉA" width="840" height="207" class="w-44 h-auto">
          <p class="mt-2 text-[11px] uppercase tracking-[0.25em] text-white/60">Administration</p>
        </div>
        
        <mat-nav-list class="admin-nav">
          <a mat-list-item routerLink="/dashboard" routerLinkActive="active-link" [routerLinkActiveOptions]="{exact: true}">
            <mat-icon matListItemIcon>dashboard</mat-icon>
            <span matListItemTitle>Dashboard</span>
          </a>
          <a mat-list-item routerLink="/products" routerLinkActive="active-link">
            <mat-icon matListItemIcon>inventory_2</mat-icon>
            <span matListItemTitle>Produits</span>
          </a>
          <a mat-list-item routerLink="/categories" routerLinkActive="active-link">
            <mat-icon matListItemIcon>category</mat-icon>
            <span matListItemTitle>Catégories</span>
          </a>
          <a mat-list-item routerLink="/orders" routerLinkActive="active-link">
            <mat-icon matListItemIcon>shopping_cart</mat-icon>
            <span matListItemTitle>Commandes</span>
          </a>
          <a mat-list-item routerLink="/bookings" routerLinkActive="active-link">
            <mat-icon matListItemIcon>event</mat-icon>
            <span matListItemTitle>Réservations</span>
          </a>
          <a mat-list-item routerLink="/users" routerLinkActive="active-link">
            <mat-icon matListItemIcon>people</mat-icon>
            <span matListItemTitle>Utilisateurs</span>
          </a>
          <a mat-list-item routerLink="/blog" routerLinkActive="active-link">
            <mat-icon matListItemIcon>article</mat-icon>
            <span matListItemTitle>Gérer le Blog</span>
          </a>
          <a mat-list-item routerLink="/gallery" routerLinkActive="active-link">
            <mat-icon matListItemIcon>collections</mat-icon>
            <span matListItemTitle>Gérer la Galerie</span>
          </a>
          <a mat-list-item routerLink="/coupons" routerLinkActive="active-link">
            <mat-icon matListItemIcon>local_offer</mat-icon>
            <span matListItemTitle>Promotions</span>
          </a>
          <a mat-list-item routerLink="/referrals" routerLinkActive="active-link">
            <mat-icon matListItemIcon>group_add</mat-icon>
            <span matListItemTitle>Parrainages</span>
          </a>
          
          <div class="mt-auto pt-10 px-4">
            <button mat-stroked-button class="w-full" (click)="logout()">
              <mat-icon>logout</mat-icon> Déconnexion
            </button>
          </div>
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content class="bg-slate-50">
        <mat-toolbar class="bg-white border-b border-slate-200 shadow-sm flex justify-between px-6 sticky-toolbar">
          <button mat-icon-button (click)="sidenav.toggle()">
            <mat-icon>menu</mat-icon>
          </button>
          
          <div class="flex items-center gap-4">
             <button mat-icon-button (click)="toggleTheme()" [attr.aria-label]="isDarkTheme ? 'Activer le mode clair' : 'Activer le mode sombre'">
               <mat-icon>{{ isDarkTheme ? 'light_mode' : 'dark_mode' }}</mat-icon>
             </button>
             <a mat-button routerLink="/account/password">
               <mat-icon>lock</mat-icon> Mot de passe
             </a>
             <span class="text-slate-600 font-medium">{{ adminDisplayName }}</span>
             <div class="w-10 h-10 rounded-full bg-admin-accent flex items-center justify-center text-white font-bold">{{ adminInitial }}</div>
          </div>
        </mat-toolbar>

        <main class="p-8">
          <router-outlet></router-outlet>
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
    styles: [`
    :host { display: block; }
    .active-link {
      background-color: rgba(219, 177, 104, 0.18);
      color: var(--color-gold);
      border-left: 4px solid var(--color-gold);
      --mat-list-list-item-label-text-color: var(--color-gold);
    }
    .admin-nav {
      --mat-list-list-item-label-text-color: #E9DFD8;
      --mat-list-list-item-hover-label-text-color: #ffffff;
      --mat-list-list-item-focus-label-text-color: #ffffff;
      --mat-list-list-item-leading-icon-color: #DBB168;
      --mat-list-list-item-hover-leading-icon-color: #F9E2AE;
      --mat-list-list-item-focus-leading-icon-color: #F9E2AE;
      --mat-button-outlined-label-text-color: #F9E2AE;
      --mat-button-outlined-outline-color: rgba(219, 177, 104, 0.4);
      padding-left: 0.5rem;
      padding-right: 0.5rem;
      a {
        border-radius: 0.5rem;
        margin-top: 0.25rem;
        margin-bottom: 0.25rem;
        transition: all 0.2s ease;
        color: #E9DFD8;
        &:hover { background-color: rgba(255, 255, 255, 0.08); color: var(--text-inverse); }
      }
    }
    .sticky-toolbar {
      position: sticky;
      top: 0;
      z-index: 3;
    }
  `]
})
export class AdminLayoutComponent {
  adminDisplayName = 'Administrateur';
  adminInitial = 'A';
  isDarkTheme = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private themeService: ThemeService
  ) {
    const user = this.authService.getCurrentUser();
    const fullName = `${user?.profile?.firstName || ''} ${user?.profile?.lastName || ''}`.trim();
    this.adminDisplayName = fullName || user?.email || 'Administrateur';
    this.adminInitial = this.adminDisplayName.charAt(0).toUpperCase();
    this.isDarkTheme = this.themeService.isDark();
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
    this.isDarkTheme = this.themeService.isDark();
  }
}
