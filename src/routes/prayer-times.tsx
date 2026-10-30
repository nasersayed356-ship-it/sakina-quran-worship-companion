import { createFileRoute } from "@tanstack/react-router";
import { Clock } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { PrayerTimesView } from "@/components/Worship";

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
  return <div className="space-y-6"><PageHeader title="مواقيت الصلاة" icon={Clock} status="ready" /><PrayerTimesView /></div>;
}
