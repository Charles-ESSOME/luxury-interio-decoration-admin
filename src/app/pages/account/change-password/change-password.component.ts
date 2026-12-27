import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { MessageModule } from 'primeng/message';
import { ButtonModule } from 'primeng/button';
import { PasswordModule } from 'primeng/password';
import { AuthService } from '../../../core/auth/auth.service';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  return group.get('newPassword')?.value === group.get('confirmation')?.value ? null : { mismatch: true };
}

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MessageModule, ButtonModule, PasswordModule],
  template: `
    <section class="account-card">
      <h1>Changer mon mot de passe</h1>
      <p class="hint">Vos autres appareils connectés seront déconnectés.</p>

      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="field">
          <label for="currentPassword">Mot de passe actuel</label>
          <p-password inputId="currentPassword" formControlName="currentPassword" [feedback]="false" [toggleMask]="true"
            autocomplete="current-password" styleClass="w-full" inputStyleClass="w-full"></p-password>
        </div>

        <div class="field">
          <label for="newPassword">Nouveau mot de passe</label>
          <p-password inputId="newPassword" formControlName="newPassword" [feedback]="false" [toggleMask]="true"
            autocomplete="new-password" styleClass="w-full" inputStyleClass="w-full"></p-password>
          <small [class.field-error]="form.controls.newPassword.touched && form.controls.newPassword.invalid">Entre 10 et 64 caractères</small>
        </div>

        <div class="field">
          <label for="confirmation">Confirmer le nouveau mot de passe</label>
          <p-password inputId="confirmation" formControlName="confirmation" [feedback]="false" [toggleMask]="true"
            autocomplete="new-password" styleClass="w-full" inputStyleClass="w-full"></p-password>
          <small *ngIf="form.controls.confirmation.touched && form.hasError('mismatch')" class="field-error">Les deux mots de passe sont différents</small>
        </div>

        <p-message *ngIf="error" severity="error">{{ error }}</p-message>
        <p-message *ngIf="success" severity="success">Votre mot de passe a été changé.</p-message>

        <button pButton type="submit" [disabled]="form.invalid || isSubmitting" [loading]="isSubmitting"
          label="Changer le mot de passe"></button>
      </form>
    </section>
  `,
  styles: [`
    .account-card {
      max-width: 480px;
      padding: 1.5rem;
      border-radius: 12px;
      border: 1px solid var(--border-default);
      background: var(--surface);
    }
    h1 { margin: 0; font-size: 1.5rem; color: var(--text-primary); }
    .hint { margin: 0.35rem 0 1.25rem; color: var(--text-muted); }
    form { display: grid; gap: 1rem; }
    .field { display: grid; gap: 0.35rem; }
    .field label { font-size: 0.9rem; font-weight: 600; color: var(--text-secondary); }
    small { font-size: 0.8rem; color: var(--text-muted); }
    small.field-error { color: #dc2626; }
  `]
})
export class ChangePasswordComponent {
  readonly form;

  isSubmitting = false;
  success = false;
  error?: string;

  constructor(
    fb: FormBuilder,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {
    this.form = fb.nonNullable.group(
      {
        currentPassword: ['', Validators.required],
        newPassword: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(64)]],
        confirmation: ['', Validators.required]
      },
      { validators: passwordsMatch }
    );
  }

  async submit(): Promise<void> {
    if (this.form.invalid || this.isSubmitting) return;

    this.error = undefined;
    this.success = false;
    this.isSubmitting = true;

    const { currentPassword, newPassword } = this.form.getRawValue();

    try {
      await firstValueFrom(this.authService.changePassword(currentPassword, newPassword));
      this.form.reset();
      this.success = true;
    } catch (err: any) {
      const message = err?.error?.message;
      this.error = (Array.isArray(message) ? message.join(', ') : message) || 'Le mot de passe n\'a pas pu être changé. Réessayez.';
    } finally {
      this.isSubmitting = false;
      this.cdr.markForCheck();
    }
  }
}
