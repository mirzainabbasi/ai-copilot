const aiService = require('./aiService');
const pythonClient = require('./pythonClient');
const CADModel = require('../models/CADModel');
const fs = require('fs');
const path = require('path');

class CADService {
  inferPartType(input = {}) {
    const text = [
      input.prompt,
      input.partType,
      JSON.stringify(input.engineeringParams || {}),
    ].join(' ').toLowerCase();

    if (text.includes('shaft') || text.includes('cylinder')) return 'shaft';
    if (text.includes('bracket')) return 'bracket';
    if (text.includes('rim') || text.includes('wheel')) return 'rim';
    if (
      text.includes('assembly') ||
      text.includes('exoskeleton') ||
      text.includes('robot') ||
      text.includes('actuator') ||
      text.includes('piston') ||
      text.includes('servo') ||
      text.includes('mechanism') ||
      text.includes('multi-layer') ||
      text.includes('complex')
    ) return 'assembly';
    if (text.includes('hole pattern') || text.includes('bolt pattern') || text.includes('flange')) return 'hole_pattern';
    if (text.includes('plate') || text.includes('mounting')) return 'plate';
    return input.partType && input.partType !== 'custom' ? input.partType : 'custom';
  }

  buildFallbackParams(sessionData = {}) {
    const engineeringParams = sessionData.engineeringParams || {};
    const prompt = sessionData.prompt || '';
    const partType = this.inferPartType(sessionData);
    const dimensions = { ...(engineeringParams.dimensions || {}) };

    const holeMatch = prompt.match(/(\d+)\s*(?:x\s*)?(?:holes?|bolt holes?)/i);
    if (holeMatch && !dimensions.holeCount) {
      dimensions.holeCount = Number(holeMatch[1]);
    }

    return {
      ...engineeringParams,
      partType,
      dimensions,
      designIntent: prompt,
    };
  }

  sanitizeNumericValue(val) {
    if (typeof val === 'number' && !isNaN(val)) return val;
    if (typeof val === 'string') {
      const m = val.match(/^-?[\d.]+/);
      return m ? parseFloat(m[0]) : 0;
    }
    return 0;
  }

  sanitizeParams(params) {
    const numericKeys = ['length', 'width', 'height', 'thickness', 'diameter', 'innerDiameter', 'holeDiameter', 'holeCount', 'filletRadius', 'chamferSize'];
    const d = params.dimensions || {};
    for (const key of numericKeys) {
      if (d[key] !== undefined) d[key] = this.sanitizeNumericValue(d[key]);
    }
    return params;
  }

  async generateFromAI(sessionData, user) {
    const { engineeringParams, partType } = sessionData;
    const aiParams = await aiService.generateCADParameters(engineeringParams || {}, sessionData.prompt || '');
    const fallbackParams = this.buildFallbackParams(sessionData);
    if (!aiParams) {
      engineeringParams.partType = this.inferPartType(sessionData);
    }

    const combinedParams = {
      ...fallbackParams,
      ...aiParams,
      dimensions: {
        ...(fallbackParams.dimensions || {}),
        ...(aiParams?.dimensions || {}),
      },
      partType: this.inferPartType({
        ...sessionData,
        partType: partType || aiParams?.partType || fallbackParams.partType,
        engineeringParams: aiParams || fallbackParams,
      }),
    };

    this.sanitizeParams(combinedParams);
    const geometry = this.computeGeometry(combinedParams);
    const script = this.generatePartScript(combinedParams, combinedParams.partType);

    const validPartTypes = ['bracket', 'plate', 'shaft', 'hole_pattern', 'rim', 'custom', 'assembly'];
    const validFeatureTypes = ['hole', 'pocket', 'slot', 'fillet', 'chamfer', 'thread', 'pattern'];
    const safePartType = validPartTypes.includes(combinedParams.partType) ? combinedParams.partType : 'custom';
    combinedParams.partType = safePartType;
    if (combinedParams.features) {
      combinedParams.features = combinedParams.features.filter(f => f && validFeatureTypes.includes(f.type));
    }

    const cadModel = new CADModel({
      user: user._id,
      project: sessionData.projectId || null,
      name: `${safePartType}_${Date.now()}`,
      partType: safePartType,
      parameters: combinedParams,
      geometryData: geometry,
      scripts: {
        pythonScript: script,
        stepFile: '',
        stlFile: '',
      },
      validationStatus: 'pending',
    });

    const validateAndSave = async (model, label) => {
      const err = model.validateSync();
      if (err) {
        console.error(`Validation error on ${label}:`, JSON.stringify(err.errors));
        throw err;
      }
      await model.save();
    };

    try {
      const pythonResult = await pythonClient.generateCAD(combinedParams, script, cadModel._id.toString());
      if (pythonResult && pythonResult.status === 'generated' && pythonResult.cadqueryAvailable !== false && pythonResult.stlPath) {
        cadModel.geometryData = pythonResult.geometry || geometry;
        cadModel.scripts.pythonScript = pythonResult.script || script;
        cadModel.scripts.stepFile = pythonResult.stepPath || '';
        cadModel.scripts.stlFile = pythonResult.stlPath || '';
        await validateAndSave(cadModel, 'cadModel (Python path)');
        return cadModel;
      }
      const generationError = new Error('CAD generator did not produce a real STL/STEP file. Check that CadQuery is installed in the Python microservice.');
      generationError.statusCode = 503;
      throw generationError;
    } catch (error) {
      if (error.name === 'ValidationError') {
        console.error('cadService ValidationError details:', JSON.stringify(error.errors));
        throw error;
      }
      console.warn('Python CAD generation failed, using local STL fallback:', error.message);
      const localResult = this.generateLocalStl(combinedParams, cadModel._id.toString());
      cadModel.geometryData = localResult.geometry || geometry;
      cadModel.scripts.stlFile = localResult.stlPath;
      await validateAndSave(cadModel, 'cadModel (fallback path)');
      return cadModel;
    }
  }

