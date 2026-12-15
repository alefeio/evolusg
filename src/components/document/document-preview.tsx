"use client";

import { useEffect, useRef, useState } from "react";
import { DocumentLayout } from "@/components/document/document-layout";
import { A4 } from "@/components/document/document-styles";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import { DEMO_BANNER, type ProfessionalProfile } from "@/lib/professional/types";

export function DocumentPreview({
  profile,
  content,
}: {
  profile: ProfessionalProfile;
  content: DemoDocumentContent;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [naturalHeight, setNaturalHeight] = useState(0);

  useEffect(() => {
    const viewport = viewportRef.current;
    const measure = measureRef.current;
    if (!viewport || !measure) {
      return;
    }

    const mmToPx = (mm: number) => (mm * 96) / 25.4;
    const pageWidthPx = mmToPx(A4.widthMm);

    function updateScale() {
      const node = viewportRef.current;
      if (!node) {
        return;
      }
      const width = node.clientWidth;
      const next = Math.min(1, (width - 16) / pageWidthPx);
      setScale(Number.isFinite(next) && next > 0 ? next : 1);
    }

    function updateHeight() {
      const node = measureRef.current;
      if (!node) {
        return;
      }
      setNaturalHeight(node.scrollHeight);
    }

    updateScale();
    updateHeight();

    const resizeObserver = new ResizeObserver(() => {
      updateScale();
      updateHeight();
    });
    resizeObserver.observe(viewport);
    resizeObserver.observe(measure);

    return () => resizeObserver.disconnect();
  }, [profile, content]);

  return (
    <div className="space-y-4">
      <div
        className="rounded-[var(--radius-control)] border border-warning-border bg-warning-soft px-3 py-2 text-sm font-semibold text-warning"
        role="status"
      >
        {DEMO_BANNER}
      </div>

      <div
        className="document-preview-frame overflow-x-auto rounded-[var(--radius-card)] border border-border bg-surface-soft p-3 sm:p-4"
        data-testid="document-preview"
        ref={viewportRef}
      >
        <div
          style={{
            height: naturalHeight ? naturalHeight * scale : undefined,
            width: "100%",
          }}
        >
          <div
            className="origin-top-left"
            ref={measureRef}
            style={{
              transform: `scale(${scale})`,
              width: `${A4.widthMm}mm`,
            }}
          >
            <DocumentLayout content={content} profile={profile} />
          </div>
        </div>
      </div>
    </div>
  );
}
