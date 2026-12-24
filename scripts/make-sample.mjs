// Makes the example family. Every person here is invented: the names come from the lists below and a fixed seed.
// Usage: node scripts/make-sample.mjs [out.json]   (the default is sample/tree.json)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {pictures, portrait} from './sample-art.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = process.argv[2] || path.join(root, 'sample/tree.json');
let seed = 20261225; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)], between = (a, b) => a + Math.floor(rnd() * (b - a + 1)), chance = p => rnd() < p;
const LAST_YEAR = 2025, LIVING_FROM = 1938, MONTH = 'January February March April May June July August September October November December'.split(' ');
const date = y => { const r = rnd(); return r < .1 && y < 1800 ? 'about ' + y : r < .2 && y < 1850 ? String(y) : between(1, 28) + ' ' + pick(MONTH) + ' ' + y; };

// ---------- where people come from: names that belong together, and the towns they lived in
const pool = (m, f, s, p) => ({m: m.split(' '), f: f.split(' '), s: s.split(',').map(x => x.trim()), p: p.split('|')});
const R = {
  england: pool('Tobias Ambrose Silas Jonah Barnaby Josiah Enoch Caleb Gideon Matthias Nathaniel Rufus Jethro Lemuel Septimus Wilfred Percival Edmund Hugh Crispin', 'Marigold Rosalind Winifred Beatrix Cordelia Flora Hester Tabitha Ursula Viola Dorcas Mercy Patience Susannah Phoebe Lettice Honor Keziah Rowena Annis', 'Marchbanks,Thistlewood,Underhay,Applegarth,Winterbourne,Oakenfold,Copperthwaite,Inkpen,Quillfeather,Seabright,Larkspur,Bellwether,Merriweather,Threlkeld,Penhallow,Garside', 'Whitby, England|Bristol, England|Falmouth, England|Hull, England|Liverpool, England|Plymouth, England'),
  scotland: pool('Alasdair Fergus Lachlan Magnus Murdo Torquil Ewan Hamish', 'Isobel Catriona Elspeth Morag Ishbel Effie Una Marsaili', 'Kilgour,Gilfillan,Tulloch,MacCorrie,Strathearn,Dunbeath', 'Inverness, Scotland|Aberdeen, Scotland|Stornoway, Scotland|Edinburgh, Scotland'),
  ireland: pool('Cormac Declan Fintan Malachy Colm Eamon Phelim', 'Maeve Nuala Bridie Sorcha Orla Honora Grania', 'Tarpey,Loughnane,Mulqueen,Devanney,Kinnavane', 'Galway, Ireland|Cork, Ireland|Sligo, Ireland'),
  norway: pool('Anders Leif Torvald Halvor Nils Sigurd Einar', 'Ingrid Solveig Astrid Ragnhild Sunniva Gudrun Liv', 'Strandvold,Fossheim,Lindvik,Nordskog,Havnes', 'Bergen, Norway|Trondheim, Norway|Stavanger, Norway'),
  netherlands: pool('Pieter Cornelis Joost Maarten Willem Dirk', 'Saskia Liesbeth Machteld Neeltje Femke Grietje', 'Korenaar,Zoutendijk,Veldhuysen,van der Lantaarn,Waterman', 'Delft, Netherlands|Rotterdam, Netherlands|Middelburg, Netherlands'),
  germany: pool('Matthias Konrad Friedrich Anselm Lorenz Emmerich', 'Ottilie Liesel Hedwig Theresia Adelheid Gretchen', 'Lindenthal,Sonnwald,Rosenhain,Weidemeier,Ackerblum', 'Bremen, Germany|Hamburg, Germany|Heidelberg, Germany'),
  portugal: pool('Duarte Henrique Tomás Baltasar Vicente', 'Inês Filipa Leonor Graça Serafina', 'Avelar,Falcato,Meireles,Serpa,Vilarinho', 'Lisbon, Portugal|Porto, Portugal|Ponta Delgada, Azores, Portugal'),
  italy: pool('Matteo Lorenzo Silvio Ettore Dante Corrado', 'Fiorenza Ginevra Bianca Rosalba Livia Annunziata', 'Montaldi,Bellandi,Solari,Zanetta,Fontanarossa', 'Genoa, Italy|Naples, Italy|Palermo, Italy'),
  france: pool('Étienne Bastien Luc Armand Théo Remy', 'Élodie Coralie Delphine Odile Margaux Séverine', 'Beauvallon,Tremblecourt,Marchandeau,Desrochers,Lavigerie', 'Marseille, France|La Rochelle, France|Saint-Malo, France'),
  greece: pool('Stavros Nikos Manolis Yannis Petros', 'Eleni Kalliope Despina Zoe Anthoula', 'Kalogeris,Vassilakos,Manousakis,Thalassinos', 'Piraeus, Greece|Chania, Greece|Thessaloniki, Greece'),
  poland: pool('Kazimierz Bogdan Witold Ignacy Zygmunt', 'Halina Zofia Jadwiga Wanda Bronisława', 'Zielonka,Brzezicki,Gołąbek,Jarzębina,Sosnowy', 'Gdańsk, Poland|Kraków, Poland|Lublin, Poland'),
  lebanon: pool('Salim Nadim Yusuf Karim Tarek Ramzi', 'Layla Salma Nour Mariam Samira Hind', 'Haddadin,Naccouzi,Sabbaghian,Maloufian,Zaytoun', 'Beirut, Lebanon|Tripoli, Lebanon|Alexandria, Egypt'),
  turkey: pool('Kemal Orhan Selim Cemal Yavuz', 'Leyla Nermin Aylin Perihan Sevgi', 'Denizci,Fenerli,Bahçevan,Kuyumcu', 'Istanbul, Turkey|Izmir, Turkey'),
  ghana: pool('Kojo Kwabena Ebo Kwame Yaw Kofi', 'Abena Efua Esi Akosua Adwoa Afia', 'Larteyson,Quarshie,Tagoe,Ansahene,Bonsra', 'Accra, Ghana|Cape Coast, Ghana|Kumasi, Ghana'),
  nigeria: pool('Babatunde Olufemi Adewale Segun Ayodele', 'Yetunde Folasade Abiola Morenike Simisola', 'Adewoyin,Ogunleti,Olusanjo,Akinrele', 'Lagos, Nigeria|Ibadan, Nigeria'),
  eastafrica: pool('Juma Baraka Rashidi Hamisi Omari', 'Zuhura Neema Imani Rehema Subira', 'Kitwana,Makame,Mwinyipembe,Shomari', 'Zanzibar, Tanzania|Mombasa, Kenya|Nairobi, Kenya'),
  southafrica: pool('Gerrit Adriaan Ishaq Themba Sipho', 'Katrijn Nomvula Thandeka Aletta Zainab', 'Vygieboom,Ndlangana,Kaapenaar,Dhlomoza', 'Cape Town, South Africa|Durban, South Africa'),
  india: pool('Anand Mohan Dinesh Vasant Harish Gopal', 'Leela Kamala Sarojini Meenakshi Vimala Padma', 'Deshkarni,Thekkedath,Bhattasali,Ranganekar,Puthenmadom', 'Mumbai, India|Kochi, India|Kolkata, India|Chennai, India'),
  srilanka: pool('Nimal Sunil Ranjith Upali', 'Kumari Nalini Sriyani Indrani', 'Weerakkodige,Gunasinghe,Samarakoda', 'Colombo, Sri Lanka|Galle, Sri Lanka'),
  iran: pool('Farhad Cyrus Bahram Dariush', 'Shirin Parvaneh Golnar Mahin', 'Golestaneh,Shirazipour,Anarvand', 'Shiraz, Iran|Isfahan, Iran'),
  china: pool('Guoliang Yonghai Zhiyuan Wenbo Jianshu', 'Meilin Suyin Lanfen Xiuying Yulan', 'Zhuo,Ouyang,Kwok,Shen,Lian', 'Guangzhou, China|Shanghai, China|Xiamen, China'),
  japan: pool('Shinpei Haruo Genzo Taizo Eikichi', 'Hanae Chiyo Fumiko Kinu Setsu', 'Isogawa,Minazuki,Hoshikawa,Umezono,Tachibanaya', 'Kobe, Japan|Nagasaki, Japan|Yokohama, Japan'),
  philippines: pool('Crisanto Isagani Amado Benigno Lazaro', 'Ligaya Milagros Perlita Amihan Luningning', 'Dimaculangan,Batungbakal,Catacutan,Magdayao', 'Manila, Philippines|Cebu, Philippines|Iloilo, Philippines'),
  indonesia: pool('Bambang Surya Wayan Agus', 'Dewi Kartika Melati Sari', 'Lesmanaputra,Tanjungsari,Pelabuhan', 'Jakarta, Indonesia|Surabaya, Indonesia'),
  australia: pool('Clancy Alfred Angus Bertram Reginald', 'Matilda Edith Myrtle Beryl Enid', 'Wattlebury,Fairweather,Bluegum,Dunnock', 'Hobart, Australia|Sydney, Australia|Fremantle, Australia|Melbourne, Australia'),
  newzealand: pool('Wiremu Tamati Rawiri Hemi Arthur', 'Aroha Ngaire Hinemoa Marama Mavis', 'Tautoruhia,Kererupani,Fernleigh,Southwick', 'Dunedin, New Zealand|Auckland, New Zealand|Wellington, New Zealand'),
  chile: pool('Joaquín Anselmo Evaristo Rafael Hernán', 'Consuelo Ximena Dolores Rosario Amparo', 'Echavarren,Iturrigaray,Montelirio,Olivaresca', 'Valparaíso, Chile|Santiago, Chile|Punta Arenas, Chile'),
  peru: pool('Eusebio Teodoro Inti Fermín', 'Killa Eufemia Nélida Susana', 'Quispecondor,Huamanrique,Altamiranda', 'Lima, Peru|Cusco, Peru'),
  brazil: pool('Caetano Joaquim Anísio Benedito', 'Iracema Jandira Conceição Dalva', 'Beiramar,Canavieira,Laranjeira,Palmeirim', 'Salvador, Brazil|Recife, Brazil|Rio de Janeiro, Brazil'),
  mexico: pool('Refugio Porfirio Macario Celestino', 'Guadalupe Xóchitl Esperanza Luz', 'Villaflor,Cienfuegos,Buenavista,Palomares', 'Veracruz, Mexico|Oaxaca, Mexico|Guadalajara, Mexico'),
  caribbean: pool('Clement Neville Cuthbert Winthrop Ezekiel', 'Evadne Ianthe Ismay Claudette Verona', 'Goodluck,Callenderson,Sweetland,Merrydew,Alleyway', 'Bridgetown, Barbados|Kingston, Jamaica|Port of Spain, Trinidad and Tobago'),
  maritimes: pool('Ansel Rowan Emmett Asa Obed Levi Ephraim', 'Nell Hazel Thankful Adelaide Lavinia Charity', 'Applegarth,Seabright,Inkpen,Merriweather,Harbourne', 'Halifax, Nova Scotia, Canada|St. John’s, Newfoundland, Canada|Portland, Maine|Boston, Massachusetts|New Bedford, Massachusetts'),
  westcoast: pool('Wendell Orrin Alder Everett Lucian Dorian Hollis Theo Jasper Milo', 'Juniper Opal Briar Willow Ivy Tess Lark Dahlia Cora Maren', 'Applegarth,Quillfeather,Fairweather,Winterbourne,Foxglove,Lanternman,Underhay', 'Astoria, Oregon|Portland, Oregon|Seattle, Washington|San Francisco, California|Vancouver, British Columbia, Canada'),
};
const HOMES = Object.keys(R);

