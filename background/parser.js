// v0.1.0 12dec26
// beta mode
"use strict";
// Chức năng: xử lí kế tiếp, giai đoạn từ có file sub thô (rawText) đến cấu trúc JS (parsedData) và CSS trung gian (globalCss, styleCss, lineCss).
import * as utils from './utils.js';
import { classify } from './tagProcess.js';
/** [Manual edit] Định nghĩa/chú thích object FALLBACK_DEFAULT_STYLE (parsedDataFormat.style) 
 * @typedef {object} parsedDataFormat.style Kiểu style nguyên bản 
 * @property {string} name Tên style (style.name, line.styleref.name, syl.style.name)
 * @property {string} fontName Tên font (\fn)
 * @property {number} fontSize Font size (\fs, px, với PlayRes 640x480)
 * @property {string} primaryColour Màu 1, main (\1c), giữ nguyên định dạng Aegisub
 * @property {string} secondaryColour Màu 2, pre-kara (\2c), giữ nguyên định dạng Aegisub
 * @property {string} outlineColour Màu 3, outline (\3c), giữ nguyên định dạng Aegisub
 * @property {string} backColour Màu 4, shadow (\4c), giữ nguyên định dạng Aegisub
 * @property {boolean} bold In đậm (\b, boolean)
 * @property {boolean} italic In nghiêng (\i, boolean)
 * @property {boolean} underline Gạch dưới (\u, boolean)
 * @property {boolean} strikeOut Gạch ngang (\s, boolean)
 * @property {number} scaleX ScaleX (\fscx, %)
 * @property {number} scaleY ScaleY (\fscy, %)
 * @property {number} spacing Khoảng cách ký tự (\fsp, px)
 * @property {number} angle Góc xoay (\frz, degree)
 * @property {number} borderStyle Kiểu border (1: viền thường, 3: box)
 * @property {number} outline Độ dày viền (\bord, px. Có \xbord và \ybord)
 * @property {number} shadow Độ đổ bóng (\shad, px. Có \xshad và \yshad)
 * @property {number} alignment Căn lề (\an, 1-9 kiểu numpad)
 * @property {number} marginL Lề trái (px)
 * @property {number} marginR Lề phải (px)
 * @property {number} marginV Lề dọc (px)
 * @property {number} encoding Encoding (\fe, nên bị bỏ qua)
 */
/** [Manual edit] Định nghĩa/chú thích object parsedData, sau xử lí 
 * @typedef {object} parsedDataFormat.global Tương ứng với các phần [Script Info], [V4+ Styles], [Events]. Bỏ qua phần [Aegisub Project Garbage].
 * @property {parsedDataFormat.info} info lưu dưới dạng obj do file sub có cấu trúc key: value
 * @property {Object<string, parsedDataFormat.style>} styles lưu các style của file sub 
 * (nếu style không chuẩn thì bỏ qua.
 * Key = style.name (last-wins nếu trùng tên); name rỗng dùng key '' (ASS cho phép style không tên).
 * chú ý: luôn có key "Default": seed bằng FALLBACK_DEFAULT_STYLE khi file không khai báo (xem
 * finalizeLayoutRes) — nên Object.keys(styles) KHÔNG phản ánh chính xác file có những style nào.
 * @property {Array<parsedDataFormat.event>} events lưu các events (dialogue) của file sub; mỗi phần tử chính là `orgline` được push ở nhánh `[Events]` trong `parser()`
 * @property {Object<string, {
 * 	lineSub: parsedDataFormat.lineSubCss, 
 * 	segmentSub: parsedDataFormat.segmentSubCss
 * }>} styleCss định dạng các style thành CSS; key trùng với styles (tra theo tên style, không theo chỉ số)
 * @property {parsedDataFormat.lineCss} lineCss lineCss mỗi phần tử cùng chỉ số với events.
 * chi tiết xem typedef parsedDataFormat.lineCss trong background/tagProcess.js.
 */
/** [arena.ai] Định nghĩa/chú thích một phần tử event trong `parsedData.events` (chính là `orgline` sau khi đọc dòng `Dialogue:` ở `[Events]`).
 * @typedef {object} parsedDataFormat.event
 * @property {string} layer Lớp hiển thị thô từ cột `Layer` (vd `'0'`).
 * @property {string} start Thời điểm bắt đầu dạng chuỗi ASS (`h:mm:ss.cs`) từ cột `Start`.
 * @property {number} startTime Thời điểm bắt đầu tính bằng ms (qua `convertTimeStringToMs`).
 * @property {string} end Thời điểm kết thúc dạng chuỗi ASS (`h:mm:ss.cs`) từ cột `End`.
 * @property {number} endTime Thời điểm kết thúc tính bằng ms (qua `convertTimeStringToMs`).
 * @property {string} style Tên style của dòng từ cột `Style` (nếu không tồn tại trong `parsedData.styles` đã được quy về `'Default'`).
 * @property {string} name Tên nhân vật từ cột `Name` (tương ứng trường `Actor` trên giao diện Aegisub).
 * @property {string} marginL Lề trái ghi đè dạng chuỗi thô từ cột `MarginL` (vd `'0'`, `'0000'`).
 * @property {string} marginR Lề phải ghi đè dạng chuỗi thô từ cột `MarginR`.
 * @property {string} marginV Lề dọc ghi đè dạng chuỗi thô từ cột `MarginV`.
 * @property {string} effect Chuỗi cột `Effect` trong ASS.
 * @property {string} text Nội dung phụ đề gốc từ cột `Text` (giữ nguyên các tag `{...}`).
 * @property {string} raw Chuỗi dòng `Dialogue:...` gốc (đã ghép nối nếu dòng bị ngắt xuống hàng).
 */
/** [Manual edit] Định nghĩa/chú thích object parsedData.info sau xử lí 
 * @typedef {object} parsedDataFormat.info
 * @property {string} Title Phần text để hiển thị trong tab Thông tin chung
 * @property {string} ScriptType chỉ hỗ trợ "v4.00+", nếu ko thì xử lí file sub sẽ không đảm bảo
 * @property {number} WrapStyle (0..3) Ở đây WrapStyle bị khóa bằng 2.
 * 
 * 0: Smart wrapping, top line is wider
 * 
 * 1: End-of-line word wrapping, only \N breaks
 * 
 * 2: No word wrapping, both \n and \N break
 * 
 * 3: Smart wrapping, bottom line is wider
 * @property {boolean} ScaledBorderAndShadow yes -> true, no -> false. Nếu true/yes thì outline/shadow sẽ scale theo PlayRes
 * @property {number} PlayResX Kích thước video cho xử lí vị trí phụ đề.
 * @property {number} PlayResY Kích thước video cho xử lí vị trí phụ đề.
 * @property {number} LayoutResX Kích thước video cho xử lí hiệu ứng liên quan đến scaleRes.
 * @property {number} LayoutResY Kích thước video cho xử lí hiệu ứng liên quan đến scaleRes.
 */
/** [Manual edit] Định nghĩa/chú thích lineSubCss 
 * @typedef {typeof utils.globalCss & ReturnType<typeof utils.alignmentToCss>} parsedDataFormat.lineSubCss
 * Ghép thuộc tính từ utils.globalCss và utils.alignmentToCss (2.2). to-do: clip (2.1)?
 * 
 * Đo bằng cqw/cqh để giảm khối lượng tính.
 */
/** [Manual edit] Định nghĩa/chú thích các thuộc tính trực tiếp trong segmentSubCss 
 * @typedef {object} parsedDataFormat.segmentSubCssIndependentProperties
 * (Từ "segment" ở đây là đơn vị CSS của renderer, KHÔNG liên quan tới tên cũ "segment → base"
 * 
 * của tokenizer — hai khái niệm khác nhau, không nhầm lẫn, không gộp.)
 * 
 * RUỘT CHỮ của một segment = một đoạn chữ bên trong lineSub, là đơn vị nhỏ nhất mà tag CỤC BỘ
 * 
 * tác động: 2.4 (layout cục bộ: \fs, \fsp, \fsc*, \b, \i, \fn, \r, \q, \-) và 2.3 (trang trí:
 * 
 * màu/alpha, \bord, \shad, \be, \blur, \fa*, \fr*, karaoke).
 *
 * styleParsedToCss dựng bộ GỐC của style; mỗi tag cục bộ chỉ tạo một segment mới ghi đè vài key
 * 
 * (bằng delta, xem lineCss[line index in sub file].base[index segment in line].delta).
 * 
 * Kèm bộ CSS variables giữ SỐ LIỆU THÔ để tag override và renderer đọc lại mà không phải parse ngược CSS.
 *
 * @property {string} display 'inline-block' — segment là transformable box và không auto-wrap.
 * @property {string} --base-style-name tên style gốc để \r rỗng reset.
 * @property {string} --style-name tên style hiệu dụng, để \r<name> đổi style.
 * @property {string} --font-name tên font thô từ style.fontName / \fn.
 * @property {string} font-family 'var(--font-name), sans-serif'.
 * @property {number} --font-size cỡ chữ thô theo PlayRes từ style.fontSize / \fs.
 * @property {number} --css-resize hệ số renderer quy đổi font VSFilter → CSS, ban đầu là 1.
 * @property {string} font-size cỡ chữ CSS theo cqh.
 * @property {string} line-height chiều cao dòng CSS theo cqh.
 * @property {string} --color1 màu chữ từ style.primaryColour / \1c.
 * @property {number} --alpha1 alpha chữ từ \1a.
 * @property {string} color 'var(--color1)'.
 * @property {string} --color2 màu chữ kara từ style.secondaryColour / \2c.
 * @property {number} --alpha2 alpha chữ kara từ \2a.
 * @property {string} --color3 màu viền từ style.outlineColour / \3c.
 * @property {number} --alpha3 alpha viền từ \3a.
 * @property {number} --border-style BorderStyle hiệu dụng.
 * @property {string} --color4 màu bóng chữ từ style.backColour / \4c.
 * @property {number} --alpha4 alpha bóng chữ từ \4a.
 * @property {string} background-color do outlineStyleToCss() route paint theo BorderStyle.
 * @property {string} -webkit-text-stroke-color do outlineStyleToCss() route paint theo BorderStyle.
 * @property {string} font-weight '400' | '700' | '<weight>' từ style.bold / \b.
 * @property {string} font-style 'italic' | 'normal' từ style.italic / \i.
 * @property {boolean} --underline trạng thái thô của \u.
 * @property {boolean} --strike-out trạng thái thô của \s.
 * @property {string} text-decoration 'underline' | 'line-through' | cả hai | 'none'.
 * @property {number} --spacing khoảng cách chữ thô theo PlayRes từ style.spacing / \fsp.
 * @property {string} letter-spacing khoảng cách chữ CSS theo cqw.
 * @property {number} --outline độ dày \bord thô.
 * @property {string} -webkit-text-stroke-width độ dày stroke CSS do outlineWidthToCss() tạo.
 * @property {string} padding độ nở box / geometry CSS do outlineWidthToCss() tạo.
 * @property {string} margin bù geometry CSS do outlineWidthToCss() tạo.
 * @property {number} --shadow-x offset shadow X thô.
 * @property {number} --shadow-y offset shadow Y thô.
 * @property {string} --blur blur CSS, style gốc là '0px'.
 * @property {string} filter drop-shadow(...) và/hoặc blur(...).
 * @property {string} --inline-fx tên hiệu ứng inline của \-; parser không diễn giải.
 * @property {number} --scale-x scale X thô (%) từ style.scaleX / \fscx.
 * @property {number} --scale-y scale Y thô (%) từ style.scaleY / \fscy.
 * @property {number} --angle-x góc X thô (deg) từ \frx.
 * @property {number} --angle-y góc Y thô (deg) từ \fry.
 * @property {number} --angle-z góc Z thô (deg) từ style.angle / \frz / \fr.
 * @property {string} [transform] chuỗi perspective → fry → frx → frz → scale do scaleAngleToCss() tạo;
 *   chỉ có khi khác identity. transform-origin được renderer tính sau layout cho từng segment.
 */
