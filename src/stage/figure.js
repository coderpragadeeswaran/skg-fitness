/* fig.js : the moving human figure. No dependencies. Global: Fig
   Body shape data: MakeHuman (CC0) as packed in Anny 0.6.2 (Apache 2.0). Motions made by hand for this project.
   Units: metres, y up, floor at y = 0, the figure faces +z. Angles in degrees. Time t01: 0..1 is one loop. */
const host = {};
(function (root) {
  var Fig = { ready: false, motions: {}, names: [], canvas: null };
  var B = null;            // body + animation data
  var loading = null;
  var RAD = Math.PI / 180;

  // ---------------------------------------------------------------- load
  function parse(js, body, anim) {
    var o = js.offsets, n = js.n;
    function arr(T, k) { return new T(body, o[k][0], o[k][1]); }
    var p = arr(Int16Array, 'pos'), nq = arr(Int8Array, 'nor');
    var b = {
      n: n, tris: js.tris, J: js.bones.length, bones: js.bones, jointNames: js.joints, F: js.frames,
      tri: arr(Uint16Array, 'tri'), ji: arr(Uint8Array, 'ji'), jw: new Float32Array(n * 4),
      rest: new Float32Array(n * 3), nor: new Float32Array(n * 3), field: new Float32Array(n),
      dotTri: arr(Uint16Array, 'dotTri'), dotB: null
    };
    var i, k;
    for (i = 0; i < n; i++) for (k = 0; k < 3; k++) {
      b.rest[i * 3 + k] = p[i * 3 + k] * js.pos.scale + js.pos.off[k];
      b.nor[i * 3 + k] = nq[i * 3 + k] / 127;
    }
    var w = arr(Uint8Array, 'jw'), f = arr(Uint16Array, 'field'), d = arr(Uint8Array, 'dotB');
    for (i = 0; i < n * 4; i++) b.jw[i] = w[i] / 255;
    for (i = 0; i < n; i++) b.field[i] = f[i] * js.fieldScale;
    b.nd = b.dotTri.length; b.dotB = new Float32Array(b.nd * 3);
    for (i = 0; i < b.nd; i++) { var u = d[i * 2] / 255, v = d[i * 2 + 1] / 255; b.dotB[i * 3] = 1 - u - v; b.dotB[i * 3 + 1] = u; b.dotB[i * 3 + 2] = v; }
    var all = new Int16Array(anim), nm = b.F * b.J * 12;
    b.M = all.subarray(0, nm); b.JT = all.subarray(nm); b.q = 1 / js.q; b.nj = js.joints.length;
    sides(b); refineMesh(b);
    b.mat = new Float32Array(b.J * 12);
    Fig.motions = js.motions; Fig.names = Object.keys(js.motions); Fig.jointNames = js.joints; Fig.count = { vertices: n, triangles: b.tris, bones: b.J, dots: b.nd };
    B = b; Fig.ready = true; Fig.data = b;
    return Fig;
  }
  function sides(g) {                // neighbours over each triangle side (the body is one closed surface)
    var map = new Map(), T = g.tri, adj = new Int32Array(g.tris * 3).fill(-1), i, k;
    for (i = 0; i < g.tris; i++) for (k = 0; k < 3; k++) {
      var x = T[i * 3 + k], y = T[i * 3 + (k + 1) % 3], key = x < y ? x * 65536 + y : y * 65536 + x, h = map.get(key);
      if (h === undefined) map.set(key, i * 3 + k); else { adj[i * 3 + k] = h; adj[h] = i * 3 + k; }
    }
    g.adj = adj;
  }
  function refineMesh(b) {           // each triangle becomes 4; the new points are bent outwards later, so big pictures get round outlines
    var T = b.tri, n = b.n, nt = b.tris, map = new Map(), a = [], c = [], t = new Uint16Array(nt * 12), i, k, m = [0, 0, 0];
    for (i = 0; i < nt; i++) {
      for (k = 0; k < 3; k++) { var x = T[i * 3 + k], y = T[i * 3 + (k + 1) % 3], key = x < y ? x * 65536 + y : y * 65536 + x, h = map.get(key); if (h === undefined) { h = n + a.length; map.set(key, h); a.push(x); c.push(y); } m[k] = h; }
      t.set([T[i * 3], m[0], m[2], T[i * 3 + 1], m[1], m[0], T[i * 3 + 2], m[2], m[1], m[0], m[1], m[2]], i * 12);
    }
    var g = { n: n + a.length, tris: nt * 4, tri: t, ea: Uint16Array.from(a), eb: Uint16Array.from(c), field: new Float32Array(n + a.length) };
    g.field.set(b.field); for (i = 0; i < a.length; i++) g.field[n + i] = .5 * (b.field[a[i]] + b.field[c[i]]);
    sides(g); b.fine = g;
  }
  /* 4 times finer version of a frame (round outlines for big pictures) */
  Fig.refine = function (f, out) {
    var g = B.fine, n = B.n, E = g.ea.length, P, N, i;
    if (!out || !out.pos) out = { pos: new Float32Array(g.n * 3), nor: new Float32Array(g.n * 3), g: g };
    P = out.pos; N = out.nor; P.set(f.pos.length === n * 3 ? f.pos : f.pos.subarray(0, n * 3)); N.set(f.nor.length === n * 3 ? f.nor : f.nor.subarray(0, n * 3));
    for (i = 0; i < E; i++) {
      var a = g.ea[i] * 3, b = g.eb[i] * 3, m = (n + i) * 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2];
      var u = (dx * N[a] + dy * N[a + 1] + dz * N[a + 2]) * .19, v = -(dx * N[b] + dy * N[b + 1] + dz * N[b + 2]) * .19;   // pull towards both tangent planes
      P[m] = .5 * (P[a] + P[b]) - u * N[a] - v * N[b]; P[m + 1] = .5 * (P[a + 1] + P[b + 1]) - u * N[a + 1] - v * N[b + 1]; P[m + 2] = .5 * (P[a + 2] + P[b + 2]) - u * N[a + 2] - v * N[b + 2];
      var x = N[a] + N[b], y = N[a + 1] + N[b + 1], z = N[a + 2] + N[b + 2], l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); N[m] = x * l; N[m + 1] = y * l; N[m + 2] = z * l;
    }
    out.motion = f.motion; out.t = f.t; return out;
  };
  Fig.parse = parse;
  Fig.load = function (base) {
    if (loading) return loading;
    base = (base || 'fig').replace(/\/?$/, '/');
    function get(f, kind) { return fetch(base + f).then(function (r) { if (!r.ok) throw new Error('Fig: ' + f + ' ' + r.status); return r[kind](); }); }
    loading = Promise.all([get('body.json', 'json'), get('body.bin', 'arrayBuffer'), get('anim.bin', 'arrayBuffer')])
      .then(function (a) { return parse(a[0], a[1], a[2]); });
    loading.catch(function () { loading = null; });
    return loading;
  };

  // ---------------------------------------------------------------- pose
  function info(m) { var x = Fig.motions[m]; if (!x) throw new Error('Fig: no motion "' + m + '"'); return x; }
  var W4 = [0, 0, 0, 0], K4 = [0, 0, 0, 0];
  function times(mo, t) {          // 4 frames and their weights (smooth cubic, closed loop)
    var n = mo.n, x = (t - Math.floor(t)) * n, i = Math.floor(x), f = x - i, f2 = f * f, f3 = f2 * f;
    for (var k = 0; k < 4; k++) K4[k] = mo.start + (i - 1 + k + n) % n;
    W4[0] = -.5 * f3 + f2 - .5 * f; W4[1] = 1.5 * f3 - 2.5 * f2 + 1; W4[2] = -1.5 * f3 + 2 * f2 + .5 * f; W4[3] = .5 * f3 - .5 * f2;
  }
  Fig.frame = function (motion, t01, out) {
    var mo = info(motion), n = B.n, m = B.mat, M = B.M, S = B.J * 12, q = B.q, i, k;
    if (!out || !out.pos) out = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3) };
    times(mo, t01);
    var a = K4[0] * S, b = K4[1] * S, c = K4[2] * S, d = K4[3] * S, wa = W4[0] * q, wb = W4[1] * q, wc = W4[2] * q, wd = W4[3] * q;
    for (i = 0; i < S; i++) m[i] = M[a + i] * wa + M[b + i] * wb + M[c + i] * wc + M[d + i] * wd;
    var P = out.pos, N = out.nor, R = B.rest, ji = B.ji, jw = B.jw;
    for (i = 0; i < n; i++) {
      var x = R[i * 3], y = R[i * 3 + 1], z = R[i * 3 + 2], px = 0, py = 0, pz = 0;
      for (k = 0; k < 4; k++) {
        var w = jw[i * 4 + k]; if (w === 0) break;
        var j = ji[i * 4 + k] * 12;
        px += w * (m[j] * x + m[j + 1] * y + m[j + 2] * z + m[j + 3]);
        py += w * (m[j + 4] * x + m[j + 5] * y + m[j + 6] * z + m[j + 7]);
        pz += w * (m[j + 8] * x + m[j + 9] * y + m[j + 10] * z + m[j + 11]);
      }
      P[i * 3] = px; P[i * 3 + 1] = py; P[i * 3 + 2] = pz;
    }
    normals(P, N);
    out.motion = motion; out.t = t01;
    return out;
  };
  function normals(P, N) {           // from the real, bent surface, so folds and stretched skin shade right
    var T = B.tri, nt = B.tris * 3, i, n = B.n;
    N.fill(0);
    for (i = 0; i < nt; i += 3) {
      var a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3;
      var ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      var x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      N[a] += x; N[a + 1] += y; N[a + 2] += z; N[b] += x; N[b + 1] += y; N[b + 2] += z; N[c] += x; N[c + 1] += y; N[c + 2] += z;
    }
    for (i = 0; i < n * 3; i += 3) { var l = 1 / (Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1); N[i] *= l; N[i + 1] *= l; N[i + 2] *= l; }
  }

  // ---------------------------------------------------------------- camera
  /* view options: w,h (pixels), yaw, pitch (degrees; yaw 0 = the figure looks at you, -90 = it looks to the left),
     dist (metres to the camera, 0 = no perspective), scale (pixels per metre), cx,cy (pixel where `target` lands), target [x,y,z].
     Everything you leave out is filled by Fig.fit, so the whole loop always stays inside the picture. */
  Fig.fit = function (motion, o) {
    o = o || {}; var mo = info(motion), v = mo.view || {}, w = o.w || 300, h = o.h || 300, r = {};
    for (var k in o) r[k] = o[k];
    r.w = w; r.h = h; if (r.yaw === undefined) r.yaw = v.yaw || 0; if (r.pitch === undefined) r.pitch = v.pitch || 0;
    if (r.dist === undefined) r.dist = 6;
    if (r.scale !== undefined && r.cx !== undefined && r.cy !== undefined && r.target) return r;
    var a = mo.min, b = mo.max, tg = r.target || [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], c = cam({ w: 0, h: 0, yaw: r.yaw, pitch: r.pitch, dist: r.dist, scale: 1, cx: 0, cy: 0, target: tg });
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, p = [0, 0, 0], I = B ? boxPoints(motion) : [];
    for (var i = 0; i < I.length; i += 3) { put(c, I[i], I[i + 1], I[i + 2], p); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    var pad = o.pad === undefined ? .08 : o.pad;
    if (r.scale === undefined) r.scale = Math.min(w * (1 - 2 * pad) / (x1 - x0), h * (1 - 2 * pad) / (y1 - y0));
    if (r.cx === undefined) r.cx = w / 2 - (x0 + x1) / 2 * r.scale;
    if (r.cy === undefined) r.cy = o.ground !== undefined && typeof o.ground === 'number' ? o.ground - y1 * r.scale : h / 2 - (y0 + y1) / 2 * r.scale;
    r.target = tg;
    return r;
  };
  /* put a second figure in the same picture: move it on the floor (x, z in metres) and turn it (degrees). Returns new view options */
  Fig.place = function (v, p) {
    var r = {}, t = (p.turn || 0) * RAD, c = Math.cos(t), s = Math.sin(t), g = v.target, x = g[0] - (p.x || 0), z = g[2] - (p.z || 0); for (var k in v) r[k] = v[k];
    r.yaw = v.yaw + (p.turn || 0); r.target = [c * x - s * z, g[1], s * x + c * z]; return r;
  };
  var boxCache = {};
  function boxPoints(motion) {       // a light point cloud of the whole loop
    if (boxCache[motion]) return boxCache[motion];
    var f = null, L = [], i, k; for (k = 0; k < 12; k++) { f = Fig.frame(motion, k / 12, f); for (i = 0; i < B.n; i += 7) L.push(f.pos[i * 3], f.pos[i * 3 + 1], f.pos[i * 3 + 2]); }
    return (boxCache[motion] = L);
  }
  function cam(o) {
    var y = o.yaw * RAD, p = o.pitch * RAD, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p), g = o.target || [0, .85, 0];
    return { a: cy, c: sy, d: sp * sy, e: cp, f: -sp * cy, g: -cp * sy, i: sp, j: cp * cy, tx: g[0], ty: g[1], tz: g[2], s: o.scale, D: o.dist || 0, cx: o.cx, cy: o.cy };
  }
  function put(c, x, y, z, p) {
    x -= c.tx; y -= c.ty; z -= c.tz;
    var X = c.a * x + c.c * z, Y = c.d * x + c.e * y + c.f * z, Z = c.g * x + c.i * y + c.j * z, s = c.D ? c.s * c.D / (c.D - Z) : c.s;
    p[0] = c.cx + X * s; p[1] = c.cy - Y * s; p[2] = Z;
  }
  var LX = -.53, LY = .66, LZ = .53;                         // light from the upper left, a little in front
  Fig.light = function (x, y, z) { var l = Math.sqrt(x * x + y * y + z * z); LX = x / l; LY = y / l; LZ = z / l; ramps = {}; };
  Fig.project = function (frame, o, out) {
    var g = frame.g || B, n = g.n, P = frame.pos, N = frame.nor, i;
    if (o.scale === undefined || o.cx === undefined || !o.target) o = Fig.fit(frame.motion, o);
    if (!out || out.z.length !== n) out = { xy: new Float32Array(n * 2), z: new Float32Array(n), shade: new Float32Array(n), vn: new Float32Array(n * 3) };
    var c = cam(o), xy = out.xy, Z = out.z, sh = out.shade, V = out.vn;
    for (i = 0; i < n; i++) {
      var x = P[i * 3] - c.tx, y = P[i * 3 + 1] - c.ty, z = P[i * 3 + 2] - c.tz;
      var a = c.a * x + c.c * z, b = c.d * x + c.e * y + c.f * z, d = c.g * x + c.i * y + c.j * z, s = c.D ? c.s * c.D / (c.D - d) : c.s;
      xy[i * 2] = c.cx + a * s; xy[i * 2 + 1] = c.cy - b * s; Z[i] = d;
      x = N[i * 3]; y = N[i * 3 + 1]; z = N[i * 3 + 2];
      a = c.a * x + c.c * z; b = c.d * x + c.e * y + c.f * z; d = c.g * x + c.i * y + c.j * z;
      V[i * 3] = a; V[i * 3 + 1] = b; V[i * 3 + 2] = d;
      s = (a * LX + b * LY + d * LZ + .30) / 1.30; sh[i] = s < 0 ? 0 : s > 1 ? 1 : s;
    }
    out.cam = c; out.o = o; out.frame = frame; out.g = g;
    return out;
  };

  // ---------------------------------------------------------------- software picture (depth + normals)
  var RB = {};                                                 // shared buffers per size
  function buf(w, h) {
    var k = w + 'x' + h, b = RB[k];
    if (!b) { var ks = Object.keys(RB); if (ks.length > 10) delete RB[ks[0]]; b = RB[k] = { w: w, h: h, z: new Float32Array(w * h), nx: new Float32Array(w * h), ny: new Float32Array(w * h), sh: new Float32Array(w * h), img: null, cv: null }; }
    return b;
  }
  /* fills b.z (and normals when full). k = buffer pixels per picture pixel */
  function raster(pr, b, k, ox, oy, full, extra) {        // full: true = depth + normals, 2 = depth + one value per point, false = depth
    var T = pr.g.tri, nt = pr.g.tris * 3, xy = pr.xy, Z = pr.z, V = pr.vn, w = b.w, h = b.h, zb = b.z, nx = b.nx, ny = b.ny, shb = b.sh, i;
    zb.fill(-1e9);
    var bx0 = w, bx1 = 0, by0 = h, by1 = 0, sa = 0, sc = 0, sd = 0;
    for (i = 0; i < nt; i += 3) {
      var A = T[i], C = T[i + 2], D = T[i + 1];               // y runs down on screen, so swap to keep a positive area
      var x0 = (xy[A * 2] - ox) * k, y0 = (xy[A * 2 + 1] - oy) * k, x1 = (xy[C * 2] - ox) * k, y1 = (xy[C * 2 + 1] - oy) * k, x2 = (xy[D * 2] - ox) * k, y2 = (xy[D * 2 + 1] - oy) * k;
      var ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (ar <= 1e-6) continue;
      var mnx = Math.ceil(Math.min(x0, x1, x2) - .5), mxx = Math.floor(Math.max(x0, x1, x2) - .5), mny = Math.ceil(Math.min(y0, y1, y2) - .5), mxy = Math.floor(Math.max(y0, y1, y2) - .5);
      if (mnx < 0) mnx = 0; if (mny < 0) mny = 0; if (mxx > w - 1) mxx = w - 1; if (mxy > h - 1) mxy = h - 1;
      if (mnx > mxx || mny > mxy) continue;
      if (mnx < bx0) bx0 = mnx; if (mxx > bx1) bx1 = mxx; if (mny < by0) by0 = mny; if (mxy > by1) by1 = mxy;
      var q = 1 / ar, a0 = (y1 - y2) * q, b0 = (x2 - x1) * q, a1 = (y2 - y0) * q, b1 = (x0 - x2) * q;
      var px = mnx + .5, py = mny + .5;
      var w0r = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) * q, w1r = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) * q;
      var za = Z[A], zc = Z[C], zd = Z[D], dz = a0 * (za - zd) + a1 * (zc - zd);
      if (full === 2) { sa = extra[A]; sc = extra[C]; sd = extra[D]; }
      else if (full) {
        var nxa = V[A * 3], nxc = V[C * 3], nxd = V[D * 3], nya = V[A * 3 + 1], nyc = V[C * 3 + 1], nyd = V[D * 3 + 1];
        if (extra) { sa = extra[A]; sc = extra[C]; sd = extra[D]; }
      }
      for (var y = mny; y <= mxy; y++) {
        var u = w0r, v = w1r, p = y * w + mnx, z = u * za + v * zc + (1 - u - v) * zd;
        for (var x = mnx; x <= mxx; x++, p++, u += a0, v += a1, z += dz) {
          if (u < -1e-5 || v < -1e-5 || u + v > 1.00001 || z <= zb[p]) continue;
          zb[p] = z;
          if (full === 2) shb[p] = u * sa + v * sc + (1 - u - v) * sd;
          else if (full) { var s = 1 - u - v; nx[p] = u * nxa + v * nxc + s * nxd; ny[p] = u * nya + v * nyc + s * nyd; if (extra) shb[p] = u * sa + v * sc + s * sd; }
        }
        w0r += b0; w1r += b1;
      }
    }
    b.bx0 = bx0; b.bx1 = bx1; b.by0 = by0; b.by1 = by1;
  }
  // soft shadow of the body on itself: a small depth picture seen from the light
  var LS = { n: 150, z: null, tmp: null, out: null };
  function selfShadow(pr) {
    var n = B.n, S = LS.n, i, T = B.tri, nt = B.tris * 3, V = pr.vn, xy = pr.xy, Z = pr.z, c = pr.cam;
    if (!LS.z) { LS.z = new Float32Array(S * S); LS.x = new Float32Array(n); LS.y = new Float32Array(n); LS.d = new Float32Array(n); LS.out = new Float32Array(B.fine.n); LS.tmp = new Float32Array(n); }
    // light axes in view space
    var ux = LZ, uy = 0, uz = -LX, l = Math.sqrt(ux * ux + uz * uz) || 1; ux /= l; uz /= l;
    var vx = LY * uz - LZ * uy, vy = LZ * ux - LX * uz, vz = LX * uy - LY * ux, X = LS.x, Y = LS.y, D = LS.d;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (i = 0; i < n; i++) {
      var s = c.D ? (c.D - Z[i]) / (c.s * c.D) : 1 / c.s, a = (xy[i * 2] - c.cx) * s, b = (c.cy - xy[i * 2 + 1]) * s, d = Z[i];
      var p = a * ux + b * uy + d * uz, r = a * vx + b * vy + d * vz; X[i] = p; Y[i] = r; D[i] = a * LX + b * LY + d * LZ;
      if (p < x0) x0 = p; if (p > x1) x1 = p; if (r < y0) y0 = r; if (r > y1) y1 = r;
    }
    var k = (S - 7) / Math.max(x1 - x0, y1 - y0), zb = LS.z, t; zb.fill(-1e9);
    for (i = 0; i < n; i++) { X[i] = (X[i] - x0) * k + 3; Y[i] = (Y[i] - y0) * k + 3; }
    for (i = 0; i < nt; i += 3) {
      var A = T[i], C = T[i + 1], E = T[i + 2], ax = X[A], ay = Y[A], bx = X[C], by = Y[C], ex = X[E], ey = Y[E], ar = (bx - ax) * (ey - ay) - (ex - ax) * (by - ay);
      if (ar === 0) continue;
      var mx0 = Math.ceil(Math.min(ax, bx, ex)), mx1 = Math.floor(Math.max(ax, bx, ex)), my0 = Math.ceil(Math.min(ay, by, ey)), my1 = Math.floor(Math.max(ay, by, ey)), q = 1 / ar;
      for (var y = my0; y <= my1; y++) for (var x = mx0; x <= mx1; x++) {
        var w0 = ((bx - x) * (ey - y) - (ex - x) * (by - y)) * q, w1 = ((ex - x) * (ay - y) - (ax - x) * (ey - y)) * q; if (w0 < 0 || w1 < 0 || w0 + w1 > 1) continue;
        t = w0 * D[A] + w1 * D[C] + (1 - w0 - w1) * D[E]; if (t > zb[y * S + x]) zb[y * S + x] = t;
      }
    }
    var O = LS.out, m = LS.tmp;
    for (i = 0; i < n; i++) {
      var ndl = V[i * 3] * LX + V[i * 3 + 1] * LY + V[i * 3 + 2] * LZ, xi = Math.round(X[i] + (V[i * 3] * ux + V[i * 3 + 2] * uz) * 1.5), yi = Math.round(Y[i] + (V[i * 3] * vx + V[i * 3 + 1] * vy + V[i * 3 + 2] * vz) * 1.5), sum = 0;
      if (ndl < -.15) { m[i] = 1; continue; }                  // already dark by its own angle
      if (xi < 2) xi = 2; if (yi < 2) yi = 2; if (xi > S - 3) xi = S - 3; if (yi > S - 3) yi = S - 3;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) { t = zb[(yi + dy) * S + xi + dx] - D[i] - .035; sum += t <= 0 ? 0 : t > .03 ? 1 : t / .03; }
      m[i] = 1 - sum / 25;
    }
    // one smoothing step over the surface
    O.fill(0); var cnt = LS.cnt || (LS.cnt = new Float32Array(n)); cnt.fill(0);
    for (i = 0; i < nt; i += 3) { var f = T[i], g = T[i + 1], h = T[i + 2], z = m[f] + m[g] + m[h]; O[f] += z; O[g] += z; O[h] += z; cnt[f] += 3; cnt[g] += 3; cnt[h] += 3; }
    for (i = 0; i < n; i++) O[i] = O[i] / cnt[i];
    if (pr.g !== B) for (i = 0; i < pr.g.ea.length; i++) O[n + i] = .5 * (O[pr.g.ea[i]] + O[pr.g.eb[i]]);
    return O;
  }
  function rgb(c) {
    if (Array.isArray(c)) return c;
    var m = /^#?([0-9a-f]{3,8})$/i.exec(c);
    if (m) { var s = m[1]; if (s.length < 6) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]; return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; }
    m = /rgba?\(([^)]+)\)/.exec(c); if (m) return m[1].split(/[ ,/]+/).slice(0, 3).map(Number);
    return [128, 128, 128];
  }
  var ramps = {};
  function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  /* the look of the surface as a table over the normal: 128 x 128, once lit and once in shadow */
  function ramp(o) {
    var dark = o.dark || '#1b1816', mid = o.mid || '#958c82', light = o.light || '#fbf6ee', rim = o.rim || null, key = [dark, mid, light, rim, o.contrast || 1].join('|');
    if (ramps[key]) return ramps[key];
    var ks = Object.keys(ramps); if (ks.length > 24) delete ramps[ks[0]];
    var D = rgb(dark), M = rgb(mid), L = rgb(light), R = rim ? rgb(rim) : null, S = 128, t = new Uint32Array(S * S * 2), ct = o.contrast || 1;
    var hx = LX, hy = LY, hz = LZ + 1, hl = Math.sqrt(hx * hx + hy * hy + hz * hz); hx /= hl; hy /= hl; hz /= hl;
    for (var p = 0; p < 2; p++) for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      var nx = (x + .5) / S * 2 - 1, ny = (y + .5) / S * 2 - 1, r2 = nx * nx + ny * ny, nz, l;
      if (r2 > 1) { l = Math.sqrt(r2); nx /= l; ny /= l; nz = 0; } else nz = Math.sqrt(1 - r2);
      var d = nx * LX + ny * LY + nz * LZ, w = Math.max(0, (d + .28) / 1.28), key1 = p ? Math.pow(w, 1.18) : 0;
      var sky = .5 + .5 * ny, edge = Math.pow(1 - nz, 2.6), spec = p ? Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 30) : 0;
      var bounce = Math.max(0, -ny) * .10 + Math.max(0, nx * .72 - ny * .1) * edge * .55;     // soft light from the right and the floor
      var v = .06 + .80 * key1 + .17 * sky * (.55 + .45 * nz) + bounce + .10 * spec - .12 * edge * (1 - key1);
      v = Math.min(1, Math.max(0, .5 + (v - .5) * ct));
      var c = v < .5 ? mixc(D, M, Math.pow(v / .5, .92)) : mixc(M, L, (v - .5) / .5);
      if (R) c = mixc(c, R, Math.min(1, Math.pow(1 - nz, 2.2) * Math.max(0, nx * .8 + .25) * 1.5));
      t[p * S * S + y * S + x] = (255 << 24 | Math.round(Math.min(255, c[2])) << 16 | Math.round(Math.min(255, c[1])) << 8 | Math.round(Math.min(255, c[0]))) >>> 0;
    }
    return (ramps[key] = t);
  }
  function newCanvas(w, h) {
    if (Fig.canvas) return Fig.canvas(w, h);
    if (typeof document !== 'undefined') { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    return new OffscreenCanvas(w, h);
  }
  function bounds(pr) { var xy = pr.xy, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (var i = 0; i < xy.length; i += 2) { var x = xy[i], y = xy[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; }
  function need(o) { return { w: Math.ceil(o.w), h: Math.ceil(o.h) }; }

  /* shaded figure into a picture (or one flat colour with o.flat); returns {canvas,x,y,w,h} in picture pixels */
  Fig.shade = function (pr, o) {
    o = o || {}; var bb = bounds(pr), W = pr.o.w, H = pr.o.h, x0 = Math.max(0, Math.floor(bb[0]) - 2), y0 = Math.max(0, Math.floor(bb[1]) - 2), x1 = Math.min(W, Math.ceil(bb[2]) + 2), y1 = Math.min(H, Math.ceil(bb[3]) + 2), w = x1 - x0, h = y1 - y0;
    if (w < 1 || h < 1) return null;
    var k = o.ss || (w * h < 130000 ? 2 : w * h < 330000 ? 1.4 : 1), bw = Math.ceil(w * k / 32) * 32, bh = Math.ceil(h * k / 32) * 32, b = buf(bw, bh);
    var ex = o.shadow === false || o.flat ? null : selfShadow(pr); raster(pr, b, k, x0, y0, !o.flat, ex);
    if (!b.cv) { b.cv = newCanvas(bw, bh); b.cx = b.cv.getContext('2d'); b.img = b.cx.createImageData(bw, bh); b.px = new Uint32Array(b.img.data.buffer); }
    var t = o.flat ? null : ramp(o), px = b.px, z = b.z, nx = b.nx, ny = b.ny, sh = b.sh, n = bw * bh, S = 128, i, str = o.shadowStrength === undefined ? .78 : o.shadowStrength;
    if (o.flat) { var fc = rgb(o.flat), fv = (255 << 24 | fc[2] << 16 | fc[1] << 8 | fc[0]) >>> 0; for (i = 0; i < n; i++) px[i] = z[i] < -1e8 ? 0 : fv; }
    else for (i = 0; i < n; i++) {
      if (z[i] < -1e8) { px[i] = 0; continue; }
      var a = ((nx[i] + 1) * 64) | 0, c = ((ny[i] + 1) * 64) | 0; if (a > 127) a = 127; else if (a < 0) a = 0; if (c > 127) c = 127; else if (c < 0) c = 0;
      var q = c * S + a, L = t[S * S + q];
      if (ex) {
        var s = 1 - (1 - sh[i]) * str; if (s < .995) {
          var D = t[q], e = (s * 256) | 0, f = 256 - e;
          L = (0xff000000 | ((((L & 0xff00ff) * e + (D & 0xff00ff) * f) >>> 8) & 0xff00ff) | ((((L >>> 8 & 0xff) * e + (D >>> 8 & 0xff) * f) & 0xff00))) >>> 0;
        }
      }
      px[i] = L;
    }
    // soft edge: border pixels get part alpha
    for (var y = 1; y < bh - 1; y++) { var r = y * bw; for (var x = 1; x < bw - 1; x++) { i = r + x; if (z[i] < -1e8) continue; var g = (z[i - 1] < -1e8) + (z[i + 1] < -1e8) + (z[i - bw] < -1e8) + (z[i + bw] < -1e8); if (g) px[i] = (px[i] & 0xffffff | (g === 1 ? 190 : g === 2 ? 120 : 60) << 24) >>> 0; } }
    b.cx.putImageData(b.img, 0, 0);
    return { canvas: b.cv, x: x0, y: y0, w: bw / k, h: bh / k, buf: b, k: k };
  };
  // depth only, for hiding lines and dots at the back
  function depth(pr) {
    var W = pr.o.w, H = pr.o.h, k = Math.min(1, 360 / Math.max(W, H)), b = buf(Math.ceil(W * k), Math.ceil(H * k)); raster(pr, b, k, 0, 0, false); b.k = k;
    b.bias = .012 + 1.6 / (k * pr.cam.s);
    return b;
  }
  function seen(b, x, y, z) { var i = (x * b.k) | 0, j = (y * b.k) | 0; if (i < 0 || j < 0 || i >= b.w || j >= b.h) return true; return z > b.z[j * b.w + i] - b.bias; }

  // ---------------------------------------------------------------- contour lines
  /* axis: 'y' level cuts, 'x', 'z', 'depth' (away from you), 'body' (rings that stay on the skin and run down the trunk, arms and legs), or a direction [x,y,z].
     Returns an array of closed loops: {pts: [x,y,...] picture pixels, z: [...], shade: [...], face: [...] (>0 looks at you), level} */
  var ST = null, HD = null;
  Fig.slices = function (frame, o, count, axis, pr) {
    count = count || 40; axis = axis || 'y'; pr = pr || Fig.project(frame, o); o = pr.o;
    var g = pr.g, n = g.n, T = g.tri, adj = g.adj, nt = g.tris, P = frame.pos, i, s = ST || (ST = new Float32Array(B.fine.n)), a = 1e9, b = -1e9, phase = ((o.phase || 0) % 1 + 1) % 1;
    if (axis === 'body') { s.set(g.field); a = 0; b = 1.735; }
    else {
      if (axis === 'depth') s.set(pr.z);
      else { var dx = 0, dy = 0, dz = 0; if (axis === 'x') dx = 1; else if (axis === 'y') dy = 1; else if (axis === 'z') dz = 1; else { dx = axis[0]; dy = axis[1]; dz = axis[2]; } for (i = 0; i < n; i++) s[i] = dx * P[i * 3] + dy * P[i * 3 + 1] + dz * P[i * 3 + 2]; }
      if (o.range) { a = o.range[0]; b = o.range[1]; } else { for (i = 0; i < n; i++) { if (s[i] < a) a = s[i]; if (s[i] > b) b = s[i]; } }
    }
    var st = (b - a) / count, inv = 1 / st, off = a - phase * st; if (!(st > 0)) return [];
    for (i = 0; i < n; i++) { s[i] = (s[i] - off) * inv; if (s[i] === Math.floor(s[i])) s[i] += 1e-4; }
    // triangles per level
    var L = count + 2, head = HD && HD.length >= L ? HD : (HD = new Int32Array(L + 64)), next = [], tr = []; head.fill(-1);
    for (i = 0; i < nt; i++) {
      var u = s[T[i * 3]], v = s[T[i * 3 + 1]], w = s[T[i * 3 + 2]], lo = Math.ceil(Math.min(u, v, w)), hi = Math.floor(Math.max(u, v, w));
      if (lo < 0) lo = 0; if (hi > L - 1) hi = L - 1;
      for (var k = lo; k <= hi; k++) { next.push(head[k]); tr.push(i); head[k] = next.length - 1; }
    }
    var mark = g.mark || (g.mark = new Int32Array(nt)), out = [], xy = pr.xy, Z = pr.z, SH = pr.shade, V = pr.vn; mark.fill(-1);
    for (var lev = 0; lev < L; lev++) for (var e = head[lev]; e >= 0; e = next[e]) {
      var t0 = tr[e]; if (mark[t0] === lev) continue;
      var pts = [], zz = [], sh = [], fc = [], t = t0, side = -1, guard = 0;
      while (t >= 0 && mark[t] !== lev && guard++ < 4000) {
        mark[t] = lev;
        // leave by the crossed side that is not the one we came in by
        var ex = -1;
        for (k = 0; k < 3; k++) { if (k === side) continue; var p = T[t * 3 + k], q = T[t * 3 + (k + 1) % 3]; if ((s[p] < lev) !== (s[q] < lev)) { ex = k; break; } }
        if (ex < 0) break;
        var A = T[t * 3 + ex], C = T[t * 3 + (ex + 1) % 3]; if (A > C) { var m = A; A = C; C = m; }
        var f = (lev - s[A]) / (s[C] - s[A]);
        pts.push(xy[A * 2] + (xy[C * 2] - xy[A * 2]) * f, xy[A * 2 + 1] + (xy[C * 2 + 1] - xy[A * 2 + 1]) * f);
        zz.push(Z[A] + (Z[C] - Z[A]) * f); sh.push(SH[A] + (SH[C] - SH[A]) * f); fc.push(V[A * 3 + 2] + (V[C * 3 + 2] - V[A * 3 + 2]) * f);
        var h = adj[t * 3 + ex]; if (h < 0) break; t = (h / 3) | 0; side = h % 3;
      }
      if (pts.length >= 6) out.push({ pts: soften(pts), z: zz, shade: sh, face: fc, level: lev });
    }
    return out;
  };

  function soften(p) {                                         // closed loop, 1-2-1
    var n = p.length, q = new Float32Array(n), i, a, b; if (n < 12) return p;
    for (i = 0; i < n; i += 2) { a = i ? i - 2 : n - 2; b = i < n - 2 ? i + 2 : 0; q[i] = .2 * (p[a] + p[b]) + .6 * p[i]; q[i + 1] = .2 * (p[a + 1] + p[b + 1]) + .6 * p[i + 1]; }
    return q;
  }

  // ---------------------------------------------------------------- outline
  /* silhouette. With a canvas context it adds the path to it (you fill), without it returns a Path2D */
  Fig.outline = function (pr, ctx) {
    var T = pr.g.tri, xy = pr.xy, nt = pr.g.tris * 3, p = ctx || new Path2D(); if (ctx) ctx.beginPath();
    for (var i = 0; i < nt; i += 3) {
      var a = T[i] * 2, b = T[i + 1] * 2, c = T[i + 2] * 2, ax = xy[a], ay = xy[a + 1], bx = xy[b], by = xy[b + 1], cx = xy[c], cy = xy[c + 1];
      if ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay) >= -.02) continue;
      p.moveTo(ax, ay); p.lineTo(bx, by); p.lineTo(cx, cy); p.closePath();
    }
    return p;
  };

  // ---------------------------------------------------------------- joints
  Fig.jointsWorld = function (motion, t01, out) {
    var mo = info(motion), n = B.nj * 3, J = B.JT, q = B.q; out = out || new Float32Array(n); times(mo, t01);
    var a = K4[0] * n, b = K4[1] * n, c = K4[2] * n, d = K4[3] * n;
    for (var i = 0; i < n; i++) out[i] = (J[a + i] * W4[0] + J[b + i] * W4[1] + J[c + i] * W4[2] + J[d + i] * W4[3]) * q;
    return out;
  };
  Fig.joints = function (motion, t01, o) {
    o = o && o.target && o.scale !== undefined ? o : Fig.fit(motion, o); var c = cam(o), w = Fig.jointsWorld(motion, t01), r = {}, p = [0, 0, 0];
    for (var i = 0; i < B.nj; i++) { put(c, w[i * 3], w[i * 3 + 1], w[i * 3 + 2], p); r[B.jointNames[i]] = { x: p[0], y: p[1], z: p[2], wx: w[i * 3], wy: w[i * 3 + 1], wz: w[i * 3 + 2] }; }
    return r;
  };
  Fig.point = function (o, x, y, z) { var p = [0, 0, 0]; put(cam(o), x, y, z, p); return { x: p[0], y: p[1], z: p[2] }; };

  // ---------------------------------------------------------------- floor shadow
  var GS = null;
  Fig.ground = function (ctx, frame, o, op) {
    op = op || {}; var N = 72, P = frame.pos, n = B.n, i, mo = info(frame.motion);
    if (!GS) { GS = { a: new Float32Array(N * N), b: new Float32Array(N * N), cv: newCanvas(N, N) }; GS.cx = GS.cv.getContext('2d'); GS.im = GS.cx.createImageData(N, N); }
    var x0 = mo.min[0] - .35, z0 = mo.min[2] - .35, S = Math.max(mo.max[0] - mo.min[0], mo.max[2] - mo.min[2]) + .7, k = N / S, a = GS.a, b = GS.b; a.fill(0);
    x0 -= (S - (mo.max[0] - mo.min[0] + .7)) / 2; z0 -= (S - (mo.max[2] - mo.min[2] + .7)) / 2;
    for (i = 0; i < n; i++) { var y = P[i * 3 + 1], w = Math.exp(-y * 5.5); if (w < .01) continue; var x = ((P[i * 3] + y * .25 - x0) * k) | 0, z = ((P[i * 3 + 2] - x0 * 0 - z0) * k) | 0; if (x > 0 && z > 0 && x < N && z < N) a[z * N + x] += w; }
    for (var pass = 0; pass < 3; pass++) { box(a, b, N, pass ? 2 : 1, 1); box(b, a, N, pass ? 2 : 1, N); }
    var c = rgb(op.color || '#000'), d = GS.im.data, g = op.alpha === undefined ? .5 : op.alpha;
    for (i = 0; i < N * N; i++) { var e = Math.min(1, Math.min(i % N, N - 1 - i % N, (i / N) | 0, N - 1 - ((i / N) | 0)) / 9); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255 * g * e * (1 - Math.exp(-a[i] * 1.7)); }
    GS.cx.putImageData(GS.im, 0, 0);
    var q = cam(o), m, A = [0, 0, 0], C = [0, 0, 0], E = [0, 0, 0]; ctx.save(); ctx.imageSmoothingEnabled = true;
    put(q, x0 + S / 2, 0, z0 + S / 2, A); put(q, x0 + S / 2 + .3, 0, z0 + S / 2, C); put(q, x0 + S / 2, 0, z0 + S / 2 + .3, E); m = .3 * k;
    ctx.transform((C[0] - A[0]) / m, (C[1] - A[1]) / m, (E[0] - A[0]) / m, (E[1] - A[1]) / m, A[0], A[1]); ctx.drawImage(GS.cv, -N / 2, -N / 2);
    ctx.restore();
  };
  function box(a, b, N, r, st) { var o = st === 1 ? N : 1; for (var j = 0; j < N; j++) { var s = 0, i, base = j * o; for (i = -r; i <= r; i++) if (i >= 0) s += a[base + i * st]; for (i = 0; i < N; i++) { b[base + i * st] = s / (2 * r + 1); if (i + r + 1 < N) s += a[base + (i + r + 1) * st]; if (i - r >= 0) s -= a[base + (i - r) * st]; } } }

  // ---------------------------------------------------------------- ready styles
  var FR = null, PR = null, F2 = null, P1 = null, P2 = null;                                    // reused for every draw call
  function prep(motion, t, o, style) {
    var v = Fig.fit(motion, o), f = B0 = Fig.frame(motion, t, B0), fine = o.detail === 2 || (o.detail !== 1 && v.scale > 215 && style !== 'dots' && style !== 'trail');
    if (fine) { FR = F2 = Fig.refine(f, F2); PR = P2 = Fig.project(FR, v, P2); } else { FR = f; PR = P1 = Fig.project(f, v, P1); }
    return v;
  }
  var B0 = null;
  /* style: 'solid' | 'dots' | 'lines' | 'shadow' | 'trail'. options = view options (see Fig.fit) + the look:
     color, alpha                       all flat styles
     dark, mid, light, rim, contrast    solid
     ground: true or {color, alpha}     soft shadow on the floor (any style)
     detail                             1 = always the light mesh, 2 = always the fine one (else chosen by size)
     count, size                        dots (how many, radius in pixels)
     count, axis, width, phase, hidden  lines (hidden:false also shows the back)
     length, ghosts, width, glow, only  trail (part of the loop, number of past bodies, light colour, joint names)
     props: true                        draws the wall in 'wallpush' */
  Fig.draw = function (ctx, style, motion, t01, o) {
    o = o || {}; if (!o.w) o = Object.assign({ w: ctx.canvas.width, h: ctx.canvas.height }, o);
    var v = prep(motion, t01, o, style), k = Math.sqrt(v.w * v.h) / 420, col = o.color || '#1a1816';
    ctx.save(); if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (o.ground) Fig.ground(ctx, FR, v, o.ground === true || typeof o.ground === 'number' ? {} : o.ground);
    if (o.props && info(motion).wall) wall(ctx, motion, v, col);
    (STY[style] || STY.solid)(ctx, motion, t01, o, v, k, col);
    ctx.restore(); return v;
  };
  function wall(ctx, motion, v, col) { var W = info(motion).wall, a = Fig.point(v, -.55, 0, W), b = Fig.point(v, .55, 0, W), c = Fig.point(v, .55, 1.95, W), d = Fig.point(v, -.55, 1.95, W); ctx.save(); ctx.globalAlpha *= .12; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.fill(); ctx.restore(); }
  var STY = {
    solid: function (ctx, m, t, o) { var s = Fig.shade(PR, o); if (s) { ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high'; ctx.drawImage(s.canvas, s.x, s.y, s.w, s.h); } },
    shadow: function (ctx, m, t, o, v, k, col) { STY.solid(ctx, m, t, { flat: col, ss: o.ss }); },
    dots: function (ctx, m, t, o, v, k, col) {
      var n = Math.min(B.nd, o.count || 3000), xy = PR.xy, Z = PR.z, V = PR.vn, SH = PR.shade, T = B.tri, D = B.dotB, R = B.dotTri, z = depth(PR), Q = 6, bin = [], i, b; for (i = 0; i < Q; i++) bin.push([]);
      for (i = 0; i < n; i++) {
        var q = R[i] * 3, a = T[q], c = T[q + 1], d = T[q + 2], u = D[i * 3], w = D[i * 3 + 1], x = D[i * 3 + 2], nz = u * V[a * 3 + 2] + w * V[c * 3 + 2] + x * V[d * 3 + 2]; if (nz < .02) continue;
        var px = u * xy[a * 2] + w * xy[c * 2] + x * xy[d * 2], py = u * xy[a * 2 + 1] + w * xy[c * 2 + 1] + x * xy[d * 2 + 1], pz = u * Z[a] + w * Z[c] + x * Z[d]; if (!seen(z, px, py, pz)) continue;
        var s = u * SH[a] + w * SH[c] + x * SH[d]; b = (o.invert ? s : 1 - s) * .78 + (1 - nz) * .30; bin[b <= 0 ? 0 : b >= 1 ? Q - 1 : (b * Q) | 0].push(px, py);
      }
      var r0 = (o.size || 1) * PR.cam.s * .0056 * Math.sqrt(2600 / n); ctx.fillStyle = col;
      for (i = 0; i < Q; i++) { var r = r0 * (.34 + .92 * i / (Q - 1)), g = bin[i]; ctx.beginPath(); if (r < .8) for (b = 0; b < g.length; b += 2) ctx.rect(g[b] - r, g[b + 1] - r, 2 * r, 2 * r); else for (b = 0; b < g.length; b += 2) { ctx.moveTo(g[b] + r, g[b + 1]); ctx.arc(g[b], g[b + 1], r, 0, 6.2832); } ctx.fill(); }
    },
    lines: function (ctx, m, t, o, v, k, col) {
      var hid = o.hidden !== false, z = hid ? depth(PR) : null, L = Fig.slices(FR, v, o.count || 64, o.axis || 'body', PR), Q = 5, i, j, q, sty = [], w0 = (o.width || 1) * Math.max(.5, PR.cam.s * .0034);
      for (i = 0; i < Q; i++) sty.push([]);
      for (i = 0; i < L.length; i++) {                         // each point gives one soft curve piece, sorted by thickness
        var l = L[i], p = l.pts, n = p.length / 2, rq = -1;
        for (j = 0; j < n; j++) {
          var ok = !hid || (l.face[j] > -.02 && seen(z, p[j * 2], p[j * 2 + 1], l.z[j])), g = o.invert ? l.shade[j] : 1 - l.shade[j]; q = Math.min(Q - 1, (g * Q) | 0);
          if (!ok) { rq = -1; continue; }
          var a = j ? j - 1 : n - 1, b = j < n - 1 ? j + 1 : 0, S = sty[q], x = p[j * 2], y = p[j * 2 + 1];
          S.push(q !== rq ? 1 : 0, (p[a * 2] + x) / 2, (p[a * 2 + 1] + y) / 2, x, y, (p[b * 2] + x) / 2, (p[b * 2 + 1] + y) / 2); rq = q;
        }
      }
      ctx.strokeStyle = col;
      for (q = 0; q < Q; q++) { ctx.lineWidth = w0 * (o.even ? 1 : .32 + 1.25 * q / (Q - 1)); ctx.beginPath(); S = sty[q]; for (i = 0; i < S.length; i += 7) { if (S[i]) ctx.moveTo(S[i + 1], S[i + 2]); ctx.quadraticCurveTo(S[i + 3], S[i + 4], S[i + 5], S[i + 6]); } ctx.stroke(); }
    },
    trail: function (ctx, m, t, o, v, k, col) {
      var len = o.length || .40, G = o.ghosts === undefined ? 11 : o.ghosts, c = PR.cam, W = (o.width || 1) * c.s, i, j, a, p = [0, 0, 0], K = Math.max(28, Math.round(info(m).n * len * 1.6)), N = B.nj, X = new Float32Array((K + 1) * N * 2), w = null, base = ctx.globalAlpha;
      if (G > 0) {                                             // the body itself, exposed several times on the same film
        var kk = Math.min(1, 300 / Math.max(v.w, v.h)), bw = Math.ceil(v.w * kk / 16) * 16, bh = Math.ceil(v.h * kk / 16) * 16, b = buf(bw, bh), e = b.ex || (b.ex = new Float32Array(bw * bh)), n = bw * bh, tot = 0, cc = rgb(o.body || col), ink = cc[0] + cc[1] + cc[2] < 330, tmp = b.et || (b.et = new Float32Array(n)); e.fill(0);
        for (i = 0; i < G; i++) {
          var u = (i + 1) / G, g = u * u; tot += g; TF = Fig.frame(m, t - len * (1 - u) + 1, TF); TP = Fig.project(TF, v, TP); raster(TP, b, kk, 0, 0, 2, TP.shade);
          for (j = b.by0; j <= b.by1; j++) for (a = j * bw + b.bx0; a <= j * bw + b.bx1; a++) if (b.z[a] > -1e8) e[a] += g * (ink ? 1.05 - .85 * b.sh[a] : .10 + .95 * b.sh[a]);
        }
        if (!b.ec) { b.ec = newCanvas(bw, bh); b.ex2 = b.ec.getContext('2d'); b.ei = b.ex2.createImageData(bw, bh); }
        blur(e, tmp, bw, bh); var d = b.ei.data, st = 255 * (o.exposure || .85) / tot;
        for (i = 0; i < n; i++) { d[i * 4] = cc[0]; d[i * 4 + 1] = cc[1]; d[i * 4 + 2] = cc[2]; d[i * 4 + 3] = e[i] * st; }
        b.ex2.putImageData(b.ei, 0, 0); ctx.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high'; ctx.drawImage(b.ec, 0, 0, bw / kk, bh / kk);
      }
      for (i = 0; i <= K; i++) { w = Fig.jointsWorld(m, t - len * (1 - i / K) + 1, w); for (j = 0; j < N; j++) { put(c, w[j * 3], w[j * 3 + 1], w[j * 3 + 2], p); X[(i * N + j) * 2] = p[0]; X[(i * N + j) * 2 + 1] = p[1]; } }
      ctx.fillStyle = o.glow || o.line || '#fff';
      var only = o.only || ['crown', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'handL', 'handR', 'pelvis', 'kneeL', 'kneeR', 'toeL', 'toeR'], L = [], R2 = [];
      for (a = 0; a < only.length; a++) {                      // the light each joint leaves behind: one tapering ribbon
        j = B.jointNames.indexOf(only[a]); if (j < 0) continue;
        for (var pass = 0; pass < 2; pass++) {
          L.length = R2.length = 0; ctx.globalAlpha = base * (pass ? .95 : .16);
          for (i = 0; i <= K; i++) {
            var q = (i * N + j) * 2, q0 = (Math.max(0, i - 1) * N + j) * 2, q1 = (Math.min(K, i + 1) * N + j) * 2, tx = X[q1] - X[q0], ty = X[q1 + 1] - X[q0 + 1], l = Math.sqrt(tx * tx + ty * ty) || 1, f = i / K, r = W * (pass ? .0004 + .0052 * f * f : .001 + .017 * f * f);
            if (l < .02) { tx = 1; ty = 0; l = 1; }
            L.push(X[q] - ty / l * r, X[q + 1] + tx / l * r); R2.push(X[q] + ty / l * r, X[q + 1] - tx / l * r);
          }
          ctx.beginPath(); ctx.moveTo(L[0], L[1]); for (i = 2; i < L.length; i += 2) ctx.lineTo(L[i], L[i + 1]); for (i = R2.length - 2; i >= 0; i -= 2) ctx.lineTo(R2[i], R2[i + 1]); ctx.closePath(); ctx.fill();
          q = (K * N + j) * 2; ctx.beginPath(); ctx.arc(X[q], X[q + 1], W * (pass ? .0068 : .019), 0, 6.2832); ctx.fill();
        }
      }
      ctx.globalAlpha = base;
    }
  };
  var TF = null, TP = null;
  function blur(a, b, w, h) {                                  // small 1-2-1 blur, both ways
    var x, y, i;
    for (y = 0; y < h; y++) { i = y * w; b[i] = a[i]; b[i + w - 1] = a[i + w - 1]; for (x = 1; x < w - 1; x++) b[i + x] = .25 * (a[i + x - 1] + a[i + x + 1]) + .5 * a[i + x]; }
    for (i = w; i < w * (h - 1); i++) a[i] = .25 * (b[i - w] + b[i + w]) + .5 * b[i];
  }
  Fig.last = function () { return { frame: FR, proj: PR }; };     // the pose of the last draw call, for extra drawing on top
  Fig.duration = function (motion) { return info(motion).dur; };  // natural length of one loop in seconds
  root.Fig = Fig;
})(host);
export const Fig = host.Fig;
