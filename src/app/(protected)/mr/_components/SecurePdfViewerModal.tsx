"use client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Document, Page, pdfjs } from "react-pdf";
import { useEffect, useState } from "react";
import { ArrowLeft, X, ZoomIn, ZoomOut } from "lucide-react";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";

export function SecurePdfViewerModal({
  open,
  onClose,
  documentId,
  token,
  documentTitle = "Document",
  onBack,
}: {
  open: boolean;
  onClose: () => void;
  documentId: string | null;
  token: string;
  documentTitle?: string;
  onBack?: () => void;
}) {
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [loadingImages, setLoadingImages] = useState(false);

  useEffect(() => {
    if (!open || !documentId) return;
    let url: string | null = null;
    fetch(`http://localhost:4000/api/documents/${documentId}/secure-view`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.blob())
      .then((blob) => {
        url = URL.createObjectURL(blob);
        setFileUrl(url);
      });
    return () => {
      if (url) URL.revokeObjectURL(url);
      setFileUrl(null);
      setImages([]);
    };
  }, [open, documentId, token]);

  useEffect(() => {
    if (!fileUrl) return;
    setLoadingImages(true);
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
        setImages([]);
      } finally {
        setLoadingImages(false);
      }
    };
    renderPdfAsImages();
  }, [fileUrl]);

  // Block keyboard shortcuts when modal is open
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      // Block Ctrl/Cmd + C, S, P, A, U
      if (
        (e.ctrlKey || e.metaKey) &&
        ["c", "s", "p", "a", "u"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden rounded-lg shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-gray-100 px-6 py-4 border-b">
          <div className="flex items-center gap-2">
            {onBack && (
              <button onClick={onBack} className="p-2 rounded hover:bg-gray-200" aria-label="Back to dashboard">
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <span className="font-semibold text-lg">{documentTitle}</span>
          </div>
          <button onClick={onClose} className="p-2 rounded hover:bg-gray-200" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        {/* PDF Viewer as images */}
        <div className="relative bg-gray-50 flex flex-col items-center py-6">
          <div className="relative h-[70vh] overflow-auto w-full flex flex-col items-center scrollbar-hide px-4">
            {/* Overlay to block selection/copy but allow scroll (does not cover scrollbar) */}
            <div
              className="absolute top-0 left-0 bottom-0 right-2 z-20"
              style={{
                pointerEvents: "auto",
                userSelect: "none",
                WebkitUserSelect: "none",
                MozUserSelect: "none",
                msUserSelect: "none",
              }}
              onContextMenu={e => e.preventDefault()}
              onMouseDown={e => e.preventDefault()}
              onMouseUp={e => e.preventDefault()}
              tabIndex={-1}
              aria-hidden="true"
            />
            {loadingImages && <div className="py-8 text-center">Rendering PDF...</div>}
            {!loadingImages && images.length > 0 && images.map((src, idx) => (
              <img
                key={idx}
                src={src}
                alt={`Page ${idx + 1}`}
                className="mb-6 select-none pointer-events-none rounded-lg shadow"
                draggable={false}
                style={{ background: "#fff", maxWidth: "100%", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}
              />
            ))}
            {/* Watermark */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10 text-5xl font-extrabold select-none">
              Confidential
            </div>
          </div>
          {/*
            Note: If you are not using the Tailwind scrollbar-hide plugin, add this CSS to your global styles:
            .scrollbar-hide::-webkit-scrollbar { display: none; }
            .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
          */}
        </div>
      </DialogContent>
    </Dialog>
  );
}