// ============================================
// 🔍 أداة البحث في الإنترنت — SerpAPI
// ============================================
// نستخدم SerpAPI للبحث في Google وجلب نتائج حقيقية.
// هذه الأداة يستدعيها "وكيل الباحث" عندما يحتاج بيانات.

import { config } from '../config.js';

// ─── أنواع البيانات ───

export interface SearchResult {
  title: string;
  snippet: string;
  link: string;
  position: number;
}

// ─── الدالة الرئيسية ───

export async function searchWeb(query: string): Promise<SearchResult[]> {
  console.log(`   🌐 SerpAPI: البحث عن "${query}"...`);

  try {
    const params = new URLSearchParams({
      q: query,
      api_key: config.serpApiKey,
      engine: 'google',
      num: String(config.maxSearchResults),
      hl: 'ar', // نتائج بالعربية
      gl: 'sa', // منطقة السعودية
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(`https://serpapi.com/search.json?${params}`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      console.error(`   ❌ SerpAPI خطأ: ${res.status} ${res.statusText}`);
      return [];
    }

    const data = await res.json();

    // استخراج النتائج العضوية
    const organicResults = data.organic_results || [];
    const results: SearchResult[] = organicResults.map((r: any, i: number) => ({
      title: r.title || '',
      snippet: r.snippet || '',
      link: r.link || '',
      position: i + 1,
    }));

    console.log(`   ✅ SerpAPI: تم العثور على ${results.length} نتيجة`);
    return results;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error(`   ⏱️ SerpAPI: انتهت مهلة الطلب`);
    } else {
      console.error(`   ❌ SerpAPI خطأ: ${error.message}`);
    }
    return [];
  }
}
