import { Download, Maximize2 } from 'lucide-react';
import { BeamCalculation, DrawTab, ExposureCondition } from '../types/beam';
import { buildCrossSectionSVG, buildElevationSVG, buildStressBlockSVG } from '../engine/drawingSvg';

interface DrawingPanel2DProps {
  calc: BeamCalculation;
  exposure: ExposureCondition;
  activeDrawTab: DrawTab;
  onTabChange: (tab: DrawTab) => void;
  onExportSvg: (svgMarkup: string) => void;
  onOpenZoom: (svgMarkup: string) => void;
}

export function DrawingPanel2D({
  calc,
  exposure,
  activeDrawTab,
  onTabChange,
  onExportSvg,
  onOpenZoom,
}: DrawingPanel2DProps) {
  const svgMarkup =
    activeDrawTab === 'section'
      ? buildCrossSectionSVG(calc, exposure)
      : activeDrawTab === 'elevation'
      ? buildElevationSVG(calc)
      : buildStressBlockSVG(calc);

  const tabs: { id: DrawTab; label: string }[] = [
    { id: 'section', label: 'Cross-Section & 3× Cover' },
    { id: 'elevation', label: 'Elevation & BBS' },
    { id: 'stress', label: 'Strain, Stress & SP 16' },
  ];

  return (
    <div className="flex-[46] min-h-[300px] bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
      <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-1.5 shrink-0">
        <div className="flex items-center gap-1 flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                activeDrawTab === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 no-print">
          <button
            type="button"
            onClick={() => onExportSvg(svgMarkup)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export SVG
          </button>
          <button
            type="button"
            onClick={() => onOpenZoom(svgMarkup)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Fullscreen
          </button>
        </div>
      </div>
      <div
        id="drawingViewport"
        className="flex-1 p-1.5 flex items-center justify-center bg-white overflow-hidden"
        dangerouslySetInnerHTML={{ __html: svgMarkup }}
      />
    </div>
  );
}
