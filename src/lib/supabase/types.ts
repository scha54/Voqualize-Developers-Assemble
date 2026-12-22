import type {
  ApplicationStatus,
  FieldSourceMap,
  ResidenceFormData,
} from "@/lib/domain/residence-schema";
import type { LocaleCode } from "@/lib/i18n/types";

export interface SupabaseApplicationRow {
  id: string;
  user_id: string | null;
  service_type: string;
  status: ApplicationStatus;
  locale: LocaleCode;
  current_step: number;
  form_data: Partial<ResidenceFormData>;
  field_sources: FieldSourceMap;
  reference_number: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
