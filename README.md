# سَكِينَة – SAKINA Quran Worship Companion

مشروع سكينة رفيق قرآني وعبادي عربي، بواجهة RTL وهوية زمردية وذهبية وعاجية. مستودع GitHub هو مصدر الشيفرة المعتمد ومسار التطوير الحالي.

## حالة المشروع

- تطبيق ويب متجاوب يستهدف الكمبيوتر وAndroid عبر المتصفح، مع دعم PWA حيث تسمح المنصة.
- لا يوجد ادعاء بوجود تطبيق Android أصلي APK/AAB ما لم يُنشأ ويُختبر إصدار مستقل.
- لا يُعد أي مسار أو ميزة مكتملة قبل اجتياز الاختبارات والتحقق من عملها.
- لا تُنشر التغييرات إلى الإنتاج ولا تُدمج في main دون مراجعة وموافقة صريحة.
- لا تُستخدم منصة Lovable في التطوير الحالي؛ أي إشارات قديمة إليها تُعد تاريخية فقط.

## ضوابط المحتوى

- نص القرآن لا يُولّد بالذكاء الاصطناعي ولا يُعاد بناؤه؛ يجب أن يأتي من مصدر موثوق مع الحفاظ على الرسم والتشكيل والترتيب.
- لا تُعاد استضافة الكتب أو التسجيلات قبل التحقق من حقوق كل مادة.
- لا تُعرض بيانات أو نسب دينية غير موثقة، ولا تُقدّم الواجهات الوهمية على أنها وظائف عاملة.



Start with Phase 1 and establish a production-oriented architecture

that can support both a responsive web application and a future

standalone Android application.



IMPORTANT REQUIREMENTS:



1. Build an Arabic-first application with correct RTL layout,

   responsive design, and the visual identity described in my

   original specification: emerald green, gold, and ivory.



2. Create a complete navigation structure for:

   Home, Quran, Memorization & Recording, Qiyam Al-Layl,

   Adhkar, Prayer Times, Qibla, Khatma Planner, Audio Library,

   Calendar, Favorites, and Settings.



3. Implement real functionality wherever possible.

   Do not create fake buttons, simulated success messages,

   or features that only look functional.



4. Establish a reliable data architecture and persistent storage.

   Explain which data is stored locally and which data requires a

   backend or external service.



5. For Quran content, use a verified source.

   Never generate or reconstruct Quranic verses with AI.

   Preserve Arabic text, diacritics, verse order, and verse numbers.

   If the verified dataset is not available, clearly identify

   the missing dependency instead of inventing content.



6. Design the memorization and audio recording workflow carefully.

   Test browser microphone permissions, recording, playback,

   persistence, and deletion wherever supported.

   Never upload personal recordings without explicit consent.



7. Make the PWA installable where supported, with an appropriate

   manifest, icons, theme colors, and service worker.

   Implement offline caching only for resources that can safely

   and legally be cached.



8. Keep the architecture maintainable and document the technical

   path for packaging the application as a standalone Android app

   in the future. Do not claim that an APK or AAB has been created.



9. Separate completed features from placeholders and features

   requiring external APIs, verified datasets, additional code,

   or native Android integration.



10. Do not attempt to implement the entire application in one step.

    First build and verify Phase 1:

    - Project foundation

    - Arabic RTL design system

    - Navigation

    - Responsive application shell

    - Persistent settings

    - PWA configuration

    - Initial tests



Before proceeding to the next phase, provide a concise report of

what is actually implemented, what has been tested, and what

remains.



Start Phase 1 now.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
