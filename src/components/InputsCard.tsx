import { AlertTriangle } from 'lucide-react';
import {
  BeamCalculation,
  BeamInputs,
  DesignMode,
  ExposureCondition,
} from '../types/beam';
import { EXPOSURE_COVERS, PRESETS } from '../data/is456Clauses';

interface InputsCardProps {
  inputs: BeamInputs;
  calc: BeamCalculation;
  onModeChange: (mode: DesignMode, keepInputs?: boolean) => void;
  onApplyPreset: (presetIndex: number) => void;
  onUpdateField: <K extends keyof BeamInputs>(key: K, value: BeamInputs[K]) => void;
  onToggleLoadMode: (mode: 'direct' | 'udl') => void;
  onAutoBf: () => void;
}

const MODE_TABS: { id: DesignMode; label: string }[] = [
  { id: 'wsm', label: 'WSM Rectangular' },
  { id: 'singly', label: 'LSM Singly' },
  { id: 'doubly', label: 'LSM Doubly' },
  { id: 'flanged', label: 'LSM Flanged (T/L)' },
];

export function InputsCard({
  inputs,
  calc,
  onModeChange,
  onApplyPreset,
  onUpdateField,
  onToggleLoadMode,
  onAutoBf,
}: InputsCardProps) {
  const presets = PRESETS[inputs.mode] || [];
  const isUdl = inputs.loadMode === 'udl';
  const isWsm = inputs.mode === 'wsm';

  return (
    <div id="inputsCard" className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-3.5 no-print">
      {/* Mode Tabs & Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
          {MODE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onModeChange(tab.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                inputs.mode === tab.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {presets.map((p, i) => (
            <button
              key={p.name}
              type="button"
              onClick={() => onApplyPreset(i)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-colors whitespace-nowrap"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {/* Over-Reinforced Banner */}
      {inputs.mode === 'singly' && calc.isOver && (
        <div className="rounded-xl bg-rose-50 border border-rose-300 p-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-900">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              <strong>Over-Reinforced Section:</strong> Applied M<sub>u</sub> exceeds M<sub>u,lim</sub>. Increase depth or switch to Doubly Reinforced.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onModeChange('doubly', true)}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors whitespace-nowrap"
          >
            Switch to LSM Doubly Reinforced →
          </button>
        </div>
      )}

      {/* Numeric Inputs Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div>
          <label htmlFor="inFck" className="block text-[11px] font-bold text-slate-700 mb-1">
            Concrete Grade
          </label>
          <select
            id="inFck"
            value={inputs.fck}
            onChange={(e) => onUpdateField('fck', Number(e.target.value))}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-mono-eng font-bold text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
          >
            <option value={20}>M20 (20 MPa)</option>
            <option value={25}>M25 (25 MPa)</option>
            <option value={30}>M30 (30 MPa)</option>
            <option value={35}>M35 (35 MPa)</option>
            <option value={40}>M40 (40 MPa)</option>
          </select>
        </div>

        <div>
          <label htmlFor="inFy" className="block text-[11px] font-bold text-slate-700 mb-1">
            Steel Grade (f<sub>y</sub>)
          </label>
          <select
            id="inFy"
            value={inputs.fy}
            onChange={(e) => onUpdateField('fy', Number(e.target.value))}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-mono-eng font-bold text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
          >
            <option value={250}>Fe 250 (250 MPa)</option>
            <option value={415}>Fe 415 (415 MPa)</option>
            <option value={500}>Fe 500 (500 MPa)</option>
          </select>
        </div>

        <div>
          <label htmlFor="inExposure" className="block text-[11px] font-bold text-slate-700 mb-1">
            Exposure (Table 16)
          </label>
          <select
            id="inExposure"
            value={inputs.exposure}
            onChange={(e) => {
              const exp = e.target.value as ExposureCondition;
              onUpdateField('exposure', exp);
              onUpdateField('cover', EXPOSURE_COVERS[exp] || 30);
            }}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
          >
            <option value="Mild">Mild (20 mm)</option>
            <option value="Moderate">Moderate (30 mm)</option>
            <option value="Severe">Severe (45 mm)</option>
            <option value="Very Severe">Very Severe (50 mm)</option>
            <option value="Extreme">Extreme (75 mm)</option>
          </select>
        </div>

        <div>
          <label htmlFor="inCover" className="block text-[11px] font-bold text-emerald-800 mb-1">
            Nominal Cover (c)
          </label>
          <div className="relative">
            <input
              id="inCover"
              type="number"
              min={20}
              max={90}
              step={5}
              value={inputs.cover}
              onChange={(e) => onUpdateField('cover', Number(e.target.value))}
              className="w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-2.5 py-1.5 pr-9 text-xs font-mono-eng font-bold text-slate-900 focus:bg-white focus:border-emerald-500 outline-none"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-eng text-slate-400">
              mm
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="inB" className="block text-[11px] font-bold text-slate-700 mb-1">
            {inputs.mode === 'flanged' ? (
              <>Web Width (b<sub>w</sub>)</>
            ) : (
              'Breadth (b)'
            )}
          </label>
          <div className="relative">
            <input
              id="inB"
              type="number"
              min={150}
              max={900}
              step={10}
              value={inputs.b}
              onChange={(e) => onUpdateField('b', Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 pr-9 text-xs font-mono-eng font-bold text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-eng text-slate-400">
              mm
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="inD" className="block text-[11px] font-bold text-slate-700 mb-1">
            Overall Depth (D)
          </label>
          <div className="relative">
            <input
              id="inD"
              type="number"
              min={250}
              max={1500}
              step={10}
              value={inputs.D}
              onChange={(e) => onUpdateField('D', Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 pr-9 text-xs font-mono-eng font-bold text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-eng text-slate-400">
              mm
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="inSpan" className="block text-[11px] font-bold text-slate-700 mb-1">
            Effective Span (L)
          </label>
          <div className="relative">
            <input
              id="inSpan"
              type="number"
              min={2.0}
              max={15.0}
              step={0.5}
              value={inputs.span}
              onChange={(e) => onUpdateField('span', Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 pr-7 text-xs font-mono-eng font-bold text-slate-900 focus:bg-white focus:border-blue-500 outline-none"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-eng text-slate-400">
              m
            </span>
          </div>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-rose-700 mb-1">Load Input Mode</span>
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[10.5px] font-bold">
            <button
              type="button"
              onClick={() => onToggleLoadMode('direct')}
              className={`py-1 rounded-lg transition-colors ${
                !isUdl ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Direct M
            </button>
            <button
              type="button"
              onClick={() => onToggleLoadMode('udl')}
              className={`py-1 rounded-lg transition-colors ${
                isUdl ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              UDL w
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="inLoadM" className="block text-[11px] font-bold text-rose-700 mb-1">
            {isUdl ? 'Service UDL (w)' : isWsm ? 'Working M' : (
              <>Factored M<sub>u</sub></>
            )}
          </label>
          <div className="relative">
            <input
              id="inLoadM"
              type="number"
              min={5}
              max={3000}
              step={5}
              value={inputs.loadM}
              onChange={(e) => onUpdateField('loadM', Number(e.target.value))}
              className="w-full rounded-xl border border-rose-300 bg-rose-50/40 px-2.5 py-1.5 pr-12 text-xs font-mono-eng font-extrabold text-rose-700 focus:bg-white focus:border-rose-500 outline-none"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-eng text-rose-500">
              {isUdl ? 'kN/m' : 'kN·m'}
            </span>
          </div>
        </div>

        <div className={isUdl ? 'opacity-40' : ''}>
          <label htmlFor="inLoadV" className="block text-[11px] font-bold text-amber-700 mb-1">
            {isWsm ? 'Working V' : (
              <>Factored V<sub>u</sub></>
            )}
          </label>
          <div className="relative">
            <input
              id="inLoadV"
              type="number"
              min={5}
              max={2000}
              step={5}
              disabled={isUdl}
              value={inputs.loadV}
              onChange={(e) => onUpdateField('loadV', Number(e.target.value))}
              className="w-full rounded-xl border border-amber-300 bg-amber-50/40 px-2.5 py-1.5 pr-8 text-xs font-mono-eng font-extrabold text-amber-800 focus:bg-white focus:border-amber-500 outline-none disabled:cursor-not-allowed"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-eng text-amber-600">
              kN
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="inDiaT" className="block text-[11px] font-bold text-red-700 mb-1">
            Tension Bar (φ<sub>t</sub>)
          </label>
          <select
            id="inDiaT"
            value={inputs.diaT}
            onChange={(e) => onUpdateField('diaT', Number(e.target.value))}
            className="w-full rounded-xl border border-red-200 bg-red-50/40 px-2 py-1.5 text-xs font-mono-eng font-bold text-slate-900 outline-none"
          >
            {[12, 16, 20, 25, 28, 32].map((d) => (
              <option key={d} value={d}>
                {d} mm
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label htmlFor="inDiaC" className="block text-[11px] font-bold text-blue-700 mb-1">
              Top (φ<sub>c</sub>)
            </label>
            <select
              id="inDiaC"
              value={inputs.diaC}
              onChange={(e) => onUpdateField('diaC', Number(e.target.value))}
              className="w-full rounded-xl border border-blue-200 bg-blue-50/40 px-1.5 py-1.5 text-xs font-mono-eng font-bold text-slate-900 outline-none"
            >
              {[10, 12, 16, 20, 25].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="inDiaV" className="block text-[11px] font-bold text-amber-700 mb-1">
              Stir (φ<sub>v</sub>)
            </label>
            <select
              id="inDiaV"
              value={inputs.diaV}
              onChange={(e) => onUpdateField('diaV', Number(e.target.value))}
              className="w-full rounded-xl border border-amber-200 bg-amber-50/40 px-1.5 py-1.5 text-xs font-mono-eng font-bold text-slate-900 outline-none"
            >
              {[8, 10, 12].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Doubly Extra Row */}
      {inputs.mode === 'doubly' && (
        <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-3 bg-blue-50/50 -mx-4 px-4 py-2.5 -mb-4 rounded-b-2xl">
          <div className="w-48">
            <label htmlFor="inDPrimeC" className="block text-[11px] font-bold text-blue-900 mb-1">
              Comp. Effective Cover (d′)
            </label>
            <div className="relative">
              <input
                id="inDPrimeC"
                type="number"
                min={30}
                max={100}
                step={5}
                value={inputs.dPrimeC}
                onChange={(e) => onUpdateField('dPrimeC', Number(e.target.value))}
                className="w-full rounded-xl border border-blue-300 bg-white px-2.5 py-1.5 pr-9 text-xs font-mono-eng font-bold text-slate-900 outline-none"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-eng text-slate-400">
                mm
              </span>
            </div>
          </div>
          <p className="text-[11px] text-blue-800">
            Default <span className="font-mono-eng font-bold">d′ = c + φv + φc/2</span>. Adjust manually if compression bars are placed in a custom cover layer.
          </p>
        </div>
      )}

      {/* Flanged Extra Row */}
      {inputs.mode === 'flanged' && (
        <div className="pt-2.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-emerald-50/60 -mx-4 px-4 py-3 -mb-4 rounded-b-2xl">
          <div>
            <span className="block text-[11px] font-bold text-emerald-900 mb-1">
              Flange Type (Cl. 23.1.2)
            </span>
            <div className="grid grid-cols-2 gap-1 bg-white p-1 rounded-xl border border-emerald-200">
              <button
                type="button"
                onClick={() => onUpdateField('flangeType', 'T')}
                className={`py-1 rounded-lg text-xs font-bold transition-colors ${
                  inputs.flangeType === 'T'
                    ? 'bg-emerald-600 text-white'
                    : 'text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                T-Beam
              </button>
              <button
                type="button"
                onClick={() => onUpdateField('flangeType', 'L')}
                className={`py-1 rounded-lg text-xs font-bold transition-colors ${
                  inputs.flangeType === 'L'
                    ? 'bg-emerald-600 text-white'
                    : 'text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                L-Beam
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="inDf" className="block text-[11px] font-bold text-emerald-900 mb-1">
              Flange Thickness (D<sub>f</sub>)
            </label>
            <div className="relative">
              <input
                id="inDf"
                type="number"
                min={75}
                max={300}
                step={10}
                value={inputs.Df}
                onChange={(e) => onUpdateField('Df', Number(e.target.value))}
                className="w-full rounded-xl border border-emerald-300 bg-white px-2.5 py-1.5 pr-9 text-xs font-mono-eng font-bold text-slate-900 outline-none"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-eng text-slate-400">
                mm
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="inBf" className="text-[11px] font-bold text-emerald-900">
                Flange Width (b<sub>f</sub>)
              </label>
              <button
                type="button"
                onClick={onAutoBf}
                className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 transition-colors"
              >
                Auto Cl. 23.1.2
              </button>
            </div>
            <div className="relative">
              <input
                id="inBf"
                type="number"
                min={400}
                max={3500}
                step={25}
                value={inputs.bfManual}
                onChange={(e) => onUpdateField('bfManual', Number(e.target.value))}
                className="w-full rounded-xl border border-emerald-300 bg-white px-2.5 py-1.5 pr-9 text-xs font-mono-eng font-bold text-slate-900 outline-none"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-eng text-slate-400">
                mm
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
