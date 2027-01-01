// Datos del juego: clases, objetos, enemigos, zonas y logros.
export const CLASSES = {
  caballero: { n: 'Caballero', hero: 'Sir Aldric', d: 'Más vida que nadie tiene;\nsu escudo el golpe detiene.\nBastión: tres pulsos de acero\nque curan al caballero.', hp: 25, atk: 0, def: 4, spd: 0, crit: 0, sk: 'Bastión', main: 0x5c6d78, alt: 0x8d99a6, trim: 0xc9a54a },
  enano: { n: 'Enano', hero: 'Brom', d: 'La defensa es su morada,\nno lo mueve ni una espada.\nTerremoto: un solo mazo\naturde a todos de un trazo.', hp: 15, atk: 1, def: 7, spd: -.25, crit: 0, sk: 'Terremoto', main: 0x99693a, alt: 0x4b5a66, trim: 0xd0a045 },
  runico: { n: 'Rúnico', hero: 'Velmar', d: 'La poción más lo repara,\nla runa por él dispara.\nRunas: cinco, y de una en una\nbuscan presa cual fortuna.', hp: 0, atk: 1, def: 0, spd: 0, crit: .04, sk: 'Runas', main: 0x46407a, alt: 0xe4dfd0, trim: 0xd0a045 },
  montaraz: { n: 'Montaraz', hero: 'Lyra', d: 'Con el arco hace más daño\ny no conoce el engaño.\nLluvia: siete flechas vuelan\ny hasta las sombras se hielan.', hp: 5, atk: 0, def: 1, spd: .25, crit: .05, sk: 'Lluvia', main: 0x87875a, alt: 0x6b4526, trim: 0xb58a4a },
  sombra: { n: 'Sombra', hero: 'Nyx', d: 'Pisa leve, corre y hiere\njusto donde más se muere.\nPaso oscuro: entra en la gente\ny la cruza de repente.', hp: 0, atk: 1, def: 0, spd: .5, crit: .1, sk: 'Paso oscuro', main: 0x5b4676, alt: 0x3a2f45, trim: 0xb23a3a },
};
export const SKINS = [0xf3cfae, 0xe0a97e, 0xb97a50, 0x8a5535, 0x5c3824];
export const HAIRS = [0x2a1e1a, 0x6b3d1e, 0xb5672a, 0xe0b45a, 0xe9e4da, 0xa12f2a, 0x4a5fa8];
export const HAIRSTYLES = [['corto', 'Corto'], ['largo', 'Largo'], ['coleta', 'Coleta'], ['mono', 'Moño'], ['cresta', 'Cresta'], ['calvo', 'Rapado']];
export const BEARDS = [['no', 'Sin barba'], ['corta', 'Corta'], ['larga', 'Larga']];
export const CLOTHS = [null, 0xb8322c, 0x2f5fa8, 0x3f7a45, 0x7a3f8f, 0xc98a2a, 0x3a3a44];

