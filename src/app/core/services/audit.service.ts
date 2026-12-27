import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { roleInfo } from '../auth/permissions';
import { extractPagedPayload, PagedResponse } from '../utils/http-response.util';

export interface AuditEntry {
  _id: string;
  actorId: string;
  actorName: string;
  action: string;
  targetId?: string;
  targetName?: string;
  details?: Record<string, any>;
  createdAt: string;
}

export const AUDIT_ACTIONS: Record<string, { label: string; icon: string }> = {
  'user.created': { label: 'Compte créé', icon: 'person_add' },
  'user.updated': { label: 'Fiche modifiée', icon: 'edit' },
  'user.role_changed': { label: 'Rôle changé', icon: 'badge' },
  'user.suspended': { label: 'Compte suspendu', icon: 'block' },
  'user.reactivated': { label: 'Compte réactivé', icon: 'check_circle' },
  'user.sessions_revoked': { label: 'Appareils déconnectés', icon: 'logout' },
  'user.access_link_sent': { label: 'Lien d\'accès envoyé', icon: 'mail' },
  'users.exported': { label: 'Liste exportée', icon: 'download' },
};

const FIELD_LABELS: Record<string, string> = {
  firstName: 'prénom', lastName: 'nom', phone: 'téléphone', adminNotes: 'notes internes',
};

export function auditDetail({ action, details }: AuditEntry): string {
  if (!details) return '';
  switch (action) {
    case 'user.created': return roleInfo(details['role']).label;
    case 'user.updated': return (details['fields'] as string[]).map((f) => FIELD_LABELS[f] ?? f).join(', ');
    case 'user.role_changed': return `${roleInfo(details['from']).label} → ${roleInfo(details['to']).label}`;
    case 'user.suspended': return details['reason'] ?? '';
    case 'user.access_link_sent':
      return (details['kind'] === 'invitation' ? 'Invitation' : 'Réinitialisation du mot de passe')
        + (details['emailSent'] ? '' : ' (e-mail non parti)');
    case 'users.exported': return `${details['count']} compte(s)`;
    default: return '';
  }
}

@Injectable({ providedIn: 'root' })
export class AuditService {
  constructor(private http: HttpClient) {}

  list(action: string, page: number, limit = 20): Observable<PagedResponse<AuditEntry>> {
    return this.http
      .get<unknown>(apiUrl('/audit'), { params: { page, limit, ...(action ? { action } : {}) } })
      .pipe(map((response) => extractPagedPayload<AuditEntry>(response, ['data'])));
  }
}
