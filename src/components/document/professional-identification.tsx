import { initialsFromName } from "@/lib/professional/normalize";
import type { ProfessionalProfile } from "@/lib/professional/types";
import { cn } from "@/components/ui";

export function ProfessionalIdentification({
  profile,
  className,
}: {
  profile: ProfessionalProfile;
  className?: string;
}) {
  const name = profile.professionalName.trim() || "Profissional não informado";
  const crmLine = [profile.crm ? `CRM ${profile.crm}` : null, profile.crmUf]
    .filter(Boolean)
    .join(" / ");
  const rqeLine = profile.rqe ? `RQE ${profile.rqe}` : null;

  return (
    <div className={cn("flex min-w-0 flex-1 flex-col gap-1", className)}>
      <p className="text-[13.5pt] font-semibold leading-tight tracking-tight text-[#0F172A]">
        {name}
      </p>
      {profile.specialtyLabel ? (
        <p className="text-[9.5pt] font-medium text-[#5F6F7F]">{profile.specialtyLabel}</p>
      ) : null}
      {crmLine ? <p className="text-[9pt] text-[#5F6F7F]">{crmLine}</p> : null}
      {rqeLine ? <p className="text-[9pt] text-[#5F6F7F]">{rqeLine}</p> : null}
      {profile.clinicName ? (
        <p className="mt-1 text-[9pt] font-medium text-[#0F172A]">{profile.clinicName}</p>
      ) : null}
      {profile.clinicAddressLine ? (
        <p className="text-[8.5pt] text-[#5F6F7F]">{profile.clinicAddressLine}</p>
      ) : null}
      {profile.phone ? <p className="text-[8.5pt] text-[#5F6F7F]">{profile.phone}</p> : null}
    </div>
  );
}

export function ProfessionalLogoMark({
  profile,
}: {
  profile: ProfessionalProfile;
}) {
  if (profile.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- fixture/local mark; avoid inventing remote optimization
      <img
        alt=""
        className="h-14 w-14 object-contain object-right"
        height={56}
        src={profile.logoUrl}
        width={56}
      />
    );
  }

  return (
    <div
      aria-hidden
      className="flex h-14 w-14 items-center justify-center rounded-md border border-[#D8E4EC] bg-[#EEF6FB] text-[12pt] font-semibold tracking-wide text-[#01387E]"
    >
      {initialsFromName(profile.professionalName)}
    </div>
  );
}
