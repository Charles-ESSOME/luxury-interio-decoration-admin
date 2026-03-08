import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../config/api.config';
import { extractPagedPayload, PagedResponse } from '../utils/http-response.util';

export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
}

export interface Order {
  _id: string;
  userId: any;
  items: any[];
  shippingAddress: any;
  totalAmount: number;
  status: OrderStatus;
  isPaid: boolean;
  createdAt: string;
}

export type OrderListResponse = PagedResponse<Order>;

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private readonly baseUrl = apiUrl('/orders');

  constructor(private http: HttpClient) {}

  getOrders(status?: string, page = 1, limit = 20): Observable<OrderListResponse> {
    let url = `${this.baseUrl}?page=${page}&limit=${limit}`;
    if (status) url += `&status=${status}`;
    return this.http.get<unknown>(url).pipe(
      map((response) => extractPagedPayload<Order>(response, ['data', 'items', 'results', 'orders']))
    );
  }

  getOrderById(id: string): Observable<Order> {
    return this.http.get<Order>(`${this.baseUrl}/${id}`);
  }

  updateStatus(id: string, status: OrderStatus): Observable<Order> {
    return this.http.patch<Order>(`${this.baseUrl}/${id}/status`, { status });
  }

  addTracking(id: string, trackingNumber: string): Observable<Order> {
    return this.http.patch<Order>(`${this.baseUrl}/${id}/tracking`, { trackingNumber });
  }
}
