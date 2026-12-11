import type { TasteItem } from "./types";

/**
 * Starting content. Everything here can be extended from the app itself —
 * places and taste items they add are stored next to these, not instead.
 */

export type Place = { id: string; title: string; area: string; cat: PlaceCat; emoji: string; note: string };
export type PlaceCat = "manzara" | "yuruyus" | "muze" | "lezzet" | "kahve" | "gece" | "kacamak";

export const PLACE_CATS: { id: PlaceCat; label: string; emoji: string }[] = [
  { id: "manzara", label: "Manzara", emoji: "🌅" },
  { id: "yuruyus", label: "Yürüyüş", emoji: "🚶" },
  { id: "kahve", label: "Kahve & Kahvaltı", emoji: "☕" },
  { id: "lezzet", label: "Lezzet", emoji: "🍽️" },
  { id: "muze", label: "Müze & Sanat", emoji: "🖼️" },
  { id: "gece", label: "Akşam & Sahne", emoji: "🎶" },
  { id: "kacamak", label: "Kaçamak", emoji: "🧺" },
];

export const PLACES: Place[] = [
  { id: "p:salacak", title: "Salacak sahilinde gün batımı", area: "Üsküdar", cat: "manzara", emoji: "🌇", note: "Kız Kulesi karşınızda, elinizde çay. Klasik ama hiç eskimiyor." },
  { id: "p:camlica", title: "Büyük Çamlıca Tepesi", area: "Üsküdar", cat: "manzara", emoji: "⛰️", note: "Bütün şehir ayağınızın altında. Akşamüstü gidin, ışıklar yanarken inin." },
  { id: "p:pierreloti", title: "Pierre Loti Tepesi", area: "Eyüpsultan", cat: "manzara", emoji: "🚡", note: "Teleferikle çıkın, Haliç manzarasına karşı çay için." },
  { id: "p:galata", title: "Galata Kulesi ve çevresi", area: "Beyoğlu", cat: "manzara", emoji: "🗼", note: "Kuleye çıkmasanız da çevresindeki sokaklarda kaybolmak yeter." },
  { id: "p:vapur", title: "Vapurla Boğaz turu", area: "Eminönü", cat: "manzara", emoji: "⛴️", note: "Şehir Hatları Boğaz turu. Martılara simit, size manzara." },
  { id: "p:kuzguncuk", title: "Kuzguncuk sokakları", area: "Üsküdar", cat: "yuruyus", emoji: "🏡", note: "Renkli ahşap evler, bostan, küçük kafeler. Pazar sabahı için ideal." },
  { id: "p:balat", title: "Balat & Fener", area: "Fatih", cat: "yuruyus", emoji: "🎨", note: "Renkli evler, antikacılar, yokuşlar. Fotoğraf makinesini unutmayın." },
  { id: "p:moda", title: "Moda sahili", area: "Kadıköy", cat: "yuruyus", emoji: "🌊", note: "Çarşıdan dondurma alıp sahil boyunca yürüyün, çimlere oturun." },
  { id: "p:bebek", title: "Arnavutköy – Bebek sahili", area: "Beşiktaş", cat: "yuruyus", emoji: "🚲", note: "Boğaz kıyısında uzun bir yürüyüş, sonunda Bebek'te kahve." },
  { id: "p:emirgan", title: "Emirgan Korusu", area: "Sarıyer", cat: "yuruyus", emoji: "🌷", note: "Nisan'da lale festivali. Her mevsim piknik ve köşk kahvaltısı." },
  { id: "p:yildiz", title: "Yıldız Parkı", area: "Beşiktaş", cat: "yuruyus", emoji: "🌳", note: "Şehrin ortasında orman gibi. Sessiz bir öğleden sonra." },
  { id: "p:belgrad", title: "Belgrad Ormanı", area: "Sarıyer", cat: "kacamak", emoji: "🌲", note: "Bentler arası yürüyüş, piknik. Şehirden kaçmak isteyince." },
  { id: "p:buyukada", title: "Büyükada", area: "Adalar", cat: "kacamak", emoji: "🚴", note: "Vapurla gidin, bisiklet kiralayın, çamlar arasında bir tur." },
  { id: "p:polonezkoy", title: "Polonezköy", area: "Beykoz", cat: "kacamak", emoji: "🥞", note: "Köy kahvaltısı ve doğa yürüyüşü. Hafta sonu sabahı." },
  { id: "p:kadikoy", title: "Kadıköy Çarşı", area: "Kadıköy", cat: "lezzet", emoji: "🧀", note: "Turşucu, şarküteri, balıkçı, kokoreççi. Aç gidin, tadarak gezin." },
  { id: "p:karakoy", title: "Karaköy'de kahvaltı", area: "Beyoğlu", cat: "kahve", emoji: "🍳", note: "Sokak sokak kahvaltıcı ve kafe. Uzun, tembel bir pazar." },
  { id: "p:cihangir", title: "Cihangir kafeleri", area: "Beyoğlu", cat: "kahve", emoji: "☕", note: "Kedili sokaklar, küçük kafeler, kitap." },
  { id: "p:ortakoy", title: "Ortaköy'de kumpir", area: "Beşiktaş", cat: "lezzet", emoji: "🥔", note: "Köprünün dibinde kumpir, waffle ve meydanda oturmak." },
  { id: "p:rumelihisari", title: "Rumeli Hisarı önünde çay", area: "Sarıyer", cat: "kahve", emoji: "🏰", note: "Hisarın dibinde, Boğaz kıyısında çay bahçeleri." },
  { id: "p:istanbulmodern", title: "İstanbul Modern", area: "Karaköy", cat: "muze", emoji: "🖼️", note: "Galataport'ta, deniz kenarında modern sanat." },
  { id: "p:pera", title: "Pera Müzesi", area: "Beyoğlu", cat: "muze", emoji: "🐢", note: "Kaplumbağa Terbiyecisi burada. Sonrasında İstiklal'de yürüyüş." },
  { id: "p:arter", title: "Arter", area: "Dolapdere", cat: "muze", emoji: "🔷", note: "Çağdaş sanat; sergiler sık değişir, takvime bakın." },
  { id: "p:sabanci", title: "Sakıp Sabancı Müzesi", area: "Emirgan", cat: "muze", emoji: "🏛️", note: "Boğaz manzaralı bahçe ve büyük sergiler." },
  { id: "p:rahmikoc", title: "Rahmi M. Koç Müzesi", area: "Hasköy", cat: "muze", emoji: "🚂", note: "Trenler, uçaklar, denizaltı. İçinizdeki çocuk için." },
  { id: "p:yerebatan", title: "Yerebatan Sarnıcı", area: "Fatih", cat: "muze", emoji: "🏺", note: "Loş ışık, sütunlar, Medusa başları. Etkileyici bir yarım saat." },
  { id: "p:akm", title: "Atatürk Kültür Merkezi", area: "Taksim", cat: "gece", emoji: "🎭", note: "Opera, bale, konser. Programa bakıp bir akşam ayarlayın." },
  { id: "p:zorlu", title: "Zorlu PSM", area: "Beşiktaş", cat: "gece", emoji: "🎤", note: "Müzikaller ve konserler. Biletleri erken alın." },
  { id: "p:bomontiada", title: "Bomontiada", area: "Şişli", cat: "gece", emoji: "🍻", note: "Eski bira fabrikası: konser, yemek, bahçe." },
  { id: "p:salon", title: "Salon İKSV", area: "Şişhane", cat: "gece", emoji: "🎷", note: "Küçük salon, yakın sahne. Caz ve alternatif konserler." },
  { id: "p:sinema", title: "Kadıköy'de sinema gecesi", area: "Kadıköy", cat: "gece", emoji: "🎬", note: "Film, ardından Moda'da yürüyüş ve tatlı." },
];

