export interface PagedResponse<T> {
  data: T[];
  total: number;
  page: number;
  totalPages: number;
}

type GenericObject = Record<string, unknown>;

const DEFAULT_ARRAY_KEYS = [
  'data',
  'items',
  'results',
  'users',
  'orders',
  'bookings',
  'products',
  'coupons'
];

function asObject(value: unknown): GenericObject | null {
  return value && typeof value === 'object' ? (value as GenericObject) : null;
}

export function extractArrayPayload<T>(payload: unknown, keys: string[] = DEFAULT_ARRAY_KEYS): T[] {
  if (Array.isArray(payload)) {
    return payload as T[];
  }

  const obj = asObject(payload);
  if (!obj) return [];

  for (const key of keys) {
    const candidate = obj[key];
    if (Array.isArray(candidate)) {
      return candidate as T[];
    }
  }

  const nestedData = asObject(obj['data']);
  if (nestedData) {
    for (const key of keys) {
      const candidate = nestedData[key];
      if (Array.isArray(candidate)) {
        return candidate as T[];
      }
    }
  }

  return [];
}

export function extractPagedPayload<T>(payload: unknown, keys?: string[]): PagedResponse<T> {
  const obj = asObject(payload);
  const data = extractArrayPayload<T>(payload, keys);

  if (!obj) {
    return {
      data,
      total: data.length,
      page: 1,
      totalPages: 1
    };
  }

  const meta = asObject(obj['meta']);
  const total = Number(obj['total'] ?? meta?.['total'] ?? data.length) || data.length;
  const page = Number(obj['page'] ?? meta?.['page'] ?? 1) || 1;
  const totalPages = Number(obj['totalPages'] ?? meta?.['totalPages'] ?? 1) || 1;

  return { data, total, page, totalPages };
}
