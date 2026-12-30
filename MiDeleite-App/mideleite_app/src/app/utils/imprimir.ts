/**
 * Imprime un documento HTML en un iframe oculto y lo quita al terminar.
 * Rechaza si el navegador no pudo imprimir.
 */
export async function imprimirHtml(html: string): Promise<void> {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'absolute';
  iframe.style.top = '-9999px';
  iframe.style.left = '-9999px';
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument!;
    doc.open();
    doc.write(html);
    doc.close();

    await esperar(500); // A que se apliquen los estilos
    iframe.contentWindow!.print();
    await esperar(1000);
  } finally {
    iframe.remove();
  }
}

const esperar = (ms: number) => new Promise((listo) => setTimeout(listo, ms));
