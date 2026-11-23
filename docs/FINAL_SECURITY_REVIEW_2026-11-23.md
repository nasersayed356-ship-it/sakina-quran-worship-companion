# المراجعة النهائية لتدقيق أمان سَكِينَة — 23 نوفمبر 2026

## 1. النطاق والنتيجة التنفيذية

- المستودع: `nasersayed356-ship-it/sakina-quran-worship-companion`
- فرع المراجعة: `sakina-security-audit`
- رأس الفرع عند إعداد هذه المراجعة: `d09eef0906f6fca99f44859cd750d26454d12138`
- `main` عند: `d4f1d3c86a5ff6dc855f20c39c6d5ef751e09bf8`
- الفارق قبل إضافة هذا التقرير: 52 التزامًا للأمام، و0 للخلف.
- هذه مراجعة للفرع البرمجي ونتائج CI؛ ليست شهادة اختراق أو إثباتًا بأن الموقع المنشور آمن.
- لم يحدث دمج أو نشر أو rollback أو تعديل لإعدادات Lovable أو Supabase.

**الحكم:** اجتازت الاعتماديات والاختبارات والبناء فحوص CI الأخيرة على فرع التدقيق. لكن التحقق التشغيلي من رؤوس HTTP وCSP للموقع المنشور لم يكتمل، كما بقيت إعدادات Supabase وGitHub الحية غير قابلة للتحقق عبر صلاحيات التكامل الحالية. لا أوصي بالدمج قبل إغلاق هذه النقاط ومراجعة سير المعالجة ذي صلاحية الكتابة.

## 2. التحقق التشغيلي من HTTP وCSP

تمت محاولة فتح الموقع المنشور:
`https://sakina-quran-worship-companion.lovable.app`

لم تتمكن أداة الوصول إلى الويب من فتح النطاق، والمتصفح المتصل يعرض واجهة محرر Lovable ومعاينة المشروع، وليس استجابة مستقلة مؤكدة من النطاق المنشور. أدوات المتصفح المتاحة في جلسة التدقيق تتيح قراءة التبويبات ولا تعرض رؤوس الاستجابة الخام.

لذلك لم يتم إثبات أي من الآتي:
- وجود أو غياب `Content-Security-Policy` أو `Content-Security-Policy-Report-Only`.
- قيمة `Strict-Transport-Security`.
- `X-Content-Type-Options` و`Referrer-Policy` و`Permissions-Policy).
- `Cross-Origin-Opener-Policy` و`Cross-Origin-Resource-Policy) و`frame-ancestors`.
- سلوك CSP الفعلي مع SSR وGoogle Fonts ومصادر الصوت وSupabase ومعاينة Lovable.

غياب CSP من ملفات المستودع لا يثبت غيابها من CDN أو منصة الاستضافة. ولم تُضف سياسة تخمينية؛ لأن سياسة غير مختبرة قد تعطل الخطوط أو الصوت أو Supabase أو SSR أو إطار المعاينة.

**الإجراء المطلوب لإغلاق هذا البند:** فحص استجابة النطاق المنشور مباشرة من عميل HTTP أو من لوحة الاستضافة، ثم تشغيل MDN HTTP Observatory على النطاق. يجب حفظ الرؤوس الخام ونتيجة الفحص وتاريخها. إذا لم توجد CSP، ابدأ بـ Report-Only في بيئة اختبار، واجمع الانتهاكات، ثم صمم سياسة متوافقة مع SSR ومصادر التطبيق قبل فرضها.

## 3. نتائج CI الأخيرة

التحقق النهائي على الالتزام `d09eef0906f6fca99f44859cd750d26454d12138`:
- Bun audit الكامل: لا ثغرات معروفة ضمن 591 حزمة.
- Bun audit للإنتاج: لا ثغرات معروفة ضمن 295 حزمة.
- Vite: `8.3.8`.
- Rolldown: `1.2.18`.
- الاختبارات: 67/67 ناجحة في 8 ملفات.
- بناء العميل وSSR وNitro: ناجح.
- ESLint مع تعطيل قاعدة Prettier وحدها: دون أخطاء، مع 10 تحذيرات.
- مخالفات Prettier الأصلية (728 في الفحص الأول) لم تُعالج بتنسيق شامل.

روابط التشغيل:
- Security verification: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45141361145
- Audit lint: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45141361275
- Dependency remediation: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45141084433

نجاح Bun audit يصف قاعدة بيانات الاستشارات وقت الفحص والقفل في هذا الفرع، ولا يضمن عدم وجود ثغرات غير معروفة أو عيوب منطقية.

## 4. مراجعة الالتزامات الـ52

القائمة التالية تسجل كل التزامات فرع التدقيق مقارنةً بنقطة `main` المذكورة أعلاه، من الأقدم إلى الأحدث. بعض الالتزامات خطوات تصحيح وسيطة أو إصلاحات لصياغة CI، ولذلك تُقيّم النتيجة النهائية في شجرة الفرع، لا كل نسخة وسيطة منفردة.

