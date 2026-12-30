# trico-sense-dashboard

Panel interno de solo lectura con el uso de Trico Sense: cuentas, salones, turnos y funciones.

## Configuración

Las variables van en `.env.local`, que git ignora.

| Variable | Valor |
|---|---|
| `DATA_SOURCE` | `ejemplo` (datos inventados, con un aviso fijo en pantalla) o `postgres` (datos reales). Sin valor, el panel muestra un error |
| `DASHBOARD_ACCESOS` | Entradas que imprime `npm run crear-acceso -- <nombre>`, separadas por comas. Sin valor, el panel rechaza a todos |
| `DATABASE_URL` | Solo con `postgres`. Conexión del usuario `dashboard_lectura`, nunca de `postgres` |

## Correrlo con datos de ejemplo

```bash
npm install
npm run crear-acceso -- ana     # imprime la contraseña y la entrada para DASHBOARD_ACCESOS
npm run dev                     # http://localhost:3000
```

El navegador pide el nombre (`ana`) y la contraseña que imprimió el comando.

## Conectarlo a la base

Primero en el proyecto de **test**. Producción, solo después de revisar el resultado ahí.

1. Ejecutar [`sql/dashboard.sql`](sql/dashboard.sql) en el SQL Editor de Supabase.
2. Agregar las cuentas propias a excluir: `insert into dashboard.cuentas_excluidas values ('correo@ejemplo.com');`
   También acepta un dominio completo: `'@ejemplo.com'`. Las cuentas QA (`@tricoqa-test.com`) ya están excluidas,
   así que en test conviene quitar esa fila para ver datos.
3. Generar una contraseña con `openssl rand -hex 24` (sin símbolos, para que no rompa la URL) y asignarla en el
   SQL Editor. No guardarla en ningún archivo del repositorio: `alter role dashboard_lectura password '...';`
4. En **Connect → Session pooler**, copiar el host y completar `.env.local`:

   ```
   DATA_SOURCE=postgres
   DATABASE_URL=postgresql://dashboard_lectura.<ref-del-proyecto>:<contraseña>@<host-del-pooler>:5432/postgres
   ```

5. Ejecutar `npm run verificar-conexion`. No modifica nada: indica qué falta o cuántas cuentas y salones lee.
6. Reiniciar el panel.

El certificado público de Supabase ya está en `src/infrastructure/supabase-ca.ts`.

## Arquitectura (hexagonal)

| Carpeta | Contenido |
|---|---|
| `src/domain` | Tipos, reglas de estado, explicación de cada dato y puertos (qué necesita el panel) |
| `src/application` | Casos de uso: arman el resumen y la lista de salones |
| `src/infrastructure` | Adaptadores: Postgres, datos de ejemplo y control de acceso |
| `src/container.ts` | Único lugar que elige qué adaptador usa cada puerto |
| `src/app`, `src/components` | Pantallas |

Para pasar un puerto a la API de Trico Sense, se escribe su adaptador en `infrastructure` y se cambia su línea en
`container.ts`. Los otros puertos pueden seguir leyendo de la base.

Los límites de cada estado (7 días) están al principio de `src/domain/reglas.ts`. Los textos se actualizan solos.

## Verificación

```bash
npm test             # reglas, casos de uso y acceso
npm run typecheck
npm run test:sql     # vistas y permisos, en un Postgres local descartable
```

`test:sql` necesita los binarios de Postgres y el repositorio `trico-sense` al lado de este (o `TRICO_SENSE_DIR`).
