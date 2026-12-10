import http from './http'

export interface ImagenSubidaDto {
  clave: string
  previewUrl: string
}

/**
 * Sube una imagen adjunta a un ítem.
 * Devuelve la clave del objeto en R2 (para guardar con el ítem)
 * y una presigned URL válida 7 días (para preview inmediato).
 */
export async function apiSubirImagenItem(archivo: File): Promise<ImagenSubidaDto> {
  const form = new FormData()
  form.append('archivo', archivo)
  const { data } = await http.post<ImagenSubidaDto>('/imagenes/items', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}