| # | الالتزام | الرسالة |
|---:|---|---|
| 1 | `7bc506b5` | chore(security): ignore local environment files |
| 2 | `bbc25ae4` | chore(security): stop tracking local environment file |
| 3 | `dd170a7a` | docs: reconcile audio source and feature status |
| 4 | `b299876f` | docs: add security audit findings and remediation plan |
| 5 | `56790535` | ci: add isolated Vite security remediation and verification |
| 6 | `3b8a68bb` | ci: align Rolldown with Vite patched dependency |
| 7 | `b017e8e1` | security: upgrade Vite and patched Rolldown |
| 8 | `e7980e81` | ci: make Vite remediation workflow manual-only |
| 9 | `8c203830` | docs: record verified Vite security remediation |
| 10 | `62e6e5ea` | ci: add lint verification for security audit branch |
| 11 | `7b7e9663` | ci: separate lint correctness checks from existing formatting backlog |
| 12 | `9ba91642` | ci: fix lint workflow command quoting |
| 13 | `35579100` | ci: use block scalar for lint command |
| 14 | `e68e0a92` | docs: record server access review and lint findings |
| 15 | `ee4c59f2` | security: make Vite verification workflow read-only |
| 16 | `63946490` | security: pin Bun setup action to immutable SHA |
| 17 | `5b3c67fa` | chore: configure weekly Bun and GitHub Actions updates |
| 18 | `a361bb70` | docs: record GitHub Actions hardening and Dependabot setup |
| 19 | `9f513d6b` | docs: record local storage privacy review and hardened CI result |
| 20 | `2e4d110d` | security: audit locked dependencies in read-only CI |
| 21 | `36b6ab65` | security: remove inline error-page event handler |
| 22 | `1b6bfeac` | security: explicitly isolate external audio source links |
| 23 | `7ba85a37` | security: explicitly isolate external Quran source links |
| 24 | `d0ee9b1a` | security: run dependency audits alongside verification |
| 25 | `6b4a314c` | security: bind preview auth replies to trusted parent frame |
| 26 | `22ab39a7` | security: cap locally stored khatma completion entries |
| 27 | `dae3cd8a` | security: cap Quran verse arrays to maximum surah length |
| 28 | `9f2dfc55` | security: pin checkout action to immutable SHA |
| 29 | `608fe0c9` | test: reject oversized locally stored khatma progress |
| 30 | `2a1afd9c` | test: reject oversized surah verse arrays |
| 31 | `40cad231` | security: move checkout action to Node 24 release |
| 32 | `a60ced45` | security: move checkout action to Node 24 release |
| 33 | `daa8d9e9` | docs: finalize XSS CSP build and dependency audit findings |
| 34 | `fc631353` | security: sanitize chart CSS configuration |
| 35 | `b75c99ad` | security: constrain chart style selectors and colors |
| 36 | `ff837cc2` | security: correct chart CSS sanitization |
| 37 | `364b97fe` | security: finalize safe chart CSS generation |
| 38 | `9c394f06` | fix: clean chart color validation regex |
| 39 | `b399f0e5` | security: pin patched transitive dependency releases |
| 40 | `f1a33d07` | ci: add guarded dependency remediation workflow |
| 41 | `b03a0ecc` | security: lock patched transitive dependencies |
| 42 | `3f331e15` | security: move application Zod to patched v4 release |
| 43 | `c005d3d6` | ci: migrate schemas through Zod v3 compatibility entrypoint |
| 44 | `123ecd8a` | security: lock patched transitive dependencies |
| 45 | `7764f990` | ci: use Zod v3 compatibility imports during v4 patch migration |
| 46 | `09f9b4ce` | ci: commit schema compatibility import migration |
| 47 | `eb55a261` | security: migrate schemas and lock patched dependencies |
| 48 | `9b5f5487` | security: test compatible patched tooling dependency overrides |
| 49 | `2993fea2` | ci: verify lint alongside dependency remediation |
| 50 | `5c5b0f19` | security: migrate schemas and lock patched dependencies |
| 51 | `01a368a6` | ci: fix YAML quoting in lint verification step |
| 52 | `d09eef09` | docs: record zero-advisory dependency verification |

### قراءة تسلسلية للمجموعات

1. الالتزامات 1–4: عزل ملفات البيئة، تصحيح وثيقة الصوت، وإنشاء تقرير التدقيق الأولي.
2. الالتزامات 5–9: معالجة Vite/Rolldown وتوثيقها. تضمنت محاولات وسيطة لتعديل workflow ثم تحويله إلى فحص قراءة فقط.
3. الالتزامات 10–14: إضافة فحص ESLint، ضبط أمره في YAML، وتوثيق نتائج فحص الخادم.
4. الالتزامات 15–20: تحصين GitHub Actions، تثبيت Bun action على SHA، إضافة Dependabot، توثيق التخزين المحلي، وإضافة Bun audit إلى CI.
5. الالتزامات 21–24: إزالة event handler مضمن، إضافة `noopener noreferrer` للروابط الخارجية، وجعل نتائج audit تؤثر في نجاح بوابة التحقق.
6. الالتزامات 25–30: تشديد رسائل معاينة Lovable، وضع حدود لمصفوفات الختمة والآيات، وإضافة اختبارات رفض المدخلات الكبيرة.
7. الالتزامات 31–33: تحديث checkout action إلى SHA لإصدار v5، وتوسيع التقرير الأمني.
8. الالتزامات 34–38: إزالة sink `dangerouslySetInnerHTML` من ChartStyle وبناء CSS عبر نص React مع allowlists لمفاتيح CSS والألوان والمعرّف. تتضمن السلسلة محاولات تصحيح regex وصياغة CSS؛ المرجع النهائي هو الملف الحالي في الفرع.
9. الالتزامات 39–40: إضافة overrides لمعالجة الاعتماديات وإضافة workflow للمعالجة الآلية.
10. الالتزامات 41–49: تحديث القفل، نقل Zod إلى الإصدار 4 مع استخدام مدخل التوافق الرسمي `zod/v3` في مخططات التطبيق للحفاظ على API المستخدمة، وإضافة overrides لـ esbuild وminimatch، ثم ضبط CI واختبار التوافق.
11. الالتزامات 50–52: إصلاح اقتباس YAML، إعادة التحقق من الاعتماديات والاختبارات والبناء، وتوثيق نتيجة الصفر الاستشارات.

