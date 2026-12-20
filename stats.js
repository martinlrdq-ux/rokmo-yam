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
const SOLEIL = '<g class="so"><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M4.600 19.400l2.100-2.100M17.300 6.700l2.100-2.100"/><circle cx="12" cy="12" r="5"/></g>';
const NUAGE = (y, cls = "") => `<path class="nu ${cls}" transform="translate(0 ${y})" d="M7 16a4.200 4.200 0 01-.3-8.400A5.600 5.600 0 0117.300 8 4 4 0 0117.500 16z"/>`;
const DESSINS_TEMPS = [
  `${NUAGE(-1.5, "noir")}<path class="ec" d="M13 12l-4 6h3l-1.500 5L16 16.500h-3.200L15 12z"/>`,
  `${NUAGE(-1.5)}<path class="go" d="M8 17.500l-1 3.500M12.500 17.500l-1 3.500M17 17.500l-1 3.500"/>`,
  NUAGE(1.5),
  `<g transform="translate(5 -3) scale(.8)">${SOLEIL}</g>${NUAGE(5)}`,
  SOLEIL,
];
const ciel = (niveau) => `<svg class="ciel" viewBox="0 0 24 24" role="img" aria-label="Chance : ${TEMPS[niveau].toLowerCase()}">${DESSINS_TEMPS[niveau]}</svg>`;
// En cours de partie, trois cases suffisent pour donner une tendance.
const cielDe = (f, rep) => { const c = chanceDe(f, rep); return c.cases >= 3 ? ciel(c.niveau) : ""; };

/* ---------- les badges ---------- */
// titre : un seul détenteur (ou des ex æquo), on peut se le faire voler. Les autres sont des exploits, gagnés pour toujours.
const BADGES = [
  { id: "nouilles", titre: true, nom: "Cul bordé de nouilles", regle: "La meilleure chance sur 10 parties", c: "#ffcc18",
    d: '<path d="M3 12h18a9 9 0 01-5 8H8a9 9 0 01-5-8zM6 12c0-5 4-5 4-1M10 11c0-6 5-6 5 0M14 4l5-2M15 7l6-3"/>' },
  { id: "chatnoir", titre: true, nom: "Chat noir", regle: "La pire chance sur 10 parties", c: "#c9bcff",
    d: '<path d="M4 4l4 3.500a10 10 0 018 0L20 4v9a8 7.500 0 01-16 0zM9 12.500h.01M15 12.500h.01M10.500 16l1.500 1 1.500-1"/>' },
  { id: "yamseur", titre: true, nom: "Yamseur fou", regle: "Le plus de yams", c: "#ffb3e6",
    d: '<path d="M12 2.500l2.800 6 6.500.8-4.800 4.500 1.300 6.500-5.800-3.300-5.800 3.300 1.300-6.500L2.700 9.300l6.500-.8z"/>' },
  { id: "carres", titre: true, nom: "Carrelinnngue", regle: "Le plus de carrés", c: "#8fd6ff",
    d: '<rect x="3.500" y="3.500" width="17" height="17" rx="4"/><path class="plein" d="M8.500 8.500h.01M15.500 8.500h.01M8.500 15.500h.01M15.500 15.500h.01"/>' },
  { id: "ouin", titre: true, nom: "Ouin Ouin", regle: "Le plus souvent un seul as", c: "#a9cbff",
    d: '<path d="M12 3c4 5 6 8 6 11.500a6 6 0 01-12 0C6 11 8 8 12 3zM9.500 15a2.500 2.500 0 002.500 2.500"/>' },
  { id: "metronome", titre: true, nom: "Métronome", regle: "Les scores les plus réguliers", c: "#b9ec9a",
    d: '<path d="M8 3h8l4 18H4zM6 15h12M12 15l5-9"/>' },
  { id: "ola", titre: true, nom: "La ola", regle: "Le plus de suites", c: "#c9bcff",
    d: '<path d="M2 9c3-5 5-5 7 0s4 5 6 0 4-5 7 0M2 17c3-5 5-5 7 0s4 5 6 0 4-5 7 0"/>' },
  { id: "club63", nom: "Le club des 63", regle: "Le bonus 3 parties de suite", c: "#b9ec9a",
    d: '<text x="12" y="17" text-anchor="middle">63</text>' },
  { id: "rature", nom: "Sans rature", regle: "Une partie sans case barrée", c: "#8fd6ff",
    d: '<path d="M6 3h12v18H6zM9 12l2 2.500L15.500 9"/>' },
  { id: "remontada", nom: "Remontada", regle: "Dernière place à mi-partie, victoire à la fin", c: "#ffc2a1",
    d: '<path d="M3 18l6-6 4 3 8-9M15 6h6v6"/>' },
  { id: "photo", nom: "Photo-finish", regle: "Gagner avec moins de 5 points d'écart", c: "#ffd66b",
    d: '<path d="M5 22V3M5 4h14l-3 4.500 3 4.500H5"/>' },
];
const badge = (b, n = 1, compte = "") => `<span class="badge ${n ? "" : "aprendre"}" style="--c:${b.c}">${icone(b.d)}${compte ? `<i>${compte}</i>` : ""}</span>`;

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

