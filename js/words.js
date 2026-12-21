// Rijeci, kategorije i recenice na tri jezika + veza na obiteljske slike.
import { CATS, WORDS, ASK, PLEASE, YUM } from './data.gen.js';
import { photos, state } from './store.js';

export const LANGS = {
  hr: { name: 'Hrvatski', flag: '🇭🇷' },
  en: { name: 'English', flag: '🇬🇧' },
  de: { name: 'Deutsch', flag: '🇩🇪' },
};

const CAT_NAMES = {
  animals: ['Životinje', 'Animals', 'Tiere'], colors: ['Boje', 'Colours', 'Farben'], numbers: ['Brojevi', 'Numbers', 'Zahlen'],
  fruit: ['Voće', 'Fruit', 'Obst'], shapes: ['Oblici', 'Shapes', 'Formen'], body: ['Tijelo', 'Body', 'Körper'],
  family: ['Obitelj', 'Family', 'Familie'], vehicles: ['Vozila', 'Vehicles', 'Fahrzeuge'], food: ['Hrana', 'Food', 'Essen'],
  clothes: ['Odjeća', 'Clothes', 'Kleidung'], weather: ['Vrijeme', 'Weather', 'Wetter'], home: ['Dom', 'Home', 'Zuhause'],
  toys: ['Igračke', 'Toys', 'Spielzeug'], feelings: ['Osjećaji', 'Feelings', 'Gefühle'], actions: ['Što radimo', 'What we do', 'Was wir tun'],
  outside: ['Vani', 'Outside', 'Draußen'], meals: ['Obroci', 'Meals', 'Mahlzeiten'], places: ['Mjesta', 'Places', 'Orte'],
  table: ['Stol', 'At the table', 'Am Tisch'], schoolkit: ['U školi', 'At school', 'In der Schule'],
};
const LI = { hr: 0, en: 1, de: 2 };

export const cats = CATS.map((c) => ({ ...c, items: c.items.map((i) => ({ ...i, cat: c.id })) }));
export const catName = (id, lang) => (CAT_NAMES[id] || [id, id, id])[LI[lang] ?? 0];
export const cat = (id) => cats.find((c) => c.id === id);

const EXTRA = [
  { id: 'broccoli', emoji: '🥦', cat: 'veg' }, { id: 'cucumber', emoji: '🥒', cat: 'veg' }, { id: 'greenApple', emoji: '🍏', cat: 'fruit2' },
  { id: 'eggplant', emoji: '🍆', cat: 'veg' }, { id: 'blueberries', emoji: '🫐', cat: 'fruit2' }, { id: 'panda', emoji: '🐼', cat: 'animals2' },
  { id: 'unicorn', emoji: '🦄', cat: 'animals2' }, { id: 'bottle', emoji: '🍼', cat: 'things' }, { id: 'shoe', emoji: '👟', cat: 'things' },
];

export const ITEMS = {};
cats.forEach((c) => c.items.forEach((i) => { ITEMS[i.id] = i; }));
EXTRA.forEach((i) => { ITEMS[i.id] = i; });

/** Stavke koje imaju sliku (emoji) — pogodne za vecinu igara. */
export const emojiItems = (catIds) => {
  const list = catIds ? cats.filter((c) => catIds.includes(c.id)) : cats;
  return list.flatMap((c) => c.items).filter((i) => i.emoji);
};
export const item = (id) => ITEMS[id];
export const label = (id, lang) => (WORDS[lang] && WORDS[lang][id]) || WORDS.hr[id] || id;
export const askText = (id, lang) => (ASK[lang] && ASK[lang][id]) || `${label(id, lang)}?`;
export const pleaseText = (id, lang) => (PLEASE[lang] && PLEASE[lang][id]) || `${label(id, lang)}!`;
export const hasPlease = (id, lang) => !!(PLEASE[lang] && PLEASE[lang][id]);
export const yumText = (id, lang) => (YUM[lang] && YUM[lang][id]) || label(id, lang);