## 5. الملفات التي تغيرت مقارنةً بـ main

عدد الملفات: 22. هذه قائمة التغييرات النهائية في المقارنة، وليست قائمة كل الملفات التي لمسها كل التزام وسيط.

| الملف | الحالة | الغرض |
|---|---|---|
| `.env` | محذوف من شجرة الفرع | وقف تتبع ملف البيئة في الفرع |
| `.gitignore` | معدل | تجاهل ملفات البيئة مع استثناء `.env.example` |
| `.github/dependabot.yml` | جديد | تحديث أسبوعي لـ Bun وGitHub Actions |
| `.github/workflows/audit-lint.yml` | جديد | فحص ESLint على فرع التدقيق |
| `.github/workflows/security-dependency-remediation.yml` | جديد | معالجة الاعتماديات وتحديث القفل تلقائيًا على فرع التدقيق |
| `.github/workflows/security-vite-remediation.yml` | جديد | فحص الاعتماديات وVite/Rolldown والاختبارات والبناء |
| `package.json` | معدل | تثبيت الإصدارات المصححة وoverrides |
| `bun.lock` | معدل | القفل الناتج من Bun بعد التحديثات |
| `docs/AUDIO_SOURCE.md` | معدل | توضيح مصدر الصوت والحقوق والحدود وحالة الميزات |
| `docs/SECURITY_AUDIT_2026-11-23.md` | جديد | التقرير الأمني وملحق المعالجة |
| `src/components/ui/chart.tsx` | معدل | إزالة HTML injection وبناء CSS مقيد |
| `src/integrations/supabase/previewAuthStorage.ts` | معدل | التحقق من مصدر الرسالة وboolean reply |
| `src/lib/error-page.ts` | معدل | إزالة onclick المضمن |
| `src/lib/memorization.ts` | معدل | استيراد Zod من واجهة التوافق v3 |
| `src/lib/quran-storage.ts` | معدل | استيراد Zod من واجهة التوافق v3 |
| `src/lib/quran.ts` | معدل | حد أقصى 286 آية واستيراد التوافق |
| `src/lib/settings.ts` | معدل | استيراد Zod من واجهة التوافق v3 |
| `src/lib/worship.ts` | معدل | حد أقصى 365 عنصر تقدم للختمة واستيراد التوافق |
| `src/routes/quran.tsx` | معدل | `noopener noreferrer` لرابط المصدر والترخيص |
| `src/components/ReciterLibrary.tsx` | معدل | `noopener noreferrer` لروابط المصدر الصوتي |
| `src/test/quran.test.ts` | معدل | اختبار رفض 287 آية |
| `src/test/worship.test.ts` | معدل | اختبار رفض 366 عنصرًا في تقدم الختمة |

### ملاحظة مهمة عن .env

حُذف الملف من شجرة فرع التدقيق وأضيف إلى `.gitignore`، لكن هذا لا يمحو محتواه من الالتزامات التاريخية السابقة أو من `main`. لم يُعد كتابة تاريخ Git. بحسب إفادة مالك المشروع، كانت القيم إعدادات عامة فقط؛ مع ذلك، يجب عدم وضع أسرار مستقبلية في هذا الملف أو في أي ملف متتبع. إذا ظهر لاحقًا أن قيمة سرية كانت موجودة في التاريخ، فالحذف من أحدث شجرة لا يكفي، ويجب تدوير السر وإجراء معالجة مستقلة للتاريخ بعد موافقة صريحة.

## 6. مراجعة التغييرات الأمنية

### أ. الاعتماديات

