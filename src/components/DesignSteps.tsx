import { ReactNode } from 'react';
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Scale,
  Table2,
} from 'lucide-react';
import { BeamCalculation, ClauseKind, ExposureCondition } from '../types/beam';
import { CLAUSE_KIND_META, CLAUSE_MAP, getLocalHref, getPdfPage } from '../data/is456Clauses';

interface DesignStepsProps {
  calc: BeamCalculation;
  exposure: ExposureCondition;
  activeStep: number;
  pdfFilename: string;
  pdfOffset: number;
  onSelectStep: (step: number) => void;
  onOpenClause: (clauseId: string) => void;
}

interface StepPalette {
  ring: string;
  cardBg: string;
  cardBorder: string;
  headerBg: string;
  headerText: string;
  numBadge: string;
  sectionLabel: string;
  eqBg: string;
  eqBorder: string;
  eqLabel: string;
  valColor: string;
  resultBg: string;
  resultBorder: string;
  resultText: string;
  refTagBg: string;
}

const STEP_PALETTES: StepPalette[] = [
  // Step 1 — Indigo / Periwinkle
  {
    ring: '#4f46e5',
    cardBg: 'bg-indigo-50/35',
    cardBorder: 'border-indigo-200',
    headerBg: 'bg-gradient-to-r from-indigo-600 to-blue-600',
    headerText: 'text-white',
    numBadge: 'bg-white/20 text-white border border-white/30',
    sectionLabel: 'text-indigo-800',
    eqBg: 'bg-indigo-50/80',
    eqBorder: 'border-indigo-200',
    eqLabel: 'text-indigo-700',
    valColor: 'text-indigo-800',
    resultBg: 'bg-indigo-900',
    resultBorder: 'border-indigo-800',
    resultText: 'text-indigo-50',
    refTagBg: 'bg-indigo-600 text-white',
  },
  // Step 2 — Sky / Cyan
  {
    ring: '#0284c7',
    cardBg: 'bg-sky-50/35',
    cardBorder: 'border-sky-200',
    headerBg: 'bg-gradient-to-r from-sky-600 to-cyan-600',
    headerText: 'text-white',
    numBadge: 'bg-white/20 text-white border border-white/30',
    sectionLabel: 'text-sky-800',
    eqBg: 'bg-sky-50/80',
    eqBorder: 'border-sky-200',
    eqLabel: 'text-sky-700',
    valColor: 'text-sky-800',
    resultBg: 'bg-sky-900',
    resultBorder: 'border-sky-800',
    resultText: 'text-sky-50',
    refTagBg: 'bg-sky-600 text-white',
  },
  // Step 3 — Amber / Orange
  {
    ring: '#d97706',
    cardBg: 'bg-amber-50/40',
    cardBorder: 'border-amber-200',
    headerBg: 'bg-gradient-to-r from-amber-500 to-orange-500',
    headerText: 'text-white',
    numBadge: 'bg-white/20 text-white border border-white/30',
    sectionLabel: 'text-amber-900',
    eqBg: 'bg-amber-50/85',
    eqBorder: 'border-amber-200',
    eqLabel: 'text-amber-800',
    valColor: 'text-orange-800',
    resultBg: 'bg-amber-950',
    resultBorder: 'border-amber-900',
    resultText: 'text-amber-50',
    refTagBg: 'bg-amber-600 text-white',
  },
  // Step 4 — Emerald / Mint
  {
    ring: '#059669',
    cardBg: 'bg-emerald-50/35',
    cardBorder: 'border-emerald-200',
    headerBg: 'bg-gradient-to-r from-emerald-600 to-teal-600',
    headerText: 'text-white',
    numBadge: 'bg-white/20 text-white border border-white/30',
    sectionLabel: 'text-emerald-900',
    eqBg: 'bg-emerald-50/80',
    eqBorder: 'border-emerald-200',
    eqLabel: 'text-emerald-800',
    valColor: 'text-emerald-800',
    resultBg: 'bg-emerald-950',
    resultBorder: 'border-emerald-900',
    resultText: 'text-emerald-50',
    refTagBg: 'bg-emerald-600 text-white',
  },
  // Step 5 — Rose / Berry
  {
    ring: '#e11d48',
    cardBg: 'bg-rose-50/35',
    cardBorder: 'border-rose-200',
    headerBg: 'bg-gradient-to-r from-rose-600 to-pink-600',
    headerText: 'text-white',
    numBadge: 'bg-white/20 text-white border border-white/30',
    sectionLabel: 'text-rose-900',
    eqBg: 'bg-rose-50/80',
    eqBorder: 'border-rose-200',
    eqLabel: 'text-rose-800',
    valColor: 'text-rose-800',
    resultBg: 'bg-rose-950',
    resultBorder: 'border-rose-900',
    resultText: 'text-rose-50',
    refTagBg: 'bg-rose-600 text-white',
  },
  // Step 6 — Violet / Plum
  {
    ring: '#7c3aed',
    cardBg: 'bg-violet-50/35',
    cardBorder: 'border-violet-200',
    headerBg: 'bg-gradient-to-r from-violet-600 to-purple-600',
    headerText: 'text-white',
    numBadge: 'bg-white/20 text-white border border-white/30',
    sectionLabel: 'text-violet-900',
    eqBg: 'bg-violet-50/80',
    eqBorder: 'border-violet-200',
    eqLabel: 'text-violet-800',
    valColor: 'text-violet-800',
    resultBg: 'bg-violet-950',
    resultBorder: 'border-violet-900',
    resultText: 'text-violet-50',
    refTagBg: 'bg-violet-600 text-white',
  },
  // Step 7 — Teal / Slate-Aqua
  {
    ring: '#0d9488',
    cardBg: 'bg-teal-50/35',
    cardBorder: 'border-teal-200',
    headerBg: 'bg-gradient-to-r from-teal-600 to-emerald-700',
    headerText: 'text-white',
    numBadge: 'bg-white/20 text-white border border-white/30',
    sectionLabel: 'text-teal-900',
    eqBg: 'bg-teal-50/80',
    eqBorder: 'border-teal-200',
    eqLabel: 'text-teal-800',
    valColor: 'text-teal-800',
    resultBg: 'bg-teal-950',
    resultBorder: 'border-teal-900',
    resultText: 'text-teal-50',
    refTagBg: 'bg-teal-600 text-white',
  },
];

