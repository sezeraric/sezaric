import type { SignId } from "./types";

/**
 * Burç uyumu — for fun, but computed, not random.
 *
 * Compatibility comes from the two classic ingredients: the elements (fire,
 * earth, air, water) and the angle between the signs on the zodiac wheel
 * (trine, square, opposition…). "Tehlikeli anlar" come from how each element
 * and modality behaves in a fight, which yields concrete roles: who should
 * step back, who should reopen the conversation.
 *
 * The daily sky uses the Moon's actual ecliptic longitude (a low-precision
 * formula, good to a degree or two — enough to name the sign).
 */

export type Element = "ates" | "toprak" | "hava" | "su";
export type Modality = "oncu" | "sabit" | "degisken";

export type Sign = {
  id: SignId;
  name: string;
  symbol: string;
  element: Element;
  modality: Modality;
  /** [month, day] the sign starts on. */
  start: [number, number];
  range: string;
  trait: string;
};

export const SIGNS: Sign[] = [
  { id: "koc", name: "Koç", symbol: "♈", element: "ates", modality: "oncu", start: [3, 21], range: "21 Mar – 19 Nis", trait: "Cesur, aceleci, dürüst" },
  { id: "boga", name: "Boğa", symbol: "♉", element: "toprak", modality: "sabit", start: [4, 20], range: "20 Nis – 20 May", trait: "Sadık, keyif düşkünü, inatçı" },
  { id: "ikizler", name: "İkizler", symbol: "♊", element: "hava", modality: "degisken", start: [5, 21], range: "21 May – 20 Haz", trait: "Meraklı, konuşkan, değişken" },
  { id: "yengec", name: "Yengeç", symbol: "♋", element: "su", modality: "oncu", start: [6, 21], range: "21 Haz – 22 Tem", trait: "Şefkatli, korumacı, alıngan" },
  { id: "aslan", name: "Aslan", symbol: "♌", element: "ates", modality: "sabit", start: [7, 23], range: "23 Tem – 22 Ağu", trait: "Cömert, gururlu, sahne sever" },
  { id: "basak", name: "Başak", symbol: "♍", element: "toprak", modality: "degisken", start: [8, 23], range: "23 Ağu – 22 Eyl", trait: "Titiz, yardımsever, eleştirel" },
  { id: "terazi", name: "Terazi", symbol: "♎", element: "hava", modality: "oncu", start: [9, 23], range: "23 Eyl – 22 Eki", trait: "Zarif, uzlaşmacı, kararsız" },
  { id: "akrep", name: "Akrep", symbol: "♏", element: "su", modality: "sabit", start: [10, 23], range: "23 Eki – 21 Kas", trait: "Tutkulu, derin, kıskanç" },
  { id: "yay", name: "Yay", symbol: "♐", element: "ates", modality: "degisken", start: [11, 22], range: "22 Kas – 21 Ara", trait: "Özgür, iyimser, patavatsız" },
  { id: "oglak", name: "Oğlak", symbol: "♑", element: "toprak", modality: "oncu", start: [12, 22], range: "22 Ara – 19 Oca", trait: "Hırslı, sorumlu, mesafeli" },
  { id: "kova", name: "Kova", symbol: "♒", element: "hava", modality: "sabit", start: [1, 20], range: "20 Oca – 18 Şub", trait: "Özgün, bağımsız, soğuk görünen" },
  { id: "balik", name: "Balık", symbol: "♓", element: "su", modality: "degisken", start: [2, 19], range: "19 Şub – 20 Mar", trait: "Hayalperest, duygusal, kaçan" },
];

export const ELEMENT: Record<Element, { name: string; emoji: string; fight: string; need: string }> = {
  ates: { name: "Ateş", emoji: "🔥", fight: "Hızlı parlar, sesini yükseltir, çabuk da söner.", need: "Hemen konuşup bitirmek ister." },
  toprak: { name: "Toprak", emoji: "🌱", fight: "Susar, inatlaşır, kapıyı içeriden kilitler.", need: "Somut bir çözüm ve zaman ister." },
  hava: { name: "Hava", emoji: "🌬️", fight: "Tartışmayı mantığa çeker, duyguyu küçümser gibi görünür.", need: "Konuşarak, anlaşılarak rahatlar." },
  su: { name: "Su", emoji: "💧", fight: "Kırılır, içine kapanır, kırgınlığı biriktirir.", need: "Önce duygusunun görülmesini ister." },
};

