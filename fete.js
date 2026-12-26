// La chenille du Yams : toute la tablée traverse l'écran, celui qui a marqué en tête.
const DUREE_CHENILLE = 9000, ECART = 70;
// Chaque wagon fait le fou avec un de ses deux films (sans le début, encore sage).
function visage(j, i, debut) {
  const nom = [`${j}-fofolle`, `${j}-moi`].sort(() => i % 2 ? -1 : 1).find((n) => planches[n]) ?? `${j}-anim`;
  const [de, nombre] = nom.endsWith("-anim") ? [11, 28] : [8, 20];
  return planches[nom]
    ? `<span class="photo avatar sprite" data-film="${nom}" data-de="${de}" data-nombre="${nombre}" data-debut="${debut - i * 370}" style="background-image:url(${planches[nom].src});--col:${COLONNES}"></span>`
    : photo(j, "", "joie");
}
// Un vers à la fois, les mots sautent en place les uns après les autres.
const paroles = (nom) => `<div class="paroles">${PAROLES.map((vers, k) => `
  <p style="--k:${k};--duree:${(DUREE_CHENILLE - 200) / PAROLES.length}ms">${propre(vers.replace("{nom}", nom)).split(" ")
    .reduce((mots, mot) => (/^[!?:;]$/.test(mot) && mots.length ? mots[mots.length - 1] += `&nbsp;${mot}` : mots.push(mot), mots), [])
    .map((mot, i) => `<span style="--i:${i}">${mot}</span>`).join(" ")}</p>`).join("")}</div>`;
const corps = (tete) => `<svg class="corps" viewBox="0 0 100 70" aria-hidden="true">
  <path class="jambe g" d="M40 46v18h-7"/><path class="jambe d" d="M60 46v18h7"/>
  <rect x="28" y="8" width="44" height="42" rx="18"/>
  <path class="bras" d="${tete ? "M34 22Q10 18 14 0M66 22Q90 18 86 0" : "M40 24Q70 40 100 18M58 18Q80 28 100 12"}"/></svg>`;

function chenille(id, ensuite) {
  if (calme.matches) return ensuite();
  const i0 = partie.joueurs.indexOf(id);
  const file = [...partie.joueurs.slice(i0), ...partie.joueurs.slice(0, i0)];
  const debut = performance.now();
  scene.className = "chenille";
  ouvrirScene(`<div class="soleil"></div>
    <div class="train" data-debut="${debut}" data-nombre="${file.length}">${file.map((j, i) => `
      <div class="wagon ${theme(j)}" data-wagon="${i}">${corps(i === 0)}${visage(j, i, debut)}</div>`).join("")}
    </div>
    ${paroles(joueur(id).nom)}`, DUREE_CHENILLE, ensuite);
  navigator.vibrate?.([120, 80, 120, 80, 240]);
  requestAnimationFrame(avancer);
}

// Trois traversées en zigzag : vers la droite, vers la gauche, vers la droite.
function avancer(t) {
  const train = $(".train", scene);
  if (!train) return;
  const l = scene.clientWidth, h = scene.clientHeight, marge = 70, long = l + 2 * marge;
  const distance = 3 * long + (train.dataset.nombre - 1) * ECART;
  const parcouru = Math.max(0, t - train.dataset.debut) / (DUREE_CHENILLE - 200) * distance;
  for (const w of train.children) {
    const s = parcouru - w.dataset.wagon * ECART;
    const rangee = Math.floor(s / long);
    w.hidden = s < 0 || rangee > 2;
    if (w.hidden) continue;
    const sens = rangee % 2 ? -1 : 1;
    const x = sens > 0 ? s - rangee * long - marge : l + marge - (s - rangee * long);
    const y = h * (.2 + rangee * .2) + Math.sin(s / 34) * 16;
    w.style.transform = `translate(${x}px, ${y}px) rotate(${Math.sin(s / 34 + 1) * 7}deg)`;
    w.style.zIndex = rangee * 100 + 99 - w.dataset.wagon;
    w.style.setProperty("--sens", sens);
  }
  requestAnimationFrame(avancer);
}

// Le carré : la tête du joueur sur un carreleur (ou une carreleuse) des années 50, « Carrelinnngue » posé carreau par carreau.
const CARRELEUSES = ["mum", "laeti", "dede", "kiki", "loul", "martal"];
// Centre des deux yeux dans img/<id>-joie.webp, en % : [x gauche, y gauche, x droit, y droit].
const YEUX = {
  mum: [40, 44, 59, 44], daddy: [38, 47.5, 59, 51], laeti: [41, 40.5, 57.5, 40], leo: [42, 48, 61, 49],
  dede: [38, 45, 60, 43], john: [38, 50.5, 60, 47], kiki: [37.5, 44.5, 57.5, 41.5], loul: [40.5, 42.5, 59.5, 42.5],
  martal: [36, 54, 60, 52.5], tony: [37.5, 49.5, 58.5, 49.5], gratin: [39.5, 48, 60, 47.5],
};
console.assert(JOUEURS.every((j) => !j.avatar || YEUX[j.id]), "YEUX : un joueur avec avatar n'a pas ses yeux");
const CARRELEURS = ["carreleur", "carreleuse"].map((n) => Object.assign(new Image(), { src: `img/${n}.webp` }));

// La tête se cale sur les yeux du dessin : (451, 93) dans une image de 900 × 871, penchée de 7°, écart agrandi à 62.
function tetePosee(id) {
  const [x1, y1, x2, y2] = YEUX[id] ?? [40, 45, 60, 45];
  const x = (x1 + x2) / 2, y = (y1 + y2) / 2;
  const large = 6200 / Math.hypot(x2 - x1, y2 - y1) / 9, angle = 7 - Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  return `<div class="tete-posee" style="left:${451 / 9}%;top:${93 / 8.71}%;width:${large}%;translate:${-x}% ${-y}%;transform-origin:${x}% ${y}%;rotate:${angle}deg">${photo(id, "", "joie")}</div>`;
}

function carrelage(id, ensuite) {
  scene.className = "carre";
  ouvrirScene(`<div class="soleil"></div>
    <div class="carreaux">${lettres("Carrelinnngue")}</div>
    <div class="chantier">
      <img src="img/${CARRELEUSES.includes(id) ? "carreleuse" : "carreleur"}.webp" alt="">
      ${tetePosee(id)}
      <i class="eclair"></i>
    </div>
    <div class="annonce"><p>40 points</p></div>`, 3800, ensuite);
}
