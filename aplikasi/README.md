# Stakeyard — Simulasi Konsensus Proof-of-Stake

Simulasi interaktif mekanisme konsensus **Proof-of-Stake (PoS)** pada blockchain, dibuat murni dengan HTML, CSS, dan JavaScript (tanpa framework, tanpa build step).

## Fitur

- **Undian berbobot stake** — roda undian (wheel) memilih proposer blok secara acak, dengan peluang sebanding dengan jumlah stake-nya.
- **Visualisasi chain** — setiap blok yang final ditambahkan ke rantai blok yang bisa diklik untuk melihat detail (hash, parent hash, proposer, attester).
- **Attestation** — validator lain memberi suara konfirmasi (≥ 2/3 total stake aktif diperlukan agar blok final).
- **Slashing** — simulasi validator yang melakukan *equivocation* (double-sign) akan kehilangan sebagian stake-nya secara acak.
- **Kelola validator** — tambah atau keluarkan validator, lihat efeknya pada peluang undian secara langsung.
- **Log peristiwa** — catatan setiap kejadian ronde demi ronde.

## Struktur proyek

```
pos-sim/
├── index.html      # struktur halaman
├── style.css        # desain & tema visual
├── script.js        # logika simulasi PoS
└── README.md
```

## Menjalankan secara lokal

Tidak perlu instalasi apa pun, cukup buka `index.html` langsung di browser, atau jalankan server statis sederhana:

```bash
npx serve .
# atau
python3 -m http.server 8080
```

## Mengunggah ke GitHub

```bash
cd pos-sim
git init
git add .
git commit -m "Simulasi konsensus Proof-of-Stake"
git branch -M main
git remote add origin https://github.com/<username-anda>/pos-consensus-sim.git
git push -u origin main
```

Ganti `<username-anda>` dengan username GitHub Anda, dan buat repository kosong terlebih dahulu di github.com (tanpa README, agar tidak konflik).

## Men-deploy ke Vercel

**Opsi A — lewat website Vercel (paling mudah):**
1. Buka [vercel.com](https://vercel.com) dan login (bisa pakai akun GitHub).
2. Klik **Add New → Project**.
3. Pilih repository `pos-consensus-sim` yang baru saja di-push.
4. Karena ini situs statis murni, biarkan *Framework Preset* = **Other**, tidak perlu build command apa pun.
5. Klik **Deploy**. Setelah selesai, Vercel akan memberi URL publik (misalnya `https://pos-consensus-sim.vercel.app`).

**Opsi B — lewat Vercel CLI:**
```bash
npm install -g vercel
cd pos-sim
vercel login
vercel --prod
```
Ikuti prompt-nya (pilih scope, nama project, dsb). Vercel akan otomatis mendeteksi ini sebagai static site.

## Catatan

Ini adalah simulasi edukatif untuk memahami **konsep** konsensus PoS (pemilihan proposer berbobot stake, attestation, threshold finalitas, slashing). Tidak ada kriptografi, jaringan peer-to-peer, atau penyimpanan data nyata yang diimplementasikan.
