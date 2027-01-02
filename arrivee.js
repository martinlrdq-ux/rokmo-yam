// À l'ouverture : proposer le raccourci sur l'écran d'accueil et les notifications ; prévenir d'une nouvelle version.
/* ---------- qui es-tu ? ---------- */
// Le joueur à qui appartient ce téléphone. Gardé ici seulement : ses statistiques viennent des parties de la famille.
const leMoi = () => { const id = lire("yams.moi", null); return JOUEURS.some((j) => j.id === id) ? id : null; };
let candidatMoi = null;
function ecranQui() {
  const deja = leMoi(), c = candidatMoi;
  return `<main class="ecran choix">
    <header class="barre">
      ${deja ? `<button class="rond" data-aller="moi" aria-label="Retour au profil">${I.retour}</button>` : ""}
      <h1>Qui es-tu ?</h1>
    </header>
    <p class="aide">Touche ta tête pour avoir ton profil et tes statistiques sur ce téléphone.</p>
    <ul class="casting">${JOUEURS.map((j) => `<li><button class="candidat ${theme(j.id)}" data-cest-moi="${j.id}" aria-pressed="${j.id === c}">
      <span class="cadre">${tete(j.id)}</span><span class="nom">${j.nom}</span></button></li>`).join("")}${tuileNouveau()}</ul>
    <footer class="actions">${lancer(c ? `Je suis ${joueur(c).nom}` : "Choisis ta tête", `data-confirmer-moi ${c ? "" : "disabled"}`)}</footer>
  </main>`;
}
function confirmerMoi() {
  const premiere = !leMoi();
  ecrire("yams.moi", candidatMoi);
  afficher(premiere ? "accueil" : "moi");
  if (notifsActives()) abonner().catch(() => {}); // les j'aime suivent la nouvelle tête
  if (premiere) proposer();
}

let invite = null; // Android : l'installation proposée par le navigateur
const surIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const surAndroid = /android/i.test(navigator.userAgent);
const installee = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  invite = e;
  if (feuille.open && feuille.dataset.genre === "arrivee") proposer();
});
addEventListener("appinstalled", () => { invite = null; if (feuille.open && feuille.dataset.genre === "arrivee") feuille.close(); });

// Le mode d'emploi, geste par geste : chaque étape montre le bouton tel qu'il apparaît sur le téléphone.
const agent = navigator.userAgent;
const dansUneAppli = /FBAN|FBAV|Instagram|; wv\)/i.test(agent); // page ouverte dans Messenger, Instagram… : pas d'installation possible
const PARTAGER = () => icone('<path d="M12 15V3M8 6.500L12 3l4 3.500M8 10H5v11h14V10h-3"/>');
const PLUS = () => icone('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>');
const TROIS_POINTS = () => icone('<path class="gros" d="M12 5h.01M12 12h.01M12 19h.01"/>');
const MENU = () => icone('<path d="M4 7h16M4 12h16M4 17h16"/>');
const touche = (dessin, texte = "") => `<span class="repere">${dessin}${texte}</span>`;
function etapesInstallation() {
  const fin = ["Ouvre l'appli avec sa nouvelle icône", `<span class="repere"><img src="assets/icone-192.png" alt="">ROKMO YAM</span>`,
    surIOS ? "Choisis ta tête et entre le code famille dans l'appli, même si tu l'as déjà fait ici." : ""];
  if (dansUneAppli) return [
    ["Ouvre le menu de cette page", touche(surIOS ? I.points : TROIS_POINTS()), "Tu es dans une autre appli : l'installation se fait depuis le navigateur."],
    [`Choisis « Ouvrir dans ${surIOS ? "Safari" : "Chrome"} » ou « dans le navigateur »`, "", "La suite s'affichera là-bas."]];
  if (surIOS) return [
    ["Touche le bouton Partager", touche(PARTAGER()), /CriOS|FxiOS|EdgiOS/.test(agent) ? "Près de l'adresse du site, ou dans le menu du navigateur."
      : "En bas de l'écran. Tu ne le vois pas ? Touche d'abord « ••• », à côté de l'adresse."],
    ["Fais défiler, puis choisis", touche(PLUS(), "Sur l'écran d'accueil"), "Pas dans la liste ? Touche « En afficher plus »."],
    ["Touche « Ajouter », en haut à droite", "", "Si « Ouvrir en tant qu'app web » est proposé, laisse-le activé."], fin];
  if (/SamsungBrowser/i.test(agent)) return [
    ["Touche le menu, en bas à droite", touche(MENU())],
    ["Touche « Ajouter la page à »", touche(PLUS(), "Écran d'accueil")],
    ["Confirme avec « Ajouter »", ""], fin];
  return [
    ["Touche le menu du navigateur", touche(TROIS_POINTS()), "Trois petits points, à côté de l'adresse du site."],
    ["Choisis dans la liste", touche(PLUS(), "Ajouter à l'écran d'accueil"), "Parfois écrit « Installer l'application »."],
    ["Confirme avec « Installer » ou « Ajouter »", ""], fin];
}
const modeEmploi = () => `<ol class="etapes">${etapesInstallation().map(([titre, dessin, note]) =>
  `<li><div><b>${titre}</b>${dessin}${note ? `<small>${note}</small>` : ""}</div></li>`).join("")}</ol>`.replace(/« /g, "«&nbsp;").replace(/ ([»?])/g, "&nbsp;$1");
