import { createFileRoute } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";
import { FeaturePlaceholder } from "@/components/FeaturePlaceholder";

export const Route = createFileRoute("/quran")({
  head: () => ({
    meta: [
      { title: "القرآن الكريم | سكينة" },
      { name: "description", content: "قراءة المصحف بنص موثّق مع التشكيل وأرقام الآيات." },
      { property: "og:title", content: "القرآن الكريم | سكينة" },
      { property: "og:description", content: "قراءة المصحف بنص موثّق مع التشكيل وأرقام الآيات." },
    ],
  }),
  component: QuranPage,
});

function QuranPage() {
  return (
    <FeaturePlaceholder
      title="القرآن الكريم"
      icon={BookOpen}
      description="قراءة المصحف بنص موثّق مع التشكيل وأرقام الآيات."
      planned={["فهرس السور والأجزاء", "عرض الآيات بالرسم العثماني", "حفظ آخر موضع قراءة", "البحث في النص"]}
      dependencies={["مصدر نصي موثّق للقرآن (مثل مجمع الملك فهد / Tanzil) مع التحقق من سلامة الملف", "ترخيص استخدام وتوزيع النص", "خط مصحف مناسب (مثل خط KFGQPC) وترخيصه"]}
    />
  );
}
