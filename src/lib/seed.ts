import { prisma } from "./prisma";

export async function ensureSeeded() {
  const shopCount = await prisma.shopProfile.count();
  if (shopCount === 0) {
    await prisma.shopProfile.create({
      data: {
        slug: "corner-club",
        name: "Corner Club Cafe & Roastery",
        tagline: "Specialty Coffee • Fresh Bakes • Instant Rewards",
        wifiSsid: "CornerClub_5G",
        wifiPass: "brew2026",
        rewardGoal: 8,
        rewardTitle: "Free Artisan Coffee + Pastry",
        instagram: "@cornerclub.eazi",
      },
    });
  }

  const memberCount = await prisma.loyaltyMember.count();
  if (memberCount === 0) {
    const members = [
      {
        name: "Aarav Menon",
        phone: "9847011223",
        email: "aarav@example.com",
        stamps: 6,
        totalVisits: 14,
        totalSpent: 4850,
        tier: "GOLD",
        rewardsEarned: 1,
      },
      {
        name: "Diya Nair",
        phone: "9847022334",
        email: "diya@example.com",
        stamps: 8,
        totalVisits: 8,
        totalSpent: 2640,
        tier: "GOLD",
        rewardsEarned: 1,
      },
      {
        name: "Rohan Verma",
        phone: "9847033445",
        email: "rohan@example.com",
        stamps: 3,
        totalVisits: 3,
        totalSpent: 980,
        tier: "SILVER",
        rewardsEarned: 0,
      },
    ];

    for (const m of members) {
      const created = await prisma.loyaltyMember.create({ data: m });
      await prisma.stampLedger.create({
        data: {
          memberId: created.id,
          delta: m.stamps,
          amount: m.totalSpent,
          note: "Welcome & recent visits",
          receiptCode: `EZL-${Math.floor(1000 + Math.random() * 9000)}`,
        },
      });
    }

    await prisma.shopFeedback.createMany({
      data: [
        { rating: 5, comment: "Iced palm latte and sea salt cookie were amazing!", routedTo: "GOOGLE_REVIEW" },
        { rating: 4, comment: "Loved the quick Wi-Fi QR scan at the table.", routedTo: "GOOGLE_REVIEW" },
      ],
    });
  }
}
