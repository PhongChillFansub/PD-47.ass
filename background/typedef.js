// v0.1.0 17dec26
/** @namespace parsedDataFormat */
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
 * @property {Object<string, parsedDataFormat.styleCss>} styleCss định dạng các style thành CSS; key trùng với styles (tra theo tên style, không theo chỉ số)
 * @property {Array<parsedDataFormat.lineCss>} lineCss mỗi phần tử lineCss cùng chỉ số với events.
 */
/** [Manual edit] Định nghĩa/chú thích parsedData.styleCss
 * @typedef {{
 *   lineSub: parsedDataFormat.lineSubCss;
 *   segmentSub: parsedDataFormat.segmentSubCss;
 * }} parsedDataFormat.styleCss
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
 * @property {string} raw Chuỗi dòng `Dialogue:...` (chú ý: ko ghép nối với line dưới nếu bị cắt thủ công)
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
 * @typedef {typeof import('./utils.js').globalCss & ReturnType<typeof utils.alignmentToCss>} parsedDataFormat.lineSubCss
 * Ghép thuộc tính từ utils.globalCss và utils.alignmentToCss (2.2). to-do: clip (2.1)?
 * 
 * Đo bằng cqw/cqh để giảm khối lượng tính.
 */
/** [Manual edit] Định nghĩa/chú thích các thuộc tính trực tiếp trong segmentSubCss
 * (Từ "segment" ở đây là đơn vị CSS của renderer, KHÔNG liên quan tới tên cũ "segment → base"
 * của tokenizer — hai khái niệm khác nhau, không nhầm lẫn, không gộp.)
 * RUỘT CHỮ của một segment = một đoạn chữ bên trong lineSub, là đơn vị nhỏ nhất mà tag CỤC BỘ
 * tác động: 2.4 (layout cục bộ) và 2.3 (trang trí).
 * styleParsedToCss dựng bộ GỐC của style; mỗi tag cục bộ chỉ tạo một segment mới ghi đè vài key
 * (bằng delta, xem lineCss[line index in sub file].base[index segment in line].delta).
 * Kèm bộ CSS variables giữ SỐ LIỆU THÔ để tag override và renderer đọc lại mà không phải parse ngược CSS.
 * @typedef {{
 *   'display': string, // 'inline-block' — segment là transformable box và không auto-wrap.
 *   '--base-style-name': string, // tên style gốc để \r rỗng reset.
 *   '--style-name': string, // tên style hiệu dụng, để \r<name> đổi style.
 *   '--font-name': string, // tên font thô từ style.fontName / \fn.
 *   'font-family': string, // 'var(--font-name), sans-serif'.
 *   '--font-size': number, // cỡ chữ thô theo PlayRes từ style.fontSize / \fs.
 *   '--css-resize': number, // hệ số renderer quy đổi font VSFilter → CSS, ban đầu là 1.
 *   'font-size': string, // cỡ chữ CSS theo cqh.
 *   'line-height': string, // chiều cao dòng CSS theo cqh.
 *   '--color1'?: string, // màu chữ từ style.primaryColour / \1c.
 *   '--alpha1'?: number, // alpha chữ từ \1a.
 *   'color'?: string, // 'var(--color1)'.
 *   '--color2'?: string, // màu chữ kara từ style.secondaryColour / \2c.
 *   '--alpha2'?: number, // alpha chữ kara từ \2a.
 *   '--color3'?: string, // màu viền từ style.outlineColour / \3c.
 *   '--alpha3'?: number, // alpha viền từ \3a.
 *   '--border-style': number, // BorderStyle hiệu dụng.
 *   '--color4'?: string, // màu bóng chữ từ style.backColour / \4c.
 *   '--alpha4'?: number, // alpha bóng chữ từ \4a.
 *   'background-color': string, // do outlineStyleToCss() route paint theo BorderStyle.
 *   '-webkit-text-stroke-color': string, // do outlineStyleToCss() route paint theo BorderStyle.
 *   'font-weight': string, // '400' | '700' | '<weight>' từ style.bold / \b.
 *   'font-style': string, // 'italic' | 'normal' từ style.italic / \i.
 *   '--underline': boolean, // trạng thái thô của \u.
 *   '--strike-out': boolean, // trạng thái thô của \s.
 *   'text-decoration': string, // 'underline' | 'line-through' | cả hai | 'none'.
 *   '--spacing': number, // khoảng cách chữ thô theo PlayRes từ style.spacing / \fsp.
 *   'letter-spacing': string, // khoảng cách chữ CSS theo cqw.
 *   '--outline': number, // độ dày \bord thô.
 *   '-webkit-text-stroke-width': string, // độ dày stroke CSS do outlineWidthToCss() tạo.
 *   'padding': string, // độ nở box / geometry CSS do outlineWidthToCss() tạo.
 *   'margin': string, // bù geometry CSS do outlineWidthToCss() tạo.
 *   '--shadow-x': number, // offset shadow X thô.
 *   '--shadow-y': number, // offset shadow Y thô.
 *   '--blur': number, // blur
 *   '--shadow-res-x': number, // chỉ để tính toán utils.shadBlurToCss
 *   '--shadow-res-y': number, // chỉ để tính toán utils.shadBlurToCss
 *   '--blur-res-y': number, // chỉ để tính toán utils.shadBlurToCss
 *   'filter': string, // drop-shadow(...) và/hoặc blur(...).
 *   '--inline-fx': string, // tên hiệu ứng inline của \-; parser không diễn giải.
 *   '--scale-x': number, // scale X thô (%) từ style.scaleX / \fscx.
 *   '--scale-y': number, // scale Y thô (%) từ style.scaleY / \fscy.
 *   '--angle-x': number, // góc X thô (deg) từ \frx.
 *   '--angle-y': number, // góc Y thô (deg) từ \fry.
 *   '--angle-z': number, // góc Z thô (deg) từ style.angle / \frz / \fr.
 *   '--skew-x': number, // lưu dữ liệu của \fax
 *   '--skew-y': number, // lưu dữ liệu của \fay
 *   'transform'?: string // chuỗi perspective → fry → frx → frz → scale do scaleAngleToCss() tạo; chỉ có khi khác identity.
 * }} parsedDataFormat.segmentSubCssIndependentProperties
 */