  generateLocalStl(params, modelId) {
    const outputDir = path.resolve(__dirname, '../../uploads/cad-outputs');
    fs.mkdirSync(outputDir, { recursive: true });
    const stlPath = path.resolve(outputDir, `${modelId}.stl`);
    const triangles = this.buildLocalMesh(params);
    fs.writeFileSync(stlPath, this.toAsciiStl(params.partType || 'model', triangles));
    return {
      stlPath,
      geometry: {
        ...this.computeGeometry(params),
        faces: triangles.length,
        vertices: triangles.length * 3,
      },
    };
  }

  buildLocalMesh(params) {
    if (params.partType === 'shaft') return this.buildShaftMesh(params.dimensions || {});
    if (params.partType === 'bracket') return this.buildBracketMesh(params.dimensions || {});
    if (params.partType === 'rim') return this.buildRimMesh(params.dimensions || {});
    if (params.partType === 'assembly' || params.partType === 'custom') return this.buildAssemblyMesh(params);
    return this.buildPlateMesh(params.dimensions || {});
  }

  addBox(triangles, center, size) {
    const [cx, cy, cz] = center;
    const [sx, sy, sz] = size.map(v => v / 2);
    const p = {
      lbf: [cx - sx, cy - sy, cz - sz],
      rbf: [cx + sx, cy - sy, cz - sz],
      rtf: [cx + sx, cy + sy, cz - sz],
      ltf: [cx - sx, cy + sy, cz - sz],
      lbb: [cx - sx, cy - sy, cz + sz],
      rbb: [cx + sx, cy - sy, cz + sz],
      rtb: [cx + sx, cy + sy, cz + sz],
      ltb: [cx - sx, cy + sy, cz + sz],
    };
    const quad = (a, b, c, d) => triangles.push([a, b, c], [a, c, d]);
    quad(p.lbf, p.rbf, p.rtf, p.ltf);
    quad(p.lbb, p.ltb, p.rtb, p.rbb);
    quad(p.lbf, p.lbb, p.rbb, p.rbf);
    quad(p.rbf, p.rbb, p.rtb, p.rtf);
    quad(p.rtf, p.rtb, p.ltb, p.ltf);
    quad(p.ltf, p.ltb, p.lbb, p.lbf);
  }

  addChamferedBox(triangles, center, size, chamfer) {
    const [cx, cy, cz] = center;
    const [sx, sy, sz] = size.map(v => v / 2);
    const ch = Math.min(chamfer, sx, sy, sz) * 0.5;
    const inner = (v, d) => [v[0] + d * Math.sign(v[0] - cx), v[1] + d * Math.sign(v[1] - cy), v[2] + d * Math.sign(v[2] - cz)];
    const p = {
      lbf: [cx - sx, cy - sy, cz - sz], rbf: [cx + sx, cy - sy, cz - sz],
      rtf: [cx + sx, cy + sy, cz - sz], ltf: [cx - sx, cy + sy, cz - sz],
      lbb: [cx - sx, cy - sy, cz + sz], rbb: [cx + sx, cy - sy, cz + sz],
      rtb: [cx + sx, cy + sy, cz + sz], ltb: [cx - sx, cy + sy, cz + sz],
    };
    const key = p9 => inner(p9, ch);
    const q = (a, b, c, d) => triangles.push([a, b, c], [a, c, d]);
    const e1 = [p.lbf, p.rbf, p.rtf, p.ltf];
    const e2 = [p.lbb, p.ltb, p.rtb, p.rbb];
    for (let i = 0; i < 4; i++) {
      const a = e1[i], b = e1[(i + 1) % 4], c = e2[(i + 1) % 4], d = e2[i];
      const ai = key(a), bi = key(b), ci = key(c), di = key(d);
      q(ai, bi, ci, di);
      q(a, ai, di, d);
      q(ai, a, b, bi);
      q(di, ci, c, d);
      q(bi, b, c, ci);
    }
    q(key(p.lbf), key(p.rbf), key(p.rbb), key(p.lbb));
    q(key(p.ltf), key(p.ltb), key(p.rtb), key(p.rtf));
  }

