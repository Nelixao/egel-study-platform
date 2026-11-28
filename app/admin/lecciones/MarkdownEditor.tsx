'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import { Markdown } from '@tiptap/markdown';
import Placeholder from '@tiptap/extension-placeholder';
import Image from '@tiptap/extension-image';

type MarkdownEditorProps = {
  name: string;
  initialValue?: string;
  placeholder?: string;
};

export default function MarkdownEditor({
  name,
  initialValue = '',
  placeholder = 'Escribe el contenido de la lección…',
}: MarkdownEditorProps) {
  const [markdown, setMarkdown] = useState(initialValue);
  const [mostrarError, setMostrarError] = useState(false);
  const [subiendoImagen, setSubiendoImagen] = useState(false);
  const [errorSubida, setErrorSubida] = useState<string | null>(null);
  const contenidoRef = useRef<HTMLInputElement>(null);
  const imagenInputRef = useRef<HTMLInputElement>(null);
  const editor = useEditor({
    extensions: [
      StarterKit,
      TableKit,
      Image.configure({
        HTMLAttributes: {
          class: 'my-4 max-w-full h-auto rounded-xl shadow-md',
        },
      }),
      Placeholder.configure({ placeholder }),
      Markdown,
    ],
    content: initialValue,
    contentType: 'markdown',
    immediatelyRender: false,
    editorProps: {
      attributes: {
        'aria-label': 'Contenido de la lección',
        'aria-required': 'true',
        class: 'tiptap',
        id: name,
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      const contenido = currentEditor.getMarkdown();
      setMarkdown(contenido);
      if (contenidoRef.current) contenidoRef.current.value = contenido;
      if (contenido.trim()) setMostrarError(false);
    },
  });

  const botonClase =
    'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-600/70 bg-slate-800/70 px-3 text-sm font-semibold text-slate-200 transition-colors hover:border-blue-400/50 hover:bg-blue-400/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 disabled:cursor-not-allowed disabled:opacity-40';

  async function subirImagen(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setErrorSubida(null);
    setSubiendoImagen(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload-image', {
        method: 'POST',
        body: formData,
      });
      let resultado: unknown;
      try {
        resultado = await response.json();
      } catch {
        throw new Error('El servidor devolvió una respuesta inválida.');
      }

      if (!resultado || typeof resultado !== 'object') {
        throw new Error('El servidor devolvió una respuesta inválida.');
      }

      if (
        'url' in resultado &&
        typeof resultado.url === 'string' &&
        response.ok
      ) {
        editor?.chain().focus().setImage({ src: resultado.url }).run();
        return;
      }

      const mensaje =
        'error' in resultado && typeof resultado.error === 'string'
          ? resultado.error
          : 'No se pudo subir la imagen. Inténtalo de nuevo.';
      throw new Error(mensaje);
    } catch (error) {
      setErrorSubida(
        error instanceof Error
          ? error.message
          : 'No se pudo subir la imagen. Inténtalo de nuevo.'
      );
    } finally {
      setSubiendoImagen(false);
      input.value = '';
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-600/70 bg-slate-900/60 focus-within:border-blue-400/60 focus-within:ring-2 focus-within:ring-blue-400/20">
      <div
        aria-label="Herramientas de formato"
        className="flex flex-wrap gap-2 border-b border-white/10 bg-slate-800/70 p-3"
        role="toolbar"
      >
        <button
          type="button"
          className={botonClase}
          onClick={() => editor?.chain().focus().toggleBold().run()}
          aria-label="Negrita"
          title="Negrita"
          disabled={!editor}
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          className={botonClase}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          aria-label="Cursiva"
          title="Cursiva"
          disabled={!editor}
        >
          <em>I</em>
        </button>
        <button
          type="button"
          className={botonClase}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 2 }).run()
          }
          aria-label="Título"
          title="Título"
          disabled={!editor}
        >
          H2
        </button>
        <button
          type="button"
          className={botonClase}
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 3 }).run()
          }
          aria-label="Subtítulo"
          title="Subtítulo"
          disabled={!editor}
        >
          H3
        </button>
        <button
          type="button"
          className={botonClase}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          aria-label="Lista con viñetas"
          title="Lista con viñetas"
          disabled={!editor}
        >
          • Lista
        </button>
        <button
          type="button"
          className={botonClase}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          aria-label="Lista numerada"
          title="Lista numerada"
          disabled={!editor}
        >
          1. Lista
        </button>
        <button
          type="button"
          className={botonClase}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          aria-label="Cita"
          title="Cita"
          disabled={!editor}
        >
          Cita
        </button>
        <button
          type="button"
          className={botonClase}
          onClick={() =>
            editor?.chain().focus().insertTable({
              rows: 3,
              cols: 3,
              withHeaderRow: true,
            }).run()
          }
          aria-label="Insertar tabla"
          title="Insertar tabla"
          disabled={!editor}
        >
          Tabla
        </button>
        <button
          type="button"
          className={botonClase}
          onClick={() => editor?.chain().focus().addRowAfter().run()}
          aria-label="Agregar fila a la tabla"
          title="Agregar fila"
          disabled={!editor}
        >
          + Fila
        </button>
        <button
          type="button"
          className={botonClase}
          onClick={() => editor?.chain().focus().addColumnAfter().run()}
          aria-label="Agregar columna a la tabla"
          title="Agregar columna"
          disabled={!editor}
        >
          + Columna
        </button>
        <button
          type="button"
          className={botonClase}
          onClick={() => imagenInputRef.current?.click()}
          aria-label={subiendoImagen ? 'Subiendo imagen' : 'Insertar imagen'}
          title={subiendoImagen ? 'Subiendo imagen…' : 'Insertar imagen'}
          disabled={!editor || subiendoImagen}
        >
          {subiendoImagen ? (
            <span className="text-xs">Subiendo…</span>
          ) : (
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              <rect
                x="3"
                y="3"
                width="18"
                height="18"
                rx="3"
                strokeWidth="1.8"
              />
              <circle cx="8.5" cy="8.5" r="1.5" strokeWidth="1.8" />
              <path
                d="m21 15-5-5L5 21"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
        <input
          ref={imagenInputRef}
          type="file"
          accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
          onChange={(event) => void subirImagen(event)}
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
        />
        <button
          type="button"
          className={botonClase}
          onClick={() => editor?.chain().focus().undo().run()}
          aria-label="Deshacer"
          title="Deshacer"
          disabled={!editor}
        >
          ↶
        </button>
        <button
          type="button"
          className={botonClase}
          onClick={() => editor?.chain().focus().redo().run()}
          aria-label="Rehacer"
          title="Rehacer"
          disabled={!editor}
        >
          ↷
        </button>
      </div>

      <EditorContent
        editor={editor}
        className="markdown-editor-content max-h-[60vh] min-h-72 overflow-y-auto"
      />
      {errorSubida && (
        <p className="px-4 pb-3 text-sm text-rose-300" role="alert">
          {errorSubida}
        </p>
      )}
      <input
        type="text"
        required
        value={markdown.trim() ? 'contenido' : ''}
        onChange={() => undefined}
        onInvalid={(event) => {
          event.preventDefault();
          setMostrarError(true);
          editor?.commands.focus();
        }}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
      />
      <input
        ref={contenidoRef}
        type="hidden"
        name={name}
        defaultValue={initialValue}
      />
      {mostrarError && (
        <p className="px-4 pb-3 text-sm text-rose-300" role="alert">
          Escribe el contenido de la lección antes de guardar.
        </p>
      )}
    </div>
  );
}