/** [Copilot] Định nghĩa/chú thích segmentSubCss 
 * @typedef {{ [K in keyof parsedDataFormat.segmentSubCssIndependentProperties]:
 *   parsedDataFormat.segmentSubCssIndependentProperties[K] }
 *   & ReturnType<typeof utils.outlineStyleToCss>
 *   & ReturnType<typeof utils.outlineWidthToCss>
 *   & ReturnType<typeof utils.scaleAngleToCss>
 *   & {
 *     'font-weight': ReturnType<typeof utils.boldToWeight>,
 *     'text-decoration': ReturnType<typeof utils.decorationToCss>,
 *     filter: ReturnType<typeof utils.shadBlurToCss>
 *   }
 * } parsedDataFormat.segmentSubCss
 * Gồm các thuộc tính độc lập và cụm thuộc tính (do các hàm utils xử lí) cho segment 
 * 
 * (tương đương tag 2.4, 2.3)
 */
/** [Manual edit] Mẫu style sau chuẩn hóa, với PlayRes 640x480
 * @readonly Chỉ đọc để so chuẩn với các style trong parsedData
 * @type {parsedDataFormat.style} */
const FALLBACK_DEFAULT_STYLE = {
	name: "Default",
	fontName: "Arial",
	fontSize: 20,
	primaryColour: "&H00FFFFFF",
	secondaryColour: "&H000000FF",
	outlineColour: "&H00000000",
	backColour: "&H00000000",
	bold: false,   
	italic: false, 
	underline: false,
	strikeOut: false,
	scaleX: 100,
	scaleY: 100,
	spacing: 0,  
	angle: 0,    
	borderStyle: 1,
	outline: 2,  
	shadow: 2,   
	alignment: 2,
	marginL: 20,
	marginR: 20, 
	marginV: 20, 
	encoding: 1,
};
/** [Manual edit] Tên style mặc định */
const DEFAULT_STYLE_NAME = FALLBACK_DEFAULT_STYLE.name;
Object.freeze(FALLBACK_DEFAULT_STYLE); // Khóa chỉ đọc
/** Danh sách các key chuẩn của style để so sánh */
const REQUIRED_STYLE_KEYS = Object.keys(FALLBACK_DEFAULT_STYLE);
/** LogPrefix của parser (utils.logger đã tự thêm "[PD-47.ass] " nên chỉ cần "parser:"). */
const parserLogPrefix = "parser:";

// Phần hàm bổ trợ cho processLineText(), và chính nó
/** [arena.ai] Token là marker đứng riêng {\h} / {\N} / {\n} (renderer quyết định ngữ nghĩa) không? */
function isStandaloneToken(tok) {
	return tok === '{\\h}' || tok === '{\\N}' || tok === '{\\n}';
}
/** [arena.ai] Tokenize + làm sạch nội dung dòng (tiền xử lí tag override).
 *
 * Mục tiêu: biến line.text thô (một chuỗi đan xen text thường và tag {...}) thành một mảng
 * token ĐÃ LÀM SẠCH — để bước sau (baseFromTokens) chỉ việc ghép tag + text thành base
 * mà không cần bận tâm các "lỗi đánh máy" hay gặp: tag rỗng, tag comment thuần, 2 tag liền
 * nhau, tag bắt đầu bằng comment lẫn '\', \{ \}, '{' không đóng, '}' thừa...
 *
 * CÁCH HOẠT ĐỘNG (phần lõi là 1 vòng quét regex + 2 biến trạng thái):
 * - Quét text bằng 1 regex duy nhất chia thành các nhánh:
 *     /\\\{|\\\}|\{|\}|\\h|\\n|\\N/g
 * - Giữ 2 biến trạng thái trong lúc quét:
 *     + endIndex: vị trí BẮT ĐẦU của đoạn text chưa xử lí (phần text thường chưa đẩy).
 *     + tagStartIndex: vị trí '{' của tag đang mở; -1 khi KHÔNG nằm trong tag nào.
 * - Với mỗi match, hành vi rẽ nhánh theo ký tự khớp được:
 *
 *   1) \{  hoặc  \}   (dấu ngoặc được escape):
 *        Bỏ qua (continue) — nó nằm lại trong phần text thường, KHÔNG tạo token riêng.
 *        Renderer sẽ unescape \{ \} ở tầng cuối (khi không còn cần phân biệt text/tag).
 *
 *   2) \h / \N / \n   (marker đứng riêng, ngoài tag):
 *        Nếu ĐANG NGOÀI tag (tagStartIndex === -1): đẩy đoạn text trước nó, rồi đẩy marker
 *        được BỌC thành {\h} / {\N} / {\n} như 1 token riêng (để renderer quyết định ngữ nghĩa
 *        dấu cách / xuống dòng theo WrapStyle / \q), cuối cùng cập nhật endIndex vượt qua nó.
 *        Nếu ĐANG TRONG tag: bỏ qua (marker nằm nguyên trong tag token, không bọc riêng).
 *
 *   3) {   (mở tag):
 *        Nếu ĐANG NGOÀI tag: đẩy đoạn text trước nó, đặt tagStartIndex = match.index,
 *        endIndex = match.index (giữ nguyên '{' — nếu tag không đóng thì '{' thành text,
 *        tránh nhân đôi). Nếu ĐANG TRONG tag: bỏ qua ('{' lồng nhau chỉ là text của tag).
 *
 *   4) }   (đóng tag):
 *        Nếu ĐANG TRONG tag (tagStartIndex > -1): đẩy token là đoạn
 *        text.slice(tagStartIndex, regex.lastIndex) (từ '{' đến VỊ TRÍ SAU '}'), cập nhật
 *        endIndex, reset tagStartIndex = -1 (hết tag). '}' THỪA (không có '{' trước): bỏ qua.
 *
 * - SAU KHI quét hết, nếu còn text sót lại (endIndex < text.length):
 *     + Nếu token cuối của result KHÔNG kết thúc bằng '}' (tức là text thường / còn '{' không
 *       đóng) → NỐI đoạn còn lại vào token đó (gộp text liền mạch — xử lí ca '{' không đóng).
 *     + Ngược lại (token cuối là 1 tag/marker đóng bằng '}') → đẩy đoạn còn lại thành token mới.
 *
 * - TOKEN ĐẦU RA có 2 loại, phân biệt bằng việc có bao ngoặc {} hay không:
 *     + TEXT token: không có ngoặc — text thường (kể cả '{' không đóng, \{ \}).
 *     + TAG token: có ngoặc {...}, chứa 1+ tag đơn bắt đầu bằng '\' (đã strip phần trước '\' đầu).
 *
 * @param {string} text line.text dạng raw (chưa stringify).
 * @returns {Array<string>} tokens: text (không bao ngoặc) và tag (có bao ngoặc {}).
 *   - \h / \N / \n đứng NGOÀI tag → wrap thành {\h} / {\N} / {\n} riêng biệt, GIỮ NGUYÊN để
 *     renderer quyết định ngữ nghĩa (dấu cách / xuống dòng, theo WrapStyle / \q).
 *   - Tag {..}: bỏ tag rỗng/comment (không có '\'), strip phần trước '\' đầu tiên, hợp nhất 2 tag
 *     liền nhau (}{) — TRỪ marker {\h}/{\N}/{\n}.
 * 	 - Nếu 1 trong 2, hoặc cả 2 tag chứa karaoke (\k/\K/\kf/\ko) thì vẫn hợp nhất bình thường.
 *   - \{ \} giữ nguyên văn, unescape ở tầng cuối (renderer).
 */
