import type { ColorId } from "../colors";
import type { ItemId } from "../items";

/** What a card shows: a 3D picture (optionally drawn small, e.g. a baby animal) or a big letter. */
export type Where = "tren" | "duoi" | "trong" | "canh";
export type ShapeId = "tron" | "vuong" | "tam-giac" | "chu-nhat";
export type Pic =
  | { item: ItemId; small?: boolean }
  | { glyph: string }
  /** A glossy colour bead (Colour and Art groups). */
  | { color: ColorId }
  /** An uncoloured picture waiting to be painted (grey silhouette). */
  | { item: ItemId; blank: true }
  /** Only the dark outline of a picture ("Bóng của ai?"); shown in colour once the child finds it. */
  | { item: ItemId; shadow: true }
  /** A plain sign between cards, e.g. "+" and "=" in colour mixing. */
  | { sign: string }
  /** A small picture placed on / under / in / beside a bigger one (positions game). */
  | { item: ItemId; on: ItemId; where: Where }
  /** A small group of the same picture, for counting and comparing (Toán). */
  | { item: ItemId; count: number }
  /** A plain glossy shape (Toán: hình học). */
  | { shape: ShapeId }
  /** One pen stroke of a letter (Chữ cái: ghép nét thành chữ). */
  | { stroke: StrokeId };

/** The basic strokes taught in kindergarten, drawn as simple lines. */
export type StrokeId = "cong-tron" | "cong-trai" | "so-ngan" | "so-dai" | "so-xuong" | "moc" | "ngang" | "xien-phai" | "xien-trai" | "cham";

/** A tappable / draggable card. `say` is spoken when the child touches it after answering. */
export type Card = {
  id: string; pic: Pic; say: string; /** Picture shown once the card is solved (e.g. the painted picture). */ done?: Pic;
  /** Said when this card is tapped by mistake, instead of the general "Chưa đúng rồi" (Nam 02/12/2026: "Kẹo bé chỉ ăn một chút thôi"). */
  nope?: string;
};

/** Listen-and-choose and tap-select: tap the right card(s). */
export type ChooseRound = {
  kind: "choose";
  prompt: string;
  /** A few words shown on screen; the voice still says the full prompt. Falls back to the game's short line. */
  short?: string;
  cards: Card[];
  answers: string[];
  /** Picture shown big on the left instead of the speaker (e.g. the word being clapped). */
  scene?: Pic;
  /** Spoken after the round is solved. */
  praise: string;
  /** A real sound (e.g. the animal's call) played right after the prompt and again after the praise. */
  sound?: ItemId;
  /**
   * A folk rhyme shown as text beside the cards (Nam 01/12/2026). Nami reads it line by line,
   * lighting up the line she is reading, then says the prompt (the question).
   */
  verse?: string[];
  /** The rhyme's name, shown alone before it is read (Nam 04/12/2026). */
  verseTitle?: string;
  why?: string;
  /**
   * Nam 02/12/2026: the answer itself is praised, not a line shared by every round. The last right card is named
   * ("Đúng rồi, cà rốt tốt cho bé!") instead of `praise`, then `then` follows (e.g. a word about the wrong ones).
   */
  sayEach?: boolean;
  then?: string[];
};

/** Shown under the rows after a right pair: two words with the rhyme lit up, or a short line with *red* key parts. */
export type MatchExplain = { say: string; words?: readonly [WordParts, WordParts]; text?: string };

/** Match pairs: tap a top card, then its partner in the bottom row. */
export type MatchRound = {
  kind: "match";
  prompt: string;
  short?: string;
  top: Card[];
  bottom: Card[];
  /** top card id -> bottom card id */
  pairs: Record<string, string>;
  /**
   * Vần với nhau (Nam 01/12/2026): after a right pair, the two words are shown with their shared rhyme lit up
   * and Nami explains (keyed by top card id). A wrong pair names both words, then says `wrong`.
   */
  explain?: Record<string, MatchExplain>;
  wrong?: string;
};

/** A word split into its first sound and its rhyme ("t" + "áo"). */
export type WordParts = { onset: string; rhyme: string };

export type Cell = { fixed: Pic; say?: string } | { gap: string; label?: string };

/** Drag-fill and sequence: drag (or tap, then tap the gap) cards from the tray into the gaps. */
export type FillRound = {
  kind: "fill";
  prompt: string;
  short?: string;
  cells: Cell[];
  tray: Card[];
  /** Picture shown above the row (for "first letter of the picture"). */
  scene?: Pic;
  /** Sequence mode: tapping a card puts it in the next empty gap. */
  inOrder?: boolean;
  /** Draw the row on a cord, like beads on a necklace. */
  strung?: boolean;
  praise: string;
  why?: string;
};