// ---------- small things about people who never lived. Each is used once.
// [who: M, F or any; first birth year; last birth year; words]. {s} husband or wife, {d} the town where they died, {k} how many children.
const LIVES = [
  ['M', 1690, 1880, 'He could not read, but he could tell you the name of every boat in the harbour by the sound of its rope.'],
  ['F', 1690, 1880, 'She kept a jar of buttons from every coat the family ever wore out. Some of the buttons were older than the house.'],
  ['M', 1700, 1890, 'He carved a small wooden bird for each of his children, and one more for luck. The extra one was always kept on the shelf.'],
  ['F', 1700, 1890, 'She sang while she kneaded bread. Neighbours said they set their clocks by the second verse.'],
  ['M', 1750, 1900, 'He walked eleven miles to ask {s} to marry him, forgot what he had planned to say, and walked home engaged.'],
  ['F', 1750, 1900, 'She turned {s} down twice. The third time he brought a goat instead of flowers.'],
  ['any', 1720, 1900, 'Planted an apple tree on the day each child was born. {k} trees, and nobody was allowed to say which one was doing best.'],
  ['M', 1780, 1905, 'He mended clocks. Every clock in his own house told a different time.'],
  ['F', 1780, 1905, 'She delivered most of the babies in {d} for thirty years and remembered all their birthdays.'],
  ['M', 1700, 1870, 'He was a lamplighter. In the family story he whistled, so the children would know that the dark was being seen to.'],
  ['F', 1800, 1920, 'She learned to swim at sixty, on a dare from a grandchild, and went in every morning after that.'],
  ['M', 1800, 1920, 'He wrote to his brother every Sunday for forty years. The letters are mostly about weather and one stubborn cow.'],
  ['F', 1800, 1920, 'She left home with one trunk, a fiddle, and a sourdough starter wrapped in her spare shawl.'],
  ['M', 1650, 1800, 'He made nets, and was paid in fish more often than in coins.'],
  ['F', 1650, 1800, 'She signed the town book with a small drawing of a hen, because no one had taught her letters.'],
  ['M', 1650, 1800, 'He kept the ferry. It is said that he never once charged anyone who was crying.'],
  ['F', 1650, 1820, 'She could spin a thread so fine that a whole shawl passed through a wedding ring.'],
  ['M', 1835, 1890, 'He was the first in the family to ride in a motor car, and the first to be sick out of one.'],
  ['F', 1835, 1910, 'She ran the telegraph desk at {d}, and kept every secret that passed under her fingers.'],
  ['M', 1820, 1925, 'He baked for a living, and always left one warm loaf on the back step for whoever needed it.'],
  ['F', 1820, 1925, 'She taught at a school with one room and thirty children. She could throw a piece of chalk with great kindness and perfect aim.'],
  ['M', 1830, 1930, 'He played the accordion badly and with enormous joy.'],
  ['F', 1830, 1930, 'She painted the front door a new colour every spring. Under the last coat there are twenty-six others.'],
  ['M', 1700, 1900, 'He was afraid of the sea and went to work on it every day.'],
  ['F', 1700, 1900, 'She read tea leaves for the neighbours, and only ever told them the good parts.'],
  ['any', 1760, 1930, 'Remembered for a laugh that could be heard two streets away.'],
  ['any', 1760, 1930, 'Kept a list of every bird seen from the kitchen window. The list runs to one hundred and four.'],
  ['M', 1760, 1930, 'He built the table that the family still argues around.'],
  ['F', 1760, 1930, 'She stitched the names of all her children into one quilt, and left a blank square for the next one.'],
  ['M', 1840, 1935, 'He drew maps of places he had never been, and got most of them nearly right.'],
  ['F', 1885, 1935, 'She drove a delivery van through two winters with a hot brick at her feet and a dog on the seat beside her.'],
  ['M', 1870, 1915, 'He grew the largest pumpkin in the district in 1931, and mentioned it often.'],
  ['F', 1840, 1935, 'She had a drawer just for string. She was right: there was always a use for it.'],
  ['M', 1890, 1937, 'He repaired radios and could never pass one without putting his ear to it.'],
  ['F', 1860, 1937, 'She danced on Friday nights until she was eighty, and on Saturdays after that because the hall was warmer.'],
  ['any', 1860, 1937, 'Said that the secret of a long marriage was two teapots.'],
  ['M', 1860, 1937, 'He planted beans along the railway fence so that passengers would have something to look at.'],
  ['F', 1860, 1937, 'She kept the shop open late on pay day, and closed her eyes when children counted out the wrong change.'],
  ['M', 1575, 1760, 'A stonemason. One of his mistakes is still in the harbour wall at {d}, and is said to bring good luck.'],
  ['F', 1575, 1760, 'She outlived three hard winters and two bad landlords, and complained mostly about the hens.'],
  ['M', 1575, 1760, 'He rang the bell in fog. In the family story he rang it for nine hours, and seven boats came home.'],
  ['F', 1575, 1760, 'She sold salt from door to door and knew the news before anyone.'],
  ['any', 1575, 1780, 'Left behind one line in the town book: owes nothing to anyone.'],
  ['M', 1780, 1930, 'He could peel an orange in one long curl. His grandchildren tested him on it every year.'],
  ['F', 1780, 1930, 'She pressed a flower in every book she finished. The family is still finding them.'],
  ['M', 1780, 1930, 'He named every one of his boats after {s}. There were five boats, and she was seasick in all of them.'],
  ['F', 1780, 1930, 'She waited at the window for {s} each evening and always pretended that she had not.'],
  ['M', 1720, 1880, 'He mended shoes, and could tell where a stranger had walked from by the mud.'],
  ['F', 1720, 1880, 'She kept a kettle on for the watchman, who was not supposed to stop, and always did.'],
  ['any', 1820, 1936, 'Never threw away a letter. There were nine boxes of them under the bed.'],
  ['M', 1850, 1936, 'He took the same bench at noon each day and fed the same crow. The crow came to the funeral.'],
  ['F', 1850, 1936, 'She learned four languages from her customers and could haggle in seven.'],
  ['M', 1850, 1936, 'He was a tailor who sewed a tiny fish inside the lining of each coat.'],
  ['F', 1850, 1936, 'She kept the first pair of shoes of each child in a biscuit tin. {k} pairs, none of them matching.'],
  ['any', 1880, 1937, 'Loved trains, plums, rainstorms and being right.'],
  ['M', 1880, 1937, 'He taught half the street to ride a bicycle, running behind and shouting that he had not let go.'],
  ['F', 1885, 1937, 'She worked nights at the telephone exchange, and hummed so that callers would know someone was there.'],
  ['M', 1880, 1937, 'He grew roses in oil drums on the roof.'],
  ['F', 1880, 1937, 'She was a midwife, a card player, and nobody’s fool.'],
  ['any', 1880, 1937, 'Cooked too much on purpose, so that someone would have to stay.'],
  ['M', 1670, 1850, 'He went to sea at thirteen and came home at thirty with a parrot that nobody could understand.'],
  ['F', 1670, 1850, 'She kept the accounts for the whole quay in her head, and was never once found to be wrong.'],
  ['M', 1870, 1937, 'He was a lighthouse relief man. He said that the quiet was the best part of the pay.'],
  ['F', 1870, 1937, 'She mailed a recipe to every new bride in the family, with one ingredient left out so that they would have to visit.'],
  ['any', 1690, 1937, 'The records say very little. The family says: kind, and always early.'],
  ['any', 1690, 1937, 'We know the dates and not much more. There was a good garden.'],
  ['M', 1690, 1937, 'He gave his coat away so often that {s} began to buy them two at a time.'],
  ['F', 1690, 1937, 'She taught the whole street to make soup out of almost nothing.'],
];
// [days lived, words]. {o} him or her, {c} His or Her
const YOUNG = [[1050, 'Lived three winters, and loved the cat above everyone.'], [1480, 'Lived four summers. A small boat was named after {o}.'], [11, 'Was here for eleven days, and is still counted.'], [560, 'Learned to walk in the garden, and to say “more”.'], [2250, 'Lived six years. Kept snails in a hatbox, and knew them apart.'], [96, 'Lived one spring. The rose by the door was planted for {o}.'], [790, 'Lived two years. {c} mother kept one small shoe.'], [1900, 'Lived to be five, and could already whistle.'], [275, 'Lived nine months, and slept best in the rain.'], [2650, 'Lived seven years, and was teaching the dog to count.'], [410, 'Lived one year. There was always one more cup on the shelf.'], [1, 'Lived for a day, and was given a name.'], [850, 'Lived two years, and laughed at every hat.'], [1590, 'Lived four years. {c} drawing of a horse is still in the notebook.'], [1200, 'Lived three years, and named all the hens.'], [2350, 'Lived six years, and wanted to be a ferry.']];
const SOURCES = ['Family notebook, front page', 'Letters in Willa’s tea tins', 'Birth and marriage book of {t}', 'Passenger list, {t}', 'Town census, {t}', 'Harbour ledger, {t}', 'Marriage book of {t}', 'Notice in the {t} evening paper', 'Headstone, {t}', 'School register, {t}'];
const FIGHTS = [y => 'The town book says ' + y + '. The family notebook says ' + (y + between(1, 3)) + '. We kept the town book.', () => 'One letter gives the birthplace as ' + pick(R[pick(HOMES)].p) + '. No other record agrees.', () => 'Two people with this name lived in the same town. These records may belong to the other one.', () => 'The headstone and the town book are ' + between(2, 6) + ' years apart. Stones were often cut long after.', y => 'One list gives an age that would mean a birth in ' + (y - between(2, 5)) + '. People often guessed.'];

