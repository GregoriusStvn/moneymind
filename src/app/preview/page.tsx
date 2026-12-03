import type { Metadata } from "next";
import { BentoOverview } from "@/components/dashboard/bento-overview";

export const metadata: Metadata = {
  title: "Pratinjau Desktop 1440x900",
  description:
    "Pratinjau ringkasan keuangan pribadi MoneyMind dengan tata letak modular 1440x900 dan data contoh.",
};

export default function PreviewPage() {
  return <BentoOverview />;
}
