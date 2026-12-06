type Props = {
  url: string;
  titulo?: string;
};

function obtenerEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);

    // YouTube - youtube.com/watch?v=ID
    if (u.hostname.includes('youtube.com') && u.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${u.searchParams.get('v')}`;
    }

    // YouTube - youtu.be/ID
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.slice(1);
      return `https://www.youtube.com/embed/${id}`;
    }

    // YouTube - youtube.com/embed/ID (ya es embed)
    if (u.hostname.includes('youtube.com') && u.pathname.startsWith('/embed/')) {
      return url;
    }

    // Vimeo - vimeo.com/ID
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return `https://player.vimeo.com/video/${id}`;
      }
    }

    // Si ya es un iframe/embed, devolver tal cual
    if (url.includes('embed') || url.includes('player.')) {
      return url;
    }

    return null;
  } catch {
    return null;
  }
}

export default function VideoEmbed({ url, titulo }: Props) {
  const embedUrl = obtenerEmbedUrl(url);

  if (!embedUrl) {
    return (
      <div className="card border-l-4 border-l-warning p-6">
        <p className="text-sm text-ink-muted">
          ⚠️ No se pudo reconocer la URL del video.{' '}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-accent-ink hover:underline"
          >
            Abrir en nueva pestaña →
          </a>
        </p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="px-6 pt-5 pb-3 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-danger-soft">
          <svg
            className="h-4 w-4 text-danger"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
        <p className="eyebrow">
          {titulo || 'Video explicativo'}
        </p>
      </div>

      <div className="relative aspect-video w-full bg-surface-muted">
        <iframe
          src={embedUrl}
          title={titulo || 'Video'}
          className="absolute inset-0 w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    </div>
  );
}