// ============================================
// 🚀 نقطة الدخول — Express Server
// ============================================

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config.js';
import chatRoutes from './routes/chat.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ─── Middleware ───
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// ─── Routes ───
app.use('/api', chatRoutes);

// ─── تشغيل السيرفر ───
app.listen(config.port, () => {
  console.log(`
╔══════════════════════════════════════════════════════╗
║                                                      ║
║   🧠 فريق البحث الذكي — Multi-Agent Research        ║
║                                                      ║
║   🌐 الواجهة:  http://localhost:${config.port}              ║
║   📡 API:      http://localhost:${config.port}/api           ║
║   💚 الحالة:   http://localhost:${config.port}/api/health    ║
║                                                      ║
║   🤖 الوكلاء:                                        ║
║   • 🔍 الباحث  — يبحث في الإنترنت                   ║
║   • 📊 المحلل  — يحلل ويقيّم النتائج               ║
║                                                      ║
║   ⚡ المميزات:                                       ║
║   • Reflection Loop — مراجعة ذاتية                  ║
║   • Conversation Memory — ذاكرة محادثة              ║
║   • LangGraph StateGraph — رسم بياني                ║
║                                                      ║
╚══════════════════════════════════════════════════════╝
  `);
});
