import { ITEMS, type ItemId } from "../items";
import { pick, shuffle } from "../engine/random";
import type { Card, ChooseRound, GameContent, Level } from "../engine/types";
import { clapGame, firstSoundGame, rhymeGame, type Rhyme } from "./language";

/*
 * Thư mục "Bé nghe giỏi" (3–5 tuổi), plan 30/11/2026. The child never has to read: Vita says everything
 * and the child taps a picture. Folk rhymes only (Nam 30/11/2026: no poems still under copyright).
 */

const name = (id: ItemId) => ITEMS[id].name;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const byLevel = <T,>(level: Level, values: readonly [T, T, T]): T => values[level];
const itemCard = (id: ItemId, say: string = name(id)): Card => ({ id, pic: { item: id }, say });

/* ---------- Vỗ tay đếm tiếng: con vật ---------- */

const CLAP_ANIMALS: { item: ItemId; words: string }[] = [
  { item: "fish", words: "cá" }, { item: "elephant", words: "voi" }, { item: "cow", words: "bò" }, { item: "cat", words: "mèo" }, { item: "rabbit", words: "thỏ" },
  { item: "chick", words: "gà con" }, { item: "whale", words: "cá voi" }, { item: "lion", words: "sư tử" }, { item: "snail", words: "ốc sên" }, { item: "bee", words: "con ong" },
  { item: "giraffe", words: "hươu cao cổ" }, { item: "rooster", words: "con gà trống" }, { item: "bird", words: "con chim" },
  { item: "flamingo", words: "con chim hồng hạc" }, { item: "caterpillar", words: "con sâu" },
];

/* ---------- Vần với nhau: khác dấu (bò – nho) ---------- */

const RHYMES_TONES: Rhyme[] = [
  { a: "cow", wa: "bò", b: "grapes", wb: "nho", rhyme: "o" },
  { a: "rabbit", wa: "thỏ", b: "dog", wb: "chó", rhyme: "o" },
  { a: "apple", wa: "táo", b: "star", wb: "sao", rhyme: "ao" },
  { a: "crab", wa: "cua", b: "turtle", wb: "rùa", rhyme: "ua" },
  { a: "cat", wa: "mèo", b: "scissors", wb: "kéo", rhyme: "eo" },
  { a: "umbrella", wa: "ô", b: "tiger", wb: "hổ", rhyme: "ô" },
];

/* ---------- Âm đầu là gì? gói 2 (d, đ, n, s, k, ô) ---------- */

const FIRST_SOUND_2: Partial<Record<ItemId, { word: string; letter: string }>> = {
  watermelon: { word: "dưa hấu", letter: "d" }, strawberry: { word: "dâu tây", letter: "d" },
  lamp: { word: "đèn", letter: "đ" }, guitar: { word: "đàn", letter: "đ" },
  grapes: { word: "nho", letter: "n" }, mushroom: { word: "nấm", letter: "n" },
  star: { word: "sao", letter: "s" }, milk: { word: "sữa", letter: "s" },
  scissors: { word: "kéo", letter: "k" }, trumpet: { word: "kèn", letter: "k" },
  umbrella: { word: "ô", letter: "ô" }, grandpa: { word: "ông", letter: "ô" },
};

/* ---------- Ghép tiếng thành từ: Nami nói "máy… bay", bé chạm tranh máy bay ---------- */

type Word = { item: ItemId; parts: [string, string] };
const JOIN_THINGS: Word[] = [
  { item: "teddy", parts: ["gấu", "bông"] }, { item: "balloon", parts: ["bóng", "bay"] }, { item: "lamp", parts: ["bóng", "đèn"] },
  { item: "pencil", parts: ["bút", "chì"] }, { item: "soap", parts: ["xà", "phòng"] }, { item: "clock", parts: ["đồng", "hồ"] },
  { item: "key", parts: ["chìa", "khóa"] }, { item: "lock", parts: ["ổ", "khóa"] }, { item: "gift", parts: ["hộp", "quà"] },
  { item: "notebook", parts: ["quyển", "vở"] }, { item: "bread", parts: ["bánh", "mì"] },
];
const JOIN_VEHICLES: Word[] = [
  { item: "airplane", parts: ["máy", "bay"] }, { item: "car", parts: ["ô", "tô"] }, { item: "bicycle", parts: ["xe", "đạp"] },
  { item: "bus", parts: ["xe", "buýt"] }, { item: "truck", parts: ["xe", "tải"] }, { item: "boat", parts: ["con", "thuyền"] },
];
const wordOf = (w: Word) => w.parts.join(" ");

