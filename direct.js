// La partie en direct : chaque case part vers la base, et les téléphones la relisent toutes les 3 secondes.
let directs = []; // parties vues sur la base ces 12 dernières heures

const enDirect = (fonction, args) => { if (partie?.direct) envoyer(fonction, { p_id: partie.direct, ...args }); };
const aSuivre = () => directs.find((d) => d.id !== partie?.direct
  && d.joueurs.some((j) => CASES.some((c) => d.scores[j]?.[c.id] === undefined)));
const empreinte = (p) => JSON.stringify(p.joueurs.map((j) => [j, ...CASES.map((c) => p.scores[j]?.[c.id] ?? "")]));

function suivrePartie(d) {
  if (!d) return;
  const reelle = partie && !partie.demo && !finie() ? partie : partie?.reelle;
  partie = { joueurs: d.joueurs, scores: d.scores, ordre: d.ordre, historique: [], direct: d.id, invite: true, reelle };
  vue = null;
  ecrire("yams.partie", partie);
  afficher("partie");
}

async function relire() {
  if (!leCode() || document.hidden || !navigator.onLine || !["accueil", "partie"].includes(ecran)) return;
  if (lire("yams.aEnvoyer", []).length) return synchroniser();
  const avant = ecritures;
  let liste;
  try { liste = await rpc("yams_direct_lire", { p_code: leCode() }); } catch { return; }
  // Une saisie faite pendant la lecture, un écran en cours d'animation ou une fenêtre ouverte : au prochain passage.
  if (ecritures !== avant || lire("yams.aEnvoyer", []).length || scene.open || feuille.open || $(".case.pose, .case.rate", app)) return;
  // Un joueur ajouté sur un autre téléphone, pas encore arrivé ici : on le lit avant d'afficher sa partie.
  if (liste.some((d) => !d.joueurs.every(joueur))) return synchroniser();
  const suivie = aSuivre()?.id;
  directs = liste;
  // La partie suivie a été arrêtée sur le téléphone qui la tient : on la quitte aussi.
  if (partie?.invite && !liste.some((x) => x.id === partie.direct)) {
    partie = partie.reelle ?? null;
    vue = null;
    ecrire("yams.partie", partie);
    return afficher("accueil");
  }
  const d = partie?.direct && !partie.demo && directs.find((x) => x.id === partie.direct);
  if (d && empreinte(d) !== empreinte(partie)) {
    Object.assign(partie, { joueurs: d.joueurs, scores: d.scores, ordre: d.ordre });
    ecrire("yams.partie", partie);
    if (finie()) return ecran === "partie" ? terminerPartie() : (sauver(), afficher());
    if (ecran === "partie") return afficher();
  }
  if (ecran === "accueil" && suivie !== aSuivre()?.id) afficher();
}
setInterval(relire, 3000);
