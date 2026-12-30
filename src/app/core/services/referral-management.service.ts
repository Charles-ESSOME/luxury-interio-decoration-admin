import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { apiUrl } from '../config/api.config';

export type ReferralStatus = 'pending' | 'validated' | 'cancelled';

export interface ReferralRow {
  _id: string;
  createdAt: string;
  referrerId: { _id: string; email: string; profile?: { firstName?: string; lastName?: string }; referralCode?: string } | null;
  refereeName?: string;
  refereeEmail?: string;
  code: string;
  orderId: string;
  orderAmount: number;
  bonusPercent: number;
  bonusAmount: number;
  status: ReferralStatus;
  history: { status: ReferralStatus; at: string; actor: string; reason?: string }[];
}

export interface ReferralList {
  data: ReferralRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** Client rattaché à un parrain, même s'il n'a pas encore commandé. */
export interface ReferralLink {
  id: string;
  name: string;
  email: string;
  date: string;
  hasOrdered: boolean;
  referrer: { id: string; name: string; code?: string } | null;
}

export interface ReferralLinkList {
  data: ReferralLink[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ReferralStats {
  monthRevenue: number;
  monthOrders: number;
  pendingBonus: number;
  pendingCount: number;
  validatedBonus: number;
  validatedCount: number;
  creditOutstanding: number;
  topReferrers: { id: string; name: string; email: string; code?: string; orders: number; revenue: number; bonus: number }[];
}

export interface ReferralSettings {
  enabled: boolean;
  bonusPercent: number;
  firstOrderOnly: boolean;
  trackingDays: number;
}

export interface CreditTransaction {
  _id: string;
  createdAt: string;
  type: string;
  amount: number;
  balanceAfter: number;
  note?: string;
  actor: string;
}

export interface ReferrerDetail {
  user: {
    id: string;
    email: string;
    profile?: { firstName?: string; lastName?: string; phone?: string };
    referralCode?: string;
    referralActive: boolean;
    creditBalance: number;
  };
  referredAccounts: number;
  totals: { pending: number; validated: number; cancelled: number };
  referrals: ReferralRow[];
  transactions: CreditTransaction[];
}

export interface ReferralFilters {
  status?: string;
  referrerId?: string;
  from?: string;
  to?: string;
}

@Injectable({ providedIn: 'root' })
export class ReferralManagementService {
  private readonly baseUrl = apiUrl('/referrals/admin');

  constructor(private http: HttpClient) {}

  private params(filters: ReferralFilters, extra: Record<string, string | number> = {}): HttpParams {
    let params = new HttpParams();
    for (const [k, v] of Object.entries({ ...filters, ...extra })) {
      if (v !== undefined && v !== null && v !== '') params = params.set(k, String(v));
    }
    return params;
  }

  getStats(): Observable<ReferralStats> {
    return this.http.get<ReferralStats>(`${this.baseUrl}/stats`);
  }

  list(filters: ReferralFilters, page: number, limit = 20): Observable<ReferralList> {
    return this.http.get<ReferralList>(this.baseUrl, { params: this.params(filters, { page, limit }) });
  }

  listLinks(page: number, limit = 10): Observable<ReferralLinkList> {
    return this.http.get<ReferralLinkList>(`${this.baseUrl}/links`, { params: this.params({}, { page, limit }) });
  }

  exportCsv(filters: ReferralFilters): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/export`, { params: this.params(filters), responseType: 'blob' });
  }

  getReferrer(userId: string): Observable<ReferrerDetail> {
    return this.http.get<ReferrerDetail>(`${this.baseUrl}/referrers/${userId}`);
  }

  adjustCredit(userId: string, amount: number, reason: string) {
    return this.http.patch<{ balance: number }>(`${this.baseUrl}/referrers/${userId}/credit`, { amount, reason });
  }

  toggleCode(userId: string, active: boolean) {
    return this.http.patch<{ referralActive: boolean }>(`${this.baseUrl}/referrers/${userId}/toggle-code`, { active });
  }

  cancel(id: string, reason: string) {
    return this.http.patch(`${this.baseUrl}/${id}/cancel`, { reason });
  }

  getSettings(): Observable<ReferralSettings> {
    return this.http.get<ReferralSettings>(`${this.baseUrl}/settings`);
  }

  updateSettings(dto: Partial<ReferralSettings>): Observable<ReferralSettings> {
    return this.http.put<ReferralSettings>(`${this.baseUrl}/settings`, dto);
  }
}

export const REFERRAL_STATUS_LABEL: Record<string, string> = {
  pending: 'En attente',
  validated: 'Validé',
  cancelled: 'Annulé'
};

export const REFERRAL_STATUS_CLASS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700',
  validated: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-600'
};

export const CREDIT_TYPE_LABEL: Record<string, string> = {
  referral_bonus: 'Bonus de parrainage',
  referral_reversal: 'Bonus repris',
  order_payment: 'Utilisé sur une commande',
  order_refund: 'Avoir restitué',
  admin_adjustment: 'Ajustement admin'
};