// ---------- making people
const people = [], by = new Map(), names = new Set(), town = s => s.split(',')[0], slug = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
function person(sex, home, year, more = {}) {
  const from = R[home], last = more.last || pick(from.s), firsts = sex === 'M' ? from.m : from.f; let name = more.name, tries = 0;
  while (!name) { const a = pick(firsts), b = pick(firsts), t = a + ((tries > 5 || (year > 1780 && chance(.14))) && a !== b ? ' ' + b : '') + ' ' + last; tries++; if (!names.has(t) || tries > 200) name = t; }
  names.add(name); const died = more.died ?? year + (year < 1850 ? between(46, 84) : between(56, 95)), living = more.living ?? (more.died === undefined && (year >= LIVING_FROM || died > LAST_YEAR)), base = slug(name) + '-' + (living ? 'living' : year); let id = more.id || base, n = 1; while (by.has(id)) id = base + '-' + ++n;
  const p = {id, name, sex, birth: living ? '' : more.birth || date(year), birthPlace: living ? '' : more.birthPlace || pick(from.p), death: living ? '' : more.death || date(died), deathPlace: '', burial: '', parents: [], spouses: [], living, bio: more.bio || '', confidence: living ? 'high' : year < 1660 ? pick(['medium', 'medium', 'medium', 'low']) : year < 1760 ? pick(['high', 'medium', 'medium']) : 'high', sources: [], conflicts: []};
  if (!living) p.deathPlace = more.deathPlace || (more.livesIn ? pick(more.livesIn) : p.birthPlace); if (more.loved && !living) p.loved = true;
  Object.defineProperties(p, {y: {value: year}, end: {value: living ? 9999 : died}, home: {value: home}, last: {value: last}}); people.push(p); by.set(id, p); return p;
}
function wed(a, b, year, place) { const extra = a.living || b.living ? {} : {married: date(year).replace('about ', ''), place: place || b.birthPlace}; a.spouses.push({id: b.id, ...extra}); b.spouses.push({id: a.id, ...extra}); return year; }
const other = sex => sex === 'M' ? 'F' : 'M', child = (k, a, b) => { k.parents = [a.id, b.id]; return k; };