function tokenizeLineText(text) {
	const result = [];
	const regex = /\\\{|\\\}|\{|\}|\\h|\\n|\\N/g;
	let endIndex = 0;
	let tagStartIndex = -1;
	let match;

	/** Đẩy 1 token vào result, áp quy tắc làm sạch / hợp nhất RIÊNG cho tag.
	 *
	 * Các nhánh (kiểm tra theo thứ tự):
	 * 1. tok rỗng ('') → bỏ qua.
	 * 2. Không phải tag (không vừa bắt đầu '{' vừa kết thúc '}') → đẩy NGUYÊN text token.
	 * 3. Là tag nhưng không có '\' ở vị trí >= 1 (VD {abc} — tag comment thuần) → bỏ qua.
	 * 4. Là tag có '\' → strip hết phần trước '\' ĐẦU TIÊN (bỏ '{' và phần comment dẫn đầu),
	 *    rồi bọc lại trong { } thành cleaned (VD {abc\b1} → {\b1}).
	 * 5. cleaned là marker đứng riêng {\h}/{\N}/{\n} → đẩy NGAY, không bao giờ merge.
	 * 6. Ngược lại, nếu token trước trong result cũng là tag (không phải marker) → HỢP NHẤT
	 *    2 tag: bỏ '}' của token trước và '{' của cleaned, ghép thành 1 tag liền
	 *    (VD {\b1} + {\i1} → {\b1\i1}). Quy tắc này vẫn áp dụng khi một hoặc cả hai tag
	 *    chứa karaoke (\k/\K/\kf/\ko).
	 * 7. Còn lại → đẩy cleaned như 1 tag mới.
	 *
	 * Lưu ý: chỉ TAG mới được sửa/merge; TEXT luôn đẩy nguyên (như nhánh 2).
	 *
	 * @param {string} tok Chuỗi con cắt từ text: có thể là text thường hoặc 1 tag {...}.
	 * @returns {void}
	 */
	const pushToken = (tok) => {
		// tok text trống thì bỏ qua
		if (tok === '') return;
		// Text → đẩy nguyên (merge chỉ áp cho tag).
		if (!(tok.startsWith('{') && tok.endsWith('}'))) {
			result.push(tok);
			return;
		}
		// Tag: bỏ comment thuần + strip phần trước dấu '\' đầu tiên.
		const firstSlash = tok.indexOf('\\', 1);
		if (firstSlash === -1) return; // không có '\' → comment thuần, bỏ
		const cleaned = '{' + tok.slice(firstSlash);
		// Marker {\h}/{\N}/{\n} luôn đứng riêng, không merge.
		if (isStandaloneToken(cleaned)) {
			result.push(cleaned);
			return;
		}
		const prev = result[result.length - 1];
		// Nếu token trước là tag (không phải marker) → merge 2 tag liền nhau
		if (prev !== undefined && prev.startsWith('{') && prev.endsWith('}')
			&& !isStandaloneToken(prev)) {
			result[result.length - 1] = prev.slice(0, -1) + cleaned.slice(1);
		} else { // Nếu ko thì push cleaned như 1 tag mới
			result.push(cleaned);
		}
	};

	while ((match = regex.exec(text)) !== null) {
		const char = match[0];
		if (char === '\\{' || char === '\\}') continue; // literal brace, unescape sau
		if (char === '\\h' || char === '\\N' || char === '\\n') {
			if (tagStartIndex === -1) { // chỉ wrap khi đứng ngoài tag
				pushToken(text.slice(endIndex, match.index));
				pushToken(`{${char}}`);
				endIndex = regex.lastIndex;
			}
			continue;
		}
		if (char === '{') {
			if (tagStartIndex === -1) {
				pushToken(text.slice(endIndex, match.index));
				tagStartIndex = match.index;
				endIndex = match.index; // { không đóng → giữ nguyên văn, không nhân đôi
			}
			continue;
		}
		if (char === '}') {
			if (tagStartIndex > -1) {
				pushToken(text.slice(tagStartIndex, regex.lastIndex));
				endIndex = regex.lastIndex;
				tagStartIndex = -1;
			}
			// } thừa (không có { trước) → bỏ qua
		}
	}
	if (endIndex < text.length) {
		const lastText = text.slice(endIndex);
		const last = result[result.length - 1];
		if (last !== undefined && !last.endsWith('}')) {
			result[result.length - 1] = last + lastText;
		} else {
			pushToken(lastText);
		}
	}
	return result;
}
/** [arena.ai] Tách nội dung 1 tag token (không bao ngoặc) thành các tag đơn theo '\' ở mức ngoặc ngoài cùng.
 * Theo dõi độ sâu ngoặc '()' nên tag trong \t(...)/\clip(...) không bị tách oan.
 * @param {string} content Nội dung trong {...} (vd: "\\bord2\\t(\\fs30)\\c&HFF&").
 * @returns {Array<string>} Các tag đơn, mỗi phần tử bắt đầu bằng '\', raw nguyên văn; content không chứa '\' → [].
 */
function splitOverrideTags(content) {
	const tags = [];
	/**
	 * Đẩy 1 tag đã cắt vào tags. BỎ tag rác: tag chỉ có mỗi '\' (length 1 — không có ký tự lệnh
	 * theo sau). Xảy ra khi content chứa 2 dấu '\' LIỀN NHAU kiểu "\b1\\i1" (file lỗi / double-escape):
	 * '\' thứ 2 tự nó thành 1 tag "rỗng" → bỏ, không cho lọt vào tags.
	 * Tag '\' + ký tự bất kỳ (\b, \1c, \fs30, \bord2...) đều là tag thật → KHÔNG lọc thêm.
	 * @param {string} tagChunk Đoạn tag từ '\' mở đầu (tối thiểu là '\').
	 * @returns {void}
	 */
	function pushTag(tagChunk) {
		if (tagChunk.length > 1) tags.push(tagChunk);
	}
	let depth = 0;
	let start = -1; // vị trí '\' mở đầu tag đang dở (ngoài ngoặc)
	for (let i = 0; i < content.length; i++) {
		const ch = content[i];
		if (ch === '(') { depth++; }
		else if (ch === ')') { if (depth > 0) depth--; }
		else if (ch === '\\' && depth === 0) {
			if (start !== -1) pushTag(content.slice(start, i));
			start = i;
		}
	}
	if (start !== -1) pushTag(content.slice(start));
	return tags;
}
/** [arena.ai] Đổi tokens (đầu ra của tokenizeLineText) thành danh sách base.
 * @param {Array<string>} tokens Tokens từ tokenizeLineText (text không bao ngoặc / tag có bao ngoặc {}).
 * @returns {{tags:string[], text:string}[]} Danh sách mục base theo thứ tự trong dòng.
 */
function baseFromTokens(tokens) {
	const base = [];
	if (!Array.isArray(tokens)) return base;
	/** Các tag đơn đang chờ text token kế tiếp. @type {string[]} */
	let pendingTags = [];
	for (const tok of tokens) {
		if (tok.startsWith('{') && tok.endsWith('}')) {
			// Marker {\h}/{\N}/{\n} → mục base RIÊNG tại đúng vị trí (text rỗng); pending giữ nguyên.
			if (isStandaloneToken(tok)) {
				base.push({ tags: [tok.slice(1, -1)], text: '' });
				continue;
			}
			// Tag token thường → tách thành các tag đơn, gộp vào pending (các tag token liền nhau chung 1 mục base).
			pendingTags.push(...splitOverrideTags(tok.slice(1, -1)));
			continue;
		}
		// Text token → đóng 1 mục base với mọi tag đang chờ.
		base.push({ tags: pendingTags, text: tok });
		pendingTags = [];
	}
	// Tag token THƯỜNG cuối dòng không có text theo sau → bỏ qua
	// Marker không rơi vào đây vì đã flush thành mục base riêng ngay khi gặp (chỗ "if (isStandaloneToken(tok))")
	return base;
}

/** [arena.ai] Xử lí text của 1 dòng Dialogue theo doStripTags → entry cho lineCss[i]
 * 
 * - Chú ý: Strip (truthy — như Aegisub strip tags): đi qua CHUNG tokenizeLineText (không regex raw)
 *   để edge case đồng nhất 2 chế độ:
 *   + tag {...} bị xóa hết (kể cả tag comment thuần {abc} — tokenizer đã bỏ);
 *   + marker \h/\N/\n đứng NGOÀI tag GIỮ NGUYÊN VĂN trong text (Aegisub strip chỉ xóa {...});
 *   + '{' không đóng giữ nguyên văn như text; \{ \} giữ nguyên văn (renderer unescape tầng cuối);
 *   + kết quả gộp thành 1 mục base duy nhất { tags: [], text }; text rỗng/toàn tag → base = [].
 *
 * @param {boolean} doStripTags truthy = như Aegisub strip tags, falsy = ko strip, xử lí tất cả.
 * @param {string} text line.text dạng raw.
 * @returns {Array<{
 *   tags: string[],
 *   text: string,
 * }>} Đầu vào cho classify
 */
function processLineText(doStripTags, text) {
	const tokens = tokenizeLineText(text ?? '');
	if (!doStripTags) return baseFromTokens(tokens); // falsy → xử lí tất cả
	// truthy → strip: nối text token + marker nguyên văn, bỏ mọi tag token.
	let stripped = '';
	for (const tok of tokens) {
		if (isStandaloneToken(tok)) { stripped += tok.slice(1, -1); continue; } // {\N} → '\N' nguyên văn
		if (tok.startsWith('{') && tok.endsWith('}')) continue; // tag token → xóa
		stripped += tok; // text token (kể cả '{' không đóng, '\{' và '\}')
	}
	return stripped === '' ? [] : [{ tags: [], text: stripped }];
}
/** [Manual edit] Hàm lấy styleRef của 1 dòng Dialogue, dùng cho tagProcess.
 * @param {parsedDataFormat.event} orgline Dòng Dialogue đã parse (chính là phần tử trong `parsedData.events`, có trường `style` = tên style).
 * @param {parsedDataFormat.global} parsedData (styles đã điền từ [V4+ Styles]).
 * @returns {{
 * 	lineSub: parsedDataFormat.lineSubCss, 
 * 	segmentSub: parsedDataFormat.segmentSubCss
 * }} trả về tham chiếu của đầu ra styleToCss đang lưu trong parsedData.styleCss
 */
function styleForLine(orgline, parsedData) {
	return parsedData.styleCss[orgline.style] ?? parsedData.styleCss[DEFAULT_STYLE_NAME];
}

// Phần hàm bổ trợ cho parser(), và chính nó
/** [arena.ai] Chuyển tên trường từ định dạng ASS sang camelCase để sử dụng làm key JavaScript.
 * Ví dụ: "Fontname" -> "fontName", "PrimaryColour" -> "primaryColour".
 *
 * @param {string} str Chuỗi cần chuyển đổi.
 * @param {number[]} [indices=[0]] Các vị trí ký tự cần đổi hoa/thường ngược lại.
 * @returns {string} Chuỗi đã chuyển đổi sang dạng camelCase hoặc chuỗi rỗng nếu đầu vào rỗng.
 */
const toCamelCase = (str, indices = [0]) => {
    if (!str) return ''; // Vào trống thì ra trống.
    return Array.from(str, (char, index) => indices.includes(index) ? (char === char.toUpperCase() ? char.toLowerCase() : char.toUpperCase()) : char).join('');    
};
/** [arena.ai] Chuyển thời gian ASS (h:mm:ss.cs) sang mili giây (ms — đơn vị dùng cho CSS timing).
 * 
 * Tính toán theo số nguyên thay vì số thực để tránh lỗi làm tròn.
 * 
 * '.' được thay thành ':' để split 1 lần; pad TRÁI lên đủ 4 phần tử trước khi destructure.
 * 
 * Cấp số tính TỪ PHẢI SANG (cs, giây, phút, giờ), có thể sai nếu đầu vào ko chuẩn. (vd: t = 120, coi như 120ms)
 * @param {string} t Chuỗi thời gian đầu vào. VD chuẩn: "0:00:05.00". Chú ý: nếu cs = "13a" (130+a ms) thì coi như 130ms (slice(0,2) → 13 → 130ms)
 * @returns {number} Thời gian (ms), hoặc 0 nếu chuỗi không hợp lệ (rác → NaN → || 0; không thể throw).
 */
const convertTimeStringToMs = t => {
    const p = String(t).replace('.', ':').split(':').slice(-4);
    const [h = 0, m = 0, s = 0, cs = 0] = Array(4 - p.length).fill(0).concat(p);
    return h * 36e5 + m * 6e4 + s * 1e3 + String(cs).padEnd(2, '0').slice(0, 2) * 10 || 0;
};
/** [Manual edit] Kiểm tra và chuẩn hóa một style từ ASS trước khi dùng trong renderer.
 * Nếu style thiếu thông tin bắt buộc hoặc giá trị không hợp lệ, hàm sẽ trả về false để loại bỏ style đó.
 * - Cho phép style.name rỗng (Aegisub vẫn coi là hợp lệ #a1).
 * @param {parsedDataFormat.style} style Style cần kiểm tra và chuẩn hóa.
 * @returns {boolean} true nếu style hợp lệ, false nếu style bị bỏ qua.
 */
