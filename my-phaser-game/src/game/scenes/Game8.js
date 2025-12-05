// // DynamicLetterTraceScene — Chunks 1 + 2 + 3 Combined
// // ------------------------------------------------------
// // CHUNK 1 — Scene Bootstrapping, Preload, Orientation
// // CHUNK 2 — Dynamic Font Loading + SVG Path Extraction
// // CHUNK 3 — Path Sampling + Normalization + Scaling
// // ------------------------------------------------------
import Phaser from "phaser";
// import opentype from "opentype/src/opentype.js";
import SVGPathProperties from "svg-path-properties";


// export default class Game8 extends Phaser.Scene {
//     constructor() {
//         super("Game8");

//         // ----------------------------------------------
//         // CONFIGURATION
//         // ----------------------------------------------
//         this.letterChar = "A"; // change dynamically per level
//         this.fontUrl = "assets/fonts/Budmo.otf"; // any .otf or .ttf
//         this.fontSize = 420; // large internal font size for precision

//         // tracing precision
//         this.errorMargin = 35; // allowed distance from path
//         this.requiredPercent = 0.85;

//         // internal state
//         this.tracePath = [];   // sampled points
//         this.drawPoints = [];  // user points
//         this.ready = false;
//         this.tracing = false;
//     }

//     // ============================================================
//     // 🔹 CHUNK 1 — PRELOAD + ORIENTATION HANDLING + BASE UI
//     // ============================================================
//     preload() {
//         this.load.image("bg", "assets/background.png");
//         this.load.image("arrow", "assets/arrow.png");

//         // sounds (optional)
//         this.load.audio("successSound", "assets/success.mp3");
//         this.load.audio("failSound", "assets/fail.mp3");
//     }

//     create() {
//         const { width: sw, height: sh } = this.scale;

//         // ----------------------------------------------
//         // BACKGROUND
//         // ----------------------------------------------
//         this.bg = this.add.image(sw / 2, sh / 2, "bg")
//             .setDisplaySize(sw, sh)
//             .setOrigin(0.5)
//             .setDepth(-5);

//         // graphic layers
//         this.guideGraphics = this.add.graphics();
//         this.drawGraphics  = this.add.graphics();

//         // ----------------------------------------------
//         // ORIENTATION CHECK (MOBILE LANDSCAPE ENFORCEMENT)
//         // ----------------------------------------------
//         this.checkOrientation();
//         window.addEventListener("orientationchange", () => {
//             setTimeout(() => this.checkOrientation(), 300);
//         });
//         window.addEventListener("resize", () => this.checkOrientation());

//         // ----------------------------------------------
//         // LOAD FONT + BUILD PATH DYNAMICALLY
//         // ----------------------------------------------
//         this.buildLetterPath().then(() => {
//             this.ready = true;
//             this.drawGuidePath();
//             this.setupStartMarker();
//         });

//         // ----------------------------------------------
//         // INPUT EVENT LISTENERS (Logic implemented later)
//         // ----------------------------------------------
//         this.input.on("pointerdown", this.startTrace, this);
//         this.input.on("pointermove", this.traceMove, this);
//         this.input.on("pointerup", this.endTrace, this);
//     }

//     // orientation overlay
//     checkOrientation() {
//         const portrait = window.innerHeight > window.innerWidth;
//         const blocker = document.getElementById("rotate-alert");

//         if (!blocker) return;

//         if (portrait) {
//             blocker.style.display = "flex";
//             this.scene.pause();
//             this.drawGraphics.clear();
//         } else {
//             blocker.style.display = "none";
//             this.scene.resume();
//         }
//     }

//     // ============================================================
//     // 🔹 CHUNK 2 — LOAD FONT → EXTRACT SVG PATH
//     // ============================================================
//     async buildLetterPath() {
//         const { width: sw, height: sh } = this.scale;

//         // Load OTF/TTF font
//         const font = await opentype.load(this.fontUrl);

//         // Generate the outline path of the chosen character
//         const rawPath = font.getPath(this.letterChar, 0, 0, this.fontSize);

//         // Convert opentype glyph path commands → SVG path string
//         const svgPath = this.opentypePathToSvg(rawPath);

//         // Sample many points along the SVG path
//         const sampled = this.sampleSvgPath(svgPath, 300);

//         // Normalize + scale to screen
//         this.tracePath = this.normalizeAndScale(sampled, sw, sh);
//     }