export const MODALITY: Record<Modality, { name: string; fight: string }> = {
  oncu: { name: "Öncü", fight: "kontrolü ele almak ister" },
  sabit: { name: "Sabit", fight: "geri adım atmakta zorlanır" },
  degisken: { name: "Değişken", fight: "konuyu değiştirip kaçabilir" },
};

export function sign(id?: SignId): Sign | undefined {
  return SIGNS.find((s) => s.id === id);
}

export function signFromDate(iso: string): SignId | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return undefined;
  const month = Number(m[2]);
  const day = Number(m[3]);
  // Walk backwards from the last sign whose start is on or before the date.
  const sorted = [...SIGNS].sort((a, b) => a.start[0] * 100 + a.start[1] - (b.start[0] * 100 + b.start[1]));
  let found = sorted[sorted.length - 1]; // Oğlak covers early January
  for (const s of sorted) if (month * 100 + day >= s.start[0] * 100 + s.start[1]) found = s;
  return found.id;
}

const ORDER: SignId[] = SIGNS.map((s) => s.id);

function distance(a: SignId, b: SignId): number {
  const d = Math.abs(ORDER.indexOf(a) - ORDER.indexOf(b)) % 12;
  return Math.min(d, 12 - d);
}

const PAIR_BASE: Record<string, number> = {
  "ates-ates": 78, "toprak-toprak": 80, "hava-hava": 76, "su-su": 82,
  "ates-hava": 86, "su-toprak": 88,
  "ates-toprak": 52, "ates-su": 44, "hava-su": 50, "hava-toprak": 48,
};

function pairKey(a: Element, b: Element): string {
  return [a, b].sort().join("-");
}

const ASPECT: Record<number, { name: string; delta: number; text: string }> = {
  0: { name: "Aynı burç", delta: 4, text: "Aynada kendinizi görüyorsunuz: anlaşmak kolay, sıkılmak da." },
  1: { name: "Komşu burçlar", delta: -4, text: "Yan yanasınız ama farklı dillerden konuşuyorsunuz; tercüme gerekebilir." },
  2: { name: "Altmışlık açı", delta: 8, text: "Arkadaşça, kolay akan bir uyum. Birbirinizi kolayca güldürürsünüz." },
  3: { name: "Kare açı", delta: -12, text: "Sürtüşme yüksek; doğru yönetilirse bu sürtüşme tutku olur." },
  4: { name: "Üçgen açı", delta: 12, text: "Burçlar arasının en rahat açısı. Doğal bir ritminiz var." },
  5: { name: "Yüz ellilik açı", delta: -8, text: "Birbirinizi çözmek emek ister; sürekli küçük ayarlar gerekir." },
  6: { name: "Karşıt burçlar", delta: 2, text: "Zıtlar çeker: güçlü çekim, ama ayna etkisi tartışmaları büyütür." },
};

export type Warning = { level: "kritik" | "dikkat" | "ipucu"; title: string; text: string };

export type Compat = {
  score: number;
  aspect: { name: string; text: string };
  elements: string;
  strengths: string[];
  /** Who brakes and who builds the bridge when it gets heated. */
  roles: { brake: string; bridge: string; why: string };
  warnings: Warning[];
};