function validateAndNormalizeStyle(style) {
	// name được phép rỗng, các key khác không được null/undefined/''/toàn space
	if (REQUIRED_STYLE_KEYS.some(key => {
		if (key === 'name') return style[key] == null; // chỉ loại khi null/undefined, cho phép ''
		return style[key] == null || (typeof style[key] === 'string' && style[key].trim() === '');
	})) return false;

	// Vòng xét các style có key có dữ liệu
	for (const key of REQUIRED_STYLE_KEYS) {
		// dùng defaultValue cho giá trị số
		const defaultValue = FALLBACK_DEFAULT_STYLE[key]; 
		const defaultType = typeof defaultValue;
		switch (defaultType) {
			case 'boolean':
				style[key] = style[key] !== '0'; // '0' → false, còn lại true
				break;
			case 'number': {
				const value = Number.parseFloat(style[key]);
				if (!Number.isFinite(value)) {
					utils.warn(`${parserLogPrefix} Style ${style.name} có key ${key} số "${style[key]}" ko hợp lệ, fallback về ${defaultValue}.`);
					style[key] = defaultValue; // số không parse được → dùng defaultValue
					break;
				}
				style[key] = value;
				break;
			}
			default:
				// string đã hợp lệ (trừ name có thể rỗng), giữ nguyên
				break;
		}
	}
	return true;
}
/** [Manual edit] Hàm chuyển đổi style đã chuẩn hóa thành object CSS (lineSub, segmentSub, data)
 * 
 * Cấu trúc: node lineSub là parent cho các node segmentSub.
 * 
 * Khung hiển thị: parser chỉ dựa trên PlayRes-LayoutRes. Renderer chỉ xử lí scale và collision,
 * 
 * tất cả dữ liệu khác phải xử lí trước trong tagProcess/parser.
 * @param {parsedDataFormat.style} style Style đã chuẩn hóa.
 * @param {parsedDataFormat.info} [info] Info đã (hoặc chưa) chuẩn hóa — chỉ đọc WrapStyle cho globalCss.
 * @returns {{
 * 	lineSub: parsedDataFormat.lineSubCss, 
 * 	segmentSub: parsedDataFormat.segmentSubCss
 * }} lineSub (vỏ dòng), segmentSub (ruột chữ)
 */
function styleToCss (style, info = {}) {
	// Chú ý vấn đề trùng tên với biến dùng trong page.
	/** @type {parsedDataFormat.lineSubCss} */
	const lineSub = {
		...utils.globalCss,
		...utils.alignmentToCss(style, info.PlayResX, info.PlayResY),
	}
	// const data = {
	// };
	// renderer đặt scale bằng CSS.registerProperty({ name: '--play-res-scale', syntax: '<number>', initialValue: '1', inherits: true });
// to-do: scale gì cơ?
	/** @type {parsedDataFormat.segmentSubCss} */
	const segmentSub = {
		/** Chủ đích không xây dựng tính năng tự động xuống dòng bằng thuộc tính "display: inline" */
		'display': 'inline-block',
		/** Lưu style mặc định để \r rỗng đưa --style-name về. */
		'--base-style-name': style.name, 
		/** Lưu style hiện tại để \r không rỗng ghi dữ liệu vào. */
		'--style-name': style.name, 
		/** Biến ghi tên font (\fn) */
		'--font-name': style.fontName,
		'font-family': `var(--font-name), sans-serif`,
		/** Biến ghi cỡ font (\fs) */
		'--font-size': style.fontSize,
		/** Biến cho renderer ghi hệ số thu phóng chuyển đổi font VSFilter -> CSS. */
		'--css-resize': 1,
		'font-size': `calc(var(--font-size) / ${info.PlayResY} * 100cqh * var(--css-resize))`,
		'line-height': `calc(var(--font-size) / ${info.PlayResY} * 100cqh)`,
		/** Biến ghi màu chính (\1c) */
		...utils.aegisubToCss(1,style.primaryColour),
		'color': `rgb(var(--color1, 0 0 0) / var(--alpha1, 1))`,
		/** Biến ghi màu thứ cấp (\2c) */
		...utils.aegisubToCss(2,style.secondaryColour),
		/** Biến ghi màu viền (\3c) */
		...utils.aegisubToCss(3,style.outlineColour),
		'--border-style': style.borderStyle,
		/** Biến ghi màu bóng (\4c) */
		...utils.aegisubToCss(4,style.backColour),
		// Ở lần đầu, các hàm utils ở đây lấy dữ liệu từ style. 
		// Khi override, lấy dữ liệu từ các biến tên kiểu CSS (vd ở đây: --border-style, --color3, --color4) thay cho các biến của style.
		// Hàm ghi màu viền (\3c), khi override tag (\3c,\3a thì gọi hàm này.)
		...utils.outlineStyleToCss(style.borderStyle),
		/** Hàm ghi độ dày chữ (\b) */
		'font-weight': utils.boldToWeight(style.bold),
		/** Biến ghi độ nghiêng chữ (\i) */
		'font-style': style.italic ? 'italic' : 'normal',
		/** Biến ghi gạch chân (phải giữ boolean) */
		'--underline': style.underline,
		/** Biến ghi gạch ngang (phải giữ boolean) */
		'--strike-out': style.strikeOut,
		/** Hàm ghi gạch chân/gạch ngang (\u, \s) */
		'text-decoration': utils.decorationToCss(style.underline, style.strikeOut),
		/** Biến ghi giãn cách chữ (\fsp), phải nhận số thuần, ko có đơn vị */
		'--spacing': style.spacing,
		'letter-spacing': `calc(var(--spacing) / ${info.PlayResX} * 100cqw)`,
		/** Biến ghi độ dày viền, \bord */
		'--outline': style.outline,
		/** Hàm ghi độ dày viền (\bord. CSS ko hỗ trợ \xbord, \ybord), nhận số thuần, ko có đơn vị */
		...utils.outlineWidthToCss(style.outline, info.PlayResY, info.LayoutResY, info.ScaledBorderAndShadow),
		/** Biến ghi vị trí bóng */
		'--shadow-x': style.shadow,
		'--shadow-y': style.shadow,
		/** style ban đầu không có giá trị blur, chỉ có khi dùng \blur. */
		'--blur': 0, 
		/** Khi override, gọi --shadow-x, --shadow-y, --blur, --color4.
		 * 
		 * Nếu transform thì đưa nguyên cụm var() vào string (chấp nhận loại bỏ khả năng filter: none)
		 */
		filter: utils.shadBlurToCss(
			style.shadow,
			style.shadow,
			info.PlayResX,
			info.PlayResY,
			info.LayoutResX,
			info.LayoutResY,
			info.ScaledBorderAndShadow,
		),
		'--inline-fx': '',
		'--scale-x': style.scaleX,
		'--scale-y': style.scaleY,
		'--angle-x': 0,
		'--angle-y': 0,
		'--angle-z': style.angle,
		'--skew-x': 0,
		'--skew-y': 0,
		/**
		 * transform-origin KHÔNG thể chốt tại parser: nhiều segmentSub cùng line phải quay/scale
		 * quanh một pivot ASS chung, trong khi parser chưa biết offset layout thật của từng segment.
		 * Renderer phải append lineSub + segmentSub, đợi browser layout, rồi tính cho MỖI segment:
		 *   originPx = commonPivotInSubRootPx - untransformedSegmentTopLeftInSubRootPx;
		 *   originXCqw = originPx.x / subRoot.clientWidth * 100;
		 *   originYCqh = originPx.y / subRoot.clientHeight * 100;
		 * commonPivot là \org đã đổi PlayRes → subRoot px; nếu không có \org thì là alignment
		 * anchor của lineSub. Ghi kết quả: segment.style.transformOrigin = '<x>cqw <y>cqh'.
		 * Không dùng transform-origin: inherit / var(--origin): chúng không trừ offset từng segment.
		 * Tính lại sau resize/font load/split segment; \move + \org cần origin thay đổi theo line.
		 */
		/** Khi override, gọi -scale-x, -scale-y, '--angle-x', '--angle-y', '--angle-z' */
		...utils.scaleAngleToCss(style.scaleX,style.scaleY,0,0,style.angle,info.LayoutResY),
	};
	// wrap-style tắt.
	/** Quy định phân vùng dữ liệu cho lineSub, segmentSub, data. (style[*] -> lineSub?/segmentSub?/data?.[*])
	 * style.name -> data.name; (ghi tắt là .name -> data; do chỉ có từ object style nên ghi .name, và ko đổi tên nên chỉ ghi data mà ko ghi đủ data.name)
	//  * .fontName -> segmentSub[font-family] (fallback sans-serif)
	//  * // Chú ý: fontSize có liên quan tới line-height.
	//  * .fontSize -> segmentSub[font-size]; -> segmentSub[line-height];
	//  * // Chú ý: 4 màu lưu dưới dạng var trong segmentSub để renderer chạy lai CSS-native animation + can thiệp timeline bằng JS.
	//  * .primaryColour -> segmentSub[--color1]; -> segmentSub[color]
	//  * .secondaryColour -> segmentSub[--color2];
	//  * // giữ nguyên segmentSub[-webkit-text-stroke-color] bất kể có isBox hay ko. isBox chỉ cần sửa
	//  * .outlineColour -> segmentSub[--color3]; -> segmentSub[background-color]; -> segmentSub[-webkit-text-stroke-color];
	//  * .backColour -> segmentSub[--color4];
	//  * .bold -> segmentSub[font-weight] = utils.boldToWeight(style.bold);
	//  * // Chú ý: utils.boldToWeight trong tagProcess ko dùng để xử lí trực tiếp tag \b (do \b chỉ nhận khi có giá trị số.)
	//  * .italic -> segmentSub[font-style] = style.italic ? 'italic' : 'normal';
	//  * .underline, .strikeOut -> segmentSub[text-decoration] = decoration (ở trên);
	// .scaleX-Y, .angle -> segmentSub: ...utils.scaleAngleToCss(style.scaleX,style.scaleY,0,0,style.angle,info.PlayResY),
	// -> segmentSub[--scale-x/y], segmentSub[--angle-x/y/z];
	//  * .spacing -> segmentSub[letter-spacing]; -> segmentSub[--spacing];
	//  * .borderStyle -> segmentSub[--border-style] (thay thế isBox);
	//  * // Chú ý: paint-order luôn là 'stroke fill markers'. (đã ghi ở globalCss)
	//  * .outline -> segmentSub: ...utils.outlineToCss(style.outline, info.PlayResY);
	//  * .shadow -> segmentSub[--shadow-x/y]; (để đưa vào filter: drop-shadow().)
	//  * .marginL/R/V, .alignment -> lineSub: ...utils.alignmentToCss(style, info.PlayResX, info.PlayResY);
	 */
	return { lineSub, segmentSub };
	
}
// Mẫu text của các line [Events] trong file sub
// [Events]
// Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
// Dialogue: 0,0:00:00.00,0:00:05.00,Default,,0000,0000,0000,,
// (Chỉnh sửa để dễ đọc hơn):
// Format:      Layer,  Start,      End,        Style,    Name,   MarginL,  MarginR,  MarginV,  Effect, Text
// Dialogue:    0,      0:00:00.00, 0:00:05.00, Default,      ,   0000,     0000,     0000,          ,
// định dạng:	index,  h:mm:ss.cs, h:mm:ss.cs, string,   string, px,       px,       px,       string  string
// !: Margin có thể là 0000 (undefined chuyển thành) hoặc 0 (defined). Xử lí cả 2 như giá trị 0
// !: Name trong Aegisub chính là line.actor. Nếu trong line.actor có dấu "," thì sẽ bị lưu thành ";".

