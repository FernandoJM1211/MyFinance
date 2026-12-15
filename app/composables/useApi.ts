// Pembungkus $fetch: menangani 401 (ke /login) dan 423 (ke /pin / /atur-pin),
// serta membaca header `x-terbuka-sampai` untuk penghitung kunci otomatis.
import type { NitroFetchOptions } from 'nitropack/types'

type Opsi = NitroFetchOptions<string> & { tanpaRedirect?: boolean }

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}

export function pesanError(err: unknown): string {
  if (err instanceof ApiError) return err.message
  const e = err as { data?: { message?: string }; statusCode?: number; status?: number; message?: string }
  if (e?.data?.message) return e.data.message
  if ((e?.statusCode ?? e?.status) === undefined) return 'Tidak dapat terhubung. Periksa koneksi internet.'
  return 'Terjadi kesalahan. Coba lagi.'
}

export function useApi() {
  const auth = useAuth()

  return async function api<T>(url: string, opsi: Opsi = {}): Promise<T> {
    const { tanpaRedirect, ...rest } = opsi
    try {
      return (await $fetch<T>(url, {
        ...rest,
        onResponse({ response }) {
          const h = response.headers.get('x-terbuka-sampai')
          if (h) auth.perbaruiTerbukaSampai(Number(h))
        },
      } as NitroFetchOptions<string>)) as T
    } catch (err: unknown) {
      const e = err as { statusCode?: number; status?: number; data?: { message?: string; data?: { kode?: string } } }
      const status = e.statusCode ?? e.status ?? 0
      const kode = e.data?.data?.kode
      if (!tanpaRedirect && (status === 401 || status === 423)) {
        const st = status === 401 ? 'anonim' : kode === 'atur-pin' ? 'atur-pin' : 'terkunci'
        auth.setStatus(st)
        await navigateTo(tujuanUntuk(st))
      }
      throw new ApiError(pesanError(err), status)
    }
  }
}
