"use client";
import React from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Document, Page, pdfjs } from "react-pdf";
import { useEffect, useState, useRef } from "react";
import { ArrowLeft, X, ZoomIn, ZoomOut } from "lucide-react";
import { fetchSecurePdfUrl } from "@/api/document";
import { usePdfImages } from "@/hooks/usePdfImages";

// Configure PDF.js worker to use local files
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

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
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [page, setPage] = useState(0); // current page index
  const [zoom, setZoom] = useState(1.0);
  const imgContainerRef = useRef<HTMLDivElement>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{x: number, y: number} | null>(null);
  const [panOffset, setPanOffset] = useState<{x: number, y: number}>({x: 0, y: 0});

  useEffect(() => {
    setPage(0);
    setZoom(1.0);
    setPanOffset({x: 0, y: 0});
  }, [fileUrl, open]);

  useEffect(() => {
    if (!open || !documentId) return;
    setFetchError(null);
    fetchSecurePdfUrl(documentId, token)
      .then(setFileUrl)
      .catch(() => setFetchError("Failed to fetch secure PDF URL"));
    return () => {
      setFileUrl(null);
    };
  }, [open, documentId, token]);

  const { images, loading, error } = usePdfImages(fileUrl);
  const totalPages = images.length;

  // Pan logic
  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoom === 1) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning || !panStart) return;
    setPanOffset({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
  };
  const handleMouseUp = () => setIsPanning(false);
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey) {
      e.preventDefault();
      setZoom(z => Math.max(0.5, Math.min(3, z + (e.deltaY < 0 ? 0.1 : -0.1))));
    }
  };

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

  // Toolbar actions
  const canPrev = page > 0;
  const canNext = page < totalPages - 1;
  const handlePrev = () => setPage(p => Math.max(0, p - 1));
  const handleNext = () => setPage(p => Math.min(totalPages - 1, p + 1));
  const handleZoomIn = () => setZoom(z => Math.min(3, z + 0.1));
  const handleZoomOut = () => setZoom(z => Math.max(0.5, z - 0.1));
  const handleResetZoom = () => setZoom(1.0);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden rounded-lg shadow-2xl bg-neutral-100 dark:bg-gray-900">
        <DialogTitle className="sr-only">{documentTitle}</DialogTitle>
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
        {/* Toolbar */}
        <div className="flex items-center justify-between px-6 py-2 bg-white dark:bg-gray-800 border-b">
          <div className="flex items-center gap-2">
            <button onClick={handlePrev} disabled={!canPrev} className="p-1.5 rounded disabled:opacity-40" aria-label="Previous page">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-medium">Page {page + 1} of {totalPages || 1}</span>
            <button onClick={handleNext} disabled={!canNext} className="p-1.5 rounded disabled:opacity-40" aria-label="Next page">
              <ArrowLeft className="w-4 h-4 rotate-180" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleZoomOut} className="p-1.5 rounded" aria-label="Zoom out">
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={handleZoomIn} className="p-1.5 rounded" aria-label="Zoom in">
              <ZoomIn className="w-4 h-4" />
            </button>
            <button onClick={handleResetZoom} className="p-1.5 rounded" aria-label="Reset zoom">
              <span className="text-xs">Reset</span>
            </button>
          </div>
        </div>
        {/* PDF Viewer as images */}
        <div className="relative flex flex-col items-center justify-center py-6 min-h-[70vh] bg-neutral-100 dark:bg-gray-900">
          <div
            ref={imgContainerRef}
            className="relative flex items-center justify-center w-full h-full select-none"
            style={{
              overflow: "hidden",
              cursor: zoom !== 1 ? (isPanning ? "grabbing" : "grab") : "default",
              minHeight: "60vh",
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
          >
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
            {fetchError && <div className="py-8 text-center text-red-500">{fetchError}</div>}
            {!fetchError && loading && <div className="py-8 text-center">Rendering PDF...</div>}
            {!fetchError && !loading && error && <div className="py-8 text-center text-red-500">{error}</div>}
            {!fetchError && !loading && !error && images.length > 0 && (
              <img
                src={images[page]}
                alt={`Page ${page + 1}`}
                className="rounded-lg shadow-lg bg-white"
                draggable={false}
                style={{
                  maxWidth: "90vw",
                  maxHeight: "70vh",
                  width: `calc(100% * ${zoom})`,
                  height: "auto",
                  boxShadow: "0 2px 16px rgba(0,0,0,0.10)",
                  transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
                  transition: isPanning ? "none" : "box-shadow 0.2s, transform 0.2s",
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  cursor: zoom !== 1 ? (isPanning ? "grabbing" : "grab") : "default",
                  userSelect: "none",
                }}
                onContextMenu={e => e.preventDefault()}
              />
            )}
            {/* Watermark */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10 text-5xl font-extrabold select-none">
              Confidential
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}