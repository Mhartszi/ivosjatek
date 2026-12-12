// =========================================================================
// MINI-JÁTÉKOK KÖZÖS ADATBANKJA (Bomba + Pörgetőkerék + Fő játék T-20)
// =========================================================================

const BOMB_TOPICS = [
  // Klasszikus / pörgős
  { pack: 'classic', text: 'Sörmárkák' },
  { pack: 'classic', text: 'Röviditalok és koktélok' },
  { pack: 'classic', text: 'Magyar városok' },
  { pack: 'classic', text: 'Európai fővárosok' },
  { pack: 'classic', text: 'Autómárkák' },
  { pack: 'classic', text: 'Focicsapatok' },
  { pack: 'classic', text: 'Dolgok, amik a hűtőben vannak' },
  { pack: 'classic', text: 'Dolgok, amik elférnek a zsebedben' },
  { pack: 'classic', text: 'Gyorséttermi kaják' },
  { pack: 'classic', text: 'Film- vagy sorozatcímek' },
  { pack: 'classic', text: 'Videójátékok' },
  { pack: 'classic', text: 'Magyar zenekarok / előadók' },
  { pack: 'classic', text: 'Külföldi zenekarok / előadók' },
  { pack: 'classic', text: 'Állatok, amiknek négy lába van' },
  { pack: 'classic', text: 'Dolgok, amik pirosak' },
  { pack: 'classic', text: 'Sportágak' },
  { pack: 'classic', text: 'Pizza feltétek' },
  { pack: 'classic', text: 'Telefonos appok' },
  { pack: 'classic', text: 'Üdítők és energiaitalok' },
  { pack: 'classic', text: 'Szuperhősök vagy filmes főgonoszok' },
  { pack: 'classic', text: 'Szakmák / munkakörök' },
  { pack: 'classic', text: 'Dolgok a fürdőszobában' },
  { pack: 'classic', text: 'Hangszer nevek' },
  { pack: 'classic', text: 'Történelmi személyek' },
  { pack: 'classic', text: 'Olyan dolgok, amik árammal működnek' },
  { pack: 'classic', text: 'Magyar kaják' },
  { pack: 'classic', text: 'Ünnepek és fesztiválok' },
  { pack: 'classic', text: 'Sztárok vagy celebek' },

  // Buli / 18+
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
  'Sör', 'Fröccs', 'Feles', 'Megúsztad', 'Dupla korty', 'Közös koccintás'
];