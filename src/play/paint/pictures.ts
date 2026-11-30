/**
 * Free colouring pictures (Nam 30/11/2026): the child picks a picture, taps a colour, then taps a part of
 * the picture; the whole part fills inside its outline, so colour never spills over the lines.
 * Drawn on a 200 x 200 grid. `parts` can be coloured (later parts sit on top); `lines` are fixed
 * details drawn over them (eyes, mouths, stripes). Ordered from few big parts to many small ones.
 */
export type PaintPart = { id: string; d: string };
export type PaintLine = { d: string; fill?: string; width?: number };
export type PaintPicture = { id: string; name: string; parts: PaintPart[]; lines?: PaintLine[] };

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const oval = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const box = (x: number, y: number, w: number, h: number, r = 6) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const poly = (...pts: number[]) => `M${pts.slice(0, 2).join(" ")}${pts.slice(2).reduce((s, v, i) => s + (i % 2 ? ` ${v}` : `L${v}`), "")}Z`;
const eye = (cx: number, cy: number, r = 5): PaintLine => ({ d: circle(cx, cy, r), fill: "#2A2A3A", width: 0 });
const smile = (cx: number, cy: number, w = 12): PaintLine => ({ d: `M${cx - w} ${cy}Q${cx} ${cy + w * 0.8} ${cx + w} ${cy}`, fill: "none" });

