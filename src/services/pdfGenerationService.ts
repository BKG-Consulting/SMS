import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export interface PDFGenerationOptions {
  filename?: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'a4' | 'letter' | 'legal';
  margin?: number;
  quality?: number;
  scale?: number;
}

export class PDFGenerationService {
  /**
   * Generate PDF from HTML element
   */
  static async generatePDFFromElement(
    element: HTMLElement,
    options: PDFGenerationOptions = {}
  ): Promise<Blob> {
    const {
      filename = 'document.pdf',
      orientation = 'portrait',
      format = 'a4',
      margin = 10,
      quality = 1,
      scale = 2
    } = options;

    try {
      // Configure html2canvas options for high quality
      const canvasOptions = {
        scale: scale,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        width: element.scrollWidth,
        height: element.scrollHeight,
        scrollX: 0,
        scrollY: 0,
        windowWidth: element.scrollWidth,
        windowHeight: element.scrollHeight
      };

      // Generate canvas from HTML
      const canvas = await html2canvas(element, canvasOptions);
      
      // Calculate PDF dimensions
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 295; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;

      // Create PDF document
      const pdf = new jsPDF(orientation, 'mm', format);
      let position = margin; // Top margin

      // Add image to PDF
      const imgData = canvas.toDataURL('image/png', quality);
      pdf.addImage(imgData, 'PNG', margin, position, imgWidth - (margin * 2), imgHeight);

      heightLeft -= pageHeight;

      // Add new pages if content exceeds one page
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight + margin;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', margin, position, imgWidth - (margin * 2), imgHeight);
        heightLeft -= pageHeight;
      }

      return pdf.output('blob');
    } catch (error) {
      console.error('Error generating PDF:', error);
      throw new Error('Failed to generate PDF');
    }
  }

  /**
   * Generate PDF from HTML string
   */
  static async generatePDFFromHTML(
    html: string,
    options: PDFGenerationOptions = {}
  ): Promise<Blob> {
    // Create temporary element
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    tempDiv.style.position = 'absolute';
    tempDiv.style.left = '-9999px';
    tempDiv.style.top = '-9999px';
    document.body.appendChild(tempDiv);

    try {
      const blob = await this.generatePDFFromElement(tempDiv, options);
      return blob;
    } finally {
      // Clean up
      document.body.removeChild(tempDiv);
    }
  }

  /**
   * Download PDF blob
   */
  static downloadPDF(blob: Blob, filename: string = 'document.pdf'): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  /**
   * Generate and download PDF from element
   */
  static async generateAndDownloadPDF(
    element: HTMLElement,
    filename: string,
    options: PDFGenerationOptions = {}
  ): Promise<void> {
    const blob = await this.generatePDFFromElement(element, { ...options, filename });
    this.downloadPDF(blob, filename);
  }

  /**
   * Generate PDF with custom styling for audit reports
   */
  static async generateAuditReportPDF(
    element: HTMLElement,
    auditTitle: string,
    options: PDFGenerationOptions = {}
  ): Promise<Blob> {
    const defaultOptions: PDFGenerationOptions = {
      filename: `${auditTitle.replace(/[^a-zA-Z0-9]/g, '_')}_Report.pdf`,
      orientation: 'portrait',
      format: 'a4',
      margin: 15,
      quality: 1,
      scale: 2
    };

    return this.generatePDFFromElement(element, { ...defaultOptions, ...options });
  }

  /**
   * Preview PDF in new window
   */
  static async previewPDF(blob: Blob): Promise<void> {
    const url = window.URL.createObjectURL(blob);
    const newWindow = window.open(url, '_blank');
    if (newWindow) {
      newWindow.onload = () => {
        window.URL.revokeObjectURL(url);
      };
    }
  }

  /**
   * Get PDF as base64 string
   */
  static async getPDFAsBase64(
    element: HTMLElement,
    options: PDFGenerationOptions = {}
  ): Promise<string> {
    const blob = await this.generatePDFFromElement(element, options);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
}

// Utility functions for PDF generation
export const PDFUtils = {
  /**
   * Format filename for PDF
   */
  formatFilename(title: string, type: string = 'Report'): string {
    const timestamp = new Date().toISOString().split('T')[0];
    const cleanTitle = title.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
    return `${cleanTitle}_${type}_${timestamp}.pdf`;
  },

  /**
   * Validate PDF generation options
   */
  validateOptions(options: PDFGenerationOptions): PDFGenerationOptions {
    return {
      filename: options.filename || 'document.pdf',
      orientation: ['portrait', 'landscape'].includes(options.orientation || '') 
        ? options.orientation 
        : 'portrait',
      format: ['a4', 'letter', 'legal'].includes(options.format || '') 
        ? options.format 
        : 'a4',
      margin: Math.max(0, Math.min(50, options.margin || 10)),
      quality: Math.max(0.1, Math.min(1, options.quality || 1)),
      scale: Math.max(1, Math.min(4, options.scale || 2))
    };
  },

  /**
   * Get optimal scale based on content size
   */
  getOptimalScale(contentWidth: number, contentHeight: number): number {
    const maxWidth = 800;
    const maxHeight = 1200;
    
    const scaleX = maxWidth / contentWidth;
    const scaleY = maxHeight / contentHeight;
    
    return Math.min(scaleX, scaleY, 2); // Cap at 2x for performance
  }
}; 