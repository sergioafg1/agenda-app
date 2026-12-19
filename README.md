# Mi agenda (app)

App web instalable (PWA) que muestra la agenda diaria. **Este repositorio es público y no contiene datos personales**: la agenda vive en un repositorio privado aparte y la app la lee con una clave de solo lectura que se guarda en cada dispositivo.

- `index.html`, `manifest.webmanifest`, `sw.js`: la app.
- Sincronización: la app consulta los datos cada 30 s mientras está a la vista. Las marcas, los contadores y los cambios puntuales se guardan en un tercer repositorio privado (`agenda-estado`, archivo `estado.json`) con una clave de lectura y escritura limitada a él. Las operaciones se guardan en una cola local y se aplican sobre la última versión remota, así que dos dispositivos no se pisan y funciona sin conexión.
- `avisos/avisos.mjs` y `.github/workflows/avisos.yml`: avisos por ntfy desde GitHub Actions. El script no escribe nunca el contenido de la agenda en el registro, porque los registros de un repositorio público son públicos.
- `herramientas/crear-iconos.mjs`: regenera los iconos.

## Secretos del repositorio
`AGENDA_REPO` (propietario/nombre del repositorio privado), `AGENDA_TOKEN` (clave de solo lectura) y `NTFY_TOPIC` (canal de ntfy, largo y aleatorio). Variable opcional: `AGENDA_URL` (la dirección de la app, para que el aviso la abra).
