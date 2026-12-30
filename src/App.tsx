import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Box, FolderOpen, Minus, Plus, Printer, X } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  BeamInputs,
  DesignMode,
  DrawTab,
  NavCategory,
  PdfRenderMode,
  WorkspaceTab,
} from './types/beam';
import { CLAUSE_MAP, getPdfPage, PRESETS } from './data/is456Clauses';
import { computeDesign } from './engine/beamCalculator';
import { BeamViewport3D } from './components/BeamViewport3D';
import { DrawingPanel2D } from './components/DrawingPanel2D';
import { InputsCard } from './components/InputsCard';
import { DesignSteps } from './components/DesignSteps';
import { ClauseNavigator } from './components/ClauseNavigator';
import { CrossRefDrawer } from './components/CrossRefDrawer';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const INITIAL_INPUTS: BeamInputs = {
  mode: 'singly',
  fck: 20,
  fy: 415,
  exposure: 'Moderate',
  cover: 30,
  b: 300,
  D: 550,
  span: 6.0,
  dPrimeC: 46,
  loadMode: 'direct',
  loadM: 185,
  loadV: 140,
  diaT: 16,
  diaC: 12,
  diaV: 8,
  flangeType: 'T',
  Df: 120,
  bfManual: 1600,
};

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceTab>('studio');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Beam design state
  const [inputs, setInputs] = useState<BeamInputs>(INITIAL_INPUTS);
  const [activeStep, setActiveStep] = useState(1);
  const [activeDrawTab, setActiveDrawTab] = useState<DrawTab>('section');
  const [opacityPct, setOpacityPct] = useState(35);
  const [cutawayPct, setCutawayPct] = useState(0);
  const [showStress, setShowStress] = useState(true);
  const [showCracks, setShowCracks] = useState(false);
  const [resetCamSignal, setResetCamSignal] = useState(0);

  // Fullscreen SVG zoom modal state
  const [zoomSvgMarkup, setZoomSvgMarkup] = useState<string | null>(null);
  const [svgZoom, setSvgZoom] = useState(100);

  // Local PDF Navigator state
  const [pdfFilename, setPdfFilename] = useState('is.456.2000.pdf');
  const [pdfOffset, setPdfOffset] = useState(13);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pdfTotalPages, setPdfTotalPages] = useState(114);
  const [pdfCurrentPage, setPdfCurrentPage] = useState(82);
  const [pdfZoom, setPdfZoom] = useState(1.15);
  const [pdfRenderMode, setPdfRenderMode] = useState<PdfRenderMode>('canvas');
  const [selectedClauseId, setSelectedClauseId] = useState('c12');
  const [navCategory, setNavCategory] = useState<NavCategory>('all');
  const [navSearch, setNavSearch] = useState('');
  const [loadedPdfName, setLoadedPdfName] = useState<string | null>(null);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const calc = useMemo(() => computeDesign(inputs), [inputs]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [pdfBlobUrl]);

  const handleUpdateField = useCallback(
    <K extends keyof BeamInputs>(key: K, value: BeamInputs[K]) => {
      setInputs((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleModeChange = useCallback((mode: DesignMode, keepInputs = false) => {
    if (keepInputs) {
      setInputs((prev) => ({ ...prev, mode }));
    } else {
      const preset = PRESETS[mode][0];
      setInputs((prev) => ({
        ...prev,
        ...preset,
        mode,
      }));
    }
    setResetCamSignal((n) => n + 1);
  }, []);

  const handleApplyPreset = useCallback(
    (index: number) => {
      const preset = PRESETS[inputs.mode][index];
      if (!preset) return;
      setInputs((prev) => ({ ...prev, ...preset }));
      showToast(`Loaded preset: ${preset.name}`);
    },
    [inputs.mode, showToast]
  );

  const handleToggleLoadMode = useCallback(
    (nextMode: 'direct' | 'udl') => {
      if (nextMode === 'direct') {
        setInputs((prev) => ({
          ...prev,
          loadMode: 'direct',
          loadM: Math.round(calc.M_design_kNm),
          loadV: Math.round(calc.V_design_kN),
        }));
      } else {
        setInputs((prev) => ({
          ...prev,
          loadMode: 'udl',
          loadM: Math.max(5, Number((calc.w_work - calc.selfWt_kNm).toFixed(1))),
        }));
      }
    },
    [calc]
  );

  const handleAutoBf = useCallback(() => {
    setInputs((prev) => ({ ...prev, bfManual: calc.bfAuto }));
    showToast(`Set bf = ${calc.bfAuto} mm per Cl. 23.1.2`);
  }, [calc.bfAuto, showToast]);

  const handleOpenClauseInDrawer = useCallback(
    (clauseId: string) => {
      const entry = CLAUSE_MAP.get(clauseId);
      if (!entry) return;
      setSelectedClauseId(clauseId);
      setPdfCurrentPage(getPdfPage(entry, pdfOffset));
      setDrawerOpen(true);
    },
    [pdfOffset]
  );

  const handleSelectNavigatorClause = useCallback(
    (clauseId: string) => {
      const entry = CLAUSE_MAP.get(clauseId);
      if (!entry) return;
      setSelectedClauseId(clauseId);
      setPdfCurrentPage(getPdfPage(entry, pdfOffset));
    },
    [pdfOffset]
  );

  const handleOffsetChange = useCallback(
    (offset: number) => {
      setPdfOffset(offset);
      const entry = CLAUSE_MAP.get(selectedClauseId);
      if (entry) setPdfCurrentPage(getPdfPage(entry, offset));
    },
    [selectedClauseId]
  );

  const handleLoadPdf = useCallback(
    async (file: File) => {
      if (!file) return;
      if (file.type && file.type !== 'application/pdf') {
        showToast('Please select a valid .pdf file');
        return;
      }
      try {
        setPdfBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(file);
        });
        setPdfFilename(file.name);
        setLoadedPdfName(file.name);
        const buf = await file.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: buf }).promise;
        setPdfDoc(doc);
        setPdfTotalPages(doc.numPages);
        setPdfRenderMode('canvas');
        showToast(`Loaded ${file.name} (${doc.numPages} pages) offline`);
      } catch {
        setPdfDoc(null);
        setPdfTotalPages(114);
        setPdfRenderMode('native');
        showToast('Loaded in Native PDF Embed mode');
      }
    },
    [showToast]
  );

  const handleGoToPage = useCallback(
    (pg: number) => {
      setPdfCurrentPage(Math.max(1, Math.min(pdfTotalPages || 114, pg || 1)));
    },
    [pdfTotalPages]
  );

  const handleToggleRenderMode = useCallback(() => {
    if (!pdfDoc) {
      showToast('Canvas mode unavailable — using Native Embed');
      return;
    }
    setPdfRenderMode((m) => (m === 'canvas' ? 'native' : 'canvas'));
  }, [pdfDoc, showToast]);

  const handleCapturePng = useCallback(async () => {
    if (!pdfDoc) {
      showToast('Load is.456.2000.pdf in Canvas Mode first');
      return;
    }
    try {
      showToast('Rendering 2.5× HiDPI PNG...');
      const page = await pdfDoc.getPage(pdfCurrentPage);
      const vp = page.getViewport({ scale: 2.5 });
      const off = document.createElement('canvas');
      off.width = Math.floor(vp.width);
      off.height = Math.floor(vp.height);
      const ctx = off.getContext('2d');
      if (!ctx) return;
      await page.render({ canvasContext: ctx, viewport: vp, canvas: off }).promise;

      const entry = CLAUSE_MAP.get(selectedClauseId);
      let fname = `IS456_PDFPg${pdfCurrentPage}.png`;
      if (entry && getPdfPage(entry, pdfOffset) === pdfCurrentPage) {
        const bisTag = entry.fixedPdfPg !== null ? 'Amend2' : `BISPg${entry.bisPg}`;
        fname = `IS456_${entry.slug}_${bisTag}_PDFPg${pdfCurrentPage}.png`;
      }
      const a = document.createElement('a');
      a.download = fname;
      a.href = off.toDataURL('image/png', 1.0);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(`Saved ${fname}`);
    } catch {
      showToast('Could not capture PNG');
    }
  }, [pdfDoc, pdfCurrentPage, selectedClauseId, pdfOffset, showToast]);

  const handleExportSvg = useCallback(
    (svgMarkup: string) => {
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `IS456-Beam-${activeDrawTab}.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('2D AutoCAD SVG Exported');
    },
    [activeDrawTab, showToast]
  );

  const handleSwitchWorkspace = useCallback((ws: WorkspaceTab) => {
    setWorkspace(ws);
    if (ws === 'navigator') setDrawerOpen(false);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hidden global PDF file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleLoadPdf(f);
          e.target.value = '';
        }}
      />

      {/* Top Studio Header */}
      <header
        id="studioHeader"
        onDragEnter={(e) => e.preventDefault()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer?.files?.[0];
          if (f && f.type === 'application/pdf') handleLoadPdf(f);
        }}
        className="sticky top-0 z-40 bg-slate-900 text-white border-b border-slate-800 px-3 lg:px-5 py-2.5 shadow-md no-print"
      >
        <div className="max-w-[1840px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
          {/* Brand Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
              <Box className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-sm sm:text-base font-bold tracking-tight whitespace-nowrap truncate">
              RC Beam Design Studio
            </h1>
          </div>

          {/* Primary Workspace Switcher */}
          <div className="inline-flex bg-slate-800 p-1 rounded-xl border border-slate-700 gap-1">
            <button
              type="button"
              onClick={() => handleSwitchWorkspace('studio')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                workspace === 'studio'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              3D Design Studio
            </button>
            <button
              type="button"
              onClick={() => handleSwitchWorkspace('navigator')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                workspace === 'navigator'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              IS 456 Navigator (36)
            </button>
          </div>

          {/* Header Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shadow-sm transition-colors whitespace-nowrap ${
                loadedPdfName
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>
                {loadedPdfName
                  ? `${loadedPdfName} (${pdfTotalPages} pgs)`
                  : 'Load is.456.2000.pdf'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 transition-colors whitespace-nowrap"
            >
              Code Cross-Ref
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
          </div>
        </div>
      </header>

      {/* Workspace 1: 3D Design Studio */}
      {workspace === 'studio' ? (
        <main
          id="studioWorkspace"
          className="max-w-[1840px] w-full mx-auto flex-1 flex flex-col lg:flex-row gap-4 p-3 lg:p-4 items-start"
        >
          {/* Left Column (45%, sticky): 3D CAD Viewport + 2D AutoCAD Drawings */}
          <section
            id="leftStickyCol"
            className="w-full lg:w-[45%] lg:sticky lg:top-[68px] flex flex-col gap-3.5 lg:h-[calc(100vh-84px)]"
          >
            <BeamViewport3D
              calc={calc}
              activeStep={activeStep}
              opacityPct={opacityPct}
              cutawayPct={cutawayPct}
              showStress={showStress}
              showCracks={showCracks}
              onOpacityChange={setOpacityPct}
              onCutawayChange={setCutawayPct}
              onToggleStress={() => setShowStress((s) => !s)}
              onToggleCracks={() => setShowCracks((c) => !c)}
              resetSignal={resetCamSignal}
            />
            <DrawingPanel2D
              calc={calc}
              exposure={inputs.exposure}
              activeDrawTab={activeDrawTab}
              onTabChange={setActiveDrawTab}
              onExportSvg={handleExportSvg}
              onOpenZoom={(markup) => {
                setSvgZoom(100);
                setZoomSvgMarkup(markup);
              }}
            />
          </section>

          {/* Right Column (55%, scrollable): Mode Tabs, Inputs & 7-Step Procedure */}
          <section id="rightScrollCol" className="w-full lg:w-[55%] flex flex-col gap-4 pb-12">
            <InputsCard
              inputs={inputs}
              calc={calc}
              onModeChange={handleModeChange}
              onApplyPreset={handleApplyPreset}
              onUpdateField={handleUpdateField}
              onToggleLoadMode={handleToggleLoadMode}
              onAutoBf={handleAutoBf}
            />
            <DesignSteps
              calc={calc}
              exposure={inputs.exposure}
              activeStep={activeStep}
              pdfFilename={pdfFilename}
              pdfOffset={pdfOffset}
              onSelectStep={setActiveStep}
              onOpenClause={handleOpenClauseInDrawer}
            />
          </section>
        </main>
      ) : (
        /* Workspace 2: IS 456:2000 Navigator & Capture */
        <ClauseNavigator
          mode={inputs.mode}
          pdfFilename={pdfFilename}
          pdfOffset={pdfOffset}
          pdfBlobUrl={pdfBlobUrl}
          pdfDoc={pdfDoc}
          pdfTotalPages={pdfTotalPages}
          pdfCurrentPage={pdfCurrentPage}
          pdfZoom={pdfZoom}
          pdfRenderMode={pdfRenderMode}
          selectedClauseId={selectedClauseId}
          navCategory={navCategory}
          navSearch={navSearch}
          onCategoryChange={setNavCategory}
          onSearchChange={setNavSearch}
          onFilenameChange={(name) => setPdfFilename(name.trim() || 'is.456.2000.pdf')}
          onOffsetChange={handleOffsetChange}
          onSelectClause={handleSelectNavigatorClause}
          onPickPdf={() => fileInputRef.current?.click()}
          onDropPdf={handleLoadPdf}
          onGoToPage={handleGoToPage}
          onZoomChange={setPdfZoom}
          onToggleRenderMode={handleToggleRenderMode}
          onCapturePng={handleCapturePng}
        />
      )}

      {/* Dockable Slide-Over Cross-Reference PDF Drawer */}
      <CrossRefDrawer
        open={drawerOpen}
        selectedClauseId={selectedClauseId}
        pdfFilename={pdfFilename}
        pdfOffset={pdfOffset}
        pdfBlobUrl={pdfBlobUrl}
        pdfDoc={pdfDoc}
        pdfTotalPages={pdfTotalPages}
        pdfCurrentPage={pdfCurrentPage}
        pdfZoom={pdfZoom}
        pdfRenderMode={pdfRenderMode}
        onClose={() => setDrawerOpen(false)}
        onOpenFullNavigator={() => handleSwitchWorkspace('navigator')}
        onPickPdf={() => fileInputRef.current?.click()}
        onDropPdf={handleLoadPdf}
        onGoToPage={handleGoToPage}
        onZoomChange={setPdfZoom}
        onToggleRenderMode={handleToggleRenderMode}
        onCapturePng={handleCapturePng}
      />

      {/* Fullscreen 2D SVG Zoom Modal */}
      {zoomSvgMarkup && (
        <div
          id="zoomModal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 no-print"
          onClick={() => setZoomSvgMarkup(null)}
        >
          <div
            className="w-full max-w-6xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">
                AutoCAD 2D Engineering Drawing — Fullscreen
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSvgZoom((z) => Math.max(60, z - 20))}
                  className="p-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100"
                  aria-label="Zoom out drawing"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-mono-eng font-bold w-11 text-center">
                  {svgZoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setSvgZoom((z) => Math.min(200, z + 20))}
                  className="p-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100"
                  aria-label="Zoom in drawing"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleExportSvg(zoomSvgMarkup)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white"
                >
                  Download SVG
                </button>
                <button
                  type="button"
                  onClick={() => setZoomSvgMarkup(null)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-800"
                >
                  <X className="w-3.5 h-3.5" />
                  Close
                </button>
              </div>
            </div>
            <div className="flex-1 p-4 flex items-center justify-center overflow-auto bg-slate-50">
              <div
                className="w-full origin-center transition-transform duration-150"
                style={{ transform: `scale(${svgZoom / 100})` }}
                dangerouslySetInnerHTML={{ __html: zoomSvgMarkup }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      <div
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg pointer-events-none transition-opacity duration-200 ${
          toastMsg ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {toastMsg || ''}
      </div>
    </div>
  );
}
