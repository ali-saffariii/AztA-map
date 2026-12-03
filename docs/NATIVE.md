# اپ بومی (Android / iOS) با Capacitor

پیکربندی آماده است (`capacitor.config.json`)؛ ساخت و انتشار روی دستگاه و حساب شما انجام می‌شود (Android Studio / Xcode، حساب Google Play و Apple).

```
npm i -D @capacitor/cli && npm i @capacitor/core @capacitor/android @capacitor/ios @capacitor/geolocation
npm run build && npx cap add android && npx cap add ios && npx cap sync
```
- مجوزها: موقعیت مکانی، دوربین (AR)، حسگر جهت. متن توضیح مجوز در Info.plist / AndroidManifest را شما بنویسید.
- فایل‌های `.apk/.ipa` و امضا از اینجا ساخته نشد؛ آزمون AR، GPS، باتری و گوشی ضعیف فقط روی دستگاه ممکن است.
- `appId` نمونه است؛ قبل از انتشار تغییرش دهید.
