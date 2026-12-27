import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

/** Renvoie le motif (éventuellement vide) si la suspension est confirmée, sinon undefined. */
@Component({
  selector: 'app-user-suspend-dialog',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>Suspendre {{ name }} ?</h2>
    <mat-dialog-content><div class="grid gap-4">
      <p class="text-sm text-slate-500">La personne est déconnectée tout de suite et ne peut plus se connecter. Vous pourrez réactiver le compte à tout moment.</p>
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>Motif (visible par l'équipe seulement)</mat-label>
        <textarea matInput rows="2" maxlength="300" [(ngModel)]="reason"></textarea>
      </mat-form-field>
    </div></mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-flat-button (click)="dialogRef.close(reason.trim())">Suspendre</button>
    </mat-dialog-actions>
  `
})
export class UserSuspendDialogComponent {
  readonly name = inject<string>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<UserSuspendDialogComponent, string>);
  reason = '';
}