تم تحديث الاعتماديات المتأثرة عبر overrides، ومنها:
- `shell-quote 1.11.0`
- `seroval 1.6.11`
- `js-yaml 4.3.2`
- `source-map-js 1.2.2`
- `launch-editor 2.14.2`
- `@vitest/mocker 4.1.12`
- `brace-expansion 1.1.21 / 5.0.12`
- `zod 4.6.6)
- `esbuild 0.25.12)
- `minimatch 11.0.1)

**مخاطر توافق متبقية:**
- `minimatch` انتقل من خط 10 إلى 11 عبر override مقيّد؛ نجاح CI الحالي لا يضمن توافق كل تحديث لاحق في ESLint/TypeScript-ESLint.
- Zod أصبح v4، مع اعتماد المخططات على `zod/v3` compatibility entrypoint؛ يجب الاحتفاظ باختبارات مخططات التخزين ومراجعتها عند أي ترقية لاحقة.
- حزمة `@lovable.dev/vite-tanstack-config@2.26.5` خاصة ولم يتسن تدقيق مصدرها الداخلي.
- استثناء بعض حزم Lovable من `minimumReleaseAge` في `bunfig.toml` موثق كتحدٍ لسلسلة التوريد، وليس ثغرة مثبتة.
- Bun audit لا يغطي الثغرات غير المنشورة أو سوء استخدام الحزم.

### ب. ChartStyle وXSS

- أزيل `dangerouslySetInnerHTML`.
- أسماء المفاتيح والألوان ومعرّف CSS مقيدة.
- CSS يُمرر كنص React عادي.
- لم يظهر call site للمكوّن في التطبيق وقت التدقيق؛ لم تُضف اختبارات مخصصة له، ويلزم اختبار بصري/وظيفي إذا أُعيد استخدامه.

### ج. الرسائل والروابط

- قُيّد مصدر رسائل رد معاينة Lovable إلى النافذة الأم المتوقعة، مع فحص origin وrequestId وboolean `ok`.
- أزيل معالج الحدث المضمن من صفحة الخطأ.
- أضيف `noopener noreferrer` إلى روابط المصدر الخارجية التي تفتح تبويبًا جديدًا.

هذه مراجعة ساكنة، ولم يثبت اختبار معاينة Lovable حيًا.

### د. حدود البيانات

- تقدم الختمة: حد 365 عنصرًا.
- آيات السورة: حد 286 عنصرًا.
- أضيفت اختبارات رفض تتجاوز الحدود.
- هذه الحدود تغطي المسارات التي تمت مراجعتها ولا تُعد بديلًا عن حدود الخادم أو RLS عندما تُضاف مزامنة مستقبلية.

## 7. مخاطر GitHub Actions — تحتاج قرارًا قبل الدمج

### سير فحص Vite

الملف الحالي `.github/workflows/security-vite-remediation.yml` يعمل عند:
- كل push إلى `sakina-security-audit`.
- أو تشغيل `workflow_dispatch`.

إذن وصفه بأنه «يدوي فقط» غير صحيح في الحالة النهائية. لكنه يملك `contents: read` فقط، ولا يحتوي خطوة دفع أو تعديل للمستودع. الخطر هنا أساسًا تشغيل CI المتكرر والتكلفة، لا الكتابة.

### سير معالجة الاعتماديات

الملف `.github/workflows/security-dependency-remediation.yml`:
- يعمل عند push يغير `package.json` أو ملف workflow نفسه، وكذلك عند التشغيل اليدوي.
- يملك `contents: write`.
- يشغّل `bun install` دون `--frozen-lockfile`.
- يشغّل lint والاختبارات والبناء.
- يعرض نتائج `bun audit` و`bun audit --prod` مع `continue-on-error: true`.
- يستطيع إنشاء commit ودفع `bun.lock` وتعديلات `src` إلى فرع التدقيق.

التحقق الأمني المستقل اللاحق يفشل إذا بقيت نتائج audit، لكن وجود سير تلقائي بصلاحية كتابة يظل مخاطرة تشغيلية وسلسلة توريد. **التوصية:** بعد استكمال الإصلاحات، اجعل هذا السير يدويًا فقط أو أزل صلاحية الكتابة/الدفع التلقائي، واجعل تحديثات الاعتماديات عبر مراجعة PR بشرية. لا يُنفذ هذا التغيير ضمن هذه المراجعة دون موافقة مستقلة.

## 8. Supabase والخادم والبيانات

- لم يظهر استدعاء عميل service-role في شجرة التطبيق التي تمت مراجعتها؛ وجود ملف عميل خادمي يتطلب بقاءه خادميًا فقط.
- لم تظهر Server Functions أو API routes تطبيقية في الشجرة التي تمت مراجعتها.
- لم تُفحص إعدادات Supabase الحية أو RLS أو صلاحيات الجداول.
- لا توجد قاعدة بيانات تطبيقية ومزامنة مستخدمين موثقة ومكتملة في هذا الفرع؛ لا يجوز استنتاج سلامة RLS من غياب المخطط.
- قبل بناء «مساحتي في سكينة» أو أي مزامنة: يلزم تصميم الجداول، وسياسات RLS، وعزل الحسابات، واختبارات منع الوصول بين الحسابات.
- التسجيلات الشخصية موثقة على أنها محلية ولا يوجد مسار رفع تمت مراجعته.

## 9. إعدادات GitHub الحية

تعذر التحقق من حماية `main` وقواعد المستودع والتنبيهات الأمنية بسبب حدود صلاحيات التكامل. إعداد Dependabot الأسبوعي موجود في الملفات، لكنه لا يثبت أن Dependabot alerts أو Code Scanning أو Secret Scanning مفعّلة. لا تُغيّر إعدادات المستودع قبل مراجعتها من واجهة GitHub بصلاحية المالك.

## 10. قرار المراجعة

**مقبول فنيًا داخل CI على فرع التدقيق:** تحديث الاعتماديات، حدود البيانات، تعديلات ChartStyle وXSS، وفحوص الاختبارات والبناء.

**غير مكتمل تشغيليًا:** رؤوس HTTP وCSP الحية، Supabase/RLS الحي، إعدادات أمان GitHub، واختبار معاينة Lovable في متصفح فعلي.

**قبل الدمج يجب إغلاق:**
1. حفظ رؤوس HTTP الخام ونتيجة MDN HTTP Observatory للنطاق المنشور.
2. تحديد سياسة CSP متوافقة واختبارها Report-Only أولًا إن كانت غير موجودة.
3. مراجعة صلاحيات workflow ذي `contents: write` وتقرير إن كان ينبغي جعله يدويًا فقط.
4. التحقق من إعدادات GitHub الحية.
5. التحقق من إعدادات Supabase/RLS عند توفر صلاحية قراءة مناسبة.
6. مراجعة التغييرات النهائية ونتائج CI مجددًا بعد أي تعديل.

لا يُعد هذا التقرير موافقة على الدمج. لا دمج ولا نشر ولا rollback دون موافقة صريحة لاحقة.


---

## 11. ملحق تحقق تشغيلي لاحق — 23 نوفمبر 2026

أُعيد فحص الحالة مباشرة من GitHub بعد إعداد التقرير:

### حالة الفروع والالتزامات
- فرع `sakina-security-audit` ما زال عند الالتزام `3fe5ee273f7eb93be922bf2b147e9f5240d026b3` قبل هذا الملحق.
- فرع `main` ما زال عند `d4f1d3c86a5ff6dc855f20c39c6d5ef751e09bf8`.
- المقارنة الحالية: فرع التدقيق متقدم بـ53 التزامًا، ومتأخر بصفر، ويحتوي 23 ملفًا متغيرًا.
- لم يحدث دمج أو نشر أو تعديل لـ`main`.

### نتيجة CI المؤكدة
- تشغيل Security verification رقم `45145182067`: مكتمل بنجاح على الالتزام أعلاه.
- تشغيل Audit lint رقم `45145182107`: مكتمل بنجاح على الالتزام أعلاه.
- نجاح هذين التشغيلين يثبت نتيجة الـworkflow عند ذلك الالتزام، ولا يثبت سلامة إعدادات الاستضافة أو Supabase الحية.

### اكتشاف مهم: حماية الفروع
- واجهة GitHub أظهرت `protected: false` لكل من `main` و`sakina-security-audit`؛ أي لم تظهر حماية Classic Branch Protection مفعّلة على أي منهما.
- محاولة قراءة Repository Rulesets أعادت HTTP 403 برسالة GitHub: يلزم الترقية إلى GitHub Pro أو جعل المستودع عامًا.
- المستودع خاص. لا أوصي بجعله عامًا من أجل الحصول على الحماية؛ فهذا قد يكشف الشفرة ومحتوى المستودع. الخيار الآمن هو استخدام خطة تدعم حماية الفروع للمستودعات الخاصة، ثم حماية `main` على الأقل بطلب PR، وفحوص CI المطلوبة، ومنع force-push والحذف.
- توضح وثائق GitHub أن حماية الفروع في المستودعات الخاصة متاحة ضمن GitHub Pro وTeam وEnterprise، بينما GitHub Free يتيحها للمستودعات العامة فقط: https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches

### إعادة التحقق من سير معالجة الاعتماديات
- ما زال `.github/workflows/security-dependency-remediation.yml` يطلب `contents: write`.
- يبدأ تلقائيًا عند push إلى فرع التدقيق إذا تغير `package.json` أو ملف workflow، كما يقبل `workflow_dispatch`.
- يستطيع دفع commit جديد إلى فرع التدقيق بعد تعديل `bun.lock` أو ملفات `src`.
- يظل هذا الخطر محصورًا في سير التدقيق وفق شرط الفرع الحالي، لكنه يمنح أتمتة التبعيات صلاحية كتابة غير ضرورية بعد انتهاء المعالجة.
- لم أعدّل workflow أو صلاحياته؛ يحتاج ذلك قرارًا صريحًا منفصلًا.

### HTTP وCSP
- محاولة فتح النطاق المنشور عبر أداة التصفح أعادت أن العنوان غير متاح لهذه الأداة. هذه النتيجة لا تثبت أن الموقع متوقف، ولا تكشف رؤوس الاستجابة.
- لا تزال رؤوس HTTP الفعلية وCSP غير متحقق منها. يلزم فحص طلب document من DevTools أو نتيجة Observatory، دون مشاركة cookies أو Authorization headers.

### القرار بعد الملحق
**لا دمج الآن.** أصبح لدينا دليل مباشر على أن حماية الفروع غير مفعّلة، إضافة إلى مخاطر workflow ذي صلاحية الكتابة، ونقاط التحقق التشغيلي السابقة. الأولوية هي حماية المستودع الخاص على مستوى GitHub، ثم إزالة الدفع الآلي من workflow بعد موافقة مستقلة، ثم استكمال HTTP/CSP وSupabase/RLS. لا تجعل المستودع عامًا كحل بديل، ولا تنفذ أي دمج أو نشر ضمن هذا الملحق.


---

## 12. ملحق تحديث الحالة بعد تعديل Workflow الاعتماديات — 23 نوفمبر 2026

هذا الملحق أحدث من الأقسام السابقة ويصحح أي وصف فيها لم يعد مطابقًا للحالة الحالية. لم تُحذف الملاحظات التاريخية أو نتائج التشغيلات السابقة.

### حالة Git الحالية

- الفرع: `sakina-security-audit`
- الالتزام الحالي: `cc0ccb93fd5028b1dd2a4168773f1f4727f68bd1`
- نقطة `main`: `d4f1d3c86a5ff6dc855f20c39c6d5ef751e09bf8`
- المقارنة المباشرة: التدقيق متقدم بـ55 التزامًا، ومتأخر بصفر.
- المستودع ما زال خاصًا.
- لا يوجد دمج أو نشر أو تعديل لـ`main` ضمن هذا التحديث.

### تصحيح حالة Workflow معالجة الاعتماديات

الملف الحالي `.github/workflows/security-dependency-remediation.yml` أصبح:

- يعمل يدويًا فقط عبر `workflow_dispatch`.
- يملك `permissions: contents: read` فقط.
- يشترط أن يكون الفرع الجاري هو `sakina-security-audit`.
- لا يحتوي على خطوة commit أو push.
- يعرض فرق الملفات المحلية الناتج عن التحقق دون دفعه إلى GitHub.

وبذلك لم تعد ملاحظات القسم 7 والقسم 11 التي تصف هذا الملف بأنه يعمل تلقائيًا عند push أو يملك `contents: write` تصف النسخة الحالية. كانت تصف نسخة سابقة من الملف، ويُرجع إلى هذا الملحق للحالة الحالية.

ما زال Workflow ‏`security-vite-remediation.yml` منفصلًا ويعمل عند push إلى فرع التدقيق أو التشغيل اليدوي، بصلاحية قراءة فقط وفق المراجعة السابقة. وWorkflow ‏`audit-lint.yml` يعمل عند push إلى فرع التدقيق وبصلاحية قراءة فقط.

### أحدث نتائج CI على الالتزام الحالي

على الالتزام `cc0ccb93fd5028b1dd2a4168773f1f4727f68bd1`:

- Security verification — Vite and dependencies: مكتمل بنجاح.
  https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45149156010
- Audit lint: مكتمل بنجاح.
  https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45149156098

توجد تشغيلات فاشلة أقدم على التزام سابق `2993fea2196dc561ae16b7493620753ae476a50f`، ثم تلتها تشغيلات ناجحة على التزامات أحدث، بما فيها الالتزام الحالي. لا تُحذف الإخفاقات التاريخية من سجل GitHub، لكنها لا تمثل نتيجة أحدث تشغيل على رأس الفرع.

### الملفات المتغيرة

المقارنة الحالية تعرض 23 ملفًا متغيرًا عن `main`، بما فيها هذا التقرير، تقرير التدقيق التفصيلي، ملفات Workflow وDependabot، قفل الحزم وتعديلات المصدر والاختبارات. حذف `.env` من شجرة فرع التدقيق لا يزيله من التاريخ السابق أو من `main`.

### إعدادات GitHub الحية

أُعيدت محاولة قراءة حماية `main` وRepository Rulesets عبر GitHub API:

- قراءة Branch Protection أعادت 403 بسبب أن تكامل GitHub الحالي لا يملك صلاحية قراءة هذا المورد.
- قراءة Repository Rulesets أعادت 403 برسالة تفيد بأن الخطة الحالية لا تتيح هذه الميزة للمستودع الخاص.
- محاولات قراءة Dependabot alerts وSecret Scanning alerts وCode Scanning alerts وإعدادات Actions عبر واجهة API المتاحة لم تكن ضمن المسارات التي يسمح بها موصل GitHub، لذلك لم تُثبت حالة تفعيلها أو تعطيلها.

إعداد Dependabot الأسبوعي موجود في `.github/dependabot.yml`، لكنه لا يثبت وحده تفعيل تنبيهات Dependabot أو Secret Scanning أو Code Scanning في إعدادات GitHub الحية. لم تُغيّر هذه الإعدادات.

### HTTP وCSP والمتصفح

أُعيدت مراجعة التبويبات المفتوحة في المتصفح المتصل. ظهرت تبويبات المشروع في Lovable ومستودع GitHub، ولم يظهر تبويب MDN Observatory أو صفحة تعرض رؤوس استجابة الطلب الرئيسي `document` أو صورة لها. لذلك تظل حالة CSP ورؤوس HTTP غير مثبتة. لم تُضف أي سياسة CSP تخمينية ولم تتغير إعدادات الاستضافة.

### ما لم يتغير

- لم تُفحص إعدادات Supabase الحية أو سياسات RLS؛ لا يمكن استنتاج سلامتها من مراجعة الشفرة وحدها.
- لم يُجر اختبار حي كامل لتسجيل الدخول أو إطار معاينة Lovable.
- لم يُدمج فرع التدقيق ولم يُنشر أي تحديث.
- لم تُغيّر إعدادات Lovable أو Supabase أو GitHub الحية.

### التوصية الحالية

1. الاحتفاظ بفرع التدقيق مستقلًا وعدم دمجه قبل مراجعة التغييرات الـ23 ونتائج CI.
2. الحصول على رؤوس HTTP الفعلية من المتصفح أو الاستضافة قبل اتخاذ قرار CSP.
3. مراجعة إعدادات أمان GitHub من واجهة المالك؛ لا تجعل المستودع عامًا لتجاوز قيود الخطة.
4. مراجعة Supabase/RLS من لوحة المشروع عند توفر صلاحية قراءة مناسبة، دون تعديل السياسات الحية في هذه المرحلة.

هذا الملحق تحديث توثيقي فقط. لا يمثل موافقة على الدمج أو النشر، ولا يمنح أي صلاحية لتغيير إعدادات الإنتاج.


---

## 13. ملحق فحص رؤوس HTTP الفعلية للصفحة الرئيسية — 23 نوفمبر 2026

استلمت المراجعة رؤوس الاستجابة التي نسخها مالك المشروع من Chrome DevTools للطلب الرئيسي للصفحة المنشورة، وليس طلبًا فرعيًا.

### بيانات الطلب

- العنوان: `https://sakina-quran-worship-companion.lovable.app/?utm_source=chatgpt.com`
- الطريقة: `GET`
- الحالة: `200 OK`
- نوع المحتوى: `text/html; charset=utf-8`
- الخادم الظاهر: Cloudflare
- وقت الاستجابة المسجل: `Mon, 23 Nov 2026 11:05:53 GMT`
- رأس `x-deployment-id` أشار إلى Deployment ID: `b245d988-e2a6-4c1d-bc2f-0741f2b75a72`.