// Chaque tuile : [titre, valeur, détail] ; valeur nulle = pas encore assez de parties.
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
  return [["Chance", ...chance], ["Yams", ...yams], ["Case maudite", ...maudite], ["Bête noire", ...bete], ["Forme du moment", ...forme], ["Lieu fétiche", ...lieu]];
}
function details(p) {
  const n = p.feuilles.length, pts = p.jeux.map((x) => x.points), sur = (x) => `${x} sur ${n}`;
  const l = [["Parties jouées", pts.length], ["Victoires", p.victoires], ["Podiums à 4 ou plus", p.podiums], ["Deuxièmes places", p.deuxiemes], ["Dernières places", p.dernieres],
    ["Moyenne", nombre(moyenne(pts))], ["Meilleure partie", Math.max(...pts)], ["Pire partie", Math.min(...pts)]];
  const charme = duels(p).filter((d) => d.gain > 0).sort((a, b) => b.gain - a.gain)[0];
  if (charme) l.push(["Porte-bonheur", `${joueur(charme.id).nom} (${signe(charme.gain)})`]);
  if (n) {
    l.push(["Bonus", sur(p.bonus)], ["Bonus ratés de 3 points ou moins", p.presque], ["Carrés", sur(p.carres)], ["Suites", `${p.suites} sur ${2 * n}`], ["Cases barrées par partie", nombre(p.barrees / n, 1)]);
    const f = HAUT.map((c) => ({ c, m: moyenne(p.feuilles.map((x) => x[c])) / c })).sort((a, b) => b.m - a.m)[0];
    if (n >= ASSEZ) l.push(["Chiffre fétiche", `${laCase(f.c).nom} (${nombre(f.m, 1)} dés)`], ["Case porte-bonheur", casesDe(p).at(-1).nom]);
  }
  return l;
}

