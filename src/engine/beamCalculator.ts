import { BarArrangement, BeamCalculation, BeamInputs } from '../types/beam';

const WSM_CBC: Record<number, number> = { 20: 7.0, 25: 8.5, 30: 10.0, 35: 11.5, 40: 13.0 };
const WSM_ST: Record<number, number> = { 250: 140, 415: 230, 500: 275 };
const TAU_C_MAX_LSM: Record<number, number> = { 20: 2.8, 25: 3.1, 30: 3.5, 35: 3.7, 40: 4.0 };
const TAU_C_MAX_WSM: Record<number, number> = { 20: 1.8, 25: 1.9, 30: 2.2, 35: 2.3, 40: 2.5 };
const TAU_BD_LSM: Record<number, number> = { 20: 1.2, 25: 1.4, 30: 1.5, 35: 1.7, 40: 1.9 };
const TAU_BD_WSM: Record<number, number> = { 20: 0.8, 25: 0.9, 30: 1.0, 35: 1.1, 40: 1.2 };

function getTauC(fck: number, pt: number, isWsm: boolean): number {
  const p = Math.max(0.15, Math.min(3.0, pt));
  const f = Math.min(40, Math.max(15, fck));
  const beta = Math.max(1.0, (0.8 * f) / (6.89 * p));
  const tcLsm = (0.85 * Math.sqrt(0.8 * f) * (Math.sqrt(1 + 5 * beta) - 1)) / (6 * beta);
  return isWsm ? tcLsm * 0.625 : tcLsm;
}

function getXuMaxRatio(fy: number): number {
  return fy <= 250 ? 0.53 : fy <= 415 ? 0.48 : 0.46;
}

function getFsc(fy: number, esc: number): number {
  const Es = 200000;
  const fyd = 0.87 * fy;
  if (fy <= 250) return Math.min(fyd, Math.max(0, esc * Es));
  const ey = fyd / Es;
  const pts = [
    { e: 0, s: 0 },
    { e: 0.8 * ey, s: 0.8 * fyd },
    { e: 0.85 * ey + 0.0001, s: 0.85 * fyd },
    { e: 0.9 * ey + 0.0003, s: 0.9 * fyd },
    { e: 0.95 * ey + 0.0007, s: 0.95 * fyd },
    { e: 0.975 * ey + 0.001, s: 0.975 * fyd },
    { e: ey + 0.002, s: fyd },
  ];
  if (esc <= 0) return 0;
  if (esc >= pts[pts.length - 1].e) return fyd;
  for (let i = 0; i < pts.length - 1; i++) {
    if (esc >= pts[i].e && esc <= pts[i + 1].e) {
      const t = (esc - pts[i].e) / (pts[i + 1].e - pts[i].e);
      return pts[i].s + t * (pts[i + 1].s - pts[i].s);
    }
  }
  return fyd;
}

function arrangeBars(
  areaReq: number,
  dia: number,
  b: number,
  c: number,
  diaV: number,
  minBars = 2
): BarArrangement {
  const aBar = (Math.PI * dia * dia) / 4;
  const count = areaReq > 0 ? Math.max(minBars, Math.ceil(areaReq / aBar)) : minBars;
  const areaProv = count * aBar;
  const minClearSp = Math.max(dia, 25); // Cl. 26.3.2
  const availW = Math.max(60, b - 2 * c - 2 * diaV);
  const max1 = Math.max(2, Math.floor((availW + minClearSp) / (dia + minClearSp)));
  let layers = 1;
  let layer1 = count;
  let layer2 = 0;
  if (count > max1) {
    layers = 2;
    layer1 = max1;
    layer2 = count - max1;
  }
  const sh = layer1 > 1 ? (availW - layer1 * dia) / (layer1 - 1) : availW;
  const svVert = Math.max(15, dia);
  return {
    count,
    dia,
    aBar,
    areaProv,
    layers,
    layer1,
    layer2,
    minClearSp,
    sh,
    svVert,
    spacingOk: sh >= minClearSp - 0.5,
    label: `${count} Nos. - ${dia}mm φ`,
  };
}

