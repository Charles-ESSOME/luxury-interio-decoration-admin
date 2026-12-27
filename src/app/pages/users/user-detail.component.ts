import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MessageService } from 'primeng/api';
import { firstValueFrom, Observable } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { roleInfo, ROLES, UserRole } from '../../core/auth/permissions';
import { AccessLinkResult, UserDetail, userDisplayName, UserManagementService, userStatus } from '../../core/services/user-management.service';
import { AuditTimelineComponent } from '../audit/audit-timeline.component';
import { AccessLinkResultComponent } from './access-link-result.component';
import { UserSuspendDialogComponent } from './user-suspend-dialog.component';

const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente', confirmed: 'Confirmée', shipped: 'Expédiée', delivered: 'Livrée', cancelled: 'Annulée',
  refunded: 'Remboursée', completed: 'Terminée', no_show: 'Absent', cancel_requested: 'Annulation demandée',
};

@Component({
  selector: 'app-user-detail',
  standalone: true,
  imports: [
    DatePipe, DecimalPipe, ReactiveFormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatSelectModule, AuditTimelineComponent, AccessLinkResultComponent
  ],
  template: `
    <div class="space-y-6">
      <a routerLink="/users" class="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-admin-accent">
        <mat-icon class="text-base h-5 w-5">arrow_back</mat-icon> Retour aux utilisateurs
      </a>

      @if (error()) { <div role="alert" class="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100">{{ error() }}</div> }

      @if (detail(); as d) {
        <header>
          <div class="flex items-center gap-3 flex-wrap">
            <h1 class="text-3xl font-bold text-slate-800">{{ name() }}</h1>
            <span class="px-3 py-1 rounded-full text-xs font-semibold" [class]="role(d.user.role).badge">{{ role(d.user.role).label }}</span>
            <span class="px-3 py-1 rounded-full text-xs font-semibold" [class]="status(d.user).badge">{{ status(d.user).label }}</span>
          </div>
          <p class="text-slate-500 mt-1">{{ d.user.email }}@if (d.user.googleId) { · connecté avec Google }</p>
          @if (!d.user.isActive && d.user.suspendedReason) {
            <p class="mt-2 text-sm text-red-700">Motif de la suspension : {{ d.user.suspendedReason }}</p>
          }
        </header>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <p class="text-sm text-slate-500">Total des commandes</p>
            <p class="text-2xl font-bold text-slate-800 mt-1">{{ d.stats.totalSpent | number:'1.0-0' }} FCFA</p>
            <p class="text-xs text-slate-500">hors annulées et remboursées</p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <p class="text-sm text-slate-500">Commandes</p>
            <p class="text-2xl font-bold text-slate-800 mt-1">{{ d.stats.orders }}</p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <p class="text-sm text-slate-500">Réservations</p>
            <p class="text-2xl font-bold text-slate-800 mt-1">{{ d.stats.bookings }}</p>
          </div>
          <div class="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
            <p class="text-sm text-slate-500">Avoir</p>
            <p class="text-2xl font-bold text-slate-800 mt-1">{{ d.user.creditBalance || 0 | number:'1.0-0' }} FCFA</p>
            @if (canSeeReferrals) {
              <a [routerLink]="['/referrals/referrers', d.user._id]" class="text-xs text-admin-accent hover:underline">Voir ses parrainages</a>
            }
          </div>
        </div>

        <div class="grid lg:grid-cols-3 gap-6 items-start">
          <div class="lg:col-span-2 space-y-6">
            <section class="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
              <h2 class="text-xl font-bold text-slate-800 mb-4">Coordonnées</h2>
              <form [formGroup]="form" (ngSubmit)="save()" class="grid sm:grid-cols-2 gap-4">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>Prénom</mat-label><input matInput formControlName="firstName" maxlength="50">
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>Nom</mat-label><input matInput formControlName="lastName" maxlength="50">
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>Téléphone</mat-label><input matInput type="tel" formControlName="phone" maxlength="30">
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" class="sm:col-span-2">
                  <mat-label>Notes internes (jamais visibles par la personne)</mat-label>
                  <textarea matInput rows="3" formControlName="adminNotes" maxlength="2000"></textarea>
                </mat-form-field>
                @if (canManage) {
                  <div class="sm:col-span-2 flex justify-end">
                    <button mat-flat-button type="submit" [disabled]="form.invalid || form.pristine || busy()">Enregistrer</button>
                  </div>
                }
              </form>
            </section>

            <section class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <h2 class="p-5 text-xl font-bold text-slate-800 border-b border-slate-100">Dernières commandes</h2>
              <ul class="divide-y divide-slate-100">
                @for (order of d.recentOrders; track order._id) {
                  <li class="flex items-center gap-4 px-5 py-3 text-sm">
                    @if (canSeeOrders) {
                      <a [routerLink]="['/orders', order._id]" class="text-admin-accent hover:underline">#{{ order._id.slice(-6).toUpperCase() }}</a>
                    } @else { <span>#{{ order._id.slice(-6).toUpperCase() }}</span> }
                    <span class="text-slate-500">{{ order.createdAt | date:'dd/MM/yyyy' }}</span>
                    <span class="text-slate-500">{{ statusLabels[order.status] || order.status }}</span>
                    <span class="ml-auto font-semibold text-slate-800">{{ order.totalAmount | number:'1.0-0' }} FCFA</span>
                  </li>
                } @empty { <li class="p-6 text-center text-sm text-slate-500">Aucune commande.</li> }
              </ul>
            </section>

            <section class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <h2 class="p-5 text-xl font-bold text-slate-800 border-b border-slate-100">Dernières réservations</h2>
              <ul class="divide-y divide-slate-100">
                @for (booking of d.recentBookings; track booking._id) {
                  <li class="flex items-center gap-4 px-5 py-3 text-sm">
                    <span class="font-medium text-slate-800">{{ booking.serviceId?.name || 'Service supprimé' }}</span>
                    <span class="text-slate-500">{{ booking.slotDate | date:'dd/MM/yyyy' }} à {{ booking.slotTime }}</span>
                    <span class="ml-auto text-slate-500">{{ statusLabels[booking.status] || booking.status }}</span>
                  </li>
                } @empty { <li class="p-6 text-center text-sm text-slate-500">Aucune réservation.</li> }
              </ul>
            </section>
          </div>

          <div class="space-y-6">
            <section class="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-4">
              <h2 class="text-xl font-bold text-slate-800">Accès</h2>
              <dl class="text-sm space-y-1">
                <div class="flex justify-between"><dt class="text-slate-500">Inscrit le</dt><dd>{{ d.user.createdAt | date:'dd/MM/yyyy' }}</dd></div>
                <div class="flex justify-between"><dt class="text-slate-500">Dernière connexion</dt><dd>{{ (d.user.lastLoginAt | date:'dd/MM/yyyy à HH:mm') || 'Pas encore connue' }}</dd></div>
              </dl>

              @if (canManageTeam && !isSelf()) {
                <mat-form-field appearance="outline" class="w-full" subscriptSizing="dynamic">
                  <mat-label>Rôle</mat-label>
                  <mat-select [value]="selectedRole()" (valueChange)="selectedRole.set($event)" [disabled]="busy()">
                    @for (r of roles; track r.value) { <mat-option [value]="r.value">{{ r.label }}</mat-option> }
                  </mat-select>
                  <mat-hint>{{ role(selectedRole()).description }}</mat-hint>
                </mat-form-field>
                @if (selectedRole() !== d.user.role) {
                  <div class="flex gap-2 pt-1">
                    <button mat-flat-button (click)="changeRole()" [disabled]="busy()">Changer le rôle</button>
                    <button mat-button (click)="selectedRole.set(d.user.role)">Annuler</button>
                  </div>
                }
              }

              @if (isSelf()) {
                <p class="text-sm text-slate-500">C'est votre compte : un autre administrateur doit changer votre rôle ou votre statut.</p>
              } @else if (canManage) {
                <div class="grid gap-2">
                  @if (d.user.isActive) {
                    <button mat-stroked-button (click)="sendLink()" [disabled]="busy()">
                      <mat-icon>mail</mat-icon> {{ d.user.invitedAt ? 'Renvoyer l\\'invitation' : 'Réinitialiser l\\'accès' }}
                    </button>
                    @if (link(); as res) { <app-access-link-result [result]="res" [email]="d.user.email" /> }
                    <button mat-stroked-button (click)="revoke()" [disabled]="busy()"><mat-icon>logout</mat-icon> Déconnecter partout</button>
                    <button mat-stroked-button class="danger" (click)="suspend()" [disabled]="busy()"><mat-icon>block</mat-icon> Suspendre le compte</button>
                  } @else {
                    <button mat-flat-button (click)="reactivate()" [disabled]="busy()"><mat-icon>check_circle</mat-icon> Réactiver le compte</button>
                  }
                </div>
              }
            </section>

            <section class="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <h2 class="p-5 text-xl font-bold text-slate-800 border-b border-slate-100">Actions de l'équipe</h2>
              @if (d.activity.length) {
                <app-audit-timeline [entries]="d.activity" />
              } @else { <p class="p-6 text-center text-sm text-slate-500">Aucune action sur ce compte.</p> }
            </section>
          </div>
        </div>
      } @else if (!error()) {
        <div class="p-12 text-center"><mat-icon class="animate-spin text-admin-accent" aria-label="Chargement">sync</mat-icon></div>
      }
    </div>
  `,
  styles: [`
    .danger { --mat-button-outlined-label-text-color: #b91c1c; --mat-button-outlined-outline-color: #fca5a5; }
    :host-context([data-theme='dark']) .danger { --mat-button-outlined-label-text-color: #fca5a5; --mat-button-outlined-outline-color: #7f1d1d; }
  `]
})
export class UserDetailComponent implements OnInit {
  private readonly service = inject(UserManagementService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(MessageService);
  private readonly auth = inject(AuthService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;

  readonly canManage = this.auth.can('users.manage');
  readonly canManageTeam = this.auth.can('team.manage');
  readonly canSeeOrders = this.auth.can('orders.manage');
  readonly canSeeReferrals = this.auth.can('referrals.manage');
  readonly roles = ROLES;
  readonly role = roleInfo;
  readonly status = userStatus;
  readonly statusLabels = STATUS_LABELS;

  readonly detail = signal<UserDetail | null>(null);
  readonly name = computed(() => (this.detail() ? userDisplayName(this.detail()!.user) : ''));
  readonly isSelf = computed(() => this.detail()?.user._id === this.auth.user()?.id);
  readonly selectedRole = signal<UserRole>('client');
  readonly link = signal<AccessLinkResult | null>(null);
  readonly busy = signal(false);
  readonly error = signal('');

  readonly form = inject(FormBuilder).nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    phone: [''],
    adminNotes: [''],
  });

