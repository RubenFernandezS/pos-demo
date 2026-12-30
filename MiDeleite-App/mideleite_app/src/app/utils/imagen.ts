/** Reduce una imagen para que quepa en un cuadro de ese lado y la convierte a PNG. */
export async function reducirImagen(archivo: File, lado: number): Promise<Blob> {
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();

    const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.max(1, Math.round(imagen.width * escala));
    lienzo.height = Math.max(1, Math.round(imagen.height * escala));
    const dibujo = lienzo.getContext('2d')!;
    dibujo.imageSmoothingQuality = 'high';
    dibujo.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);

    return await new Promise<Blob>((listo, fallo) =>
      lienzo.toBlob((png) => (png ? listo(png) : fallo(new Error('Imagen no válida'))), 'image/png')
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