// ---------- the two at the heart
const elias = person('M', 'maritimes', 1871, {id: 'elias-fernsby-1871', name: 'Elias Fernsby', last: 'Fernsby', birth: '3 March 1871', birthPlace: 'Halifax, Nova Scotia, Canada', died: 1952, death: '19 October 1952', deathPlace: 'Astoria, Oregon', bio: 'He built small boats and never sold one he would not sail himself. He came west in 1896 with his tools, a bag of oats, and the address of a woman he had met once, on a pier, in the rain.'});
const clara = person('F', 'maritimes', 1874, {id: 'clara-hollowell-1874', name: 'Clara Hollowell', last: 'Hollowell', birth: '21 June 1874', birthPlace: 'Portland, Maine', died: 1961, death: '2 February 1961', deathPlace: 'Astoria, Oregon', bio: 'She kept bees, a diary, and a lamp in the window for anyone out late. She said the lamp was for the boats. Everyone knew it was for Elias.'});
wed(elias, clara, 1896, 'Astoria, Oregon'); elias.spouses[0].married = clara.spouses[0].married = '12 September 1896';

// ---------- their ancestors, line by line, back to the old harbours
const OLD = ['england', 'scotland', 'norway', 'netherlands', 'ireland', 'germany', 'portugal', 'italy', 'france', 'greece'];
// Before steamships, only along old trading ways between free ports. People from every other part of the world join after 1896:
// a cheerful line on a map must never stand in for a crossing that nobody chose.
const farther = ['lebanon', 'poland', 'turkey', 'iran'];
function up(p, depth, home, deepest) {
  if (depth > deepest || p.y < 1610 || (depth > 3 && chance(.1 + (depth - 3) * .07))) return;
  const near = depth <= 1, dadY = p.y - between(26, 35), mumY = p.y - between(21, 31), lived = near ? [p.birthPlace] : [p.birthPlace, ...R[home].p.slice(0, 1)], lastKid = p.y + between(3, 11);
  // most mothers come from the next harbour. A few came from much farther.
  const mumHome = depth === 1 ? (p === elias ? 'norway' : 'portugal') : depth >= 3 && depth <= 5 && farther.length && chance(.55) ? farther.shift() : chance(.6) ? pick(OLD) : home;
  const dad = person('M', home, dadY, {last: p.last, died: Math.max(lastKid, dadY + between(45, 86)), livesIn: lived}), mum = person('F', mumHome, mumY, {died: Math.max(lastKid, mumY + between(44, 90)), livesIn: lived});
  wed(dad, mum, Math.max(p.y - between(1, 4), dadY + 19, mumY + 18), p.birthPlace); child(p, dad, mum);
  if (depth < 6) { let y = p.y; for (let i = between(depth < 3 ? 2 : 0, 3); i > 0; i--) { y += between(2, 3); if (y > mumY + 43 || y > Math.min(dad.end, mum.end)) break; const small = chance(.24), s = child(person(chance(.5) ? 'M' : 'F', home, y, {last: p.last, birthPlace: p.birthPlace, ...(small ? {died: y + between(0, 7), livesIn: [p.birthPlace]} : {livesIn: lived})}), dad, mum); if (!small && depth < 4 && chance(.55)) { const w = person(other(s.sex), pick([home, home, 'england', 'maritimes']), y + between(-3, 4), {livesIn: lived}), m = Math.max(s.y, w.y) + between(20, 27); if (m < Math.min(s.end, w.end)) wed(s, w, m, p.birthPlace); } } }
  up(dad, depth + 1, home, deepest); up(mum, depth + 1, mumHome, deepest);
}
up(elias, 1, 'england', 9); up(clara, 1, 'ireland', 7);

