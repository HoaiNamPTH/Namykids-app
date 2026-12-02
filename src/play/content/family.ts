import { ITEMS, type ItemId } from "../items";
import { deal, pick, shuffle } from "../engine/random";
import type { Card, ChooseRound, FillRound, GameContent, Level, Rng, Round, SortBin, SortCard, SortRound } from "../engine/types";
import { GROUP_CONTENT } from "./groups";
import { EVENING, FEELINGS, HANDS, MORNING, sequenceRound, TEETH, type Step } from "./language";

/*
 * Plan 30/11/2026, folder 5 "Bé và gia đình" (Gia đình + Kỹ năng hằng ngày + Cảm xúc). Nam 01/12/2026: one game per
 * kind of play, levels Dễ/Vừa/Khó, about 4 questions a play, every answer explained (key words in red on screen).
 * New pictures (dao, phích cắm, bác sĩ...) are interim Fluent Emoji 3D until Nam draws the Soft CGI set.
 */

const ROUNDS = 4;
const name = (id: ItemId) => ITEMS[id].name;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const byLevel = <T,>(level: Level, values: readonly [T, T, T]): T => values[level];
const itemCard = (id: ItemId, say: string = name(id)): Card => ({ id, pic: { item: id }, say });
function chooseFrom(pool: readonly ItemId[], target: ItemId, choices: number, rng: Rng): Card[] {
  return shuffle([target, ...shuffle(pool.filter((p) => p !== target), rng).slice(0, choices - 1)], rng).map((id) => itemCard(id));
}
/** A sequence explained as its steps in order, the last one in red. */
function sequenceWhy(steps: readonly Step[]): string {
  return steps.map((s, i) => (i === steps.length - 1 ? `*${s.say.toLowerCase()}*` : i === 0 ? s.say : s.say.toLowerCase())).join(" → ");
}
const seq = (prompt: string, steps: readonly Step[], pre: number, rng: Rng, praise: string, short?: string): FillRound =>
  ({ ...sequenceRound(prompt, steps, pre, rng, praise), why: sequenceWhy(steps), ...(short ? { short } : {}) });

/* ---------- Ai đây nhỉ? ---------- */

const FAMILY_EASY: ItemId[] = ["dad", "mom", "grandpa", "grandma", "baby"];
const FAMILY_ALL: ItemId[] = [...FAMILY_EASY, "brother", "sister"];
const aiDayNhi: GameContent = {
  rounds: (level, rng) => {
    const pool = level === 0 ? FAMILY_EASY : FAMILY_ALL;
    const choices = byLevel(level, [2, 3, 4] as const);
    return pick(pool, ROUNDS, rng).map((id): ChooseRound => ({
      kind: "choose",
      prompt: `${cap(name(id))} đâu nhỉ? Con chạm vào ${name(id)} nhé.`,
      short: `${cap(name(id))} đâu?`,
      cards: chooseFrom(pool, id, choices, rng),
      answers: [id],
      praise: `Đúng rồi! Đây là ${name(id)}.`,
      why: `Đây là *${name(id)}*`,
    }));
  },
};

/* ---------- Từ bé đến lớn: the existing game, with the order shown after each answer ---------- */

const tuBeDenLon: GameContent = {
  rounds: (level, rng) => (GROUP_CONTENT["tu-be-den-lon"]?.rounds(level, rng) ?? []).map((r: Round) => {
    if (r.kind !== "fill") return r;
    const says = r.cells.map((c) => ("fixed" in c ? c.say ?? "" : r.tray.find((t) => t.id === c.gap)?.say ?? ""));
    return { ...r, why: says.map((s, i) => (i === says.length - 1 ? `*${s.toLowerCase()}*` : i === 0 ? s : s.toLowerCase())).join(" → ") };
  }),
};

/* ---------- Bạn đang thấy thế nào? ---------- */

