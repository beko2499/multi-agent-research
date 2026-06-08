// ============================================
// 🧪 اختبار النظام الكامل
// ============================================

import { buildResearchGraph } from './graph/graph.js';

async function main() {
  console.log('═══ اختبار فريق البحث الذكي ═══\n');

  const graph = buildResearchGraph();

  console.log('\n📨 السؤال: "ما هي أسعار شقق الاستوديو في الرياض؟"\n');

  const startTime = Date.now();

  const result = await graph.invoke(
    {
      userQuery: 'ما هي أسعار شقق الاستوديو في الرياض؟',
      searchResults: [],
      searchSummary: '',
      analysis: '',
      isDataSufficient: false,
      refinementNotes: '',
      searchAttempts: 0,
      steps: [],
    },
    {
      configurable: { thread_id: 'test-1' },
    }
  );

  const totalTime = Date.now() - startTime;

  console.log(`\n${'═'.repeat(50)}`);
  console.log(`✅ اكتمل في ${totalTime}ms`);
  console.log(`🔄 عدد محاولات البحث: ${result.searchAttempts}`);
  console.log(`📊 عدد الخطوات: ${result.steps?.length || 0}`);
  console.log(`\n📋 التحليل النهائي (أول 500 حرف):`);
  console.log(result.analysis?.substring(0, 500) || 'لا يوجد');
  console.log(`\n📜 الخطوات:`);
  for (const step of result.steps || []) {
    console.log(`   ${step.status === 'success' ? '✅' : step.status === 'warning' ? '⚠️' : '⏳'} [${step.agent}] ${step.action}`);
  }
}

main().catch(console.error);
