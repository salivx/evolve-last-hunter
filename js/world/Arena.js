// =====================================================================
// Arena.js — génération procédurale de l'arène : piliers, rochers, cocons,
// flaques (lave / glace), chemin de patrouille, et image de fond pré-rendue
// (dalles, fissures, mousse, cercle de runes, mur d'enceinte).
// =====================================================================
class Arena {
  constructor(biomeIndex = 0) {
    this.biomeIndex = biomeIndex;
    this.biome = BIOMES[biomeIndex % BIOMES.length];
    this.obstacles = [];
    this.hazards = [];
    this.pods = [];
    this.generate();
    this.patrolPath = Path.ring(ARENA_R * 0.68);
    this.buildBackground();
  }

  // Place les éléments en respectant des distances minimales entre eux
  generate() {
    const free = (x, y, r) => Math.hypot(x, y) > 260 && Math.hypot(x, y) < ARENA_R - r - 60 &&
      this.obstacles.every(o => Math.hypot(o.pos.x - x, o.pos.y - y) > o.r + r + 120) &&
      this.hazards.every(o => Math.hypot(o.pos.x - x, o.pos.y - y) > o.r + r + 90);
    const place = (count, rMin, rMax, dMin, dMax, make) => {
      let n = 0, t = 0;
      while (n < count && t++ < 600) {
        const a = rand(0, TAU), d = rand(dMin, dMax), x = Math.cos(a) * d, y = Math.sin(a) * d, r = rand(rMin, rMax);
        if (free(x, y, r)) { make(x, y, r); n++; }
      }
    };
    place(7, 30, 30, 380, ARENA_R - 140, (x, y) => this.obstacles.push(new Obstacle(x, y, 30, 'pillar')));
    place(9, 22, 40, 320, ARENA_R - 90, (x, y, r) => this.obstacles.push(new Obstacle(x, y, r, 'rock')));
    place(this.biome.pools, 60, 95, 450, ARENA_R - 160, (x, y, r) => this.hazards.push(new Hazard(x, y, r)));
    place(10, 20, 20, 300, ARENA_R - 100, (x, y) => {
      if (this.pods.every(p => Math.hypot(p.pos.x - x, p.pos.y - y) > 150)) this.pods.push(new Pod(x, y));
    });
  }

  // Tout ce qui bloque le passage (obstacles + cocons encore entiers)
  solids() {
    if (this._solidsFrame !== game.tick) {
      this._solidsFrame = game.tick;
      this._solids = this.obstacles.concat(this.pods.filter(p => !p.dead));
    }
    return this._solids;
  }

  // Ajout d'un obstacle à la souris (touche O), comme dans l'exercice du cours
  addObstacle(x, y) {
    if (Math.hypot(x, y) > ARENA_R - 60) return;
    this.obstacles.push(new Obstacle(x, y, rand(22, 34), 'rock'));
  }

  // Empêche un véhicule de traverser les obstacles et de sortir de l'arène
  collide(v) {
    for (const b of this.solids()) {
      const dx = v.pos.x - b.pos.x, dy = v.pos.y - b.pos.y, d = Math.hypot(dx, dy) || 1, m = b.r + v.r;
      if (d < m) { v.pos.x = b.pos.x + (dx / d) * m; v.pos.y = b.pos.y + (dy / d) * m; }
    }
    const d = v.pos.mag(), m = ARENA_R - v.r;
    if (d > m) v.pos.mult(m / d);
  }

