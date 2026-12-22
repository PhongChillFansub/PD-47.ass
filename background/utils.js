// v0.1.0 17dec26
// beta mode
"use strict";
const extensionName = "PD-47.ass";
const HTML_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' '
};
/** Logger chuẩn hóa cho background
 * @param {*} message 
 * @param {*} type 
 * @param {*} extra 
 */
export function logger(message, type = 'info', ...extra) {
  console[type || 'log'](`[${Date.now()} ${extensionName}] ${message}`, ...extra);
}
/** Log (logger) chuẩn hóa cho background
 * @param {*} message 
 * @param  {...any} extra 
 */
export function log(message, ...extra) {logger(message, 'log', ...extra);}
/** Warn (logger) chuẩn hóa cho background
 * @param {*} message 
 * @param  {...any} extra 
 */
export function warn(message, ...extra) {logger(message, 'warn', ...extra);}
/** Error (logger) chuẩn hóa cho background
 * @param {*} message 
 * @param  {...any} extra 
 */
export function error(message, ...extra) {logger(message, 'error', ...extra);}
/** [ChatGPT] Decodes common HTML entities and numeric character references.
 *
 * Supports:
 * - Named entities: `&amp;`, `&lt;`, `&gt;`, etc.
 * - Decimal entities: `&#65;`
 * - Hexadecimal entities: `&#x41;`
 *
 * @param {string} text - The text containing HTML entities.
 * @returns {string} The decoded text.
 */
export function decodeHTML (text) {
  return text?.replace(/&([^;]+);/g, (match, entity) => {
    if (entity[0] !== '#') return HTML_ENTITIES[entity] ?? match;
    const hex = entity[1]?.toLowerCase() === 'x';
    const code = parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
    return Number.isNaN(code) ? match : String.fromCodePoint(code);
  }) ?? '';
}
/** [arena.ai] Decode an toàn một đoạn (segment) trong URI path.
 *
 * `decodeURIComponent()` chuẩn sẽ throw nếu đoạn chứa ký tự `%` không hợp lệ
 * (VD: "PD100%.ass"); hàm này trả về nguyên văn đoạn cũ trong trường hợp đó.
 *
 * @param {string} segment - Đoạn path cần decode (giữa 2 dấu `/`).
 * @returns {string} Đoạn đã decode, hoặc nguyên văn nếu không decode được.
 */
export function decodeURISegment(segment) {
  if (typeof segment !== 'string') return '';
  try { return decodeURIComponent(segment); }
  catch { return segment; }
}
/** [arena.ai] Encode an toàn một đoạn (segment) trong URI path.
 *
 * Decode trước rồi encode lại để tránh double-encode: input chủ yếu đến từ
 * URL gốc nên thường đã encode sẵn (VD: "Anime%20XYZ" vào ra vẫn là
 * "Anime%20XYZ", không phải "Anime%2520XYZ"). Đổi lại, tên chứa `%` literal
 * hiếm gặp sẽ bị hiểu nhầm là đã encode — chấp nhận được.
 *
 * @param {string} segment - Đoạn path cần encode (giữa 2 dấu `/`).
 * @returns {string} Đoạn đã encode, luôn dùng được trong URL.
 */
export function encodeURISegment(segment) {
  return encodeURIComponent(decodeURISegment(segment));
}
/** [Copilot] Parse một giá trị số từ file ASS và trả về mặc định nếu ngoài phạm vi hợp lệ.
 * @param {boolean} isInteger true nếu cần parse kiểu integer, false nếu cần parse kiểu float.
 * @param {string|number} v Giá trị đầu vào.
 * @param {number} def Giá trị mặc định khi parse thất bại.
 * @param {number} [min] Giá trị tối thiểu cho phép.
 * @param {number} [max] Giá trị tối đa cho phép.
 * @returns {number} Giá trị đã parse, hoặc def nếu không hợp lệ/ngoài phạm vi.
 */