function KindIcon({ kind }: { kind: ClauseKind }) {
  if (kind === 'table') return <Table2 className="w-3.5 h-3.5 shrink-0" />;
  if (kind === 'figure') return <ImageIcon className="w-3.5 h-3.5 shrink-0" />;
  if (kind === 'annex') return <Layers className="w-3.5 h-3.5 shrink-0" />;
  if (kind === 'amend') return <AlertCircle className="w-3.5 h-3.5 shrink-0" />;
  return <Scale className="w-3.5 h-3.5 shrink-0" />;
}

interface CalcRow {
  label: string;
  refTag?: string;
  formula?: ReactNode;
  sub?: ReactNode;
  value: ReactNode;
  tone?: 'default' | 'good' | 'warn' | 'accent';
}

interface ResultItem {
  label: string;
  value: string;
}

interface UnitItem {
  symbol: string;
  conversion: ReactNode;
}

interface StepRef {
  tag: string;
  clauseId: string;
}

interface StepShellProps {
  num: number;
  title: string;
  subtitle: string;
  refs: StepRef[];
  units: UnitItem[];
  rows: CalcRow[];
  extraContent?: ReactNode;
  results: ResultItem[];
  passed: boolean;
  activeStep: number;
  pdfFilename: string;
  pdfOffset: number;
  onSelectStep: (step: number) => void;
  onOpenClause: (clauseId: string) => void;
}

