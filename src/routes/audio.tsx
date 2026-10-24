import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { ReciterLibrary } from "@/components/ReciterLibrary";

export const Route = createFileRoute("/audio")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "القرّاء والتلاوات | سكينة" },
      { name: "description", content: "الاستماع لتلاوات القراء." },
      { property: "og:title", content: "القرّاء والتلاوات | سكينة" },
      { property: "og:description", content: "الاستماع لتلاوات القراء." },
    ],
  }),
  component: AudioPage,
});

function AudioPage() {
  const { pathname } = useLocation();
  return <>{pathname === "/audio" && <ReciterLibrary />}<Outlet /></>;
}
