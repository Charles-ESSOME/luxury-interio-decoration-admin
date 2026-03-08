import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { apiUrl } from '../config/api.config';

export interface DashboardStats {
  totalRevenue: number;
  monthlyOrders: number;
  monthlyBookings: number;
  totalProducts: number;
  recentOrders: any[];
  nextBookings: any[];
  lastUpdated: string;
}

@Injectable({
  providedIn: 'root'
})
export class StatsService {
  private readonly baseUrl = apiUrl('/admin');

  constructor(private http: HttpClient) {}

  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.baseUrl}/dashboard/stats`);
  }
}