export function parseClampedNum (isInteger, v, def, min, max) {
	const raw = isInteger ? Number.parseInt(v, 10) : Number.parseFloat(v); 
	return Number.isNaN(raw) || (min != null && raw < min) || (max != null && raw > max) ? def : raw;
}
/** [Manual edit] Chuyển chuỗi màu và alpha Aegisub sang định dạng rgba() dùng cho CSS.
 * 
 * Hỗ trợ các định dạng string màu/alpha: &HAABBGGRR, &HBBGGRR&/BBGGRR, #RRGGBB[AA]
 * 
 * Các trường hợp rác trả về {r: 0, g: 0, b: 0, a: 1} (màu đen, alpha 1).
 * @param {string} raw Chuỗi màu đầu vào; nếu trống trả về {r: 0, g: 0, b: 0, a: 1}.
 * @returns {{r: number, g: number, b: number, a: number}} Object đầu ra {r, g, b, a}.
 */
export function parseAegisubToObject(raw) {
	// 1. Chỉ nhận string
	if (typeof raw !== 'string' || raw.trim() === '') return {r: 0, g: 0, b: 0, a: 1};
	/** String sau lọc tạp */
	const numStr = raw.trim();
	let hex8 = 0;
	/** 2. Xử lí trong trường hợp html */
	const html = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(numStr);
	if (html) {
		const h = html[1];
		const r = Number.parseInt(h.slice(0, 2), 16);
		const g = Number.parseInt(h.slice(2, 4), 16);
		const b = Number.parseInt(h.slice(4, 6), 16);
		// Nếu 7 số trở xuống thì alpha = 1 (100%), nếu 8 số trở lên thì tính theo AA
		const a = h.length >= 8 ? Number.parseInt(h.slice(6, 8), 16) / 255 : 1;
		return {r, g, b, a};
	}
	/** 3. Xử lí trong trường hợp &HAABBGGRR; khác thì coi như &HBBGGRR&/BBGGRR fallback rgba(0,0,0,1) */
	const aegisub = /(^&H)?([0-9a-f]+)$/i.exec(numStr);
	// Nếu ko phải thì là định dạng ko hợp lệ, trả về {r: 0, g: 0, b: 0, a: 1}
	if (!aegisub) {
		return {r: 0, g: 0, b: 0, a: 1};
	}
	// Định dạng 8 chữ, lấy 8 chữ cuối
	// Định dạng 6 chữ, lấy 6 chữ cuối, điền FF vào alpha (coi alpha = 1)
	// Chú ý: nếu là 2 chữ, thì ở đây sẽ thành 000000AA (vẫn lấy alpha từ RR = AA)
	// nhưng ở đây RR = AA ko được clamp về 0..1 và đảo (như kênh a thường)
	// hint: chỉ clamp và đảo ở hexObjectToAlpha
	hex8 = aegisub[2].slice(numStr.startsWith('&H') ? -8 : -6).padStart(8, '0');
	// Hint: xử lí tag \*a, \*c sẽ phải xóa &H đầu và & cuối: &HBBGGRR& => BBGGRR.
	const a = Number.parseInt(hex8.slice(0, 2), 16);
	const b = Number.parseInt(hex8.slice(2, 4), 16);
	const g = Number.parseInt(hex8.slice(4, 6), 16);
	const r = Number.parseInt(hex8.slice(6, 8), 16);
	return {r, g, b, a};
}
/** [Manual edit] Chuyển đổi màu từ {r,g,b} sang định dạng "r g b" cho CSS
 * @param {{r: number, g: number, b: number}} raw
 * @returns {string} Chuỗi "r g b" hoặc "0 0 0" nếu đầu vào không hợp lệ
 */
export function hexObjectToRgbFormat(raw) {
    if (raw == null || typeof raw !== 'object') return `0 0 0`;
    const { r, g, b } = raw;
    if (![r, g, b].every(Number.isFinite)) return `0 0 0`;
    return `${r} ${g} ${b}`;
}
/** [arena.ai] Chuyển alpha thô từ Aegisub (0..255 trong suốt) sang CSS (0 trong suốt..1) 
 * @param {number} raw 0..255 (chặn 2 đầu trong hàm này)
 * @returns {number} 0..1 (hoặc 1 nếu đầu vào lỗi)
 */
