export type FeedbackPayload = {
  sessionId: string;
  kind: "stay_rating" | "missing_info" | "issue" | "comment";
  rating?: number;
  message?: string;
  context?: string;
  questionId?: string;
  photoPath?: string;
};

export async function sendFeedback(slug: string, payload: FeedbackPayload): Promise<boolean> {
  try {
    const res = await fetch(`/api/guest/${slug}/feedback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}
