import { createFileRoute } from "@tanstack/react-router";
import { Compass } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { QiblaView } from "@/components/Worship";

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
  return <div className="space-y-6"><PageHeader title="اتجاه القبلة" icon={Compass} status="ready" /><QiblaView /></div>;
}
