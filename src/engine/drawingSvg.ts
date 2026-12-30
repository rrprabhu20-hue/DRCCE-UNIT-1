import { BeamCalculation, ExposureCondition } from '../types/beam';

export function buildCrossSectionSVG(c: BeamCalculation, exposure: ExposureCondition): string {
  const W = 680;
  const H = 445;
  const topY = 62;
  const botY = 370;
  const drawH = botY - topY;
  const scale = Math.min(drawH / c.D, 230 / (c.mode === 'flanged' ? c.bf : c.b));
  const cx = 190;
  const bwPx = c.b * scale;
  const dPx = c.D * scale;
  const y0 = topY + (drawH - dPx) / 2;
  const yBot = y0 + dPx;
  const naY = y0 + c.naDepth * scale;
  const covPx = Math.max(9, c.c * scale);

  let shapeSvg = '';
  let flDim = '';
  if (c.mode !== 'flanged') {
    shapeSvg = `<rect x="${cx - bwPx / 2}" y="${y0}" width="${bwPx}" height="${dPx}" fill="url(#concHatch)" stroke="#0f172a" stroke-width="2.2" />`;
  } else {
    const bfPx = c.bf * scale;
    const dfPx = c.Df * scale;
    if (c.flangeType === 'T') {
      shapeSvg = `<polygon points="${cx - bfPx / 2},${y0} ${cx + bfPx / 2},${y0} ${cx + bfPx / 2},${y0 + dfPx} ${cx + bwPx / 2},${y0 + dfPx} ${cx + bwPx / 2},${yBot} ${cx - bwPx / 2},${yBot} ${cx - bwPx / 2},${y0 + dfPx} ${cx - bfPx / 2},${y0 + dfPx}" fill="url(#concHatch)" stroke="#0f172a" stroke-width="2.2" />`;
      flDim = `<text x="${cx}" y="${y0 - 12}" text-anchor="middle" font-size="10.5" font-family="JetBrains Mono" fill="#047857" font-weight="700">bf = ${c.bf} mm (Df = ${c.Df})</text>`;
    } else {
      const lx = cx - bwPx / 2;
      shapeSvg = `<polygon points="${lx},${y0} ${lx + bfPx},${y0} ${lx + bfPx},${y0 + dfPx} ${lx + bwPx},${y0 + dfPx} ${lx + bwPx},${yBot} ${lx},${yBot}" fill="url(#concHatch)" stroke="#0f172a" stroke-width="2.2" />`;
      flDim = `<text x="${lx + bfPx / 2}" y="${y0 - 12}" text-anchor="middle" font-size="10.5" font-family="JetBrains Mono" fill="#047857" font-weight="700">bf = ${c.bf} mm (L-Beam)</text>`;
    }
  }

  const stX = cx - bwPx / 2 + covPx;
  const stW = Math.max(20, bwPx - 2 * covPx);
  const stY = y0 + covPx;
  const stH = Math.max(26, dPx - 2 * covPx);
  let bars = '';
  const rT = Math.max(4, Math.min(7, c.diaT * scale * 0.55));
  const yT1 = yBot - covPx - 2.5 - rT;

  for (let i = 0; i < c.barsT.layer1; i++) {
    const bx = c.barsT.layer1 === 1 ? cx : stX + rT + 2.5 + (i * (stW - 2 * rT - 5)) / (c.barsT.layer1 - 1);
    bars += `<circle cx="${bx}" cy="${yT1}" r="${rT}" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.2" />`;
  }
  if (c.barsT.layer2 > 0) {
    const yT2 = yT1 - rT * 2.8;
    for (let i = 0; i < c.barsT.layer2; i++) {
      const bx = c.barsT.layer2 === 1 ? cx : stX + rT + 2.5 + (i * (stW - 2 * rT - 5)) / (c.barsT.layer2 - 1);
      bars += `<circle cx="${bx}" cy="${yT2}" r="${rT}" fill="#f97316" stroke="#9a3412" stroke-width="1.2" />`;
    }
  }
  const rC = Math.max(3.5, Math.min(6, c.diaC * scale * 0.55));
  const yC = y0 + covPx + 2.5 + rC;
  const topFill = c.AscReq > 0 ? '#2563eb' : '#0891b2';
  for (let i = 0; i < c.barsC.layer1; i++) {
    const bx = c.barsC.layer1 === 1 ? cx : stX + rC + 2.5 + (i * (stW - 2 * rC - 5)) / (c.barsC.layer1 - 1);
    bars += `<circle cx="${bx}" cy="${yC}" r="${rC}" fill="${topFill}" stroke="#0f172a" stroke-width="1" />`;
  }

  return `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="concHatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="10" height="10" fill="#f8fafc" /><line x1="0" y1="0" x2="0" y2="10" stroke="#e2e8f0" stroke-width="1.4" />
        </pattern>
      </defs>
      <rect width="${W}" height="${H}" fill="#ffffff" />
      <rect x="10" y="8" width="${W - 20}" height="28" rx="6" fill="#0f172a" />
      <text x="22" y="26" font-size="11.5" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" fill="#ffffff">CROSS-SECTION &amp; 3× CORNER COVER INSET (IS 456:2000)</text>
      <text x="${W - 22}" y="26" text-anchor="end" font-size="10.5" font-family="JetBrains Mono" fill="#38bdf8">M${c.fck} | Fe${c.fy} | ${exposure}</text>

      ${shapeSvg}
      <rect x="${stX}" y="${stY}" width="${stW}" height="${stH}" rx="4" fill="none" stroke="#d97706" stroke-width="2.5" />
      <line x1="${stX + stW - 1}" y1="${stY + 3}" x2="${stX + stW - 13}" y2="${stY + 15}" stroke="#d97706" stroke-width="2.5" stroke-linecap="round" />
      ${bars} ${flDim}

      <line x1="${cx - bwPx / 2 - 24}" y1="${naY}" x2="${cx + bwPx / 2 + 20}" y2="${naY}" stroke="#0284c7" stroke-width="1.4" stroke-dasharray="6 3" />
      <text x="${cx - bwPx / 2 - 28}" y="${naY + 4}" text-anchor="end" font-size="10" font-family="JetBrains Mono" fill="#0284c7" font-weight="700">NA=${c.naDepth.toFixed(0)}</text>
      <text x="${cx - bwPx / 2 - 18}" y="${(y0 + yBot) / 2}" text-anchor="end" font-size="10.5" font-family="JetBrains Mono" fill="#0f172a" font-weight="700">D=${c.D}</text>
      <text x="${cx + bwPx / 2 + 18}" y="${(y0 + yT1) / 2}" font-size="10.5" font-family="JetBrains Mono" fill="#047857" font-weight="700">d=${c.d.toFixed(0)}</text>
      <text x="${cx}" y="${yBot + 28}" text-anchor="middle" font-size="11" font-family="JetBrains Mono" fill="#0f172a" font-weight="700">b = ${c.b} mm | sh = ${c.barsT.sh.toFixed(0)} mm</text>

      <!-- 3x Magnified Corner Cover Inset -->
      <g transform="translate(376, 48)">
        <rect x="0" y="0" width="292" height="202" rx="10" fill="#ffffff" stroke="#0284c7" stroke-width="1.8" />
        <rect x="0" y="0" width="292" height="24" rx="8" fill="#e0f2fe" />
        <text x="12" y="16" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" fill="#0369a1">3× ZOOM: CORNER COVER (Cl. 12.3.2 &amp; Table 16)</text>
        <path d="M 22 42 L 22 160 L 150 160" fill="none" stroke="#0f172a" stroke-width="3" />
        <rect x="23" y="126" width="126" height="33" fill="#d1fae5" opacity="0.85" />
        <rect x="23" y="42" width="33" height="117" fill="#d1fae5" opacity="0.85" />
        <path d="M 60 44 L 60 122 Q 60 126 64 126 L 146 126" fill="none" stroke="#d97706" stroke-width="7.5" stroke-linecap="round" />
        <circle cx="84" cy="102" r="18" fill="#dc2626" stroke="#7f1d1d" stroke-width="2" />
        <g font-family="JetBrains Mono" font-size="10" font-weight="700">
          <text x="162" y="146" fill="#047857">c = ${c.c} mm (+10/−0)</text>
          <text x="162" y="125" fill="#92400e">φv = ${c.diaV} mm</text>
          <text x="162" y="106" fill="#b91c1c">φt/2 = ${(c.diaT / 2).toFixed(0)} mm</text>
          <text x="14" y="180" fill="#0f172a">d′ = ${c.c}+${c.diaV}+${(c.diaT / 2).toFixed(0)} = ${c.dPrime.toFixed(0)} mm</text>
          <text x="14" y="194" font-size="9.2" fill="#475569">Cover Blocks @ ≤ 1.0 m (Cl. 12.3.2)</text>
        </g>
      </g>

      <!-- Summary Box -->
      <g transform="translate(376, 262)">
        <rect x="0" y="0" width="292" height="170" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" />
        <rect x="0" y="0" width="292" height="23" rx="8" fill="#f1f5f9" />
        <text x="12" y="15" font-size="10" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" fill="#0f172a">REINFORCEMENT DETAILING SUMMARY</text>
        <g font-family="JetBrains Mono" font-size="10.2" fill="#1e293b">
          <text x="14" y="45" font-weight="700" fill="#991b1b">● Tension: ${c.barsT.label} (${c.barsT.layers}L, pt=${c.ptProv.toFixed(2)}%)</text>
          <text x="14" y="68" font-weight="700" fill="#1e40af">● ${c.AscReq > 0 ? 'Comp.' : 'Hanger'}: ${c.barsC.label}</text>
          <text x="14" y="91" font-weight="700" fill="#92400e">● Stirrups: 2L-${c.diaV}φ @ ${c.svSupport}/${c.svMidspan} mm c/c</text>
          <text x="14" y="116" fill="#047857" font-weight="700">Dev. Length Ld = ${c.Ld} mm (Cl. 26.2.1)</text>
          <text x="14" y="138" font-weight="700" fill="${c.barsT.spacingOk ? '#059669' : '#dc2626'}">Spacing sh = ${c.barsT.sh.toFixed(0)} mm (Min ${c.barsT.minClearSp} mm)</text>
          <text x="14" y="158" font-size="9.5" fill="#475569">Side-Face (D&gt;750): ${c.needsSideFace ? '4-12φ Provided' : 'Not Required'}</text>
        </g>
      </g>
    </svg>
  `;
}

