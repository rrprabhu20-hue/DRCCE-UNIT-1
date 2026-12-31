export type DesignMode = 'wsm' | 'singly' | 'doubly' | 'flanged';
export type ExposureCondition = 'Mild' | 'Moderate' | 'Severe' | 'Very Severe' | 'Extreme';
export type FlangeType = 'T' | 'L';
export type LoadMode = 'direct' | 'udl';
export type DrawTab = 'section' | 'elevation' | 'stress';
export type WorkspaceTab = 'studio' | 'navigator';
export type NavCategory = 'all' | 'activeMode' | 'wsm' | 'lsm' | 'flanged' | 'detail';
export type PdfRenderMode = 'canvas' | 'native';
export type ClauseSectionId = 'wsm' | 'lsm' | 'flanged' | 'detail';

export interface NavSection {
  id: ClauseSectionId;
  title: string;
  hex: string;
  bgSoft: string;
  border: string;
  text: string;
  badge: string;
}

export type ClauseKind = 'clause' | 'table' | 'figure' | 'annex' | 'amend';

export interface ClauseEntry {
  id: string;
  sec: ClauseSectionId;
  modes: DesignMode[];
  kind: ClauseKind;
  shortRole: string;
  clause: string;
  bisPg: number | string;
  fixedPdfPg: number | null;
  slug: string;
  desc: string;
  formula: string;
  verify: string;
}

export interface Preset {
  name: string;
  fck: number;
  fy: number;
  exposure: ExposureCondition;
  cover: number;
  b: number;
  D: number;
  span: number;
  loadMode: LoadMode;
  loadM: number;
  loadV: number;
  diaT: number;
  diaC: number;
  diaV: number;
  dPrimeC?: number;
  Df?: number;
  flangeType?: FlangeType;
  bfManual?: number;
}

export interface StepTheme {
  id: number;
  name: string;
  ring: string;
  border: string;
  badge: string;
  soft: string;
}

export interface BeamInputs {
  mode: DesignMode;
  fck: number;
  fy: number;
  exposure: ExposureCondition;
  cover: number;
  b: number;
  D: number;
  span: number;
  dPrimeC: number;
  loadMode: LoadMode;
  loadM: number;
  loadV: number;
  diaT: number;
  diaC: number;
  diaV: number;
  flangeType: FlangeType;
  Df: number;
  bfManual: number;
}

export interface BarArrangement {
  count: number;
  dia: number;
  aBar: number;
  areaProv: number;
  layers: number;
  layer1: number;
  layer2: number;
  minClearSp: number;
  sh: number;
  svVert: number;
  spacingOk: boolean;
  label: string;
}

export interface BbsSummary {
  cutLenT_m: number;
  cutLenC_m: number;
  stirrupPerim_m: number;
  nStirrups: number;
  wtT: number;
  wtC: number;
  wtV: number;
  totalWt: number;
}

export interface BeamCalculation {
  mode: DesignMode;
  flangeType: FlangeType;
  b: number;
  bw: number;
  bf: number;
  bfAuto: number;
  Df: number;
  D: number;
  d: number;
  c: number;
  dPrime: number;
  dPrimeC: number;
  Leff_m: number;
  Leff_mm: number;
  fck: number;
  fy: number;
  Ec: number;
  diaT: number;
  diaC: number;
  diaV: number;
  selfWt_kNm: number;
  w_work: number;
  w_design: number;
  M_work_kNm: number;
  Mu_kNm: number;
  M_design_kNm: number;
  M_design_Nmm: number;
  V_design_kN: number;
  V_design_N: number;
  AsMin: number;
  AsMax: number;
  needsSideFace: boolean;
  AsSideTotal: number;
  xuMaxRatio: number;
  xuMax: number;
  RuLim: number;
  MuLimRect_kNm: number;
  status: 'safe' | 'danger';
  statusLabel: string;
  isOver: boolean;

  // WSM specific
  sigmaCbc?: number;
  sigmaSt?: number;
  m?: number;
  k?: number;
  j?: number;
  Q?: number;
  xc?: number;
  MR_bal_kNm?: number;

  // LSM specific
  MuLim_kNm?: number;
  Mu2_kNm?: number;
  fsc?: number;
  fcc?: number;
  Ast1?: number;
  Ast2?: number;

  // Flanged specific
  Muf_kNm?: number;
  flangeCase?: number;
  flangeCaseDesc?: string;
  yf?: number;

  // Common outputs
  AstReq: number;
  AscReq: number;
  barsT: BarArrangement;
  barsC: BarArrangement;
  naDepth: number;
  naLimit: number;
  leverArm: number;
  est: number;
  esc: number;

  // Shear, bond, deflection & BBS
  ptProv: number;
  pcProv: number;
  tauV: number;
  tauC: number;
  tauCmax: number;
  Vus_N: number;
  Asv: number;
  svSupport: number;
  svMidspan: number;
  shearOk: boolean;
  tauBd: number;
  Ld: number;
  ldActual: number;
  ldPerm: number;
  kt: number;
  kc: number;
  deflectionOk: boolean;
  sp16MuBd2: number;
  bbs: BbsSummary;
}
