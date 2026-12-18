// =====================================================================
// GÓI NỘI DUNG SONG NGỮ – TOÁN 11 (KNTT, TẬP 2) – BÀI 20: HÀM SỐ MŨ VÀ HÀM SỐ LÔGARIT
// Chương VI. Hàm số mũ và hàm số lôgarit – SGK trang 16–19 (số trang in ở chân trang)
// Mọi chuỗi có dạng { vi, en }. Công thức viết bằng LaTeX trong $...$ (nội tuyến) hoặc $$...$$ (khối).
// Dùng String.raw nên chỉ cần MỘT dấu gạch chéo ngược: \dfrac, \log_{a} x, \mathbb{R} ...
// Dấu phẩy thập phân tiếng Việt trong công thức viết 1{,}5 (để KaTeX không chèn khoảng trắng); tiếng Anh viết 1.5.
// KHÔNG dùng ký tự ${ trong chuỗi. Xuống dòng thật (Enter) = tách bước / tách dòng.
// File này là mã TypeScript lưu dưới đuôi .txt: hãy chép nguyên văn vào src/data/lessonData.ts
// =====================================================================

export type Bi = { vi: string; en: string };
const r = String.raw;
const T = (vi: string, en: string): Bi => ({ vi, en });

export type Level = 'basic' | 'standard' | 'advanced'; // Cơ bản / Chuẩn / Nâng cao
// expr dùng cú pháp bộ tính biểu thức của app: 2^x, (1/2)^x, logb(2, x), logb(1/2, x), log(x) (cơ số 10), ln(x), exp(x)
export type Curve = { expr: string; from: number; to: number; openFrom?: boolean; openTo?: boolean; label?: string };
export type PlotPoint = { x: number; y: number; label?: string };
export type Plot = { title: Bi; xRange: [number, number]; yRange: [number, number]; curves: Curve[]; points?: PlotPoint[] };

// ---------------------------------------------------------------------
// 0. THÔNG TIN BÀI HỌC
// ---------------------------------------------------------------------
export const LESSON_META = {
  id: 'toan11-bai20-ham-so-mu-ham-so-logarit',
  title: T('Bài 20: Hàm số mũ và hàm số lôgarit', 'Lesson 20: Exponential and Logarithmic Functions'),
  chapter: T('Chương VI. Hàm số mũ và hàm số lôgarit', 'Chapter VI. Exponential and Logarithmic Functions'),
  book: T(
    'Toán 11 (tập hai) – Kết nối tri thức với cuộc sống · Trang 16–19',
    'Grade 11 Mathematics (Volume 2) – Knowledge Connects with Life · Pages 16–19'
  ),
  pageRange: [16, 19] as [number, number],
  terms: [
    T('Hàm số mũ', 'Exponential function'),
    T('Hàm số lôgarit', 'Logarithmic function'),
  ],
  skills: [
    T('Nhận biết hàm số mũ và hàm số lôgarit. Nêu một số ví dụ thực tế về hàm số mũ, hàm số lôgarit.', 'Recognize exponential and logarithmic functions. Give some real-life examples of them.'),
    T('Nhận dạng đồ thị của các hàm số mũ, hàm số lôgarit.', 'Recognize the graphs of exponential and logarithmic functions.'),
    T('Giải thích các tính chất của hàm số mũ, hàm số lôgarit thông qua đồ thị của chúng.', 'Explain the properties of exponential and logarithmic functions through their graphs.'),
    T('Giải quyết một số vấn đề có liên quan đến môn học khác hoặc thực tiễn gắn với hàm số mũ và hàm số lôgarit.', 'Solve problems related to other subjects or real life that involve exponential and logarithmic functions.'),
  ],
  openingQuestion: T(
    r`Sự tăng trưởng dân số được ước tính theo công thức tăng trưởng mũ sau: $A = Pe^{rt}$, trong đó $P$ là dân số của năm lấy làm mốc, $A$ là dân số sau $t$ năm, $r$ là tỉ lệ tăng dân số hằng năm. Biết rằng vào năm 2020, dân số Việt Nam khoảng 97,34 triệu người và tỉ lệ tăng dân số là 0,91% (theo danso.org). Nếu tỉ lệ tăng dân số này giữ nguyên, hãy ước tính dân số Việt Nam vào năm 2050.`,
    r`Population growth is estimated by the exponential growth formula $A = Pe^{rt}$, where $P$ is the population in the base year, $A$ is the population after $t$ years, and $r$ is the annual population growth rate. In 2020 the population of Vietnam was about 97.34 million and the growth rate was 0.91% (according to danso.org). If this growth rate stays the same, estimate the population of Vietnam in 2050.`
  ),
};

// ---------------------------------------------------------------------
// 1. CHUỖI GIAO DIỆN (không cần AI dịch)
// ---------------------------------------------------------------------
export const UI_STRINGS: Record<string, Bi> = {
  appTitle: T('Trợ lý học Toán 11 – Hàm số mũ và lôgarit', 'Grade 11 Math Assistant – Exponential and Logarithmic Functions'),
  tab1: T('Lý thuyết', 'Theory'),
  tab2: T('Phòng thí nghiệm', 'Function Lab'),
  tab3: T('SGK tương tác', 'Interactive Textbook'),
  tab4: T('Luyện tập', 'Practice'),
  tab5: T('Gia sư AI', 'AI Tutor'),
  formulaSheet: T('Công thức cần nhớ', 'Key Formulas'),
  glossary: T('Bảng tra từ vựng', 'Glossary'),
  hint: T('Gợi ý từng bước', 'Step-by-step hint'),
  nextHint: T('Gợi ý tiếp', 'Next hint'),
  solution: T('Lời giải chi tiết', 'Full solution'),
  listenProblem: T('Nghe đề', 'Listen to problem'),
  listenSolution: T('Nghe lời giải', 'Listen to solution'),
  stop: T('Dừng', 'Stop'),
  readToCheck: T('Đọc để kiểm tra', 'Read to check'),
  listen: T('Nghe', 'Listen'),
  submit: T('Chấm điểm', 'Check answers'),
  retry: T('Làm lại', 'Try again'),
  correct: T('Chính xác!', 'Correct!'),
  wrong: T('Chưa đúng', 'Not quite'),
  true_: T('Đúng', 'True'),
  false_: T('Sai', 'False'),
  yourAnswer: T('Nhập đáp số', 'Type your answer'),
  pitfall: T('Mẹo tránh bẫy', 'Watch out'),
  simple: T('Hiểu nhanh', 'Quick idea'),
  page: T('Trang', 'Page'),
  level_basic: T('Cơ bản', 'Basic'),
  level_standard: T('Chuẩn', 'Standard'),
  level_advanced: T('Nâng cao', 'Advanced'),
  lv_nb: T('Nhận biết', 'Recall'),
  lv_th: T('Thông hiểu', 'Comprehension'),
  lv_vd: T('Vận dụng', 'Application'),
  part1: T('Phần I. Trắc nghiệm nhiều lựa chọn', 'Part I. Multiple choice'),
  part2: T('Phần II. Trắc nghiệm Đúng/Sai', 'Part II. True/False'),
  part3: T('Phần III. Trả lời ngắn', 'Part III. Short answer'),
  kind_ch: T('Câu hỏi', 'Question'),
  kind_eb: T('Em có biết', 'Did you know'),
  kind_mt: T('Máy tính cầm tay', 'Calculator'),
  speechUnsupported: T(
    'Trình duyệt này không hỗ trợ nhận dạng giọng nói. Hãy dùng Chrome hoặc Edge để dùng nút “Đọc để kiểm tra”.',
    'This browser does not support speech recognition. Please use Chrome or Edge for the “Read to check” button.'
  ),
};