export function buildElevationSVG(c: BeamCalculation): string {
  const W = 680;
  const H = 430;
  const x1 = 68;
  const x2 = 612;
  const yTop = 72;
  const yBot = 182;
  const supW = 44;
  const qPx = (x2 - x1) / 4;
  let st = '';
  for (let x = x1 + 10; x <= x1 + qPx; x += 14) {
    st += `<line x1="${x}" y1="${yTop + 12}" x2="${x}" y2="${yBot - 12}" stroke="#d97706" stroke-width="1.6" />`;
  }
  for (let x = x1 + qPx + 22; x < x2 - qPx; x += 25) {
    st += `<line x1="${x}" y1="${yTop + 12}" x2="${x}" y2="${yBot - 12}" stroke="#d97706" stroke-width="1.6" />`;
  }
  for (let x = x2 - qPx; x <= x2 - 10; x += 14) {
    st += `<line x1="${x}" y1="${yTop + 12}" x2="${x}" y2="${yBot - 12}" stroke="#d97706" stroke-width="1.6" />`;
  }

  return `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" fill="#ffffff" />
      <rect x="10" y="8" width="${W - 20}" height="28" rx="6" fill="#0f172a" />
      <text x="22" y="26" font-size="11.5" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" fill="#ffffff">LONGITUDINAL ELEVATION &amp; BAR BENDING SCHEDULE (BBS)</text>
      <text x="${W - 22}" y="26" text-anchor="end" font-size="10.5" font-family="JetBrains Mono" fill="#fbbf24">Total Steel ≈ ${c.bbs.totalWt.toFixed(1)} kg</text>

      <rect x="${x1}" y="${yTop}" width="${qPx}" height="${yBot - yTop}" fill="#fef3c7" opacity="0.55" />
      <rect x="${x2 - qPx}" y="${yTop}" width="${qPx}" height="${yBot - yTop}" fill="#fef3c7" opacity="0.55" />
      <rect x="${x1 - supW}" y="${yBot}" width="${supW + 16}" height="44" fill="#e2e8f0" stroke="#475569" stroke-width="1.5" />
      <rect x="${x2 - 16}" y="${yBot}" width="${supW + 16}" height="44" fill="#e2e8f0" stroke="#475569" stroke-width="1.5" />
      <rect x="${x1 - supW}" y="${yTop}" width="${x2 - x1 + 2 * supW}" height="${yBot - yTop}" fill="none" stroke="#0f172a" stroke-width="2" />
      ${st}
      <path d="M ${x1 - supW + 12} ${yTop + 32} L ${x1 - supW + 12} ${yTop + 12} L ${x2 + supW - 12} ${yTop + 12} L ${x2 + supW - 12} ${yTop + 32}" fill="none" stroke="${c.AscReq > 0 ? '#2563eb' : '#0891b2'}" stroke-width="3" />
      <path d="M ${x1 - supW + 12} ${yBot - 40} L ${x1 - supW + 12} ${yBot - 12} L ${x2 + supW - 12} ${yBot - 12} L ${x2 + supW - 12} ${yBot - 40}" fill="none" stroke="#dc2626" stroke-width="3.5" />

      <g font-family="JetBrains Mono" font-size="9.8" font-weight="700" fill="#92400e">
        <text x="${x1 + qPx / 2}" y="${yTop - 8}" text-anchor="middle">L/4: @${c.svSupport} c/c</text>
        <text x="${(x1 + x2) / 2}" y="${yTop - 8}" text-anchor="middle">Mid L/2: @${c.svMidspan} c/c</text>
        <text x="${x2 - qPx / 2}" y="${yTop - 8}" text-anchor="middle">L/4: @${c.svSupport} c/c</text>
      </g>
      <text x="${(x1 + x2) / 2}" y="${yBot + 24}" text-anchor="middle" font-size="10" font-family="JetBrains Mono" font-weight="700" fill="#0f172a">Span L = ${c.Leff_m.toFixed(2)} m | Ld = ${c.Ld} mm | Cover c = ${c.c} mm | 90° Hooks = 12φ</text>

      <g transform="translate(14, 240)" font-family="JetBrains Mono" font-size="9.8">
        <rect x="0" y="0" width="652" height="176" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.4" />
        <rect x="0" y="0" width="652" height="24" rx="6" fill="#1e293b" />
        <text x="12" y="16" fill="#fff" font-weight="700">MARK</text>
        <text x="64" y="16" fill="#fff" font-weight="700">DESCRIPTION</text>
        <text x="275" y="16" fill="#fff" font-weight="700">DIA</text>
        <text x="340" y="16" fill="#fff" font-weight="700">NOS</text>
        <text x="415" y="16" fill="#fff" font-weight="700">CUT LEN</text>
        <text x="545" y="16" fill="#fff" font-weight="700">WEIGHT</text>

        <text x="16" y="48" fill="#dc2626" font-weight="800">B1</text>
        <text x="64" y="48" fill="#0f172a">Bottom Tension (${c.barsT.layers} Layer)</text>
        <text x="275" y="48">${c.diaT}φ</text><text x="340" y="48" fill="#dc2626" font-weight="700">${c.barsT.count}</text>
        <text x="415" y="48">${c.bbs.cutLenT_m.toFixed(2)} m</text><text x="545" y="48" font-weight="700">${c.bbs.wtT.toFixed(1)} kg</text>
        <line x1="8" y1="62" x2="644" y2="62" stroke="#e2e8f0" />

        <text x="16" y="84" fill="#2563eb" font-weight="800">T1</text>
        <text x="64" y="84" fill="#0f172a">${c.AscReq > 0 ? 'Top Compression' : 'Top Hanger'} Bars</text>
        <text x="275" y="84">${c.diaC}φ</text><text x="340" y="84" fill="#1d4ed8" font-weight="700">${c.barsC.count}</text>
        <text x="415" y="84">${c.bbs.cutLenC_m.toFixed(2)} m</text><text x="545" y="84" font-weight="700">${c.bbs.wtC.toFixed(1)} kg</text>
        <line x1="8" y1="98" x2="644" y2="98" stroke="#e2e8f0" />

        <text x="16" y="122" fill="#d97706" font-weight="800">S1</text>
        <text x="64" y="122" fill="#0f172a">2L Stirrups (135° Hooks)</text>
        <text x="275" y="122">${c.diaV}φ</text><text x="340" y="122" fill="#b45309" font-weight="700">${c.bbs.nStirrups}</text>
        <text x="415" y="122">${c.bbs.stirrupPerim_m.toFixed(2)} m</text><text x="545" y="122" font-weight="700">${c.bbs.wtV.toFixed(1)} kg</text>
        <line x1="8" y1="138" x2="644" y2="138" stroke="#cbd5e1" stroke-width="1.5" />

        <text x="415" y="160" font-weight="800">TOTAL STEEL:</text>
        <text x="545" y="160" fill="#047857" font-weight="800">${c.bbs.totalWt.toFixed(1)} kg</text>
      </g>
    </svg>
  `;
}

