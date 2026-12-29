import { WhatsAppDashboard } from "@/components/WhatsAppDashboard";

const TEMPLATES = [
  {
    "id": "stamp",
    "title": "Stamp Earned Alert",
    "trigger": "On Checkout",
    "enabled": true,
    "message": "Hi {customerName}! You earned +{stamps} stamp(s) at {shopName}. Total: {totalStamps}/8. Show #{orderCode} at the bar!"
  },
  {
    "id": "reward",
    "title": "Free Reward Unlocked",
    "trigger": "Goal Reached",
    "enabled": true,
    "message": "Congrats {customerName}! Your free reward at {shopName} is unlocked. Visit us to claim it!"
  },
  {
    "id": "birthday",
    "title": "Birthday Gift Reminder",
    "trigger": "On Birthday",
    "enabled": true,
    "message": "Happy Birthday {customerName}! Enjoy a complimentary drink on us at {shopName} this week."
  },
  {
    "id": "autoreply",
    "title": "Default Auto-Reply",
    "trigger": "Inbound Message",
    "enabled": true,
    "message": "Thanks for messaging {shopName}! Check your stamps or Wi-Fi rewards anytime via our shop QR pass."
  }
];

export default function WhatsAppPage() {
  return (
    <WhatsAppDashboard
      appKey="eazyloaylity"
      appName="EaziLoyalty"
      defaultShopName="Corner club cafe"
      defaultTemplates={TEMPLATES}
    />
  );
}