  addRib(triangles, base, top, thickness, width) {
    const hw = width / 2;
    const ht = thickness / 2;
    const dx = top[0] - base[0], dz = top[2] - base[2];
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len, nz = dx / len;
    const bl = [base[0] + nx * ht, base[1], base[2] + nz * ht];
    const br = [base[0] - nx * ht, base[1], base[2] - nz * ht];
    const tl = [top[0] + nx * ht, top[1], top[2] + nz * ht];
    const tr = [top[0] - nx * ht, top[1], top[2] - nz * ht];
    const of = hw;
    const quad = (a, b, c, d) => triangles.push([a, b, c], [a, c, d]);
    quad([bl[0], bl[1] - of, bl[2]], [br[0], br[1] - of, br[2]], [tr[0], tr[1] - of, tr[2]], [tl[0], tl[1] - of, tl[2]]);
    quad([bl[0], bl[1] + of, bl[2]], [tl[0], tl[1] + of, tl[2]], [tr[0], tr[1] + of, tr[2]], [br[0], br[1] + of, br[2]]);
    quad(bl, br, [br[0], br[1] - of, br[2]], [bl[0], bl[1] - of, bl[2]]);
    quad(tl, [tl[0], tl[1] - of, tl[2]], [tr[0], tr[1] - of, tr[2]], tr);
    quad([bl[0], bl[1] + of, bl[2]], [br[0], br[1] + of, br[2]], br, bl);
    quad([tl[0], tl[1] + of, tl[2]], tl, tr, [tr[0], tr[1] + of, tr[2]]);
  }

  addChamferedCylinderHole(triangles, center, axis, radius, height, chamfer) {
    const ch = Math.min(chamfer || 1, radius * 0.15);
    const segs = 32;
    const topY = center[1] + height / 2;
    const botY = center[1] - height / 2;
    const innerR = radius - ch;
    for (let i = 0; i < segs; i++) {
      const a0 = (Math.PI * 2 * i) / segs;
      const a1 = (Math.PI * 2 * (i + 1)) / segs;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const pOutBot0 = [center[0] + c0 * radius, botY, center[2] + s0 * radius];
      const pOutBot1 = [center[0] + c1 * radius, botY, center[2] + s1 * radius];
      const pOutTop0 = [center[0] + c0 * radius, topY, center[2] + s0 * radius];
      const pOutTop1 = [center[0] + c1 * radius, topY, center[2] + s1 * radius];
      const pInBot0 = [center[0] + c0 * innerR, botY, center[2] + s0 * innerR];
      const pInBot1 = [center[0] + c1 * innerR, botY, center[2] + s1 * innerR];
      const pInTop0 = [center[0] + c0 * innerR, topY, center[2] + s0 * innerR];
      const pInTop1 = [center[0] + c1 * innerR, topY, center[2] + s1 * innerR];
      triangles.push([pOutBot0, pOutBot1, pOutTop1], [pOutBot0, pOutTop1, pOutTop0]);
      triangles.push([pOutBot0, pInBot0, pInBot1], [pOutBot0, pInBot1, pOutBot1]);
      triangles.push([pOutTop0, pOutTop1, pInTop1], [pOutTop0, pInTop1, pInTop0]);
      triangles.push([pInBot0, pInTop0, pInTop1], [pInBot0, pInTop1, pInBot1]);
    }
  }

  addCylinder(triangles, start, end, radius, segments = 24) {
    const axis = [end[0] - start[0], end[1] - start[1], end[2] - start[2]];
    const length = Math.hypot(axis[0], axis[1], axis[2]) || 1;
    const w = axis.map(v => v / length);
    const helper = Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
    const uRaw = [
      helper[1] * w[2] - helper[2] * w[1],
      helper[2] * w[0] - helper[0] * w[2],
      helper[0] * w[1] - helper[1] * w[0],
    ];
    const uLen = Math.hypot(uRaw[0], uRaw[1], uRaw[2]) || 1;
    const u = uRaw.map(v => v / uLen);
    const v = [
      w[1] * u[2] - w[2] * u[1],
      w[2] * u[0] - w[0] * u[2],
      w[0] * u[1] - w[1] * u[0],
    ];
    const ringPoint = (center, angle) => [
      center[0] + radius * (Math.cos(angle) * u[0] + Math.sin(angle) * v[0]),
      center[1] + radius * (Math.cos(angle) * u[1] + Math.sin(angle) * v[1]),
      center[2] + radius * (Math.cos(angle) * u[2] + Math.sin(angle) * v[2]),
    ];

    for (let i = 0; i < segments; i++) {
      const a0 = (Math.PI * 2 * i) / segments;
      const a1 = (Math.PI * 2 * (i + 1)) / segments;
      const s0 = ringPoint(start, a0);
      const s1 = ringPoint(start, a1);
      const e0 = ringPoint(end, a0);
      const e1 = ringPoint(end, a1);
      triangles.push([s0, s1, e1], [s0, e1, e0], [start, s0, s1], [end, e1, e0]);
    }
  }