// slot: arma | arco | escudo | armadura | casco | amuleto
export const ITEMS = {
  oxidada: { slot: 'arma', k: 'espada', n: 'Espada oxidada', t: 0, atk: 9, spd: 1, c: 0x8c7a6a, g: 0x5a3b26 },
  soldado: { slot: 'arma', k: 'espada', n: 'Espada de soldado', t: 1, atk: 13, spd: 1, c: 0xb9c3cc, g: 0x7a4a2a },
  daga: { slot: 'arma', k: 'daga', n: 'Daga de ladrón', t: 1, atk: 9, spd: 1.45, crit: .12, c: 0xb9c3cc, g: 0x2f2a3a },
  hacha: { slot: 'arma', h2: 1, k: 'hacha', n: 'Hacha de verdugo', t: 2, atk: 21, spd: .8, c: 0x9aa4ad, g: 0x6b4526 },
  lanza: { slot: 'arma', h2: 1, k: 'lanza', n: 'Lanza de vigía', t: 2, atk: 15, spd: 1.05, reach: .9, c: 0xc3ccd4, g: 0x6b4526 },
  carmesi: { slot: 'arma', k: 'espada', n: 'Hoja carmesí', t: 3, atk: 22, spd: 1.05, crit: .05, c: 0xd6483c, g: 0x3a2226, e: .35 },
  venenosa: { slot: 'arma', k: 'daga', n: 'Colmillo de limo', t: 3, atk: 16, spd: 1.55, crit: .18, c: 0x8fd64a, g: 0x2c3a22, e: .4 },
  martillo: { slot: 'arma', h2: 1, k: 'martillo', n: 'Martillo de Brom', t: 3, atk: 30, spd: .72, c: 0x5d6673, g: 0x7a4a2a, tool: 'martillo' },
  rey: { slot: 'arma', h2: 1, k: 'mandoble', n: 'Mandoble del Rey Óseo', t: 3, atk: 27, spd: .82, reach: .5, c: 0xe2d9c0, g: 0x8a2f2a },
  alba: { slot: 'arma', k: 'espada', n: 'Hoja del alba', t: 3, atk: 25, spd: 1.1, crit: .08, c: 0xffc85a, g: 0x7a2f22, e: .5 },
  eco: { slot: 'arma', h2: 1, k: 'mandoble', n: 'Filo del Eco', t: 4, atk: 38, spd: 1, reach: .5, crit: .12, c: 0xb79cff, g: 0x2a2440, e: .8 },

  caza: { slot: 'arco', k: 'arco', n: 'Arco de caza', t: 1, atk: 13, spd: 1, c: 0x7a4a2a, g: 0xc9b48a },
  largo: { slot: 'arco', k: 'arco', n: 'Arco largo', t: 2, atk: 18, spd: .95, c: 0x9a6a35, g: 0xd0a045 },
  huesos: { slot: 'arco', k: 'arco', n: 'Arco de huesos', t: 3, atk: 22, spd: 1.15, crit: .08, c: 0xe2d9c0, g: 0x8a2f2a },
  lunar: { slot: 'arco', k: 'arco', n: 'Arco lunar', t: 4, atk: 30, spd: 1.25, crit: .12, c: 0x8fb8ff, g: 0xe9f1ff, e: .5 },

  tabla: { slot: 'escudo', k: 'redondo', n: 'Escudo de tablas', t: 0, def: 2, blk: .55, c: 0x7a4a2a, g: 0x5d6673 },
  hierro: { slot: 'escudo', k: 'cometa', n: 'Escudo de hierro', t: 1, def: 4, blk: .7, c: 0x5b3f33, g: 0x9aa4ad },
  guardian: { slot: 'escudo', k: 'torre', n: 'Escudo guardián', t: 2, def: 7, blk: .8, c: 0x35507a, g: 0xd0a045 },
  dragon: { slot: 'escudo', k: 'cometa', n: 'Escama de dragón', t: 3, def: 10, blk: .88, c: 0x9a2a2a, g: 0xd9a441 },
  aurora: { slot: 'escudo', k: 'torre', n: 'Égida aurora', t: 4, def: 14, blk: .95, hp: 20, c: 0x4c3f8a, g: 0xbfa9ff, e: .5 },

  cuero: { slot: 'armadura', k: 'cuero', n: 'Cuero curtido', t: 1, def: 4, hp: 8, c: 0x7a4a2a, g: 0x4a2f20 },
  malla: { slot: 'armadura', k: 'malla', n: 'Cota de malla', t: 2, def: 8, hp: 15, c: 0x77828e, g: 0x4c5561 },
  placas: { slot: 'armadura', k: 'placas', n: 'Placas carmesí', t: 3, def: 13, hp: 25, c: 0x8f2b2b, g: 0xd0a045 },
  alquimista: { slot: 'armadura', k: 'cuero', n: 'Manto del alquimista', t: 3, def: 9, hp: 45, c: 0x3f6b3a, g: 0xb9d64a },
  vacio: { slot: 'armadura', k: 'placas', n: 'Coraza del vacío', t: 4, def: 19, hp: 45, c: 0x3a2f5e, g: 0xb79cff, e: .4 },

  capucha: { slot: 'casco', k: 'capucha', n: 'Capucha de viaje', t: 1, def: 2, crit: .04, c: 0x4a4f63 },
  yelmo: { slot: 'casco', k: 'yelmo', n: 'Yelmo de hierro', t: 2, def: 5, c: 0x8a95a1, g: 0x5b6570 },
  cuernos: { slot: 'casco', k: 'cuernos', n: 'Casco con cuernos', t: 2, def: 4, atk: 2, c: 0x6d7681, g: 0xe2d9c0 },
  corona: { slot: 'casco', k: 'corona', n: 'Corona del Rey Óseo', t: 3, def: 7, atk: 4, c: 0xd9a441, g: 0xb8322c },

  colmillo: { slot: 'amuleto', k: 'amuleto', n: 'Colmillo de murciélago', t: 1, crit: .05, c: 0xe2d9c0, g: 0x7a4a2a },
  brasa: { slot: 'amuleto', k: 'amuleto', n: 'Brasa eterna', t: 2, atk: 4, c: 0xff7a2a, g: 0x5d6673, e: 1 },
  corazon: { slot: 'amuleto', k: 'amuleto', n: 'Corazón de piedra', t: 3, hp: 40, c: 0xd6483c, g: 0x5d6673, e: .5 },
  luna: { slot: 'amuleto', k: 'amuleto', n: 'Lágrima de luna', t: 3, regen: 1, c: 0x8fd0ff, g: 0xe9f1ff, e: .8 },
};
// Forja: dos piezas de protección iguales se funden en una mejor, hasta dos niveles.
export const FORGE = ['armadura', 'casco', 'escudo'];
const tone = (c, k, add) => [16, 8, 0].reduce((n, q) => n | Math.min(255, Math.round((c >> q & 255) * k + add)) << q, 0);
for (const [id, i] of Object.entries(ITEMS)) if (FORGE.includes(i.slot)) for (const lv of [1, 2]) {
  const k = lv === 1 ? 1.4 : 2; ITEMS[id + '+' + lv] = { ...i, base: id, fg: lv, n: `${i.n} +${lv}`, t: Math.min(4, i.t + lv), def: Math.ceil(i.def * k + lv), hp: Math.round((i.hp || 0) * k + lv * 8), ...(i.crit ? { crit: i.crit + lv * .02 } : {}), ...(i.atk ? { atk: i.atk + lv * 2 } : {}), ...(i.blk ? { blk: Math.min(.97, i.blk + lv * .04) } : {}), c: lv === 1 ? tone(i.c, 1.18, 14) : tone(i.c, .62, 8), g: lv === 1 ? 0xe2b04a : 0xf0cf7a };
}
export const canForge = id => FORGE.includes(ITEMS[id]?.slot) && (ITEMS[id].fg || 0) < 2;
export const forgeInto = id => (ITEMS[id].base || id) + '+' + ((ITEMS[id].fg || 0) + 1);
export const SLOTS = [['arma', 'Arma'], ['arco', 'Arco'], ['escudo', 'Escudo'], ['armadura', 'Armadura'], ['casco', 'Casco'], ['amuleto', 'Amuleto']];
export const RARITY = ['Común', 'Bueno', 'Raro', 'Épico', 'Legendario'];
export const RCOL = ['#a89f94', '#7fb069', '#5aa0dc', '#c07ae0', '#f0a23a'];
export const LOOT = [['soldado', 'daga', 'hierro', 'cuero', 'capucha', 'colmillo'], ['hacha', 'lanza', 'largo', 'guardian', 'malla', 'yelmo', 'cuernos', 'brasa'], ['carmesi', 'venenosa', 'huesos', 'dragon', 'placas', 'corazon', 'luna']];