// ---------------------------------------------------------------------
// 2. LÝ THUYẾT (Tab 1) – 4 mục, có canvas tương tác
//    canvas: 'growth' | 'exp-fn' | 'log-fn' | 'models'  (xem prompt)
// ---------------------------------------------------------------------
export const THEORY_SECTIONS = [
  {
    id: 'muc-0',
    pages: '16',
    canvas: 'growth',
    title: T('Mở đầu: Tăng trưởng mũ $A = Pe^{rt}$', 'Opening: Exponential growth $A = Pe^{rt}$'),
    theory: [
      T(
        r`Sự tăng trưởng dân số được ước tính theo công thức tăng trưởng mũ: $$A = Pe^{rt},$$ trong đó $P$ là dân số của năm lấy làm mốc, $A$ là dân số sau $t$ năm, $r$ là tỉ lệ tăng dân số hằng năm.`,
        r`Population growth is estimated by the exponential growth formula: $$A = Pe^{rt},$$ where $P$ is the population in the base year, $A$ is the population after $t$ years, and $r$ is the annual growth rate.`
      ),
      T(
        r`Việt Nam năm 2020: $P = 97{,}34$ (triệu người), $r = 0{,}91\% = 0{,}0091$. Đến năm 2050 là $t = 30$ năm: $A = 97{,}34 \cdot e^{0{,}0091 \cdot 30}$. Dân số $A$ phụ thuộc vào thời gian $t$ qua một hàm số có biến ở SỐ MŨ: đó là hàm số mũ.`,
        r`Vietnam in 2020: $P = 97.34$ (million people), $r = 0.91\% = 0.0091$. By 2050, $t = 30$ years: $A = 97.34 \cdot e^{0.0091 \cdot 30}$. The population $A$ depends on time $t$ through a function with the variable in the EXPONENT: an exponential function.`
      ),
    ],
    simple: T(
      r`Trong hàm số mũ, biến nằm ở số mũ, ví dụ $y = e^{0{,}0091 t}$. Mỗi năm qua đi, dân số được nhân thêm cùng một hệ số, nên càng về sau càng tăng nhanh.`,
      r`In an exponential function the variable is in the exponent, for example $y = e^{0.0091 t}$. Each passing year multiplies the population by the same factor, so it grows faster and faster.`
    ),
    pitfall: T(
      r`$r$ phải ở dạng số thập phân: $0{,}91\% = 0{,}0091$ (không phải $0{,}91$).
$t$ là số năm tính TỪ năm mốc: từ 2020 đến 2050 thì $t = 30$ (không phải $2050$).`,
      r`$r$ must be a decimal: $0.91\% = 0.0091$ (not $0.91$).
$t$ is the number of years counted FROM the base year: from 2020 to 2050, $t = 30$ (not $2050$).`
    ),
  },
  {
    id: 'muc-1',
    pages: '16–17',
    canvas: 'exp-fn',
    title: T('1. Hàm số mũ', '1. The exponential function'),
    theory: [
      T(
        r`Cho $a$ là số thực dương khác $1$. Hàm số $y = a^x$ được gọi là hàm số mũ cơ số $a$.`,
        r`Let $a$ be a positive real number different from $1$. The function $y = a^x$ is called the exponential function with base $a$.`
      ),
      T(
        r`Tính chất của hàm số mũ $y = a^x$:
• Có tập xác định là $\mathbb{R}$ và tập giá trị là $(0; +\infty)$;
• Đồng biến trên $\mathbb{R}$ khi $a > 1$ và nghịch biến trên $\mathbb{R}$ khi $0 < a < 1$;
• Liên tục trên $\mathbb{R}$;
• Có đồ thị đi qua các điểm $(0; 1)$, $(1; a)$ và luôn nằm phía trên trục hoành.`,
        r`Properties of the exponential function $y = a^x$:
• The domain is $\mathbb{R}$ and the range is $(0; +\infty)$;
• Increasing on $\mathbb{R}$ when $a > 1$ and decreasing on $\mathbb{R}$ when $0 < a < 1$;
• Continuous on $\mathbb{R}$;
• Its graph passes through the points $(0; 1)$, $(1; a)$ and always lies above the $x$-axis.`
      ),
      T(
        r`Ví dụ 1: đồ thị $y = \left(\dfrac{1}{2}\right)^x$ đi qua các điểm $(-3; 8)$, $(-2; 4)$, $(-1; 2)$, $(0; 1)$, $\left(1; \dfrac{1}{2}\right)$, $\left(2; \dfrac{1}{4}\right)$, $\left(3; \dfrac{1}{8}\right)$ (hàm này còn viết là $y = 2^{-x}$) và là đường đi xuống.`,
        r`Example 1: the graph of $y = \left(\dfrac{1}{2}\right)^x$ passes through $(-3; 8)$, $(-2; 4)$, $(-1; 2)$, $(0; 1)$, $\left(1; \dfrac{1}{2}\right)$, $\left(2; \dfrac{1}{4}\right)$, $\left(3; \dfrac{1}{8}\right)$ (this function is also written $y = 2^{-x}$) and goes downward.`
      ),
    ],
    simple: T(
      r`Cơ số $a > 1$: đồ thị “đi lên” khi sang phải (tăng nhanh). Cơ số $0 < a < 1$: đồ thị “đi xuống” khi sang phải (giảm dần về gần $0$). Cả hai đều đi qua $(0; 1)$ và không bao giờ chạm trục hoành.`,
      r`Base $a > 1$: the graph “goes up” to the right (grows fast). Base $0 < a < 1$: the graph “goes down” to the right (shrinks toward $0$). Both pass through $(0; 1)$ and never touch the $x$-axis.`
    ),
    pitfall: T(
      r`$y = x^{-2}$ KHÔNG phải hàm số mũ (biến ở cơ số, đó là hàm luỹ thừa). Hàm số mũ phải có biến ở SỐ MŨ và cơ số là hằng số dương khác $1$.
$y = 2^{-x} = \left(\dfrac{1}{2}\right)^x$ LÀ hàm số mũ cơ số $\dfrac{1}{2}$ nên nghịch biến. $y = 8^{\frac{x}{3}} = \left(8^{\frac{1}{3}}\right)^x = 2^x$ là hàm số mũ cơ số $2$.
Giá trị của $a^x$ luôn dương: đồ thị không bao giờ nằm dưới trục hoành.`,
      r`$y = x^{-2}$ is NOT an exponential function (the variable is in the base: that is a power function). An exponential function must have the variable in the EXPONENT and a constant positive base different from $1$.
$y = 2^{-x} = \left(\dfrac{1}{2}\right)^x$ IS an exponential function with base $\dfrac{1}{2}$, hence decreasing. $y = 8^{\frac{x}{3}} = \left(8^{\frac{1}{3}}\right)^x = 2^x$ is an exponential function with base $2$.
The value of $a^x$ is always positive: the graph is never below the $x$-axis.`
    ),
  },
  {
    id: 'muc-2',
    pages: '18–19',
    canvas: 'log-fn',
    title: T('2. Hàm số lôgarit', '2. The logarithmic function'),
    theory: [
      T(
        r`Cho $a$ là số thực dương khác $1$. Hàm số $y = \log_a x$ được gọi là hàm số lôgarit cơ số $a$.`,
        r`Let $a$ be a positive real number different from $1$. The function $y = \log_a x$ is called the logarithmic function with base $a$.`
      ),
      T(
        r`Tính chất của hàm số lôgarit $y = \log_a x$:
• Có tập xác định là $(0; +\infty)$ và tập giá trị là $\mathbb{R}$;
• Đồng biến trên $(0; +\infty)$ khi $a > 1$ và nghịch biến trên $(0; +\infty)$ khi $0 < a < 1$;
• Liên tục trên $(0; +\infty)$;
• Có đồ thị đi qua các điểm $(1; 0)$, $(a; 1)$ và luôn nằm bên phải trục tung.`,
        r`Properties of the logarithmic function $y = \log_a x$:
• The domain is $(0; +\infty)$ and the range is $\mathbb{R}$;
• Increasing on $(0; +\infty)$ when $a > 1$ and decreasing on $(0; +\infty)$ when $0 < a < 1$;
• Continuous on $(0; +\infty)$;
• Its graph passes through the points $(1; 0)$, $(a; 1)$ and always lies to the right of the $y$-axis.`
      ),
      T(
        r`HĐ4: với $y = \log_2 x$, các điểm $\left(2^{-3}; -3\right)$, $\left(2^{-2}; -2\right)$, $\left(2^{-1}; -1\right)$, $(1; 0)$, $(2; 1)$, $(2^2; 2)$, $(2^3; 3)$ nằm trên đồ thị. Ví dụ 2: đồ thị $y = \log_{\frac{1}{2}} x$ đi qua $(8; -3)$, $(4; -2)$, $(2; -1)$, $(1; 0)$, $\left(\dfrac{1}{2}; 1\right)$, $\left(\dfrac{1}{4}; 2\right)$, $\left(\dfrac{1}{8}; 3\right)$ và là đường đi xuống.`,
        r`Activity 4: for $y = \log_2 x$ the points $\left(2^{-3}; -3\right)$, $\left(2^{-2}; -2\right)$, $\left(2^{-1}; -1\right)$, $(1; 0)$, $(2; 1)$, $(2^2; 2)$, $(2^3; 3)$ lie on the graph. Example 2: the graph of $y = \log_{\frac{1}{2}} x$ passes through $(8; -3)$, $(4; -2)$, $(2; -1)$, $(1; 0)$, $\left(\dfrac{1}{2}; 1\right)$, $\left(\dfrac{1}{4}; 2\right)$, $\left(\dfrac{1}{8}; 3\right)$ and goes downward.`
      ),
    ],
    simple: T(
      r`Hàm số lôgarit chỉ có nghĩa với $x > 0$, nên đồ thị nằm hoàn toàn bên phải trục tung. Cơ số $a > 1$: đi lên chậm dần; $0 < a < 1$: đi xuống. Cả hai cắt trục hoành tại $(1; 0)$.`,
      r`A logarithmic function is defined only for $x > 0$, so its graph lies entirely to the right of the $y$-axis. Base $a > 1$: goes up more and more slowly; $0 < a < 1$: goes down. Both cross the $x$-axis at $(1; 0)$.`
    ),
    pitfall: T(
      r`$y = \log_x 2$ và $y = \log_{\frac{1}{x}} 5$ KHÔNG phải hàm số lôgarit vì cơ số chứa biến. $y = \log_{2^{-2}} x$ thì LÀ hàm số lôgarit (cơ số $2^{-2} = \dfrac{1}{4}$), $y = \log_{\sqrt{3}} x$ cũng vậy.
Tìm tập xác định của $y = \log f(x)$: cần $f(x) > 0$. Ví dụ $y = \log|x + 3|$ cần $|x + 3| > 0$, tức $x \ne -3$; $y = \ln(4 - x^2)$ cần $4 - x^2 > 0$, tức $-2 < x < 2$.`,
      r`$y = \log_x 2$ and $y = \log_{\frac{1}{x}} 5$ are NOT logarithmic functions because the base contains the variable. $y = \log_{2^{-2}} x$ IS a logarithmic function (base $2^{-2} = \dfrac{1}{4}$), and so is $y = \log_{\sqrt{3}} x$.
To find the domain of $y = \log f(x)$: we need $f(x) > 0$. For example $y = \log|x + 3|$ needs $|x + 3| > 0$, that is $x \ne -3$; $y = \ln(4 - x^2)$ needs $4 - x^2 > 0$, that is $-2 < x < 2$.`
    ),
  },
  {
    id: 'muc-3',
    pages: '19',
    canvas: 'models',
    title: T('Ứng dụng: các mô hình mũ và lôgarit', 'Applications: exponential and logarithmic models'),
    theory: [
      T(
        r`Tăng trưởng mũ: $A = Pe^{rt}$ với $r > 0$ (dân số). Phân rã mũ: $m(t) = 13e^{-0{,}015t}$ (khối lượng chất phóng xạ còn lại sau $t$ ngày) có số mũ ÂM nên giảm dần theo $t$.`,
        r`Exponential growth: $A = Pe^{rt}$ with $r > 0$ (population). Exponential decay: $m(t) = 13e^{-0.015t}$ (mass of a radioactive substance left after $t$ days) has a NEGATIVE exponent and decreases as $t$ grows.`
      ),
      T(
        r`Mô hình lôgarit: khả năng nhớ trung bình $M(t) = 75 - 20\ln(t + 1)$ (đơn vị: %), $0 \le t \le 12$ tháng; vì $\ln(t + 1)$ tăng nên $M(t)$ giảm chậm dần.`,
        r`A logarithmic model: the average recall ability $M(t) = 75 - 20\ln(t + 1)$ (in %), $0 \le t \le 12$ months; since $\ln(t + 1)$ increases, $M(t)$ decreases more and more slowly.`
      ),
    ],
    simple: T(
      r`Hàm số mũ mô tả những đại lượng nhân lên (hay giảm đi) cùng một tỉ lệ sau mỗi khoảng thời gian bằng nhau. Hàm số lôgarit mô tả những đại lượng thay đổi nhanh lúc đầu rồi chậm dần.`,
      r`Exponential functions describe quantities that are multiplied (or reduced) by the same ratio over equal time intervals. Logarithmic functions describe quantities that change quickly at first and then more slowly.`
    ),
    pitfall: T(
      r`Chú ý dấu của số mũ: $e^{0{,}0091 t}$ tăng, $e^{-0{,}015 t}$ giảm.
Khi thay số vào $\ln(t + 1)$, cộng $1$ TRƯỚC rồi mới lấy $\ln$: $t = 6$ thì $\ln 7$, không phải $\ln 6 + 1$.`,
      r`Watch the sign of the exponent: $e^{0.0091 t}$ grows, $e^{-0.015 t}$ decays.
When substituting into $\ln(t + 1)$, add $1$ FIRST and then take $\ln$: $t = 6$ gives $\ln 7$, not $\ln 6 + 1$.`
    ),
  },
];

// ---------------------------------------------------------------------
// 3. BẢNG TÓM TẮT CÔNG THỨC CẦN NHỚ
// ---------------------------------------------------------------------
export const FORMULA_SHEET = [
  {
    group: T('Hàm số mũ $y = a^x$ ($0 < a \\ne 1$)', 'Exponential function $y = a^x$ ($0 < a \\ne 1$)'),
    rows: [
      {
        name: T('Tập xác định, tập giá trị', 'Domain and range'),
        tex: T(r`D = \mathbb{R} \ ;\quad \text{tập giá trị } (0; +\infty)`, r`D = \mathbb{R} \ ;\quad \text{range } (0; +\infty)`),
        note: T('Liên tục trên $\\mathbb{R}$.', 'Continuous on $\\mathbb{R}$.'),
      },
      {
        name: T('Chiều biến thiên', 'Monotonicity'),
        tex: T(r`a > 1:\ \text{đồng biến} \ ;\quad 0 < a < 1:\ \text{nghịch biến}`, r`a > 1:\ \text{increasing} \ ;\quad 0 < a < 1:\ \text{decreasing}`),
        note: T('Trên toàn $\\mathbb{R}$.', 'On all of $\\mathbb{R}$.'),
      },
      {
        name: T('Điểm đồ thị đi qua', 'Points on the graph'),
        tex: T(r`(0; 1) \ ,\ (1; a)`, r`(0; 1) \ ,\ (1; a)`),
        note: T('Đồ thị luôn nằm phía trên trục hoành.', 'The graph is always above the $x$-axis.'),
      },
    ],
  },
  {
    group: T('Hàm số lôgarit $y = \\log_a x$ ($0 < a \\ne 1$)', 'Logarithmic function $y = \\log_a x$ ($0 < a \\ne 1$)'),
    rows: [
      {
        name: T('Tập xác định, tập giá trị', 'Domain and range'),
        tex: T(r`D = (0; +\infty) \ ;\quad \text{tập giá trị } \mathbb{R}`, r`D = (0; +\infty) \ ;\quad \text{range } \mathbb{R}`),
        note: T('Liên tục trên $(0; +\\infty)$.', 'Continuous on $(0; +\\infty)$.'),
      },
      {
        name: T('Chiều biến thiên', 'Monotonicity'),
        tex: T(r`a > 1:\ \text{đồng biến} \ ;\quad 0 < a < 1:\ \text{nghịch biến}`, r`a > 1:\ \text{increasing} \ ;\quad 0 < a < 1:\ \text{decreasing}`),
        note: T('Trên $(0; +\\infty)$.', 'On $(0; +\\infty)$.'),
      },
      {
        name: T('Điểm đồ thị đi qua', 'Points on the graph'),
        tex: T(r`(1; 0) \ ,\ (a; 1)`, r`(1; 0) \ ,\ (a; 1)`),
        note: T('Đồ thị luôn nằm bên phải trục tung.', 'The graph is always to the right of the $y$-axis.'),
      },
      {
        name: T('Tập xác định của $y = \\log f(x)$', 'Domain of $y = \\log f(x)$'),
        tex: T(r`f(x) > 0`, r`f(x) > 0`),
        note: T('Ví dụ $\\ln(4 - x^2)$: $-2 < x < 2$.', 'Example $\\ln(4 - x^2)$: $-2 < x < 2$.'),
      },
    ],
  },
  {
    group: T('Mô hình thực tế', 'Real-life models'),
    rows: [
      {
        name: T('Tăng trưởng mũ', 'Exponential growth'),
        tex: T(r`A = Pe^{rt}`, r`A = Pe^{rt}`),
        note: T('$P$ mốc, $r$ tỉ lệ năm (thập phân), $t$ số năm từ mốc.', '$P$ base value, $r$ annual rate (decimal), $t$ years from the base.'),
      },
      {
        name: T('Phân rã mũ (ví dụ)', 'Exponential decay (example)'),
        tex: T(r`m(t) = 13e^{-0{,}015t}`, r`m(t) = 13e^{-0.015t}`),
        note: T('Số mũ âm: giảm dần.', 'Negative exponent: decreasing.'),
      },
      {
        name: T('Mô hình lôgarit (ví dụ)', 'Logarithmic model (example)'),
        tex: T(r`M(t) = 75 - 20\ln(t + 1)`, r`M(t) = 75 - 20\ln(t + 1)`),
        note: T('$0 \\le t \\le 12$ tháng.', '$0 \\le t \\le 12$ months.'),
      },
    ],
  },
];

