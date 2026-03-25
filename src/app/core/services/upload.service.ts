import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, lastValueFrom } from 'rxjs';
import { apiUrl } from '../config/api.config';

export interface UploadResponse {
  message: string;
  url: string;
  public_id: string;
}

@Injectable({
  providedIn: 'root'
})
export class UploadService {
  private readonly baseUrl = apiUrl('/uploads');

  constructor(private http: HttpClient) {}

  uploadFile(file: File): Observable<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<UploadResponse>(this.baseUrl, formData);
  }

  async uploadFileAsync(file: File): Promise<string> {
    const res = await lastValueFrom(this.uploadFile(file));
    return res.url;
  }
}
