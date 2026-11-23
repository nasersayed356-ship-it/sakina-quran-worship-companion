# خطة إعداد واختبار Content Security Policy (CSP) — سَكِينَة

**التاريخ:** 23 نوفمبر 2026  
**النطاق:** فرع `sakina-security-audit` فقط  
**الحالة:** خطة فنية مبنية على مراجعة ساكنة ولقطة واحدة لرؤوس HTTP؛ ليست سياسة جاهزة للنشر.

## 1. النتيجة الحية

استجابة الصفحة الرئيسية المنشورة (`GET /`, `200 OK`, `text/html; charset=utf-8`) التي قدمها مالك المشروع من Chrome DevTools بتاريخ 2026-11-23 11:05:53 GMT تضمنت:
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`

ولم تتضمن في تلك الاستجابة:
- `Content-Security-Policy`
- `Content-Security-Policy-Report-Only`
- `X-Frame-Options`
- `Permissions-Policy`

هذه نتيجة لاستجابة الصفحة الرئيسية فقط، ولا تعمم على كل المسارات أو الموارد.

## 2. أدلة من الشيفرة التي تمت مراجعتها

- `src/routes/__root.tsx` يستخدم TanStack `HeadContent` و`Scripts` ويحمّل CSS للتطبيق وخطوط Google Fonts من `fonts.googleapis.com`، مع أصول خطوط من `fonts.gstatic.com`.
- `src/lib/recitations.ts` ينشئ روابط ملفات MP3 من `https://cdn.mp3quran.net/audio/...`; ويستخدم المشغل عنصر HTML `<audio>` في `src/components/RecitationPlayer.tsx` و`src/components/ArabicAudio.tsx`.
- `src/integrations/supabase/client.ts` يهيئ عميل Supabase باستخدام `VITE_SUPABASE_URL` أو `SUPABASE_URL`، ومفتاح publishable. قيمة المضيف الفعلية لم تُدرج في هذا المستند ولم تُستخرج من ملفات البيئة.
- `src/integrations/supabase/previewAuthStorage.ts` يحتوي آلية مصادقة معاينة Lovable عبر `postMessage` عند تشغيل المشروع داخل iframe من نطاقات معاينة/محرر معروفة. يجب اختبار هذا السيناريو قبل تقييد التأطير أو المصادر.
- `src/server.ts` يمرر الطلب إلى TanStack Start server entry ويعيد Response الناتج، مع تطبيع استجابات SSR الكارثية. `src/start.ts` يضيف middleware للأخطاء وCSRF الخاص بـserver functions.
- إعداد Vite يعتمد `@lovable.dev/vite-tanstack-config` ويستخدم Nitro target Cloudflare افتراضيًا وفق تعليق `vite.config.ts`. هذا لا يثبت أن إعدادات Cloudflare الحية قابلة للتحكم من هذا المستودع.

## 3. لماذا لا نضع CSP نهائية الآن؟

لا تكفي قائمة المضيفين الظاهرة في الشيفرة لتكوين سياسة آمنة وصحيحة. ما زال يلزم:
1. التقاط جميع طلبات الصفحة الرئيسية ومسارات القرآن والصوت والأذكار والصلاة وتسجيل الدخول في DevTools Network، وتحديد origins الفعلية لكل من `script`, `style`, `font`, `connect`, `media`, `img`, `worker` وطلبات الإطارات.
2. فحص HTML المولد فعليًا لمعرفة هل TanStack Start يحقن inline scripts أو بيانات hydration، وهل يمكن تمرير nonce لكل scripts/styles من SSR بصورة متسقة.
3. معرفة طريقة ضبط response headers في بيئة Lovable/Cloudflare المستخدمة فعليًا. لا توجد في الملفات التي تمت مراجعتها قاعدة نشر مؤكدة لإضافة رؤوس HTTP.
4. تحديد نقطة استقبال تقارير CSP. لا يوجد في الشيفرة المفحوصة endpoint مخصص لتجميع تقارير CSP؛ لذلك لا نضيف `report-uri` أو `report-to` وهميًا.
5. التحقق من مصادر Supabase الفعلية دون كشف أي مفاتيح أو قيم سرية.

## 4. خطة الاختبار الآمنة

### المرحلة A — جمع خط أساس
- استخدم نسخة اختبار/معاينة غير إنتاجية.
- سجّل طلبات Network مع تفعيل Preserve log، في سيناريوهات: الصفحة الرئيسية، قارئ القرآن، تشغيل تلاوة، تسجيل الدخول/الخروج، إعدادات التطبيق، تحديد الموقع/اتجاه القبلة، ومعاينة Lovable داخل iframe.
- دوّن origins فقط، لا Cookies أو Authorization أو مفاتيح.
- راجع Console للأخطاء الحالية قبل إضافة أي سياسة.