### الرؤوس الأمنية التي ظهرت

| الرأس | القيمة المرصودة | التقييم |
|---|---|---|
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | إعداد جيد مبدئيًا؛ يفرض HTTPS لمدة سنة على النطاق والنطاقات الفرعية |
| `X-Content-Type-Options` | `nosniff` | موجود |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | موجود وإعداد معقول |
| `Content-Security-Policy` | لم يظهر في رؤوس الاستجابة المرسلة | غير مُعلن في هذه الاستجابة المرصودة |
| `Content-Security-Policy-Report-Only` | لم يظهر | غير مُعلن في هذه الاستجابة المرصودة |
| `X-Frame-Options` | لم يظهر | غير موجود في هذه الاستجابة؛ يجب تقييم الحماية عبر CSP `frame-ancestors` |
| `Permissions-Policy` | لم يظهر | غير موجود في هذه الاستجابة المرصودة |

### الاستنتاج وحدود الإثبات

هذه أول معاينة مباشرة لرؤوس طلب الصفحة الرئيسية من نوع `document`، باستجابة HTML ناجحة. لذلك يمكن تحديث حالة هذا البند من «لم تُفحص الرؤوس» إلى «فُحصت استجابة الصفحة الرئيسية، ولم تظهر فيها CSP أو CSP Report-Only».

