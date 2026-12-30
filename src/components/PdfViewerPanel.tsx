import { useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, FolderOpen, Link2, Minus, Plus } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { CLAUSE_DB, CLAUSE_MAP, getLocalHref, getPdfPage, NAV_SECTIONS } from '../data/is456Clauses';
import { PdfRenderMode } from '../types/beam';

interface ActiveClauseBannerProps {
  clauseId: string;
  pdfFilename: string;
  pdfOffset: number;
}

export function ActiveClauseBanner({ clauseId, pdfFilename, pdfOffset }: ActiveClauseBannerProps) {
  const entry = CLAUSE_MAP.get(clauseId) || CLAUSE_DB[11];
  const sec = NAV_SECTIONS.find((s) => s.id === entry.sec) || NAV_SECTIONS[0];
  const pg = getPdfPage(entry, pdfOffset);
  const bisTxt = entry.fixedPdfPg !== null ? entry.bisPg : `BIS Pg. ${entry.bisPg}`;
  const href = getLocalHref(entry, pdfFilename, pdfOffset);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono-eng font-bold ${sec.badge}`}>
            {bisTxt} → PDF Pg. {pg}
          </span>
          <a href={href} target="_blank" rel="noreferrer" className="code-pill" title={`Open local relative link ${href}`}>
            <Link2 className="w-3 h-3 shrink-0" />
            <span>{href}</span>
          </a>
        </div>
      </div>
      <h3 className="text-sm font-bold text-slate-900 leading-snug">
        {entry.clause} — <span className="font-medium text-slate-600">{entry.desc}</span>
      </h3>
      <div className="p-2 rounded-xl bg-slate-900 text-sky-300 font-mono-eng text-[11px] font-semibold overflow-x-auto">
        {entry.formula}
      </div>
      <p className="text-[11.5px] text-slate-600 leading-relaxed">
        <strong className="text-slate-800">BIS Verification:</strong> {entry.verify}
      </p>
    </div>
  );
}

interface PdfViewerPanelProps {
  pdfBlobUrl: string | null;
  pdfDoc: PDFDocumentProxy | null;
  pdfFilename: string;
  pdfTotalPages: number;
  pdfCurrentPage: number;
  pdfZoom: number;
  pdfRenderMode: PdfRenderMode;
  visible: boolean;
  onPickPdf: () => void;
  onDropPdf: (file: File) => void;
  onGoToPage: (pg: number) => void;
  onZoomChange: (z: number) => void;
  onToggleRenderMode: () => void;
  onCapturePng: () => void;
}

export function PdfViewerPanel({
  pdfBlobUrl,
  pdfDoc,
  pdfFilename,
  pdfTotalPages,
  pdfCurrentPage,
  pdfZoom,
  pdfRenderMode,
  visible,
  onPickPdf,
  onDropPdf,
  onGoToPage,
  onZoomChange,
  onToggleRenderMode,
  onCapturePng,
}: PdfViewerPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const isCanvas = pdfRenderMode === 'canvas' && !!pdfDoc;

  useEffect(() => {
    if (!visible || !isCanvas || !pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pdfCurrentPage);
        if (cancelled || !canvasRef.current) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const vp = page.getViewport({ scale: pdfZoom });
        const canvas = canvasRef.current;
        canvas.width = Math.floor(vp.width * dpr);
        canvas.height = Math.floor(vp.height * dpr);
        canvas.style.width = `${Math.floor(vp.width)}px`;
        canvas.style.height = `${Math.floor(vp.height)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderTask = page.render({ canvasContext: ctx, viewport: vp, canvas });
        await renderTask.promise;
      } catch {
        // Ignore cancelled render tasks during rapid page flips
      }
    })();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // ignore
      }
    };
  }, [visible, isCanvas, pdfDoc, pdfCurrentPage, pdfZoom]);

  if (!pdfBlobUrl) {
    return (
      <div className="flex-1 p-5 flex flex-col items-center justify-center text-center gap-3.5 bg-slate-50/70">
        <div
          onClick={onPickPdf}
          onDragEnter={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragActive(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const f = e.dataTransfer?.files?.[0];
            if (f) onDropPdf(f);
          }}
          className={`w-full max-w-md border-2 border-dashed rounded-2xl p-6 bg-white transition cursor-pointer flex flex-col items-center gap-2.5 shadow-sm ${
            dragActive ? 'drop-active' : 'border-slate-300 hover:border-blue-400'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div className="text-xs sm:text-sm font-bold text-slate-900">
            Drop your local <span className="font-mono-eng text-blue-700">{pdfFilename}</span> here
          </div>
          <p className="text-[11px] text-slate-500">
            100% offline in-browser rendering. Load once to unlock instant page jumps &amp; HiDPI PNG capture.
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPickPdf();
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors"
          >
            Select is.456.2000.pdf
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="px-3 py-2 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onGoToPage(pdfCurrentPage - 1)}
            className="p-1.5 rounded-lg bg-white hover:bg-slate-200 border border-slate-300"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <div className="inline-flex items-center gap-1 bg-white border border-slate-300 rounded-lg px-2 py-0.5 font-mono-eng">
            <span className="text-slate-500">Pg</span>
            <input
              type="number"
              min={1}
              max={pdfTotalPages}
              value={pdfCurrentPage}
              onChange={(e) => onGoToPage(Number(e.target.value))}
              className="w-11 text-center font-bold text-slate-900 outline-none"
            />
            <span className="text-slate-500">/ {pdfTotalPages}</span>
          </div>
          <button
            type="button"
            onClick={() => onGoToPage(pdfCurrentPage + 1)}
            className="p-1.5 rounded-lg bg-white hover:bg-slate-200 border border-slate-300"
            aria-label="Next page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {isCanvas && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onZoomChange(Math.max(0.75, pdfZoom - 0.2))}
              className="p-1 rounded-lg bg-white hover:bg-slate-200 border border-slate-300"
              aria-label="Zoom out PDF"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-10 text-center font-mono-eng font-bold text-[11px]">
              {Math.round(pdfZoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => onZoomChange(Math.min(2.5, pdfZoom + 0.2))}
              className="p-1 rounded-lg bg-white hover:bg-slate-200 border border-slate-300"
              aria-label="Zoom in PDF"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleRenderMode}
            className="px-2 py-1 rounded-lg bg-white hover:bg-slate-200 border border-slate-300 text-[11px] font-bold text-slate-700 whitespace-nowrap"
          >
            {isCanvas ? 'Native Embed' : 'Canvas Mode'}
          </button>
          {isCanvas && (
            <button
              type="button"
              onClick={onCapturePng}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              Capture PNG
            </button>
          )}
        </div>
      </div>

      {isCanvas ? (
        <div className="flex-1 bg-slate-200/80 overflow-auto clean-scroll p-3 flex justify-center items-start">
          <canvas ref={canvasRef} className="bg-white shadow-lg rounded-sm" />
        </div>
      ) : (
        <div className="flex-1 bg-slate-200 overflow-hidden">
          <embed
            src={`${pdfBlobUrl}#page=${pdfCurrentPage}`}
            type="application/pdf"
            className="w-full h-full"
          />
        </div>
      )}
    </div>
  );
}