  buildBackground(){
  const S=HALF*2,bg=document.createElement('canvas');bg.width=bg.height=S;const g=bg.getContext('2d');g.translate(HALF,HALF);const hazards=this.hazards.map(h=>({x:h.pos.x,y:h.pos.y,r:h.r}));
  const B=this.biome;g.fillStyle=B.vd;g.fillRect(-HALF,-HALF,S,S);
  for(let i=0;i<1400;i++){const a=rand(0,TAU),r=rand(ARENA_R+10,HALF*1.45),x=Math.cos(a)*r,y=Math.sin(a)*r;if(Math.abs(x)>HALF||Math.abs(y)>HALF)continue;
    g.fillStyle=Math.random()<.6?`rgba(${B.moss[0][0]+rand(0,20)|0},${B.moss[0][1]+rand(0,40)|0},${B.moss[0][2]+rand(0,22)|0},${rand(.08,.22)})`:`rgba(${20+rand(0,15)|0},${22+rand(0,15)|0},${34+rand(0,20)|0},.6)`;
    g.beginPath();g.arc(x,y,rand(8,55),0,TAU);g.fill()}
  for(let i=0;i<240;i++){const a=rand(0,TAU),r=rand(ARENA_R+60,HALF*1.4),x=Math.cos(a)*r,y=Math.sin(a)*r;Obstacle.rockShape(g,x,y,rand(14,46),Math.random())}
  // lava fissures outside
  for(let i=0;i<7;i++){let a=rand(0,TAU),r=ARENA_R+rand(60,200),x=Math.cos(a)*r,y=Math.sin(a)*r;const pts=[[x,y]];let da=rand(-1,1);for(let k=0;k<14;k++){da+=rand(-.5,.5);x+=Math.cos(a+da)*28;y+=Math.sin(a+da)*28;if(Math.hypot(x,y)<ARENA_R+30)break;pts.push([x,y])}
    (B.haz==='ice'?[[22,'rgba(60,160,255,.12)'],[10,'rgba(90,190,255,.45)'],[4,'#9fe0ff'],[1.5,'#ffffff']]:[[22,'rgba(255,70,10,.12)'],[10,'rgba(255,100,20,.5)'],[4,'#ffb347'],[1.5,'#fff1c4']]).forEach(([w,c])=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();pts.forEach((p,j)=>j?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()})}
  g.save();g.beginPath();g.arc(0,0,ARENA_R,0,TAU);g.clip();
  g.fillStyle=B.base;g.fillRect(-ARENA_R,-ARENA_R,ARENA_R*2,ARENA_R*2);
  const T=74,n=Math.ceil(ARENA_R*2/T)+2,pts=[];
  for(let i=0;i<=n;i++){pts[i]=[];for(let j=0;j<=n;j++)pts[i][j]=[-ARENA_R-T+i*T+rand(-12,12),-ARENA_R-T+j*T+rand(-12,12)]}
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=pts[i][j],b=pts[i+1][j],c=pts[i+1][j+1],d=pts[i][j+1];
    g.fillStyle=`hsl(${B.hue+rand(-14,14)|0},${B.sat[0]+rand(0,B.sat[1]-B.sat[0])|0}%,${B.lit[0]+rand(0,B.lit[1]-B.lit[0])}%)`;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath();g.fill();
    g.strokeStyle='rgba(255,255,255,.035)';g.lineWidth=2;g.beginPath();g.moveTo(d[0],d[1]);g.lineTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
    g.strokeStyle='#040309';g.lineWidth=3;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.closePath();g.stroke()}
  for(let i=0;i<160;i++){let x=rand(-ARENA_R,ARENA_R),y=rand(-ARENA_R,ARENA_R),a=rand(0,TAU);g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=rand(1,2.2);g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){a+=rand(-.8,.8);x+=Math.cos(a)*rand(8,22);y+=Math.sin(a)*rand(8,22);g.lineTo(x,y)}g.stroke()}
  for(let i=0;i<500;i++){const a=rand(0,TAU),r=ARENA_R-rand(0,140)*Math.random(),x=Math.cos(a)*r,y=Math.sin(a)*r;g.fillStyle=`rgba(${B.moss[1][0]+rand(0,20)|0},${B.moss[1][1]+rand(0,40)|0},${B.moss[1][2]+rand(0,20)|0},${rand(.1,.35)})`;g.beginPath();g.arc(x,y,rand(5,26),0,TAU);g.fill()}
  for(let i=0;i<40;i++){const x=rand(-ARENA_R,ARENA_R),y=rand(-ARENA_R,ARENA_R),r=rand(40,120),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(0,0,0,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  let gr=g.createRadialGradient(0,0,0,0,0,620);gr.addColorStop(0,`rgba(${B.amb},.16)`);gr.addColorStop(1,`rgba(${B.amb},0)`);g.fillStyle=gr;g.fillRect(-620,-620,1240,1240);
  g.restore();
  // rune circle
  g.strokeStyle=`rgba(${B.rune},.5)`;g.lineWidth=3;g.beginPath();g.arc(0,0,150,0,TAU);g.stroke();
  g.lineWidth=1.5;g.strokeStyle=`rgba(${B.rune},.35)`;g.beginPath();g.arc(0,0,188,0,TAU);g.stroke();g.beginPath();g.arc(0,0,112,0,TAU);g.stroke();
  for(let i=0;i<36;i++){const a=i/36*TAU;g.save();g.rotate(a);g.strokeStyle=`rgba(${B.rune},.45)`;g.lineWidth=2;g.beginPath();g.moveTo(158,0);g.lineTo(178,i%3?-5:5);if(i%2)g.lineTo(170,6);g.stroke();g.restore()}
  g.strokeStyle=`rgba(${B.rune},.22)`;g.lineWidth=2;g.beginPath();for(let i=0;i<=6;i++){const a=i*2/6*TAU*1.0+Math.PI/2;const x=Math.cos(a*1)*112,y=Math.sin(a*1)*112;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();
  g.setLineDash([18,14]);g.strokeStyle=`rgba(${B.rune},.16)`;g.beginPath();g.arc(0,0,560,0,TAU);g.stroke();g.setLineDash([]);
  // hazards baked
  hazards.forEach(h=>{let gr=g.createRadialGradient(h.x,h.y,0,h.x,h.y,h.r+26);const L=B.haz==='ice'?['#f4fcff','#9fdcff','#2a6a9a','#0b1824']:['#ffcf5c','#ff6a1a','#7a1606','#1c0c0a'];gr.addColorStop(0,L[0]);gr.addColorStop(.35,L[1]);gr.addColorStop(.75,L[2]);gr.addColorStop(.88,L[3]);gr.addColorStop(1,'rgba(10,6,8,0)');g.fillStyle=gr;g.beginPath();g.arc(h.x,h.y,h.r+26,0,TAU);g.fill();
    for(let k=0;k<9;k++){g.fillStyle=B.haz==='ice'?'rgba(220,245,255,.3)':'rgba(30,10,8,.8)';g.beginPath();g.arc(h.x+rand(-h.r,h.r)*.7,h.y+rand(-h.r,h.r)*.7,rand(6,16),0,TAU);g.fill()}});
  // rim wall
  for(let a=0;a<TAU;a+=0.045){g.save();g.rotate(a);g.translate(ARENA_R+14,0);const w=rand(26,40),h=rand(40,56);g.fillStyle=`hsl(${B.hue},10%,${11+rand(0,6)}%)`;g.fillRect(-14,-h/2,w,h);g.fillStyle='rgba(255,255,255,.06)';g.fillRect(-14,-h/2,4,h);g.strokeStyle='#040309';g.lineWidth=3;g.strokeRect(-14,-h/2,w,h);g.restore()}
  this.bg=bg;
  }
}
