<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Architecture rules (SAKINA)
- UI is Arabic-first RTL: `<html lang="ar" dir="rtl">`; use logical Tailwind classes (ms/me/ps/pe/start/end), never left/right. Why: RTL correctness.
- Navigation sections and their feature status live in `src/lib/nav.ts`; the shell, home grid and routing test read from it. Why: one source of truth.
- Device-local preferences go through `src/lib/settings.ts` (zod-validated, versioned localStorage key). Why: corrupt or old data must never crash the app.
- Quranic text must only come from a verified, licensed dataset; never generated or retyped. Why: religious accuracy.
- Unbuilt sections render `FeaturePlaceholder` with no interactive controls. Why: no fake functionality.
- Personal recordings stay on-device unless the user explicitly consents to upload. Why: privacy.
- See docs/ARCHITECTURE.md for storage split and the Android packaging path.