const STRENGTHS: Record<string, string[]> = {
  "ates-ates": ["Enerjiniz hiç bitmez; plan yapmadan çıkıp macera yaşarsınız.", "Birbirinizi gaza getirmekte ustasınız."],
  "toprak-toprak": ["Güven ve istikrar sizin olayınız; söz verdiğinizi yaparsınız.", "Ortak hedef koyunca durdurulamazsınız."],
  "hava-hava": ["Saatlerce konuşabilirsiniz; sohbetiniz hiç bitmez.", "Birbirinize alan tanımayı bilirsiniz."],
  "su-su": ["Söylemeden anlarsınız; duygusal bağınız çok derin.", "Birbirinizin en güvenli limanısınız."],
  "ates-hava": ["Hava ateşi büyütür: fikirler ve heyecan sizde hızla yayılır.", "Sosyal, eğlenceli ve spontane bir ikilisiniz."],
  "su-toprak": ["Su toprağı besler: biri şefkat, diğeri güven verir.", "Yuva kurmaya en yatkın ikililerden."],
  "ates-toprak": ["Biri hayal eder, diğeri gerçekleştirir.", "Ateş heyecan, toprak denge getirir."],
  "ates-su": ["Çekim çok güçlü; tutkulu bir ikili.", "Birbirinize hiç bilmediğiniz duyguları öğretirsiniz."],
  "hava-su": ["Biri duyguyu, diğeri sözü getirir; birlikte tam bir cümle olursunuz.", "Romantik ve hayalperest anlarınız çok güzel."],
  "hava-toprak": ["Biri fikir üretir, diğeri onu sağlam bir plana çevirir.", "Birbirinizin eksik yanını tamamlarsınız."],
};

const ELEMENT_WARNINGS: Record<string, Warning[]> = {
  "ates-su": [{ level: "kritik", title: "Buhar riski 💨", text: "Ateş sesini yükseltince Su kapanır; Su sustukça Ateş daha çok bağırır. Ses yükseldiği an mola verin, 20 dakika sonra kaldığınız yerden devam." }],
  "ates-toprak": [{ level: "dikkat", title: "Hız farkı", text: "Ateş ‘hemen şimdi’, Toprak ‘bir düşüneyim’ der. Acele ettirmek Toprak'ı inatlaştırır; büyük kararlar için bir gün süre koyun." }],
  "hava-su": [{ level: "dikkat", title: "Mantık mı, duygu mu?", text: "Su ‘hissediyorum’ derken Hava ‘ama mantıklı değil’ derse yangın çıkar. Önce duyguyu onaylayın, çözüm sonra." }],
  "hava-toprak": [{ level: "dikkat", title: "Havada kalan sözler", text: "Hava çok söz verir, Toprak her birini kaydeder. Tutamayacağınız sözü vermeyin; Toprak unutmaz." }],
  "ates-ates": [{ level: "dikkat", title: "İki alev", text: "İkiniz de aynı anda parlarsınız. Kural: biri parladığında diğeri ‘tamam, sonra konuşalım’ diyebilsin." }],
  "su-su": [{ level: "dikkat", title: "Sessiz küskünlük", text: "İkiniz de kırgınlığı söylemek yerine beklersiniz. ‘Bir şey yok’ yasak kelime olsun." }],
  "hava-hava": [{ level: "ipucu", title: "Fazla düşünmek", text: "Her şeyi konuşup hiçbir şeyi hissetmeme riski. Arada telefonları bırakıp sadece birlikte olun." }],
  "toprak-toprak": [{ level: "ipucu", title: "Rutin tuzağı", text: "Güvenli ama tekdüze olabilir. Ayda bir kez hiç yapmadığınız bir şeyi deneyin (çarkı çevirin!)." }],
};

const MODALITY_WARNINGS: Record<string, Warning> = {
  "oncu-oncu": { level: "kritik", title: "Kaptanlık kavgası ⚓", text: "İkiniz de dümene geçmek istersiniz. Plan yapma sırasını dönüşümlü tutun: bu hafta biri, gelecek hafta öbürü karar versin." },
  "sabit-sabit": { level: "kritik", title: "İnat düğümü 🪢", text: "İkiniz de geri adım atmazsınız ve küslük uzar. Kural: 24 saati geçen küslük yok; ilk ‘haklı olabilirsin’ diyen akşam yemeğini seçer." },
  "degisken-degisken": { level: "dikkat", title: "Karar felci 🌀", text: "‘Bilmem, sen söyle’ döngüsü. Karar veremediğinizde çarkı çevirin, itiraz hakkı yok." },
  "oncu-sabit": { level: "dikkat", title: "Zorlamak vs. direnmek", text: "Öncü olan iter, Sabit olan direnir. Öncü taraf talep etmek yerine seçenek sunsun." },
  "degisken-oncu": { level: "ipucu", title: "Lider ve uyumlu", text: "Öncü yönetir, Değişken uyum sağlar; ama Değişken'in de fikri sorulsun, yoksa sessizce uzaklaşır." },
  "degisken-sabit": { level: "ipucu", title: "Esneklik farkı", text: "Değişken son dakika plan değiştirir, Sabit bundan nefret eder. Plan değişikliğini en az birkaç saat önce haber verin." },
};

