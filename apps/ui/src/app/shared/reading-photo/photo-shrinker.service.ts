import { Injectable } from '@angular/core';

/** Large enough for the API to zoom in on the display of a scale on the floor. */
const MAX_SIDE = 2400;
const JPEG_QUALITY = 0.85;

/** The browser can't open the file as an image. */
export class UnreadablePhotoError extends Error {}

/** Redraws a photo as a smaller JPEG. This also leaves out its metadata, such as where it was taken. */
@Injectable({ providedIn: 'root' })
export class PhotoShrinker {
  async shrink(file: File): Promise<Blob> {
    const image = await createImageBitmap(file).catch(() => {
      throw new UnreadablePhotoError();
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();

    return new Promise((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new UnreadablePhotoError()), 'image/jpeg', JPEG_QUALITY));
  }
}
