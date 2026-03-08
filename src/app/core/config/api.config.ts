import { environment } from '../../../environments/environment';

const normalizedApiBase = environment.apiBaseUrl.replace(/\/$/, '');

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedApiBase}${normalizedPath}`;
}
