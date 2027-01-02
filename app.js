const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const feuille = $("#saisie");
const scene = $("#moment");

const joueur = (id) => JOUEURS.find((j) => j.id === id);
const laCase = (id) => CASES.find((c) => c.id === id);
const theme = (id) => `p${JOUEURS.findIndex((j) => j.id === id) % 6}`;
// humeur : "sourire", "joie" ou "triste". Sans avatar dessiné, on garde la photo.
const source = (id, humeur) => joueur(id).tete ?? (joueur(id).avatar ? `img/${id}-${humeur}.webp` : `img/${id}.jpg`);
const photo = (id, cls = "", humeur = "sourire") =>
  `<img class="photo ${joueur(id).avatar ? "avatar" : ""} ${joueur(id).perso ? "perso" : ""} ${cls}" src="${source(id, humeur)}" alt="" draggable="false">`;
// Chargées d'avance : l'expression change sans clignoter.
const prechargees = JOUEURS.filter((j) => j.avatar).flatMap((j) =>
  ["sourire", "joie", "triste"].map((h) => Object.assign(new Image(), { src: source(j.id, h) })));
const tempsCharges = OBJETS_TEMPS.map((n) => Object.assign(new Image(), { src: `assets/objets/${n}.webp` }));

/* ---------- mémoire du téléphone ---------- */
const lire = (cle, defaut) => {
  try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; }
};
const ecrire = (cle, v) => {
  try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* navigation privée */ }
};
let partie = lire("yams.partie", null);
let parties = lire("yams.parties", []);
let choix = [];
let ongletScores = "parties";
let vue = null; // joueur affiché dans la partie
let minuterie = null;

/* ---------- calculs ---------- */
const HAUT = ["1", "2", "3", "4", "5", "6"];
const somme = (f, ids) => ids.reduce((t, id) => t + (f[id] ?? 0), 0);
const totalHaut = (f) => somme(f, HAUT);
const total = (f) =>
  somme(f, CASES.map((c) => c.id)) + (totalHaut(f) >= SEUIL_BONUS ? BONUS : 0);
const aQui = () => aQuiDe(partie);
const finie = () => mancheDe(partie) >= CASES.length;
const rangs = (liste) =>
  liste.map((e) => ({ ...e, rang: 1 + liste.filter((x) => x.points > e.points).length }));
const classementPartie = () =>
  rangs(partie.joueurs
    .map((id) => ({ joueur: id, points: total(partie.scores[id]) }))
    .sort((a, b) => b.points - a.points));
const toutesLesParties = () =>
  rangs([...parties].sort((a, b) => b.points - a.points));
const records = () => {
  const vus = new Set();
  return rangs(toutesLesParties().filter((e) => !vus.has(e.joueur) && vus.add(e.joueur)));
};

