import type { AreaId } from "./areas";
import type { ItemId } from "./items";

/** The six reusable play templates. A game is content data run by one template. */
export type TemplateId = "listen-choose" | "tap-select" | "match-pairs" | "drag-fill" | "sequence" | "flip-cards" | "balloon-pop" | "free-paint" | "trace" | "find-in-picture" | "sort" | "puzzle" | "dots";

export const TEMPLATES: Record<TemplateId, { name: string; tint: string }> = {
  "listen-choose": { name: "Nghe và chọn", tint: "#DCEBFF" },
  "tap-select": { name: "Chạm chọn", tint: "#FFF1C9" },
  "match-pairs": { name: "Ghép đôi", tint: "#FDE3EF" },
  "drag-fill": { name: "Kéo thả điền thiếu", tint: "#E3F6E6" },
  sequence: { name: "Sắp xếp", tint: "#EFE6FF" },
  "flip-cards": { name: "Lật thẻ", tint: "#FFE7D6" },
  "balloon-pop": { name: "Bóng bay", tint: "#E0F2FF" },
  "free-paint": { name: "Tô màu tự do", tint: "#FFE3EC" },
  trace: { name: "Tô chữ theo nét", tint: "#E6F4FF" },
  "find-in-picture": { name: "Tìm trong tranh", tint: "#FFF4D6" },
  sort: { name: "Kéo vào đúng nhà", tint: "#E3F6E6" },
  puzzle: { name: "Ghép mảnh tranh", tint: "#FDE3EF" },
  dots: { name: "Nối chấm", tint: "#E6F4FF" },
};

export type GameIcon = { item: ItemId } | { glyph: string };

export type GameMeta = {
  id: string;
  no: number;
  area: AreaId;
  title: string;
  template: TemplateId;
  ages: string;
  icon: GameIcon;
  /** What the guide says when the game opens. Always spoken; the child never has to read. */
  intro: string;
  /** Nam 25/11/2026: the few words shown on screen while the voice reads the full instruction. */
  short: string;
  /** Plan 30/11/2026: one game type with several content packs; each pack is its own game, named here. */
  pack?: string;
  /** Merged into another game (Nam 30/11/2026): kept for saved progress, not listed. */
  hidden?: boolean;
  /** Milestone in which the game becomes playable. */
  milestone: 2 | 3 | 4;
};

/** Proposal (25/11/2026): which of the 8 approved learning groups each existing game belongs to. */
const GROUP_OF: Record<string, AreaId> = {
  "nghe-chon-chu": "chu-cai", "chu-va-tranh": "chu-cai", "chu-hoa-thuong": "chu-cai", "chu-con-thieu": "chu-cai", "chu-dau-cua-tranh": "chu-cai",
  "xep-bang-chu": "chu-cai", "lat-the-chu-tranh": "chu-cai",
  // Plan 30/11/2026: the listening games (no reading needed) move to the new "Bé nghe giỏi" group.
  "am-dau": "be-nghe-gioi", "cung-am-dau": "be-nghe-gioi", "van-voi-nhau": "be-nghe-gioi", "vo-tay-dem-tieng": "be-nghe-gioi", "nguoc-nhau": "be-nghe-gioi",
  "ban-giong-het": "so-hoc", "be-gom-nhom": "so-hoc", "khac-nhom": "so-hoc", "tren-duoi-trong": "so-hoc", "lat-the-tim-cap": "so-hoc",
  // Plan 30/11/2026: "Thế giới quanh bé" = Con vật + Đồ vật; "Chuyện lớn lên" moves here from Toán.
  "ai-keu-the": "con-vat", "me-oi-con-dau": "con-vat", "chuyen-cay-con": "con-vat",
  "tim-do-vat": "con-vat", "doi-ban-than": "con-vat", "de-lam-gi": "con-vat",
  "be-rua-tay": "gia-dinh", "mot-ngay-cua-be": "gia-dinh", "cam-xuc": "gia-dinh",
};

