export class Game10 extends Phaser.Scene {
    constructor() {
        super("PlayTrace");

        // --- GEOMETRY IN SVG SPACE (425x451) ---

        // Approximate OUTER D curve (follow your SVG outer path).
        // Must be ordered consistently around the shape.
        this.outerDOriginal = [
            { x: 80,  y: 30 },   // top-left
            { x: 80,  y: 120 },
            { x: 80,  y: 190 },
            { x: 80,  y: 260 },
            { x: 80,  y: 330 },
            { x: 80,  y: 421 },  // bottom-left
            { x: 150, y: 421 },
            { x: 220, y: 415 },
            { x: 280, y: 390 },
            { x: 320, y: 345 },
            { x: 345, y: 280 },
            { x: 360, y: 226 },  // mid-right
            { x: 345, y: 150 },
            { x: 320, y: 100 },
            { x: 280, y: 65 },
            { x: 220, y: 40 },
            { x: 150, y: 30 }    // top-left near start
        ];

        // Approximate INNER D curve (follow inner path, 40px inside outer).
        // Same number of points, corresponding indices to outerDOriginal.
        this.innerDOriginal = [
            { x: 130, y: 85 },
            { x: 130, y: 150 },
            { x: 130, y: 210 },
            { x: 130, y: 270 },
            { x: 130, y: 330 },
            { x: 135, y: 366 },
            { x: 185, y: 366 },
            { x: 235, y: 360 },
            { x: 275, y: 340 },
            { x: 305, y: 305 },
            { x: 325, y: 260 },
            { x: 335, y: 226 },
            { x: 325, y: 180 },
            { x: 305, y: 140 },
            { x: 270, y: 110 },
            { x: 220, y: 95 },
            { x: 190, y: 85 }
        ];

        // difficulty / forgiveness
        this.errorMargin = 60;       // distance from center path allowed
        this.requiredPercent = 0.4;  // 40% of path must be "good"

        this.tracing = false;
        this.drawPoints = [];
    }

    preload() {
        // your SVG with outer+inner D and circles
        this.load.svg("letter", "assets/D.svg", { scale: 1 });

        // sounds
        this.load.audio("start",   "assets/success.mp3");
        this.load.audio("fail",    "assets/fail.mp3");
        this.load.audio("success", "assets/success.mp3");
    }

    create() {
        const sw = this.cameras.main.width;
        const sh = this.cameras.main.height;

        const originalW = 425;
        const originalH = 451;

        // scale letter so height = 60% of screen height
        this.scaleFactor = (sh * 0.6) / originalH;

        // center SVG letter
        this.letter = this.add.image(sw / 2, sh / 2, "letter")
            .setOrigin(0.5)
            .setScale(this.scaleFactor);

        // 1. center path is average of outer + inner
        this.centerPathOriginal = this.computeCenterPath(
            this.outerDOriginal,
            this.innerDOriginal
        );

        // 2. scale all paths into screen space
        this.centerPath  = this.scalePoints(this.centerPathOriginal, originalW, originalH, this.scaleFactor, sw, sh);
        this.innerDScaled = this.scalePoints(this.innerDOriginal,     originalW, originalH, this.scaleFactor, sw, sh);

        // graphics
        this.guideGraphics = this.add.graphics(); // green center guide
        this.drawGraphics  = this.add.graphics(); // child drawing

        // draw center guide
        this.drawGuidePath();

        // start marker at first center point
        this.setupStartMarker();

        this.sound.play("start");

        // input events
        this.input.on("pointerdown", this.startTrace, this);
        this.input.on("pointermove", this.traceMove,  this);
        this.input.on("pointerup",   this.endTrace,   this);
    }

    // ---------- geometry helpers ----------

    computeCenterPath(outer, inner) {
        const len = Math.min(outer.length, inner.length);
        const center = [];
        for (let i = 0; i < len; i++) {
            center.push({
                x: (outer[i].x + inner[i].x) / 2,
                y: (outer[i].y + inner[i].y) / 2
            });
        }
        return center;
    }

    scalePoints(points, ow, oh, scale, sw, sh) {
        return points.map(p => ({
            x: (p.x - ow / 2) * scale + sw / 2,
            y: (p.y - oh / 2) * scale + sh / 2
        }));
    }

    // ---------- guide path ----------