export const PAINT_PICTURES: PaintPicture[] = [
  { id: "qua-tao", name: "Quả táo", parts: [
    { id: "qua", d: "M100 62C70 40 30 60 36 110C42 160 80 180 100 166C120 180 158 160 164 110C170 60 130 40 100 62Z" },
    { id: "cuong", d: "M96 64Q94 40 104 26L110 30Q102 44 104 64Z" },
    { id: "la", d: "M108 40Q130 18 156 30Q136 54 108 40Z" },
  ] },
  { id: "qua-bong", name: "Quả bóng", parts: [
    { id: "bong", d: circle(100, 100, 74) },
    { id: "soc1", d: "M100 26Q64 100 100 174Q78 170 62 158Q40 100 62 42Q78 30 100 26Z" },
    { id: "soc2", d: "M100 26Q136 100 100 174Q122 170 138 158Q160 100 138 42Q122 30 100 26Z" },
  ] },
  { id: "con-ca", name: "Con cá", parts: [
    { id: "duoi", d: "M146 100L190 64L180 100L190 136Z" },
    { id: "than", d: "M20 100C50 40 130 40 156 100C130 160 50 160 20 100Z" },
    { id: "vay", d: "M72 58C86 28 120 30 128 58Z" },
    { id: "dom", d: oval(96, 104, 18, 12) },
  ], lines: [{ d: circle(52, 92, 9), fill: "#FFFFFF" }, eye(54, 92, 4), smile(44, 116, 8)] },
  { id: "ngoi-sao", name: "Ngôi sao", parts: [
    { id: "sao", d: poly(100, 18, 122, 76, 184, 78, 134, 116, 152, 176, 100, 140, 48, 176, 66, 116, 16, 78, 78, 76) },
  ], lines: [eye(86, 98), eye(114, 98), smile(100, 114, 12)] },
  { id: "mat-troi", name: "Ông mặt trời", parts: [
    { id: "tia", d: poly(100, 6, 114, 40, 150, 22, 146, 60, 186, 62, 160, 92, 194, 116, 156, 128, 170, 166, 132, 156, 118, 194, 100, 162, 82, 194, 68, 156, 30, 166, 44, 128, 6, 116, 40, 92, 14, 62, 54, 60, 50, 22, 86, 40) },
    { id: "mat", d: circle(100, 100, 52) },
  ], lines: [eye(82, 92, 6), eye(118, 92, 6), smile(100, 112, 18)] },
  { id: "bong-hoa", name: "Bông hoa", parts: [
    { id: "than", d: "M96 110H104V190H96Z" },
    { id: "la", d: "M100 160Q70 130 44 146Q66 176 100 166Z" },
    { id: "canh1", d: circle(100, 50, 26) },
    { id: "canh2", d: circle(140, 80, 26) },
    { id: "canh3", d: circle(124, 122, 26) },
    { id: "canh4", d: circle(76, 122, 26) },
    { id: "canh5", d: circle(60, 80, 26) },
    { id: "nhuy", d: circle(100, 90, 24) },
  ] },
  { id: "cai-o", name: "Cái ô", parts: [
    { id: "can", d: "M96 100H104V170Q104 186 88 186Q74 186 74 172H82Q82 178 88 178Q96 178 96 170Z" },
    { id: "o1", d: "M20 104Q24 40 100 30Q60 60 60 104Q40 92 20 104Z" },
    { id: "o2", d: "M60 104Q60 60 100 30Q140 60 140 104Q120 92 100 104Q80 92 60 104Z" },
    { id: "o3", d: "M140 104Q140 60 100 30Q176 40 180 104Q160 92 140 104Z" },
  ] },
  { id: "ngoi-nha", name: "Ngôi nhà", parts: [
    { id: "ong-khoi", d: box(128, 30, 22, 50, 2) },
    { id: "tuong", d: box(40, 90, 120, 96, 4) },
    { id: "mai", d: poly(24, 96, 100, 30, 176, 96) },
    { id: "cua", d: box(86, 130, 30, 56, 4) },
    { id: "cua-so", d: box(52, 112, 26, 26, 3) },
    { id: "cua-so-2", d: box(124, 112, 26, 26, 3) },
  ], lines: [{ d: "M65 112V138M52 125H78M137 112V138M124 125H150", fill: "none" }, { d: circle(108, 160, 3), fill: "#2A2A3A", width: 0 }] },
  { id: "cay-xanh", name: "Cây xanh", parts: [
    { id: "than", d: "M88 120H112L118 186H82Z" },
    { id: "tan", d: "M100 20C140 20 168 50 160 84C178 100 168 132 140 132C120 146 80 146 60 132C32 132 22 100 40 84C32 50 60 20 100 20Z" },
    { id: "qua1", d: circle(78, 76, 9) },
    { id: "qua2", d: circle(122, 64, 9) },
    { id: "qua3", d: circle(130, 108, 9) },
    { id: "co", d: "M20 186Q60 174 100 184Q140 174 180 186V194H20Z" },
  ] },
  { id: "o-to", name: "Ô tô", parts: [
    { id: "than", d: "M18 132V108Q18 98 30 96L54 94L74 62Q78 56 86 56H130Q138 56 142 62L160 94L172 96Q184 98 184 110V132Q184 140 176 140H26Q18 140 18 132Z" },
    { id: "kinh1", d: "M64 94L82 66H104V94Z" },
    { id: "kinh2", d: "M112 94V66H130L146 94Z" },
    { id: "banh1", d: circle(58, 142, 20) },
    { id: "banh2", d: circle(146, 142, 20) },
    { id: "den", d: box(170, 104, 12, 12, 3) },
  ], lines: [{ d: circle(58, 142, 7), fill: "#FFFFFF" }, { d: circle(146, 142, 7), fill: "#FFFFFF" }] },
  { id: "thuyen-buom", name: "Thuyền buồm", parts: [
    { id: "nuoc", d: "M0 160Q25 150 50 160Q75 170 100 160Q125 150 150 160Q175 170 200 160V200H0Z" },
    { id: "than", d: "M30 132H170L148 166H52Z" },
    { id: "cot", d: "M97 22H103V132H97Z" },
    { id: "buom1", d: poly(94, 30, 94, 122, 40, 122) },
    { id: "buom2", d: poly(106, 40, 106, 122, 150, 122) },
    { id: "co", d: poly(103, 22, 128, 30, 103, 38) },
  ] },
  { id: "con-meo", name: "Con mèo", parts: [
    { id: "duoi", d: "M140 150Q186 140 176 92Q170 84 164 92Q170 132 136 136Z" },
    { id: "than", d: oval(100, 146, 50, 40) },
    { id: "tai1", d: poly(52, 70, 60, 20, 90, 50) },
    { id: "tai2", d: poly(148, 70, 140, 20, 110, 50) },
    { id: "dau", d: circle(100, 82, 48) },
    { id: "mui", d: poly(92, 90, 108, 90, 100, 100) },
  ], lines: [eye(82, 74, 6), eye(118, 74, 6), { d: "M100 100Q92 110 84 106M100 100Q108 110 116 106M60 92H82M60 102H82M118 92H140M118 102H140", fill: "none" }] },
  { id: "con-rua", name: "Con rùa", parts: [
    { id: "chan1", d: oval(56, 150, 16, 12) },
    { id: "chan2", d: oval(144, 150, 16, 12) },
    { id: "dau", d: circle(170, 112, 20) },
    { id: "mai", d: "M30 140Q30 60 100 60Q170 60 170 140Z" },
    { id: "o1", d: poly(100, 76, 120, 92, 112, 116, 88, 116, 80, 92) },
    { id: "o2", d: poly(50, 132, 60, 104, 80, 112, 82, 132) },
    { id: "o3", d: poly(150, 132, 140, 104, 120, 112, 118, 132) },
  ], lines: [eye(176, 106, 4), smile(172, 118, 6)] },
  { id: "con-buom", name: "Con bướm", parts: [
    { id: "canh1", d: "M96 90Q60 20 24 50Q10 90 96 100Z" },
    { id: "canh2", d: "M104 90Q140 20 176 50Q190 90 104 100Z" },
    { id: "canh3", d: "M96 104Q40 110 46 150Q70 176 98 120Z" },
    { id: "canh4", d: "M104 104Q160 110 154 150Q130 176 102 120Z" },
    { id: "dom1", d: circle(54, 62, 12) },
    { id: "dom2", d: circle(146, 62, 12) },
    { id: "than", d: oval(100, 106, 9, 46) },
  ], lines: [{ d: "M96 62Q86 36 74 30M104 62Q114 36 126 30", fill: "none" }, eye(100, 66, 3)] },
  { id: "kem", name: "Cây kem", parts: [
    { id: "oc-que", d: poly(62, 100, 138, 100, 100, 192) },
    { id: "vien1", d: circle(76, 88, 26) },
    { id: "vien2", d: circle(124, 88, 26) },
    { id: "vien3", d: circle(100, 58, 28) },
    { id: "anh-dao", d: circle(100, 24, 11) },
  ], lines: [{ d: "M76 116L112 150M124 116L90 158", fill: "none", width: 3 }] },
  { id: "ga-con", name: "Gà con", parts: [
    { id: "than", d: oval(104, 128, 58, 46) },
    { id: "canh", d: "M92 124Q120 108 140 132Q120 152 96 140Z" },
    { id: "dau", d: circle(70, 76, 36) },
    { id: "mao", d: "M60 42Q62 26 72 38Q78 24 84 42Z" },
    { id: "mo", d: poly(30, 76, 44, 68, 44, 86) },
  ], lines: [eye(64, 70, 5), { d: oval(78, 90, 8, 5), fill: "#FFB3B3", width: 0 }, { d: "M86 172V186H76M86 186H96M118 172V186H108M118 186H128", fill: "none" }] },
  { id: "banh-sinh-nhat", name: "Bánh sinh nhật", parts: [
    { id: "dia", d: oval(100, 182, 84, 12) },
    { id: "tang1", d: box(30, 128, 140, 52, 8) },
    { id: "kem1", d: "M30 136Q40 150 50 136Q60 150 70 136Q80 150 90 136Q100 150 110 136Q120 150 130 136Q140 150 150 136Q160 150 170 136V128H30Z" },
    { id: "tang2", d: box(52, 84, 96, 46, 8) },
    { id: "kem2", d: "M52 92Q62 104 72 92Q82 104 92 92Q102 104 112 92Q122 104 132 92Q142 104 148 92V84H52Z" },
    { id: "nen1", d: box(72, 52, 10, 32, 2) },
    { id: "nen2", d: box(96, 46, 10, 38, 2) },
    { id: "nen3", d: box(120, 52, 10, 32, 2) },
    { id: "lua", d: "M77 48Q70 38 77 28Q84 38 77 48ZM101 42Q94 32 101 22Q108 32 101 42ZM125 48Q118 38 125 28Q132 38 125 48Z" },
  ] },
  { id: "cau-vong", name: "Cầu vồng", parts: [
    { id: "vong1", d: "M10 150A90 90 0 0 1 190 150H176A76 76 0 0 0 24 150Z" },
    { id: "vong2", d: "M24 150A76 76 0 0 1 176 150H162A62 62 0 0 0 38 150Z" },
    { id: "vong3", d: "M38 150A62 62 0 0 1 162 150H148A48 48 0 0 0 52 150Z" },
    { id: "vong4", d: "M52 150A48 48 0 0 1 148 150H134A34 34 0 0 0 66 150Z" },
    { id: "may1", d: "M4 160Q4 136 26 138Q34 120 54 132Q74 132 72 160Q72 172 58 172H18Q4 172 4 160Z" },
    { id: "may2", d: "M128 160Q128 136 150 138Q158 120 178 132Q198 132 196 160Q196 172 182 172H142Q128 172 128 160Z" },
  ] },
];

export function findPicture(id: string): PaintPicture | undefined {
  return PAINT_PICTURES.find((p) => p.id === id);
}