function StepShell({
  num,
  title,
  subtitle,
  refs,
  units,
  rows,
  extraContent,
  results,
  passed,
  activeStep,
  pdfFilename,
  pdfOffset,
  onSelectStep,
  onOpenClause,
}: StepShellProps) {
  const p = STEP_PALETTES[num - 1];
  const act = activeStep === num;

  return (
    <article
      onClick={() => onSelectStep(num)}
      style={{ ['--step-ring' as string]: p.ring }}
      className={`step-card cursor-pointer rounded-2xl border overflow-hidden shadow-sm ${p.cardBg} ${
        act ? 'is-active border-transparent' : p.cardBorder
      }`}
    >
      {/* Colour-rich step header */}
      <div className={`${p.headerBg} ${p.headerText} px-5 py-3.5 flex flex-wrap items-center justify-between gap-2`}>
        <div className="flex items-center gap-3 min-w-0">
          <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold tracking-wide shrink-0 ${p.numBadge}`}>
            STEP {num}
          </span>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold leading-tight truncate">{title}</h3>
            <p className="text-[11px] text-white/85 leading-snug mt-0.5">{subtitle}</p>
          </div>
        </div>
        <div
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 border ${
            passed
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {passed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
          <span>{passed ? 'PASS / SAFE' : 'ACTION NEEDED'}</span>
        </div>
      </div>

      {/* Vertical solving body with generous spacing */}
      <div className="p-4 sm:p-5 space-y-5 bg-white/85">
        {/* A. Unique Color-Coded IS 456:2000 References (vertical list, never confusing pills) */}
        <section className="space-y-2">
          <div className={`flex items-center gap-1.5 text-xs font-extrabold ${p.sectionLabel}`}>
            <BookMarked className="w-3.5 h-3.5" />
            <span>IS 456:2000 References Used Here (click any row to open PDF page)</span>
          </div>
          <div className="space-y-2">
            {refs.map((r) => {
              const entry = CLAUSE_MAP.get(r.clauseId);
              if (!entry) return null;
              const style = CLAUSE_KIND_META[entry.kind];
              const pg = getPdfPage(entry, pdfOffset);
              const bisTxt = entry.fixedPdfPg !== null ? entry.bisPg : `BIS Pg. ${entry.bisPg}`;
              const href = getLocalHref(entry, pdfFilename, pdfOffset);

              return (
                <button
                  key={`${r.tag}-${r.clauseId}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenClause(r.clauseId);
                  }}
                  title={`Open ${entry.clause} (${href})`}
                  className={`clause-row-btn w-full text-left rounded-xl border ${style.bg} ${style.border} px-3 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2`}
                >
                  <div className="flex items-start sm:items-center gap-2 min-w-0">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono-eng font-extrabold shrink-0 ${p.refTagBg}`}>
                      {r.tag}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-extrabold tracking-wide shrink-0 ${style.chipBg} ${style.chipText}`}
                    >
                      <KindIcon kind={entry.kind} />
                      <span>{style.label}</span>
                    </span>
                    <div className="min-w-0">
                      <div className={`text-xs font-extrabold leading-tight ${style.text}`}>
                        {entry.clause}
                      </div>
                      <div className="text-[11px] font-medium text-slate-700 leading-snug">
                        {entry.shortRole}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-mono-eng font-bold shrink-0 self-start sm:self-center ${style.pgBg} ${style.pgText}`}
                  >
                    <span>
                      {bisTxt} → PDF {pg}
                    </span>
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* B. Vertical Unit Conversions */}
        <section className="space-y-2">
          <div className="text-xs font-extrabold text-orange-800">Unit Conversions</div>
          <div className="rounded-xl bg-gradient-to-b from-amber-50 to-orange-50/70 border border-amber-200 divide-y divide-amber-200/70 overflow-hidden">
            {units.map((u, idx) => (
              <div
                key={idx}
                className="px-3.5 py-2 flex flex-col gap-0.5 font-mono-eng text-xs text-amber-950"
              >
                <span className="text-[10.5px] font-sans font-bold text-amber-800">{u.symbol}</span>
                <span className="leading-relaxed">{u.conversion}</span>
              </div>
            ))}
          </div>
        </section>

        {/* C. Strictly Vertical Step-by-Step Solving Rows */}
        <section className="space-y-3">
          <div className={`text-xs font-extrabold ${p.sectionLabel}`}>
            Vertical Calculation Flow
          </div>
          <div className="space-y-3">
            {rows.map((row, idx) => {
              const valueTone =
                row.tone === 'good'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : row.tone === 'warn'
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : row.tone === 'accent'
                  ? 'bg-yellow-50 border-yellow-300 text-amber-950'
                  : `bg-white ${p.eqBorder} ${p.valColor}`;

              return (
                <div
                  key={idx}
                  className={`rounded-xl border overflow-hidden shadow-xs ${p.eqBorder}`}
                >
                  {/* Row title + linked clause tag */}
                  <div className={`px-3.5 py-2 ${p.eqBg} border-b ${p.eqBorder} flex items-center justify-between gap-2`}>
                    <span className={`text-xs font-bold ${p.eqLabel}`}>
                      {num}.{idx + 1} {row.label}
                    </span>
                    {row.refTag && (
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono-eng font-extrabold shrink-0 ${p.refTagBg}`}>
                        {row.refTag}
                      </span>
                    )}
                  </div>

                  {/* Formula line */}
                  {row.formula && (
                    <div className="px-3.5 py-2 bg-slate-50/90 border-b border-slate-200/80">
                      <div className="text-[10px] font-bold text-slate-500 mb-0.5">Formula</div>
                      <div className="font-mono-eng text-xs text-slate-900 leading-relaxed">
                        {row.formula}
                      </div>
                    </div>
                  )}

                  {/* Substitution line */}
                  {row.sub && (
                    <div className="px-3.5 py-2 bg-white border-b border-slate-200/80">
                      <div className="text-[10px] font-bold text-slate-500 mb-0.5">Substitution</div>
                      <div className="font-mono-eng text-xs text-slate-700 leading-relaxed">
                        {row.sub}
                      </div>
                    </div>
                  )}

                  {/* Final answer for this equation */}
                  <div className={`px-3.5 py-2 border-t-0 flex items-center justify-between gap-2 ${valueTone}`}>
                    <span className="text-[10px] font-bold opacity-80">Value</span>
                    <span className="font-mono-eng text-xs sm:text-sm font-extrabold text-right">
                      {row.value}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          {extraContent}
        </section>

        {/* D. Colour-Coded Vertical Step Answer Summary */}
        <section className={`rounded-xl border p-3.5 space-y-2 ${p.resultBg} ${p.resultBorder} ${p.resultText}`}>
          <div className="text-[11px] font-extrabold opacity-80">
            Step {num} Answer Summary
          </div>
          <div className="space-y-1.5 divide-y divide-white/15">
            {results.map((res, i) => (
              <div key={i} className={`flex flex-wrap items-baseline justify-between gap-2 ${i > 0 ? 'pt-1.5' : ''}`}>
                <span className="text-xs text-white/80 font-medium">{res.label}</span>
                <span className="font-mono-eng text-sm font-extrabold text-white">{res.value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </article>
  );
}

export function DesignSteps({
  calc: c,
  exposure,
  activeStep,
  pdfFilename,
  pdfOffset,
  onSelectStep,
  onOpenClause,
}: DesignStepsProps) {
  const isWsm = c.mode === 'wsm';
  const steelOk = c.barsT.areaProv >= c.AsMin && c.barsT.areaProv <= c.AsMax;
  const shared = { activeStep, pdfFilename, pdfOffset, onSelectStep, onOpenClause };

  return (
    <div id="stepsContainer" className="space-y-6">
      {/* Legend explaining unique clause kinds once at top */}
      <div className="rounded-2xl bg-white border border-slate-200 p-3.5 shadow-xs space-y-2 no-print">
        <div className="text-xs font-extrabold text-slate-900">
          Clause Badge Guide (each code type has its own colour)
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['clause', 'table', 'figure', 'annex', 'amend'] as ClauseKind[]).map((kind) => {
            const st = CLAUSE_KIND_META[kind];
            return (
              <span
                key={kind}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10.5px] font-bold border ${st.bg} ${st.border} ${st.text}`}
              >
                <span className={`inline-flex items-center justify-center w-4 h-4 rounded ${st.chipBg} ${st.chipText}`}>
                  <KindIcon kind={kind} />
                </span>
                <span>{st.label}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* STEP 1 */}
      <StepShell
        {...shared}
        num={1}
        title="Design Constants, Material Properties & Cover"
        subtitle="Determine concrete/steel strengths, stress-block constants, and durability cover."
        refs={
          isWsm
            ? [
                { tag: 'R1', clauseId: 'c3' },
                { tag: 'R2', clauseId: 'c4' },
                { tag: 'R3', clauseId: 'c2' },
                { tag: 'R4', clauseId: 'c21' },
                { tag: 'R5', clauseId: 'c33' },
              ]
            : [
                { tag: 'R1', clauseId: 'c9' },
                { tag: 'R2', clauseId: 'c8' },
                { tag: 'R3', clauseId: 'c11' },
                { tag: 'R4', clauseId: 'c13' },
                { tag: 'R5', clauseId: 'c33' },
              ]
        }
        units={[
          { symbol: 'Characteristic Concrete Strength (fck)', conversion: <>M{c.fck} = {c.fck} MPa = <strong>{c.fck} N/mm²</strong></> },
          { symbol: 'Yield Strength of Steel (fy)', conversion: <>Fe {c.fy} = {c.fy} MPa = <strong>{c.fy} N/mm²</strong></> },
          { symbol: 'Nominal Clear Cover (c)', conversion: <>{exposure} Exposure → <strong>{c.c} mm</strong></> },
        ]}
        rows={
          isWsm
            ? [
                { label: 'Permissible Concrete Bending Stress', refTag: 'R1', formula: <>σ<sub>cbc</sub> from IS 456 Table 21 (M{c.fck})</>, value: `${c.sigmaCbc} N/mm²` },
                { label: 'Permissible Steel Tensile Stress', refTag: 'R2', formula: <>σ<sub>st</sub> from IS 456 Table 22 (Fe {c.fy})</>, value: `${c.sigmaSt} N/mm²` },
                { label: 'Modular Ratio (m)', refTag: 'R3', formula: <>m = 280 / (3 · σ<sub>cbc</sub>)</>, sub: <>m = 280 / (3 × {c.sigmaCbc})</>, value: c.m?.toFixed(2) ?? '-' },
                { label: 'Neutral Axis Depth Factor (k)', refTag: 'R3', formula: <>k = (m · σ<sub>cbc</sub>) / (m · σ<sub>cbc</sub> + σ<sub>st</sub>)</>, sub: <>k = ({c.m?.toFixed(2)} × {c.sigmaCbc}) / ({((c.m ?? 0) * (c.sigmaCbc ?? 0)).toFixed(2)} + {c.sigmaSt})</>, value: c.k?.toFixed(3) ?? '-' },
                { label: 'Lever Arm Factor (j)', refTag: 'R3', formula: <>j = 1 − (k / 3)</>, sub: <>j = 1 − ({c.k?.toFixed(3)} / 3)</>, value: c.j?.toFixed(3) ?? '-' },
                { label: 'Moment of Resistance Factor (Q)', refTag: 'R3', formula: <>Q = 0.5 · σ<sub>cbc</sub> · k · j</>, sub: <>Q = 0.5 × {c.sigmaCbc} × {c.k?.toFixed(3)} × {c.j?.toFixed(3)}</>, value: `${c.Q?.toFixed(3)} N/mm²`, tone: 'accent' },
              ]
            : [
                { label: 'Concrete Modulus of Elasticity (Ec)', refTag: 'R1', formula: <>E<sub>c</sub> = 5000 · √f<sub>ck</sub></>, sub: <>E<sub>c</sub> = 5000 × √{c.fck}</>, value: `${Math.round(c.Ec)} N/mm²` },
                { label: 'Steel Modulus of Elasticity (Es)', refTag: 'R2', formula: <>E<sub>s</sub> = 2 × 10⁵ N/mm²</>, value: '200,000 N/mm²' },
                { label: 'Partial Safety Factors for Materials', refTag: 'R3', formula: <>Concrete γ<sub>m</sub> = 1.50<br />Steel γ<sub>m</sub> = 1.15</>, value: 'γc = 1.50, γs = 1.15' },
                { label: 'Limiting Neutral Axis Ratio', refTag: 'R4', formula: <>x<sub>u,max</sub> / d for Fe {c.fy}</>, value: c.xuMaxRatio.toFixed(2) },
                { label: 'Limiting Moment Coefficient (Ru,lim)', refTag: 'R4', formula: <>R<sub>u,lim</sub> = 0.36 · (x<sub>u,max</sub>/d) · [1 − 0.42 · (x<sub>u,max</sub>/d)]</>, sub: <>R<sub>u,lim</sub> = 0.36 × {c.xuMaxRatio} × (1 − 0.42 × {c.xuMaxRatio})</>, value: c.RuLim.toFixed(4), tone: 'accent' },
                { label: 'Durability Cover (Table 16)', refTag: 'R5', formula: <>Minimum nominal cover for {exposure} exposure</>, value: `${c.c} mm`, tone: 'good' },
              ]
        }
        results={
          isWsm
            ? [
                { label: 'Modular Ratio (m)', value: c.m?.toFixed(2) ?? '-' },
                { label: 'Moment Factor (Q)', value: `${c.Q?.toFixed(3)} N/mm²` },
                { label: 'Nominal Cover (c)', value: `${c.c} mm` },
              ]
            : [
                { label: 'Limiting NA Ratio (xu,max / d)', value: c.xuMaxRatio.toFixed(2) },
                { label: 'Ru,lim Coefficient', value: c.RuLim.toFixed(4) },
                { label: 'Nominal Cover (c)', value: `${c.c} mm` },
              ]
        }
        passed={true}
      />

      {/* STEP 2 */}
      <StepShell
        {...shared}
        num={2}
        title="Section Geometry, Effective Span & Depth"
        subtitle="Compute effective cover d′, effective depth d, and flange width (if T/L beam)."
        refs={[
          { tag: 'R1', clauseId: 'c22' },
          { tag: 'R2', clauseId: 'c24' },
          { tag: 'R3', clauseId: 'c32' },
          ...(c.mode === 'flanged' ? [{ tag: 'R4', clauseId: 'c17' }] : []),
        ]}
        units={[
          { symbol: 'Effective Span (L)', conversion: <>{c.Leff_m.toFixed(2)} m × 1000 = <strong>{c.Leff_mm.toFixed(0)} mm</strong></> },
          { symbol: 'Breadth (b) & Overall Depth (D)', conversion: <>b = <strong>{c.b} mm</strong><br />D = <strong>{c.D} mm</strong></> },
        ]}
        rows={[
          { label: 'Effective Span Check', refTag: 'R1', formula: <>L<sub>eff</sub> = min(Clear Span + d, c/c of Supports)</>, value: `${c.Leff_m.toFixed(2)} m (${c.Leff_mm.toFixed(0)} mm)` },
          { label: 'Cover Requirement Check', refTag: 'R3', formula: <>c ≥ max(Exposure Cover, Bar φ<sub>t</sub> = {c.diaT} mm)</>, sub: <>{c.c} mm vs {c.diaT} mm</>, value: c.c >= c.diaT ? `OK (${c.c} mm ≥ ${c.diaT} mm)` : `Low (${c.c} mm < ${c.diaT} mm)`, tone: c.c >= c.diaT ? 'good' : 'warn' },
          { label: 'Effective Tension Cover (d′)', refTag: 'R2', formula: <>d′ = c + φ<sub>v</sub> + (φ<sub>t</sub> / 2)</>, sub: <>d′ = {c.c} + {c.diaV} + ({c.diaT} / 2)</>, value: `${c.dPrime.toFixed(1)} mm` },
          { label: 'Effective Depth (d)', refTag: 'R2', formula: <>d = D − d′</>, sub: <>d = {c.D} − {c.dPrime.toFixed(1)}</>, value: `${c.d.toFixed(1)} mm`, tone: 'accent' },
          ...(c.mode === 'flanged'
            ? [
                {
                  label: `Effective Flange Width (bf — ${c.flangeType}-Beam)`,
                  refTag: 'R4',
                  formula: <>b<sub>f</sub> = (l<sub>0</sub> / {c.flangeType === 'T' ? 6 : 12}) + b<sub>w</sub> + {c.flangeType === 'T' ? 6 : 3} · D<sub>f</sub></>,
                  sub: <>Auto Cl. 23.1.2 = ({c.Leff_mm.toFixed(0)} / {c.flangeType === 'T' ? 6 : 12}) + {c.b} + {c.flangeType === 'T' ? 6 : 3} × {c.Df} = {c.bfAuto} mm</>,
                  value: `${c.bf} mm (Df = ${c.Df} mm)`,
                  tone: 'good' as const,
                },
              ]
            : []),
        ]}
        results={[
          { label: 'Effective Depth (d)', value: `${c.d.toFixed(1)} mm` },
          { label: 'Effective Span (L)', value: `${c.Leff_m.toFixed(2)} m` },
          ...(c.mode === 'flanged' ? [{ label: 'Effective Flange Width (bf)', value: `${c.bf} mm` }] : []),
        ]}
        passed={c.c >= c.diaT}
      />

      {/* STEP 3 */}
      <StepShell
        {...shared}
        num={3}
        title="Design Loads, Bending Moment & Shear Force"
        subtitle="Calculate self-weight, apply partial safety factor γf, and convert to N·mm / N."
        refs={[
          { tag: 'R1', clauseId: 'c1' },
          { tag: 'R2', clauseId: 'c11' },
        ]}
        units={[
          { symbol: 'Design Bending Moment (M)', conversion: <>{c.M_design_kNm.toFixed(1)} kN·m × 10⁶ = <strong>{(c.M_design_Nmm / 1e6).toFixed(2)} × 10⁶ N·mm</strong></> },
          { symbol: 'Design Shear Force (V)', conversion: <>{c.V_design_kN.toFixed(1)} kN × 10³ = <strong>{Math.round(c.V_design_N).toLocaleString()} N</strong></> },
        ]}
        rows={[
          { label: 'Beam Self-Weight', refTag: 'R1', formula: <>w<sub>sw</sub> = b × D × 25 kN/m³</>, sub: <>w<sub>sw</sub> = {(c.b / 1000).toFixed(2)} × {(c.D / 1000).toFixed(2)} × 25</>, value: `${c.selfWt_kNm.toFixed(2)} kN/m` },
          { label: 'Load Factor & Equivalent UDL', refTag: 'R2', formula: <>γ<sub>f</sub> = {isWsm ? '1.0 (Working Stress)' : '1.5 (Limit State)'}<br />w<sub>d</sub> = γ<sub>f</sub> × w<sub>work</sub></>, sub: <>w<sub>work</sub> = {c.w_work.toFixed(2)} kN/m</>, value: `${c.w_design.toFixed(2)} kN/m` },
          { label: isWsm ? 'Working Bending Moment (M)' : 'Factored Bending Moment (Mu)', refTag: 'R2', formula: <>M = (w<sub>d</sub> · L²) / 8</>, value: `${c.M_design_kNm.toFixed(1)} kN·m`, tone: 'accent' },
          { label: isWsm ? 'Working Shear Force (V)' : 'Factored Shear Force (Vu)', refTag: 'R2', formula: <>V = (w<sub>d</sub> · L) / 2</>, value: `${c.V_design_kN.toFixed(1)} kN`, tone: 'accent' },
        ]}
        results={[
          { label: isWsm ? 'Working Moment (M)' : 'Factored Moment (Mu)', value: `${c.M_design_kNm.toFixed(1)} kN·m` },
          { label: isWsm ? 'Working Shear (V)' : 'Factored Shear (Vu)', value: `${c.V_design_kN.toFixed(1)} kN` },
        ]}
        passed={true}
      />

      {/* STEP 4 */}
      <StepShell
        {...shared}
        num={4}
        title="Limiting Moment Check & Neutral Axis"
        subtitle="Compare applied moment with balanced/limiting capacity and classify the section."
        refs={
          isWsm
            ? [{ tag: 'R1', clauseId: 'c2' }]
            : c.mode === 'flanged'
            ? [
                { tag: 'R1', clauseId: 'c12' },
                { tag: 'R2', clauseId: 'c19' },
                { tag: 'R3', clauseId: 'c20' },
              ]
            : [
                { tag: 'R1', clauseId: 'c12' },
                { tag: 'R2', clauseId: 'c14' },
                { tag: 'R3', clauseId: 'c15' },
              ]
        }
        units={[
          { symbol: 'Moment Units', conversion: <>N·mm ÷ 10⁶ = <strong>kN·m</strong></> },
          { symbol: 'Neutral Axis & Lever Arm', conversion: <>Reported in <strong>mm</strong> from top extreme compression fibre</> },
        ]}
        rows={
          isWsm
            ? [
                { label: 'Critical Neutral Axis Depth (xc)', refTag: 'R1', formula: <>x<sub>c</sub> = k · d</>, sub: <>x<sub>c</sub> = {c.k?.toFixed(3)} × {c.d.toFixed(1)}</>, value: `${c.xc?.toFixed(1)} mm` },
                { label: 'Balanced Moment Capacity (MR,bal)', refTag: 'R1', formula: <>M<sub>R,bal</sub> = Q · b · d² ÷ 10⁶</>, sub: <>M<sub>R,bal</sub> = {c.Q?.toFixed(3)} × {c.b} × {c.d.toFixed(0)}² ÷ 10⁶</>, value: `${c.MR_bal_kNm?.toFixed(1)} kN·m`, tone: 'accent' },
                { label: 'Actual Neutral Axis Depth (xa)', refTag: 'R1', formula: <>0.5·b·x<sub>a</sub>² = m·A<sub>st</sub>·(d − x<sub>a</sub>)</>, value: `${c.naDepth.toFixed(1)} mm` },
                { label: 'Section Classification Check', formula: <>Compare M vs M<sub>R,bal</sub></>, sub: <>{c.M_design_kNm.toFixed(1)} kN·m vs {c.MR_bal_kNm?.toFixed(1)} kN·m</>, value: c.isOver ? 'Over-Reinforced (Increase D)' : 'Under-Reinforced (SAFE)', tone: c.isOver ? 'warn' : 'good' },
              ]
            : [
                { label: 'Maximum Neutral Axis Depth (xu,max)', refTag: 'R1', formula: <>x<sub>u,max</sub> = {c.xuMaxRatio} · d</>, sub: <>x<sub>u,max</sub> = {c.xuMaxRatio} × {c.d.toFixed(1)}</>, value: `${c.xuMax.toFixed(1)} mm` },
                { label: 'Limiting Moment Capacity (Mu,lim)', refTag: 'R2', formula: <>M<sub>u,lim</sub> = R<sub>u,lim</sub> · f<sub>ck</sub> · b · d² ÷ 10⁶</>, sub: <>R<sub>u,lim</sub> = {c.RuLim.toFixed(4)}, f<sub>ck</sub> = {c.fck} N/mm²</>, value: `${(c.MuLim_kNm || c.MuLimRect_kNm).toFixed(1)} kN·m`, tone: 'accent' },
                { label: 'Actual Neutral Axis Depth (xu)', refTag: 'R1', formula: <>C = T equilibrium (0.36 f<sub>ck</sub> b x<sub>u</sub> = 0.87 f<sub>y</sub> A<sub>st</sub>)</>, value: `${c.naDepth.toFixed(1)} mm` },
                ...(c.mode === 'flanged'
                  ? [
                      {
                        label: 'Flange Case & Stress Block Depth (yf)',
                        refTag: 'R3',
                        formula: <>Check x<sub>u</sub> vs D<sub>f</sub> = {c.Df} mm and D<sub>f</sub>/x<sub>u</sub> vs 0.43</>,
                        sub: <>{c.flangeCaseDesc}</>,
                        value: `yf = ${c.yf?.toFixed(1)} mm`,
                        tone: 'good' as const,
                      },
                    ]
                  : [
                      {
                        label: 'Flexural Check (Mu vs Mu,lim)',
                        refTag: 'R3',
                        formula: <>Note: Amend. 2 corrects G-1.1(d) to reference Cl. 38.1</>,
                        sub: <>{c.Mu_kNm.toFixed(1)} kN·m vs {(c.MuLim_kNm || c.MuLimRect_kNm).toFixed(1)} kN·m</>,
                        value: c.mode === 'singly' && c.isOver ? 'Mu > Mu,lim → Switch to Doubly' : 'Within Capacity (SAFE)',
                        tone: (c.mode === 'singly' && c.isOver ? 'warn' : 'good') as 'warn' | 'good',
                      },
                    ]),
                { label: 'Lever Arm (z)', refTag: 'R1', formula: <>z = d − 0.42 · x<sub>u</sub></>, sub: <>z = {c.d.toFixed(1)} − 0.42 × {c.naDepth.toFixed(1)}</>, value: `${c.leverArm.toFixed(1)} mm` },
              ]
        }
        results={[
          { label: isWsm ? 'Balanced MR,bal' : 'Limiting Mu,lim', value: `${(isWsm ? c.MR_bal_kNm : c.MuLim_kNm || c.MuLimRect_kNm)?.toFixed(1)} kN·m` },
          { label: 'Actual NA Depth', value: `${c.naDepth.toFixed(1)} mm` },
          { label: 'Lever Arm (z)', value: `${c.leverArm.toFixed(1)} mm` },
        ]}
        passed={!((c.mode === 'singly' && c.isOver) || (isWsm && c.isOver))}
      />

      {/* STEP 5 */}
      <StepShell
        {...shared}
        num={5}
        title="Main Flexural Reinforcement & Spacing"
        subtitle="Size bottom tension bars, top compression/hanger bars, and verify spacing limits."
        refs={[
          { tag: 'R1', clauseId: 'c14' },
          { tag: 'R2', clauseId: 'c31' },
          { tag: 'R3', clauseId: 'c32' },
          { tag: 'R4', clauseId: 'c33' },
          ...(c.mode === 'flanged' ? [{ tag: 'R5', clauseId: 'c16' }] : []),
        ]}
        units={[
          { symbol: 'Steel Area Units', conversion: <>All areas calculated in <strong>mm²</strong></> },
          { symbol: 'Tension Steel Percentage (pt)', conversion: <>p<sub>t</sub> = 100 × {Math.round(c.barsT.areaProv)} ÷ ({c.b} × {c.d.toFixed(0)}) = <strong>{c.ptProv.toFixed(2)}%</strong></> },
        ]}
        rows={[
          {
            label: 'Required Tension Steel (Ast,req)',
            refTag: 'R1',
            formula:
              c.mode === 'doubly'
                ? <>A<sub>st</sub> = A<sub>st1</sub> + A<sub>st2</sub></>
                : isWsm
                ? <>A<sub>st</sub> = M / (σ<sub>st</sub> · j · d)</>
                : <>A<sub>st</sub> = (0.5 f<sub>ck</sub>/f<sub>y</sub>)[1 − √(1 − 4.6 M<sub>u</sub>/(f<sub>ck</sub>bd²))] b d</>,
            value: `${Math.round(c.AstReq)} mm²`,
          },
          {
            label: 'Provided Tension Bars (Bottom)',
            refTag: 'R1',
            formula: <>Choose bar count with {c.diaT} mm φ bars</>,
            sub: <>Area provided = {Math.round(c.barsT.areaProv)} mm² ({c.barsT.layers} layer{c.barsT.layers > 1 ? 's' : ''})</>,
            value: c.barsT.label,
            tone: 'accent',
          },
          ...(c.AscReq > 0
            ? [
                {
                  label: 'Compression Steel Strain & Stress (fsc)',
                  refTag: 'R1',
                  formula: <>ε<sub>sc</sub> = 0.0035 · (1 − d′ / x<sub>u,max</sub>)</>,
                  sub: <>ε<sub>sc</sub> = {c.esc.toFixed(4)} ⇒ f<sub>sc</sub> = {c.fsc?.toFixed(1)} N/mm²</>,
                  value: `${Math.round(c.AscReq)} mm² req.`,
                },
                {
                  label: 'Provided Compression Bars (Top)',
                  refTag: 'R1',
                  formula: <>A<sub>sc</sub> = (M<sub>u</sub> − M<sub>u,lim</sub>) / [(f<sub>sc</sub> − 0.446 f<sub>ck</sub>)(d − d′)]</>,
                  value: c.barsC.label,
                  tone: 'good' as const,
                },
              ]
            : [
                {
                  label: 'Top Hanger Bars',
                  refTag: 'R4',
                  formula: <>Minimum 2 bars to hold stirrups in cage</>,
                  value: c.barsC.label,
                },
              ]),
          {
            label: 'Minimum & Maximum Steel Limits',
            refTag: 'R4',
            formula: <>A<sub>s,min</sub> = 0.85 b d / f<sub>y</sub><br />A<sub>s,max</sub> = 0.04 b D</>,
            sub: <>{Math.round(c.AsMin)} mm² ≤ {Math.round(c.barsT.areaProv)} mm² ≤ {Math.round(c.AsMax)} mm²</>,
            value: steelOk ? 'PASS (Within Limits)' : 'FAIL (Out of Limits)',
            tone: steelOk ? 'good' : 'warn',
          },
          {
            label: 'Clear Horizontal Bar Spacing (sh)',
            refTag: 'R2',
            formula: <>s<sub>h</sub> ≥ max(φ<sub>t</sub>, 25 mm) = {c.barsT.minClearSp} mm</>,
            value: `${c.barsT.sh.toFixed(0)} mm (${c.barsT.spacingOk ? 'OK' : 'Tight'})`,
            tone: c.barsT.spacingOk ? 'good' : 'warn',
          },
          {
            label: 'Side-Face Reinforcement (D > 750 mm)',
            refTag: 'R4',
            formula: <>Mandatory 0.1% of web area when D &gt; 750 mm</>,
            value: c.needsSideFace ? `4-12φ (${Math.round(c.AsSideTotal)} mm²)` : 'Not Required',
          },
        ]}
        results={[
          { label: 'Bottom Tension Steel', value: c.barsT.label },
          { label: c.AscReq > 0 ? 'Top Compression Steel' : 'Top Hanger Steel', value: c.barsC.label },
          { label: 'Percentage Steel (pt)', value: `${c.ptProv.toFixed(2)}%` },
        ]}
        passed={steelOk}
      />

      {/* STEP 6 */}
      <StepShell
        {...shared}
        num={6}
        title="Shear Design, Development Length & Deflection"
        subtitle="Check nominal shear stress, design 2-legged stirrups, anchorage Ld, and L/d ratio."
        refs={
          isWsm
            ? [
                { tag: 'R1', clauseId: 'c5' },
                { tag: 'R2', clauseId: 'c6' },
                { tag: 'R3', clauseId: 'c7' },
                { tag: 'R4', clauseId: 'c28' },
                { tag: 'R5', clauseId: 'c25' },
                { tag: 'R6', clauseId: 'c26' },
              ]
            : [
                { tag: 'R1', clauseId: 'c35' },
                { tag: 'R2', clauseId: 'c36' },
                { tag: 'R3', clauseId: 'c34' },
                { tag: 'R4', clauseId: 'c28' },
                { tag: 'R5', clauseId: 'c29' },
                { tag: 'R6', clauseId: 'c25' },
                { tag: 'R7', clauseId: 'c26' },
              ]
        }
        units={[
          { symbol: 'Stirrup Area (Asv — 2-Legged)', conversion: <>2 × (π × {c.diaV}² / 4) = <strong>{c.Asv.toFixed(1)} mm²</strong></> },
          { symbol: 'Design Bond Stress (τbd)', conversion: <>Including +60% deformed bar bonus (if Fe &gt; 250) = <strong>{c.tauBd.toFixed(2)} N/mm²</strong></> },
        ]}
        rows={[
          {
            label: 'Nominal Shear Stress (τv)',
            refTag: 'R1',
            formula: <>τ<sub>v</sub> = V / (b · d) ≤ τ<sub>c,max</sub></>,
            sub: <>τ<sub>v</sub> = {Math.round(c.V_design_N)} / ({c.b} × {c.d.toFixed(0)}) vs τ<sub>c,max</sub> = {c.tauCmax.toFixed(1)} N/mm²</>,
            value: `${c.tauV.toFixed(2)} N/mm² (${c.shearOk ? 'SAFE' : 'EXCEEDS τc,max'})`,
            tone: c.shearOk ? 'good' : 'warn',
          },
          {
            label: 'Concrete Shear Strength (τc)',
            refTag: 'R2',
            formula: <>Interpolated for p<sub>t</sub> = {c.ptProv.toFixed(2)}% &amp; M{c.fck}</>,
            value: `${c.tauC.toFixed(2)} N/mm²`,
          },
          {
            label: 'Stirrup Spacing (Support L/4 & Mid L/2)',
            refTag: 'R3',
            formula: <>s<sub>v</sub> = ({isWsm ? <>σ<sub>sv</sub></> : <>0.87 f<sub>y</sub></>} · A<sub>sv</sub> · d) / V<sub>us</sub></>,
            sub: <>V<sub>us</sub> = max(0, V − τ<sub>c</sub>bd) = {(c.Vus_N / 1000).toFixed(1)} kN</>,
            value: `2L-${c.diaV}φ @ ${c.svSupport} / ${c.svMidspan} mm c/c`,
            tone: 'accent',
          },
          {
            label: 'Development Length (Ld)',
            refTag: 'R4',
            formula: <>L<sub>d</sub> = (φ<sub>t</sub> · σ<sub>s</sub>) / (4 · τ<sub>bd</sub>)</>,
            sub: <>L<sub>d</sub> = ({c.diaT} × {isWsm ? c.sigmaSt : (0.87 * c.fy).toFixed(1)}) / (4 × {c.tauBd.toFixed(2)})</>,
            value: `${c.Ld} mm`,
          },
          {
            label: 'Deflection Check (Actual vs Permissible L/d)',
            refTag: isWsm ? 'R5' : 'R6',
            formula: <>L / d ≤ 20 × k<sub>t</sub> × k<sub>c</sub></>,
            sub: <>Actual = {c.ldActual.toFixed(1)} vs 20 × {c.kt.toFixed(2)} × {c.kc.toFixed(2)} = {c.ldPerm.toFixed(1)}</>,
            value: c.deflectionOk ? `PASS (${c.ldActual.toFixed(1)} ≤ ${c.ldPerm.toFixed(1)})` : `FAIL (${c.ldActual.toFixed(1)} > ${c.ldPerm.toFixed(1)})`,
            tone: c.deflectionOk ? 'good' : 'warn',
          },
        ]}
        results={[
          { label: 'Shear Stirrups', value: `2L-${c.diaV}φ @ ${c.svSupport}/${c.svMidspan} mm` },
          { label: 'Development Length (Ld)', value: `${c.Ld} mm` },
          { label: 'Deflection Ratio (L/d)', value: `${c.ldActual.toFixed(1)} / ${c.ldPerm.toFixed(1)}` },
        ]}
        passed={c.shearOk && c.deflectionOk}
      />

      {/* STEP 7 */}
      <StepShell
        {...shared}
        num={7}
        title="Reinforcement Schedule, BBS & Summary"
        subtitle="Final bar bending schedule, unit steel weight, and code compliance checklist."
        refs={[
          { tag: 'R1', clauseId: 'c30' },
          { tag: 'R2', clauseId: 'c33' },
          { tag: 'R3', clauseId: 'c10' },
        ]}
        units={[
          { symbol: 'Unit Weight of Steel Bar', conversion: <>w = <strong>φ² / 162</strong> kg/m (φ in mm)</> },
          { symbol: 'Bar Cut Lengths', conversion: <>Reported in <strong>metres (m)</strong> including hooks &amp; anchorage</> },
        ]}
        rows={[
          { label: 'Bottom Tension Steel (Mark B1)', refTag: 'R1', formula: <>Cut length = L + 24 φ<sub>t</sub></>, sub: <>{c.barsT.label} × {c.bbs.cutLenT_m.toFixed(2)} m</>, value: `${c.bbs.wtT.toFixed(1)} kg` },
          { label: `${c.AscReq > 0 ? 'Top Compression' : 'Top Hanger'} Steel (Mark T1)`, refTag: 'R2', formula: <>Cut length = L + 20 φ<sub>c</sub></>, sub: <>{c.barsC.label} × {c.bbs.cutLenC_m.toFixed(2)} m</>, value: `${c.bbs.wtC.toFixed(1)} kg` },
          { label: '2-Legged Stirrups (Mark S1 — 135° Hooks)', refTag: 'R3', formula: <>Perim = 2(b−2c) + 2(D−2c) + 20 φ<sub>v</sub></>, sub: <>{c.bbs.nStirrups} Nos. × {c.bbs.stirrupPerim_m.toFixed(2)} m</>, value: `${c.bbs.wtV.toFixed(1)} kg` },
        ]}
        extraContent={
          <div className="overflow-x-auto rounded-xl border border-teal-200 bg-white">
            <table className="w-full text-[11px] font-mono-eng border-collapse">
              <thead>
                <tr className="bg-teal-900 text-teal-50 text-left">
                  <th className="py-2 px-3">Mark</th>
                  <th className="py-2 px-2">Member Steel</th>
                  <th className="py-2 px-2">Dia / Nos</th>
                  <th className="py-2 px-2">Cut Len</th>
                  <th className="py-2 px-3 text-right">Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-teal-100">
                <tr>
                  <td className="py-2 px-3 font-extrabold text-rose-700">B1</td>
                  <td className="py-2 px-2">Bottom Tension ({c.barsT.layers}L)</td>
                  <td className="py-2 px-2">{c.barsT.label}</td>
                  <td className="py-2 px-2">{c.bbs.cutLenT_m.toFixed(2)} m</td>
                  <td className="py-2 px-3 text-right font-bold">{c.bbs.wtT.toFixed(1)} kg</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-extrabold text-blue-700">T1</td>
                  <td className="py-2 px-2">{c.AscReq > 0 ? 'Top Compression' : 'Top Hanger'}</td>
                  <td className="py-2 px-2">{c.barsC.label}</td>
                  <td className="py-2 px-2">{c.bbs.cutLenC_m.toFixed(2)} m</td>
                  <td className="py-2 px-3 text-right font-bold">{c.bbs.wtC.toFixed(1)} kg</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-extrabold text-amber-700">S1</td>
                  <td className="py-2 px-2">2L Stirrups (135°)</td>
                  <td className="py-2 px-2">{c.bbs.nStirrups} × {c.diaV}φ</td>
                  <td className="py-2 px-2">{c.bbs.stirrupPerim_m.toFixed(2)} m</td>
                  <td className="py-2 px-3 text-right font-bold">{c.bbs.wtV.toFixed(1)} kg</td>
                </tr>
              </tbody>
            </table>
          </div>
        }
        results={[
          { label: 'Final Beam Size', value: `${c.b} × ${c.D} mm (Cover ${c.c} mm)` },
          { label: 'Total Estimated Steel', value: `${c.bbs.totalWt.toFixed(1)} kg` },
        ]}
        passed={c.shearOk && c.deflectionOk && !c.isOver && steelOk}
      />
    </div>
  );
}