/** Short on-screen line per Language game (the voice reads the full intro and prompts). */
const SHORT: Record<string, string> = {
  "tim-do-vat": "Tìm đồ vật", "ai-keu-the": "Ai kêu thế?", "ban-giong-het": "Hai tranh giống hệt", "me-oi-con-dau": "Mẹ và em bé",
  "doi-ban-than": "Đôi bạn thân", "be-gom-nhom": "Tìm cùng nhóm", "khac-nhom": "Bạn nào khác nhóm?", "de-lam-gi": "Để làm gì?",
  "cam-xuc": "Bạn thấy thế nào?", "tren-duoi-trong": "Trên, dưới, trong", "nguoc-nhau": "Ghép hai tranh ngược nhau",
  "chuyen-cay-con": "Lớn lên thế nào?", "mot-ngay-cua-be": "Việc nào trước?", "be-rua-tay": "Giữ vệ sinh", "am-dau": "Âm đầu",
  "cung-am-dau": "Cùng âm đầu", "van-voi-nhau": "Vần với nhau", "vo-tay-dem-tieng": "Mấy tiếng?", "nghe-chon-chu": "Nghe rồi chọn chữ cái",
  "chu-va-tranh": "Chữ và tranh", "chu-hoa-thuong": "Chữ hoa, chữ thường", "chu-con-thieu": "Chữ nào còn thiếu?",
  "chu-dau-cua-tranh": "Chữ đầu của tranh", "xep-bang-chu": "Xếp bảng chữ cái", "lat-the-tim-cap": "Lật tìm cặp", "lat-the-chu-tranh": "Lật tìm chữ và tranh",
};

const g = (no: number, id: string, title: string, template: TemplateId, ages: string, icon: GameIcon, intro: string, milestone: 2 | 3 | 4): GameMeta =>
  ({ id, no, area: GROUP_OF[id] ?? "chu-cai", title, template, ages, icon, intro, short: SHORT[id] ?? title, milestone });

