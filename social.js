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
const heure = (iso) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h");
const dansLOrdre = (scores) => rangs([...scores].sort((a, b) => b.points - a.points));

// mien : le téléphone qui a lancé la partie, seul à pouvoir la modifier.
function creerJeu(scores, id = `${Date.now()}`, mien = true) {
  const jeu = { id, date: new Date().toISOString(), scores, lieu: null, photo: null, poste: false };
  ecrire("yams.jeux", [...lesJeux().filter((j) => j.id !== id), jeu]);
  if (mien) ecrire("yams.miens", [...lire("yams.miens", []), jeu.id]);
  envoyer("yams_sauver_jeu", { p_id: jeu.id, p_date: jeu.date, p_scores: scores });
  return jeu.id;
}

// Seul le téléphone qui a tenu la partie peut la modifier. Avant le 20/12/2026, ce n'était pas noté : ouvert à tous.
const AUTEUR_NOTE_DEPUIS = 1797786863829;
const peutModifier = (j) => Number(j.id) < AUTEUR_NOTE_DEPUIS || lire("yams.miens", []).includes(j.id);
function ouvrirMenu(idJeu) {
  const jeu = lesJeux().find((j) => j.id === idJeu);
  feuille.className = "";
  feuille.innerHTML = `<div class="tiroir menu">
    <button data-modifier="${propre(idJeu)}">${I.crayon}Modifier la partie</button>
    ${jeu.photo || jeu.aPhoto ? `<button data-recadrer="${propre(idJeu)}">${I.cadrage}Recadrer la photo</button>` : ""}
    <button class="annule" data-fermer>Annuler</button>
  </div>`;
  feuille.showModal();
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
      <button type="button" class="lien" data-recadrer="${propre(jeu.id)}" ${brouillon.photo || (brouillon.edition && jeu.aPhoto) ? "" : "hidden"}>${I.cadrage}Recadrer la photo</button>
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
      ${brouillon.edition ? `<button type="button" class="lien supprimer" data-supprimer="${propre(jeu.id)}">${I.poubelle}Supprimer l'activité</button>` : ""}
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
    brouillon.photo = brouillon.entiere = await reduire(champ.files[0]);
    montrerPhoto(zone, champ);
    champ.value = "";
    await recadrer();
  } catch { $(".poster .message").textContent = "Cette photo ne s'ouvre pas, essaie une autre."; }
});

function montrerPhoto(zone = $(".cliche", app), champ = $("[data-photo]", app)) {
  zone.innerHTML = `<img src="${brouillon.photo}" alt="Photo choisie">`;
  zone.append(champ);
  $("[data-recadrer]", app).hidden = false;
}