  addPerforatedPlateXZ(triangles, options) {
    const {
      center = [0, 0, 0],
      width = 300,
      height = 600,
      thickness = 20,
      holes = [],
      step = 10,
    } = options;

    const [cx, cy, cz] = center;
    const xMin = cx - width / 2;
    const zMin = cz - height / 2;
    const frontY = cy + thickness / 2;
    const backY = cy - thickness / 2;
    const xSteps = Math.max(8, Math.ceil(width / step));
    const zSteps = Math.max(12, Math.ceil(height / step));
    const insideHole = (x, z, offset = 0) => holes.some(hole => {
      const dx = x - hole.x;
      const dz = z - hole.z;
      const r = Math.max(0, hole.r + offset);
      return dx * dx + dz * dz <= r * r;
    });
    const quad = (a, b, c, d) => triangles.push([a, b, c], [a, c, d]);

    for (let ix = 0; ix < xSteps; ix++) {
      const x0 = xMin + (width * ix) / xSteps;
      const x1 = xMin + (width * (ix + 1)) / xSteps;
      for (let iz = 0; iz < zSteps; iz++) {
        const z0 = zMin + (height * iz) / zSteps;
        const z1 = zMin + (height * (iz + 1)) / zSteps;
        const mx = (x0 + x1) / 2;
        const mz = (z0 + z1) / 2;
        if (insideHole(mx, mz, step * 0.12)) continue;
        quad([x0, frontY, z0], [x1, frontY, z0], [x1, frontY, z1], [x0, frontY, z1]);
        quad([x1, backY, z0], [x0, backY, z0], [x0, backY, z1], [x1, backY, z1]);
      }
    }

    quad([xMin, backY, zMin], [xMin + width, backY, zMin], [xMin + width, frontY, zMin], [xMin, frontY, zMin]);
    quad([xMin + width, backY, zMin], [xMin + width, backY, zMin + height], [xMin + width, frontY, zMin + height], [xMin + width, frontY, zMin]);
    quad([xMin + width, backY, zMin + height], [xMin, backY, zMin + height], [xMin, frontY, zMin + height], [xMin + width, frontY, zMin + height]);
    quad([xMin, backY, zMin + height], [xMin, backY, zMin], [xMin, frontY, zMin], [xMin, frontY, zMin + height]);

    for (const hole of holes) {
      const segments = hole.segments || 40;
      for (let i = 0; i < segments; i++) {
        const a0 = (Math.PI * 2 * i) / segments;
        const a1 = (Math.PI * 2 * (i + 1)) / segments;
        const p0f = [hole.x + Math.cos(a0) * hole.r, frontY, hole.z + Math.sin(a0) * hole.r];
        const p1f = [hole.x + Math.cos(a1) * hole.r, frontY, hole.z + Math.sin(a1) * hole.r];
        const p0b = [p0f[0], backY, p0f[2]];
        const p1b = [p1f[0], backY, p1f[2]];
        triangles.push([p0b, p1b, p1f], [p0b, p1f, p0f]);
      }
    }
  }

  addTriangularPrismX(triangles, centerX, thicknessX, yzPoints) {
    const x0 = centerX - thicknessX / 2;
    const x1 = centerX + thicknessX / 2;
    const a = [x0, yzPoints[0][0], yzPoints[0][1]];
    const b = [x0, yzPoints[1][0], yzPoints[1][1]];
    const c = [x0, yzPoints[2][0], yzPoints[2][1]];
    const d = [x1, yzPoints[0][0], yzPoints[0][1]];
    const e = [x1, yzPoints[1][0], yzPoints[1][1]];
    const f = [x1, yzPoints[2][0], yzPoints[2][1]];
    const quad = (p0, p1, p2, p3) => triangles.push([p0, p1, p2], [p0, p2, p3]);
    triangles.push([a, c, b], [d, e, f]);
    quad(a, b, e, d);
    quad(b, c, f, e);
    quad(c, a, d, f);
  }

  buildBracketMesh(d) {
    const triangles = [];

    const H = d.height || 120;
    const W = d.width || 100;
    const L = d.length || 80;
    const T = Math.max(8, d.thickness || 14);
    const boltD = d.holeDiameter || 10;
    const boltR = boltD / 2;
    const cbD = boltD * 1.8;
    const cbR = cbD / 2;
    const cbDepth = T * 0.45;

    const margin = T * 0.5;
    const holeEdge = T * 1.8;
    const gussetThick = T * 0.75;
    const gussetBaseY = -L / 2;
    const gussetTopY = L / 2;
    const gussetZ = T * 0.2;

    const baseW = W;
    const baseL = L;
    const flangeH = H;
    const flangeT = T * 0.85;
    const flangeW = W * 0.92;

    this.addChamferedBox(triangles, [0, -baseL / 2, 0], [baseW, baseL, T], T * 0.08);

    const flangeZ = T / 2 + flangeT / 2;
    this.addChamferedBox(triangles, [0, 0, flangeZ], [flangeW, flangeH, flangeT], T * 0.06);

    const gussetCount = 2;
    const gussetSpacing = flangeW * 0.4;
    for (let side = -1; side <= 1; side += 2) {
      const gx = side * gussetSpacing;
      const gussetH = flangeH * 0.55;
      const gussetL = baseL * 0.65;
      const pts = [
        [gx - gussetThick / 2, -baseL / 2, T / 2 + 0.5],
        [gx + gussetThick / 2, -baseL / 2, T / 2 + 0.5],
        [gx + gussetThick / 2, -baseL / 2 + gussetL, T / 2 + 0.5],
        [gx - gussetThick / 2, -baseL / 2 + gussetL, T / 2 + 0.5],
        [gx - gussetThick / 2, -baseL / 2, T / 2 + gussetH],
        [gx + gussetThick / 2, -baseL / 2, T / 2 + gussetH],
        [gx + gussetThick / 2, -baseL / 2 + gussetL, T / 2 + gussetH * 0.15],
        [gx - gussetThick / 2, -baseL / 2 + gussetL, T / 2 + gussetH * 0.15],
      ];
      const quad = (a, b, c, d) => triangles.push([a, b, c], [a, c, d]);
      quad(pts[0], pts[1], pts[2], pts[3]);
      quad(pts[4], pts[7], pts[6], pts[5]);
      quad(pts[0], pts[3], pts[7], pts[4]);
      quad(pts[1], pts[4], pts[5], pts[1]);
      quad(pts[3], pts[2], pts[6], pts[7]);
      quad(pts[5], pts[6], pts[2], pts[1]);
    }

    const ribCount = 3;
    const ribSpacing = flangeW / (ribCount + 1);
    for (let i = 0; i < ribCount; i++) {
      const rx = -flangeW / 2 + ribSpacing * (i + 1);
      const ribH = flangeH * 0.75;
      const ribBase = [rx, flangeH / 2 - ribH, flangeZ + flangeT / 2];
      const ribTop = [rx, flangeH / 2, flangeZ + flangeT / 2];
      this.addRib(triangles, ribBase, ribTop, T * 0.3, T * 0.6);
    }

    const holePatterns = [
      { x: 0, y: -baseL / 2 + holeEdge, z: 0 },
      { x: baseW / 2 - holeEdge, y: -baseL / 2 + holeEdge, z: 0 },
      { x: -baseW / 2 + holeEdge, y: -baseL / 2 + holeEdge, z: 0 },
      { x: baseW / 2 - holeEdge, y: -baseL / 2 + baseL - holeEdge, z: 0 },
      { x: -baseW / 2 + holeEdge, y: -baseL / 2 + baseL - holeEdge, z: 0 },
    ];
    for (const h of holePatterns) {
      this.addChamferedCylinderHole(triangles, [h.x, h.y, 0], [0, 0, 1], boltR, T * 1.2, T * 0.06);
      this.addChamferedCylinderHole(triangles, [h.x, h.y, -T * 0.05], [0, 0, 1], cbR, cbDepth, T * 0.08);
    }

    const flangeHoles = [
      { x: flangeW / 2 - holeEdge, z: flangeH / 2 - holeEdge },
      { x: -flangeW / 2 + holeEdge, z: flangeH / 2 - holeEdge },
      { x: flangeW / 2 - holeEdge, z: -flangeH / 2 + holeEdge },
      { x: -flangeW / 2 + holeEdge, z: -flangeH / 2 + holeEdge },
    ];
    for (const h of flangeHoles) {
      this.addChamferedCylinderHole(triangles, [h.x, h.z, flangeZ], [0, 0, 1], boltR, flangeT * 1.2, T * 0.06);
    }

    return triangles;
  }

