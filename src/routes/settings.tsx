import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "الإعدادات | سكينة" },
      { name: "description", content: "إعدادات المظهر وحجم الخط والموقع وطريقة حساب المواقيت." },
      { property: "og:title", content: "الإعدادات | سكينة" },
      { property: "og:description", content: "إعدادات تطبيق سكينة." },
    ],
  }),
});

