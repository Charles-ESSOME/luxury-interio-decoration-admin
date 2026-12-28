import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MessageModule } from 'primeng/message';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { isMissingChunk } from '../../../core/utils/stale-version';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MessageModule,
    ButtonModule,
    CardModule,
    InputTextModule,
    PasswordModule
  ],
  template: `
    <div class="login-shell">
      <p-card styleClass="login-card">
        <ng-template pTemplate="header">
          <div class="login-header">
            <img src="brand/logo_lunea.jpg" alt="LUNÉA — Plus qu'une boutique, une expérience" width="1535" height="1024" class="brand-logo">
            <div>
              <h1>Administration</h1>
              <p>Connexion sécurisée</p>
            </div>
          </div>
        </ng-template>

        <form [formGroup]="form" (ngSubmit)="submit()" class="login-form">
          <div class="field">
            <label for="email">Email</label>
            <input id="email" pInputText type="email" formControlName="email" autocomplete="username" class="w-full" />
            <small *ngIf="form.get('email')?.touched && form.get('email')?.invalid" class="field-error">Email invalide</small>
          </div>

          <div class="field">
            <label for="password">Mot de passe</label>
            <p-password
              inputId="password"
              formControlName="password"
              [feedback]="false"
              [toggleMask]="true"
              autocomplete="current-password"
              styleClass="w-full"
              inputStyleClass="w-full"
            ></p-password>
            <small *ngIf="form.get('password')?.touched && form.get('password')?.invalid" class="field-error">Mot de passe requis</small>
          </div>

          <p-message *ngIf="error" severity="error">{{ error }}</p-message>

          <button
            pButton
            type="submit"
            class="w-full"
            [disabled]="form.invalid || isSubmitting"
            [loading]="isSubmitting"
            icon="pi pi-sign-in"
            label="Se connecter"
          ></button>
        </form>
      </p-card>
    </div>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; }
    .login-shell {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 1rem;
      background: linear-gradient(140deg, #58071D 0%, #3A000C 55%, #28000A 100%);
    }
    .login-card {
      width: min(100%, 430px);
      border-radius: 18px;
      border: 1px solid rgba(219, 177, 104, 0.4);
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
    }
    .login-header {
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
      text-align: center;
      padding: 1.5rem 1.5rem 0;
    }
    .brand-logo {
      width: 100%;
      height: auto;
      border-radius: 12px;
    }
    h1 {
      margin: 0;
      font-size: 1.35rem;
      color: var(--text-primary);
    }
    p {
      margin: 0.2rem 0 0;
      font-size: 0.9rem;
      color: var(--text-muted);
    }
    .login-form {
      display: grid;
      gap: 1rem;
      padding: 1.25rem 1.5rem 1.5rem;
    }
    .field {
      display: grid;
      gap: 0.35rem;
    }
    .field label {
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--text-secondary);
    }
    .field-error {
      color: #dc2626;
      font-size: 0.8rem;
    }
  `]
})
export class LoginComponent {
  readonly form;

  isSubmitting = false;
  error?: string;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  async submit(): Promise<void> {
    if (this.form.invalid || this.isSubmitting) return;

    this.error = undefined;
    this.isSubmitting = true;

    const payload = this.form.getRawValue() as { email: string; password: string };

    try {
      await firstValueFrom(this.authService.login(payload));
      await this.router.navigateByUrl(this.authService.homeUrl());
    } catch (err: any) {
      this.error = isMissingChunk(err)
        ? 'L\'admin vient d\'être mis à jour. Rechargez la page.'
        : err?.error?.message || err?.message || 'Connexion impossible. Vérifiez vos identifiants.';
    } finally {
      this.isSubmitting = false;
      // Application sans zone.js : sans cet appel, le message d'erreur ne s'affiche pas
      this.cdr.markForCheck();
    }
  }
}
