import { AlertCircle, Image as ImageIcon, Layers, Link2, Scale, Search, Table2 } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { CLAUSE_DB, CLAUSE_KIND_META, getLocalHref, getPdfPage, NAV_SECTIONS } from '../data/is456Clauses';
import { ClauseKind, DesignMode, NavCategory, PdfRenderMode } from '../types/beam';
import { ActiveClauseBanner, PdfViewerPanel } from './PdfViewerPanel';

function KindIcon({ kind }: { kind: ClauseKind }) {
  if (kind === 'table') return <Table2 className="w-3 h-3 shrink-0" />;
  if (kind === 'figure') return <ImageIcon className="w-3 h-3 shrink-0" />;
  if (kind === 'annex') return <Layers className="w-3 h-3 shrink-0" />;
  if (kind === 'amend') return <AlertCircle className="w-3 h-3 shrink-0" />;
  return <Scale className="w-3 h-3 shrink-0" />;
}

interface ClauseNavigatorProps {
  mode: DesignMode;
  pdfFilename: string;
  pdfOffset: number;
  pdfBlobUrl: string | null;
  pdfDoc: PDFDocumentProxy | null;
  pdfTotalPages: number;
  pdfCurrentPage: number;
  pdfZoom: number;
  pdfRenderMode: PdfRenderMode;
  selectedClauseId: string;
  navCategory: NavCategory;
  navSearch: string;
  onCategoryChange: (cat: NavCategory) => void;
  onSearchChange: (q: string) => void;
  onFilenameChange: (name: string) => void;
  onOffsetChange: (offset: number) => void;
  onSelectClause: (id: string) => void;
  onPickPdf: () => void;
  onDropPdf: (file: File) => void;
  onGoToPage: (pg: number) => void;
  onZoomChange: (z: number) => void;
  onToggleRenderMode: () => void;
  onCapturePng: () => void;
}

const MODE_NAMES: Record<DesignMode, string> = {
  wsm: 'WSM',
  singly: 'LSM Singly',
  doubly: 'LSM Doubly',
  flanged: 'LSM Flanged',
};