/* ---------- dessins ---------- */
// Autocollants peints années 50 (planches Gemini découpées par design/decouper.py).
const objet = (nom, cls = "") => `<img class="objet ${cls}" src="assets/objets/${nom}.webp" alt="" draggable="false">`;
const tetiere = (titre, petit, dessin, cls) => `<div class="bandeau ${cls}"><small>${petit}</small><h1>${titre}</h1>${objet(dessin)}</div>`;
const icone = (d) =>
  `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  retour: icone('<path d="M15 5l-7 7 7 7"/>'),
  annuler: icone('<path d="M9 6L4 11l5 5M4 11h10a6 6 0 016 6v1"/>'),
  fermer: icone('<path d="M6 6l12 12M18 6L6 18"/>'),
  jouer: icone('<rect x="4" y="4" width="16" height="16" rx="4"/><path class="plein" d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>'),
  fil: icone('<rect x="4" y="3" width="16" height="11" rx="3"/><path d="M4 18h16M4 22h10"/>'),
  nuage: icone('<path d="M7 15a4 4 0 010-8 5 5 0 019.6 1.2A3.5 3.5 0 0117 15zM9 18l-1 3M13 18l-1 3M17 18l-1 3"/>'),
  appareil: icone('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  epingle: icone('<path d="M12 21s7-6.2 7-11.5a7 7 0 10-14 0C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>'),
  reglages: icone('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.6v.1h-4V21a1.7 1.7 0 00-1-1.6 1.7 1.7 0 00-1.9.3l-.1.1L4.200 17l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.6-1H3v-4h.1a1.7 1.7 0 001.6-1 1.7 1.7 0 00-.3-1.9L4.300 7 7 4.200l.1.1a1.7 1.7 0 001.9.3 1.7 1.7 0 001-1.6V3h4v.1a1.7 1.7 0 001 1.6 1.7 1.7 0 001.9-.3l.1-.1L19.800 7l-.1.1a1.7 1.7 0 00-.3 1.9 1.7 1.7 0 001.6 1h.1v4H21a1.7 1.7 0 00-1.600 1z"/>'),
  points: icone('<path class="gros" d="M5 12h.01M12 12h.01M19 12h.01"/>'),
  cadrage: icone('<path d="M6 2v16h16M2 6h16v16"/>'),
  crayon: icone('<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>'),
  coupe: icone('<path d="M8 4h8v6a4 4 0 01-8 0zM8 6H4v1a4 4 0 004 4M16 6h4v1a4 4 0 01-4 4M12 14v4M8 20h8"/>'),
  poubelle: icone('<path d="M4 7h16M10 4h4M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'),
  bulle: icone('<path d="M4 5h16v11H10l-5 4v-4H4z"/>'),
  coeur: icone('<path d="M12 20s-8-4.8-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6.2-8 11-8 11z"/>'),
  melanger: icone('<path d="M4 7h3l10 10h3M4 17h3l3-3M14 10l3-3h3M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
};
const POINTS = {
  1: [[12, 12]], 2: [[8, 8], [16, 16]], 3: [[7.5, 7.5], [12, 12], [16.5, 16.5]],
  4: [[8, 8], [16, 8], [8, 16], [16, 16]],
  5: [[7.5, 7.5], [16.5, 7.5], [12, 12], [7.5, 16.5], [16.5, 16.5]],
  6: [[8, 7], [16, 7], [8, 12], [16, 12], [8, 17], [16, 17]],
};
const de = (n) =>
  `<svg class="de" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="6"/>${
    POINTS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.1"/>`).join("")}</svg>`;

const plateau = (id) => `<div class="plateau" data-reagir="${id}">${tete(id)}</div>`;
const lancer = (texte, attrs) => `<button class="bouton lancer" ${attrs}><span class="pastille">${I.jouer}</span>${texte}<span class="fleches">›››</span></button>`;

// Logo « ROKMO YAM » en autocollant : mot, pilule jaune et dé sont séparés pour pouvoir bouger.
const logo = () => `<svg class="enseigne" viewBox="0 0 360 272" role="img" aria-label="ROKMO YAM">
  <g class="mot"><text x="180" y="122" textLength="312" lengthAdjust="spacingAndGlyphs">ROKMO</text></g>
  <g class="pilule"><rect class="bord" x="40" y="134" width="280" height="126" rx="63"/><rect class="tranche" x="48" y="142" width="264" height="112" rx="56"/>
    <rect class="jaune" x="48" y="142" width="264" height="103" rx="51"/><text x="180" y="228" textLength="208" lengthAdjust="spacingAndGlyphs">YAM</text></g>
  <image class="de-logo" href="assets/de-logo.webp" x="276" y="-20" width="90" height="90"/>
</svg>`;

const onglets = (actif) => `
  <nav class="onglets" aria-label="Navigation">${[["accueil", "Jouer", I.jouer], ["fil", "Le fil", I.fil], ["classement", "Classement", I.coupe], ["pires", "Les pires", I.nuage], ["moi", "Moi", leMoi() ? photo(leMoi()) : ""]]
    .map(([nom, texte, dessin]) => `<button data-aller="${nom}" ${actif === nom ? 'aria-current="page"' : ""}>${dessin}${texte}</button>`).join("")}
  </nav>`;

/* ---------- têtes animées de « Qui joue ? » ---------- */
const IMAGES_S = 12, COLONNES = 7, DUREE_CHOIX = 1500;
const reduit = matchMedia("(prefers-reduced-motion: reduce)");
// Économie de batterie, propre au téléphone : ni planches chargées ni boucle d'animation.
const sobre = () => lire("yams.sobre", false);
const calme = { get matches() { return reduit.matches || sobre(); } };
const choisiA = {}; // moment et réaction tirée pour chaque joueur touché : survit au réaffichage de l'écran
const derniereReaction = {};
const planches = {}; // nom de planche -> image prête
const charger = (nom) => {
  if (sobre()) return Promise.resolve();
  const im = new Image();
  im.src = `img/${nom}.webp`;
  return im.decode().then(() => { planches[nom] = im; }, () => {});
};
const base = (id) => planches[`${id}-anim`];
for (const j of JOUEURS.filter((j) => j.anim)) {
  charger(`${j.id}-anim`).then(() => { if (["joueurs", "accueil", "qui"].includes(ecran)) afficher(); });
}
// Les grosses réactions d'un joueur ne sont chargées qu'à son premier toucher, pour alléger le démarrage.
const chargerReactions = (id) => joueur(id).anim?.reactions.forEach((x) => { if (!planches[x.planche]) charger(x.planche); });
// Une réaction au hasard parmi celles déjà chargées, jamais deux fois la même de suite.
function tirerReaction(id) {
  const pretes = (joueur(id).anim?.reactions ?? []).filter((x) => planches[x.planche]);
  const autres = pretes.filter((x) => x !== derniereReaction[id]);
  const liste = autres.length ? autres : pretes;
  return (derniereReaction[id] = liste[Math.floor(Math.random() * liste.length)]);
}
const tete = (id, cls = "", humeur = "sourire") => base(id)
  ? `<span class="photo avatar sprite ${cls}" data-tete="${id}" style="background-image:url(${base(id).src});--col:${COLONNES}"></span>`
  : photo(id, cls, humeur).replace("<img", `<img data-tete="${id}"`);
// La tête du record : dernière image du clip couronne (7 colonnes, 5 lignes).
const couronnee = (id) => joueur(id).perso ? photo(id, "tete") : `<span class="photo avatar sprite tete" style="background-image:url(img/${id}-couronne.webp);background-position:100% 100%;--col:${COLONNES}"></span>`;
const reagir = (id) => { chargerReactions(id); choisiA[id] = { t: performance.now(), reaction: tirerReaction(id) }; };

// Affiche l'image n d'une planche comme fond de l'élément.
function poser(el, im, n) {
  const lignes = Math.round(im.naturalHeight / (im.naturalWidth / COLONNES));
  const fond = `url("${im.src}")`;
  if (el.style.backgroundImage !== fond) el.style.backgroundImage = fond;
  el.style.backgroundPosition = `${(n % COLONNES) / (COLONNES - 1) * 100}% ${lignes > 1 ? Math.floor(n / COLONNES) / (lignes - 1) * 100 : 0}%`;
}

// Grandes planches des moments « Yams ! », « Bonus ! » et des déceptions (pleurs) : seulement celles du joueur en train de jouer (lourdes en mémoire).
const IMAGES_FILM = 37;
let grandesDe = null;
function chargerGrandes(id) {
  if (grandesDe === id || !joueur(id).avatar) return;
  for (const n of ["yams", "bonus", "pleurs", "couronne"]) { delete planches[`${grandesDe}-${n}`]; charger(`${id}-${n}`); }
  grandesDe = id;
}

function animerTetes(t) {
  requestAnimationFrame(animerTetes);
  for (const el of document.querySelectorAll("[data-film]")) {
    const im = planches[el.dataset.film];
    const premiere = Number(el.dataset.de ?? 0), nombre = Number(el.dataset.nombre ?? IMAGES_FILM);
    const tic = Math.floor(Math.max(0, t - el.dataset.debut) / 1000 * IMAGES_S);
    if (im) poser(el, im, premiere + (el.dataset.fige ? Math.min(tic, nombre - 1) : tic % nombre));
  }
  for (const el of app.querySelectorAll("[data-tete]")) {
    const id = el.dataset.tete, j = joueur(id), rang = JOUEURS.indexOf(j);
    // Sur le podium final, le vainqueur refait la fête régulièrement.
    if (el.closest(".fin .m1") && !calme.matches && t - (choisiA[id]?.t ?? -Infinity) > 4200) reagir(id);
    const depuis = t - (choisiA[id]?.t ?? -Infinity);
    const tic = Math.floor(Math.max(0, depuis) / 1000 * IMAGES_S);
    const reaction = choisiA[id]?.reaction;
    const enScene = reaction ? tic < reaction.images.length : depuis < DUREE_CHOIX;
    if (base(id)) {
      if (el.tagName !== "SPAN") continue;
      const { repos } = j.anim;
      const joue = enScene && reaction && !calme.matches;
      const im = joue ? planches[reaction.planche] : base(id);
      poser(el, im, calme.matches ? repos[0] : joue ? reaction.images[tic] : repos[Math.floor(t / 1000 * IMAGES_S + rang * 7) % repos.length]);
    } else if (j.avatar) {
      const src = source(id, enScene ? "joie" : "sourire");
      if (el.getAttribute("src") !== src) el.src = src;
    }
    if (calme.matches) { el.style.transform = ""; continue; }
    // Balancement saccadé à l'ancienne ; au toucher, la tête bondit puis se repose.
    const p = Math.floor(t / 1000 * 8) / 8 * 3.2 + rang * 1.7;
    const bond = enScene ? Math.exp(-Math.max(0, depuis) / 260) : 0;
    el.style.transform = `translateY(${(Math.sin(p) + 1) * 1.5}%) rotate(${Math.sin(p / 2) * 1.5 + Math.sin(depuis / 45 || 0) * 9 * bond}deg) scale(${1 + (enScene ? .08 : 0) + .16 * bond})`;
  }
}

/* ---------- petits effets ---------- */
// Le chiffre défile de l'ancienne valeur à la nouvelle.
function compter(el, de, a, duree = 700) {
  if (!el || calme.matches || de === a) return;
  const debut = performance.now();
  el.textContent = de;
  const pas = (t) => {
    const k = Math.min(1, Math.max(0, t - debut) / duree);
    el.textContent = Math.round(de + (a - de) * (1 - (1 - k) ** 3));
    if (k < 1 && el.isConnected) requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}
// Les blocs de l'écran arrivent l'un après l'autre.
function entrer() {
  const main = $("main", app);
  main.classList.add("entre");
  main.querySelectorAll(".post, .heros, .record, .pupitre > *, .candidat, .case, .file button, .ligne, .tuile, .course li, .apres > .bouton")
    .forEach((el, i) => el.style.setProperty("--i", Math.min(i, 16)));
  main.querySelectorAll(".marche strong").forEach((el) => compter(el, 0, Number(el.textContent), 1300));
}

/* ---------- écrans ---------- */
function accueil() {
  const roi = toutesLesParties()[0];
  const enCours = partie && !partie.demo && !finie();
  return `<main class="ecran accueil">
    <button class="rond roue" data-reglages aria-label="Réglages">${I.reglages}</button>
    <header class="logo"><h1>${logo()}</h1></header>
    <section class="carte heros">
      <h2>Qui sera le <mark>roi des dés</mark> chez les Rokmooo&nbsp;?</h2>
      <p>Lancez les dés&nbsp;!</p>
      ${objet("coupe")}
    </section>
    ${roi ? `<button class="carte record" data-aller="classement">${couronnee(roi.joueur)}
      <span><small>Record de la famille</small><strong>${joueur(roi.joueur).nom} · ${roi.points} points</strong></span>
      <span class="rond fleche" aria-hidden="true">↗</span></button>` : ""}
    <section class="pupitre">
      ${enCours ? `${lancer("Reprendre la partie", 'data-aller="partie"')}
        <button class="bouton secondaire" data-aller="joueurs">Nouvelle partie</button>`
        : lancer("Nouvelle partie", 'data-aller="joueurs"')}
      ${aSuivre() ? `<button class="bouton secondaire" data-suivre="${propre(aSuivre().id)}">Partie en cours : ${listeNoms(aSuivre().joueurs)}</button>` : ""}
      ${leCode() ? "" : `<button class="lien" data-code>Rejoindre la famille</button>`}
    </section>
    ${onglets("accueil")}
  </main>`;
}

function joueurs() {
  const n = choix.length;
  return `<main class="ecran choix">
    <header class="barre">
      <button class="rond" data-aller="accueil" aria-label="Retour">${I.retour}</button>
      <h1>Qui joue ?</h1>
    </header>
    <p class="aide">Touche les joueurs dans leur ordre de passage.</p>
    <ul class="casting">${JOUEURS.map((j) => {
      const rang = choix.indexOf(j.id) + 1;
      return `<li><button class="candidat ${theme(j.id)}" data-choisir="${j.id}" aria-pressed="${!!rang}"
        aria-label="${j.nom}${rang ? `, joue en position ${rang}` : ""}">
        <span class="cadre">${tete(j.id)}</span>
        <span class="nom">${j.nom}</span>
        ${rang ? `<span class="ordre">${rang}</span>` : ""}
      </button></li>`;
    }).join("")}${tuileNouveau()}</ul>
    <footer class="actions">
      <button class="rond" data-melanger aria-label="Tirer l'ordre au sort" ${n < 2 ? "disabled" : ""}>${I.melanger}</button>
      ${lancer(n < 2 ? "Choisis au moins 2 joueurs" : `Jouer à ${n}`, `data-lancer ${n < 2 ? "disabled" : ""}`)}
    </footer>
  </main>`;
}

function ecranPartie() {
  const actif = aQui();
  const id = vue ?? actif;
  const f = partie.scores[id];
  const h = totalHaut(f);
  const manche = Math.min(CASES.length, remplies(partie, actif) + 1);
  const derniere = partie.historique.at(-1);
  const rep = reperes();
  // Le bonus se joue à 3 dés par chiffre : on compare les cases remplies à ce rythme.
  const ecart = HAUT.reduce((t, i) => t + (f[i] === undefined ? 0 : f[i] - 3 * i), 0);
  const jouable63 = h + HAUT.reduce((t, i) => t + (f[i] === undefined ? 5 * i : 0), 0) >= SEUIL_BONUS;
  const [rythme, ton] = h >= SEUIL_BONUS ? ["gagné !", "avance"]
    : !jouable63 ? ["raté", "retard"]
    : HAUT.every((i) => f[i] === undefined) ? ["3 de chaque", ""]
    : ecart < 0 ? [`${-ecart} de retard`, "retard"]
    : ecart > 0 ? [`${ecart} d'avance`, "avance"] : ["dans les temps", "avance"];

  const ligne = (c) => {
    const v = f[c.id];
    const rempli = v !== undefined;
    const jouable = rempli || id === actif;
    const d = c.face && rempli ? v - 3 * c.face : 0;
    const marge = d ? `<small class="marge ${d < 0 ? "retard" : "avance"}">${d > 0 ? "+" : "−"}${Math.abs(d)}</small>` : "";
    return `<button class="case ${rempli ? "remplie" : ""} ${v === 0 ? "barree" : ""}" data-case="${c.id}" ${jouable ? "" : "disabled"}
      aria-label="${c.nom}, ${rempli ? `${v} points${d ? `, ${Math.abs(d)} ${d < 0 ? "de retard" : "d'avance"}` : ""}, corriger` : "à remplir"}">
      ${c.face ? de(c.face) : ""}<span class="intitule">${c.nom}</span>
      ${marge}<span class="valeur">${rempli ? (v === 0 ? "0" : v) : ""}</span></button>`;
  };

  return `<main class="ecran partie">
    <header class="carte stage ${theme(id)}">
      <button class="rond" data-aller="accueil" aria-label="Quitter la partie, elle reste enregistrée">${I.retour}</button>
      <div class="tour">
        <p>${id === actif ? `Tour ${manche} sur ${CASES.length}` : "Feuille de"}</p>
        <h1>${joueur(id).nom}</h1>
        <p class="total"><strong>${total(f)}</strong> points</p>
      </div>${cielDe(f, rep)}
      ${plateau(id)}
    </header>
    <div class="file" role="group" aria-label="Voir la feuille d'un joueur">${partie.joueurs.map((j) => `
      <button data-voir="${j}" class="${j === actif ? "actif" : ""}" aria-pressed="${j === id}"
        aria-label="${joueur(j).nom}, ${total(partie.scores[j])} points${j === actif ? ", en train de jouer" : ""}">
        ${tete(j, "tete")}${cielDe(partie.scores[j], rep)}<span>${total(partie.scores[j])}</span></button>`).join("")}${
      partie.demo || partie.joueurs.length === JOUEURS.length ? "" : `
      <button class="plus-un" data-arrive aria-label="Ajouter un joueur">+<span>Joueur</span></button>`}
    </div>
    <section class="grille" aria-label="Feuille de ${joueur(id).nom}">
      <div>${CASES.slice(0, 6).map(ligne).join("")}
        <div class="case bonus ${h >= SEUIL_BONUS ? "gagne" : ""}" style="--plein:${Math.min(100, h / SEUIL_BONUS * 100)}%">
          <span class="intitule">Bonus<small class="${ton}">${rythme}</small></span>
          <span class="valeur">${h >= SEUIL_BONUS ? `+${BONUS}` : `${h}/${SEUIL_BONUS}`}</span>
        </div></div>
      <div>${CASES.slice(6).map(ligne).join("")}</div>
    </section>
    <footer class="suivi">${
      vue && vue !== actif
        ? `<button class="bouton" data-voir="${actif}">Revenir à ${joueur(actif).nom}</button>`
        : derniere
          ? `<p><strong>${joueur(derniere.joueur).nom}</strong> ${laCase(derniere.case).nom} : ${derniere.valeur}</p>
             <button class="lien" data-annuler>${I.annuler}Annuler</button>`
          : `<p>Lance les dés, puis touche une case.</p>`}
    </footer>${partie.invite ? "" : `
    <button class="lien arreter" data-arreter>Arrêter la partie</button>`}
  </main>`;
}

const listeNoms = (ids) => ids.map((i) => joueur(i).nom).join(", ").replace(/, ([^,]*)$/, " et $1");
const marches = (trois, humeur) => {
  const ordre = [trois[1], trois[0], trois[2]];
  return `<ol class="podium">${ordre.map((e, i) => e ? `
    <li class="marche m${[2, 1, 3][i]} ${theme(e.joueur)}">
      ${humeur ? photo(e.joueur, "", humeur) : tete(e.joueur, "", e.rang === 1 ? "joie" : "sourire")}
      <span class="rang">${e.rang}</span><span class="nom">${joueur(e.joueur).nom}</span><strong>${e.points}</strong>
      <div class="bloc"></div>
    </li>` : "").join("")}</ol>`;
};
const suite = (liste, humeur) => liste.length ? `<ol class="liste">${liste.map((e) => `
  <li class="ligne"><span class="rang">${e.rang ? `#${e.rang}` : ""}</span>${photo(e.joueur, "tete", humeur)}<span class="nom">${joueur(e.joueur).nom}</span>
  ${e.points === undefined ? "<em>Aucun score</em>" : `<strong>${e.points}</strong>`}</li>`).join("")}</ol>` : "";

function fin() {
  const c = classementPartie();
  const gagnants = c.filter((e) => e.rang === 1);
  const place = toutesLesParties().find((e) => e.points === c[0].points)?.rang;
  return `<main class="ecran fin">
    <header class="resultat">
      <h1>${gagnants.length > 1 ? `Égalité ! ${listeNoms(gagnants.map((g) => g.joueur))}` : `${joueur(c[0].joueur).nom} gagne !`}</h1>
      <p>${partie.demo ? "Partie fictive, rien n'est enregistré."
        : place <= 20 ? `${c[0].points} points : ${place === 1 ? "c'est le nouveau record !" : `${place}e meilleure partie de la famille.`}`
        : `${c[0].points} points. La partie est enregistrée.`}</p>
      ${marches(c)}
    </header>
    <section class="apres">${suite(c.slice(3))}
      ${partie.jeu ? bilanDeFin(partie.jeu) : ""}
      ${partie.jeu ? lancer("Poster la partie", `data-poster="${partie.jeu}"`) : ""}
      ${partie.demo ? "" : `<button class="bouton" data-revanche>Revanche</button>`}
      <button class="bouton ${partie.demo ? "" : "secondaire"}" data-terminer>Retour à l'accueil</button>
    </section>
  </main>`;
}

function classement() {
  const parJoueur = ongletScores === "joueurs", stats = ongletScores === "stats";
  const liste = parJoueur ? records() : toutesLesParties().slice(0, 20);
  const sans = parJoueur
    ? JOUEURS.filter((j) => !liste.some((e) => e.joueur === j.id)).map((j) => ({ joueur: j.id })) : [];
  return `<main class="ecran palmares">
    <header class="resultat">
      ${stats ? tetiere("Les joueurs", "Stats et badges", "medaille", "menthe") : tetiere("Classement", "Records", "coupe", "or")}
      <div class="bascule trois" role="group" aria-label="Type de classement">
        <button data-scores="parties" aria-pressed="${ongletScores === "parties"}">Parties</button>
        <button data-scores="joueurs" aria-pressed="${parJoueur}">Records</button>
        <button data-scores="stats" aria-pressed="${stats}">Joueurs</button>
      </div>
      ${stats ? "" : marches(liste)}
    </header>
    ${stats ? ecranStats() : `<section class="apres">${suite([...liste.slice(3), ...sans])}
      <button class="bouton" data-ajouter>Ajouter un score</button></section>`}
    ${onglets("classement")}
  </main>`;
}

/* ---------- réglages ---------- */
// Nom, fond, rayons : la couleur elle-même est décrite dans style.css.
const COULEURS = [["rose", "Rose"], ["ciel", "Ciel"], ["menthe", "Menthe"], ["mandarine", "Mandarine"], ["lavande", "Lavande"]];
const laCouleur = () => lire("yams.couleur", "rose");
const teinte = () => getComputedStyle(document.documentElement).getPropertyValue("--fond").trim();
function peindre(nom = laCouleur()) {
  document.documentElement.dataset.couleur = nom;
  $('meta[name="theme-color"]').content = teinte();
}
function ouvrirReglages() {
  const prefs = prefsNotifs();
  delete feuille.dataset.genre; // sinon l'installation proposée par Android écraserait les réglages
  feuille.className = "haut";
  feuille.innerHTML = `<div class="tiroir">
    <header><h2>Réglages</h2><button class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>
    <h3>Couleur</h3>
    <div class="couleurs" role="group" aria-label="Couleur de l'appli">${COULEURS.map(([id, nom]) => `
      <button data-peindre="${id}" data-couleur="${id}" aria-pressed="${id === laCouleur()}"><span></span>${nom}</button>`).join("")}</div>
    <h3>Notifications</h3>
    ${!leCode() ? `<button class="bouton secondaire" data-code>Rejoindre la famille d'abord</button>`
      : !notifsActives() ? `<button class="bouton secondaire" data-notifs>Activer les notifications</button>`
      : `<p>Les parties</p>
    <div class="bascule trois" role="group" aria-label="Notifications des parties">${[["toutes", "Toutes"], ["top10", "Top 10"], ["aucune", "Aucune"]].map(([id, nom]) =>
      `<button data-pref="${id}" aria-pressed="${id === prefs.parties}">${nom}</button>`).join("")}</div>
    <p>J'aime et commentaires sur mes parties</p>
    <div class="bascule" role="group" aria-label="J'aime et commentaires">${[[true, "Oui"], [false, "Non"]].map(([v, nom]) =>
      `<button data-echos="${v}" aria-pressed="${v === prefs.echanges}">${nom}</button>`).join("")}</div>`}
    <h3>Batterie</h3>
    <button class="bouton secondaire" data-sobre aria-pressed="${sobre()}">${sobre() ? "Remettre les animations" : "Couper les animations"}</button>
    <h3>Application</h3>
    ${aInstaller() ? `<button class="bouton secondaire" data-guide>Installer sur l'écran d'accueil</button>` : ""}
    <button class="bouton" data-maj>Mettre à jour l'appli</button>
    <p class="message" role="status"></p>
  </div>`;
  if (!feuille.open) feuille.showModal();
}
// Redemande chaque fichier au serveur, puis recharge : plus besoin de réinstaller.
async function mettreAJour(b) {
  b.disabled = true;
  b.textContent = "Mise à jour…";
  try {
    await Promise.all(["./", "index.html", "version.js", "arrivee.js", "fete.js", "paroles.js", "style.css", "data.js", "tour.js", "direct.js", "social.js", "stats.js", "enligne.js", "app.js", "sw.js", "manifest.webmanifest"]
      .map((f) => fetch(f, { cache: "reload" }).then((r) => { if (!r.ok) throw new Error(f); })));
    location.reload();
  } catch {
    b.disabled = false;
    b.textContent = "Pas de réseau, réessayer";
  }
}

/* ---------- navigation ---------- */
let ecran = "accueil";
let dernierActif = null;
const ECRANS = { accueil, joueurs, partie: ecranPartie, fin, classement, fil, poster, pires: ecranPires, fiche: () => ficheJoueur(ficheDe), moi: () => ficheJoueur(leMoi(), true), qui: ecranQui, detail: ecranDetail };
function afficher(nom = ecran) {
  const change = nom !== ecran;
  ecran = nom;
  app.innerHTML = ECRANS[nom]();
  document.documentElement.classList.toggle("nuit", nom === "pires");
  $('meta[name="theme-color"]').content = nom === "pires" ? "#14060a" : teinte();
  if (nom === "partie") {
    const actif = aQui();
    if (!vue) chargerGrandes(actif); // juste après une saisie, on garde celles du joueur qui vient de marquer
    if (change) dernierActif = actif;
    else if (actif !== dernierActif && !vue) { dernierActif = actif; $(".stage", app).classList.add("nouveau-tour"); }
  }
  if (["fil", "poster", "detail"].includes(nom)) chargerPhotos();
  if (change && nom === "fil") synchroniser(); // les réactions et commentaires des autres
  const file = $(".file", app);
  if (file) {
    const b = $('[aria-pressed="true"]', file);
    file.scrollLeft = b.offsetLeft - file.offsetLeft - (file.clientWidth - b.offsetWidth) / 2;
  }
  if (change) {
    entrer();
    window.scrollTo(0, 0);
    const t = $("h1", app);
    t.tabIndex = -1;
    t.focus({ preventScroll: true });
  }
}

function nouvelle(ids) {
  if (partie?.direct && !partie.invite && !finie()) enDirect("yams_direct_fermer");
  partie = { joueurs: ids, historique: [], scores: Object.fromEntries(ids.map((i) => [i, {}])) };
  // Le numéro sert aussi à la partie enregistrée : deux téléphones ne la comptent qu'une fois.
  if (leCode()) partie.direct = `${Date.now()}`;
  enDirect("yams_direct_ouvrir", { p_joueurs: ids, p_scores: partie.scores });
  vue = null;
  ecrire("yams.partie", partie);
  afficher("partie");
}

// Arrêter : la partie est jetée, rien n'est enregistré. Le direct se ferme pour les autres téléphones.
function demanderArret() {
  clearTimeout(minuterie);
  feuille.className = "";
  feuille.innerHTML = `<div class="tiroir">
    <header><h2>Arrêter la partie ?</h2><button class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>
    <p>Les scores seront perdus, rien n'ira au classement.</p>
    <button class="bouton danger" data-arreter-oui>Arrêter la partie</button>
  </div>`;
  feuille.showModal();
}
function arreter() {
  feuille.close();
  if (!partie.demo) enDirect("yams_direct_fermer");
  directs = directs.filter((d) => d.id !== partie.direct);
  partie = partie.reelle ?? null;
  vue = null;
  ecrire("yams.partie", partie);
  afficher("accueil");
}

/* ---------- saisie d'un score ---------- */
function ouvrirSaisie(idCase) {
  const c = laCase(idCase);
  const id = vue ?? aQui();
  const v = partie.scores[id][idCase];
  const b = (val, texte, cls = "") =>
    `<button class="touche ${cls}" data-valeur="${val}" aria-pressed="${v === val}">${texte}</button>`;
  let corps;
  if (c.saisie === "des") {
    corps = `<p>Combien de ${c.nom.toLowerCase()} ?</p><div class="touches des">${
      [1, 2, 3, 4, 5].map((n) => b(n * c.face, `<b>${n}</b><small>${n * c.face} pts</small>`)).join("")}</div>`;
  } else if (c.saisie === "fixe") {
    corps = `<div class="touches une">${b(c.points, `<b>Réussi</b><small>${c.points} pts</small>`)}</div>`;
  } else {
    corps = `<p>${c.id === "brelan" ? "3 dés identiques : total des 5 dés ?" : "Total des 5 dés ?"}</p>
      <div class="touches sommes">${Array.from({ length: 26 }, (_, k) => b(k + 5, k + 5)).join("")}</div>`;
  }
  feuille.innerHTML = `<div class="tiroir">
    <header><h2>${c.nom}</h2><button class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>
    ${corps}
    ${b(0, "Barrer la case (0 pt)", "barrer")}
  </div>`;
  feuille.className = "";
  feuille.dataset.case = idCase;
  feuille.dataset.joueur = id;
  feuille.showModal();
}

function enregistrer(valeur) {
  const { case: idCase, joueur: id } = feuille.dataset;
  feuille.close();
  const f = partie.scores[id];
  const avant = f[idCase];
  const bonusAvant = totalHaut(f) >= SEUIL_BONUS;
  if (avant === valeur) return;
  const totalAvant = total(f);
  poserCase(partie, id, idCase, valeur);
  partie.historique.push({ joueur: id, case: idCase, valeur, avant: avant ?? null });
  enDirect("yams_direct_case", { p_joueur: id, p_case: idCase, p_valeur: valeur });
  ecrire("yams.partie", partie);

  // On reste un instant sur la feuille du joueur pour voir son score se poser.
  vue = id;
  afficher("partie");
  const posee = $(`[data-case="${idCase}"]`, app);
  posee.classList.add(valeur ? "pose" : "rate");
  const c = laCase(idCase);
  const reussite = valeur > 0 && c.saisie === "fixe";
  // Déception : case barrée, ou un seul dé dans la colonne des chiffres.
  const faible = idCase === "brelan" && valeur > 0 && valeur < 20;
  const decu = !valeur || (c.saisie === "des" && valeur === c.face) || faible;
  // Cinq dés identiques posés dans la colonne des chiffres.
  const couronne = c.saisie === "des" && valeur === 5 * c.face;
  if (reussite) reagir(id);
  if (decu) {
    $(".plateau", app).innerHTML = photo(id, "", "triste");
    $(".plateau", app).classList.add("non");
  }
  compter($(".tour .total strong", app), totalAvant, total(f));
  compter($(`.file [data-voir="${id}"] span:last-child`, app), totalAvant, total(f));
  if (valeur) posee.insertAdjacentHTML("beforeend", `<span class="envol" aria-hidden="true">+${valeur}</span>`);
  posee.focus({ preventScroll: true });

  const suivant = () => {
    vue = null;
    if (finie()) terminerPartie(); else afficher("partie");
  };
  clearTimeout(minuterie);
  if (avant !== undefined) { minuterie = setTimeout(suivant, 900); return; }
  const bonus = !bonusAvant && totalHaut(f) >= SEUIL_BONUS;
  if (idCase === "yams" && valeur) partie.joueurs.forEach(chargerReactions);
  if (idCase === "yams" && valeur) minuterie = setTimeout(() => moment(id, "yams", "Yams !", "50 points", () => chenille(id, suivant)), 450);
  else if (couronne) minuterie = setTimeout(() => moment(id, "couronne", "Sa Majesté a daigné", `${valeur} points`,
    bonus ? () => moment(id, "bonus", "Bonus !", "+35 points", suivant) : suivant), 450);
  else if (bonus) minuterie = setTimeout(() => moment(id, "bonus", "Bonus !", "+35 points", suivant), 450);
  else if (idCase === "brelan" && valeur && !faible) minuterie = setTimeout(() => moment(id, "brelan", "Brelaaaax", `${valeur} points`, suivant), 450);
  else if (idCase === "carre" && valeur) minuterie = setTimeout(() => carrelage(id, suivant), 450);
  else if (idCase === "petite" && valeur) minuterie = setTimeout(() => moment(id, "petite", "Petiiite suite", "30 points", suivant), 450);
  else if (idCase === "grande" && valeur) minuterie = setTimeout(() => moment(id, "grande", "Grande suiiite", "40 points", suivant), 450);
  else if (decu) minuterie = setTimeout(() => deception(id, c, valeur, suivant), 450);
  else minuterie = setTimeout(suivant, reussite ? 1600 : 900);
}

function annuler() {
  clearTimeout(minuterie);
  const h = partie.historique.pop();
  if (!h) return;
  poserCase(partie, h.joueur, h.case, h.avant);
  enDirect("yams_direct_case", { p_joueur: h.joueur, p_case: h.case, p_valeur: h.avant });
  vue = null;
  ecrire("yams.partie", partie);
  afficher("partie");
}

function sauver() {
  if (partie && finie() && !partie.demo && !partie.enregistree) {
    const scores = partie.joueurs.map((id) => ({ joueur: id, points: total(partie.scores[id]) }));
    // La feuille complète et l'ordre des cases restent avec la partie : toutes les statistiques viennent de là (stats.js).
    partie.jeu = creerJeu(scores.map((s) => ({ ...s, feuille: partie.scores[s.joueur],
      ordre: partie.ordre?.[s.joueur] ?? [] })), partie.direct, !partie.invite);
    const nouveaux = scores.map((s) => ({ ...s, id: `${partie.jeu}-${s.joueur}`, date: new Date().toISOString() }));
    parties = [...parties.filter((e) => !nouveaux.some((n) => n.id === e.id)), ...nouveaux];
    for (const s of nouveaux) envoyer("yams_ajouter_score", { p_id: s.id, p_joueur: s.joueur, p_points: s.points, p_date: s.date, p_manuel: false });
    envoyer("annoncer", { ids: nouveaux.map((s) => s.id) });
    partie.enregistree = true;
    ecrire("yams.parties", parties);
    ecrire("yams.partie", partie);
  }
}
function terminerPartie() {
  sauver();
  afficher("fin");
}

/* ---------- le grand moment ---------- */
let finMoment = null;
function ouvrirScene(html, duree, ensuite) {
  scene.innerHTML = html;
  scene.showModal();
  const t = setTimeout(() => finMoment?.(), duree);
  finMoment = () => { clearTimeout(t); finMoment = null; if (scene.open) scene.close(); scene.innerHTML = ""; ensuite(); };
}
// Le mot arrive lettre par lettre ; chaque lettre a ensuite sa propre danse (style.css).
const lettres = (mot) => `<h2 class="cri" aria-label="${mot}">${[...mot].map((l, i) =>
  `<span aria-hidden="true" style="--i:${i}">${l === " " ? "&nbsp;" : l}</span>`).join("")}</h2>`;
const DUREES = { yams: 3200, bonus: 4600, brelan: 3000, petite: 3200, grande: 3600, couronne: 3900 };
// Deux films par joueur (« C'est moi ?! » et le fou furieux), partagés entre les grands moments.
const FILMS = { yams: "yams", bonus: "bonus", brelan: "bonus", petite: "yams", grande: "bonus", couronne: "couronne" };
const SUITES = { petite: [1, 2, 3, 4], grande: [2, 3, 4, 5, 6] };
function moment(id, genre, titre, detail, ensuite) {
  const papiers = Array.from({ length: genre === "yams" ? 90 : 44 }, (_, i) => {
    const a = Math.random() * Math.PI * 2, d = 160 + Math.random() * 320;
    return `<i class="c${i % 4}" style="--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;--r:${Math.random() * 900 - 450}deg;--t:${Math.random() * (genre === "yams" ? 1.8 : .25)}s"></i>`;
  }).join("");
  const film = `${id}-${FILMS[genre]}`;
  const vedette = planches[film] && !calme.matches
    ? `<span class="photo vedette sprite" data-film="${film}" ${genre === "couronne" ? `data-nombre="35" data-fige="1"` : ""} data-debut="${performance.now()}" style="background-image:url(${planches[film].src});--col:${COLONNES}"></span>`
    // Pas encore de film couronné : la couronne peinte se pose sur la tête.
    : photo(id, "vedette", "joie") + (genre === "couronne" ? objet("couronne-roi", "coiffe") : "");
  scene.className = genre;
  ouvrirScene(`<div class="soleil"></div>
    <div class="papiers">${papiers}</div>
    ${vedette}
    ${genre === "bonus" ? `<img class="colonna" src="img/colonna.webp" alt="">` : ""}
    <div class="annonce">${SUITES[genre] ? `<div class="suite-des">${SUITES[genre].map((n, i) => `<span style="--i:${i}">${de(n)}</span>`).join("")}</div>` : ""}
    ${genre === "yams" || genre === "bonus" ? `<h2>${titre}</h2>` : lettres(titre)}${genre === "bonus" ? lettres("Yvan COLOOOONA") : ""}<p>${detail}</p></div>`, DUREES[genre], ensuite);
}
function deception(id, c, valeur, ensuite) {
  const gouttes = Array.from({ length: 14 }, (_, i) =>
    `<i style="left:${(i * 37 + 5) % 97}%;--t:${(i * .23) % 1.3}s"></i>`).join("");
  // Film de 28 images à 12 images/s : la scène s'arrête juste avant qu'il ne reboucle.
  const film = `${id}-pleurs`;
  const vedette = planches[film] && !calme.matches
    ? `<span class="photo vedette sprite" data-film="${film}" data-nombre="28" data-debut="${performance.now()}" style="background-image:url(${planches[film].src});--col:${COLONNES}"></span>`
    : photo(id, "vedette", "triste");
  scene.className = "deception";
  ouvrirScene(`<div class="gouttes">${gouttes}</div>
    ${vedette}
    <div class="annonce">${valeur && c.id === "1" ? lettres("Ouin Ouin") : `<h2>${valeur ? "Bof…" : "Oh non…"}</h2>`}
    <p>${valeur} point${valeur > 1 ? "s" : ""}</p></div>`, vedette.includes("data-film") ? 2320 : 2400, ensuite);
}
scene.addEventListener("click", () => finMoment?.());
scene.addEventListener("cancel", (e) => { e.preventDefault(); finMoment?.(); });

/* ---------- un joueur arrive en route ---------- */
function ouvrirArrivee() {
  feuille.className = "haut";
  feuille.innerHTML = `<div class="tiroir">
    <header><h2>Qui arrive ?</h2><button class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>
    <p>Il joue d'affilée les tours à rattraper.</p>
    <div class="qui">${JOUEURS.filter((j) => !partie.joueurs.includes(j.id)).map((j) => `
      <button class="${theme(j.id)}" data-arrivant="${j.id}">${photo(j.id, "tete")}${j.nom}</button>`).join("")}</div>
    <button class="bouton secondaire" data-nouveau="arrivee">Nouveau joueur</button>
  </div>`;
  feuille.showModal();
}
function accueillir(id) {
  feuille.close();
  clearTimeout(minuterie);
  partie.joueurs = [...partie.joueurs, id];
  partie.scores[id] = {};
  ecrire("yams.partie", partie);
  enDirect("yams_direct_joueur", { p_joueur: id });
  vue = null;
  afficher("partie");
}

/* ---------- ajout d'un score à la main ---------- */
const MAXIMUM = 385;
let ajoutQui = null;
const manuels = () => parties.map((e, i) => ({ ...e, i })).filter((e) => e.manuel).reverse();
function dessinerAjout(points = "", message = "") {
  feuille.className = "haut";
  feuille.innerHTML = `<form class="tiroir" novalidate>
    <header><h2>Ajouter un score</h2><button type="button" class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>
    <div class="qui" role="group" aria-label="Joueur">${JOUEURS.map((j) => `
      <button type="button" class="${theme(j.id)}" data-qui="${j.id}" aria-pressed="${j.id === ajoutQui}">${photo(j.id, "tete")}${j.nom}</button>`).join("")}</div>
    <label class="champ">Points de la partie<input name="points" type="number" inputmode="numeric" min="5" max="${MAXIMUM}" value="${points}" placeholder="ex. 287"></label>
    <p class="message" role="status">${message}</p>
    <button class="bouton">Ajouter au classement</button>
    ${manuels().length ? `<h3>Ajoutés à la main</h3><ul class="ajouts">${manuels().map((e) => `
      <li><span>${joueur(e.joueur).nom} · <strong>${e.points}</strong></span>
      <button type="button" class="lien" data-retirer="${e.i}" aria-label="Retirer le score ${e.points} de ${joueur(e.joueur).nom}">Retirer</button></li>`).join("")}</ul>` : ""}
  </form>`;
}
function ouvrirAjout() {
  ajoutQui = null;
  dessinerAjout();
  feuille.showModal();
}
feuille.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.dataset.form === "code") return rejoindre(e.target);
  if (e.target.dataset.form === "commentaire") return commenter(e.target);
  if (e.target.dataset.form === "joueur") return creerJoueur(e.target);
  const saisi = e.target.points.value, points = Number(saisi);
  const message = $(".message", e.target);
  if (!ajoutQui) { message.textContent = "Choisis d'abord un joueur."; return; }
  if (!Number.isInteger(points) || points < 5 || points > MAXIMUM) { message.textContent = `Entre un score de 5 à ${MAXIMUM}.`; return; }
  const s = { id: identifiant(), joueur: ajoutQui, points, date: new Date().toISOString(), manuel: true };
  parties.push(s);
  ecrire("yams.parties", parties);
  envoyer("yams_ajouter_score", { p_id: s.id, p_joueur: s.joueur, p_points: points, p_date: s.date, p_manuel: true });
  envoyer("annoncer", { ids: [s.id] });
  const nom = joueur(ajoutQui).nom;
  ajoutQui = null;
  afficher();
  dessinerAjout("", `C'est ajouté : ${nom}, ${points} points.`);
});