export function hexObjectToAlpha(raw) {
	if (!Number.isFinite(raw)) return 1;
	return (255 - Math.min(Math.max(raw, 0), 255)) / 255;
}
/** [Manual edit] Cụm xử lí màu từ Aegisub thành object {color, alpha} cho styleToCss trong parser
 * 
 * Chú ý: nếu channel lỗi thì sẽ trả về 0, và chèn --color0, --alpha0 vào object.
 * @param {string|number} channel Kênh màu/alpha
 * @param {string} raw Đầu vào chuẩn Aegisub. Xem utils.parseAegisubToObject
 * @returns {{
 *   '--color0'?: string, '--alpha0'?: number,
 *   '--color1'?: string, '--alpha1'?: number,
 *   '--color2'?: string, '--alpha2'?: number,
 *   '--color3'?: string, '--alpha3'?: number,
 *   '--color4'?: string, '--alpha4'?: number
 * }} Đầu ra object {color, alpha} theo channel (chỉ 2 key tương ứng channel, còn lại optional).
 * Xem utils.hexObjectToRgbFormat và utils.hexObjectToAlpha
 */
export function aegisubToCss(channel, raw) {
	const value = parseAegisubToObject(raw);
	const n = Number(channel) || 0;
	return {
		[`--color${n}`]: hexObjectToRgbFormat(value),   // key ĐỘNG: --color1, --color2, ...
		[`--alpha${n}`]: hexObjectToAlpha(value.a),
	};
}
/** [arena.ai] Xử lí chung kiểu viền (bao quanh chữ hoặc hộp) và áp màu (\3c, \3a)
 * @param {number} borderStyle Kiểu viền: 1 (viền chữ), 3 (hộp màu outline), 4 (hộp màu nền).
 * @returns {{
 *   '--border-style': number,
 *   'background-color': string,
 *   '-webkit-text-stroke-color': string
 * }}
 */
export function outlineStyleToCss(borderStyle) {
	const isBoxStyle = borderStyle === 3 || borderStyle === 4;
	const color3 = `rgb(var(--color3, 0 0 0) / var(--alpha3, 1))`;
	const color4 = `rgb(var(--color4, 0 0 0) / var(--alpha4, 1))`;
	return {
		'--border-style': borderStyle,
		'background-color': borderStyle === 3 ? color3 : borderStyle === 4 ? color4 : 'transparent',
		'-webkit-text-stroke-color': isBoxStyle ? 'transparent' : color3,
	};
}
/** [arena.ai] Chuyển giá trị đậm (style.bold hoặc \b) sang font-weight CSS.
 *
 * Ánh xạ theo ngữ nghĩa ASS của \b (như libass, hoặc học lỏm weizhenye/ASS):
 * - style.bold (boolean, ĐÃ chuẩn hóa): true → '700', false → '400'.
 * - tag \b (number): 0 → '400' (tắt), 1 → '700' (bật),
 *   số khác → giữ nguyên trọng số (\b300 → '300', hợp variable font).
 *
 * Rác / undefined / âm → '400' (coi như normal). Lưu ý: field Bold THÔ của ASS
 * là 0/-1 — phải chuẩn hóa về boolean TRƯỚC khi gọi (validateAndNormalizeStyle
 * đã làm); hàm này KHÔNG hiểu -1 là đậm (âm → '400').
 *
 * @param {boolean|number} b Giá trị đậm: boolean (style.bold) hoặc số của \b.
 * @returns {string} font-weight CSS: '400' | '700' | '<trọng số>'.
 */
export function boldToWeight(b) {
	const n = b === true ? 1 : b === false ? 0 : Number(b);
	if (!Number.isFinite(n) || n < 0) return '400';
	if (n === 0) return '400';
	if (n === 1) return '700';
	return String(n);
}
/** [Manual edit] Xử lí chung \u, \s trong thuộc tính decoration của CSS
 * @param {boolean} underline 
 * @param {boolean} strikeOut
 * @returns {string}
 */
export function decorationToCss(underline, strikeOut) {
	return [underline ? 'underline' : '', strikeOut ? 'line-through' : '']
		.filter(Boolean).join(' ') || 'none';
}

// Chú ý: tạm thời để luôn bật drop-shadow và blur. Sau này khi viết xong thì sẽ tối ưu sau.
/** [arena.ai] Xử lí shadow và blur trong filter CSS.
 * Theo hướng gán cứng các biến đầu "--" của CSS
 * Do đó chỉ cần điều khiển tag theo các biến đó.
 * @returns {string} filter CSS: 'drop-shadow(...) blur(...)'
 */
