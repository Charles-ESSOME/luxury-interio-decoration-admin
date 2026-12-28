import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { debounceTime, firstValueFrom, Subject } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { roleInfo, ROLES } from '../../core/auth/permissions';
import {
  AdminUser, userDisplayName, UserFilters, UserManagementService, UserStats, userStatus
} from '../../core/services/user-management.service';
import { FRENCH_PAGINATOR } from '../../core/utils/french-paginator';
import { UserInviteResultDialogComponent } from './user-invite-result-dialog.component';
import { UserCreateDialogComponent } from './user-create-dialog.component';

const NO_FILTER: UserFilters = { search: '', type: '', role: '', isActive: '', sort: 'recent' };

@Component({
  selector: 'app-user-list',
  standalone: true,
  providers: [FRENCH_PAGINATOR],
  imports: [
    DatePipe, DecimalPipe, FormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatPaginatorModule, MatSelectModule
  ],
  template: `
    <div class="space-y-6">
      <header class="flex justify-between items-center gap-4 flex-wrap">
        <div>
          <h1 class="text-3xl font-bold text-slate-800">Utilisateurs</h1>
          <p class="text-slate-500">{{ canManageTeam ? 'Vos clients et les membres de votre équipe.' : 'Vos clients.' }}</p>
        </div>
        @if (canManage) {
          <div class="flex gap-2 flex-wrap">
            <button mat-stroked-button (click)="exportCsv()" [disabled]="exporting()"><mat-icon>download</mat-icon> Exporter</button>
            <button mat-flat-button (click)="openCreate()"><mat-icon>person_add</mat-icon> Nouvel utilisateur</button>
          </div>
        }
      </header>

      @if (stats(); as s) {
        <div class="grid grid-cols-2 gap-4" [class.lg:grid-cols-4]="s.team !== null" [class.lg:grid-cols-3]="s.team === null">
          @for (card of cards(); track card.label) {
            <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <p class="text-sm text-slate-500">{{ card.label }}</p>
              <p class="text-2xl font-bold text-slate-800 mt-1">{{ card.value | number }}</p>
            </div>
          }
        </div>
      }

      <div class="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex gap-4 flex-wrap items-center">
        <mat-form-field appearance="outline" class="flex-1 min-w-[240px]" subscriptSizing="dynamic">
          <mat-label>Nom, e-mail ou téléphone</mat-label>
          <input matInput type="search" [(ngModel)]="filters.search" (ngModelChange)="search$.next()">
          <mat-icon matPrefix>search</mat-icon>
        </mat-form-field>
        @if (canManageTeam) {
          <mat-form-field appearance="outline" class="w-48" subscriptSizing="dynamic">
            <mat-label>Rôle</mat-label>
            <mat-select [ngModel]="filters.type === 'team' ? 'team' : filters.role" (ngModelChange)="setRole($event)">
              <mat-option value="">Tous</mat-option>
              <mat-option value="team">Toute l'équipe</mat-option>
              @for (role of roles; track role.value) { <mat-option [value]="role.value">{{ role.label }}</mat-option> }
            </mat-select>
          </mat-form-field>
        }
        <mat-form-field appearance="outline" class="w-40" subscriptSizing="dynamic">
          <mat-label>Statut</mat-label>
          <mat-select [(ngModel)]="filters.isActive" (selectionChange)="load(1)">
            <mat-option value="">Tous</mat-option>
            <mat-option value="true">Actifs</mat-option>
            <mat-option value="false">Suspendus</mat-option>
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="w-52" subscriptSizing="dynamic">
          <mat-label>Trier par</mat-label>
          <mat-select [(ngModel)]="filters.sort" (selectionChange)="load(1)">
            <mat-option value="recent">Plus récents</mat-option>
            <mat-option value="oldest">Plus anciens</mat-option>
            <mat-option value="name">Prénom</mat-option>
            <mat-option value="lastLogin">Dernière connexion</mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      @if (error()) { <div role="alert" class="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100">{{ error() }}</div> }

      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div class="overflow-x-auto" [class.opacity-50]="loading()">
          @if (users().length) {
            <table class="w-full text-left">
              <thead class="bg-slate-50 text-slate-500 text-sm">
                <tr>
                  <th class="px-5 py-3 font-semibold">Utilisateur</th>
                  <th class="px-5 py-3 font-semibold">Téléphone</th>
                  <th class="px-5 py-3 font-semibold">Rôle</th>
                  <th class="px-5 py-3 font-semibold">Statut</th>
                  <th class="px-5 py-3 font-semibold">Dernière connexion</th>
                  <th class="px-5 py-3 font-semibold">Inscrit le</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (user of users(); track user._id) {
                  <tr class="relative hover:bg-slate-50">
                    <td class="px-5 py-3">
                      <div class="flex items-center gap-3">
                        @if (user.profile?.avatar) {
                          <img [src]="user.profile?.avatar" alt="" class="w-10 h-10 rounded-full object-cover">
                        } @else {
                          <span aria-hidden="true" class="w-10 h-10 shrink-0 rounded-full bg-admin-accent flex items-center justify-center text-white font-bold text-sm">{{ name(user).charAt(0).toUpperCase() }}</span>
                        }
                        <div>
                          <!-- Le lien couvre toute la ligne -->
                          <a [routerLink]="['/users', user._id]" class="font-medium text-slate-800 after:absolute after:inset-0">{{ name(user) }}</a>
                          <div class="text-xs text-slate-500">{{ user.email }}</div>
                        </div>
                      </div>
                    </td>
                    <td class="px-5 py-3 text-sm text-slate-600 whitespace-nowrap">{{ user.profile?.phone || '—' }}</td>
                    <td class="px-5 py-3"><span class="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap" [class]="role(user.role).badge">{{ role(user.role).label }}</span></td>
                    <td class="px-5 py-3"><span class="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap" [class]="status(user).badge">{{ status(user).label }}</span>
                      @if (canManage && user.invitedAt && user.isActive) {
                        <!-- Au-dessus du lien qui couvre la ligne -->
                        <button mat-button class="relative z-10" (click)="resendInvitation(user)" [disabled]="resendingId() !== null"
                          [attr.aria-label]="'Renvoyer l\\'invitation à ' + name(user)">
                          <mat-icon>mail</mat-icon> {{ resendingId() === user._id ? 'Envoi…' : 'Renvoyer' }}
                        </button>
                      }
                    </td>
                    <td class="px-5 py-3 text-sm text-slate-500">{{ (user.lastLoginAt | date:'dd/MM/yyyy') || '—' }}</td>
                    <td class="px-5 py-3 text-sm text-slate-500">{{ user.createdAt | date:'dd/MM/yyyy' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          } @else if (!loading() && !error()) {
            <div class="p-12 text-center text-slate-500">
              <p>Aucun utilisateur ne correspond.</p>
              <button mat-button (click)="reset()">Effacer les filtres</button>
            </div>
          }
        </div>
        <mat-paginator [length]="total()" [pageIndex]="page() - 1" [pageSize]="pageSize" [pageSizeOptions]="[10, 20, 50]"
          (page)="onPage($event)" aria-label="Pages d'utilisateurs"></mat-paginator>
      </div>
    </div>
  `
})
export class UserListComponent implements OnInit {
  private readonly service = inject(UserManagementService);
  private readonly dialog = inject(MatDialog);
  private readonly auth = inject(AuthService);

