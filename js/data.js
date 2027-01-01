// Datos del juego: clases, objetos, enemigos, zonas y logros.
export const CLASSES = {
  caballero: { n: 'Caballero', hero: 'Sir Aldric', d: 'Más vida. Bastión: te vuelves invulnerable 3 s y te curas.', hp: 25, atk: 0, def: 4, spd: 0, crit: 0, sk: 'Bastión', main: 0x5c6d78, alt: 0x8d99a6, trim: 0xc9a54a },
  enano: { n: 'Enano', hero: 'Brom', d: 'Más defensa. Terremoto: golpea y aturde a todo lo que te rodea.', hp: 15, atk: 1, def: 7, spd: -.25, crit: 0, sk: 'Terremoto', main: 0x99693a, alt: 0x4b5a66, trim: 0xd0a045 },
  runico: { n: 'Rúnico', hero: 'Velmar', d: 'Pociones más fuertes. Runas: cinco proyectiles que persiguen.', hp: 0, atk: 1, def: 0, spd: 0, crit: .04, sk: 'Runas', main: 0x46407a, alt: 0xe4dfd0, trim: 0xd0a045 },
  montaraz: { n: 'Montaraz', hero: 'Lyra', d: 'Más daño con flechas. Lluvia: abanico de siete flechas.', hp: 5, atk: 0, def: 1, spd: .25, crit: .05, sk: 'Lluvia', main: 0x87875a, alt: 0x6b4526, trim: 0xb58a4a },
  sombra: { n: 'Sombra', hero: 'Nyx', d: 'Más velocidad y críticos. Paso oscuro: atraviesa enemigos.', hp: 0, atk: 1, def: 0, spd: .5, crit: .1, sk: 'Paso oscuro', main: 0x5b4676, alt: 0x3a2f45, trim: 0xb23a3a },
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
export const FAMILY = [
  { id: 'fam0', boss: 'reyoseo', n: 'Inés', rel: 'tu hermana', av: { sex: 'm', cls: 'montaraz', hair: 1, style: 'coleta', beard: 'no', cloth: 3, plain: 1 }, d: 'Caza al alba y nunca falla un tiro.', say: 'Sabía que vendrías. El Rey me quitó el arco y lo guardó en su cofre. Con él alcanzarás lo que la mano no toca. Mamá está al este, donde hierve el caldero.' },
  { id: 'fam1', boss: 'granlimo', n: 'Mara', rel: 'tu madre', av: { sex: 'm', cls: 'sombra', hair: 4, style: 'mono', beard: 'no', cloth: 4, plain: 1 }, d: 'Boticaria. Sabe qué cura y qué quema.', say: 'Morvo quería que destilara su veneno. En su lugar le escondí fuego: úntalo en tus flechas. Tu padre está abajo, en el Abismo. Por las noches lo oigo martillar.' },
  { id: 'fam2', boss: 'gorrak', n: 'Bruno', rel: 'tu padre', av: { sex: 'h', cls: 'montaraz', hair: 4, style: 'mono', beard: 'corta', cloth: 0, plain: 1 }, d: 'Carpintero. Levantó media aldea.', say: 'Gorrak me obligó a construir sus rejas, pero dejé flojos los muros que importaban. Usa el mazo en las grietas. Teo está arriba, con Él. Tráelo a casa.' },
  { id: 'fam3', boss: 'eco', n: 'Teo', rel: 'tu hermano pequeño', av: { sex: 'h', cls: 'sombra', hair: 1, style: 'corto', beard: 'no', cloth: 5, plain: 1, kid: 1 }, d: 'Siete años y ningún miedo a la oscuridad.', say: '¡No lloré! Bueno, un poco. El Eco decía tu nombre con mi voz para que te rindieras. Le dije que no te conocía. ¿Nos vamos a casa?' },
];
/* Intro en verso: cuartetas de octosílabos con rima en los pares. Las escenas están en intro.js. */
export const STORY = [
  ['En Valdebrasa, tu aldea,', 'cantaba el fuego en la casa;', 'tu padre labraba cedro,', 'tu madre hervía sus plantas.'],
  ['Inés cazaba en el alba', 'y Teo, siempre a tu espalda,', 'con una espada de palo', 'juraba guardar tu casa.'],
  ['Mas una noche sin luna', 'la piedra habló bajo el monte:', 'El Eco, Señor Oscuro,', 'que roba voces y nombres.'],
  ['Apagó todas las lumbres,', 'y entró sin romper la puerta;', 'cuando quisiste gritarles,', 'tu casa estaba desierta.'],
  ['Cuatro voces de una sangre', 'pueden abrir su prisión:', 'tres repartió entre sus monstruos', 'y la más niña guardó.'],
  ['El Rey de huesos a Inés,', 'Morvo a tu madre en su charca,', 'Gorrak encierra a tu padre', 'y El Eco a Teo en su jaula.'],
  ['Bajaste solo a buscarlos,', 'caíste en la celda fría;', 'quedó una espada oxidada,', 'quedó una antorcha encendida.'],
  ['Ponte de pie, que te esperan', 'cuatro voces, una casa.', 'Nadie apaga las antorchas', 'mientras tú guardes la llama.'],
];

export const TOOLS = {
  antorcha: { n: 'Antorcha', d: 'Sácala y guárdala con G. Ocupa una mano: con la otra llevas un arma o el escudo (X para cambiar). Ni arcos ni armas a dos manos.' },
  arco: { n: 'Arco', d: 'Mantén el botón de arco para apuntar y suelta para disparar. Activa cristales.' },
  fuego: { n: 'Flechas de fuego', d: 'Queman telarañas y encienden braseros. Cambia de flecha con T.' },
  gancho: { n: 'Gancho', d: 'Interactúa cerca de un poste con anilla para cruzar el vacío.' },
  martillo: { n: 'Martillo rompemuros', d: 'Golpea los muros agrietados para abrirlos.' },
};

// Paletas por zona: piedra, luz ambiente y color de antorcha.
export const ZONES = {
  azul: { n: 'Salón Hundido', wall: 0x6f83a6, wall2: 0x5a6c90, floor: 0x7488ab, floor2: 0x64779c, trim: 0x8d9cbb, sky: 0x4f86e0, gnd: 0x25346e, sun: 0x86b2ff, fog: 0x0a1230, torch: 0xff9a45, amb: 1.25, si: 1.7, cloth: 0x2b2f55 },
  rojo: { n: 'Cripta Carmesí', wall: 0x8f6a6e, wall2: 0x7a565d, floor: 0x9a7377, floor2: 0x875f66, trim: 0xab8586, sky: 0xb8627c, gnd: 0x4a2a48, sun: 0xffa48c, fog: 0x1d0a18, torch: 0xffa04a, amb: 1.15, si: 1.4, cloth: 0xc02a26 },
  verde: { n: 'Laboratorio de Morvo', wall: 0x7c9160, wall2: 0x67804e, floor: 0x86996a, floor2: 0x748a5a, trim: 0x93a676, sky: 0x8fc05a, gnd: 0x2c3a34, sun: 0xcdf08a, fog: 0x0b1610, torch: 0xffc05a, amb: 1.1, si: 1.4, cloth: 0x3a5a2a },
  madera: { n: 'Abismo de Tablas', wall: 0x5a4038, wall2: 0x4a332e, floor: 0xa9825a, floor2: 0x8d6a48, trim: 0x6b4a33, sky: 0xa0623c, gnd: 0x2a1820, sun: 0xffb060, fog: 0x120a0c, torch: 0xffa040, amb: 1.0, si: 1.6, cloth: 0x7a4a2a },
  morado: { n: 'Santuario del Eco', wall: 0x77709a, wall2: 0x635c86, floor: 0x8079a2, floor2: 0x6d6690, trim: 0x968fb8, sky: 0x8a72e8, gnd: 0x231a48, sun: 0xb8a0ff, fog: 0x110c26, torch: 0xffb860, amb: 1.2, si: 1.5, cloth: 0x4c3f8a },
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

  reyoseo: { n: 'Rey Óseo', t: 'Señor de la Cripta', q: 'Tu hermana apunta bien.\nLástima que ya no tenga arco.', rig: 'reyoseo', boss: 1, hp: 340, atk: 17, spd: 3, r: .8, range: 2.9, wind: .6, cd: 1.1, xp: 150, sight: 60, moves: ['tajo', 'tajo', 'salto', 'invoca'], add: 'esqueleto' },
  granlimo: { n: 'Morvo', t: 'El Gran Limo', q: 'Tu madre no quiere destilar para mí.\nTal vez contigo en el caldero…', rig: 'granlimo', boss: 1, hp: 470, atk: 19, spd: 2.9, r: 1.3, range: 2.6, wind: .5, cd: 1.2, xp: 220, sight: 60, moves: ['salto', 'rafaga', 'salto', 'invoca'], add: 'limo', shot: 'limo' },
  gorrak: { n: 'Gorrak', t: 'Carpintero del Abismo', q: '¿Buscas a tu padre?\n¡Él mismo hizo las rejas!', rig: 'gorrak', boss: 1, hp: 620, atk: 24, spd: 3.1, r: .95, range: 3, wind: .65, cd: 1.1, xp: 320, sight: 60, moves: ['tajo', 'carga', 'salto', 'rafaga'], shot: 'roca' },
  eco: { n: 'El Eco', t: 'El Señor Oscuro', q: 'Teo me prestó su voz.\nAhora quiero la tuya.', rig: 'eco', boss: 1, hp: 820, atk: 24, spd: 3, r: .7, range: 13, keep: 5, wind: .7, cd: 1, xp: 600, sight: 60, moves: ['rafaga', 'telep', 'anillo', 'invoca', 'rafaga'], add: 'guardia', shot: 'orbe', shield: 1 },
};

export const ACH = [
  ['avatar', 'Nace un héroe', 'Crea tu avatar.'],
  ['sangre', 'Primera sangre', 'Derrota a tu primer enemigo.'],
  ['cazador', 'Cazador de monstruos', 'Derrota a 50 enemigos.', 50],
  ['cofre', '¿Qué habrá dentro?', 'Abre tu primer cofre.'],
  ['oculto', 'Ojo de lince', 'Encuentra un cofre oculto.'],
  ['ocultos', 'Nada se me escapa', 'Encuentra los 9 cofres ocultos.', 9],
  ['arco', 'Buena puntería', 'Activa un cristal con una flecha.'],
  ['acertijo', 'Sol, mar y noche', 'Resuelve el acertijo de los tres cristales.'],
  ['reloj', 'Contra el reloj', 'Activa los dos cristales gemelos a tiempo.'],
  ['fuego', 'Manos calientes', 'Enciende los tres braseros del Abismo.'],
  ['luz', 'Hágase la luz', 'Ilumina tu primera sala a oscuras.'],
  ['nombres', 'Bien leído', 'Enciende los hachones de los Nombres sin despertar a la calavera.'],
  ['yesca', 'Pies de lumbre', 'Cruza la Sima de Yesca sobre puentes de luz.'],
  ['regreso', 'Yo ya estuve aquí', 'Abre un camino bloqueado de una zona anterior.'],
  ['rey', 'Larga vida al rey', 'Derrota al Rey Óseo.'],
  ['limo', 'Limpieza profunda', 'Derrota a Morvo, el Gran Limo.'],
  ['gorrak', 'Madera seca', 'Derrota a Gorrak.'],
  ['eco', 'Silencio', 'Derrota a El Eco, el Señor Oscuro.'],
  ['familia', 'Todos en casa', 'Rescata a tu familia del Señor Oscuro.'],
  ['forja', 'Al rojo vivo', 'Forja tu primera pieza mejorada.'],
  ['campo', 'Bajo techo', 'Descubre 8 campamentos.', 8],
  ['intacto', 'Intocable', 'Derrota a un jefe sin recibir daño.'],
  ['equipo', 'De punta en blanco', 'Llena los seis espacios de equipo.'],
  ['legendario', 'Leyenda viva', 'Consigue un objeto legendario.'],
  ['versus', 'El último en pie', 'Gana una partida Versus.'],
  ['duelista', 'Duelista', 'Elimina a 10 rivales en Versus.', 10],
];