    drawGuidePath() {
        this.guideGraphics.clear();
        this.guideGraphics.lineStyle(20, 0x00ff00, 1); // thick bright green

        for (let i = 0; i < this.centerPath.length - 1; i++) {
            const p1 = this.centerPath[i];
            const p2 = this.centerPath[i + 1];
            this.drawDottedLine(this.guideGraphics, p1.x, p1.y, p2.x, p2.y, 20, 14);
        }
    }

    drawDottedLine(g, x1, y1, x2, y2, dot, gap) {
        const length = Phaser.Math.Distance.Between(x1, y1, x2, y2);
        const steps = Math.max(1, Math.floor(length / (dot + gap)));
        const dx = (x2 - x1) / steps;
        const dy = (y2 - y1) / steps;

        for (let i = 0; i < steps; i++) {
            const sx = x1 + dx * i;
            const sy = y1 + dy * i;
            const ex = sx + dx * (dot / (dot + gap));
            const ey = sy + dy * (dot / (dot + gap));

            g.beginPath();
            g.moveTo(sx, sy);
            g.lineTo(ex, ey);
            g.strokePath();
        }
    }

    setupStartMarker() {
        const first = this.centerPath[0];
        if (this.startMarker) this.startMarker.destroy();

        this.startMarker = this.add.circle(first.x, first.y, 18, 0x00ff00);
        this.tweens.add({
            targets: this.startMarker,
            scale: 1.3,
            duration: 600,
            yoyo: true,
            repeat: -1
        });
    }

    // ---------- tracing ----------

    startTrace(pointer) {
        const start = this.centerPath[0];
        // must begin near the starting dot
        if (Phaser.Math.Distance.Between(pointer.x, pointer.y, start.x, start.y) > 40) {
            return;
        }

        this.tracing = true;
        this.drawPoints = [];
        if (this.startMarker) this.startMarker.destroy();
    }

    traceMove(pointer) {
        if (!this.tracing) return;

        this.drawPoints.push({ x: pointer.x, y: pointer.y });

        this.drawGraphics.clear();
        this.drawGraphics.lineStyle(25, 0x00ff00, 1);
        this.drawGraphics.beginPath();

        const p0 = this.drawPoints[0];
        this.drawGraphics.moveTo(p0.x, p0.y);
        for (let p of this.drawPoints) {
            this.drawGraphics.lineTo(p.x, p.y);
        }
        this.drawGraphics.strokePath();

        // Must stay close to center path (inside band between outer & inner)
        if (!this.validatePoint(pointer.x, pointer.y)) {
            this.failTrace();
        }
    }

    endTrace() {
        if (!this.tracing) return;
        this.tracing = false;

        const score = this.calculateSuccessRate();
        if (score >= this.requiredPercent) {
            this.successTrace();
        } else {
            this.failTrace();
        }
    }

    // ---------- validation ----------

    validatePoint(x, y) {
        let min = Infinity;
        for (let p of this.centerPath) {
            const d = Phaser.Math.Distance.Between(x, y, p.x, p.y);
            if (d < min) min = d;
        }
        return min <= this.errorMargin;
    }

    calculateSuccessRate() {
        if (this.drawPoints.length === 0) return 0;
        let correct = 0;

        for (let p of this.drawPoints) {
            if (this.validatePoint(p.x, p.y)) {
                correct++;
            }
        }
        // comparing to centerPath length instead of circles
        return correct / this.centerPath.length;
    }

    // ---------- fail & success ----------

    failTrace() {
        this.tracing = false;
        this.drawGraphics.clear();
        this.sound.play("fail");
        this.setupStartMarker();
    }

    successTrace() {
        this.drawGraphics.clear();
        this.sound.play("success");

        // Remove green guide
        this.guideGraphics.clear();

        // Fill inner D and cover circles visually
        this.fillInnerD();

        // Tint outline
        this.tweens.add({
            targets: this.letter,
            tint: 0xffd700,
            duration: 400
        });
    }

fillInnerD() {
    const g = this.add.graphics();

    g.fillStyle(0xfff28a, 0.9);  // band color

    // STEP 1 — build combined polygon list
    let combined = [];

    // OUTER D (clockwise)
    for (let p of this.outerDScaled) {
        combined.push(new Phaser.Math.Vector2(p.x, p.y));
    }

    // INNER D (counter-clockwise → reverse)
    for (let i = this.innerDScaled.length - 1; i >= 0; i--) {
        let p = this.innerDScaled[i];
        combined.push(new Phaser.Math.Vector2(p.x, p.y));
    }

    // STEP 2 — fill using polygon rules
    g.fillPoints(combined, true);
}
}
