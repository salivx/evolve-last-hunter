// =====================================================================
// SaveData.js — sauvegarde locale (localStorage) : éclats, armes
// débloquées, améliorations permanentes, meilleure vague.
// Tout est entouré de try/catch : le jeu marche même sans stockage.
// =====================================================================
class SaveData {
  static data = { shards: 0, unlock: { blades: 1 }, meta: {}, weapon: 'blades', best: 0 };

  static load() {
    try { const sv = JSON.parse(localStorage.getItem('evolve_save') || 'null'); if (sv) Object.assign(SaveData.data, sv); } catch (e) {}
  }

  static save() {
    try { localStorage.setItem('evolve_save', JSON.stringify(SaveData.data)); } catch (e) {}
  }
}
SaveData.load();
