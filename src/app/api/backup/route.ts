import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [shop, members, ledger, feedback] = await Promise.all([
      prisma.shopProfile.findMany(),
      prisma.loyaltyMember.findMany(),
      prisma.stampLedger.findMany(),
      prisma.shopFeedback.findMany(),
    ]);
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "eaziloyalty",
      counts: {
        shops: shop.length,
        members: members.length,
        ledger: ledger.length,
        feedback: feedback.length,
      },
      data: { shop, members, ledger, feedback },
    };
    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="eaziloyalty-backup-${new Date().toISOString().slice(0, 10)}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Backup export failed:", error);
    return NextResponse.json({ error: "Backup export failed" }, { status: 500 });
  }
}