### المرحلة B — بناء CSP Report-Only
- أنشئ السياسة انطلاقًا من origins التي رُصدت فعليًا، مع مبدأ أقل صلاحية.
- استخدم nonce أو hashes للـinline scripts/styles عند دعم سلسلة SSR لذلك؛ لا تعتمد `'unsafe-inline'` كحل تلقائي.
- لا تضف `'unsafe-eval'` ما لم يظهر احتياج موثق ومختبر.
- اختبر directives منفصلة: `default-src`, `base-uri`, `object-src`, `script-src`, `style-src`, `font-src`, `img-src`, `connect-src`, `media-src`, `frame-src`, `frame-ancestors`, `form-action`.
- لا تضع `frame-ancestors 'none'` أو `X-Frame-Options: DENY` قبل حسم متطلبات معاينة Lovable.
- لا تفرض سياسة Report-Only في الإنتاج من دون موافقة صريحة وآلية استقبال/مراجعة تقارير مناسبة.

### المرحلة C — معايير القبول
- لا توجد انتهاكات CSP غير مفسرة في السيناريوهات الأساسية.
- تسجيل الدخول واستعادة الجلسة يعملان في النطاق المنشور والمعاينة.
- القرآن والصفحات والبحث تعمل دون أخطاء.
- ملفات MP3 من المصدر الموثق تعمل.
- الخطوط العربية تظهر كما هو متوقع.
- تحديد الموقع/البوصلة يعملان وفق صلاحيات المتصفح.
- لا تتعطل PWA أو manifest أو service worker إن كان مسجلًا.
- رؤوس الصفحة والموارد الأساسية متسقة بعد النشر التجريبي.
- التراجع ممكن بإزالة الرأس التجريبي دون تعديل بيانات المستخدم.

### المرحلة D — فرض السياسة
لا تنتقل من Report-Only إلى Enforcement إلا بعد مراجعة نتائج الاختبار، واعتماد قائمة المصادر، وتجربة المعاينة والمصادقة، وموافقة مالك المشروع. أي تعديل في إعدادات Lovable/Cloudflare أو نشر إنتاجي يحتاج موافقة صريحة منفصلة.

## 5. رؤوس أخرى

- HSTS وnosniff وReferrer-Policy موجودة في استجابة الصفحة الرئيسية المرصودة.
- يوصى بتقييم `Permissions-Policy` بعد توثيق احتياج الموقع الجغرافي/الحساسات/الميكروفون؛ لا تُعطل ميزات دون اختبار.
- يمكن استخدام CSP `frame-ancestors` كآلية حديثة للتحكم بالتضمين بعد تحديد origins المسموح بها. غياب `X-Frame-Options` وحده لا يكفي للحكم على قابلية الاستغلال.

## 6. حدود هذه الخطة

هذه مراجعة ساكنة محدودة مع بيانات Response Headers أرسلها مالك المشروع. لم يتم:
- تعديل كود التشغيل أو إضافة middleware للرؤوس.
- تغيير إعدادات Cloudflare أو Lovable أو Supabase.
- نشر CSP أو تفعيل Report-Only.
- إجراء اختبار تفاعلي حي شامل للمتصفح.
- الاطلاع على قيم ملفات البيئة أو تسجيل أي أسرار.

**الخلاصة:** الخطوة التالية الصحيحة هي جمع origins وسلوك inline من بيئة اختبار، ثم إعداد سياسة Report-Only متوافقة. لا توجد سياسة CSP نهائية معتمدة أو جاهزة للتطبيق في هذه المرحلة.


## 7. جرد موارد إضافي من الشيفرة — 23 نوفمبر 2026

تمت مراجعة الملفات التالية مباشرة من فرع التدقيق: `src/routes/__root.tsx`, `src/lib/recitations.ts`, `src/components/RecitationPlayer.tsx`, `src/components/ArabicAudio.tsx`, `src/integrations/supabase/client.ts`, `src/integrations/supabase/previewAuthStorage.ts`, `src/server.ts`, `src/start.ts`, `vite.config.ts`, `public/manifest.webmanifest`, `src/lib/lovable-error-reporting.ts`, `src/lib/error-capture.ts`, `src/hooks/use-settings.tsx`, و`src/lib/recordings-db.ts`.

