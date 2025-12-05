/**
 * PlayTrace Scene: Core logic for the letter tracing game.
 * The game uses Phaser.Scene to manage drawing, input, and validation 
 * to guide the user in tracing a multi-stroke letter 'D' (representing 'Da').
*/


export class PlayTrace extends Phaser.Scene {
    // Stores the predefined coordinate points for all strokes
    strokePaths; 
    // Stores the user's drawn points for the current stroke
    drawPoints; 
    // Pixel tolerance for tracing accuracy (±20 pixels)
    tolerance = 20; 
    // Current stroke index being traced
    currentStrokeIndex = 0; 
    // Flag to track if the pointer is actively tracing
    tracing = false; 
    // Graphics object used to draw the user's line and the dotted path
    graphics; 
    // The main letter image
    letter; 
    // The pulsing green circle marker for the start of the current stroke
    startMarker;
    /**
     * Constructor for the scene. Sets the key and initializes variables.
     */
    constructor() {
        // Calls the parent constructor with a unique scene key
        super("TraceScene");
        this.strokePaths = [];
        this.drawPoints = [];
    }

    /**
     * Preloads all required assets (images and audio).
     */
    preload() {
        // Sets the base path for assets
        this.load.setPath("assets/"); 
        // Loads the placeholder letter image
        this.load.image("letter", "D.jpg"); 
        //this.load.image("background", "background.png")
        // Loads audio files as required by the game concept
        this.load.audio("start", "success.mp3"); 
        this.load.audio("fail", "success.mp3"); 
        this.load.audio("success", "success.mp3"); 
    }

    /**
     * Creates and initializes all game objects and listeners.
     */
    create() {
        // --- VISUAL LAYOUT & BACKGROUND SETUP ---

        // Draw the custom notebook aesthetic background using Phaser Graphics
        this.drawNotebookBackground();

        // Adds the title text
        this.add.text(400, 40, "Let’s write Da!", {
            fontSize: "40px",
            fontFamily: "Arial",
            color: "#333333" // Dark color for readability
        }).setOrigin(0.5); // Center the title

        // Letter: The large, high-resolution letter D is displayed in the center
        this.letter = this.add.image(400, 300, "letter").setScale(1.0); 

        // --- PATH & TRACING SETUP ---
        
        // Loads the coordinate points for the multi-stroke path
        this.loadTracePath(); 
        
        // Initializes the Graphics object for drawing the user's line
        this.graphics = this.add.graphics({ lineStyle: { width: 10, color: 0x00d280 }}); 

        // Draws the initial dotted/guide path for the user to follow
        this.drawGuidePath(); 
        
        // Sets up the visual marker for the starting point of the first stroke
        this.setupStartMarker(); 

        // Play the starting audio cue
        this.sound.play("start"); 

        // --- INPUT EVENTS ---
        
        // Event listener for when the user starts touching/clicking
        this.input.on("pointerdown", this.startTrace, this); 
        // Event listener for when the user drags the pointer
        this.input.on("pointermove", this.traceMove, this); 
        // Event listener for when the user releases the pointer
        this.input.on("pointerup", this.endTrace, this); 
    }
        // create(){
        //     this.add.image(width/2, height/2,"background").setOrigin(0.5,0.5).setDisplaySize()
        // }
    /**
     * Defines the background visually, mimicking the notebook_background.html aesthetic.
     */
    drawNotebookBackground() {
        // Graphics object for drawing static background elements
        const bgGraphics = this.add.graphics();
        // The game area is 800x600, positioned at 0, 0 in the scene.

        // 1. Soft Cream Background (The Paper: #FFFBE6)
        bgGraphics.fillStyle(0xFFFBE6, 1);
        bgGraphics.fillRect(0, 0, 800, 600);

        // 2. Pink Margin Line (Vertical: #FF9AA2)
        bgGraphics.lineStyle(4, 0xFF9AA2, 1);
        bgGraphics.beginPath();
        bgGraphics.moveTo(80, 0); // Start at X=80, top
        bgGraphics.lineTo(80, 600); // End at X=80, bottom
        bgGraphics.stroke();

        // 3. Ruled Mint Dashed Lines (Horizontal Lines: #B5EAD7)
        const lineHeight = 40; // 40-pixel spacing
        const startY = 100; // Start below the title area

        bgGraphics.lineStyle(2, 0xB5EAD7, 1); // Mint Green, 2px wide
        
        // Loop to draw horizontal dashed lines
        for (let y = startY; y < 600; y += lineHeight) {
            bgGraphics.strokeLineShape(new Phaser.Geom.Line(0, y, 800, y));
            // Note: Phaser Graphics doesn't support stroke-dasharray directly for lines, 
            // but the dashed effect will be achieved later for the trace path.
        }
    }

