import { Component, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AccessLinkResult } from '../../core/services/user-management.service';

/** Dit si l'e-mail est parti et, pour une invitation, donne le lien à transmettre soi-même. */
@Component({
  selector: 'app-access-link-result',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  template: `
    @let res = result();
    <div class="space-y-3" role="status">
      <p class="text-sm" [class]="res.emailSent ? 'text-green-700' : 'text-amber-700'">
        @if (res.emailSent) {
          L'e-mail est parti vers {{ email() }}.
        } @else if (res.activationUrl) {
          L'e-mail n'a pas pu être envoyé. Transmettez ce lien vous-même à {{ email() }}.
        } @else {
          L'e-mail n'a pas pu être envoyé à {{ email() }}. Vérifiez la configuration des e-mails.
        }
      </p>
      @if (res.activationUrl) {
        <div class="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
          <input readonly class="min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none" aria-label="Lien d'activation"
            [value]="res.activationUrl" (focus)="select($event)">
          <button mat-button type="button" (click)="copy(res.activationUrl)">
            <mat-icon>{{ copied() ? 'check' : 'content_copy' }}</mat-icon> {{ copied() ? 'Copié' : 'Copier' }}
          </button>
        </div>
        <p class="text-xs text-slate-500">Lien personnel, valable 72 heures et utilisable une seule fois.</p>
      }
    </div>
  `
})
export class AccessLinkResultComponent {
  readonly result = input.required<AccessLinkResult>();
  readonly email = input.required<string>();
  readonly copied = signal(false);

  select(event: Event) { (event.target as HTMLInputElement).select(); }

  async copy(url: string) {
    await navigator.clipboard.writeText(url);
    this.copied.set(true);
  }
}