### ما ثبت من هذه الملفات

| CSP / browser surface | الدليل الساكن | ما يعنيه للاختبار |
|---|---|---|
| `style-src` | ملف الجذر يحمل stylesheet التطبيق وخط Google Fonts CSS من `fonts.googleapis.com`. | اختبر تحميل stylesheet والخطوط، وافحص inline styles التي قد يولدها إطار الواجهة قبل تحديد السياسة. |
| `font-src` | اتصال مسبق بـ`fonts.gstatic.com` مع تحميل Google Fonts. | تحقق من origins الفعلية لملفات الخطوط في Network؛ لا تفترض أن كل الخطوط تأتي من المضيف نفسه. |
| `media-src` | `audioUrl()` يبني ملفات MP3 من `https://cdn.mp3quran.net/audio/`; ومشغلا التلاوة والصوت يستخدمان عناصر `audio`. | اسمح بمصدر الوسائط بعد التحقق من طلبات التشغيل الفعلية والتحويلات/النطاقات النهائية. |
| `connect-src` | عميل Supabase يستخدم عنوانًا من إعدادات البيئة، ويمرر طلباته عبر `fetch`. | يجب معرفة origin الفعلي من Network في بيئة الاختبار؛ لم تُقرأ قيم البيئة أو تُنسخ. |
| `script-src` | غلاف SSR يستخدم TanStack `HeadContent` و`Scripts`، وإعداد Vite يمر عبر إعداد Lovable/TanStack. | يلزم فحص HTML النهائي وطلبات scripts وسلوك hydration؛ لا يمكن استنتاج nonce أو hashes من ملفات المصدر وحدها. |
| `frame-ancestors` | تخزين جلسة المعاينة يستخدم `postMessage` مع نافذة الأب ويتحقق من origin معروف في الشيفرة. | هذه آلية اتصال للمعاينة وليست قائمة كاملة بمضيفي التضمين؛ اختبر المعاينة داخل المحرر قبل وضع قيود التأطير. |
| التخزين المحلي | الإعدادات تستخدم `localStorage`، والتسجيلات الشخصية تستخدم IndexedDB وفق التعليق والمنطق في `recordings-db.ts`. | هذه واجهات تخزين محلية ولا تستلزم بذاتها origin إضافيًا في `connect-src`. |

### حدود الجرد

- `public/manifest.webmanifest` يعرّف اسم التطبيق ونطاقه وأيقوناته ووضع العرض؛ وجود manifest لا يثبت وحده تسجيل Service Worker.
- لم يتم فحص كل مسارات التطبيق أو كل حزم الطرف الثالث أو طلبات الشبكة الحية؛ الجرد ليس allowlist نهائيًا.
- لم يتم فحص HTML الناتج من SSR أو سجل Network/Console حي، ولا يمكن من الشيفرة وحدها معرفة كل الموارد التي تضيفها منصة الاستضافة أو محرر المعاينة.
- لا ينبغي إدراج `lovable.dev` أو أي نطاق محرر في `connect-src` لمجرد وجود `postMessage`؛ يجب تحديد الـdirective المناسبة اعتمادًا على سلوك المتصفح الفعلي.
- لم تُضف أي رؤوس أو سياسة إلى التطبيق أو إعدادات الاستضافة، ولم يُجر نشر.

**قرار الجرد:** أصبحت لدينا مصادر مرشحة موثقة للخطوط والصوت وSupabase وSSR، لكن لا تزال بيانات Network وHTML النهائي ومكان ضبط الرؤوس شروطًا لازمة قبل كتابة CSP Report-Only قابلة للاختبار.


## 8. فحص قدرات المتصفح التي تؤثر في CSP والسياسات — متابعة 23 نوفمبر 2026

تمت مراجعة `src/components/MemorizationStudio.tsx`, `src/components/Worship.tsx`, `src/lib/recordings-db.ts`, `src/lib/recitations.ts`, `src/routes/qibla.tsx`, `src/routes/prayer-times.tsx`, وملفات SSR ذات الصلة.

### نتائج مؤكدة من الشيفرة