لا يثبت هذا الفحص أن CSP غائبة عن كل مسارات الموقع أو كل أنواع الاستجابات أو أن CDN لا يطبق سياسات مختلفة في حالات أخرى. كما لا يثبت أن غياب `X-Frame-Options` يمثل وحده ثغرة قابلة للاستغلال؛ يجب تحديد سياسة التأطير المطلوبة واختبار احتياج معاينة Lovable.

لم تُراجع هنا رؤوس الاستجابات للملفات الثابتة أو واجهات API أو مسارات المصادقة. ولم تُجر اختبارات فعلية لسلوك CSP أو clickjacking أو permissions في المتصفح.

### توصيات المعالجة — لا تغييرات إنتاجية

1. مراجعة إعدادات الرؤوس لدى منصة الاستضافة/Cloudflare لمعرفة موضع التحكم الفعلي.
2. إعداد CSP أولًا بوضع Report-Only في بيئة اختبار، وجمع الانتهاكات من تحميل الصفحة وSSR والخطوط وSupabase ومصادر الصوت ومعاينة Lovable.
3. بناء allowlist وفق المصادر التي يثبت احتياج التطبيق إليها، مع معالجة inline scripts/styles بالطريقة المتوافقة مع SSR (nonce أو hashes عند اللزوم). لا تُضف `unsafe-eval` أو `unsafe-inline` بصورة تلقائية.
4. اختبار `frame-ancestors` مع سيناريوهات معاينة Lovable قبل فرضها؛ لا تضع `X-Frame-Options: DENY` أو `SAMEORIGIN` دون التأكد من عدم تعطيل المعاينة المطلوبة.
5. تقييم `Permissions-Policy` وفق استخدام التطبيق الفعلي للميكروفون والموقع الجغرافي والحساسات، مع عدم تعطيل الوظائف المقصودة.
6. إعادة التقاط الرؤوس بعد أي تغيير، والتحقق من الصفحة الرئيسية والموارد المهمة ومسارات المصادقة.