/* ---------- écrans ---------- */
let ficheDe = null;
function ficheJoueur() {
  const b = bilan(), p = b[ficheDe], t = titres(b);
  const acquis = (x) => x.titre ? (t[x.id].joueurs.includes(ficheDe) ? 1 : 0) : p.exploits[x.id] ?? 0;
  const ranges = [...BADGES].sort((x, y) => (acquis(y) > 0) - (acquis(x) > 0));
  const derniers = p.chances.slice(-8);
  return `<main class="ecran fiche">
    <header class="carte stage ${theme(ficheDe)}">
      <button class="rond" data-aller="classement" aria-label="Retour au classement">${I.retour}</button>
      <div class="tour"><p>${p.jeux.length ? fois(p.jeux.length, "partie") : "Pas encore de partie"}</p><h1>${joueur(ficheDe).nom}</h1>
        ${p.jeux.length ? `<p class="total"><strong>${nombre(moyenne(p.jeux.map((x) => x.points)))}</strong> en moy.</p>` : ""}</div>
      ${plateau(ficheDe)}
    </header>
    <section class="apres">
      ${derniers.length ? `<div class="carte meteo"><h2>Météo de la chance</h2><ol>${derniers.map((c) => `<li>${ciel(c.niveau)}<span>${signe(c.points)}</span></li>`).join("")}</ol>
        <p>De la plus ancienne à la plus récente.</p></div>` : ""}
      <dl class="tuiles">${tuiles(p).map(([nom, v, d]) => `<div class="carte ${v === null ? "fermee" : ""}"><dt>${nom}</dt>
        <dd>${v === null ? "" : `<strong>${v}</strong>`}<small>${d}</small></dd></div>`).join("")}</dl>
      <h2>Badges</h2>
      <ul class="vitrine">${ranges.map((x) => { const n = acquis(x); return `<li class="${n ? "" : "aprendre"}">${badge(x, n, n > 1 ? `×${n}` : "")}<strong>${x.nom}</strong><small>${x.regle}</small></li>`; }).join("")}</ul>
      ${p.jeux.length ? `<details class="carte plus"><summary>Voir plus de chiffres</summary><dl>${details(p).map(([nom, v]) => `<div><dt>${nom}</dt><dd>${v}</dd></div>`).join("")}</dl></details>` : ""}
    </section>
    ${onglets("classement")}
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
      ${feuilles ? `<h2>Le grand compteur</h2><dl class="tuiles trois">${[["Yams", "yams"], ["Carrés", "carres"], ["Cases barrées", "barrees"]]
        .map(([nom, cle]) => `<div class="carte"><dt>${nom}</dt><dd><strong>${somme(cle)}</strong></dd></div>`).join("")}</dl>` : ""}
    </section>`;
}

// Fin de partie : la chance de chacun, puis les badges gagnés et les titres qui changent de main.
function bilanDeFin(idJeu) {
  const jeux = lesJeux(), jeu = jeux.find((j) => j.id === idJeu);
  if (!jeu?.scores.every((s) => s.feuille)) return "";
  const autres = jeux.filter((j) => j !== jeu), rep = reperes(autres);
  const chances = jeu.scores.map((s) => ({ id: s.joueur, ...chanceDe(s.feuille, rep) })).sort((a, b) => b.points - a.points);
  const avant = bilan(autres), apres = bilan(jeux), tAvant = titres(avant), tApres = titres(apres);
  const gains = BADGES.flatMap((x) => {
    if (!x.titre) return jeu.scores.filter((s) => (apres[s.joueur]?.exploits[x.id] ?? 0) > (avant[s.joueur]?.exploits[x.id] ?? 0)).map((s) => [x, s.joueur, x.regle]);
    const anciens = tAvant[x.id].joueurs, perdants = anciens.filter((i) => !tApres[x.id].joueurs.includes(i));
    return tApres[x.id].joueurs.filter((i) => !anciens.includes(i)).map((i) => [x, i, perdants.length ? `Titre pris à ${listeNoms(perdants)}` : `Titre : ${tApres[x.id].detail}`]);
  });
  return `<div class="carte meteo"><h2>La chance du jour</h2><ol>${chances.map((c) => `<li>${photo(c.id, "tete", c.niveau > 2 ? "joie" : c.niveau < 2 ? "triste" : "sourire")}${ciel(c.niveau)}<span>${signe(c.points)}</span><small>${joueur(c.id).nom}</small></li>`).join("")}</ol>
      <p>Points marqués en plus ou en moins que d'habitude, case par case.</p></div>
    ${gains.length ? `<h2>Badges gagnés</h2><ul class="enjeu">${gains.map(([x, i, texte]) => `<li class="ligne">${badge(x)}<span class="nom">${x.nom}<small>${joueur(i).nom} · ${texte}</small></span>${photo(i, "tete", "joie")}</li>`).join("")}</ul>` : ""}`;
}
