export default class Game9 extends Phaser.Scene {
  constructor() {
    super("Game9");

    // PNG reference size
    this.originalW = 425;
    this.originalH = 451;
this.reachedEndPoint = false;
this.currentOrientation = null;     // "portrait" or "landscape"
this.orientationLock = false;       // prevents double rebuild

    // DO NOT MODIFY — original trace points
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
      { x: 100.2, y: 114.6 },
    ];
    this.baseStroke = 28; // Reference stroke thickness (desktop)
    this.baseStartRadius = 18; // Green start-dot radius
    this.strokeScale = 1; // Calculated each layout
    this.trail=80;
    this.errorMargin = 40;
    this.requiredPercent = 0.85;
    this.drawPoints = [];
    this.tracing = false;
        this.landscape =false
  }

  preload() {
    this.load.image("bg", "assets/background.png");
    this.load.image("arrow", "assets/arrow.png");
    this.load.image("replay_btn", "assets/replay.png");
    this.load.image("letter_dotted", "assets/D.png");
    this.load.image("letter_filled", "assets/Ds.png");
    this.load.audio("letter_sound", "assets/D.mp3");

    this.load.audio("start", "assets/success.mp3");
    this.load.audio("fail", "assets/fail.mp3");
    this.load.audio("success", "assets/yay.mp3");
  }

  create() {
    
    this.createLayout();
    // Play D sound after a slight delay
    this.time.delayedCall(1000, () => {
      this.bgSound = this.sound.add("letter_sound", {
        volume: 1,
        loop: false,
      });
      this.bgSound.play();
    });

    // Input listeners
    this.input.on("pointerdown", this.startTrace, this);
    this.input.on("pointermove", this.traceMove, this);
    this.input.on("pointerup", this.endTrace, this);

    // Responsive resize
    this.checkOrientation();

    // Listen for device rotation
window.addEventListener("orientationchange", () => {
    if (this.tracing) return; // Don't rebuild in middle of drawing
    this.checkOrientation()
});
let resizeCooldown = false;

window.addEventListener("resize", () => {
    if (this.orientationLock) return;    // ignore resize while rotating
    if (this.tracing) return;            // avoid break during drawing

    // tiny debounce to avoid mid-rotation calls
    clearTimeout(this._resizeTimer);
    this._resizeTimer = setTimeout(() => {
        this.checkOrientation();
    }, 300);
});

    // window.addEventListener("resize", () => {
    //   this.checkOrientation();
    // });
  }

//   checkOrientation() {
//     // this.handleResize();
//     // 💥 Prevent layout rebuild while drawing (fixes flicker)
//     if (this.tracing) return;

//     const isPortrait = window.innerHeight > window.innerWidth;
    
//     if (isPortrait) {
//         this.isPortrait=true;
//     //   this.bg.setRotation(Math.PI / 2).setDisplaySize(sw, sh).setDepth(-5);;
//       this.scaleFactor = (this.cameras.main.height * 0.50) / this.originalH;
//     } else {
//       this.bg.setRotation(0);
//       this.scaleFactor = (this.cameras.main.height * 0.65) / this.originalH;
//     }

//   }
checkOrientation() {
    if (this.orientationLock) return;   // prevent spam during rotation

    const isPortrait = window.innerHeight > window.innerWidth;
    const newMode = isPortrait ? "portrait" : "landscape";

    if (newMode === this.currentOrientation) return; // no duplicate rebuild
    this.currentOrientation = newMode;

    this.orientationLock = true;

    // Allow rotation to settle before applying layout
    setTimeout(() => {
        if (newMode === "portrait") {
            this.enterPortraitMode();
        } else {
            this.enterLandscapeMode();
        }
        this.orientationLock = false;
    }, 350);
}
enterPortraitMode() {
    const overlay = document.getElementById("rotate-lock");
    overlay.style.display = "flex";

    this.scene.pause();

    this.bg.setRotation(Math.PI / 2);
    this.bg.setAlpha(0.2);

    this.letter?.setVisible(false);
    this.letterFilled?.setVisible(false);
    this.arrow?.setVisible(false);

    this.drawGraphics.clear();
    this.guideGraphics.clear();
    this.startMarker?.destroy(); 
}
enterLandscapeMode() {
    const overlay = document.getElementById("rotate-lock");
    overlay.style.display = "none";

    this.scene.resume();

    this.bg.setRotation(0);
    this.bg.setAlpha(1);

    // Only now rebuild layout
    this.createLayout();
}

