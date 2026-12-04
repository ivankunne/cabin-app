import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getProperty } from "./properties";

const WINDOW_DAYS = 90;
const ROW_LIMIT = 2000;

function since(days: number) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

/** Loose normalisation so "Wifi passord?" and "wifi-passord" group together. */
export function normalizeQuestion(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const getRecentActivity = cache(async (propertyId: string) => {
  await getProperty(propertyId);
  const supabase = await createClient();
  const [questions, feedback] = await Promise.all([
    supabase
      .from("guest_questions")
      .select("id, question, outcome, created_at")
      .eq("property_id", propertyId)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("guest_feedback")
      .select("id, kind, rating, message, context, created_at, resolved_at")
      .eq("property_id", propertyId)
      .is("resolved_at", null)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);
  if (questions.error) throw questions.error;
  if (feedback.error) throw feedback.error;
  return { questions: questions.data, feedback: feedback.data };
});

export type InsightsData = Awaited<ReturnType<typeof getInsights>>;

export const getInsights = cache(async (propertyId: string) => {
  await getProperty(propertyId);
  const supabase = await createClient();
  const from = since(WINDOW_DAYS);

  const [questions, feedback, events, items] = await Promise.all([
    supabase
      .from("guest_questions")
      .select("id, question, answer, outcome, source_item_ids, resolved_item_id, helpful, created_at")
      .eq("property_id", propertyId)
      .gte("created_at", from)
      .order("created_at", { ascending: false })
      .limit(ROW_LIMIT),
    supabase
      .from("guest_feedback")
      .select("id, kind, rating, message, context, photo_path, created_at, resolved_at")
      .eq("property_id", propertyId)
      .gte("created_at", from)
      .order("created_at", { ascending: false })
      .limit(ROW_LIMIT),
    supabase
      .from("guest_events")
      .select("session_id, type, target")
      .eq("property_id", propertyId)
      .gte("created_at", from)
      .limit(ROW_LIMIT * 5),
    supabase
      .from("knowledge_items")
      .select("id, title, category, status, visibility")
      .eq("property_id", propertyId)
      .order("position", { ascending: true }),
  ]);
  for (const r of [questions, feedback, events, items]) if (r.error) throw r.error;

  const questionRows = questions.data ?? [];
  const feedbackRows = feedback.data ?? [];
  const eventRows = events.data ?? [];
  const itemTitles = new Map((items.data ?? []).map((i) => [i.id, i]));

  // Repeated questions (grouped loosely).
  const groups = new Map<string, { text: string; count: number; unanswered: number; lastAt: string }>();
  for (const q of questionRows) {
    const key = normalizeQuestion(q.question);
    if (!key) continue;
    const g = groups.get(key) ?? { text: q.question, count: 0, unanswered: 0, lastAt: q.created_at };
    g.count += 1;
    if (q.outcome === "unknown" && !q.resolved_item_id) g.unanswered += 1;
    groups.set(key, g);
  }
  const topQuestions = [...groups.values()].sort((a, b) => b.count - a.count).slice(0, 8);

  // Gaps: questions the guide could not answer, newest first.
  const unanswered = questionRows.filter((q) => q.outcome === "unknown" && !q.resolved_item_id).slice(0, 12);

  // Answers guests rated.
  const rated = questionRows.filter((q) => q.helpful !== null);
  const notHelpful = questionRows
    .filter((q) => q.helpful === false)
    .slice(0, 10)
    .map((q) => ({ ...q, sourceTitle: q.source_item_ids[0] ? itemTitles.get(q.source_item_ids[0])?.title ?? null : null }));

  // Knowledge that actually answered guests.
  const sourceCounts = new Map<string, number>();
  for (const q of questionRows) {
    if (q.outcome !== "answered") continue;
    for (const id of q.source_item_ids) sourceCounts.set(id, (sourceCounts.get(id) ?? 0) + 1);
  }
  const mostUsedKnowledge = [...sourceCounts.entries()]
    .flatMap(([id, count]) => {
      const item = itemTitles.get(id);
      return item ? [{ id, count, item }] : [];
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Guide usage.
  const viewSessions = new Set(eventRows.filter((e) => e.type === "view").map((e) => e.session_id));
  const sectionCounts = new Map<string, number>();
  for (const e of eventRows) {
    if (e.type !== "open_section" || !e.target) continue;
    sectionCounts.set(e.target, (sectionCounts.get(e.target) ?? 0) + 1);
  }
  const topSections = [...sectionCounts.entries()]
    .map(([target, count]) => ({ target, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Feedback.
  const ratings = feedbackRows.filter((f) => f.kind === "stay_rating" && f.rating !== null);
  const openReports = feedbackRows.filter((f) => f.kind !== "stay_rating" && !f.resolved_at);
  const comments = feedbackRows.filter((f) => f.message && f.message.trim().length > 0).slice(0, 10);

  return {
    windowDays: WINDOW_DAYS,
    totals: {
      questions: questionRows.length,
      answered: questionRows.filter((q) => q.outcome === "answered").length,
      unanswered: questionRows.filter((q) => q.outcome === "unknown" && !q.resolved_item_id).length,
      rated: rated.length,
      helpful: rated.filter((q) => q.helpful).length,
      guideVisits: viewSessions.size,
      feedback: feedbackRows.length,
      ratings: ratings.length,
    },
    averageRating:
      ratings.length >= 3 ? ratings.reduce((s, r) => s + (r.rating ?? 0), 0) / ratings.length : null,
    topQuestions,
    unanswered,
    notHelpful,
    linkableItems: (items.data ?? [])
      .filter((i) => i.status === "published" && i.visibility === "guest" && i.category !== "operations")
      .map((i) => ({ id: i.id, title: i.title })),
    mostUsedKnowledge,
    topSections,
    openReports,
    comments,
  };
});
