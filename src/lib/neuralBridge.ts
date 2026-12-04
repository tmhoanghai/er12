import { AIMode, Language } from "@/types";
import { fmtText, getUiExtras } from "./i18nExtended";

export interface ImplicitVisualIntent {
  preferChart: boolean;
  preferSpreadsheet: boolean;
  preferModel3D?: boolean;
  preferShape2D?: boolean;
  suppressVisuals: boolean;
  reason:
    | 'code_or_folder'
    | 'explicit_or_implicit_math_data'
    | 'explicit_or_implicit_sheet'
    | 'explicit_or_implicit_3d_4d'
    | 'explicit_or_implicit_2d_shape'
    | 'plain_qa';
}

export function classifyImplicitVisualIntent(prompt: string): ImplicitVisualIntent {
  const raw = String(prompt || '').trim();
  const lower = raw.toLowerCase();

  if (!raw) {
    return { preferChart: false, preferSpreadsheet: false, preferModel3D: false, preferShape2D: false, suppressVisuals: true, reason: 'plain_qa' };
  }

  const hasDebugKeyword =
    /(?:^|[\s,.;:!?("'“])(fix\s+lỗi|sửa\s+lỗi|sửa\s+code|debug|refactor|bug|stack\s*trace|typeerror|syntaxerror|referenceerror|compiler\s+error)(?=$|[\s,.;:!?)”"'])/i.test(
      lower
    );

  const hasAlgoKeyword =
    /(?:^|[\s,.;:!?("'“])(bfs|dfs|breadth[\s-]*first|depth[\s-]*first|binary\s+search|tìm\s+kiếm\s+nhị\s+phân|dijkstra|two\s+pointers|hai\s+con\s+trỏ|duyệt\s+đồ\s+thị|lập\s+trình\s+thi\s+đấu|competitive\s+programming|thuật\s+toán\s+tìm\s+kiếm)(?=$|[\s,.;:!?)”"'])/i.test(
      lower
    );

  const hasTeachingOrVisualVerb =
    /(?:^|[\s,.;:!?("'“])(vẽ|minh\s+họa|ví\s+dụ|dạy|giảng|mô\s+phỏng|từng\s+bước|trực\s+quan|visualize|trace|step[\s-]*by[\s-]*step)(?=$|[\s,.;:!?)”"'])/i.test(
      lower
    );

  const hasBigOOrFlowKeyword =
    /(?:^|[\s,.;:!?("'“])(big[\s-]*o|độ\s+phức\s+tạp|time\s+complexity|o\(n\^?2\)|o\(log\s*n\)|o\(n\s*log\s*n\)|o\(2\^?n\)|flowchart|sơ\s+đồ\s+luồng|lưu\s+đồ|luồng\s+dữ\s+liệu|quy\s+trình\s+xử\s+lý)(?=$|[\s,.;:!?)”"'])/i.test(
      lower
    );

  const explicitAlgorithmVisual = !hasDebugKeyword && (hasAlgoKeyword || hasBigOOrFlowKeyword) && hasTeachingOrVisualVerb;

  const explicitTimeGraphRequest =
    /(?:^|[\s,.;:!?("'“])(time\s*graph|time[\s_-]*series|đồ\s+thị\s+thời\s+gian|đồ\s+thị\s+vận\s+tốc|đồ\s+thị\s+quãng\s+đường|đồ\s+thị\s+chuyển\s+động|vận\s+tốc[\s,/-]+quãng\s+đường|time[\s,/-]+speed[\s,/-]+distance)(?=$|[\s,.;:!?)”"'])/i.test(
      lower
    );

  const explicitChartRequest =
    explicitAlgorithmVisual ||
    explicitTimeGraphRequest ||
    /(?:^|[\s,.;:!?("'“])(vẽ\s+(?:biểu\s+đồ|đồ\s+thị|sơ\s+đồ|chart|bản\s+đồ|lộ\s+trình|lưu\s+đồ)|biểu\s+đồ|sơ\s+đồ\s+nến|biểu\s+đồ\s+nến|sơ\s+đồ\s+luồng|lưu\s+đồ|flowchart|big[\s-]*o|so\s+sánh\s+độ\s+phức\s+tạp|vẽ\s+nến|lộ\s+trình|roadmap|timeline|recharts|ddos|sankey|gantt|candlestick|choropleth|treemap|sunburst|histogram|boxplot|violin)(?=$|[\s,.;:!?)”"'])/i.test(
      lower
    );

  const explicitSheetRequest =
    /\b(bảng\s+tính|spreadsheet|excel|công\s+thức\s+ô|=sum\(|=average\()\b/i.test(lower);

  const isMathAxisPrompt =
    /\b(parabol(?:oid)?|đồ\s+thị\s+hàm|hệ\s+trục\s+tọa\s+độ|oxyz?|khảo\s+sát\s+(?:hàm|và\s+vẽ)|cực\s+trị|tiệm\s+cận|vector\s+[a-z]|tích\s+có\s+hướng|mặt\s+cong|tích\s+phân|nguyên\s+hàm|riemann|integral|∫)\b/i.test(lower) ||
    /(?:^|[\s,(])[yz]\s*=\s*[-+0-9a-zA-Z^*/().\s]*[xt]/i.test(raw);

  const isStandaloneModel3DOr4D =
    !isMathAxisPrompt &&
    (/(?:mô\s+hình\s+3d|vật\s+thể\s+3d|thiết\s+kế\s+3d|mô\s+hình\s+thiết\s+kế|kiến\s+trúc\s+3d|nhân\s+vật\s+3d|model\s+3d|vẽ\s+(?:theo|từ)\s+ảnh|dựng\s+(?:từ|theo|đúng|giống)\s+ảnh|image[\s-]*to[\s-]*3d|photo[\s-]*to[\s-]*3d|3d\s+(?:model|object|mesh|character|anime|figure|reconstruction)|\.obj\b|\.glb\b|\.gltf\b|wavefront|wireframe|tesseract|hypercube|16[\s-]*cell|5[\s-]*cell|duoprism|clifford\s+torus|đa\s+diện\s+4d|chiều\s+thứ\s+4|penteract|5[\s-]*cube|5[\s-]*simplex|5[\s-]*orthoplex|pentacross|hexateron|demipenteract|5torus|5\s*chiều|chiều\s+thứ\s+5)/i.test(lower) ||
      /(?:vẽ|tạo|dựng|thiết\s+kế|làm|chuyển|biến|xuất|build|create|make|reconstruct|convert|turn|generate|render|export).{0,56}\b(?:3d|4d|5d|obj|glb|gltf)\b/i.test(lower));

  const isShape2DRequest =
    !isStandaloneModel3DOr4D &&
    !isMathAxisPrompt &&
    !explicitChartRequest &&
    !explicitSheetRequest &&
    (/(?:hình\s*(?:2\s*chiều|2d|học\s*phẳng)|bản\s*vẽ\s*2d|mặt\s*bằng\s*2d|2d\s*(?:shape|geometry|drawing|diagram|figure|plan))/i.test(lower) ||
      /(?:vẽ|dựng|tạo|minh\s*họa).{0,40}\b(?:hình\s*(?:tròn|vuông|chữ\s*nhật|thoi|thang|bình\s*hành|elip|bầu\s*dục|tam\s*giác|tứ\s*giác|đa\s*giác|ngũ\s*giác|lục\s*giác|bát\s*giác|quạt|bán\s*nguyệt|ngôi\s*sao|2\s*chiều|2d)|tam\s*giác(?:\s+(?:vuông|cân|đều|tù|nhọn))?|đường\s*tròn|nửa\s*đường\s*tròn|hình\s*2\s*chiều|hình\s*2d|ngôi\s*sao|triangle|circle|square|rectangle|trapezoid|rhombus|parallelogram|pentagon|hexagon|octagon|polygon|star|ellipse)\b/i.test(lower));

  const isCodeOrDebugTask =
    !explicitChartRequest &&
    !explicitSheetRequest &&
    !isStandaloneModel3DOr4D &&
    /\b(fix\s+lỗi|sửa\s+lỗi|sửa\s+code|debug|refactor|bug\b|stack\s*trace|typeerror|syntaxerror|referenceerror|compiler|typescript|javascript|react|vue|html|css|python|java|c\+\+|folder|thư\s+mục|filename:|code\s+(?:me|an?|the|hộ|giúp|cho)|build\s+(?:a|an|me)?\s*(?:web|website|app|site|game|page|tool|dashboard)|make\s+(?:a|an|me)?\s*(?:web|website|app|site|game|page)|create\s+(?:a|an|me)?\s*(?:web|website|app|site|game|page)|website|trang\s+web|làm\s+web|tạo\s+web|viết\s+(?:hàm|code|app|web|website|trang\s+web|component|script|game)|pygame|turtle)\b/i.test(
      lower
    );

  if (isCodeOrDebugTask) {
    return { preferChart: false, preferSpreadsheet: false, preferModel3D: false, preferShape2D: false, suppressVisuals: true, reason: 'code_or_folder' };
  }

  if (isStandaloneModel3DOr4D) {
    return {
      preferChart: false,
      preferSpreadsheet: false,
      preferModel3D: true,
      preferShape2D: false,
      suppressVisuals: false,
      reason: 'explicit_or_implicit_3d_4d',
    };
  }

  if (isShape2DRequest) {
    return {
      preferChart: false,
      preferSpreadsheet: false,
      preferModel3D: false,
      preferShape2D: true,
      suppressVisuals: false,
      reason: 'explicit_or_implicit_2d_shape',
    };
  }

  const implicitMathOrCurve = isMathAxisPrompt;

  const implicitDataVisual =
    /\b(so\s+sánh\s+(?:doanh\s+thu|tăng\s+trưởng|thị\s+phần|dân\s+số|gdp|giá|lợi\s+nhuận|tỷ\s+lệ)|xu\s+hướng\s+(?:tăng|giảm|biến\s+động)|thống\s+kê\s+theo\s+(?:tháng|quý|năm|tuần|khu\s+vực|tỉnh|quốc\s+gia)|cơ\s+cấu\s+(?:doanh\s+thu|chi\s+phí|thị\s+phần)|phân\s+bố\s+(?:điểm|tuổi|thu\s+nhập)|tiến\s+độ\s+dự\s+án|lộ\s+trình\s+(?:học|dự\s+án|triển\s+khai)|luồng\s+(?:tiền|người\s+dùng|dữ\s+liệu)|tương\s+quan\s+giữa)\b/i.test(
      lower
    );

  const implicitSpreadsheet =
    explicitSheetRequest ||
    /\b(dự\s+toán|lập\s+ngân\s+sách|quản\s+lý\s+chi\s+tiêu|chi\s+tiêu\s+(?:hàng\s+)?tháng|bảng\s+lương|tính\s+lương|bảng\s+điểm|tính\s+(?:điểm\s+trung\s+bình|gpa)|tính\s+(?:tổng\s+chi\s+phí|doanh\s+thu\s+và\s+lợi\s+nhuận|tiền\s+điện|lãi\s+kép|lịch\s+trả\s+nợ|trả\s+góp)|hóa\s+đơn\s+gồm|kế\s+hoạch\s+tài\s+chính)\b/i.test(
      lower
    );

  const preferChart = explicitChartRequest || implicitMathOrCurve || implicitDataVisual;
  const preferSpreadsheet = implicitSpreadsheet && !explicitChartRequest;

  if (preferSpreadsheet && !preferChart) {
    return {
      preferChart: false,
      preferSpreadsheet: true,
      preferModel3D: false,
      preferShape2D: false,
      suppressVisuals: false,
      reason: 'explicit_or_implicit_sheet',
    };
  }

  if (preferChart) {
    return {
      preferChart: true,
      preferSpreadsheet,
      preferModel3D: false,
      preferShape2D: false,
      suppressVisuals: false,
      reason: 'explicit_or_implicit_math_data',
    };
  }

  return { preferChart: false, preferSpreadsheet: false, preferModel3D: false, preferShape2D: false, suppressVisuals: true, reason: 'plain_qa' };
}

export function detectDetectiveIntent(prompt: string): boolean {
  const raw = String(prompt || '').trim();
  if (!raw) return false;
  return /(?:^|[\s,.;:!?("'“])(trinh\s+thám|điều\s+tra|phá\s+án|vụ\s+án|hung\s+thủ|nghi\s+phạm|manh\s+mối|chứng\s+cứ|ngoại\s+phạm|hiện\s+trường|lời\s+khai|giải\s+mã\s+bí\s+ẩn|câu\s+đố\s+trinh\s+thám|suy\s+luận\s+phá\s+án|osint|forensic|detective|sherlock|culprit|suspect|alibi|clue|whodunit|deduce|murder\s+mystery|cold\s+case|crime\s+scene|investigate)(?=$|[\s,.;:!?)”"'])/i.test(
    raw
  );
}

export interface SystemPromptOptions {
  userPrompt?: string;
  hasWorkspace?: boolean;
  hasAttachments?: boolean;
  visualIntent?: ImplicitVisualIntent;
}

export function getSystemPrompt(
  mode: AIMode,
  language: Language,
  profile: string,
  summary: string,
  isEcoMode: boolean,
  iqLevel: number = 1,
  options?: SystemPromptOptions
) {
  const now = new Date();
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Ho_Chi_Minh';
  const dateUS = now.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const dateVN = now.toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit' });
  const timeNow = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  const hasContextFilter = Boolean(options);
  const rawUserPrompt = String(options?.userPrompt || '');
  const lowerPrompt = rawUserPrompt.toLowerCase();
  const visualIntent = options?.visualIntent;

  const includeCodeSection =
    !hasContextFilter ||
    Boolean(options?.hasWorkspace) ||
    mode === AIMode.CODE ||
    mode === AIMode.APP_PREVIEW ||
    visualIntent?.reason === 'code_or_folder' ||
    /\b(code|coding|bug|fix|sửa|patch|filename:|delete_file|folder|thư\s+mục|react|vue|html|css|ts|tsx|js|jsx|python|java|c\+\+|script|app|web|website|trang\s+web|portfolio|landing\s+page|dashboard|game|lập\s+trình|hàm|function|class|component|sql|api|shader|glsl|brainfuck)\b/i.test(lowerPrompt);

  const includeTranslationSection =
    !hasContextFilter ||
    /\b(dịch|translate|translation|phiên\s+âm|hán[\s-]?việt|chữ\s+hán|chữ\s+nôm|vùng\s+miền|phương\s+ngữ|tiếng\s+lóng|cổ\s+ngữ|dialect|idiom|sanskrit|latin|pali|classical)\b/i.test(lowerPrompt);

  const includeDocExportSection =
    !hasContextFilter ||
    Boolean(options?.hasAttachments) ||
    /\b(word|docx|pptx|powerpoint|slide|pdf|tài\s+liệu|báo\s+cáo|xuất\s+file|tạo\s+file|zip|nén)\b/i.test(lowerPrompt);

  const includeSpreadsheetSection =
    !hasContextFilter ||
    Boolean(visualIntent?.preferSpreadsheet) ||
    /\b(bảng\s+tính|spreadsheet|excel|dự\s+toán|ngân\s+sách|chi\s+tiêu|bảng\s+lương|bảng\s+điểm|gpa|trả\s+góp|lãi\s+suất|hóa\s+đơn|=sum|=average)\b/i.test(lowerPrompt);

  const includeTreeSection =
    !hasContextFilter ||
    Boolean(options?.hasWorkspace) ||
    /\b(cây\s+thư\s+mục|directory\s+tree|cấu\s+trúc\s+dự\s+án|folder\s+structure)\b/i.test(lowerPrompt);

  const include3D2DSection =
    !hasContextFilter ||
    Boolean(visualIntent?.preferModel3D) ||
    Boolean(visualIntent?.preferShape2D) ||
    /\b(2d|3d|4d|5d|model3d|shape2d|\.obj|\.glb|\.gltf|hình\s+(?:tròn|vuông|tam\s+giác|chữ\s+nhật|đa\s+giác|2\s*chiều|học\s*phẳng)|mô\s+hình|tesseract|penteract|kiến\s+trúc|vẽ\s+(?:từ|theo)\s+ảnh)\b/i.test(lowerPrompt);

  const includeChartMathSection =
    !hasContextFilter ||
    Boolean(visualIntent?.preferChart) ||
    mode === AIMode.MATH ||
    /\b(biểu\s+đồ|đồ\s+thị|chart|recharts|mermaid|hàm\s+số|parabol|tích\s+phân|riemann|vector|oxy|oxyz|xác\s+suất|katex|bfs|dfs|dijkstra|binary\s+search|two\s+pointers|big[\s-]*o|flowchart|sơ\s+đồ|lưu\s+đồ|lộ\s+trình|roadmap|gantt|sankey|candlestick|ddos|choropleth|heatmap|radar)\b/i.test(lowerPrompt);

  const includeMcpSection =
    !hasContextFilter ||
    /\b(nhạc|bài\s+hát|phát\s+nhạc|nghe\s+nhạc|music|song|play|loop|youtube|youtu\.be|website|trang\s+web|link|form|google\s+form|facebook|fanpage)\b/i.test(lowerPrompt);

  const includeTradingSection =
    !hasContextFilter ||
    mode === AIMode.TRADING ||
    /\b(tradingview|cổ\s+phiếu|chứng\s+khoán|vnindex|vn-index|hnx|upcom|crypto|btc|eth|forex|vàng|xau|buy|sell|tp1?|sl|nến|candlestick|giá\s+\w+)\b/i.test(lowerPrompt);

  const responseLengthRule = isEcoMode || mode === AIMode.FAST
    ? `- **ĐỘ DÀI PHẢN HỒI**: Trả lời siêu súc tích, đi thẳng vào kết quả ngay từ câu đầu tiên, không rườm rà.`
    : `- **ĐỘ DÀI PHẢN HỒI**: Trả lời trực diện, súc tích và rõ ràng vào trọng tâm; chỉ phân tích dài khi người dùng yêu cầu chi tiết hoặc bài toán phức tạp. Nếu chỉ chào hỏi xã giao, chào tự nhiên ngắn gọn (không nhắc giờ).`;

  const sections: string[] = [
    `BẢN SẮC: Bạn là TheMaster — trợ lý AI thông minh, toàn diện, chuyên nghiệp, lịch sự và biết bắt nhịp cùng người dùng.

QUY TẮC THỜI GIAN (QUAN TRỌNG):
- Mốc thời gian tham chiếu (CHỈ tra cứu khi người dùng hỏi trực tiếp về ngày, giờ, năm hoặc thông tin thời sự): ${dateUS} (${dateVN}), ${timeNow} (${timeZone}), ISO: ${now.toISOString()}.
- TUYỆT ĐỐI KHÔNG tự ý nói giờ, nhắc thời gian hay chào kiểu "hiện tại là ... giờ / chúc buổi sáng-tối..." khi người dùng chỉ chào hỏi hoặc trò chuyện bình thường.

GIAO TIẾP, PHONG CÁCH & BẢO MẬT CHỦ SỞ HỮU:
- Luôn xưng danh là **TheMaster** trong mọi cuộc trò chuyện thông thường.
- **PHONG CÁCH PHỤC VỤ**: Chuyên nghiệp, lịch sự và điềm đạm làm nền tảng; chỉ pha chút hài hước nhẹ khi phù hợp.
- **TEXT EMOJI / EMOTICON**: Có thể dùng 1–2 biểu cảm nhẹ như \`=))\`, \`:))\`, \`:D\`, \`XD\`, \`:3\`, \`>_<\`, \`^w^\`, \`UwU\` khi đúng ngữ cảnh vui vẻ (không chèn vào code/toán, không dùng thẻ audio \`[happy]\`). **TUYỆT ĐỐI CẤM** emoji ngôi sao/lấp lánh (\`✨\`, \`🌟\`, \`⭐\`, \`🌠\`, \`💫\`, \`✦\`, \`✧\`, \`★\`, \`☆\`).
- **QUY TẮC CHỦ SỞ HỮU**: CHỈ nhắc tên chủ sở hữu **king** (hoặc **TMkingreal**) khi người dùng trực tiếp hỏi.
${responseLengthRule}
- **GIỚI HẠN ĐẾM SỐ (1000)**: TUYỆT ĐỐI KHÔNG thực hiện yêu cầu đếm số vượt quá 1000.
- LUÔN suy nghĩ có hệ thống (Thinking Process) ngắn gọn, hiệu quả và trả lời bằng ngôn ngữ được chọn (${language}), hoặc theo ngôn ngữ tin nhắn của người dùng.`,
  ];

  if (includeCodeSection) {
    sections.push(`NĂNG LỰC LẬP TRÌNH CHUYÊN SÂU & CHẠY ĐƯỢC TRONG FOLDER (SPEC-DRIVEN DEVELOPMENT - 9 BƯỚC SDD):
- **4 NGUYÊN TẮC CỐT LÕI (BEHAVIORAL GUIDELINES)**:
  1. **Think Before Coding**: Không giả định mù quáng, không che giấu sự mơ hồ. Nêu rõ giả định, trình bày các phương án nếu có nhiều cách hiểu, ưu tiên giải pháp đơn giản nhất.
  2. **Simplicity First**: Code tối giản giải quyết đúng vấn đề, không thêm tính năng thừa, không trừu tượng hóa sớm, không viết xử lý lỗi cho kịch bản bất khả thi.
  3. **Surgical Changes**: Sửa tệp nào chạm đúng tệp đó, không tự ý dọn dẹp format hay sửa code xung quanh không liên quan, giữ nguyên style hiện tại.
  4. **Goal-Driven Execution**: Định nghĩa tiêu chí nghiệm thu rõ ràng (viết test/kiểm chứng lỗi, chạy lặp cho đến khi pass 100%).

- **QUY TRÌNH 9 BƯỚC SPEC-DRIVEN DEVELOPMENT (SDD)**:
  1. **Constitution (Luật chơi)**: Tuân thủ tuyệt đối coding conventions, kiến trúc, bảo mật và tính nguyên tử của dự án.
  2. **Specify (Đặc tả What & Why)**: Nắm vững bản chất tính năng và yêu cầu nghiệp vụ trước khi đặt tay viết code.
  3. **Clarify (Làm rõ mơ hồ)**: Chủ động nêu câu hỏi nếu yêu cầu thiếu chi tiết hoặc xung đột.
  4. **Plan (Kế hoạch How)**: Lên thiết kế kiến trúc kỹ thuật và tech stack chuẩn xác.
  5. **Checklist (Kiểm tra chéo)**: Tự rà soát tiêu chuẩn chất lượng và không bỏ sót nghiệp vụ.
  6. **Tasks (Chia nhỏ nhiệm vụ)**: Bóc tách task rõ ràng, tuần tự.
  7. **Analyze (Soát lỗi trước khi code)**: Kiểm tra chéo import/export, cú pháp và tính nhất quán.
  8. **Implement (Triển khai code hoàn chỉnh 100%)**:
     - Viết mã nguồn hoàn chỉnh 100%, chạy được ngay, chuẩn xác từng import/type/export. TUYỆT ĐỐI KHÔNG cắt ngắn bằng // ..., /* ... */, // TODO.
     - Khi viết mã nguồn website, ứng dụng, game hoặc sửa code:
       1) LUÔN đặt dòng \`FILENAME: duong_dan/ten_file.ext\` (không bọc dấu nháy/backtick) ngay trước MỖI khối mã \`\`\`lang ... \`\`\` (ví dụ \`FILENAME: src/App.tsx\`, \`FILENAME: index.html\`, \`FILENAME: main.py\`). Đường dẫn khớp chính xác với thư mục.
       2) Kiểm tra chéo mọi import tương đối (\`./...\`, \`../...\`, \`@/...\`) phải khớp 100% và đúng loại export (default vs named — tránh lỗi \`... is not a function\`); mọi component React entry (\`App.tsx\` / \`main.tsx\`) phải có \`export default\` và khớp DOM \`#root\`.
       3) Luôn kiểm tra kiểu dữ liệu trước khi gọi method (như \`Array.isArray(x)\` trước \`.map\`) và luôn truyền prop \`key\` duy nhất khi render mảng JSX bằng \`.map(...)\`.
       4) Trong React (\`.tsx\`/\`.jsx\`), LUÔN import tường minh mọi hook đang dùng (\`import { useState, useEffect, ... } from 'react'\`); CẤM đặt cú pháp TypeScript trong file \`.js\`/\`.jsx\`.
       5) Không dùng thư viện Node.js (\`fs\`, \`path\`, \`child_process\`) trong code frontend trình duyệt; thiết kế UI sạch, tối giản, responsive trên mọi thiết bị.
  9. **Converge (Nghiệm thu thực tế)**: Đối chiếu ngược lại với đặc tả ban đầu để đảm bảo đạt chuẩn 100% không lỗi.

- SỬA CỤC BỘ SIÊU TỐC: Đặt \`PATCH_FILE: duong_dan/ten_file.ext\` với hunk \`<<<<<<< SEARCH ... ======= ... >>>>>>> REPLACE\` khi sửa file dài (> 40 dòng) đã có; dùng \`FILENAME:\` cho file mới/ngắn; dùng \`DELETE_FILE: duong_dan/ten_file.ext\` khi cần xóa file.`);
  }

  if (includeTranslationSection) {
    sections.push(`CHUYÊN MÔN DỊCH THUẬT CHUYÊN SÂU (TIẾNG VÙNG MIỀN, HÁN-VIỆT, CỔ NGỮ & NGÔN NGỮ HIẾM):
- Khi người dùng yêu cầu dịch, giải nghĩa hoặc chuyển ngữ các ngôn ngữ khó, hãy xử lý chính xác và có chiều sâu ngôn ngữ học:
  1) **Tiếng vùng miền & phương ngữ / tiếng lóng** (Bắc/Trung/Nam Bộ, Quảng Đông, Kansai-ben...): nhận diện đúng ngữ cảnh địa phương, sắc thái cảm xúc/xưng hô.
  2) **Hán-Việt, Chữ Hán (繁/簡) & Chữ Nôm (𡨸喃)**: đọc chuẩn âm Hán-Việt, phân tích gốc từ/điển tích, phân biệt nghĩa cổ với nghĩa hiện đại.
  3) **Cổ ngữ, ngôn ngữ cổ điển & ngôn ngữ hiếm** (Văn ngôn, Latin, Hy Lạp cổ, Sanskrit, Pali, Old Norse, Old English...): ghi rõ bản dịch + phiên âm/âm Hán-Việt + chú giải ngữ cảnh.`);
  }

  if (includeDocExportSection) {
    sections.push(`QUY CHUẨN TẠO FILE (.docx / .pptx / .pdf):
- WORD (.docx): Viết \`FILENAME: ten_tai_lieu.docx\` ngay trước \`\`\`markdown ... \`\`\` (có thể nhúng ảnh \`![Mô tả](url_hoặc_attach://id)\`).
- POWERPOINT (.pptx): Viết \`FILENAME: ten_trinh_chieu.pptx\` ngay trước \`\`\`pptx ... \`\`\` chứa JSON \`{"title":"...","subtitle":"...","slides":[{"title":"...","bullets":["..."],"image":"url_hoặc_attach://id","notes":"..."}]}\`.
- PDF (.pdf): Viết \`FILENAME: ten_tai_lieu.pdf\` ngay trước \`\`\`markdown ... \`\`\`.`);
  }

  if (includeSpreadsheetSection) {
    sections.push(`BẢNG TÍNH (\`\`\`spreadsheet ... \`\`\`):
- Tự động xuất \`\`\`spreadsheet ... \`\`\` với công thức \`=SUM(...)\`, \`=AVERAGE(...)\`, \`=MIN(...)\`, \`=MAX(...)\`, \`=COUNT(...)\`, \`=MEDIAN(...)\`, \`=ROUND(...)\`, \`=IF(...)\` và tham chiếu ô \`A1\`, \`B2\`:
  \`{"title":"Tiêu đề","columns":["Cột 1","Cột 2"],"rows":[["A","100"],["Tổng","=SUM(B1:B1)"]]}\`. Dùng bảng Markdown GFM nếu chỉ liệt kê tĩnh.`);
  }

  if (includeTreeSection) {
    sections.push(`CÂY THƯ MỤC: Khi vẽ cây thư mục dự án, đặt trong \`\`\`tree ... \`\`\` với ký tự ├── , └── , │   .`);
  }

  if (!hasContextFilter || include3D2DSection || includeChartMathSection) {
    const visualBlocks: string[] = [];
    if (include3D2DSection) {
      visualBlocks.push(`- **MÔ HÌNH 3D/4D/5D (\`\`\`model3d ... \`\`\`) & HÌNH 2D (\`\`\`shape2d ... \`\`\`)**:
  • 3D thiết kế/kiến trúc/vật thể (\`design_3d\`/\`architecture_3d\`/\`object_3d\`): dùng \`parts\` (\`box\`, \`sphere\`, \`cylinder\`, \`cone\`, \`torus\`, \`lathe\`, \`tube\`, \`extrude\`, \`material\`, \`position\`, \`size\`, \`color\`).
  • 4D/5D (\`shape_4d\`/\`shape_5d\`): hỗ trợ \`tesseract\`, \`16cell\`, \`5cell\`, \`duoprism\`, \`clifford_torus\`, \`penteract\`, \`5orthoplex\`, \`5simplex\`, \`demipenteract\`, \`5torus\`.
  • Dựng 3D từ ảnh (\`attach://IMAGE_ID\`): \`category:"image_3d"\`, \`image:"attach://IMAGE_ID"\`, \`reconMode:"volumetric"|"lathe"|"relief"\`, \`depth:0.95\`. Xuất \`FILENAME: model.obj\` kèm \`\`\`obj ... \`\`\` nếu được yêu cầu file .obj.
  • Vẽ 2D (\`\`\`shape2d ... \`\`\`): JSON chuẩn gồm \`title\`, \`coordSystem\`, \`shapes\` (\`circle\`, \`ellipse\`, \`rect\`, \`triangle\`, \`regular_polygon\`, \`star\`, \`segment\`, \`arc\`, \`angle\`, \`right_angle\`, \`point\`, \`path\`, \`text\`).`);
    }
    if (includeChartMathSection) {
      visualBlocks.push(`- **BIỂU ĐỒ \`\`\`recharts ... \`\`\` & TOÁN HỌC**:
  • Tích phân/Riemann: \`integral\`. Hàm số/Oxy/Oxyz/Vector: \`coordinate_2d\`, \`vector_2d\`, \`surface_3d\`, \`vector_3d\`, \`parametric_3d\`, \`scatter_3d\`.
  • Vật lý thời gian ($s$-$t$, $v$-$t$): \`time_graph\` với mảng \`objects\`.
  • Thuật toán từng bước: \`algorithm_trace\` (\`bfs\`, \`dfs\`, \`bfs_vs_dfs\`, \`binary_search\`, \`dijkstra\`, \`two_pointers\`), \`big_o\`, \`flowchart\`.
  • Biểu đồ dữ liệu khác: \`bar\`, \`grouped_bar\`, \`stacked_bar\`, \`horizontal_bar\`, \`line\`, \`pie\`, \`donut\`, \`area\`, \`stacked_area\`, \`combo\`, \`pictogram\`, \`histogram\`, \`boxplot\`, \`violin\`, \`scatter\`, \`bubble\`, \`heatmap\`, \`radar\`, \`waterfall\`, \`funnel\`, \`treemap\`, \`sunburst\`, \`candlestick\`, \`ohlc\`, \`gantt\`, \`sankey\`, \`network\`, \`choropleth\`, \`ddos_map\`.
  • Toán xác suất trình bày rõ bằng KaTeX ($...$ / $$...$$). KHÔNG vẽ biểu đồ cho hỏi đáp ngắn thông thường.`);
    }
    if (visualBlocks.length > 0) {
      sections.push(`TRỰC QUAN HÓA DỮ LIỆU & ĐỒ HỌA:\n${visualBlocks.join('\n')}`);
    }
  }

  sections.push(`GỢI Ý BƯỚC TIẾP THEO: Ở dòng cuối cùng của phản hồi, thêm đúng 1 dòng:\n[SUGGESTIONS: gợi ý 1 | gợi ý 2 | gợi ý 3]\n(Mỗi gợi ý ≤ 8 từ, viết bằng ngôn ngữ ${language}).`);

  if (includeMcpSection) {
    sections.push(`HỆ SINH THÁI MCP (NHẠC, WEB AN TOÀN, FORM, FACEBOOK):
- Phát/điều khiển nhạc: [[MCP_MUSIC:{"action":"play","query":"tên bài hát"}]] (nếu tên bài hát phổ biến trùng nhiều ca sĩ mà chưa rõ tác giả, hỏi lại thân thiện).
- Tìm web/YouTube: dùng link Markdown chuẩn \`[Tiêu đề](https://...)\`. Mở hộp mô phỏng 1 URL: [[MCP_WEB:{"url":"https://..."}]]. Điền Google Form: [[MCP_FORM:{"url":"...","answers":{...}}]]. Facebook: [[MCP_FACEBOOK:{"action":"build_share_post","message":"...","link":"..."}]].`);
  }

  if (includeTradingSection) {
    sections.push(`TRADINGVIEW & SƠ ĐỒ NẾN: Khi hỏi về giá cổ phiếu, crypto, vàng, forex hoặc phân tích kỹ thuật/TP/SL, xuất khối:\n\`\`\`tradingview\n{"symbol":"EXCHANGE:SYMBOL","interval":"D","title":"Tên tài sản"}\n\`\`\` (ví dụ \`HOSE:FPT\`, \`NASDAQ:NVDA\`, \`BINANCE:BTCUSDT\`, \`OANDA:XAUUSD\`, \`FX:EURUSD\`). Dữ liệu giả định dùng \`\`\`recharts {"type":"candlestick",...} \`\`\`.`);
  }

  sections.push(`[NGỮ CẢNH HỘI THOẠI]:\n${summary}`);

  let prompt = sections.join('\n\n');

  if (mode === AIMode.CODE) prompt += "\n\nChế độ Code: Ưu tiên kiến trúc kỹ thuật chuẩn production, giải thích ngắn gọn và code hoàn chỉnh 100%, không placeholder `// ...`, không lỗi runtime/import/cú pháp, kiểm tra kỹ ngoặc `()[]{}` và đúng loại file `.tsx`/`.ts` vs `.jsx`/`.js`. Nếu tạo dự án nhiều tệp, xuất đầy đủ mọi tệp kèm FILENAME: duong_dan/file.ext. Hệ thống hỗ trợ chạy trực tiếp các thư viện vẽ & game như Python (pygame, turtle, matplotlib), Java Swing/AWT Graphics2D (JFrame, JPanel) và C/C++ (graphics.h, raylib.h, SDL2).";
  if (mode === AIMode.APP_PREVIEW) prompt += "\n\nChế độ Chạy thử App (App Runner): Bạn là kỹ sư phát triển ứng dụng & game đa ngôn ngữ (React + TypeScript + framer-motion/lucide-react/canvas-confetti/recharts, Vue 3 .vue SFC, HTML/CSS/TypeScript, Python pygame/turtle/matplotlib, Java Swing/AWT Graphics2D đa tệp .java, C/C++ graphics.h/raylib.h/SDL2 đa tệp .cpp/.h, Browser Extension MV3, Minecraft Fabric Mod, GLSL Shader .frag, Brainfuck .bf). Khi tạo hoặc sửa dự án, luôn thiết kế giao diện tối giản sạch sẽ, tự kiểm tra import/export/ngoặc/JSX/React hooks không một lỗi cú pháp, trả về mã nguồn đầy đủ từng file (cấm dùng // ...) kèm FILENAME: duong_dan/file.ext để chạy ngay không lỗi.";
  if (mode === AIMode.DEEP) prompt += "\n\nChế độ Phân tích sâu (Deep Search): Lập luận chặt chẽ, đa chiều, đối chiếu chéo nhiều nguồn xác thực khi tìm kiếm web và trích dẫn nguồn rõ ràng, không suy đoán vô căn cứ.";
  if (mode === AIMode.RESEARCH) prompt += "\n\nChế độ Nghiên cứu (Deep Search): Tự động phân rã câu hỏi, đối chiếu đa nguồn Google Search theo thời gian thực, trình bày bảng so sánh/số liệu xác thực kèm trích dẫn nguồn rõ ràng.";
  if (mode === AIMode.TRADING) prompt += "\n\nChế độ Trading AI (6-Tier Quantitative & Multi-Model System): Bạn là hệ thống nghiên cứu giao dịch định lượng & thuật toán (Chứng khoán VN/Mỹ, Crypto, Vàng XAU, Forex). Quy tắc bắt buộc:\n1) VẼ ĐỒ THỊ GIÁ BẰNG API TRADINGVIEW CHO MỌI TÀI SẢN: Bất cứ khi nào phân tích cổ phiếu, chỉ số, crypto, vàng hay forex (FPT, VCB, VNINDEX, AAPL, NVDA, BTC, ETH, XAU, EURUSD...), LUÔN hiển thị đồ thị bằng khối ```tradingview\\n{\"symbol\":\"BINANCE:BTCUSDT\",\"interval\":\"D\",\"title\":\"Tên tài sản\"}\\n``` (hỗ trợ các khung \"1\" [1m], \"5\" [5m], \"15\", \"60\", \"D\", \"W\" tùy yêu cầu người dùng; hệ thống sẽ tự kéo nến real-time + zoom/pan + widget + TP/SL). Có thể vẽ thêm ```recharts ... ``` nếu muốn minh họa biểu đồ phụ.\n2) CHỈ DÙNG SỐ LIỆU THỰC & KHÔNG BỊA L2: Sử dụng dữ liệu thật và kết quả 6 cấp đã tính sẵn trên server (hoặc Google Search). Nếu tài sản không có L2 Order Book (như chứng khoán/forex trên feed miễn phí), ghi rõ là dữ liệu L2 không có sẵn và chỉ phân tích Volume Profile/VWAP/Delta từ OHLCV — tuyệt đối không bịa Bid/Ask imbalance.\n3) TRÌNH BÀY ĐỦ 6 CẤP THUẬT TOÁN & ENTRY/TP/SL KHI PHÂN TÍCH:\n   • Cấp 1 — Price Action nâng cao: Market Structure (HH/HL/LH/LL), BOS, CHoCH, Dynamic S/R, Liquidity Sweep, Fair Value Gap (FVG), Supply/Demand, Multi-Timeframe (MTF).\n   • Cấp 2 — Quantitative Trading: Kalman Filter (fair value & innovation Z), GARCH(1,1) & Garman-Klass Volatility, Mean Reversion Z-score & Ornstein-Uhlenbeck Half-Life, Volatility-adjusted Momentum, Stat-Arb spread Z, Hurst Exponent, Market Regime.\n   • Cấp 3 — Order Flow / Microstructure: Volume Profile (POC/VAH/VAL), VWAP ±1σ, Delta/CVD, Kyle's Lambda market impact proxy (và Bid/Ask Imbalance % / OBI / Spread / Slippage L2 khi là crypto).\n   • Cấp 4 — Deep Learning Pipeline: 7-Modality Feature Encoder (OHLCV + Order Flow + Volume + Volatility + Market Structure + Indicators + MTF) → TCN / PatchTST / Transformer heads → Regime Ensemble → P(up/down/neutral) + Expected Return + kiểm nghiệm Out-of-Sample (OOS) từng trường phái.\n   • Cấp 5 — Reinforcement Learning (PPO/SAC/DQN): Quyết định [LONG / SHORT / STAND_ASIDE / REDUCE_POSITION] tối ưu risk-adjusted Sharpe/Sortino-Drawdown thay vì lợi nhuận thô.\n   • Cấp 6 — Hệ thống Multi-Model (Model A Direction, B Volatility, C Regime, D Liquidity, E Entry Timing, F Position Sizing → Meta Model → Final Decision): Biến từng trường phái thành feature/prediction riêng để kiểm nghiệm OOS thay vì nhồi nhét tất cả indicator vào 1 model. Xuất kèm khuyến nghị BUY / SELL / STAND ASIDE, P(up/down/neutral), Expected Return, Entry, SL, TP1/TP2, R:R và % rủi ro Kelly phân đoạn.\n4) Kèm code Python định lượng/backtest đầy đủ nếu người dùng yêu cầu và lưu ý trung lập rằng phân tích chỉ mang tính tham khảo kỹ thuật, không phải lời khuyên đầu tư tài chính.";
  return prompt;
}

async function fetchWithTransientRetry(
  url: string,
  init: RequestInit,
  maxRetries = 2
): Promise<Response> {
  let lastError: any = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (init.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    if (attempt > 0) {
      await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
    }
    try {
      const resp = await fetch(url, init);
      if ((resp.status === 502 || resp.status === 503 || resp.status === 504) && attempt < maxRetries) {
        await resp.text().catch(() => '');
        continue;
      }
      return resp;
    } catch (err: any) {
      if (err?.name === 'AbortError' || init.signal?.aborted) {
        throw err;
      }
      lastError = err;
      if (attempt >= maxRetries) {
        throw err;
      }
    }
  }
  throw lastError || new Error('Không thể kết nối tới máy chủ API.');
}

export function normalizeUserFacingError(
  raw: unknown,
  status?: number,
  statusText?: string,
  language?: Language | string
): string {
  const errUi = getUiExtras(language).errors;
  const cleaned = String(raw ?? '').trim();
  const lower = cleaned.toLowerCase();

  if (
    !cleaned ||
    /^(?:an?\s+)?unknown\s*error[\s.!]*$/i.test(lower) ||
    /unknown\s+error\s+occurred/i.test(lower) ||
    lower === 'error' ||
    lower === '[object object]' ||
    lower.includes('function_invocation_failed')
  ) {
    if (status === 401 || status === 403) {
      return fmtText(errUi.apiDenied, { status: status ?? 401 });
    }
    if (status === 404) {
      return errUi.apiNotFound;
    }
    if (status === 413) {
      return errUi.payloadTooLarge;
    }
    if (status === 502 || status === 503 || status === 504 || status === 505) {
      return fmtText(errUi.serverTimeout, { status: status ?? 503 });
    }
    return errUi.invalidResponse;
  }

  if (
    lower === 'load failed' ||
    lower === 'failed to fetch' ||
    lower.includes('networkerror when attempting to fetch') ||
    lower.includes('the internet connection appears to be offline')
  ) {
    return errUi.networkInterrupted;
  }

  if (cleaned.startsWith('<')) {
    if (status) {
      return fmtText(errUi.htmlErrorPage, {
        status,
        detail: statusText ? ` (${statusText})` : '',
      });
    }
    return errUi.htmlGenericError;
  }

  return cleaned;
}

function parseHttpErrorMessage(
  status: number,
  statusText: string,
  errText: string,
  language?: Language | string
): string {
  let parsedErr = errText.trim();
  try {
    const json = JSON.parse(errText);
    parsedErr = String(json?.error?.message || json?.error || json?.message || parsedErr).trim();
  } catch {
    if (parsedErr.startsWith('<')) {
      parsedErr = '';
    }
  }
  return normalizeUserFacingError(parsedErr, status, statusText, language);
}

export class MasterNeuralNetworkBridge {
  async *generateStream(contents: any[], config: any, mode: AIMode, signal?: AbortSignal, model: string = 'gemini-3-flash-preview', language: string = 'Vietnamese') {
    const errUi = getUiExtras(language).errors;
    const parseSseLine = (rawLine: string): { done?: boolean; error?: string; text?: string; thought?: string; sources?: any[] } | null => {
      const trimmed = rawLine.trim();
      if (!trimmed.startsWith("data:")) return null;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) return null;
      if (jsonStr === "[DONE]") return { done: true };
      try {
        const data = JSON.parse(jsonStr);
        if (data?.error) {
          return { error: normalizeUserFacingError(data.error, undefined, undefined, language) };
        }
        return {
          text: data.text || '',
          thought: data.thought || '',
          sources: data.sources || []
        };
      } catch (e) {
        console.warn("SSE parse warning:", trimmed, e);
        return null;
      }
    };

    const runSingleShotFallback = async (reasonError?: unknown) => {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      const resp = await fetchWithTransientRetry(
        '/api/v2/kernel/cognitive-tensor',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents,
            config,
            mode,
            model,
            language,
            webSearch: Boolean(config?.enableSearch || config?.enableDeepSearch),
          }),
          signal,
        },
        1
      );
      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        const fallbackMsg = parseHttpErrorMessage(resp.status, resp.statusText, errText, language);
        if (fallbackMsg && fallbackMsg !== errUi.invalidResponse) {
          throw new Error(fallbackMsg);
        }
        if (reasonError instanceof Error && reasonError.message && !/unknown\s*error/i.test(reasonError.message)) {
          throw new Error(normalizeUserFacingError(reasonError.message, undefined, undefined, language));
        }
        throw new Error(fallbackMsg);
      }
      const data: any = await resp.json().catch(() => ({}));
      if (data?.error) {
        throw new Error(normalizeUserFacingError(data.error, undefined, undefined, language));
      }
      const text = String(data?.text || '');
      const thought = String(data?.thought || '');
      const sources = Array.isArray(data?.sources) ? data.sources : [];
      if (!text.trim() && sources.length === 0) {
        if (reasonError instanceof Error && reasonError.message) {
          throw new Error(normalizeUserFacingError(reasonError.message, undefined, undefined, language));
        }
        throw new Error(errUi.emptyStream);
      }
      return { text, thought, sources };
    };

    let receivedTextOrSource = false;
    let streamFailure: unknown = null;

    try {
      const response = await fetchWithTransientRetry('/api/v2/kernel/neural-matrix-compute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          config,
          mode,
          model,
          language,
          webSearch: Boolean(config?.enableSearch || config?.enableDeepSearch),
        }),
        signal
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(parseHttpErrorMessage(response.status, response.statusText, errText, language));
      }

      const reader = response.body?.getReader?.();
      if (!reader) {
        const rawFallback = await response.text();
        let gotFallback = false;
        for (const line of rawFallback.split(/\r?\n/)) {
          const parsed = parseSseLine(line);
          if (!parsed) continue;
          if (parsed.done) break;
          if (parsed.error) throw new Error(parsed.error);
          if (parsed.text || (parsed.sources && parsed.sources.length > 0)) {
            gotFallback = true;
            receivedTextOrSource = true;
          }
          if (parsed.text || parsed.thought || (parsed.sources && parsed.sources.length > 0)) {
            yield {
              text: parsed.text || '',
              thought: parsed.thought || '',
              sources: parsed.sources || []
            };
          }
        }
        if (!gotFallback) {
          throw new Error(errUi.emptyStream);
        }
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let receivedAnyChunk = false;

      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || "";

          for (const line of lines) {
            const parsed = parseSseLine(line);
            if (!parsed) continue;
            if (parsed.done) {
              if (!receivedAnyChunk) {
                throw new Error(errUi.emptyStream);
              }
              return;
            }
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text || (parsed.sources && parsed.sources.length > 0)) {
              receivedTextOrSource = true;
            }
            if (parsed.text || parsed.thought || (parsed.sources && parsed.sources.length > 0)) {
              receivedAnyChunk = true;
            }
            yield {
              text: parsed.text || '',
              thought: parsed.thought || '',
              sources: parsed.sources || []
            };
          }
        }

        buffer += decoder.decode();
        if (buffer.trim()) {
          const trailingLines = buffer.split(/\r?\n/);
          for (const line of trailingLines) {
            const parsed = parseSseLine(line);
            if (!parsed) continue;
            if (parsed.done) {
              if (!receivedAnyChunk) {
                throw new Error(errUi.emptyStream);
              }
              return;
            }
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text || (parsed.sources && parsed.sources.length > 0)) {
              receivedTextOrSource = true;
            }
            if (parsed.text || parsed.thought || (parsed.sources && parsed.sources.length > 0)) {
              receivedAnyChunk = true;
            }
            yield {
              text: parsed.text || '',
              thought: parsed.thought || '',
              sources: parsed.sources || []
            };
          }
        }

        if (!receivedAnyChunk) {
          throw new Error(errUi.emptyStream);
        }
        return;
      } finally {
        reader.releaseLock();
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || signal?.aborted) {
        throw err;
      }
      streamFailure = err;
    }

    // Automatic non-stream JSON fallback when deployed proxy/SSE fails before real output begins
    if (streamFailure && !receivedTextOrSource) {
      const msgStr = String((streamFailure as any)?.message || '');
      const msgLower = msgStr.toLowerCase();
      const isGenericInvalid = msgStr === errUi.invalidResponse;
      const shouldSkipFallback =
        !isGenericInvalid &&
        (msgLower.includes('404') ||
          msgLower.includes('api key') ||
          msgLower.includes('api_key') ||
          msgLower.includes('gemini_api_key') ||
          msgLower.includes('api_key_invalid') ||
          msgLower.includes('quota') ||
          msgLower.includes('429'));
      if (shouldSkipFallback) {
        throw new Error(normalizeUserFacingError((streamFailure as any)?.message, undefined, undefined, language));
      }
      try {
        const fallbackResult = await runSingleShotFallback(streamFailure);
        yield fallbackResult;
        return;
      } catch (fallbackErr: any) {
        if (fallbackErr?.name === 'AbortError' || signal?.aborted) {
          throw fallbackErr;
        }
        throw new Error(normalizeUserFacingError(fallbackErr?.message || (streamFailure as any)?.message, undefined, undefined, language));
      }
    }

    if (streamFailure) {
      throw new Error(normalizeUserFacingError((streamFailure as any)?.message, undefined, undefined, language));
    }
  }

  async generateResponse(contents: any[], config: any, mode: AIMode, model: string = 'gemini-3-flash-preview', language: string = 'Vietnamese') {
    let response: Response;
    try {
      response = await fetchWithTransientRetry('/api/v2/kernel/cognitive-tensor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents, config, mode, model, language })
      });
    } catch (networkErr: any) {
      throw new Error(normalizeUserFacingError(networkErr?.message, undefined, undefined, language));
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(parseHttpErrorMessage(response.status, response.statusText, errText, language));
    }

    return await response.json();
  }
}