//     // Convert opentype.js commands to SVG path string
//     opentypePathToSvg(path) {
//         let d = "";
//         for (const cmd of path.commands) {
//             if (cmd.type === "M") d += `M${cmd.x} ${cmd.y} `;
//             if (cmd.type === "L") d += `L${cmd.x} ${cmd.y} `;
//             if (cmd.type === "C")
//                 d += `C${cmd.x1} ${cmd.y1} ${cmd.x2} ${cmd.y2} ${cmd.x} ${cmd.y} `;
//             if (cmd.type === "Q")
//                 d += `Q${cmd.x1} ${cmd.y1} ${cmd.x} ${cmd.y} `;
//             if (cmd.type === "Z") d += "Z ";
//         }
//         return d;
//     }

//     // Sample evenly along SVG length
//     sampleSvgPath(svgPath, samples = 200) {
//         const props = new svgPathProperties(svgPath);
//         const len = props.getTotalLength();

//         const pts = [];
//         for (let i = 0; i < samples; i++) {
//             const p = props.getPointAtLength((i / (samples - 1)) * len);
//             pts.push({ x: p.x, y: p.y });
//         }
//         return pts;
//     }

//     // ============================================================
//     // 🔹 CHUNK 3 — NORMALIZE + SCALE POINTS TO SCREEN
//     // ============================================================
//     normalizeAndScale(sampled, sw, sh) {
//         // find bounding box
//         let minX = Infinity, minY = Infinity;
//         let maxX = -Infinity, maxY = -Infinity;

//         sampled.forEach(p => {
//             minX = Math.min(minX, p.x);
//             minY = Math.min(minY, p.y);
//             maxX = Math.max(maxX, p.x);
//             maxY = Math.max(maxY, p.y);
//         });

//         const boxW = maxX - minX;
//         const boxH = maxY - minY;

//         // height = 60% of screen
//         const targetH = sh * 0.6;
//         const scale = targetH / boxH;

//         // center on screen
//         const offsetX = (sw - boxW * scale) / 2;
//         const offsetY = (sh - boxH * scale) / 2;

//         // map points to screen + flip Y axis
//         return sampled.map(p => ({
//             x: offsetX + (p.x - minX) * scale,
//             y: offsetY + (maxY - p.y) * scale
//         }));
//     }

//     // ============================================================
//     // ⚠ STUBS FOR CHUNKS 4–6 (filled later)
//     // ============================================================
//     // drawGuidePath() {}
//     // setupStartMarker() {}
//     // startTrace() {}
//     // traceMove() {}
//     // endTrace() {}
//     // validatePoint() {}
//     // calculateSuccessRate() {}
//     // successTrace() {}
//     // failTrace() {}
//     // ==========================================================================
// // 🔹 CHUNK 4 — GUIDE PATH, START MARKER, DIRECTION ARROW
// // ==========================================================================

// // Draw dotted guide path along tracePath
// drawGuidePath() {
//     if (!this.tracePath || this.tracePath.length < 2) return;

//     this.guideGraphics.clear();
//     this.guideGraphics.lineStyle(6, 0x00ff00, 1);

//     for (let i = 0; i < this.tracePath.length - 1; i++) {
//         let p1 = this.tracePath[i];
//         let p2 = this.tracePath[i + 1];
//         this.drawDottedSegment(this.guideGraphics, p1, p2, 12, 12);
//     }
// }

// // Draw one dotted segment
// drawDottedSegment(g, p1, p2, dot, gap) {
//     let len = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
//     let steps = Math.max(1, Math.floor(len / (dot + gap)));
//     let dx = (p2.x - p1.x) / steps;
//     let dy = (p2.y - p1.y) / steps;

//     for (let i = 0; i < steps; i++) {
//         let sx = p1.x + dx * i;
//         let sy = p1.y + dy * i;
//         let ex = sx + dx * (dot / (dot + gap));
//         let ey = sy + dy * (dot / (dot + gap));

//         g.beginPath();
//         g.moveTo(sx, sy);
//         g.lineTo(ex, ey);
//         g.strokePath();
//     }
// }

// // Start marker (pulsing green circle)
// setupStartMarker() {
//     if (!this.tracePath.length) return;

//     const start = this.tracePath[0];

//     this.startMarker?.destroy();
//     this.startMarker = this.add.circle(start.x, start.y, 18, 0x00ff00);

//     this.tweens.add({
//         targets: this.startMarker,
//         scale: { from: 1, to: 1.3 },
//         duration: 600,
//         yoyo: true,
//         repeat: -1
//     });

//     // create arrow once
//     if (!this.arrow) {
//         this.arrow = this.add.image(0, 0, "arrow")
//             .setScale(0.5)
//             .setOrigin(0, 0.5)
//             .setVisible(false);

