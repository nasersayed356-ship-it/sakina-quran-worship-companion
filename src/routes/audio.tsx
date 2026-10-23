import { createFileRoute } from "@tanstack/react-router";
import { Headphones } from "lucide-react";
import { FeaturePlaceholder } from "@/components/FeaturePlaceholder";

export const Route = createFileRoute("/audio")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "المكتبة الصوتية | سكينة" },
      { name: "description", content: "الاستماع لتلاوات القراء." },
      { property: "og:title", content: "المكتبة الصوتية | سكينة" },
      { property: "og:description", content: "الاستماع لتلاوات القراء." },
    ],
  }),
  component: AudioPage,
});

function AudioPage() {
  return (
    <FeaturePlaceholder
      title="المكتبة الصوتية"
      icon={Headphones}
      description="الاستماع لتلاوات القراء."
      planned={["قائمة القراء والسور", "مشغل صوتي مع متابعة", "تنزيل للاستماع دون إنترنت عند السماح بذلك"]}
      dependencies={["مصدر تلاوات مرخّص (مثل EveryAyah أو Quran.com API) والتحقق من شروط التخزين"]}
    />
  );
}