/** Higher = flares up faster in a fight. */
function heat(s: Sign): number {
  const e = { ates: 4, hava: 3, toprak: 2, su: 1 }[s.element];
  const m = { oncu: 1.5, sabit: 1, degisken: 0.5 }[s.modality];
  return e + m;
}

export function compatibility(a: { name: string; sign: SignId }, b: { name: string; sign: SignId }): Compat {
  const sa = sign(a.sign)!;
  const sb = sign(b.sign)!;
  const d = distance(sa.id, sb.id);
  const key = pairKey(sa.element, sb.element);
  const base = PAIR_BASE[key] ?? 60;
  const aspect = ASPECT[d];
  const score = Math.max(28, Math.min(97, base + aspect.delta));

  const [hot, cool] = heat(sa) >= heat(sb) ? [a, b] : [b, a];
  const hotSign = hot === a ? sa : sb;
  const coolSign = hot === a ? sb : sa;

  const roles = {
    brake: hot.name,
    bridge: cool.name,
    why: `Tartışırken ${hot.name} (${ELEMENT[hotSign.element].name}) daha çabuk ısınır: ${ELEMENT[hotSign.element].fight.toLocaleLowerCase("tr")} ${cool.name} (${ELEMENT[coolSign.element].name}) ise ${MODALITY[coolSign.modality].fight}. Gerilim yükseldiğinde ${hot.name} frene bassın ve pasif kalsın; ${cool.name} küsmeden, sakinleşince konuşmayı yeniden başlatsın.`,
  };

  const warnings: Warning[] = [];
  warnings.push(...(ELEMENT_WARNINGS[key] ?? []));
  const mKey = [sa.modality, sb.modality].sort().join("-");
  if (MODALITY_WARNINGS[mKey]) warnings.push(MODALITY_WARNINGS[mKey]);
  if (d === 3) warnings.push({ level: "kritik", title: "Kare açı ⚡", text: "Küçük şeyler büyük kavgaya dönebilir. Aç, yorgun veya uykusuzken önemli konu açmayın." });
  if (d === 6) warnings.push({ level: "dikkat", title: "Ayna etkisi 🪞", text: "Birbirinizde en çok kızdığınız şey, kendinizde kabul etmediğiniz şey olabilir. Suçlamak yerine ‘ben’ diliyle konuşun." });
  if (d === 0) warnings.push({ level: "ipucu", title: "Aynı zaaflar", text: "Aynı burçsunuz; zayıf noktalarınız da aynı. Biri düştüğünde diğeri onunla birlikte düşmesin." });
  if (sa.id === "akrep" || sb.id === "akrep") warnings.push({ level: "dikkat", title: "Kıskançlık alarmı", text: "Akrep belirsizliği sevmez. Nerede olduğunuzu kısa bir mesajla söylemek büyük kavgaları önler." });
  if (sa.id === "yay" || sb.id === "yay") warnings.push({ level: "ipucu", title: "Özgürlük alanı", text: "Yay sıkıştırılınca kaçar. Arkadaşlarla ayrı geçen bir akşam ilişkiye nefes aldırır." });

  return {
    score,
    aspect: { name: aspect.name, text: aspect.text },
    elements: `${ELEMENT[sa.element].emoji} ${ELEMENT[sa.element].name} + ${ELEMENT[sb.element].emoji} ${ELEMENT[sb.element].name}`,
    strengths: STRENGTHS[key] ?? [],
    roles,
    warnings,
  };
}

/* ---------- the sky today ---------- */

