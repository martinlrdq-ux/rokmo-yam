// Le partage entre téléphones (Supabase) et les notifications du top 10.
// Le téléphone garde tout en local ; les envois attendent le réseau, puis on relit la base.
const BASE = "https://jonxxawrzmolalyoemwm.supabase.co";
// Clé publique, faite pour être dans une page : sans le code famille, elle n'ouvre rien.
const CLE_PUBLIQUE = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Impvbnh4YXdyem1vbGFseW9lbXdtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3NTExNjYsImV4cCI6MjExMzMyNzE2Nn0.MrLNr4monS_7KqaGIn8MJS0ntCNtnzzW-aIg-mhq8lE";

const leCode = () => lire("yams.code", null);
const identifiant = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

async function appeler(chemin, corps) {
  const r = await fetch(`${BASE}/${chemin}`, {
    method: "POST",
    headers: { apikey: CLE_PUBLIQUE, Authorization: `Bearer ${CLE_PUBLIQUE}`, "Content-Type": "application/json" },
    body: JSON.stringify(corps),
  });
  const texte = await r.text();
  if (!r.ok) throw Object.assign(new Error(texte), { status: r.status });
  return texte ? JSON.parse(texte) : null;
}
const rpc = (fonction, args) => appeler(`rest/v1/rpc/${fonction}`, args);
const notifier = (corps) => appeler("functions/v1/notifier", { code: leCode(), ...corps });

/* ---------- envois en attente ---------- */
let vidage = null, ecritures = 0;
function envoyer(fonction, args) {
  if (!leCode()) return; // pas encore dans la famille : tout partira au moment de la rejoindre
  ecritures++;
  ecrire("yams.aEnvoyer", [...lire("yams.aEnvoyer", []), { fonction, args }]);
  synchroniser();
}
const vider = async () => {
  let file;
  while ((file = lire("yams.aEnvoyer", [])).length) {
    const { fonction, args } = file[0];
    try {
      if (fonction === "annoncer") await notifier({ action: "annoncer", ...args }).catch(() => {});
      else await rpc(fonction, { p_code: leCode(), ...args });
    } catch (e) {
      // Refusé pour de bon (donnée invalide) : on ne bloque pas les suivants. Sinon on réessaiera.
      // Base pas encore à jour pour le direct : on abandonne l'envoi plutôt que de bloquer les scores.
      const sansDirect = e.status === 404 && fonction.startsWith("yams_direct");
      if (!sansDirect && (e.status !== 400 || e.message.includes('"code"'))) throw e;
    }
    ecrire("yams.aEnvoyer", lire("yams.aEnvoyer", []).slice(1));
  }
};
function synchroniser() {
  if (!leCode()) return Promise.resolve();
  return (vidage ??= (async () => {
    try {
      await vider();
      const tout = await rpc("yams_tout", { p_code: leCode() });
      if (lire("yams.aEnvoyer", []).length) return;
      const social = () => JSON.stringify([lire("yams.likes", []), lire("yams.commentaires", [])]);
      const avantSocial = social();
      // Absents tant que la base n'est pas à jour : on garde ceux du téléphone.
      if (tout.likes) ecrire("yams.likes", tout.likes);
      if (tout.commentaires) ecrire("yams.commentaires", tout.commentaires);
      if (social() !== avantSocial) rafraichirSocial();
      const avant = JSON.stringify([parties, lire("yams.jeux", []), lire("yams.lieux", []), lire("yams.joueurs", [])]);
      // Les têtes d'abord : les scores qui suivent peuvent en parler.
      if (tout.joueurs) { ajouterAuCasting(tout.joueurs); ecrire("yams.joueurs", tout.joueurs); }
      parties = tout.scores;
      const jeux = tout.jeux.map((j) => ({ ...j, photo: null }));
      ecrire("yams.parties", parties);
      ecrire("yams.jeux", jeux);
      ecrire("yams.lieux", tout.lieux);
      if (JSON.stringify([parties, jeux, tout.lieux, lire("yams.joueurs", [])]) !== avant && ["accueil", "joueurs", "qui", "fil", "classement", "pires", "fiche", "moi", "detail"].includes(ecran) && !feuille.open) afficher();
    } catch { /* hors ligne : on garde ce qu'on a */ }
  })().finally(() => { vidage = null; if (lire("yams.aEnvoyer", []).length && navigator.onLine) setTimeout(synchroniser, 15000); }));
}