export function shadBlurToCss() {
	return [
		'drop-shadow(' +
			'calc(var(--shadow-x, 0) / var(--shadow-res-x) * 100cqw) ' +
			'calc(var(--shadow-y, 0) / var(--shadow-res-y) * 100cqh) ' +
			'rgb(var(--color4, 0 0 0) / ' +
				'calc(var(--alpha4, 1) * sign(max(' +
					'var(--shadow-x, 0), -1 * var(--shadow-x, 0), ' +
					'var(--shadow-y, 0), -1 * var(--shadow-y, 0)' +
				')))' +
			')' +
		')',
		'blur(calc(var(--blur, 0) / var(--blur-res-y) * 100cqh))',
	].join(' ');
}
/** [Manual edit] Chuẩn hóa ASS alignment và trả về vị trí tương đối của anchor.
 * - horizontal: 0 = left, 0.5 = center, 1 = right
 * - vertical: 0 = top, 0.5 = middle, 1 = bottom
 *
 * @param {number|string} value Dữ liệu từ alignment của style hoặc \an
 * @return {{
 *   an: number,
 *   horizontal: number,
 *   vertical: number
 * }}
 */
export function resolveAlignment(value) {
	let an = Number(value);
	if (!Number.isInteger(an) || an < 1 || an > 9) an = 5;
	const column = (an - 1) % 3;        // 0 left, 1 center, 2 right
	const row = Math.floor((an - 1) / 3); // 0 bottom, 1 middle, 2 top
	const horizontal = column / 2;
	const vertical = 1 - row / 2;
	return {
		// Để debug, chắc thế?
		an, 
		// Tỉ lệ tính từ left / top.
		horizontal, // 0, 0.5, 1
		vertical, // 1, 0.5, 0
	};
}
/** [Manual edit] Chuyển đổi default alignment/style margin sang CSS.
 * 
 * Trình tự áp dụng tag override 2.2: \an (override/style-based) -> \pos hoặc \move (lấy đầu) -> \org
 * 
 * Chú ý: origin là của lineSub, của segmentSub cần xử lí riêng.
 * @param {parsedDataFormat.style} style
 * @param {number} playResX
 * @param {number} playResY
 * @return {{
 *   left: string,
 *   top: string,
 *   '--align-x': number,
 *   '--align-y': number,
 *   '--origin-delta-x': number,
 *   '--origin-delta-y': number,
 *   '--origin': string,
 *   'max-width': string,
 *   translate: string
 * }}
 */
export function alignmentToCss(style, playResX, playResY) {
	const px = Number(playResX);
	const py = Number(playResY);
	// if (!Number.isFinite(px) || px <= 0) throw new RangeError(`Invalid PlayResX: ${playResX}`);
	// if (!Number.isFinite(py) || py <= 0) throw new RangeError(`Invalid PlayResY: ${playResY}`);
	const marginValue = (value) => {
		const n = Number(value);
		return Number.isInteger(n) && n >= 0 ? n : 0;
	};
	const marginLPct = marginValue(style.marginL) / px * 100;
	const marginRPct = marginValue(style.marginR) / px * 100;
	const marginVPct = marginValue(style.marginV) / py * 100;
	const alignment = resolveAlignment(style.alignment);
	const safeWidthPct = 100 - marginLPct - marginRPct;
	// x=0: MarginL
	// x=.5: center của safe area
	// x=1: 100cqw - MarginR
	const leftPct = marginLPct + safeWidthPct * alignment.horizontal;
	// y=1: 100cqh - MarginV
	// y=.5: 50cqh
	// y=0: MarginV
	const topPct = (marginVPct + (100 - marginVPct * 2) * alignment.vertical);
	return {
		left: `${leftPct}cqw`,	// \pos, \move sẽ override chỗ này, \org phải đọc chỗ này
		top: `${topPct}cqh`,	// \pos, \move sẽ override chỗ này, \org phải đọc chỗ này
		'--align-x': alignment.horizontal,
		'--align-y': alignment.vertical,
		// Hướng dẫn: trong segment, \org sẽ override 2 biến như thế này.
		// origin-delta phải tính chênh lệch giữa dữ liệu thô (\org) và vị trí của segment.
		'--origin-delta-x': 0,
		'--origin-delta-y': 0,
		// Lưu lại cách xử lí origin cho segment. 
		// Chú ý: parent của lineSub (khung sub) phải có thuộc tính "container-type: size;" 
		// để segment dùng cqw/cqh chuẩn
		'--origin': [
			`calc(var(--align-x) * 100% + var(--origin-delta-x) * 100cqw)`,
			`calc(var(--align-y) * 100% + var(--origin-delta-y) * 100cqh)`,
		].join(' '),
		// width: 'fit-content', // đưa vào globalCss.
		'max-width': `calc(100cqw - ${marginLPct}cqw - ${marginRPct}cqw)`,
		translate: [
			`calc(var(--align-x) * -100%)`,
			`calc(var(--align-y) * -100%)`,
		].join(' '),	// \an sẽ override chỗ này
		// Các tag \an, \pos, \move, \org đều là tag của toàn line (2.2, 2.1).
		// clip sẽ thêm độc lập vào lineSub riêng.
	};
}
/** [Manual edit] Các thuộc tính cố định cho node CSS.
 * 
 * Chú ý: đã khóa wrapStyle = 2 (ko có tính năng tự động xuống dòng)
 */
