import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { ROLES, roleInfo, UserRole } from '../../core/auth/permissions';
import { AccessLinkResult, UserManagementService } from '../../core/services/user-management.service';
import { AccessLinkResultComponent } from './access-link-result.component';

@Component({
  selector: 'app-user-create-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    AccessLinkResultComponent
  ],
  template: `
    @if (result(); as res) {
      <h2 mat-dialog-title>Compte créé</h2>
      <mat-dialog-content>
        <app-access-link-result [result]="res" [email]="form.controls.email.value" />
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-flat-button (click)="close()">Terminer</button>
      </mat-dialog-actions>
    } @else {
      <h2 mat-dialog-title>Nouvel utilisateur</h2>
      <form [formGroup]="form" (ngSubmit)="submit()">
        <mat-dialog-content><div class="grid gap-4">
          <p class="text-sm text-slate-500">La personne recevra un e-mail pour choisir son mot de passe.</p>
          <div class="grid sm:grid-cols-2 gap-4">
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>Prénom</mat-label><input matInput formControlName="firstName" maxlength="50">
            </mat-form-field>
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>Nom</mat-label><input matInput formControlName="lastName" maxlength="50">
            </mat-form-field>
          </div>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>E-mail</mat-label><input matInput type="email" formControlName="email">
            <mat-error>Adresse e-mail invalide</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Téléphone (facultatif)</mat-label><input matInput type="tel" formControlName="phone" maxlength="30">
          </mat-form-field>
          @if (roles.length > 1) {
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>Rôle</mat-label>
              <mat-select formControlName="role">
                @for (role of roles; track role.value) { <mat-option [value]="role.value">{{ role.label }}</mat-option> }
              </mat-select>
              <mat-hint>{{ info(form.controls.role.value).description }}</mat-hint>
            </mat-form-field>
          }
          @if (error()) { <p role="alert" class="text-sm text-red-600">{{ error() }}</p> }
        </div></mat-dialog-content>
        <mat-dialog-actions align="end">
          <button mat-button type="button" mat-dialog-close>Annuler</button>
          <button mat-flat-button type="submit" [disabled]="form.invalid || saving()">Créer et inviter</button>
        </mat-dialog-actions>
      </form>
    }
  `
})
export class UserCreateDialogComponent {
  private readonly users = inject(UserManagementService);
  private readonly dialogRef = inject(MatDialogRef<UserCreateDialogComponent, boolean>);

  readonly roles = inject(AuthService).can('team.manage') ? ROLES : ROLES.filter((r) => r.value === 'client');
  readonly info = roleInfo;
  readonly saving = signal(false);
  readonly error = signal('');
  readonly result = signal<AccessLinkResult | null>(null);
  readonly form = inject(FormBuilder).nonNullable.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    role: ['client' as UserRole, Validators.required],
  });

  async submit() {
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      const { phone, ...rest } = this.form.getRawValue();
      const res = await firstValueFrom(this.users.create({ ...rest, ...(phone ? { phone } : {}) }));
      // Fermer d'un clic à côté ferait perdre le lien d'invitation.
      this.dialogRef.disableClose = true;
      this.result.set(res);
    } catch (err: any) {
      const message = err?.error?.message;
      this.error.set((Array.isArray(message) ? message.join(', ') : message) || 'Le compte n\'a pas pu être créé.');
    } finally {
      this.saving.set(false);
    }
  }

  close() { this.dialogRef.close(true); }
}