// Les photos ne sont lues que quand on les regarde, une seule fois par lancement.
const photosLues = new Map();
function chargerPhotos() {
  for (const im of app.querySelectorAll("img[data-photo-de]")) {
    const id = im.dataset.photoDe;
    if (!photosLues.has(id)) photosLues.set(id, rpc("yams_photo", { p_code: leCode(), p_id: id }).catch(() => { photosLues.delete(id); return null; }));
    photosLues.get(id).then((src) => { if (src?.startsWith("data:image/")) im.src = src; });
  }
}

/* ---------- rejoindre la famille ---------- */
function ouvrirCode(message = "") {
  feuille.className = "haut";
  feuille.innerHTML = `<form class="tiroir" data-form="code" novalidate>
    <header><h2>Code famille</h2><button type="button" class="rond" data-fermer aria-label="Fermer">${I.fermer}</button></header>
    <p>Le même sur tous les téléphones : il protège les parties et les photos. Le tout premier saisi devient le code.</p>
    <label class="champ">Code (6 caractères au moins)<input name="code" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="40"></label>
    <p class="message" role="status">${message}</p>
    <button class="bouton">Rejoindre</button>
  </form>`;
  if (!feuille.open) feuille.showModal();
}
async function rejoindre(form) {
  const code = form.elements.code.value.trim().toLowerCase(), message = $(".message", form);
  if (code.length < 6) { message.textContent = "6 caractères au moins."; return; }
  message.textContent = "Connexion…";
  try { await rpc("yams_rejoindre", { p_code: code }); }
  catch (e) { message.textContent = e.status === 400 ? "Ce n'est pas le bon code." : "Pas de réseau, réessaie."; return; }
  ecrire("yams.code", code);
  // Ce que ce téléphone avait déjà part vers la famille, sans notification.
  for (const j of lire("yams.joueurs", [])) envoyer("yams_sauver_joueur", { p_id: j.id, p_nom: j.nom, p_photo: j.photo });
  for (const e of parties) envoyer("yams_ajouter_score", { p_id: e.id ?? identifiant(), p_joueur: e.joueur, p_points: e.points, p_date: e.date, p_manuel: !!e.manuel });
  for (const l of lire("yams.lieux", [])) envoyer("yams_ajouter_lieu", { p_id: l.id, p_nom: l.nom, p_emoji: l.emoji, p_adresse: l.adresse });
  for (const j of lire("yams.jeux", [])) {
    envoyer("yams_sauver_jeu", { p_id: j.id, p_date: j.date, p_scores: j.scores });
    if (j.poste) envoyer("yams_poster", { p_id: j.id, p_lieu: j.lieu, p_photo: j.photo });
  }
  for (const l of lire("yams.likes", [])) envoyer("yams_aimer", { p_jeu: l.jeu, p_joueur: l.joueur, p_aime: true });
  for (const c of lire("yams.commentaires", [])) envoyer("yams_commenter", { p_id: c.id, p_jeu: c.jeu, p_joueur: c.joueur, p_texte: c.texte, p_date: c.date });
  feuille.close();
  await synchroniser();
  afficher();
}

/* ---------- notifications ---------- */
const pushPossible = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const octets = (b64) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const prefsNotifs = () => ({ parties: "top10", echanges: false, ...lire("yams.prefs", {}) });
const notifsActives = () => lire("yams.notifs", false) && window.Notification?.permission === "granted";
// Envoie au serveur ce que ce téléphone veut recevoir (file d'attente : marche aussi hors ligne).
async function abonner() {
  await navigator.serviceWorker.register("sw.js");
  const enreg = await navigator.serviceWorker.ready;
  let abonnement = await enreg.pushManager.getSubscription();
  if (!abonnement) {
    const { cle } = await notifier({ action: "cle" });
    abonnement = await enreg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets(cle) });
  }
  const { parties, echanges } = prefsNotifs();
  envoyer("yams_abonner", { p_abonnement: abonnement.toJSON(), p_joueur: leMoi(), p_parties: parties, p_echanges: echanges });
}
async function activerNotifications(b) {
  const dire = (t) => { b.textContent = t; };
  if (!pushPossible()) return dire("Sur iPhone : Partager, « Sur l'écran d'accueil », puis ouvre l'appli depuis l'icône.");
  try {
    if (await Notification.requestPermission() !== "granted") return dire("Notifications refusées dans les réglages du téléphone.");
    await abonner();
    ecrire("yams.notifs", true);
    ouvrirReglages(); // les choix apparaissent
  } catch { dire("Ça n'a pas marché, réessaie."); }
}

addEventListener("online", () => synchroniser());
document.addEventListener("visibilitychange", () => { if (!document.hidden) synchroniser(); });