/** Language area list, as sent to the Product Owner on 22/11/2026 (Drive: 03_EDUCATION_CONTENT_VOICE). */
export const LANGUAGE_GAMES: readonly GameMeta[] = [
  g(1, "tim-do-vat", "Bé tìm đồ vật", "listen-choose", "2–4", { item: "apple" }, "Con nghe tên đồ vật, rồi chạm vào tranh đúng nhé.", 2),
  g(2, "ai-keu-the", "Ai kêu thế nhỉ?", "listen-choose", "2–4", { item: "cat" }, "Con nghe tiếng kêu, rồi chạm vào bạn kêu như thế nhé.", 2),
  g(3, "ban-giong-het", "Tìm bạn giống hệt", "match-pairs", "2–3", { item: "teddy" }, "Con chạm hai tranh giống hệt nhau nhé.", 2),
  g(4, "me-oi-con-dau", "Mẹ ơi, con đâu?", "match-pairs", "3–5", { item: "chick" }, "Con giúp mỗi bạn mẹ tìm em bé của mình nhé.", 2),
  g(5, "doi-ban-than", "Đôi bạn thân", "match-pairs", "3–5", { item: "key" }, "Con ghép hai đồ vật hay đi cùng nhau nhé.", 2),
  g(6, "be-gom-nhom", "Bé gom nhóm", "tap-select", "3–4", { item: "banana" }, "Con chạm vào tất cả các bạn cùng nhóm nhé.", 2),
  g(7, "khac-nhom", "Cái nào khác nhóm?", "tap-select", "3–5", { item: "car" }, "Có một bạn không cùng nhóm. Con tìm bạn ấy nhé.", 2),
  g(8, "de-lam-gi", "Cái gì để làm gì?", "listen-choose", "3–5", { item: "scissors" }, "Con nghe câu hỏi, rồi chạm vào đồ vật đúng nhé.", 3),
  g(9, "cam-xuc", "Bạn đang thấy thế nào?", "listen-choose", "3–6", { item: "happy" }, "Con nghe rồi chạm vào khuôn mặt đúng nhé.", 3),
  g(10, "tren-duoi-trong", "Trên, dưới, trong", "tap-select", "3–5", { item: "chair" }, "Con nghe rồi chạm vào tranh đúng chỗ nhé.", 3),
  g(11, "nguoc-nhau", "Ngược nhau", "match-pairs", "4–5", { item: "fire" }, "Con ghép hai tranh ngược nhau nhé.", 3),
  g(12, "chuyen-cay-con", "Chuyện lớn lên", "sequence", "4–6", { item: "seedling" }, "Con xếp tranh theo thứ tự lớn lên nhé.", 2),
  g(13, "mot-ngay-cua-be", "Một ngày của bé", "sequence", "4–5", { item: "alarm" }, "Con xếp các việc buổi sáng theo đúng thứ tự nhé.", 2),
  g(14, "be-rua-tay", "Bé giữ vệ sinh", "sequence", "3–5", { item: "soap" }, "Con xếp các bước rửa tay, đánh răng, đi tắm theo thứ tự nhé.", 3),
  g(15, "am-dau", "Âm đầu là gì?", "listen-choose", "4–5", { item: "ball" }, "Con nghe âm, rồi chạm vào tranh bắt đầu bằng âm đó nhé.", 2),
  g(16, "cung-am-dau", "Cùng âm đầu", "match-pairs", "5–6", { item: "crab" }, "Con ghép hai tranh có cùng âm đầu nhé.", 3),
  g(17, "van-voi-nhau", "Vần với nhau", "match-pairs", "5–6", { item: "leaf" }, "Con ghép hai tranh có tên vần với nhau nhé.", 3),
  g(18, "vo-tay-dem-tieng", "Vỗ tay đếm tiếng", "tap-select", "4–6", { item: "drum" }, "Con nghe rồi chọn số tiếng nhé.", 3),
  g(19, "nghe-chon-chu", "Nghe rồi chọn chữ", "listen-choose", "4–6", { glyph: "o" }, "Con nghe tên chữ, rồi chạm vào chữ đó nhé.", 2),
  g(20, "chu-va-tranh", "Chữ cái và tranh", "match-pairs", "5–6", { glyph: "b" }, "Con ghép chữ với tranh bắt đầu bằng chữ đó nhé.", 2),
  g(21, "chu-hoa-thuong", "Chữ hoa, chữ thường", "match-pairs", "5–6", { glyph: "Aa" }, "Con ghép chữ hoa với chữ thường của nó nhé.", 2),
  g(22, "chu-con-thieu", "Thứ tự chữ cái", "drag-fill", "5–6", { glyph: "A_C" }, "Chữ nào còn thiếu? Con kéo chữ vào ô trống nhé.", 2),
  g(23, "chu-dau-cua-tranh", "Chữ đầu của tranh", "drag-fill", "5–6", { item: "fish" }, "Con kéo chữ đầu vào ô trống trước tranh nhé.", 2),
  g(24, "xep-bang-chu", "Xếp bảng chữ cái", "sequence", "5–6", { glyph: "ABC" }, "Con xếp các chữ theo đúng thứ tự nhé.", 3),
  g(25, "lat-the-tim-cap", "Lật thẻ tìm cặp", "flip-cards", "3–6", { item: "star" }, "Con lật hai thẻ. Nếu giống nhau thì giữ lại nhé.", 3),
  g(26, "lat-the-chu-tranh", "Lật thẻ chữ và tranh", "flip-cards", "5–6", { glyph: "c" }, "Con lật tìm chữ và tranh đi cùng nhau nhé.", 3),
];

const n = (no: number, id: string, area: AreaId, title: string, template: TemplateId, ages: string, icon: GameIcon, intro: string, short: string): GameMeta =>
  ({ id, no, area, title, template, ages, icon, intro, short, milestone: 4 });