// ---------------------------------------------------------------------
// 4. BẢNG TRA TỪ VỰNG (chỉ hiện ở chế độ English) + CÁCH ĐỌC CÔNG THỨC
//    ipa: dùng ký tự IPA chuẩn, KHÔNG dùng dấu ghép (combining) để tránh lỗi font trên điện thoại
// ---------------------------------------------------------------------
export type GlossaryEntry = {
  term: string; ipa: string; viRead: string; vi: string; cat: 'function' | 'graph' | 'models' | 'tasks';
  example: string; exampleVi: string;
};
export const GLOSSARY: GlossaryEntry[] = [
  { term: 'function', ipa: '/ˈfʌŋk.ʃən/', viRead: 'phắng-sần', vi: 'hàm số', cat: 'function', example: 'The function y equals two to the power x.', exampleVi: 'Hàm số y bằng 2 mũ x.' },
  { term: 'exponential function', ipa: '/ˌek.spoʊˈnen.ʃəl ˈfʌŋk.ʃən/', viRead: 'ếch-xpô-nen-sồ phắng-sần', vi: 'hàm số mũ', cat: 'function', example: 'The base of an exponential function is positive and not one.', exampleVi: 'Cơ số của hàm số mũ dương và khác 1.' },
  { term: 'logarithmic function', ipa: '/ˌlɔː.ɡəˈrɪð.mɪk ˈfʌŋk.ʃən/', viRead: 'lo-gờ-rít-mích phắng-sần', vi: 'hàm số lôgarit', cat: 'function', example: 'A logarithmic function is defined for positive x.', exampleVi: 'Hàm số lôgarit xác định với x dương.' },
  { term: 'power function', ipa: '/ˈpaʊ.ər ˈfʌŋk.ʃən/', viRead: 'pao-ờ phắng-sần', vi: 'hàm số luỹ thừa', cat: 'function', example: 'Y equals x to the power negative two is a power function.', exampleVi: 'y = x^(-2) là hàm số luỹ thừa.' },
  { term: 'base', ipa: '/beɪs/', viRead: 'bêx', vi: 'cơ số', cat: 'function', example: 'The base is a positive number other than one.', exampleVi: 'Cơ số là số dương khác 1.' },
  { term: 'exponent', ipa: '/ɪkˈspoʊ.nənt/', viRead: 'ích-xpô-nần', vi: 'số mũ', cat: 'function', example: 'In an exponential function the variable is in the exponent.', exampleVi: 'Trong hàm số mũ, biến nằm ở số mũ.' },
  { term: 'variable', ipa: '/ˈver.i.ə.bəl/', viRead: 've-ri-ờ-bồ', vi: 'biến số', cat: 'function', example: 'The variable x is in the exponent.', exampleVi: 'Biến x nằm ở số mũ.' },
  { term: 'domain', ipa: '/doʊˈmeɪn/', viRead: 'đô-mên', vi: 'tập xác định', cat: 'function', example: 'The domain of the exponential function is the set of real numbers.', exampleVi: 'Tập xác định của hàm số mũ là tập số thực.' },
  { term: 'range', ipa: '/reɪndʒ/', viRead: 'rên-ch', vi: 'tập giá trị', cat: 'function', example: 'The range is the interval zero to plus infinity.', exampleVi: 'Tập giá trị là khoảng (0; +∞).' },
  { term: 'set of real numbers', ipa: '/set əv ˈriː.əl ˈnʌm.bərz/', viRead: 'xét ờv ri-ồ nam-bờz', vi: 'tập số thực', cat: 'function', example: 'The domain is the set of real numbers.', exampleVi: 'Tập xác định là tập số thực.' },
  { term: 'interval', ipa: '/ˈɪn.tər.vəl/', viRead: 'in-tờ-vồ', vi: 'khoảng', cat: 'function', example: 'The domain is the interval zero to plus infinity.', exampleVi: 'Tập xác định là khoảng (0; +∞).' },
  { term: 'increasing', ipa: '/ɪnˈkriː.sɪŋ/', viRead: 'in-cri-xinh', vi: 'đồng biến', cat: 'function', example: 'The function is increasing when the base is greater than one.', exampleVi: 'Hàm số đồng biến khi cơ số lớn hơn 1.' },
  { term: 'decreasing', ipa: '/dɪˈkriː.sɪŋ/', viRead: 'đi-cri-xinh', vi: 'nghịch biến', cat: 'function', example: 'The function is decreasing when the base is between zero and one.', exampleVi: 'Hàm số nghịch biến khi cơ số nằm giữa 0 và 1.' },
  { term: 'continuous', ipa: '/kənˈtɪn.ju.əs/', viRead: 'cần-tin-niu-ợt', vi: 'liên tục', cat: 'function', example: 'The function is continuous on the real line.', exampleVi: 'Hàm số liên tục trên tập số thực.' },
  { term: 'positive', ipa: '/ˈpɑː.zə.tɪv/', viRead: 'pa-zờ-tiv', vi: 'dương', cat: 'function', example: 'The value of a to the x is always positive.', exampleVi: 'Giá trị của a^x luôn dương.' },
  { term: 'graph', ipa: '/ɡræf/', viRead: 'grạf', vi: 'đồ thị', cat: 'graph', example: 'Draw the graph of the function.', exampleVi: 'Vẽ đồ thị của hàm số.' },
  { term: 'coordinate plane', ipa: '/koʊˈɔːr.dɪ.nət pleɪn/', viRead: 'cô-o-đi-nợt plên', vi: 'mặt phẳng toạ độ', cat: 'graph', example: 'Plot the points on the coordinate plane.', exampleVi: 'Biểu diễn các điểm trên mặt phẳng toạ độ.' },
  { term: 'x-axis', ipa: '/ˈeks ˌæk.sɪs/', viRead: 'ếch-x ák-xít', vi: 'trục hoành', cat: 'graph', example: 'The graph lies above the x-axis.', exampleVi: 'Đồ thị nằm phía trên trục hoành.' },
  { term: 'y-axis', ipa: '/ˈwaɪ ˌæk.sɪs/', viRead: 'oai ák-xít', vi: 'trục tung', cat: 'graph', example: 'The graph lies to the right of the y-axis.', exampleVi: 'Đồ thị nằm bên phải trục tung.' },
  { term: 'point', ipa: '/pɔɪnt/', viRead: 'poin-t', vi: 'điểm', cat: 'graph', example: 'The graph passes through the point zero, one.', exampleVi: 'Đồ thị đi qua điểm (0; 1).' },
  { term: 'table of values', ipa: '/ˈteɪ.bəl əv ˈvæl.juːz/', viRead: 'tê-bồ ờv van-liuz', vi: 'bảng giá trị', cat: 'graph', example: 'Complete the table of values.', exampleVi: 'Hoàn thành bảng giá trị.' },
  { term: 'pass through', ipa: '/pæs θruː/', viRead: 'pát thru', vi: 'đi qua', cat: 'graph', example: 'The graph passes through the point one, a.', exampleVi: 'Đồ thị đi qua điểm (1; a).' },
  { term: 'above', ipa: '/əˈbʌv/', viRead: 'ờ-bắv', vi: 'phía trên', cat: 'graph', example: 'The graph is above the x-axis.', exampleVi: 'Đồ thị ở phía trên trục hoành.' },
  { term: 'to the right of', ipa: '/tuː ðə raɪt əv/', viRead: 'tu đờ rai-t ờv', vi: 'bên phải', cat: 'graph', example: 'The graph is to the right of the y-axis.', exampleVi: 'Đồ thị ở bên phải trục tung.' },
  { term: 'curve', ipa: '/kɜːrv/', viRead: 'cờ-v', vi: 'đường cong', cat: 'graph', example: 'Connect the points to get a curve.', exampleVi: 'Nối các điểm lại được một đường cong.' },
  { term: 'sketch', ipa: '/sketʃ/', viRead: 'xkét-ch', vi: 'vẽ phác', cat: 'graph', example: 'Sketch the graph of y equals three to the x.', exampleVi: 'Vẽ phác đồ thị y = 3^x.' },
  { term: 'population', ipa: '/ˌpɑː.pjəˈleɪ.ʃən/', viRead: 'pa-piờ-lê-sần', vi: 'dân số', cat: 'models', example: 'The population of Vietnam was about ninety-seven million.', exampleVi: 'Dân số Việt Nam khoảng 97 triệu.' },
  { term: 'growth rate', ipa: '/ɡroʊθ reɪt/', viRead: 'grô-th rêt', vi: 'tỉ lệ tăng trưởng', cat: 'models', example: 'The annual growth rate is point nine one percent.', exampleVi: 'Tỉ lệ tăng hằng năm là 0,91%.' },
  { term: 'exponential growth', ipa: '/ˌek.spoʊˈnen.ʃəl ɡroʊθ/', viRead: 'ếch-xpô-nen-sồ grô-th', vi: 'tăng trưởng mũ', cat: 'models', example: 'Population growth can be modeled by exponential growth.', exampleVi: 'Tăng trưởng dân số có thể mô hình hoá bằng tăng trưởng mũ.' },
  { term: 'decay', ipa: '/dɪˈkeɪ/', viRead: 'đi-kê', vi: 'phân rã', cat: 'models', example: 'The mass decays over time.', exampleVi: 'Khối lượng phân rã theo thời gian.' },
  { term: 'radioactive substance', ipa: '/ˌreɪ.di.oʊˈæk.tɪv ˈsʌb.stəns/', viRead: 'rê-đi-ô-ác-tiv sấp-xtần-x', vi: 'chất phóng xạ', cat: 'models', example: 'The radioactive substance decays slowly.', exampleVi: 'Chất phóng xạ phân rã chậm.' },
  { term: 'mass', ipa: '/mæs/', viRead: 'mát-x', vi: 'khối lượng', cat: 'models', example: 'Find the mass after forty-five days.', exampleVi: 'Tìm khối lượng sau 45 ngày.' },
  { term: 'remaining', ipa: '/rɪˈmeɪ.nɪŋ/', viRead: 'ri-mê-ninh', vi: 'còn lại', cat: 'models', example: 'What mass remains after forty-five days?', exampleVi: 'Khối lượng còn lại sau 45 ngày là bao nhiêu?' },
  { term: 'average', ipa: '/ˈæv.rɪdʒ/', viRead: 'áp-vờ-rích', vi: 'trung bình', cat: 'models', example: 'The average memory ability after six months.', exampleVi: 'Khả năng nhớ trung bình sau 6 tháng.' },
  { term: 'percent', ipa: '/pərˈsent/', viRead: 'pờ-xen-t', vi: 'phần trăm', cat: 'models', example: 'The result is given in percent.', exampleVi: 'Kết quả tính theo phần trăm.' },
  { term: 'million', ipa: '/ˈmɪl.jən/', viRead: 'min-diần', vi: 'triệu', cat: 'models', example: 'About one hundred twenty-eight million people.', exampleVi: 'Khoảng 128 triệu người.' },
  { term: 'estimate', ipa: '/ˈes.tə.meɪt/', viRead: 'ét-xờ-mết', vi: 'ước tính', cat: 'tasks', example: 'Estimate the population in two thousand fifty.', exampleVi: 'Ước tính dân số năm 2050.' },
  { term: 'find the domain', ipa: '/faɪnd ðə doʊˈmeɪn/', viRead: 'phai-nd đờ đô-mên', vi: 'tìm tập xác định', cat: 'tasks', example: 'Find the domain of the function.', exampleVi: 'Tìm tập xác định của hàm số.' },
  { term: 'draw the graph', ipa: '/drɔː ðə ɡræf/', viRead: 'đro đờ grạf', vi: 'vẽ đồ thị', cat: 'tasks', example: 'Draw the graph of each function.', exampleVi: 'Vẽ đồ thị mỗi hàm số.' },
  { term: 'conclude', ipa: '/kənˈkluːd/', viRead: 'cần-clud', vi: 'kết luận', cat: 'tasks', example: 'Conclude the range and the monotonicity.', exampleVi: 'Kết luận về tập giá trị và tính biến thiên.' },
  { term: 'round', ipa: '/raʊnd/', viRead: 'raon-d', vi: 'làm tròn', cat: 'tasks', example: 'Round to the second decimal place.', exampleVi: 'Làm tròn đến chữ số thập phân thứ hai.' },
  { term: 'calculator', ipa: '/ˈkæl.kjə.leɪ.tər/', viRead: 'cal-kiờ-lê-tờ', vi: 'máy tính cầm tay', cat: 'tasks', example: 'Use a calculator to find the value.', exampleVi: 'Dùng máy tính cầm tay để tìm giá trị.' },
];