// La historia: el Señor Oscuro se llevó a la familia del héroe; cada carcelero guarda a uno.
// Todo lo que se dice en el juego va en octosílabos con rima.
export const FAMILY = [
  { id: 'fam0', boss: 'reyoseo', n: 'Inés', rel: 'tu hermana', av: { sex: 'm', cls: 'montaraz', hair: 1, style: 'coleta', beard: 'no', cloth: 3, plain: 1 }, d: 'Caza al alba con la brisa\ny su flecha nunca avisa.', say: 'El Rey guardó bajo llave\nmi buen arco cazador:\nllega adonde nadie cabe\ny despierta el resplandor.\n\nMamá está al este, en el frío,\ndonde un caldero borbota;\nsácala de ese extravío:\ndale al gran Limo derrota.' },
  { id: 'fam1', boss: 'granlimo', n: 'Mara', rel: 'tu madre', av: { sex: 'm', cls: 'sombra', hair: 4, style: 'mono', beard: 'no', cloth: 4, plain: 1, eyes: 3, old: 1 }, d: 'Sabe la hierba que sana\ny la que quema, tirana.', say: 'Morvo quiso mi veneno\ny yo le escondí una hoguera:\nunta tus flechas de lleno,\nque arda la seda embustera.\n\nTu padre está en el Abismo,\noigo de noche su mazo:\nbaja, que tu brazo mismo\nle debe ya un buen abrazo.' },
  { id: 'fam2', boss: 'gorrak', n: 'Bruno', rel: 'tu padre', av: { sex: 'h', cls: 'montaraz', hair: 4, style: 'mono', beard: 'corta', cloth: 0, plain: 1, eyes: 1, old: 1 }, d: 'Levantó con sus maderos\nmedia aldea y dos graneros.', say: 'Me hizo forjar estas rejas\ny yo le clavé un engaño:\nmuros con grietas y viejas\njuntas flojas desde antaño.\n\nToma el mazo, dales duro;\nTeo está arriba, con Él.\nTráelo del lado oscuro,\nque tu madre hace pastel.' },
  { id: 'fam3', boss: 'eco', n: 'Teo', rel: 'tu hermano pequeño', av: { sex: 'h', cls: 'sombra', hair: 1, style: 'corto', beard: 'no', cloth: 5, plain: 1, kid: 1, eyes: 1 }, d: 'Siete años, dientes de leche,\ny no hay sombra que lo aceche.', say: '¡No lloré! Bueno, un poquito.\nEl Eco usaba mi voz\ny te llamaba bajito\npara cansarte veloz.\n\nLe dije: «Nadie te escucha»,\ny me tapé los oídos.\n¡Qué bien que acabó la lucha!\n¿Volvemos a casa, unidos?' },
];
/* Intro en verso: cuartetas de octosílabos con rima cruzada. Las escenas están en intro.js y la voz en audio/. */
export const STORY = [
  ['En Valdebrasa, tu aldea,', 'cantaba el fuego en la casa;', 'tu padre el cedro moldea,', 'tu madre hierbas amasa.'],
  ['Inés cazaba en la bruma', 'con una flecha certera;', 'Teo saltaba cual pluma', 'con su espada de madera.'],
  ['Mas una noche sin luna', 'la piedra habló en su guarida:', 'era El Eco, voz ninguna,', 'ladrón de nombre y de vida.'],
  ['Sopló, y murieron las lumbres;', 'entró sin tocar la puerta,', 'y un grito subió a las cumbres', 'desde tu casa desierta.'],
  ['Pues cuatro voces hermanas', 'rompen la piedra que habita:', 'tres dio a sus bestias tiranas,', 'guardó la más pequeñita.'],
  ['El Rey de Huesos a Inés,', 'Morvo a tu madre en su charca,', 'Gorrak a Bruno a sus pies,', 'y El Eco a Teo en un arca.'],
  ['Bajaste solo al encierro', 'y hallaste en la celda fría', 'una espada, viejo hierro,', 'y una antorcha que aún ardía.'],
  ['Ponte de pie, que te llaman', 'cuatro voces en la hondura;', 'corazones que se inflaman', 'no temen la noche oscura.'],
];

