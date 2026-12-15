# إشعارات التراخيص والمصادر — التسميع الذكي

تستخدم سكينة محرك التسميع الذكي **Tilawa** ومكتبة **ONNX Runtime Web**. تُحمّل أوزان النموذج ومرجع المحرك عند أول تشغيل من مستضيف Tilawa الرسمي، ثم يخزّنها المتصفح محلياً وفق سياسة التخزين لديه. لا تُرسل سكينة التسجيل الصوتي إلى Tilawa، وقد عُطّلت القياسات الإحصائية (Telemetry) في تهيئة المحرك.

## 1. محرك Tilawa

- الحزمة: `@tilawa/core@2.4.0`
- المصدر: https://github.com/yazinsai/tilawa
- كود SDK: MIT License — Copyright (c) 2026 yazinsai.
- نماذج v3 المستخدمة افتراضياً: `tilawa-v3-full-c16-l256-int8@1` و`tilawa-v3-lite-c16-l256-int8@1`.
- ترخيص أوزان النماذج: Creative Commons Attribution 4.0 International (CC BY 4.0): https://creativecommons.org/licenses/by/4.0/
- بطاقة النموذج وقيوده ومنهجية تقييمه: https://github.com/yazinsai/tilawa/blob/main/docs/model-card.md
- إشعارات المصدر الكاملة: https://github.com/yazinsai/tilawa/blob/main/NOTICE.md

### مصادر بيانات تدريب نماذج v3

بحسب إشعارات Tilawa وبيانات النماذج المنشورة:

- `tarteel-ai/tlog` — Tarteel، بترخيص CC BY 4.0.
- `Salama1429/tarteel-ai-everyayah-Quran`، و`azizbekphd/ikhlas_recitations`، و`obadx/muaalem-annotated-v3`، و`obadx/qdat`، و`sobolev210/quran-recitation-errors` — MIT.
- `fawazahmed0/quran-audio` — CC0-1.0.
- `rabah2026/Quran-Ayah-Corpus` و`zaibihassan/Quranic-Recitation-Data` — Apache-2.0.
- تسجيلات المساهمين الموافقين عبر Tilawa (`help/v1` و`field-dev-v2`)؛ لا تُعاد سكينة توزيع هذه التسجيلات.

## 2. مرجع النص القرآني في المحرك

يشير Tilawa إلى أن مرجعه الصوتي/اللفظي مشتق من النص العثماني برواية حفص من **Tanzil**: https://tanzil.net/
تُحافظ سكينة على نص المصحف المعتمد لديها مصدراً مستقلاً للعرض؛ لا تستبدله بمرجع المحرك ولا تعدّل آية بناءً على نتيجة آلية. شروط Tanzil تطلب إبقاء النص كما هو مع ذكر المصدر والرابط.

## 3. ONNX Runtime Web

- الحزمة: `onnxruntime-web@1.30.0`
- المصدر: https://github.com/microsoft/onnxruntime
- الترخيص: MIT License — Copyright (c) Microsoft Corporation.

## 4. نص ترخيص MIT — Tilawa SDK

Copyright (c) 2026 yazinsai

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## 5. نص ترخيص MIT — ONNX Runtime

Copyright (c) Microsoft Corporation

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
