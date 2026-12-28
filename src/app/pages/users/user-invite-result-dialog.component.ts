import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { AccessLinkResult } from '../../core/services/user-management.service';
import { AccessLinkResultComponent } from './access-link-result.component';

@Component({
  selector: 'app-user-invite-result-dialog',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule, AccessLinkResultComponent],
  template: `
    <h2 mat-dialog-title>{{ data.result.emailSent ? 'Invitation renvoyée' : 'Invitation à transmettre' }}</h2>
    <mat-dialog-content>
      <app-access-link-result [result]="data.result" [email]="data.email" />
      <p class="mt-3 text-xs text-slate-500">L'ancien lien ne fonctionne plus.</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-flat-button mat-dialog-close>Terminer</button>
    </mat-dialog-actions>
  `
})
export class UserInviteResultDialogComponent {
  readonly data = inject<{ email: string; result: AccessLinkResult }>(MAT_DIALOG_DATA);
}
