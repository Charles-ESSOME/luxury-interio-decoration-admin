import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { extractArrayPayload } from '../utils/http-response.util';

export enum BookingStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed',
}

export interface Booking {
  _id: string;
  clientName: string;
  clientEmail?: string;
  clientPhone: string;
  serviceId: any;
  slotDate: string;
  slotTime: string;
  durationMin: number;
  status: BookingStatus;
  notes?: string;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private readonly baseUrl = apiUrl('/bookings');

  constructor(private http: HttpClient) {}

  getBookings(date?: string, status?: string): Observable<Booking[]> {
    let url = this.baseUrl;
    const params = [];
    if (date) params.push(`date=${date}`);
    if (status) params.push(`status=${status}`);
    if (params.length > 0) url += `?${params.join('&')}`;

    return this.http.get<unknown>(url).pipe(
      map((response) => extractArrayPayload<Booking>(response, ['data', 'items', 'results', 'bookings']))
    );
  }

  updateStatus(id: string, status: BookingStatus): Observable<Booking> {
    return this.http.patch<Booking>(`${this.baseUrl}/${id}/status`, { status });
  }

  deleteBooking(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
