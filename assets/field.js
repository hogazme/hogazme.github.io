/* Header animation: Houston as a pixel grid, one cell per cluster of census block groups.
   A disturbance sweeps across, cells go down, and they recover at unequal speeds.
   The layout comes from block group centroids; the dynamics are simulated, not data. */
(function () {
    'use strict';

    var NC = 46, NR = 46;
    // Each entry is col * 1000 + row * 10 + weight (block groups in the cell, capped at 9).
    var RAW = [182,193,211,311,322,1051,1081,1161,1181,1191,1201,1211,1231,1241,1281,1301,1311,1325,1331,1351,2001,2021,2031,2081,2121,2191,2202,2214,2221,2231,2261,2291,2303,2314,2321,2391,3081,3101,3131,3161,3182,3191,3204,3214,3222,3241,3271,3311,3331,4001,4021,4041,4061,4151,4171,4182,4192,4202,4214,4221,4231,4271,4283,4292,4311,4331,5011,5031,5091,5111,5121,5141,5151,5161,5171,5183,5194,5201,5211,5221,5241,5251,5301,5311,5321,6011,6021,6091,6101,6121,6131,6142,6153,6162,6172,6181,6211,6231,6242,6251,6261,6271,6292,6301,6312,6322,7001,7031,7041,7051,7071,7081,7101,7111,7131,7145,7154,7162,7173,7181,7191,7201,7221,7233,7247,7254,7271,7281,7291,7303,7321,7421,8001,8021,8031,8082,8091,8101,8111,8122,8131,8143,8154,8164,8173,8202,8212,8223,8233,8246,8253,8264,8272,8281,8292,8301,8312,8361,9011,9031,9041,9052,9071,9081,9093,9101,9111,9124,9133,9142,9152,9161,9171,9181,9204,9216,9227,9236,9248,9255,9263,9273,9282,9292,9304,9313,9331,10071,10081,10093,10103,10113,10122,10133,10144,10151,10171,10205,10215,10229,10232,10245,10255,10269,10273,10281,10294,10304,10311,10331,11011,11021,11041,11051,11061,11071,11081,11092,11102,11113,11123,11137,11144,11161,11181,11192,11203,11219,11228,11236,11248,11257,11267,11271,11282,11292,11304,11312,12021,12041,12072,12083,12093,12102,12111,12122,12131,12143,12152,12162,12172,12185,12196,12205,12216,12225,12239,12249,12259,12266,12273,12281,12293,12304,12312,12321,13002,13011,13031,13051,13075,13082,13093,13103,13111,13132,13143,13154,13161,13174,13187,13198,13204,13214,13229,13238,13247,13256,13267,13275,13281,13294,13304,13313,13321,13331,13341,13451,14003,14011,14021,14041,14062,14072,14082,14094,14106,14113,14124,14133,14142,14153,14164,14174,14186,14196,14205,14213,14229,14237,14248,14259,14269,14279,14283,14294,14302,14361,15002,15012,15021,15031,15041,15052,15061,15074,15082,15094,15104,15115,15122,15132,15145,15155,15164,15178,15183,15199,15205,15218,15229,15239,15249,15259,15268,15275,15283,15296,15302,15311,15321,15331,15391,15441,16001,16012,16024,16031,16041,16052,16062,16073,16083,16092,16102,16116,16123,16132,16143,16153,16166,16176,16187,16192,16203,16215,16228,16235,16247,16255,16267,16273,16283,16294,16304,16321,16331,16341,17001,17012,17021,17031,17051,17061,17075,17083,17093,17103,17112,17123,17135,17142,17151,17162,17172,17186,17197,17202,17213,17226,17239,17248,17257,17262,17273,17286,17293,17301,17321,18011,18022,18031,18041,18051,18061,18075,18081,18092,18114,18123,18135,18145,18155,18164,18175,18185,18195,18205,18218,18229,18238,18249,18255,18261,18271,18282,18292,18311,18341,19021,19031,19041,19053,19064,19071,19081,19091,19101,19115,19122,19134,19144,19152,19167,19174,19186,19199,19208,19216,19229,19236,19244,19256,19272,19281,19301,19311,19321,19381,20021,20063,20072,20111,20121,20132,20142,20154,20168,20177,20185,20199,20208,20214,20226,20239,20246,20257,20263,20273,20282,20302,20311,20321,20331,20351,20371,20431,21051,21061,21073,21091,21121,21133,21143,21154,21166,21174,21184,21193,21206,21214,21228,21235,21245,21257,21265,21275,21282,21311,21323,21331,22011,22051,22071,22081,22111,22134,22143,22154,22163,22175,22184,22195,22207,22213,22229,22236,22246,22254,22265,22271,22282,22291,22301,22311,22322,22351,22391,23021,23031,23084,23101,23122,23132,23141,23155,23165,23174,23182,23192,23208,23213,23229,23236,23246,23254,23266,23271,23291,23301,23312,23322,23331,23381,24001,24021,24051,24081,24092,24111,24122,24131,24151,24163,24172,24184,24201,24213,24223,24234,24247,24257,24268,24271,24283,24292,24301,24313,24322,24341,24351,24371,24381,24391,24411,24441,25041,25071,25092,25101,25111,25141,25151,25161,25172,25181,25191,25202,25212,25222,25241,25254,25264,25272,25281,25292,25301,25311,25321,25361,25383,25395,25421,26021,26031,26041,26051,26061,26072,26081,26091,26101,26111,26121,26131,26171,26191,26203,26214,26223,26231,26244,26257,26264,26277,26285,26293,26303,26311,26323,26341,26382,26392,26402,26411,27011,27031,27041,27053,27064,27072,27091,27102,27141,27151,27173,27182,27191,27203,27212,27221,27232,27249,27258,27266,27275,27284,27295,27304,27311,27322,27333,27341,27352,27381,27401,27411,28011,28055,28064,28071,28082,28094,28151,28172,28183,28195,28207,28211,28231,28249,28256,28267,28274,28281,28292,28302,28322,28334,28342,28351,29001,29021,29031,29051,29062,29071,29083,29092,29111,29141,29171,29181,29196,29205,29248,29255,29263,29272,29291,29301,29312,29322,29333,29341,29351,29371,29391,29411,30051,30061,30071,30081,30091,30151,30161,30171,30181,30192,30203,30211,30243,30253,30264,30273,30291,30304,30316,30322,30331,30341,30352,30361,31001,31041,31071,31091,31101,31121,31192,31202,31242,31253,31264,31271,31281,31293,31302,31316,31322,31331,31341,31353,31391,31401,31411,31431,32031,32071,32131,32141,32171,32202,32241,32251,32263,32281,32303,32311,32324,32332,32342,32371,32401,32421,33061,33091,33111,33131,33161,33181,33192,33231,33251,33265,33311,33323,33331,33343,33351,33363,33371,33391,33401,33421,34131,34141,34161,34171,34181,34191,34211,34252,34262,34281,34302,34312,34323,34332,34341,34351,34362,34381,35111,35171,35192,35201,35221,35251,35261,35271,35281,35302,35312,35321,35333,35341,35351,35362,35411,35421,36031,36131,36161,36191,36203,36211,36231,36262,36282,36291,36301,36311,36331,36341,36351,36391,36402,36411,36421,37081,37181,37191,37202,37213,37222,37233,37342,37351,37361,37381,37404,37415,37421,37431,38181,38201,38216,38226,38233,38241,38341,38352,38401,38413,38421,39031,39051,39111,39191,39202,39211,39225,39351,39381,39393,39403,39431,40001,40071,40191,40201,40211,40352,40381,40393,40405,40421,40441,41051,41161,41221,41251,41381,41393,41404,42031,42061,42091,42131,42151,42201,43041,43081,43452,44431,44454,45051,45071,45131,45459];

    var BASE = [148, 170, 204];   // resting cell
    var AMBER = [242, 169, 59];   // disrupted cell
    var FLASH = [255, 244, 220];  // wavefront

    function noise(c, r) {
        // Smooth, fixed pattern so the same neighbourhoods are always the slow ones.
        var a = Math.sin(c * 0.31 + 1.7) * Math.cos(r * 0.27 - 0.6);
        var b = Math.sin((c + r) * 0.17 + 4.1);
        var d = Math.cos(c * 0.09 - r * 0.21 + 2.3);
        return Math.min(1, Math.max(0, 0.5 + 0.27 * a + 0.2 * b + 0.18 * d));
    }

    function init(canvas) {
        var ctx = canvas.getContext('2d');
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var hole = (canvas.getAttribute('data-hole') || '').split(',').map(Number);
        var hasHole = hole.length === 3;

        var cells = [];
        RAW.forEach(function (n) {
            var c = Math.floor(n / 1000), r = Math.floor((n % 1000) / 10), w = n % 10;
            if (hasHole && c >= hole[0] && c < hole[0] + hole[2] && r >= hole[1] && r < hole[1] + hole[2]) return;
            var slow = noise(c, r);
            cells.push({
                c: c, r: r,
                alpha: Math.min(0.9, 0.3 + 0.085 * w),
                lag: 0.5 + 2.5 * slow,                 // seconds fully down
                rise: 1.4 + 11 * slow * slow * slow,   // seconds to come back
                hit: -1e9, wave: -1
            });
        });

        var waves = [], waveId = 0, clock = 0, last = 0, nextAuto = 1.0, autoN = 0;
        var W = 0, pitch = 0, dpr = 1, running = false, visible = true, raf = 0;

        var ORIGINS = [[53, 53], [20, -8], [-8, 26], [50, 6]]; // off-grid: Gulf side first, then a northern front

        function addWave(x, y, maxR, speed) {
            waves.push({ id: ++waveId, x: x, y: y, t0: clock, maxR: maxR, speed: speed });
            if (waves.length > 14) waves.shift();
        }

        function resize() {
            var rect = canvas.getBoundingClientRect();
            if (!rect.width) return;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = rect.width;
            pitch = W / NC;
            canvas.width = Math.round(W * dpr);
            canvas.height = Math.round(W * NR / NC * dpr);
            draw();
        }

        function step(dt) {
            clock += dt;
            if (clock >= nextAuto) {
                var o = ORIGINS[autoN % ORIGINS.length];
                addWave(o[0], o[1], 90, 15);
                autoN++;
                nextAuto = clock + 15;
            }
            for (var i = waves.length - 1; i >= 0; i--) {
                var wv = waves[i], rad = (clock - wv.t0) * wv.speed;
                if (rad > wv.maxR + 2) { waves.splice(i, 1); continue; }
                for (var j = 0; j < cells.length; j++) {
                    var cell = cells[j];
                    if (cell.wave === wv.id) continue;
                    var dx = cell.c - wv.x, dy = cell.r - wv.y, d = Math.sqrt(dx * dx + dy * dy);
                    if (d <= rad && d <= wv.maxR) { cell.wave = wv.id; cell.hit = clock; }
                }
            }
        }

        function draw() {
            if (!W) return;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, W, W * NR / NC);
            var gap = pitch > 9 ? 2 : 1, size = pitch - gap;
            for (var j = 0; j < cells.length; j++) {
                var cell = cells[j], since = clock - cell.hit;
                var v = since < cell.lag ? 0 : Math.min(1, (since - cell.lag) / cell.rise);
                v = v * v * (3 - 2 * v);
                var col, a;
                if (since < 0.22) {
                    col = FLASH; a = 1;
                } else {
                    var k = 1 - v;
                    col = [
                        BASE[0] + (AMBER[0] - BASE[0]) * k,
                        BASE[1] + (AMBER[1] - BASE[1]) * k,
                        BASE[2] + (AMBER[2] - BASE[2]) * k
                    ];
                    a = cell.alpha + (0.92 - cell.alpha) * k;
                }
                ctx.fillStyle = 'rgba(' + (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + ',' + a.toFixed(3) + ')';
                ctx.fillRect(cell.c * pitch, cell.r * pitch, size, size);
            }
        }

        function frame(now) {
            raf = 0;
            if (!running) return;
            var dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            step(dt);
            draw();
            raf = window.requestAnimationFrame(frame);
        }

        function setRunning() {
            var want = visible && !document.hidden && !reduce;
            if (want && !running) {
                running = true;
                last = window.performance.now();
                raf = window.requestAnimationFrame(frame);
            } else if (!want) {
                running = false;
            }
        }

        function toCell(e) {
            var rect = canvas.getBoundingClientRect();
            return [(e.clientX - rect.left) / rect.width * NC, (e.clientY - rect.top) / rect.height * NR];
        }

        if (reduce) {
            // One still frame, part-way through a recovery.
            addWave(ORIGINS[0][0], ORIGINS[0][1], 90, 15);
            for (var t = 0; t < 9; t += 0.05) { nextAuto = 1e9; step(0.05); }
        } else {
            var lastMove = 0;
            canvas.addEventListener('pointermove', function (e) {
                var now = window.performance.now();
                if (now - lastMove < 140) return;
                lastMove = now;
                var p = toCell(e);
                addWave(p[0], p[1], 3.2, 12);
            });
            canvas.addEventListener('pointerdown', function (e) {
                var p = toCell(e);
                addWave(p[0], p[1], 90, 15);
                nextAuto = clock + 15;
            });
            if ('IntersectionObserver' in window) {
                new IntersectionObserver(function (entries) {
                    visible = entries[0].isIntersecting;
                    setRunning();
                }).observe(canvas);
            }
            document.addEventListener('visibilitychange', setRunning);
        }

        if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
        else window.addEventListener('resize', resize);
        resize();
        setRunning();
    }

    function boot() {
        Array.prototype.forEach.call(document.querySelectorAll('canvas[data-field]'), init);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