export const TOOLS = {
  antorcha: { n: 'Antorcha', d: 'Una mano para el fuego,\notra para espada o escudo;\narco y mandoble, hasta luego:\npiden dos manos, no dudo.' },
  arco: { n: 'Arco', d: 'Tensa el arco, suelta el dedo,\ny el cristal que duerme quedo\ncanta al golpe de tu flecha\ny te abre nueva brecha.' },
  fuego: { n: 'Flechas de fuego', d: 'Quema sedas y maleza,\nda al brasero su cabeza;\ncambia de punta a tu antojo:\nuna gris y otra en rojo.' },
  gancho: { n: 'Gancho', d: 'Mira el poste de la argolla,\nataca y la cuerda enrolla:\ncruzarás de un solo vuelo\nel vacío, lava o hielo.' },
  martillo: { n: 'Martillo rompemuros', d: 'Muro que muestre una grieta\na tu mazo se sujeta:\ngolpéalo sin cuidado\ny verás el otro lado.' },
};

// Paletas por zona: piedra, luz ambiente y color de antorcha.
export const ZONES = {
  azul: { n: 'Salón Hundido', wall: 0x6f83a6, wall2: 0x5a6c90, floor: 0x7488ab, floor2: 0x64779c, trim: 0x8d9cbb, sky: 0x4f86e0, gnd: 0x25346e, sun: 0x86b2ff, fog: 0x0a1230, torch: 0xff9a45, amb: 1.25, si: 1.7, cloth: 0x2b2f55 },
  rojo: { n: 'Cripta Carmesí', wall: 0x8f6a6e, wall2: 0x7a565d, floor: 0x9a7377, floor2: 0x875f66, trim: 0xab8586, sky: 0xb8627c, gnd: 0x4a2a48, sun: 0xffa48c, fog: 0x1d0a18, torch: 0xffa04a, amb: 1.15, si: 1.4, cloth: 0xc02a26 },
  verde: { n: 'Laboratorio de Morvo', wall: 0x7c9160, wall2: 0x67804e, floor: 0x86996a, floor2: 0x748a5a, trim: 0x93a676, sky: 0x8fc05a, gnd: 0x2c3a34, sun: 0xcdf08a, fog: 0x0b1610, torch: 0xffc05a, amb: 1.1, si: 1.4, cloth: 0x3a5a2a },
  madera: { n: 'Abismo de Tablas', wall: 0x5a4038, wall2: 0x4a332e, floor: 0xa9825a, floor2: 0x8d6a48, trim: 0x6b4a33, sky: 0xa0623c, gnd: 0x2a1820, sun: 0xffb060, fog: 0x120a0c, torch: 0xffa040, amb: 1.0, si: 1.6, cloth: 0x7a4a2a },
  morado: { n: 'Santuario del Eco', wall: 0x77709a, wall2: 0x635c86, floor: 0x8079a2, floor2: 0x6d6690, trim: 0x968fb8, sky: 0x8a72e8, gnd: 0x231a48, sun: 0xb8a0ff, fog: 0x110c26, torch: 0xffb860, amb: 1.2, si: 1.5, cloth: 0x4c3f8a },
  // calabozos de los jefes
  osario: { n: 'Necrópolis del Rey', wall: 0xb5a98e, wall2: 0x9a8d74, floor: 0x8c8272, floor2: 0x776d5f, trim: 0xcdbf9f, sky: 0x8fa0b8, gnd: 0x2b2420, sun: 0xd8d2b8, fog: 0x12100f, torch: 0xffa850, amb: .8, si: 1.0, cloth: 0x8f2222 },
  pantano: { n: 'Ciénaga de Morvo', wall: 0x6a6a52, wall2: 0x565844, floor: 0x857456, floor2: 0x6e6248, trim: 0x8a7a4e, sky: 0x9cc88a, gnd: 0x1d3a3c, sun: 0xf0ffc0, fog: 0x0d2016, torch: 0xd6ff6a, amb: 1.25, si: 1.3, cloth: 0x4a6a2a, liq: [0x56a028, 0x63ae30, 0x4b9224] },
  fragua: { n: 'Fragua de Gorrak', wall: 0x54484c, wall2: 0x42383e, floor: 0x635558, floor2: 0x50454a, trim: 0x7a6a64, sky: 0xd0603a, gnd: 0x4a1a10, sun: 0xff9a5a, fog: 0x1c0a06, torch: 0xff7a2a, amb: 1.05, si: 1.25, cloth: 0xa8481a },
  vacio: { n: 'Silencio del Eco', wall: 0x6a5f9a, wall2: 0x544a82, floor: 0x8f86c0, floor2: 0x766da8, trim: 0xb0a6e0, sky: 0x9a84ff, gnd: 0x1a1040, sun: 0xd0c0ff, fog: 0x0a0620, torch: 0xc08aff, amb: 1.3, si: 1.5, cloth: 0x6a4ad0 },
  piedra: { n: 'La Celda', wall: 0x8a8076, wall2: 0x766c64, floor: 0x958a7e, floor2: 0x82786d, trim: 0xa39888, sky: 0x8a8296, gnd: 0x2a2232, sun: 0xffd9a0, fog: 0x100c12, torch: 0xffa040, amb: .85, si: 1.1, cloth: 0x6b3a2a },
};