// to-do: sửa parser theo hướng chia rawText theo section trước khi chia theo line
/** [Manual edit] Hàm đọc text của file Aegisub.
 * @param {boolean} doStripTags Chế độ xử lí tag cho processLineText() (chốt 02sep26, bản 2 — boolean):
 *   truthy (true, 1, 'x'...) → STRIP: xóa hết tag trong text (như Aegisub strip tags, marker \N/\h/\n giữ nguyên văn);
 *   falsy (false, 0, undefined, null, NaN, ''...) → xử lí tất cả tag như bình thường (mặc định an toàn).
 * @param {string} rawText Nội dung file ASS đầu vào dưới dạng text.
 * @returns {parsedDataFormat.global} Object chứa dữ liệu parser đã chuẩn hóa và CSS tương ứng.
 */
export function parser(doStripTags = false, rawText) {

	/** Dữ liệu tệp phụ đề.
	 * 
	 * Info lưu dưới dạng obj do file sub có cấu trúc key: value
	 * 
	 * Styles lưu dưới dạng object key = tên style (tra theo tên; file khai báo trùng tên thì
	 * bản sau thắng). Events lưu dưới dạng array do có thứ tự thời gian, và trong Lua Automation
	 * của Aegisub cũng xử lí tương tự.
	 * @type {parsedDataFormat.global} */
	const parsedData = { info: {}, styles: {}, events: [], styleCss: {}, lineCss: [] };

	// Nếu ko có rawText, trả về Data trống và gửi log lỗi text trống.
	if (!rawText) {
		utils.warn(`${parserLogPrefix} Đã có ai làm gì đâu? Đã làm gì đâu? (cố tình nạp rawText trống?)`);
		return parsedData; 
	};

	// Chú ý: parser ko biết trước việc text có các phần chia section hay ko. Sẽ gặp lỗi nếu ko có chia section.
	// Yêu cầu fetcher lọc bớt các file rác (không có [Script Info] hoặc [Events]) trước khi nạp vào parser.

	/** Mảng các dòng text của file ASS sau khi tách theo dòng mới.
	 * 
	 * Đặt tên là subtitles để tương ứng với array subtitles trong Lua Automation của Aegisub.
	 * @type {string[]}
	 */
	const subtitles = rawText.split(/\r?\n/);

	// fallback nếu file sub ko có info
	parsedData.info.WrapStyle = 0;					// mặc định: smart wrapping, top line is wider
	// Chú ý: wrapStyle đang được khóa trong globalCss, bằng 2
	parsedData.info.PlayResX = 640;					// fallback PlayResX
	parsedData.info.PlayResY = 480;					// fallback PlayResY
	parsedData.info.ScaledBorderAndShadow = false; // mặc định: outline/shadow không scale theo video
	/** Phần hiện tại đang được xử lý trong file ASS, ví dụ [Script Info], [V4+ Styles] hoặc [Events].
	 * @type {string}
	 */
	let currentSection = '';

	/** Chỉ dùng LayoutRes của file khi CẢ HAI trục được khai báo hợp lệ. */
	let hasExplicitLayoutResX = false;
	let hasExplicitLayoutResY = false;
	/** Đã gặp heading [V4+ Styles] chưa. Dùng để phát hiện file có [Events] đứng trước. */
	let stylesSectionSeen = false;
	/** Đang ở trong một section [Events] đứng TRƯỚC [V4+ Styles] → bỏ toàn bộ nội dung section đó. */
	let skipEventsSection = false;
	/** Đã cảnh báo section [Events] thiếu dòng Format: chưa (tránh spam mỗi dòng Dialogue). */
	let missingEventFormatWarned = false;
	/** Tham chiếu dòng Dialogue mới nhất (biến cục bộ, không gắn lên parsedData) để ghép dòng bị ngắt (#a2).
	 * @type {parsedDataFormat.event|null}
	 */
	let lastRawDialogue = null;

	/** Danh sách tên trường của section styles theo đúng thứ tự trong dòng Format.
	 * @type {string[]}
	 */
	let styleFormat = [];
	/** Danh sách tên trường của section events theo đúng thứ tự trong dòng Format.
	 * @type {string[]}
	 */
	let eventFormat = [];
	// Array vì các key và value theo trật tự trong mỗi dòng, và dòng Format (của cả 2 phần) có trật tự cố định

	/** Dòng text sau khi tách ban đầu, đầu vào xử lí thô.
	 * @type {string}
	 */
	let line;

	/** [arena.ai] Chốt LayoutRes sau khi đã đọc hết [Script Info], trước khi styleToCss() dùng nó. */
	const finalizeLayoutRes = () => {
		if (!hasExplicitLayoutResX || !hasExplicitLayoutResY) {
			parsedData.info.LayoutResX = parsedData.info.PlayResX;
			parsedData.info.LayoutResY = parsedData.info.PlayResY;
		}
		// Seed sẵn style "Default" bằng FALLBACK trước khi đọc [V4+ Styles] (và cả khi file
		// không có section đó). File có Default thì dòng `Style: Default,...` ghi đè tự nhiên
		// theo last-wins; file không có thì đã sẵn Default để mọi dòng có chỗ dựa.
		// `??=` giữ nguyên bản của file khi finalizeLayoutRes() chạy lần hai ở cuối parser().
		parsedData.styles[DEFAULT_STYLE_NAME] ??= { ...FALLBACK_DEFAULT_STYLE };
		parsedData.styleCss[DEFAULT_STYLE_NAME] ??=
			styleToCss(parsedData.styles[DEFAULT_STYLE_NAME], parsedData.info);
	};
	for (line of subtitles) { // Xét các dòng dữ liệu trong file. line = subtitles[i] (hoặc subs[i]. Subscribe?)
		line = line.trimStart(); // Xóa khoảng trắng ở đầu dòng dữ liệu (ko cần thiết?)
		if (!line || line.startsWith(';')) { continue }; 
		// Nếu line trống (""), hoặc bắt đầu bằng ";" thì bỏ qua. ";" là phần credit của app (trong phần Script Info).
		if (line.startsWith('[') && line.endsWith(']')) {
			const nextSection = line.trim();
			// Style được biên dịch ngay trong loop, nên phải resolve fallback trước Style đầu tiên.
			if (nextSection === '[V4+ Styles]') {
				finalizeLayoutRes();
				stylesSectionSeen = true;
			}
			// File sai chuẩn Aegisub: [Events] đứng trước [V4+ Styles]. Lúc này chưa có style nào
			// để tra và LayoutRes cũng chưa chốt (finalizeLayoutRes chưa chạy), nên mọi dòng đều
			// thiếu styleRef đúng → bỏ cả section thay vì parse ra dữ liệu sai.
			// Section [Events] nằm SAU [V4+ Styles] thì không đụng gì (stylesSectionSeen đã true).
			skipEventsSection = nextSection === '[Events]' && !stylesSectionSeen;
			if (skipEventsSection) {
				utils.warn(`${parserLogPrefix} [Events] đứng trước [V4+ Styles] — bỏ qua section Events này (file không theo chuẩn Aegisub).`);
			}
			if (nextSection === '[Events]') missingEventFormatWarned = false;
			lastRawDialogue = null;
			currentSection = nextSection;
			continue;
		} // Lưu phân đoạn
		/** Cho biết dòng hiện tại là phần nối tiếp của dialogue bị ngắt dòng hay ko (chỉ hỗ trợ phần Event. #a2).
		 * @type {boolean}
		 */
		let isContinuation = currentSection === '[Events]' && 
		                     !line.startsWith('Dialogue:') && 
		                     !line.startsWith('Comment:') && 
		                     !line.startsWith('Format:');
		if (isContinuation) {
			if (lastRawDialogue) {
				parsedData.events.pop(); // Loại bỏ dòng Dialogue bị lỗi, thiếu trường trước đó
				parsedData.lineCss.pop(); // lineCss cùng chỉ số với events → pop theo (1 entry / 1 Dialogue)
				line = lastRawDialogue.raw + '\n' + line; // Ghép dòng lỗi đó với dòng hiện tại
				isContinuation = false; // Đánh dấu đã khôi phục xong để tiếp tục parse phía dưới
			} else continue; 
			// Bỏ qua line trong subtitles này, nếu là dòng rác hoặc dòng comment bị lỗi xuống dòng 
			// (ko có lastRawDialogue mà lại có isContinuation)
		}
		if (!isContinuation) lastRawDialogue = null; // Reset trạng thái nếu đây là dòng chuẩn mới
		if (currentSection === '[Script Info]') {
			// Trong đoạn Script Info, lưu các thông số:
			// 		Title: để hiển thị.
			// 		ScriptType: để soát chuẩn
			// 		WrapStyle: để xử lí phụ đề.
			// 		PlayResX: để xử lí phụ đề.
			// 		PlayResY: để xử lí phụ đề.
			// 		LayoutResX: để xử lí phụ đề. (v3.5.0+)
			// 		LayoutResY: để xử lí phụ đề. (v3.5.0+)
			//		*Chú thích: LayoutRes liên quan xử lí hiệu ứng liên quan đến scaleRes, 
			// 					PlayRes liên quan xử lí vị trí phụ đề.
			// 		ScaledBorderAndShadow: để xử lí phụ đề, liên quan đến LayoutRes và PlayRes.
			// Tuy nhiên, ở đây lưu tất cả dữ liệu.
			const [, key, value] = line.match(/^([^:]+):(.*)$/) || []; 
			// gán bằng Regex: tách thành phần trước và sau dấu ":" thứ nhất
			if (key) {
				const k = key.trim(), v = value.trim();
				// chuẩn hóa NGAY KHI LƯU 4 key quan trọng (thay vì để sau loop)
				// để styleCss.push ở phần [V4+ Styles] chạy đúng ngay từ đầu, không cần re-map cuối file.
				// Chú ý: ở đây layoutResX/Y nếu trống thì sẽ trả về NaN, nhưng khi chạy đoạn [V4+ Styles] ở dưới 
				// (xem đoạn trên) thì sẽ chạy finalizeLayoutRes để bù lại, vẫn hợp lí
				parsedData.info[k] =
					k === 'WrapStyle' ? utils.parseClampedNum(true, v, 0, 0, 3) :
					k === 'PlayResX' ? utils.parseClampedNum(true, v, 640, 1) :
					k === 'PlayResY' ? utils.parseClampedNum(true, v, 480, 1) :
					k === 'LayoutResX' || k === 'LayoutResY' ? utils.parseClampedNum(true, v, NaN, 1) :
					k === 'ScaledBorderAndShadow' ? v === 'yes' :
					v; // key khác: giữ nguyên bản như cũ
				if (k === 'LayoutResX') hasExplicitLayoutResX = Number.isFinite(parsedData.info.LayoutResX);
				if (k === 'LayoutResY') hasExplicitLayoutResY = Number.isFinite(parsedData.info.LayoutResY);
				if (k === 'ScriptType' && v !== 'v4.00+') { // Ko đảm bảo nếu ScriptType trong file ko phải v4.00+
					utils.warn(`${parserLogPrefix} Tin... File chuẩn chưa em? (Extension ko hỗ trợ tốt với ScriptType=${v})`);
				}
			}
		} else if (currentSection === '[V4+ Styles]') {
			// Trong đoạn V4+ Styles, dòng format lưu các key, dòng Style lưu value
			if (line.startsWith('Format:')) {
				// Dòng format, ngăn cách tên các key (ở đây coi là value của array) bởi dấu ","
				styleFormat = line.replace('Format:', '').split(',').map(s => s.trim());
				// Lấy text dòng này, xóa "Format:", tách thành 1 array các value ngăn bởi ",", đổi các value thành value.trim().
				// dòng Format có dạng:
				// Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, ...
				// Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, ...
				// Alignment, MarginL, MarginR, MarginV, Encoding
				// Chú ý: Name của Style đã được Aegisub can thiệp, sẽ ko có dấu "," trong Name. Fontname ko bao giờ có ","
			} else if (line.startsWith('Style:')) {
				// Dòng style lưu các dữ liệu
				/** Tương tự dòng Format, ở đây (dòng các styles) lưu thành mảng các giá trị. */
				const styleValues = line.replace('Style:', '').split(',').map(s => s.trim());
				// Thực tế thì Aegisub lưu liền nhau chứ ko có dấu cách sau phẩy như Format.
				// Nên là dùng map(s => s.trim()) không cần thiết (lắm?).
                const style = {};
				// Mỗi 1 style là 1 obj. (đặt tên để tương đồng với style trong Lua Automation của Aegisub) 
                styleFormat.forEach((styleField, styleIndex) => {
					// Xét với mỗi index (styleIndex)- value (styleField) trong array styleFormat
                    let styleValue = styleValues[styleIndex] || '';
					// Đặt biến tạm thời styleValue lấy bằng styleValues[styleIndex] (hoặc trống nếu i vượt quá. Có thể vượt quá à?) 
                    style[toCamelCase(styleField,styleField.includes("Font") ? [0, 4] : [0])] = styleValue;
					// Lưu dữ liệu vào style[toLowerCaseFirst(styleField)]. Ở đây key (styleField) được xử lí (theo camelCase)
					// Căn bản là đổi kí tự đầu (trong Format, nó luôn là upper) thành lower/upper
					// Riêng Fontname và Fontsize (chứa "Font") thì đổi kí tự đầu ("F") và thứ 4 ("n", "s")
					// VD: Ở đây gọi style.primaryColour thì ở Aegisub là style.color1 (trong môi trường line là line.styleref.color1)
                });
				// Chú ý: Name của Style có thể bỏ trống ('') và vẫn hợp lệ
				// chuẩn hóa + tạo styleCss ngay khi ghi (đối xứng với events/lineCss)
				// - validateAndNormalizeStyle: fix bug forEach, cho phép name rỗng
				// - trùng tên: last wins (Aegisub ghi đè) → đơn giản là ghi đè key cũ.
				//   Đúng thứ tự libass (lookup_style_strict quét ngược, gặp bản cuối trước).
				if (!validateAndNormalizeStyle(style)) {
					// style không hợp lệ → bỏ qua, không ghi
					utils.log(`${parserLogPrefix} Phát hiện style lỗi, bỏ qua.`,style);
					continue;
				}
				// last-wins cho mọi style, kể cả name=""
				parsedData.styles[style.name] = style;
				parsedData.styleCss[style.name] = styleToCss(style, parsedData.info);
			}
		} else if (currentSection === '[Events]') {
			// Section Events đứng trước [V4+ Styles] → bỏ toàn bộ (Format, Dialogue, Comment,
			// cả dòng nối tiếp). Không set lastRawDialogue, nhờ vậy dòng rác ngay sau cũng không
			// pop mất một dòng hợp lệ nào.
			if (skipEventsSection) continue;
			// Trong đoạn Events, cấu trúc cũng tương tự đoạn Styles.
			if (line.startsWith('Format:')) { // Dòng format.
				eventFormat = line.replace('Format:', '').split(',').map(s => s.trim()).filter(Boolean);
				missingEventFormatWarned = false;
				// Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
				// Chú ý: Name = Actor (trong giao diện Aegisub), Name đã đc Aegisub can thiệp, cấm dấu ","
				// Tuy nhiên, Text sẽ có dấu "," tự do.
      		} else if (line.startsWith('Dialogue:')) { // Dòng Dialogue. (Sẽ không xét các dòng Comment)
				if (eventFormat.length === 0) {
					if (!missingEventFormatWarned) {
						utils.warn(`${parserLogPrefix} [Events] thiếu dòng Format: — bỏ qua các dòng Dialogue chưa có Format.`);
						missingEventFormatWarned = true;
					}
					continue;
				}
				/** Chuỗi nội dung của dialogue sau khi bỏ qua tiền tố "Dialogue: ".
				 * @type {string}
				 */
				const lineData = line.substring('Dialogue:'.length);
				// Bỏ qua chỗ 'Dialogue: ' đầu line.
				/** Array lưu các giá trị của line (tương tự styleValues ở phần Values). 
				 * 
				 * Nhưng thay vì chạy thẳng .split().map() như styleValues, eventValues tách "từ từ" để giữ nguyên phần Text.
				 * @type {string[]}
				 */
				const eventValues = [];
				/** Lưu vị trí dấu phẩy liền trước để bỏ qua nó */
				let lastCommaPos = 0;
				// i < .length -1, hay chạy từ 0 đến .len -2, tức là chạy tất cả format của Events trừ Text.
				for (let i = 0; i < eventFormat.length - 1; i++) {
					/** Lưu vị trí dấu phẩy mới nhất để tách lấy dữ liệu */
					const latestCommaPos = lineData.indexOf(',', lastCommaPos);
					// Nếu ko có dấu phẩy nào nữa thì thoát (do thiếu dấu phẩy? Ko do Aegisub đã chuẩn hóa)
					if (latestCommaPos === -1) break;
					eventValues.push(lineData.substring(lastCommaPos,latestCommaPos).trim());
					// Thực tế thì Aegisub lưu liền nhau chứ ko có dấu cách sau phẩy như Format.
					// Nên là dùng .trim() không cần thiết (lắm?).
					lastCommaPos = latestCommaPos + 1;
				}
				eventValues.push(lineData.substring(lastCommaPos)); // Phần text.
				/** Object chứa dữ liệu dialogue hiện tại sau khi chuyển đổi key — chính là một phần tử
				 * `parsedDataFormat.event` sẽ được đưa vào `parsedData.events`.
				 * 
				 * Đặt tên `orgline` để tương đồng với Lua Automation trong Aegisub.
				 * @type {parsedDataFormat.event}
				 */
				const orgline = {};
				eventFormat.forEach((eventField, eventIndex) => {
					// Tương tự phần styles, xét với mỗi index (eventIndex) - value (eventField) trong array eventFormat
					/** Đặt biến tạm thời styleValue lấy bằng styleValues[eventIndex] (hoặc trống nếu eventIndex vượt quá. Có thể vượt quá à?) */
					let eventValue = eventValues[eventIndex] || '';
					if (eventField === 'Start' || eventField === 'End') {
						// Nếu là thời gian (định dạng h:mm:ss.cs thì convert)
						orgline[eventField.toLowerCase() + 'Time'] = convertTimeStringToMs(eventValue)
						// Và lưu dưới dạng orgline.startTime/endTime (ở Aegisub là orgline.start_time)
					}
					orgline[toCamelCase(eventField)] = eventValue;
				});
				orgline.raw = line; // Lưu lại chuỗi gốc đề phòng dòng tiếp theo bị ngắt
				// Style không có trong file (gõ sai tên, file thiếu [V4+ Styles]) → quy thẳng về
				// "Default" đã được seed sẵn trong finalizeLayoutRes(). Ghi vào orgline để dữ liệu
				// gửi renderer tự nó đúng, không phải tra lại lúc render.
				if (!Object.hasOwn(parsedData.styles, orgline.style)) {
					utils.warn(`${parserLogPrefix} Style "${orgline.style}" không có trong file, dùng "${DEFAULT_STYLE_NAME}".`, orgline);
					orgline.style = DEFAULT_STYLE_NAME;
				}
				lastRawDialogue = orgline; // Lưu tham chiếu dòng dialogue mới nhất
				// Đẩy orgline vào mảng parsedData.events (mỗi orgline chính là 1 parsedDataFormat.event).
				parsedData.events.push(orgline);
				// base (mục base tag-text) của dòng ghi vào lineCss (cùng chỉ số với events);
				// processLineText() và classify() KHÔNG thay đổi thêm orgline.
				// qua classify() → lineCss[i] = { base, collision, clip } — cần styleRef của dòng
				// (lookup theo orgline.style) để \r biết reset về style nào.
				parsedData.lineCss.push(
					classify(processLineText(doStripTags, orgline.text), styleForLine(orgline, parsedData))
				)
    		}
		}
	}
	// Giữ info nhất quán cả khi file không có [V4+ Styles].
	finalizeLayoutRes();
	utils.log(`${parserLogPrefix} Đã xử lí xong.`, parsedData);	
	return parsedData;
}