export const globalCss = {
	/** Giữ các node ko gây ảnh hưởng đến flow của trang */
	'position': 'absolute',
	/** Ghi thay cho xử lí alignment */
	'width': 'fit-content',
	/** Không có tính năng tự động xuống dòng (để đổi lấy tính năng xoay \fr*) */
	'white-space': 'pre',
		// 'white-space': (wrapStyle === 2 ? 'pre' : 'pre-wrap'), // WrapStyle 2: không word wrap
		// 'word-break': 'keep-all',
		// 'overflow-wrap': 'break-word',
		// 'text-wrap': (wrapStyle === 3 ? 'balance' : wrapStyle === 1 ? 'wrap' : 'pretty'),
	/** Khóa paint-order cho mọi borderStyle. */
	'paint-order': 'stroke fill markers', 
};
/** [Manual edit] Xử lí chung \fr*, \fsc* trong thuộc tính transform của CSS.
 * 
 * Thứ tự trong thuộc tính: 
 * perspective -> rotateY -> rotateX -> rotateZ -> scaleX -> scaleY -> matrix (skewX/Y) 
 * 
 * (CSS đọc từ phải sang trái, nên scaleY xử lí trước)
 * @param {number} scaleX đơn vị %
 * @param {number} scaleY đơn vị %
 * @param {number} angleX đơn vị deg
 * @param {number} angleY đơn vị deg
 * @param {number} angleZ đơn vị deg
 * @param {number} skewX đơn vị số (trực tiếp từ tag \fax)
 * @param {number} skewY đơn vị số (trực tiếp từ tag \fay)
 * @param {number} layoutResY đơn vị px, dùng để tính perspective (layoutRes)
 * @returns {{transform?: string}} Object CSS rỗng khi mọi transform là identity.
 */
export function scaleAngleToCss(scaleX, scaleY, angleX, angleY, angleZ, skewX, skewY, layoutResY) {
	const parts = [];
	const fscx = Number(scaleX);
	const fscy = Number(scaleY);
	const frx = Number(angleX);
	const fry = Number(angleY);
	const frz = Number(angleZ);
	const fax = Number(skewX);
	const fay = Number(skewY);
	if ((Number.isFinite(frx) && frx !== 0) || (Number.isFinite(fry) && fry !== 0)) {
		const perspective = 312.5 / Number(layoutResY) * 100;
		if (Number.isFinite(perspective) && perspective > 0) {
			parts.push(`perspective(${perspective}cqh)`);
		}
	}
	if (Number.isFinite(fry) && fry !== 0) {
		parts.push(`rotateY(${-fry}deg)`);
	}
	if (Number.isFinite(frx) && frx !== 0) {
		parts.push(`rotateX(${-frx}deg)`);
	}
	if (Number.isFinite(frz) && frz !== 0) {
		parts.push(`rotateZ(${-frz}deg)`);
	}
	if (Number.isFinite(fscx) && fscx !== 100) {
		parts.push(`scaleX(${fscx/100})`);
	}
	if (Number.isFinite(fscy) && fscy !== 100) {
		parts.push(`scaleY(${fscy/100})`);
	}
	if ((Number.isFinite(fax) && fax) || (Number.isFinite(fay) && fay)) {
		parts.push(
			`matrix(1, ${Number.isFinite(fay) ? fay : 0}, ${Number.isFinite(fax) ? fax : 0}, 1, 0, 0)`,
		);
	}
	return parts.length > 0
		? { transform: parts.join(' ') }
		: {};

}
/** [Manual edit] Xử lí chung \bord (ko hỗ trợ \*bord), \*shad cho CSS.
 * @param {number} outlineWidth px (\bord)
 * @param {number} playResY px
 * @param {number} layoutResY px
 * @param {boolean} [ScaledBorderAndShadow=false] Nếu true, dùng playResY; nếu không, dùng layoutResY.
 * @returns {{'-webkit-text-stroke-width': string, padding: string, margin: string}}
 */
