// ============================================
// 🗺️ الرسم البياني — StateGraph
// ============================================
// 🎓 شرح تعليمي:
//
// هذا هو الملف الأهم! هنا نبني "خريطة" الوكلاء:
//
//   START ──→ researcher ──→ analyst ──→ END (إذا كافية)
//                  ↑                │
//                  └────────────────┘ (إذا ناقصة = Reflection!)
//
// المكونات:
// • StateGraph: الحاوية الرئيسية
// • addNode: إضافة عقدة (وكيل)
// • addEdge: مسار ثابت (A → B دائماً)
// • addConditionalEdges: مسار شرطي (A → B أو C حسب الشرط)
// • compile: تحويل الرسم إلى تطبيق قابل للتشغيل
//
// 🔑 MemorySaver: يحفظ حالة المحادثة بحيث يتذكر النظام
//    الأسئلة السابقة في نفس الجلسة (thread_id).

import { StateGraph, START, END } from '@langchain/langgraph';
import { MemorySaver } from '@langchain/langgraph';
import { GraphState } from './state.js';
import { researcherNode } from './nodes/researcher.js';
import { analystNode } from './nodes/analyst.js';
import { config } from '../config.js';

// ─── بناء الرسم البياني ───

export function buildResearchGraph() {
  console.log('🗺️ بناء الرسم البياني (StateGraph)...');

  const workflow = new StateGraph(GraphState)

    // ══════════════════════════════
    // 📌 تسجيل العقد (الوكلاء)
    // ══════════════════════════════

    .addNode('researcher', researcherNode)
    .addNode('analyst', analystNode)

    // ══════════════════════════════
    // 🔗 المسارات (Edges)
    // ══════════════════════════════

    // البداية → الباحث (دائماً نبدأ بالبحث)
    .addEdge(START, 'researcher')

    // الباحث → المحلل (دائماً بعد البحث يأتي التحليل)
    .addEdge('researcher', 'analyst')

    // ══════════════════════════════
    // 🔀 المسار الشرطي (Conditional Edge)
    // ══════════════════════════════
    // هنا يحدث السحر! 🎓
    // بعد أن يُحلل المحلل، نتحقق:
    //   - هل البيانات كافية؟ → END (انتهينا)
    //   - هل البيانات ناقصة؟ → نعود للباحث (Reflection!)
    //   - هل وصلنا للحد الأقصى؟ → END (نمنع الحلقة اللانهائية)

    .addConditionalEdges('analyst', (state) => {
      // ✅ البيانات كافية → إنهاء
      if (state.isDataSufficient) {
        console.log('\n   🏁 القرار: البيانات كافية → إنهاء');
        return END;
      }

      // ⛔ وصلنا للحد الأقصى → إنهاء
      if (state.searchAttempts >= config.maxSearchAttempts) {
        console.log(`\n   ⛔ القرار: وصلنا للحد الأقصى (${config.maxSearchAttempts} محاولات) → إنهاء`);
        return END;
      }

      // 🔄 بيانات ناقصة → إعادة البحث (Reflection!)
      console.log('\n   🔄 القرار: بيانات ناقصة → إعادة البحث (Reflection)');
      return 'researcher';
    });

  // ══════════════════════════════
  // 🧠 ذاكرة المحادثة (Checkpointer)
  // ══════════════════════════════
  // 🎓 شرح:
  // MemorySaver يحفظ حالة المحادثة.
  // عندما يسأل المستخدم سؤالاً ثانياً في نفس الجلسة،
  // يتذكر النظام السياق السابق.
  // كل جلسة لها thread_id فريد.

  const checkpointer = new MemorySaver();

  // تجميع الرسم البياني
  const app = workflow.compile({ checkpointer });

  console.log('✅ تم بناء الرسم البياني بنجاح');
  console.log('   العقد: researcher → analyst');
  console.log('   المسار الشرطي: analyst → END أو → researcher (Reflection)');
  console.log('   الذاكرة: MemorySaver (ذاكرة قصيرة المدى)');

  return app;
}