/** Khó puts words that share a part next to each other (xe đạp, xe tải), so the child must hear both parts. */
function joinGame(words: readonly Word[]): GameContent {
  return {
    rounds: (level, rng) => {
      const n = byLevel(level, [2, 3, 4] as const);
      return pick(words, 3, rng).map((w): ChooseRound => {
        const rest = words.filter((x) => x !== w);
        const near = rest.filter((x) => x.parts.some((p) => w.parts.includes(p)));
        const others = level === 2 ? [...shuffle(near, rng), ...shuffle(rest.filter((x) => !near.includes(x)), rng)].slice(0, n - 1) : pick(rest, n - 1, rng);
        return {
          kind: "choose",
          prompt: `Con nghe Nami nói chậm nhé: ${w.parts[0]}… ${w.parts[1]}. Là gì nhỉ?`,
          short: "Nami nói gì nhỉ?",
          cards: shuffle([w, ...others], rng).map((x) => itemCard(x.item, wordOf(x))),
          answers: [w.item],
          praise: `Đúng rồi! ${cap(w.parts[0])}… ${w.parts[1]}, ${wordOf(w)}.`,
          // Nam 02/12/2026: the joined word as the answer.
          why: `${cap(w.parts[0])} + ${w.parts[1]} = *${w.parts.join(" ")}*`,
        };
      });
    },
  };
}

/* ---------- Nghe đồng dao chọn tranh (đồng dao, ca dao dân gian only) ---------- */

/** One question about a folk rhyme. `pool` is where the wrong pictures come from. */
type Verse = { text: readonly string[]; ask: string; short: string; answer: ItemId; praise: string };

/**
 * Nam 01/12/2026: one game holds all 12 rhymes. Each level has its own rhymes (short and easy first,
 * longer ca dao last), and every play reads each rhyme of that level once, with one question about it.
 */
function verseGame(levels: readonly [readonly Verse[], readonly Verse[], readonly Verse[]], poolOf: (v: Verse) => readonly ItemId[]): GameContent {
  return {
    rounds: (level, rng) => {
      const verses = levels[level];
      const n = byLevel(level, [2, 3, 4] as const);
      const chosen: Verse[] = [];
      for (const v of shuffle(verses, rng)) if (!chosen.some((c) => c.text === v.text)) chosen.push(v);
      return chosen.map((v): ChooseRound => ({
        kind: "choose",
        // Nam 01/12/2026: the rhyme is shown as text; Nami reads it line by line, then asks.
        prompt: v.ask,
        verse: [...v.text],
        verseTitle: TITLES.get(v.text),
        short: v.short,
        cards: shuffle([v.answer, ...pick(poolOf(v).filter((p) => p !== v.answer && !verses.some((x) => x.text === v.text && x.answer === p)), n - 1, rng)], rng).map((id) => itemCard(id)),
        answers: [v.answer],
        praise: v.praise,
      }));
    },
  };
}

const CON_MEO = ["Con mèo mà trèo cây cau,", "Hỏi thăm chú chuột đi đâu vắng nhà.", "Chú chuột đi chợ đường xa,", "Mua mắm mua muối giỗ cha chú mèo."];
const CON_GA = ["Con gà cục tác lá chanh,", "Con lợn ủn ỉn mua hành cho tôi.", "Con chó khóc đứng khóc ngồi,", "Mẹ ơi đi chợ mua tôi đồng riềng."];
const CON_VOI = ["Con vỏi con voi,", "Cái vòi đi trước,", "Hai chân trước đi trước,", "Hai chân sau đi sau,", "Còn cái đuôi đi sau rốt."];
const CON_CUA = ["Con cua tám cẳng hai càng,", "Một mai hai mắt rõ ràng con cua."];

