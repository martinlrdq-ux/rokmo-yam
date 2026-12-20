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
      <span class="cadre">${tete(j.id)}</span><span class="nom">${j.nom}</span></button></li>`).join("")}</ul>
    <footer class="actions">${lancer(c ? `Je suis ${joueur(c).nom}` : "Choisis ta tête", `data-confirmer-moi ${c ? "" : "disabled"}`)}</footer>
  </main>`;
}
function confirmerMoi() {
  const premiere = !leMoi();
  ecrire("yams.moi", candidatMoi);
  afficher(premiere ? "accueil" : "moi");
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

function proposer() {
  if (feuille.open && feuille.dataset.genre !== "arrivee") return;
  const raccourci = !installee() && (invite || surIOS || surAndroid);
  const actives = lire("yams.notifs", false) && window.Notification?.permission === "granted";
  // Sur iPhone, les notifications n'existent qu'une fois l'appli ouverte depuis son icône.
  const notifs = !actives && !(surIOS && !installee()) && pushPossible() && Notification.permission !== "denied";
  if (!raccourci && !notifs) return;
  const etapeRaccourci = !raccourci ? "" : `<h3>Sur ton écran d'accueil</h3>${
    invite ? `<button class="bouton" data-installer>Ajouter le raccourci</button>`
    : surIOS ? `<p>Touche le bouton <b>Partager</b> de Safari, puis <b>« Sur l'écran d'accueil »</b>. Les notifications se règlent ensuite, depuis l'icône.</p>`
    : `<p>Ouvre le menu <b>⋮</b> du navigateur, puis <b>« Ajouter à l'écran d'accueil »</b>.</p>`}`;
  const etapeNotifs = !notifs ? "" : `<h3>Les notifications</h3>${
    leCode() ? `<button class="bouton secondaire" data-notifs>Me prévenir des top 10</button>`
      : `<button class="bouton secondaire" data-code>Rejoindre la famille d'abord</button>`}`;
  feuille.className = "";
  feuille.dataset.genre = "arrivee";
  feuille.innerHTML = `<div class="tiroir">
    <header><h2>Bienvenue&nbsp;!</h2><button class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>
    ${etapeRaccourci}${etapeNotifs}
    <button class="lien" data-fermer>Plus tard</button>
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