export function outlineWidthToCss(outlineWidth, playResY, layoutResY, ScaledBorderAndShadow) {
	const scaledWidth = outlineWidth / (ScaledBorderAndShadow ? playResY : layoutResY);
	return {
		'-webkit-text-stroke-width': `calc(${scaledWidth} * 2 * 100cqh)`,
		'padding': `calc(${scaledWidth} * 100cqh)`,
		'margin': `calc(${scaledWidth} * 100cqh)`,
	}
}

/** [arena.ai] Tách phần tham số của tag màu/alpha thành [hex, after].
 *
 * Giống cách libass (`while (*str == '&' || *str == 'H') ++str; strtoll(..., 16)`) và
 * VSFilter (`CStringW::Trim(L"&H")` + `wcstol(..., 16)`) đọc tham số: bỏ prefix `&`/`H`,
 * chấp nhận `0x`, bỏ khoảng trắng đầu, rồi lấy **dãy chữ số hex đầu tiên**; phần còn lại
 * là rác phía sau (bỏ qua khi parse màu).
 *
 * - `hex === ''` và `after === ''` → tag không có tham số (reset về style).
 * - `hex === ''` và `after !== ''` → có tham số nhưng không có chữ số hex (C parse ra 0).
 * @param {string|undefined} raw Tham số thô của tag (phần sau `\1c`, `\alpha`...).
 * @returns {[string, string]} `[hex, after]`
 */
export function splitColorArg(raw) {
	const [, hex, after] = /^[&H]*(?:0[xX](?=[0-9a-fA-F]))?\s*([0-9a-fA-F]*)([\s\S]*)$/
		.exec((raw ?? '').trim());
	return [hex, after];
}

/** [Manual edit] Xử lí tag \<1-4><c/a><value> 
 * Đoạn áp dụng với các tag màu \1c, \2c, \3c, \4c và alpha \1a, \2a, \3a, \4a
 * Chú ý: ko nhận \c, \a; 
 * tag \alpha chỉnh cả 4 --alpha của segment cùng lúc => đoạn sau
 * khác so với \fad và \fade chỉnh opacity cả line; và khác với opacity (cộng dồn với rgba) của segment
 * @param {string} tag Tag raw đơn.
 * @param {parsedDataFormat.tagOverrideControls} context Delta hoặc target của \t.
 * @param {{
 * 	lineSub: parsedDataFormat.lineSubCss, 
 * 	segmentSub: parsedDataFormat.segmentSubCss
 * }} styleRef Style dòng, dùng để lấy giá trị fallback khi cần.
 * @returns {boolean} Tag thuộc nhóm này (kể cả khi giá trị không hợp lệ).
 */
export function tagColorAlpha(tag, context) {
	const colorAlphaMatch = /^\\([1-4])([ac])(.*)$/.exec(tag);
	if (colorAlphaMatch) {
		const channel = utils.parseClampedNum(true, Number(colorAlphaMatch[1]), 1, 1, 4); // kênh 1..4
		const kind = colorAlphaMatch[2]; // Loại 'c' | 'a'
		const key = `--${kind=='c' ? 'color' : 'alpha'}${channel}`;
		const [hex, after] = utils.splitColorArg(colorAlphaMatch[3]);
		if (hex !== '') {
			const value = utils.parseAegisubToObject(hex);
			context[key] = kind == 'c' ?
				utils.hexObjectToRgbFormat(value) : 
				utils.hexObjectToAlpha(value.r);
		} else if (after === '') {
			// reset kênh đang xét về style (ko đụng kênh còn lại).
			context[key] = 'reset';
		} else {
			// Chỉ trả (màu đen | alpha đục) khi hex trống mà có đoạn đằng sau (vd: \1c&H&ggg; \1cttt):
			// C parse "ggg" thất bại -> 0, mà AA = 00 và BBGGRR = 000000.
			context[key] = kind == 'c' ? '0 0 0' : 1;
		}
		return true;
	}
	return false;
}

