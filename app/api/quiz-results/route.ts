import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to view your quiz history." }, { status: 401 });
  const date = new URL(request.url).searchParams.get("date");
  let query = supabase.from("quiz_attempts")
    .select("id,quiz_date,score,total_questions,answers,completed_at")
    .eq("user_id", user.id)
    .order("quiz_date", { ascending: false })
    .limit(30);
  if (date) query = query.eq("quiz_date", date);
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Quiz history is temporarily unavailable." }, { status: 503 });
  return NextResponse.json({ attempts: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to save your quiz result." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.quiz_date !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(body.quiz_date)
    || !Number.isInteger(body.score) || !Number.isInteger(body.total_questions)
    || body.score < 0 || body.total_questions < 1 || body.score > body.total_questions
    || !Array.isArray(body.answers) || body.answers.length !== body.total_questions) {
    return NextResponse.json({ error: "The quiz result is incomplete or invalid." }, { status: 400 });
  }
  const answers = body.answers.slice(0, 30).map((answer: unknown) => typeof answer === "string" ? answer.slice(0, 160) : "");
  const { data, error } = await supabase.from("quiz_attempts").upsert({
    user_id: user.id,
    quiz_date: body.quiz_date,
    score: body.score,
    total_questions: body.total_questions,
    answers,
    completed_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }, { onConflict: "user_id,quiz_date" })
    .select("id,quiz_date,score,total_questions,answers,completed_at").single();
  if (error) return NextResponse.json({ error: "Could not save your quiz result. Please try again." }, { status: 503 });
  return NextResponse.json({ attempt: data }, { status: 201 });
}
