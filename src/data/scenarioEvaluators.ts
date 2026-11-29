import { ScenarioEvaluation } from '../types/curriculum';

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function comb(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let res = 1;
  for (let i = 1; i <= r; i++) {
    res = (res * (n - r + i)) / i;
  }
  return Math.round(res);
}

export function evaluateScenarioWidget(
  computeKey: string,
  vals: Record<string, number>
): ScenarioEvaluation {
  switch (computeKey) {
    case 'base10_bakery': {
      const h = vals.hundreds ?? 1;
      const t = vals.tens ?? 4;
      const o = vals.ones ?? 7;
      const total = h * 100 + t * 10 + o;
      const regroupedTens = Math.floor(o / 10);
      const remOnes = o % 10;
      const finalTens = (t + regroupedTens) % 10;
      const finalHundreds = h + Math.floor((t + regroupedTens) / 10);
      return {
        primaryResult: `${total} cupcakes`,
        breakdown: `${h}×100 + ${t}×10 + ${o}×1 → neatly bundled as ${finalHundreds} crate(s), ${finalTens} box(es), ${remOnes} loose.`,
        mathConnection: `Expanded form: ${finalHundreds * 100} + ${finalTens * 10} + ${remOnes} = ${total}.`,
        visualRatio: Math.min(1, total / 300),
      };
    }
    case 'acorn_bridge_50': {
      const s = vals.saved ?? 18;
      const f = vals.found ?? 7;
      const total = s + f;
      const diff = 50 - total;
      return {
        primaryResult: `${total} / 50 acorns`,
        breakdown:
          diff > 0
            ? `Hopping ${s} + ${f} = ${total}. You still need ${diff} more acorns to reach 50!`
            : `Boom! ${s} + ${f} = ${total} — you reached 50 with ${Math.abs(diff)} extra!`,
        mathConnection: `Fact family: ${s} + ${f} = ${total} ⇔ ${total} − ${f} = ${s}.`,
        visualRatio: Math.min(1, total / 50),
      };
    }
    case 'broken_ruler': {
      const start = vals.startMark ?? 2;
      const end = Math.max(start, vals.endMark ?? 9);
      const len = end - start;
      const cm = (len * 2.54).toFixed(1);
      return {
        primaryResult: `${len} inches (${cm} cm)`,
        breakdown: `Started at tick ${start} and ended at tick ${end} → ${end} − ${start} = ${len} equal inch spaces.`,
        mathConnection: `Interval measurement: Length = End − Start = ${end} − ${start} = ${len}.`,
        visualRatio: Math.min(1, len / 12),
      };
    }
    case 'coin_pouch': {
      const d = vals.dimes ?? 3;
      const n = vals.nickels ?? 4;
      const p = vals.pennies ?? 3;
      const total = d * 10 + n * 5 + p;
      return {
        primaryResult: `${total}¢ ($${(total / 100).toFixed(2)})`,
        breakdown: `Skip-count 10s (${d * 10}¢) + skip-count 5s (${n * 5}¢) + ${p}¢ = ${total}¢.`,
        mathConnection: `(${d} × 10) + (${n} × 5) + ${p} = ${total} cents.`,
        visualRatio: Math.min(1, total / 120),
      };
    }
    case 'division_vans': {
      const campers = vals.campers ?? 53;
      const seats = vals.seats ?? 8;
      const fullVans = Math.floor(campers / seats);
      const rem = campers % seats;
      const vansNeeded = Math.ceil(campers / seats);
      return {
        primaryResult: `${vansNeeded} vans needed`,
        breakdown: `${campers} ÷ ${seats} = ${fullVans} full vans with ${rem} explorer${rem === 1 ? '' : 's'} remaining.`,
        mathConnection:
          rem > 0
            ? `${fullVans} × ${seats} + ${rem} = ${campers}. Round up to ${vansNeeded} vans so nobody is left behind!`
            : `${fullVans} × ${seats} = ${campers} with zero remainder!`,
        visualRatio: Math.min(1, vansNeeded / 15),
      };
    }
    case 'fraction_alchemist': {
      const a = vals.numA ?? 1;
      const b = vals.numB ?? 1;
      const num12 = a * 3 + b * 4;
      const dec = (num12 / 12).toFixed(3);
      const pct = Math.round((num12 / 12) * 100);
      return {
        primaryResult: `${num12}/12 L (${dec} L)`,
        breakdown: `Vial A (${a}/4 = ${a * 3}/12) + Vial B (${b}/3 = ${b * 4}/12) = ${num12}/12 liters (${pct}%).`,
        mathConnection: `Common denominator 12 makes slice sizes identical: ${a * 3}/12 + ${b * 4}/12 = ${num12}/12.`,
        visualRatio: Math.min(1, num12 / 24),
      };
    }
    case 'perimeter_24_area': {
      const w = vals.width ?? 3;
      const l = 12 - w;
      const area = w * l;
      return {
        primaryResult: `${area} m² lawn (${w}m × ${l}m)`,
        breakdown: `Perimeter stays locked at 2(${w} + ${l}) = 24m, while grass area shifts to ${area} m²!`,
        mathConnection: `Maximum area is 36 m² at a 6m × 6m square (currently ${Math.round((area / 36) * 100)}% of optimal).`,
        visualRatio: area / 36,
      };
    }
    case 'lcm_gcd_beacons': {
      const a = vals.cycleA ?? 4;
      const b = vals.cycleB ?? 6;
      const g = gcd(a, b);
      const lcm = (a * b) / g;
      return {
        primaryResult: `Every ${lcm} sec (GCD = ${g})`,
        breakdown: `Beacons flash together every ${lcm} seconds; greatest common time unit is ${g}s.`,
        mathConnection: `Product rule: (${a} × ${b}) ÷ GCD(${g}) = LCM(${lcm}).`,
        visualRatio: Math.min(1, lcm / 100),
      };
    }
    case 'percent_markup_discount': {
      const up = vals.markup ?? 20;
      const down = vals.discount ?? 20;
      const afterUp = 100 * (1 + up / 100);
      const finalPrice = afterUp * (1 - down / 100);
      const netPct = (finalPrice - 100).toFixed(1);
      return {
        primaryResult: `$${finalPrice.toFixed(2)} (${Number(netPct) >= 0 ? '+' : ''}${netPct}%)`,
        breakdown: `$100 → +${up}% gives $${afterUp.toFixed(2)} → −${down}% of $${afterUp.toFixed(2)} gives $${finalPrice.toFixed(2)}.`,
        mathConnection: `Combined multiplier = ${(1 + up / 100).toFixed(2)} × ${(1 - down / 100).toFixed(2)} = ${(finalPrice / 100).toFixed(3)}.`,
        visualRatio: Math.min(1, finalPrice / 150),
      };
    }
    case 'airship_buoyancy': {
      const bal = vals.balloons ?? 6;
      const bag = vals.sandbags ?? 9;
      const net = bal - bag;
      const pairs = Math.min(bal, bag);
      return {
        primaryResult: `${net >= 0 ? '+' : ''}${net} m altitude`,
        breakdown: `${pairs} balloon-sandbag zero pair(s) cancel out, leaving ${Math.abs(net)} ${net >= 0 ? 'up-balloons' : 'down-sandbags'}.`,
        mathConnection: `(+${bal}) + (−${bag}) = ${net}.`,
        visualRatio: Math.min(1, Math.max(0, (net + 15) / 30)),
      };
    }
    case 'rideshare_solver': {
      const base = vals.base ?? 5;
      const rate = vals.rate ?? 3;
      const budget = vals.budget ?? 29;
      const miles = Math.max(0, (budget - base) / rate);
      return {
        primaryResult: `${miles.toFixed(2)} miles`,
        breakdown: `Subtract $${base} base fee → $${(budget - base).toFixed(2)} left for distance ÷ $${rate}/mi = ${miles.toFixed(2)} mi.`,
        mathConnection: `Equation: ${rate}m + ${base} = ${budget} ⇒ m = (${budget} − ${base}) / ${rate}.`,
        visualRatio: Math.min(1, miles / 15),
      };
    }
    case 'solar_breakeven': {
      const g = vals.gridRate ?? 150;
      const upfront = vals.solarUpfront ?? 3000;
      const s = vals.solarRate ?? 50;
      const diff = g - s;
      if (diff <= 0) {
        return {
          primaryResult: 'Never breaks even',
          breakdown: `Solar monthly rate ($${s}) is not cheaper than Grid ($${g}).`,
          mathConnection: 'Parallel or diverging slopes never intersect in future months.',
          visualRatio: 0.1,
        };
      }
      const months = upfront / diff;
      return {
        primaryResult: `${months.toFixed(1)} months (${(months / 12).toFixed(1)} yrs)`,
        breakdown: `Solar saves $${diff}/mo, paying back $${upfront} upfront in ${months.toFixed(1)} months!`,
        mathConnection: `System intersection: ${g}x = ${s}x + ${upfront} ⇒ x = ${months.toFixed(1)}.`,
        visualRatio: Math.min(1, 1 - months / 120),
      };
    }
    case 'pythagoras_zipline': {
      const a = vals.a ?? 30;
      const b = vals.b ?? 40;
      const c = Math.sqrt(a * a + b * b);
      const walk = a + b;
      return {
        primaryResult: `${c.toFixed(2)} m cable`,
        breakdown: `a² (${a * a}) + b² (${b * b}) = c² (${a * a + b * b}) → saves ${(walk - c).toFixed(1)}m over walking both legs (${walk}m)!`,
        mathConnection: `c = √(${a}² + ${b}²) = ${c.toFixed(2)}.`,
        visualRatio: Math.min(1, c / 100),
      };
    }
    case 'cafe_outlier': {
      const d5 = vals.diner5 ?? 60;
      const mean = (40 + 45 + 50 + 55 + d5) / 5;
      const median = 50;
      return {
        primaryResult: `Mean $${mean.toFixed(1)}k vs Median $${median}k`,
        breakdown: `Four diners earn $40k–$55k. Even as Diner #5 jumps to $${d5}k, the Median stays locked at $${median}k!`,
        mathConnection: `Outlier sensitivity: Mean moves +${((d5 - 60) / 5).toFixed(1)}k while Median moves $0k.`,
        visualRatio: Math.min(1, mean / 150),
      };
    }
    case 'ticket_revenue_parabola': {
      const dp = vals.deltaP ?? 0;
      const price = 40 + dp;
      const buyers = 500 - 10 * dp;
      const rev = price * buyers;
      return {
        primaryResult: `$${rev.toLocaleString()} revenue`,
        breakdown: `$${price}/ticket × ${buyers} buyers = $${rev.toLocaleString()} (Max peak is $20,250 at $45!).`,
        mathConnection: `Quadratic R(Δp) = (40 + Δp)(500 − 10Δp) peaks at vertex Δp = +5.`,
        visualRatio: Math.min(1, rev / 20250),
      };
    }
    case 'compound_interest': {
      const r = (vals.rate ?? 8) / 100;
      const t = vals.years ?? 15;
      const annual = 1000 * Math.pow(1 + r, t);
      const cont = 1000 * Math.exp(r * t);
      return {
        primaryResult: `$${annual.toFixed(0)} (Continuous: $${cont.toFixed(0)})`,
        breakdown: `Simple linear interest would only give $${(1000 * (1 + r * t)).toFixed(0)} — compounding adds $${(annual - 1000 * (1 + r * t)).toFixed(0)} extra!`,
        mathConnection: `Annual A = 1000(1 + ${r.toFixed(2)})^${t}; Continuous A = 1000·e^(${r.toFixed(2)}·${t}).`,
        visualRatio: Math.min(1, annual / 10000),
      };
    }
    case 'complex_square': {
      const r = vals.r ?? 2;
      const deg = vals.deg ?? 45;
      const r2 = r * r;
      const deg2 = (deg * 2) % 360;
      const rad2 = (deg2 * Math.PI) / 180;
      const re = (r2 * Math.cos(rad2)).toFixed(2);
      const im = (r2 * Math.sin(rad2)).toFixed(2);
      return {
        primaryResult: `${r2.toFixed(2)} ∠ ${deg2}° (${re} + ${im}i)`,
        breakdown: `Squaring z = ${r}∠${deg}° squares radius (${r}² = ${r2}) and DOUBLES angle (2×${deg}° = ${deg2}°)!`,
        mathConnection: `De Moivre’s Law: (r∠θ)² = r²∠(2θ).`,
        visualRatio: Math.min(1, r2 / 9),
      };
    }
    case 'radian_arc': {
      const r = vals.radius ?? 0.5;
      const deg = vals.deg ?? 180;
      const rad = (deg * Math.PI) / 180;
      const arc = r * rad;
      return {
        primaryResult: `${arc.toFixed(2)} m (${rad.toFixed(2)} rad)`,
        breakdown: `${deg}° = ${(deg / 180).toFixed(2)}π rad ≈ ${rad.toFixed(2)} rad. Rolled distance s = ${r} × ${rad.toFixed(2)} = ${arc.toFixed(2)} m.`,
        mathConnection: `Arc length in radians is pure multiplication: s = r·θ.`,
        visualRatio: Math.min(1, arc / 12),
      };
    }
    case 'ferris_wheel': {
      const r = vals.radius ?? 20;
      const deg = vals.angle ?? 30;
      const rad = (deg * Math.PI) / 180;
      const hub = r + 3;
      const y = hub + r * Math.sin(rad);
      const x = r * Math.cos(rad);
      return {
        primaryResult: `${y.toFixed(1)} m height`,
        breakdown: `Cabin sits at (${x.toFixed(1)}m horiz, ${y.toFixed(1)}m high) around ${hub}m hub.`,
        mathConnection: `h(θ) = ${hub} + ${r}·sin(${deg}°) = ${hub} + ${(r * Math.sin(rad)).toFixed(1)}.`,
        visualRatio: Math.min(1, y / (2 * r + 5)),
      };
    }
    case 'crosswind_vector': {
      const n = vals.planeN ?? 120;
      const e = vals.windE ?? 50;
      const speed = Math.sqrt(n * n + e * e);
      const drift = (Math.atan2(e, n) * 180) / Math.PI;
      return {
        primaryResult: `${speed.toFixed(1)} km/h (Drift ${drift.toFixed(1)}°)`,
        breakdown: `Resultant vector [${e}, ${n}] has magnitude √(${e}² + ${n}²) = ${speed.toFixed(1)} km/h.`,
        mathConnection: `|v| = √(vₓ² + vᵧ²); drift angle θ = arctan(vₓ / vᵧ).`,
        visualRatio: Math.min(1, speed / 225),
      };
    }
    case 'bayes_medical': {
      const prev = vals.prevalence ?? 5;
      const acc = (vals.accuracy ?? 95) / 100;
      const sick = prev;
      const healthy = 1000 - prev;
      const truePos = sick * acc;
      const falsePos = healthy * (1 - acc);
      const posterior = (truePos / (truePos + falsePos)) * 100;
      return {
        primaryResult: `${posterior.toFixed(1)}% actually sick`,
        breakdown: `Out of 1,000 people: ${truePos.toFixed(1)} True Positives vs ${falsePos.toFixed(1)} False Positives!`,
        mathConnection: `P(Sick | +) = ${truePos.toFixed(1)} / (${truePos.toFixed(1)} + ${falsePos.toFixed(1)}) = ${posterior.toFixed(1)}%.`,
        visualRatio: posterior / 100,
      };
    }
    case 'geom_series_dose': {
      const dose = vals.dose ?? 100;
      const r = (vals.retain ?? 50) / 100;
      const ceiling = dose / (1 - r);
      return {
        primaryResult: `${ceiling.toFixed(1)} mg steady-state`,
        breakdown: `Even over infinite days, daily dose ${dose} mg with ${Math.round(r * 100)}% retention never exceeds ${ceiling.toFixed(1)} mg.`,
        mathConnection: `S∞ = a / (1 − r) = ${dose} / (1 − ${r.toFixed(2)}) = ${ceiling.toFixed(1)}.`,
        visualRatio: Math.min(1, ceiling / 1000),
      };
    }
    case 'box_volume_opt': {
      const x = vals.cut ?? 1.0;
      const vol = x * Math.pow(12 - 2 * x, 2);
      const deriv = 12 * x * x - 96 * x + 144;
      return {
        primaryResult: `${vol.toFixed(1)} in³ (Slope V′ = ${deriv.toFixed(1)})`,
        breakdown: `Base = ${(12 - 2 * x).toFixed(1)}×${(12 - 2 * x).toFixed(1)} in, height = ${x.toFixed(1)} in. Peak = 128 in³ at x = 2.0 in!`,
        mathConnection: `V′(x) = 12x² − 96x + 144 hits 0 right at x = 2.0 in.`,
        visualRatio: Math.min(1, vol / 128),
      };
    }
    case 'solar_integral': {
      const peak = vals.peakKw ?? 6;
      const hrs = vals.hours ?? 12;
      // Integral of peak * sin(pi * t / hrs) from 0 to hrs = 2 * peak * hrs / pi
      const kwh = (2 * peak * hrs) / Math.PI;
      return {
        primaryResult: `${kwh.toFixed(2)} kWh harvested`,
        breakdown: `Integrating ${peak}·sin(πt/${hrs}) from t=0 to ${hrs} yields 2×${peak}×${hrs}/π = ${kwh.toFixed(2)} kWh!`,
        mathConnection: `Average power = 2/π ≈ 63.7% of peak across the daylight curve.`,
        visualRatio: Math.min(1, kwh / 120),
      };
    }
    default:
      return {
        primaryResult: 'Ready',
        breakdown: 'Adjust sliders to simulate real-world behavior.',
        mathConnection: 'Live mathematical model.',
        visualRatio: 0.5,
      };
  }
}