export const PHRASES = {
  hr: { hello: 'Bok!', praise: ['Bravo!', 'Super!', 'Odlično!', 'Tako je!', 'Svaka čast!', 'Juhu!'], tryAgain: ['Pokušaj opet!', 'Skoro! Hajde još jednom.', 'Možeš ti to!'],
    learn: 'Učimo!', play: 'Igramo!', listen: 'Slušaj!', memory: 'Pronađi parove!', balloons: 'Pucaj balone!', feed: 'Nahrani životinju!', color: 'Oboji sliku!',
    sticker: 'Nova naljepnica!', album: 'Tvoje naljepnice!', locked: 'Prvo ovu!', lessonDone: 'Lekcija gotova! Bravo!', goal: 'Dnevni cilj! Bravo!', chest: 'Škrinja s blagom!', yum: 'Fino!' },
  en: { hello: "Hello! Let's play!", praise: ['Great job!', 'Well done!', 'Yes!', 'Super!', 'Lovely!', 'Hooray!'], tryAgain: ['Try again!', 'Almost! Have another go.', 'You can do it!'],
    learn: "Let's learn!", play: "Let's play!", listen: 'Listen!', memory: 'Find the pairs!', balloons: 'Pop the balloons!', feed: 'Feed the animal!', color: 'Colour the picture!',
    sticker: 'A new sticker!', album: 'Your stickers!', locked: 'This one first!', lessonDone: 'Lesson complete!', goal: 'Daily goal done!', chest: 'A treasure chest!', yum: 'Yummy!' },
  de: { hello: 'Hallo!', praise: ['Super!', 'Toll!', 'Klasse!', 'Ja!', 'Prima!', 'Hurra!'], tryAgain: ['Nochmal!', 'Fast! Versuch es noch einmal.', 'Du schaffst das!'],
    learn: 'Wir lernen!', play: 'Wir spielen!', listen: 'Hör zu!', memory: 'Finde die Paare!', balloons: 'Lass die Ballons platzen!', feed: 'Füttere das Tier!', color: 'Male das Bild an!',
    sticker: 'Ein neuer Aufkleber!', album: 'Deine Aufkleber!', locked: 'Zuerst das hier!', lessonDone: 'Lektion fertig!', goal: 'Tagesziel geschafft!', chest: 'Eine Schatztruhe!', yum: 'Lecker!' },
};

/** Glasanje zivotinja i vozila (postoje snimke). */
export const SOUNDS = {
  dog: { hr: 'Vau vau!', en: 'Woof woof!', de: 'Wau wau!' }, cat: { hr: 'Mijau!', en: 'Meow!', de: 'Miau!' }, cow: { hr: 'Mu mu!', en: 'Moo!', de: 'Muh!' },
  duck: { hr: 'Kva kva!', en: 'Quack!', de: 'Quak!' }, horse: { hr: 'Iha!', en: 'Neigh!', de: 'Hü hott!' }, sheep: { hr: 'Be be!', en: 'Baa!', de: 'Mäh!' },
  bird: { hr: 'Ćiu ćiu!', en: 'Tweet tweet!', de: 'Piep piep!' }, fish: { hr: 'Blub!', en: 'Blub!', de: 'Blub!' }, car: { hr: 'Brum brum!', en: 'Vroom!', de: 'Brumm!' },
  bus: { hr: 'Tut tut!', en: 'Beep beep!', de: 'Tut tut!' }, train: { hr: 'Tu tu!', en: 'Choo choo!', de: 'Tut tut!' }, plane: { hr: 'Zum!', en: 'Zoom!', de: 'Wrumm!' },
  boat: { hr: 'Tut!', en: 'Toot!', de: 'Tut tut!' }, bike: { hr: 'Ding ding!', en: 'Ring ring!', de: 'Klingeling!' }, ball: { hr: 'Hop!', en: 'Boing!', de: 'Hopp!' },
};

// ---------- obiteljske slike ----------
/** Slika osobe za rijec iz kategorije Obitelj (ili null). Brat/sestra ovise o tome tko igra. */
export function familyPhoto(id) {
  const p = photos.people;
  const who = state.active;
  switch (id) {
    case 'mom': return p.mom || null;
    case 'dad': return p.dad || null;
    case 'grandma': return p.grandma || null;
    case 'grandpa': return p.grandpa || null;
    case 'brother': return who === 'izi' ? p.niko || null : null;
    case 'sister': return who === 'niko' ? p.izi || null : null;
    default: return null;
  }
}

/** Sve dostupne slike obitelji: [{ id, src, word }] — word je rijec koja se moze izgovoriti (ili null). */
export function familyFaces() {
  const p = photos.people;
  const who = state.active;
  const out = [];
  if (p.izi) out.push({ id: 'izi', src: p.izi, word: who === 'niko' ? 'sister' : null, name: state.children.izi.name });
  if (p.niko) out.push({ id: 'niko', src: p.niko, word: who === 'izi' ? 'brother' : null, name: state.children.niko.name });
  if (p.mom) out.push({ id: 'mom', src: p.mom, word: 'mom' });
  if (p.dad) out.push({ id: 'dad', src: p.dad, word: 'dad' });
  if (p.grandma) out.push({ id: 'grandma', src: p.grandma, word: 'grandma' });
  if (p.grandpa) out.push({ id: 'grandpa', src: p.grandpa, word: 'grandpa' });
  return out;
}

/** Sve slike (lica + dodatne obiteljske) kao lista src-ova, npr. za slagalicu. */
export const allPhotos = () => [...familyFaces().map((f) => f.src), ...photos.extra];
