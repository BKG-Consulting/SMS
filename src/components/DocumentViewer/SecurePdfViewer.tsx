"use client";
import React, { useEffect, useState, useRef, useCallback } from "react";
import { usePdfImages } from "@/hooks/usePdfImages";
import { pdfjs } from "react-pdf";
import { 
  ChevronLeft, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  Eye,
  EyeOff
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

interface SecurePdfViewerProps {
  fileUrl: string | null;
  loading?: boolean;
  error?: string | null;
  showWatermark?: boolean;
  onWatermarkToggle?: (show: boolean) => void;
  className?: string;
  containerClassName?: string;
  showToolbar?: boolean;
  showPageInfo?: boolean;
  onPageChange?: (page: number) => void;
  initialPage?: number;
}

export function SecurePdfViewer({
  fileUrl,
  loading = false,
  error = null,
  showWatermark = true,
  onWatermarkToggle,
  className = "",
  containerClassName = "",
  showToolbar = true,
  showPageInfo = true,
  onPageChange,
  initialPage = 1
}: SecurePdfViewerProps) {
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(1.0);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{x: number, y: number} | null>(null);
  const [panOffset, setPanOffset] = useState<{x: number, y: number}>({x: 0, y: 0});
  
  const pageContainerRef = useRef<HTMLDivElement>(null);

  // PDF rendering
  const { images, loading: pdfLoading, error: pdfError } = usePdfImages(fileUrl);
  
  useEffect(() => {
    if (images.length > 0) {
      setTotalPages(images.length);
      setCurrentPage(initialPage);
    }
  }, [images, initialPage]);

  // Security measures
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Block common keyboard shortcuts
      if (
        (e.ctrlKey || e.metaKey) &&
        ["c", "s", "p", "a", "u", "f", "n", "o"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
      
      // Custom navigation shortcuts
      if (e.key === "ArrowLeft" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handlePrevPage();
      }
      if (e.key === "ArrowRight" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleNextPage();
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleSelectStart = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("selectstart", handleSelectStart);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("selectstart", handleSelectStart);
    };
  }, [currentPage, totalPages]);

  // Pan and zoom handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (zoom === 1) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  }, [zoom, panOffset]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isPanning || !panStart) return;
    setPanOffset({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
  }, [isPanning, panStart]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey) {
      e.preventDefault();
      setZoom(z => Math.max(0.25, Math.min(4, z + (e.deltaY < 0 ? 0.1 : -0.1))));
    }
  }, []);

  // Navigation handlers
  const handlePrevPage = () => {
    const newPage = Math.max(1, currentPage - 1);
    setCurrentPage(newPage);
    setPanOffset({x: 0, y: 0});
    onPageChange?.(newPage);
  };

  const handleNextPage = () => {
    const newPage = Math.min(totalPages, currentPage + 1);
    setCurrentPage(newPage);
    setPanOffset({x: 0, y: 0});
    onPageChange?.(newPage);
  };

  const handlePageInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const page = parseInt(e.target.value);
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      setPanOffset({x: 0, y: 0});
      onPageChange?.(page);
    }
  };

  // Zoom handlers
  const handleZoomIn = () => setZoom(z => Math.min(4, z + 0.25));
  const handleZoomOut = () => setZoom(z => Math.max(0.25, z - 0.25));
  const handleResetZoom = () => {
    setZoom(1.0);
    setPanOffset({x: 0, y: 0});
  };

  const isLoading = loading || pdfLoading;
  const hasError = error || pdfError;

  return (
    <TooltipProvider>
      <div className={`relative ${className}`}>
        {/* Toolbar */}
        {showToolbar && (
          <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                {/* Page Navigation */}
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePrevPage}
                    disabled={currentPage <= 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={currentPage}
                      onChange={handlePageInput}
                      className="w-16 h-8 text-center text-sm"
                      min={1}
                      max={totalPages}
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      of {totalPages || 1}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNextPage}
                    disabled={currentPage >= totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                {/* Zoom Controls */}
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleZoomOut}
                    disabled={zoom <= 0.25}
                  >
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <span className="text-sm font-medium min-w-[3rem] text-center">
                    {Math.round(zoom * 100)}%
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleZoomIn}
                    disabled={zoom >= 4}
                  >
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetZoom}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Watermark Toggle */}
              {onWatermarkToggle && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onWatermarkToggle(!showWatermark)}
                    >
                      {showWatermark ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Toggle Watermark</TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>
        )}

        {/* Document Viewer */}
        <div className={`relative overflow-hidden bg-gray-100 dark:bg-gray-900 ${containerClassName}`}>
          <div
            ref={pageContainerRef}
            className="w-full h-full flex items-center justify-center p-4"
            style={{
              cursor: zoom !== 1 ? (isPanning ? "grabbing" : "grab") : "default",
            }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
          >
            {/* Security Overlay */}
            <div
              className="absolute inset-0 z-20 pointer-events-none"
              style={{
                userSelect: 'none',
                WebkitUserSelect: 'none',
                MozUserSelect: 'none',
                msUserSelect: 'none',
              }}
              onContextMenu={e => e.preventDefault()}
            />

            {/* Loading State */}
            {isLoading && (
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-gray-600 dark:text-gray-400">Rendering document...</p>
              </div>
            )}

            {/* Error State */}
            {hasError && (
              <div className="text-center">
                <div className="text-red-500 text-xl mb-4">Failed to load document</div>
                <p className="text-gray-600 dark:text-gray-400">{hasError}</p>
              </div>
            )}

            {/* Document Page */}
            {!isLoading && !hasError && images.length > 0 && (
              <div className="relative">
                <img
                  src={images[currentPage - 1]}
                  alt={`Page ${currentPage}`}
                  className="rounded-lg shadow-lg bg-white"
                  draggable={false}
                  style={{
                    maxWidth: '90vw',
                    maxHeight: '80vh',
                    width: `calc(100% * ${zoom})`,
                    height: 'auto',
                    transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
                    transition: isPanning ? 'none' : 'transform 0.2s ease-out',
                    userSelect: 'none',
                    WebkitUserSelect: 'none',
                    MozUserSelect: 'none',
                    msUserSelect: 'none',
                  }}
                  onContextMenu={e => e.preventDefault()}
                />
                
                {/* Watermark */}
                {showWatermark && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10">
                    <div className="text-4xl font-extrabold text-gray-800 dark:text-gray-200 select-none transform -rotate-45">
                      CONFIDENTIAL
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Page Info */}
            {showPageInfo && !isLoading && !hasError && images.length > 0 && (
              <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-1 rounded text-sm">
                Page {currentPage} of {totalPages}
              </div>
            )}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
} 