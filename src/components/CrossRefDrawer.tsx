import { X } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { CLAUSE_DB, CLAUSE_MAP } from '../data/is456Clauses';
import { PdfRenderMode } from '../types/beam';
import { ActiveClauseBanner, PdfViewerPanel } from './PdfViewerPanel';

interface CrossRefDrawerProps {
  open: boolean;
  selectedClauseId: string;
  pdfFilename: string;
  pdfOffset: number;
  pdfBlobUrl: string | null;
  pdfDoc: PDFDocumentProxy | null;
  pdfTotalPages: number;
  pdfCurrentPage: number;
  pdfZoom: number;
  pdfRenderMode: PdfRenderMode;
  onClose: () => void;
  onOpenFullNavigator: () => void;
  onPickPdf: () => void;
  onDropPdf: (file: File) => void;
  onGoToPage: (pg: number) => void;
  onZoomChange: (z: number) => void;
  onToggleRenderMode: () => void;
  onCapturePng: () => void;
}

export function CrossRefDrawer({
  open,
  selectedClauseId,
  pdfFilename,
  pdfOffset,
  pdfBlobUrl,
  pdfDoc,
  pdfTotalPages,
  pdfCurrentPage,
  pdfZoom,
  pdfRenderMode,
  onClose,
  onOpenFullNavigator,
  onPickPdf,
  onDropPdf,
  onGoToPage,
  onZoomChange,
  onToggleRenderMode,
  onCapturePng,
}: CrossRefDrawerProps) {
  const entry = CLAUSE_MAP.get(selectedClauseId) || CLAUSE_DB[11];

  return (
    <aside
      id="crossRefDrawer"
      className={`fixed top-[58px] right-0 bottom-0 z-50 w-full sm:w-[540px] lg:w-[620px] max-w-full bg-white border-l border-slate-300 shadow-2xl flex flex-col transition-transform duration-200 no-print ${
        open ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded bg-blue-600 text-[10.5px] font-mono-eng font-bold shrink-0">
            IS 456:2000
          </span>
          <span className="text-xs font-bold truncate">
            {entry.clause} (PDF Pg. {pdfCurrentPage})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenFullNavigator}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-sky-300 border border-slate-700 transition-colors whitespace-nowrap"
          >
            Full Navigator
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-[11px] font-bold text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Close
          </button>
        </div>
      </div>

      <div className="p-3.5 border-b border-slate-200 bg-slate-50 shrink-0">
        <ActiveClauseBanner
          clauseId={selectedClauseId}
          pdfFilename={pdfFilename}
          pdfOffset={pdfOffset}
        />
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        <PdfViewerPanel
          pdfBlobUrl={pdfBlobUrl}
          pdfDoc={pdfDoc}
          pdfFilename={pdfFilename}
          pdfTotalPages={pdfTotalPages}
          pdfCurrentPage={pdfCurrentPage}
          pdfZoom={pdfZoom}
          pdfRenderMode={pdfRenderMode}
          visible={open}
          onPickPdf={onPickPdf}
          onDropPdf={onDropPdf}
          onGoToPage={onGoToPage}
          onZoomChange={onZoomChange}
          onToggleRenderMode={onToggleRenderMode}
          onCapturePng={onCapturePng}
        />
      </div>
    </aside>
  );
}