/** Màu sắc, Gia đình, Nghệ thuật & sáng tạo (proposal 25/11/2026). Content: content/groups.ts. */
export const GROUP_GAMES: readonly GameMeta[] = [
  n(27, "cham-dung-mau", "mau-sac", "Chạm đúng màu", "listen-choose", "2–4", { item: "palette" }, "Con nghe tên màu, rồi chạm vào màu đó nhé.", "Chạm đúng màu"),
  n(28, "tim-do-cung-mau", "mau-sac", "Tìm đồ cùng màu", "tap-select", "3–5", { item: "strawberry" }, "Con chạm vào tất cả những thứ có cùng màu nhé.", "Tìm đồ cùng màu"),
  n(29, "mau-gi-day", "mau-sac", "Quả này màu gì?", "match-pairs", "3–5", { item: "banana" }, "Con ghép mỗi tranh với màu của nó nhé.", "Ghép tranh với màu"),
  n(30, "pha-mau", "mau-sac", "Pha màu", "drag-fill", "5–6", { item: "paintbrush" }, "Hai màu trộn với nhau thì ra màu gì? Con kéo màu vào ô trống nhé.", "Pha màu"),
  n(31, "ai-day-nhi", "gia-dinh", "Ai đây nhỉ?", "listen-choose", "2–4", { item: "grandma" }, "Con nghe tên người trong nhà, rồi chạm vào người đó nhé.", "Ai đây nhỉ?"),
  n(32, "tu-be-den-lon", "gia-dinh", "Từ bé đến lớn", "sequence", "4–5", { item: "baby" }, "Con xếp mọi người từ nhỏ tuổi nhất đến lớn tuổi nhất nhé.", "Từ bé đến lớn"),
  n(33, "lat-the-ca-nha", "gia-dinh", "Lật thẻ cả nhà", "flip-cards", "3–6", { item: "mom" }, "Con lật hai thẻ. Nếu là cùng một người thì giữ lại nhé.", "Lật tìm cặp"),
  // Nam 30/11/2026: free colouring, the child picks one of the pictures; no levels.
  n(34, "to-mau-cho-tranh", "mau-sac", "Tô màu tự do", "free-paint", "2–6", { item: "palette" }, "Con chọn một bức tranh rồi tô màu thật đẹp nhé.", "Con chọn tranh để tô nhé"),
  n(35, "nhac-cu", "mau-sac", "Nhạc cụ tên gì?", "listen-choose", "3–5", { item: "guitar" }, "Con nghe tên nhạc cụ, rồi chạm vào nhạc cụ đó nhé.", "Nhạc cụ"),
  n(36, "xau-vong", "so-hoc", "Xâu vòng hạt màu", "drag-fill", "4–6", { item: "flower" }, "Con nhìn các hạt màu, rồi xâu tiếp hạt cho đúng quy luật nhé.", "Hạt nào tiếp theo?"),
];

/** Toán and the balloon games (Nam 30/11/2026). Content: content/math.ts. */
export const MATH_GAMES: readonly GameMeta[] = [
  n(37, "dem-so", "so-hoc", "Đếm số", "listen-choose", "3–5", { item: "apple" }, "Con đếm xem có mấy cái, rồi chạm vào số đúng nhé.", "Đếm số"),
  n(38, "hinh-hoc", "so-hoc", "Hình tròn, vuông, tam giác", "listen-choose", "2–4", { item: "clock" }, "Con nghe tên hình, rồi chạm vào hình đó nhé.", "Hình gì đây?"),
  n(39, "nhieu-it", "so-hoc", "Nhiều hơn, ít hơn", "tap-select", "3–5", { item: "duck" }, "Con nhìn hai nhóm, rồi chạm vào nhóm Nami hỏi nhé.", "Bên nào nhiều hơn?"),
  n(40, "gop-so", "so-hoc", "Gộp lại là mấy?", "drag-fill", "5–6", { item: "strawberry" }, "Con gộp hai nhóm lại, rồi kéo số đúng vào ô trống nhé.", "Gộp lại là mấy?"),
  n(41, "bong-bay-so", "so-hoc", "Bóng bay số", "balloon-pop", "3–6", { glyph: "3" }, "Bóng bay lên rồi! Con nghe Nami gọi số, rồi chạm vào bóng có số đó nhé.", "Bóng bay số"),
  n(42, "bong-bay-chu", "chu-cai", "Bóng bay chữ cái", "balloon-pop", "5–6", { glyph: "a" }, "Bóng bay lên rồi! Con nghe Nami gọi chữ, rồi chạm vào bóng có chữ đó nhé.", "Bóng bay chữ cái"),
  n(43, "bong-bay-mau", "mau-sac", "Bóng bay màu", "balloon-pop", "2–4", { item: "balloon" }, "Bóng bay lên rồi! Con nghe Nami gọi màu, rồi chạm vào bóng màu đó nhé.", "Bóng bay màu"),
];

// Nam 01/12/2026: games are no longer split into packs, so the pack name is not shown.
const p = (no: number, id: string, area: AreaId, title: string, _pack: string, template: TemplateId, ages: string, icon: GameIcon, intro: string, short: string): GameMeta =>
  ({ id, no, area, title, template, ages, icon, intro, short, milestone: 4 });