enablePortraitMode() {
    const overlay = document.getElementById("rotate-lock");
    if (overlay) overlay.style.display = "flex";

    this.scene.pause();

    // Hide letter, paths, and arrow
    this.letter?.setVisible(false);
    this.letterFilled?.setVisible(false);
    this.arrow?.setVisible(false);
    this.startMarker?.destroy();
    this.guideGraphics?.clear();
    this.drawGraphics?.clear();

    // Make background subtle
    this.bg.setRotation(Math.PI / 2);
    this.bg.setAlpha(0.2);
}
enableLandscapeMode() {
    this.landscape =true
    const overlay = document.getElementById("rotate-lock");
    if (overlay) overlay.style.display = "none";

    this.scene.resume();

    this.bg.setRotation(0);
    this.bg.setAlpha(1);

    // Rebuild clean
    this.createLayout();
}

  

  // ---------------------------------------------------------
  // RESPONSIVE LAYOUT
  // ---------------------------------------------------------
  createLayout() {
    const sw = this.cameras.main.width;
    const sh = this.cameras.main.height;

    // Clear old objects
    this.bg?.destroy();
    this.letter?.destroy();
    this.letterFilled?.destroy();
    this.guideGraphics?.destroy();
    this.drawGraphics?.destroy();
    this.startMarker?.destroy();
    this.arrow?.destroy();
    // Screen-based scale: normalize to 1080px height reference

    // NEW: correct scaleFactor defined first
    this.scaleFactor = (sh * 0.65) / this.originalH;

    // Background full screen
    this.bg = this.add
      .image(sw / 2, sh / 2, "bg")
      .setDisplaySize(sw, sh)
      .setDepth(-5);

    // Dotted tracing image
    this.letter = this.add
      .image(sw / 2, sh / 2, "letter_dotted")
      .setScale(this.scaleFactor)
      .setOrigin(0.5);

    // Filled version (hidden initially)
    this.letterFilled = this.add
      .image(sw / 2, sh / 2, "letter_filled")
      .setScale(this.scaleFactor)
      .setOrigin(0.5)
      .setVisible(false);

    // Arrow pointer (NOW scaled correctly)
    this.arrow = this.add
      .image(0, 0, "arrow")
      .setOrigin(0, 0.5)
      .setScale(Math.max(this.scaleFactor, 0.25))
      .setVisible(false);

    // ARROW ANIMATION
    this.tweens.add({
      targets: this.arrow,
      scale: { from: this.arrow.scale, to: this.arrow.scale * 1.2 },
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // Graphics layers
    this.guideGraphics = this.add.graphics();
    this.drawGraphics = this.add.graphics();

    // Scale tracing path
    this.tracePath = this.originalTracePoints.map((p) => ({
      x: (p.x - this.originalW / 2) * this.scaleFactor + sw / 2,
      y: (p.y - this.originalH / 2) * this.scaleFactor + sh / 2,
    }));

    // Draw dotted guide + start marker
    this.drawGuidePath();
    this.setupStartMarker();
  }

handleResize() {
    if (this.tracing) return; // avoid flicker on mobile
    this.createLayout();
}

  // ---------------------------------------------------------
  // DRAW GUIDE
  // ---------------------------------------------------------
//   drawGuidePath() {
//     this.guideGraphics.clear();
//     this.guideGraphics.lineStyle(6 * this.scaleFactor, 0x00ff00, 1);

//     for (let i = 0; i < this.tracePath.length - 1; i++) {
//       const p1 = this.tracePath[i];
//       const p2 = this.tracePath[i + 1];
//       this.drawDottedLine(this.guideGraphics, p1.x, p1.y, p2.x, p2.y, 12, 12);
//     }
//     const p1 = this.tracePath[this.tracePath.length - 1];
//     const p2 = this.tracePath[0];
//     this.drawDottedLine(this.guideGraphics, p1.x, p1.y, p2.x, p2.y, 12, 12);
//   }
  getNextPathDirection(pointerX, pointerY) {
    let closestIndex = 0;
    let closestDist = Infinity;

    // Find the closest trace path point to current pointer
    for (let i = 0; i < this.tracePath.length; i++) {
      let p = this.tracePath[i];
      let dist = Phaser.Math.Distance.Between(pointerX, pointerY, p.x, p.y);

      if (dist < closestDist) {
        closestDist = dist;
        closestIndex = i;
      }
    }

    // Next point, clamped to last index
    let nextIndex = Math.min(closestIndex + 1, this.tracePath.length - 1);
    let nextPoint = this.tracePath[nextIndex];

    return nextPoint;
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

  // ---------------------------------------------------------
  // START MARKER
  // ---------------------------------------------------------
  setupStartMarker() {
    const p = this.tracePath[0];

    this.startMarker?.destroy();

    this.startMarker = this.add.circle(
      p.x + 2,
      p.y + 1,
      18 * this.scaleFactor,
      0x00ff00
    );

    this.tweens.add({
      targets: this.startMarker,
      scale: { from: 1, to: 1.3 },
      duration: 500,
      yoyo: true,
      repeat: -1,
    });
  }

  // ---------------------------------------------------------
  // TRACING LOGIC
  // ---------------------------------------------------------
  startTrace(pointer) {
    const start = this.tracePath[0];
    this.reachedEndPoint = false;

    // Check start precision
    if (
      Phaser.Math.Distance.Between(pointer.x, pointer.y, start.x, start.y) > 40
    ) {
      return;
    }

    this.tracing = true;
    this.drawPoints = [];
    this.startMarker?.destroy();

    // Show arrow
    this.arrow.setVisible(true).setPosition(pointer.x, pointer.y);
  }

  traceMove(pointer) {
    if (!this.tracing) return;

    // Move arrow
    this.arrow.setPosition(pointer.x, pointer.y);

    // Make arrow point toward the correct next path direction
    let nextPoint = this.getNextPathDirection(pointer.x, pointer.y);
    let angle = Phaser.Math.Angle.Between(
      pointer.x,
      pointer.y,
      nextPoint.x,
      nextPoint.y
    );
    this.arrow.setRotation(angle);

    // Hide arrow when reaching end of trace path
    const lastPoint = this.tracePath[this.tracePath.length - 1];
    if (
      Phaser.Math.Distance.Between(
        pointer.x,
        pointer.y,
        lastPoint.x,
        lastPoint.y
      ) < 15
    ) {
      this.arrow.setVisible(false);
    }

    // Record tracing
    this.drawPoints.push({ x: pointer.x, y: pointer.y });

    // Draw stroke
    this.drawGraphics.clear();
    this.drawGraphics.lineStyle(28 * this.scaleFactor, 0x00ff00, 1);
    this.drawGraphics.beginPath();
    this.drawGraphics.moveTo(this.drawPoints[0].x, this.drawPoints[0].y);

    for (let p of this.drawPoints) {
      this.drawGraphics.lineTo(p.x, p.y);
    }
    this.drawGraphics.strokePath();

    // Validate drawing
    if (!this.validatePoint(pointer.x, pointer.y)) {
      this.failTrace();
    }
    if (Phaser.Math.Distance.Between(pointer.x, pointer.y, lastPoint.x, lastPoint.y) < 15) {
    this.arrow.setVisible(false);
    this.reachedEndPoint = true;   // 👈 NEW
}

  }

endTrace() {
    if (!this.tracing) return;

    this.tracing = false;

    let score = this.calculateSuccessRate();

    // ❗ NEW RULE: final point must be touched
    if (!this.reachedEndPoint) {
        this.failTrace();
        return;
    }

    if (score >= this.requiredPercent) {
        this.successTrace();
    } else {
        this.failTrace();
    }
    this.reachedEndPoint = false;

}

  // ---------------------------------------------------------
  // PATH VALIDATION
  // ---------------------------------------------------------
  validatePoint(x, y) {
    let min = Infinity;

    for (let p of this.tracePath) {
      let d = Phaser.Math.Distance.Between(x, y, p.x, p.y);
      if (d < min) min = d;
    }

    return min <= this.errorMargin;
  }

  calculateSuccessRate() {
    let covered = 0;

    for (let pathPoint of this.tracePath) {
      let near = this.drawPoints.some(
        (dp) =>
          Phaser.Math.Distance.Between(dp.x, dp.y, pathPoint.x, pathPoint.y) <=
          this.errorMargin
      );

      if (near) covered++;
    }

    return covered / this.tracePath.length;
  }

  // ---------------------------------------------------------
  // FAIL
  // ---------------------------------------------------------
  failTrace() {
    this.tracing = false;
    this.drawGraphics.clear();
    this.arrow.setVisible(false);
    this.sound.play("fail");
    this.setupStartMarker();
        this.tweens.add({
        targets: this.letter,         // shake the dotted letter
        x: this.letter.x + 8,
        duration: 50,
        yoyo: true,
        repeat: 4,
        ease: "Sine.easeInOut",
        onComplete: () => {
            this.letter.setPosition(
                this.cameras.main.width / 2,
                this.cameras.main.height / 2
            );
        }
    });
        this.guideGraphics.clear();
    this.trail=30;
    // REPLAY the dotted path animation from start
    this.currentGuideIndex = 0;
    this.animateGuideBuild();  

  }
  drawGuidePath() {
    this.guideGraphics.clear();

    // Size of each dot
    const dotLength = 12 * this.scaleFactor;
    const gapLength = 12 * this.scaleFactor;

    // Keep an array of line segments for animation
    this.guideSegments = [];

    for (let i = 0; i < this.tracePath.length - 1; i++) {
        let p1 = this.tracePath[i];
        let p2 = this.tracePath[i + 1];

        const length = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
        const steps = Math.floor(length / (dotLength + gapLength));
        const dx = (p2.x - p1.x) / steps;
        const dy = (p2.y - p1.y) / steps;

        for (let s = 0; s < steps; s++) {
            let sx = p1.x + dx * s;
            let sy = p1.y + dy * s;
            let ex = sx + dx * (dotLength / (dotLength + gapLength));
            let ey = sy + dy * (dotLength / (dotLength + gapLength));

            this.guideSegments.push({ sx, sy, ex, ey });
        }
    }

    // Hide them initially
    this.currentGuideIndex = 0;

    // Start animation
    this.animateGuideBuild();
}

  animateGuideBuild() {
    if (this.currentGuideIndex >= this.guideSegments.length) {
        // Guide complete → show start marker
        this.setupStartMarker();
        return;
    }

    // Draw next segment
    let seg = this.guideSegments[this.currentGuideIndex];
    this.guideGraphics.lineStyle(6 * this.scaleFactor, 0x00ff00, 1);
    this.guideGraphics.beginPath();
    this.guideGraphics.moveTo(seg.sx, seg.sy);
    this.guideGraphics.lineTo(seg.ex, seg.ey);
    this.guideGraphics.strokePath();

    this.currentGuideIndex++;

    // Speed of reveal: repeat every 12ms (very smooth)
    this.time.delayedCall(this.trail, () => this.animateGuideBuild());
}

  // ---------------------------------------------------------
  // SUCCESS — BEAUTIFUL CELEBRATION
  // ---------------------------------------------------------
  // ---------------------------------------------------------
  // SUCCESS — FILLED LETTER POP → HURRAY SCREEN
  // ---------------------------------------------------------
  successTrace() {
    this.reachedEndPoint = false;

    this.drawGraphics.clear();
    this.arrow.setVisible(false);
    this.guideGraphics.clear();
    this.sound.play("start");

    const sw = this.cameras.main.width;
    const sh = this.cameras.main.height;

    // --------------------------------------------------------
    // STEP 1 — Swap to FILLED letter
    // --------------------------------------------------------
    this.letter.setVisible(false);
    this.letterFilled.setVisible(true);

    // start slightly small
    this.letterFilled.setScale(this.scaleFactor * 0.6);
    this.letterFilled.setAlpha(0);

    // POP-IN tween (NO REPEAT, NO YOYO)
    this.tweens.add({
      targets: this.letterFilled,
      scale: this.scaleFactor * 1.1, // slightly bigger
      alpha: 1,
      duration: 400,
      ease: "Back.Out",
      onComplete: () => {
        // settle back to normal size
        this.tweens.add({
          targets: this.letterFilled,
          scale: this.scaleFactor,
          duration: 250,
          ease: "Sine.easeOut",

          // When finished → show HURRAY screen
          onComplete: () => {
            this.showHurrayScreen();
          },
        });
      },
    });
  }
  showHurrayScreen() {
    const sw = this.cameras.main.width;
    const sh = this.cameras.main.height;

    this.sound.play("success");

    // -----------------------------------------------------
    // 1) DIM BACKGROUND (FADE IN)
    // -----------------------------------------------------
    this.dimmer?.destroy();
    this.dimmer = this.add
      .rectangle(sw / 2, sh / 2, sw, sh, 0x000000)
      .setAlpha(0)
      .setDepth(5);

    this.tweens.add({
      targets: this.dimmer,
      alpha: 0.5,
      duration: 300,
      ease: "Sine.easeOut",
    });

    // -----------------------------------------------------
    // 2) HURRAY TEXT (BEAUTIFUL ORANGE POP ANIMATION)
    // -----------------------------------------------------
    const hurrayText = this.add
      .text(sw / 2, sh * 0.3, "HURRAY!", {
        fontSize: Math.floor(sh * 0.15) + "px", // responsive font
        fontFamily: "Arial Black",
        color: "#ff8800",
        stroke: "#ffd700",
        strokeThickness: 10,
        shadow: { blur: 25, color: "#ff5500" },
      })
      .setOrigin(0.5)
      .setDepth(10)
      .setScale(0)
      .setAlpha(0);

    // POP ANIMATION
    this.tweens.add({
      targets: hurrayText,
      scale: 1.15,
      alpha: 1,
      duration: 700,
      ease: "Back.Out",
    });

    // -----------------------------------------------------
    // 3) OPTIONAL CONFETTI (SAFE + SINGLE EMITTER)
    // -----------------------------------------------------
    // Uncomment if you want confetti:
    /*
    const confetti = this.add.particles("arrow").setDepth(12);
    confetti.createEmitter({
        x: sw / 2,
        y: -20,
        speed: { min: 300, max: 700 },
        angle: { min: 180, max: 360 },
        scale: { start: 0.35, end: 0 },
        alpha: { start: 1, end: 0 },
        gravityY: 900,
        lifespan: 1500,
        quantity: 35,
        blendMode: "ADD"
    });
    */

    // -----------------------------------------------------
    // 4) FILLED IMAGE POP ANIMATION (NO LOOP)
    // -----------------------------------------------------
    this.letterFilled.setVisible(true).setDepth(9);
    this.tweens.add({
      targets: this.letterFilled,
      scale: this.scaleFactor * 1.25,
      duration: 600,
      ease: "Back.Out",
    });

    // -----------------------------------------------------
    // 5) REPLAY BUTTON (IMAGE)
    // -----------------------------------------------------
    const replayBtn = this.add
      .image(sw / 2, sh * 0.7, "replay_btn")
      .setOrigin(0.5)
      .setScale(Math.max(this.scaleFactor * 0.8, 0.5))
      .setAlpha(0)
      .setDepth(10)
      .setInteractive({ useHandCursor: true });

    // Fade-in animation
    this.tweens.add({
      targets: replayBtn,
      alpha: 1,
      scale: replayBtn.scale * 1.05,
      duration: 700,
      ease: "Sine.easeOut",
    });

    replayBtn.on("pointerdown", () => {
      this.scene.restart();
    });

    // -----------------------------------------------------
    // 6) RESPONSIVE RESIZE HANDLING
    // -----------------------------------------------------
    this.scale.on("resize", () => {
      this.positionHurrayScreen(hurrayText, replayBtn);
    });

    // Initial adjustment
    this.positionHurrayScreen(hurrayText, replayBtn);
  }
  positionHurrayScreen(hurrayText, replayBtn) {
    const sw = this.cameras.main.width;
    const sh = this.cameras.main.height;

    // Adjust dim background
    this.dimmer?.setPosition(sw / 2, sh / 2);
    this.dimmer?.setDisplaySize(sw, sh);
    // Hurray text responsive
    if (hurrayText) {
      hurrayText.setFontSize(Math.floor(sh * 0.15));
      hurrayText.setPosition(sw / 2, sh * 0.3);
    }

    // Replay button responsive
    if (replayBtn) {
      replayBtn.setPosition(sw / 2, sh * 0.7);
    }

    // Filled D image remains centered
    if (this.letterFilled) {
      this.letterFilled.setPosition(sw / 2, sh / 2);
    }
  }

  // ---------------------------------------------------------
  // SHOW HURRAY SCREEN AFTER LETTER POP ANIMATION
  // ---------------------------------------------------------

  // ---------------------------------------------------------
  // SUCCESS
  // ---------------------------------------------------------
  // successTrace() {
  //     this.drawGraphics.clear();
  //     this.arrow.setVisible(false);

  //     this.guideGraphics.clear();
  //     this.sound.play("success");

  //     // Show filled PNG
  //     this.letter.setVisible(false);
  //     this.letterFilled.setVisible(true);
  // }
}
