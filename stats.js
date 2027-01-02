// La chance, les statistiques et les badges. Tout se recalcule à partir des parties gardées :
// rien d'autre n'est enregistré. Chargé avant app.js : rien ne s'exécute ici avant que l'appli appelle ces fonctions.
// Une partie garde pour chaque joueur { joueur, points, feuille: { case: points }, ordre: [cases] } ; avant le 20/12/2026, seulement joueur et points.

// Moyenne et écart-type de chaque case quand on joue au mieux avec les règles de la famille (calcul exact, total moyen 263).
const THEORIE = {
  1: [1.86, 1.04], 2: [4.88, 1.75], 3: [7.96, 2.51], 4: [11.98, 3.35], 5: [15.6, 4.01], 6: [19.2, 5.03],
  brelan: [22.29, 5.45], carre: [35.41, 12.75], full: [22.61, 7.36], petite: [29.49, 3.88], grande: [32.22, 15.83], yams: [16.4, 23.48], chance: [22.25, 2.62],
};
const POIDS_THEORIE = 10; // la théorie compte comme 10 feuilles, puis les vraies parties de la famille prennent le dessus
const ASSEZ = 5; // parties minimum avant d'afficher une tendance ou de prétendre à un titre
const MI_PARTIE = 7;

const moyenne = (l) => l.reduce((t, x) => t + x, 0) / l.length;
const nombre = (x, d = 0) => x.toLocaleString("fr-FR", { maximumFractionDigits: d });
const signe = (x) => { const n = Math.round(x); return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0"; };
const fois = (n, mot) => `${n} ${mot}${n > 1 && !/[sx]$/.test(mot) ? "s" : ""}`;
const parDate = (jeux) => [...jeux].sort((a, b) => new Date(a.date) - new Date(b.date));

/* ---------- la chance ---------- */
// Ce que vaut d'habitude chaque case.
function reperes(jeux = lesJeux()) {
  const feuilles = jeux.flatMap((j) => j.scores).filter((s) => s.feuille);
  return Object.fromEntries(CASES.map(({ id }) => [id,
    (THEORIE[id][0] * POIDS_THEORIE + feuilles.reduce((t, s) => t + (s.feuille[id] ?? 0), 0)) / (POIDS_THEORIE + feuilles.length)]));
}
// points : écart avec l'habitude sur les cases déjà remplies. niveau : 0 (orage) à 4 (grand soleil).
function chanceDe(f, rep) {
  const ids = CASES.map((c) => c.id).filter((id) => f[id] !== undefined);
  const points = ids.reduce((t, id) => t + f[id] - rep[id], 0);
  const z = points / Math.sqrt(ids.reduce((t, id) => t + THEORIE[id][1] ** 2, 0) || 1);
  return { points, cases: ids.length, niveau: [-1, -.35, .35, 1].filter((s) => z >= s).length };
}
const TEMPS = ["Orage", "Pluie", "Nuageux", "Éclaircies", "Grand soleil"];
const OBJETS_TEMPS = ["orage", "pluie", "nuage", "eclaircie", "soleil"];
const ciel = (niveau) => `<img class="ciel" src="assets/objets/${OBJETS_TEMPS[niveau]}.webp" alt="Chance : ${TEMPS[niveau].toLowerCase()}" draggable="false">`;
// En cours de partie, trois cases suffisent pour donner une tendance.
const cielDe = (f, rep) => { const c = chanceDe(f, rep); return c.cases >= 3 ? ciel(c.niveau) : ""; };

/* ---------- les badges ---------- */
// titre : un seul détenteur (ou des ex æquo), on peut se le faire voler. Les autres sont des exploits, gagnés pour toujours.
const BADGES = [
  { id: "nouilles", titre: true, nom: "Cul bordé de nouilles", regle: "La meilleure chance sur 10 parties", dessin: "fer" },
  { id: "chatnoir", titre: true, nom: "Chat noir", regle: "La pire chance sur 10 parties", dessin: "chat" },
  { id: "yamseur", titre: true, nom: "Yamseur fou", regle: "Le plus de yams", dessin: "couronne" },
  { id: "carres", titre: true, nom: "Carrelinnngue", regle: "Le plus de carrés", dessin: "de-quatre" },
  { id: "ouin", titre: true, nom: "Ouin Ouin", regle: "Le plus souvent un seul as", dessin: "goutte" },
  { id: "metronome", titre: true, nom: "Métronome", regle: "Les scores les plus réguliers", dessin: "metronome" },
  { id: "ola", titre: true, nom: "La ola", regle: "Le plus de suites", dessin: "vague" },
  { id: "club63", nom: "Le club des 63", regle: "Le bonus 3 parties de suite", dessin: "cocarde" },
  { id: "rature", nom: "Sans rature", regle: "Une partie sans case barrée", dessin: "feuille" },
  { id: "remontada", nom: "Remontada", regle: "Dernière place à mi-partie, victoire à la fin", dessin: "fusee" },
  { id: "photo", nom: "Photo-finish", regle: "Gagner avec moins de 5 points d'écart", dessin: "drapeau" },
];
const badge = (b, n = 1, compte = "") => `<span class="badge ${n ? "" : "aprendre"}">${objet(b.dessin)}${compte ? `<i>${compte}</i>` : ""}</span>`;

// Les exploits d'une partie : { joueur: [badges] }. Le club des 63 dépend des parties d'avant, il est compté à part.
function exploitsDe(jeu) {
  const s = jeu.scores, haut = Math.max(...s.map((e) => e.points));
  const gagnants = s.filter((e) => e.points === haut);
  const miTemps = s.every((e) => e.feuille && e.ordre?.length === CASES.length) && s.length > 1
    ? s.map((e) => total(Object.fromEntries(e.ordre.slice(0, MI_PARTIE).map((c) => [c, e.feuille[c]])))) : null;
  return Object.fromEntries(s.map((e, i) => {
    const l = [], f = e.feuille;
    if (f && CASES.every((c) => f[c.id] > 0)) l.push("rature");
    if (gagnants.length === 1 && e.points === haut && s.length > 1) {
      if (miTemps && miTemps[i] === Math.min(...miTemps) && miTemps[i] < Math.max(...miTemps)) l.push("remontada");
      if (haut - Math.max(...s.filter((x) => x !== e).map((x) => x.points)) < 5) l.push("photo");
    }
    return [e.joueur, l];
  }));
}

/* ---------- le bilan ---------- */
function bilan(jeux = lesJeux()) {
  const tous = parDate(jeux), rep = reperes(jeux);
  const b = Object.fromEntries(JOUEURS.map((j) => [j.id, { id: j.id, jeux: [], feuilles: [], chances: [], exploits: {}, serie63: 0, secheresse: 0,
    victoires: 0, podiums: 0, deuxiemes: 0, dernieres: 0, yams: 0, carres: 0, suites: 0, bonus: 0, presque: 0, barrees: 0, ouin: 0 }]));
  for (const jeu of tous) {
    const ordre = dansLOrdre(jeu.scores), exploits = exploitsDe(jeu), dernier = Math.max(...ordre.map((e) => e.rang));
    for (const e of ordre) {
      const p = b[e.joueur];
      if (!p) continue;
      p.jeux.push({ jeu, points: e.points, rang: e.rang });
      if (ordre.length > 1) {
        p.victoires += e.rang === 1; p.deuxiemes += e.rang === 2; p.dernieres += dernier > 1 && e.rang === dernier;
        p.podiums += e.rang <= 3 && ordre.length > 3;
      }
      for (const x of exploits[e.joueur]) p.exploits[x] = (p.exploits[x] ?? 0) + 1;
      const f = e.feuille;
      if (!f) { p.serie63 = 0; continue; } // bonus inconnu : la série repart de zéro
      p.feuilles.push(f);
      p.chances.push(chanceDe(f, rep));
      const h = totalHaut(f);
      p.yams += f.yams > 0; p.carres += f.carre > 0; p.suites += (f.petite > 0) + (f.grande > 0);
      p.secheresse = f.yams > 0 ? 0 : p.secheresse + 1;
      p.barrees += CASES.filter((c) => f[c.id] === 0).length;
      p.ouin += f[1] === 1;
      p.bonus += h >= SEUIL_BONUS; p.presque += h < SEUIL_BONUS && h >= SEUIL_BONUS - 3;
      p.serie63 = h >= SEUIL_BONUS ? p.serie63 + 1 : 0;
      if (p.serie63 && p.serie63 % 3 === 0) p.exploits.club63 = (p.exploits.club63 ?? 0) + 1;
    }
  }
  return b;
}
const chanceRecente = (p) => moyenne(p.chances.slice(-10).map((c) => c.points));
const ecartType = (l) => { const m = moyenne(l); return Math.sqrt(moyenne(l.map((x) => (x - m) ** 2))); };

// Qui détient chaque titre : { badge: { joueurs, detail } }
function titres(b) {
  const actifs = Object.values(b).filter((p) => p.feuilles.length >= ASSEZ);
  const meilleur = (liste, valeur, detail, mini = 1) => {
    if (liste.length < 2) return { joueurs: [], detail: "" }; // un titre se dispute à deux au moins
    const v = Math.max(...liste.map(valeur));
    return v < mini ? { joueurs: [], detail: "" } : { joueurs: liste.filter((p) => valeur(p) === v).map((p) => p.id), detail: detail(v) };
  };
  const parPartie = (v) => `${signe(v)} par partie`;
  return {
    nouilles: meilleur(actifs, chanceRecente, parPartie),
    chatnoir: meilleur(actifs, (p) => -chanceRecente(p), (v) => parPartie(-v)),
    yamseur: meilleur(actifs, (p) => p.yams, (v) => `${v} yams`),
    carres: meilleur(actifs, (p) => p.carres, (v) => fois(v, "carré")),
    ola: meilleur(actifs, (p) => p.suites, (v) => fois(v, "suite")),
    ouin: meilleur(actifs, (p) => p.ouin, (v) => `${v} fois`),
    metronome: meilleur(Object.values(b).filter((p) => p.jeux.length >= ASSEZ), (p) => -ecartType(p.jeux.map((x) => x.points)), (v) => `à ${nombre(-v)} points près`, -Infinity),
  };
}

/* ---------- ce qu'on raconte d'un joueur ---------- */
const duels = (p) => JOUEURS.filter((j) => j.id !== p.id).map((j) => {
  const ensemble = p.jeux.filter((x) => x.jeu.scores.some((s) => s.joueur === j.id));
  const devant = ensemble.filter((x) => x.jeu.scores.find((s) => s.joueur === j.id).points > x.points).length;
  const sans = p.jeux.filter((x) => !ensemble.includes(x));
  return { id: j.id, n: ensemble.length, devant, taux: devant / ensemble.length,
    gain: ensemble.length >= 3 && sans.length >= 3 ? moyenne(ensemble.map((x) => x.points)) - moyenne(sans.map((x) => x.points)) : 0 };
});
function casesDe(p) {
  const rep = reperes();
  return CASES.map((c) => {
    const v = p.feuilles.map((f) => f[c.id]), m = moyenne(v);
    return { ...c, m, barree: v.filter((x) => !x).length, z: (m - rep[c.id]) / THEORIE[c.id][1] };
  }).sort((a, b) => a.z - b.z);
}
const raconterCase = (c, n) => c.saisie === "fixe" ? `Réussie ${n - c.barree} fois sur ${n}` : `${nombre(c.m, 1)} points en moyenne`;

// Chaque bloc : [titre, dessin, valeur, détail] ; valeur nulle = pas encore assez de parties.
function tuiles(p) {
  const n = p.feuilles.length, pts = p.jeux.map((x) => x.points);
  const attendre = (reste) => [null, `Encore ${fois(reste, "partie")} pour débloquer`];
  const chance = n < ASSEZ ? attendre(ASSEZ - n) : [signe(moyenne(p.chances.map((c) => c.points))), "points par partie, par rapport à la famille"];
  const yams = !n ? attendre(1) : [p.yams, !p.yams ? `Toujours rien en ${fois(n, "partie")}` : p.secheresse ? `Le dernier remonte à ${fois(p.secheresse, "partie")}` : "Un à la dernière partie !"];
  const pire = n < ASSEZ ? null : casesDe(p)[0];
  const maudite = pire ? [pire.nom, raconterCase(pire, n)] : attendre(ASSEZ - n);
  const connus = duels(p).filter((d) => d.n >= ASSEZ).sort((a, b) => b.taux - a.taux || b.n - a.n);
  const bete = !connus.length ? [null, `Se révèle après ${ASSEZ} parties contre le même joueur`]
    : connus[0].taux <= .5 ? ["Personne", "Aucun adversaire ne prend le dessus"]
    : [joueur(connus[0].id).nom, `Termine devant ${connus[0].devant} fois sur ${connus[0].n}`];
  const forme = pts.length <= ASSEZ ? attendre(ASSEZ + 1 - pts.length)
    : [signe(moyenne(pts.slice(-5)) - moyenne(pts)), `${nombre(moyenne(pts.slice(-5)))} sur les 5 dernières, ${nombre(moyenne(pts))} d'habitude`];
  const lieux = lesLieux().map((l) => {
    const ici = p.jeux.filter((x) => x.jeu.lieu === l.id).map((x) => x.points), ailleurs = p.jeux.filter((x) => x.jeu.lieu !== l.id).map((x) => x.points);
    return { l, n: ici.length, a: ailleurs.length, m: ici.length ? moyenne(ici) : 0, ma: ailleurs.length ? moyenne(ailleurs) : 0 };
  }).filter((x) => x.n >= 3 && x.a >= 3).sort((a, b) => b.m - b.ma - (a.m - a.ma));
  const lieu = lieux.length && lieux[0].m <= lieux[0].ma ? ["Aucun", "Joue mieux ailleurs que dans ses lieux habituels"]
    : lieux.length ? [propre(lieux[0].l.nom), `${nombre(lieux[0].m)} de moyenne, ${nombre(lieux[0].ma)} ailleurs`]
    : [null, "Se révèle après 3 parties dans un lieu et 3 ailleurs"];
  return { chance, blocs: [["Yams", "des", ...yams], ["Case maudite", "de-casse", ...maudite], ["Forme du moment", "thermometre", ...forme], ["Bête noire", "mouton", ...bete], ["Lieu fétiche", "epingle", ...lieu]] };
}
function details(p) {
  const n = p.feuilles.length, pts = p.jeux.map((x) => x.points), sur = (x) => `${x} sur ${n}`;
  const l = [["Parties jouées", pts.length], ["Victoires", p.victoires], ["Podiums à 4 ou plus", p.podiums], ["Deuxièmes places", p.deuxiemes], ["Dernières places", p.dernieres],
    ["Moyenne", nombre(moyenne(pts))], ["Record", recordDe(p.id)], ["Pire partie", Math.min(...pts)]];
  const charme = duels(p).filter((d) => d.gain > 0).sort((a, b) => b.gain - a.gain)[0];
  if (charme) l.push(["Porte-bonheur", `${joueur(charme.id).nom} (${signe(charme.gain)})`]);
  if (n) {
    l.push(["Bonus", sur(p.bonus)], ["Bonus ratés de 3 points ou moins", p.presque], ["Carrés", sur(p.carres)], ["Suites", `${p.suites} sur ${2 * n}`], ["Cases barrées par partie", nombre(p.barrees / n, 1)]);
    const f = HAUT.map((c) => ({ c, m: moyenne(p.feuilles.map((x) => x[c])) / c })).sort((a, b) => b.m - a.m)[0];
    if (n >= ASSEZ) l.push(["Chiffre fétiche", `${laCase(f.c).nom} (${nombre(f.m, 1)} dés)`], ["Case porte-bonheur", casesDe(p).at(-1).nom]);
  }
  return l;
}

// Records d'avant l'appli et scores ajoutés à la main compris.
const recordDe = (id) => toutesLesParties().find((e) => e.joueur === id)?.points;

/* ---------- une partie ---------- */
const avecFeuilles = (jeu) => jeu.scores.every((s) => s.feuille);
// Combien de tours chacun a passés en tête (ex æquo compris).
function toursEnTete(jeu) {
  if (!jeu.scores.every((s) => s.ordre?.length === CASES.length)) return null;
  const n = Object.fromEntries(jeu.scores.map((s) => [s.joueur, 0]));
  for (let t = 1; t <= CASES.length; t++) {
    const pts = jeu.scores.map((s) => total(Object.fromEntries(s.ordre.slice(0, t).map((c) => [c, s.feuille[c]]))));
    const haut = Math.max(...pts);
    jeu.scores.forEach((s, i) => { n[s.joueur] += pts[i] === haut; });
  }
  return n;
}
// Objets posés à même le fond : [titre, dessin, valeur, détail].
const chiffres = (l) => `<dl class="chiffres">${l.map(([nom, dessin, v, d = ""]) => `<div>${objet(dessin)}<dt>${nom}</dt><dd><strong>${v}</strong><small>${d}</small></dd></div>`).join("")}</dl>`;
function statsPartie(jeu) {
  const s = jeu.scores, pts = s.map((e) => e.points).sort((a, b) => b - a);
  const qui = (l) => l.length ? listeNoms(l.map((e) => e.joueur)) : "Personne";
  const l = [["Moyenne de la table", "table", nombre(moyenne(pts)), `de ${pts.at(-1)} à ${pts[0]} points`]];
  if (pts.length > 1) l.unshift(["Écart", "metre", pts[0] - pts[1], pts[0] === pts[1] ? "Égalité en tête" : "points entre les deux premiers"]);
  if (avecFeuilles(jeu)) {
    const tete = toursEnTete(jeu);
    if (tete) {
      const haut = Math.max(...Object.values(tete)), q = Object.keys(tete).filter((i) => tete[i] === haut);
      l.push(["Le plus en tête", "couronne", listeNoms(q), `${haut} tours sur ${CASES.length}`]);
    }
    const yams = s.filter((e) => e.feuille.yams > 0), bonus = s.filter((e) => totalHaut(e.feuille) >= SEUIL_BONUS);
    const barrees = s.map((e) => CASES.filter((c) => e.feuille[c.id] === 0).length), pire = Math.max(...barrees);
    l.push(["Yams", "des", yams.length, qui(yams)], ["Bonus", "cadeau", bonus.length, qui(bonus)],
      ["Cases barrées", "crayon", barrees.reduce((a, x) => a + x, 0), pire ? `Le plus : ${qui(s.filter((_, i) => barrees[i] === pire))} (${pire})` : "Aucune rature"]);
  }
  return chiffres(l);
}
// La feuille complète : une colonne par joueur, le meilleur de chaque case surligné.
function feuillePartie(jeu) {
  if (!avecFeuilles(jeu)) return `<p class="etiquette">La feuille de cette partie n'a pas été gardée : seuls les totaux sont connus.</p>`;
  const c = dansLOrdre(jeu.scores);
  const rang = (nom, valeurs, cls = "", texte = (v) => v) => {
    const haut = Math.max(...valeurs);
    return `<tr class="${cls}"><th scope="row">${nom}</th>${valeurs.map((v) => `<td class="${v === 0 ? "zero" : v === haut && valeurs.some((x) => x < haut) ? "top" : ""}">${texte(v)}</td>`).join("")}</tr>`;
  };
  const cases = (l) => l.map((x) => rang(x.nom, c.map((e) => e.feuille[x.id] ?? 0))).join("");
  return `<h2 class="etiquette">La feuille</h2><div class="feuille" tabindex="0" role="region" aria-label="Feuille de la partie"><table>
    <thead><tr><td></td>${c.map((e) => `<th scope="col">${photo(e.joueur, "tete", e.rang === 1 ? "joie" : "sourire")}${joueur(e.joueur).nom}</th>`).join("")}</tr></thead>
    <tbody>${cases(CASES.slice(0, 6))}${rang("Bonus", c.map((e) => totalHaut(e.feuille) >= SEUIL_BONUS ? BONUS : 0), "sous")}${cases(CASES.slice(6))}${rang("Total", c.map((e) => e.points), "sous")}</tbody>
  </table></div>`;
}

/* ---------- écrans ---------- */
let ficheDe = null;
const deplier = (titre, dessin, lignes, ouvert) => `<details class="plus" ${ouvert ? "open" : ""}><summary>${objet(dessin)}${titre}</summary><dl>${lignes.map(([nom, v]) => `<div><dt>${nom}</dt><dd>${v}</dd></div>`).join("")}</dl></details>`;
function lignesCases(p) {
  const n = p.feuilles.length, l = casesDe(p), rep = reperes();
  return CASES.map((c) => { const x = l.find((y) => y.id === c.id); return [c.nom, `${raconterCase(x, n)}<small>${signe(x.m - rep[c.id])} par rapport à la famille</small>`]; });
}
const lignesDuels = (p) => duels(p).filter((d) => d.n).sort((a, b) => b.n - a.n).map((d) => {
  const gagnes = p.jeux.filter((x) => x.jeu.scores.some((s) => s.joueur === d.id && s.points < x.points)).length;
  return [joueur(d.id).nom, `Devant ${gagnes} fois sur ${d.n}`];
});
function partiesJouees(p) {
  const lieux = lesLieux();
  const ligne = ({ jeu, points, rang }) => `<li><button data-detail="${propre(jeu.id)}"><span class="rang">${rang === 1 ? `${objet("coupe")}<span class="cache">1er</span>` : `${rang}e`}</span>
    <span class="nom">${propre(lieux.find((l) => l.id === jeu.lieu)?.nom ?? "Quelque part")}<small>${quand(jeu.date)}</small></span><strong>${points}</strong></button></li>`;
  const l = [...p.jeux].reverse().map(ligne);
  return `<ul class="journal">${l.slice(0, 5).join("")}</ul>${l.length > 5 ? `<details class="plus anciennes"><summary>${fois(l.length - 5, "partie")} plus ancienne${l.length > 6 ? "s" : ""}</summary><ul class="journal">${l.slice(5).join("")}</ul></details>` : ""}`;
}
// perso : le profil de la personne à qui appartient le téléphone.
function ficheJoueur(ficheDe, perso = false) {
  const b = bilan(), p = b[ficheDe], t = titres(b), record = recordDe(ficheDe);
  const acquis = (x) => x.titre ? (t[x.id].joueurs.includes(ficheDe) ? 1 : 0) : p.exploits[x.id] ?? 0;
  const ranges = [...BADGES].sort((x, y) => (acquis(y) > 0) - (acquis(x) > 0));
  const derniers = p.chances.slice(-7), { chance, blocs } = tuiles(p), gagnes = ranges.filter(acquis).length;
  const niveau = derniers.length ? Math.round(moyenne(derniers.map((c) => c.niveau))) : 2;
  const pts = p.jeux.map((x) => x.points);
  const cles = [...(pts.length ? [["Moyenne", nombre(moyenne(pts))], [p.victoires > 1 ? "Victoires" : "Victoire", p.victoires]] : []), ...(record ? [["Record", record]] : [])];
  return `<main class="ecran fiche">
    <header class="affiche ${theme(ficheDe)}">
      <div class="outils">${perso ? "" : `<button class="rond" data-aller="classement" aria-label="Retour au classement">${I.retour}</button>`}</div>
      <div class="titre"><h1>${joueur(ficheDe).nom}</h1><p>${pts.length ? `${fois(pts.length, "partie")} au compteur` : "Pas encore de partie"}</p></div>
      ${plateau(ficheDe)}
      ${cles.length ? `<dl class="cles">${cles.map(([n, v]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""}
    </header>
    <section class="bande ciel-ouvert">
      ${perso && !leCode() ? `<button class="bouton" data-code>Rejoindre la famille pour voir toutes tes parties</button>` : ""}
      <div class="grand-ciel">${ciel(niveau)}<div><h2>Météo de la chance</h2><p>${chance[0] === null ? chance[1] : `<strong>${chance[0]}</strong> ${chance[1]}`}</p></div></div>
      ${derniers.length ? `<ol class="previsions" aria-label="Les dernières parties, de la plus ancienne à la plus récente">${derniers.map((c) => `<li>${ciel(c.niveau)}<span>${signe(c.points)}</span></li>`).join("")}</ol>` : ""}
    </section>
    <section class="bande blanche"><dl class="blocs">${blocs.map(([nom, dessin, v, d], i) => {
      const rival = dessin === "mouton" && JOUEURS.find((j) => j.nom === v);
      return `<div class="tuile b${i} ${v === null ? "fermee" : ""}">${objet(dessin)}<dt>${nom}</dt><dd>${v === null ? "" : `<strong>${v}</strong>`}<small>${d}</small></dd>${rival ? photo(rival.id, "rival", "joie") : ""}</div>`;
    }).join("")}</dl></section>
    <section class="bande album"><h2>Badges</h2><p>${gagnes ? `${gagnes} sur ${BADGES.length} dans l'album` : "L'album est vide, tout reste à gagner"}</p>
      <ul class="vitrine">${ranges.map((x) => { const n = acquis(x); return `<li class="${n ? "" : "aprendre"}">${badge(x, n, n > 1 ? `×${n}` : "")}<strong>${x.nom}</strong><small>${x.regle}</small></li>`; }).join("")}</ul></section>
    ${pts.length ? `<section class="bande nappe"><h2 class="etiquette">${perso ? "Toutes mes statistiques" : "Toutes ses statistiques"}</h2><div class="carnet">
        ${deplier("En chiffres", "crayon", details(p), perso)}
        ${p.feuilles.length ? deplier("Case par case", "de-quatre", lignesCases(p)) : ""}
        ${deplier("Contre chacun", "gants", lignesDuels(p))}</div></section>
      <section class="bande creme"><h2>${perso ? "Mes parties" : "Ses parties"}</h2>${partiesJouees(p)}</section>` : ""}
    ${perso ? `<section class="bande blanche"><button class="lien" data-changer-moi>Ce n'est pas toi ? Changer de joueur</button></section>` : ""}
    ${joueur(ficheDe).perso ? `<button class="lien" data-nouveau="${ficheDe}">Changer le prénom ou la photo</button>` : ""}
    ${onglets(perso ? "moi" : "classement")}
  </main>`;
}

// Onglet « Joueurs » du classement : les fiches, les titres en jeu, les compteurs de la famille.
function ecranStats() {
  const b = bilan(), t = titres(b), tous = Object.values(b);
  const somme = (cle) => tous.reduce((s, p) => s + p[cle], 0), feuilles = tous.reduce((s, p) => s + p.feuilles.length, 0);
  return `<ul class="casting">${JOUEURS.map((j) => `<li><button class="candidat ${theme(j.id)}" data-fiche="${j.id}" aria-label="Fiche de ${j.nom}">
      <span class="cadre">${tete(j.id)}</span><span class="nom">${j.nom}</span></button></li>`).join("")}</ul>
    <section class="apres"><h2>Les titres en jeu</h2><p class="note">Après ${ASSEZ} parties avec la feuille complète. Un titre peut toujours se faire voler.</p>
      <ul class="enjeu">${BADGES.filter((x) => x.titre).map((x) => { const { joueurs: q, detail } = t[x.id]; return `<li class="ligne">${badge(x, q.length)}
        <span class="nom">${x.nom}<small>${q.length ? `${listeNoms(q)}, ${detail}` : x.regle}</small></span>${q.slice(0, 2).map((i) => photo(i, "tete", "joie")).join("")}</li>`; }).join("")}</ul>
      ${feuilles ? `<h2>Le grand compteur</h2>${chiffres([["Yams", "des", somme("yams")], ["Carrés", "de-quatre", somme("carres")], ["Cases barrées", "crayon", somme("barrees")]])}` : ""}
    </section>`;
}

// Fin de partie : la chance de chacun, puis les badges gagnés et les titres qui changent de main.
function bilanDeFin(idJeu) {
  const jeux = lesJeux(), jeu = jeux.find((j) => j.id === idJeu);
  if (!jeu?.scores.every((s) => s.feuille)) return "";
  // Les badges se jugent à la date de la partie ; la chance, avec les mêmes repères que dans les fiches.
  const tous = parDate(jeux), autres = tous.slice(0, tous.indexOf(jeu)), rep = reperes(jeux);
  const chances = jeu.scores.map((s) => ({ id: s.joueur, ...chanceDe(s.feuille, rep) })).sort((a, b) => b.points - a.points);
  const avant = bilan(autres), apres = bilan([...autres, jeu]), tAvant = titres(avant), tApres = titres(apres);
  const gains = BADGES.flatMap((x) => {
    if (!x.titre) return jeu.scores.filter((s) => (apres[s.joueur]?.exploits[x.id] ?? 0) > (avant[s.joueur]?.exploits[x.id] ?? 0)).map((s) => [x, s.joueur, x.regle]);
    const anciens = tAvant[x.id].joueurs, perdants = anciens.filter((i) => !tApres[x.id].joueurs.includes(i));
    return tApres[x.id].joueurs.filter((i) => !anciens.includes(i)).map((i) => [x, i, perdants.length ? `Titre pris à ${listeNoms(perdants)}` : `Titre : ${tApres[x.id].detail}`]);
  });
  return `<div class="carte meteo"><h2>La chance du jour</h2><ol>${chances.map((c) => `<li>${photo(c.id, "tete", c.niveau > 2 ? "joie" : c.niveau < 2 ? "triste" : "sourire")}${ciel(c.niveau)}<span>${signe(c.points)}</span><small>${joueur(c.id).nom}</small></li>`).join("")}</ol>
      <p>Tes points comparés à la moyenne de la famille. Au-dessus de 0 : les dés étaient avec toi.</p></div>
    ${gains.length ? `<h2>Badges gagnés</h2><ul class="enjeu">${gains.map(([x, i, texte]) => `<li class="ligne">${badge(x)}<span class="nom">${x.nom}<small>${joueur(i).nom} · ${texte}</small></span>${photo(i, "tete", "joie")}</li>`).join("")}</ul>` : ""}`;
}