/** [Manual edit] Xử lí tag \<alpha><value> 
 * Đoạn áp dụng với tag \alpha: cùng logic đoạn 2 nhưng lặp cả 4 kênh alpha.
 * Không đụng --colorN (giống libass: chỉ change_alpha(&state->c[i], ...)).
 * @param {string} tag Tag raw đơn.
 * @param {parsedDataFormat.tagOverrideControls} context Delta hoặc target của \t.
 * @param {{
 * 	lineSub: parsedDataFormat.lineSubCss, 
 * 	segmentSub: parsedDataFormat.segmentSubCss
 * }} styleRef Style dòng, dùng để lấy giá trị fallback khi cần.
 * @returns {boolean} Tag thuộc nhóm này (kể cả khi giá trị không hợp lệ).
 */
export function tagMasterAlpha(tag, context) {
	const alphaMasterMatch = /^\\alpha(.*)$/.exec(tag);
	if (alphaMasterMatch) {
		const [hex, after] = splitColorArg(alphaMasterMatch[1]);
		/** Giá trị alpha cho cả 4 kênh; null = reset về style (mỗi kênh 1 giá trị riêng). */
		let value = null;
		if (hex !== '') value = utils.hexObjectToAlpha(utils.parseAegisubToObject(hex).r);
		else if (after !== '') value = 1; // \alpha&H&ggg -> C parse ra 0 -> AA = 00 -> đục
		for (let n = 1; n <= 4; n++) {
			const key = `--alpha${n}`;
			if (value !== null) {
				context[key] = value;
				continue;
			}
			// Reset: \alpha (ko arg) đưa cả 4 kênh về alpha của style.
			context[key] = 'reset';
		}
		return true;
	}
}

/** [Manual edit] Xử lí tag \fsp<value> */
/** Đọc tham số số của tag: rỗng là reset, số lỗi là 0.
 * @param {string} raw Phần sau tên tag.
 * @returns {number|'reset'}
 */
function parseTagNumber(raw) {
	let argument = raw;
	const open = raw.indexOf('(');
	const close = raw.indexOf(')');

	if (open !== -1 && (close === -1 || open < close)) {
		// Có ngoặc mở: ưu tiên tham số đầu tiên không rỗng trong ngoặc.
		// Không có ngoặc đóng thì đọc đến hết chuỗi: "(3" → 3.
		const inside = raw.slice(open + 1, close === -1 ? undefined : close);
		// Ngoặc rỗng thì dùng phần trước ngoặc: "2()" → 2, "()" → reset.
		argument = inside.split(',').find(part => part.trim() !== '') ?? raw.slice(0, open);
	} else if (close !== -1) {
		// Chỉ có ngoặc đóng: đọc phần trước nó, ví dụ "3)" → 3, ")" → reset.
		argument = raw.slice(0, close).split(',').find(part => part.trim() !== '') ?? '';
	}

	// Không có tham số là reset; có tham số nhưng không đọc được số là 0.
	if (argument.trim() === '') return 'reset';
	const value = Number.parseFloat(argument);
	return Number.isFinite(value) ? value : 0;
}

/** Xử lí tag \fsp; 'reset' là tín hiệu tạm, hàm cha phải xử lí.
 * @param {string} tag Tag raw đơn.
 * @param {Object<string, number|'reset'>} context
 * @returns {boolean} true nếu tag thuộc nhóm này.
 */
export function tagFsp(tag, context) {
	const match = /^\\fsp([\s\S]*)$/.exec(tag);
	if (!match) return false;
	context['--spacing'] = parseTagNumber(match[1]);
	return true;
}

/** Xử lí tag \fscx và \fscy.
 * Giữ nguyên giá trị âm: phải clamp sau khi nội suy nếu nằm trong \t.
 * 'reset' là tín hiệu tạm, hàm cha phải xử lí.
 * @param {string} tag Tag raw đơn.
 * @param {Object<string, number|'reset'>} context
 * @returns {boolean} true nếu tag thuộc nhóm này.
 */
