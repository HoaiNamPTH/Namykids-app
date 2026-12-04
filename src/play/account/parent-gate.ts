/**
 * Parent gate (Apple Kids Category 1.3, Google Play Families): a question a pre-reader cannot answer.
 * The sum is written in WORDS and the answer is TYPED on a keypad, so a child can neither read it
 * nor guess one of three buttons (the old "3 + 2" gate failed both tests in the legal review).
 */
const WORDS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"] as const;

export type ParentGateQuestion = { text: string; answer: number };

export function makeParentGate(random: () => number = Math.random): ParentGateQuestion {
  const a = 3 + Math.floor(random() * 7); // 3..9
  const b = 3 + Math.floor(random() * 7);
  return { text: `${capitalize(WORDS[a]!)} nhân ${WORDS[b]} bằng bao nhiêu?`, answer: a * b };
}

export function checkParentGate(q: ParentGateQuestion, typed: string): boolean {
  return /^\d{1,2}$/.test(typed.trim()) && Number(typed.trim()) === q.answer;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
