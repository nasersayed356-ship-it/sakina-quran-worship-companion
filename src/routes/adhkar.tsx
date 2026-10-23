import { createFileRoute } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { FeaturePlaceholder } from "@/components/FeaturePlaceholder";

export const Route = createFileRoute("/adhkar")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "الأذكار | سكينة" },
      { name: "description", content: "أذكار الصباح والمساء وغيرها مع عدّاد." },
      { property: "og:title", content: "الأذكار | سكينة" },
      { property: "og:description", content: "أذكار الصباح والمساء وغيرها مع عدّاد." },
    ],
  }),
  component: AdhkarPage,
});

function AdhkarPage() {
  return (
    <FeaturePlaceholder
      title="الأذكار"
      icon={Sparkles}
      description="أذكار الصباح والمساء وغيرها مع عدّاد."
      planned={["أذكار الصباح والمساء والنوم وبعد الصلاة", "عدّاد تكرار محفوظ", "ذكر المصدر والتخريج لكل ذكر"]}
      dependencies={["مجموعة أذكار موثّقة المصدر (مثل حصن المسلم) مع التخريج"]}
    />
  );
}