### الخصوصية

تضمنت الرسالة الأصلية قيم Cookie خاصة بالمنصة. لم تُنسخ قيم Cookies أو رؤوس الطلبات الحساسة إلى هذا التقرير، ولا حاجة لمشاركتها مستقبلًا. المطلوب في أي فحص لاحق هو Response Headers فقط.

### حالة الإجراء

هذا الملحق توثيق لنتيجة الفحص فقط. لم يُعدّل التطبيق أو إعدادات Cloudflare/Lovable/Supabase، ولم تُضف CSP، ولم يحدث نشر أو دمج أو تغيير في `main`. يظل تنفيذ أي سياسة أمنية في الإنتاج متوقفًا على مراجعة التوافق وموافقة المالك.


## ملحق: حالة حماية الفروع — 23 نوفمبر 2026

استعلام GitHub Branch API عن الفرعين أعاد `protected: false` لكل من `main` و`sakina-security-audit`. هذا يعني أن حالة Branch Protection التقليدية غير مفعلة/غير ظاهرة على هذين الفرعين في الاستجابة الحالية. لا يكفي هذا وحده لنفي وجود Repository/Organization Rulesets مستقلة؛ لم يتسنَّ التحقق من قواعد Rulesets الحية.

**التوصية:** مراجعة قواعد المستودع/المؤسسة، ثم اعتماد حماية `main` قبل أي دمج مستقبلي، بما يشمل منع force-push والحذف، واشتراط فحوص CI ومراجعة مستقلة بحسب إمكانات الخطة. لم يتم تغيير إعدادات GitHub أو تفعيل أي حماية ضمن هذا التدقيق.

