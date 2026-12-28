import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "Please share a quick note (at least 3 chars)").max(500),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid feedback" },
        { status: 400 }
      );
    }

    const routedTo = parsed.data.rating >= 4 ? "GOOGLE_REVIEW" : "PRIVATE_INBOX";
    const feedback = await prisma.shopFeedback.create({
      data: {
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        routedTo,
      },
    });

    return NextResponse.json({ feedback, routedTo }, { status: 201 });
  } catch (error) {
    console.error("POST /api/loyalty/feedback failed:", error);
    return NextResponse.json({ error: "Failed to submit feedback" }, { status: 500 });
  }
}
