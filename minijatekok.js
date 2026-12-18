// =========================================================================
// MINI-JÁTÉKOK KÖZÖS ADATBANKJA (Bomba + Pörgetőkerék + Fő játék T-20)
// =========================================================================

const BOMB_TOPICS = [
  // Saját lista – Klasszikus / pörgős
  { pack: 'classic', text: 'Autómárkák' },
  { pack: 'classic', text: 'Sörmárkák' },
  { pack: 'classic', text: 'Fővárosok' },
  { pack: 'classic', text: 'Országok' },
  { pack: 'classic', text: 'Energiaitalmárkák' },
  { pack: 'classic', text: 'Family Guy karakterek' },
  { pack: 'classic', text: 'Marvel karakterek' },
  { pack: 'classic', text: 'DC karakterek' },
  { pack: 'classic', text: 'Magyar youtuberek' },
  { pack: 'classic', text: 'Videójátékok' },
  { pack: 'classic', text: 'Italok' },
  { pack: 'classic', text: 'Üdítőmárkák' },
  { pack: 'classic', text: 'Hungarikumok' },
  { pack: 'classic', text: 'Gyorséttermek' },
  { pack: 'classic', text: 'Üzletláncok' },
  { pack: 'classic', text: 'Nintendo karakterek' },
  { pack: 'classic', text: 'Egyetemek' },
  { pack: 'classic', text: 'Star Wars karakterek' },
  { pack: 'classic', text: 'Whiskey márkák' },
  { pack: 'classic', text: 'Vodka márkák' },

  // Korábbi klasszikus témák (duplikációk nélkül)
  { pack: 'classic', text: 'Magyar városok' },
  { pack: 'classic', text: 'Focicsapatok' },
  { pack: 'classic', text: 'Dolgok, amik a hűtőben vannak' },
  { pack: 'classic', text: 'Dolgok, amik elférnek a zsebedben' },
  { pack: 'classic', text: 'Film- vagy sorozatcímek' },
  { pack: 'classic', text: 'Magyar zenekarok / előadók' },
  { pack: 'classic', text: 'Külföldi zenekarok / előadók' },
  { pack: 'classic', text: 'Állatok, amiknek négy lába van' },
  { pack: 'classic', text: 'Dolgok, amik pirosak' },
  { pack: 'classic', text: 'Sportágak' },
  { pack: 'classic', text: 'Pizza feltétek' },
  { pack: 'classic', text: 'Telefonos appok' },
  { pack: 'classic', text: 'Szakmák / munkakörök' },
  { pack: 'classic', text: 'Dolgok a fürdőszobában' },
  { pack: 'classic', text: 'Hangszer nevek' },
  { pack: 'classic', text: 'Történelmi személyek' },
  { pack: 'classic', text: 'Olyan dolgok, amik árammal működnek' },
  { pack: 'classic', text: 'Magyar kaják' },
  { pack: 'classic', text: 'Ünnepek és fesztiválok' },
  { pack: 'classic', text: 'Sztárok vagy celebek' },

  // Buli / 18+
  { pack: 'party', text: 'South Park karakterek' },
  { pack: 'party', text: 'Pornószínészek' },
  { pack: 'party', text: 'Kifogások, ha elkéstél' },
  { pack: 'party', text: 'Helyek, ahol ciki elaludni' },
  { pack: 'party', text: 'Dolgok, amiket részegen sose szabad csinálni' },
  { pack: 'party', text: 'Másnaposság elleni praktikák' },
  { pack: 'party', text: 'Kifogások, ha nem akarsz inni' },
  { pack: 'party', text: 'Béna csajozós / pasizós dumák' },
  { pack: 'party', text: 'Olyan helyek, ahol kínos szellenteni' },
  { pack: 'party', text: 'Szitokszavak (változatosan!)' },
  { pack: 'party', text: 'Dolgok, amiket sose mondanál egy első randin' },
  { pack: 'party', text: 'Helyek, ahonnan ki lehet tiltatni magad' },
  { pack: 'party', text: 'Hazugságok, amiket a szülőknek mondunk' },
  { pack: 'party', text: 'Olyan okok, amiért hajnali 3-kor felhívod az exed' },
  { pack: 'party', text: 'Dolgok, amiket egy házibuliban el lehet törni' },
  { pack: 'party', text: 'Kínos keresési előzmények' },
  { pack: 'party', text: 'Magyar mulatós vagy bulis slágerek' },
  { pack: 'party', text: 'Dolgok, amiket csak pénzért tennél meg' },
  { pack: 'party', text: 'Helyek, ahol fura találkozni a főnököddel / tanároddal' },
  { pack: 'party', text: 'Dolgok, amik gyorsan lemerülnek' },
  { pack: 'party', text: 'Kifogások a rendőrnek igazoltatásnál' },
  { pack: 'party', text: 'Kocsmás bölcsességek vagy ivós mondások' }
];