    /**
     * Defines the path points for the letter (simplified capital 'D' in two strokes).
     */
    loadTracePath() {
        // Defines coordinate points for each required stroke
        this.strokePaths = [
            // Stroke 1: Vertical Line (Top to Bottom)
            [
                {x: 350, y: 250}, 
                {x: 350, y: 400},
                {x: 350, y: 550} 
            ],
            // Stroke 2: Curved Arc (Top-Right, Down, Up)
            [
                {x: 350, y: 250}, // Starts at same point as 1
                {x: 550, y: 350},
                {x: 550, y: 450},
                {x: 350, y: 550} // Ends at same point as 1
            ]
        ];
        
        // Flattens the multi-stroke path into a single array for easier overall progress calculation
        this.allPathPoints = this.strokePaths.flat();
    }
    
    /**
     * Draws the visual guide (dotted path) for the currently active stroke.
     */
    drawGuidePath() {
        // Clear previous guide
        this.graphics.clear(); 
        
        // Style for the dotted path
        this.graphics.lineStyle(4, 0xAAAAAA, 0.7); // Light gray, semi-transparent
        
        // Retrieve the points for the current stroke
        const currentPath = this.strokePaths[this.currentStrokeIndex];
        
        if (!currentPath) return; // Exit if all strokes are complete

        // Use a path geometry object to get points for a dashed effect
        const path = new Phaser.Curves.Spline(currentPath);
        const pathPoints = path.getPoints(currentPath.length * 10); // Generate 10 points between guide points

        // Iterate through generated points to draw the 'dotted' guide
        for (let i = 0; i < pathPoints.length; i += 10) { // Draw a small line segment every 10 steps
            if (i > 0 && i < pathPoints.length) {
                this.graphics.strokeLineShape(new Phaser.Geom.Line(
                    pathPoints[i - 1].x, pathPoints[i - 1].y,
                    pathPoints[i].x, pathPoints[i].y
                ));
            }
        }
        
        // Add start number label (1 or 2)
        const startPoint = currentPath[0];
        this.add.text(startPoint.x - 20, startPoint.y - 30, (this.currentStrokeIndex + 1).toString(), {
            fontSize: "24px",
            color: "#FFFFFF",
            backgroundColor: "#FF99AA"
        }).setOrigin(0.5);
    }
    
    /**
     * Sets up the pulsing green circle at the start of the current stroke.
     */
    setupStartMarker() {
        // Destroy existing marker if present
        if (this.startMarker) {
            this.startMarker.destroy();
        }
        
        const startPoint = this.strokePaths[this.currentStrokeIndex][0];
        
        // Create a circular marker
        this.startMarker = this.add.circle(startPoint.x, startPoint.y, 15, 0x00FF00);
        this.startMarker.setAlpha(0.8);
        
        // Adds a tween (animation) to make the marker pulse
        this.tweens.add({
            targets: this.startMarker,
            scale: 1.5,
            alpha: 0.3,
            duration: 500,
            yoyo: true, // Reverses the tween after completion
            repeat: -1 // Loops indefinitely
        });
    }

    /**
     * Initiates the tracing process when the pointer is pressed down.
     */
    startTrace(pointer) {
        // Reset the drawn points array for the new stroke
        this.drawPoints = []; 
        // Reset the line drawing graphics for the user's stroke
        this.graphics.clear(); 
        // Set the tracing flag to true
        this.tracing = true; 
        
        // Check if the starting position is within tolerance of the current stroke's start point
        const startPoint = this.strokePaths[this.currentStrokeIndex][0];
        const distance = Phaser.Math.Distance.Between(pointer.x, pointer.y, startPoint.x, startPoint.y);
        
        // If the starting click is too far from the official start point, fail immediately.
        if (distance > this.tolerance * 2) { 
             this.failTrace();
             this.tracing = false; // Prevent movement registration
             return;
        }
        
        // Add the initial click point to the drawn path
        this.drawPoints.push({x: pointer.x, y: pointer.y}); 
    }

    /**
     * Handles pointer movement during active tracing.
     */
    traceMove(pointer) {
        // Exits if the tracing flag is not set (e.g., if tracing failed)
        if (!this.tracing) return; 

        let x = pointer.x;
        let y = pointer.y;

        // Stores the current pointer position
        this.drawPoints.push({x, y}); 

        // Style for the user's drawn stroke
        this.graphics.lineStyle(10, 0x00AAFF, 1.0); 
        // Clear the previous frame's graphics
        this.graphics.beginPath(); 
        // Move to the first point drawn in this stroke
        this.graphics.moveTo(this.drawPoints[0].x, this.drawPoints[0].y); 

        // Draw lines connecting all stored points
        for (let p of this.drawPoints) {
            this.graphics.lineTo(p.x, p.y);
        }

        // Finalize the stroke path
        this.graphics.stroke(); 

        // Continuous validation: check if the current pointer position is too far from the guide path
        if (!this.isWithinStrokeTolerance(x, y)) {
            // Trigger fail condition if outside tolerance
            this.failTrace(); 
        }
    }

