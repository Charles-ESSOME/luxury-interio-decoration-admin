import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AUDIT_ACTIONS, AuditEntry, auditDetail } from '../../core/services/audit.service';

@Component({
  selector: 'app-audit-timeline',
  standalone: true,
  imports: [DatePipe, RouterLink, MatIconModule],
  template: `
    <ul class="divide-y divide-slate-100">
      @for (entry of entries(); track entry._id) {
        <li class="flex items-start gap-3 px-5 py-3">
          <mat-icon class="text-admin-accent shrink-0">{{ actions[entry.action]?.icon || 'info' }}</mat-icon>
          <div class="min-w-0 flex-1">
            <p class="text-sm text-slate-800">
              <span class="font-semibold">{{ actions[entry.action]?.label || entry.action }}</span>
              @if (showTarget() && entry.targetId) {
                · <a [routerLink]="['/users', entry.targetId]" class="text-admin-accent hover:underline">{{ entry.targetName }}</a>
              }
              @if (detail(entry); as text) { <span class="text-slate-500"> · {{ text }}</span> }
            </p>
            <p class="text-xs text-slate-500">par {{ entry.actorName }}, le {{ entry.createdAt | date:'dd/MM/yyyy à HH:mm' }}</p>
          </div>
        </li>
      }
    </ul>
  `
})
export class AuditTimelineComponent {
  readonly entries = input.required<AuditEntry[]>();
  readonly showTarget = input(false);
  readonly actions = AUDIT_ACTIONS;
  readonly detail = auditDetail;
}