export function computeDesign(s: BeamInputs): BeamCalculation {
  const b = Math.max(150, Number(s.b) || 300);
  const D = Math.max(250, Number(s.D) || 550);
  const c = Math.max(20, Number(s.cover) || 30);
  const diaT = Number(s.diaT) || 16;
  const diaC = Number(s.diaC) || 12;
  const diaV = Number(s.diaV) || 8;
  const Leff_m = Math.max(1.5, Number(s.span) || 6.0);
  const Leff_mm = Leff_m * 1000;
  const fck = Number(s.fck) || 20;
  const fy = Number(s.fy) || 415;

  const dPrime = c + diaV + diaT / 2;
  const dPrimeC = s.mode === 'doubly' ? Math.max(30, Number(s.dPrimeC) || c + diaV + diaC / 2) : c + diaV + diaC / 2;
  const d = D - dPrime;
  const Df = Math.max(75, Math.min(D - 100, Number(s.Df) || 120));
  const bfAuto =
    s.flangeType === 'T'
      ? Math.round(Leff_mm / 6 + b + 6 * Df)
      : Math.round(Leff_mm / 12 + b + 3 * Df);
  const bf = s.mode === 'flanged' ? Math.max(b + 100, Number(s.bfManual) || bfAuto) : b;

  const selfWt_kNm = (b / 1000) * (D / 1000) * 25;
  let w_work = 0;
  let w_design = 0;
  let M_work_kNm = 0;
  let Mu_kNm = 0;
  let V_design_kN = 0;

  if (s.loadMode === 'udl') {
    const wLive = Math.max(1, Number(s.loadM) || 25);
    w_work = wLive + selfWt_kNm;
    w_design = s.mode === 'wsm' ? w_work : 1.5 * w_work;
    M_work_kNm = (w_work * Leff_m * Leff_m) / 8;
    Mu_kNm = 1.5 * M_work_kNm;
    V_design_kN = (w_design * Leff_m) / 2;
  } else {
    const mIn = Math.max(5, Number(s.loadM) || 185);
    const vIn = Math.max(5, Number(s.loadV) || 140);
    if (s.mode === 'wsm') {
      M_work_kNm = mIn;
      Mu_kNm = 1.5 * mIn;
    } else {
      Mu_kNm = mIn;
      M_work_kNm = mIn / 1.5;
    }
    V_design_kN = vIn;
    w_work = (8 * M_work_kNm) / (Leff_m * Leff_m);
    w_design = s.mode === 'wsm' ? w_work : 1.5 * w_work;
  }

  const M_design_kNm = s.mode === 'wsm' ? M_work_kNm : Mu_kNm;
  const M_design_Nmm = M_design_kNm * 1e6;
  const V_design_N = V_design_kN * 1000;

  const AsMin = (0.85 * b * d) / fy;
  const AsMax = 0.04 * b * D;
  const needsSideFace = D > 750;
  const AsSideTotal = needsSideFace ? 0.001 * b * D : 0;

  const xuMaxRatio = getXuMaxRatio(fy);
  const xuMax = xuMaxRatio * d;
  const RuLim = 0.36 * xuMaxRatio * (1 - 0.42 * xuMaxRatio);
  const MuLimRect_kNm = (RuLim * fck * b * d * d) / 1e6;

  let partial: Partial<BeamCalculation> = {};
  let AstReq = 0;
  let AscReq = 0;
  let barsT: BarArrangement;
  let barsC: BarArrangement;
  let naDepth = 0;
  let naLimit = xuMax;
  let leverArm = 0;
  let est = 0;
  let esc = 0;
  let isOver = false;
  let status: 'safe' | 'danger' = 'safe';
  let statusLabel = 'SAFE — Ductile';

  if (s.mode === 'wsm') {
    const sigmaCbc = WSM_CBC[fck] || 7.0;
    const sigmaSt = fy === 250 && diaT > 20 ? 130 : WSM_ST[fy] || 230;
    const m = 280 / (3 * sigmaCbc);
    const k = (m * sigmaCbc) / (m * sigmaCbc + sigmaSt);
    const j = 1 - k / 3;
    const Q = 0.5 * sigmaCbc * k * j;
    const xc = k * d;
    const MR_bal_kNm = (Q * b * d * d) / 1e6;
    AstReq = Math.max(AsMin, M_design_Nmm / (sigmaSt * j * d));
    barsT = arrangeBars(AstReq, diaT, b, c, diaV, 2);
    barsC = arrangeBars(0, diaC, b, c, diaV, 2);
    const qa = 0.5 * b;
    const qb = m * barsT.areaProv;
    const qc = -m * barsT.areaProv * d;
    const xa = (-qb + Math.sqrt(qb * qb - 4 * qa * qc)) / (2 * qa);
    isOver = M_design_kNm > MR_bal_kNm * 1.005;
    naDepth = xa;
    naLimit = xc;
    leverArm = d - xa / 3;
    est = sigmaSt / 200000;
    status = isOver ? 'danger' : 'safe';
    statusLabel = isOver ? 'OVER-REINFORCED (M > MR)' : 'SAFE — Under-Reinforced (WSM)';
    partial = { sigmaCbc, sigmaSt, m, k, j, Q, xc, MR_bal_kNm };
  } else if (s.mode === 'singly') {
    isOver = Mu_kNm > MuLimRect_kNm;
    AstReq = !isOver
      ? Math.max(
          AsMin,
          (0.5 * fck / fy) *
            (1 - Math.sqrt(Math.max(0, 1 - (4.6 * M_design_Nmm) / (fck * b * d * d)))) *
            b *
            d
        )
      : (0.36 * fck * b * xuMax) / (0.87 * fy);
    barsT = arrangeBars(AstReq, diaT, b, c, diaV, 2);
    barsC = arrangeBars(0, diaC, b, c, diaV, 2);
    const xu = (0.87 * fy * barsT.areaProv) / (0.36 * fck * b);
    naDepth = Math.min(xu, d * 0.92);
    leverArm = d - 0.42 * Math.min(xu, xuMax);
    est = 0.0035 * ((d - Math.min(xu, d * 0.95)) / Math.max(1, Math.min(xu, d * 0.95)));
    status = isOver || barsT.areaProv > AsMax ? 'danger' : 'safe';
    statusLabel = isOver ? 'Mu > Mu,lim — Doubly Required' : 'SAFE — Ductile Singly';
    partial = { MuLim_kNm: MuLimRect_kNm };
  } else if (s.mode === 'doubly') {
    const Mu2_kNm = Math.max(0, Mu_kNm - MuLimRect_kNm);
    const Mu2_Nmm = Mu2_kNm * 1e6;
    esc = Math.max(0, 0.0035 * (1 - dPrimeC / xuMax));
    const fsc = getFsc(fy, esc);
    const fcc = 0.446 * fck;
    let Ast1 = 0;
    let Ast2 = 0;
    let xu = xuMax;
    if (Mu2_kNm > 0) {
      Ast1 = (0.36 * fck * b * xuMax) / (0.87 * fy);
      Ast2 = Mu2_Nmm / (0.87 * fy * (d - dPrimeC));
      AscReq = Mu2_Nmm / ((fsc - fcc) * (d - dPrimeC));
    } else {
      Ast1 = Math.max(
        AsMin,
        (0.5 * fck / fy) *
          (1 - Math.sqrt(Math.max(0, 1 - (4.6 * M_design_Nmm) / (fck * b * d * d)))) *
          b *
          d
      );
      xu = (0.87 * fy * Ast1) / (0.36 * fck * b);
    }
    AstReq = Ast1 + Ast2;
    barsT = arrangeBars(AstReq, diaT, b, c, diaV, 2);
    barsC = arrangeBars(AscReq, diaC, b, c, diaV, 2);
    est = 0.0035 * ((d - xu) / Math.max(1, xu));
    naDepth = xu;
    leverArm = d - 0.42 * xu;
    const exceeded = barsT.areaProv > AsMax || barsC.areaProv > AsMax;
    isOver = exceeded;
    status = exceeded ? 'danger' : 'safe';
    statusLabel = exceeded
      ? 'MAX STEEL EXCEEDED'
      : Mu2_kNm > 0
      ? 'SAFE — Doubly Reinforced'
      : 'SAFE — Singly Sufficient';
    partial = { MuLim_kNm: MuLimRect_kNm, Mu2_kNm, fsc, fcc, Ast1, Ast2 };
  } else {
    const Muf_kNm = (0.36 * fck * bf * Df * (d - 0.42 * Df)) / 1e6;
    const flCap = (xuVal: number) => {
      const webM = 0.36 * (xuVal / d) * (1 - 0.42 * (xuVal / d)) * fck * b * d * d;
      const isThin = Df / xuVal <= 0.43;
      const yfVal = isThin ? Df : Math.min(Df, 0.15 * xuVal + 0.65 * Df);
      const flM = 0.45 * fck * (bf - b) * yfVal * (d - 0.5 * yfVal);
      return { total_kNm: (webM + flM) / 1e6, yf: yfVal, isThin };
    };
    const limRes =
      xuMax <= Df ? { total_kNm: (RuLim * fck * bf * d * d) / 1e6, yf: Df, isThin: true } : flCap(xuMax);
    const MuLim_kNm = limRes.total_kNm;
    let flangeCase = 1;
    let flangeCaseDesc = 'Case 1: xu ≤ Df (NA inside Flange)';
    let xu = 0;
    let yf = Df;
    let fsc = 0;

    if (Mu_kNm <= Muf_kNm && Mu_kNm <= MuLim_kNm) {
      flangeCase = 1;
      AstReq = Math.max(
        AsMin,
        (0.5 * fck / fy) *
          (1 - Math.sqrt(Math.max(0, 1 - (4.6 * M_design_Nmm) / (fck * bf * d * d)))) *
          bf *
          d
      );
      xu = (0.87 * fy * AstReq) / (0.36 * fck * bf);
    } else if (Mu_kNm <= MuLim_kNm) {
      let lo = Df;
      let hi = xuMax;
      for (let i = 0; i < 36; i++) {
        const mid = 0.5 * (lo + hi);
        if (flCap(mid).total_kNm < Mu_kNm) lo = mid;
        else hi = mid;
      }
      xu = 0.5 * (lo + hi);
      const r = flCap(xu);
      yf = r.yf;
      flangeCase = r.isThin ? 2 : 3;
      flangeCaseDesc = r.isThin
        ? 'Case 2: xu > Df & Df/xu ≤ 0.43 (Thin Flange)'
        : 'Case 3: xu > Df & Df/xu > 0.43 (Thick Flange)';
      AstReq = Math.max(AsMin, (0.36 * fck * b * xu + 0.45 * fck * (bf - b) * yf) / (0.87 * fy));
    } else {
      xu = xuMax;
      yf = limRes.yf;
      flangeCase = limRes.isThin ? 2 : 3;
      flangeCaseDesc = 'Mu > Mu,lim — Doubly Flanged';
      const Ast1 = (0.36 * fck * b * xuMax + 0.45 * fck * (bf - b) * yf) / (0.87 * fy);
      const Mu2_Nmm = (Mu_kNm - MuLim_kNm) * 1e6;
      esc = Math.max(0, 0.0035 * (1 - dPrimeC / xuMax));
      fsc = getFsc(fy, esc);
      AscReq = Mu2_Nmm / ((fsc - 0.446 * fck) * (d - dPrimeC));
      AstReq = Ast1 + Mu2_Nmm / (0.87 * fy * (d - dPrimeC));
    }
    barsT = arrangeBars(AstReq, diaT, b, c, diaV, 2);
    barsC = arrangeBars(AscReq, diaC, b, c, diaV, 2);
    naDepth = xu;
    leverArm = d - 0.42 * xu;
    est = 0.0035 * ((d - xu) / Math.max(1, xu));
    isOver = barsT.areaProv > AsMax;
    status = isOver ? 'danger' : 'safe';
    statusLabel = `SAFE — ${s.flangeType}-Beam (Case ${flangeCase})`;
    partial = { Muf_kNm, MuLim_kNm, flangeCase, flangeCaseDesc, yf, fsc };
  }

  // Shear, Ld, Deflection & BBS
  const isWsm = s.mode === 'wsm';
  const ptProv = (100 * barsT.areaProv) / (b * d);
  const pcProv = AscReq > 0 ? (100 * barsC.areaProv) / (b * d) : 0;
  const tauV = V_design_N / (b * d);
  const tauC = getTauC(fck, ptProv, isWsm);
  const tauCmax = isWsm ? TAU_C_MAX_WSM[fck] || 1.8 : TAU_C_MAX_LSM[fck] || 2.8;
  const Vus_N = Math.max(0, V_design_N - tauC * b * d);
  const Asv = 2 * ((Math.PI * diaV * diaV) / 4);
  const sigmaSv = isWsm ? Math.min(230, WSM_ST[fy] || 230) : 0.87 * Math.min(415, fy);
  const svMinCode = Math.min(0.75 * d, 300, (sigmaSv * Asv) / (0.4 * b));
  const svCalc = Vus_N > 0 ? (sigmaSv * Asv * d) / Vus_N : svMinCode;
  const svSupport = Math.max(75, Math.floor(Math.min(svCalc, svMinCode) / 10) * 10);
  const svMidspan = Math.max(svSupport, Math.floor(svMinCode / 10) * 10);

  const tauBdBase = isWsm ? TAU_BD_WSM[fck] || 0.8 : TAU_BD_LSM[fck] || 1.2;
  const tauBd = fy > 250 ? tauBdBase * 1.6 : tauBdBase;
  const sigmaS = isWsm ? WSM_ST[fy] || 230 : 0.87 * fy;
  const Ld = Math.ceil((diaT * sigmaS) / (4 * tauBd));

  const fs = 0.58 * fy * (AstReq / barsT.areaProv);
  const kt = Math.min(
    2.0,
    Math.max(0.8, 1 / (0.225 + 0.00322 * fs - 0.625 * Math.log10(1 / Math.max(0.15, ptProv))))
  );
  const kc = pcProv > 0 ? Math.min(1.5, 1 + pcProv / (3 + pcProv)) : 1.0;
  const ldActual = Leff_mm / d;
  const ldPerm = 20 * kt * kc;

  const cutLenT_m = (Leff_mm + 24 * diaT) / 1000;
  const cutLenC_m = (Leff_mm + 20 * diaC) / 1000;
  const stirrupPerim_m = (2 * (b - 2 * c) + 2 * (D - 2 * c) + 20 * diaV) / 1000;
  const nStirrups = Math.ceil((Leff_mm * 0.5) / svSupport) + Math.ceil((Leff_mm * 0.5) / svMidspan) + 2;
  const wtT = barsT.count * cutLenT_m * ((diaT * diaT) / 162);
  const wtC = barsC.count * cutLenC_m * ((diaC * diaC) / 162);
  const wtV = nStirrups * stirrupPerim_m * ((diaV * diaV) / 162);

  return {
    mode: s.mode,
    flangeType: s.flangeType,
    b,
    bw: b,
    bf,
    bfAuto,
    Df,
    D,
    d,
    c,
    dPrime,
    dPrimeC,
    Leff_m,
    Leff_mm,
    fck,
    fy,
    Ec: 5000 * Math.sqrt(fck),
    diaT,
    diaC,
    diaV,
    selfWt_kNm,
    w_work,
    w_design,
    M_work_kNm,
    Mu_kNm,
    M_design_kNm,
    M_design_Nmm,
    V_design_kN,
    V_design_N,
    AsMin,
    AsMax,
    needsSideFace,
    AsSideTotal,
    xuMaxRatio,
    xuMax,
    RuLim,
    MuLimRect_kNm,
    status,
    statusLabel,
    isOver,
    AstReq,
    AscReq,
    barsT,
    barsC,
    naDepth,
    naLimit,
    leverArm,
    est,
    esc,
    ptProv,
    pcProv,
    tauV,
    tauC,
    tauCmax,
    Vus_N,
    Asv,
    svSupport,
    svMidspan,
    shearOk: tauV <= tauCmax,
    tauBd,
    Ld,
    ldActual,
    ldPerm,
    kt,
    kc,
    deflectionOk: ldActual <= ldPerm,
    sp16MuBd2: M_design_Nmm / (b * d * d),
    bbs: {
      cutLenT_m,
      cutLenC_m,
      stirrupPerim_m,
      nStirrups,
      wtT,
      wtC,
      wtV,
      totalWt: wtT + wtC + wtV,
    },
    ...partial,
  };
}