// Cách đọc công thức bằng tiếng Anh (dùng cho mục "Reading formulas aloud" và để kiểm tra nút Đọc)
export const FORMULA_READING = [
  { tex: r`y = a^x`, say: 'y equals a to the power x', vi: 'y bằng a mũ x' },
  { tex: r`y = 2^{-x}`, say: 'y equals two to the power negative x', vi: 'y bằng 2 mũ âm x' },
  { tex: r`y = \left(\dfrac{1}{2}\right)^x`, say: 'y equals, one half, all to the power x', vi: 'y bằng (1/2) mũ x' },
  { tex: r`y = \log_a x`, say: 'y equals log base a of x', vi: 'y bằng log cơ số a của x' },
  { tex: r`y = \log_{\frac{1}{2}} x`, say: 'y equals log base one half of x', vi: 'y bằng log cơ số 1/2 của x' },
  { tex: r`D = \mathbb{R}`, say: 'the domain D is the set of real numbers', vi: 'tập xác định D là tập số thực' },
  { tex: r`D = (0; +\infty)`, say: 'the domain D is the open interval from zero to plus infinity', vi: 'tập xác định D là khoảng từ 0 đến dương vô cực' },
  { tex: r`\text{range } (0; +\infty)`, say: 'the range is the interval from zero to plus infinity', vi: 'tập giá trị là khoảng (0; +∞)' },
  { tex: r`(0; 1), (1; a)`, say: 'the points zero comma one, and one comma a', vi: 'các điểm (0; 1) và (1; a)' },
  { tex: r`A = Pe^{rt}`, say: 'A equals P times e to the power r t', vi: 'A bằng P nhân e mũ r t' },
  { tex: r`m(t) = 13e^{-0.015t}`, say: 'm of t equals thirteen times e to the power negative zero point zero one five t', vi: 'm(t) bằng 13 nhân e mũ âm 0,015 t' },
  { tex: r`M(t) = 75 - 20\ln(t + 1)`, say: 'M of t equals seventy-five minus twenty times natural log of, t plus one', vi: 'M(t) bằng 75 trừ 20 nhân ln của (t cộng 1)' },
  { tex: r`y = \ln(4 - x^2)`, say: 'y equals natural log of, four minus x squared', vi: 'y bằng ln của (4 trừ x bình phương)' },
];
// ---------------------------------------------------------------------
// 5. SGK TƯƠNG TÁC (Tab 3) – theo đúng thứ tự trang 16 → 19
//    hint: mỗi DÒNG là một bước gợi ý (hiện lần lượt từng dòng khi bấm "Gợi ý tiếp")
//    solution: mỗi dòng là một bước/ý của lời giải
//    plots: (tuỳ chọn) đồ thị vẽ bằng app khi bấm "Xem đồ thị"
//    teacherNote: ghi chú cho giáo viên – KHÔNG hiển thị cho học sinh
//    kind: 'khoi-dong' | 'hd' | 'ch' | 'vd' | 'lt' | 'vdung' | 'mt' | 'bt' | 'eb'
// ---------------------------------------------------------------------
export type SgkItem = {
  id: string; page: number; sectionId: string;
  kind: 'khoi-dong' | 'hd' | 'ch' | 'vd' | 'lt' | 'vdung' | 'mt' | 'bt' | 'eb';
  name: Bi; level: Level; problem: Bi; hint: Bi; solution: Bi;
  plots?: Plot[]; teacherNote?: string;
};

