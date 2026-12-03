/* ذخیره‌ی امن: در بعضی مرورگرها (حالت خصوصی، مرورگر داخل اپ‌ها، بلاک‌کردن کوکی/داده‌ی سایت) خواندن یا نوشتن
   localStorage خطا می‌دهد و کل برنامه بالا نمی‌آمد. اگر دسترسی ممکن نباشد، فقط برای همین نشست یک ذخیره‌ی درون‌حافظه جایگزین می‌شود
   (تنظیمات بعد از بستن صفحه نمی‌ماند ولی برنامه کار می‌کند). این فایل باید اولین import باشد. */
function memStore() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null),
    setItem: (k, v) => { m.set(String(k), String(v)); },
    removeItem: (k) => { m.delete(String(k)); },
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
  };
}
for (const name of ['localStorage', 'sessionStorage']) {
  let ok = false;
  try { const s = window[name]; const k = '__azta_probe'; s.setItem(k, '1'); s.getItem(k); s.removeItem(k); ok = true; } catch (e) { ok = false; }
  if (!ok) { try { Object.defineProperty(window, name, { value: memStore(), configurable: true }); window.AZTA_STORAGE_VOLATILE = true; } catch (e) { /* بدون جایگزین */ } }
}
