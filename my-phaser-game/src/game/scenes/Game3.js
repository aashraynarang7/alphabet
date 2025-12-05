export default class Game3 extends Phaser.Scene {
    constructor() {
        super("Game3");

        // Original trace points from the PNG (425×451 space)
        this.originalTracePoints = [
            { x: 99, y: 59.4 },
            { x: 161.4, y: 60.6 },
            { x: 220.2, y: 67.8 },
            { x: 274.2, y: 93.0 },
            { x: 317.4, y: 137.4 },
            { x: 337.8, y: 195.0 },
            { x: 337.8, y: 255.0 },
            { x: 321.0, y: 315.0 },
            { x: 281.4, y: 365.4 },
            { x: 222.6, y: 385.8 },
            { x: 157.8, y: 390.6 },
            { x: 99.0, y: 393.0 },
            { x: 99.0, y: 335.4 },
            { x: 100.2, y: 280.2 },
            { x: 99.0, y: 226.2 },
            { x: 99.0, y: 168.6 },
            { x: 100.2, y: 114.6 }
        ];

        this.errorMargin = 100;     // ±25 px tolerance
        this.requiredPercent = 0.85; // 85% path required
        this.drawPoints = [];
        this.tracing = false;
    }

    preload() {
        this.load.image("letter", "assets/D.jpg");
        this.load.audio("start", "assets/success.mp3");
        this.load.audio("fail", "assets/fail.mp3");
        this.load.audio("success", "assets/success.mp3");
    }

    create() {
        const sw = this.cameras.main.width;
        const sh = this.cameras.main.height;

        const originalW = 425;
        const originalH = 451;

        // Scale image height to 60% of screen height
        this.scaleFactor = (sh * 0.6) / originalH;

        // Center the letter and scale it
        this.letter = this.add.image(sw / 2, sh / 2, "letter")
            .setScale(this.scaleFactor)
            .setOrigin(0.5);

        // Scale trace path to screen size
        this.tracePath = this.scaleTracePoints(
            this.originalTracePoints,
            originalW,
            originalH,
            this.scaleFactor,
            sw,
            sh
        );

        // Guide and drawing layers
        this.guideGraphics = this.add.graphics();
        this.drawGraphics = this.add.graphics();

        // Draw guide dotted path
        this.drawGuidePath();

        // Start marker (green circle)
        this.setupStartMarker();

        // Sounds
        this.sound.play("start");

        // Pointer events
        this.input.on("pointerdown", this.startTrace, this);
        this.input.on("pointermove", this.traceMove, this);
        this.input.on("pointerup", this.endTrace, this);
    }

    // -----------------------------
    // SCALE COORDINATES TO SCREEN
    // -----------------------------
    scaleTracePoints(points, ow, oh, scale, sw, sh) {
        return points.map(p => ({
            x: (p.x - ow / 2) * scale + sw / 2,
            y: (p.y - oh / 2) * scale + sh / 2
        }));
    }

    // -----------------------------
    // DRAW GUIDE (dotted path)
    // -----------------------------
    drawGuidePath() {
        this.guideGraphics.clear();
        this.guideGraphics.lineStyle(6, 0x00ff00, 1); // green

        for (let i = 0; i < this.tracePath.length - 1; i++) {
            const p1 = this.tracePath[i];
            const p2 = this.tracePath[i + 1];

            this.drawDottedLine(this.guideGraphics, p1.x, p1.y, p2.x, p2.y, 12, 12);
        }
    }

    drawDottedLine(g, x1, y1, x2, y2, dot, gap) {
        let length = Phaser.Math.Distance.Between(x1, y1, x2, y2);
        let steps = Math.floor(length / (dot + gap));
        let dx = (x2 - x1) / steps;
        let dy = (y2 - y1) / steps;

        for (let i = 0; i < steps; i++) {
            let sx = x1 + dx * i;
            let sy = y1 + dy * i;
            let ex = sx + dx * (dot / (dot + gap));
            let ey = sy + dy * (dot / (dot + gap));

            g.beginPath();
            g.moveTo(sx, sy);
            g.lineTo(ex, ey);
            g.strokePath();
        }
    }

    // -----------------------------
    // START MARKER (pulsing circle)
    // -----------------------------
    setupStartMarker() {
        const first = this.tracePath[0];

        this.startMarker?.destroy();
        this.startMarker = this.add.circle(first.x, first.y, 18, 0x00ff00);

        this.tweens.add({
            targets: this.startMarker,
            scale: 1.3,
            duration: 600,
            yoyo: true,
            repeat: -1
        });
    }

    // -----------------------------
    // TRACE START
    // -----------------------------
    startTrace(pointer) {
        const start = this.tracePath[0];

        // Must start at the green dot
        if (Phaser.Math.Distance.Between(pointer.x, pointer.y, start.x, start.y) > 40) {
            return;
        }

        this.tracing = true;
        this.drawPoints = [];

        if (this.startMarker) this.startMarker.destroy();
    }

    // -----------------------------
    // TRACE MOVE
    // -----------------------------
    traceMove(pointer) {
        if (!this.tracing) return;

        this.drawPoints.push({ x: pointer.x, y: pointer.y });

        // Draw user line (green)
        this.drawGraphics.clear();
        this.drawGraphics.lineStyle(30, 0x00ff00, 1);
        this.drawGraphics.beginPath();

        let p0 = this.drawPoints[0];
        this.drawGraphics.moveTo(p0.x, p0.y);

        for (let p of this.drawPoints) {
            this.drawGraphics.lineTo(p.x, p.y);
        }
        this.drawGraphics.strokePath();

        // Validate on each move
        if (!this.validatePoint(pointer.x, pointer.y)) {
            this.failTrace();
        }
    }

    // -----------------------------
    // TRACE END
    // -----------------------------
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

    // -----------------------------
    // VALIDATION (error margin)
    // -----------------------------
    validatePoint(x, y) {
        let min = Infinity;

        for (let p of this.tracePath) {
            let d = Phaser.Math.Distance.Between(x, y, p.x, p.y);
            if (d < min) min = d;
        }

        return min <= this.errorMargin;
    }

    calculateSuccessRate() {
        let correct = 0;

        for (let p of this.drawPoints) {
            if (this.validatePoint(p.x, p.y)) {
                correct++;
            }
        }

        return correct / this.tracePath.length;
    }

    // -----------------------------
    // FAIL
    // -----------------------------
    failTrace() {
        this.tracing = false;
        this.drawGraphics.clear();
        this.sound.play("fail");
        this.setupStartMarker();
    }

    // -----------------------------
    // SUCCESS
    // -----------------------------
    successTrace() {
        this.drawGraphics.clear();
        this.sound.play("success");

        this.tweens.add({
            targets: this.letter,
            tint: 0xffd700,
            duration: 400
        });
    }
}
