import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck } from "lucide-react";
import { FeaturePlaceholder } from "@/components/FeaturePlaceholder";

export const Route = createFileRoute("/khatma")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "مخطط الختمة | سكينة" },
      { name: "description", content: "خطة لختم القرآن في مدة تحددها." },
      { property: "og:title", content: "مخطط الختمة | سكينة" },
      { property: "og:description", content: "خطة لختم القرآن في مدة تحددها." },
    ],
  }),
  component: KhatmaPage,
});

function KhatmaPage() {
  return (
    <FeaturePlaceholder
      title="مخطط الختمة"
      icon={CalendarCheck}
      description="خطة لختم القرآن في مدة تحددها."
      planned={["تقسيم الورد اليومي حسب المدة", "تتبع التقدم محلياً", "تذكير يومي"]}
      dependencies={["بيانات تقسيم الأجزاء والأحزاب والصفحات من مصدر موثّق"]}
    />
  );
}