export const ENEMIES = {
  esqueleto: { n: 'Esqueleto', rig: 'esqueleto', hp: 34, atk: 9, spd: 3.1, r: .4, range: 1.7, wind: .5, cd: 1.3, xp: 12, sight: 13 },
  arquero: { n: 'Arquero óseo', rig: 'arquero', hp: 26, atk: 8, spd: 2.7, r: .4, range: 11, keep: 6, wind: .75, cd: 2, xp: 14, sight: 15, shot: 'flecha' },
  limo: { n: 'Limo', rig: 'limo', hp: 28, atk: 8, spd: 2.5, r: .5, range: 1.5, wind: .4, cd: 1.4, xp: 10, sight: 11 },
  murcielago: { n: 'Murciélago', rig: 'murcielago', hp: 16, atk: 6, spd: 4.3, r: .35, range: 1.4, wind: .3, cd: 1.2, xp: 8, sight: 13, fly: 1.3 },
  arana: { n: 'Araña de cripta', rig: 'arana', hp: 30, atk: 10, spd: 3.9, r: .5, range: 1.7, wind: .35, cd: 1.3, xp: 14, sight: 12 },
  trasgo: { n: 'Trasgo', rig: 'trasgo', hp: 42, atk: 13, spd: 3.8, r: .38, range: 1.7, wind: .4, cd: 1.1, xp: 18, sight: 14 },
  guardia: { n: 'Guardia vacío', rig: 'guardia', hp: 74, atk: 17, spd: 2.9, r: .45, range: 2, wind: .6, cd: 1.3, xp: 30, sight: 14 },
  acolito: { n: 'Acólito', rig: 'acolito', hp: 44, atk: 14, spd: 2.6, r: .4, range: 12, keep: 6, wind: .8, cd: 2.2, xp: 26, sight: 15, shot: 'orbe' },

  reyoseo: { n: 'Rey Óseo', t: 'Señor de la Cripta', q: 'Buen tino tiene tu hermana;\nhoy su arco cuelga en mi muro.\nNo verás otra mañana:\nserás hueso, te lo juro.', rig: 'reyoseo', boss: 1, hp: 340, atk: 17, spd: 3, r: .8, range: 2.9, wind: .6, cd: 1.1, xp: 150, sight: 60, moves: ['tajo', 'tajo', 'salto', 'invoca'], add: 'esqueleto' },
  granlimo: { n: 'Morvo', t: 'El Gran Limo', q: 'Tu madre no me destila\nni una gota de veneno;\ntú, con tu sangre tranquila,\npondrás mi caldero lleno.', rig: 'granlimo', boss: 1, hp: 470, atk: 19, spd: 2.9, r: 1.3, range: 2.6, wind: .5, cd: 1.2, xp: 220, sight: 60, moves: ['salto', 'rafaga', 'salto', 'invoca'], add: 'limo', shot: 'limo' },
  gorrak: { n: 'Gorrak', t: 'Carpintero del Abismo', q: '¿Vienes buscando a tu viejo?\n¡Él mismo forjó la reja!\nVoy a curtir tu pellejo\ny a clavarlo en mi bandeja.', rig: 'gorrak', boss: 1, hp: 620, atk: 24, spd: 3.1, r: .95, range: 3, wind: .65, cd: 1.1, xp: 320, sight: 60, moves: ['tajo', 'carga', 'salto', 'rafaga'], shot: 'roca' },
  eco: { n: 'El Eco', t: 'El Señor Oscuro', q: 'Teo me prestó su acento;\nyo quiero ahora tu canto.\nCuanto digas, yo lo miento;\ncuanto calles, yo lo espanto.', rig: 'eco', boss: 1, hp: 820, atk: 24, spd: 3, r: .7, range: 13, keep: 5, wind: .7, cd: 1, xp: 600, sight: 60, moves: ['rafaga', 'telep', 'anillo', 'invoca', 'rafaga'], add: 'guardia', shot: 'orbe', shield: 1 },
};

