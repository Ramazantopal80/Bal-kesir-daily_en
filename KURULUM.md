# Balıkesir Daily EN — 5 Dakikada Otomatik Günlük Güncelleme Kurulumu

Hiç kod yazmadan ve bilgisayara program kurmadan, sadece tarayıcı üzerinden kurabilirsiniz:

1. **Ücretsiz Gemini API Anahtarı Alın:** `aistudio.google.com/apikey` adresine girip **Create API key** deyin ve anahtarı kopyalayın.
2. **GitHub'a Yükleyin:** `github.com` üzerinde ücretsiz yeni bir depo (Repository) açın (örneğin `balikesir-daily-en`), **uploading an existing file** diyerek bu paketin içindeki tüm dosya ve klasörleri sürükleyip **Commit changes** deyin.
3. **API Anahtarını Ekleyin:** GitHub deponuzda **Settings → Secrets and variables → Actions → New repository secret** yolunu izleyin. Name kısmına `GEMINI_API_KEY`, Secret kısmına kopyaladığınız anahtarı yapıştırıp kaydedin.
4. **Netlify'ı GitHub'a Bağlayın:** `app.netlify.com` üzerinde **Add new site → Import an existing project → GitHub** diyerek `balikesir-daily-en` deponuzu seçip **Deploy** deyin.
5. **Test Edin:** GitHub deponuzda **Actions** sekmesine girin, soldan **Balikesir Daily EN — Günlük Haber Güncelleme** işini seçip **Run workflow** butonuna basın. 20 saniye içinde haberler güncellenir ve Netlify linkiniz (ve ona bağlı APK'nız) her sabah 07.00'de kendiliğinden yenilenir!