const BOMB_PENALTIES = [
  'Akinél felrobbant a bomba, iszik 2 rendes kortyot!',
  'BUMM! Akinél maradt a telefon, iszik 3 kortyot — legközelebb gyorsabban!',
  'Akinél robbant, iszik 2 kortyot, a jobb oldali szomszédja pedig 1-et (mert lassan adta tovább)!',
  'Telitalálat! A vesztes iszik 2 kortyot, és ő kezdi a következő kört!',
  'Akinél robbant, húzzon meg 2 nagy kortyot, a többiek pedig koccintsanak rá!'
];

// =========================================================================
// KÜLÖNÁLLÓ PÖRGETŐKERÉK (kerek.html) ALAP SZELETEI
// =========================================================================
const WHEEL_DRINK_SLICES = [
  { label: 'Igyál 1 kortyot', sub: 'Könnyed bemelegítés – egy rendes korty!', mood: 'lose' },
  { label: 'Osztasz 2 kortyot', sub: 'Válaszd ki, ki(k) igyák meg a 2 kortyot!', mood: 'win' },
  { label: 'Igyál 2 kortyot', sub: 'Ez most belecsúszott – két korty!', mood: 'lose' },
  { label: 'Mindenki iszik!', sub: 'Koccintás! Az egész társaság húzzon meg egy kortyot!', mood: 'win' },
  { label: 'Bal oldali iszik', sub: 'A tőled balra ülő ember iszik 2 kortyot!', mood: 'win' },
  { label: 'Jobb oldali iszik', sub: 'A tőled jobbra ülő ember iszik 2 kortyot!', mood: 'win' },
  { label: 'Megúsztad!', sub: 'Most szerencséd volt – ihatsz egy korty vizet, vagy csak dőlj hátra.', mood: 'win' },
  { label: 'Igyál 3 kortyot', sub: 'Nincs kegyelem, 3 korty lecsúszik!', mood: 'lose' },
  { label: 'Pörgess újra!', sub: 'Dupla izgalom: pörgess még egyszer (ha kortyot dobsz, dupla)!', mood: 'neutral' },
  { label: 'Kihívás v. 3 korty', sub: 'A társaság kitalál egy gyors feladatot – vagy 3 korty!', mood: 'lose' }
];

const WHEEL_DEFAULT_CUSTOM_SLICES = [
  'Sör', 'Traktor', 'Fröccs', 'Whiskey-kóla', 'Szörpi', 'Megúsztad'
];