/** [Manual edit] Hàm mô đun cho parserV2: tách file sub theo các đầu mục (vd: [Events])
 * 
 * Chạy đọc qua từng dòng trong file sub, lượt 1.
 * @param {string} rawText Nội dung file sub thô (đầu vào parserV2)
 * @returns {{info: string[], styles: string[], events: string[]}} Đầu ra trực tiếp là array các line trong 3 mục chuẩn.
*/
function splitRawToSection(rawText) {
	/** Đầu ra dự kiến
	 * @type {{info: string[], styles: string[], events: string[]}} 
	*/
	const out = { info: [], styles: [], events: [] };
	/** Bộ giá trị dự kiến cho từng đầu mục trong file Aegisub.
	 * 
	 * Chỉ hỗ trợ V4+ Styles (update đến chuẩn đầu ra của Aegisub 3.5.1, VSFilter)
	 */
	const SECTION_HEADER = {
		'[Script Info]': 'info',
		'[V4+ Styles]': 'styles',
		'[Events]': 'events',
		// '[V4 Styles]': null,
		// '[Fonts]': null,
	};
	/** Trạng thái đầu mục hiện tại. */
	let group = null;
	/** Chạy vòng lặp trên mỗi dòng để đưa chúng vào các mục */
	for (const rawLine of rawText.split(/\r?\n/)) {
		/** Heading dự kiến. */
		const heading = rawLine.trim();
		if (heading.startsWith('[') && heading.endsWith(']')) {
			if (Object.hasOwn(SECTION_HEADER, heading)) {
				group = SECTION_HEADER[heading];
			} else {
				// reset group về null, tắt ghi nội dung dòng
				group = null;
				utils.warn(`${parserLogPrefix} Ghi nhận đầu mục khác: ${heading}. Tự động bỏ qua nội dung mục này.`);
				utils.warn(`${parserLogPrefix} Chú ý: Extension chỉ hỗ trợ chuẩn đầu ra của Aegisub 3.5.1, VSFilter.`);
			}
			continue;
		}
		// Chỉ ghi nội dung dòng vào các mục định trước, các mục khác bỏ qua.
		if (group) out[group].push(rawLine);
	}
	return out;
}
/** [Manual edit] Hàm mô đun cho parserV2: xử lí phần Script Info 
 * @param {string[]} info Các dòng của section. Chú ý: array này có thể trống.
 * @returns {parsedDataFormat.info} Ghi vào parsedData.info
*/
function parseInfo(info) {
	/** Đầu ra dự kiến. Ghi trước bằng bộ giá trị mặc định, phòng khi file ko khai báo
	 * @type {parsedDataFormat.info}
	 */
	const parsedInfo = {
		// Khóa wrapStyle = 2 (theo tagProcess) nếu file ko có.
		WrapStyle: 2,
		// ScaleBordShad.
		ScaledBorderAndShadow: false,
	};
	/** Bộ hàm (obj function) chuẩn hóa các key quan trọng của info, trừ LayoutRes.
	 * 
	 * Do đó cần phần phía sau bộ hàm này để xử lí nốt LayoutRes.
	 * @type {Object<string, (v: string) => any>}
	*/
	const INFO_VALIDATOR = {
		'WrapStyle': v => utils.parseClampedNum(true, v, 0, 0, 3),
		'PlayResX': v => utils.parseClampedNum(true, v, NaN, 1),
		'PlayResY': v => utils.parseClampedNum(true, v, NaN, 1),
		'LayoutResX': v => utils.parseClampedNum(true, v, NaN, 1),
		'LayoutResY': v => utils.parseClampedNum(true, v, NaN, 1),
		'ScaledBorderAndShadow': v => v === 'yes',
	};
	for (const line of info) {
		// Bỏ qua dòng ghi tên phần mềm. Sau này có thể tìm trong các dòng này để biết tên phần mềm sửa file?
		if (!line || line.startsWith(';')) continue;
		// Lấy các dòng có dạng <key>:<value>, ko có key thì bỏ qua
		const [, key, value] = line.match(/^([^:]+):(.*)$/) || [];
		if (!key) continue;
		// Sau đó thì trim, gọi bộ hàm chuẩn hóa, và chuẩn hóa (trừ 2 LayoutRes).
		const k = key.trim(), v = value.trim();
		const normalize = INFO_VALIDATOR[k];
		parsedInfo[k] = normalize ? normalize(v) : v;
		if (k === 'ScriptType' && v !== 'v4.00+') {
			utils.warn(`${parserLogPrefix} Tin... File chuẩn chưa em?: ${v}`);
			utils.warn(`${parserLogPrefix} (Extension chỉ hỗ trợ chuẩn đầu ra của Aegisub 3.5.1, VSFilter.)`);
		}
	}
	// Chuẩn hóa PlayRes, LayoutRes sau vòng lặp.
	// File khai 1 trục → suy trục kia theo 4:3, đặc biệt 1280↔1024. Không trục nào → 384x288.
	if (!(parsedInfo.PlayResX > 0) && !(parsedInfo.PlayResY > 0)) {
		parsedInfo.PlayResX = 640;
		parsedInfo.PlayResY = 480;
	} else if (!(parsedInfo.PlayResY > 0)) {
		parsedInfo.PlayResY = (parsedInfo.PlayResX === 1280) ? 1024 : Math.floor(parsedInfo.PlayResX * 3 / 4);
	} else if (!(parsedInfo.PlayResX > 0)) {
		parsedInfo.PlayResX = (parsedInfo.PlayResY === 1024) ? 1280 : Math.floor(parsedInfo.PlayResY * 4 / 3);
	}
	// Không có video nên bù bằng PlayRes (VSFilter cũng lấy video size khi không có LayoutRes).
	if (!(parsedInfo.LayoutResX > 0) || !(parsedInfo.LayoutResY > 0)) {
		parsedInfo.LayoutResX = parsedInfo.PlayResX;
		parsedInfo.LayoutResY = parsedInfo.PlayResY;
	}
	return parsedInfo;
}