const DONG_DAO_ANIMALS: Verse[] = [
  { text: CON_MEO, ask: "Ai trèo cây cau?", short: "Ai trèo cây cau?", answer: "cat", praise: "Đúng rồi! Con mèo trèo cây cau." },
  { text: CON_MEO, ask: "Ai đi chợ đường xa?", short: "Ai đi chợ đường xa?", answer: "mouse", praise: "Đúng rồi! Chú chuột đi chợ đường xa." },
  { text: CON_GA, ask: "Con gì cục tác lá chanh?", short: "Con gì cục tác?", answer: "rooster", praise: "Đúng rồi! Con gà cục tác lá chanh." },
  { text: CON_GA, ask: "Con gì ủn ỉn?", short: "Con gì ủn ỉn?", answer: "pig", praise: "Đúng rồi! Con lợn ủn ỉn." },
  { text: CON_VOI, ask: "Bài đồng dao kể về con gì?", short: "Kể về con gì?", answer: "elephant", praise: "Đúng rồi! Bài đồng dao kể về con voi." },
  { text: CON_CUA, ask: "Con gì tám cẳng hai càng?", short: "Tám cẳng hai càng?", answer: "crab", praise: "Đúng rồi! Con cua có tám cẳng hai càng." },
];
const ANIMAL_POOL: ItemId[] = ["cat", "mouse", "rooster", "pig", "dog", "elephant", "crab", "duck", "cow", "fish", "rabbit"];

const CONG_CHA = ["Công cha như núi Thái Sơn,", "Nghĩa mẹ như nước trong nguồn chảy ra."];
const CAI_BONG = ["Cái bống là cái bống bang,", "Khéo sảy khéo sàng cho mẹ nấu cơm."];
const BA_CONG = ["Bà còng đi chợ trời mưa,", "Cái tôm cái tép đi đưa bà còng."];
const ANH_EM = ["Anh em như thể tay chân,", "Rách lành đùm bọc, dở hay đỡ đần."];

const DONG_DAO_FAMILY: Verse[] = [
  { text: CONG_CHA, ask: "Công ai như núi Thái Sơn?", short: "Công ai như núi?", answer: "dad", praise: "Đúng rồi! Công cha như núi Thái Sơn." },
  { text: CONG_CHA, ask: "Nghĩa ai như nước trong nguồn?", short: "Nghĩa ai như nước?", answer: "mom", praise: "Đúng rồi! Nghĩa mẹ như nước trong nguồn." },
  { text: CAI_BONG, ask: "Bống giúp ai nấu cơm?", short: "Bống giúp ai?", answer: "mom", praise: "Đúng rồi! Bống giúp mẹ nấu cơm." },
  { text: BA_CONG, ask: "Ai đi chợ trời mưa?", short: "Ai đi chợ trời mưa?", answer: "grandma", praise: "Đúng rồi! Bà còng đi chợ trời mưa." },
  { text: ANH_EM, ask: "Câu ca dao nói ai như thể tay chân?", short: "Ai như tay chân?", answer: "brother", praise: "Đúng rồi! Anh em như thể tay chân." },
];
const FAMILY_POOL: ItemId[] = ["dad", "mom", "grandma", "grandpa", "brother", "baby"];

const LAY_TROI = ["Lạy trời mưa xuống,", "Lấy nước tôi uống,", "Lấy ruộng tôi cày,", "Lấy đầy bát cơm."];
const CHUON_CHUON = ["Chuồn chuồn bay thấp thì mưa,", "Bay cao thì nắng, bay vừa thì râm."];
const ONG_GIANG = ["Ông giẳng ông giăng,", "Xuống chơi với tôi,", "Có bầu có bạn."];
const AN_QUA = ["Ăn quả nhớ kẻ trồng cây."];

