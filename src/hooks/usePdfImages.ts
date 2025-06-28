import { useEffect, useState } from "react";
import { pdfjs } from "react-pdf";

// Configure PDF.js worker to use local files
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export function usePdfImages(fileUrl: string | null) {
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fileUrl) return;
    
    setLoading(true);
    setError(null);
    setImages([]);
    
    const renderPdfAsImages = async () => {
      try {
        console.log('Starting PDF rendering for URL:', fileUrl);
        
        // Validate URL
        if (!fileUrl.startsWith('http')) {
          throw new Error('Invalid URL format');
        }
        
        // Try to fetch as blob first (better CORS handling)
        let pdfData;
        try {
          console.log('Fetching PDF as blob...');
          const response = await fetch(fileUrl, {
            method: 'GET',
            mode: 'cors',
            credentials: 'omit',
          });
          
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          
          pdfData = await response.arrayBuffer();
          console.log('PDF fetched as blob successfully, size:', pdfData.byteLength);
        } catch (fetchError) {
          console.warn('Failed to fetch as blob, trying direct URL:', fetchError);
          // Fallback to direct URL
          pdfData = fileUrl;
        }
        
        // Configure PDF loading options
        const loadingTask = pdfjs.getDocument({
          data: pdfData,
          httpHeaders: {
            'Access-Control-Allow-Origin': '*',
          },
          withCredentials: false,
          disableAutoFetch: false,
          disableStream: false,
        });
        
        const pdf = await loadingTask.promise;
        console.log('PDF loaded successfully, pages:', pdf.numPages);
        
        const imgs: string[] = [];
        
        // Render each page
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          try {
            console.log(`Rendering page ${pageNum}/${pdf.numPages}`);
            const page = await pdf.getPage(pageNum);
            const viewport = page.getViewport({ scale: 1.5 });
            
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");
            
            if (!context) {
              throw new Error(`Failed to get canvas context for page ${pageNum}`);
            }
            
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            
            // Set canvas background to white
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, canvas.width, canvas.height);
            
            const renderContext = {
              canvasContext: context,
              viewport: viewport,
              background: 'white'
            };
            
            await page.render(renderContext).promise;
            const dataUrl = canvas.toDataURL('image/png', 0.95);
            imgs.push(dataUrl);
            
            console.log(`Page ${pageNum} rendered successfully`);
          } catch (pageError) {
            console.error(`Error rendering page ${pageNum}:`, pageError);
            throw new Error(`Failed to render page ${pageNum}: ${pageError}`);
          }
        }
        
        console.log('All pages rendered successfully, total images:', imgs.length);
        setImages(imgs);
        setError(null);
      } catch (err) {
        console.error('PDF rendering error:', err);
        setError(err instanceof Error ? err.message : "Failed to render PDF");
        setImages([]);
      } finally {
        setLoading(false);
      }
    };
    
    renderPdfAsImages();
  }, [fileUrl]);

  return { images, loading, error };
} 