const T = (cat: TasteItem["cat"], emoji: string, labels: string[]): TasteItem[] =>
  labels.map((label) => ({ id: `t:${cat}:${slug(label)}`, cat, label, emoji }));

export function slug(s: string): string {
  return s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export const TASTE_CATS: { id: TasteItem["cat"]; label: string; emoji: string }[] = [
  { id: "yemek", label: "Yemek", emoji: "🍕" },
  { id: "film", label: "Film", emoji: "🎬" },
  { id: "dizi", label: "Dizi", emoji: "📺" },
  { id: "aktivite", label: "Aktivite", emoji: "🎳" },
  { id: "muzik", label: "Müzik", emoji: "🎧" },
];

export const TASTES: TasteItem[] = [
  ...T("yemek", "🍽️", [
    "Lahmacun", "İskender", "Mantı", "Karnıyarık", "Sushi", "Pizza", "Hamburger", "Kokoreç", "Midye dolma",
    "Balık", "Çiğ köfte", "Döner", "Menemen", "Kumpir", "Pide", "Adana kebap", "Taco", "Ramen", "Makarna",
    "Mercimek çorbası", "Kuru fasulye", "Sarma", "Hünkar beğendi", "Waffle", "Baklava", "Künefe", "Sütlaç",
    "Tiramisu", "Cheesecake", "Dondurma", "Hint yemeği", "Çin yemeği", "Kahvaltı tabağı", "Kelle paça",
    "İşkembe", "Avokado", "Mantar", "Patlıcan", "Acı biber", "Zeytin",
  ]),
  ...T("film", "🎬", [
    "Matrix", "Inception", "Interstellar", "Titanic", "La La Land", "Pulp Fiction", "Yüzüklerin Efendisi",
    "Harry Potter serisi", "Parazit", "Joker", "Esaretin Bedeli", "Forrest Gump", "Amélie", "Notebook",
    "Before Sunrise", "Eternal Sunshine", "Avatar", "Oppenheimer", "Barbie", "Dune", "Babam ve Oğlum",
    "Vizontele", "G.O.R.A.", "Kış Uykusu", "Recep İvedik", "Hababam Sınıfı", "The Godfather",
    "Spirited Away", "Shrek", "Toy Story", "Mamma Mia!", "Pride & Prejudice", "Fight Club", "Gladiator",
    "Her", "Whiplash", "Korku filmleri", "Marvel filmleri", "Romantik komediler", "Belgeseller",
  ]),
  ...T("dizi", "📺", [
    "Friends", "The Office", "Breaking Bad", "Game of Thrones", "Stranger Things", "Dark", "La Casa de Papel",
    "Sherlock", "The Crown", "Peaky Blinders", "Squid Game", "Wednesday", "Black Mirror", "How I Met Your Mother",
    "Brooklyn Nine-Nine", "Modern Family", "Gilmore Girls", "Grey's Anatomy", "Succession", "The Bear",
    "Severance", "The Last of Us", "Ezel", "Leyla ile Mecnun", "Avrupa Yakası", "Behzat Ç.", "Kurtlar Vadisi",
    "Yaprak Dökümü", "Bir Başkadır", "Gibi", "Kore dizileri", "Anime", "Reality şovlar", "Yemek yarışmaları",
  ]),
  ...T("aktivite", "🎳", [
    "Konser", "Tiyatro", "Sinema", "Müze gezmek", "Kamp", "Bisiklet", "Yürüyüş", "Bowling", "Kaçış oyunu",
    "Karaoke", "Dans etmek", "Yemek yapmak", "Kutu oyunları", "Video oyunları", "Piknik", "Denize girmek",
    "Kayak", "Spor salonu", "Yoga", "Alışveriş", "Fotoğraf çekmek", "Seyahat", "Evde film gecesi",
    "Erken kalkmak", "Gece gezmek", "Kitap okumak", "Kahve keşfi", "Atölyeler", "Festival", "Lunapark",
  ]),
  ...T("muzik", "🎧", [
    "Türkçe pop", "Türkçe rock", "Arabesk", "Türk sanat müziği", "Türkü", "Rap", "Jazz", "Klasik müzik",
    "Indie", "Elektronik", "Metal", "R&B", "Lo-fi", "K-pop", "Latin", "80'ler", "90'lar", "Film müzikleri",
  ]),
];

/** One question a day, the same for both. Answers are revealed once both have answered. */
export const QUESTIONS: string[] = [
  "Benimle ilgili ilk fark ettiğin şey neydi?",
  "Birlikte gitmek istediğin bir şehir hangisi, neden?",
  "Son zamanlarda seni en çok güldüren anımız?",
  "Mükemmel bir pazar günü sence nasıl geçer?",
  "Bende en sevdiğin küçük alışkanlık ne?",
  "Çocukken ne olmak istiyordun?",
  "Birlikte öğrenmek istediğin bir şey var mı?",
  "Bir süper gücün olsa ne olurdu?",
  "En sevdiğin anımızı tek bir kelimeyle anlat.",
  "Kötü bir günde sana iyi gelecek şey ne?",
  "Bu yıl birlikte yapmak istediğin üç şey?",
  "Hangi şarkı seni bana hatırlatıyor?",
  "Hiç söylemediğin ama düşündüğün bir iltifat?",
  "Birlikte bir restoran açsak adı ne olurdu?",
  "Sence en iyi buluşmamız hangisiydi?",
  "Beş yıl sonra bir salı akşamı ne yapıyor oluruz?",
  "En çok hangi konuda birbirimize benziyoruz?",
  "En çok hangi konuda birbirimizden farklıyız?",
  "Bir gün tamamen benim yerimde olsan ilk ne yapardın?",
  "Kendine ait en sevdiğin özellik ne?",
  "Birlikte izlediğimiz en iyi şey neydi?",
  "Sana kendini sevilmiş hissettiren şey ne?",
  "İlk buluşmamızda aklından ne geçiyordu?",
  "Bir hafta boyunca tek bir yemek yiyecek olsan hangisi?",
  "Hayalindeki evin en önemli köşesi neresi?",
  "Benden öğrendiğin bir şey var mı?",
  "Unutamadığın bir rüya?",
  "Şu an bir yere ışınlanabilsek nereye giderdik?",
  "Birlikte hangi hayvanı sahiplenirdik, adı ne olurdu?",
  "Seni en çok ne sinirlendirir? (Not alıyorum 📝)",
  "En sevdiğin mevsim ve neden?",
  "Benim için bir film çekseler adı ne olurdu?",
  "Hangi küçük şey gününü güzelleştirir?",
  "Yapmaya korktuğun ama denemek istediğin bir şey?",
  "Birlikte bir gelenek başlatsak ne olsun?",
  "Hayatında dönüm noktası dediğin bir an?",
  "Bir sabah seni nasıl uyandırayım?",
  "Sana yazılmış en güzel mesaj neydi?",
  "Bizi bir renkle anlatsan hangisi?",
  "Yaşlanınca birlikte ne yapmak isterdin?",
  "Bugün sana ne yapsam mutlu olursun?",
  "Gizli yeteneğin ne?",
  "En sevdiğin İstanbul semti hangisi?",
  "İlişkimizde en gurur duyduğun şey ne?",
  "Benimle ilgili hâlâ merak ettiğin bir şey?",
  "Birlikte gittiğimiz yerlerden en çok hangisini sevdin?",
  "Bir tatil planlasak: deniz mi, dağ mı, şehir mi?",
  "Birlikte okumak istediğin bir kitap?",
  "Tartıştığımızda sana en iyi gelen şey ne?",
  "Bir günlüğüne yer değiştirsek en çok neye şaşırırdın?",
];

export function questionFor(day: string): string {
  // Days since an epoch, so the same date always gives the same question.
  const n = Math.floor(Date.parse(`${day}T12:00:00Z`) / 86400000);
  return QUESTIONS[((n % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length];
}

export const PLAN_KINDS: { emoji: string; title: string }[] = [
  { emoji: "☕", title: "Kahve" },
  { emoji: "🍝", title: "Yemek" },
  { emoji: "🎬", title: "Sinema" },
  { emoji: "🎵", title: "Konser" },
  { emoji: "🚶", title: "Yürüyüş" },
  { emoji: "🏠", title: "Evde" },
  { emoji: "🧺", title: "Piknik" },
  { emoji: "✨", title: "Sürpriz" },
];