كما أن فرع التدقيق عند الفحص كان متقدمًا عن `main` بـ59 التزامًا ومتأخرًا عنه بصفر، وبقي SHA الخاص بـ`main` كما هو `d4f1d3c86a5ff6dc855f20c39c6d5ef751e09bf8`.


---

## 14. ملحق متابعة CI والتغييرات اللاحقة — 23 نوفمبر 2026

هذا الملحق أحدث من بيانات رأس الفرع وأعداد الالتزامات الواردة في الأقسام التاريخية أعلاه، ويجب الرجوع إليه عند قراءة الحالة الحالية.

- رأس الفرع عند هذا التحديث: `8faf1b5515acf20895231eee38253dd11c0fd31d`.
- فرع `main` ما زال عند `d4f1d3c86a5ff6dc855f20c39c6d5ef751e09bf8`.
- المقارنة الحالية: فرع التدقيق متقدم بـ145 التزامًا ومتأخر بصفر.
- لا دمج ولا نشر ولا rollback، ولم تتغير إعدادات Lovable أو Supabase أو `main`.

### اكتمال تشغيل التحقق الذي كان قيد التنفيذ

اكتمل تشغيل Security verification رقم `45186102369` على الالتزام `e6ae682abc52240f4e249ffb940117a1b543787a` بنجاح. جميع خطوات الوظيفة `verify` مكتملة وناجحة، بما فيها تثبيت الاعتماديات المقفلة، تدقيق جميع الاعتماديات والإنتاجية، التحقق من Vite/Rolldown، الاختبارات، بناء الإنتاج، والتأكد من عدم تعديل ملفات الاعتماديات أثناء التحقق.

رابط التشغيل: https://github.com/nasersayed356-ship-it/sakina-quran-worship-companion/actions/runs/45186102369

نجاح هذا التشغيل يخص الالتزام `e6ae682...`، ولا يُنسب تلقائيًا إلى الالتزام التوثيقي الأحدث `8faf1b5...`. لم تتوفر في هذه المراجعة نتيجة تشغيل CI على الالتزام الأحدث؛ يجب إعادة التحقق بعده قبل وصف رأس الفرع الحالي بأنه اجتاز CI.

### تعديل توثيقي إضافي لمصدر التلاوات

أُضيف تنبيه إلى `docs/AUDIO_SOURCE.md` يوضح أن قائمة هزاع البلوشي ذات 91 سورة هي القائمة المخزنة في الكود، وليست تأكيدًا حيًا على بيانات المصدر الحالية. توثيق MP3Quran المنشور يعرض مثالًا منفصلًا للقارئ ذي المعرّف 231 بلغته الإنجليزية ويذكر 83 سورة، ولم تتوفر استجابة JSON حية للطلب العربي المحدد لحسم الفرق. لم يتغير كود قائمة القراء أو روابط الصوت، ولم يُحذف أو يُستبدل أي تسجيل.

### ما زال غير مكتمل تشغيليًا

- رؤوس الصفحة الرئيسية المرصودة سابقًا لا تتضمن CSP أو CSP Report-Only؛ لم تُضف سياسة إنتاجية.
- إعدادات GitHub الحية وقواعد الحماية لا تزال بحاجة إلى مراجعة المالك؛ لا تجعل المستودع عامًا لمعالجة قيود الخطة.
- إعدادات Supabase وRLS الحية لم تُفحص.
- لا تزال تنزيلات التلاوات دون اتصال وتنبيهات إغلاق التطبيق غير منفذة.
- لا يُعتمد MP3Quran v4 التجريبي مصدرًا بديلًا قبل التحقق من واجهة الإنتاج والملفات والتغطية والحقوق.

**قرار هذه المتابعة:** الاستمرار في فرع التدقيق فقط. لا دمج أو نشر قبل إعادة فحص CI على رأس الفرع، ومراجعة نقاط الأمان التشغيلية والحقوق والمحتوى، وموافقة صريحة مستقلة.