  buildRimMesh(d = {}) {
    const t = [];
    const OD = d.diameter || d.length || 508;
    const W = d.width || d.thickness || 266;
    const OR = OD / 2;
    const spokeN = Math.max(4, Math.min(6, Math.round((d.spokes || d.holeCount || 5))));
    const hubOR = OR * 0.35;
    const hubT = W * 0.35;
    const spokeT = W * 0.14;
    const barrelT = Math.max(6, W * 0.04);
    const innerR = OR - barrelT;
    const pcdR = OR * 0.52;
    const boreR = OR * 0.08;

    const yF = -W / 2;
    const yB = W / 2;
    const yHubF = -hubT / 2;
    const yHubB = hubT / 2;
    const ySpokeF = -spokeT / 2;
    const ySpokeB = spokeT / 2;

    this.addCylinder(t, [0, yF, 0], [0, yB, 0], OR, 56);
    this.addCylinder(t, [0, yF, 0], [0, yB, 0], innerR, 56);

    this.addCylinder(t, [0, yF, 0], [0, yF + W * 0.04, 0], OR + 5, 56);
    this.addCylinder(t, [0, yB, 0], [0, yB - W * 0.04, 0], OR + 5, 56);

    this.addCylinder(t, [0, yHubF, 0], [0, yHubB, 0], hubOR, 40);
    this.addCylinder(t, [0, yHubF, 0], [0, yHubB, 0], boreR, 32);

    for (let i = 0; i < spokeN; i++) {
      const a = (Math.PI * 2 * i) / spokeN;
      const aHalf = Math.PI / spokeN * 0.5;
      const aL = a - aHalf, aR = a + aHalf;
      const innerR = hubOR + 3;
      const outerR = OR - barrelT - 3;
      const wI = outerR * 0.12;
      const wo = outerR * 0.09;
      const dI = hubT * 0.6;
      const dO = spokeT * 0.5;

      const pts = [
        [Math.cos(aL) * (innerR - wI / 2), -dI / 2, Math.sin(aL) * (innerR - wI / 2)],
        [Math.cos(aR) * (innerR + wI / 2), -dI / 2, Math.sin(aR) * (innerR + wI / 2)],
        [Math.cos(aR) * (outerR + wo / 2), -dO / 2, Math.sin(aR) * (outerR + wo / 2)],
        [Math.cos(aL) * (outerR - wo / 2), -dO / 2, Math.sin(aL) * (outerR - wo / 2)],
        [Math.cos(aL) * (innerR - wI / 2), dI / 2, Math.sin(aL) * (innerR - wI / 2)],
        [Math.cos(aR) * (innerR + wI / 2), dI / 2, Math.sin(aR) * (innerR + wI / 2)],
        [Math.cos(aR) * (outerR + wo / 2), dO / 2, Math.sin(aR) * (outerR + wo / 2)],
        [Math.cos(aL) * (outerR - wo / 2), dO / 2, Math.sin(aL) * (outerR - wo / 2)],
      ];
      this.addBox(t, [(pts[0][0] + pts[2][0]) / 2, 0, (pts[0][2] + pts[2][2]) / 2],
        [Math.hypot(pts[2][0] - pts[0][0], pts[2][2] - pts[0][2]), spokeT, (dO + dI) / 2]);
    }

    for (let i = 0; i < spokeN; i++) {
      const a = (Math.PI * 2 * i) / spokeN;
      const bx = Math.cos(a) * pcdR;
      const bz = Math.sin(a) * pcdR;
      this.addCylinder(t, [bx, yHubB, bz], [bx, yB + 2, bz], 6, 20);
    }

    return t;
  }

