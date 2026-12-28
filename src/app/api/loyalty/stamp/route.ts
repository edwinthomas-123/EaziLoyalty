import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const stampSchema = z.object({
  memberId: z.string().min(1),
  action: z.enum(["AWARD", "REDEEM"]),
  stampsCount: z.number().int().min(1).max(10).default(1),
  amount: z.number().min(0).max(100000).default(0),
  note: z.string().trim().max(120).optional(),
  receiptCode: z.string().trim().min(4).max(32),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = stampSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid stamp request" },
        { status: 400 }
      );
    }

    const { memberId, action, stampsCount, amount, note, receiptCode } = parsed.data;

    // Idempotency: prevent duplicate charge/stamp on double-tap
    const duplicate = await prisma.stampLedger.findUnique({ where: { receiptCode } });
    if (duplicate) {
      const member = await prisma.loyaltyMember.findUnique({ where: { id: memberId } });
      return NextResponse.json({ member, ledger: duplicate, deduplicated: true });
    }

    const shop = await prisma.shopProfile.findFirst();
    const goal = shop?.rewardGoal ?? 8;

    const result = await prisma.$transaction(async (tx) => {
      const member = await tx.loyaltyMember.findUnique({ where: { id: memberId } });
      if (!member) throw new Error("MEMBER_NOT_FOUND");

      if (action === "REDEEM") {
        if (member.stamps < goal) throw new Error("INSUFFICIENT_STAMPS");
        const updated = await tx.loyaltyMember.update({
          where: { id: memberId },
          data: {
            stamps: member.stamps - goal,
            rewardsEarned: member.rewardsEarned + 1,
          },
        });
        const ledger = await tx.stampLedger.create({
          data: {
            memberId,
            delta: -goal,
            amount: 0,
            note: note || `Redeemed: ${shop?.rewardTitle || "Free Reward"}`,
            receiptCode,
          },
        });
        return { member: updated, ledger };
      }

      const newStamps = member.stamps + stampsCount;
      const newVisits = member.totalVisits + 1;
      const newSpent = member.totalSpent + amount;
      const newTier = newSpent >= 3000 || newVisits >= 10 ? "GOLD" : "SILVER";

      const updated = await tx.loyaltyMember.update({
        where: { id: memberId },
        data: {
          stamps: newStamps,
          totalVisits: newVisits,
          totalSpent: newSpent,
          tier: newTier,
        },
      });
      const ledger = await tx.stampLedger.create({
        data: {
          memberId,
          delta: stampsCount,
          amount,
          note: note || `Earned +${stampsCount} stamp(s)`,
          receiptCode,
        },
      });
      return { member: updated, ledger };
    });

    return NextResponse.json(result);
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "MEMBER_NOT_FOUND") {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }
    if (msg === "INSUFFICIENT_STAMPS") {
      return NextResponse.json({ error: "Not enough stamps to redeem reward yet" }, { status: 400 });
    }
    console.error("POST /api/loyalty/stamp failed:", error);
    return NextResponse.json({ error: "Failed to process stamp" }, { status: 500 });
  }
}
