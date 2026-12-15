import type { ProfessionalProfile, ProfessionalProfileInput } from "@/lib/professional/types";

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function normalizeProfessionalProfile(
  userId: string,
  input: ProfessionalProfileInput,
  updatedAt = new Date().toISOString(),
): ProfessionalProfile {
  const professionalName = clean(input.professionalName) ?? "";

  return {
    userId,
    professionalName,
    crm: clean(input.crm),
    crmUf: clean(input.crmUf)?.toUpperCase(),
    rqe: clean(input.rqe),
    specialtyLabel: clean(input.specialtyLabel),
    clinicName: clean(input.clinicName),
    clinicAddressLine: clean(input.clinicAddressLine),
    phone: clean(input.phone),
    logoUrl: clean(input.logoUrl),
    updatedAt,
  };
}

export function hasMinimumDocumentIdentity(profile: ProfessionalProfile): boolean {
  return Boolean(profile.professionalName.trim());
}

export function initialsFromName(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) {
    return "—";
  }
  if (parts.length === 1) {
    return parts[0]!.slice(0, 2).toUpperCase();
  }
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}