export const SGK_ITEMS: SgkItem[] = [
  // ---------------- TRANG 16 ----------------
  {
    id: 'mo-dau', page: 16, sectionId: 'muc-0', kind: 'khoi-dong', level: 'basic',
    name: T('Tình huống mở đầu (dân số Việt Nam năm 2050)', 'Opening situation (Vietnam\'s population in 2050)'),
    problem: T(
      r`Sự tăng trưởng dân số được ước tính theo công thức tăng trưởng mũ: $A = Pe^{rt}$, trong đó $P$ là dân số của năm lấy làm mốc, $A$ là dân số sau $t$ năm, $r$ là tỉ lệ tăng dân số hằng năm. Biết rằng vào năm 2020, dân số Việt Nam khoảng 97,34 triệu người và tỉ lệ tăng dân số là 0,91% (theo danso.org). Nếu tỉ lệ tăng dân số này giữ nguyên, hãy ước tính dân số Việt Nam vào năm 2050. (Giải ở mục Vận dụng, tr.19.)`,
      r`Population growth is estimated by the exponential growth formula $A = Pe^{rt}$, where $P$ is the population in the base year, $A$ is the population after $t$ years, and $r$ is the annual growth rate. In 2020 the population of Vietnam was about 97.34 million and the growth rate was 0.91% (according to danso.org). If this rate stays the same, estimate Vietnam's population in 2050. (Solved in the Application item, p.19.)`
    ),
    hint: T(
      r`Bước 1: Năm mốc là 2020 nên $P = 97{,}34$ (triệu người).
Bước 2: $r = 0{,}91\% = 0{,}0091$.
Bước 3: Từ 2020 đến 2050 là $t = 30$ năm. Thay vào $A = Pe^{rt}$ rồi dùng máy tính cầm tay.`,
      r`Step 1: The base year is 2020, so $P = 97.34$ (million people).
Step 2: $r = 0.91\% = 0.0091$.
Step 3: From 2020 to 2050 is $t = 30$ years. Substitute into $A = Pe^{rt}$ and use a calculator.`
    ),
    solution: T(
      r`$P = 97{,}34$, $r = 0{,}0091$, $t = 2050 - 2020 = 30$.
$A = 97{,}34 \cdot e^{0{,}0091 \cdot 30} = 97{,}34 \cdot e^{0{,}273} \approx 97{,}34 \cdot 1{,}3139 \approx 127{,}90$ (triệu người).
Vậy dân số Việt Nam năm 2050 ước tính khoảng $127{,}9$ triệu người.`,
      r`$P = 97.34$, $r = 0.0091$, $t = 2050 - 2020 = 30$.
$A = 97.34 \cdot e^{0.0091 \cdot 30} = 97.34 \cdot e^{0.273} \approx 97.34 \cdot 1.3139 \approx 127.90$ (million people).
So Vietnam's population in 2050 is estimated at about $127.9$ million.`
    ),
    teacherNote: 'Giá trị chính xác khoảng 127,895 triệu nên kết quả làm tròn hai chữ số thập phân nằm sát ranh giới 127,89/127,90; tuỳ máy tính có thể ra 127,90. SGK không in đáp số tình huống mở đầu ở các trang đã cung cấp.',
  },
  {
    id: 'hd1', page: 16, sectionId: 'muc-1', kind: 'hd', level: 'basic',
    name: T('HĐ1. Nhận biết hàm số mũ', 'Activity 1. Recognizing the exponential function'),
    problem: T(
      r`a) Tính $y = 2^x$ khi $x$ lần lượt nhận các giá trị $-1$; $0$; $1$. Với mỗi giá trị của $x$ có bao nhiêu giá trị của $y = 2^x$ tương ứng?
b) Với những giá trị nào của $x$, biểu thức $y = 2^x$ có nghĩa?`,
      r`a) Compute $y = 2^x$ when $x$ takes the values $-1$; $0$; $1$. For each value of $x$, how many values of $y = 2^x$ correspond?
b) For which values of $x$ is the expression $y = 2^x$ defined?`
    ),
    hint: T(
      r`Câu a: $2^{-1} = \dfrac{1}{2}$, $2^0 = 1$, $2^1 = 2$.
Câu b: luỹ thừa với số mũ thực (kể cả âm, hữu tỉ, vô tỉ) của số dương $2$ luôn xác định.`,
      r`Part a: $2^{-1} = \dfrac{1}{2}$, $2^0 = 1$, $2^1 = 2$.
Part b: a power with a real exponent (negative, rational or irrational) of the positive number $2$ is always defined.`
    ),
    solution: T(
      r`a) $x = -1$: $y = \dfrac{1}{2}$; $x = 0$: $y = 1$; $x = 1$: $y = 2$. Mỗi giá trị của $x$ có đúng MỘT giá trị $y$ tương ứng.
b) Biểu thức $y = 2^x$ có nghĩa với mọi số thực $x$. Vì vậy $y = 2^x$ là một hàm số xác định trên $\mathbb{R}$ (hàm số mũ cơ số $2$).`,
      r`a) $x = -1$: $y = \dfrac{1}{2}$; $x = 0$: $y = 1$; $x = 1$: $y = 2$. Each value of $x$ has exactly ONE corresponding $y$.
b) The expression $y = 2^x$ is defined for every real $x$. So $y = 2^x$ is a function defined on $\mathbb{R}$ (the exponential function with base $2$).`
    ),
  },
  {
    id: 'ch1', page: 16, sectionId: 'muc-1', kind: 'ch', level: 'standard',
    name: T('Câu hỏi: Hàm số nào là hàm số mũ?', 'Question: Which functions are exponential?'),
    problem: T(
      r`Trong các hàm số sau, những hàm số nào là hàm số mũ? Khi đó hãy chỉ ra cơ số.
a) $y = (\sqrt{2})^x$ ; b) $y = 2^{-x}$ ; c) $y = 8^{\frac{x}{3}}$ ; d) $y = x^{-2}$.`,
      r`Which of the following functions are exponential? Then state the base.
a) $y = (\sqrt{2})^x$ ; b) $y = 2^{-x}$ ; c) $y = 8^{\frac{x}{3}}$ ; d) $y = x^{-2}$.`
    ),
    hint: T(
      r`Hàm số mũ có dạng $y = a^x$ với $a > 0$, $a \ne 1$ là HẰNG SỐ và biến $x$ ở số mũ.
Câu b: $2^{-x} = (2^{-1})^x$. Câu c: $8^{\frac{x}{3}} = \left(8^{\frac{1}{3}}\right)^x$.`,
      r`An exponential function has the form $y = a^x$ with $a > 0$, $a \ne 1$ a CONSTANT and the variable $x$ in the exponent.
Part b: $2^{-x} = (2^{-1})^x$. Part c: $8^{\frac{x}{3}} = \left(8^{\frac{1}{3}}\right)^x$.`
    ),
    solution: T(
      r`a) Là hàm số mũ, cơ số $\sqrt{2}$.
b) $y = 2^{-x} = \left(\dfrac{1}{2}\right)^x$: là hàm số mũ, cơ số $\dfrac{1}{2}$.
c) $y = 8^{\frac{x}{3}} = \left(8^{\frac{1}{3}}\right)^x = 2^x$: là hàm số mũ, cơ số $2$.
d) $y = x^{-2}$: KHÔNG phải hàm số mũ (biến $x$ ở cơ số, không ở số mũ).`,
      r`a) It is exponential, base $\sqrt{2}$.
b) $y = 2^{-x} = \left(\dfrac{1}{2}\right)^x$: exponential, base $\dfrac{1}{2}$.
c) $y = 8^{\frac{x}{3}} = \left(8^{\frac{1}{3}}\right)^x = 2^x$: exponential, base $2$.
d) $y = x^{-2}$ is NOT exponential (the variable $x$ is in the base, not in the exponent).`
    ),
  },
  {
    id: 'hd2', page: 16, sectionId: 'muc-1', kind: 'hd', level: 'standard',
    name: T('HĐ2 (tr.16–17). Đồ thị và tính chất của hàm số mũ', 'Activity 2 (pp.16–17). Graph and properties of the exponential function'),
    problem: T(
      r`Cho hàm số mũ $y = 2^x$.
a) Hoàn thành bảng giá trị: $x = -3; -2; -1; 0; 1; 2; 3$ thì $y = 2^x$ bằng bao nhiêu?
b) Trong mặt phẳng toạ độ $Oxy$, biểu diễn các điểm $(x; y)$ trong bảng giá trị ở câu a. Bằng cách làm tương tự, lấy nhiều điểm $(x; 2^x)$ với $x \in \mathbb{R}$ và nối lại ta được đồ thị của hàm số $y = 2^x$.
c) Từ đồ thị đã vẽ ở câu b, hãy kết luận về tập giá trị và tính chất biến thiên của hàm số $y = 2^x$.`,
      r`Given the exponential function $y = 2^x$.
a) Complete the table of values: for $x = -3; -2; -1; 0; 1; 2; 3$, what is $y = 2^x$?
b) In the coordinate plane $Oxy$, plot the points $(x; y)$ of the table in part a. Similarly, take many points $(x; 2^x)$ with $x \in \mathbb{R}$ and join them to get the graph of $y = 2^x$.
c) From the graph in part b, conclude about the range and the monotonicity of $y = 2^x$.`
    ),
    hint: T(
      r`Câu a: $2^{-3} = \dfrac{1}{8}$, $2^{-2} = \dfrac{1}{4}$, $2^{-1} = \dfrac{1}{2}$, rồi $2^0 = 1$, $2^1 = 2$, $2^2 = 4$, $2^3 = 8$.
Câu b: bấm “Xem đồ thị” để đối chiếu hình vẽ của em.
Câu c: nhìn đồ thị khi $x$ tăng thì $y$ tăng hay giảm? Đồ thị có nằm dưới trục hoành không?`,
      r`Part a: $2^{-3} = \dfrac{1}{8}$, $2^{-2} = \dfrac{1}{4}$, $2^{-1} = \dfrac{1}{2}$, then $2^0 = 1$, $2^1 = 2$, $2^2 = 4$, $2^3 = 8$.
Part b: press “View graph” to compare with your drawing.
Part c: look at the graph: as $x$ increases does $y$ increase or decrease? Is the graph ever below the $x$-axis?`
    ),
    solution: T(
      r`a) $x$: $-3; -2; -1; 0; 1; 2; 3$ → $y = 2^x$: $\dfrac{1}{8}; \dfrac{1}{4}; \dfrac{1}{2}; 1; 2; 4; 8$.
b) Các điểm $\left(-3; \dfrac{1}{8}\right)$, $\left(-2; \dfrac{1}{4}\right)$, $\left(-1; \dfrac{1}{2}\right)$, $(0; 1)$, $(1; 2)$, $(2; 4)$, $(3; 8)$ nối lại cho đường cong đi lên (xem đồ thị).
c) Tập giá trị là $(0; +\infty)$ (đồ thị luôn nằm phía trên trục hoành); hàm số đồng biến trên $\mathbb{R}$ (sang phải thì đi lên).`,
      r`a) $x$: $-3; -2; -1; 0; 1; 2; 3$ → $y = 2^x$: $\dfrac{1}{8}; \dfrac{1}{4}; \dfrac{1}{2}; 1; 2; 4; 8$.
b) The points $\left(-3; \dfrac{1}{8}\right)$, $\left(-2; \dfrac{1}{4}\right)$, $\left(-1; \dfrac{1}{2}\right)$, $(0; 1)$, $(1; 2)$, $(2; 4)$, $(3; 8)$ joined give an upward curve (see the graph).
c) The range is $(0; +\infty)$ (the graph is always above the $x$-axis); the function is increasing on $\mathbb{R}$ (it goes up to the right).`
    ),
    plots: [{
      title: T('Đồ thị $y = 2^x$', 'Graph of $y = 2^x$'),
      xRange: [-4, 4], yRange: [-1, 9],
      curves: [{ expr: '2^x', from: -3.5, to: 3.1, label: 'y = 2^x' }],
      points: [{ x: -3, y: 0.125 }, { x: -2, y: 0.25 }, { x: -1, y: 0.5 }, { x: 0, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 4 }, { x: 3, y: 8 }],
    }],
  },

  // ---------------- TRANG 17 ----------------
  {
    id: 'vd1', page: 17, sectionId: 'muc-1', kind: 'vd', level: 'basic',
    name: T('Ví dụ 1', 'Example 1'),
    problem: T(r`Vẽ đồ thị hàm số $y = \left(\dfrac{1}{2}\right)^x$.`, r`Draw the graph of the function $y = \left(\dfrac{1}{2}\right)^x$.`),
    hint: T(
      r`Lập bảng giá trị tại $x = -3; -2; -1; 0; 1; 2; 3$.
Cơ số $\dfrac{1}{2} \in (0; 1)$ nên hàm số nghịch biến: đồ thị đi xuống khi sang phải.
Chú ý $y = \left(\dfrac{1}{2}\right)^x$ còn viết là $y = 2^{-x}$.`,
      r`Make a table of values at $x = -3; -2; -1; 0; 1; 2; 3$.
The base $\dfrac{1}{2} \in (0; 1)$, so the function is decreasing: the graph goes down to the right.
Note $y = \left(\dfrac{1}{2}\right)^x$ is also written $y = 2^{-x}$.`
    ),
    solution: T(
      r`Lập bảng giá trị:
$x$: $-3; -2; -1; 0; 1; 2; 3$
$y = \left(\dfrac{1}{2}\right)^x$: $8; 4; 2; 1; \dfrac{1}{2}; \dfrac{1}{4}; \dfrac{1}{8}$.
Từ đó ta vẽ được đồ thị của hàm số $y = \left(\dfrac{1}{2}\right)^x$ như Hình 6.2: đường cong đi xuống, qua $(0; 1)$ và luôn nằm phía trên trục hoành.`,
      r`Table of values:
$x$: $-3; -2; -1; 0; 1; 2; 3$
$y = \left(\dfrac{1}{2}\right)^x$: $8; 4; 2; 1; \dfrac{1}{2}; \dfrac{1}{4}; \dfrac{1}{8}$.
From this we draw the graph of $y = \left(\dfrac{1}{2}\right)^x$ as in Figure 6.2: a downward curve through $(0; 1)$ always above the $x$-axis.`
    ),
    plots: [{
      title: T('Đồ thị $y = \\left(\\dfrac{1}{2}\\right)^x$ (Hình 6.2)', 'Graph of $y = \\left(\\dfrac{1}{2}\\right)^x$ (Figure 6.2)'),
      xRange: [-4, 5], yRange: [-1, 9],
      curves: [{ expr: '(1/2)^x', from: -3.1, to: 4.5, label: 'y = (1/2)^x' }],
      points: [{ x: -3, y: 8 }, { x: -2, y: 4 }, { x: -1, y: 2 }, { x: 0, y: 1 }, { x: 1, y: 0.5 }, { x: 2, y: 0.25 }, { x: 3, y: 0.125 }],
    }],
  },
  {
    id: 'lt1', page: 17, sectionId: 'muc-1', kind: 'lt', level: 'standard',
    name: T('Luyện tập. Vẽ đồ thị $y = \\left(\\dfrac{3}{2}\\right)^x$', 'Practice. Draw the graph of $y = \\left(\\dfrac{3}{2}\\right)^x$'),
    problem: T(r`Vẽ đồ thị của hàm số $y = \left(\dfrac{3}{2}\right)^x$.`, r`Draw the graph of the function $y = \left(\dfrac{3}{2}\right)^x$.`),
    hint: T(
      r`Cơ số $\dfrac{3}{2} > 1$ nên hàm số đồng biến, đồ thị đi lên.
Tính $y$ tại $x = -3; -2; -1; 0; 1; 2; 3$: dùng $\left(\dfrac{3}{2}\right)^{-n} = \left(\dfrac{2}{3}\right)^n$.`,
      r`The base $\dfrac{3}{2} > 1$ so the function is increasing and the graph goes up.
Compute $y$ at $x = -3; -2; -1; 0; 1; 2; 3$ using $\left(\dfrac{3}{2}\right)^{-n} = \left(\dfrac{2}{3}\right)^n$.`
    ),
    solution: T(
      r`Bảng giá trị:
$x$: $-3; -2; -1; 0; 1; 2; 3$
$y = \left(\dfrac{3}{2}\right)^x$: $\dfrac{8}{27}; \dfrac{4}{9}; \dfrac{2}{3}; 1; \dfrac{3}{2}; \dfrac{9}{4}; \dfrac{27}{8}$.
Nối các điểm ta được đường cong đi lên, qua $(0; 1)$ và $\left(1; \dfrac{3}{2}\right)$, luôn nằm phía trên trục hoành (xem đồ thị).`,
      r`Table of values:
$x$: $-3; -2; -1; 0; 1; 2; 3$
$y = \left(\dfrac{3}{2}\right)^x$: $\dfrac{8}{27}; \dfrac{4}{9}; \dfrac{2}{3}; 1; \dfrac{3}{2}; \dfrac{9}{4}; \dfrac{27}{8}$.
Joining the points gives an upward curve through $(0; 1)$ and $\left(1; \dfrac{3}{2}\right)$, always above the $x$-axis (see the graph).`
    ),
    plots: [{
      title: T('Đồ thị $y = \\left(\\dfrac{3}{2}\\right)^x$', 'Graph of $y = \\left(\\dfrac{3}{2}\\right)^x$'),
      xRange: [-4, 4], yRange: [-1, 5],
      curves: [{ expr: '(3/2)^x', from: -3.5, to: 3.5, label: 'y = (3/2)^x' }],
      points: [{ x: -3, y: 0.2963 }, { x: -2, y: 0.4444 }, { x: -1, y: 0.6667 }, { x: 0, y: 1 }, { x: 1, y: 1.5 }, { x: 2, y: 2.25 }, { x: 3, y: 3.375 }],
    }],
  },

  // ---------------- TRANG 18 ----------------
  {
    id: 'hd3', page: 18, sectionId: 'muc-2', kind: 'hd', level: 'basic',
    name: T('HĐ3. Nhận biết hàm số lôgarit', 'Activity 3. Recognizing the logarithmic function'),
    problem: T(
      r`a) Tính $y = \log_2 x$ khi $x$ lần lượt nhận các giá trị $1$; $2$; $4$. Với mỗi giá trị của $x > 0$ có bao nhiêu giá trị của $y = \log_2 x$ tương ứng?
b) Với những giá trị nào của $x$, biểu thức $y = \log_2 x$ có nghĩa?`,
      r`a) Compute $y = \log_2 x$ when $x$ takes the values $1$; $2$; $4$. For each value of $x > 0$, how many values of $y = \log_2 x$ correspond?
b) For which values of $x$ is the expression $y = \log_2 x$ defined?`
    ),
    hint: T(
      r`Câu a: $\log_2 1 = 0$, $\log_2 2 = 1$, $\log_2 4 = \log_2 2^2 = 2$.
Câu b: nhớ rằng không có lôgarit của số âm và số $0$.`,
      r`Part a: $\log_2 1 = 0$, $\log_2 2 = 1$, $\log_2 4 = \log_2 2^2 = 2$.
Part b: remember there is no logarithm of a negative number or of $0$.`
    ),
    solution: T(
      r`a) $x = 1$: $y = 0$; $x = 2$: $y = 1$; $x = 4$: $y = 2$. Với mỗi $x > 0$ có đúng MỘT giá trị $y = \log_2 x$ tương ứng.
b) Biểu thức $y = \log_2 x$ có nghĩa khi và chỉ khi $x > 0$. Vì vậy $y = \log_2 x$ là hàm số xác định trên $(0; +\infty)$ (hàm số lôgarit cơ số $2$).`,
      r`a) $x = 1$: $y = 0$; $x = 2$: $y = 1$; $x = 4$: $y = 2$. For each $x > 0$ there is exactly ONE corresponding $y = \log_2 x$.
b) The expression $y = \log_2 x$ is defined if and only if $x > 0$. So $y = \log_2 x$ is a function defined on $(0; +\infty)$ (the logarithmic function with base $2$).`
    ),
  },
  {
    id: 'ch2', page: 18, sectionId: 'muc-2', kind: 'ch', level: 'standard',
    name: T('Câu hỏi: Hàm số nào là hàm số lôgarit?', 'Question: Which functions are logarithmic?'),
    problem: T(
      r`Trong các hàm số sau, những hàm số nào là hàm số lôgarit? Khi đó hãy chỉ ra cơ số.
a) $y = \log_{\sqrt{3}} x$ ; b) $y = \log_{2^{-2}} x$ ; c) $y = \log_x 2$ ; d) $y = \log_{\frac{1}{x}} 5$.`,
      r`Which of the following functions are logarithmic? Then state the base.
a) $y = \log_{\sqrt{3}} x$ ; b) $y = \log_{2^{-2}} x$ ; c) $y = \log_x 2$ ; d) $y = \log_{\frac{1}{x}} 5$.`
    ),
    hint: T(
      r`Hàm số lôgarit có dạng $y = \log_a x$ với cơ số $a$ là HẰNG SỐ dương khác $1$ và biến $x$ nằm ở phần “số” trong lôgarit.
Câu b: tính $2^{-2}$ rồi kiểm tra có dương và khác $1$ không.`,
      r`A logarithmic function has the form $y = \log_a x$ with the base $a$ a positive CONSTANT different from $1$ and the variable $x$ as the “number” inside the logarithm.
Part b: compute $2^{-2}$ and check it is positive and not $1$.`
    ),
    solution: T(
      r`a) Là hàm số lôgarit, cơ số $\sqrt{3}$ (dương, khác $1$).
b) Là hàm số lôgarit, cơ số $2^{-2} = \dfrac{1}{4}$ (dương, khác $1$).
c) $y = \log_x 2$: KHÔNG phải (cơ số chứa biến $x$).
d) $y = \log_{\frac{1}{x}} 5$: KHÔNG phải (cơ số chứa biến $x$).`,
      r`a) It is logarithmic, base $\sqrt{3}$ (positive, not $1$).
b) It is logarithmic, base $2^{-2} = \dfrac{1}{4}$ (positive, not $1$).
c) $y = \log_x 2$: NOT logarithmic (the base contains the variable $x$).
d) $y = \log_{\frac{1}{x}} 5$: NOT logarithmic (the base contains the variable $x$).`
    ),
  },
  {
    id: 'hd4', page: 18, sectionId: 'muc-2', kind: 'hd', level: 'standard',
    name: T('HĐ4. Đồ thị và tính chất của hàm số lôgarit', 'Activity 4. Graph and properties of the logarithmic function'),
    problem: T(
      r`Cho hàm số lôgarit $y = \log_2 x$.
a) Hoàn thành bảng giá trị: $x = 2^{-3}; 2^{-2}; 2^{-1}; 1; 2; 2^2; 2^3$ thì $y = \log_2 x$ bằng bao nhiêu?
b) Trong mặt phẳng toạ độ $Oxy$, biểu diễn các điểm $(x; y)$ trong bảng giá trị ở câu a. Bằng cách làm tương tự, lấy nhiều điểm $(x; \log_2 x)$ và nối lại ta được đồ thị của hàm số $y = \log_2 x$.
c) Từ đồ thị đã vẽ ở câu b, hãy kết luận về tập giá trị và tính chất biến thiên của hàm số $y = \log_2 x$.`,
      r`Given the logarithmic function $y = \log_2 x$.
a) Complete the table of values: for $x = 2^{-3}; 2^{-2}; 2^{-1}; 1; 2; 2^2; 2^3$, what is $y = \log_2 x$?
b) In the coordinate plane $Oxy$, plot the points $(x; y)$ of the table in part a. Similarly, take many points $(x; \log_2 x)$ and join them to get the graph of $y = \log_2 x$.
c) From the graph in part b, conclude about the range and the monotonicity of $y = \log_2 x$.`
    ),
    hint: T(
      r`Câu a: $\log_2 2^k = k$ nên $y$ lần lượt là $-3; -2; -1; 0; 1; 2; 3$.
Câu b: bấm “Xem đồ thị” để đối chiếu.
Câu c: khi $x$ tăng thì $y$ tăng hay giảm? $y$ lấy được những giá trị nào?`,
      r`Part a: $\log_2 2^k = k$ so $y$ is $-3; -2; -1; 0; 1; 2; 3$ in turn.
Part b: press “View graph” to compare.
Part c: as $x$ increases does $y$ increase or decrease? Which values can $y$ take?`
    ),
    solution: T(
      r`a) $x$: $2^{-3}; 2^{-2}; 2^{-1}; 1; 2; 2^2; 2^3$ → $y = \log_2 x$: $-3; -2; -1; 0; 1; 2; 3$.
b) Các điểm $\left(\dfrac{1}{8}; -3\right)$, $\left(\dfrac{1}{4}; -2\right)$, $\left(\dfrac{1}{2}; -1\right)$, $(1; 0)$, $(2; 1)$, $(4; 2)$, $(8; 3)$ nối lại cho đường cong đi lên, nằm bên phải trục tung.
c) Tập giá trị là $\mathbb{R}$; hàm số đồng biến trên $(0; +\infty)$.`,
      r`a) $x$: $2^{-3}; 2^{-2}; 2^{-1}; 1; 2; 2^2; 2^3$ → $y = \log_2 x$: $-3; -2; -1; 0; 1; 2; 3$.
b) The points $\left(\dfrac{1}{8}; -3\right)$, $\left(\dfrac{1}{4}; -2\right)$, $\left(\dfrac{1}{2}; -1\right)$, $(1; 0)$, $(2; 1)$, $(4; 2)$, $(8; 3)$ joined give an upward curve to the right of the $y$-axis.
c) The range is $\mathbb{R}$; the function is increasing on $(0; +\infty)$.`
    ),
    plots: [{
      title: T('Đồ thị $y = \\log_2 x$', 'Graph of $y = \\log_2 x$'),
      xRange: [-1, 9], yRange: [-4, 4],
      curves: [{ expr: 'logb(2, x)', from: 0, to: 9, openFrom: true, label: 'y = log_2 x' }],
      points: [{ x: 0.125, y: -3 }, { x: 0.25, y: -2 }, { x: 0.5, y: -1 }, { x: 1, y: 0 }, { x: 2, y: 1 }, { x: 4, y: 2 }, { x: 8, y: 3 }],
    }],
  },

  // ---------------- TRANG 19 ----------------
  {
    id: 'vd2', page: 19, sectionId: 'muc-2', kind: 'vd', level: 'standard',
    name: T('Ví dụ 2', 'Example 2'),
    problem: T(r`Vẽ đồ thị của hàm số $y = \log_{\frac{1}{2}} x$.`, r`Draw the graph of the function $y = \log_{\frac{1}{2}} x$.`),
    hint: T(
      r`Chọn $x$ là các luỹ thừa của $\dfrac{1}{2}$: $\left(\dfrac{1}{2}\right)^{-3} = 8$, ..., $\left(\dfrac{1}{2}\right)^{3} = \dfrac{1}{8}$.
Khi đó $\log_{\frac{1}{2}} \left(\dfrac{1}{2}\right)^k = k$.
Cơ số $\dfrac{1}{2} \in (0; 1)$ nên hàm số nghịch biến: đồ thị đi xuống.`,
      r`Choose $x$ as powers of $\dfrac{1}{2}$: $\left(\dfrac{1}{2}\right)^{-3} = 8$, ..., $\left(\dfrac{1}{2}\right)^{3} = \dfrac{1}{8}$.
Then $\log_{\frac{1}{2}} \left(\dfrac{1}{2}\right)^k = k$.
The base $\dfrac{1}{2} \in (0; 1)$ so the function is decreasing: the graph goes down.`
    ),
    solution: T(
      r`Lập bảng giá trị:
$x$: $\left(\dfrac{1}{2}\right)^{-3} = 8$; $\left(\dfrac{1}{2}\right)^{-2} = 4$; $\left(\dfrac{1}{2}\right)^{-1} = 2$; $1$; $\dfrac{1}{2}$; $\left(\dfrac{1}{2}\right)^2 = \dfrac{1}{4}$; $\left(\dfrac{1}{2}\right)^3 = \dfrac{1}{8}$
$y = \log_{\frac{1}{2}} x$: $-3; -2; -1; 0; 1; 2; 3$.
Từ đó ta vẽ được đồ thị của hàm số $y = \log_{\frac{1}{2}} x$ như Hình 6.4: đường cong đi xuống, qua $(1; 0)$ và $\left(\dfrac{1}{2}; 1\right)$, nằm bên phải trục tung.`,
      r`Table of values:
$x$: $\left(\dfrac{1}{2}\right)^{-3} = 8$; $\left(\dfrac{1}{2}\right)^{-2} = 4$; $\left(\dfrac{1}{2}\right)^{-1} = 2$; $1$; $\dfrac{1}{2}$; $\left(\dfrac{1}{2}\right)^2 = \dfrac{1}{4}$; $\left(\dfrac{1}{2}\right)^3 = \dfrac{1}{8}$
$y = \log_{\frac{1}{2}} x$: $-3; -2; -1; 0; 1; 2; 3$.
From this we draw the graph of $y = \log_{\frac{1}{2}} x$ as in Figure 6.4: a downward curve through $(1; 0)$ and $\left(\dfrac{1}{2}; 1\right)$, to the right of the $y$-axis.`
    ),
    plots: [{
      title: T('Đồ thị $y = \\log_{\\frac{1}{2}} x$ (Hình 6.4)', 'Graph of $y = \\log_{\\frac{1}{2}} x$ (Figure 6.4)'),
      xRange: [-1, 9], yRange: [-4, 4],
      curves: [{ expr: 'logb(1/2, x)', from: 0, to: 9, openFrom: true, label: 'y = log_(1/2) x' }],
      points: [{ x: 8, y: -3 }, { x: 4, y: -2 }, { x: 2, y: -1 }, { x: 1, y: 0 }, { x: 0.5, y: 1 }, { x: 0.25, y: 2 }, { x: 0.125, y: 3 }],
    }],
  },
  {
    id: 'vdung1', page: 19, sectionId: 'muc-0', kind: 'vdung', level: 'standard',
    name: T('Vận dụng. Dân số Việt Nam năm 2050', 'Application. Vietnam\'s population in 2050'),
    problem: T(
      r`Giải bài toán trong tình huống mở đầu (kết quả tính theo đơn vị triệu người và làm tròn đến chữ số thập phân thứ hai): ước tính dân số Việt Nam năm 2050 biết năm 2020 dân số khoảng 97,34 triệu người, tỉ lệ tăng dân số 0,91% mỗi năm, theo công thức $A = Pe^{rt}$.`,
      r`Solve the opening problem (give the result in millions of people, rounded to the second decimal place): estimate Vietnam's population in 2050, knowing that in 2020 it was about 97.34 million with a growth rate of 0.91% per year, by the formula $A = Pe^{rt}$.`
    ),
    hint: T(
      r`$P = 97{,}34$; $r = 0{,}0091$; $t = 2050 - 2020 = 30$.
Dùng phím $e^{\blacksquare}$ (hoặc SHIFT $\ln$) để tính $e^{0{,}273}$ rồi nhân với $97{,}34$.`,
      r`$P = 97.34$; $r = 0.0091$; $t = 2050 - 2020 = 30$.
Use the $e^{\blacksquare}$ key (or SHIFT $\ln$) to compute $e^{0.273}$ then multiply by $97.34$.`
    ),
    solution: T(
      r`$A = 97{,}34 \cdot e^{0{,}0091 \cdot 30} = 97{,}34 \cdot e^{0{,}273} \approx 127{,}90$ (triệu người).
Vậy dân số Việt Nam năm 2050 khoảng $127{,}90$ triệu người.`,
      r`$A = 97.34 \cdot e^{0.0091 \cdot 30} = 97.34 \cdot e^{0.273} \approx 127.90$ (million people).
So Vietnam's population in 2050 is about $127.90$ million.`
    ),
    teacherNote: 'Giá trị chính xác khoảng 127,895; tuỳ làm tròn trung gian có thể ra 127,89 hay 127,90. Nên đối chiếu đáp án với sách giáo viên.',
  },
  {
    id: 'bt-6-15', page: 19, sectionId: 'bai-tap', kind: 'bt', level: 'basic',
    name: T('Bài 6.15', 'Exercise 6.15'),
    problem: T(r`Vẽ đồ thị của các hàm số sau: a) $y = 3^x$ ; b) $y = \left(\dfrac{1}{3}\right)^x$.`, r`Draw the graphs of the following functions: a) $y = 3^x$ ; b) $y = \left(\dfrac{1}{3}\right)^x$.`),
    hint: T(
      r`Lập bảng giá trị tại $x = -2; -1; 0; 1; 2$ (và $x = \pm 3$ nếu muốn).
Câu a: cơ số $3 > 1$ nên đồ thị đi lên. Câu b: cơ số $\dfrac{1}{3} \in (0; 1)$ nên đồ thị đi xuống.
Cả hai đi qua $(0; 1)$.`,
      r`Make a table of values at $x = -2; -1; 0; 1; 2$ (and $x = \pm 3$ if you like).
Part a: base $3 > 1$ so the graph goes up. Part b: base $\dfrac{1}{3} \in (0; 1)$ so the graph goes down.
Both pass through $(0; 1)$.`
    ),
    solution: T(
      r`a) $x$: $-2; -1; 0; 1; 2$ → $y = 3^x$: $\dfrac{1}{9}; \dfrac{1}{3}; 1; 3; 9$. Đồ thị đi lên, qua $(0; 1)$, $(1; 3)$.
b) $x$: $-2; -1; 0; 1; 2$ → $y = \left(\dfrac{1}{3}\right)^x$: $9; 3; 1; \dfrac{1}{3}; \dfrac{1}{9}$. Đồ thị đi xuống, qua $(0; 1)$, $\left(1; \dfrac{1}{3}\right)$.
Hai đồ thị đối xứng nhau qua trục tung.`,
      r`a) $x$: $-2; -1; 0; 1; 2$ → $y = 3^x$: $\dfrac{1}{9}; \dfrac{1}{3}; 1; 3; 9$. The graph goes up through $(0; 1)$, $(1; 3)$.
b) $x$: $-2; -1; 0; 1; 2$ → $y = \left(\dfrac{1}{3}\right)^x$: $9; 3; 1; \dfrac{1}{3}; \dfrac{1}{9}$. The graph goes down through $(0; 1)$, $\left(1; \dfrac{1}{3}\right)$.
The two graphs are symmetric about the $y$-axis.`
    ),
    plots: [
      {
        title: T('a) $y = 3^x$', 'a) $y = 3^x$'),
        xRange: [-3, 3], yRange: [-1, 10],
        curves: [{ expr: '3^x', from: -3, to: 2.1, label: 'y = 3^x' }],
        points: [{ x: -2, y: 0.1111 }, { x: -1, y: 0.3333 }, { x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 9 }],
      },
      {
        title: T('b) $y = \\left(\\dfrac{1}{3}\\right)^x$', 'b) $y = \\left(\\dfrac{1}{3}\\right)^x$'),
        xRange: [-3, 3], yRange: [-1, 10],
        curves: [{ expr: '(1/3)^x', from: -2.1, to: 3, label: 'y = (1/3)^x' }],
        points: [{ x: -2, y: 9 }, { x: -1, y: 3 }, { x: 0, y: 1 }, { x: 1, y: 0.3333 }, { x: 2, y: 0.1111 }],
      },
    ],
  },
  {
    id: 'bt-6-16', page: 19, sectionId: 'bai-tap', kind: 'bt', level: 'basic',
    name: T('Bài 6.16', 'Exercise 6.16'),
    problem: T(r`Vẽ đồ thị của các hàm số sau: a) $y = \log x$ ; b) $y = \log_{\frac{1}{3}} x$.`, r`Draw the graphs of the following functions: a) $y = \log x$ ; b) $y = \log_{\frac{1}{3}} x$.`),
    hint: T(
      r`Câu a: $\log x$ là lôgarit cơ số $10 > 1$, đồ thị đi lên. Chọn $x = \dfrac{1}{10}; 1; 10$ để $y = -1; 0; 1$ (và $x = 100$ cho $y = 2$).
Câu b: cơ số $\dfrac{1}{3} \in (0; 1)$, đồ thị đi xuống. Chọn $x = 9; 3; 1; \dfrac{1}{3}; \dfrac{1}{9}$.`,
      r`Part a: $\log x$ is the base-$10 > 1$ logarithm, so the graph goes up. Choose $x = \dfrac{1}{10}; 1; 10$ so $y = -1; 0; 1$ (and $x = 100$ gives $y = 2$).
Part b: base $\dfrac{1}{3} \in (0; 1)$, the graph goes down. Choose $x = 9; 3; 1; \dfrac{1}{3}; \dfrac{1}{9}$.`
    ),
    solution: T(
      r`a) $x$: $\dfrac{1}{10}; 1; 10; 100$ → $y = \log x$: $-1; 0; 1; 2$. Đồ thị đi lên (tăng chậm), qua $(1; 0)$ và $(10; 1)$, nằm bên phải trục tung.
b) $x$: $9; 3; 1; \dfrac{1}{3}; \dfrac{1}{9}$ → $y = \log_{\frac{1}{3}} x$: $-2; -1; 0; 1; 2$. Đồ thị đi xuống, qua $(1; 0)$ và $\left(\dfrac{1}{3}; 1\right)$, nằm bên phải trục tung.`,
      r`a) $x$: $\dfrac{1}{10}; 1; 10; 100$ → $y = \log x$: $-1; 0; 1; 2$. The graph goes up (slowly), through $(1; 0)$ and $(10; 1)$, to the right of the $y$-axis.
b) $x$: $9; 3; 1; \dfrac{1}{3}; \dfrac{1}{9}$ → $y = \log_{\frac{1}{3}} x$: $-2; -1; 0; 1; 2$. The graph goes down, through $(1; 0)$ and $\left(\dfrac{1}{3}; 1\right)$, to the right of the $y$-axis.`
    ),
    plots: [
      {
        title: T('a) $y = \\log x$', 'a) $y = \\log x$'),
        xRange: [-1, 12], yRange: [-2, 2],
        curves: [{ expr: 'log(x)', from: 0, to: 12, openFrom: true, label: 'y = log x' }],
        points: [{ x: 0.1, y: -1 }, { x: 1, y: 0 }, { x: 10, y: 1 }],
      },
      {
        title: T('b) $y = \\log_{\\frac{1}{3}} x$', 'b) $y = \\log_{\\frac{1}{3}} x$'),
        xRange: [-1, 10], yRange: [-3, 3],
        curves: [{ expr: 'logb(1/3, x)', from: 0, to: 10, openFrom: true, label: 'y = log_(1/3) x' }],
        points: [{ x: 9, y: -2 }, { x: 3, y: -1 }, { x: 1, y: 0 }, { x: 0.3333, y: 1 }, { x: 0.1111, y: 2 }],
      },
    ],
  },
  {
    id: 'bt-6-17', page: 19, sectionId: 'bai-tap', kind: 'bt', level: 'standard',
    name: T('Bài 6.17. Tập xác định', 'Exercise 6.17. Domain'),
    problem: T(r`Tìm tập xác định của các hàm số sau: a) $y = \log|x + 3|$ ; b) $y = \ln(4 - x^2)$.`, r`Find the domain of the following functions: a) $y = \log|x + 3|$ ; b) $y = \ln(4 - x^2)$.`),
    hint: T(
      r`Biểu thức bên trong lôgarit phải DƯƠNG.
Câu a: $|x + 3| > 0 \iff x + 3 \ne 0$.
Câu b: $4 - x^2 > 0 \iff x^2 < 4$.`,
      r`The expression inside the logarithm must be POSITIVE.
Part a: $|x + 3| > 0 \iff x + 3 \ne 0$.
Part b: $4 - x^2 > 0 \iff x^2 < 4$.`
    ),
    solution: T(
      r`a) Hàm số xác định khi $|x + 3| > 0 \iff x \ne -3$. Tập xác định: $D = \mathbb{R} \setminus \{-3\}$.
b) Hàm số xác định khi $4 - x^2 > 0 \iff x^2 < 4 \iff -2 < x < 2$. Tập xác định: $D = (-2; 2)$.`,
      r`a) The function is defined when $|x + 3| > 0 \iff x \ne -3$. Domain: $D = \mathbb{R} \setminus \{-3\}$.
b) The function is defined when $4 - x^2 > 0 \iff x^2 < 4 \iff -2 < x < 2$. Domain: $D = (-2; 2)$.`
    ),
  },
  {
    id: 'bt-6-18', page: 19, sectionId: 'bai-tap', kind: 'bt', level: 'standard',
    name: T('Bài 6.18. Chất phóng xạ', 'Exercise 6.18. Radioactive substance'),
    problem: T(
      r`Giả sử một chất phóng xạ bị phân rã theo cách sao cho khối lượng $m(t)$ của chất còn lại (tính bằng kilôgam) sau $t$ ngày được cho bởi hàm số $m(t) = 13e^{-0{,}015t}$.
a) Tìm khối lượng của chất đó tại thời điểm $t = 0$.
b) Sau 45 ngày khối lượng chất đó còn lại là bao nhiêu?`,
      r`Suppose a radioactive substance decays so that the mass $m(t)$ remaining (in kilograms) after $t$ days is given by $m(t) = 13e^{-0.015t}$.
a) Find the mass of the substance at time $t = 0$.
b) How much of the substance remains after 45 days?`
    ),
    hint: T(
      r`Câu a: thay $t = 0$; nhớ $e^0 = 1$.
Câu b: thay $t = 45$: số mũ là $-0{,}015 \cdot 45 = -0{,}675$. Dùng máy tính cầm tay tính $13e^{-0{,}675}$ rồi làm tròn đến hai chữ số thập phân.`,
      r`Part a: substitute $t = 0$; remember $e^0 = 1$.
Part b: substitute $t = 45$: the exponent is $-0.015 \cdot 45 = -0.675$. Use a calculator to compute $13e^{-0.675}$ and round to two decimal places.`
    ),
    solution: T(
      r`a) $m(0) = 13e^{0} = 13$ (kg).
b) $m(45) = 13e^{-0{,}015 \cdot 45} = 13e^{-0{,}675} \approx 13 \cdot 0{,}5092 \approx 6{,}62$ (kg).
Sau 45 ngày còn khoảng $6{,}62$ kg.`,
      r`a) $m(0) = 13e^{0} = 13$ (kg).
b) $m(45) = 13e^{-0.015 \cdot 45} = 13e^{-0.675} \approx 13 \cdot 0.5092 \approx 6.62$ (kg).
After 45 days about $6.62$ kg remain.`
    ),
  },
  {
    id: 'bt-6-19', page: 19, sectionId: 'bai-tap', kind: 'bt', level: 'standard',
    name: T('Bài 6.19. Khả năng nhớ', 'Exercise 6.19. Memory'),
    problem: T(
      r`Trong một nghiên cứu, một nhóm học sinh được cho xem cùng một danh sách các loài động vật và được kiểm tra lại xem họ còn nhớ bao nhiêu phần trăm danh sách đó sau mỗi tháng. Giả sử sau $t$ tháng, khả năng nhớ trung bình của nhóm học sinh đó được tính theo công thức $M(t) = 75 - 20\ln(t + 1)$, $0 \le t \le 12$ (đơn vị: %). Hãy tính khả năng nhớ trung bình của nhóm học sinh đó sau 6 tháng.`,
      r`In a study, a group of students was shown the same list of animal species and then tested on how much percent of the list they still remembered after each month. Suppose that after $t$ months the average recall of the group is given by $M(t) = 75 - 20\ln(t + 1)$, $0 \le t \le 12$ (unit: %). Find the average recall of the group after 6 months.`
    ),
    hint: T(
      r`Thay $t = 6$: $t + 1 = 7$, nên cần tính $\ln 7$ (phím $\ln$ của máy tính cầm tay, $\ln 7 \approx 1{,}9459$).
Rồi tính $75 - 20\ln 7$.`,
      r`Substitute $t = 6$: $t + 1 = 7$, so we need $\ln 7$ (the $\ln$ key, $\ln 7 \approx 1.9459$).
Then compute $75 - 20\ln 7$.`
    ),
    solution: T(
      r`$M(6) = 75 - 20\ln(6 + 1) = 75 - 20\ln 7 \approx 75 - 20 \cdot 1{,}9459 \approx 36{,}08$ (%).
Vậy sau 6 tháng, khả năng nhớ trung bình của nhóm học sinh khoảng $36{,}08\%$.`,
      r`$M(6) = 75 - 20\ln(6 + 1) = 75 - 20\ln 7 \approx 75 - 20 \cdot 1.9459 \approx 36.08$ (%).
So after 6 months the average recall of the group is about $36.08\%$.`
    ),
  },
];

