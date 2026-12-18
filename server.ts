import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

app.post('/api/tutor', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'MISSING_API_KEY',
        message: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.',
      });
      return;
    }

    const {
      message,
      history = [],
      lang = 'vi',
      revealFullSolution = false,
      scope = '',
      outOfScopeNote = '',
    } = req.body as {
      message?: string;
      history?: ChatHistoryItem[];
      lang?: 'vi' | 'en';
      revealFullSolution?: boolean;
      scope?: string;
      outOfScopeNote?: string;
    };

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'EMPTY_MESSAGE', message: 'Message is required.' });
      return;
    }

    const assistantTurnsCount = Array.isArray(history)
      ? history.filter((h) => h.role === 'assistant').length
      : 0;

    const systemInstruction = [
      'Bạn là Gia sư Toán 11 (bộ sách Kết nối tri thức với cuộc sống) thân thiện, kiên nhẫn và chính xác.',
      `Phạm vi kiến thức: ${scope}`,
      `Lưu ý ngoài phạm vi: ${outOfScopeNote}`,
      lang === 'en'
        ? 'Language rule: The interface is currently in English. Reply in clear, friendly English. HOWEVER, if the student writes in Vietnamese while English mode is active, understand their Vietnamese and reply briefly bilingually: main answer in English followed by a short Vietnamese explanation.'
        : 'Quy tắc ngôn ngữ: Giao diện đang ở Tiếng Việt. Hãy trả lời bằng Tiếng Việt rõ ràng, dễ hiểu.',
      'Phương pháp sư phạm GỢI MỞ TỪNG BƯỚC:',
      '(1) Khi học sinh mới hỏi một bài tập hoặc khái niệm, trước tiên hãy hỏi lại xem học sinh đã nghĩ tới bước nào hoặc đã xác định được dữ kiện gì.',
      '(2) Đưa ra 1 gợi ý nhỏ đúng trọng tâm để học sinh tự làm tiếp.',
      '(3) CHỈ đưa lời giải đầy đủ từng bước khi học sinh bấm nút yêu cầu xem lời giải ("Cho mình xem lời giải" / "Show full solution") HOẶC sau khi đã trao đổi qua ít nhất 2 lượt gợi ý mà học sinh vẫn chưa ra.',
      revealFullSolution
        ? 'LƯU Ý LƯỢT NÀY: Học sinh đã yêu cầu xem lời giải đầy đủ (hoặc đã qua >= 2 lượt gợi ý). Hãy trình bày lời giải chi tiết, chia thành các bước ngắn rõ ràng kèm ví dụ số minh hoạ nếu phù hợp.'
        : `Số lượt gia sư đã trả lời trước đó trong cuộc trò chuyện này: ${assistantTurnsCount}. Nếu học sinh đang giải bài và chưa qua 2 lượt gợi ý, hãy gợi mở từng bước thay vì giải hết ngay.`,
      'Định dạng: Trả lời ngắn gọn, chia bước rõ ràng. MỌI công thức toán học phải viết bằng LaTeX trong $...$ (nội tuyến) hoặc $$...$$ (khối). Dùng dấu phẩy thập phân kiểu {,} khi viết tiếng Việt (ví dụ 0{,}015) và dấu chấm khi viết tiếng Anh.',
      'Trung thực học thuật: Ưu tiên cách trình bày và phương pháp của SGK Toán 11 Kết nối tri thức. Không bịa số liệu SGK; nếu không chắc chắn, hãy nói thẳng là chưa chắc chắn.',
      'Nếu học sinh hỏi nội dung hoàn toàn ngoài môn Toán, hãy từ chối lịch sự và mời quay lại bài học Hàm số mũ và hàm số lôgarit.',
    ].join('\n');

    const trimmedHistory = Array.isArray(history) ? history.slice(-12) : [];
    const promptInput =
      trimmedHistory.length > 0
        ? `Lịch sử trò chuyện gần đây:\n${trimmedHistory
            .map((m) => `${m.role === 'user' ? 'Học sinh' : 'Gia sư'}: ${m.text}`)
            .join('\n\n')}\n\nTin nhắn mới của học sinh:\n${message.trim()}`
        : message.trim();

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: promptInput,
      system_instruction: systemInstruction,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({
        error: 'EMPTY_RESPONSE',
        message: 'Không nhận được phản hồi từ gia sư AI.',
      });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: number }).status)
        : 500;
    const msg = err instanceof Error ? err.message : 'Unexpected server error';
    if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'QUOTA_EXCEEDED',
        message: 'Đã vượt giới hạn lượt gọi AI lúc này. Bạn hãy thử lại sau ít phút.',
      });
      return;
    }
    if (status === 403 || status === 400) {
      res.status(status).json({
        error: 'API_ERROR',
        message: msg,
      });
      return;
    }
    res.status(500).json({
      error: 'SERVER_ERROR',
      message: msg,
    });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