/* ---------- recadrer ---------- */
const FORMATS = [["entiere", "Entière", 0], ["paysage", "Paysage", 4 / 3], ["carre", "Carré", 1]];
let cadre = null; // { image, format, zoom, x, y } : x et y placent le cadre, de 0 à 1
async function recadrer() {
  const message = $(".poster .message");
  // Photo déjà publiée : on la relit, sauf si l'originale est encore là.
  let source = brouillon.entiere ?? brouillon.photo;
  if (!source) {
    message.textContent = "Chargement de la photo…";
    source = await (photosLues.get(brouillon.jeu) ?? rpc("yams_photo", { p_code: leCode(), p_id: brouillon.jeu })).catch(() => null);
  }
  if (!source?.startsWith("data:image/")) { message.textContent = "La photo n'est pas disponible sans réseau."; return; }
  message.textContent = "";
  const image = new Image();
  image.src = brouillon.entiere = source;
  await image.decode();
  cadre = { image, format: "entiere", zoom: 1, x: .5, y: .5 };
  feuille.className = "";
  feuille.innerHTML = `<div class="tiroir recadrage">
    <header><h2>Recadrer</h2><button class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>
    <p>Glisse la photo pour la placer.</p>
    <canvas aria-label="Aperçu de la photo recadrée"></canvas>
    <div class="bascule" role="group" aria-label="Format">${FORMATS.map(([id, nom]) => `<button data-format="${id}" aria-pressed="${id === "entiere"}">${nom}</button>`).join("")}</div>
    <label class="champ">Zoom<input type="range" data-zoom min="1" max="3" step="0.01" value="1"></label>
    <button class="bouton" data-garder>Garder ce cadrage</button>
  </div>`;
  if (!feuille.open) feuille.showModal();
  dessinerCadre();
}
// La portion de la photo gardée par le cadrage courant.
function portion() {
  const { image: { naturalWidth: l, naturalHeight: h }, format, zoom, x, y } = cadre;
  const r = FORMATS.find((f) => f[0] === format)[2] || l / h;
  const pl = Math.min(l, h * r) / zoom, ph = pl / r;
  return { sx: (l - pl) * x, sy: (h - ph) * y, pl, ph };
}
function dessinerCadre() {
  const toile = $("canvas", feuille), { sx, sy, pl, ph } = portion();
  const k = Math.min(1, 1080 / Math.max(pl, ph));
  toile.width = Math.round(pl * k);
  toile.height = Math.round(ph * k);
  toile.getContext("2d").drawImage(cadre.image, sx, sy, pl, ph, 0, 0, toile.width, toile.height);
}
function garderCadrage() {
  dessinerCadre();
  brouillon.photo = $("canvas", feuille).toDataURL("image/jpeg", 0.8);
  cadre = null;
  feuille.close();
  montrerPhoto();
}
let prise = null;
document.getElementById("saisie").addEventListener("pointerdown", (e) => {
  if (!e.target.matches(".recadrage canvas")) return;
  prise = { x: e.clientX, y: e.clientY };
  e.target.setPointerCapture(e.pointerId);
});
document.getElementById("saisie").addEventListener("pointermove", (e) => {
  if (!prise || !cadre) return;
  const { naturalWidth: l, naturalHeight: h } = cadre.image, { pl, ph } = portion();
  const k = pl / e.target.clientWidth;
  const borne = (v) => Math.min(1, Math.max(0, v));
  if (l - pl > 1) cadre.x = borne(cadre.x - (e.clientX - prise.x) * k / (l - pl));
  if (h - ph > 1) cadre.y = borne(cadre.y - (e.clientY - prise.y) * k / (h - ph));
  prise = { x: e.clientX, y: e.clientY };
  dessinerCadre();
});
for (const fin of ["pointerup", "pointercancel"]) document.getElementById("saisie").addEventListener(fin, () => { prise = null; });
document.getElementById("saisie").addEventListener("input", (e) => {
  if (!e.target.matches("[data-zoom]") || !cadre) return;
  cadre.zoom = Number(e.target.value);
  dessinerCadre();
});