// ---------------------------------------------------------------------
// 6. LUYỆN TẬP KIỂM TRA (Tab 4) – câu hỏi cố định, không sinh bằng AI
//    lv: 'nb' = Nhận biết · 'th' = Thông hiểu · 'vd' = Vận dụng
// ---------------------------------------------------------------------
export type Lv = 'nb' | 'th' | 'vd';

export const QUIZ = {
  // PHẦN I – Trắc nghiệm nhiều lựa chọn (6 câu: 3 nhận biết + 3 thông hiểu). correctIndex: 0=A, 1=B, 2=C, 3=D
  multipleChoice: [
    {
      id: 'mcq-1', lv: 'nb' as Lv,
      question: T(r`Hàm số nào sau đây là hàm số mũ?`, r`Which of the following is an exponential function?`),
      options: [
        T(r`$y = x^2$`, r`$y = x^2$`),
        T(r`$y = 3^x$`, r`$y = 3^x$`),
        T(r`$y = \log_3 x$`, r`$y = \log_3 x$`),
        T(r`$y = x^{-3}$`, r`$y = x^{-3}$`),
      ],
      correctIndex: 1,
      explanation: T(r`Hàm số mũ có dạng $y = a^x$ ($0 < a \ne 1$): $y = 3^x$ với cơ số $3$. Các hàm còn lại: luỹ thừa ($x^2$, $x^{-3}$) và lôgarit ($\log_3 x$).`, r`An exponential function has the form $y = a^x$ ($0 < a \ne 1$): $y = 3^x$ with base $3$. The others are power functions ($x^2$, $x^{-3}$) and a logarithmic function ($\log_3 x$).`),
    },
    {
      id: 'mcq-2', lv: 'nb' as Lv,
      question: T(r`Tập xác định của hàm số $y = \log_a x$ ($0 < a \ne 1$) là:`, r`The domain of $y = \log_a x$ ($0 < a \ne 1$) is:`),
      options: [
        T(r`$\mathbb{R}$`, r`$\mathbb{R}$`),
        T(r`$(0; +\infty)$`, r`$(0; +\infty)$`),
        T(r`$[0; +\infty)$`, r`$[0; +\infty)$`),
        T(r`$\mathbb{R} \setminus \{0\}$`, r`$\mathbb{R} \setminus \{0\}$`),
      ],
      correctIndex: 1,
      explanation: T(r`Lôgarit chỉ có nghĩa với số dương, nên tập xác định là $(0; +\infty)$.`, r`A logarithm is defined only for positive numbers, so the domain is $(0; +\infty)$.`),
    },
    {
      id: 'mcq-3', lv: 'nb' as Lv,
      question: T(r`Hàm số $y = a^x$ với $a > 1$ có tính chất nào sau đây?`, r`Which property does $y = a^x$ with $a > 1$ have?`),
      options: [
        T(r`Nghịch biến trên $\mathbb{R}$`, r`Decreasing on $\mathbb{R}$`),
        T(r`Đồng biến trên $\mathbb{R}$`, r`Increasing on $\mathbb{R}$`),
        T(r`Có tập giá trị là $\mathbb{R}$`, r`Has range $\mathbb{R}$`),
        T(r`Có đồ thị đi qua $(0; 0)$`, r`Its graph passes through $(0; 0)$`),
      ],
      correctIndex: 1,
      explanation: T(r`Khi $a > 1$, $y = a^x$ đồng biến trên $\mathbb{R}$; tập giá trị là $(0; +\infty)$ và đồ thị đi qua $(0; 1)$.`, r`When $a > 1$, $y = a^x$ is increasing on $\mathbb{R}$; its range is $(0; +\infty)$ and its graph passes through $(0; 1)$.`),
    },
    {
      id: 'mcq-4', lv: 'th' as Lv,
      question: T(r`Điểm nào sau đây thuộc đồ thị hàm số $y = \log_2 x$?`, r`Which of the following points lies on the graph of $y = \log_2 x$?`),
      options: [
        T(r`$(0; 1)$`, r`$(0; 1)$`),
        T(r`$(1; 0)$`, r`$(1; 0)$`),
        T(r`$(2; 2)$`, r`$(2; 2)$`),
        T(r`$(4; 1)$`, r`$(4; 1)$`),
      ],
      correctIndex: 1,
      explanation: T(r`$\log_2 1 = 0$ nên $(1; 0)$ thuộc đồ thị. Các điểm khác sai: $x = 0$ không thuộc tập xác định; $\log_2 2 = 1 \ne 2$; $\log_2 4 = 2 \ne 1$.`, r`$\log_2 1 = 0$ so $(1; 0)$ is on the graph. The others are wrong: $x = 0$ is not in the domain; $\log_2 2 = 1 \ne 2$; $\log_2 4 = 2 \ne 1$.`),
    },
    {
      id: 'mcq-5', lv: 'th' as Lv,
      question: T(r`Hàm số nào sau đây nghịch biến trên tập xác định của nó?`, r`Which of the following functions is decreasing on its domain?`),
      options: [
        T(r`$y = 2^x$`, r`$y = 2^x$`),
        T(r`$y = (\sqrt{2})^x$`, r`$y = (\sqrt{2})^x$`),
        T(r`$y = \left(\dfrac{1}{3}\right)^x$`, r`$y = \left(\dfrac{1}{3}\right)^x$`),
        T(r`$y = \log_3 x$`, r`$y = \log_3 x$`),
      ],
      correctIndex: 2,
      explanation: T(r`Chỉ có cơ số $\dfrac{1}{3} \in (0; 1)$ nên $y = \left(\dfrac{1}{3}\right)^x$ nghịch biến. Các hàm còn lại có cơ số lớn hơn $1$ nên đồng biến.`, r`Only the base $\dfrac{1}{3} \in (0; 1)$ makes $y = \left(\dfrac{1}{3}\right)^x$ decreasing. The others have base greater than $1$ so they are increasing.`),
    },
    {
      id: 'mcq-6', lv: 'th' as Lv,
      question: T(r`Tập xác định của hàm số $y = \ln(x - 1)$ là:`, r`The domain of $y = \ln(x - 1)$ is:`),
      options: [
        T(r`$\mathbb{R}$`, r`$\mathbb{R}$`),
        T(r`$(1; +\infty)$`, r`$(1; +\infty)$`),
        T(r`$[1; +\infty)$`, r`$[1; +\infty)$`),
        T(r`$\mathbb{R} \setminus \{1\}$`, r`$\mathbb{R} \setminus \{1\}$`),
      ],
      correctIndex: 1,
      explanation: T(r`Cần $x - 1 > 0 \iff x > 1$ (nghiêm ngặt vì không có $\ln 0$). Vậy $D = (1; +\infty)$.`, r`We need $x - 1 > 0 \iff x > 1$ (strict because $\ln 0$ does not exist). So $D = (1; +\infty)$.`),
    },
  ],

  // PHẦN II – Đúng/Sai (2 câu lớn, mỗi câu 4 ý; câu 1 thông hiểu, câu 2 vận dụng)
  trueFalse: [
    {
      id: 'tf-1', lv: 'th' as Lv,
      stem: T(r`Xét tính đúng sai của các khẳng định sau về hàm số mũ và hàm số lôgarit:`, r`Decide whether each statement about exponential and logarithmic functions is true or false:`),
      statements: [
        {
          text: T(r`$y = 2^{-x}$ là hàm số mũ.`, r`$y = 2^{-x}$ is an exponential function.`), isTrue: true,
          explanation: T(r`$2^{-x} = \left(\dfrac{1}{2}\right)^x$ là hàm số mũ cơ số $\dfrac{1}{2}$.`, r`$2^{-x} = \left(\dfrac{1}{2}\right)^x$ is an exponential function with base $\dfrac{1}{2}$.`),
        },
        {
          text: T(r`$y = x^{-2}$ là hàm số mũ.`, r`$y = x^{-2}$ is an exponential function.`), isTrue: false,
          explanation: T(r`Biến $x$ nằm ở cơ số, không ở số mũ: đây là hàm số luỹ thừa.`, r`The variable $x$ is in the base, not in the exponent: this is a power function.`),
        },
        {
          text: T(r`$y = \log_x 2$ là hàm số lôgarit.`, r`$y = \log_x 2$ is a logarithmic function.`), isTrue: false,
          explanation: T(r`Cơ số của hàm số lôgarit phải là hằng số dương khác $1$; ở đây cơ số chứa biến $x$.`, r`The base of a logarithmic function must be a positive constant different from $1$; here the base contains the variable $x$.`),
        },
        {
          text: T(r`$y = \log_{2^{-2}} x$ là hàm số lôgarit.`, r`$y = \log_{2^{-2}} x$ is a logarithmic function.`), isTrue: true,
          explanation: T(r`Cơ số $2^{-2} = \dfrac{1}{4}$ là hằng số dương khác $1$.`, r`The base $2^{-2} = \dfrac{1}{4}$ is a positive constant different from $1$.`),
        },
      ],
    },
    {
      id: 'tf-2', lv: 'vd' as Lv,
      stem: T(
        r`Khối lượng $m(t)$ (kg) của một chất phóng xạ còn lại sau $t$ ngày được cho bởi $m(t) = 20e^{-0{,}02t}$. Xét tính đúng sai của các khẳng định sau:`,
        r`The mass $m(t)$ (kg) of a radioactive substance remaining after $t$ days is given by $m(t) = 20e^{-0.02t}$. Decide whether each statement is true or false:`
      ),
      statements: [
        {
          text: T(r`Tại thời điểm ban đầu $t = 0$, khối lượng là $20$ kg.`, r`At the initial time $t = 0$ the mass is $20$ kg.`), isTrue: true,
          explanation: T(r`$m(0) = 20e^{0} = 20$ (kg).`, r`$m(0) = 20e^{0} = 20$ (kg).`),
        },
        {
          text: T(r`Khối lượng chất tăng dần theo thời gian $t$.`, r`The mass of the substance increases with time $t$.`), isTrue: false,
          explanation: T(r`Số mũ $-0{,}02t$ giảm khi $t$ tăng và cơ số $e > 1$ nên $m(t)$ giảm dần.`, r`The exponent $-0.02t$ decreases as $t$ grows and the base $e > 1$, so $m(t)$ decreases.`),
        },
        {
          text: T(r`Sau $50$ ngày, khối lượng còn khoảng $7{,}36$ kg.`, r`After $50$ days about $7.36$ kg remain.`), isTrue: true,
          explanation: T(r`$m(50) = 20e^{-1} \approx 20 \cdot 0{,}3679 \approx 7{,}36$ (kg).`, r`$m(50) = 20e^{-1} \approx 20 \cdot 0.3679 \approx 7.36$ (kg).`),
        },
        {
          text: T(r`Sau đúng $50$ ngày thì khối lượng còn lại bằng một nửa khối lượng ban đầu.`, r`After exactly $50$ days the remaining mass is half of the initial mass.`), isTrue: false,
          explanation: T(r`Một nửa là $10$ kg, ứng với $e^{-0{,}02t} = \dfrac{1}{2}$, tức $t = \dfrac{\ln 2}{0{,}02} \approx 34{,}7$ ngày; còn sau $50$ ngày thì còn khoảng $7{,}36$ kg.`, r`Half is $10$ kg, which needs $e^{-0.02t} = \dfrac{1}{2}$, i.e. $t = \dfrac{\ln 2}{0.02} \approx 34.7$ days; after $50$ days about $7.36$ kg remain.`),
        },
      ],
    },
  ],

  // PHẦN III – Trả lời ngắn (4 câu: 2 thông hiểu + 2 vận dụng)
  shortAnswer: [
    {
      id: 'sa-1', lv: 'th' as Lv,
      question: T(r`Tính giá trị của hàm số $y = 2^x$ tại $x = -3$. (Nhập phân số hoặc số thập phân.)`, r`Find the value of $y = 2^x$ at $x = -3$. (Type a fraction or a decimal.)`),
      answer: '1/8', acceptedAnswers: ['1/8', '0,125', '0.125'],
      explanation: T(r`$2^{-3} = \dfrac{1}{2^3} = \dfrac{1}{8} = 0{,}125$.`, r`$2^{-3} = \dfrac{1}{2^3} = \dfrac{1}{8} = 0.125$.`),
    },
    {
      id: 'sa-2', lv: 'th' as Lv,
      question: T(r`Đồ thị hàm số $y = \log_2 x$ đi qua điểm có hoành độ $x = \dfrac{1}{16}$. Tung độ của điểm đó bằng bao nhiêu?`, r`The graph of $y = \log_2 x$ passes through the point with $x = \dfrac{1}{16}$. What is the $y$-coordinate of that point?`),
      answer: '-4', acceptedAnswers: ['-4', '−4'],
      explanation: T(r`$y = \log_2 \dfrac{1}{16} = \log_2 2^{-4} = -4$.`, r`$y = \log_2 \dfrac{1}{16} = \log_2 2^{-4} = -4$.`),
    },
    {
      id: 'sa-3', lv: 'vd' as Lv,
      question: T(
        r`Dân số một nước năm 2020 là $97{,}34$ triệu người, tỉ lệ tăng dân số $0{,}91\%$ mỗi năm, tính theo $A = Pe^{rt}$. Dân số sau $10$ năm (năm 2030) là bao nhiêu triệu người? (Làm tròn đến hai chữ số thập phân, nhập số.)`,
        r`A country's population in 2020 was $97.34$ million with a growth rate of $0.91\%$ per year, modeled by $A = Pe^{rt}$. What is the population after $10$ years (in 2030), in millions? (Round to two decimal places, type the number.)`
      ),
      answer: '106.61', acceptedAnswers: ['106.61', '106,61'],
      explanation: T(r`$A = 97{,}34 \cdot e^{0{,}0091 \cdot 10} = 97{,}34 \cdot e^{0{,}091} \approx 97{,}34 \cdot 1{,}09527 \approx 106{,}61$ (triệu người).`, r`$A = 97.34 \cdot e^{0.0091 \cdot 10} = 97.34 \cdot e^{0.091} \approx 97.34 \cdot 1.09527 \approx 106.61$ (million people).`),
    },
    {
      id: 'sa-4', lv: 'vd' as Lv,
      question: T(
        r`Khối lượng chất phóng xạ còn lại sau $t$ ngày là $m(t) = 13e^{-0{,}015t}$ (kg). Sau bao nhiêu ngày thì khối lượng còn một nửa so với ban đầu? (Làm tròn đến hàng phần mười, nhập số.)`,
        r`The mass of a radioactive substance remaining after $t$ days is $m(t) = 13e^{-0.015t}$ (kg). After how many days is the mass half of the initial mass? (Round to one decimal place, type the number.)`
      ),
      answer: '46.2', acceptedAnswers: ['46.2', '46,2'],
      explanation: T(r`$13e^{-0{,}015t} = \dfrac{13}{2} \iff e^{-0{,}015t} = \dfrac{1}{2} \iff -0{,}015t = -\ln 2 \iff t = \dfrac{\ln 2}{0{,}015} \approx 46{,}2$ (ngày).`, r`$13e^{-0.015t} = \dfrac{13}{2} \iff e^{-0.015t} = \dfrac{1}{2} \iff -0.015t = -\ln 2 \iff t = \dfrac{\ln 2}{0.015} \approx 46.2$ (days).`),
    },
  ],
};