// /** [Manual edit] Định nghĩa/chú thích các thuộc tính trực tiếp trong segmentSubCss
//  * @typedef {object} parsedDataFormat.segmentSubCssIndependentProperties
//  * (Từ "segment" ở đây là đơn vị CSS của renderer, KHÔNG liên quan tới tên cũ "segment → base"
//  * của tokenizer — hai khái niệm khác nhau, không nhầm lẫn, không gộp.)
//  * RUỘT CHỮ của một segment = một đoạn chữ bên trong lineSub, là đơn vị nhỏ nhất mà tag CỤC BỘ
//  * tác động: 2.4 (layout cục bộ) và 2.3 (trang trí).
//  * styleParsedToCss dựng bộ GỐC của style; mỗi tag cục bộ chỉ tạo một segment mới ghi đè vài key
//  * (bằng delta, xem lineCss[line index in sub file].base[index segment in line].delta).
//  * Kèm bộ CSS variables giữ SỐ LIỆU THÔ để tag override và renderer đọc lại mà không phải parse ngược CSS.
//  * @property {string} display 'inline-block' — segment là transformable box và không auto-wrap.
//  * @property {string} ['--base-style-name'] tên style gốc để \r rỗng reset.
//  * @property {string} ['--style-name'] tên style hiệu dụng, để \r<name> đổi style.
//  * @property {string} ['--font-name'] tên font thô từ style.fontName / \fn.
//  * @property {string} ['font-family'] 'var(--font-name), sans-serif'.
//  * @property {number} ['--font-size'] cỡ chữ thô theo PlayRes từ style.fontSize / \fs.
//  * @property {number} ['--css-resize'] hệ số renderer quy đổi font VSFilter → CSS, ban đầu là 1.
//  * @property {string} ['font-size'] cỡ chữ CSS theo cqh.
//  * @property {string} ['line-height'] chiều cao dòng CSS theo cqh.
//  * @property {string} ['--color1'] màu chữ từ style.primaryColour / \1c.
//  * @property {number} ['--alpha1'] alpha chữ từ \1a.
//  * @property {string} color 'var(--color1)'.
//  * @property {string} ['--color2'] màu chữ kara từ style.secondaryColour / \2c.
//  * @property {number} ['--alpha2'] alpha chữ kara từ \2a.
//  * @property {string} ['--color3'] màu viền từ style.outlineColour / \3c.
//  * @property {number} ['--alpha3'] alpha viền từ \3a.
//  * @property {number} ['--border-style'] BorderStyle hiệu dụng.
//  * @property {string} ['--color4'] màu bóng chữ từ style.backColour / \4c.
//  * @property {number} ['--alpha4'] alpha bóng chữ từ \4a.
//  * @property {string} ['background-color'] do outlineStyleToCss() route paint theo BorderStyle.
//  * @property {string} ['-webkit-text-stroke-color'] do outlineStyleToCss() route paint theo BorderStyle.
//  * @property {string} ['font-weight'] '400' | '700' | '<weight>' từ style.bold / \b.
//  * @property {string} ['font-style'] 'italic' | 'normal' từ style.italic / \i.
//  * @property {boolean} ['--underline'] trạng thái thô của \u.
//  * @property {boolean} ['--strike-out'] trạng thái thô của \s.
//  * @property {string} ['text-decoration'] 'underline' | 'line-through' | cả hai | 'none'.
//  * @property {number} ['--spacing'] khoảng cách chữ thô theo PlayRes từ style.spacing / \fsp.
//  * @property {string} ['letter-spacing'] khoảng cách chữ CSS theo cqw.
//  * @property {number} ['--outline'] độ dày \bord thô.
//  * @property {string} ['-webkit-text-stroke-width'] độ dày stroke CSS do outlineWidthToCss() tạo.
//  * @property {string} padding độ nở box / geometry CSS do outlineWidthToCss() tạo.
//  * @property {string} margin bù geometry CSS do outlineWidthToCss() tạo.
//  * @property {number} ['--shadow-x'] offset shadow X thô.
//  * @property {number} ['--shadow-y'] offset shadow Y thô.
//  * @property {string} ['--blur'] blur CSS, style gốc là '0px'.
//  * @property {string} filter drop-shadow(...) và/hoặc blur(...).
//  * @property {string} ['--inline-fx'] tên hiệu ứng inline của \-; parser không diễn giải.
//  * @property {number} ['--scale-x'] scale X thô (%) từ style.scaleX / \fscx.
//  * @property {number} ['--scale-y'] scale Y thô (%) từ style.scaleY / \fscy.
//  * @property {number} ['--angle-x'] góc X thô (deg) từ \frx.
//  * @property {number} ['--angle-y'] góc Y thô (deg) từ \fry.
//  * @property {number} ['--angle-z'] góc Z thô (deg) từ style.angle / \frz / \fr.
//  * @property {string} [transform] chuỗi perspective → fry → frx → frz → scale do scaleAngleToCss() tạo;
//  *   chỉ có khi khác identity. transform-origin được renderer tính sau layout cho từng segment.
//  */
/** [arena.ai] Định nghĩa/chú thích segmentSubCss 
 * @typedef {parsedDataFormat.segmentSubCssIndependentProperties
 *   & ReturnType<typeof import('./utils.js').outlineStyleToCss>
 *   & ReturnType<typeof import('./utils.js').outlineWidthToCss>
 *   & ReturnType<typeof import('./utils.js').scaleAngleToCss>
 *   & {
 *     'font-weight': ReturnType<typeof import('./utils.js').boldToWeight>,
 *     'text-decoration': ReturnType<typeof import('./utils.js').decorationToCss>,
 *     filter: ReturnType<typeof import('./utils.js').shadBlurToCss>
 *   }
 * } parsedDataFormat.segmentSubCss
 * Gồm các thuộc tính độc lập và cụm thuộc tính (do các hàm utils xử lí) cho segment 
 * 
 * (tương đương tag 2.4, 2.3)
 */
