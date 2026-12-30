import { ReactNode } from 'react';
import { Link2 } from 'lucide-react';
import { BeamCalculation, ExposureCondition } from '../types/beam';
import { CLAUSE_MAP, getLocalHref, getPdfPage, STEP_THEMES } from '../data/is456Clauses';

interface DesignStepsProps {
  calc: BeamCalculation;
  exposure: ExposureCondition;
  activeStep: number;
  pdfFilename: string;
  pdfOffset: number;
  onSelectStep: (step: number) => void;
  onOpenClause: (clauseId: string) => void;
}

interface StepCardProps {
  num: number;
  title: string;
  clauseIds: string[];
  formula: ReactNode;
  units: ReactNode;
  calcContent: ReactNode;
  result: string;
  passed: boolean;
  activeStep: number;
  pdfFilename: string;
  pdfOffset: number;
  onSelectStep: (step: number) => void;
  onOpenClause: (clauseId: string) => void;
}

function ClausePill({
  clauseId,
  pdfFilename,
  pdfOffset,
  onOpenClause,
}: {
  clauseId: string;
  pdfFilename: string;
  pdfOffset: number;
  onOpenClause: (id: string) => void;
}) {
  const c = CLAUSE_MAP.get(clauseId);
  if (!c) return null;
  const pg = getPdfPage(c, pdfOffset);
  const bisTxt = c.fixedPdfPg !== null ? c.bisPg : `BIS Pg. ${c.bisPg}`;
  const href = getLocalHref(c, pdfFilename, pdfOffset);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onOpenClause(clauseId);
      }}
      className="code-pill"
      title={`Open ${c.clause} (${href})`}
    >
      <Link2 className="w-3 h-3 shrink-0" />
      <span>
        {c.clause} · {bisTxt} → PDF Pg. {pg}
      </span>
    </button>
  );
}