export const ACH = [
  ['avatar', 'Nace un héroe', 'Elige rostro y destino:\nahí comienza el camino.'],
  ['sangre', 'Primera sangre', 'El primero que se planta\ny ya nunca se levanta.'],
  ['cazador', 'Cazador de monstruos', 'Cincuenta bestias caídas\npor tus manos decididas.', 50],
  ['cofre', '¿Qué habrá dentro?', 'Abres tu primera tapa:\nningún tesoro se escapa.'],
  ['oculto', 'Ojo de lince', 'Tras el muro que mentía,\nun tesoro se escondía.'],
  ['ocultos', 'Nada se me escapa', 'Nueve cofres, nueve engaños,\nescondidos hace años.', 9],
  ['arco', 'Buena puntería', 'Tu flecha besa el cristal\ny lo enciende, puntual.'],
  ['acertijo', 'Sol, mar y noche', 'Sol y mar y noche en fila:\nla bodega no vacila.'],
  ['reloj', 'Contra el reloj', 'Dos gemelos despertados\ncon los pulsos bien contados.'],
  ['fuego', 'Manos calientes', 'Tres braseros del Abismo\nhas prendido por ti mismo.'],
  ['luz', 'Hágase la luz', 'Una sala que era hollín\nve tu lumbre y ve su fin.'],
  ['nombres', 'Bien leído', 'Leíste nombre por nombre\nsin que el cráneo se te asombre.'],
  ['yesca', 'Pies de lumbre', 'Por la Sima, a pura llama,\ncruzas puentes que ella trama.'],
  ['regreso', 'Yo ya estuve aquí', 'Vuelves por donde viniste\ny abres lo que no pudiste.'],
  ['rey', 'Larga vida al rey', 'El Rey de Huesos se inclina:\nsu reinado aquí termina.'],
  ['limo', 'Limpieza profunda', 'Morvo es charco, Morvo es nada:\nqueda limpia la morada.'],
  ['gorrak', 'Madera seca', 'Gorrak cae con su martillo\ncomo un tronco sin cuchillo.'],
  ['eco', 'Silencio', 'Calla El Eco, calla el monte:\namanece el horizonte.'],
  ['familia', 'Todos en casa', 'Cuatro voces en la mesa:\nhas cumplido tu promesa.'],
  ['forja', 'Al rojo vivo', 'Dos en una, al rojo vivo:\nforjas hierro más altivo.'],
  ['campo', 'Bajo techo', 'Siete hogueras encontradas,\nsiete noches descansadas.', 7],
  ['intacto', 'Intocable', 'Cae un jefe, y ni un rasguño\nte ha dejado con su puño.'],
  ['equipo', 'De punta en blanco', 'Seis espacios, seis de gala:\nentras bien en toda sala.'],
  ['legendario', 'Leyenda viva', 'Una pieza de leyenda\npara quien la fama entienda.'],
  ['versus', 'El último en pie', 'Todos caen, sigues vivo:\nel laberinto es cautivo.'],
  ['duelista', 'Duelista', 'Diez rivales derrotados\nen los muros encantados.', 10],
];
