import { api } from '../api/endpoints';
import type { CatalogService } from '../types/api';

function extractServiceList(raw: unknown): unknown[] {
  const payload = raw as Record<string, unknown> | unknown[] | null | undefined;
  if (Array.isArray(payload)) return payload;
  if (Array.isArray((payload as Record<string, unknown>)?.services)) {
    return (payload as Record<string, unknown>).services as unknown[];
  }
  if (Array.isArray((payload as Record<string, unknown>)?.items)) {
    return (payload as Record<string, unknown>).items as unknown[];
  }
  return [];
}

export function normalizeServices(raw: unknown): CatalogService[] {
  return extractServiceList(raw)
    .map((item): CatalogService | null => {
      const s = item as Record<string, unknown>;
      const id = s.id ?? s.serviceId ?? s.code;
      if (id == null) return null;
      const price = Number(s.sellingPrice ?? s.amount ?? s.price ?? 0);
      if (price <= 0) return null;
      return {
        id: String(id),
        name: String(s.name ?? s.dataSize ?? s.planName ?? 'Plan'),
        sellingPrice: price,
        network: s.network != null ? String(s.network) : undefined,
        dataSize: s.dataSize != null ? String(s.dataSize) : undefined,
        validity:
          s.validity != null
            ? String(s.validity)
            : s.validityDays != null
              ? `${s.validityDays} days`
              : undefined,
        provider: s.provider != null ? String(s.provider) : undefined,
        planCode: s.planCode != null ? String(s.planCode) : s.code != null ? String(s.code) : undefined,
        serviceType: s.serviceType != null ? String(s.serviceType) : undefined,
      };
    })
    .filter((s): s is CatalogService => s !== null);
}

export async function fetchServices(params: {
  serviceType: string;
  network?: string;
  provider?: string;
}): Promise<CatalogService[]> {
  const res = await api.services.list(params);
  const raw = (res.data as Record<string, unknown>)?.data ?? res.data;
  return normalizeServices(raw);
}
