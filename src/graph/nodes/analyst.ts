// ============================================
// 📊 وكيل المحلل — Analyst Agent
// ============================================
// 🎓 شرح تعليمي:
//
// وكيل المحلل هو العقدة الثانية في الرسم البياني.
// مهمته: تحليل نتائج الباحث وتقييم جودتها.
//
// السيناريوهات:
//   ✅ بيانات كافية → يُنشئ جدول مقارنة وتحليل شامل → END
//   ❌ بيانات ناقصة → يكتب ملاحظات تحسين → يعود للباحث (Reflection!)
//
// 🔑 هذا هو جوهر "Reflection Pattern":
//   المحلل يلعب دور "مراجع الجودة" — إذا لم يرضَ عن النتائج،
//   يرفضها ويطلب تحسينها. هذا يحسّن جودة المخرجات بشكل كبير.

import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { HumanMessage } from '@langchain/core/messages';
import { config } from '../../config.js';
import type { GraphStateType, StepLog } from '../state.js';

// ─── تهيئة نموذج الذكاء الاصطناعي ───

const llm = new ChatGoogleGenerativeAI({
  model: config.geminiModel,
  apiKey: config.googleApiKey,
  maxRetries: 1,
});

// ─── عقدة المحلل ───

export async function analystNode(
  state: GraphStateType
): Promise<Partial<GraphStateType>> {
  console.log(`\n${'─'.repeat(40)}`);
  console.log(`📊 وكيل المحلل — تقييم النتائج`);
  console.log(`${'─'.repeat(40)}`);

  const steps: StepLog[] = [{
    agent: 'analyst',
    action: 'تحليل وتقييم نتائج البحث',
    detail: `محاولة البحث رقم ${state.searchAttempts}`,
    timestamp: new Date().toISOString(),
    status: 'running',
  }];

  // إذا لم يكن هناك نتائج بحث
  if (!state.searchSummary || state.searchResults.length === 0) {
    console.log(`   ⚠️ لا توجد نتائج بحث للتحليل`);

    steps.push({
      agent: 'analyst',
      action: 'لا توجد بيانات كافية',
      detail: 'لم يتم العثور على نتائج بحث',
      timestamp: new Date().toISOString(),
      status: 'warning',
    });

    // هل نستطيع المحاولة مرة أخرى؟
    if (state.searchAttempts < config.maxSearchAttempts) {
      return {
        isDataSufficient: false,
        refinementNotes: `لم يتم العثور على نتائج. أعد البحث بكلمات مفتاحية مختلفة. جرب البحث باللغة الإنجليزية أو بصياغة مختلفة عن "${state.userQuery}".`,
        steps,
      };
    }

    return {
      isDataSufficient: true, // نقبل حتى لو لم نجد لنتجنب الحلقة اللانهائية
      analysis: 'عذراً، لم أتمكن من العثور على معلومات كافية حول هذا الموضوع بعد عدة محاولات بحث.',
      steps,
    };
  }

  // ─── تضمين الذاكرة السابقة (سجل المحادثة) ───
  const historyText = state.messages && state.messages.length > 1
    ? state.messages
        .slice(0, -1) // استبعاد السؤال الحالي الذي تمت إضافته للتو
        .map(m => `${m._getType() === 'human' ? 'المستخدم' : 'النظام'}: ${m.content}`)
        .join('\n')
    : 'لا توجد محادثات سابقة.';

  // ─── تقييم النتائج وبناء التحليل ───
  const evaluationPrompt = `أنت محلل بيانات وباحث خبير في فريق ذكي.
لديك سجل محادثة سابق، وسؤال حالي، ونتائج بحث مبدئية أو إشارة إلى أنه تم الاعتماد على الذاكرة.

=== سجل المحادثة السابقة ===
${historyText}

=== السؤال الحالي ===
"${state.userQuery}"

=== نتائج البحث الحالية ===
${state.searchSummary}

المطلوب:
1. هل المعلومات المتوفرة (من سجل المحادثة ومن نتائج البحث الحالية) كافية ومناسبة للإجابة على السؤال الحالي بشكل ممتاز؟
2. إذا كانت كافية: اكتب تقريراً نهائياً مفصلاً ومنسقاً (بصيغة Markdown) يجيب على السؤال بالكامل بناءً على السياق والنتائج.
3. إذا كانت غير كافية ويجب البحث أكثر: اكتب "غير كافية:" متبوعة بملاحظات دقيقة للباحث عما يجب البحث عنه.

ملاحظات هامة للتقرير النهائي:
- استخدم تنسيق Markdown (عناوين، جداول، نقاط).
- لا تذكر في إجابتك أنك "محلل" أو "قرأت السجل"، أجب مباشرة على السؤال بشكل طبيعي ومفيد.
- إذا كان السؤال عن المحادثة السابقة (مثل "في ماذا تحدثنا؟")، قم بتلخيص المحادثة السابقة بشكل منظم.

أجب بالتنسيق التالي بالضبط:
VERDICT: SUFFICIENT أو INSUFFICIENT
ANALYSIS: (التحليل الكامل إذا كافية)
REFINEMENT: (ملاحظات التحسين إذا ناقصة)`;

  const response = await llm.invoke([new HumanMessage(evaluationPrompt)]);
  const responseText = response.content as string;

  // ─── تحليل رد المحلل ───
  const isSufficient = responseText.includes('VERDICT: SUFFICIENT') || 
                       responseText.toUpperCase().includes('SUFFICIENT');

  if (isSufficient) {
    // ✅ البيانات كافية — استخراج التحليل
    console.log(`   ✅ البيانات كافية — إنشاء التحليل النهائي`);

    // إنشاء التحليل النهائي المنسق
    const formatPrompt = `أنت محلل بيانات خبير. قم بإنشاء تقرير تحليلي شامل ومنسق بالعربية.

السؤال: "${state.userQuery}"

البيانات المتاحة:
${state.searchSummary}

التحليل الأولي:
${responseText}

أنشئ تقريراً يتضمن:
1. **ملخص تنفيذي** — إجابة مختصرة ومباشرة
2. **جدول مقارنة** — إذا كان هناك عدة خيارات (استخدم Markdown tables)
3. **التفاصيل** — شرح مفصّل للمعلومات
4. **نصائح وتوصيات** — نصائح عملية للمستخدم
5. **المصادر** — الروابط المستخدمة

نسّق باستخدام Markdown (عناوين، جداول، قوائم، نص عريض).`;

    const finalResponse = await llm.invoke([new HumanMessage(formatPrompt)]);
    const analysis = finalResponse.content as string;

    steps.push({
      agent: 'analyst',
      action: '✅ البيانات كافية — تم إنشاء التقرير',
      detail: analysis.substring(0, 150) + '...',
      timestamp: new Date().toISOString(),
      status: 'success',
    });

    return {
      isDataSufficient: true,
      analysis,
      steps,
    };
  } else {
    // ❌ البيانات ناقصة — استخراج ملاحظات التحسين
    console.log(`   ❌ البيانات ناقصة — طلب إعادة البحث`);

    // استخراج ملاحظات التحسين
    const refinementMatch = responseText.match(/REFINEMENT:\s*([\s\S]*?)$/i);
    const refinementNotes = refinementMatch
      ? refinementMatch[1].trim()
      : 'البيانات غير كافية. أعد البحث بمصطلحات أكثر تحديداً وأضف أرقاماً وأسعاراً محددة.';

    steps.push({
      agent: 'analyst',
      action: '❌ بيانات ناقصة — طلب إعادة البحث',
      detail: refinementNotes.substring(0, 150) + '...',
      timestamp: new Date().toISOString(),
      status: 'warning',
    });

    return {
      isDataSufficient: false,
      refinementNotes,
      steps,
    };
  }
}
