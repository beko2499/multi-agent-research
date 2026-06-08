// ============================================
// ⚙️ إعدادات التطبيق
// ============================================
import dotenv from 'dotenv';
dotenv.config();

export const config = {
  googleApiKey: process.env.GOOGLE_API_KEY || '',
  serpApiKey: process.env.SERPAPI_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  port: parseInt(process.env.PORT || '3002', 10),

  // حدود الأمان
  maxSearchAttempts: 3,    // أقصى عدد دورات البحث
  maxSearchResults: 5,     // عدد نتائج البحث لكل استعلام
};