1. **الميكروفون والتسجيل الصوتي**
   - يستخدم استوديو الحفظ `navigator.mediaDevices.getUserMedia({ audio: true })` و`MediaRecorder`.
   - التسجيلات تحفظ محليًا في IndexedDB، وتُنشأ روابط تشغيل محلية عبر `URL.createObjectURL(blob)`.
   - لذلك يجب اختبار إذن الميكروفون في سياق HTTPS/المعاينة، ومراجعة سياسة `Permissions-Policy` إن أضيفت. لا تضف `microphone=()`؛ فهذا سيعطل التسجيل. عند الحاجة إلى تصريح صريح، قيّمه بما يوافق نطاق تشغيل التطبيق واحتياج iframe للمعاينة.
   - يجب اختبار تشغيل التسجيلات المحلية تحت CSP مع `blob:` ضمن `media-src` إذا أظهر المتصفح أن ذلك مطلوب. لا تضف `blob:` إلى `script-src` لمجرد وجود تسجيلات صوتية.

2. **اتجاه القبلة ومستشعر الحركة**
   - `QiblaView` يستمع إلى `deviceorientationabsolute` أو `deviceorientation`، ويطلب `DeviceOrientationEvent.requestPermission()` عندما يوفره المتصفح.
   - لم يظهر في الملف استخدام `navigator.geolocation` أو طلب موقع GPS؛ الصفحة تعتمد على إحداثيات محفوظة يدويًا في إعدادات التطبيق، وفق النص والمنطق المفحوص.
   - اختبر إذن مستشعر الحركة على أجهزة فعلية، ولا تفترض أن `Permissions-Policy` موحد أو أن كل المتصفحات تعرض طلب الإذن بالطريقة نفسها.

3. **مصادر الوسائط**
   - توجد وسائط خارجية من `https://cdn.mp3quran.net`، ووسائط محلية من `blob:`.
   - المرشح للاختبار في `media-src` هو مصدر CDN الفعلي الذي يظهر في Network مع `blob:` للتسجيلات المحلية عند الحاجة. يجب رصد أي redirects قبل اعتماد allowlist.

4. **Service Worker**
   - لم يظهر في شجرة الملفات الحالية ملف Service Worker أو ملف تسجيل واضح له، كما أن `public/manifest.webmanifest` وحده لا يسجل Service Worker.
   - لا نضيف `worker-src` أو نفترض وجود PWA offline caching قبل إثبات ذلك من Network/Application في المتصفح؛ يجب التحقق من `navigator.serviceWorker.controller` وقائمة Service Workers في DevTools.

5. **إطارات المعاينة**
   - تخزين جلسة المعاينة يرسل رسائل إلى نافذة الأب باستخدام target origins مقيدة، ويتحقق من `event.source` و`event.origin` عند استقبال الرد.
   - هذه الاتصالات عبر `postMessage` لا تعني تلقائيًا إضافة نطاق المحرر إلى `connect-src`. توجيه التضمين يعالج منفصلًا في `frame-ancestors`، ويجب اختباره على معاينة Lovable نفسها.

6. **SSR والـinline styles**
   - الجذر يستخدم TanStack `HeadContent` و`Scripts`، ويجب فحص HTML النهائي قبل تحديد `script-src` أو اعتماد nonce/hash.
   - يظهر في واجهة القبلة style attribute ديناميكي لتدوير مؤشر الاتجاه، وتوجد خصائص CSS inline أخرى محتملة في المكونات. لذلك يجب اختبار أثر `style-src-attr` على واجهات التطبيق قبل اختيار سياسة تمنع inline styles؛ لا نضيف `unsafe-inline` تلقائيًا ولا ندعي أن السياسة الصارمة ستعمل دون تعديل/اختبار.
   - يلزم فحص DOM/HTML المولد لكل الصفحات الأساسية وليس صفحة واحدة فقط.

### تحديث مصفوفة الاختبار

أضف إلى مرحلة الاختبار:
- تسجيل مقطع قصير بالميكروفون ثم حفظه وتشغيله وحذفه.
- تشغيل تلاوة خارجية ثم تشغيل تسجيل محلي من IndexedDB.
- اختبار إذن مستشعر الاتجاه وقراءة البوصلة على هاتف فعلي.
- فحص Application > Service Workers، وعدم افتراض وجود عامل خدمة إن لم يظهر.
- تجربة الموقع داخل معاينة Lovable iframe، ثم خارجه.
- فحص Console وNetwork لأي انتهاكات متعلقة بـ`script-src`, `style-src-attr`, `media-src`, `connect-src`, `frame-ancestors` أو `Permissions-Policy`.

**قيد الإثبات:** هذه نتائج مراجعة ساكنة للملفات المذكورة، وليست اختبارًا حيًا للميكروفون أو المستشعر أو التسجيل أو Network. لم تُضف سياسة أو رؤوس أو صلاحيات جديدة، ولم تُغيّر أي إعدادات نشر.