export function tagFscXY(tag, context) {
	const match = /^\\fsc([xy])([\s\S]*)$/.exec(tag);
	if (!match) return false;
	const key = match[1] === 'x' ? '--scale-x' : '--scale-y';
	context[key] = parseTagNumber(match[2]);
	return true;
}

/** Xử lí \fsc: reset cả hai trục, kể cả khi có tham số theo sau.
 * \fscx và \fscy do tagFscXY xử lí.
 * @param {string} tag Tag raw đơn.
 * @param {Object<string, number|'reset'>} context
 * @returns {boolean}
 */
export function tagFsc(tag, context) {
	if (!/^\\fsc(?![xy])/.test(tag)) return false;
	context['--scale-x'] = 'reset';
	context['--scale-y'] = 'reset';
	return true;
}

/** Xử lí \blur; giới hạn giá trị thuộc trách nhiệm bước áp dụng/nội suy.
 * @param {string} tag Tag raw đơn.
 * @param {Object<string, number|'reset'>} context
 * @returns {boolean}
 */
export function tagBlur(tag, context) {
	const match = /^\\blur([\s\S]*)$/.exec(tag);
	if (!match) return false;
	context['--blur'] = parseTagNumber(match[1]);
	return true;
}

/** Xử lí \fax và \fay.
 * @param {string} tag Tag raw đơn.
 * @param {Object<string, number|'reset'>} context
 * @returns {boolean}
 */
export function tagFaXY(tag, context) {
	const match = /^\\fa([xy])([\s\S]*)$/.exec(tag);
	if (!match) return false;
	const key = match[1] === 'x' ? '--skew-x' : '--skew-y';
	context[key] = parseTagNumber(match[2]);
	return true;
}

/** Xử lí \frx, \fry, \frz và \fr (bí danh của \frz).
 * @param {string} tag Tag raw đơn.
 * @param {Object<string, number|'reset'>} context
 * @returns {boolean}
 */
export function tagFr(tag, context) {
	const match = /^\\fr([xyz]?)([\s\S]*)$/.exec(tag);
	if (!match) return false;
	const axis = match[1] || 'z';
	context[`--angle-${axis}`] = parseTagNumber(match[2]);
	return true;
}

/** Xử lí \bord; giá trị âm được giữ đến bước áp dụng/nội suy.
 * @param {string} tag Tag raw đơn.
 * @param {Object<string, number|'reset'>} context
 * @returns {boolean}
 */
export function tagBord(tag, context) {
	const match = /^\\bord([\s\S]*)$/.exec(tag);
	if (!match) return false;
	context['--outline'] = parseTagNumber(match[1]);
	return true;
}

/** Xử lí \shad, \xshad và \yshad.
 * Giữ giá trị thô: \shad cần clamp sau nội suy, còn \xshad/\yshad cho phép âm.
 * @param {string} tag Tag raw đơn.
 * @param {Object<string, number|'reset'>} context
 * @returns {boolean}
 */
export function tagShad(tag, context) {
	const match = /^\\([xy]?)shad([\s\S]*)$/.exec(tag);
	if (!match) return false;
	const value = parseTagNumber(match[2]);
	if (match[1] !== 'y') context['--shadow-x'] = value;
	if (match[1] !== 'x') context['--shadow-y'] = value;
	return true;
}

/**
 * Renderer: \fscx/\fscy, \bord, \blur và \shad giữ giá trị thô ở đây.
 * Khi hiển thị, nội suy theo \t trước rồi clamp kết quả về tối thiểu 0;
 * ngoài \t thì clamp khi áp dụng. Không clamp target trước khi nội suy.
 * CSS transform scale không tự clamp số âm; cần thực hiện clamp ở renderer
 * hoặc trong CSS, với điều kiện clamp được áp dụng sau nội suy ở mỗi frame.
 * \shad clamp cả hai trục, còn \xshad/\yshad được phép âm: bước xử lí
 * phải giữ thông tin tag gốc để phân biệt. Libass giới hạn blur tối đa 100,
 * còn xy-VSFilter không giới hạn tối đa ở nhánh xử lí tag; chưa chốt mức tối đa.
 */