//         // arrow breathing animation
//         this.tweens.add({
//             targets: this.arrow,
//             scale: { from: 0.45, to: 0.55 },
//             duration: 500,
//             yoyo: true,
//             repeat: -1,
//             ease: "Sine.easeInOut"
//         });
//     }
// }

// // Helper: find next path point direction
// getNextPathDirection(pointerX, pointerY) {
//     let bestIdx = 0;
//     let bestDist = Infinity;

//     for (let i = 0; i < this.tracePath.length; i++) {
//         let p = this.tracePath[i];
//         let d = Phaser.Math.Distance.Between(pointerX, pointerY, p.x, p.y);
//         if (d < bestDist) {
//             bestDist = d;
//             bestIdx = i;
//         }
//     }

//     return this.tracePath[Math.min(bestIdx + 1, this.tracePath.length - 1)];
// }


// // ==========================================================================
// // 🔹 CHUNK 5 — TRACING ENGINE (start, move, end, validation)
// // ==========================================================================

// startTrace(pointer) {
//     if (!this.ready) return;

//     const start = this.tracePath[0];
//     const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, start.x, start.y);

//     if (dist > 40) return; // must start near the startMarker

//     this.tracing = true;
//     this.drawPoints = [];
//     this.startMarker?.destroy();

//     // show arrow immediately
//     this.arrow.setVisible(true).setPosition(pointer.x, pointer.y);
// }

// traceMove(pointer) {
//     if (!this.tracing || !this.ready) return;

//     // Add to user draw points
//     this.drawPoints.push({ x: pointer.x, y: pointer.y });

//     // ------------------------------------------
//     // Draw user trace stroke
//     // ------------------------------------------
//     this.drawGraphics.clear();
//     this.drawGraphics.lineStyle(30, 0x00aa00, 1);
//     this.drawGraphics.beginPath();
//     this.drawGraphics.moveTo(this.drawPoints[0].x, this.drawPoints[0].y);

//     for (const p of this.drawPoints) {
//         this.drawGraphics.lineTo(p.x, p.y);
//     }

//     this.drawGraphics.strokePath();

//     // ------------------------------------------
//     // Update arrow direction
//     // ------------------------------------------
//     let next = this.getNextPathDirection(pointer.x, pointer.y);
//     let angle = Phaser.Math.Angle.Between(pointer.x, pointer.y, next.x, next.y);
//     this.arrow.setPosition(pointer.x, pointer.y);
//     this.arrow.setRotation(angle);

//     // hide arrow when close to last point
//     let last = this.tracePath[this.tracePath.length - 1];
//     if (Phaser.Math.Distance.Between(pointer.x, pointer.y, last.x, last.y) < 25)
//         this.arrow.setVisible(false);

//     // ------------------------------------------
//     // Live validation — fail immediately if off path
//     // ------------------------------------------
//     if (!this.validatePoint(pointer.x, pointer.y)) {
//         this.failTrace();
//     }
// }

// endTrace() {
//     if (!this.tracing || !this.ready) return;

//     this.tracing = false;

//     let score = this.calculateSuccessRate();
//     if (score >= this.requiredPercent)
//         this.successTrace();
//     else
//         this.failTrace();
// }

// // Distance from path
// validatePoint(x, y) {
//     let min = Infinity;
//     for (let p of this.tracePath) {
//         let d = Phaser.Math.Distance.Between(x, y, p.x, p.y);
//         if (d < min) min = d;
//     }
//     return min <= this.errorMargin;
// }

// calculateSuccessRate() {
//     let covered = 0;

//     for (let pathPoint of this.tracePath) {
//         let near = this.drawPoints.some(dp =>
//             Phaser.Math.Distance.Between(dp.x, dp.y, pathPoint.x, pathPoint.y) <= this.errorMargin
//         );
//         if (near) covered++;
//     }

//     return covered / this.tracePath.length;
// }


// // ==========================================================================
// // 🔹 CHUNK 6 — SUCCESS (Hurray + Confetti + Replay) & FAIL
// // ==========================================================================

// failTrace() {
//     this.tracing = false;
//     this.drawGraphics.clear();
//     this.arrow.setVisible(false);

//     this.sound.play("failSound");

//     this.setupStartMarker();
// }

// successTrace() {
//     this.tracing = false;
//     this.drawGraphics.clear();
//     this.arrow.setVisible(false);

//     this.guideGraphics.clear();
//     this.sound.play("successSound");