const camXuc: GameContent = {
  rounds: (level, rng) => {
    const n = byLevel(level, [2, 3, 4] as const);
    return pick(FEELINGS, ROUNDS, rng).map((f): ChooseRound => {
      const others = pick(FEELINGS.filter((x) => x !== f), n - 1, rng);
      return {
        kind: "choose",
        prompt: level < 2 ? `Bạn nào đang ${f.word}? Con chạm vào khuôn mặt ${f.word} nhé.` : `${f.story} Bạn thấy thế nào nhỉ?`,
        short: level < 2 ? `Bạn nào ${f.word}?` : `${f.tag}: thấy sao?`,
        cards: shuffle([f, ...others], rng).map((x) => itemCard(x.item)),
        answers: [f.item],
        praise: `Đúng rồi! Bạn ấy đang ${f.word}.`,
        why: level < 2 ? `Bạn ấy đang *${f.word}*` : `${f.tag}: bạn ấy *${f.word}*`,
      };
    });
  },
};

/* ---------- Một ngày của bé (buổi sáng, buổi tối) ---------- */

const DAY_PROMPT = "Bé làm việc gì trước, việc gì sau? Con xếp theo thứ tự nhé.";
const motNgayCuaBe: GameContent = {
  rounds: (level, rng) => {
    const steps = byLevel(level, [3, 3, 4] as const);
    const pre = byLevel(level, [1, 0, 0] as const);
    return [
      seq(DAY_PROMPT, MORNING.slice(0, steps), pre, rng, "Đúng rồi! Buổi sáng bé thức dậy, đánh răng rồi ăn sáng.", "Buổi sáng của bé"),
      seq(DAY_PROMPT, EVENING.slice(0, steps), pre, rng, "Giỏi quá! Buổi tối bé đi tắm, ăn tối rồi nghe kể chuyện.", "Buổi tối của bé"),
    ];
  },
};

/* ---------- Bé giữ vệ sinh (was "Bé rửa tay"; plan: rửa tay, đánh răng, đi tắm) ---------- */

const BATH: Step[] = [
  { item: "bathtub", say: "Xả nước ấm" },
  { item: "soap", say: "Xoa xà phòng" },
  { item: "towel", say: "Lau khô người" },
  { item: "tshirt", say: "Mặc quần áo sạch" },
];
const giuVeSinh: GameContent = {
  rounds: (level, rng) => {
    const pre = byLevel(level, [2, 1, 0] as const);
    return [
      seq("Rửa tay thế nào nhỉ? Con xếp các bước theo thứ tự nhé.", HANDS, pre, rng, "Giỏi quá! Làm ướt tay, xoa xà phòng, xả sạch rồi lau khô.", "Các bước rửa tay"),
      seq("Đánh răng thế nào nhỉ? Con xếp các bước theo thứ tự nhé.", TEETH, pre, rng, "Tuyệt vời! Răng con sạch bóng rồi.", "Các bước đánh răng"),
      seq("Đi tắm thế nào nhỉ? Con xếp các bước theo thứ tự nhé.", BATH, pre, rng, "Giỏi quá! Tắm xong, người con thơm tho sạch sẽ.", "Các bước đi tắm"),
    ];
  },
};

/* ---------- An toàn cho bé (new) ---------- */

/** Dangerous things; `say` tells why, and is said when the child taps it. */
const DANGER: { id: ItemId; say: string; short: string }[] = [
  { id: "fire", say: "lửa nóng làm bỏng tay", short: "Lửa" },
  { id: "knife", say: "dao sắc dễ đứt tay", short: "Dao" },
  { id: "plug", say: "ổ điện có thể bị điện giật", short: "Ổ điện" },
  { id: "pill", say: "thuốc chỉ uống khi bố mẹ cho", short: "Thuốc" },
  { id: "teapot", say: "nước sôi làm bỏng", short: "Nước sôi" },
  { id: "scissors", say: "kéo nhọn dễ đứt tay", short: "Kéo" },
];
const SAFE: ItemId[] = ["teddy", "ball", "book", "apple", "cup", "spoon", "kite"];
const anToan: GameContent = {
  rounds: (level, rng) => {
    const [bad, good] = byLevel(level, [[1, 2], [2, 2], [2, 3]] as const);
    return Array.from({ length: ROUNDS }, (): ChooseRound => {
      const yes = pick(DANGER, bad, rng);
      const no = pick(SAFE, good, rng);
      return {
        kind: "choose",
        prompt: bad === 1 ? "Cái nào nguy hiểm, bé không được tự chạm? Con chỉ cho Nami nhé." : "Con chạm vào tất cả những thứ nguy hiểm, bé không được tự chạm nhé.",
        short: "Cái nào nguy hiểm?",
        cards: shuffle([...yes.map((d) => itemCard(d.id, d.say)), ...no.map((id) => itemCard(id))], rng),
        answers: yes.map((d) => d.id),
        praise: "Giỏi quá! Những thứ này có thể làm bé đau. Bé nhờ người lớn giúp nhé.",
        // Nam 02/12/2026: the praise names the danger just found ("Đúng rồi, dao sắc dễ đứt tay!"), not one shared line.
        sayEach: true,
        then: ["Bé nhờ người lớn giúp nhé."],
        why: yes.map((d) => `*${d.short}*${d.say.slice(d.short.length)}`).join(". "),
      };
    });
  },
};

