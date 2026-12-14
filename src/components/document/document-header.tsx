import {
  ProfessionalIdentification,
  ProfessionalLogoMark,
} from "@/components/document/professional-identification";
import type { ProfessionalProfile } from "@/lib/professional/types";

export function DocumentHeader({
  profile,
  documentTitle,
}: {
  profile: ProfessionalProfile;
  documentTitle: string;
}) {
  return (
    <header className="border-b border-[#D8E4EC] pb-3">
      <div className="flex items-start justify-between gap-4">
        <ProfessionalIdentification profile={profile} />
        <ProfessionalLogoMark profile={profile} />
      </div>
      <h1 className="mt-4 text-[12.5pt] font-semibold leading-snug text-[#011B4B]">
        {documentTitle}
      </h1>
    </header>
  );
}