  readonly canManage = this.auth.can('users.manage');
  readonly canManageTeam = this.auth.can('team.manage');
  readonly roles = ROLES;
  readonly role = roleInfo;
  readonly name = userDisplayName;
  readonly status = userStatus;

  readonly users = signal<AdminUser[]>([]);
  readonly stats = signal<UserStats | null>(null);
  readonly cards = computed(() => {
    const s = this.stats();
    if (!s) return [];
    return [
      { label: 'Clients', value: s.totalClients },
      { label: 'Nouveaux ce mois-ci', value: s.newThisMonth },
      { label: 'Clients suspendus', value: s.suspended },
      ...(s.team === null ? [] : [{ label: 'Membres de l\'équipe', value: s.team }]),
    ];
  });
  readonly total = signal(0);
  readonly page = signal(1);
  readonly loading = signal(false);
  readonly exporting = signal(false);
  readonly resendingId = signal<string | null>(null);
  readonly error = signal('');
  readonly search$ = new Subject<void>();

  filters: UserFilters = { ...NO_FILTER };
  pageSize = 20;
  private lastRequest = 0;

  constructor() {
    this.search$.pipe(debounceTime(350), takeUntilDestroyed()).subscribe(() => this.load(1));
  }

  ngOnInit() {
    this.load(1);
    this.loadStats();
  }

  setRole(value: string) {
    this.filters.type = value === 'team' ? 'team' : '';
    this.filters.role = value === 'team' ? '' : value;
    this.load(1);
  }

  onPage(event: PageEvent) {
    const resized = event.pageSize !== this.pageSize;
    this.pageSize = event.pageSize;
    this.load(resized ? 1 : event.pageIndex + 1);
  }

  reset() {
    this.filters = { ...NO_FILTER };
    this.load(1);
  }

  async load(page: number) {
    // Une réponse lente ne doit pas écraser celle d'une recherche plus récente.
    const request = ++this.lastRequest;
    this.loading.set(true);
    this.error.set('');
    this.page.set(page);
    try {
      const res = await firstValueFrom(this.service.list(this.filters, page, this.pageSize));
      if (request !== this.lastRequest) return;
      this.users.set(res.data);
      this.total.set(res.total);
    } catch {
      if (request === this.lastRequest) this.error.set('Impossible de charger les utilisateurs.');
    } finally {
      if (request === this.lastRequest) this.loading.set(false);
    }
  }

  async openCreate() {
    const created = await firstValueFrom(this.dialog.open(UserCreateDialogComponent, { width: '520px' }).afterClosed());
    if (created) {
      this.load(1);
      this.loadStats();
    }
  }

  async resendInvitation(user: AdminUser) {
    this.resendingId.set(user._id);
    try {
      const result = await firstValueFrom(this.service.sendAccessLink(user._id));
      // Fermer d'un clic à côté ferait perdre le lien à transmettre.
      this.dialog.open(UserInviteResultDialogComponent, {
        width: '520px', disableClose: true, data: { email: user.email, result }
      });
    } catch {
      /* erreur affichée par l'intercepteur */
    } finally {
      this.resendingId.set(null);
    }
  }

  async exportCsv() {
    this.exporting.set(true);
    try {
      const url = URL.createObjectURL(await firstValueFrom(this.service.exportCsv(this.filters)));
      const link = document.createElement('a');
      link.href = url;
      link.download = `utilisateurs-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      this.error.set('Export impossible.');
    } finally {
      this.exporting.set(false);
    }
  }

  private async loadStats() {
    try { this.stats.set(await firstValueFrom(this.service.stats())); } catch { /* la liste reste utilisable sans */ }
  }
}
