import json
import re
from datetime import date, timedelta

from app.config import settings
from app.models import BlogEntry, HealthGoal, HealthMetric


def _metrics_rows(metrics: list[HealthMetric]) -> str:
    lines = []
    for m in sorted(metrics, key=lambda x: x.entry_date):
        lines.append(
            f"{m.entry_date}: weight_kg={m.weight_kg}, calories={m.calories}, "
            f"sleep_hours={m.sleep_hours}, steps={m.steps}"
        )
    return "\n".join(lines) if lines else "No metric rows in range."


def _blog_excerpt(entries: list[BlogEntry], max_chars: int = 12000) -> str:
    parts: list[str] = []
    total = 0
    for e in sorted(entries, key=lambda x: x.entry_date):
        block = f"--- {e.entry_date} | {e.title} ---\n{e.content}\n"
        if total + len(block) > max_chars:
            parts.append(block[: max_chars - total])
            break
        parts.append(block)
        total += len(block)
    return "\n".join(parts) if parts else "No journal entries in range."


def generate_weekly_insight(
    week_start: date,
    metrics_week: list[HealthMetric],
    blogs_week: list[BlogEntry],
    goal: HealthGoal | None,
    metrics_month: list[HealthMetric],
    blogs_month: list[BlogEntry],
) -> tuple[str, str]:
    if not settings.google_api_key:
        return (
            "Google API key is not configured. Add GOOGLE_API_KEY to your environment.",
            "Configure GOOGLE_API_KEY to receive personalized guidelines based on your goal and recent data.",
        )
    try:
        from google import genai
    except ImportError:
        return (
            "Gemini client is not installed. Add google-genai to backend dependencies.",
            "Install the google-genai package, then regenerate weekly insights.",
        )

    client = genai.Client(api_key=settings.google_api_key)
    week_end = week_start + timedelta(days=6)
    goal_text = "No active goal selected."
    if goal:
        goal_text = f"Type: {goal.goal_type.value}. Title: {goal.title}. Notes: {goal.description or 'n/a'}"

    user_prompt = f"""You are a supportive health coach. The user tracks daily metrics and writes a wellness journal.

Active long-term goal:
{goal_text}

Week for summary (inclusive {week_start} to {week_end}):
Metrics (time series for the week):
{_metrics_rows(metrics_week)}

Journal excerpts for the week:
{_blog_excerpt(blogs_week)}

Context window for guidelines (up to the last ~30 days of metrics; use only what is relevant):
{_metrics_rows(metrics_month)}

Journal excerpts (up to last ~30 days; themes and tone matter):
{_blog_excerpt(blogs_month)}

Respond with a single JSON object ONLY, no markdown fences, with exactly these keys:
- "weekly_summary": string, 2-4 short paragraphs referencing trends in metrics AND journal themes for the specified week.
- "guidelines": string, bullet-style plain text with concrete suggestions for calories, sleep, steps, strength/cardio balance, and safety notes tailored to the user's goal and recent data (at most one month). Be conservative; you are not a doctor.
"""

    try:
        response = client.models.generate_content(
            model=settings.google_model,
            contents=user_prompt,
            config={
                "system_instruction": "You output valid JSON only. Keys: weekly_summary (string), guidelines (string).",
                "temperature": 0.4,
            },
        )
    except Exception as exc:
        err = str(exc)
        return (
            (
                "Weekly insight generation failed while calling Gemini. "
                f"Configured model: {settings.google_model}. Error: {err[:600]}"
            ),
            (
                "Check GOOGLE_MODEL and GOOGLE_API_KEY. "
                "For Gemini 3.1 Flash-Lite, use model code "
                "'gemini-3.1-flash-lite-preview'."
            ),
        )
    raw = getattr(response, "text", None) or "{}"
    raw = re.sub(r"^```json\s*|\s*```$", "", raw.strip(), flags=re.IGNORECASE | re.DOTALL)
    try:
        data = json.loads(raw)
        summary = str(data.get("weekly_summary", "")).strip()
        guidelines = str(data.get("guidelines", "")).strip()
        if not summary:
            summary = raw[:4000]
        if not guidelines:
            guidelines = "See summary for context."
        return summary, guidelines
    except json.JSONDecodeError:
        return raw[:4000], "Could not parse structured guidelines; review the summary text."
