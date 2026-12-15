// Pengiriman email transaksional lewat Gmail (SMTP + App Password), pola sama dengan sistem CMSP (K-25).
import nodemailer from 'nodemailer'
import { useRuntimeConfig } from 'nuxt/server'

const NAMA_PENGIRIM = 'MyFinance'

interface Surel {
  ke: string
  subjek: string
  html: string
  teks: string
}

export async function kirimEmail(s: Surel): Promise<boolean> {
  const cfg = useRuntimeConfig()
  const user = String(cfg.gmailUser || '').trim()
  // App Password Google ditampilkan berkelompok dengan spasi ("abcd efgh ..."): spasi dibuang.
  const pass = String(cfg.gmailAppPassword || '').replace(/\s/g, '')
  if (!user || !pass) {
    if (import.meta.dev) {
      // Hanya di development tanpa kredensial: tampilkan isi email di terminal agar alur bisa diuji.
      console.info(`[email:dev] Ke: ${s.ke}\nSubjek: ${s.subjek}\n${s.teks}`)
      return true
    }
    console.error('[email] NUXT_GMAIL_USER / NUXT_GMAIL_APP_PASSWORD belum diisi')
    return false
  }
  try {
    const transport = nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    })
    await transport.sendMail({
      from: { name: NAMA_PENGIRIM, address: user },
      to: s.ke,
      subject: s.subjek,
      html: s.html,
      text: s.teks,
    })
    return true
  } catch (err) {
    // Jangan log objek error mentah (bisa memuat detail autentikasi); cukup pesannya.
    console.error('[email] Gagal mengirim:', err instanceof Error ? err.message : err)
    return false
  }
}

export function emailResetPassword(tautan: string): Omit<Surel, 'ke'> {
  const teks =
    `Ada permintaan untuk mengatur ulang password MyFinance.\n\n` +
    `Buka tautan berikut dalam 30 menit:\n${tautan}\n\n` +
    `Jika bukan kamu yang meminta, abaikan email ini. Password tidak berubah.`
  const html = `<!doctype html><html><body style="margin:0;background:#0E0E12;font-family:Arial,sans-serif;color:#F4F4F6">
<div style="max-width:480px;margin:0 auto;padding:32px 24px">
<h1 style="font-size:20px;margin:0 0 16px">Atur ulang password MyFinance</h1>
<p style="color:#c9c9d1;line-height:1.6">Ada permintaan untuk mengatur ulang password. Tautan berlaku <b>30 menit</b> dan hanya bisa dipakai sekali.</p>
<p style="margin:28px 0"><a href="${tautan}" style="background:#5B4BE8;color:#fff;text-decoration:none;padding:14px 22px;border-radius:14px;display:inline-block;font-weight:bold">Atur password baru</a></p>
<p style="color:#8B8B96;font-size:13px;line-height:1.6">Jika bukan kamu yang meminta, abaikan email ini. Password tidak berubah.</p>
</div></body></html>`
  return { subjek: 'Atur ulang password MyFinance', html, teks }
}