function StepCard({
  num,
  title,
  clauseIds,
  formula,
  units,
  calcContent,
  result,
  passed,
  activeStep,
  pdfFilename,
  pdfOffset,
  onSelectStep,
  onOpenClause,
}: StepCardProps) {
  const t = STEP_THEMES[num - 1];
  const act = activeStep === num;

  return (
    <article
      onClick={() => onSelectStep(num)}
      style={{ ['--step-ring' as string]: t.ring }}
      className={`step-card cursor-pointer bg-white rounded-2xl border p-4 shadow-sm ${
        act ? 'is-active border-slate-300' : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${t.badge}`}>
            Step {num}
          </span>
          <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        </div>
        <span
          className={`text-[11px] font-bold ${
            passed ? 'text-emerald-700' : 'text-rose-700'
          }`}
        >
          {passed ? '✓ Pass / Safe' : '▲ Action Required'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
        {clauseIds.map((cid) => (
          <ClausePill
            key={cid}
            clauseId={cid}
            pdfFilename={pdfFilename}
            pdfOffset={pdfOffset}
            onOpenClause={onOpenClause}
          />
        ))}
      </div>

      <div className={`rounded-xl border p-2.5 mb-2 text-xs font-mono-eng ${t.soft}`}>
        <div className="text-[10.5px] font-sans font-semibold opacity-75 mb-0.5">
          IS 456:2000 Formula
        </div>
        <div className="leading-relaxed">{formula}</div>
      </div>

      <div className="rounded-xl bg-amber-50/90 border border-amber-200 px-2.5 py-1.5 mb-2 text-[11px] font-mono-eng text-amber-950">
        <span className="font-sans text-[10.5px] font-bold text-amber-800 mr-1.5">
          Units:
        </span>
        <span>{units}</span>
      </div>

      <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1.5">
        <div className="text-xs font-mono-eng text-slate-700 leading-relaxed">
          {calcContent}
        </div>
        <div className="pt-1.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs sm:text-sm font-mono-eng font-bold text-slate-900">
            {result}
          </div>
        </div>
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
    <div id="stepsContainer" className="space-y-4">
      <StepCard
        {...shared}
        num={1}
        title="Design Constants, Material Properties & Exposure Cover"
        clauseIds={isWsm ? ['c2', 'c3', 'c4', 'c21', 'c33'] : ['c8', 'c9', 'c11', 'c13', 'c33']}
        formula={
          isWsm ? (
            <>
              m = 280/(3σ<sub>cbc</sub>) | k = mσ<sub>cbc</sub>/(mσ<sub>cbc</sub>+σ<sub>st</sub>) | j = 1−k/3 | Q = 0.5σ<sub>cbc</sub>kj
            </>
          ) : (
            <>
              E<sub>c</sub> = 5000√f<sub>ck</sub> | E<sub>s</sub> = 2×10⁵ N/mm² | γ<sub>m</sub> = 1.5 (Conc), 1.15 (Steel) | x<sub>u,max</sub>/d = {c.xuMaxRatio}
            </>
          )
        }
        units={
          <>
            f<sub>ck</sub> = {c.fck} MPa = <strong>{c.fck} N/mm²</strong> | f<sub>y</sub> = {c.fy} MPa = <strong>{c.fy} N/mm²</strong> | Nominal Cover c = {c.c} mm
          </>
        }
        calcContent={
          isWsm ? (
            <>
              σ<sub>cbc</sub> = {c.sigmaCbc} N/mm², σ<sub>st</sub> = {c.sigmaSt} N/mm² ⇒ m = <strong>{c.m?.toFixed(2)}</strong>, k = {c.k?.toFixed(3)}, j = {c.j?.toFixed(3)}, Q = <strong>{c.Q?.toFixed(3)} N/mm²</strong>
            </>
          ) : (
            <>
              E<sub>c</sub> = {Math.round(c.Ec)} N/mm² | R<sub>u,lim</sub> = 0.36({c.xuMaxRatio})(1−0.42×{c.xuMaxRatio}) = <strong>{c.RuLim.toFixed(4)}</strong> | Exposure: {exposure} (c = {c.c} mm)
            </>
          )
        }
        result={
          isWsm
            ? `m = ${c.m?.toFixed(2)} | Q = ${c.Q?.toFixed(3)} N/mm² | c = ${c.c} mm`
            : `xu,max/d = ${c.xuMaxRatio} | Ru,lim = ${c.RuLim.toFixed(4)} | c = ${c.c} mm`
        }
        passed={true}
      />

      <StepCard
        {...shared}
        num={2}
        title="Section Geometry, Effective Span & Effective Depth"
        clauseIds={c.mode === 'flanged' ? ['c22', 'c24', 'c32', 'c17'] : ['c22', 'c24', 'c32']}
        formula={
          <>
            d′ = c + φ<sub>v</sub> + φ<sub>t</sub>/2 | d = D − d′
            {c.mode === 'flanged' && (
              <>
                {' '}| b<sub>f</sub> = l<sub>0</sub>/{c.flangeType === 'T' ? 6 : 12} + b<sub>w</sub> + {c.flangeType === 'T' ? 6 : 3}D<sub>f</sub>
              </>
            )}
          </>
        }
        units={
          <>
            Span L = {c.Leff_m.toFixed(2)} m × 10³ = <strong>{c.Leff_mm.toFixed(0)} mm</strong> | b = {c.b} mm, D = {c.D} mm
          </>
        }
        calcContent={
          <>
            Effective Cover d′ = {c.c} + {c.diaV} + {c.diaT}/2 = <strong>{c.dPrime.toFixed(1)} mm</strong> ⇒ Effective Depth d = {c.D} − {c.dPrime.toFixed(1)} = <strong>{c.d.toFixed(1)} mm</strong>
            {c.mode === 'flanged' && (
              <>
                <br />
                Flange: {c.flangeType}-Beam, D<sub>f</sub> = {c.Df} mm, b<sub>f</sub> = <strong>{c.bf} mm</strong> (Cl. 23.1.2 auto = {c.bfAuto} mm)
              </>
            )}
          </>
        }
        result={`d = ${c.d.toFixed(1)} mm | L = ${c.Leff_m.toFixed(2)} m${c.mode === 'flanged' ? ` | bf = ${c.bf} mm` : ''}`}
        passed={true}
      />

      <StepCard
        {...shared}
        num={3}
        title="Design Loads, Bending Moment & Shear Force"
        clauseIds={['c1', 'c11']}
        formula={
          <>
            Self-Wt = b·D·25 kN/m³ | Load Factor γ<sub>f</sub> = {isWsm ? '1.0 (WSM)' : '1.5 (LSM)'} | M = wL²/8, V = wL/2
          </>
        }
        units={
          <>
            M = {c.M_design_kNm.toFixed(1)} kN·m × 10⁶ = <strong>{(c.M_design_Nmm / 1e6).toFixed(1)}×10⁶ N·mm</strong> | V = {c.V_design_kN.toFixed(1)} kN × 10³ = <strong>{Math.round(c.V_design_N)} N</strong>
          </>
        }
        calcContent={
          <>
            Beam Self-Weight = {(c.b / 1000).toFixed(2)} × {(c.D / 1000).toFixed(2)} × 25 = <strong>{c.selfWt_kNm.toFixed(2)} kN/m</strong> | Design UDL eq. = {c.w_design.toFixed(2)} kN/m
            <br />
            Design Moment = <strong>{c.M_design_kNm.toFixed(1)} kN·m</strong> | Design Shear = <strong>{c.V_design_kN.toFixed(1)} kN</strong>
          </>
        }
        result={`${isWsm ? 'Working M' : 'Factored Mu'} = ${c.M_design_kNm.toFixed(1)} kN·m | ${isWsm ? 'V' : 'Vu'} = ${c.V_design_kN.toFixed(1)} kN`}
        passed={true}
      />

      <StepCard
        {...shared}
        num={4}
        title="Limiting Moment Check & Neutral Axis Classification"
        clauseIds={
          isWsm
            ? ['c2']
            : c.mode === 'flanged'
            ? ['c12', 'c19', 'c20']
            : ['c12', 'c14', 'c15']
        }
        formula={
          isWsm ? (
            <>
              M<sub>R,bal</sub> = Q·b·d² | Compare M vs M<sub>R,bal</sub>
            </>
          ) : (
            <>
              x<sub>u,max</sub> = {c.xuMaxRatio}·d | M<sub>u,lim</sub> = {c.RuLim.toFixed(4)}·f<sub>ck</sub>·b·d²
              {c.mode === 'flanged' && (
                <>
                  {' '}| Check x<sub>u</sub> vs D<sub>f</sub> &amp; D<sub>f</sub>/x<sub>u</sub> vs 0.43
                </>
              )}
            </>
          )
        }
        units={
          <>
            Moment (N·mm) ÷ 10⁶ → <strong>kN·m</strong> | Neutral Axis &amp; Lever Arm in <strong>mm</strong>
          </>
        }
        calcContent={
          isWsm ? (
            <>
              M<sub>R,bal</sub> = {c.Q?.toFixed(3)}×{c.b}×{c.d.toFixed(0)}² ÷ 10⁶ = <strong>{c.MR_bal_kNm?.toFixed(1)} kN·m</strong> vs M = {c.M_design_kNm.toFixed(1)} kN·m | x<sub>a</sub> = {c.naDepth.toFixed(1)} mm
            </>
          ) : (
            <>
              x<sub>u,max</sub> = <strong>{c.xuMax.toFixed(1)} mm</strong> | Actual x<sub>u</sub> = <strong>{c.naDepth.toFixed(1)} mm</strong> | M<sub>u,lim</sub> = <strong>{(c.MuLim_kNm || c.MuLimRect_kNm).toFixed(1)} kN·m</strong>
              {c.mode === 'flanged' && (
                <>
                  <br />
                  Classification: <strong>{c.flangeCaseDesc}</strong> (y<sub>f</sub> = {c.yf?.toFixed(1)} mm)
                </>
              )}
            </>
          )
        }
        result={`${
          isWsm
            ? `MR,bal = ${c.MR_bal_kNm?.toFixed(1)}`
            : `Mu,lim = ${(c.MuLim_kNm || c.MuLimRect_kNm).toFixed(1)}`
        } kN·m | z = ${c.leverArm.toFixed(1)} mm`}
        passed={!((c.mode === 'singly' && c.isOver) || (isWsm && c.isOver))}
      />

      <StepCard
        {...shared}
        num={5}
        title="Main Flexural Reinforcement & Bar Spacing Check"
        clauseIds={c.mode === 'flanged' ? ['c14', 'c31', 'c32', 'c33', 'c16'] : ['c14', 'c31', 'c32', 'c33']}
        formula={
          c.mode === 'doubly' ? (
            <>
              ε<sub>sc</sub> = 0.0035(1−d′/x<sub>u,max</sub>) | A<sub>sc</sub> = (M<sub>u</sub>−M<sub>u,lim</sub>)/[(f<sub>sc</sub>−0.446f<sub>ck</sub>)(d−d′)] | A<sub>st</sub> = A<sub>st1</sub>+A<sub>st2</sub>
            </>
          ) : (
            <>
              A<sub>s,min</sub> = 0.85bd/f<sub>y</sub> ≤ A<sub>st</sub> ≤ A<sub>s,max</sub> = 0.04bD | s<sub>h</sub> ≥ max(φ, 25 mm)
            </>
          )
        }
        units={
          <>
            Steel Areas in <strong>mm²</strong> | p<sub>t</sub> = 100·A<sub>st</sub>/(bd) = <strong>{c.ptProv.toFixed(2)}%</strong>
          </>
        }
        calcContent={
          <>
            A<sub>st,req</sub> = {Math.round(c.AstReq)} mm² ⇒ Provide <strong className="text-red-700">{c.barsT.label}</strong> ({c.barsT.layers}L, A<sub>st,prov</sub> = {Math.round(c.barsT.areaProv)} mm², s<sub>h</sub> = {c.barsT.sh.toFixed(0)} mm)
            <br />
            {c.AscReq > 0 ? (
              <>
                Comp. Steel: ε<sub>sc</sub>={c.esc.toFixed(4)}, f<sub>sc</sub>={c.fsc?.toFixed(1)} MPa ⇒ A<sub>sc,req</sub>={Math.round(c.AscReq)} mm² ⇒ <strong className="text-blue-700">{c.barsC.label}</strong>
              </>
            ) : (
              <>
                Top Hanger Bars: <strong className="text-cyan-700">{c.barsC.label}</strong>
              </>
            )}
            <br />
            Limits: {Math.round(c.AsMin)} ≤ {Math.round(c.barsT.areaProv)} ≤ {Math.round(c.AsMax)} mm² | Side-Face (D&gt;750): {c.needsSideFace ? `4-12φ (${Math.round(c.AsSideTotal)} mm²)` : 'Not Req.'}
          </>
        }
        result={`Tension: ${c.barsT.label} | Top: ${c.barsC.label}`}
        passed={steelOk}
      />

      <StepCard
        {...shared}
        num={6}
        title="Shear Design, Development Length & Deflection Check"
        clauseIds={
          isWsm
            ? ['c5', 'c6', 'c7', 'c28', 'c25', 'c26']
            : ['c35', 'c36', 'c34', 'c28', 'c29', 'c25', 'c26', 'c27']
        }
        formula={
          <>
            τ<sub>v</sub> = V/(bd) ≤ τ<sub>c,max</sub> | s<sub>v</sub> = ({isWsm ? <>σ<sub>sv</sub></> : <>0.87f<sub>y</sub></>}A<sub>sv</sub>d)/V<sub>us</sub> | L<sub>d</sub> = φσ<sub>s</sub>/(4τ<sub>bd</sub>) | L/d ≤ 20·k<sub>t</sub>·k<sub>c</sub>
          </>
        }
        units={
          <>
            A<sub>sv</sub> (2L-{c.diaV}φ) = <strong>{c.Asv.toFixed(1)} mm²</strong> | τ<sub>bd</sub> = {c.tauBd.toFixed(2)} N/mm² | L<sub>d</sub> in <strong>mm</strong>
          </>
        }
        calcContent={
          <>
            τ<sub>v</sub> = {c.tauV.toFixed(2)} ≤ τ<sub>c,max</sub> = {c.tauCmax.toFixed(1)} N/mm² | τ<sub>c</sub> = {c.tauC.toFixed(2)} N/mm² ⇒ Provide <strong>2L-{c.diaV}φ @ {c.svSupport}/{c.svMidspan} mm c/c</strong>
            <br />
            L<sub>d</sub> = <strong>{c.Ld} mm</strong> | Deflection: L/d = {c.ldActual.toFixed(1)} vs Permissible (20×{c.kt.toFixed(2)}×{c.kc.toFixed(2)}) = <strong>{c.ldPerm.toFixed(1)}</strong>
          </>
        }
        result={`2L-${c.diaV}φ @ ${c.svSupport}/${c.svMidspan} mm | Ld = ${c.Ld} mm | L/d = ${c.ldActual.toFixed(1)}`}
        passed={c.shearOk && c.deflectionOk}
      />

      <StepCard
        {...shared}
        num={7}
        title="Reinforcement Schedule, BBS & Code Compliance Summary"
        clauseIds={['c30', 'c33', 'c10']}
        formula={
          <>
            Unit Steel Weight = (φ² / 162) kg/m | Nominal Cover c = {c.c} mm (+10/−0 mm) | 135° Stirrup Hooks
          </>
        }
        units={
          <>
            Total Beam Steel ≈ <strong>{c.bbs.totalWt.toFixed(1)} kg</strong> | Cut Lengths in <strong>m</strong>
          </>
        }
        calcContent={
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] font-mono-eng border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-left text-slate-500">
                  <th className="py-1">Mark</th>
                  <th>Member Steel</th>
                  <th>Dia/Nos</th>
                  <th>Cut Len</th>
                  <th>Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-1 font-bold text-red-700">B1</td>
                  <td>Bottom Tension ({c.barsT.layers}L)</td>
                  <td>{c.barsT.label}</td>
                  <td>{c.bbs.cutLenT_m.toFixed(2)} m</td>
                  <td className="font-bold">{c.bbs.wtT.toFixed(1)} kg</td>
                </tr>
                <tr>
                  <td className="py-1 font-bold text-blue-700">T1</td>
                  <td>{c.AscReq > 0 ? 'Top Compression' : 'Top Hanger'}</td>
                  <td>{c.barsC.label}</td>
                  <td>{c.bbs.cutLenC_m.toFixed(2)} m</td>
                  <td className="font-bold">{c.bbs.wtC.toFixed(1)} kg</td>
                </tr>
                <tr>
                  <td className="py-1 font-bold text-amber-700">S1</td>
                  <td>2L Stirrups (135°)</td>
                  <td>{c.bbs.nStirrups} × {c.diaV}φ</td>
                  <td>{c.bbs.stirrupPerim_m.toFixed(2)} m</td>
                  <td className="font-bold">{c.bbs.wtV.toFixed(1)} kg</td>
                </tr>
              </tbody>
            </table>
          </div>
        }
        result={`Design Summary: ${c.b}×${c.D} mm | Total Steel = ${c.bbs.totalWt.toFixed(1)} kg`}
        passed={c.shearOk && c.deflectionOk && !c.isOver && steelOk}
      />
    </div>
  );
}
