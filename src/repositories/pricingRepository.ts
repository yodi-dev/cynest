import { api } from '@/lib/api'
import type {
  CalculationInput,
  MachineMode,
  MaterialMode,
  PriceCalculation,
  PricingMachine,
  PricingMaterial,
} from '@shared/pricing'

export interface MaterialPayload {
  name: string
  mode: MaterialMode
  price: number
  unit_label: string
  sheet_width: number | null
  sheet_height: number | null
  sheet_yield: number | null
  waste_percent: number
  notes: string
}

export interface MachinePayload {
  name: string
  mode: MachineMode
  rate: number
  notes: string
}

export interface CalculationPayload extends CalculationInput {
  name: string
  notes: string
}

export interface SyncSummary {
  created_materials: number
  updated_materials: number
  created_machines: number
  updated_machines: number
}

export interface SaveCalculationResponse {
  calculation: PriceCalculation
  synced: SyncSummary
}

export const pricingRepository = {
  listMaterials: () => api.get<PricingMaterial[]>('/api/admin/pricing/materials'),
  createMaterial: (p: MaterialPayload) => api.post<PricingMaterial>('/api/admin/pricing/materials', p),
  updateMaterial: (id: string, p: MaterialPayload) => api.put<PricingMaterial>(`/api/admin/pricing/materials/${id}`, p),
  deleteMaterial: (id: string) => api.del<{ ok: boolean }>(`/api/admin/pricing/materials/${id}`),

  listMachines: () => api.get<PricingMachine[]>('/api/admin/pricing/machines'),
  createMachine: (p: MachinePayload) => api.post<PricingMachine>('/api/admin/pricing/machines', p),
  updateMachine: (id: string, p: MachinePayload) => api.put<PricingMachine>(`/api/admin/pricing/machines/${id}`, p),
  deleteMachine: (id: string) => api.del<{ ok: boolean }>(`/api/admin/pricing/machines/${id}`),

  listCalculations: (q = '') => {
    const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''
    return api.get<PriceCalculation[]>(`/api/admin/pricing/calculations${qs}`)
  },
  getCalculation: (id: string) => api.get<PriceCalculation>(`/api/admin/pricing/calculations/${id}`),
  createCalculation: (p: CalculationPayload) => api.post<SaveCalculationResponse>('/api/admin/pricing/calculations', p),
  updateCalculation: (id: string, p: CalculationPayload) => api.put<SaveCalculationResponse>(`/api/admin/pricing/calculations/${id}`, p),
  deleteCalculation: (id: string) => api.del<{ ok: boolean }>(`/api/admin/pricing/calculations/${id}`),
}
