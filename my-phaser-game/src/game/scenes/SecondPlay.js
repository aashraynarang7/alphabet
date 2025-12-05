
export default class SecondPlay extends Phaser.Scene {
    constructor() {
        super("TraceScene");

        this.tracePath = [];      // predefined D path
        this.drawPoints = [];     // user traced points
        this.tracing = false;     // flag
        this.errorMargin = 20;    // ±20px tolerance
        this.requiredPercent = 0.90; // 90% path required
    }

    preload() {
        this.load.image("bg", "assets/background.jpg");
        this.load.image("letter", "assets/D.jpg");
        this.load.audio("start", "assets/success.mp3");
        this.load.audio("fail", "assets/fail.mp3");
        this.load.audio("success", "assets/success.mp3");
    }

    create() {
        const { width, height } = this.scale;

        // -------------------------
        // BACKGROUND
        // -------------------------
        // let bg = this.add.image(width / 2, height / 2, "bg")
        // bg.setDisplaySize(height*0.8, height*0.8).setOrigin(0.5,0.5);

        // -------------------------
        // TITLE
        // -------------------------
        this.add.text(width / 2, 40, "Let’s write Da!", {
            fontSize: "48px",
            color: "#ff0000",
            fontFamily: "Arial",
            fontStyle: "bold"
        }).setOrigin(0.5);

        // -------------------------
        // LETTER
        // -------------------------
        this.letter = this.add.image(width / 2, height / 2, "letter");
        this.letter.setScale(1);
        this.letter.setOrigin(0.5,0.5)
        // -------------------------
        // GRAPHICS LAYERS
        // -------------------------
        this.guideGraphics = this.add.graphics();      // dotted guide line
        this.drawGraphics = this.add.graphics();       // user trace line

        // -------------------------
        // LOAD PATH & DRAW GUIDE
        // -------------------------
        this.loadTracePath();
        this.drawGuidePath();

        // -------------------------
        // START MARKER
        // -------------------------
        this.setupStartMarker();

        this.sound.play("start");

        // -------------------------
        // INPUT CONTROLS
        // -------------------------
        this.input.on("pointerdown", this.startTrace, this);
        this.input.on("pointermove", this.traceMove, this);
        this.input.on("pointerup", this.endTrace, this);
    }

    // ---------------------------------------------------
    // DEFINE TRACE PATH POINTS FOR THE LETTER "D"
    // ---------------------------------------------------
    loadTracePath() {
        // Example "D" shaped path (you will replace with accurate points)
        this.tracePath = [
            { x: 400, y: 250 },
            { x: 400, y: 300 },
            { x: 400, y: 350 },
            { x: 420, y: 380 },
            { x: 460, y: 400 },
            { x: 520, y: 380 },
            { x: 560, y: 340 },
            { x: 580, y: 290 },
            { x: 560, y: 240 },
            { x: 520, y: 200 },
            { x: 450, y: 180 },
            { x: 400, y: 210 }
        ];
    }

    // ---------------------------------------------------
    // DRAW DOTTED GUIDE PATH
    // ---------------------------------------------------
    drawGuidePath() {
        this.guideGraphics.clear();
        this.guideGraphics.lineStyle(6, 0x00aa00, 1);  // green dotted path

        for (let i = 0; i < this.tracePath.length - 1; i++) {
            const p1 = this.tracePath[i];
            const p2 = this.tracePath[i + 1];

            this.drawDottedLine(this.guideGraphics, p1.x, p1.y, p2.x, p2.y, 10, 10);
        }
    }

    drawDottedLine(g, x1, y1, x2, y2, dot, gap) {
        let length = Phaser.Math.Distance.Between(x1, y1, x2, y2);
        let steps = Math.floor(length / (dot + gap));
        let dx = (x2 - x1) / steps;
        let dy = (y2 - y1) / steps;

        for (let i = 0; i < steps; i++) {
            let startX = x1 + dx * i;
            let startY = y1 + dy * i;
            let endX = startX + dx * (dot / (dot + gap));
            let endY = startY + dy * (dot / (dot + gap));

            g.beginPath();
            g.moveTo(startX, startY);
            g.lineTo(endX, endY);
            g.strokePath();
        }
    }

    // ---------------------------------------------------
    // START MARKER
    // ---------------------------------------------------
    setupStartMarker() {
        const first = this.tracePath[0];

        this.startMarker?.destroy();
        this.startMarker = this.add.circle(first.x, first.y, 15, 0x00ff00, 1);

        this.tweens.add({
            targets: this.startMarker,
            scale: 1.3,
            duration: 500,
            yoyo: true,
            repeat: -1
        });
    }

    // ---------------------------------------------------
    // START TRACING
    // ---------------------------------------------------
    startTrace(pointer) {
        const first = this.tracePath[0];

        if (Phaser.Math.Distance.Between(pointer.x, pointer.y, first.x, first.y) > this.errorMargin) {
            return; // not starting at the green dot
        }

        this.tracing = true;
        this.drawPoints = [];

        if (this.startMarker) this.startMarker.destroy();
    }

    // ---------------------------------------------------
    // MOVE TRACING
    // ---------------------------------------------------
    traceMove(pointer) {
        if (!this.tracing) return;

        this.drawPoints.push({ x: pointer.x, y: pointer.y });

        // Draw user green line
        this.drawGraphics.clear();
        this.drawGraphics.lineStyle(12, 0x00ff00, 1);
        this.drawGraphics.beginPath();

        if (this.drawPoints.length > 0) {
            let p0 = this.drawPoints[0];
            this.drawGraphics.moveTo(p0.x, p0.y);

            for (let p of this.drawPoints) {
                this.drawGraphics.lineTo(p.x, p.y);
            }
        }
        this.drawGraphics.strokePath();

        // Validate point
        if (!this.validateTracePoint(pointer.x, pointer.y)) {
            this.failTrace();
        }
    }

    // ---------------------------------------------------
    // END TRACING
    // ---------------------------------------------------
    endTrace() {
        if (!this.tracing) return;
        this.tracing = false;

        let correct = this.calculateSuccessRate();

        if (correct >= this.requiredPercent) {
            this.successTrace();
        } else {
            this.failTrace();
        }
    }

    // ---------------------------------------------------
    // VALIDATION
    // ---------------------------------------------------
    validateTracePoint(x, y) {
        let closest = this.getClosestPathPoint(x, y);
        return closest <= this.errorMargin;
    }

    getClosestPathPoint(x, y) {
        let min = Infinity;
        for (let p of this.tracePath) {
            let d = Phaser.Math.Distance.Between(x, y, p.x, p.y);
            if (d < min) min = d;
        }
        return min;
    }

    calculateSuccessRate() {
        let passed = 0;

        for (let p of this.drawPoints) {
            if (this.getClosestPathPoint(p.x, p.y) <= this.errorMargin) {
                passed++;
            }
        }

        return passed / this.tracePath.length;
    }

    // ---------------------------------------------------
    // FAIL
    // ---------------------------------------------------
    failTrace() {
        this.tracing = false;
        this.drawGraphics.clear();  // do NOT touch guide
        this.sound.play("fail");
        this.setupStartMarker();
    }

    // ---------------------------------------------------
    // SUCCESS
    // ---------------------------------------------------
    successTrace() {
        this.drawGraphics.clear();
        this.sound.play("success");

        this.tweens.add({
            targets: this.letter,
            tint: 0xffd700,
            duration: 500
        });
    }
}














