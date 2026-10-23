import { createFileRoute } from "@tanstack/react-router";
import { Moon } from "lucide-react";
import { FeaturePlaceholder } from "@/components/FeaturePlaceholder";

export const Route = createFileRoute("/qiyam")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "قيام الليل | سكينة" },
      { name: "description", content: "تنظيم ورد قيام الليل ومتابعته." },
      { property: "og:title", content: "قيام الليل | سكينة" },
      { property: "og:description", content: "تنظيم ورد قيام الليل ومتابعته." },
    ],
  }),
  component: QiyamPage,
});

function QiyamPage() {
  return (
    <FeaturePlaceholder
      title="قيام الليل"
      icon={Moon}
      description="تنظيم ورد قيام الليل ومتابعته."
      planned={["حساب الثلث الأخير من الليل", "ورد قراءة ليلي", "سجل المتابعة"]}
      dependencies={["حساب مواقيت المغرب والفجر", "نص القرآن الموثّق"]}
    />
  );
}
