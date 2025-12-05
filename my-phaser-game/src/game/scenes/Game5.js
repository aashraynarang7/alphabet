export class Game5 extends Phaser.Scene {
    constructor() {
        super("PlayTrace");

        // --- GEOMETRY IN SVG SPACE (425×451) ---

        // OUTER D curve (17 points)
        this.outerDOriginal = [
            { x: 80,  y: 30 },
            { x: 80,  y: 120 },
            { x: 80,  y: 190 },
            { x: 80,  y: 260 },
            { x: 80,  y: 330 },
            { x: 80,  y: 421 },
            { x: 150, y: 421 },
            { x: 220, y: 415 },
            { x: 280, y: 390 },
            { x: 320, y: 345 },
            { x: 345, y: 280 },
            { x: 360, y: 226 },
            { x: 345, y: 150 },
            { x: 320, y: 100 },
            { x: 280, y: 65 },
            { x: 220, y: 40 },
            { x: 150, y: 30 }
        ];

        // INNER D curve (17 points, 40px inward)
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

        // Gameplay difficulty
        this.errorMargin = 60;
        this.requiredPercent = 0.40;

        this.drawPoints = [];
        this.tracing = false;
    }

    preload() {
        this.load.svg("letter", "assets/D.svg");
        this.load.audio("start",   "assets/success.mp3");
        this.load.audio("fail",    "assets/fail.mp3");
        this.load.audio("success", "assets/success.mp3");
    }

    create() {
        const sw = this.cameras.main.width;
        const sh = this.cameras.main.height;

        const originalW = 425;
        const originalH = 451;

        // scale letter to 60% of screen height
        this.scaleFactor = (sh * 0.6) / originalH;

        // add SVG letter
        this.letter = this.add.image(sw / 2, sh / 2, "letter")
            .setOrigin(0.5)
            .setScale(this.scaleFactor);

        // compute center path
        this.centerPathOriginal = this.computeCenterPath(
            this.outerDOriginal,
            this.innerDOriginal
        );

        // scale outer, inner, center
        this.outerDScaled = this.scalePoints(
            this.outerDOriginal, originalW, originalH,
            this.scaleFactor, sw, sh
        );

        this.innerDScaled = this.scalePoints(
            this.innerDOriginal, originalW, originalH,
            this.scaleFactor, sw, sh
        );

        this.centerPath = this.scalePoints(
            this.centerPathOriginal, originalW, originalH,
            this.scaleFactor, sw, sh
        );

        // graphics layers
        this.guideGraphics = this.add.graphics();
        this.drawGraphics  = this.add.graphics();

        // draw green dotted guide
        this.drawGuidePath();

        // start marker
        this.setupStartMarker();

        // sound
        this.sound.play("start");

        // input events
        this.input.on("pointerdown", this.startTrace, this);
        this.input.on("pointermove", this.traceMove, this);
        this.input.on("pointerup", this.endTrace, this);
    }


    // ======================================================================
    //  GEOMETRY HELPERS
    // ======================================================================

    computeCenterPath(outer, inner) {
        let center = [];
        for (let i = 0; i < outer.length; i++) {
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


    // ======================================================================
    //  GUIDE PATH
    // ======================================================================

    drawGuidePath() {
        this.guideGraphics.clear();
        this.guideGraphics.lineStyle(20, 0x00ff00, 1);

        for (let i = 0; i < this.centerPath.length - 1; i++) {
            let p1 = this.centerPath[i];
            let p2 = this.centerPath[i + 1];
            this.drawDottedLine(this.guideGraphics, p1, p2, 20, 14);
        }
    }

    drawDottedLine(g, p1, p2, dot, gap) {
        const length = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
        const steps = Math.max(1, Math.floor(length / (dot + gap)));
        const dx = (p2.x - p1.x) / steps;
        const dy = (p2.y - p1.y) / steps;

        for (let i = 0; i < steps; i++) {
            const sx = p1.x + dx * i;
            const sy = p1.y + dy * i;
            const ex = sx + dx * (dot / (dot + gap));
            const ey = sy + dy * (dot / (dot + gap));

            g.beginPath();
            g.moveTo(sx, sy);
            g.lineTo(ex, ey);
            g.strokePath();
        }
    }


    setupStartMarker() {
        const start = this.centerPath[0];

        if (this.startMarker) this.startMarker.destroy();

        this.startMarker = this.add.circle(start.x, start.y, 18, 0x00ff00);

        this.tweens.add({
            targets: this.startMarker,
            scale: 1.3,
            duration: 600,
            yoyo: true,
            repeat: -1
        });
    }


    // ======================================================================
    //  TRACING LOGIC
    // ======================================================================

    startTrace(pointer) {
        let start = this.centerPath[0];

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

        let first = this.drawPoints[0];
        this.drawGraphics.moveTo(first.x, first.y);

        for (let p of this.drawPoints) {
            this.drawGraphics.lineTo(p.x, p.y);
        }

        this.drawGraphics.strokePath();

        // validate tracing
        if (!this.validatePoint(pointer.x, pointer.y)) {
            this.failTrace();
        }
    }

    endTrace() {
        if (!this.tracing) return;

        this.tracing = false;

        let score = this.calculateSuccessRate();

        if (score >= this.requiredPercent) {
            this.successTrace();
        } else {
            this.failTrace();
        }
    }


    // ======================================================================
    //  VALIDATION
    // ======================================================================

    validatePoint(x, y) {
        let min = Infinity;

        for (let p of this.centerPath) {
            let d = Phaser.Math.Distance.Between(x, y, p.x, p.y);
            if (d < min) min = d;
        }

        return min <= this.errorMargin;
    }

    calculateSuccessRate() {
        let correct = 0;

        for (let p of this.drawPoints) {
            if (this.validatePoint(p.x, p.y)) correct++;
        }

        return correct / this.centerPath.length;
    }


    // ======================================================================
    //  SUCCESS / FAIL
    // ======================================================================

    failTrace() {
        this.tracing = false;
        this.drawGraphics.clear();
        this.sound.play("fail");
        this.setupStartMarker();
    }

    successTrace() {
        this.drawGraphics.clear();
        this.guideGraphics.clear();
        this.sound.play("success");

        this.fillBandD();   // FILL BETWEEN OUTER & INNER CURVES

        // tint letter
        this.tweens.add({
            targets: this.letter,
            tint: 0xffd700,
            duration: 400
        });
    }


    // ======================================================================
    //  BAND FILL (between outer & inner D)
    // ======================================================================

    fillBandD() {
        // const g = this.add.graphics();
        // g.fillStyle(0xfff28a, 0.9);

        // let combined = [];

        // // OUTER (clockwise)
        // for (let p of this.outerDScaled) {
        //     combined.push(new Phaser.Math.Vector2(p.x, p.y));
        // }

        // // INNER (counter-clockwise = reversed)
        // for (let i = this.innerDScaled.length - 1; i >= 0; i--) {
        //     let p = this.innerDScaled[i];
        //     combined.push(new Phaser.Math.Vector2(p.x, p.y));
        // }

        // g.fillPoints(combined, true);
    }
}
