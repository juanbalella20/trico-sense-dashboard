'use client'

export default function ErrorPagina() {
  return (
    <div className="prosa" role="alert">
      <h1>No se pudieron leer los datos</h1>
      <p>El panel no muestra números porque no logró obtenerlos. Esto no significa que no haya actividad.</p>
      <p>Si el problema continúa, avise al equipo técnico.</p>
      <button type="button" onClick={() => window.location.reload()}>Reintentar</button>
    </div>
  )
}