  buildAssemblyMesh(params = {}) {
    const d = params.dimensions || {};
    const options = params.generationOptions || {};
    const intent = `${params.designIntent || ''} ${JSON.stringify(params.features || [])}`.toLowerCase();
    const triangles = [];
    const scale = Math.max(1, (d.length || 180) / 180);
    const highDetail = options.detailLevel === 'high' || options.stylePreset === 'cadxstudio';
    const parametricStyle = options.stylePreset === 'adamcad';
    const shoulder = intent.includes('shoulder');
    const exoskeleton = intent.includes('exoskeleton');
    const hydraulic = intent.includes('hydraulic') || intent.includes('piston') || intent.includes('shock');
    const servo = intent.includes('servo') || intent.includes('gear') || intent.includes('rotating');
    const vents = intent.includes('vent') || intent.includes('cooling');
    const armor = intent.includes('armor') || intent.includes('shell') || intent.includes('panel');

    this.addBox(triangles, [0, 0, 0], [150 * scale, 28 * scale, 14 * scale]);
    this.addBox(triangles, [-35 * scale, 0, 24 * scale], [85 * scale, 22 * scale, 12 * scale]);
    this.addBox(triangles, [42 * scale, 0, -24 * scale], [90 * scale, 20 * scale, 12 * scale]);
    this.addBox(triangles, [-82 * scale, 0, 0], [18 * scale, 58 * scale, 42 * scale]);
    this.addBox(triangles, [88 * scale, 0, 0], [20 * scale, 64 * scale, 46 * scale]);

    if (hydraulic || exoskeleton) {
      this.addCylinder(triangles, [-90 * scale, -36 * scale, 0], [-18 * scale, -22 * scale, 22 * scale], 5 * scale);
      this.addCylinder(triangles, [-90 * scale, 36 * scale, 0], [-18 * scale, 22 * scale, 22 * scale], 5 * scale);
      this.addCylinder(triangles, [18 * scale, -22 * scale, -22 * scale], [94 * scale, -38 * scale, 0], 5 * scale);
      this.addCylinder(triangles, [18 * scale, 22 * scale, -22 * scale], [94 * scale, 38 * scale, 0], 5 * scale);
    }

    this.addCylinder(triangles, [-78 * scale, 0, 0], [88 * scale, 0, 0], 7 * scale);
    this.addCylinder(triangles, [0, 0, -34 * scale], [0, 0, 36 * scale], 10 * scale);

    if (shoulder) {
      this.addCylinder(triangles, [-96 * scale, 0, 0], [-96 * scale, 0, 72 * scale], 26 * scale, 36);
      this.addBox(triangles, [-112 * scale, 0, 32 * scale], [20 * scale, 82 * scale, 22 * scale]);
    }

    for (const x of [-55, -20, 20, 58]) {
      this.addBox(triangles, [x * scale, 0, 9 * scale], [10 * scale, 42 * scale, 8 * scale]);
    }

    if (servo) {
      for (const x of [-70, 78]) {
        this.addCylinder(triangles, [x * scale, -38 * scale, 0], [x * scale, 38 * scale, 0], 13 * scale, 32);
      }
    }

    if (armor) {
      this.addBox(triangles, [-20 * scale, 0, 45 * scale], [118 * scale, 72 * scale, 9 * scale]);
      this.addBox(triangles, [42 * scale, 0, -45 * scale], [100 * scale, 66 * scale, 9 * scale]);
    }

    if (vents) {
      for (const y of [-24, -12, 12, 24]) {
        this.addBox(triangles, [12 * scale, y * scale, 52 * scale], [70 * scale, 4 * scale, 10 * scale]);
      }
    }

    if (parametricStyle) {
      for (const x of [-62, -31, 0, 31, 62]) {
        this.addCylinder(triangles, [x * scale, -26 * scale, 18 * scale], [x * scale, 26 * scale, 18 * scale], 3 * scale, 24);
      }
    }

    if (highDetail) {
      for (const x of [-72, -48, -24, 24, 48, 72]) {
        this.addBox(triangles, [x * scale, -38 * scale, -8 * scale], [12 * scale, 7 * scale, 18 * scale]);
        this.addBox(triangles, [x * scale, 38 * scale, -8 * scale], [12 * scale, 7 * scale, 18 * scale]);
      }
      this.addCylinder(triangles, [-42 * scale, 0, 58 * scale], [42 * scale, 0, 58 * scale], 4 * scale, 32);
    }

    return triangles;
  }

