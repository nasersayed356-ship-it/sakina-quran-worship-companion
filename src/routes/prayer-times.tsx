import { createFileRoute } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import { FeaturePlaceholder } from "@/components/FeaturePlaceholder";

export const Route = createFileRoute("/prayer-times")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "مواقيت الصلاة | سكينة" },
      { name: "description", content: "مواقيت الصلاة حسب موقعك وطريقة الحساب." },
      { property: "og:title", content: "مواقيت الصلاة | سكينة" },
      { property: "og:description", content: "مواقيت الصلاة حسب موقعك وطريقة الحساب." },
    ],
  }),
  component: PrayerTimesPage,
});

function PrayerTimesPage() {
  return (
    <FeaturePlaceholder
      title="مواقيت الصلاة"
      icon={Clock}
      description="مواقيت الصلاة حسب موقعك وطريقة الحساب."
      planned={["حساب المواقيت على الجهاز دون إنترنت", "العدّ التنازلي للصلاة القادمة", "طرق الحساب والمذهب من الإعدادات"]}
      dependencies={["مكتبة حساب فلكي موثوقة (مثل adhan)", "الموقع: متوفر الآن من صفحة الإعدادات", "التنبيهات الموثوقة في الخلفية تتطلب تطبيق أندرويد أصلياً"]}
    />
  );
}
