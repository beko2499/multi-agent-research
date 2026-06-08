// ============================================
// 📋 تعريف الحالة المشتركة — State
// ============================================
// 🎓 شرح تعليمي:
//
// الـ State في LangGraph هي "الذاكرة المشتركة" بين جميع العقد (الوكلاء).
// كل وكيل يقرأ من الـ State ويكتب فيها.
// فكر فيها كـ "لوحة بيضاء" في غرفة اجتماعات:
//   - الباحث يكتب نتائج بحثه عليها
//   - المحلل يقرأها ويكتب تحليله
//   - إذا لم يرضَ المحلل، يكتب ملاحظاته والباحث يقرأها ويعيد البحث
//
// Annotation.Root يحدد شكل هذه اللوحة.

import { Annotation } from '@langchain/langgraph';
import { BaseMessage } from '@langchain/core/messages';
import type { SearchResult } from '../tools/web-search.js';

// ─── تعريف الحالة ───

export const GraphState = Annotation.Root({
  // ══════════════════════════════
  // 📝 مدخلات المستخدم
  // ══════════════════════════════

  /** سؤال المستخدم الأصلي */
  userQuery: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => '',
  }),

  /** سجل المحادثة (الذاكرة) */
  messages: Annotation<BaseMessage[]>({
    reducer: (prev, next) => prev.concat(next),
    default: () => [],
  }),

  // ══════════════════════════════
  // 🔍 نتائج البحث
  // ══════════════════════════════

  /** نتائج البحث من الإنترنت */
  searchResults: Annotation<SearchResult[]>({
    reducer: (_prev, next) => next,
    default: () => [],
  }),

  /** ملخص نتائج البحث (من وكيل الباحث) */
  searchSummary: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => '',
  }),

  // ══════════════════════════════
  // 📊 نتائج التحليل
  // ══════════════════════════════

  /** التحليل النهائي (من وكيل المحلل) */
  analysis: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => '',
  }),

  /** هل البيانات كافية للإجابة؟ */
  isDataSufficient: Annotation<boolean>({
    reducer: (_prev, next) => next,
    default: () => false,
  }),

  // ══════════════════════════════
  // 🔄 حلقة المراجعة (Reflection)
  // ══════════════════════════════

  /** ملاحظات المحلل للباحث (في حالة الرفض) */
  refinementNotes: Annotation<string>({
    reducer: (_prev, next) => next,
    default: () => '',
  }),

  /** عدد محاولات البحث */
  searchAttempts: Annotation<number>({
    reducer: (_prev, next) => next,
    default: () => 0,
  }),

  // ══════════════════════════════
  // 📜 سجل الخطوات (لعرضها في الواجهة)
  // ══════════════════════════════

  /** سجل الخطوات التي تمت */
  steps: Annotation<StepLog[]>({
    reducer: (_prev, next) => next, // غيرنا الـ reducer لكي نتمكن من تفريغها في كل سؤال جديد
    default: () => [],
  }),
});

// ─── نوع الخطوة ───

export interface StepLog {
  agent: 'researcher' | 'analyst';
  action: string;
  detail: string;
  timestamp: string;
  status: 'running' | 'success' | 'warning' | 'error';
}

// ─── نوع الحالة (للاستخدام في الأنواع) ───

export type GraphStateType = typeof GraphState.State;
