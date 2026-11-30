// =====================================================================
// Menu.js — écran titre (choix d'arme, armurerie), pause, fin de partie.
// =====================================================================
class Menu {
  static init() {
    $('start').onclick = () => Menu.start();
    $('again').onclick = () => Menu.start();
    $('toArm').onclick = () => Menu.toTitle();
    $('quit').onclick = () => Menu.toTitle();
    $('resume').onclick = () => Menu.resume();
    $('mus').onclick = () => Menu.setMusic(!Music.on);
    $('pctrl').innerHTML = document.querySelector('#title .ctrl').innerHTML;
    $('handctl').onchange = e => HandControl.toggle(e.target.checked); EasyControls.init();
    Menu.render();
  }

  static start() {
    try { window.focus(); document.activeElement && document.activeElement.blur(); } catch (e) {}
    AudioEngine.init(); Music.start();
    game.newRun();
    game.state = 'play';
    ['title', 'over', 'pause'].forEach(id => $(id).classList.add('hide'));
    $('hud').classList.remove('hide');
  }

  static toTitle() {
    game.state = 'title'; SaveData.save();
    ['over', 'pause', 'hud'].forEach(id => $(id).classList.add('hide'));
    $('upg').classList.remove('on'); $('title').classList.remove('hide');
    Menu.render();
  }

  static togglePause() {
    if (game.state === 'play') { game.state = 'paused'; $('pause').classList.remove('hide'); }
    else if (game.state === 'paused') Menu.resume();
  }

  static resume() { if (game.state !== 'paused') return; game.state = 'play'; $('pause').classList.add('hide'); }

  static setMusic(on) { Music.on = on; $('mus').textContent = 'MUSIC: ' + (on ? 'ON' : 'OFF'); }

  static showGameOver() {
    const g = game, m = Math.floor(g.runT / 60), s = Math.floor(g.runT % 60), sv = SaveData.data;
    $('ovsub').textContent = `GENERATION ${g.evolution.generation} OUTLASTED YOU`;
    $('sum').innerHTML = [['Wave', g.waves.n], ['Time', `${m}:${String(s).padStart(2, '0')}`], ['Kills', g.kills], ['Best combo', 'x' + g.maxCombo]].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
    $('earn').textContent = '+' + g.shards + ' shards this run · bank ◆ ' + sv.shards + ' · best wave ' + sv.best;
    $('over').classList.remove('hide'); $('upg').classList.remove('on'); $('bossbar').classList.add('hide');
  }

  // Cartes d'armes et d'améliorations permanentes (achat avec les éclats)
  static render() {
    const sv = SaveData.data;
    const shakeEl = el => el.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 200 });
    $('weap').innerHTML = Object.entries(WEAPONS).map(([k, w]) => { const un = sv.unlock[k]; return `<div class="wc ${sv.weapon === k ? 'sel' : ''} ${un ? '' : 'lock'}" data-w="${k}">${ICONS[w.icon]}<b>${w.n}</b><span>${w.d}</span>${un ? '' : `<em>◆ ${w.cost}</em>`}</div>`; }).join('');
    $('meta').innerHTML = META.map(m => { const r = sv.meta[m.id] || 0, mx = r >= m.max; return `<div class="mc ${mx ? 'max' : ''}" data-m="${m.id}"><b>${m.n}<i>${mx ? 'MAX' : '◆ ' + m.cost(r)}</i></b>${m.d}<div class="pips">${Array.from({ length: m.max }, (_, i) => `<u class="${i < r ? 'on' : ''}"></u>`).join('')}</div></div>`; }).join('');
    $('bank').textContent = '◆ ' + sv.shards + ' shards' + (sv.best ? ' · best wave ' + sv.best : '');
    document.querySelectorAll('.wc').forEach(el => (el.onclick = () => {
      const k = el.dataset.w, w = WEAPONS[k];
      if (!sv.unlock[k]) { if (sv.shards < w.cost) return shakeEl(el); sv.shards -= w.cost; sv.unlock[k] = 1; }
      sv.weapon = k; SaveData.save(); Menu.render();
    }));
    document.querySelectorAll('.mc').forEach(el => (el.onclick = () => {
      const m = META.find(x => x.id === el.dataset.m), r = sv.meta[m.id] || 0;
      if (r >= m.max) return;
      const c = m.cost(r);
      if (sv.shards < c) return shakeEl(el);
      sv.shards -= c; sv.meta[m.id] = r + 1; SaveData.save(); Menu.render();
    }));
  }
}
