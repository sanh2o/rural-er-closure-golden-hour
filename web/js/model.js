// Pure ES module: Rural ER diversion drive-time, golden-hour survival & locum/medevac cost model

export function cardiacSurvivalPct(minutesFromCollapse) {
  // Utstein/AHA-like rapid decay without hospital defibrillation/ACLS (~7-10%/min relative decay after 3 min)
  const t = Math.max(0, minutesFromCollapse);
  return Math.max(1, 68 * Math.exp(-0.085 * t));
}

export function strokeNeuronsLostM(minutes) {
  // Saver (2006) "Time Is Brain": ~1.9 million neurons lost per minute in typical LVO ischemic stroke
  return Math.max(0, minutes) * 1.9;
}

export function traumaGoldenHourSurvivalPct(minutesToDefinitive) {
  const t = Math.max(0, minutesToDefinitive);
  // Smooth logistic decay anchored around 60-min golden hour
  return 96 / (1 + Math.exp((t - 78) / 22));
}

export function evaluateCommunity(c, params = {}) {
  const speedKmh = params.speedKmh ?? 50;             // default winter snowpack
  const dispatchLagMin = params.dispatchLagMin ?? 18; // rural EMS dispatch + scene stabilization
  const annualClosureHrs = params.annualClosureHrs ?? c.annual_closure_hrs;
  const locumCadHr = params.locumCadHr ?? 340;        // emergency locum physician all-in CAD/hr
  const medevacCadTrip = params.medevacCadTrip ?? 14500;
  const emergencySharePct = params.emergencySharePct ?? 1.8; // % of diverted hrs triggering air medevac

  const localTotalMin = dispatchLagMin + c.baseline_drive_min;
  const detourDriveMin = (c.detour_km / Math.max(10, speedKmh)) * 60;
  const divertedTotalMin = dispatchLagMin + detourDriveMin;
  const extraMin = Math.max(0, divertedTotalMin - localTotalMin);

  const localCardiacPct = cardiacSurvivalPct(localTotalMin);
  const divCardiacPct = cardiacSurvivalPct(divertedTotalMin);
  const cardiacDropPts = Math.max(0, localCardiacPct - divCardiacPct);

  const localTraumaPct = traumaGoldenHourSurvivalPct(localTotalMin);
  const divTraumaPct = traumaGoldenHourSurvivalPct(divertedTotalMin);
  const extraNeuronsLostM = strokeNeuronsLostM(extraMin);
  const exceedsTpaWindow = divertedTotalMin > 270;

  // Economics: annual locum cost to keep ER open vs air-ambulance medevac transfers
  const annualLocumCad = annualClosureHrs * locumCadHr;
  const estMedevacTrips = (annualClosureHrs * (emergencySharePct / 100)) * (c.population / 3000);
  const annualMedevacCad = estMedevacTrips * medevacCadTrip;
  const netCostDiffCad = annualLocumCad - annualMedevacCad; // negative = locum cheaper than medevac

  return {
    id: c.id,
    name: c.name,
    alternateEr: c.alternate_er,
    detourKm: c.detour_km,
    speedKmh,
    localTotalMin,
    detourDriveMin,
    divertedTotalMin,
    extraMin,
    localCardiacPct,
    divCardiacPct,
    cardiacDropPts,
    localTraumaPct,
    divTraumaPct,
    traumaDropPts: Math.max(0, localTraumaPct - divTraumaPct),
    extraNeuronsLostM,
    exceedsGoldenHour: divertedTotalMin > 60,
    exceedsTpaWindow,
    annualLocumCad,
    estMedevacTrips,
    annualMedevacCad,
    netCostDiffCad,
  };
}