/**
 * Plan 30/11/2026 (Nam): "Bé nghe giỏi" (3–5) and "Chữ cái" (5–6), 20 lessons each; these are the new
 * lessons for launch. Lessons that come out monthly after launch are not here yet. Content: content/listening.ts, content/alphabet.ts.
 */
export const PACK_GAMES: readonly GameMeta[] = [
  // Bé nghe giỏi
  p(47, "ghep-tieng", "be-nghe-gioi", "Ghép tiếng thành từ", "", "listen-choose", "4–5", { item: "teddy" }, "Nami nói chậm từng tiếng. Con ghép lại, rồi chạm vào tranh đúng nhé.", "Nami nói gì nhỉ?"),
  p(49, "nghe-dong-dao", "be-nghe-gioi", "Nghe đồng dao", "", "listen-choose", "3–5", { item: "cat" }, "Con nghe Nami đọc đồng dao, rồi chạm vào tranh đúng nhé.", "Nghe đồng dao"),
  p(52, "cau-do", "be-nghe-gioi", "Câu đố của Nami", "", "listen-choose", "3–6", { item: "rabbit" }, "Nami đố con nhé! Con nghe câu đố, rồi chạm vào tranh đúng.", "Câu đố"),
  // Chữ cái
  p(59, "chu-doi-mu", "chu-cai", "Chữ nào đội mũ?", "o ô ơ · a ă â · e ê · u ư · d đ", "listen-choose", "5–6", { glyph: "ô" }, "Có chữ đội mũ, có chữ có râu. Con nghe rồi chạm vào chữ đúng nhé.", "Chữ nào đội mũ?"),
  p(60, "dien-chu-thieu", "chu-cai", "Điền chữ còn thiếu", "từ hai chữ", "drag-fill", "5–6", { glyph: "x_" }, "Con nhìn tranh, rồi kéo chữ còn thiếu vào ô trống nhé.", "Còn thiếu chữ nào?"),
  p(61, "ghep-net", "chu-cai", "Ghép nét thành chữ", "b d p q a i t đ v", "drag-fill", "5–6", { glyph: "o+|" }, "Con ghép hai nét lại xem thành chữ gì nhé.", "Ghép nét thành chữ gì?"),
  p(62, "chu-khac-nhom", "chu-cai", "Chữ nào khác nhóm?", "chữ giống nhau", "tap-select", "5–6", { glyph: "ôb" }, "Có một chữ không cùng nhóm. Con tìm chữ ấy nhé.", "Chữ nào khác nhóm?"),
  p(64, "to-chu", "chu-cai", "Tô chữ theo nét", "", "trace", "5–6", { glyph: "t" }, "Con dùng ngón tay tô chữ theo nét nhé.", "Tô chữ"),
  p(66, "tim-chu-trong-tranh", "chu-cai", "Tìm chữ trong tranh", "sân trường, chợ quê", "find-in-picture", "5–6", { glyph: "a" }, "Trong tranh có giấu các chữ cái. Con tìm chữ Nami gọi nhé.", "Tìm chữ trong tranh"),
];

/** Plan 30/11/2026, "Thế giới quanh bé": the new games. Content: content/world.ts. */
export const WORLD_GAMES: readonly GameMeta[] = [
  n(70, "con-vat-o-dau", "con-vat", "Con vật sống ở đâu?", "sort", "3–5", { item: "fish" }, "Con đưa mỗi bạn về đúng nhà của mình nhé.", "Bạn sống ở đâu?"),
  n(71, "con-vat-an-gi", "con-vat", "Con vật ăn gì?", "listen-choose", "3–5", { item: "carrot" }, "Con nghe Nami hỏi, rồi chạm vào món bạn ấy thích ăn nhé.", "Bạn ăn gì?"),
  n(72, "troi-hom-nay", "con-vat", "Trời hôm nay thế nào?", "listen-choose", "3–5", { item: "raincloud" }, "Con nhìn trời, rồi chạm vào tranh đúng nhé.", "Trời thế nào?"),
  n(73, "tim-do-trong-tranh", "con-vat", "Tìm đồ trong tranh", "find-in-picture", "3–6", { item: "teddy" }, "Trong tranh có giấu đồ vật. Con tìm giúp Nami nhé.", "Tìm đồ trong tranh"),
  // Nam 04/12/2026: a dark outline, the child finds whose it is (idea from the Kids UP study, drawn our way).
  n(74, "bong-cua-ai", "con-vat", "Bóng của ai?", "listen-choose", "2–5", { item: "rabbit" }, "Nami có một cái bóng đen. Con đoán xem bóng của ai, rồi chạm vào tranh đúng nhé.", "Bóng của ai?"),
];

