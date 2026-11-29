import { ChallengeQuestion } from '../types/curriculum';
import { INTEGRATION_MODEL } from '../data/mathModels';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeChoices(correct: string, distractors: string[]): { choices: string[]; correctIndex: number } {
  const unique = new Set<string>([correct]);
  for (const d of distractors) {
    if (d !== correct && !unique.has(d)) unique.add(d);
    if (unique.size === 4) break;
  }
  let pad = 1;
  const numericMatch = /^-?\d+(?:\.\d+)?$/.test(correct.trim());
  while (unique.size < 4) {
    const candidate = numericMatch
      ? `${Number(correct) + (pad % 2 === 0 ? -pad : pad)}`
      : `${correct} (alt ${pad})`;
    if (!unique.has(candidate)) unique.add(candidate);
    pad++;
  }
  const arr = Array.from(unique);
  // Deterministic-safe Fisher-Yates shuffle
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return {
    choices: arr,
    correctIndex: arr.indexOf(correct),
  };
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function generateChallengeQuestion(nodeId: string, tier: 1 | 2 | 3): ChallengeQuestion {
  const qId = `${nodeId}-t${tier}-${Math.random().toString(36).slice(2, 7)}`;

  switch (nodeId) {
    case 'k2-counting-place-value': {
      if (tier === 1) {
        const tens = randInt(2, 6);
        let ones = randInt(1, 9);
        if (ones === tens) ones = (ones % 9) + 1;
        const ans = tens * 10 + ones;
        const { choices, correctIndex } = makeChoices(`${ans}`, [
          `${tens + ones}`,
          `${ones * 10 + tens}`,
          `${ans + 10}`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `You packed ${tens} full 10-berry bags and ${ones} loose berries. How many berries total?`,
          choices,
          correctIndex,
          visualHint: `Each bag holds 10! Count ${tens} tens (${tens * 10}) plus ${ones} ones.`,
          explanation: `${tens} tens = ${tens * 10}, plus ${ones} loose ones = ${ans}.`,
        };
      }
      if (tier === 2) {
        const h = randInt(1, 3);
        const t = randInt(0, 8);
        const o = randInt(11, 16);
        const ans = h * 100 + t * 10 + o;
        const { choices, correctIndex } = makeChoices(`${ans}`, [
          `${h * 100 + t * 10 + (o - 10)}`,
          `${h * 10 + t + o}`,
          `${ans + 100}`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A baker has ${h} hundred-crate(s), ${t} ten-boxes, and ${o} loose cupcakes. Total cupcakes?`,
          choices,
          correctIndex,
          visualHint: `Regroup 10 of the ${o} loose cupcakes into 1 extra ten-box!`,
          explanation: `${h}×100 + ${t}×10 + ${o} = ${h * 100} + ${t * 10} + ${o} = ${ans}.`,
        };
      }
      const d1 = randInt(2, 5);
      const d2 = randInt(6, 9);
      const small = d1 * 10 + d2;
      const big = d2 * 10 + d1;
      const diff = big - small;
      const { choices, correctIndex } = makeChoices(`${diff}`, [`${diff + 9}`, `${diff - 9}`, `${big + small}`]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `How many MORE berries are in ${big} (${d2} tens, ${d1} ones) than in ${small} (${d1} tens, ${d2} ones)?`,
        choices,
        correctIndex,
        visualHint: `Compare ${big} − ${small} by jumping tens then ones.`,
        explanation: `${big} − ${small} = ${diff}. Swapping tens and ones digits changes place value dramatically!`,
      };
    }

    case 'k2-addition-subtraction': {
      if (tier === 1) {
        const a = randInt(7, 9);
        const b = randInt(4, 8);
        const ans = a + b;
        const { choices, correctIndex } = makeChoices(`${ans}`, [`${ans - 1}`, `${ans + 1}`, `${ans + 10}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Freddie sits at ${a} and hops +${b} stones forward. Which lily pad does he land on?`,
          choices,
          correctIndex,
          visualHint: `Make-10 Bridge: take ${10 - a} from ${b} to reach 10, then add the leftover ${b - (10 - a)}!`,
          explanation: `${a} + ${b} = (${a} + ${10 - a}) + ${b - (10 - a)} = 10 + ${b - (10 - a)} = ${ans}.`,
        };
      }
      if (tier === 2) {
        const a = randInt(12, 24);
        const b = randInt(5, 9);
        const right = 10;
        const ans = a + b - right;
        const { choices, correctIndex } = makeChoices(`${ans}`, [`${a + b}`, `${a + b + right}`, `${ans - 2}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Balance the seesaw: ${a} + ${b} = ? + ${right}`,
          choices,
          correctIndex,
          visualHint: `First find the left pan total (${a + b}), then see what + 10 equals that same total!`,
          explanation: `Left pan = ${a + b}. So ? + 10 = ${a + b} ⇒ ? = ${ans}.`,
        };
      }
      const start = randInt(42, 68);
      const end = randInt(17, 29);
      const ans = start - end;
      const { choices, correctIndex } = makeChoices(`${ans}`, [`${start + end}`, `${ans + 10}`, `${ans - 1}`]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `A bus has ${start} seats and ${end} students sit down. How many seats are still empty?`,
        choices,
        correctIndex,
        visualHint: `Count UP from ${end} to the next ten, then up to ${start}!`,
        explanation: `${start} − ${end} = ${ans} empty seats.`,
      };
    }

    case 'k2-shapes-measurement': {
      if (tier === 1) {
        const shapes = [
          { name: 'Hexagon', sides: 6 },
          { name: 'Pentagon', sides: 5 },
          { name: 'Quadrilateral', sides: 4 },
        ];
        const pick = shapes[randInt(0, shapes.length - 1)];
        const { choices, correctIndex } = makeChoices(`${pick.sides}`, [
          `${pick.sides - 1}`,
          `${pick.sides + 1}`,
          `${pick.sides + 2}`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `If you tilt a ${pick.name} sideways, how many straight sides and corners (vertices) does it have?`,
          choices,
          correctIndex,
          visualHint: `Tilting or rotating a polygon NEVER changes its side count!`,
          explanation: `Every ${pick.name} always has ${pick.sides} sides and ${pick.sides} vertices regardless of tilt.`,
        };
      }
      if (tier === 2) {
        const start = randInt(2, 5);
        const len = randInt(4, 9);
        const end = start + len;
        const { choices, correctIndex } = makeChoices(`${len} in`, [`${end} in`, `${start} in`, `${len + 1} in`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A crayon placed on a broken ruler starts at tick ${start} inches and ends at tick ${end} inches. How long is it?`,
          choices,
          correctIndex,
          visualHint: `Count the inch spaces between ${start} and ${end}, NOT the final tick label!`,
          explanation: `Length = End − Start = ${end} − ${start} = ${len} inches.`,
        };
      }
      const { choices, correctIndex } = makeChoices('6 faces, 12 edges, 8 vertices', [
        '4 faces, 8 edges, 4 vertices',
        '6 faces, 8 edges, 12 vertices',
        '8 faces, 12 edges, 6 vertices',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `How many flat faces, straight edges, and corners (vertices) does a 3D Cube (or cereal box) have?`,
        choices,
        correctIndex,
        visualHint: `Count top/bottom/4 walls for faces, and 4 top + 4 bottom corners!`,
        explanation: `A cube/rectangular prism always has 6 faces, 12 edges, and 8 vertices.`,
      };
    }

    case 'k2-skip-counting-data': {
      if (tier === 1) {
        const groups = randInt(3, 8);
        const ans = groups * 5;
        const { choices, correctIndex } = makeChoices(`${ans}¢`, [`${groups}¢`, `${ans + 5}¢`, `${groups * 10}¢`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `You hold ${groups} nickels (5¢ each). Skip-count by 5s to find the total cents!`,
          choices,
          correctIndex,
          visualHint: `5, 10, 15... count ${groups} times!`,
          explanation: `${groups} nickels × 5¢ = ${ans}¢.`,
        };
      }
      if (tier === 2) {
        const stars = randInt(3, 6);
        const scale = 2;
        const ans = stars * scale;
        const { choices, correctIndex } = makeChoices(`${ans} votes`, [`${stars} votes`, `${stars + scale} votes`, `${ans + 2} votes`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `On a picture graph where 1 star = ${scale} votes, Mint Ice Cream has ${stars} stars. How many votes is that?`,
          choices,
          correctIndex,
          visualHint: `Check the Graph Key! Every single star counts as ${scale} votes.`,
          explanation: `${stars} stars × ${scale} votes/star = ${ans} votes.`,
        };
      }
      const a = randInt(14, 22);
      const b = randInt(6, 11);
      const ans = a - b;
      const { choices, correctIndex } = makeChoices(`${ans}`, [`${a + b}`, `${ans + 2}`, `${b}`]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `Berry bar reaches ${a} votes and Mango bar reaches ${b} votes. How many MORE votes did Berry get?`,
        choices,
        correctIndex,
        visualHint: `Find the vertical gap between ${a} and ${b}.`,
        explanation: `${a} − ${b} = ${ans} more votes for Berry.`,
      };
    }

    case 'g35-multiplication-division': {
      if (tier === 1) {
        const r = randInt(4, 9);
        const c = randInt(6, 9);
        const ans = r * c;
        const { choices, correctIndex } = makeChoices(`${ans}`, [`${ans + r}`, `${ans - c}`, `${r + c}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A courtyard has ${r} rows of ${c} tiles. Split ${c} into 5 + ${c - 5} to find the total tiles:`,
          choices,
          correctIndex,
          visualHint: `(${r} × 5) + (${r} × ${c - 5}) = ${r * 5} + ${r * (c - 5)}.`,
          explanation: `${r} × ${c} = ${r * 5} + ${r * (c - 5)} = ${ans}.`,
        };
      }
      if (tier === 2) {
        const seats = randInt(6, 9);
        const full = randInt(4, 7);
        const rem = randInt(1, seats - 1);
        const kids = seats * full + rem;
        const ans = full + 1;
        const { choices, correctIndex } = makeChoices(`${ans} vans`, [`${full} vans`, `${rem} vans`, `${ans + 1} vans`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `${kids} campers ride vans that hold ${seats} kids each. How many vans are needed so EVERYONE gets a seat?`,
          choices,
          correctIndex,
          visualHint: `${full} × ${seats} = ${full * seats}, leaving ${rem} extra camper(s)!`,
          explanation: `${kids} ÷ ${seats} = ${full} R ${rem}. You must round UP to ${ans} vans!`,
        };
      }
      const a = randInt(12, 16);
      const b = randInt(12, 15);
      const ans = a * b;
      const { choices, correctIndex } = makeChoices(`${ans}`, [
        `${100 + (a - 10) * (b - 10)}`,
        `${ans + 10}`,
        `${ans - 20}`,
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `Use the 4-box Area Model (10+${a - 10})(10+${b - 10}) to compute ${a} × ${b}:`,
        choices,
        correctIndex,
        visualHint: `Add all 4 panes: 100 + ${10 * (b - 10)} + ${10 * (a - 10)} + ${(a - 10) * (b - 10)}.`,
        explanation: `${a} × ${b} = 100 + ${10 * (a - 10 + b - 10)} + ${(a - 10) * (b - 10)} = ${ans}.`,
      };
    }

    case 'g35-fractions-decimals': {
      if (tier === 1) {
        const mult = randInt(2, 4);
        const num = randInt(1, 3);
        const den = 4;
        const ans = `${num * mult}/${den * mult}`;
        const { choices, correctIndex } = makeChoices(ans, [
          `${num + mult}/${den + mult}`,
          `${num * mult}/${den}`,
          `${num}/${den * mult}`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Which fraction is EQUIVALENT to ${num}/${den} (multiply both parts by ${mult})?`,
          choices,
          correctIndex,
          visualHint: `Multiply numerator AND denominator by ${mult}/${mult} = 1!`,
          explanation: `(${num}×${mult})/(${den}×${mult}) = ${ans} covers the exact same pizza amount.`,
        };
      }
      if (tier === 2) {
        const a = randInt(1, 2);
        const b = randInt(1, 2);
        const sumNum = a * 4 + b * 3;
        const ans = `${sumNum}/12`;
        const { choices, correctIndex } = makeChoices(ans, [
          `${a + b}/7`,
          `${a + b}/12`,
          `${sumNum}/7`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Mix ${a}/3 L + ${b}/4 L using a common denominator of 12:`,
          choices,
          correctIndex,
          visualHint: `Convert ${a}/3 → ${a * 4}/12 and ${b}/4 → ${b * 3}/12 first!`,
          explanation: `${a * 4}/12 + ${b * 3}/12 = ${ans} (never add denominators!).`,
        };
      }
      const { choices, correctIndex } = makeChoices('0.5 > 0.35 because 50 hundredths > 35 hundredths', [
        '0.35 > 0.5 because 35 > 5',
        '0.35 = 0.5 because both are tenths',
        '0.5 < 0.35 because 5 has fewer digits',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `Compare the decimals 0.5 and 0.35 accurately:`,
        choices,
        correctIndex,
        visualHint: `Rewrite 0.5 as 0.50 (50 cents vs 35 cents)!`,
        explanation: `0.5 = 5/10 = 50/100 = 0.50, which is strictly greater than 35/100 (0.35).`,
      };
    }

    case 'g35-area-perimeter-volume': {
      if (tier === 1) {
        const l = randInt(5, 9);
        const w = randInt(3, 6);
        const ans = 2 * (l + w);
        const { choices, correctIndex } = makeChoices(`${ans} m`, [`${l * w} m`, `${l + w} m`, `${ans + 2} m`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A rectangular dock is ${l} m long and ${w} m wide. How much safety rope (PERIMETER) wraps all 4 sides?`,
          choices,
          correctIndex,
          visualHint: `Perimeter walks the border: ${l} + ${w} + ${l} + ${w}.`,
          explanation: `Perimeter = 2(${l} + ${w}) = ${ans} m (Area would be ${l * w} m²).`,
        };
      }
      if (tier === 2) {
        const l = randInt(3, 6);
        const w = randInt(2, 4);
        const h = randInt(2, 5);
        const ans = l * w * h;
        const { choices, correctIndex } = makeChoices(`${ans} cubes`, [
          `${l + w + h} cubes`,
          `${l * w + h} cubes`,
          `${2 * (l * w + w * h + l * h)} cubes`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A cargo crate measures ${l} × ${w} × ${h}. How many 1×1×1 unit cubes pack completely inside?`,
          choices,
          correctIndex,
          visualHint: `Bottom floor = ${l} × ${w} = ${l * w} cubes, stacked ${h} layers high!`,
          explanation: `Volume = L × W × H = ${l} × ${w} × ${h} = ${ans} cubic units.`,
        };
      }
      const b = randInt(6, 12);
      const h = randInt(4, 8);
      const ans = (b * h) / 2;
      const { choices, correctIndex } = makeChoices(`${ans} cm²`, [`${b * h} cm²`, `${b + h} cm²`, `${ans * 4} cm²`]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `A sailboat sail is a triangle with Base = ${b} cm and Height = ${h} cm. What is its area?`,
        choices,
        correctIndex,
        visualHint: `Every triangle is HALF of a ${b} × ${h} rectangle!`,
        explanation: `Area = ½ × ${b} × ${h} = ${ans} cm².`,
      };
    }

    case 'g35-patterns-factors-primes': {
      if (tier === 1) {
        const primes = [11, 13, 17, 19, 23];
        const p = primes[randInt(0, primes.length - 1)];
        const { choices, correctIndex } = makeChoices(`${p}`, ['9', '15', '21']);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Which of these numbers is PRIME (can only build a 1 × p rectangle)?`,
          choices,
          correctIndex,
          visualHint: `Check 9 = 3×3, 15 = 3×5, 21 = 3×7 — all composite!`,
          explanation: `${p} has exactly two factors (1 and ${p}), making it prime.`,
        };
      }
      if (tier === 2) {
        const pairs = [
          [4, 6],
          [6, 8],
          [4, 10],
          [6, 9],
        ];
        const [a, b] = pairs[randInt(0, pairs.length - 1)];
        const lcm = (a * b) / gcd(a, b);
        const { choices, correctIndex } = makeChoices(`${lcm} s`, [`${a * b} s`, `${a + b} s`, `${gcd(a, b)} s`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Beacon A flashes every ${a} s and Beacon B every ${b} s. After flashing together now, when is their NEXT simultaneous flash (LCM)?`,
          choices,
          correctIndex,
          visualHint: `List multiples of ${a} and ${b} to find the smallest match!`,
          explanation: `LCM(${a}, ${b}) = ${lcm} seconds.`,
        };
      }
      const x = randInt(5, 9);
      const ans = 3 * x + 2;
      const { choices, correctIndex } = makeChoices(`${ans}`, [`${3 * x - 2}`, `${2 * x + 3}`, `${x + 5}`]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `A pattern machine maps 1→5, 2→8, 3→11, 4→14. What output does Input = ${x} produce?`,
        choices,
        correctIndex,
        visualHint: `Each +1 input adds +3 output! Check 3 × Input + 2.`,
        explanation: `Rule = 3x + 2. At x = ${x}: 3(${x}) + 2 = ${ans}.`,
      };
    }

    case 'g68-ratios-proportions-percent': {
      if (tier === 1) {
        const mult = randInt(3, 6);
        const ans = 5 * mult;
        const { choices, correctIndex } = makeChoices(`${ans} Green`, [
          `${5 + (2 * mult - 2)} Green`,
          `${2 * mult} Green`,
          `${ans + 5} Green`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Teal dye mixes 2 Blue : 5 Green. If you pour ${2 * mult} scoops of Blue, how many scoops of Green keep the exact shade?`,
          choices,
          correctIndex,
          visualHint: `Blue scaled by ×${mult}. Scale Green by ×${mult} too!`,
          explanation: `2:5 scaled by ×${mult} = ${2 * mult}:${ans}.`,
        };
      }
      if (tier === 2) {
        const price = randInt(4, 9) * 20;
        const pct = [15, 20, 25, 30][randInt(0, 3)];
        const ans = price * (1 - pct / 100);
        const { choices, correctIndex } = makeChoices(`$${ans}`, [
          `$${price - pct}`,
          `$${price * (pct / 100)}`,
          `$${ans + 10}`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A $${price} jacket is ${pct}% OFF. What is the sale price?`,
          choices,
          correctIndex,
          visualHint: `${pct}% off means you pay ${100 - pct}% of $${price}!`,
          explanation: `$${price} × ${(1 - pct / 100).toFixed(2)} = $${ans}.`,
        };
      }
      const { choices, correctIndex } = makeChoices('$96 (4% lower)', [
        '$100 (back to original)',
        '$104 (4% higher)',
        '$80 (20% lower)',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `A $100 backpack increases by 20% in June, then drops 20% on clearance. What is the final price?`,
        choices,
        correctIndex,
        visualHint: `$100 × 1.20 = $120. Now take 20% OFF of $120!`,
        explanation: `1.20 × 0.80 = 0.96 → $96! The 20% cut applies to the larger $120 price.`,
      };
    }

    case 'g68-integers-coordinate-plane': {
      if (tier === 1) {
        const a = randInt(2, 7);
        const b = randInt(3, 8);
        const ans = a + b;
        const { choices, correctIndex } = makeChoices(`+${ans}`, [`${a - b}`, `-${a + b}`, `${b - a}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Captain Nova’s airship is at +${a} m and cuts away ${b} heavy (−1) sandbags: calculate ${a} − (−${b}).`,
          choices,
          correctIndex,
          visualHint: `Removing negative sandbags makes the airship lighter, lifting UP!`,
          explanation: `Subtracting a negative adds lift: ${a} − (−${b}) = ${a} + ${b} = +${ans} m.`,
        };
      }
      if (tier === 2) {
        const x = randInt(-6, -1);
        const y = randInt(2, 7);
        const { choices, correctIndex } = makeChoices(`(${x}, ${-y})`, [`(${-x}, ${y})`, `(${-x}, ${-y})`, `(${y}, ${x})`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Reflect point P(${x}, ${y}) across the horizontal x-axis. Where does it land?`,
          choices,
          correctIndex,
          visualHint: `Flipping over the x-axis keeps x identical and negates y!`,
          explanation: `Reflection across x-axis sends (x, y) → (x, −y) = (${x}, ${-y}).`,
        };
      }
      const a = randInt(3, 6);
      const b = randInt(2, 5);
      const ans = a * b;
      const { choices, correctIndex } = makeChoices(`+${ans}`, [`-${ans}`, `${-a - b}`, `+${a + b}`]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `Evaluate (−${a}) × (−${b}):`,
        choices,
        correctIndex,
        visualHint: `Multiplying by −1 flips direction 180°. Two flips spin 360° back to positive!`,
        explanation: `(−${a}) × (−${b}) = +${ans}.`,
      };
    }

    case 'g68-expressions-linear-equations': {
      if (tier === 1) {
        const m = randInt(2, 5);
        const x = randInt(3, 9);
        const b = randInt(4, 10);
        const rhs = m * x + b;
        const { choices, correctIndex } = makeChoices(`x = ${x}`, [`x = ${x + 2}`, `x = ${rhs - b}`, `x = ${x - 1}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Balance scale puzzle: ${m}x + ${b} = ${rhs}. Find x!`,
          choices,
          correctIndex,
          visualHint: `First subtract ${b} from both pans, then divide by ${m}.`,
          explanation: `${m}x = ${rhs - b} ⇒ x = ${x}.`,
        };
      }
      if (tier === 2) {
        const x = randInt(3, 8);
        const a = randInt(4, 6);
        const c = randInt(1, 3);
        const b = randInt(2, 6);
        const d = (a - c) * x + b;
        const { choices, correctIndex } = makeChoices(`x = ${x}`, [`x = ${x + 1}`, `x = ${d - b}`, `x = ${Math.max(1, x - 2)}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Solve with variables on both pans: ${a}x + ${b} = ${c}x + ${d}`,
          choices,
          correctIndex,
          visualHint: `Remove ${c}x from both sides first → ${a - c}x + ${b} = ${d}.`,
          explanation: `${a - c}x = ${d - b} ⇒ x = ${x}.`,
        };
      }
      const { choices, correctIndex } = makeChoices('4x² + 2x + 5', [
        '6x³ + 5',
        '11x²',
        '4x² + 7x',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `Combine like terms cleanly: 3x² + 5x + 2 + x² − 3x + 3`,
        choices,
        correctIndex,
        visualHint: `Keep x² squares, x rods, and 1-unit cubes separate!`,
        explanation: `(3x² + x²) + (5x − 3x) + (2 + 3) = 4x² + 2x + 5.`,
      };
    }

    case 'g68-linear-functions-systems': {
      if (tier === 1) {
        const m = randInt(2, 5);
        const dx = randInt(2, 4);
        const x1 = 1;
        const y1 = randInt(2, 7);
        const x2 = x1 + dx;
        const y2 = y1 + m * dx;
        const { choices, correctIndex } = makeChoices(`${m}`, [`${dx}`, `1/${m}`, `${m + 1}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Find the slope (Rise / Run) of the skate ramp connecting (${x1}, ${y1}) to (${x2}, ${y2}):`,
          choices,
          correctIndex,
          visualHint: `Slope m = (y₂ − y₁) / (x₂ − x₁).`,
          explanation: `Rise = ${y2 - y1}, Run = ${dx} ⇒ m = ${y2 - y1}/${dx} = ${m}.`,
        };
      }
      if (tier === 2) {
        const x = randInt(2, 6);
        const m1 = 4;
        const m2 = 2;
        const b2 = (m1 - m2) * x;
        const y = m1 * x;
        const { choices, correctIndex } = makeChoices(`(${x}, ${y})`, [
          `(${x + 1}, ${y})`,
          `(${y}, ${x})`,
          `(${b2}, ${m1})`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Where do Plan A (y = ${m1}x) and Plan B (y = ${m2}x + ${b2}) break even (intersect)?`,
          choices,
          correctIndex,
          visualHint: `Set ${m1}x = ${m2}x + ${b2} to find x, then plug into y = ${m1}x!`,
          explanation: `2x = ${b2} ⇒ x = ${x}, y = ${m1}(${x}) = ${y} → (${x}, ${y}).`,
        };
      }
      const { choices, correctIndex } = makeChoices('0 solutions (parallel tracks)', [
        '1 intersection at (3, −5)',
        'Infinitely many solutions',
        'Perpendicular intersection',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `How many intersections exist between y = 3x + 2 and y = 3x − 5?`,
        choices,
        correctIndex,
        visualHint: `Compare their slopes (m₁ vs m₂) and y-intercepts!`,
        explanation: `Both lines share slope m = 3 with different intercepts, so they run parallel forever (0 solutions).`,
      };
    }

    case 'g68-pythagoras-transformations': {
      if (tier === 1) {
        const triples = [
          [3, 4, 5],
          [6, 8, 10],
          [5, 12, 13],
          [8, 15, 17],
        ];
        const [a, b, c] = triples[randInt(0, triples.length - 1)];
        const { choices, correctIndex } = makeChoices(`${c}`, [`${a + b}`, `${c + 2}`, `${b - a}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A right-triangle cliff tower is ${a} m tall and ${b} m wide at base. How long is the diagonal zipline cable c?`,
          choices,
          correctIndex,
          visualHint: `Compute √(${a}² + ${b}²) = √(${a * a} + ${b * b})!`,
          explanation: `${a}² + ${b}² = ${a * a + b * b} = ${c}² ⇒ c = ${c} m.`,
        };
      }
      if (tier === 2) {
        const k = randInt(3, 6);
        const h = 5 * k;
        const { choices, correctIndex } = makeChoices(`${h} ft`, [`${h + 4} ft`, `${4 * k} ft`, `${h - 5} ft`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A 5 ft signpost casts a 4 ft shadow. Nearby, a redwood tree casts a ${4 * k} ft shadow. How tall is the tree?`,
          choices,
          correctIndex,
          visualHint: `Shadow scaled by ×${k}. Scale height 5 ft by the same ×${k}!`,
          explanation: `Similar triangles: 5 / 4 = Height / ${4 * k} ⇒ Height = 5 × ${k} = ${h} ft.`,
        };
      }
      const { choices, correctIndex } = makeChoices('10 units', ['14 units', '7 units', '√14 units']);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `What is the straight-line coordinate distance from (1, 2) to (7, 10)?`,
        choices,
        correctIndex,
        visualHint: `Horizontal run Δx = 6, vertical rise Δy = 8. Use Pythagoras!`,
        explanation: `d = √(6² + 8²) = √(36 + 64) = √100 = 10 units.`,
      };
    }

    case 'g68-statistics-probability': {
      if (tier === 1) {
        const fifth = randInt(12, 20);
        const mean = (4 + 6 + 8 + 12 + fifth) / 5;
        const { choices, correctIndex } = makeChoices(`${mean.toFixed(1)}`, [
          '8.0 (the Median)',
          `${(mean + 2).toFixed(1)}`,
          `${(mean - 1.5).toFixed(1)}`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Find the Mean (balance point) of [4, 6, 8, 12, ${fifth}]:`,
          choices,
          correctIndex,
          visualHint: `Add all 5 values (${30 + fifth}) and divide by 5!`,
          explanation: `(${30 + fifth}) ÷ 5 = ${mean.toFixed(1)}.`,
        };
      }
      if (tier === 2) {
        const { choices, correctIndex } = makeChoices('6/36 = 1/6', ['1/36', '2/12', '7/36']);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Roll two fair 6-sided dice. What is the exact probability that their sum equals 7?`,
          choices,
          correctIndex,
          visualHint: `Count pairs summing to 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1) out of 36!`,
          explanation: `6 favorable pairs out of 36 equally likely grid cells = 6/36 = 1/6.`,
        };
      }
      const { choices, correctIndex } = makeChoices('Still 50% (coins have no memory)', [
        'Much higher than 50% because Tails is overdue',
        'Lower than 50% because Heads is on a streak',
        '100% Tails guaranteed',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `A fair coin lands Heads 5 times in a row. What is the probability of Tails on flip #6?`,
        choices,
        correctIndex,
        visualHint: `Avoid the Gambler’s Fallacy — are physical coin flips independent?`,
        explanation: `Independent trials have no memory: P(Tails) remains exactly 50%.`,
      };
    }

    case 'g912-quadratics-parabolas': {
      if (tier === 1) {
        const h = randInt(2, 6);
        const k = randInt(8, 18);
        const { choices, correctIndex } = makeChoices(`(${h}, ${k})`, [`(${-h}, ${k})`, `(${h}, ${-k})`, `(${k}, ${h})`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A fountain water jet follows y = −2(x − ${h})² + ${k}. Where is its highest vertex peak?`,
          choices,
          correctIndex,
          visualHint: `Which x makes (x − ${h}) equal 0?`,
          explanation: `In a(x − h)² + k, setting x = +${h} zeros the square term, giving peak (${h}, ${k}).`,
        };
      }
      if (tier === 2) {
        const bHalf = randInt(3, 6);
        const b = bHalf * 2;
        const sq = bHalf * bHalf;
        const { choices, correctIndex } = makeChoices(`${sq}`, [`${b}`, `${bHalf}`, `${sq * 2}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Complete the square for x² + ${b}x + ___ = (x + ${bHalf})². What corner square fills the blank?`,
          choices,
          correctIndex,
          visualHint: `Split ${b}x into two ${bHalf}x side wings — what is the ${bHalf} × ${bHalf} missing corner?`,
          explanation: `Half of ${b} is ${bHalf}, and ${bHalf}² = ${sq}.`,
        };
      }
      const { choices, correctIndex } = makeChoices('0 real x-intercepts (2 complex conjugate roots)', [
        '2 distinct real x-intercepts',
        '1 tangent root touching the x-axis',
        'Infinitely many roots',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `If the discriminant Δ = b² − 4ac = −12 < 0 for a parabola opening upward, what does the graph show?`,
        choices,
        correctIndex,
        visualHint: `Negative inside √Δ means no real solution to y = 0!`,
        explanation: `Δ < 0 means the parabola floats strictly above the x-axis with 2 complex roots.`,
      };
    }

    case 'g912-exponentials-logarithms': {
      if (tier === 1) {
        const exp = randInt(3, 5);
        const val = Math.pow(2, exp);
        const { choices, correctIndex } = makeChoices(`${exp}`, [`${val / 2}`, `${exp + 1}`, `${exp - 1}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Evaluate log₂(${val}) — how many doublings turn 1 into ${val}?`,
          choices,
          correctIndex,
          visualHint: `2¹=2, 2²=4, 2³=8, 2⁴=16, 2⁵=32.`,
          explanation: `2^${exp} = ${val}, so log₂(${val}) = ${exp}.`,
        };
      }
      if (tier === 2) {
        const r = [6, 8, 9, 12][randInt(0, 3)];
        const yrs = Math.round(72 / r);
        const { choices, correctIndex } = makeChoices(`~${yrs} years`, [
          `~${yrs * 2} years`,
          `~${Math.max(2, yrs - 5)} years`,
          `~${100 / r} years`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Using the Rule of 72, about how many years does money take to DOUBLE at ${r}% compound interest?`,
          choices,
          correctIndex,
          visualHint: `Divide 72 by the annual interest rate ${r}!`,
          explanation: `72 ÷ ${r} = ${yrs} years (exact ln(2)/ln(1+${r / 100}) ≈ ${(Math.log(2) / Math.log(1 + r / 100)).toFixed(1)} yrs).`,
        };
      }
      const { choices, correctIndex } = makeChoices('10× wave amplitude (Richter is base-10 log)', [
        '1.17× stronger',
        '2× stronger',
        '7 times 6 = 42× stronger',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `How does a Magnitude 7 earthquake compare to Magnitude 6 on the logarithmic Richter scale?`,
        choices,
        correctIndex,
        visualHint: `Each +1 step on a log₁₀ scale multiplies amplitude by ×10!`,
        explanation: `Because log₁₀(10A) = log₁₀(A) + 1, +1 magnitude means 10× seismic wave amplitude!`,
      };
    }

    case 'g912-polynomials-complex': {
      if (tier === 1) {
        const { choices, correctIndex } = makeChoices('−i (90° clockwise / 270°)', ['+i', '+1', '−1']);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Evaluate i³ (three 90° counter-clockwise rotations starting from +1):`,
          choices,
          correctIndex,
          visualHint: `i¹ = i (90°), i² = −1 (180°), i³ = ?`,
          explanation: `i³ = i² · i = (−1)·i = −i (270° South on the Complex Plane).`,
        };
      }
      if (tier === 2) {
        const { choices, correctIndex } = makeChoices('Touches and bounces off x = 3 (even multiplicity 2)', [
          'Crosses straight through x = 3',
          'Has a vertical asymptote at x = 3',
          'Ends at x = 3',
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `How does the graph of p(x) = (x + 1)(x − 3)² behave right at root x = 3?`,
          choices,
          correctIndex,
          visualHint: `(x − 3)² stays ≥ 0 on both sides of x = 3!`,
          explanation: `Even multiplicity (power 2) makes the curve kiss x = 3 and bounce back without changing sign.`,
        };
      }
      const { choices, correctIndex } = makeChoices('6∠90° = 6i', ['5∠90°', '6∠1800°', '5∠30°']);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `Multiply two Complex Numbers in polar form: (2∠30°) × (3∠60°):`,
        choices,
        correctIndex,
        visualHint: `Multiply lengths (2×3) and ADD angles (30°+60°)!`,
        explanation: `2×3 = 6 at angle 30°+60° = 90°, which sits at 6i.`,
      };
    }

    case 'g912-geometry-proofs-circles': {
      if (tier === 1) {
        const central = randInt(4, 11) * 10;
        const ans = central / 2;
        const { choices, correctIndex } = makeChoices(`${ans}°`, [`${central}°`, `${central * 2}°`, `${180 - central}°`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A central spotlight arc spans ${central}°. What inscribed angle does any seat on the opposite circle rim see?`,
          choices,
          correctIndex,
          visualHint: `Inscribed Angle = ½ × Central Angle!`,
          explanation: `${central}° ÷ 2 = ${ans}° anywhere on the major arc.`,
        };
      }
      if (tier === 2) {
        const r = randInt(2, 5);
        const rad = randInt(3, 6);
        const ans = r * rad;
        const { choices, correctIndex } = makeChoices(`${ans} m`, [`${r + rad} m`, `${(ans * Math.PI).toFixed(1)} m`, `${r * r * rad} m`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A wheel of radius ${r} m rotates through θ = ${rad} radians. How far along the rim (arc length s) does a point travel?`,
          choices,
          correctIndex,
          visualHint: `In radians, s = r · θ directly!`,
          explanation: `s = ${r} × ${rad} = ${ans} meters.`,
        };
      }
      const { choices, correctIndex } = makeChoices('Hyperbola (cuts both upper & lower cones)', [
        'Circle',
        'Ellipse',
        'Single point',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `A 3D double cone’s walls slant at 45°. If you slice it with a steep 70° plane, which conic section forms?`,
        choices,
        correctIndex,
        visualHint: `Steeper than the cone wall angle cuts BOTH top and bottom cones!`,
        explanation: `Tilt > cone slant (70° > 45°) produces a two-branch Hyperbola.`,
      };
    }

    case 'g912-trigonometry-waves': {
      if (tier === 1) {
        const { choices, correctIndex } = makeChoices('4/5 (0.80)', ['3/5', '2/5', '16/25']);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `For an angle θ in Quadrant I with sin(θ) = 3/5, what is cos(θ)?`,
          choices,
          correctIndex,
          visualHint: `Use Pythagoras on the Unit Circle: cos²θ + sin²θ = 1!`,
          explanation: `cos²θ = 1 − (3/5)² = 16/25 ⇒ cos(θ) = +4/5 in Quadrant I.`,
        };
      }
      if (tier === 2) {
        const amp = randInt(2, 5);
        const omega = randInt(2, 4);
        const periodDen = omega;
        const ans = periodDen === 2 ? 'π' : `2π/${periodDen}`;
        const { choices, correctIndex } = makeChoices(ans, [`${amp}π`, `2π`, `π/${amp}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `What is the Period (length of 1 full cycle) of y = ${amp}·sin(${omega}x)?`,
          choices,
          correctIndex,
          visualHint: `Amplitude ${amp} stretches height; frequency ${omega} compresses Period = 2π / ${omega}!`,
          explanation: `Period = 2π / ω = 2π / ${omega} = ${ans}.`,
        };
      }
      const { choices, correctIndex } = makeChoices('cos²θ + sin²θ = 1 (Pythagoras on radius 1)', [
        'sin θ + cos θ = 1',
        'tan θ = cos θ / sin θ',
        'sin(2θ) = 2 sin θ',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `Which master identity holds for EVERY angle θ on the Unit Circle?`,
        choices,
        correctIndex,
        visualHint: `Drop a right triangle from (cos θ, sin θ) with hypotenuse 1!`,
        explanation: `x² + y² = 1² becomes cos²θ + sin²θ = 1 everywhere.`,
      };
    }

    case 'g912-vectors-matrices': {
      if (tier === 1) {
        const a = randInt(2, 5);
        const d = randInt(2, 4);
        const b = randInt(1, 3);
        const c = 1;
        const det = a * d - b * c;
        const { choices, correctIndex } = makeChoices(`${det}`, [`${a * d + b * c}`, `${a + d}`, `${a * b - c * d}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Compute the Determinant (area scaling factor) of [[${a}, ${b}], [${c}, ${d}]]:`,
          choices,
          correctIndex,
          visualHint: `det([[a, b], [c, d]]) = ad − bc.`,
          explanation: `(${a}×${d}) − (${b}×${c}) = ${a * d} − ${b * c} = ${det}.`,
        };
      }
      if (tier === 2) {
        const { choices, correctIndex } = makeChoices('Perpendicular (90° orthogonal)', [
          'Parallel (0° aligned)',
          'Opposite (180°)',
          'Zero length',
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Two non-zero force vectors u = (4, −2) and v = (3, 6) have Dot Product u·v = 12 − 12 = 0. What does that guarantee?`,
          choices,
          correctIndex,
          visualHint: `u·v = |u||v|cos(θ). Which angle gives cos(θ) = 0?`,
          explanation: `Zero dot product always proves the two vectors meet at an exact 90° angle!`,
        };
      }
      const { choices, correctIndex } = makeChoices('Squashes 2D space onto a 1D line (det = 0)', [
        'Doubles every area cleanly',
        'Rotates 90° counter-clockwise',
        'Reflects across y = x with det = −1',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `What happens geometrically when a 2×2 matrix has Determinant = 0 (like [[1, 2], [2, 4]])?`,
        choices,
        correctIndex,
        visualHint: `If new area = 0 × old area, what happened to the 2D unit square?`,
        explanation: `Zero determinant means the columns lie on one line — collapsing 2D space into 1D (non-invertible)!`,
      };
    }

    case 'g912-combinatorics-bayes': {
      if (tier === 1) {
        const n = 5;
        const r = 2;
        const ans = 10;
        const { choices, correctIndex } = makeChoices(`${ans}`, ['20 (ordered nPr)', '25', '7']);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `How many unordered 2-topping smoothies (${n}C${r}) can you choose from ${n} fruits?`,
          choices,
          correctIndex,
          visualHint: `Divide 5 × 4 by 2! because Apple+Mango = Mango+Apple.`,
          explanation: `5C2 = (5×4)/(2×1) = 10 combinations.`,
        };
      }
      if (tier === 2) {
        const { choices, correctIndex } = makeChoices('1 / 11 (≈ 9.1%)', ['99%', '50%', '0.1%']);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A rare condition affects 1 in 1,000 people. A 99%-accurate test flags ~1 true positive AND ~10 false positives among the 999 healthy folks. What is P(Sick | Positive)?`,
          choices,
          correctIndex,
          visualHint: `Divide True Positives (1) by ALL Positives (1 + 10)!`,
          explanation: `1 true positive out of 11 total alarms = 1/11 ≈ 9.1% (Bayes’ Theorem!).`,
        };
      }
      const { choices, correctIndex } = makeChoices('15 (from Row 6: 1, 6, 15, 20, 15, 6, 1)', [
        '6',
        '20',
        '30',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `What is the coefficient of a⁴b² in (a + b)⁶ (equal to 6C2 in Pascal’s Triangle)?`,
        choices,
        correctIndex,
        visualHint: `6C2 = (6 × 5) / 2!`,
        explanation: `6C2 = 15, sitting cleanly in Row 6 of Pascal’s Triangle.`,
      };
    }

    case 'g912-sequences-limits': {
      if (tier === 1) {
        const a = randInt(4, 12);
        const ans = a * 2;
        const { choices, correctIndex } = makeChoices(`${ans}`, [`${a}`, 'Infinity (diverges)', `${a * 4}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Sum the infinite geometric series ${a} + ${a / 2} + ${a / 4} + ... (r = 1/2):`,
          choices,
          correctIndex,
          visualHint: `Use S∞ = a / (1 − r) = ${a} / (1 − 0.5)!`,
          explanation: `${a} / 0.5 = ${ans}. Doubling the first term captures the entire infinite tail.`,
        };
      }
      if (tier === 2) {
        const c = randInt(2, 6);
        const ans = c * 2;
        const { choices, correctIndex } = makeChoices(`${ans}`, ['Undefined / Does not exist', '0', `${c}`]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Evaluate the limit across the 0/0 hole: lim_{x→${c}} (x² − ${c * c}) / (x − ${c})`,
          choices,
          correctIndex,
          visualHint: `Factor the top as (x − ${c})(x + ${c}) and cancel (x − ${c})!`,
          explanation: `For x ≠ ${c}, the expression equals x + ${c}, approaching ${c} + ${c} = ${ans}.`,
        };
      }
      const { choices, correctIndex } = makeChoices('Diverges to ∞ (terms → 0 is NOT enough!)', [
        'Converges to 2',
        'Converges to π',
        'Alternates between 1 and 2',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `What happens to the Harmonic Series 1 + 1/2 + 1/3 + 1/4 + 1/5 + ... even though its terms shrink toward 0?`,
        choices,
        correctIndex,
        visualHint: `Group (1/3 + 1/4) > 1/2 and (1/5 + ... + 1/8) > 1/2 infinitely many times!`,
        explanation: `The Harmonic Series diverges slowly to +∞; shrinking toward 0 is necessary but not sufficient.`,
      };
    }

    case 'g912-derivatives-optimization': {
      if (tier === 1) {
        const c = randInt(2, 5);
        const x = randInt(2, 4);
        const ans = 3 * c * x * x;
        const { choices, correctIndex } = makeChoices(`${ans}`, [
          `${c * Math.pow(x, 3)}`,
          `${3 * c * x}`,
          `${2 * c * x}`,
        ]);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Find the instantaneous tangent slope f′(${x}) for f(x) = ${c}x³:`,
          choices,
          correctIndex,
          visualHint: `Power Rule: d/dx(${c}x³) = ${3 * c}x². Plug in x = ${x}!`,
          explanation: `f′(x) = ${3 * c}x² ⇒ f′(${x}) = ${3 * c}(${x}²) = ${ans}.`,
        };
      }
      if (tier === 2) {
        const b = randInt(2, 6) * 2;
        const xPeak = b / 2;
        const { choices, correctIndex } = makeChoices(`x = ${xPeak}`, [`x = ${b}`, `x = ${-xPeak}`, 'x = 0']);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `A rocket’s height is h(t) = −t² + ${b}t + 5. At what time t does instantaneous vertical speed h′(t) hit 0 (the peak)?`,
          choices,
          correctIndex,
          visualHint: `Take h′(t) = −2t + ${b} and solve h′(t) = 0!`,
          explanation: `−2t + ${b} = 0 ⇒ t = ${xPeak} seconds.`,
        };
      }
      const { choices, correctIndex } = makeChoices('Local Valley / Minimum (concave UP smile)', [
        'Local Peak / Maximum',
        'Vertical Asymptote',
        'Guaranteed Discontinuity',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `At x = 4, a smooth curve has flat tangent f′(4) = 0 and positive curvature f″(4) = +6 > 0. What sits at x = 4?`,
        choices,
        correctIndex,
        visualHint: `f″ > 0 bends upward like a smiley bowl!`,
        explanation: `Second Derivative Test: f′ = 0 and f″ > 0 guarantees a concave-up Local Minimum.`,
      };
    }

    case 'g912-integrals-ftc':
    default: {
      if (tier === 1) {
        const exact3 = INTEGRATION_MODEL.exactIntegral(3, 0);
        const { choices, correctIndex } = makeChoices(`${exact3}`, ['3.15', '3.65', '5.15']);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `Use the Fundamental Theorem of Calculus to compute the exact integral ∫₀³ (0.35x² + 0.5) dx:`,
          choices,
          correctIndex,
          visualHint: `Antiderivative is ${INTEGRATION_MODEL.antiderivativeText}. Evaluate F(3) − F(0)!`,
          explanation: `F(3) = (0.35/3)(27) + 0.5(3) = 3.15 + 1.50 = ${exact3}.`,
        };
      }
      if (tier === 2) {
        const exact6 = INTEGRATION_MODEL.exactIntegral(6, 0);
        const { choices, correctIndex } = makeChoices(`${exact6}`, ['25.2', '18.6', '31.5']);
        return {
          id: qId,
          nodeId,
          tier,
          prompt: `On f(x) = 0.35x² + 0.5, what is the exact definite integral ∫₀⁶ (0.35x² + 0.5) dx?`,
          choices,
          correctIndex,
          visualHint: `Evaluate F(6) = (0.35/3)(6³) + 0.5(6) = (0.35 × 72) + 3.0!`,
          explanation: `25.2 + 3.0 = ${exact6}. Meanwhile Left Sum < ${exact6} < Right Sum because f(x) is increasing.`,
        };
      }
      const { choices, correctIndex } = makeChoices('0.35x² + 0.5 (Area growth rate = Curve height!)', [
        '0.70x',
        '0',
        '(0.35/3)x³ + 0.5x',
      ]);
      return {
        id: qId,
        nodeId,
        tier,
        prompt: `By the Fundamental Theorem of Calculus, what is d/dx [ ∫₀ˣ (0.35t² + 0.5) dt ]?`,
        choices,
        correctIndex,
        visualHint: `Adding a thin strip of width dx and height f(x) = 0.35x² + 0.5 adds ΔA ≈ f(x)·dx!`,
        explanation: `Differentiation undoes integration cleanly: d/dx ∫₀ˣ (0.35t² + 0.5) dt = 0.35x² + 0.5!`,
      };
    }
  }
}
