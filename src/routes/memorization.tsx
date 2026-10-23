import { createFileRoute } from "@tanstack/react-router";
import { Mic } from "lucide-react";
import { FeaturePlaceholder } from "@/components/FeaturePlaceholder";

export const Route = createFileRoute("/memorization")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "الحفظ والتسجيل | سكينة" },
      { name: "description", content: "تسجيل تلاوتك ومراجعتها على جهازك." },
      { property: "og:title", content: "الحفظ والتسجيل | سكينة" },
      { property: "og:description", content: "تسجيل تلاوتك ومراجعتها على جهازك." },
    ],
  }),
  component: MemorizationPage,
});

function MemorizationPage() {
  return (
    <FeaturePlaceholder
      title="الحفظ والتسجيل"
      icon={Mic}
      description="تسجيل تلاوتك ومراجعتها على جهازك."
      planned={["تسجيل صوتي عبر الميكروفون", "تشغيل وحذف التسجيلات", "حفظ التسجيلات محلياً على الجهاز فقط", "لا رفع لأي تسجيل دون موافقة صريحة"]}
      dependencies={["إذن الميكروفون من المتصفح", "تخزين محلي للملفات الصوتية (IndexedDB)", "اختبار على المتصفحات المدعومة"]}
    />
  );
}