export function buildStressBlockSVG(c: BeamCalculation): string {
  const W = 680;
  const H = 385;
  const topY = 54;
  const botY = 278;
  const h = botY - topY;
  const naY = topY + (c.naDepth / c.D) * h;
  const dY = topY + (c.d / c.D) * h;
  const isWsm = c.mode === 'wsm';
  const sPath = isWsm
    ? `M 472 ${topY} L 560 ${topY} L 472 ${naY} Z`
    : `M 472 ${topY} L 560 ${topY} L 560 ${topY + (3 / 7) * (naY - topY)} Q 560 ${(naY + topY + (3 / 7) * (naY - topY)) * 0.55} 472 ${naY} Z`;
  const cY = isWsm ? topY + (naY - topY) / 3 : topY + 0.42 * (naY - topY);

  return `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-full" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" fill="#ffffff" />
      <rect x="10" y="8" width="${W - 20}" height="28" rx="6" fill="#0f172a" />
      <text x="22" y="26" font-size="11.5" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" fill="#ffffff">STRAIN PROFILE, STRESS BLOCK &amp; SP 16:1980 SUMMARY</text>
      <line x1="20" y1="${naY}" x2="660" y2="${naY}" stroke="#0284c7" stroke-width="1.4" stroke-dasharray="6 3" />

      <rect x="64" y="${topY}" width="80" height="${h}" fill="#f1f5f9" stroke="#334155" stroke-width="2" />
      <circle cx="84" cy="${dY}" r="5" fill="#dc2626" /><circle cx="104" cy="${dY}" r="5" fill="#dc2626" /><circle cx="124" cy="${dY}" r="5" fill="#dc2626" />
      <text x="104" y="${botY + 18}" text-anchor="middle" font-size="10.5" font-family="JetBrains Mono" font-weight="700">d=${c.d.toFixed(0)} mm</text>

      <line x1="278" y1="${topY}" x2="278" y2="${botY}" stroke="#64748b" stroke-width="1.5" />
      <polygon points="278,${topY} 342,${topY} 278,${naY}" fill="#bae6fd" opacity="0.7" />
      <polygon points="278,${naY} 214,${dY} 278,${dY}" fill="#fecdd3" opacity="0.7" />
      <line x1="342" y1="${topY}" x2="214" y2="${dY}" stroke="#0f172a" stroke-width="2.2" />
      <text x="348" y="${topY + 5}" font-size="10" font-family="JetBrains Mono" fill="#0369a1" font-weight="700">${isWsm ? 'εc' : 'εcu=0.0035'}</text>
      <text x="206" y="${dY + 4}" text-anchor="end" font-size="10" font-family="JetBrains Mono" fill="#be123c" font-weight="700">εst=${c.est.toFixed(4)}</text>

      <line x1="472" y1="${topY}" x2="472" y2="${botY}" stroke="#64748b" stroke-width="1.5" />
      <path d="${sPath}" fill="${isWsm ? '#38bdf8' : '#10b981'}" fill-opacity="0.3" stroke="${isWsm ? '#0284c7' : '#059669'}" stroke-width="2.2" />
      <line x1="606" y1="${cY}" x2="564" y2="${cY}" stroke="#0284c7" stroke-width="2.5" />
      <text x="612" y="${cY + 4}" font-size="11.5" font-family="JetBrains Mono" fill="#0369a1" font-weight="800">C</text>
      <line x1="472" y1="${dY}" x2="554" y2="${dY}" stroke="#dc2626" stroke-width="2.5" />
      <text x="560" y="${dY + 4}" font-size="11.5" font-family="JetBrains Mono" fill="#b91c1c" font-weight="800">T</text>
      <text x="528" y="${botY + 18}" text-anchor="middle" font-size="10.5" font-family="JetBrains Mono" fill="#0f172a" font-weight="800">Lever Arm z = ${c.leverArm.toFixed(1)} mm</text>

      <!-- SP 16 Lookup Bar -->
      <rect x="16" y="314" width="648" height="58" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.4" />
      <text x="28" y="334" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" fill="#0f172a">SP 16:1980 FLEXURE DESIGN AID PARAMETERS:</text>
      <text x="28" y="356" font-size="10.5" font-family="JetBrains Mono" font-weight="700" fill="#1d4ed8">
        Mu/bd² = ${c.sp16MuBd2.toFixed(2)} N/mm²  |  pt = ${c.ptProv.toFixed(2)}%  |  pc = ${c.pcProv.toFixed(2)}%  |  d′/d = ${(c.dPrimeC / c.d).toFixed(2)}  ${c.mode === 'flanged' ? `| bf/bw=${(c.bf / c.b).toFixed(2)} | Df/d=${(c.Df / c.d).toFixed(2)}` : ''}
      </text>
    </svg>
  `;
}
