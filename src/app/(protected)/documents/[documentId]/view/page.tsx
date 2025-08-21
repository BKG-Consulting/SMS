'use client';
import React, { useEffect, useState, useRef, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { fetchSecurePdfUrl } from "@/api/document";
import { usePdfImages } from "@/hooks/usePdfImages";
import { pdfjs } from "react-pdf";
import { 
  ArrowLeft, 
  ChevronLeft, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  Maximize2,
  Minimize2,
  Download,
  Printer,
  BookOpen,
  Grid3X3,
  X,
  Search,
  Settings,
  Eye,
  EyeOff,
  FileText,
  Shield,
  AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "react-toastify";

// Configure PDF.js worker to use local files
pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export default function SecurePdfViewerPage() {
  const router = useRouter();
  const params = useParams();
  const { token, user } = useAuth();
  const documentId = params.documentId as string;
  
  // State management
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(1.0);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showThumbnails, setShowThumbnails] = useState(false);
  const [showWatermark, setShowWatermark] = useState(true);
  const [loading, setLoading] = useState(true);
  const [documentInfo, setDocumentInfo] = useState<any>(null);
  const [securityViolation, setSecurityViolation] = useState(false);
  
  // Refs
  const containerRef = useRef<HTMLDivElement>(null);
  const pageContainerRef = useRef<HTMLDivElement>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<{x: number, y: number} | null>(null);
  const [panOffset, setPanOffset] = useState<{x: number, y: number}>({x: 0, y: 0});

  // Screenshot prevention measures
  useEffect(() => {
    // Add CSS to prevent screenshots
    const style = document.createElement('style');
    style.textContent = `
      * {
        -webkit-user-select: none !important;
        -moz-user-select: none !important;
        -ms-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
        -webkit-tap-highlight-color: transparent !important;
      }
      
      img {
        -webkit-user-drag: none !important;
        -khtml-user-drag: none !important;
        -moz-user-drag: none !important;
        -o-user-drag: none !important;
        user-drag: none !important;
        pointer-events: none !important;
      }
      
      .screenshot-protected {
        -webkit-filter: blur(0px) !important;
        filter: blur(0px) !important;
        -webkit-transform: translateZ(0) !important;
        transform: translateZ(0) !important;
        -webkit-backface-visibility: hidden !important;
        backface-visibility: hidden !important;
        -webkit-perspective: 1000 !important;
        perspective: 1000 !important;
      }
      
      /* Prevent print styles */
      @media print {
        * {
          display: none !important;
        }
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, []);

  // Enhanced security event handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Block common keyboard shortcuts
      if (
        (e.ctrlKey || e.metaKey) &&
        ["c", "s", "p", "a", "u", "f", "n", "o", "v", "x", "z", "y"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        e.stopPropagation();
        toast.error("This action is not allowed for security reasons");
        return false;
      }
      
      // Block screenshot shortcuts
      if (
        (e.key === "PrintScreen") ||
        (e.ctrlKey && e.shiftKey && e.key === "I") || // Chrome DevTools
        (e.ctrlKey && e.shiftKey && e.key === "C") || // Chrome DevTools
        (e.ctrlKey && e.shiftKey && e.key === "J") || // Chrome DevTools
        (e.key === "F12") || // F12 key
        (e.ctrlKey && e.shiftKey && e.key === "K") || // Firefox DevTools
        (e.ctrlKey && e.shiftKey && e.key === "E")    // Firefox DevTools
      ) {
        e.preventDefault();
        e.stopPropagation();
        setSecurityViolation(true);
        toast.error("Screenshot/DevTools access is not allowed");
        return false;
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
      if (e.key === "Escape") {
        handleExitFullScreen();
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      toast.error("Right-click is disabled for security");
      return false;
    };

    const handleSelectStart = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      return false;
    };

    const handleDragStart = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      return false;
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      toast.error("Copying is not allowed for security reasons");
      return false;
    };

    const handleCut = (e: ClipboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      toast.error("Cutting is not allowed for security reasons");
      return false;
    };

    const handlePaste = (e: ClipboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      toast.error("Pasting is not allowed for security reasons");
      return false;
    };

    // Detect DevTools opening
    const detectDevTools = () => {
      const threshold = 160;
      const widthThreshold = window.outerWidth - window.innerWidth > threshold;
      const heightThreshold = window.outerHeight - window.innerHeight > threshold;
      
      if (widthThreshold || heightThreshold) {
        setSecurityViolation(true);
        toast.error("DevTools detected - access denied");
        return false;
      }
    };

    // Monitor for DevTools
    let devToolsCheck: NodeJS.Timeout;
    const startDevToolsCheck = () => {
      devToolsCheck = setInterval(detectDevTools, 1000);
    };

    // Prevent print dialog
    const handleBeforePrint = (e: Event) => {
      e.preventDefault();
      toast.error("Printing is not allowed for security reasons");
      return false;
    };

    // Prevent fullscreen API abuse
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && isFullScreen) {
        setIsFullScreen(false);
      }
    };

    // Add all event listeners
    window.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("contextmenu", handleContextMenu, true);
    document.addEventListener("selectstart", handleSelectStart, true);
    document.addEventListener("dragstart", handleDragStart, true);
    document.addEventListener("copy", handleCopy, true);
    document.addEventListener("cut", handleCut, true);
    document.addEventListener("paste", handlePaste, true);
    document.addEventListener("beforeprint", handleBeforePrint, true);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    
    // Start DevTools detection
    startDevToolsCheck();

    // Prevent leaving the page
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "Are you sure you want to leave? Your session will be logged.";
      return "Are you sure you want to leave? Your session will be logged.";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("contextmenu", handleContextMenu, true);
      document.removeEventListener("selectstart", handleSelectStart, true);
      document.removeEventListener("dragstart", handleDragStart, true);
      document.removeEventListener("copy", handleCopy, true);
      document.removeEventListener("cut", handleCut, true);
      document.removeEventListener("paste", handlePaste, true);
      document.removeEventListener("beforeprint", handleBeforePrint, true);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      
      if (devToolsCheck) {
        clearInterval(devToolsCheck);
      }
    };
  }, [currentPage, totalPages, isFullScreen]);

  // Security violation handler
  useEffect(() => {
    if (securityViolation) {
      // Log security violation
      console.warn("Security violation detected - screenshot/DevTools attempt");
      
      // Optionally redirect or show warning
      setTimeout(() => {
        setSecurityViolation(false);
      }, 3000);
    }
  }, [securityViolation]);

  // Fetch document info and secure URL
  useEffect(() => {
    if (!documentId || !token) return;
    
    setLoading(true);
    setFetchError(null);
    
    // Fetch document info
    fetchDocument();

    // Fetch secure PDF URL
    fetchSecurePdfUrl(documentId, token)
      .then(url => {
        setFileUrl(url);
      })
      .catch(err => {
        setFetchError("Failed to fetch secure PDF URL");
        toast.error("Failed to load document");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [documentId, token]);

  const fetchDocument = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch document');
      }

      const data = await response.json();
      setDocumentInfo(data.document);
    } catch (error) {
      console.error('Error fetching document:', error);
      setFetchError('Failed to load document');
    }
  };

  // PDF rendering
  const { images, loading: pdfLoading, error: pdfError } = usePdfImages(fileUrl);
  
  useEffect(() => {
    if (images.length > 0) {
      setTotalPages(images.length);
      setCurrentPage(1);
      console.log('PDF images loaded successfully:', images.length, 'pages');
    }
  }, [images]);

  // Debug logging
  useEffect(() => {
    console.log('PDF rendering state:', {
      fileUrl: fileUrl ? 'URL received' : 'No URL',
      pdfLoading,
      pdfError,
      imagesCount: images.length,
      totalPages,
      currentPage
    });
  }, [fileUrl, pdfLoading, pdfError, images.length, totalPages, currentPage]);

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
    setCurrentPage(p => Math.max(1, p - 1));
    setPanOffset({x: 0, y: 0});
  };

  const handleNextPage = () => {
    setCurrentPage(p => Math.min(totalPages, p + 1));
    setPanOffset({x: 0, y: 0});
  };

  const handlePageInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const page = parseInt(e.target.value);
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      setPanOffset({x: 0, y: 0});
    }
  };

  // Zoom handlers
  const handleZoomIn = () => setZoom(z => Math.min(4, z + 0.25));
  const handleZoomOut = () => setZoom(z => Math.max(0.25, z - 0.25));
  const handleResetZoom = () => {
    setZoom(1.0);
    setPanOffset({x: 0, y: 0});
  };

  // Full screen handlers
  const handleToggleFullScreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullScreen(true);
    } else {
      document.exitFullscreen();
      setIsFullScreen(false);
    }
  };

  const handleExitFullScreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
      setIsFullScreen(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  const handleBackToDocuments = () => {
    router.push('/documents');
  };

  // Loading states
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <Skeleton className="h-8 w-64 mb-4" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
      </div>
    );
  }

  if (fetchError || pdfError) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">Failed to load document</div>
          <Button onClick={handleBack} variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div 
        ref={containerRef}
        className={`bg-gray-50 dark:bg-gray-900 transition-all duration-300 screenshot-protected ${
          isFullScreen ? 'fixed inset-0 z-50' : 'min-h-screen'
        }`}
        style={{
          userSelect: 'none',
          WebkitUserSelect: 'none',
          MozUserSelect: 'none',
          msUserSelect: 'none',
          WebkitTouchCallout: 'none',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        {/* Security Warning Banner */}
        {securityViolation && (
          <div className="bg-red-500 text-white px-4 py-2 text-center text-sm font-medium">
            <AlertTriangle className="inline h-4 w-4 mr-2" />
            Security violation detected. Screenshot/DevTools access is not allowed.
          </div>
        )}

        {/* Header */}
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleBack}
                className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <Separator orientation="vertical" className="h-6" />
              <div>
                <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  {documentInfo?.title || "Document"}
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {documentInfo?.owner?.firstName} {documentInfo?.owner?.lastName} • {documentInfo?.type}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {documentInfo?.status?.replace(/_/g, " ")}
              </Badge>
              <Separator orientation="vertical" className="h-6" />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                    <Shield className="h-3 w-3 mr-1" />
                    Secure View
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>Screenshot protection enabled</TooltipContent>
              </Tooltip>
              <Button
                variant="outline"
                size="sm"
                onClick={handleBackToDocuments}
                className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
              >
                <FileText className="mr-2 h-4 w-4" />
                Documents
              </Button>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowWatermark(!showWatermark)}
                  >
                    {showWatermark ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Toggle Watermark</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleToggleFullScreen}
                  >
                    {isFullScreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {isFullScreen ? "Exit Full Screen" : "Full Screen"}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </header>

        {/* Toolbar */}
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-3">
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
                    of {totalPages}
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

              <Separator orientation="vertical" className="h-6" />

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

            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowThumbnails(!showThumbnails)}
                  >
                    <Grid3X3 className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Toggle Thumbnails</TooltipContent>
              </Tooltip>
            
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex h-[calc(100vh-8.5rem)]">
          {/* Thumbnails Sidebar */}
          {showThumbnails && (
            <div className="w-48 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto">
              <div className="p-4">
                <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-3">
                  Pages
                </h3>
                <div className="space-y-2">
                  {images.map((image, index) => (
                    <div
                      key={index}
                      className={`cursor-pointer rounded border-2 transition-all ${
                        currentPage === index + 1
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                      onClick={() => {
                        // Scroll to the selected page
                        const pageElem = document.getElementById(`pdf-page-${index}`);
                        if (pageElem) {
                          pageElem.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                        setCurrentPage(index + 1);
                        setPanOffset({x: 0, y: 0});
                      }}
                    >
                      <img
                        src={image}
                        alt={`Page ${index + 1} thumbnail`}
                        className="w-full h-auto rounded-sm screenshot-protected"
                        draggable={false}
                        style={{
                          userSelect: 'none',
                          WebkitUserSelect: 'none',
                          MozUserSelect: 'none',
                          msUserSelect: 'none',
                          pointerEvents: 'none',
                        }}
                      />
                      <div className="p-2 text-center">
                        <span className="text-xs text-gray-600 dark:text-gray-400">
                          Page {index + 1}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Document Viewer - Scrollable Pages */}
          <div className="flex-1 relative overflow-y-auto bg-gray-100 dark:bg-gray-900" style={{ scrollBehavior: 'smooth' }}>
            <div className="flex flex-col items-center gap-8 py-8">
              {/* Loading State */}
              {pdfLoading && (
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                  <p className="text-gray-600 dark:text-gray-400">Rendering document...</p>
                </div>
              )}

              {/* All Document Pages - Scrollable */}
              {!pdfLoading && images.length > 0 && (
                images.map((img, idx) => (
                  <div key={idx} id={`pdf-page-${idx}`} className="relative w-full flex justify-center">
                    <img
                      src={img}
                      alt={`Page ${idx + 1}`}
                      className="rounded-lg shadow-2xl bg-white screenshot-protected"
                      draggable={false}
                      style={{
                        maxWidth: '90vw',
                        width: `calc(100% * ${zoom})`,
                        height: 'auto',
                        userSelect: 'none',
                        WebkitUserSelect: 'none',
                        MozUserSelect: 'none',
                        msUserSelect: 'none',
                        pointerEvents: 'none',
                        transform: `scale(${zoom}) translateZ(0)`,
                        transition: isPanning ? 'none' : 'transform 0.2s ease-out',
                        WebkitFilter: 'blur(0px)',
                        filter: 'blur(0px)',
                        WebkitBackfaceVisibility: 'hidden',
                        backfaceVisibility: 'hidden',
                        WebkitPerspective: '1000',
                        perspective: '1000',
                      }}
                      onContextMenu={e => e.preventDefault()}
                    />
                    {/* Watermark */}
                    {showWatermark && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10">
                        <div className="text-6xl font-extrabold text-gray-800 dark:text-gray-200 select-none transform -rotate-45">
                          CONFIDENTIAL
                        </div>
                      </div>
                    )}
                    {/* Page Info */}
                    <div className="absolute bottom-2 left-2 bg-black/50 text-white px-2 py-0.5 rounded text-xs">
                      Page {idx + 1} of {images.length}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
} 