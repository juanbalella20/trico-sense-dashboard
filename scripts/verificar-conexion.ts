// Usage: npm run verificar-conexion
// Checks, without changing anything, that the panel can read the database set in
// .env.local. It uses the panel's own adapters and never prints the password.
import { actividadPostgres, crearPool, cuentasPostgres, salonesPostgres } from '../src/infrastructure/postgres.ts'

const PISTAS: Record<string, string> = {
  '28P01': 'Usuario o contraseña incorrectos. Revise la contraseña de dashboard_lectura.',
  '3F000': 'No existe el esquema "dashboard" en esta base. Ejecute sql/dashboard.sql en el SQL Editor.',
  '42P01': 'Faltan las vistas del panel. Ejecute sql/dashboard.sql en el SQL Editor.',
  '42703': 'Las vistas son de una versión anterior. Vuelva a ejecutar sql/dashboard.sql.',
  '42501': 'El usuario no tiene permiso sobre las vistas. Conéctese como dashboard_lectura y vuelva a ejecutar sql/dashboard.sql.',
  ENOTFOUND: 'No se encontró el servidor. Revise el host de DATABASE_URL.',
  ENETUNREACH: 'La red no llega al servidor. Use la cadena "Session pooler" de Supabase, que funciona con IPv4.',
  ECONNREFUSED: 'El servidor rechazó la conexión. Revise el host y el puerto.',
  SELF_SIGNED_CERT_IN_CHAIN: 'El certificado del servidor no coincide con src/infrastructure/supabase-ca.ts. Descárguelo de nuevo desde Supabase.',
  UNABLE_TO_GET_ISSUER_CERT_LOCALLY: 'El certificado del servidor no coincide con src/infrastructure/supabase-ca.ts. Descárguelo de nuevo desde Supabase.',
}

function salir(mensaje: string): never {
  console.error(`✗ ${mensaje}`)
  process.exit(1)
}

if (process.env.DATA_SOURCE !== 'postgres') console.warn('! DATA_SOURCE no es "postgres": el panel todavía no usa esta base.')
const url = process.env.DATABASE_URL || salir('Falta DATABASE_URL en .env.local.')
if (!URL.canParse(url)) salir('DATABASE_URL no es una dirección válida. Si la contraseña tiene símbolos, use una de letras y números.')

const pool = crearPool(url)
try {
  // The pooler wants "dashboard_lectura.<project>" in the URL; the database reports the bare role.
  const { rows: [{ rol, publicas }] } = await pool.query(`
    select current_user as rol,
           (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname in ('public', 'auth') and c.relkind in ('r', 'v')
              and has_schema_privilege(n.oid, 'usage') and has_table_privilege(c.oid, 'select')) as publicas`)
  console.log(`✓ Conectado como ${rol}`)
  if (rol !== 'dashboard_lectura') salir('El panel debe conectarse como dashboard_lectura, no con otro usuario.')
  if (publicas) salir(`dashboard_lectura puede leer ${publicas} tablas de Trico Sense. Solo debería leer las vistas del panel.`)
  console.log('✓ Solo puede leer las vistas del panel')

  const [cuentas, salones, actividad] = await Promise.all([
    cuentasPostgres(pool).listar(), salonesPostgres(pool).listar(), actividadPostgres(pool).listarDesde('2000-01-01'),
  ])
  console.log(`✓ Lee ${cuentas.length} cuentas, ${salones.length} salones y ${actividad.length} filas de actividad`)
  if (!cuentas.length) console.warn('! No hay cuentas visibles. En test puede ser por la exclusión de @tricoqa-test.com.')
} catch (e) {
  const { code = '', message } = e as Error & { code?: string }
  salir(PISTAS[code] ?? `No se pudo leer la base: ${message}${code ? ` (${code})` : ''}`)
} finally {
  await pool.end()
}
