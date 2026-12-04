import { ANIMAL_SOUNDS, VEHICLE_SOUNDS } from "../animal-sounds";
import { ITEMS, type ItemId } from "../items";
import { deal, pick, shuffle } from "../engine/random";
import type { Card, ChooseRound, FillRound, GameContent, Level, Rng, SceneMark, SceneRound, SceneThing, SortBin, SortCard, SortRound } from "../engine/types";
import { EVERYDAY, FLOWER, FRUIT, PLANT, sequenceRound, USES, type Step } from "./language";

/*
 * Plan 30/11/2026, folder 4 "Thế giới quanh bé" (Con vật + Đồ vật). Nam 01/12/2026: one game per kind of play,
 * levels Dễ/Vừa/Khó, about 4 questions a play, and every answer explained (key words in red on screen).
 */

const ROUNDS = 4;
const name = (id: ItemId) => ITEMS[id].name;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const byLevel = <T,>(level: Level, values: readonly [T, T, T]): T => values[level];
const itemCard = (id: ItemId): Card => ({ id, pic: { item: id }, say: name(id) });
/** "con mèo" -> "mèo" */
const bare = (id: ItemId) => name(id).replace(/^(con|quả|cái|chiếc|đôi|bông|củ|bắp|đám) /, "");

function chooseFrom(pool: readonly ItemId[], target: ItemId, choices: number, rng: Rng, avoid: readonly ItemId[] = []): Card[] {
  const others = shuffle(pool.filter((p) => p !== target && !avoid.includes(p)), rng).slice(0, choices - 1);
  return shuffle([target, ...others], rng).map(itemCard);
}

/* ---------- Bé tìm đồ vật (+ "Quả gì đây?" merged in, Nam 01/12/2026) ---------- */

const FRUITS: ItemId[] = ["apple", "banana", "orange", "grapes", "strawberry", "watermelon", "lemon", "cherries", "tangerine"];
const timDoVat: GameContent = {
  rounds: (level, rng) => {
    // Dễ: things around the house. Vừa: fruits join in. Khó: only fruits, which look more alike.
    const pool = byLevel(level, [EVERYDAY, [...EVERYDAY, ...FRUITS], FRUITS] as const);
    const choices = byLevel(level, [2, 3, 4] as const);
    return pick(pool, ROUNDS, rng).map((id): ChooseRound => ({
      kind: "choose",
      prompt: `${cap(name(id))} đâu nhỉ? Con chạm vào ${name(id)} nhé.`,
      short: `${cap(name(id))} đâu?`,
      cards: chooseFrom(pool, id, choices, rng, level === 2 && id === "orange" ? ["tangerine"] : level === 2 && id === "tangerine" ? ["orange"] : []),
      answers: [id],
      praise: `Đúng rồi! Đây là ${name(id)}.`,
      why: `Đây là *${name(id)}*`,
    }));
  },
};

/* ---------- Ai kêu thế nhỉ? (real sounds) ---------- */

/** What the call sounds like, shown under the answer (not read aloud: the real sound plays instead). */
const CALL: Partial<Record<ItemId, string>> = {
  cat: "meo meo", dog: "gâu gâu", duck: "cạp cạp", cow: "ò ò", pig: "ụt ịt", rooster: "ò ó o", chick: "chiếp chiếp", frog: "ộp ộp", bee: "vo ve",
  car: "bim bim", truck: "bim bim", bicycle: "kính coong", airplane: "ù ù", boat: "tu tu",
};
const SOUNDS = Object.keys(ANIMAL_SOUNDS) as ItemId[];
const VEHICLES = Object.keys(VEHICLE_SOUNDS) as ItemId[];
const soundRound = (pool: readonly ItemId[], id: ItemId, prompt: string, choices: number, rng: Rng): ChooseRound => ({
  kind: "choose",
  prompt,
  short: prompt,
  cards: chooseFrom(pool, id, choices, rng),
  answers: [id],
  sound: id,
  praise: `Đúng rồi! Đây là ${name(id)}.`,
  why: CALL[id] ? `*${cap(name(id))}* kêu ${CALL[id]}` : `Đây là *${name(id)}*`,
});
const aiKeuThe: GameContent = {
  rounds: (level, rng) => {
    const choices = byLevel(level, [2, 3, 4] as const);
    if (level !== 2) return pick(SOUNDS, ROUNDS, rng).map((id) => soundRound(SOUNDS, id, "Ai kêu thế nhỉ?", choices, rng));
    // Khó: two animals and two vehicles ("Xe gì đây?" folded in), alternating. "Cái gì": a boat or a plane is not a "xe".
    const animals = pick(SOUNDS, 2, rng).map((id) => soundRound(SOUNDS, id, "Ai kêu thế nhỉ?", choices, rng));
    const vehicles = pick(VEHICLES, 2, rng).map((id) => soundRound(VEHICLES, id, "Cái gì kêu thế nhỉ?", choices, rng));
    return [animals[0], vehicles[0], animals[1], vehicles[1]].filter((r): r is ChooseRound => !!r);
  },
};

