# PintarUang Backend API

Backend berjalan sebagai Next.js Route Handlers.

## Health Check

`GET /api/health`

## Generate Recommendation

`POST /api/recommendations`

```json
{
  "amount": 1500000,
  "status": "mahasiswa",
  "priority": "traveling",
  "notes": "skripsi dan bulan depan mau beli sepatu"
}
```

Response sukses:

```json
{
  "ok": true,
  "source": "fallback",
  "input": {},
  "result": {
    "total": 1500000,
    "reasoning": "string",
    "categories": []
  }
}
```

Jika `OPENROUTER_API_KEY` tersedia, endpoint mencoba OpenRouter server-side. Jika gagal atau env kosong, endpoint otomatis memakai fallback deterministic lokal. Untuk memaksa fallback saat testing, kirim header:

`x-pintaruang-ai-mode: fallback`
