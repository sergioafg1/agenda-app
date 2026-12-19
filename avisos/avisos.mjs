// Envía a ntfy los avisos de la agenda. Se ejecuta desde GitHub Actions cada 10 minutos.
// Lee agenda.json del repositorio privado. Por ser un repositorio público, este script
// NUNCA escribe en el registro el contenido de la agenda: solo cuántos avisos envía.
//
// Variables de entorno: AGENDA_REPO, AGENDA_TOKEN, NTFY_TOPIC, [AGENDA_URL], [SIMULAR_HORA=AAAA-MM-DDTHH:MM], [SOLO_PROBAR=1]
const { AGENDA_REPO, AGENDA_TOKEN, NTFY_TOPIC, AGENDA_URL, SIMULAR_HORA, SOLO_PROBAR } = process.env;
if (!AGENDA_REPO || !AGENDA_TOKEN || !NTFY_TOPIC) {
  console.error('Faltan AGENDA_REPO, AGENDA_TOKEN o NTFY_TOPIC');
  process.exit(1);
}

const ZONA = 'Europe/Kaliningrad';
const DIAS_K = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
const AVISAR = new Set(['clase', 'filo', 'prep', 'gym']);
const aMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };

function ahoraEnZona() {
  if (SIMULAR_HORA) {
    const [f, h] = SIMULAR_HORA.split('T');
    const [a, m, d] = f.split('-').map(Number);
    return { iso: f, dia: DIAS_K[new Date(Date.UTC(a, m - 1, d)).getUTCDay()], min: aMin(h) };
  }
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short',
  }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const mapa = { Sun: 'dom', Mon: 'lun', Tue: 'mar', Wed: 'mie', Thu: 'jue', Fri: 'vie', Sat: 'sab' };
  return { iso: `${p.year}-${p.month}-${p.day}`, dia: mapa[p.weekday], min: Number(p.hour) * 60 + Number(p.minute) };
}
function sumarDia(iso, n) {
  const [a, m, d] = iso.split('-').map(Number);
  const x = new Date(Date.UTC(a, m - 1, d + n));
  return { iso: x.toISOString().slice(0, 10), dia: DIAS_K[x.getUTCDay()] };
}
function bloques(agenda, iso, dia) {
  let l = (agenda.plantilla[dia] || []).map((b) => ({ ...b }));
  // Cambios escritos a mano (excepciones) y copiados desde la app (excepciones_app).
  for (const e of [agenda.excepciones?.[iso], agenda.excepciones_app?.[iso]]) {
    if (!e) continue;
    if (e.quitar?.length) l = l.filter((b) => !e.quitar.includes(b.id));
    if (e.anadir?.length) l.push(...e.anadir);
    if (e.mover) l = l.map((b) => (e.mover[b.id] ? { ...b, ...e.mover[b.id] } : b));
    if (e.cancelar?.length) l = l.filter((b) => !e.cancelar.includes(b.id));
    if (e.trasladar) l = l.filter((b) => !e.trasladar[b.id]);
  }
  return l.sort((a, b) => aMin(a.inicio) - aMin(b.inicio));
}

async function enviar(titulo, mensaje, prioridad = 3) {
  if (SOLO_PROBAR) { console.log('Aviso simulado (no enviado)'); return; }
  const r = await fetch('https://ntfy.sh/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic: NTFY_TOPIC, title: titulo, message: mensaje, priority: prioridad, click: AGENDA_URL || undefined, tags: ['calendar'] }),
  });
  if (!r.ok) throw new Error(`ntfy respondió ${r.status}`);
}

const resp = await fetch(`https://api.github.com/repos/${AGENDA_REPO}/contents/agenda.json`, {
  headers: { Authorization: `Bearer ${AGENDA_TOKEN}`, Accept: 'application/vnd.github.raw+json' },
});
if (!resp.ok) { console.error(`No se pudo leer la agenda (HTTP ${resp.status})`); process.exit(1); }
const agenda = await resp.json();

const ahora = ahoraEnZona();
let enviados = 0;

// 1) Bloques que empiezan dentro de 5 a 15 minutos.
for (const b of bloques(agenda, ahora.iso, ahora.dia)) {
  if (!AVISAR.has(b.tipo)) continue;
  const falta = aMin(b.inicio) - ahora.min;
  if (falta >= 5 && falta < 15) {
    await enviar(`En ${falta} min: ${b.titulo}`, `${b.inicio}-${b.fin}${b.nota ? ' · ' + b.nota : ''}`, b.tipo === 'clase' ? 4 : 3);
    enviados++;
  }
}

// 2) Resumen de mañana, a las 21:30 (hora de Kaliningrado).
if (ahora.min >= 21 * 60 + 30 && ahora.min < 21 * 60 + 40) {
  const m = sumarDia(ahora.iso, 1);
  const lista = bloques(agenda, m.iso, m.dia);
  const clases = lista.filter((b) => b.tipo === 'clase');
  const filo = lista.filter((b) => b.tipo === 'filo');
  const partes = [];
  partes.push(clases.length ? `${clases.length} clase(s) desde las ${clases[0].inicio}` : 'Sin clases');
  if (filo.length) partes.push(`filosofía ${filo.map((b) => b.inicio + '-' + b.fin).join(', ')}`);
  await enviar('Mañana', partes.join(' · ') + '. Revisa y ajusta tu plan.', 3);
  enviados++;
}

console.log(`Avisos enviados: ${enviados}`);
