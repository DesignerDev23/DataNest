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
  if (Array.isArray((payload as Record<string, unknown>)?.plans)) {
    return (payload as Record<string, unknown>).plans as unknown[];
  }
  return [];
}

function isActiveService(s: Record<string, unknown>): boolean {
  if (s.is_active === false || s.isActive === false || s.active === false) return false;
  if (s.status != null && String(s.status).toLowerCase() === 'inactive') return false;
  return true;
}

export function normalizeServices(raw: unknown): CatalogService[] {
  return extractServiceList(raw)
    .map((item): CatalogService | null => {
      const s = item as Record<string, unknown>;
      if (!isActiveService(s)) return null;

      const id = s.id ?? s.serviceId ?? s.service_id ?? s.code ?? s.planId ?? s.plan_id;
      if (id == null) return null;

      const price = Number(
        s.sellingPrice ?? s.selling_price ?? s.amount ?? s.price ?? s.unitPrice ?? s.unit_price ?? 0
      );
      if (price <= 0) return null;

      return {
        id: String(id),
        name: String(s.name ?? s.dataSize ?? s.data_size ?? s.planName ?? s.plan_name ?? 'Plan'),
        sellingPrice: price,
        network: s.network != null ? String(s.network) : undefined,
        dataSize: s.dataSize != null ? String(s.dataSize) : s.data_size != null ? String(s.data_size) : undefined,
        validity:
          s.validity != null
            ? String(s.validity)
            : s.validityDays != null
              ? `${s.validityDays} days`
              : s.validity_days != null
                ? `${s.validity_days} days`
                : undefined,
        provider: s.provider != null ? String(s.provider) : undefined,
        planCode:
          s.planCode != null
            ? String(s.planCode)
            : s.plan_code != null
              ? String(s.plan_code)
              : s.code != null
                ? String(s.code)
                : undefined,
        serviceType:
          s.serviceType != null
            ? String(s.serviceType)
            : s.service_type != null
              ? String(s.service_type)
              : undefined,
      };
    })
    .filter((s): s is CatalogService => s !== null);
}

function networkMatches(planNetwork: string | undefined, target: string): boolean {
  if (!planNetwork) return true;
  const p = planNetwork.toLowerCase().replace(/\s+/g, '');
  const t = target.toLowerCase().replace(/\s+/g, '');
  if (p === t) return true;
  if (t === '9mobile' && (p === '9mobile' || p === 'etisalat')) return true;
  return p.includes(t) || t.includes(p);
}

async function fetchServicesRaw(params: {
  serviceType: string;
  network?: string;
  provider?: string;
}): Promise<CatalogService[]> {
  const res = await api.services.list(params);
  const raw = (res.data as Record<string, unknown>)?.data ?? res.data;
  return normalizeServices(raw);
}

export async function fetchServices(params: {
  serviceType: string;
  network?: string;
  provider?: string;
}): Promise<CatalogService[]> {
  const networkKey = params.network?.toLowerCase();

  let list = await fetchServicesRaw(params);

  if (list.length === 0 && networkKey) {
    const all = await fetchServicesRaw({
      serviceType: params.serviceType,
      provider: params.provider,
    });
    list = all.filter((plan) => networkMatches(plan.network, networkKey));
  }

  if (list.length === 0 && params.serviceType === 'data') {
    for (const altType of ['DATA', 'mobile_data', 'vtu_data']) {
      const altList = await fetchServicesRaw({
        serviceType: altType,
        network: params.network,
        provider: params.provider,
      });
      if (altList.length > 0) {
        list = networkKey
          ? altList.filter((plan) => networkMatches(plan.network, networkKey))
          : altList;
        if (list.length > 0) break;
      }
    }
  }

  return list;
}
