import { useEffect, useState } from "react";
import { pdfjs } from "react-pdf";

export function usePdfImages(fileUrl: string | null) {
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fileUrl) return;
    setLoading(true);
    setError(null);
    const renderPdfAsImages = async () => {
      try {
        const loadingTask = pdfjs.getDocument(fileUrl);
        const pdf = await loadingTask.promise;
        const imgs: string[] = [];
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          if (context) {
            await page.render({ canvasContext: context, viewport }).promise;
            imgs.push(canvas.toDataURL());
          }
        }
        setImages(imgs);
      } catch (err) {
        setError("Failed to render PDF");
        setImages([]);
      } finally {
        setLoading(false);
      }
    };
    renderPdfAsImages();
  }, [fileUrl]);

  return { images, loading, error };
} 