/* ---------- gestes ---------- */
document.addEventListener("click", (e) => {
  const touchee = e.target.closest("[data-reagir]");
  if (touchee) reagir(touchee.dataset.reagir);
  const b = e.target.closest("button");
  if (!b || b.disabled || gesteSocial(b)) return;
  const d = b.dataset;
  if (d.aller) {
    clearTimeout(minuterie);
    vue = null;
    sauver();
    if (d.aller === "joueurs") { choix = []; for (const k in choisiA) delete choisiA[k]; }
    afficher(d.aller);
  } else if (d.choisir) {
    choix = choix.includes(d.choisir) ? choix.filter((x) => x !== d.choisir) : [...choix, d.choisir];
    const pris = choix.includes(d.choisir);
    if (pris) choisiA[d.choisir] = { t: performance.now(), reaction: tirerReaction(d.choisir) }; else delete choisiA[d.choisir];
    if (pris) chargerReactions(d.choisir);
    afficher();
    const carte = $(`[data-choisir="${d.choisir}"]`, app);
    if (pris) carte.classList.add("elu");
    carte.focus({ preventScroll: true });
  } else if ("melanger" in d) {
    for (let i = choix.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choix[i], choix[j]] = [choix[j], choix[i]];
    }
    afficher();
    $("[data-melanger]", app).focus({ preventScroll: true });
  } else if ("lancer" in d) nouvelle(choix);
  else if (d.voir) { clearTimeout(minuterie); vue = d.voir === aQui() ? null : d.voir; afficher(); }
  else if (d.case) { if (!b.classList.contains("pose") && !b.classList.contains("rate")) ouvrirSaisie(d.case); }
  else if ("annuler" in d) annuler();
  else if ("arreter" in d) demanderArret();
  else if ("arreterOui" in d) arreter();
  else if (d.valeur !== undefined) enregistrer(Number(d.valeur));
  else if ("fermer" in d) feuille.close();
  else if ("arrive" in d) ouvrirArrivee();
  else if (d.arrivant) accueillir(d.arrivant);
  else if ("nouveau" in d) ouvrirJoueur(d.nouveau);
  else if (d.suivre) suivrePartie(directs.find((x) => x.id === d.suivre));
  else if ("ajouter" in d) ouvrirAjout();
  else if (d.fiche) { ficheDe = d.fiche; chargerReactions(ficheDe); afficher("fiche"); }
  else if ("changerMoi" in d) { candidatMoi = leMoi(); afficher("qui"); }
  else if (d.cestMoi) {
    candidatMoi = d.cestMoi;
    reagir(candidatMoi);
    afficher();
    $(`[data-cest-moi="${candidatMoi}"]`, app).focus({ preventScroll: true });
  }
  else if ("confirmerMoi" in d) confirmerMoi();
  else if (d.qui) {
    ajoutQui = d.qui;
    for (const x of feuille.querySelectorAll("[data-qui]")) x.setAttribute("aria-pressed", x.dataset.qui === ajoutQui);
  } else if (d.retirer !== undefined) {
    const saisi = $("input", feuille).value;
    const [e1] = parties.splice(Number(d.retirer), 1);
    ecrire("yams.parties", parties);
    if (e1.id) envoyer("yams_retirer_score", { p_id: e1.id });
    afficher();
    dessinerAjout(saisi, `Retiré : ${joueur(e1.joueur).nom}, ${e1.points} points.`);
  }
  else if ("code" in d) ouvrirCode();
  else if ("reglages" in d) ouvrirReglages();
  else if ("maj" in d) mettreAJour(b);
  else if ("sobre" in d) { ecrire("yams.sobre", !sobre()); location.reload(); }
  else if (d.peindre) {
    ecrire("yams.couleur", d.peindre);
    peindre();
    for (const x of feuille.querySelectorAll("[data-peindre]")) x.setAttribute("aria-pressed", x === b);
  }
  else if ("notifs" in d) activerNotifications(b);
  else if (d.pref || d.echos) {
    ecrire("yams.prefs", { ...prefsNotifs(), ...(d.pref ? { parties: d.pref } : { echanges: d.echos === "true" }) });
    for (const x of b.parentElement.children) x.setAttribute("aria-pressed", x === b);
    abonner().catch(() => { $(".message", feuille).textContent = "Ça n'a pas marché, réessaie."; });
  }
  else if ("installer" in d) installer();
  else if ("guide" in d) proposer(true);
  else if (d.scores) { ongletScores = d.scores; afficher(); entrer(); $(`[data-scores="${d.scores}"]`, app).focus({ preventScroll: true }); }
  else if ("revanche" in d) nouvelle(partie.joueurs);
  else if ("terminer" in d) {
    partie = partie.reelle ?? null;
    ecrire("yams.partie", partie);
    afficher("accueil");
  }
});
app.addEventListener("submit", (e) => { e.preventDefault(); ajouterLieu(e.target); });
feuille.addEventListener("click", (e) => { if (e.target === feuille) feuille.close(); });

peindre();
sauver();
if (partie && finie()) partie = null;
if (leMoi()) afficher("accueil"); else afficher("qui");
entrer();
if (!sobre()) requestAnimationFrame(animerTetes);
document.documentElement.classList.toggle("sobre", sobre());
synchroniser();

/* ---------- ouverture ---------- */
const ouverture = $("#ouverture");
ouverture.innerHTML = logo();
let passee = false;
const passer = () => {
  if (passee) return;
  passee = true;
  ouverture.classList.add("partie-finie");
  setTimeout(() => { ouverture.remove(); proposer(); }, 400);
};
verifierVersion();
const attente = setTimeout(passer, calme.matches ? 800 : 2200);
ouverture.addEventListener("click", () => { clearTimeout(attente); passer(); });