    /**
     * Checks if a given coordinate (x, y) is within tolerance of any point 
     * on the *current* stroke's guide path.
     */
    isWithinStrokeTolerance(x, y) {
        // Get the guide points for the current stroke
        const currentPath = this.strokePaths[this.currentStrokeIndex];

        // Find the nearest guide point to the current pointer position
        let nearest = currentPath.reduce((closest, p) => {
            // Calculate Euclidean distance between pointer and guide point
            let dist = Phaser.Math.Distance.Between(x, y, p.x, p.y); 
            // Return the object with the shortest distance found so far
            return dist < closest.dist ? {dist, p} : closest; 
        }, {dist: Infinity, p: null});

        // Returns true if the nearest guide point is within the tolerance range
        return nearest.dist <= this.tolerance; 
    }

    /**
     * Handles the fail condition: clears the drawn path, plays sound, and resets.
     */
    failTrace() {
        // Prevent further movement processing in traceMove
        this.tracing = false; 
        // Clear the user's incorrectly drawn line instantly
        this.graphics.clear(); 
        // Play the corrective audio cue: "Whoops!"
        this.sound.play("fail"); 
        
        // Redraw the guide path (it was cleared in graphics.clear()) and reset the marker
        this.drawGuidePath(); 
        this.setupStartMarker();
    }

    /**
     * Completes the tracing process when the pointer is released.
     */
    endTrace() {
        // Only process if tracing was active
        if (!this.tracing) return; 
        // Stop movement processing
        this.tracing = false; 

        // Calculate the percentage of the current stroke successfully covered
        let progress = this.calculateStrokeProgress(); 

        // Check for success condition: must complete at least 90%
        if (progress >= 0.9) {
            this.handleStrokeCompletion();
        } else {
            // If released too early, treat as a fail
            this.failTrace(); 
        }
    }
    
    /**
     * Handles progression to the next stroke or final success.
     */
    handleStrokeCompletion() {
        // Move to the next stroke index
        this.currentStrokeIndex++; 

        // Check if all strokes are complete
        if (this.currentStrokeIndex >= this.strokePaths.length) {
            // All strokes done: trigger overall success
            this.successTrace(); 
        } else {
            // Still more strokes: Redraw guide and move marker for the next part
            this.drawGuidePath();
            this.setupStartMarker();
        }
    }

    /**
     * Calculates how much of the current stroke's guide path was successfully traced.
     * Note: This is a simplified check against the guide points for the current stroke.
     */
    calculateStrokeProgress() {
        let matchCount = 0;
        const currentPath = this.strokePaths[this.currentStrokeIndex];
        
        // Check how many of the guide points for the current stroke were hit by the drawn line
        for (let gp of currentPath) {
            // Check if any drawn point is near this guide point
            const hit = this.drawPoints.some(dp => {
                 return Phaser.Math.Distance.Between(dp.x, dp.y, gp.x, gp.y) <= this.tolerance;
            });
            
            if (hit) {
                matchCount++;
            }
        }

        // Return the ratio of hit guide points to total guide points in the current stroke
        return matchCount / currentPath.length; 
    }

    /**
     * Executes the success feedback sequence.
     */
    successTrace() {
        // Play success audio: "Da!"
        this.sound.play("success"); 
        // Destroy the start marker
        this.startMarker.destroy();
        
        // Letter turns into a shiny gold color (tween animation)
        this.tweens.add({
            targets: this.letter,
            // Uses a tint to give a gold effect
            tint: 0xFFD700, 
            duration: 500
        });
        
        // Clear the user's final successful stroke path
        this.graphics.clear();
        
        // Particle burst celebration (Phaser Particle Emitter setup)
        const particles = this.add.particles(0, 0, 'star', {
            frame: 0,
            x: this.letter.x,
            y: this.letter.y,
            speed: 150,
            angle: { min: 240, max: 300 },
            scale: { start: 1, end: 0 },
            lifespan: 1000,
            gravityY: 200,
            quantity: 50,
            // Ensure particles appear above the letter
            zIndex: 100 
        });
        
        // Immediately stop emitting after the burst
        this.time.delayedCall(50, () => particles.stop());
    }
}