/* ---------- Cái gì để làm gì? ---------- */

const USE_ITEMS = Object.keys(USES) as ItemId[];
const deLamGi: GameContent = {
  rounds: (level, rng) => {
    const choices = byLevel(level, [2, 3, 4] as const);
    return pick(USE_ITEMS, ROUNDS, rng).map((id): ChooseRound => ({
      kind: "choose",
      prompt: `Cái gì dùng ${USES[id]} nhỉ?`,
      short: `${cap(USES[id] ?? "")}?`,
      cards: chooseFrom(USE_ITEMS, id, choices, rng),
      answers: [id],
      praise: `Đúng rồi! ${cap(name(id))} dùng ${USES[id]}.`,
      why: `*${cap(name(id))}* dùng ${USES[id]}`,
    }));
  },
};

/* ---------- Chuyện lớn lên (was "Chuyện cây con"; plan: "cây con; gà con nở từ trứng") ---------- */

const CHICKEN: Step[] = [
  { item: "egg", say: "Quả trứng" },
  { item: "chick", say: "Gà con nở ra" },
  { item: "rooster", say: "Gà lớn lên" },
];
const BUTTERFLY: Step[] = [
  { item: "egg", say: "Quả trứng" },
  { item: "caterpillar", say: "Sâu nở ra" },
  { item: "butterfly", say: "Sâu thành bướm" },
];
const GROW_PROMPT = "Con xếp tranh theo thứ tự lớn lên nhé. Cái gì đến trước?";
const growWhy = (steps: readonly Step[]) => steps.map((s, i) => (i === steps.length - 1 ? `*${bare(s.item)}*` : bare(s.item))).join(" → ");
const grow = (steps: readonly Step[], pre: number, rng: Rng, praise: string): FillRound => ({ ...sequenceRound(GROW_PROMPT, steps, pre, rng, praise), why: growWhy(steps) });
const chuyenLonLen: GameContent = {
  rounds: (level, rng) => {
    const pre = level === 0 ? 1 : 0;
    const plants = level === 2
      ? [grow(FRUIT, 0, rng, "Đúng rồi! Cây ra hoa rồi hoa thành quả."), grow(PLANT, 0, rng, "Tuyệt vời! Cây lớn lên rồi ra quả.")]
      : [grow(FLOWER, pre, rng, "Đúng rồi! Cây mầm lớn lên rồi nở hoa."), grow(PLANT.slice(0, 3), pre, rng, "Giỏi quá! Cây mầm lớn thành cây to.")];
    const animals = [grow(CHICKEN, pre, rng, "Đúng rồi! Trứng nở ra gà con, gà con lớn thành gà to."),
      grow(BUTTERFLY, pre, rng, "Đúng rồi! Trứng nở ra sâu, sâu lớn lên thành bướm.")];
    return [plants[0], animals[0], plants[1], animals[1]].filter((r): r is FillRound => !!r);
  },
};

/* ---------- Con vật sống ở đâu? (new: sort into the right home) ---------- */

