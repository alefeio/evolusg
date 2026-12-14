import { DEMO_BANNER } from "@/lib/professional/types";

export function DocumentFooter({
  pageNumber,
  pageCount,
  clinicName,
}: {
  pageNumber: number;
  pageCount: number;
  clinicName?: string;
}) {
  return (
    <footer className="mt-auto border-t border-[#D8E4EC] pt-2">
      <div className="flex items-end justify-between gap-3 text-[8pt] text-[#5F6F7F]">
        <div className="min-w-0">
          <p className="font-semibold tracking-wide text-[#B45309]">{DEMO_BANNER}</p>
          {clinicName ? <p className="mt-0.5 truncate">{clinicName}</p> : null}
        </div>
        <p className="shrink-0 tabular-nums">
          Página {pageNumber} de {pageCount}
        </p>
      </div>
    </footer>
  );
}
