// Joueurs et cases.
// anim : ordre des images de img/<id>-anim.webp, à 12 images/s (repos en boucle ; une des réactions est tirée au hasard au toucher)
// avatar : true = img/<id>-sourire.webp, -joie.webp et -triste.webp existent
// Mêmes réglages de clips pour tous les autres : planche de base de 39 images, « C'est moi ?! » et fou furieux de 28.
const imagesDe = (debut, fin) => Array.from({ length: fin - debut + 1 }, (_, i) => debut + i);
function animStandard(id) {
  return {
    repos: [0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,5,6,7,8,8,9,9,9,9,10,10,10,10,3,3,3,3,2,2,2,2,1,1,1,1],
    reactions: [
      { planche: `${id}-anim`, images: imagesDe(11, 38) },
      { planche: `${id}-moi`, images: imagesDe(0, 27) },
      { planche: `${id}-fofolle`, images: imagesDe(0, 27) },
    ],
  };
}

const JOUEURS = [
  { id: "mum", nom: "Mum", avatar: true, anim: animStandard("mum") },
  { id: "daddy", nom: "Daddy", avatar: true, anim: animStandard("daddy") },
  { id: "laeti", nom: "Laeti", avatar: true, anim: animStandard("laeti") },
  { id: "leo", nom: "Léo", avatar: true, anim: animStandard("leo") },
  { id: "dede", nom: "Dédé", avatar: true, anim: {
    repos: [0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,5,6,7,8,8,9,9,9,9,10,10,10,10,3,3,3,3,2,2,2,2,1,1,1,1],
    reactions: [
      { planche: "dede-anim", images: [11,11,12,13,13,14,14,15,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,38] },
      // « C'EST MOI ?! » : stupeur, puis hurlement de joie
      { planche: "dede-moi", images: [0,1,2,3,3,4,4,5,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25] },
      // Le fou furieux : tête secouée, langue sortie
      { planche: "dede-fofolle", images: [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27] },
    ],
  } },
  { id: "tony", nom: "Tony", avatar: true, anim: animStandard("tony") },
  { id: "kiki", nom: "Kiki", avatar: true, anim: animStandard("kiki") },
  { id: "gratin", nom: "Gratin", avatar: true, anim: animStandard("gratin") },
  { id: "loul", nom: "Loul", avatar: true, anim: animStandard("loul") },
  { id: "john", nom: "John", avatar: true, anim: animStandard("john") },
  { id: "martal", nom: "Martal", avatar: true, anim: animStandard("martal") },
];

// Joueurs ajoutés par la famille : un prénom et une photo, sans clips. Les deux finissent dans la page : on les filtre.
function ajouterAuCasting(liste) {
  for (const { id, nom, photo } of liste) {
    if (!/^x[a-z0-9]{1,18}$/.test(id) || !/^[^<>&"]{1,14}$/.test(nom) || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo)) continue;
    const deja = JOUEURS.find((j) => j.id === id);
    if (deja) Object.assign(deja, { nom, tete: photo });
    else JOUEURS.push({ id, nom, tete: photo, perso: true });
  }
}
try { ajouterAuCasting(JSON.parse(localStorage.getItem("yams.joueurs")) ?? []); } catch { /* pas de mémoire */ }

// saisie : "des" = nombre de dés, "fixe" = réussi ou barré, "somme" = total des 5 dés
const CASES = [
  { id: "1", nom: "As", saisie: "des", face: 1 },
  { id: "2", nom: "Deux", saisie: "des", face: 2 },
  { id: "3", nom: "Trois", saisie: "des", face: 3 },
  { id: "4", nom: "Quatre", saisie: "des", face: 4 },
  { id: "5", nom: "Cinq", saisie: "des", face: 5 },
  { id: "6", nom: "Six", saisie: "des", face: 6 },
  { id: "brelan", nom: "Brelan", saisie: "somme" },
  { id: "carre", nom: "Carré", saisie: "fixe", points: 40 },
  { id: "full", nom: "Full", saisie: "fixe", points: 25 },
  { id: "petite", nom: "Petite suite", saisie: "fixe", points: 30 },
  { id: "grande", nom: "Grande suite", saisie: "fixe", points: 40 },
  { id: "yams", nom: "Yams", saisie: "fixe", points: 50 },
  { id: "chance", nom: "Chance", saisie: "somme" },
];

// Lieux fournis avec l'appli ; ceux ajoutés depuis le téléphone s'y ajoutent.
const LIEUX = [
  { id: "hierray", nom: "Hierray", emoji: "🐄", adresse: "47.891741,-0.176481" },
];

const SEUIL_BONUS = 63;
const BONUS = 35;