type Home = "nuoc" | "can" | "nha" | "rung";
const HOMES: Record<Home, SortBin> = {
  nuoc: { id: "nuoc", pic: { item: "droplet" }, label: "Dưới nước", say: "Dưới nước" },
  can: { id: "can", pic: { item: "tree" }, label: "Trên cạn", say: "Trên cạn" },
  nha: { id: "nha", pic: { item: "house" }, label: "Ở nhà", say: "Ở nhà với bé" },
  rung: { id: "rung", pic: { item: "tree" }, label: "Trong rừng", say: "Trong rừng" },
};
const PLACE_WORD: Record<Home, string> = { nuoc: "sống dưới nước", can: "sống trên cạn", nha: "được nuôi ở nhà", rung: "sống trong rừng" };
const WATER: ItemId[] = ["fish", "whale", "crab"];
const PETS: ItemId[] = ["cat", "dog", "pig", "cow", "rabbit", "rooster", "chick"];
const WILD: ItemId[] = ["lion", "tiger", "elephant", "giraffe", "monkey", "bear"];
const sortCard = (id: ItemId, bin: Home): SortCard => ({ id, pic: { item: id }, say: name(id), bin, placed: `${cap(name(id))} ${PLACE_WORD[bin]}.` });
const SORT_PRAISE: Record<string, string> = {
  "nuoc-can": "Giỏi quá! Con vật dưới nước biết bơi, con vật trên cạn đi bằng chân.",
  "nha-rung": "Giỏi quá! Con vật ở nhà được người nuôi, con vật trong rừng tự kiếm ăn.",
  "nha-rung-nuoc": "Tuyệt vời! Con xếp đúng nhà cho các bạn rồi.",
};
const conVatODau: GameContent = {
  rounds: (level, rng) => Array.from({ length: ROUNDS }, (_, r): SortRound => {
    // Dễ: water or land. Vừa: home or forest. Khó: home, forest or water. Each play mixes in an earlier kind.
    const kinds: Home[][] = level === 0 ? [["nuoc", "can"]] : level === 1 ? [["nha", "rung"], ["nuoc", "can"]] : [["nha", "rung", "nuoc"], ["nha", "rung"]];
    const bins = kinds[r % 2 === 0 ? 0 : kinds.length - 1] ?? ["nuoc", "can"];
    const per = bins.length === 3 ? 2 : level === 0 ? 2 : 3;
    const from = (h: Home): ItemId[] => (h === "nuoc" ? WATER : h === "nha" ? PETS : h === "rung" ? WILD : [...PETS, ...WILD]);
    const used = new Set<ItemId>();
    const cards = bins.flatMap((h) => pick(from(h).filter((id) => !used.has(id)), per, rng).map((id) => { used.add(id); return sortCard(id, h); }));
    const binList = bins.map((h) => HOMES[h]);
    return {
      kind: "sort",
      prompt: "Con đưa mỗi bạn về đúng nhà của mình nhé.",
      short: "Bạn sống ở đâu?",
      bins: binList,
      cards: shuffle(cards, rng),
      praise: SORT_PRAISE[bins.join("-")] ?? "Giỏi quá! Con xếp đúng hết rồi.",
      why: bins.map((h) => `${cards.filter((c) => c.bin === h).map((c) => cap(bare(c.id as ItemId))).join(", ")}: *${HOMES[h].label.toLowerCase()}*`).join(". "),
    };
  }),
};

/* ---------- Con vật ăn gì? (new) ---------- */

const FOOD: { animal: ItemId; food: ItemId; eats: string; key: string }[] = [
  { animal: "rabbit", food: "carrot", eats: "thích ăn cà rốt", key: "cà rốt" },
  { animal: "monkey", food: "banana", eats: "thích ăn chuối", key: "chuối" },
  { animal: "cat", food: "fish", eats: "thích ăn cá", key: "cá" },
  { animal: "chick", food: "corn", eats: "thích ăn hạt ngô", key: "hạt ngô" },
  { animal: "bee", food: "flower", eats: "hút mật hoa", key: "mật hoa" },
  { animal: "caterpillar", food: "leaf", eats: "gặm lá cây", key: "lá cây" },
];
const conVatAnGi: GameContent = {
  rounds: (level, rng) => {
    const choices = byLevel(level, [2, 3, 4] as const);
    const foods = FOOD.map((f) => f.food);
    return pick(FOOD, ROUNDS, rng).map((f): ChooseRound => ({
      kind: "choose",
      prompt: `${cap(name(f.animal))} thích ăn gì nhỉ? Con chạm vào món ${bare(f.animal)} thích nhé.`,
      short: `${cap(name(f.animal))} ăn gì?`,
      scene: { item: f.animal },
      cards: chooseFrom(foods, f.food, choices, rng),
      answers: [f.food],
      praise: `Đúng rồi! ${cap(name(f.animal))} ${f.eats}.`,
      why: `${cap(bare(f.animal))} ${f.eats.replace(f.key, `*${f.key}*`)}`,
    }));
  },
};