/** [arena.ai] Thứ tự field của 1 dòng `Format:` chuẩn Aegisub 3.5.1 (nguyên văn hoa/thường như file ghi). */
const CANON_STYLE_FIELDS = [
	'Name', 'Fontname', 'Fontsize', 
	'PrimaryColour', 'SecondaryColour', 'OutlineColour', 'BackColour', 
	'Bold', 'Italic', 'Underline', 'StrikeOut', 
	'ScaleX', 'ScaleY', 'Spacing', 'Angle', 'BorderStyle', 
	'Outline', 'Shadow', 'Alignment', 'MarginL', 'MarginR', 'MarginV', 'Encoding'
];
const CANON_EVENT_FIELDS = [
	'Layer', 'Start', 'End', 'Style', 'Name', 'MarginL', 'MarginR', 'MarginV', 'Effect', 'Text'
];
/** [arena.ai] Key camelCase tương ứng, tính 1 lần lúc nạp module (khỏi gọi toCamelCase trong vòng lặp dòng). */
const STYLE_KEYS = CANON_STYLE_FIELDS.map(f => toCamelCase(f, f.includes('Font') ? [0, 4] : [0]));
const EVENT_KEYS = CANON_EVENT_FIELDS.map(f => toCamelCase(f));
/** [arena.ai] Chốt thứ tự field của 1 section từ dòng `Format:`.
 * Chỉ nhận đúng canon Aegisub 3.5.1: trim từng field, bỏ field rỗng, PHÂN BIỆT hoa/thường
 * (`start` ≠ `Start`). Mọi dòng `Format:` trong section đều phải khớp — lệch 1 dòng là bỏ cả cụm.
 * @param {string} formatLine Dòng Format.
 * @param {string[]} canonFields Thứ tự field chuẩn (CANON_*_FIELDS).
 * @param {string[]} canonKeys Key camelCase tương ứng (STYLE_KEYS / EVENT_KEYS).
 * @param {string} sectionName Tên section để ghi cảnh báo (vd '[Events]').
 * @returns {string[]|null} canonKeys nếu hợp lệ, null nếu section phải bỏ.
 */
function resolveSectionFormatKeys(formatLine, canonFields, canonKeys, sectionName) {
	if (!formatLine.startsWith('Format:')) {
		utils.warn(`${parserLogPrefix} Dùng hàm xử lí dòng Format với các dòng khác???`);
		return null;
	}
	// Trong dòng format ko field nào đc có dấu phẩy.
	const fields = formatLine.slice('Format:'.length).split(',').map(f => f.trim());
	// Nếu khác số lượng fields, hoặc có fields khác tên => khác chuẩn.
	if (fields.length !== canonFields.length || fields.some((f, i) => f !== canonFields[i])) {
		utils.warn(`${parserLogPrefix} ${sectionName}: dòng Format: khác chuẩn Aegisub 3.5.1 — bỏ toàn bộ section.`, line);
		return null;
	}
	return canonKeys;
}
/** [Manual edit] Hàm mô đun cho parserV2: xử lí phần Styles
 * @param {string[]} styles Các dòng của section. Chú ý: array này có thể trống.
 * @returns {[
 * Object<string, parsedDataFormat.style>
 * Object<string, {
 * 	lineSub: parsedDataFormat.lineSubCss, 
 * 	segmentSub: parsedDataFormat.segmentSubCss
 * }>
 * ]} [parsedData.styles, parsedData.styleCss]
 */
function parseStyles() {

}
// to-do: tiếp chỗ parseStyles





	// if (!hasFormat) {
	// 	utils.warn(`${parserLogPrefix} ${sectionName}: thiếu dòng Format: — bỏ toàn bộ section.`);
	// 	return null;
	// }



/** [arena.ai] Đọc 1 section [V4+ Styles]: dòng `Format:` chốt thứ tự field, dòng `Style:` thành 1 style.
 * Style hợp lệ ghi vào parsedData.styles + styleCss ngay (đối xứng events/lineCss).
 * @param {string[]} lines Các dòng của section.
 * @param {parsedDataFormat.global} parsedData Object đang dựng.
 * @param {string[]} format Thứ tự field đang dùng (từ section Styles trước, nếu section này
 *   không có dòng Format:) — truyền vào để giữ đúng hành vi của parser() cũ.
 * @returns {string[]} Thứ tự field sau khi đọc section (mảng mới nếu section có Format:).
 */
function readStyles(lines, parsedData) {
	const keys = resolveSectionFormatKeys(lines, CANON_STYLE_FIELDS, STYLE_KEYS, '[V4+ Styles]');
	if (!keys) return;
	for (const line of lines) {
		if (!line || line.startsWith(';') || line.startsWith('Format:')) continue;
		if (!line.startsWith('Style:')) continue;
		// Tách thô bằng ',', không hiểu "..." (C7 — giống hệt parser() cũ)
		const styleValues = line.slice('Style:'.length).split(',').map(f => f.trim());
		/** @type {parsedDataFormat.style} */
		const style = {};
		keys.forEach((key, styleIndex) => {
			style[key] = styleValues[styleIndex] || '';
		});
		if (!validateAndNormalizeStyle(style)) {
			utils.log(`${parserLogPrefix} Phát hiện style lỗi, bỏ qua.`, style);
			continue;
		}
		parsedData.styles[style.name] = style; // last-wins, kể cả name=''
		parsedData.styleCss[style.name] = styleToCss(style, parsedData.info);
	}
}





