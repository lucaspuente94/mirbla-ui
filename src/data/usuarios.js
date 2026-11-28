export const USUARIOS = [
  { id: 'u-jrodriguez', email: 'jrodriguez@mirbla.com.ar', nombre: 'Juan Rodríguez', rol: 'Ingeniero' },
  { id: 'u-lgomez', email: 'lgomez@mirbla.com.ar', nombre: 'Laura Gómez', rol: 'Ingeniera' },
  { id: 'u-dmartinez', email: 'dmartinez@mirbla.com.ar', nombre: 'Diego Martínez', rol: 'Comercial' },
]

export function iniciales(nombre) {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

// Un email desconocido entra igual (es una demo): el nombre sale de la parte local.
export function usuarioPorEmail(email) {
  const e = email.trim().toLowerCase()
  const conocido = USUARIOS.find((u) => u.email === e)
  if (conocido) return conocido
  const local = e.split('@')[0] || 'usuario'
  const nombre = local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join(' ')
  return { id: `u-${local}`, email: e, nombre, rol: 'Ingeniero' }
}
