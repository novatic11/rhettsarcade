'use strict';
// Every picture in the game is drawn here, one 32x32 pixel grid at a time.
// Commands: e ellipse cx cy rx ry col | r rect x y w h col | l line x1 y1 x2 y2 col thick | t polygon "x,y x,y .." col
//           p pixel x y col | y eye x y | Y big eye x y | m smile x y w | f frown x y w | s flat rect (no shading) | q flat ellipse
const PIX = (() => {
  const hex = c => { if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2]; return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t | 0, a[1] + (b[1] - a[1]) * t | 0, a[2] + (b[2] - a[2]) * t | 0];
  const WHITE = [255, 255, 255], DARK = [16, 10, 40];
  function raster(src, N = 32, outline = true) {
    const g = new Array(N * N).fill(null);
    const set = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < N && y < N) g[y * N + x] = c; };
    const ell = (cx, cy, rx, ry, c, shade) => {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry; if (u * u + v * v > 1) continue;
        const l = -(u * .6 + v * .8);
        set(x, y, !shade ? c : l > .55 ? mix(c, WHITE, .42) : l > .15 ? mix(c, WHITE, .14) : l < -.45 ? mix(c, DARK, .32) : c);
      }
    };
    for (const cmd of src.split(';')) {
      const a = cmd.trim().split(/\s+/); if (!a[0]) continue;
      const k = a.shift(), n = a.map(Number);
      if (k === 'e' || k === 'q') ell(n[0], n[1], n[2], n[3], hex(a[4]), k === 'e');
      else if (k === 'r' || k === 's') {
        const c = hex(a[4]);
        for (let y = 0; y < n[3]; y++) for (let x = 0; x < n[2]; x++)
          set(n[0] + x, n[1] + y, k === 's' ? c : (y === 0 || x === 0) ? mix(c, WHITE, .4) : (y === n[3] - 1 || x === n[2] - 1) ? mix(c, DARK, .32) : c);
      } else if (k === 'l') {
        const c = hex(a[4]), th = n[5] || 1, d = Math.max(Math.abs(n[2] - n[0]), Math.abs(n[3] - n[1])) * 2 || 1;
        for (let i = 0; i <= d; i++) { const x = n[0] + (n[2] - n[0]) * i / d, y = n[1] + (n[3] - n[1]) * i / d; for (let p = 0; p < th; p++) for (let q = 0; q < th; q++) set(Math.round(x) + p, Math.round(y) + q, p === 0 && th > 1 ? mix(c, WHITE, .25) : c); }
      } else if (k === 't') {
        const c = hex(a[a.length - 1]), pts = a.slice(0, -1).map(p => p.split(',').map(Number));
        const ys = pts.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
        for (let y = y0; y <= y1; y++) for (let x = 0; x < N; x++) {
          let inn = false; const X = x + .5, Y = y + .5;
          for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i][1] > Y) !== (pts[j][1] > Y) && X < (pts[j][0] - pts[i][0]) * (Y - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) inn = !inn;
          if (inn) set(x, y, y < y0 + (y1 - y0) * .3 ? mix(c, WHITE, .25) : y > y0 + (y1 - y0) * .75 ? mix(c, DARK, .22) : c);
        }
      } else if (k === 'p') set(n[0], n[1], hex(a[2]));
      else if (k === 'y') { for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) set(n[0] + x, n[1] + y, WHITE); set(n[0] + 1, n[1] + 1, [0, 0, 0]); set(n[0] + 1, n[1] + 2, [0, 0, 0]); }
      else if (k === 'Y') { ell(n[0] + 3, n[1] + 3, 3.4, 3.6, WHITE, false); for (let y = 2; y < 5; y++) for (let x = 2; x < 5; x++) set(n[0] + x, n[1] + y, [0, 0, 0]); set(n[0] + 2, n[1] + 2, WHITE); }
      else if (k === 'm' || k === 'f') { for (let x = 0; x < n[2]; x++) set(n[0] + x, n[1] + (k === 'm' ? 1 : 0), [40, 0, 20]); set(n[0] - 1, n[1] + (k === 'm' ? 0 : 1), [40, 0, 20]); set(n[0] + n[2], n[1] + (k === 'm' ? 0 : 1), [40, 0, 20]); }
    }
    if (outline) {
      const out = g.slice();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!g[y * N + x]) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const c = g[Y * N + X]; if (c) { out[y * N + x] = mix(c, DARK, .78); break; } }
      }
      return out;
    }
    return g;
  }
  const cache = {};
  function url(src, N, outline) {
    const key = src + '|' + N + outline; if (cache[key]) return cache[key];
    const g = raster(src, N, outline), n = N || 32, cv = document.createElement('canvas'); cv.width = cv.height = n;
    const c = cv.getContext('2d'), im = c.createImageData(n, n);
    g.forEach((p, i) => { if (p) { im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255; } });
    c.putImageData(im, 0, 0); return cache[key] = cv.toDataURL();
  }

  const ENEMY = {
    goofball: 'r 2 4 28 24 fff;s 3 5 26 4 15d;s 25 6 3 2 e42;q 11 15 2 3 000;q 21 15 2 3 000;l 9 21 12 24 000 2;l 12 24 20 24 000 2;l 20 24 23 21 000 2',
    banjo: 'e 16 21 9 9 83c;e 16 11 9 8 94d;e 7 10 3 3 83c;e 25 10 3 3 83c;e 16 14 6 5 dbe;y 12 7;y 17 7;m 13 15 6;e 23 24 5 5 c83;l 21 22 29 12 642 2;s 22 22 3 3 210;e 11 29 4 2 dbe;e 20 29 4 2 dbe',
    clipsy: 'l 11 28 11 6 99a 2;l 11 6 14 3 99a 2;l 14 3 18 3 99a 2;l 18 3 21 6 99a 2;l 21 6 21 24 99a 2;l 21 24 18 27 99a 2;l 18 27 15 24 99a 2;l 15 24 15 12 99a 2;Y 7 7;Y 17 7;l 8 4 12 5 222 1;l 18 5 23 3 222 1',
    iluvyou: 'r 3 9 26 18 fed;l 3 9 16 19 a86 1;l 28 9 16 19 a86 1;e 11 12 5 5 e24;e 21 12 5 5 e24;t 6,13 26,13 16,25 e24;s 9 9 2 2 fbc;y 11 12;y 18 12;m 14 18 4',
    melinda: 'e 16 11 8 8 fc9;t 6,12 7,3 16,1 25,3 26,12 22,7 10,7 a31;r 5 8 3 14 a31;r 24 8 3 14 a31;y 12 10;y 18 10;m 14 16 4;r 9 19 14 11 38c;r 11 22 10 7 fff;l 11 22 16 26 888 1;l 20 22 16 26 888 1',
    blastoff: 'e 16 20 7 9 d33;t 9,16 23,16 16,3 eee;r 12 17 8 7 9cf;y 12 18;y 17 18;t 9,22 3,30 10,28 a22;t 22,22 29,30 21,28 a22;e 16 29 4 3 fa2;q 16 29 2 2 ff8',
    sassy: 'e 7 26 6 4 d4a;e 14 24 6 5 e5b;e 20 20 6 6 d4a;e 21 11 8 8 f6c;Y 15 7;Y 21 7;s 15 7 5 1 72a;s 22 7 5 1 72a;q 21 16 3 2 b02;l 16 3 13 0 a28 1;l 25 3 28 0 a28 1',
    stormy: 'e 10 12 8 7 778;e 20 10 9 8 889;e 25 14 6 5 778;e 6 15 5 4 778;y 12 9;y 19 9;f 14 15 6;t 13,19 20,19 16,24 20,24 11,32 14,25 11,25 fd2;l 6 21 4 26 5af 1;l 25 21 23 26 5af 1',
    crimson: 'e 16 15 11 12 c11;r 10 24 12 6 b11;Y 8 12;Y 18 12;s 9 11 5 2 500;s 19 11 5 2 500;s 15 19 2 3 400;s 11 25 2 4 fff;s 15 25 2 4 fff;s 19 25 2 4 fff',
    cascadia: 's 2 2 28 20 001;s 4 4 4 1 ccc;s 10 4 7 1 ccc;s 4 7 9 1 ccc;s 5 10 3 1 ccc;y 11 11;y 18 11;q 16 18 3 2 f55;s 4 25 1 4 ccc;s 9 23 1 3 ccc;s 14 27 1 4 ccc;s 20 24 1 4 ccc;s 26 26 1 4 ccc',
    ambulunch: 'r 2 10 19 15 fff;r 21 14 9 11 eee;s 23 16 5 4 7bf;s 9 12 4 10 e22;s 6 15 10 4 e22;r 9 6 6 4 39f;e 8 26 4 4 333;e 24 26 4 4 333;q 8 26 1 1 ccc;q 24 26 1 1 ccc',
    doodler: 'e 16 13 8 8 fc9;t 5,8 27,8 20,5 11,5 24a;r 11 1 10 6 24a;l 20 1 26 0 fff 2;y 12 10;y 18 10;m 13 17 7;r 8 21 16 10 c33;s 15 21 2 10 fff;l 24 24 30 14 fc3 2;p 30 13 222',
    memez: 'r 5 9 20 14 f9b;s 7 11 16 10 fcd;s 9 13 2 2 e38;s 15 12 2 2 e38;s 12 18 2 2 e38;e 24 17 7 6 999;t 18,14 19,8 22,12 999;t 27,12 30,8 31,14 999;y 21 15;y 26 15;m 23 20 3;s 0 11 5 2 f33;s 0 13 5 2 fb2;s 0 15 5 2 3d3;s 0 17 5 2 39f;s 0 19 5 2 a3f;r 8 23 3 4 999;r 19 24 3 4 999',
    wannasob: 'l 10 15 10 8 bbb 2;l 10 8 13 4 bbb 2;l 13 4 18 4 bbb 2;l 18 4 21 8 bbb 2;l 21 8 21 15 bbb 2;r 5 14 22 16 c22;y 10 18;y 19 18;f 13 26 6;s 11 22 1 5 7cf;s 20 22 1 5 7cf',
    cybercop: 'e 16 15 8 9 fb8;r 6 4 20 6 237;t 4,11 28,11 24,8 8,8 124;e 16 6 3 3 fd3;r 8 12 7 4 111;r 17 12 7 4 111;r 14 13 4 2 111;s 12 18 8 2 632;f 14 21 4;r 7 24 18 7 237;s 10 26 3 3 fd3',
    toolbartom: 'r 1 9 30 14 ddd;s 3 11 6 4 f55;s 10 11 6 4 5b5;s 17 11 6 4 55f;s 24 11 5 4 fb3;y 8 17;y 20 17;m 13 19 5;l 6 23 4 30 888 2;l 24 23 27 30 888 2;s 1 7 30 2 36c',
    gaitor: 'e 11 19 10 7 393;r 12 14 19 5 4a4;r 12 22 19 5 393;s 14 19 1 2 fff;s 18 19 1 2 fff;s 22 19 1 2 fff;s 26 19 1 2 fff;s 16 21 1 1 fff;s 20 21 1 1 fff;s 24 21 1 1 fff;Y 7 9;Y 14 9;p 29 14 121;t 1,16 5,11 6,18 282;t 3,26 0,20 7,22 282',
    komet: 'l 2 30 17 15 f72 3;l 2 23 14 13 fb3 2;l 10 30 20 18 fb3 2;e 21 11 9 9 fd4;y 17 8;y 23 8;m 18 14 6;t 14,2 16,6 12,7 fa2',
    sheep: 'e 14 17 11 9 eee;e 7 12 4 4 fff;e 13 9 5 4 fff;e 19 11 4 4 fff;e 25 14 5 6 433;y 22 11;y 26 11;m 24 17 3;r 8 25 3 5 433;r 17 25 3 5 433;q 19 12 2 1 433',
    nekko: 't 7,13 8,2 14,8 fff;t 19,8 25,2 26,13 fff;e 16 14 10 8 fff;e 16 25 8 6 fff;y 11 11;y 19 11;s 15 16 2 1 f8a;m 14 18 4;l 24 27 29 20 fff 2;l 3 14 8 15 888 1;l 24 15 29 14 888 1;s 10 29 4 2 ddd;s 18 29 4 2 ddd',
    grover: 'e 16 14 9 9 db6;e 6 14 4 8 a72;e 26 14 4 8 a72;e 16 19 6 5 fec;q 16 17 3 2 222;y 11 10;y 18 10;q 16 24 2 3 f68;r 9 25 14 3 d22;s 15 27 3 3 fd3;e 16 31 9 3 db6',
    merlyn: 't 6,12 26,12 18,0 33b;p 15 8 ff3;p 19 5 ff3;p 12 10 ff3;r 4 11 24 3 22a;e 16 17 7 6 fc9;t 8,19 24,19 16,31 eee;y 12 14;y 18 14;m 14 20 4;l 27 31 28 15 852 2;q 28 13 3 3 6ef',
    peety: 'e 15 18 8 10 2b3;e 16 9 8 7 3c4;t 20,8 29,11 20,15 fa2;Y 12 5;t 7,15 12,16 10,27 27d;t 11,26 18,26 15,32 d22;t 10,3 16,0 18,4 e33;s 11 29 3 2 f93;s 17 29 3 2 f93',
    genie: 't 10,18 22,18 17,31 48d;e 16 20 9 5 59e;e 16 10 7 7 5af;y 12 8;y 18 8;m 13 14 6;r 12 1 8 4 fc3;e 16 2 2 2 d22;e 6 20 3 4 59e;e 26 20 3 4 59e;r 8 17 16 2 fc3',
    dot: 'e 16 16 13 13 e22;Y 8 10;Y 18 10;q 16 22 5 3 400;q 16 24 3 1 f77',
    bawb: 'e 16 16 13 13 fd2;r 5 11 10 8 222;r 17 11 10 8 222;s 7 13 6 4 cef;s 19 13 6 4 cef;s 15 13 2 2 222;q 10 15 1 1 000;q 22 15 1 1 000;l 10 22 14 25 820 1;l 14 25 19 25 820 1;l 19 25 23 21 820 1;t 11,31 21,31 16,27 e33',
    norbert: 'r 5 3 22 27 fc2;s 7 5 18 5 222;e 16 16 7 6 fc9;r 9 13 6 4 fff;r 17 13 6 4 fff;s 11 14 2 2 000;s 19 14 2 2 000;f 13 20 6;r 8 24 16 4 d22;s 9 6 14 1 fc2;s 9 8 9 1 fc2',
    mcafraid: 't 4,4 28,4 28,18 16,31 4,18 c12;t 7,7 25,7 25,17 16,27 7,17 fff;Y 8 9;Y 17 9;q 16 21 3 3 400;s 3 18 2 3 7cf;s 27 14 2 3 7cf',
    spysherrif: 'e 16 15 8 8 fc9;r 9 2 14 6 963;r 2 8 28 3 852;y 12 12;y 18 12;s 10 18 5 2 531;s 17 18 5 2 531;r 7 23 18 8 a52;t 16,21 18,25 22,25 19,28 20,31 16,29 12,31 13,28 10,25 14,25 fd3',
    anti2009: 't 3,5 16,1 29,5 27,20 16,31 5,20 2a4;t 16,3 27,6 25,19 16,28 fb2;l 10 15 14 20 fff 3;l 14 20 23 9 fff 3;q 27 26 4 4 e22;s 26 23 2 4 fff;s 26 28 2 1 fff',
    bluey: 'r 2 3 28 20 ccb;s 4 5 24 16 00a;y 9 8;y 19 8;f 12 17 8;s 7 14 4 1 fff;s 21 14 4 1 fff;r 12 23 8 3 bba;r 7 26 18 4 ccb',
    harry: 'r 6 2 20 3 a73;r 6 27 20 3 a73;t 8,5 24,5 17,16 15,16 cef;t 15,16 17,16 24,27 8,27 cef;t 11,9 21,9 16,16 fc4;t 16,20 23,27 9,27 fc4;y 11 21;y 18 21;m 14 25 4',
    churnobble: 'r 7 4 18 25 dc2;r 6 8 20 2 998;r 6 23 20 2 998;e 16 15 6 6 222;t 16,15 12,10 20,10 dc2;t 16,15 10,18 13,21 dc2;t 16,15 22,18 19,21 dc2;e 10 4 4 3 5f4;e 17 3 5 3 5f4;s 22 5 2 7 5f4;s 9 6 2 5 5f4',
    mikey: 'e 16 14 8 9 edc;e 16 5 9 5 cba;y 12 11;y 18 11;s 15 15 2 3 baa;m 13 20 6;r 8 24 16 7 edc;e 5 23 5 5 b74;q 3 21 1 1 e22;q 7 21 1 1 28f;q 5 25 1 1 fd2;l 24 26 29 14 852 2;s 28 11 3 3 e4a',
    stoney: 'r 4 8 24 20 998;r 7 4 18 6 aa9;y 9 13;y 20 13;s 8 12 6 2 776;s 18 12 6 2 776;r 14 15 4 6 bba;s 10 23 12 2 554;l 6 24 9 27 776 1;l 23 9 26 13 776 1',
    annaball: 'e 16 17 12 12 ce3;l 6 11 12 17 fff 1;l 12 17 11 27 fff 1;l 26 11 20 17 fff 1;l 20 17 21 27 fff 1;y 12 13;y 18 13;m 14 20 5;r 6 6 20 3 f6a',
    subeight: 'e 14 20 11 8 889;e 23 15 7 6 99a;e 19 8 4 4 99a;e 27 8 3 3 99a;q 19 8 2 2 fab;s 22 13 2 2 f11;s 27 13 2 2 f11;p 30 17 f8a;l 4 22 0 29 f9a 2;s 23 19 2 2 fff;s 9 27 4 2 f9a;s 18 27 4 2 f9a',
    conflicker: 'e 6 26 5 5 e83;e 12 21 5 5 f94;e 18 23 5 5 e83;e 23 18 5 5 f94;e 23 9 7 7 fa5;Y 17 5;Y 23 5;q 23 14 3 1 511;l 19 3 16 0 a51 1;l 27 3 30 0 a51 1',
    horsey: 'r 4 15 18 9 b73;t 17,16 21,4 28,6 30,12 24,12 23,18 b73;t 16,15 20,3 21,8 18,17 531;y 23 6;r 5 24 3 5 852;r 18 24 3 5 852;e 6 30 2 2 333;e 20 30 2 2 333;r 8 11 7 4 e22;s 11 9 1 15 fd3;l 4 16 1 22 531 2;r 9 17 5 4 531',
    infant: 'e 16 10 9 9 fc9;y 12 8;y 18 8;m 13 14 6;e 16 22 7 6 fc9;r 9 24 14 5 fff;l 9 20 3 15 fc9 2;l 23 20 29 15 fc9 2;r 9 28 4 3 fc9;r 19 28 4 3 fc9;l 15 2 18 0 963 1',
    gerbil: 'e 16 19 9 10 d94;e 16 22 5 6 fec;e 9 7 4 4 d94;e 23 7 4 4 d94;q 9 7 2 2 fab;q 23 7 2 2 fab;e 16 11 8 7 d94;y 12 9;y 18 9;s 15 13 2 1 f58;s 14 15 4 2 fff;l 8 17 3 11 d94 2;l 23 17 28 11 d94 2',
    monkey: 'e 16 15 11 11 852;e 5 14 4 4 852;e 27 14 4 4 852;q 5 14 2 2 eb8;q 27 14 2 2 eb8;e 16 18 8 7 eb8;e 12 12 4 4 eb8;e 20 12 4 4 eb8;y 11 10;y 18 10;s 14 16 1 1 531;s 17 16 1 1 531;m 11 20 10;t 13,4 19,4 16,0 852',
    millionth: 'r 1 7 30 19 ff3;s 2 8 28 3 e2e;s 2 22 28 3 e2e;e 16 16 8 7 fc9;y 12 13;y 18 13;q 16 20 4 2 811;s 13 19 6 1 fff;r 10 3 12 7 222;r 7 9 18 2 222;s 10 7 12 2 e22',
    toasties: 't 1,14 11,6 12,18 fff;t 31,14 21,6 20,18 fff;r 9 10 14 15 bbc;r 11 5 10 7 c84;s 13 6 6 3 eb6;y 12 14;y 17 14;m 14 20 4;s 22 15 2 4 333',
    pipes: 'r 2 4 8 6 2b2;r 10 5 12 5 3c3;r 17 3 8 9 2b2;r 18 12 6 10 3c3;r 15 20 12 5 2b2;r 4 18 12 8 3c3;r 3 10 5 9 2b2;y 18 6;y 22 6;e 21 28 3 3 5bf',
    runningguy: 'e 20 6 5 5 fd2;l 18 11 14 20 fd2 4;l 14 20 21 25 fd2 3;l 21 25 19 31 fd2 2;l 14 21 9 26 fd2 3;l 9 26 2 25 fd2 2;l 18 13 25 17 fd2 2;l 25 17 29 13 fd2 2;l 16 13 9 13 fd2 2;l 9 13 7 18 fd2 2',
    sticky: 'r 3 6 26 22 eee;r 6 8 20 15 ddd;y 11 12;y 18 12;q 16 19 4 2 622;l 8 23 6 31 6d4 2;l 15 23 15 29 6d4 2;l 23 23 25 31 6d4 2;s 3 22 26 2 6d4',
    junkton: 't 9,31 23,31 20,19 12,19 223;t 13,20 19,20 16,29 fff;t 15,21 17,21 16,28 c28;e 16 11 7 8 fff;t 8,8 24,8 23,2 18,0 10,2 111;r 7 8 8 6 f6b;r 17 8 8 6 fd2;s 15 10 2 1 222;s 8 9 2 2 fff;s 18 9 2 2 fff;t 15,12 31,17 15,17 fdc;l 15 17 29 17 a67 1;s 11 17 10 2 111;s 12 17 1 1 fff;s 14 17 1 1 fff;s 16 17 1 1 fff;s 18 17 1 1 fff;q 9 15 1 1 f8a;q 22 17 1 1 f8a;l 9 22 2 17 223 2;l 22 22 29 26 223 2;r 1 14 3 3 fff;r 28 25 3 3 fff',
    fieldsweeper: 'r 3 2 26 28 bbb;r 5 4 22 7 999;s 6 5 6 5 300;s 20 5 6 5 300;s 8 6 1 3 f22;s 23 6 1 3 f22;e 16 7 3 3 fd2;e 16 20 7 7 222;s 15 11 2 18 222;s 7 19 18 2 222;l 10 14 22 26 222 2;l 22 14 10 26 222 2;y 11 17;y 18 17;f 14 23 5',
    chainletter: 'r 7 2 18 18 ffc;s 10 5 12 1 999;s 10 8 9 1 999;y 11 10;y 18 10;f 14 16 4;e 8 24 5 4 999;q 8 24 2 1 333;e 16 26 5 4 aaa;q 16 26 2 1 333;e 24 24 5 4 999;q 24 24 2 1 333',
  };
  const ICON = {
    computer: 'r 3 3 26 19 dcc;s 6 6 20 13 26c;s 6 6 20 4 6af;s 7 15 9 3 4b3;r 12 22 8 3 bba;r 6 25 20 4 dcc;s 21 26 3 1 3c3',
    docs: 'r 3 8 26 19 ec5;r 3 5 11 5 ec5;r 9 2 13 15 fff;s 11 5 8 1 78a;s 11 8 9 1 78a;s 11 11 7 1 78a;r 3 14 26 14 fd6',
    bin: 't 6,8 26,8 23,30 9,30 cde;e 16 8 11 3 eff;q 16 8 8 2 9ab;l 11 13 12 26 9bc 1;l 16 13 16 26 9bc 1;l 21 13 20 26 9bc 1;t 13,20 19,20 16,15 2a4',
    binfull: 't 6,10 26,10 23,30 9,30 cde;e 12 7 5 5 fff;e 20 7 5 5 eee;e 16 5 4 4 ffc;e 16 10 11 2 eff;l 11 14 12 26 9bc 1;l 20 14 19 26 9bc 1;t 13,21 19,21 16,16 2a4',
    web: 'e 16 16 11 11 49e;q 16 16 6 6 eff;s 8 15 17 3 49e;s 20 19 8 3 fff;l 3 23 27 6 fc3 2',
    mail: 'r 3 8 26 18 fff;l 3 8 16 18 78a 1;l 28 8 16 18 78a 1;l 3 25 12 16 bbc 1;l 28 25 20 16 bbc 1;q 25 24 5 5 49e;s 23 23 4 2 fff',
    note: 'r 6 3 20 26 fff;r 6 3 20 4 49d;s 9 11 14 1 88a;s 9 14 12 1 88a;s 9 17 14 1 88a;s 9 20 9 1 88a;l 20 28 28 16 fb3 2',
    paint: 'e 14 19 12 9 ec9;q 8 17 2 2 e22;q 13 14 2 2 2b3;q 19 15 2 2 25e;q 9 23 2 2 fd2;q 18 23 3 2 a73;l 18 18 28 3 852 2;s 27 1 3 4 223',
    folder: 'r 3 6 12 6 ec5;r 3 9 26 18 fd6;s 4 13 24 1 fff',
    player: 'e 16 16 13 13 36c;e 16 16 9 9 eef;t 13,10 23,16 13,22 f82;q 7 8 2 2 7f7',
    calc: 'r 6 2 20 28 bcd;r 9 5 14 5 dfd;s 9 13 3 3 fff;s 14 13 3 3 fff;s 19 13 3 3 e55;s 9 18 3 3 fff;s 14 18 3 3 fff;s 19 18 3 3 e55;s 9 23 3 3 fff;s 14 23 3 3 fff;s 19 23 3 3 58e',
    cmd: 'r 2 5 28 22 ccc;s 3 6 26 3 24b;s 4 10 24 15 000;s 6 13 2 1 fff;s 8 14 1 1 fff;s 6 15 2 1 fff;s 11 15 5 1 fff',
    control: 'r 3 5 26 21 dee;s 5 8 22 2 49d;s 6 13 4 4 e73;s 13 13 4 4 4b4;s 20 13 4 4 47d;s 6 20 4 4 fc3;s 13 20 4 4 a5c;l 19 28 29 17 888 3',
    shield: 't 4,4 16,1 28,4 26,20 16,31 6,20 d33;t 16,3 26,6 24,19 16,28 fc3;t 6,6 16,3 16,16 6,16 48d;t 16,16 25,16 16,28 4b4',
    printer: 'r 8 2 16 10 fff;r 3 11 26 11 ccb;s 23 14 3 2 3c3;r 7 19 18 10 fff;s 10 22 12 1 88a;s 10 25 9 1 88a',
    clock: 'e 16 16 13 13 38c;q 16 16 10 10 fff;l 16 16 16 8 222 2;l 16 16 21 19 222 2;s 15 15 3 3 d22',
    volume: 'r 4 12 6 9 889;t 10,16 18,5 18,28 aab;l 22 10 24 16 58d 2;l 24 16 22 22 58d 2;l 26 7 29 16 58d 2;l 29 16 26 25 58d 2',
    mine: 'r 2 2 28 28 bbb;e 16 16 8 8 222;s 15 5 2 22 222;s 5 15 22 2 222;s 12 12 3 3 fff',
    disk: 'r 3 9 26 15 bbc;s 5 12 22 3 99a;s 23 19 3 2 3d3;e 9 20 3 3 dde;r 3 24 26 3 99a',
    floppy: 'r 4 3 24 26 236;r 9 3 14 9 ccd;s 17 5 3 5 236;r 7 16 18 13 fff;s 9 19 14 1 d55;s 9 22 14 1 99b;s 9 25 14 1 99b',
    cd: 'e 16 16 14 14 ccd;q 11 10 5 3 cfe;q 21 22 5 3 fcf;q 16 16 5 5 99a;q 16 16 3 3 eef',
    phone: 'r 5 15 22 13 dcb;e 7 10 5 4 dcb;e 25 10 5 4 dcb;r 6 7 20 5 dcb;s 11 18 2 2 555;s 15 18 2 2 555;s 19 18 2 2 555;s 11 22 2 2 555;s 15 22 2 2 555;s 19 22 2 2 555',
    chat: 'e 11 9 5 5 5b5;t 3,27 19,27 16,15 6,15 4a4;e 22 12 5 5 59e;t 14,30 30,30 27,18 17,18 48d',
    word: 'r 7 2 20 28 fff;s 11 7 13 1 88b;s 11 11 13 1 88b;s 11 15 13 1 88b;r 2 15 14 13 25b;l 4 18 6 24 fff 1;l 6 24 9 19 fff 1;l 9 19 11 24 fff 1;l 11 24 13 18 fff 1',
    sheet: 'r 7 2 20 28 fff;s 10 8 14 1 9b9;s 10 13 14 1 9b9;s 10 18 14 1 9b9;s 17 5 1 20 9b9;r 2 15 14 13 2a4;l 5 18 12 25 fff 1;l 12 18 5 25 fff 1',
    photo: 'r 3 5 26 22 fff;s 5 7 22 18 7cf;q 22 11 3 3 fe4;t 5,25 13,13 21,25 3a4;t 15,25 21,17 27,25 2b3',
    help: 'e 16 16 13 13 47d;l 12 10 16 8 fff 3;l 16 8 20 11 fff 3;l 20 11 15 17 fff 3;s 15 20 3 1 fff;s 15 23 3 3 fff',
    power: 'r 2 2 28 28 d42;l 9 11 7 16 fff 2;l 7 16 10 22 fff 2;l 10 22 16 24 fff 2;l 16 24 21 22 fff 2;l 21 22 24 16 fff 2;l 24 16 21 11 fff 2;s 15 6 3 10 fff',
    user: 'r 2 2 28 28 7bf;e 16 13 6 7 fc9;t 9,10 23,10 20,4 12,4 852;e 16 29 11 8 e73',
    search: 'e 12 12 9 9 47a;q 12 12 6 6 cef;l 19 19 28 28 b73 3',
    key: 'e 9 11 7 7 fc3;q 8 10 2 2 850;l 13 15 27 28 fc3 3;l 23 27 27 23 fc3 2;l 18 23 21 20 fc3 2',
    zip: 'r 3 6 12 6 ec5;r 3 9 26 18 fd6;s 15 9 2 18 888;s 14 11 4 1 444;s 14 14 4 1 444;s 14 17 4 1 444;r 13 20 6 4 ccc',
    warn: 't 1,29 31,29 16,1 fd2;s 15 10 3 10 111;s 15 23 3 3 111',
    error: 'e 16 16 14 14 d22;l 10 10 20 20 fff 3;l 20 10 10 20 fff 3',
    info: 'e 16 14 13 12 fff;t 18,24 24,23 22,31 fff;s 15 7 3 3 25c;s 15 12 3 9 25c',
    question: 'e 16 14 13 12 fff;t 18,24 24,23 22,31 fff;l 12 8 16 6 25c 2;l 16 6 20 9 25c 2;l 20 9 16 14 25c 2;s 16 14 2 3 25c;s 16 19 2 2 25c',
    exe: 'r 3 5 26 22 eee;s 4 6 24 4 25c;s 7 13 8 6 9bd;s 18 13 7 1 888;s 18 16 7 1 888;s 7 22 18 1 888',
    txt: 'r 6 2 20 28 fff;s 9 7 14 1 77a;s 9 10 11 1 77a;s 9 13 14 1 77a;s 9 16 13 1 77a;s 9 19 14 1 77a;s 9 22 8 1 77a',
    mp3: 'r 6 2 20 28 fff;e 12 23 3 3 36c;e 21 21 3 3 36c;s 14 9 2 14 36c;s 23 7 2 14 36c;l 14 8 24 6 36c 3',
    jpg: 'r 6 2 20 28 fff;s 8 6 16 14 7cf;t 8,20 14,11 20,20 3a4;q 20 9 2 2 fe4',
    reg: 'r 4 14 11 11 49d;r 15 14 11 11 5be;r 9 4 11 11 6cf;r 20 3 7 7 8df',
    globe: 'e 16 16 13 13 38d;t 7,8 15,5 17,13 10,17 3b4;t 17,16 25,13 24,23 18,25 3b4;q 11 22 3 2 3b4',
    add: 'r 3 12 20 16 b85;s 3 12 20 3 da7;e 24 9 8 8 dde;q 24 9 2 2 889',
    taskmgr: 'r 2 4 28 24 dcc;s 4 7 24 15 031;l 5 18 10 12 3f3 1;l 10 12 14 17 3f3 1;l 14 17 20 9 3f3 1;l 20 9 27 14 3f3 1;r 10 24 12 3 bba',
    plug: 'r 9 12 14 10 86c;s 12 6 2 6 ccc;s 18 6 2 6 ccc;r 13 22 6 4 548;l 15 26 15 31 333 2',
    film: 'r 3 6 26 20 222;s 5 8 2 2 fff;s 9 8 2 2 fff;s 13 8 2 2 fff;s 17 8 2 2 fff;s 21 8 2 2 fff;s 25 8 2 2 fff;s 5 22 2 2 fff;s 9 22 2 2 fff;s 13 22 2 2 fff;s 17 22 2 2 fff;s 21 22 2 2 fff;s 25 22 2 2 fff;s 5 12 22 8 7bf',
    mic: 'e 16 9 5 7 99a;r 11 9 10 9 99a;l 8 14 11 21 666 2;l 11 21 20 21 666 2;l 20 21 23 14 666 2;s 15 22 3 6 666;r 10 28 12 2 666',
    wrench: 'l 9 23 22 10 99a 4;e 24 8 6 6 aab;q 27 5 3 3 000;e 8 24 5 5 aab;q 7 25 2 2 555',
    vault: 'r 3 3 26 26 889;e 16 16 9 9 bbc;q 16 16 4 4 556;s 15 8 2 16 556;s 8 15 16 2 556;s 26 8 3 4 444;s 26 20 3 4 444',
    trophy: 'e 16 9 9 9 fc3;s 7 2 18 4 fc3;r 14 17 4 7 da2;r 9 24 14 5 852;l 5 5 4 11 fc3 2;l 26 5 27 11 fc3 2',
    heart: 'e 10 11 7 7 e23;e 22 11 7 7 e23;t 4,13 28,13 16,29 e23;s 7 7 3 3 fbc',
    heartoff: 'e 10 11 7 7 556;e 22 11 7 7 556;t 4,13 28,13 16,29 556',
    logo: 't 2,8 14,4 15,15 3,17 e52;t 17,5 30,9 29,18 17,15 6b3;t 3,19 15,17 15,28 6,26 48d;t 17,17 28,20 25,31 17,28 fc3;s 8 28 2 3 48d;s 21 29 2 3 fc3',
    eye: 'e 16 16 14 9 fff;e 16 16 7 7 39c;q 16 16 3 3 000;s 13 12 2 2 fff',
    bolt: 't 18,1 6,18 14,18 11,31 26,13 17,13 fd2',
    chip: 'r 6 6 20 20 363;r 11 11 10 10 222;s 2 9 4 2 cc8;s 2 15 4 2 cc8;s 2 21 4 2 cc8;s 26 9 4 2 cc8;s 26 15 4 2 cc8;s 26 21 4 2 cc8',
  };
  const ARROW = ['X', 'XX', 'XoX', 'XooX', 'XoooX', 'XooooX', 'XoooooX', 'XooooooX', 'XoooooooX', 'XooooooooX', 'XoooooXXXXX', 'XooXooX', 'XoX XooX', 'XX  XooX', 'X    XooX', '     XooX', '      XooX', '      XooX', '       XX'];
  const HAND = ['     XX', '    XooX', '    XooX', '    XooX', '    XooXXX', '    XooXooXXX', '    XooXooXooXX', '    XooXooXooXoX', 'XXX XooooooooXooX', 'XooXXoooooooooooX', 'XoooXoooooooooooX', ' XooXoooooooooooX', '  XoooooooooooooX', '  XooooooooooooX', '   XoooooooooooX', '   XooooooooooX', '    XoooooooooX', '    XooooooooX', '    XXXXXXXXXX'];
  function ascii(rows) { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== ' ') { c.fillStyle = ch === 'X' ? '#000' : '#fff'; c.fillRect(x, y, 1, 1); } })); return cv.toDataURL(); }
  const enemy = id => url(ENEMY[id]), icon = id => url(ICON[id] || ICON.exe);
  const img = (u, size = 32, cls = '') => `<img class="px ${cls}" draggable="false" alt="" src="${u}" width="${size}" height="${size}">`;

  // Wallpapers: painted once into a small canvas with a 16-bit style dither.
  function wallpaper(kind = 'hill', W = 960, H = 540) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const grad = (...st) => { const g = c.createLinearGradient(0, 0, 0, H); st.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
    const cloud = (x, y, w, a) => { for (let i = 0; i < 260; i++) { const u = (R() + R() + R()) / 1.5 - 1, h = Math.exp(-u * u * 3.2) * (.75 + .25 * Math.sin(u * 9 + x)), px = x + u * w * .62, py = y + w * .07 - R() * R() * w * .24 * h, r = w * (.018 + R() * .07) * (.45 + h * .7); const g = c.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,255,255,${a * .62})`); g.addColorStop(.5, `rgba(250,252,255,${a * .3})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(px - r, py - r * .7, r * 2, r * 1.5); } };
    const hill = (f, top, bot) => { c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 4) c.lineTo(x, f(x / W) * H); c.lineTo(W, H); const g = c.createLinearGradient(0, H * .5, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fill(); };
    if (kind === 'hill') {
      c.fillStyle = grad([0, '#2a62cc'], [.35, '#5c92e4'], [.62, '#b9d4f4']); c.fillRect(0, 0, W, H);
      cloud(W * .24, H * .17, 330, .3); cloud(W * .68, H * .1, 420, .28); cloud(W * .88, H * .3, 300, .32); cloud(W * .47, H * .38, 260, .22); cloud(W * .1, H * .42, 220, .22);
      hill(x => .66 - .05 * Math.sin(x * 4 + 2.6), '#6f9a86', '#5c8a60');
      hill(x => .73 - .19 * Math.exp(-((x - .68) ** 2) / .075) - .03 * Math.sin(x * 5), '#8cc63c', '#3c7a14');
      for (let i = 0; i < 9000; i++) { const x = R(), top = .73 - .19 * Math.exp(-((x - .68) ** 2) / .075) - .03 * Math.sin(x * 5), y = top + R() * (1 - top); c.fillStyle = R() > .5 ? 'rgba(200,240,90,.16)' : 'rgba(20,70,10,.16)'; c.fillRect(x * W, y * H, 2 + y * 3, 1); }
      for (let i = 0; i < 9; i++) { const x = W * (.1 + R() * .8), y = H * (.9 + R() * .08); c.fillStyle = 'rgba(255,230,60,.8)'; c.fillRect(x, y, 2, 2); }
      const g = c.createRadialGradient(0, H * 1.1, 0, 0, H * 1.1, W * .62); g.addColorStop(0, 'rgba(10,50,10,.5)'); g.addColorStop(1, 'rgba(10,50,10,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 4) c.lineTo(x, (.73 - .19 * Math.exp(-((x / W - .68) ** 2) / .075) - .03 * Math.sin(x / W * 5)) * H); c.lineTo(W, H); c.fill();
    } else if (kind === 'beach') {
      c.fillStyle = grad([0, '#1858b8'], [.4, '#8cc8f4'], [.45, '#1488b0'], [.7, '#58d0c8'], [.72, '#f4e4b0'], [1, '#e0c080']); c.fillRect(0, 0, W, H); cloud(W * .7, H * .2, 300, .3);
      c.strokeStyle = '#6a4420'; c.lineWidth = 14; c.beginPath(); c.moveTo(W * .2, H); c.quadraticCurveTo(W * .2, H * .5, W * .32, H * .25); c.stroke();
      c.strokeStyle = '#2a8a30'; c.lineWidth = 9; for (let i = 0; i < 9; i++) { const a = i * .72; c.beginPath(); c.moveTo(W * .32, H * .25); c.quadraticCurveTo(W * .32 + Math.cos(a) * 60, H * .15, W * .32 + Math.cos(a) * 130, H * .25 + Math.sin(a) * 50 + 30); c.stroke(); }
    } else if (kind === 'moon') {
      c.fillStyle = grad([0, '#180820'], [.6, '#a83820'], [.75, '#f08838']); c.fillRect(0, 0, W, H); c.fillStyle = '#f8ecc8'; c.beginPath(); c.arc(W * .65, H * .35, 75, 0, 7); c.fill();
      hill(x => .72 - .08 * Math.abs(Math.sin(x * 7)), '#642010', '#2c0c08'); hill(x => .86 - .04 * Math.sin(x * 9), '#401408', '#180404');
    } else if (kind === 'autumn') {
      c.fillStyle = grad([0, '#a8c0c8'], [.5, '#f0d8a0'], [1, '#b06020']); c.fillRect(0, 0, W, H);
      for (let i = 0; i < 9; i++) { const x = W * (i + .5) / 9 + (R() - .5) * 40; c.fillStyle = '#4a2c18'; c.fillRect(x, H * .35, 12, H * .5); for (let j = 0; j < 60; j++) { c.fillStyle = ['#e07818', '#d04010', '#f0b020'][R() * 3 | 0]; c.beginPath(); c.arc(x + (R() - .5) * 150, H * .32 + (R() - .5) * 150, 9 + R() * 10, 0, 7); c.fill(); } }
      for (let i = 0; i < 500; i++) { c.fillStyle = ['#e07818', '#d04010', '#f0b020'][R() * 3 | 0]; c.fillRect(R() * W, H * (.82 + R() * .18), 9, 4); }
    } else if (kind === 'fish') {
      c.fillStyle = grad([0, '#1890d0'], [1, '#042850']); c.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(200,240,255,.35)'; c.beginPath(); c.arc(R() * W, R() * H, 2 + R() * 9, 0, 7); c.fill(); }
      c.fillStyle = '#f88820'; c.beginPath(); c.ellipse(W * .5, H * .5, 130, 80, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(W * .38, H * .5); c.lineTo(W * .25, H * .34); c.lineTo(W * .25, H * .66); c.fill();
      c.fillStyle = '#fff'; c.fillRect(W * .47, H * .36, 26, H * .28); c.beginPath(); c.arc(W * .58, H * .46, 20, 0, 7); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(W * .585, H * .46, 10, 0, 7); c.fill();
    } else { c.fillStyle = '#008080'; c.fillRect(0, 0, W, H); }
    const im = c.getImageData(0, 0, W, H), d = im.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, t = (B[(y & 3) * 4 + (x & 3)] / 16 - .5) * 10; for (let k = 0; k < 3; k++) d[i + k] = Math.round((d[i + k] + t) / 10) * 10; }
    c.putImageData(im, 0, 0); return cv;
  }
  return {ENEMY, ICON, url, enemy, icon, img, wallpaper, arrow: ascii(ARROW), hand: ascii(HAND), hourglass: url(ENEMY.harry.replace(/;y.*$/, '')),
    eimg: (id, s, c) => img(enemy(id), s, c), iimg: (id, s, c) => img(icon(id), s, c)};
})();
