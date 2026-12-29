"use client";

import { FileText, FileX, Maximize, PenLine, ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { components } from "@/lib/api/schema";
import { it } from "@/lib/i18n/it";
import { cn } from "@/lib/utils";
import { Group } from "./ios";
import { safeFileUrl } from "./lib/file-url";

type Receipt = components["schemas"]["Receipt"];

const t = it.receipt.viewer;
const ZOOM_LEVELS = [1, 1.5, 2, 3] as const;

function Placeholder({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof PenLine;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-muted/40 flex min-h-48 flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center">
      <Icon className="text-muted-foreground size-8" aria-hidden />
      <p className="font-semibold">{title}</p>
      <p className="text-muted-foreground max-w-xs text-sm">{description}</p>
    </div>
  );
}

function OpenFileLink({ url }: { url: string }) {
  return (
    <div className="border-border ml-4 flex border-t pr-4">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        referrerPolicy="no-referrer"
        className="text-tint focus-visible:ring-ring flex min-h-12 items-center rounded-md text-base hover:underline focus-visible:ring-2 focus-visible:outline-none"
      >
        {t.openFile}
      </a>
    </div>
  );
}

function ImageViewer({ url }: { url: string }) {
  const [zoomIndex, setZoomIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const zoom = ZOOM_LEVELS[zoomIndex];

  if (failed)
    return <Placeholder icon={FileX} title={t.imageError} description={t.unavailableDescription} />;

  const zoomBtn =
    "focus-visible:ring-ring flex h-12 w-11 items-center justify-center rounded-md text-2xl focus-visible:ring-2 focus-visible:outline-none disabled:opacity-40";
  return (
    <Group>
      {/* Area scorrevole: con lo zoom l'immagine si esplora scorrendo, anche da tastiera. */}
      <div
        className="bg-muted focus-visible:ring-ring h-[360px] overflow-auto focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset"
        tabIndex={0}
        role="region"
        aria-label={t.image}
      >
        {!loaded && <Skeleton className="aspect-[3/4] w-full rounded-none" aria-hidden />}
        {/* eslint-disable-next-line @next/next/no-img-element -- URL firmato e temporaneo dello Storage */}
        <img
          src={url}
          alt={t.image}
          className={cn("mx-auto block h-auto max-w-none", !loaded && "sr-only")}
          style={{ width: `${zoom * 100}%` }}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      </div>
      <div className="flex items-center py-1 pr-4 pl-1.5" role="group" aria-label={t.title}>
        <button
          type="button"
          className={zoomBtn}
          aria-label={t.zoomOut}
          disabled={zoomIndex === 0}
          onClick={() => setZoomIndex((i) => Math.max(0, i - 1))}
        >
          <ZoomOut aria-hidden className="size-5" />
        </button>
        <button
          type="button"
          className={zoomBtn}
          aria-label={t.zoomIn}
          disabled={zoomIndex === ZOOM_LEVELS.length - 1}
          onClick={() => setZoomIndex((i) => Math.min(ZOOM_LEVELS.length - 1, i + 1))}
        >
          <ZoomIn aria-hidden className="size-5" />
        </button>
        <button
          type="button"
          className={zoomBtn}
          aria-label={t.zoomReset}
          disabled={zoomIndex === 0}
          onClick={() => setZoomIndex(0)}
        >
          <Maximize aria-hidden className="size-[18px]" />
        </button>
        <span className="text-muted-foreground ml-auto text-[15px] tabular-nums" aria-live="polite">
          {t.zoomLevel(Math.round(zoom * 100))}
        </span>
      </div>
      <OpenFileLink url={url} />
    </Group>
  );
}

function PdfViewer({ url }: { url: string }) {
  return (
    <Group>
      {/* Sui telefoni il PDF incorporato spesso non si vede: si apre in una nuova scheda. */}
      <div className="flex flex-col items-center gap-2 p-6 text-center md:hidden">
        <FileText className="text-muted-foreground size-8" aria-hidden />
        <p className="text-sm">{t.pdfMobile}</p>
      </div>
      {/* Niente sandbox: il visualizzatore PDF del browser non funziona in un iframe isolato.
          L'URL è già limitato ai file firmati del nostro Storage (safeFileUrl). */}
      <iframe
        src={url}
        title={t.pdf}
        referrerPolicy="no-referrer"
        className="hidden h-[70vh] w-full bg-white md:block"
      />
      <OpenFileLink url={url} />
    </Group>
  );
}

/** File originale: immagine con zoom, PDF incorporato o riquadro per gli inserimenti manuali. */
export function ReceiptViewer({ receipt, fileUrl }: { receipt: Receipt; fileUrl?: string }) {
  if (receipt.source === "manual") {
    return <Placeholder icon={PenLine} title={t.manualTitle} description={t.manualDescription} />;
  }
  const url = safeFileUrl(fileUrl);
  if (!url) {
    return (
      <Placeholder icon={FileX} title={t.unavailableTitle} description={t.unavailableDescription} />
    );
  }
  if (receipt.mimeType === "application/pdf") return <PdfViewer url={url} />;
  // Un nuovo URL firmato ricomincia da capo (caricamento ed eventuale errore).
  return <ImageViewer key={url} url={url} />;
}