/** [Manual edit] Định nghĩa/chú thích cấu trúc baseRaw 
 * (đầu ra hàm processLineText/đầu vào "base" của classify)
 * @typedef {object} parsedDataFormat.baseRaw
 * @property {parsedDataFormat.baseRawTag[]} tags Các tag đơn tách từ (các) tag token liền trước text, raw nguyên văn (vd: "\\fs30", "\\c&HFF&").
 * Tags này giữ nguyên để kiểm tra/debug sau này.
 * @property {string} text Nội dung text đi kèm (nguyên văn, CHƯA unescape \{ \} trở thành {} cho hiển thị,
 * cái này để renderer làm sau).
 */
/** [Manual edit] Định nghĩa/chú thích cấu trúc các con trong array baseRaw.tags 
 * @typedef {string} parsedDataFormat.baseRawTag Các string tag dạng \<key><value>. VD: "\fs30" thì key = "fs", value = "30"
 * value ko nhất thiết phải là số. Key nếu ko phải tag tồn tại thì trở về "".
 */
/** [Manual edit] Định nghĩa/chú thích cấu trúc lineCss[i] sau xử lí (tagProcess)
 * @typedef {object} parsedDataFormat.lineCss đầu ra của classify
 * @property {Array<parsedDataFormat.baseItem>} base bê nguyên { tags, text } từ đầu vào baseRaw;
 * chỉ thêm { delta?, anim? } khi có tag ghi đè thay đổi nội dung. 
 * @property {parsedDataFormat.lineSubCss} lineSub Ghi các dữ liệu của lineSub. (sẽ ghi clip vào đây).
 * @property {parsedDataFormat.segmentSubCss} segmentSub Ghi các dữ liệu của segmentSub trạng thái đầu line. (chỉ để renderer đọc).
 * @property {Array<parsedDataFormat.clipItem>} clip Dữ liệu của tag clip (có thể khi xử lí xong sẽ đưa vào lineSub).
 */
