// ============================================
// 🔍 وكيل الباحث — Researcher Agent
// ============================================
// 🎓 شرح تعليمي:
//
// وكيل الباحث هو "عقدة" (Node) في الرسم البياني.
// مهمته: البحث في الإنترنت وتلخيص النتائج.
//
// كيف يعمل كـ Node في LangGraph:
//   1. يستقبل الحالة الحالية (State) كمدخل
//   2. يقرأ منها: سؤال المستخدم + ملاحظات المحلل (إن وجدت)
//   3. يبحث في الإنترنت
//   4. يلخص النتائج باستخدام Gemini
//   5. يُعيد تحديثاً جزئياً للحالة (Partial State Update)
//
// 🔑 القاعدة الذهبية: كل Node يُعيد فقط الحقول التي يريد تحديثها.

import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { HumanMessage } from '@langchain/core/messages';
import { config } from '../../config.js';
import { searchWeb } from '../../tools/web-search.js';
import type { GraphStateType, StepLog } from '../state.js';

// ─── تهيئة نموذج الذكاء الاصطناعي ───

const llm = new ChatGoogleGenerativeAI({
  model: config.geminiModel,
  apiKey: config.googleApiKey,
  maxRetries: 1,
});

// ─── عقدة الباحث ───

export async function researcherNode(
  state: GraphStateType
): Promise<Partial<GraphStateType>> {
  const attempt = state.searchAttempts + 1;
  console.log(`\n${'─'.repeat(40)}`);
  console.log(`🔍 وكيل الباحث — المحاولة ${attempt}`);
  console.log(`${'─'.repeat(40)}`);

  // ─── بناء استعلام البحث أو الاعتماد على الذاكرة ───
  let searchQuery = state.userQuery;
  let skipSearch = false;

  // إذا كانت هذه هي المحاولة الأولى، لنسأل الذكاء الاصطناعي ما إذا كان يحتاج بحثاً
  if (attempt === 1 && state.messages && state.messages.length > 1) {
    const historyText = state.messages
      .slice(0, -1) // استبعاد السؤال الحالي الذي تمت إضافته للتو
      .map(m => `${m._getType() === 'human' ? 'المستخدم' : 'النظام'}: ${m.content}`)
      .join('\n');

    const routerPrompt = `أنت وكيل باحث ذكي. لديك سجل المحادثة مع المستخدم.
السؤال الحالي: "${state.userQuery}"

سجل المحادثة السابقة:
${historyText}

هل تحتاج للبحث في الإنترنت للإجابة على السؤال الحالي، أم يمكنك الاعتماد فقط على سجل المحادثة أعلاه؟
- إذا كان السؤال يشير إلى معلومات موجودة في المحادثة السابقة (مثل: "ماذا قلنا عن كذا؟" أو "لخص لي الإجابة السابقة" أو "في ماذا تحدثنا؟")، اكتب فقط: NO_SEARCH
- أما إذا كان سؤالاً جديداً أو يحتاج معلومات محدثة، فاكتب استعلام بحث Google دقيق ומناسب للبحث.
اكتب إما NO_SEARCH أو استعلام البحث فقط.`;

    const routerResponse = await llm.invoke([new HumanMessage(routerPrompt)]);
    const decision = (routerResponse.content as string).trim();

    if (decision === 'NO_SEARCH') {
      console.log(`   🧠 قرر الوكيل الاعتماد على الذاكرة دون بحث إضافي.`);
      skipSearch = true;
    } else {
      searchQuery = decision;
      console.log(`   🔍 استعلام البحث بناءً على السياق: "${searchQuery}"`);
    }
  }

  // إذا كانت هناك ملاحظات تحسين من المحلل (دورة مراجعة)
  if (state.refinementNotes && attempt > 1) {
    console.log(`   📋 ملاحظات المحلل: "${state.refinementNotes}"`);

    const refinePrompt = `أنت مساعد بحث. لديك سؤال مستخدم وملاحظات تحسين من المحلل.
    
السؤال الأصلي: "${state.userQuery}"
ملاحظات التحسين: "${state.refinementNotes}"

اكتب استعلام بحث Google محسّن ودقيق للعثور على المعلومات المطلوبة. 
اكتب فقط استعلام البحث بدون أي شرح.`;

    const refineResponse = await llm.invoke([new HumanMessage(refinePrompt)]);
    searchQuery = (refineResponse.content as string).trim();
    console.log(`   🔄 استعلام محسّن: "${searchQuery}"`);
  }

  // ─── إعداد الخطوات ───
  const steps: StepLog[] = state.steps || [];
  
  if (skipSearch) {
    steps.push({
      agent: 'researcher',
      action: 'الاعتماد على الذاكرة',
      detail: 'لم يقم الوكيل ببحث جديد لوجود الإجابة في المحادثة السابقة.',
      timestamp: new Date().toISOString(),
      status: 'success',
    });

    return {
      searchResults: [],
      searchSummary: 'تم الاعتماد على سجل المحادثة السابقة بدلاً من بحث جديد.',
      searchAttempts: attempt,
      steps,
    };
  }

  steps.push({
    agent: 'researcher',
    action: attempt > 1 ? 'إعادة البحث بشروط أدق' : 'البحث في الإنترنت',
    detail: `استعلام: "${searchQuery}"`,
    timestamp: new Date().toISOString(),
    status: 'running',
  });

  // ─── البحث في الإنترنت ───
  const searchResults = await searchWeb(searchQuery);

  if (searchResults.length === 0) {
    steps.push({
      agent: 'researcher',
      action: 'لم يتم العثور على نتائج',
      detail: 'فشل البحث — لا توجد نتائج',
      timestamp: new Date().toISOString(),
      status: 'warning',
    });

    return {
      searchResults: [],
      searchSummary: 'لم يتم العثور على نتائج بحث.',
      searchAttempts: attempt,
      steps,
    };
  }

  // ─── تلخيص النتائج باستخدام Gemini ───
  console.log(`   📝 تلخيص ${searchResults.length} نتيجة...`);

  const resultsText = searchResults
    .map((r, i) => `[${i + 1}] ${r.title}\n${r.snippet}\nالرابط: ${r.link}`)
    .join('\n\n');

  const summaryPrompt = `أنت مساعد بحث متخصص. قم بتلخيص نتائج البحث التالية بشكل منظم ومفيد.

السؤال الأصلي: "${state.userQuery}"

نتائج البحث:
${resultsText}

قم بـ:
1. استخراج المعلومات الأهم والأرقام المحددة
2. تنظيمها في نقاط واضحة
3. ذكر المصادر لكل معلومة
4. إذا كانت هناك أسعار أو أرقام، اعرضها بوضوح
5. إذا كانت المعلومات ناقصة، وضّح ما ينقص`;

  const summaryResponse = await llm.invoke([new HumanMessage(summaryPrompt)]);
  const summary = summaryResponse.content as string;

  console.log(`   ✅ تم التلخيص بنجاح`);

  steps.push({
    agent: 'researcher',
    action: `تم جمع ${searchResults.length} نتيجة وتلخيصها`,
    detail: summary.substring(0, 150) + '...',
    timestamp: new Date().toISOString(),
    status: 'success',
  });

  // ─── إرجاع التحديث الجزئي للحالة ───
  return {
    searchResults,
    searchSummary: summary,
    searchAttempts: attempt,
    steps,
  };
}
