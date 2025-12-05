export default class Game7 extends Phaser.Scene {
    // constructor() {
    //     super("Game3");

    //     // DO NOT MODIFY — ORIGINAL TRACE POINTS
    //     this.originalTracePoints = [
    //         { x: 99, y: 59.4 },
    //         { x: 161.4, y: 60.6 },
    //         { x: 220.2, y: 67.8 },
    //         { x: 274.2, y: 93.0 },
    //         { x: 317.4, y: 137.4 },
    //         { x: 337.8, y: 195.0 },
    //         { x: 337.8, y: 255.0 },
    //         { x: 321.0, y: 315.0 },
    //         { x: 281.4, y: 365.4 },
    //         { x: 222.6, y: 385.8 },
    //         { x: 157.8, y: 390.6 },
    //         { x: 99.0, y: 393.0 },
    //         { x: 99.0, y: 335.4 },
    //         { x: 100.2, y: 280.2 },
    //         { x: 99.0, y: 226.2 },
    //         { x: 99.0, y: 168.6 },
    //         { x: 100.2, y: 114.6 }
    //     ];

    //     this.errorMargin = 40;
    //     this.requiredPercent = 0.85;

    //     this.drawPoints = [];
    //     this.tracing = false;
    // }
    constructor() {
    super("Game7");

    // FIX: define PNG original size so scaling works
    this.originalW = 425;
    this.originalH = 451;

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

    this.errorMargin = 40;
    this.requiredPercent = 0.85;

    this.drawPoints = [];
    this.tracing = false;
}


    preload() {
            this.load.image("bg", "assets/background.png")
        // NEW — load dotted and filled PNGs
        
        this.load.image("letter_dotted", "assets/D.jpg");
        this.load.image("letter_filled", "assets/Ds.png");

        this.load.audio("start", "assets/success.mp3");
        this.load.audio("fail", "assets/fail.mp3");
        this.load.audio("success", "assets/success.mp3");
    }

    // create() {
    //     const sw = this.cameras.main.width;
    //     const sh = this.cameras.main.height;

    //     const originalW = 425;
    //     const originalH = 451;

    //     this.scaleFactor = (sh * 0.6) / originalH;

    //     // SHOW DOTTED PNG for tracing
    //     this.letter = this.add.image(sw / 2, sh / 2, "letter_dotted")
    //         .setScale(this.scaleFactor)
    //         .setOrigin(0.5);

    //     // FILLED PNG (hidden at first)
    //     this.letterFilled = this.add.image(sw / 2, sh / 2, "letter_filled")
    //         .setScale(this.scaleFactor)
    //         .setOrigin(0.5)
    //         .setVisible(false);

    //     // SCALE trace path
    //     this.tracePath = this.scaleTracePoints(
    //         this.originalTracePoints,
    //         originalW,
    //         originalH,
    //         this.scaleFactor,
    //         sw,
    //         sh
    //     );

    //     // Graphics layers
    //     this.guideGraphics = this.add.graphics();
    //     this.drawGraphics = this.add.graphics();

    //     // Draw dotted guide
    //     this.drawGuidePath();

    //     // Start circle
    //     this.setupStartMarker();

    //     this.sound.play("start");

    //     // Pointer controls
    //     this.input.on("pointerdown", this.startTrace, this);
    //     this.input.on("pointermove", this.traceMove, this);
    //     this.input.on("pointerup", this.endTrace, this);
    // }
    create() {
        // Create responsive layout
        this.createLayout();
        // Setup input
        this.input.on("pointerdown", this.startTrace, this);
        this.input.on("pointermove", this.traceMove, this);
        this.input.on("pointerup", this.endTrace, this);

        // Listen for screen resize
        this.scale.on("resize", this.handleResize, this);
    }

createLayout() {
    const sw = this.cameras.main.width;
    const sh = this.cameras.main.height;
    if (this.bg) this.bg.destroy();


    this.letter?.destroy();
    this.letterFilled?.destroy();
    this.guideGraphics?.destroy();
    this.drawGraphics?.destroy();
    this.startMarker?.destroy();
    this.bg = this.add.image(sw / 2, sh / 2, "bg")
    .setOrigin(0.5)
    .setDisplaySize(sw, sh)   // makes it fill the screen
    .setDepth(-10);           // ensures it stays behind everything

    // FIXED: scaleFactor now valid
    this.scaleFactor = (sh * 0.65) / this.originalH;

    this.letter = this.add.image(sw / 2, sh / 2, "letter_dotted")
        .setScale(this.scaleFactor)
        .setOrigin(0.5);

    this.letterFilled = this.add.image(sw / 2, sh / 2, "letter_filled")
        .setScale(this.scaleFactor)
        .setOrigin(0.5)
        .setVisible(false);

    // FIX: create new graphics objects
    this.guideGraphics = this.add.graphics();
    this.drawGraphics  = this.add.graphics();

    // FIX: update trace path AFTER scaling
    this.tracePath = this.originalTracePoints.map(p => ({
        x: (p.x - this.originalW / 2) * this.scaleFactor + sw / 2,
        y: (p.y - this.originalH / 2) * this.scaleFactor + sh / 2
    }));

    // Draw new guide + start marker
    this.drawGuidePath();
    this.setupStartMarker();
}

    // ---------------------------------------------------
    // HANDLE SCREEN RESIZE
    // ---------------------------------------------------
    handleResize(gameSize) {
        const width = gameSize.width;
        const height = gameSize.height;

        this.cameras.resize(width, height);

        // Recalculate everything responsively
        this.createLayout();
    }

    // -----------------------------
    // SCALE COORDINATES
    // -----------------------------
    scaleTracePoints(points, ow, oh, scale, sw, sh) {
        return points.map(p => ({
            x: (p.x - ow / 2) * scale + sw / 2,
            y: (p.y - oh / 2) * scale + sh / 2
        }));
    }

    // -----------------------------
    // GUIDE PATH (DOTTED LINE)
    // -----------------------------
    drawGuidePath() {
        this.guideGraphics.clear();
        this.guideGraphics.lineStyle(6, 0x00ff00, 1);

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
    // START MARKER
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

        // Must start close to dot
        if (Phaser.Math.Distance.Between(pointer.x, pointer.y, start.x, start.y) > 40)
            return;

        this.tracing = true;
        this.drawPoints = [];
        this.startMarker?.destroy();
    }

    // -----------------------------
    // TRACE MOVE
    // -----------------------------
    traceMove(pointer) {
        if (!this.tracing) return;

        this.drawPoints.push({ x: pointer.x, y: pointer.y });

        // Draw user line (thick green)
        this.drawGraphics.clear();
        this.drawGraphics.lineStyle(30, 0x00ff00, 1);
        this.drawGraphics.beginPath();

        const p0 = this.drawPoints[0];
        this.drawGraphics.moveTo(p0.x, p0.y);

        for (let p of this.drawPoints) {
            this.drawGraphics.lineTo(p.x, p.y);
        }

        this.drawGraphics.strokePath();

        // Validate each point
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

        const score = this.calculateSuccessRate();

        if (score >= this.requiredPercent) this.successTrace();
        else this.failTrace();
    }

    // -----------------------------
    // VALIDATION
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
            if (this.validatePoint(p.x, p.y)) correct++;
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
    // SUCCESS — SHOW FILLED PNG
    // -----------------------------
    successTrace() {
        this.drawGraphics.clear();
        this.sound.play("success");
    this.drawGraphics.clear();

    // Remove dotted path
    this.guideGraphics.clear();

        // Hide dotted PNG
        this.letter.setVisible(false);

        // Show filled PNG
        this.letterFilled.setVisible(true);
    }
}
