// Le fil des parties, les lieux, la photo de fin de partie et le podium des pires scores.
// Chargé avant app.js : rien ne s'exécute ici avant que l'appli appelle ces fonctions.

// Les noms et adresses sont tapés à la main : jamais injectés tels quels dans la page.
const propre = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const lesLieux = () => [...LIEUX, ...lire("yams.lieux", [])];
const lesJeux = () => lire("yams.jeux", []);
// Une adresse ou un lien collé : les deux ouvrent Google Maps.
const carteDe = (adresse) => /^https?:\/\//i.test(adresse)
  ? adresse : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(adresse)}`;
const quand = (iso) => new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
const dansLOrdre = (scores) => rangs([...scores].sort((a, b) => b.points - a.points));

function creerJeu(scores) {
  const jeu = { id: `${Date.now()}`, date: new Date().toISOString(), scores, lieu: null, photo: null, poste: false };
  ecrire("yams.jeux", [...lesJeux(), jeu]);
  envoyer("yams_sauver_jeu", { p_id: jeu.id, p_date: jeu.date, p_scores: scores });
  return jeu.id;
}

/* ---------- poster la partie ---------- */
let brouillon = null; // { jeu, lieu, photo, edition, jour, lieuModifie }
const EMOJIS = ["🏡", "🏖️", "⛰️", "🌳", "🍷", "🍕", "⛺", "⛵"];

function preparerPost(idJeu) {
  const dernier = lesJeux().filter((j) => j.poste).at(-1);
  brouillon = { jeu: idJeu, lieu: dernier?.lieu ?? LIEUX[0].id, photo: null };
}

// Le jour au format du champ date, à l'heure du téléphone.
const jourDe = (iso) => new Date(iso).toLocaleDateString("sv-SE");
function preparerModification(idJeu) {
  const jeu = lesJeux().find((j) => j.id === idJeu);
  brouillon = { jeu: idJeu, lieu: jeu.lieu, photo: jeu.photo, edition: true, jour: jourDe(jeu.date) };
}
// Les lieux fournis avec l'appli (LIEUX) ne se modifient pas : seulement ceux ajoutés par la famille.
const lieuAjoute = (id) => lire("yams.lieux", []).find((l) => l.id === id);
function choisirLieu(id) {
  brouillon.lieu = id;
  brouillon.lieuModifie = null;
  for (const p of app.querySelectorAll("[data-lieu]")) p.setAttribute("aria-pressed", p.dataset.lieu === id);
  const b = $("[data-modifier-lieu]", app);
  if (b) b.hidden = !lieuAjoute(id);
  const f = $(".nouveau-lieu", app);
  f.hidden = true;
  $(".ajout", app).setAttribute("aria-expanded", "false");
}
function ouvrirLieu(lieu) {
  const f = $(".nouveau-lieu", app);
  brouillon.lieuModifie = lieu?.id ?? null;
  f.reset();
  if (lieu) for (const n of ["nom", "adresse", "emoji"]) f.elements[n].value = lieu[n];
  $(".bouton", f).textContent = lieu ? "Enregistrer les changements" : "Enregistrer ce lieu";
  f.hidden = false;
  f.elements.nom.focus();
}

const puceLieu = (l) => `<button type="button" class="puce" data-lieu="${propre(l.id)}" aria-pressed="${l.id === brouillon.lieu}">
  <span aria-hidden="true">${propre(l.emoji)}</span>${propre(l.nom)}</button>`;

function poster() {
  const jeu = lesJeux().find((j) => j.id === brouillon.jeu);
  const premier = dansLOrdre(jeu.scores)[0];
  const image = brouillon.photo ? `<img src="${propre(brouillon.photo)}" alt="Photo choisie">`
    : brouillon.edition && jeu.aPhoto ? `<img data-photo-de="${propre(jeu.id)}" alt="Photo actuelle">`
    : `${I.appareil}<b>Ajouter une photo</b><small>La tablée, la feuille, le vainqueur…</small>`;
  return `<main class="ecran poster">
    <header class="barre">
      <button class="rond" data-aller="fil" aria-label="Retour au fil">${I.retour}</button>
      <h1>${brouillon.edition ? "Modifier la partie" : "Poster la partie"}</h1>
    </header>
    <p class="aide">${joueur(premier.joueur).nom} gagne avec ${premier.points} points.</p>
    <section class="formulaire">
      <label class="carte cliche">
        ${image}
        <input type="file" accept="image/*" data-photo aria-label="Choisir une photo">
      </label>
      ${brouillon.edition ? `<label class="champ">Date<input type="date" name="jour" value="${brouillon.jour}" data-jour></label>` : ""}
      <h3>Où avez-vous joué ?</h3>
      <div class="puces" role="group" aria-label="Lieu de la partie">${lesLieux().map(puceLieu).join("")}
        <button type="button" class="puce ajout" data-nouveau-lieu aria-expanded="false">+ Nouveau lieu</button></div>
      <button type="button" class="lien" data-modifier-lieu ${lieuAjoute(brouillon.lieu) ? "" : "hidden"}>${I.crayon}Modifier ce lieu</button>
      <form class="carte nouveau-lieu" novalidate hidden>
        <label class="champ">Nom du lieu<input name="nom" maxlength="30" autocomplete="off" placeholder="ex. Chez Mum"></label>
        <label class="champ">Adresse (ou lien Google Maps)<input name="adresse" autocomplete="off" placeholder="ex. Hierray, 72430 Tassé"></label>
        <label class="champ">Émoji<input name="emoji" maxlength="8" autocomplete="off" value="${EMOJIS[0]}"></label>
        <div class="emojis">${EMOJIS.map((e) => `<button type="button" data-emoji="${e}" aria-label="Choisir ${e}">${e}</button>`).join("")}</div>
        <button class="bouton secondaire">Enregistrer ce lieu</button>
      </form>
      <p class="message" role="status"></p>
    </section>
    <footer class="actions">${lancer(brouillon.edition ? "Enregistrer" : "Publier", "data-publier")}</footer>
  </main>`;
}

// Réduite avant d'être gardée : une photo de téléphone est bien trop lourde.
async function reduire(fichier, max = 1080) {
  const url = URL.createObjectURL(fichier);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
    const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const toile = Object.assign(document.createElement("canvas"), { width: Math.round(im.naturalWidth * k), height: Math.round(im.naturalHeight * k) });
    toile.getContext("2d").drawImage(im, 0, 0, toile.width, toile.height);
    return toile.toDataURL("image/jpeg", 0.78);
  } finally { URL.revokeObjectURL(url); }
}

document.addEventListener("change", async (e) => {
  if (e.target.matches("[data-jour]")) { brouillon.jour = e.target.value; return; }
  if (!e.target.matches("[data-photo]") || !e.target.files[0]) return;
  const zone = e.target.closest(".cliche"), champ = e.target;
  try {
    brouillon.photo = await reduire(champ.files[0]);
    zone.innerHTML = `<img src="${brouillon.photo}" alt="Photo choisie">`;
    zone.append(champ);
  } catch { $(".poster .message").textContent = "Cette photo ne s'ouvre pas, essaie une autre."; }
});

function ajouterLieu(form) {
  const [nom, adresse, emoji] = ["nom", "adresse", "emoji"].map((n) => form.elements[n].value.trim());
  if (!nom || !adresse) { $(".poster .message").textContent = "Il faut un nom et une adresse."; return; }
  const modifie = brouillon.lieuModifie;
  const lieu = { id: modifie ?? `l${Date.now()}`, nom, adresse, emoji: emoji || EMOJIS[0] };
  const liste = lire("yams.lieux", []);
  ecrire("yams.lieux", modifie ? liste.map((l) => l.id === modifie ? lieu : l) : [...liste, lieu]);
  envoyer(modifie ? "yams_modifier_lieu" : "yams_ajouter_lieu", { p_id: lieu.id, p_nom: nom, p_emoji: lieu.emoji, p_adresse: adresse });
  brouillon.lieu = lieu.id;
  const ancienne = modifie && $(`[data-lieu="${modifie}"]`, app);
  if (ancienne) ancienne.outerHTML = puceLieu(lieu);
  else $(".ajout", app).insertAdjacentHTML("beforebegin", puceLieu(lieu));
  form.reset();
  choisirLieu(lieu.id);
  $(".poster .message").textContent = `${nom} est enregistré.`;
}

function publier() {
  const ancien = lesJeux().find((j) => j.id === brouillon.jeu);
  // Date inchangée ou vidée : on garde l'heure d'origine.
  const date = !brouillon.jour || brouillon.jour === jourDe(ancien.date) ? ancien.date : new Date(`${brouillon.jour}T12:00`).toISOString();
  const jeux = lesJeux().map((j) => j.id === brouillon.jeu
    ? { ...j, date, lieu: brouillon.lieu, photo: brouillon.photo, aPhoto: j.aPhoto || !!brouillon.photo, poste: true } : j);
  try { localStorage.setItem("yams.jeux", JSON.stringify(jeux)); }
  catch { $(".poster .message").textContent = "Plus de place sur ce téléphone : publie sans photo."; return; }
  // En modification, une photo absente veut dire « garder celle d'avant ».
  if (brouillon.edition) envoyer("yams_modifier_jeu", { p_id: brouillon.jeu, p_date: date, p_lieu: brouillon.lieu, p_photo: brouillon.photo });
  else envoyer("yams_poster", { p_id: brouillon.jeu, p_lieu: brouillon.lieu, p_photo: brouillon.photo });
  if (brouillon.photo) photosLues.set(brouillon.jeu, Promise.resolve(brouillon.photo));
  brouillon = null;
  afficher("fil");
}

// Renvoie true si le bouton touché était à nous.
function gesteSocial(b) {
  const d = b.dataset;
  if (d.poster) { preparerPost(d.poster); afficher("poster"); }
  else if (d.modifier) { preparerModification(d.modifier); afficher("poster"); }
  else if (d.lieu) choisirLieu(d.lieu);
  else if ("modifierLieu" in d) ouvrirLieu(lieuAjoute(brouillon.lieu));
  else if ("nouveauLieu" in d) {
    const f = $(".nouveau-lieu", app);
    if (f.hidden || brouillon.lieuModifie) { ouvrirLieu(null); b.setAttribute("aria-expanded", "true"); }
    else { f.hidden = true; b.setAttribute("aria-expanded", "false"); }
  } else if (d.emoji) $(".nouveau-lieu", app).elements.emoji.value = d.emoji;
  else if ("publier" in d) publier();
  else if (d.pires) { ongletPires = d.pires; afficher(); entrer(); $(`[data-pires="${d.pires}"]`, app).focus({ preventScroll: true }); }
  else return false;
  return true;
}

/* ---------- le fil ---------- */
function fil() {
  const jeux = lesJeux().reverse();
  const lieux = lesLieux();
  const attente = jeux.find((j) => !j.poste);
  const carte = (j) => {
    const lieu = lieux.find((l) => l.id === j.lieu);
    const c = dansLOrdre(j.scores);
    return `<article class="carte post">
      <header><span class="ou" aria-hidden="true">${propre(lieu?.emoji ?? "🎲")}</span>
        <div><h2>${lieu ? propre(lieu.nom) : "Quelque part"}</h2><p>${quand(j.date)}</p></div>
        ${lieu ? `<a class="rond" href="${propre(carteDe(lieu.adresse))}" target="_blank" rel="noopener" aria-label="Voir ${propre(lieu.nom)} sur Google Maps">${I.epingle}</a>` : ""}
        <button class="rond" data-modifier="${propre(j.id)}" aria-label="Modifier la partie du ${quand(j.date)}">${I.crayon}</button></header>
      ${j.photo ? `<img class="vue" src="${propre(j.photo)}" alt="Photo de la partie">` : j.aPhoto ? `<img class="vue" data-photo-de="${propre(j.id)}" alt="Photo de la partie">` : ""}
      <ol>${c.map((e) => `<li class="${e.rang === 1 ? "premier" : ""}"><span class="rang">${e.rang}</span>${photo(e.joueur, "tete", e.rang === 1 ? "joie" : "sourire")}<span class="nom">${joueur(e.joueur).nom}</span><strong>${e.points}</strong></li>`).join("")}</ol>
    </article>`;
  };
  const postes = jeux.filter((j) => j.poste);
  return `<main class="ecran fil">
    <header class="resultat"><div class="bandeau"><small>Les parties</small><h1>Le fil</h1></div></header>
    <section class="apres">
      ${attente ? `<button class="bouton" data-poster="${attente.id}">Poster la partie du ${quand(attente.date)}</button>` : ""}
      ${postes.length ? postes.map(carte).join("") : `<p class="vide">Aucune partie postée pour l'instant. À la fin d'une partie, touche « Poster la partie ».</p>`}
    </section>
    ${onglets("fil")}
  </main>`;
}

/* ---------- le podium des pires ---------- */
let ongletPires = "parties";
// Seulement les parties jouées ou ajoutées ici : l'historique ne contient que des records.
const pires = () => {
  const tri = [...parties].sort((a, b) => a.points - b.points);
  const vus = new Set();
  const liste = ongletPires === "joueurs" ? tri.filter((e) => !vus.has(e.joueur) && vus.add(e.joueur)) : tri.slice(0, 20);
  return liste.map((e) => ({ ...e, rang: 1 + liste.filter((x) => x.points < e.points).length }));
};

function ecranPires() {
  const liste = pires();
  const gouttes = Array.from({ length: 12 }, (_, i) => `<i style="left:${(i * 41 + 7) % 97}%;--t:${(i * .31) % 2.4}s"></i>`).join("");
  return `<main class="ecran palmares pires">
    <div class="gouttes" aria-hidden="true">${gouttes}</div>
    <header class="resultat">
      <div class="bandeau"><small>La honte</small><h1>Les pires scores</h1></div>
      <div class="bascule" role="group" aria-label="Type de classement">
        <button data-pires="parties" aria-pressed="${ongletPires === "parties"}">Pires parties</button>
        <button data-pires="joueurs" aria-pressed="${ongletPires === "joueurs"}">Le pire de chacun</button>
      </div>
      ${liste.length ? marches(liste, "triste") : ""}
    </header>
    <section class="apres">${liste.length ? suite(liste.slice(3), "triste")
      : `<p class="vide">Personne n'a encore eu la honte. Ça viendra à la prochaine partie.</p>`}</section>
    ${onglets("pires")}
  </main>`;
}
