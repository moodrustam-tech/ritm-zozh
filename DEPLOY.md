# «Ritm» saytini GitHub → Render.com → UptimeRobot orqali joylash

Bu yo'riqnoma bosqichma-bosqich. Har bir qadamni tartib bilan bajaring, keyingisiga o'tishdan oldin natijani tekshiring.

> **Hozirgi holat (2026-yil 9-dekabr):** sayt Render'da **Static Site** sifatida ishlaydi:
> **https://ritm-zozh-site.onrender.com**
>
> - Static Site **uxlamaydi** va oyiga beriladigan 750 bepul soatni **sarflamaydi**.
> - Eski Web Service `ritm-zozh` **o'chirildi** (ritm-zozh.onrender.com manzili endi ishlamaydi).
> - UptimeRobot monitori («Ritm sayti») yangi manzilga ulangan — endi u saytni uyg'otish uchun emas, faqat sayt ishlamay qolsa **xabar berish** uchun.
> - Yangi sayt uchun Render'da sozlamalar: **New + → Static Site**, Build Command: `echo "static site, no build"`, Publish Directory: `./`.
>
> Quyidagi 4–6-qadamlar dastlabki (Web Service) variantni tasvirlaydi; ular endi faqat ma'lumot uchun.

---

## 0-qadam. Kerakli hisoblar

| Xizmat | Nima uchun | Manzil |
|---|---|---|
| GitHub | Sayt fayllari saqlanadigan joy | https://github.com |
| Render | Saytni internetda ishga tushiradigan server | https://render.com |
| UptimeRobot | Bepul serverni «uxlatmaslik» va ishdan chiqsa xabar berish | https://uptimerobot.com |

Render'ga **«Sign in with GitHub»** orqali kiring — shunda Render GitHub'dagi fayllaringizni o'zi ko'radi.

---

## 1-qadam. GitHub'ga yuklanadigan fayllar

`C:\Users\user\SAYT` papkasidan faqat quyidagilar kerak:

```
index.html      — saytning o'zi
404.html        — «sahifa topilmadi» sahifasi
favicon.svg     — brauzer yorlig'idagi belgi
robots.txt      — qidiruv tizimlari uchun
server.js       — Render'dagi server
package.json    — Render uchun Node.js sozlamasi
render.yaml     — Render uchun tayyor sozlama (Blueprint)
.gitignore      — keraksiz fayllarni GitHub'ga yubormaslik uchun
css/            — papka (styles.css)
js/             — papka (i18n.js, app.js)
```

**Yuklamang:** `.claude` papkasi va `ritm-zozh-site.zip` — ular faqat kompyuteringiz uchun.
(`netlify.toml` va `DEPLOY.md` ni yuklasangiz ham zarari yo'q.)

---

## 2-qadam. GitHub'da repository yaratish

1. https://github.com/new sahifasini oching.
2. **Repository name:** `ritm-zozh`
3. **Public** yoki **Private** — ikkalasi ham Render bilan ishlaydi.
4. «Add a README», «.gitignore», «license» belgilarini **qo'ymang** (bo'sh repository kerak).
5. **Create repository** tugmasini bosing.

---

## 3-qadam. Fayllarni GitHub'ga yuklash

Ikki usuldan **bittasini** tanlang.

### A usul — brauzer orqali (eng oson)

1. Yangi repository sahifasida **«uploading an existing file»** havolasini bosing.
2. 1-qadamdagi fayl va papkalarni (`css` va `js` papkalari bilan birga) oynaga sudrab tashlang.
   - `.gitignore` Windows'da yashirin bo'lishi mumkin. Ko'rinmasa — muammo emas, shunchaki `.claude` va `.zip` ni tashlamang.
3. Pastda **Commit changes** tugmasini bosing.
4. Tekshiring: repository'da `index.html`, `server.js`, `css`, `js` ko'rinishi kerak.

### B usul — Git buyruqlari orqali

Avval GitHub'da pochtangizni yashiring: **Settings → Emails → «Keep my email addresses private»**. U yerda `...@users.noreply.github.com` ko'rinishidagi manzil chiqadi — uni quyida ishlating, shunda haqiqiy pochtangiz hammaga ochiq bo'lmaydi.

PowerShell'da ketma-ket bajaring (`ISMINGIZ`, `NOREPLY_POCHTA`, `LOGIN` o'rniga o'zingiznikini yozing):

```bash
cd C:\Users\user\SAYT
```
```bash
git init
```
```bash
git config user.name "ISMINGIZ"
```
```bash
git config user.email "NOREPLY_POCHTA"
```
```bash
git add .
```
```bash
git commit -m "Ritm sayti: birinchi versiya"
```
```bash
git branch -M main
```
```bash
git remote add origin https://github.com/LOGIN/ritm-zozh.git
```
```bash
git push -u origin main
```

`git push` paytida GitHub kirishni so'rasa — brauzerda tasdiqlang.

---

## 4-qadam. Render'da saytni ishga tushirish

Ikki usuldan **bittasini** tanlang.

### A usul — Blueprint (avtomatik, tavsiya etiladi)

