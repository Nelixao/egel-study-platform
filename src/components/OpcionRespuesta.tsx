/**
 * Botón de opción de respuesta (simulador, flashcards, repasos).
 * Usa la clase .opcion del sistema de diseño. Los estados correcta e
 * incorrecta se distinguen también sin color: ícono ✓/✗ y texto para
 * lectores de pantalla.
 */
export type EstadoOpcion =
  | 'normal'
  | 'seleccionada'
  | 'correcta'
  | 'incorrecta'
  | 'atenuada';

const TEXTO_ESTADO: Partial<Record<EstadoOpcion, string>> = {
  seleccionada: 'seleccionada',
  correcta: 'respuesta correcta',
  incorrecta: 'respuesta incorrecta',
};

export default function OpcionRespuesta({
  letra,
  texto,
  estado,
  disabled,
  onClick,
  className = '',
}: {
  letra: string;
  texto: string;
  estado: EstadoOpcion;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}) {
  const descripcion = TEXTO_ESTADO[estado];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={estado === 'seleccionada' || undefined}
      data-estado={estado === 'normal' ? undefined : estado}
      className={`opcion ${className}`}
    >
      <span className="opcion-letra" aria-hidden="true">
        {letra}
      </span>
      <span className="flex-1 pt-0.5 text-base leading-relaxed md:text-lg">
        <span className="sr-only">Opción {letra}: </span>
        {texto}
        {descripcion && <span className="sr-only"> ({descripcion})</span>}
      </span>
      {(estado === 'correcta' || estado === 'incorrecta') && (
        <span className="opcion-icono" aria-hidden="true">
          {estado === 'correcta' ? '✓' : '✗'}
        </span>
      )}
    </button>
  );
}
