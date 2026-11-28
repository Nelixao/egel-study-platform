import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';
import { requireAdmin } from '@/lib/auth-guard';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface CloudinaryImageUploadResult {
  secure_url: string;
}

const maxImageSize = 10 * 1024 * 1024;
const allowedImageTypes = new Set([
  'image/avif',
  'image/gif',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();

    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Selecciona una imagen' },
        { status: 400 }
      );
    }

    if (!allowedImageTypes.has(file.type)) {
      return NextResponse.json(
        { error: 'El formato debe ser PNG, JPEG, WebP, GIF o AVIF' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > maxImageSize) {
      return NextResponse.json(
        { error: 'La imagen debe pesar 10 MB o menos' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const resultado = await new Promise<CloudinaryImageUploadResult>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'egel-study-platform/lecciones',
            resource_type: 'image',
          },
          (error, uploadResult) => {
            if (error) {
              reject(error);
            } else if (uploadResult?.secure_url) {
              resolve({ secure_url: uploadResult.secure_url });
            } else {
              reject(new Error('Cloudinary no devolvió la URL de la imagen'));
            }
          }
        );

        stream.end(buffer);
      }
    );

    return NextResponse.json({ url: resultado.secure_url });
  } catch (error) {
    if (error instanceof Error && error.message === 'No autorizado') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    console.error('Error subiendo imagen de lección:', error);
    return NextResponse.json(
      { error: 'No se pudo subir la imagen. Inténtalo de nuevo.' },
      { status: 500 }
    );
  }
}