/* ---------- Lời hay ý đẹp (new): is that a kind thing to say? ---------- */

const MANNERS: { when: string; tag: string; good: string; bad: string; lesson: string }[] = [
  { when: "Bà cho bạn một quả táo.", tag: "Bà cho táo", good: "Cháu cảm ơn bà ạ!", bad: "Cho cháu thêm nữa!", lesson: "Được cho quà thì mình nói cảm ơn." },
  { when: "Bạn làm đổ nước vào áo bạn Niko.", tag: "Làm đổ nước", good: "Tớ xin lỗi cậu nhé!", bad: "Kệ cậu!", lesson: "Làm bạn buồn thì mình nói xin lỗi." },
  { when: "Bạn đi học về, gặp ông ở cửa.", tag: "Gặp ông", good: "Cháu chào ông ạ!", bad: "Ông tránh ra!", lesson: "Gặp người lớn thì mình lễ phép chào." },
  { when: "Bạn muốn mượn bút của bạn Nami.", tag: "Mượn bút", good: "Cho tớ mượn bút nhé!", bad: "Đưa bút đây!", lesson: "Muốn mượn đồ thì mình hỏi nhẹ nhàng." },
  { when: "Mẹ gọi bạn vào ăn cơm.", tag: "Mẹ gọi ăn cơm", good: "Dạ, con vào ngay ạ!", bad: "Không ăn đâu!", lesson: "Bố mẹ gọi thì mình dạ, vâng." },
];
const loiHay: GameContent = {
  rounds: (level, rng) => pick(MANNERS, ROUNDS, rng).map((m): ChooseRound => {
    if (level === 2) {
      // Khó: Nami reads two answers; the child picks number 1 or 2.
      const goodFirst = rng() < 0.5;
      const [one, two] = goodFirst ? [m.good, m.bad] : [m.bad, m.good];
      return {
        kind: "choose",
        prompt: `${m.when} Bạn nên nói: số một, ${one} Hay số hai, ${two}`,
        short: `${m.tag}: nói câu nào?`,
        cards: [{ id: "1", pic: { glyph: "1" }, say: "số một" }, { id: "2", pic: { glyph: "2" }, say: "số hai" }],
        answers: [goodFirst ? "1" : "2"],
        praise: `Đúng rồi! ${m.lesson}`,
        why: `*${m.good}*`,
      };
    }
    // Dễ and Vừa: Nami says what the child in the story said; smiling face if it is kind, sad face if not.
    const kind = level === 0 ? rng() < 0.6 : rng() < 0.5;
    return {
      kind: "choose",
      prompt: `${m.when} Bạn nói: ${kind ? m.good : m.bad} Bạn nói vậy có ngoan không?`,
      short: `${m.tag}: có ngoan không?`,
      cards: [itemCard("happy", "ngoan"), itemCard("sad", "chưa ngoan")],
      answers: [kind ? "happy" : "sad"],
      praise: kind ? `Đúng rồi! ${m.lesson}` : `Đúng rồi, bạn nói vậy chưa ngoan. ${m.lesson}`,
      why: `Nên nói: *${m.good}*`,
    };
  }),
};

/* ---------- Bé mặc gì hôm nay? (new) ---------- */

