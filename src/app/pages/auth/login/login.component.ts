import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MessageModule } from 'primeng/message';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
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
            <div class="brand-badge">
              <i class="pi pi-shield"></i>
            </div>
            <div>
              <h1>Admin Luxury</h1>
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
      background:
        radial-gradient(900px circle at top right, rgba(14, 116, 144, 0.2), transparent 50%),
        linear-gradient(140deg, #ecfeff 0%, #f8fafc 55%, #eff6ff 100%);
    }
    .login-card {
      width: min(100%, 430px);
      border-radius: 18px;
      border: 1px solid #dbeafe;
      box-shadow: 0 20px 50px rgba(15, 23, 42, 0.12);
    }
    .login-header {
      display: flex;
      align-items: center;
      gap: 0.9rem;
      padding: 1.5rem 1.5rem 0;
    }
    .brand-badge {
      width: 2.7rem;
      height: 2.7rem;
      border-radius: 0.75rem;
      display: grid;
      place-items: center;
      color: #fff;
      background: linear-gradient(135deg, #0369a1, #1d4ed8);
    }
    h1 {
      margin: 0;
      font-size: 1.35rem;
      color: #0f172a;
    }
    p {
      margin: 0.2rem 0 0;
      font-size: 0.9rem;
      color: #64748b;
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
      color: #334155;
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
    private router: Router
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
      await this.router.navigate(['/dashboard']);
    } catch (err: any) {
      this.error = err?.error?.message || err?.message || 'Connexion impossible. Vérifiez vos identifiants.';
    } finally {
      this.isSubmitting = false;
    }
  }
}