export function evaluateTactileQuest(
  evaluatorKey: string,
  vals: Record<string, number>
): number {
  switch (evaluatorKey) {
    case 'pv_build_2digit':
      return (vals.tens ?? 0) * 10 + (vals.ones ?? 0);
    case 'pv_build_3digit':
      return (vals.hundreds ?? 0) * 100 + (vals.tens ?? 0) * 10 + (vals.ones ?? 0);
    case 'add_from_9':
      return 9 + (vals.jump ?? 0);
    case 'add_to_10':
      return 10 + (vals.missing ?? 0);
    case 'sub_from_45':
      return 45 - (vals.sub ?? 0);
    case 'broken_ruler_3':
      return (vals.endMark ?? 3) - 3;
    case 'shape_fraction_pct':
      return Math.min(100, Math.round(((vals.shaded ?? 1) / (vals.parts ?? 4)) * 100));
    case 'cube_vol':
      return Math.pow(vals.side ?? 1, 3);
    case 'coins_10_plus_nickels':
      return 10 + (vals.nickels ?? 0) * 5;
    case 'skip_by_4':
      return (vals.ropes ?? 0) * 4;
    case 'bar_gap_from_18':
      return 18 - (vals.berry ?? 0);
    case 'mult_8_by_cols':
      return 8 * (vals.cols ?? 0);
    case 'mult_6_by_pouches':
      return 6 * (vals.pouches ?? 0);
    case 'mult_14_by_len':
      return 14 * (vals.length ?? 0);
    case 'frac_sixths_pct':
      return Number((((vals.scoops ?? 1) / 6) * 100).toFixed(1));
    case 'frac_eighths_l':
      return Number(((vals.eighths ?? 1) / 8).toFixed(3));
    case 'decimal_build':
      return Number(((vals.tenths ?? 0) * 0.1 + (vals.hundredths ?? 0) * 0.01).toFixed(2));
    case 'fixed_perim_20_area':
      return (vals.width ?? 1) * (10 - (vals.width ?? 1));
    case 'vol_4x3xh':
      return 4 * 3 * (vals.height ?? 1);
    case 'tri_area_base8':
      return (8 * (vals.height ?? 1)) / 2;
    case 'lcm_with_8': {
      const b = vals.gearB ?? 2;
      return (8 * b) / gcd(8, b);
    }
    case 'rule_3x_plus_4':
      return 3 * (vals.input ?? 1) + 4;
    case 'gcd_with_18':
      return gcd(18, vals.wallB ?? 6);
    case 'ratio_12_over_green':
      return Number(((12 / (vals.green ?? 1)) * 100).toFixed(1));
    case 'rate_72_times_h':
      return 72 * (vals.hours ?? 1);
    case 'discount_120':
      return Number((120 * (1 - (vals.pctOff ?? 0) / 100)).toFixed(2));
    case 'int_from_neg4':
      return -4 + (vals.lift ?? 0);
    case 'int_sub_neg':
      return 2 - -(vals.cut ?? 0);
    case 'int_cooling':
      return 7 + (vals.mins ?? 0) * -3;
    case 'eq_3x_plus_4':
      return 3 * (vals.x ?? 0) + 4;
    case 'eq_twosided_gap':
      return 5 * (vals.x ?? 0) + 3 - (2 * (vals.x ?? 0) + 18);
    case 'eq_4_x_plus_2':
      return 4 * ((vals.x ?? 0) + 2);
    case 'line_b3_at_x4':
      return (vals.m ?? 0) * 4 + 3;
    case 'parallel_slope':
      return vals.m2 ?? 0;
    case 'plan_b_at_6':
      return (vals.m ?? 0) * 6;
    case 'pyth_leg_6':
      return Number(Math.sqrt(Math.pow(vals.a ?? 1, 2) + 36).toFixed(2));
    case 'similar_tree_28':
      return vals.height ?? 0;
    case 'pyth_leg_5':
      return Number(Math.sqrt(25 + Math.pow(vals.b ?? 1, 2)).toFixed(2));
    case 'mean_five_scores':
      return Number(((35 + (vals.fifth ?? 0)) / 5).toFixed(2));
    case 'prob_k_of_8':
      return Number((((vals.k ?? 0) / 8) * 100).toFixed(1));
    case 'compound_3_times_sides':
      return Number((((1 / 3) * (1 / (vals.sides ?? 6))) * 100).toFixed(2));
    case 'quad_peak_v0':
      return Number((2 + Math.pow(vals.v0 ?? 0, 2) / 20).toFixed(2));
    case 'quad_factored_peak': {
      const r2 = vals.r2 ?? 4;
      const mid = (2 + r2) / 2;
      return Number((-(mid - 2) * (mid - r2)).toFixed(2));
    }
    case 'ticket_rev_val': {
      const dp = vals.dp ?? 0;
      return (40 + dp) * (500 - 10 * dp);
    }
    case 'exp_double_9yr':
      return Number((1000 * Math.pow(1 + (vals.rate ?? 4) / 100, 9)).toFixed(0));
    case 'half_life_pct':
      return Number((100 * Math.pow(0.5, vals.hl ?? 0)).toFixed(1));
    case 'pow_3_x':
      return Math.pow(3, vals.x ?? 1);
    case 'complex_imag_2':
      return Number((2 * Math.sin(((vals.deg ?? 0) * Math.PI) / 180)).toFixed(2));
    case 'poly_p5_r3':
      return 4 * 2 * (5 - (vals.r3 ?? 0));
    case 'complex_mod_a3':
      return Number(Math.sqrt(9 + Math.pow(vals.b ?? 0, 2)).toFixed(2));
    case 'inscribed_half':
      return (vals.centralDeg ?? 0) / 2;
    case 'arc_r2_rad':
      return 2 * (vals.rad ?? 0);
    case 'conic_tilt_val':
      return vals.tilt ?? 0;
    case 'ferris_28_25':
      return Number((28 + 25 * Math.sin(((vals.deg ?? 0) * Math.PI) / 180)).toFixed(1));
    case 'trig_sin_val':
      return Number(Math.sin(((vals.deg ?? 30) * Math.PI) / 180).toFixed(3));
    case 'wave_period':
      return Number(((2 * Math.PI) / (vals.omega ?? 1)).toFixed(2));
    case 'vec_wind_50':
      return Number(Math.sqrt(2500 + Math.pow(vals.north ?? 0, 2)).toFixed(1));
    case 'det_a1_02':
      return 2 * (vals.a ?? 1);
    case 'dot_4_2_k_neg6':
      return 4 * (vals.k ?? 0) - 12;
    case 'nCr_6':
      return comb(6, vals.r ?? 1);
    case 'bayes_acc90': {
      const p = (vals.prevPct ?? 5) / 100;
      const tp = p * 0.9;
      const fp = (1 - p) * 0.1;
      return Number(((tp / (tp + fp)) * 100).toFixed(1));
    }
    case 'perm_nP2': {
      const n = vals.n ?? 2;
      return n * (n - 1);
    }
    case 'geom_limit_a25': {
      const r = (vals.rPct ?? 50) / 100;
      return Number((25 / (1 - r)).toFixed(1));
    }
    case 'hole_x_3': {
      const x = vals.x ?? 2.5;
      if (Math.abs(x - 3) < 0.0001) return 6;
      return Number(((x * x - 9) / (x - 3)).toFixed(2));
    }
    case 'zeno_pct':
      return Number(((1 - Math.pow(0.5, vals.n ?? 1)) * 100).toFixed(1));
    case 'deriv_peak_negx2':
      return Number((-2 * (vals.x ?? 0) + 6).toFixed(2));
    case 'box_vol_12': {
      const x = vals.x ?? 1;
      return Number((x * Math.pow(12 - 2 * x, 2)).toFixed(1));
    }
    case 'deriv_10t':
      return 10 * (vals.t ?? 0);
    case 'int_2t_to_b':
      return Math.pow(vals.b ?? 1, 2);
    case 'int_x2_to_b':
      return Number((Math.pow(vals.b ?? 1, 3) / 3).toFixed(2));
    case 'riemann_right_x2': {
      const n = Math.max(1, Math.round(vals.n ?? 4));
      const dx = 2 / n;
      let sum = 0;
      for (let i = 1; i <= n; i++) {
        const x = i * dx;
        sum += x * x * dx;
      }
      return Number(sum.toFixed(2));
    }
    default:
      return 0;
  }
}