const aInstaller = () => !installee() && !!(invite || surIOS || surAndroid);

let guideVu = false; // une fois par ouverture : pas de rappel juste après le choix de sa tête
// « demande » : ouvert depuis les réglages, donc le raccourci seul.
function proposer(demande = false) {
  if (!demande && feuille.open && feuille.dataset.genre !== "arrivee") return;
  const raccourci = aInstaller() && (demande || !guideVu || feuille.open);
  // L'annonce de la mise à jour : une seule fois par téléphone.
  const nouveau = !demande && leMoi() && !lire("yams.nouveauNotifs", false);
  // Sur iPhone, les notifications n'existent qu'une fois l'appli ouverte depuis son icône.
  const notifs = !demande && leMoi() && !notifsActives() && !(surIOS && !installee()) && pushPossible() && Notification.permission !== "denied";
  if (!raccourci && !notifs && !nouveau) return;
  if (nouveau) ecrire("yams.nouveauNotifs", true);
  if (raccourci) guideVu = true;
  const etapeRaccourci = !raccourci ? "" : `<p>Ajoute ROKMO YAM à ton écran d'accueil : elle s'ouvrira comme une vraie appli.</p>${
    invite ? `<button class="bouton" data-installer>Installer l'appli</button>
      <p>Ton téléphone te demande de confirmer, puis l'icône se range avec tes autres applis.</p>` : modeEmploi()}`;
  const etapeNotifs = nouveau ? `<h3>Nouveau : choisis tes notifications</h3>
    <p>Dans les réglages, tu peux maintenant être prévenu de toutes les parties postées ou seulement des top 10, et des j'aime et commentaires sur les parties que tu as postées ou jouées.</p>
    <p>Et un invité ? Ajoute-le avec sa photo dans « Qui joue&nbsp;? ».</p>
    <button class="bouton secondaire" data-reglages>Choisir mes notifications</button>`
    : !notifs ? "" : `<h3>Les notifications</h3>${
    leCode() ? `<button class="bouton secondaire" data-notifs>Activer les notifications</button>`
      : `<button class="bouton secondaire" data-code>Rejoindre la famille d'abord</button>`}`;
  feuille.className = "";
  feuille.dataset.genre = "arrivee";
  feuille.innerHTML = `<div class="tiroir">
    <header><h2>${raccourci ? "Installe l'appli" : "Bienvenue&nbsp;!"}</h2><button class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>
    ${nouveau ? etapeNotifs + etapeRaccourci : etapeRaccourci + etapeNotifs}
    <button class="lien" data-fermer>${demande ? "Fermer" : "Plus tard"}</button>
  </div>`;
  if (!feuille.open) feuille.showModal();
}
async function installer() {
  const i = invite;
  invite = null;
  feuille.close();
  await i?.prompt();
}
document.getElementById("saisie").addEventListener("close", () => { delete feuille.dataset.genre; });

/* ---------- nouvelle version ---------- */
async function verifierVersion() {
  if ($("#nouveaute")) return;
  try {
    const { v } = await (await fetch(`version.json?${Date.now()}`, { cache: "no-store" })).json();
    if (v === VERSION || $("#nouveaute")) return;
    document.body.insertAdjacentHTML("beforeend", `<div id="nouveaute" role="status"><span>Nouvelle version disponible</span><button data-maj>Mettre à jour</button></div>`);
  } catch { /* hors ligne */ }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) verifierVersion(); });
setInterval(verifierVersion, 10 * 60 * 1000);