  ngOnInit() {
    if (!this.canManage) this.form.disable();
    return this.load();
  }

  async load() {
    this.error.set('');
    try {
      const detail = await firstValueFrom(this.service.detail(this.id));
      this.detail.set(detail);
      this.selectedRole.set(detail.user.role);
      // Une action (suspension, rôle…) ne doit pas effacer une saisie en cours.
      if (this.form.pristine) this.fillForm(detail);
    } catch {
      this.error.set('Impossible de charger cette fiche.');
    }
  }

  async save() {
    if (this.form.invalid) return;
    const saved = await this.run(this.service.update(this.id, this.form.getRawValue()), 'Fiche enregistrée');
    if (saved) {
      this.form.markAsPristine();
      await this.load();
    }
  }

  async changeRole() {
    const role = this.selectedRole();
    if (await this.run(this.service.updateRole(this.id, role), `Nouveau rôle : ${roleInfo(role).label}`)) await this.load();
  }

  async suspend() {
    const reason = await firstValueFrom(
      this.dialog.open(UserSuspendDialogComponent, { width: '480px', data: this.name() }).afterClosed()
    );
    if (reason === undefined) return;
    if (await this.run(this.service.updateStatus(this.id, false, reason), 'Compte suspendu')) {
      this.link.set(null);
      await this.load();
    }
  }

  async reactivate() {
    if (await this.run(this.service.updateStatus(this.id, true), 'Compte réactivé')) await this.load();
  }

  async revoke() {
    if (await this.run(this.service.revokeSessions(this.id), 'Appareils déconnectés')) await this.load();
  }

  async sendLink() {
    const res = await this.run(this.service.sendAccessLink(this.id));
    if (res) {
      this.link.set(res);
      await this.load();
    }
  }

  private fillForm({ user }: UserDetail) {
    this.form.reset({
      firstName: user.profile?.firstName ?? '',
      lastName: user.profile?.lastName ?? '',
      phone: user.profile?.phone ?? '',
      adminNotes: user.adminNotes ?? '',
    });
  }

  /** Les erreurs sont affichées par l'intercepteur ; on renvoie alors null. */
  private async run<T>(request: Observable<T>, success?: string): Promise<T | null> {
    this.busy.set(true);
    try {
      const result = await firstValueFrom(request);
      if (success) this.toast.add({ severity: 'success', summary: success, life: 3000 });
      return result;
    } catch {
      return null;
    } finally {
      this.busy.set(false);
    }
  }
}
