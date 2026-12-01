import type { GameContent, Level, Round } from "../engine/types";
import { shuffle } from "../engine/random";
import { LETTER_CONTENT } from "./alphabet";
import { GROUP_CONTENT } from "./groups";
import { LANGUAGE_CONTENT } from "./language";
import { LISTEN_CONTENT } from "./listening";
import { MERGED_CONTENT } from "./merged";

/*
 * Nam 01/12/2026: a game is never split by topic or letter group ("con vật", "đồ vật", "nhóm 2"...).
 * Each kind of play is one game; its old packs are mixed together, or become its levels.
 */
const use = (id: string): GameContent => {
  const c = LETTER_CONTENT[id] ?? LISTEN_CONTENT[id] ?? MERGED_CONTENT[id] ?? LANGUAGE_CONTENT[id] ?? GROUP_CONTENT[id];
  if (!c) throw new Error(`missing content ${id}`);
  return c;
};

/** Rounds per play of a combined game (Nam: not always 3). */
export const COMBINED_ROUNDS = 4;

/** Every pack at the same level, shuffled together. */
const mix = (...ids: string[]): GameContent => ({
  rounds: (level, rng) => shuffle(ids.flatMap((id) => use(id).rounds(level, rng)), rng).slice(0, COMBINED_ROUNDS),
});

/** One pack per level, easiest first. */
const byLevel = (ids: readonly [string, string, string]): GameContent => ({
  rounds: (level: Level, rng): Round[] => use(ids[level]).rounds(level, rng),
});

export const COMBINED_CONTENT: Record<string, GameContent> = {
  // Bé nghe giỏi
  "cau-do": mix("cau-do-con-vat", "cau-do-do-vat"),
  "vo-tay-dem-tieng": mix("vo-tay-dem-tieng", "vo-tay-con-vat"),
  "ghep-tieng": mix("ghep-tieng-do-vat", "ghep-tieng-xe"),
  "van-voi-nhau": byLevel(["van-voi-nhau", "van-voi-nhau", "van-khac-dau"]),
  "am-dau": mix("am-dau", "am-dau-2"),
  // Chữ cái
  "nghe-chon-chu": mix("nghe-chon-chu", "nghe-chon-chu-2", "nghe-chon-chu-3"),
  "chu-va-tranh": mix("chu-va-tranh", "chu-va-tranh-2", "chu-va-tranh-3"),
  "bong-bay-chu": mix("bong-bay-chu", "bong-bay-chu-2"),
  "to-chu": byLevel(["to-chu-thang", "to-chu-tron", "to-chu-moc"]),
};