//     const { width: sw, height: sh } = this.scale;

//     // ------------------------------------------
//     // 🎉 CONFETTI PARTICLES
//     // ------------------------------------------
//     const emitter = this.add.particles(0, 0, "arrow", {
//         x: sw / 2,
//         y: sh / 2,
//         speed: { min: 150, max: 350 },
//         angle: { min: 0, max: 360 },
//         scale: { start: 0.3, end: 0 },
//         lifespan: 1200,
//         blendMode: "ADD"
//     });

//     this.time.delayedCall(1200, () => emitter.destroy());

//     // ------------------------------------------
//     // Hurray text
//     // ------------------------------------------
//     let text = this.add.text(sw / 2, sh * 0.35, "Hurray!", {
//         fontSize: "80px",
//         fontFamily: "Arial Black",
//         color: "#00c853"
//     }).setOrigin(0.5);

//     this.tweens.add({
//         targets: text,
//         scale: { from: 0, to: 1 },
//         ease: "Back.Out",
//         duration: 600
//     });

//     // ------------------------------------------
//     // Replay Button
//     // ------------------------------------------
//     let replay = this.add.text(sw / 2, sh * 0.65, "↻ Replay", {
//         fontSize: "50px",
//         fontFamily: "Arial Black",
//         color: "#0077ff",
//         backgroundColor: "#ffffff",
//         padding: { left: 20, right: 20, top: 10, bottom: 10 }
//     }).setOrigin(0.5).setInteractive({ useHandCursor: true });

//     replay.on("pointerdown", () => {
//         this.scene.restart();
//     });
// }

// }

//import Phaser from "phaser";

export default class Game8 extends Phaser.Scene {
    constructor() {
        super("Game8");

        this.letterChar = "A";                  // which letter to trace
        this.fontUrl = "assets/budmo.ttf"; // ensure path exists!

        this.errorMargin = 40;
        this.requiredPercent = 0.85;
        this.tracePath = [];
        this.drawPoints = [];
        this.ready = false;
        this.tracing = false;
    }

    preload() {
        this.load.image("arrow", "assets/arrow.png");
        this.load.image("bg", "assets/background.png");
    }

    async create() {
        const { width: sw, height: sh } = this.scale;

        this.add.image(sw / 2, sh / 2, "bg")
            .setDisplaySize(sw, sh);

        this.guideGraphics = this.add.graphics();
        this.drawGraphics = this.add.graphics();

        this.add.text(sw / 2, 40, `Trace: ${this.letterChar}`, {
            fontSize: "32px",
            color: "#333",
        }).setOrigin(0.5);

        // Load font, build path
        try {
            await this.loadLetterPathSafe();
            this.ready = true;
            this.drawGuidePath();
            this.setupStartMarker();
        } catch (err) {
            console.error(err);

            this.add.text(sw / 2, sh / 2, "Font Load Error", {
                fontSize: "42px",
                color: "#ff0000",
            }).setOrigin(0.5);

            return;
        }

        this.input.on("pointerdown", this.startTrace, this);
        this.input.on("pointermove", this.traceMove, this);
        this.input.on("pointerup", this.endTrace, this);
    }

    // --------------------------------------------------------------------
    // SAFE FONT LOAD (NO FREEZING)
    // --------------------------------------------------------------------
    async loadLetterPathSafe() {
        return new Promise((resolve, reject) => {
            opentype.load(this.fontUrl, (err, font) => {
                if (err) return reject("Failed to load font: " + err);

                try {
                    const fontSize = 400;
                    const path = font.getPath(this.letterChar, 0, 0, fontSize);
                    const svg = this.commandsToSvg(path.commands);
                    this.tracePath = this.sampleSvg(svg, 200);
                    this.fitPathToScreen();

                    resolve(true);
                } catch (e) {
                    reject("SVG Path Error: " + e);
                }
            });
        });
    }

    commandsToSvg(cmds) {
        let d = "";
        cmds.forEach(c => {
            if (c.type === "M") d += `M${c.x} ${c.y} `;
            if (c.type === "L") d += `L${c.x} ${c.y} `;
            if (c.type === "C") d += `C${c.x1} ${c.y1}, ${c.x2} ${c.y2}, ${c.x} ${c.y} `;
            if (c.type === "Q") d += `Q${c.x1} ${c.y1}, ${c.x} ${c.y} `;
            if (c.type === "Z") d += "Z ";
        });
        return d;
    }