/** Moon's ecliptic longitude in degrees (low precision, ~1–2°). */
export function moonLongitude(date: Date): number {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  const rad = Math.PI / 180;
  const L = 218.316 + 13.176396 * d; // mean longitude
  const M = 134.963 + 13.064993 * d; // mean anomaly
  const F = 93.272 + 13.22935 * d; // argument of latitude
  const D = 297.85 + 12.190749 * d; // elongation
  const Ms = 357.529 + 0.98560028 * d; // sun's mean anomaly
  const lon =
    L +
    6.289 * Math.sin(M * rad) +
    1.274 * Math.sin((2 * D - M) * rad) +
    0.658 * Math.sin(2 * D * rad) -
    0.186 * Math.sin(Ms * rad) -
    0.114 * Math.sin(2 * F * rad);
  return ((lon % 360) + 360) % 360;
}

export function moonSign(date: Date): Sign {
  // The wheel starts at Koç (0°).
  return SIGNS[Math.floor(moonLongitude(date) / 30)];
}

/**
 * Retrograde windows (approximate dates). Communication and old topics are the
 * traditional themes; we turn them into practical nudges.
 */
const RETRO: { planet: "Merkür" | "Venüs"; from: string; to: string }[] = [
  { planet: "Merkür", from: "2026-02-26", to: "2026-03-20" },
  { planet: "Merkür", from: "2026-06-29", to: "2026-07-23" },
  { planet: "Venüs", from: "2026-10-03", to: "2026-11-14" },
  { planet: "Merkür", from: "2026-10-24", to: "2026-11-13" },
  { planet: "Merkür", from: "2027-02-09", to: "2027-03-03" },
  { planet: "Merkür", from: "2027-06-10", to: "2027-07-04" },
  { planet: "Merkür", from: "2027-10-07", to: "2027-10-28" },
];

const CLASH: Record<Element, Element[]> = { ates: ["su"], su: ["ates"], hava: ["toprak"], toprak: ["hava"] };

export type DailySky = { moon: Sign; notes: Warning[]; retro?: { planet: string; to: string }; nextRetro?: { planet: string; from: string } };

export function dailySky(people: { name: string; sign?: SignId }[], now = new Date()): DailySky {
  const moon = moonSign(now);
  const notes: Warning[] = [];
  for (const p of people) {
    const s = sign(p.sign);
    if (!s) continue;
    if (s.id === moon.id) {
      notes.push({ level: "ipucu", title: `${p.name} bugün parlıyor ✨`, text: `Ay ${moon.name} burcunda: ${p.name} için enerji ve duygular yüksek. İstediği bir şey varsa bugün söyler.` });
    } else if (distance(s.id, moon.id) === 6) {
      notes.push({ level: "kritik", title: `${p.name} bugün hassas`, text: `Ay ${p.name}'in karşıt burcunda (${moon.name}). Ufak şeylere alınabilir; ${people.find((x) => x !== p)?.name ?? "diğeri"} bugün sabırlı olsun, iğneleyici şaka yok.` });
    } else if (CLASH[s.element].includes(moon.element)) {
      notes.push({ level: "dikkat", title: `${p.name} için gergin bir gün`, text: `Ay ${ELEMENT[moon.element].name} burcunda, ${p.name} ${ELEMENT[s.element].name} grubunda. Önemli konuları yarına bırakmak iyi olabilir.` });
    } else if (s.element === moon.element) {
      notes.push({ level: "ipucu", title: `${p.name} kendi elementinde`, text: `Ay ${moon.name} burcunda; ${p.name} bugün rahat ve uyumlu. Plan önermek için iyi gün.` });
    }
  }
  const today = now.toISOString().slice(0, 10);
  const active = RETRO.find((r) => r.from <= today && today <= r.to);
  const next = RETRO.find((r) => r.from > today);
  if (active) {
    notes.push({
      level: "dikkat",
      title: `${active.planet} retrosu`,
      text:
        active.planet === "Merkür"
          ? "Yanlış anlaşılmalara açık dönem: önemli konuları mesajla değil yüz yüze konuşun, planları teyit edin."
          : "Eski kırgınlıklar ve geçmiş konular gündeme gelebilir. Eski defterleri açmadan önce iki kez düşünün.",
    });
  }
  return {
    moon,
    notes,
    retro: active ? { planet: active.planet, to: active.to } : undefined,
    nextRetro: next ? { planet: next.planet, from: next.from } : undefined,
  };
}