/** [Manual edit] Hàm đọc text của file Aegisub (v2)
 * (theo hướng chia rawText theo section trước khi chia theo line)
 * (viết lại dựa trên parser gốc, altParser vibe code).
 * @param {string} rawText Nội dung file ASS đầu vào dưới dạng text.
 * @param {boolean} doStripTags Chế độ xử lí tag cho processLineText()
 *   truthy (true, 1, 'x'...) → STRIP: xóa hết tag trong text (như Aegisub strip tags, marker \N/\h/\n giữ nguyên văn);
 *   falsy (false, 0, undefined, null, NaN, ''...) → xử lí tất cả tag như bình thường (mặc định).
 * @returns {parsedDataFormat.global} Object chứa dữ liệu parser đã chuẩn hóa và CSS tương ứng.
 */
export function parserV2(rawText, doStripTags = false) {
	// Đưa doStripTags ra sau, vì nó ko phải đầu vào chính, và có thể bỏ undefined/null nó mà ko ảnh hưởng.

	/** Dữ liệu đầu ra từ tệp phụ đề.
	 * 
	 * Info lưu dưới dạng obj do file sub có cấu trúc key: value
	 * 
	 * Styles lưu dưới dạng object key = tên style (tra theo tên; file khai báo trùng tên thì
	 * bản sau thắng). Events lưu dưới dạng array do có thứ tự thời gian, và trong Lua Automation
	 * của Aegisub cũng xử lí tương tự.
	 * @type {parsedDataFormat.global} */
	const parsedData = { info: {}, styles: {}, events: [], styleCss: {}, lineCss: [] };
	if (!rawText) {
		utils.warn(`${parserLogPrefix} Đã có ai làm gì đâu? Đã làm gì đâu? (cố ý nạp rawText trống?)`);
		return parsedData;
	}
	/** rawText sau xử lí thành các phần
	 * @type {{info: string[], styles: string[], events: string[]}}
	 */
	const sections = splitRawToSection(rawText);
	parsedData.info = parseInfo(sections.info);
	[parsedData.styles, parsedData.styleCss] = parseStyles(sections.styles);
	// to-do: tiếp theo chỗ này là gì?
	// to-do: tối ưu việc gọi toCamelCase

	



}



// ============================================================================================
// altParser — bản refactor thử nghiệm: chia rawText theo SECTION trước, rồi mới chia theo line.
// Chưa được dùng ở đâu; giữ parser() cũ nguyên vẹn để đối chiếu output.
// to-do (parser.js:676) là chính việc này.
// ============================================================================================




/** Đọc 1 section [V4+ Styles]: dòng `Format:` chốt thứ tự field, dòng `Style:` thành 1 style.
 * Style hợp lệ ghi vào parsedData.styles + styleCss ngay (đối xứng events/lineCss).
 * @param {string[]} lines Các dòng của section.
 * @param {parsedDataFormat.global} parsedData Object đang dựng.
 * @param {string[]} format Thứ tự field đang dùng (từ section Styles trước, nếu section này
 *   không có dòng Format:) — truyền vào để giữ đúng hành vi của parser() cũ.
 * @returns {string[]} Thứ tự field sau khi đọc section (mảng mới nếu section có Format:).
 */
function readStyles(lines, parsedData, format) {
	let styleFormat = format;
	for (const line of lines) {
		if (!line || line.startsWith(';')) continue;
		if (line.startsWith('Format:')) {
			// Đổi camelCase NGAY tại đây: mỗi file chỉ có 1 dòng Format:, nên toCamelCase chỉ
			// chạy ~24 lần cho cả file thay vì 24 lần × số dòng Style.
			styleFormat = splitAssFields(line.slice('Format:'.length))
				.map(f => toCamelCase(f.trim(), f.includes('Font') ? [0, 4] : [0]));
			continue;
		}
		if (!line.startsWith('Style:')) continue;
		const styleValues = splitAssFields(line.slice('Style:'.length)).map(f => f.trim());
		/** @type {parsedDataFormat.style} */
		const style = {};
		styleFormat.forEach((styleKey, styleIndex) => {
			style[styleKey] = styleValues[styleIndex] || '';   // ← không gọi toCamelCase nữa
		});
		if (!validateAndNormalizeStyle(style)) {
			utils.log(`${parserLogPrefix} Phát hiện style lỗi, bỏ qua.`, style);
			continue;
		}
		parsedData.styles[style.name] = style; // last-wins, kể cả name=''
		parsedData.styleCss[style.name] = styleToCss(style, parsedData.info);
	}
	return styleFormat;
}


/** Ghép dòng bị ngắt vào dòng `Dialogue:` ngay trước nó trong 1 section [Events].
 *
 * Khác parser() cũ: ở đó MỌI dòng không bắt đầu bằng Dialogue:/Comment:/Format: đều bị coi là
 * dòng nối tiếp, nên một dòng rác (kể cả dòng `;` credit) làm pop mất 1 Dialogue hợp lệ. Ở đây
 * chỉ nối khi dòng trước đúng là Dialogue, và `;` / dòng trống bị bỏ qua trước tiên.
 * @param {string[]} lines Các dòng của section [Events].
 * @returns {string[]} Chỉ còn các dòng bắt đầu bằng Dialogue:/Comment:/Format: (đã ghép).
 */
function joinWrappedDialogueLines(lines) {
	/** @type {string[]} */
	const out = [];
	for (const line of lines) {
		if (!line || line.startsWith(';')) continue; // dòng trống / credit: parser() cũ cũng bỏ qua
		const isPrefixed = /^(Dialogue|Comment|Format):/.test(line);
		const prevIsDialogue = out.length > 0 && out[out.length - 1].startsWith('Dialogue:');
		if (!isPrefixed && prevIsDialogue) {
			out[out.length - 1] += '\n' + line; // nối vào dòng Dialogue ngay trước
			continue;
		}
		if (isPrefixed) out.push(line);
		// Dòng không tiền tố mà trước đó không phải Dialogue → rác, bỏ (giống parser() cũ).
	}
	return out;
}


/** Đọc 1 section [Events] thành parsedData.events + lineCss.
 * @param {string[]} lines Các dòng của section.
 * @param {parsedDataFormat.global} parsedData Object đang dựng.
 * @param {boolean} doStripTags Chế độ của processLineText().
 * @param {string[]} format Thứ tự field đang dùng (từ section Events trước) — xem readStyles().
 * @returns {string[]} Thứ tự field sau khi đọc section.
 */
function readEvents(lines, parsedData, doStripTags, format) {
	let eventFormat = format;
	let missingFormatWarned = false;
	for (const line of joinWrappedDialogueLines(lines)) {
		if (line.startsWith('Format:')) {
			eventFormat = splitAssFields(line.slice('Format:'.length))
				.map(f => f.trim()).filter(Boolean)
				.map(f => toCamelCase(f));
			missingFormatWarned = false;
			continue;
		}
		if (!line.startsWith('Dialogue:')) continue; // Comment: bỏ qua
		if (eventFormat.length === 0) {
			if (!missingFormatWarned) {
				utils.warn(`${parserLogPrefix} [Events] thiếu dòng Format: — bỏ qua các dòng Dialogue chưa có Format.`);
				missingFormatWarned = true;
			}
			continue;
		}
		// Field cuối (Text) nuốt phần còn lại → luôn đúng số field trong Format kể cả khi dòng
		// Dialogue có ít/nhiều dấu phẩy hơn Format. Field cuối KHÔNG trim (space cuối là dữ liệu).
		const eventValues = splitAssFields(line.slice('Dialogue:'.length), eventFormat.length);
		for (let i = 0; i < eventValues.length - 1; i++) eventValues[i] = eventValues[i].trim();
		/** @type {parsedDataFormat.event} */
		const orgline = {};
		eventFormat.forEach((eventKey, eventIndex) => {
			const eventValue = eventValues[eventIndex] || '';
			// Key đã camelCase nên so sánh trực tiếp với 'start'/'end'
			if (eventKey === 'start' || eventKey === 'end') orgline[eventKey + 'Time'] = convertTimeStringToMs(eventValue);
			orgline[eventKey] = eventValue;
		});
		orgline.raw = line;
		// Style không có trong file → quy về "Default" đã seed sẵn, để dữ liệu gửi renderer tự đúng.
		if (!Object.hasOwn(parsedData.styles, orgline.style)) {
			utils.warn(`${parserLogPrefix} Style "${orgline.style}" không có trong file, dùng "${DEFAULT_STYLE_NAME}".`, orgline);
			orgline.style = DEFAULT_STYLE_NAME;
		}
		parsedData.events.push(orgline);
		parsedData.lineCss.push(
			classify(processLineText(doStripTags, orgline.text), styleForLine(orgline, parsedData))
		);
	}
	return eventFormat;
}

/** Bản refactor thử nghiệm của parser(): chia rawText theo section trước, mỗi section 1 hàm.
 * Chưa thay parser() — chạy được song song để so output.
 * @param {boolean} doStripTags Xem parser().
 * @param {string} rawText Nội dung file ASS đầu vào.
 * @returns {parsedDataFormat.global} Cùng shape với parser().
 */
export function altParser(doStripTags = false, rawText) {
	// const parsedData = { info: { ...DEFAULT_INFO }, styles: {}, events: [], styleCss: {}, lineCss: [] };
	// if (!rawText) {
	// 	utils.warn(`${parserLogPrefix} Đã có ai làm gì đâu? Đã làm gì đâu? (cố tình nạp rawText trống?)`);
	// 	return parsedData;
	// }

	// const sections = splitAssSections(rawText);
	// Lượt 1: [Script Info] xong mới chốt LayoutRes, vì styleToCss() ở [V4+ Styles] cần nó.
	// const infoLines = sections.filter(s => s.name === '[Script Info]').flatMap(s => s.lines);
	// const { hasLayoutResX, hasLayoutResY } = readScriptInfo(infoLines, parsedData);
	// finishLayoutRes(parsedData, hasLayoutResX, hasLayoutResY);

	// Lượt 2: duyệt section theo đúng thứ tự trong file. [Events] chỉ được đọc khi đã thấy
	// [V4+ Styles] phía trước — file ngược thứ tự thì bỏ section đó thay vì parse ra dữ liệu sai.
	readStyles(styles, parsedData);
	readEvents(events, parsedData, doStripTags);
	finishLayoutRes(parsedData, hasLayoutResX, hasLayoutResY); // giữ info nhất quán khi không có style
	utils.log(`${parserLogPrefix} Đã xử lí xong.`, parsedData);
	return parsedData;
}