/** [Manual edit] Định nghĩa/chú thích baseItem trong lineCss[i].base = Array baseItem 
 * @typedef {object} parsedDataFormat.baseItem Đơn vị trong Array base: 1 cụm tag + 1 đoạn text.
 * @property {string[]} tags Các tag đơn tách từ (các) tag token liền trước text, 
 * raw nguyên văn (vd: "\\fs30", "\\c&HFF&").
 * @property {string} text Nội dung text đi kèm (nguyên văn, CHƯA unescape \{ \} — renderer làm sau).
 * (classify KHÔNG xóa tags khi xử lí, renderer/debug vẫn đọc lại được.)
 * @property {parsedDataFormat.tagOverrideControls} [delta] thuộc tính CSS mới do tag ghi đè.
 * @property {parsedDataFormat.baseItemAnim} [anim] thuộc tính CSS cho animation.
 */
/** [Manual edit] Định nghĩa/chú thích baseItem.anim 
 * @typedef {object} parsedDataFormat.baseItemAnim
 * @property {(number|null)} t1 Thời điểm bắt đầu, ms tính từ đầu dòng (Aegisub dùng ms).
 * @property {(number|null)} t2 Thời điểm kết thúc, ms tính từ đầu dòng;
 * @property {(number|null)} easing Số accel thô 
 * (default 1 = linear; >1 nhanh dần, <1 chậm dần).
 * @property {parsedDataFormat.tagOverrideControls} target
 * (các tag khác xử lí trước khi đưa vào)
 */
/** [Manual edit] Định nghĩa/chú thích parsedDataFormat.tagOverrideControls 
 * Là danh sách các biến CSS trong segmentSubCss và lineSubCss mà tagProcess có thể ghi đè.
 * Quy tắc dựa theo trong segmentSubCss và lineSubCss (đọc parser.js)
 * @typedef {object} parsedDataFormat.tagOverrideControls
 * @property {number} [left] \pos, \move điều khiển vị trí (đv cqw).
 * @property {number} [top] \pos, \move điều khiển vị trí (đv cqh).
 * @property {number} ['--align-x'] \an (utils.resolveAlignment).
 * @property {number} ['--align-y'] \an (utils.resolveAlignment).
 * @property {number} ['--origin-delta-x'] Renderer tính origin của từng segment từ origin line và left/top.
 * @property {number} ['--origin-delta-y'] Renderer không sửa --origin của line.
 * @property {string} ['--style-name'] \r điều khiển style.
 * @property {string} ['--font-name'] \fn điều khiển fontName.
 * @property {number} ['--font-size'] \fs điều khiển fontSize.
 * @property {string} ['--color1'] \1c.
 * @property {number} ['--alpha1'] \1a.
 * @property {string} ['--color2'] \2c.
 * @property {number} ['--alpha2'] \2a.
 * @property {string} ['--color3'] \3c.
 * @property {number} ['--alpha3'] \3a.
 * @property {string} ['--color4'] \4c (utils.shadBlurToCss).
 * @property {number} ['--alpha4'] \4a (utils.shadBlurToCss).
 * @property {number} ['--bold'] \b điều khiển bold (utils.boldToWeight).
 * @property {number} ['--italic'] \i điều khiển italic.
 * @property {boolean} ['--underline'] \u điều khiển underline (utils.decorationToCss).
 * @property {boolean} ['--strike-out'] \s điều khiển strikeOut (utils.decorationToCss).
 * @property {number} ['--spacing'] \fsp điều khiển letter-spacing.
 * @property {number} ['--outline'] \bord điều khiển độ dày viền (utils.outlineWidthToCss).
 * @property {number} ['--shadow-x'] \shad điều khiển shadow-x (utils.shadBlurToCss).
 * @property {number} ['--shadow-y'] \shad điều khiển shadow-y (utils.shadBlurToCss).
 * @property {number} ['--blur'] \blur điều khiển blur (utils.shadBlurToCss).
 * @property {string} ['--inline-fx'] \- điều khiển inline-fx.
 * @property {number} ['--scale-x'] \fscx điều khiển scaleX (utils.scaleAngleToCss).
 * @property {number} ['--scale-y'] \fscy điều khiển scaleY (utils.scaleAngleToCss).
 * @property {number} ['--angle-x'] \frx điều khiển angleX (utils.scaleAngleToCss).
 * @property {number} ['--angle-y'] \fry điều khiển angleY (utils.scaleAngleToCss).
 * @property {number} ['--angle-z'] \frz điều khiển angleZ (utils.scaleAngleToCss).
 * @property {number} ['--skew-x'] \fax điều khiển skewX (utils.scaleAngleToCss).
 * @property {number} ['--skew-y'] \fay điều khiển skewY (utils.scaleAngleToCss).
 */
/** [chưa viết] Định nghĩa/chú thích parsedDataFormat.clipItem 
 * @typedef {*} parsedDataFormat.clipItem
 */