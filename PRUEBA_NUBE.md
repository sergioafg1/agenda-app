# Prueba: asistente de agenda en la nube (sin PC encendido)

Fecha de la prueba: 2026-12-20. Sin datos personales ni de alumnos.

| Comprobación | Resultado |
|---|---|
| Archivos privados (`ASISTENTE.md`, `LEEME.md`, `agenda.json`, `respaldo/`) | NO disponibles: viven en `../Agenda`, carpeta privada del PC |
| `git log --oneline -5` en agenda-app | 1 commit visible (clon superficial): «Contadores solo con icono; marca del mínimo como triángulo verde con «mín.»» |
| `node respaldo/restaurar.mjs respaldo/ultimo.json` | No se pudo probar: el script no existe en este repositorio. Node v22 sí está instalado |
| Repositorio privado `agenda-estado` | SIN acceso: «you don't have access» / git pide credenciales |
| Google Calendar | Conectado (lectura verificada) |
| Google Drive | Conectado (lectura verificada) |
| Google Sheets / Docs / Slides | Herramientas disponibles; no verificadas (sin ID de hoja que probar) |
| Subida a la rama de prueba | Rechazada (403) al principio; tras instalar la app de Claude en GitHub, subida correcta |

Conclusión: en la nube solo veo el código público. Para sustituir al asistente faltan los datos y reglas privados.
