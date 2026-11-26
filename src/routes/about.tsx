import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Heart, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "عن سَكِينَة — رفيقكم إلى القرآن والعبادة والطمأنينة" },
      {
        name: "description",
        content: "تعرفوا إلى رسالة سَكِينَة ومبادئها في تقديم العلم النافع والمحتوى الإسلامي الموثوق.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-8 text-foreground">
      <header className="overflow-hidden rounded-3xl bg-primary px-6 py-9 text-center text-primary-foreground sm:px-10">
        <p className="font-display text-xl text-gold">بسم الله الرحمن الرحيم</p>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl">عن سَكِينَة</h1>
        <p className="mt-3 text-base text-primary-foreground/85">
          رفيقكم إلى القرآن والعبادة والطمأنينة
        </p>
        <div className="mx-auto mt-6 h-px w-24 bg-gold/70" aria-hidden />
        <p className="mt-5 font-display text-lg leading-9 text-primary-foreground/95">
          الحمد لله رب العالمين، والصلاة والسلام على أشرف الأنبياء والمرسلين، سيدنا محمد،
          وعلى آله وصحبه أجمعين.
        </p>
      </header>

      <section className="space-y-4 leading-8">
        <h2 className="font-display text-2xl font-bold text-primary">رسالتنا</h2>
        <p>أما بعد:</p>
        <p>
          أهلًا ومرحبًا بكم في <strong>سَكِينَة</strong>، رفيقكم إلى القرآن والعبادة والطمأنينة.
        </p>
        <p>
          نسعى في هذا البرنامج، بعون الله وتوفيقه، إلى تقديم علم نافع ومحتوى إسلامي موثوق،
          يجمع بين القرآن الكريم والسنة النبوية المطهرة، والعقيدة، والفقه، والأخلاق والسلوك،
          وسائر ما يعين المسلم على فهم دينه والعمل به، ويقوّي صلته بربه سبحانه وتعالى.
        </p>
        <p>
          فالقرآن الكريم هدى ورحمة ونور، والسنة النبوية بيان واتباع، والعقيدة أساس الإيمان،
          والفقه سبيل إلى معرفة الأحكام والعمل بها، والأخلاق ثمرة طيبة للعلم والإيمان.
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="size-7 shrink-0 text-primary" aria-hidden />
          <h2 className="font-display text-xl font-bold text-primary">الأمانة العلمية</h2>
        </div>
        <p className="mt-4 leading-8">
          ونحرص في سَكِينَة على تحري صحة المعلومات، وتوثيق الآيات والأحاديث والأقوال،
          والرجوع إلى المصادر العلمية المعتبرة، ومراعاة الأمانة في نقل العلم، والتمييز بين
          المسائل المتفق عليها والمسائل التي وقع فيها خلاف معتبر بين أهل العلم؛ فغايتنا نشر
          العلم النافع، وتقريب الخير، والإعانة على الطاعة، دون ادعاء الكمال أو العصمة.
        </p>
      </section>

      <section className="space-y-4 leading-8">
        <h2 className="font-display text-2xl font-bold text-primary">كلمة ختام</h2>
        <p className="font-display text-lg">وما توفيقي إلا بالله، عليه توكلت وإليه أنيب.</p>
        <p>
          فإن أصبنا فمن فضل الله وتوفيقه، وإن أخطأنا أو قصّرنا فمن أنفسنا، ونسأل الله العفو
          والمغفرة والتسديد، وأن يرشدنا إلى الحق والصواب.
        </p>
        <p>
          نسأل الله عز وجل أن يبارك في هذا العمل، وأن يجعله خالصًا لوجهه الكريم، نافعًا
          لعباده، وعونًا لكل مسلم ومسلمة على طاعته وذكره وحسن عبادته، وأن يجعله من الأعمال
          الصالحة الباقية التي يُرجى بها رضاه.
        </p>
      </section>

      <section className="rounded-3xl border border-gold/40 bg-gold/5 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Heart className="size-7 shrink-0 text-gold" aria-hidden />
          <h2 className="font-display text-xl font-bold text-primary">دعاء ورجاء</h2>
        </div>
        <p className="mt-5 leading-9">
          كما نسأل الله سبحانه وتعالى أن يتغمد والدينا وأمواتنا وأموات المسلمين بواسع رحمته
          ومغفرته، وأن يخصَّ والدنا وأخانا المتوفَّيَيْن بفيض عفوه ورضوانه، وأن ينير قبريهما،
          ويوسّع مدخلهما، ويؤنس وحشتهما، ويرفع درجتيهما في المهديين، ويجمعنا بهما في جنات
          النعيم، وأن يجعل ما نقدمه من خير وعلم نافع في ميزان حسناتنا، وأن يتقبل منا ومنكم
          صالح الأعمال.
        </p>
        <p className="mt-6 text-center font-display text-xl font-bold text-primary">
          ولا تنسونا من صالح دعائكم.
        </p>
      </section>

      <footer className="space-y-4 pb-4 text-center">
        <div className="flex items-center justify-center gap-2 text-primary">
          <BookOpen className="size-5" aria-hidden />
          <p className="font-display text-xl font-bold">والحمد لله رب العالمين.</p>
        </div>
        <Link
          to="/"
          className="inline-flex rounded-xl border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-gold hover:text-primary"
        >
          العودة إلى الرئيسية
        </Link>
      </footer>
    </article>
  );
}
