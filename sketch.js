// =====================================================================
// sketch.js — point d'entrée p5.js (mode global) : setup() et draw().
// La simulation tourne à pas fixe dans Game.frame(), le rendu à chaque frame.
// =====================================================================
let game;

function setup() {
  const c = createCanvas(windowWidth, windowHeight);
  c.parent('stage');
  pixelDensity(Math.min(2, displayDensity()));
  frameRate(60);
  if (typeof tf !== 'undefined') tf.setBackend('cpu'); // petits réseaux : le CPU est plus rapide et plus sûr
  game = new Game();
  Input.init();
  Menu.init();
}

function draw() {
  game.frame(deltaTime / 1000);
  if (HandControl.active) { const pd = pixelDensity(); drawingContext.setTransform(pd, 0, 0, pd, 0, 0); HandControl.show(drawingContext); }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  game.buildVignette();
}