const DONG_DAO_NATURE: Verse[] = [
  { text: LAY_TROI, ask: "Bài đồng dao mong trời làm gì?", short: "Mong trời làm gì?", answer: "raincloud", praise: "Đúng rồi! Lạy trời mưa xuống." },
  { text: CHUON_CHUON, ask: "Chuồn chuồn bay cao thì trời thế nào?", short: "Bay cao thì sao?", answer: "sun", praise: "Đúng rồi! Chuồn chuồn bay cao thì nắng." },
  { text: CHUON_CHUON, ask: "Chuồn chuồn bay thấp thì trời thế nào?", short: "Bay thấp thì sao?", answer: "raincloud", praise: "Đúng rồi! Chuồn chuồn bay thấp thì mưa." },
  { text: ONG_GIANG, ask: "Ông giăng là ông gì trên trời?", short: "Ông giăng là gì?", answer: "moon", praise: "Đúng rồi! Ông giăng là ông trăng." },
  { text: AN_QUA, ask: "Ăn gì thì nhớ người trồng cây?", short: "Ăn gì nhớ người trồng?", answer: "apple", praise: "Đúng rồi! Ăn quả nhớ kẻ trồng cây." },
];
const NATURE_POOL: ItemId[] = ["raincloud", "sun", "moon", "apple", "tree", "star", "snowflake", "rainbow"];

/** Nam 04/12/2026: each rhyme's name comes first, on its own. */
const TITLES = new Map<readonly string[], string>([
  [CON_MEO, "Con mèo trèo cây cau"], [CON_GA, "Con gà cục tác lá chanh"], [CON_VOI, "Con vỏi con voi"], [CON_CUA, "Con cua tám cẳng"],
  [CONG_CHA, "Công cha nghĩa mẹ"], [CAI_BONG, "Cái bống"], [BA_CONG, "Bà còng đi chợ"], [ANH_EM, "Anh em như thể tay chân"],
  [LAY_TROI, "Lạy trời mưa xuống"], [CHUON_CHUON, "Chuồn chuồn bay thấp"], [ONG_GIANG, "Ông giẳng ông giăng"], [AN_QUA, "Ăn quả nhớ kẻ trồng cây"],
]);

const ALL_VERSES = [...DONG_DAO_ANIMALS, ...DONG_DAO_FAMILY, ...DONG_DAO_NATURE];
const versesOf = (...rhymes: (readonly string[])[]) => ALL_VERSES.filter((v) => rhymes.includes(v.text));
/** Wrong pictures come from the rhyme's own topic, so the child must listen, not guess. */
const versePool = (v: Verse): readonly ItemId[] => DONG_DAO_ANIMALS.includes(v) ? ANIMAL_POOL : DONG_DAO_FAMILY.includes(v) ? FAMILY_POOL : NATURE_POOL;
/** Dễ: short rhymes about things a 3-year-old knows. Vừa: longer animal rhymes. Khó: ca dao with harder words. */
const DONG_DAO_LEVELS = [
  versesOf(CON_VOI, CON_CUA, BA_CONG, AN_QUA),
  versesOf(CON_MEO, CON_GA, CAI_BONG, CHUON_CHUON),
  versesOf(CONG_CHA, ANH_EM, LAY_TROI, ONG_GIANG),
] as const;

/* ---------- Câu đố của Nami ---------- */

type Riddle = { item: ItemId; riddle: string; short: string };

function riddleGame(riddles: readonly Riddle[]): GameContent {
  return {
    rounds: (level, rng) => {
      const n = byLevel(level, [2, 3, 4] as const);
      return pick(riddles, 3, rng).map((r): ChooseRound => ({
        kind: "choose",
        prompt: `Nami đố con nhé: ${r.riddle}`,
        short: r.short,
        cards: shuffle([r, ...pick(riddles.filter((x) => x !== r), n - 1, rng)], rng).map((x) => itemCard(x.item)),
        answers: [r.item],
        praise: `Đúng rồi! Đó là ${name(r.item)}.`,
      }));
    },
  };
}