const CLOTHES: ItemId[] = ["cap", "tshirt", "socks", "shoe"];
const BODY: { item: ItemId; ask: string; answer: string }[] = [
  { item: "cap", ask: "Bé đội cái gì lên đầu?", answer: "Bé đội mũ lên đầu." },
  { item: "tshirt", ask: "Bé mặc cái gì lên người?", answer: "Bé mặc áo lên người." },
  { item: "socks", ask: "Bé đi gì vào chân cho ấm?", answer: "Bé đi tất vào chân cho ấm." },
];
const DRESS: Step[] = [
  { item: "tshirt", say: "Mặc áo" },
  { item: "socks", say: "Đi tất" },
  { item: "shoe", say: "Đi giày" },
  { item: "cap", say: "Đội mũ" },
];
const OTHER: ItemId[] = ["teddy", "spoon", "ball", "cup", "book"];
const beMacGi: GameContent = {
  rounds: (level, rng) => {
    if (level === 0) return pick(CLOTHES, ROUNDS, rng).map((id): ChooseRound => ({
      kind: "choose",
      prompt: `${cap(name(id))} đâu nhỉ? Con chạm vào ${name(id)} nhé.`,
      short: `${cap(name(id))} đâu?`,
      cards: chooseFrom(CLOTHES, id, 2, rng),
      answers: [id],
      praise: `Đúng rồi! Đây là ${name(id)}.`,
      why: `Đây là *${name(id)}*`,
    }));
    const body = deal(BODY, level === 1 ? ROUNDS : 2, rng).map((b): ChooseRound => ({
      kind: "choose",
      prompt: b.ask,
      short: cap(b.ask.replace(/^Bé /, "")),
      cards: shuffle([b.item, ...pick([...CLOTHES.filter((c) => c !== b.item && c !== "shoe"), ...OTHER], level === 1 ? 2 : 3, rng)], rng).map((id) => itemCard(id)),
      answers: [b.item],
      praise: `Đúng rồi! ${b.answer}`,
      why: b.answer.replace(name(b.item).replace(/^(cái|đôi) /, ""), (w) => `*${w}*`).replace(/\.$/, ""),
    }));
    if (level === 1) return body;
    // Khó: getting dressed in order (socks before shoes).
    return [...body, seq("Bé mặc đồ đi học nhé. Việc gì trước, việc gì sau?", DRESS, 0, rng, "Giỏi quá! Đi tất trước rồi mới đi giày.", "Mặc đồ đi học")];
  },
};

/* ---------- Bé dọn đồ (new, sort) ---------- */

type Box = "toy" | "clothes" | "books";
const BOXES: Record<Box, SortBin> = {
  toy: { id: "toy", pic: { item: "toybox" }, label: "Hộp đồ chơi", say: "Hộp đồ chơi" },
  clothes: { id: "clothes", pic: { item: "basket" }, label: "Giỏ quần áo", say: "Giỏ quần áo" },
  books: { id: "books", pic: { item: "books" }, label: "Giá sách", say: "Giá sách" },
};
const TIDY: Record<Box, ItemId[]> = {
  toy: ["ball", "teddy", "kite", "drum", "balloon"],
  clothes: ["tshirt", "socks", "cap"],
  books: ["book", "bluebook", "notebook"],
};
const PUT: Record<Box, string> = { toy: "cất vào hộp đồ chơi", clothes: "để vào giỏ quần áo", books: "xếp lên giá sách" };
const beDonDo: GameContent = {
  rounds: (level, rng) => Array.from({ length: 3 }, (_, r): SortRound => {
    const sets: Box[][] = level === 0 ? [["toy", "clothes"], ["toy", "books"]] : level === 1 ? [["toy", "clothes"], ["clothes", "books"], ["toy", "books"]] : [["toy", "clothes", "books"]];
    const boxes = sets[r % sets.length] ?? ["toy", "clothes"];
    const per = boxes.length === 3 ? 2 : level === 0 ? 2 : 3;
    const cards: SortCard[] = boxes.flatMap((b) => pick(TIDY[b], per, rng).map((id) => ({ id, pic: { item: id }, say: name(id), bin: b, placed: `${cap(name(id))} ${PUT[b]}.` })));
    return {
      kind: "sort",
      prompt: "Mình cùng dọn phòng nhé. Con cất mỗi đồ vào đúng chỗ.",
      short: "Bé dọn đồ",
      bins: boxes.map((b) => BOXES[b]),
      cards: shuffle(cards, rng),
      praise: "Giỏi quá! Phòng của bé gọn gàng rồi.",
      why: boxes.map((b) => `${cards.filter((c) => c.bin === b).map((c) => cap(name(c.id as ItemId).replace(/^(quả|cái|con|đôi|quyển) /, ""))).join(", ")}: *${BOXES[b].label.toLowerCase()}*`).join(". "),
    };
  }),
};