    sampleSvg(svg, n = 180) {
    const props = new SVGPathProps.SVGPathProperties(svgPath);
        const len = props.getTotalLength();
        let pts = [];

        for (let i = 0; i < n; i++) {
            let p = props.getPointAtLength((i / (n - 1)) * len);
            pts.push({ x: p.x, y: p.y });
        }
        return pts;
    }

    fitPathToScreen() {
        const { width: sw, height: sh } = this.scale;

        let xs = this.tracePath.map(p => p.x);
        let ys = this.tracePath.map(p => p.y);
        let minX = Math.min(...xs);
        let maxX = Math.max(...xs);
        let minY = Math.min(...ys);
        let maxY = Math.max(...ys);

        let boxW = maxX - minX;
        let boxH = maxY - minY;

        let targetH = sh * 0.6;
        let s = targetH / boxH;

        let offsetX = (sw - boxW * s) / 2;
        let offsetY = (sh - boxH * s) / 2;

        this.tracePath = this.tracePath.map(p => ({
            x: offsetX + (p.x - minX) * s,
            y: offsetY + (maxY - p.y) * s, // flip Y for font space
        }));
    }

    // --------------------------------------------------------------------
    // GUIDE PATH
    // --------------------------------------------------------------------
    drawGuidePath() {
        this.guideGraphics.clear();
        this.guideGraphics.lineStyle(6, 0x00ff00, 1);

        for (let i = 0; i < this.tracePath.length - 1; i++) {
            let p1 = this.tracePath[i];
            let p2 = this.tracePath[i + 1];
            this.dotted(p1, p2);
        }
    }

    dotted(p1, p2) {
        const g = this.guideGraphics;
        let dist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
        let step = 20;
        let count = Math.floor(dist / step);

        for (let i = 0; i < count; i++) {
            let t = i / count;
            let x = Phaser.Math.Linear(p1.x, p2.x, t);
            let y = Phaser.Math.Linear(p1.y, p2.y, t);
            g.fillStyle(0x00ff00);
            g.fillCircle(x, y, 4);
        }
    }

    setupStartMarker() {
        let p = this.tracePath[0];
        this.startMarker = this.add.circle(p.x, p.y, 15, 0x00ff00);
    }

    // --------------------------------------------------------------------
    // TRACING INPUT
    // --------------------------------------------------------------------
    startTrace(pointer) {
        if (!this.ready) return;

        let start = this.tracePath[0];
        if (Phaser.Math.Distance.Between(pointer.x, pointer.y, start.x, start.y) > 40)
            return;

        this.tracing = true;
        this.drawPoints = [];

        this.startMarker.destroy();
    }

    traceMove(pointer) {
        if (!this.tracing) return;

        this.drawPoints.push({ x: pointer.x, y: pointer.y });

        // draw stroke
        this.drawGraphics.clear();
        this.drawGraphics.lineStyle(30, 0x00aa00);
        this.drawGraphics.beginPath();
        this.drawGraphics.moveTo(this.drawPoints[0].x, this.drawPoints[0].y);

        for (let p of this.drawPoints) this.drawGraphics.lineTo(p.x, p.y);
        this.drawGraphics.strokePath();

        if (!this.isNearPath(pointer.x, pointer.y)) this.failTrace();
    }

    endTrace() {
        if (!this.tracing) return;

        this.tracing = false;

        let score = this.calculateScore();
        if (score >= this.requiredPercent) this.successTrace();
        else this.failTrace();
    }

    // --------------------------------------------------------------------
    // VALIDATION
    // --------------------------------------------------------------------
    isNearPath(x, y) {
        let min = Infinity;

        for (let p of this.tracePath) {
            let d = Phaser.Math.Distance.Between(x, y, p.x, p.y);
            if (d < min) min = d;
        }
        return min <= this.errorMargin;
    }

    calculateScore() {
        let good = 0;

        for (let p of this.tracePath) {
            let near = this.drawPoints.some(dp =>
                Phaser.Math.Distance.Between(dp.x, dp.y, p.x, p.y) < this.errorMargin
            );
            if (near) good++;
        }
        return good / this.tracePath.length;
    }

    // --------------------------------------------------------------------
    // FAIL / SUCCESS
    // --------------------------------------------------------------------
    failTrace() {
        this.drawGraphics.clear();
        this.tracing = false;
        this.setupStartMarker();
    }

    successTrace() {
        this.add.text(this.scale.width / 2, this.scale.height / 2, "Hurray!", {
            fontSize: "60px",
            color: "#00c853",
        }).setOrigin(0.5);

        this.time.delayedCall(1500, () => this.scene.restart());
    }
}