/** Plan 30/11/2026, "Bé và gia đình": the new games. Content: content/family.ts. */
export const FAMILY_GAMES: readonly GameMeta[] = [
  n(80, "an-toan", "gia-dinh", "An toàn cho bé", "tap-select", "3–5", { item: "fire" }, "Có những thứ bé không được tự chạm. Con chỉ cho Nami nhé.", "Cái nào nguy hiểm?"),
  n(81, "loi-hay", "gia-dinh", "Lời hay ý đẹp", "listen-choose", "3–6", { item: "heart" }, "Con nghe chuyện, rồi cho Nami biết bạn nói có ngoan không nhé.", "Lời hay ý đẹp"),
  n(82, "be-mac-gi", "gia-dinh", "Bé mặc gì hôm nay?", "listen-choose", "2–5", { item: "tshirt" }, "Mình cùng mặc đồ cho bé nhé. Con nghe rồi chạm vào tranh đúng.", "Bé mặc gì?"),
  n(83, "be-don-do", "gia-dinh", "Bé dọn đồ", "sort", "3–5", { item: "toybox" }, "Mình cùng dọn phòng nhé. Con cất mỗi đồ vào đúng chỗ.", "Bé dọn đồ"),
  n(84, "an-gi-cho-khoe", "gia-dinh", "Ăn gì cho khỏe?", "tap-select", "3–5", { item: "broccoli" }, "Con chọn những món tốt cho sức khỏe của bé nhé.", "Món nào tốt cho bé?"),
  n(85, "nghe-nghiep", "gia-dinh", "Bố mẹ làm nghề gì?", "listen-choose", "3–6", { item: "doctor" }, "Con nghe Nami hỏi, rồi chạm vào người làm nghề đó nhé.", "Nghề gì đây?"),
];

/** Plan 30/11/2026, "Màu sắc và nghệ thuật": the new games. Content: content/colors-art.ts. */
export const ART_GAMES: readonly GameMeta[] = [
  n(90, "lat-the-mau", "mau-sac", "Lật thẻ màu", "flip-cards", "3–6", { item: "palette" }, "Con lật hai thẻ. Nếu cùng màu thì thẻ được giữ lại nhé.", "Lật thẻ màu"),
  n(91, "ghep-manh", "mau-sac", "Ghép mảnh tranh", "puzzle", "3–6", { item: "teddy" }, "Con kéo các mảnh vào đúng chỗ để ghép thành bức tranh nhé.", "Ghép mảnh tranh"),
  n(92, "noi-cham", "mau-sac", "Nối chấm thành hình", "dots", "4–6", { item: "star" }, "Con nối các chấm theo số, xem ra hình gì nhé.", "Nối chấm"),
];

const HIDDEN = new Set(["lat-the-ca-nha", "chu-dau-cua-tranh", "xep-bang-chu"]);
export const ALL_GAMES: readonly GameMeta[] = [...LANGUAGE_GAMES, ...GROUP_GAMES, ...MATH_GAMES, ...PACK_GAMES, ...WORLD_GAMES, ...FAMILY_GAMES, ...ART_GAMES]
  .map((g) => (HIDDEN.has(g.id) ? { ...g, hidden: true } : g));

