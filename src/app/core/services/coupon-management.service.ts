import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { extractArrayPayload } from '../utils/http-response.util';

export interface Coupon {
    _id: string;
    code: string;
    type: 'percent' | 'fixed';
    value: number;
    minOrder: number;
    maxUses: number;
    usedCount: number;
    expiresAt?: string;
    isActive: boolean;
}

@Injectable({ providedIn: 'root' })
export class CouponManagementService {
    private readonly baseUrl = apiUrl('/coupons');

    constructor(private http: HttpClient) { }

    getCoupons(): Observable<Coupon[]> {
        return this.http.get<unknown>(this.baseUrl).pipe(
            map((response) => extractArrayPayload<Coupon>(response, ['data', 'items', 'results', 'coupons']))
        );
    }

    createCoupon(dto: Partial<Coupon>): Observable<Coupon> {
        return this.http.post<Coupon>(this.baseUrl, dto);
    }

    updateCoupon(id: string, dto: Partial<Coupon>): Observable<Coupon> {
        return this.http.patch<Coupon>(`${this.baseUrl}/${id}`, dto);
    }

    toggleActive(id: string): Observable<Coupon> {
        return this.http.patch<Coupon>(`${this.baseUrl}/${id}/toggle-active`, {});
    }

    deleteCoupon(id: string): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${id}`);
    }
}