/* ---------- Ăn gì cho khỏe? (new) ---------- */

const HEALTHY: ItemId[] = ["apple", "banana", "broccoli", "carrot", "milk", "fish", "egg", "orange"];
const TREATS: ItemId[] = ["candy", "soda", "fries", "cake"];
/** Nước ngọt is drunk, not eaten (voice thread 02/12/2026); a mix of both is "ăn uống". */
const eatOrDrink = (ids: readonly ItemId[]) => (ids.every((i) => i === "soda") ? "uống" : ids.includes("soda") ? "ăn uống" : "ăn");
const short = (id: ItemId) => name(id).replace(/^(quả|cái|củ|cốc|con) /, "");
const anGiChoKhoe: GameContent = {
  rounds: (level, rng) => {
    const [yesN, noN] = byLevel(level, [[1, 1], [2, 2], [3, 3]] as const);
    return Array.from({ length: ROUNDS }, (): ChooseRound => {
      const yes = pick(HEALTHY, yesN, rng);
      const no = pick(TREATS, noN, rng);
      return {
        kind: "choose",
        prompt: yesN === 1 ? "Món nào tốt cho sức khỏe của bé? Con chạm vào nhé." : "Con chạm vào tất cả các món tốt cho sức khỏe của bé nhé.",
        short: "Món nào tốt cho bé?",
        cards: shuffle([...yes.map((id) => itemCard(id, `${short(id)} tốt cho bé`)), ...no.map((id) => ({ ...itemCard(id), nope: `${cap(short(id))}, bé chỉ nên ${eatOrDrink([id])} một chút thôi. Con chọn món khác nhé.` }))], rng),
        answers: yes,
        praise: "Giỏi quá! Rau, quả, sữa giúp bé khỏe mạnh. Kẹo và nước ngọt bé chỉ ăn một chút thôi.",
        // Nam 02/12/2026: each answer is praised by name ("Đúng rồi, cà rốt tốt cho bé!"), then the treats on screen.
        sayEach: true,
        then: [`Còn ${TREATS.filter((t) => no.includes(t)).map(short).join(", ")}, bé chỉ ${eatOrDrink(no)} một chút thôi.`],
        why: `*${cap(yes.map(short).join(", "))}* giúp bé khỏe. ${cap(no.map(short).join(", "))}: ăn ít thôi`,
      };
    });
  },
};

/* ---------- Bố mẹ làm nghề gì? (new) ---------- */

const JOBS: { id: ItemId; does: string }[] = [
  { id: "doctor", does: "chữa bệnh cho mọi người" },
  { id: "teacher", does: "dạy các bạn học" },
  { id: "farmer", does: "trồng lúa, trồng rau" },
  { id: "firefighter", does: "dập lửa khi có cháy" },
  { id: "police", does: "giữ an toàn cho mọi người" },
  { id: "cook", does: "nấu món ăn ngon" },
];
const ngheNghiep: GameContent = {
  rounds: (level, rng) => {
    const choices = byLevel(level, [2, 3, 4] as const);
    const ids = JOBS.map((j) => j.id);
    return pick(JOBS, ROUNDS, rng).map((j): ChooseRound => ({
      kind: "choose",
      prompt: level === 0 ? `${cap(name(j.id))} đâu nhỉ? Con chạm vào ${name(j.id)} nhé.` : `Ai ${j.does} nhỉ?`,
      short: level === 0 ? `${cap(name(j.id))} đâu?` : `Ai ${j.does}?`,
      cards: chooseFrom(ids, j.id, choices, rng),
      answers: [j.id],
      praise: `Đúng rồi! ${cap(name(j.id))} ${j.does}.`,
      why: `*${cap(name(j.id))}* ${j.does}`,
    }));
  },
};

export const FAMILY_CONTENT: Record<string, GameContent> = {
  "ai-day-nhi": aiDayNhi,
  "tu-be-den-lon": tuBeDenLon,
  "cam-xuc": camXuc,
  "mot-ngay-cua-be": motNgayCuaBe,
  "be-rua-tay": giuVeSinh,
  "an-toan": anToan,
  "loi-hay": loiHay,
  "be-mac-gi": beMacGi,
  "be-don-do": beDonDo,
  "an-gi-cho-khoe": anGiChoKhoe,
  "nghe-nghiep": ngheNghiep,
};