/* ---------- Trời hôm nay thế nào? (new) ---------- */

const WEATHER: { item: ItemId; word: string; why: string; wear?: ItemId; wearWhy?: string }[] = [
  { item: "sun", word: "trời nắng", why: "Trời nắng thì có ông mặt trời chiếu sáng.", wear: "cap", wearWhy: "Trời nắng, bé đội mũ để không bị say nắng." },
  { item: "raincloud", word: "trời mưa", why: "Trời mưa thì có mây đen và hạt mưa rơi.", wear: "umbrella", wearWhy: "Trời mưa, bé che ô để không bị ướt." },
  { item: "cloud", word: "trời nhiều mây", why: "Trời nhiều mây thì mây trắng che kín bầu trời." },
  { item: "rainbow", word: "cầu vồng", why: "Mưa vừa tạnh, nắng lên thì có cầu vồng." },
  { item: "snowflake", word: "trời lạnh", why: "Trời lạnh lắm thì có thể có tuyết rơi.", wear: "socks", wearWhy: "Trời lạnh, bé đi tất cho ấm chân." },
];
const WEAR: ItemId[] = ["cap", "umbrella", "socks", "ball", "spoon"];
const troiHomNay: GameContent = {
  rounds: (level, rng) => {
    const choices = byLevel(level, [2, 3, 4] as const);
    const sky = WEATHER.map((w) => w.item);
    const nameRounds = (n: number) => pick(WEATHER, n, rng).map((w): ChooseRound => ({
      kind: "choose",
      prompt: `Tranh nào là ${w.word}? Con chạm vào nhé.`,
      short: cap(w.word),
      cards: chooseFrom(sky, w.item, choices, rng),
      answers: [w.item],
      praise: `Đúng rồi! ${w.why}`,
      why: `*${cap(w.word)}*`,
    }));
    if (level < 2) return nameRounds(ROUNDS);
    // Khó: what the child needs for the weather.
    const wearRounds = shuffle(WEATHER.filter((w) => w.wear), rng).map((w): ChooseRound => ({
      kind: "choose",
      prompt: `${cap(w.word)} rồi. Bé cần mang gì nhỉ?`,
      short: `${cap(w.word)}, bé mang gì?`,
      scene: { item: w.item },
      cards: chooseFrom(WEAR, w.wear as ItemId, choices, rng),
      answers: [w.wear as ItemId],
      praise: `Đúng rồi! ${w.wearWhy ?? ""}`,
      why: `${cap(w.word)}: *${name(w.wear as ItemId)}*`,
    }));
    return shuffle([...wearRounds, ...nameRounds(ROUNDS - wearRounds.length)], rng);
  },
};

/* ---------- Tìm đồ trong tranh lớn (new) ---------- */

/*
 * Until Nam draws the big Soft CGI scenes, each scene is put together from the existing pictures on a
 * sky-and-ground background; small things to find sit in fixed free spots.
 */
