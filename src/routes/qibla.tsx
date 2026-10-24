import { createFileRoute } from "@tanstack/react-router";
import { Compass } from "lucide-react";
import { FeaturePlaceholder } from "@/components/FeaturePlaceholder";

export const Route = createFileRoute("/qibla")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "اتجاه القبلة | سكينة" },
      { name: "description", content: "تحديد اتجاه القبلة من موقعك." },
      { property: "og:title", content: "اتجاه القبلة | سكينة" },
      { property: "og:description", content: "تحديد اتجاه القبلة من موقعك." },
    ],
  }),
  component: QiblaPage,
});

function QiblaPage() {
  return (
    <FeaturePlaceholder
      title="اتجاه القبلة"
      icon={Compass}
      description="تحديد اتجاه القبلة من موقعك."
      planned={["حساب زاوية القبلة من الإحداثيات", "بوصلة حية عبر حساسات الجهاز"]}
      dependencies={["الموقع من الإعدادات", "إذن حساس الاتجاه (يختلف دعمه بين المتصفحات)"]}
    />
  );
}