export function ClauseNavigator({
  mode,
  pdfFilename,
  pdfOffset,
  pdfBlobUrl,
  pdfDoc,
  pdfTotalPages,
  pdfCurrentPage,
  pdfZoom,
  pdfRenderMode,
  selectedClauseId,
  navCategory,
  navSearch,
  onCategoryChange,
  onSearchChange,
  onFilenameChange,
  onOffsetChange,
  onSelectClause,
  onPickPdf,
  onDropPdf,
  onGoToPage,
  onZoomChange,
  onToggleRenderMode,
  onCapturePng,
}: ClauseNavigatorProps) {
  const modeCount = CLAUSE_DB.filter((c) => c.modes.includes(mode)).length;
  const pills: { id: NavCategory; label: string; active: string }[] = [
    { id: 'all', label: 'All (36)', active: 'bg-slate-900 text-white' },
    { id: 'activeMode', label: `Active Mode: ${MODE_NAMES[mode]} (${modeCount})`, active: 'bg-blue-600 text-white' },
    { id: 'wsm', label: 'WSM (7)', active: 'bg-amber-600 text-white' },
    { id: 'lsm', label: 'LSM Singly/Doubly (8)', active: 'bg-indigo-600 text-white' },
    { id: 'flanged', label: 'Flanged T/L (5)', active: 'bg-emerald-600 text-white' },
    { id: 'detail', label: 'Detailing & Shear (16)', active: 'bg-rose-600 text-white' },
  ];

  const q = navSearch.trim().toLowerCase();

  return (
    <section
      id="navigatorWorkspace"
      className="max-w-[1840px] w-full mx-auto flex-1 flex flex-col lg:flex-row gap-4 p-3 lg:p-4 items-start"
    >
      {/* Left Column: Filter Bar & 36 Clauses */}
      <div className="w-full lg:w-[52%] flex flex-col gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={navSearch}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search 36 clauses by clause, table, formula, BIS page, or PDF page..."
              className="w-full pl-10 pr-16 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
            />
            {navSearch && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-200 text-slate-700"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {pills.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onCategoryChange(p.id)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-colors whitespace-nowrap ${
                  navCategory === p.id
                    ? `${p.active} shadow-sm`
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
                <span>PDF Filename:</span>
                <input
                  type="text"
                  value={pdfFilename}
                  onChange={(e) => onFilenameChange(e.target.value)}
                  className="w-36 px-2 py-1 rounded-lg border border-slate-300 bg-slate-50 font-mono-eng text-[11.5px] font-bold text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
                <span>Page Offset:</span>
                <input
                  type="number"
                  value={pdfOffset}
                  onChange={(e) => onOffsetChange(Number(e.target.value) || 0)}
                  className="w-16 px-2 py-1 rounded-lg border border-slate-300 bg-slate-50 font-mono-eng text-[11.5px] font-bold text-slate-900 text-center focus:bg-white focus:border-blue-500 outline-none"
                />
              </label>
            </div>
            <span className="text-[11px] font-mono-eng text-slate-500">
              PDF Pg = BIS Pg + Offset (Amend. 2 @ Pg. 17)
            </span>
          </div>
        </div>

        {/* Grouped Clause List */}
        <div className="space-y-4 pb-10">
          {(() => {
            const sections = NAV_SECTIONS.map((sec) => {
              if (navCategory !== 'all' && navCategory !== 'activeMode' && navCategory !== sec.id) {
                return null;
              }
              const items = CLAUSE_DB.filter((c) => {
                if (c.sec !== sec.id) return false;
                if (navCategory === 'activeMode' && !c.modes.includes(mode)) return false;
                if (!q) return true;
                return `${c.clause} ${c.kind} ${c.shortRole} ${c.bisPg} ${getPdfPage(c, pdfOffset)} ${c.desc} ${c.formula}`
                  .toLowerCase()
                  .includes(q);
              });
              if (!items.length) return null;
              return (
                <div
                  key={sec.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                >
                  <div
                    className={`px-4 py-2.5 ${sec.bgSoft} border-b ${sec.border} flex items-center justify-between`}
                  >
                    <h3 className={`text-xs sm:text-sm font-bold ${sec.text}`}>{sec.title}</h3>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono-eng font-bold ${sec.badge}`}>
                      {items.length}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {items.map((c) => {
                      const pg = getPdfPage(c, pdfOffset);
                      const href = getLocalHref(c, pdfFilename, pdfOffset);
                      const isAct = selectedClauseId === c.id;
                      const bisTxt = c.fixedPdfPg !== null ? c.bisPg : `BIS Pg. ${c.bisPg}`;
                      const kStyle = CLAUSE_KIND_META[c.kind];
                      return (
                        <div
                          key={c.id}
                          onClick={() => onSelectClause(c.id)}
                          className={`nav-row p-3 hover:bg-slate-50 cursor-pointer space-y-1.5 ${
                            isAct ? 'is-active' : ''
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-extrabold tracking-wide ${kStyle.chipBg} ${kStyle.chipText}`}
                              >
                                <KindIcon kind={c.kind} />
                                <span>{kStyle.label}</span>
                              </span>
                              <span className="text-xs font-extrabold text-slate-900">{c.clause}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-mono-eng font-bold ${kStyle.pgBg} ${kStyle.pgText}`}
                              >
                                {bisTxt} → PDF {pg}
                              </span>
                            </div>
                            <a
                              href={href}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => {
                                onSelectClause(c.id);
                                if (pdfBlobUrl) e.preventDefault();
                              }}
                              className="code-pill"
                            >
                              <Link2 className="w-3 h-3 shrink-0" />
                              <span>{href}</span>
                            </a>
                          </div>
                          <p className="text-[11.5px] text-slate-700 font-medium">{c.shortRole}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }).filter(Boolean);

            return sections.length > 0 ? (
              sections
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                No clauses match &ldquo;{navSearch}&rdquo;.
              </div>
            );
          })()}
        </div>
      </div>

      {/* Right Column: Sticky PDF Viewer */}
      <div className="w-full lg:w-[48%] lg:sticky lg:top-[68px] flex flex-col gap-3 lg:h-[calc(100vh-84px)]">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 shrink-0">
          <ActiveClauseBanner
            clauseId={selectedClauseId}
            pdfFilename={pdfFilename}
            pdfOffset={pdfOffset}
          />
        </div>
        <div className="flex-1 min-h-[420px] bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <PdfViewerPanel
            pdfBlobUrl={pdfBlobUrl}
            pdfDoc={pdfDoc}
            pdfFilename={pdfFilename}
            pdfTotalPages={pdfTotalPages}
            pdfCurrentPage={pdfCurrentPage}
            pdfZoom={pdfZoom}
            pdfRenderMode={pdfRenderMode}
            visible={true}
            onPickPdf={onPickPdf}
            onDropPdf={onDropPdf}
            onGoToPage={onGoToPage}
            onZoomChange={onZoomChange}
            onToggleRenderMode={onToggleRenderMode}
            onCapturePng={onCapturePng}
          />
        </div>
      </div>
    </section>
  );
}