// ---------------------------------------------------------------------
// 7. NGỮ CẢNH CHO GIA SƯ AI (Tab 5)
// ---------------------------------------------------------------------
export const TUTOR_CONTEXT = {
  scope: T(
    'Toán 11 (tập hai) – Kết nối tri thức với cuộc sống – Bài 20 Hàm số mũ và hàm số lôgarit (tr.16–19): hàm số mũ y = a^x và hàm số lôgarit y = log_a x (định nghĩa, tập xác định, tập giá trị, tính đơn điệu, đồ thị); công thức tăng trưởng mũ A = Pe^{rt}; một số mô hình thực tế (dân số, phân rã chất phóng xạ, khả năng nhớ).',
    'Grade 11 Mathematics (Volume 2) – Knowledge Connects with Life – Lesson 20 Exponential and Logarithmic Functions (pp.16–19): the exponential function y = a^x and the logarithmic function y = log_a x (definition, domain, range, monotonicity, graphs); the exponential growth formula A = Pe^{rt}; some real-life models (population, radioactive decay, memory).'
  ),
  outOfScopeNote: T(
    'Nếu câu hỏi dùng kiến thức bài sau (phương trình, bất phương trình mũ – lôgarit...), hãy nói rõ đó là kiến thức mở rộng.',
    'If a question needs later topics (exponential and logarithmic equations and inequalities...), say clearly that it is extension knowledge.'
  ),
};