  buildPlateMesh(d) {
    const length = d.length || 200;
    const width = d.width || 100;
    const thickness = d.thickness || 15;
    const holeDiameter = d.holeDiameter || 10;
    const holeCount = Math.max(0, Math.min(24, Math.round(d.holeCount || 0)));
    const holes = this.getPlateHoleCenters(length, width, holeCount);
    const zTop = thickness / 2;
    const zBottom = -thickness / 2;
    const xMin = -length / 2;
    const xMax = length / 2;
    const yMin = -width / 2;
    const yMax = width / 2;
    const step = Math.max(2, Math.min(length, width) / 44);
    const triangles = [];

    const insideHole = (x, y, radiusOffset = 0) => holes.some(([hx, hy]) => {
      const radius = Math.max(0, holeDiameter / 2 + radiusOffset);
      return ((x - hx) ** 2 + (y - hy) ** 2) < radius ** 2;
    });

    const addBoxSide = (a, b, c, d2) => {
      triangles.push([a, b, c], [a, c, d2]);
    };

    const xSteps = Math.ceil(length / step);
    const ySteps = Math.ceil(width / step);
    for (let ix = 0; ix < xSteps; ix++) {
      const x0 = xMin + (length * ix) / xSteps;
      const x1 = xMin + (length * (ix + 1)) / xSteps;
      for (let iy = 0; iy < ySteps; iy++) {
        const y0 = yMin + (width * iy) / ySteps;
        const y1 = yMin + (width * (iy + 1)) / ySteps;
        const cx = (x0 + x1) / 2;
        const cy = (y0 + y1) / 2;
        if (insideHole(cx, cy, step * 0.15)) continue;

        triangles.push(
          [[x0, y0, zTop], [x1, y0, zTop], [x1, y1, zTop]],
          [[x0, y0, zTop], [x1, y1, zTop], [x0, y1, zTop]],
          [[x0, y0, zBottom], [x1, y1, zBottom], [x1, y0, zBottom]],
          [[x0, y0, zBottom], [x0, y1, zBottom], [x1, y1, zBottom]],
        );
      }
    }

    addBoxSide([xMin, yMin, zBottom], [xMax, yMin, zBottom], [xMax, yMin, zTop], [xMin, yMin, zTop]);
    addBoxSide([xMax, yMin, zBottom], [xMax, yMax, zBottom], [xMax, yMax, zTop], [xMax, yMin, zTop]);
    addBoxSide([xMax, yMax, zBottom], [xMin, yMax, zBottom], [xMin, yMax, zTop], [xMax, yMax, zTop]);
    addBoxSide([xMin, yMax, zBottom], [xMin, yMin, zBottom], [xMin, yMin, zTop], [xMin, yMax, zTop]);

    for (const [hx, hy] of holes) {
      const segments = 32;
      const r = holeDiameter / 2;
      for (let i = 0; i < segments; i++) {
        const a0 = (Math.PI * 2 * i) / segments;
        const a1 = (Math.PI * 2 * (i + 1)) / segments;
        const p0b = [hx + Math.cos(a0) * r, hy + Math.sin(a0) * r, zBottom];
        const p1b = [hx + Math.cos(a1) * r, hy + Math.sin(a1) * r, zBottom];
        const p0t = [p0b[0], p0b[1], zTop];
        const p1t = [p1b[0], p1b[1], zTop];
        triangles.push([p0b, p0t, p1t], [p0b, p1t, p1b]);
      }
    }

    return triangles;
  }

  getPlateHoleCenters(length, width, holeCount) {
    if (!holeCount) return [];
    const cols = Math.max(1, Math.ceil(Math.sqrt(holeCount)));
    const rows = Math.max(1, Math.ceil(holeCount / cols));
    const holes = [];
    for (let i = 0; i < holeCount; i++) {
      const row = Math.floor(i / cols);
      const col = i % cols;
      holes.push([
        -length / 2 + (length / (cols + 1)) * (col + 1),
        -width / 2 + (width / (rows + 1)) * (row + 1),
      ]);
    }
    return holes;
  }

  buildShaftMesh(d) {
    const diameter = d.diameter || 30;
    const length = d.length || 200;
    const radius = diameter / 2;
    const z0 = -length / 2;
    const z1 = length / 2;
    const segments = 48;
    const triangles = [];

    for (let i = 0; i < segments; i++) {
      const a0 = (Math.PI * 2 * i) / segments;
      const a1 = (Math.PI * 2 * (i + 1)) / segments;
      const p0b = [Math.cos(a0) * radius, Math.sin(a0) * radius, z0];
      const p1b = [Math.cos(a1) * radius, Math.sin(a1) * radius, z0];
      const p0t = [p0b[0], p0b[1], z1];
      const p1t = [p1b[0], p1b[1], z1];
      triangles.push([p0b, p1b, p1t], [p0b, p1t, p0t]);
      triangles.push([[0, 0, z0], p1b, p0b], [[0, 0, z1], p0t, p1t]);
    }

    return triangles;
  }

  toAsciiStl(name, triangles) {
    const normal = (tri) => {
      const [a, b, c] = tri;
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ];
      const len = Math.hypot(n[0], n[1], n[2]) || 1;
      return n.map(value => value / len);
    };