// ---------- their eight children, who went everywhere
const KIDS = [
  {sex: 'M', name: 'Rowan Fernsby', y: 1897, died: 1968, home: 'westcoast', mate: 'norway', wed: 1920, stay: ['Astoria, Oregon'], bio: 'He took over the boat shed at twenty-three and kept his father’s chalk marks on the wall. He never painted over them.'},
  {sex: 'F', name: 'Marigold Fernsby', y: 1899, died: 1983, home: 'chile', mate: 'chile', stay: R.chile.p, bio: 'She answered a notice for a ship’s cook, got off at Valparaíso to buy onions, and stayed for sixty years.'},
  {sex: 'M', name: 'Tobias Fernsby', y: 1901, died: 1904, bio: 'He lived three winters. He called every boat “mine”. His father painted that name on the next one.'},
  {sex: 'F', name: 'Hazel Fernsby', y: 1903, died: 1991, home: 'japan', mate: 'japan', stay: ['Kobe, Japan', 'Yokohama, Japan'], bio: 'She went to Kobe to teach for one year. She wrote home that the hills came down to the water just like Astoria, and that she had met someone.'},
  {sex: 'M', name: 'Ansel Fernsby', y: 1905, died: 1979, home: 'australia', mate: 'greece', stay: R.australia.p, bio: 'He went ashore at Hobart for a football match and missed the boat. He always said that he meant to.'},
  {sex: 'F', name: 'Odette Fernsby', y: 1908, died: 1999, home: 'ghana', mate: 'ghana', stay: ['Accra, Ghana', 'Cape Coast, Ghana'], bio: 'A nurse. She learned to drum from her mother-in-law, who said that she was terrible, and then that she was not.'},
  {sex: 'M', name: 'Felix Fernsby', y: 1910, died: 1988, home: 'india', mate: 'india', stay: ['Mumbai, India', 'Kochi, India'], bio: 'He was sent to mend one harbour crane in Mumbai. The crane took a week. He took the rest of his life.'},
  {sex: 'F', name: 'Nell Fernsby', y: 1913, died: 2001, home: 'lebanon', mate: 'lebanon', stay: ['Beirut, Lebanon', 'Marseille, France'], bio: 'The youngest, and the loudest. She sang in Beirut and Marseille, and once, by accident, on the radio.'},
];
const WILLA = {name: 'Wilhelmina “Willa” Fernsby', last: 'Fernsby', id: 'willa-fernsby-1921', birth: '8 May 1921', birthPlace: 'Astoria, Oregon', died: 2019, death: '30 November 2019', deathPlace: 'Astoria, Oregon', bio: 'She saved every letter anyone ever sent her, in tea tins, sorted by who was funniest. She wrote the family book at the kitchen table when she was sixty-six.'};
function down(a, b, gen, home, stay, wedYear) {
  const mum = a.sex === 'F' ? a : b, dad = mum === a ? b : a, wanted = gen === 1 ? between(3, 4) : gen === 2 ? between(1, 4) : between(1, 2); let y = wedYear + between(1, 3);
  for (let i = 0; i < wanted; i++, y += between(2, 4)) {
    const star = a.name === 'Rowan Fernsby' && i === 0; if (star) y = 1921; if (y > 2021 || y > mum.y + 42 || y > mum.end || y > dad.end) break;
    const small = !star && y < 1950 && chance(.12), sex = star ? 'F' : chance(.5) ? 'M' : 'F', k = child(person(sex, home, y, star ? WILLA : {last: dad.last, ...(small ? {died: y + between(0, 7)} : y > 1938 && y < 1966 && chance(.12) ? {died: between(2004, 2023), loved: chance(.5)} : {}), birthPlace: pick(stay), livesIn: stay}), a, b);
    if (!small && y < 1999 && (star || chance(gen < 3 ? .92 : .56))) marry(k, gen + 1, home, stay);
  }
}
const next = ['caribbean', 'mexico', 'newzealand', 'indonesia', 'brazil', 'eastafrica', 'china', 'srilanka', 'peru', 'nigeria', 'turkey', 'philippines', 'southafrica', 'iran', 'poland', 'france', 'italy', 'scotland']; // so that every part of the world is in the family
function marry(k, gen, home, stay, given, when) {
  const where = given || (chance(k.living ? .45 : .25) ? home : !k.living && next.length ? next.shift() : pick(HOMES)), same = k.living && chance(.05), m = person(same ? k.sex : other(k.sex), where, k.y + between(-4, 4), {livesIn: stay, ...(k.living ? {living: true} : {})}), usual = Math.max(k.y, m.y) + between(21, 28), year = when || usual; if (year < Math.min(k.end, m.end)) wed(k, m, year, k.living || m.living ? '' : pick(stay)); else { people.splice(people.indexOf(m), 1); by.delete(m.id); return; }
  if (m.y < 1975 && chance(gen < 3 ? .6 : .22)) { // the other family, on the other side of the world
    const far = R[where].p, dy = m.y - between(25, 36), wy = m.y - between(21, 31), end = (y, least) => { const d = Math.max(m.y + least, y + between(55, 92)); return d > LAST_YEAR || y >= LIVING_FROM ? {living: true} : {died: d}; };
    const dad = person('M', where, dy, {last: m.last, ...end(dy, 2), livesIn: far}), mum = person('F', where, wy, {...end(wy, 1), livesIn: far}); wed(dad, mum, m.y - 1, far[0]); child(m, dad, mum); if (chance(.3) && m.y < 1960) child(person(chance(.5) ? 'M' : 'F', where, m.y + 3, {last: m.last, livesIn: far}), dad, mum);
  }
  if (!same) down(k, m, gen, chance(.8) ? home : where, chance(k.living ? .7 : .5) ? stay : R[where].p, year);
}
for (const k of KIDS) { const p = child(person(k.sex, k.home || 'westcoast', k.y, {name: k.name, last: 'Fernsby', died: k.died, birthPlace: 'Astoria, Oregon', deathPlace: k.stay ? k.stay[0] : 'Astoria, Oregon', bio: k.bio}), elias, clara); if (k.mate) marry(p, 1, k.home, k.stay, k.mate, k.wed); }