const RIDDLE_ANIMALS: Riddle[] = [
  { item: "rabbit", riddle: "Con gì tai dài, đuôi ngắn, thích ăn cà rốt?", short: "Tai dài, thích cà rốt?" },
  { item: "rooster", riddle: "Con gì mào đỏ, sáng sớm gáy ò ó o gọi cả nhà dậy?", short: "Mào đỏ, gáy ò ó o?" },
  { item: "cat", riddle: "Con gì bốn chân, kêu meo meo, thích bắt chuột?", short: "Kêu meo meo?" },
  { item: "dog", riddle: "Con gì trông nhà, thấy người lạ thì sủa gâu gâu?", short: "Trông nhà, sủa gâu gâu?" },
  { item: "duck", riddle: "Con gì hai chân, bơi dưới ao, kêu cạp cạp?", short: "Bơi dưới ao, cạp cạp?" },
  { item: "fish", riddle: "Con gì không có chân, sống dưới nước, bơi bằng vây?", short: "Sống dưới nước, có vây?" },
  { item: "elephant", riddle: "Con gì to lớn, có cái vòi dài, hai tai như cái quạt?", short: "Vòi dài, tai như quạt?" },
  { item: "turtle", riddle: "Con gì bò chậm, cõng cái mai cứng trên lưng?", short: "Bò chậm, cõng mai?" },
  { item: "bee", riddle: "Con gì bay vo ve, hút mật hoa?", short: "Bay vo ve, hút mật?" },
  { item: "giraffe", riddle: "Con gì có cái cổ cao thật là cao?", short: "Cổ cao thật cao?" },
];

const RIDDLE_THINGS: Riddle[] = [
  { item: "chair", riddle: "Cái gì có bốn chân mà không biết đi, bé ngồi lên đó?", short: "Bốn chân, không biết đi?" },
  { item: "ball", riddle: "Cái gì tròn tròn, bé đá thì lăn đi?", short: "Tròn tròn, đá thì lăn?" },
  { item: "kite", riddle: "Cái gì bay cao trên trời, có sợi dây dài bé cầm?", short: "Bay cao, có dây dài?" },
  { item: "cap", riddle: "Cái gì bé đội trên đầu để che nắng?", short: "Đội trên đầu?" },
  { item: "clock", riddle: "Cái gì kêu tích tắc, có kim ngắn kim dài?", short: "Kêu tích tắc?" },
  { item: "umbrella", riddle: "Cái gì mở ra như cái nấm to, che mưa cho bé?", short: "Mở ra che mưa?" },
  { item: "key", riddle: "Cái gì nhỏ nhỏ, cắm vào ổ khóa là mở được cửa?", short: "Cắm vào ổ khóa?" },
  { item: "lamp", riddle: "Cái gì bật lên là sáng cả phòng?", short: "Bật lên là sáng?" },
  { item: "book", riddle: "Cái gì có nhiều trang, có chữ và tranh, tối tối mẹ đọc cho bé nghe?", short: "Nhiều trang, có tranh?" },
  { item: "pencil", riddle: "Cái gì có ruột đen, bé cầm để viết và vẽ?", short: "Ruột đen, để viết?" },
];

/* ---------- registry ---------- */

export const LISTEN_CONTENT: Record<string, GameContent> = {
  "vo-tay-con-vat": clapGame(CLAP_ANIMALS),
  "van-khac-dau": rhymeGame(RHYMES_TONES, "Con ghép hai tranh có tên nghe vần với nhau nhé. Bò với nho, nghe gần giống nhau đó!"),
  "am-dau-2": firstSoundGame(FIRST_SOUND_2),
  "ghep-tieng-do-vat": joinGame(JOIN_THINGS),
  "ghep-tieng-xe": joinGame(JOIN_VEHICLES),
  "nghe-dong-dao": verseGame(DONG_DAO_LEVELS, versePool),
  "cau-do-con-vat": riddleGame(RIDDLE_ANIMALS),
  "cau-do-do-vat": riddleGame(RIDDLE_THINGS),
};
