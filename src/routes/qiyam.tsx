import { createFileRoute } from "@tanstack/react-router";
import { Moon } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { QiyamView } from "@/components/Worship";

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
  return <div className="space-y-6"><PageHeader title="قيام الليل" icon={Moon} status="ready" /><QiyamView /></div>;
}