// ---------- one second marriage, as in most families
{ const p = people.find(q => q.y < 1860 && q.y > 1760 && q.sex === 'M' && q.spouses.length === 1 && by.get(q.spouses[0].id).end < q.end - 6 && by.get(q.spouses[0].id).end < q.y + 52 && people.some(k => k.parents.includes(q.id))); if (p) { const y = by.get(p.spouses[0].id).end + 2, w = person('F', 'scotland', y - 30, {died: Math.max(y + 25, p.end + 3), livesIn: [p.deathPlace]}); wed(p, w, y, p.deathPlace); child(person('F', p.home, y + 1, {last: p.last, birthPlace: p.deathPlace, livesIn: [p.deathPlace]}), p, w); } }

// ---------- the words, the sources, the doubts
const kidsOf = id => people.filter(p => p.parents.includes(id)), gone = people.filter(p => !p.living && !p.bio), young = gone.filter(p => p.end - p.y < 9), grown = gone.filter(p => p.end - p.y > 30), NUM = ['', '', '', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'], left = LIVES.slice();
const kin = new Set([...elias.parents, ...clara.parents]), rank = new Map(grown.map(p => [p, (kin.has(p.id) ? -500 : 0) + Math.abs(p.y - 1871) + rnd() * 150])); grown.sort((a, b) => rank.get(a) - rank.get(b));
for (const p of grown) {
  if (!left.length) break; if (!kin.has(p.id) && chance(.3)) continue; const s = p.spouses.length === 1 ? by.get(p.spouses[0].id) : null, k = kidsOf(p.id), age = p.end - p.y;
  const i = left.findIndex(([who, a, z, t]) => (who === 'any' || who === p.sex) && p.y >= a && p.y <= z && (!t.includes('{s}') || (s && !s.living)) && (!t.includes('{k}') || (k.length > 2 && NUM[k.length])) && (!/his children|her children/.test(t) || k.length > 1) && (!/marriage/.test(t) || (s && s.end - s.y > 60)) && (!/1931/.test(t) || p.end > 1938) && (!/motor car/.test(t) || p.end > 1912) && (!/grandchild/.test(t) || k.some(q => kidsOf(q.id).length)) && (!/until she was eighty/.test(t) || age > 84) && (!/sixty|forty years|thirty years|after that|at thirty/.test(t) || age > 72)); if (i < 0) continue;
  p.bio = left.splice(i, 1)[0][3].replace('{s}', s?.name.split(' ')[0]).replace('{k}', NUM[k.length]).replace('{d}', town(p.deathPlace));
}
// children who died young get a real first and last day, so that the words and the dates agree
const day = t => { const d = new Date(t); return d.getUTCDate() + ' ' + MONTH[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
{ const little = YOUNG.slice(); for (const p of young) { const want = (p.end - p.y) * 365 + 150; let best = -1; little.forEach(([n], i) => { if (Math.abs(n - want) < 330 && (best < 0 || Math.abs(n - want) < Math.abs(little[best][0] - want))) best = i; }); const [n, words] = best >= 0 ? little.splice(best, 1)[0] : [between(20, 900) + (p.end - p.y) * 300, '']; const spring = /spring/.test(words), born = Date.UTC(p.y, spring ? 2 : between(0, 11), between(1, 28)); p.birth = day(born); p.death = day(born + n * 864e5); p.bio = words.replace('{o}', p.sex === 'M' ? 'him' : 'her').replace('{c}', p.sex === 'M' ? 'His' : 'Her'); } }
for (const p of people) { if (p.living) continue; const used = new Set(); for (let i = p === elias || p === clara ? 3 : between(p.y < 1700 ? 0 : 1, 2); i > 0; i--) { const t = pick(SOURCES).replace('{t}', town(chance(.5) ? p.birthPlace : p.deathPlace)); if (!used.has(t)) { used.add(t); p.sources.push({title: 'Made up for this example: ' + t}); } } }
const doubt = people.filter(p => !p.living && p.y < 1880 && p.y > 1600 && p !== elias && p !== clara); for (let i = 0; i < 26; i++) { const p = pick(doubt); if (p.conflicts.length) continue; p.conflicts.push(FIGHTS[i % FIGHTS.length](p.y)); if (p.confidence === 'high') p.confidence = 'medium'; if (i % 5 === 2) p.confidence = 'low'; }
// a few people whose papers were lost
for (let i = 0; i < 14; i++) { const p = pick(doubt); if (p.bio || p.conflicts.length) continue; if (i % 3 === 0) p.birth = ''; else if (i % 3 === 1) p.death = ''; else p.birthPlace = ''; p.confidence = i % 2 ? 'low' : 'medium'; }
clara.conflicts = ['Her diary says that she met Elias in May. His says June. Neither would give way.']; elias.burial = clara.burial = 'Harbour Hill, Astoria, Oregon';

// ---------- pictures: small drawings made by code, never real people
const willa = by.get('willa-fernsby-1921'), kid = n => people.find(p => p.name === n).id, some = ids => ids.map(i => by.get(i)), eight = KIDS.map(k => by.get(kid(k.name))), gallery = pictures({heart: [elias.id, clara.id], willa: willa.id, kid}), portraits = {};
for (const p of new Set([elias, clara, willa, ...some(elias.parents), ...some(clara.parents), ...eight, ...eight.flatMap(p => some(p.spouses.map(s => s.id)))])) if (!p.living && p.end - p.y > 9) portraits[p.id] = portrait(p.id, p.sex);

// ---------- the family book, by Willa, who never lived either
const book = [
  {kind: 'title', title: 'The Lamp in the Window', year: 'by Willa Fernsby', text: 'Written at the kitchen table in 1987, with a cat on the good paper.', after: 'This family and this book are invented, to show how yours could look.', photo: 'art-window'},
  {title: 'Two people on a pier', year: 'May, or June, 1893', quote: 'It was raining, and he offered me half of a very small umbrella.', text: 'That is how Grandmother Clara told it. Grandfather Elias said that it was a perfectly good umbrella, and that she had wide shoulders.', source: 'From Clara’s diary', photo: 'art-pier'},
  {title: 'Three years of letters', year: '1893 to 1896', text: 'He went back to Halifax. She went west with her aunt. They wrote every week, and the letters took so long that they were always answering questions that no longer mattered.\nI have all of them. The best one says only: Coming. Bring nothing. Keep the lamp on.'},
  {title: 'The boat shed', year: 'Astoria, 1897', quote: 'Never sell a boat you would not sail yourself.', text: 'He painted that above the door. My father, Rowan, would not let anyone cover it. When the shed was painted, we painted around it.', photo: 'art-shed'},
  {title: 'Clara’s bees', text: 'She told the bees everything: births, weddings, the price of flour. She said that they were the only ones in the house who listened all the way to the end.\nWhen she died I walked down the garden and told them myself.', photo: 'art-bees'},
  {title: 'Tobias', year: '1901 to 1904', text: 'He was their third, and he lived three winters. He called every boat “mine”.\nGrandfather painted MINE on the next one he built. It was the only boat he never put up for sale.', photo: 'art-boat'},
  {title: 'Off they all went', year: '1919 to 1937', text: 'Marigold got off a ship to buy onions. Hazel went away for one year. Ansel missed a boat. Odette followed a hospital, Felix followed a crane, and Nell followed a song.\nClara bought a globe. She put a pin in it for each of them, and turned it a little every night so that everyone got some of the lamp.', photo: 'art-globe'},
  {title: 'Said at the table', quote: 'If you are going to be late, be interesting.', quote2: 'There is always room. Someone fetch the piano stool.', source: 'Clara, most Sundays'},
  {title: 'The tea tins', text: 'I have forty-one tins. I sort the letters by who was funniest, so Aunt Nell is at the top and the bank is at the bottom.\nPeople ask why I keep them. I say, read one. That is usually the end of the conversation, and of the afternoon.', photo: 'art-tins'},
  {title: 'What I would like you to know', text: 'You come from people who got on boats without knowing how the story went. Most of them were frightened. They packed a lunch.\nWrite something down. It does not have to be good. It only has to be kept.', source: 'Willa, the last page of her notebook', capsule: true},
  {kind: 'end', title: 'The lamp is still on', text: 'Come in when you are ready. There is always room.', photo: 'art-lamp'},
];
const tree = {v: 1, config: {id: 'sample-fernsby-hollowell', title: 'The Living Tree', family: 'The Fernsby and Hollowell family', heart: [elias.id, clara.id], dedication: {to: 'Nan Willa', line: 'who saved every letter, and always found one more chair', photo: 'art-lamp'}, bookTitle: 'The Lamp in the Window', sample: true}, people, photos: {portraits, gallery}, book};

// ---------- a last look: nothing impossible, and nothing private about the living
const wrong = [], yearOf = s => +(String(s || '').match(/\d{4}/) || [0])[0]; for (const p of people) { for (const s of p.spouses) { const m = yearOf(s.married); if (m && (m < p.y + 17 || m > p.end)) wrong.push('married at the wrong time ' + p.id); if (m && p.spouses.length === 1 && people.some(k => k.parents.includes(p.id) && k.parents.includes(s.id) && k.y < m)) wrong.push('child before wedding ' + p.id); } if (p.living && (p.birth || p.death || p.birthPlace || p.deathPlace || p.bio || p.sources.length)) wrong.push('living with facts: ' + p.id); if (/undefined|\{/.test(p.bio)) wrong.push('bad words: ' + p.id); for (const q of p.parents) { const a = by.get(q); if (!a) wrong.push('no parent ' + q); else { if (p.y - a.y < 17 || p.y - a.y > (a.sex === 'F' ? 46 : 62)) wrong.push('age gap ' + p.id + ' ' + a.id + ' ' + (p.y - a.y)); if (a.end < p.y - 1) wrong.push('born after ' + a.id + ' died: ' + p.id); } } for (const s of p.spouses) { if (!by.has(s.id)) wrong.push('no spouse ' + s.id); else if ((p.living || by.get(s.id).living) && (s.married || s.place)) wrong.push('living marriage ' + p.id); } }
if (wrong.length) { console.error(wrong.join('\n')); process.exitCode = 1; }
fs.mkdirSync(path.dirname(out), {recursive: true}); fs.writeFileSync(out, JSON.stringify(tree, null, 1) + '\n');
console.log(people.length, 'made-up people,', people.filter(p => p.living).length, 'living,', people.filter(p => p.bio).length, 'with a story,', young.length + 1, 'who died young,', people.filter(p => p.conflicts.length).length, 'with a disagreement,', people.filter(p => p.confidence === 'low').length, 'not certain,', new Set(people.flatMap(p => [p.birthPlace, p.deathPlace]).filter(Boolean)).size, 'places');