type Scene = { sky: string; ground: string; things: SceneThing[]; spots: [number, number][] };
const SCENES: Scene[] = [
  { // khu vườn
    sky: "#CFEAFF", ground: "#A6DC8E",
    things: [
      { item: "house", x: 22, y: 40, size: 32 }, { item: "tree", x: 78, y: 42, size: 30 }, { item: "sun", x: 92, y: 12, size: 12 },
      { item: "cloud", x: 48, y: 12, size: 13 }, { item: "sunflower", x: 52, y: 62, size: 16 }, { item: "rabbit", x: 90, y: 80, size: 13 },
    ],
    spots: [[12, 82], [30, 88], [44, 80], [64, 86], [74, 72], [38, 52], [62, 30], [8, 60], [86, 58], [56, 92], [22, 70], [70, 14]],
  },
  { // bãi biển
    sky: "#BFE7FF", ground: "#F5DFA6",
    things: [
      { item: "boat", x: 24, y: 40, size: 24 }, { item: "whale", x: 70, y: 38, size: 26 }, { item: "sun", x: 88, y: 12, size: 12 },
      { item: "cloud", x: 40, y: 12, size: 12 }, { item: "umbrella", x: 50, y: 66, size: 22 }, { item: "crab", x: 86, y: 84, size: 12 },
    ],
    spots: [[10, 84], [26, 90], [36, 76], [64, 88], [74, 70], [14, 62], [92, 60], [58, 52], [44, 92], [30, 64], [80, 92], [6, 30]],
  },
];
const FIND: ItemId[] = ["ball", "teddy", "star", "apple", "duck", "kite", "balloon", "car"];
const timDoTrongTranh: GameContent = {
  rounds: (level, rng) => {
    const [targets, decoys, size] = byLevel(level, [[2, 2, 11], [3, 4, 9], [3, 6, 7.5]] as const);
    return deal(FIND, ROUNDS, rng).map((t, r): SceneRound => {
      const scene = SCENES[r % SCENES.length] ?? (SCENES[0] as Scene);
      const decoyItems = pick(FIND.filter((x) => x !== t), decoys, rng);
      const items = [...Array<ItemId>(targets).fill(t), ...decoyItems];
      const spots = pick(scene.spots, items.length, rng);
      const marks: SceneMark[] = items.map((item, i) => {
        const [x, y] = spots[i] ?? [50, 50];
        return { id: `${item}-${i}`, label: "", item, x, y, size, tilt: Math.round((rng() - 0.5) * 30), color: "#000000", say: name(item) };
      });
      return {
        kind: "scene",
        prompt: `Trong tranh có giấu ${targets === 2 ? "hai" : "ba"} ${name(t)}. Con tìm hết nhé.`,
        short: `Tìm ${targets} ${name(t)}`,
        sky: scene.sky, ground: scene.ground, things: scene.things, marks,
        answers: marks.filter((m) => m.item === t).map((m) => m.id),
        praise: `Giỏi quá! Con tìm đủ ${targets === 2 ? "hai" : "ba"} ${name(t)} rồi.`,
        why: `Con tìm được *${targets}* ${name(t)}`,
      };
    });
  },
};

/* ---------- Bóng của ai? (Nam 04/12/2026: the game idea taken from the Kids UP study, made our own) ---------- */

/*
 * Only pictures whose answer lines Vita has already recorded ("Đúng rồi, …!" and "Đúng rồi! Đây là ….").
 * Grouped by look: Dễ puts the shadow next to something from another group (a cat next to a car),
 * Khó puts four from the same group, so the child has to look at the outline itself.
 */
const SHADOW_GROUPS: readonly (readonly ItemId[])[] = [
  ["cat", "dog", "pig", "cow", "duck", "rooster", "chick", "frog", "bee"],
  ["car", "truck", "bicycle", "airplane", "boat"],
  ["ball", "teddy", "cap", "shoe", "umbrella", "cup", "spoon", "chair", "guitar", "trumpet", "drum"],
  ["apple", "banana", "grapes", "strawberry", "watermelon", "cherries"],
];
const SHADOW_ITEMS: ItemId[] = SHADOW_GROUPS.flat();
const groupOf = (id: ItemId) => SHADOW_GROUPS.find((g) => g.includes(id)) ?? SHADOW_ITEMS;
const SHADOW_PROMPT = "Đây là bóng của ai nhỉ? Con chạm vào tranh đúng nhé.";
const bongCuaAi: GameContent = {
  rounds: (level, rng) => deal(SHADOW_ITEMS, ROUNDS, rng).map((id): ChooseRound => {
    const choices = byLevel(level, [2, 3, 4] as const);
    const others = level === 0 ? SHADOW_ITEMS.filter((x) => !groupOf(id).includes(x)) : level === 1 ? SHADOW_ITEMS : groupOf(id);
    return {
      kind: "choose",
      prompt: SHADOW_PROMPT,
      short: "Bóng của ai?",
      scene: { item: id, shadow: true },
      cards: chooseFrom([id, ...others], id, choices, rng),
      answers: [id],
      praise: `Đúng rồi! Đây là ${name(id)}.`,
      why: `Bóng của *${name(id)}*`,
    };
  }),
};

export const WORLD_CONTENT: Record<string, GameContent> = {
  "tim-do-vat": timDoVat,
  "ai-keu-the": aiKeuThe,
  "de-lam-gi": deLamGi,
  "chuyen-cay-con": chuyenLonLen,
  "con-vat-o-dau": conVatODau,
  "con-vat-an-gi": conVatAnGi,
  "troi-hom-nay": troiHomNay,
  "tim-do-trong-tranh": timDoTrongTranh,
  "bong-cua-ai": bongCuaAi,
};

/** Each play mixes the given questions; kept here so tests can check the number per play. */
export const WORLD_ROUNDS = ROUNDS;
