// ============================================
// 🌐 نقاط نهاية API — Routes
// ============================================

import { Router, Request, Response } from 'express';
import { buildResearchGraph } from '../graph/graph.js';
import { HumanMessage, AIMessage } from '@langchain/core/messages';
import { v4 as uuidv4 } from 'crypto';

const router = Router();

// ─── تهيئة الرسم البياني ───
const graph = buildResearchGraph();

// تخزين جلسات المحادثة
const sessions: Map<string, string> = new Map();

// ─── GET /api/health ───

router.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    system: 'Multi-Agent Research Team',
    agents: ['researcher', 'analyst'],
    features: ['web-search', 'reflection-loop', 'conversation-memory'],
    timestamp: new Date().toISOString(),
  });
});

// ─── POST /api/chat ───

router.post('/chat', async (req: Request, res: Response) => {
  try {
    const { question, sessionId } = req.body;

    if (!question || typeof question !== 'string' || question.trim().length === 0) {
      res.status(400).json({ success: false, error: 'يرجى إرسال سؤال صالح.' });
      return;
    }

    // إدارة الجلسات (للذاكرة)
    let threadId = sessionId;
    if (!threadId) {
      threadId = crypto.randomUUID();
    }

    console.log(`\n${'═'.repeat(50)}`);
    console.log(`📨 سؤال جديد | الجلسة: ${threadId.substring(0, 8)}...`);
    console.log(`❓ "${question}"`);
    console.log(`${'═'.repeat(50)}`);

    const startTime = Date.now();

    // ─── تشغيل الرسم البياني ───
    const result = await graph.invoke(
      {
        userQuery: question,
        messages: [new HumanMessage(question)], // إضافة السؤال للذاكرة
        searchResults: [],
        searchSummary: '',
        analysis: '',
        isDataSufficient: false,
        refinementNotes: '',
        searchAttempts: 0,
        steps: [], // تفريغ الخطوات للسؤال الجديد
      },
      {
        configurable: { thread_id: threadId },
      }
    );

    // إضافة إجابة النظام إلى الذاكرة للمرات القادمة
    if (result.analysis) {
      await graph.updateState(
        { configurable: { thread_id: threadId } },
        { messages: [new AIMessage(result.analysis)] }
      );
    }

    const totalTime = Date.now() - startTime;

    console.log(`\n✅ اكتمل في ${totalTime}ms | ${result.searchAttempts} محاولة بحث`);

    res.json({
      success: true,
      answer: result.analysis || 'لم أتمكن من إيجاد إجابة.',
      steps: result.steps || [],
      searchAttempts: result.searchAttempts,
      processingTimeMs: totalTime,
      sessionId: threadId,
    });
  } catch (error: any) {
    console.error(`\n❌ خطأ: ${error.message}`);
    res.status(500).json({
      success: false,
      error: `حدث خطأ: ${error.message}`,
    });
  }
});

export default router;
