const STORAGE_KEY = 'egel-study-platform:sr';
const ZONA_HORARIA = 'America/Mexico_City';
const INTERVALOS_DIAS = [1, 3, 7, 14] as const;

const FORMATEADOR_DIA = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_HORARIA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export type SRCard = {
  preguntaId: number;
  nivel: number;
  proximoRepaso: string; // YYYY-MM-DD
};

function hoyEnMexico(): string {
  return FORMATEADOR_DIA.format(new Date());
}

function sumarDias(dias: number): string {
  const partes = FORMATEADOR_DIA.formatToParts(new Date());
  const anio = Number(partes.find((p) => p.type === 'year')?.value);
  const mes = Number(partes.find((p) => p.type === 'month')?.value);
  const dia = Number(partes.find((p) => p.type === 'day')?.value);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia + dias));
  return [
    fecha.getUTCFullYear(),
    String(fecha.getUTCMonth() + 1).padStart(2, '0'),
    String(fecha.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

function esSRCard(valor: unknown): valor is SRCard {
  if (!valor || typeof valor !== 'object') return false;
  const v = valor as Record<string, unknown>;
  return (
    typeof v.preguntaId === 'number' &&
    Number.isSafeInteger(v.preguntaId) &&
    v.preguntaId > 0 &&
    typeof v.nivel === 'number' &&
    Number.isInteger(v.nivel) &&
    v.nivel >= 0 &&
    typeof v.proximoRepaso === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(v.proximoRepaso)
  );
}

export function obtenerTarjetas(): SRCard[] {
  if (typeof window === 'undefined') return [];
  try {
    const guardado = window.localStorage.getItem(STORAGE_KEY);
    if (!guardado) return [];
    const datos: unknown = JSON.parse(guardado);
    return Array.isArray(datos) ? datos.filter(esSRCard) : [];
  } catch {
    return [];
  }
}

export function registrarRespuestaSR(
  preguntaId: number,
  correcta: boolean
): void {
  if (typeof window === 'undefined') return;
  if (!Number.isSafeInteger(preguntaId) || preguntaId < 1) return;

  try {
    const tarjetas = obtenerTarjetas();
    const existente = tarjetas.find((t) => t.preguntaId === preguntaId);

    if (!existente && correcta) return;

    const nivelNuevo = correcta
      ? Math.min((existente?.nivel ?? 0) + 1, INTERVALOS_DIAS.length - 1)
      : 0;

    const proximoRepaso = sumarDias(INTERVALOS_DIAS[nivelNuevo]);

    const actualizadas = existente
      ? tarjetas.map((t) =>
          t.preguntaId === preguntaId
            ? { preguntaId, nivel: nivelNuevo, proximoRepaso }
            : t
        )
      : [...tarjetas, { preguntaId, nivel: nivelNuevo, proximoRepaso }];

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(actualizadas));
  } catch {
    // localStorage lleno o bloqueado — el progreso SR se omite silenciosamente.
  }
}

export function obtenerIdsPendientesHoy(): number[] {
  const hoy = hoyEnMexico();
  return obtenerTarjetas()
    .filter((t) => t.proximoRepaso <= hoy)
    .map((t) => t.preguntaId);
}

export function obtenerCantidadPendientesHoy(): number {
  return obtenerIdsPendientesHoy().length;
}
