/* 58-facet round brilliant wireframe, ported from the studio showcase.
   Model space: +Y is "up" (crown/table), origin at the girdle plane.
   Only the unique facet edges are kept so it can be projected as line art. */

function createRoundBrilliantWireframe() {
  const R = 1.25;
  const tableR = R * 0.56;
  const starR = R * 0.77;
  const crownH = R * 0.34;
  const starH = crownH * 0.52;
  const girdleHalf = R * 0.022;
  const pavilionD = R * 0.88;
  const lowerGirdleD = pavilionD * 0.76;
  const lowerGirdleR = R * 0.36;
  const culetR = R * 0.018;

  const verts = [];
  const lookup = new Map();
  const seen = new Set();
  const edges = [];

  const vertex = (p) => {
    const key = `${p[0].toFixed(4)}|${p[1].toFixed(4)}|${p[2].toFixed(4)}`;
    let i = lookup.get(key);
    if (i === undefined) {
      i = verts.length;
      verts.push(p);
      lookup.set(key, i);
    }
    return i;
  };

  const edge = (a, b) => {
    const ia = vertex(a);
    const ib = vertex(b);
    if (ia === ib) return;
    const key = ia < ib ? `${ia}_${ib}` : `${ib}_${ia}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push([ia, ib]);
  };

  const tri = (a, b, c) => {
    edge(a, b);
    edge(b, c);
    edge(c, a);
  };
  const quad = (a, b, c, d) => {
    tri(a, b, c);
    tri(a, c, d);
  };
  const ringPt = (radius, y, angle) => [
    Math.cos(angle) * radius,
    y,
    Math.sin(angle) * radius,
  ];

  const tablePts = [];
  const starPts = [];
  const upperGirdle = [];
  const lowerGirdle = [];
  const pavilionMid = [];
  const culetPts = [];

  for (let i = 0; i < 8; i++) {
    const aMain = (i / 8) * Math.PI * 2;
    const aMid = ((i + 0.5) / 8) * Math.PI * 2;
    tablePts.push(ringPt(tableR, crownH + girdleHalf, aMain));
    starPts.push(ringPt(starR, starH + girdleHalf, aMid));
    pavilionMid.push(ringPt(lowerGirdleR, -lowerGirdleD - girdleHalf, aMid));
    culetPts.push(ringPt(culetR, -pavilionD - girdleHalf, aMain));
  }

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const scallop = i % 2 === 0 ? 0.006 : -0.006;
    upperGirdle.push(ringPt(R, girdleHalf + scallop, a));
    lowerGirdle.push(ringPt(R, -girdleHalf + scallop, a));
  }

  const tableCenter = [0, crownH + girdleHalf, 0];
  const culetCenter = [0, -pavilionD - girdleHalf, 0];

  for (let i = 0; i < 8; i++) {
    const next = (i + 1) % 8;
    const g0 = i * 2;
    const g1 = (i * 2 + 1) % 16;
    const g2 = (i * 2 + 2) % 16;
    const prevStar = starPts[(i + 7) % 8];
    const prevPav = pavilionMid[(i + 7) % 8];

    tri(tableCenter, tablePts[i], tablePts[next]);
    tri(tablePts[i], starPts[i], tablePts[next]);
    quad(tablePts[i], starPts[i], upperGirdle[g0], prevStar);
    tri(starPts[i], upperGirdle[g1], upperGirdle[g0]);
    tri(starPts[i], upperGirdle[g2], upperGirdle[g1]);
    quad(upperGirdle[g0], upperGirdle[g1], lowerGirdle[g1], lowerGirdle[g0]);
    quad(upperGirdle[g1], upperGirdle[g2], lowerGirdle[g2], lowerGirdle[g1]);
    tri(lowerGirdle[g0], lowerGirdle[g1], pavilionMid[i]);
    tri(lowerGirdle[g1], lowerGirdle[g2], pavilionMid[i]);
    quad(lowerGirdle[g0], pavilionMid[i], culetPts[i], prevPav);
    tri(culetCenter, culetPts[next], culetPts[i]);
  }

  return { vertices: verts, edges };
}

export const DIAMOND_WIREFRAME = createRoundBrilliantWireframe();