1. https://dashboard.render.com ga kiring.
2. **New +** → **Blueprint**.
3. GitHub'ni ulang (agar so'rasa) va `ritm-zozh` repository'ni tanlang.
4. Render `render.yaml` faylini o'zi topadi: xizmat nomi `ritm-zozh`, tarif **Free**.
5. **Apply** (yoki **Deploy Blueprint**) tugmasini bosing.

### B usul — qo'lda sozlash

1. **New +** → **Web Service** → `ritm-zozh` repository'ni tanlang.
2. Maydonlarni shunday to'ldiring:

| Maydon | Qiymat |
|---|---|
| Name | `ritm-zozh` |
| Language / Runtime | `Node` |
| Branch | `main` |
| Root Directory | bo'sh qoldiring |
| Build Command | `npm install` |
| Start Command | `node server.js` |
| Instance Type | **Free** |
| Health Check Path (Advanced bo'limida) | `/healthz` |

3. **Create Web Service** tugmasini bosing.

### Natija

- Render 1–3 daqiqa ichida saytni yig'adi. Loglarda `Ritm is running on http://localhost:...` yozuvi va **Live** holati chiqadi.
- Sahifa tepasida manzil chiqadi, masalan: `https://ritm-zozh.onrender.com`
  (Agar bu nom band bo'lsa, Render oxiriga harf-raqam qo'shadi — o'sha manzilni ishlating.)

---

## 5-qadam. Saytni tekshirish

1. `https://ritm-zozh.onrender.com` — sayt ochilishi kerak.
2. `https://ritm-zozh.onrender.com/healthz` — sahifada faqat `ok` yozuvi chiqishi kerak.
3. RU / EN / ÖZ tugmalarini, «Menyu»ni, savatni tekshiring.
4. Manzilni **telefoningizda** oching — endi u har qanday qurilmada ishlaydi.
5. Havolani Telegram'da o'zingizga yuboring — chiroyli oldindan ko'rish (rasm va sarlavha) chiqadi.

---

## 6-qadam. UptimeRobot — sayt uxlab qolmasligi uchun

**Nega kerak:** Render'ning bepul serveri 15 daqiqa davomida hech kim kirmasa «uxlab qoladi». Keyingi tashrifchi 30–60 soniya kutishiga to'g'ri keladi. UptimeRobot har 5 daqiqada saytga murojaat qilib, uni uyg'oq ushlab turadi va sayt ishdan chiqsa sizga xat yuboradi.

1. https://uptimerobot.com da bepul ro'yxatdan o'ting va pochtangizni tasdiqlang.
2. **+ New monitor** (yoki **Add New Monitor**) tugmasini bosing.
3. Sozlamalar:

| Maydon | Qiymat |
|---|---|
| Monitor Type | **HTTP(s)** |
| Friendly Name | `Ritm sayti` |
| URL | `https://ritm-zozh.onrender.com/healthz` (o'zingizning manzilingiz) |
| Monitoring Interval | **5 minutes** |
| Alert Contacts | pochtangiz (sayt ishlamay qolsa xat keladi) |

4. **Create Monitor** tugmasini bosing.
5. Bir necha daqiqadan so'ng monitor yashil **Up** holatiga o'tishi kerak.

> Eslatma: Render bepul tarifda oyiga 750 soat beradi. Bitta xizmat kun-u tun ishlashi uchun (31 × 24 = 744 soat) bu yetarli. Bepul tarifda bir nechta Web Service ochsangiz, soatlar ular orasida bo'linadi.

---

## 7-qadam. Keyinchalik saytni yangilash

1. Kompyuterda fayllarni o'zgartiring.
2. `css/styles.css` yoki `js/` fayllarini o'zgartirsangiz, `index.html` ichidagi `?v=8` raqamini bittaga oshiring (`?v=9`). Shunda tashrifchilar eski nusxani emas, yangisini ko'radi.
3. GitHub'ga yuklang:
   - A usulda — o'zgargan fayllarni yana **Upload files** orqali tashlang.
   - B usulda:
     ```bash
     git add .
     ```
     ```bash
     git commit -m "Saytni yangiladim"
     ```
     ```bash
     git push
     ```
4. Render o'zgarishni o'zi sezadi va 1–3 daqiqada saytni yangilaydi (**Auto-Deploy**).

---

## 8-qadam (ixtiyoriy). O'z domeningizni ulash

Masalan `ritm.uz` sotib olgan bo'lsangiz: Render → xizmatingiz → **Settings → Custom Domains → Add**. Render ko'rsatgan DNS yozuvlarini domen sotib olgan joyingizda kiriting. HTTPS sertifikati avtomatik beriladi.

---

## Muammo bo'lsa

| Belgi | Nima qilish kerak |
|---|---|
| Render'da **Build failed** | `package.json` va `server.js` repository'ning **ildizida** (papka ichida emas) turganini tekshiring |
| Sayt ochiladi, lekin dizaynsiz | `css` va `js` papkalari yuklanganini tekshiring |
| Birinchi ochilish juda sekin | Server uxlagan — UptimeRobot ulanganini tekshiring (6-qadam) |
| UptimeRobot **Down** ko'rsatadi | URL oxirida `/healthz` borligini va Render'da xizmat **Live** ekanini tekshiring |