/** Flip cards: turn two face-down cards; cards with the same `pair` stay open. */
export type FlipCard = Card & { pair: string };
export type FlipRound = {
  kind: "flip";
  prompt: string;
  short?: string;
  cards: FlipCard[];
  praise: string;
};

/** Balloon game (Nam 30/11/2026): balloons drift up slowly and come round again; tap every balloon that fits. */
export type Balloon = { id: string; color: ColorId; label?: string; say: string };
export type PopRound = {
  kind: "pop";
  prompt: string;
  short?: string;
  balloons: Balloon[];
  answers: string[];
  /** Seconds for one balloon to cross the screen (bigger is slower). */
  seconds: number;
  praise: string;
};

/** Tô chữ theo nét: the child's finger follows each stroke of a letter, from the green dot along the arrow. */
export type TracePoint = readonly [number, number];
export type TraceRound = {
  kind: "trace";
  prompt: string;
  short?: string;
  /** The letter as it is written; shown faintly behind the strokes. */
  letter: string;
  /** Strokes in writing order. Points sit in a 100 x 140 box (x-height 50..110). A one-point stroke is a dot to tap. */
  strokes: readonly (readonly TracePoint[])[];
  /** How far (box units) the finger may stray from the line. */
  tolerance: number;
  /** Show the arrow that points the way (Dễ, Vừa). */
  arrows: boolean;
  praise: string;
  /** Nam 02/12/2026: the same letter as chữ in thường, in hoa and viết thường (vở lớp 1); the child picks one. */
  styles?: Partial<Record<"lower" | "upper" | "cursive", { letter: string; strokes: readonly (readonly TracePoint[])[]; guides: readonly number[] }>>;
};

/**
 * Kéo vào đúng nhà (plan 30/11/2026, new play type "phân loại"): drag (or tap, then tap a box) each card
 * into the box it belongs to. Each card says its own line when it lands ("Con cá sống dưới nước").
 */
export type SortBin = { id: string; pic: Pic; label: string; say: string };
export type SortCard = Card & { bin: string; /** Said when the card lands in the right box. */ placed: string };
export type SortRound = {
  kind: "sort";
  prompt: string;
  short?: string;
  bins: SortBin[];
  cards: SortCard[];
  praise: string;
  why?: string;
};

/** Ghép mảnh tranh (plan 30/11/2026): a picture cut into rows × cols pieces; put each piece in its place. */
export type PuzzleRound = {
  kind: "puzzle";
  prompt: string;
  short?: string;
  item: ItemId;
  rows: number;
  cols: number;
  /** Background behind the picture, so the pieces are easy to tell apart. */
  tint: string;
  praise: string;
  why?: string;
};

/** Nối chấm thành hình (plan 30/11/2026): tap the dots 1, 2, 3... to draw the outline; the picture appears at the end. */
export type DotsRound = {
  kind: "dots";
  prompt: string;
  short?: string;
  item: ItemId;
  /** Dot positions in percent of the square board, in drawing order. */
  points: readonly (readonly [number, number])[];
  praise: string;
  why?: string;
};

/** Tìm trong tranh lớn: letters hidden around a big picture; tap every one Nami asks for. */
export type SceneThing = { item: ItemId; x: number; y: number; size: number };
export type SceneMark = { id: string; label: string; /** A small picture to find instead of a letter (Thế giới quanh bé). */ item?: ItemId; x: number; y: number; size: number; tilt: number; color: string; say: string };
export type SceneRound = {
  kind: "scene";
  prompt: string;
  short?: string;
  /** Background: sky and ground colours. */
  sky: string;
  ground: string;
  things: readonly SceneThing[];
  marks: readonly SceneMark[];
  answers: string[];
  praise: string;
  why?: string;
};

/**
 * Nam 01/12/2026: after each question the answer is explained so the child does not just guess.
 * `why` is shown on screen while Nami says the praise (which says the same thing); the key part
 * is written between asterisks and shown in red, e.g. "Có *năm* quả táo".
 */
export type Round = ChooseRound | MatchRound | FillRound | FlipRound | PopRound | TraceRound | SceneRound | SortRound | PuzzleRound | DotsRound;

export type Level = 0 | 1 | 2;
export const LEVEL_NAMES = ["Dễ", "Vừa", "Khó"] as const;

export type Rng = () => number;

export type GameContent = {
  /** Rounds for one play at the given level. */
  rounds: (level: Level, rng: Rng) => Round[];
};