    const lines = [`solid ${name.replace(/[^a-z0-9_-]/gi, '_')}`];
    for (const tri of triangles) {
      const n = normal(tri);
      lines.push(`  facet normal ${n[0]} ${n[1]} ${n[2]}`, '    outer loop');
      for (const p of tri) lines.push(`      vertex ${p[0]} ${p[1]} ${p[2]}`);
      lines.push('    endloop', '  endfacet');
    }
    lines.push(`endsolid ${name.replace(/[^a-z0-9_-]/gi, '_')}`);
    return lines.join('\n');
  }

  async callPythonGenerator(parameters, existingScript = '', partType = 'custom', modelId = '') {
    try {
      const paramsWithType = { ...parameters, partType };
      const result = await pythonClient.generateCAD(paramsWithType, existingScript, modelId);
      return {
        script: result.script || existingScript,
        geometry: result.geometry || null,
        stepPath: result.stepPath || '',
        stlPath: result.stlPath || '',
      };
    } catch (error) {
      console.warn('Python generator call failed:', error.message);
      return {
        script: existingScript,
        geometry: this.computeGeometry({ ...parameters, partType }),
      };
    }
  }

  generatePartScript(params, partType) {
    const d = params?.dimensions || {};
    switch (partType) {
      case 'bracket': return this.generateBracketScript(d);
      case 'plate': return this.generatePlateScript(d);
      case 'shaft': return this.generateShaftScript(d);
      case 'hole_pattern': return this.generateHolePatternScript(d);
      default: return this.generatePlateScript(d);
    }
  }

  computeGeometry(params) {
    const d = params?.dimensions || {};
    const partType = params?.partType || 'custom';

    const l = Math.abs(d.length || 100) || 100;
    const w = Math.abs(d.width || 60) || 60;
    const h = Math.abs(d.height || 10) || 10;
    const safeRound = v => (isFinite(v) ? Math.round(v * 100) / 100 : 0);

    if (partType === 'shaft') {
      const dia = Math.abs(d.diameter || 30) || 30;
      const len = Math.abs(d.length || 200) || 200;
      const r = dia / 2;
      const vol = Math.PI * r * r * len;
      const sa = 2 * Math.PI * r * len + 2 * Math.PI * r * r;
      return {
        vertices: 48, faces: 96, volume: safeRound(vol),
        surfaceArea: safeRound(sa),
        boundingBox: { minX: 0, minY: 0, minZ: 0, maxX: dia, maxY: dia, maxZ: len },
        centerOfMass: { x: safeRound(dia / 2), y: safeRound(dia / 2), z: safeRound(len / 2) },
      };
    }

    const vol = l * w * h;
    const sa = 2 * (l * w + l * h + w * h);
    return {
      vertices: 8, faces: 6,
      volume: safeRound(vol),
      surfaceArea: safeRound(sa),
      boundingBox: { minX: 0, minY: 0, minZ: 0, maxX: l, maxY: w, maxZ: h },
      centerOfMass: { x: safeRound(l / 2), y: safeRound(w / 2), z: safeRound(h / 2) },
    };
  }

  generateBracketScript(d) {
    const { length = 100, width = 60, height = 80, thickness = 10, holeDiameter = 8, holeCount = 4, filletRadius = 5 } = d;
    return `import cadquery as cq
L=${length};W=${width};H=${height};T=${thickness};D=${holeDiameter};N=${holeCount};R=${filletRadius}
base = cq.Workplane("XY").box(L,W,T)
flange = cq.Workplane("XZ").center(0,T/2).rect(T,H).extrude(W)
gusset = cq.Workplane("XY").center(-L/2+T,0).polyline([(0,0),(T*2,0),(0,H/2)]).close().extrude(W)
result = base.union(flange).union(gusset)
if R>0: result = result.edges("|Z").fillet(R)
for i in range(N):
    x = -L/2 + L/(N+1)*(i+1)
    result = result.faces("<Z").workplane().center(x,0).hole(D,T*2)`;
  }

  generatePlateScript(d) {
    const { length = 200, width = 100, thickness = 15, holeDiameter = 10, holeCount = 4 } = d;
    return `import cadquery as cq
import math
L=${length};W=${width};T=${thickness};D=${holeDiameter};N=${holeCount}
result = cq.Workplane("XY").box(L,W,T)
cols=max(1,int(math.sqrt(N)));rows=max(1,int(math.ceil(N/cols)))
count=0
for r in range(rows):
    for c in range(cols):
        if count>=N: break
        x=-L/2+L/(cols+1)*(c+1); y=-W/2+W/(rows+1)*(r+1)
        result=result.faces(">Z").workplane().center(x,y).hole(D,T)
        count+=1`;
  }

  generateShaftScript(d) {
    const { diameter = 30, length = 200, innerDiameter = 0 } = d;
    return `import cadquery as cq
D=${diameter};L=${length};ID=${innerDiameter}
result=cq.Workplane("XY").circle(D/2).extrude(L)
if ID>0: result=result.cut(cq.Workplane("XY").circle(ID/2).extrude(L))
keyway=cq.Workplane("XY").transformed(offset=(D/2+1,0,L/8)).box(8,3,L/4)
result=result.cut(keyway).faces("<Z").chamfer(1).faces(">Z").chamfer(1)`;
  }

  generateHolePatternScript(d) {
    const { length = 150, width = 80, thickness = 12, holeDiameter = 6, holeCount = 6 } = d;
    return `import cadquery as cq
import math
L=${length};W=${width};T=${thickness};D=${holeDiameter};N=${holeCount}
result=cq.Workplane("XY").box(L,W,T)
cols=max(1,int(math.sqrt(N)));rows=max(1,int(math.ceil(N/cols)))
count=0
for r in range(rows):
    for c in range(cols):
        if count>=N: break
        x=-L/2+L/(cols+1)*(c+1); y=-W/2+W/(rows+1)*(r+1)
        result=result.faces(">Z").workplane().center(x,y).hole(D,T)
        count+=1`;
  }
}

module.exports = new CADService();