// =========================================================================
// RANDOM KERÉK KÖRÖK A FŐ JÁTÉKBA ÉS A PÖRGETŐKERÉKBE (T-20)
// weight = mekkora eséllyel dobja be a többihez képest
// =========================================================================
const WHEEL_EVENT_MODES = [
  {
    id: 'who_drinks',
    weight: 3,
    kind: 'all_players',
    title: '🎡 Ki iszik?',
    subtitle: 'Az összes játékos rajta van a keréken – akinél megáll, az iszik!',
    resultText: '{winner} kipörgött! Húzz meg 2 rendes kortyot!'
  },
  {
    id: 'player_sips',
    weight: 3,
    kind: 'single_player_slices',
    title: '🎡 Szerencsekerék: {p1}',
    subtitle: 'Pörgessük ki, mi lesz {p1} sorsa ebben a körben!',
    slices: [
      { label: '1 korty', sub: '{p1}, igyál 1 kortyot!', mood: 'lose' },
      { label: '2 korty', sub: '{p1}, igyál 2 kortyot!', mood: 'lose' },
      { label: 'Nem iszik', sub: '{p1} megúszta ezt a kört!', mood: 'win' },
      { label: '1 korty osztás', sub: '{p1}, ossz ki 1 kortyot bárkinek!', mood: 'win' },
      { label: '2 korty osztás', sub: '{p1}, ossz ki 2 kortyot a társaságban!', mood: 'win' }
    ]
  },
  {
    id: 'next_drink',
    weight: 1,
    kind: 'single_player_slices',
    title: '🍺 Mit iszik kövire {p1}?',
    subtitle: 'A kerék dönti el, mi lesz {p1} következő itala!',
    slices: [
      { label: 'Sör', sub: '{p1} következő itala egy jó hideg Sör!', mood: 'lose' },
      { label: 'Traktor', sub: '{p1} következő itala egy Traktor!', mood: 'lose' },
      { label: 'Fröccs', sub: '{p1} következő itala egy Fröccs!', mood: 'lose' },
      { label: 'Whiskey-kóla', sub: '{p1} következő itala egy Whiskey-kóla!', mood: 'lose' },
      { label: 'Szörpi', sub: '{p1} következő itala egy Szörpi!', mood: 'lose' }
    ]
  },
  {
    id: 'neighbors_glasses',
    weight: 1,
    kind: 'all_players',
    title: '🥃 Szomszédok pohara',
    subtitle: 'Az összes játékos a keréken – aki kipörög, a mellette ülők poharából iszik!',
    resultText: '{winner} kipörgött! Igyál egy-egy kortyot mindkét melletted ülő poharából!'
  },
  {
    id: 'elimination',
    weight: 2,
    kind: 'elimination',
    minPlayers: 3,
    title: '☠️ Kiesős Kerék (Veszélyzóna)',
    subtitle: 'Aki kipörög, az kiesik! 5 főnél indulnak a kortyok (1, 2, 3...), az utolsó 2 pedig VESZÉLYZÓNÁBA kerül!',
    dangerZoneTitle: '⚠️ VESZÉLYZÓNA! ⚠️',
    dangerZoneText: '{finalist1} és {finalist2} maradt utoljára! Egy rövid, vagy 5-5 korty egymás poharából!',
    // Ha a listában szerepel Mátész, amíg több mint 2 játékos van bent, nem eshet ki
    riggedFinalistAliases: ['matesz', 'mate', 'matyas']
  }
  
];
const FLASH_5SEC_PROMPTS = [
  'Sorolj fel 3 dolgot, amit sosem vinnél magaddal egy lakatlan szigetre!',
  'Mondj 3 kifogást, amivel le lehet mondani egy programot az utolsó percben!',
  'Sorolj fel 3 olyan italt, amitől másnap garantált a fejfájás!',
  'Mondj 3 dolgot, amit részegen sosem szabadna megírni üzenetben!',
  'Sorolj fel 3 gyorséttermi kaját, ami hajnali 3-kor a legjobban esik!',
  'Mondj 3 magyar várost, ahol már voltál!',
  'Sorolj fel 3 focicsapatot a Premier League-ből!',
  'Mondj 3 olyan dolgot, amit az első randin ciki lenne csinálni!',
  'Sorolj fel 3 filmet, amit legalább kétszer láttál!',
  'Mondj 3 olyan zenekart vagy előadót, akire mindenki bulizik!',
  'Sorolj fel 3 dolgot, ami most a zsebedben vagy a táskádban van!',
  'Mondj 3 olyan kaját, amit utálsz!',
  'Sorolj fel 3 videójátékot, amivel sokat játszottál!',
  'Mondj 3 autómárkát, ami „B” vagy „M” betűvel kezdődik!',
  'Sorolj fel 3 dolgot, ami tuti ott van egy magyar házibuliban!',
  'Mondj 3 szuperképességet, amit elfogadnál!',
  'Sorolj fel 3 olyan munkát, amit pénzért sem csinálnál!',
  'Mondj 3 híres embert, akivel meginnál egy sört!',
  'Sorolj fel 3 dolgot, amire a legtöbb pénzed elmegy!',
  'Mondj 3 olyan helyet, ahol ciki lenne elaludni!',
  'Sorolj fel 3 koktélt vagy röviditalt!',
  'Mondj 3 sorozatot, amit ledaráltál!',
  'Sorolj fel 3 dolgot, amit a szüleidnek sosem mesélnél el!',
  'Mondj 3 olyan állatot, amit nem tartanál otthon!',
  'Sorolj fel 3 tantárgyat, amit a legjobban utáltál suliban!',
  'Mondj 3 olyan appot a telefonodon, amit naponta megnyitsz!',
  'Sorolj fel 3 okot, amiért megérdemelsz ma még egy kört!',
  'Mondj 3 országot, ahová szívesen elutaznál!',
  'Sorolj fel 3 bűncselekményt, amit öltönyben szoktak elkövetni!',
  'Sorolj fel 3 dolgot, ami tönkretesz egy esküvőt!',
];
const WAVELENGTH_TOPICS = [
  'Premier League focicsapat',
  'Gyorsétteremlánc',
  'Magyar város',
  'Rövidital vagy pia',
  'Autómárka',
  'Film vagy sorozat',
  'Világhírű focista',
  'Szuperhős vagy filmes karakter',
  'Magyar kaja',
  'Videójáték',
  'Zenekar vagy előadó',
  'Állat',
  'Iskolai tantárgy',
  'Ország vagy nyaralóhely',
  'Telefonos alkalmazás',
  'Híres magyar ember',
  'Sportág',
  'Üdítő vagy energiaital',
  'Kifogás késésre',
  'Édesség vagy csoki',
  'Ruhamárka',
  'Hangszer',
  'Házimunka',
  'Kocsma vagy bulihelyszín',
  'Szín',
  'Hónap az évben',
  'Mesefilm',
  'Reggeli kaja',
  'Társasjáték vagy kártyajáték',
  'Szuperhatalom / képesség'
];
const SPY_LOCATIONS = [
  // Helyszínek
  'Szauna', 'Győri vasútállomás', 'Házibuli', 'Strand', 'Mozi',
  'Edzőterem', 'Kocsma', 'Repülőtér', 'Kórház', 'Egyetemi előadó',
  'Zenei fesztivál', 'Pizzéria', 'Kaszinó', 'Bank', 'IKEA áruház',
  'Kemping', 'Szőlőhegy', 'Fodrászat', 'Esküvő', 'Rendőrség',
  'Focistadion', 'Börtön', 'Múzeum', 'Benzinkút', 'Állatkert',
  // Filmes
  'Batman', 'Pókember', 'Harry Potter', 'Star Wars', 'Hulk',
  'Villám McQueen', 'James Bond', 'Joker',
  // Sport
  'Foci', 'Boksz', 'Forma 1', 'Curling', 'Sakk',
  // Káosz
  'Drunk Driving', 'Pálinka', 'Sör', 'Patyi', 'Adócsalás',
  'Szerencsejáték', 'Blackout',
  // Állat
  'Koala', 'Orrszarvú (Rhino)', 'Szurikáta', 'Kapibara (Capybara)'
];