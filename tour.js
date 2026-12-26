// Qui joue, et les cases posées. Le tour se lit sur les feuilles : celui qui a le moins de cases
// remplies, le premier dans l'ordre à égalité. Un joueur ajouté en route rejoue donc jusqu'à rattraper.
const remplies = (p, j) => Object.keys(p.scores[j]).length;
const aQuiDe = (p) => p.joueurs.reduce((a, b) => (remplies(p, b) < remplies(p, a) ? b : a));
const mancheDe = (p) => Math.min(...p.joueurs.map((j) => remplies(p, j)));

// valeur null : la case redevient vide. L'ordre des cases sert aux statistiques.
function poserCase(p, j, c, valeur) {
  p.ordre ??= {};
  const ordre = (p.ordre[j] ??= (p.historique ?? []).filter((h) => h.joueur === j && h.avant === null).map((h) => h.case));
  if (valeur === null) {
    delete p.scores[j][c];
    p.ordre[j] = ordre.filter((x) => x !== c);
  } else {
    p.scores[j][c] = valeur;
    if (!ordre.includes(c)) ordre.push(c);
  }
}

if (typeof module !== "undefined") module.exports = { aQuiDe, mancheDe, poserCase };