/* ---------- nouveau joueur ---------- */
const tuileNouveau = () => `<li><button class="candidat" data-nouveau=""><span class="cadre"><span class="photo plus">+</span></span><span class="nom">Nouveau</span></button></li>`;
// qui : "" (nouveau), "arrivee" (il rejoint la partie en cours) ou l'identifiant d'un joueur ajouté, à modifier.
function ouvrirJoueur(qui) {
  const j = joueur(qui);
  cadre = null;
  feuille.className = "haut";
  feuille.innerHTML = `<form class="tiroir recadrage" data-form="joueur" data-qui-est="${j ? j.id : qui}" novalidate>
    <header><h2>${j ? "Modifier" : "Nouveau joueur"}</h2><button type="button" class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>
    <label class="champ">Prénom<input name="nom" maxlength="14" autocomplete="off" value="${j ? j.nom : ""}"></label>
    <label class="bouton secondaire choisir">${I.appareil}${j ? "Changer la photo" : "Ajouter sa photo"}<input type="file" accept="image/*" data-portrait></label>
    <div class="portrait" hidden><canvas aria-label="Aperçu de la tête : glisse pour la placer"></canvas>
      <label class="champ">Zoom<input type="range" data-zoom min="1" max="4" step="0.01" value="1"></label></div>
    <p class="message" role="status"></p>
    <button class="bouton">${j ? "Enregistrer" : "Ajouter"}</button>
  </form>`;
  if (!feuille.open) feuille.showModal();
}
document.addEventListener("change", async (e) => {
  if (!e.target.matches("[data-portrait]") || !e.target.files[0]) return;
  try {
    const image = new Image();
    image.src = await reduire(e.target.files[0]);
    await image.decode();
    cadre = { image, format: "carre", zoom: 1, x: .5, y: .5 };
    $(".portrait", feuille).hidden = false;
    $("[data-zoom]", feuille).value = 1;
    dessinerCadre();
  } catch { $(".message", feuille).textContent = "Cette photo ne s'ouvre pas, essaie une autre."; }
});
function creerJoueur(form) {
  const qui = form.dataset.quiEst, ancien = joueur(qui), message = $(".message", form);
  const nom = form.elements.nom.value.replace(/[<>&"]/g, "").trim();
  if (!nom) { message.textContent = "Il faut un prénom."; return; }
  if (JOUEURS.some((j) => j !== ancien && j.nom.toLowerCase() === nom.toLowerCase())) { message.textContent = "Ce prénom est déjà pris."; return; }
  if (!cadre && !ancien) { message.textContent = "Il faut une photo."; return; }
  let tete = ancien?.tete;
  if (cadre) {
    const toile = document.createElement("canvas");
    toile.width = toile.height = 400;
    toile.getContext("2d").drawImage($("canvas", form), 0, 0, 400, 400);
    tete = toile.toDataURL("image/jpeg", 0.85);
    cadre = null;
  }
  const id = ancien?.id ?? `x${Date.now().toString(36)}`;
  const fiche = { id, nom, photo: tete };
  try { localStorage.setItem("yams.joueurs", JSON.stringify([...lire("yams.joueurs", []).filter((x) => x.id !== id), fiche])); }
  catch { message.textContent = "Plus de place sur ce téléphone."; return; }
  ajouterAuCasting([fiche]);
  envoyer("yams_sauver_joueur", { p_id: id, p_nom: nom, p_photo: tete });
  feuille.close();
  if (qui === "arrivee") return accueillir(id);
  if (!ancien && ecran === "joueurs") choix.push(id);
  if (!ancien && ecran === "qui") candidatMoi = id;
  afficher();
}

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
  else {
    envoyer("yams_poster", { p_id: brouillon.jeu, p_lieu: brouillon.lieu, p_photo: brouillon.photo, p_auteur: leMoi() });
    envoyer("annoncer", { post: brouillon.jeu });
  }
  if (brouillon.photo) photosLues.set(brouillon.jeu, Promise.resolve(brouillon.photo));
  brouillon = null;
  afficher("fil");
}

/* ---------- supprimer une partie ---------- */
function confirmerSuppression(id) {
  const jeu = lesJeux().find((j) => j.id === id);
  feuille.className = "";
  feuille.innerHTML = `<div class="tiroir">
    <header><h2>Supprimer l'activité ?</h2></header>
    <p>La partie du ${quand(jeu.date)} disparaît du fil, avec sa photo, ses commentaires et ses scores au classement. C'est définitif.</p>
    <button class="bouton danger" data-supprimer-oui="${propre(id)}">Supprimer</button>
    <button class="bouton secondaire" data-fermer>Garder</button>
  </div>`;
  feuille.showModal();
}
function supprimer(id) {
  const garder = (cle, test) => ecrire(cle, lire(cle, []).filter(test));
  garder("yams.jeux", (j) => j.id !== id);
  garder("yams.miens", (x) => x !== id);
  garder("yams.likes", (l) => l.jeu !== id);
  garder("yams.commentaires", (c) => c.jeu !== id);
  parties = parties.filter((e) => !String(e.id).startsWith(`${id}-`));
  ecrire("yams.parties", parties);
  envoyer("yams_supprimer_jeu", { p_id: id });
  envoyer("yams_direct_fermer", { p_id: id });
  photosLues.delete(id);
  brouillon = detail = null;
  feuille.close();
  afficher("fil");
}

/* ---------- j'aime et commentaires ---------- */
// Ce qui vient des autres téléphones peut nommer un joueur inconnu : on l'ignore.
const likesDe = (id) => lire("yams.likes", []).filter((l) => l.jeu === id && joueur(l.joueur));
const commentairesDe = (id) => lire("yams.commentaires", []).filter((c) => c.jeu === id && joueur(c.joueur))
  .sort((a, b) => new Date(a.date) - new Date(b.date));
const jaime = (id) => likesDe(id).some((l) => l.joueur === leMoi());

// La ligne sous chaque partie : les têtes de ceux qui aiment, puis les deux boutons.
function social(id) {
  const l = likesDe(id), c = commentairesDe(id), dernier = c.at(-1);
  return `<div class="social">
    ${l.length ? `<button class="qui-aime" data-echanges="${propre(id)}">
      <span class="tetes">${l.slice(0, 3).map((x) => photo(x.joueur)).join("")}</span>
      ${l.length === 1 ? `${joueur(l[0].joueur).nom} aime` : `${l.length} aiment`}</button>` : ""}
    ${dernier ? `<button class="dernier" data-echanges="${propre(id)}"><b>${joueur(dernier.joueur).nom}</b> ${propre(dernier.texte)}${c.length > 1 ? `<small>Voir les ${c.length} commentaires</small>` : ""}</button>` : ""}
    <div class="boutons">
      <button data-like="${propre(id)}" aria-pressed="${jaime(id)}">${I.coeur}J'aime</button>
      <button data-echanges="${propre(id)}">${I.bulle}Commenter</button>
    </div>
  </div>`;
}
function aimer(id) {
  const oui = !jaime(id);
  const autres = lire("yams.likes", []).filter((l) => l.jeu !== id || l.joueur !== leMoi());
  ecrire("yams.likes", oui ? [...autres, { jeu: id, joueur: leMoi() }] : autres);
  envoyer("yams_aimer", { p_jeu: id, p_joueur: leMoi(), p_aime: oui });
  if (oui) envoyer("annoncer", { like: id, joueur: leMoi() });
  rafraichirSocial(id);
  $(`[data-social="${id}"] [data-like]`, app)?.focus({ preventScroll: true });
}
function listeEchanges(id) {
  const l = likesDe(id), c = commentairesDe(id);
  return `${l.length ? `<p class="aiment">${I.coeur}${listeNoms(l.map((x) => x.joueur))}</p>` : ""}
    ${c.length ? `<ol class="commentaires">${c.map((x) => `<li>${photo(x.joueur)}<div><b>${joueur(x.joueur).nom}</b><p>${propre(x.texte)}</p></div>
      ${x.joueur === leMoi() ? `<button class="rond" data-effacer="${propre(x.id)}" data-jeu="${propre(id)}" aria-label="Effacer mon commentaire">${I.poubelle}</button>` : ""}</li>`).join("")}</ol>`
      : `<p class="vide">Pas encore de commentaire. À toi l'honneur.</p>`}`;
}
function ouvrirEchanges(id) {
  feuille.className = "";
  feuille.innerHTML = `<form class="tiroir echanges" data-form="commentaire" data-jeu="${propre(id)}" novalidate>
    <header><h2>Commentaires</h2><button type="button" class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>
    <div class="liste-echanges">${listeEchanges(id)}</div>
    <div class="ecrire"><input name="texte" maxlength="300" autocomplete="off" enterkeyhint="send" aria-label="Ton commentaire" placeholder="Ton commentaire…"><button class="bouton">Envoyer</button></div>
  </form>`;
  feuille.showModal();
}
// Remet à jour la ligne de la partie et la feuille ouverte, sans redessiner tout l'écran (le défilement reste).
function rafraichirSocial(id) {
  for (const el of app.querySelectorAll("[data-social]")) if (!id || el.dataset.social === id) el.innerHTML = social(el.dataset.social);
  const form = $(".echanges", feuille);
  if (form && feuille.open) $(".liste-echanges", form).innerHTML = listeEchanges(form.dataset.jeu);
}
function commenter(form) {
  const texte = form.elements.texte.value.trim(), id = form.dataset.jeu;
  if (!texte) return;
  const c = { id: identifiant(), jeu: id, joueur: leMoi(), texte, date: new Date().toISOString() };
  ecrire("yams.commentaires", [...lire("yams.commentaires", []), c]);
  envoyer("yams_commenter", { p_id: c.id, p_jeu: id, p_joueur: c.joueur, p_texte: texte, p_date: c.date });
  envoyer("annoncer", { commentaire: c.id });
  form.reset();
  rafraichirSocial(id);
  $(".commentaires li:last-child", form).scrollIntoView({ block: "nearest" });
}
function effacerCommentaire(idCommentaire, idJeu) {
  ecrire("yams.commentaires", lire("yams.commentaires", []).filter((c) => c.id !== idCommentaire));
  envoyer("yams_effacer_commentaire", { p_id: idCommentaire });
  rafraichirSocial(idJeu);
}

// Renvoie true si le bouton touché était à nous.
function gesteSocial(b) {
  const d = b.dataset;
  if (d.poster) { preparerPost(d.poster); afficher("poster"); }
  else if (d.menu) ouvrirMenu(d.menu);
  else if (d.supprimer) confirmerSuppression(d.supprimer);
  else if (d.supprimerOui) supprimer(d.supprimerOui);
  else if (d.like) aimer(d.like);
  else if (d.echanges) ouvrirEchanges(d.echanges);
  else if (d.effacer) effacerCommentaire(d.effacer, d.jeu);
  else if (d.detail) ouvrirDetail(d.detail);
  else if ("fermerDetail" in d) fermerDetail();
  else if (d.modifier) { feuille.close(); preparerModification(d.modifier); afficher("poster"); }
  else if (d.recadrer) {
    if (ecran !== "poster") { feuille.close(); preparerModification(d.recadrer); afficher("poster"); }
    recadrer();
  }
  else if (d.format) {
    cadre.format = d.format;
    for (const x of feuille.querySelectorAll("[data-format]")) x.setAttribute("aria-pressed", x === b);
    dessinerCadre();
  }
  else if ("garder" in d) garderCadrage();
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
const boutonsJeu = (j, lieu) => `${lieu ? `<a class="rond" href="${propre(carteDe(lieu.adresse))}" target="_blank" rel="noopener" aria-label="Voir ${propre(lieu.nom)} sur Google Maps">${I.epingle}</a>` : ""}
  ${peutModifier(j) ? `<button class="points" data-menu="${propre(j.id)}" aria-label="Options de la partie du ${quand(j.date)}">${I.points}</button>` : ""}`;
const vueDe = (j) => j.photo ? `<img class="vue" src="${propre(j.photo)}" alt="Photo de la partie">`
  : j.aPhoto ? `<img class="vue" data-photo-de="${propre(j.id)}" alt="Photo de la partie">` : "";
function fil() {
  const jeux = lesJeux().reverse();
  const lieux = lesLieux();
  const attente = jeux.find((j) => !j.poste);
  // Une frise rangée par jour : toute la partie ouvre le détail, sauf les deux boutons.
  const etape = (j) => {
    const lieu = lieux.find((l) => l.id === j.lieu), c = dansLOrdre(j.scores);
    const gagnants = c.filter((e) => e.rang === 1), autres = c.filter((e) => e.rang !== 1);
    return `<article class="post ${theme(c[0].joueur)}">
      <time datetime="${propre(j.date)}">${heure(j.date)}</time>
      <div class="recit">
        <header><h3><button data-detail="${propre(j.id)}" aria-label="Détail de la partie du ${quand(j.date)} à ${heure(j.date)}, ${lieu ? propre(lieu.nom) : "lieu inconnu"}">${lieu ? `${propre(lieu.emoji)} ${propre(lieu.nom)}` : "Quelque part"}</button></h3>${boutonsJeu(j, lieu)}</header>
        ${vueDe(j)}
        <div class="gagne">${gagnants.map((g) => photo(g.joueur, "", "joie")).join("")}<p>${gagnants.length > 1 ? `Égalité, ${c[0].points}` : `${joueur(c[0].joueur).nom} gagne, ${c[0].points}`}</p></div>
        ${autres.length ? `<ol>${autres.map((e) => `<li>${joueur(e.joueur).nom} <strong>${e.points}</strong></li>`).join("")}</ol>` : ""}
        <div data-social="${propre(j.id)}">${social(j.id)}</div>
      </div>
    </article>`;
  };
  const postes = jeux.filter((j) => j.poste).sort((a, b) => new Date(b.date) - new Date(a.date));
  const frise = postes.map((j, i) => `${i && jourDe(postes[i - 1].date) === jourDe(j.date) ? "" : `<h2 class="date">${quand(j.date)}</h2>`}${etape(j)}`).join("");
  return `<main class="ecran fil">
    <header class="resultat">${tetiere("Le fil", "Les parties", "journal", "azur")}</header>
    <section class="apres">
      ${attente ? `<button class="bouton" data-poster="${attente.id}">Poster la partie du ${quand(attente.date)}</button>` : ""}
      ${postes.length ? frise : `<p class="vide">Aucune partie postée pour l'instant. À la fin d'une partie, touche « Poster la partie ».</p>`}
    </section>
    ${onglets("fil")}
  </main>`;
}

/* ---------- le détail d'une partie ---------- */
let detail = null; // { jeu, retour, y } : l'écran d'où l'on vient et où il en était
function ouvrirDetail(id) {
  detail = { jeu: id, retour: ecran, y: scrollY };
  afficher("detail");
}
function fermerDetail() {
  const { retour, y } = detail;
  afficher(retour);
  scrollTo(0, y);
}
function ecranDetail() {
  const j = lesJeux().find((x) => x.id === detail.jeu), lieu = lesLieux().find((l) => l.id === j.lieu);
  const c = dansLOrdre(j.scores), gagnants = c.filter((e) => e.rang === 1), bilanJeu = bilanDeFin(j.id);
  return `<main class="ecran detail">
    <header class="affiche ${theme(c[0].joueur)}">
      <div class="outils"><button class="rond" data-fermer-detail aria-label="Retour">${I.retour}</button>${boutonsJeu(j, lieu)}</div>
      <div class="titre"><h1>${gagnants.length > 1 ? `Égalité entre ${listeNoms(gagnants.map((g) => g.joueur))}` : `${joueur(c[0].joueur).nom} gagne !`}</h1>
        <p>${lieu ? `${propre(lieu.emoji)} ${propre(lieu.nom)}, ` : ""}${quand(j.date)}</p></div>
      <div class="plateau" data-reagir="${c[0].joueur}">${tete(c[0].joueur, "", "joie")}</div>
    </header>
    <section class="bande blanche">
      <ol class="course">${c.map((e) => `<li class="${theme(e.joueur)}"><span class="piste" style="--k:${e.points / c[0].points}"><span class="nom">${joueur(e.joueur).nom}</span>${photo(e.joueur, "tete", e.rang === 1 ? "joie" : e.rang === c.length ? "triste" : "sourire")}</span><strong>${e.points}</strong></li>`).join("")}</ol>
      ${j.poste ? `<div data-social="${propre(j.id)}">${social(j.id)}</div>` : `<button class="bouton" data-poster="${propre(j.id)}">Poster la partie</button>`}
    </section>
    <section class="bande creme">
      ${j.photo || j.aPhoto ? `<figure class="polaroid">${vueDe(j)}${objet("appareil")}</figure>` : ""}
      <h2>Les chiffres</h2>${statsPartie(j)}
    </section>
    ${bilanJeu ? `<section class="bande ciel-ouvert">${bilanJeu}</section>` : ""}
    <section class="bande nappe">${feuillePartie(j)}</section>
    ${onglets(detail.retour === "fiche" ? "classement" : detail.retour)}
  </main>`;
}

/* ---------- le podium des pires ---------- */
let ongletPires = "parties";
const pires = () => {
  const tri = [...parties].sort((a, b) => a.points - b.points);
  const vus = new Set();
  const liste = ongletPires === "joueurs" ? tri.filter((e) => !vus.has(e.joueur) && vus.add(e.joueur)) : tri;
  return liste.slice(0, 10).map((e) => ({ ...e, rang: 1 + liste.filter((x) => x.points < e.points).length }));
};

function ecranPires() {
  const liste = pires();
  const gouttes = Array.from({ length: 12 }, (_, i) => `<i style="left:${(i * 41 + 7) % 97}%;--t:${(i * .31) % 2.4}s"></i>`).join("");
  return `<main class="ecran palmares pires">
    <div class="gouttes" aria-hidden="true">${gouttes}</div>
    <header class="resultat">
      ${tetiere("Les pires scores", "La honte", "tomate", "")}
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