/** Plan 30/11/2026: listening goes from words to syllables to sounds; letters from knowing them to writing them. */
const AREA_ORDER: Partial<Record<AreaId, readonly string[]>> = {
  "be-nghe-gioi": ["Nghe đồng dao", "Câu đố của Nami", "Ngược nhau", "Vỗ tay đếm tiếng", "Ghép tiếng thành từ", "Vần với nhau", "Âm đầu là gì?", "Cùng âm đầu"],
  "chu-cai": ["Nghe rồi chọn chữ", "Bóng bay chữ cái", "Chữ hoa, chữ thường", "Chữ nào đội mũ?", "Chữ nào khác nhóm?", "Tìm chữ trong tranh", "Chữ cái và tranh",
    "Lật thẻ chữ và tranh", "Thứ tự chữ cái", "Ghép nét thành chữ", "Tô chữ theo nét", "Điền chữ còn thiếu"],
  // Plan 30/11/2026, "Toán và tư duy": from the youngest games (2–3 tuổi) to adding up (5–6 tuổi).
  "so-hoc": ["Tìm bạn giống hệt", "Hình tròn, vuông, tam giác", "Đếm số", "Bóng bay số", "Nhiều hơn, ít hơn", "Bé gom nhóm", "Cái nào khác nhóm?",
    "Trên, dưới, trong", "Lật thẻ tìm cặp", "Xâu vòng hạt màu", "Gộp lại là mấy?"],
  // Plan 30/11/2026, "Thế giới quanh bé": listening and naming first, sorting and sequences last.
  "con-vat": ["Ai kêu thế nhỉ?", "Bé tìm đồ vật", "Bóng của ai?", "Mẹ ơi, con đâu?", "Trời hôm nay thế nào?", "Con vật ăn gì?", "Đôi bạn thân",
    "Con vật sống ở đâu?", "Cái gì để làm gì?", "Tìm đồ trong tranh", "Chuyện lớn lên"],
  // Plan 30/11/2026, "Bé và gia đình": people and feelings first, then habits and safety, sequences last.
  "gia-dinh": ["Ai đây nhỉ?", "Bạn đang thấy thế nào?", "Bé mặc gì hôm nay?", "Bố mẹ làm nghề gì?", "Lời hay ý đẹp", "Ăn gì cho khỏe?",
    "An toàn cho bé", "Bé dọn đồ", "Một ngày của bé", "Bé giữ vệ sinh", "Từ bé đến lớn"],
  // Plan 30/11/2026, "Màu sắc và nghệ thuật": colours first, then music and making pictures.
  "mau-sac": ["Chạm đúng màu", "Bóng bay màu", "Tìm đồ cùng màu", "Quả này màu gì?", "Lật thẻ màu", "Pha màu", "Nhạc cụ tên gì?",
    "Tô màu tự do", "Ghép mảnh tranh", "Nối chấm thành hình"],
};

export function gamesForArea(area: AreaId): readonly GameMeta[] {
  // Packs of one game sit side by side. The two new folders follow the plan's learning order (easy to hard).
  const list = ALL_GAMES.filter((game) => game.area === area && !game.hidden);
  const order = AREA_ORDER[area];
  const firstNo = (title: string) => Math.min(...list.filter((g) => g.title === title).map((g) => g.no));
  const rank = (title: string) => (order && order.includes(title) ? order.indexOf(title) : 100 + firstNo(title));
  return list.slice().sort((a, b) => rank(a.title) - rank(b.title) || a.no - b.no);
}

export function findGame(id: string | undefined): GameMeta | undefined {
  return ALL_GAMES.find((game) => game.id === id);
}

/** A game title said inside a longer sentence: a "?" mid-sentence made Vita's intonation odd ("Trò Ai kêu thế nhỉ? cần…"). */
export const spokenTitle = (title: string) => title.replace(/[?!]\s*$/, "");

/**
 * Nam 01/12/2026: the written explanation stays only where the words add something the picture and the voice do not
 * (a rule, a reason, a sum). Games that would only repeat the answer ("Đây là quả bóng") or a row already on screen
 * (Xâu vòng, sequences) keep the spoken praise alone.
 */
export const EXPLAINED_GAMES: ReadonlySet<string> = new Set([
  "dem-so", "hinh-hoc", "nhieu-it", "gop-so", "be-gom-nhom", "khac-nhom", "pha-mau",
  "ai-keu-the", "de-lam-gi", "con-vat-o-dau", "con-vat-an-gi", "nhac-cu",
  "an-toan", "loi-hay", "be-don-do", "an-gi-cho-khoe", "nghe-nghiep",
  // Nam 02/12/2026, after playing again: these want the answer shown too.
  "am-dau", "ghep-tieng", "ai-day-nhi", "tu-be-den-lon", "cam-xuc", "mot-ngay-cua-be", "be-rua-tay", "be-mac-gi",
]);
export const explains = (id: string) => EXPLAINED_GAMES.has(id);
