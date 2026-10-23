import { createFileRoute } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { FeaturePlaceholder } from "@/components/FeaturePlaceholder";

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "المفضلة | سكينة" },
      { name: "description", content: "ما حفظته من آيات وأذكار وتلاوات." },
      { property: "og:title", content: "المفضلة | سكينة" },
      { property: "og:description", content: "ما حفظته من آيات وأذكار وتلاوات." },
    ],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  return (
    <FeaturePlaceholder
      title="المفضلة"
      icon={Heart}
      description="ما حفظته من آيات وأذكار وتلاوات."
      planned={["حفظ الآيات والأذكار", "تنظيم في مجموعات", "مزامنة اختيارية بين الأجهزة"]}
      dependencies={["اكتمال أقسام القرآن والأذكار", "المزامنة تتطلب حساباً وخادماً (اختياري)"]}
    />
  );
}
