import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

const createMemberSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  phone: z.string().trim().regex(/^[0-9]{10}$/, "Enter a valid 10-digit mobile number"),
  email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
});

export async function GET() {
  try {
    await ensureSeeded();
    const [shop, members, feedback, recentLedger] = await Promise.all([
      prisma.shopProfile.findFirst(),
      prisma.loyaltyMember.findMany({ orderBy: { updatedAt: "desc" } }),
      prisma.shopFeedback.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
      prisma.stampLedger.findMany({
        orderBy: { createdAt: "desc" },
        take: 15,
        include: { member: { select: { name: true, phone: true } } },
      }),
    ]);

    return NextResponse.json({ shop, members, feedback, recentLedger });
  } catch (error) {
    console.error("GET /api/loyalty failed:", error);
    return NextResponse.json({ error: "Failed to load loyalty data" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid member input" },
        { status: 400 }
      );
    }

    const existing = await prisma.loyaltyMember.findUnique({
      where: { phone: parsed.data.phone },
    });
    if (existing) {
      return NextResponse.json({ member: existing, alreadyExists: true });
    }

    const member = await prisma.loyaltyMember.create({
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: parsed.data.email || null,
        stamps: 1,
        totalVisits: 1,
        tier: "SILVER",
      },
    });

    await prisma.stampLedger.create({
      data: {
        memberId: member.id,
        delta: 1,
        amount: 0,
        note: "Welcome bonus stamp",
        receiptCode: `EZL-${Math.floor(1000 + Math.random() * 9000)}`,
      },
    });

    return NextResponse.json({ member, alreadyExists: false }, { status: 201 });
  } catch (error) {
    console.error("POST /api/loyalty failed:", error);
    return NextResponse.json({ error: "Could not register member" }, { status: 500 });
  }
}
