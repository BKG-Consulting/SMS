// Performance monitoring utility for the auditor dashboard

interface PerformanceMetrics {
  dataLoadTime: number;
  renderTime: number;
  memoryUsage?: number;
  componentRenderCount: number;
  cacheHitRate: number;
  errorRate: number;
}

class PerformanceMonitor {
  private metrics: Map<string, PerformanceMetrics> = new Map();
  private startTimes: Map<string, number> = new Map();
  private renderCounts: Map<string, number> = new Map();
  private cacheHits = 0;
  private cacheMisses = 0;
  private errors = 0;
  private totalRequests = 0;

  // Start timing an operation
  startTimer(operation: string): void {
    this.startTimes.set(operation, performance.now());
  }

  // End timing an operation
  endTimer(operation: string): number {
    const startTime = this.startTimes.get(operation);
    if (!startTime) {
      console.warn(`No start time found for operation: ${operation}`);
      return 0;
    }

    const duration = performance.now() - startTime;
    this.startTimes.delete(operation);
    return duration;
  }

  // Record data load time
  recordDataLoadTime(component: string, loadTime: number): void {
    const existing = this.metrics.get(component) || this.getDefaultMetrics();
    existing.dataLoadTime = loadTime;
    this.metrics.set(component, existing);
  }

  // Record render time
  recordRenderTime(component: string, renderTime: number): void {
    const existing = this.metrics.get(component) || this.getDefaultMetrics();
    existing.renderTime = renderTime;
    this.metrics.set(component, existing);
  }

  // Increment render count
  incrementRenderCount(component: string): void {
    const count = this.renderCounts.get(component) || 0;
    this.renderCounts.set(component, count + 1);
    
    const existing = this.metrics.get(component) || this.getDefaultMetrics();
    existing.componentRenderCount = count + 1;
    this.metrics.set(component, existing);
  }

  // Record cache hit
  recordCacheHit(): void {
    this.cacheHits++;
    this.totalRequests++;
  }

  // Record cache miss
  recordCacheMiss(): void {
    this.cacheMisses++;
    this.totalRequests++;
  }

  // Record error
  recordError(): void {
    this.errors++;
    this.totalRequests++;
  }

  // Get cache hit rate
  getCacheHitRate(): number {
    if (this.totalRequests === 0) return 0;
    return (this.cacheHits / this.totalRequests) * 100;
  }

  // Get error rate
  getErrorRate(): number {
    if (this.totalRequests === 0) return 0;
    return (this.errors / this.totalRequests) * 100;
  }

  // Get memory usage (if available)
  getMemoryUsage(): number | undefined {
    if ('memory' in performance) {
      return (performance as any).memory.usedJSHeapSize;
    }
    return undefined;
  }

  // Get all metrics
  getAllMetrics(): Map<string, PerformanceMetrics> {
    // Update global metrics
    this.metrics.forEach((metric, component) => {
      metric.cacheHitRate = this.getCacheHitRate();
      metric.errorRate = this.getErrorRate();
      metric.memoryUsage = this.getMemoryUsage();
    });

    return this.metrics;
  }

  // Get metrics for a specific component
  getComponentMetrics(component: string): PerformanceMetrics {
    const metrics = this.metrics.get(component) || this.getDefaultMetrics();
    metrics.cacheHitRate = this.getCacheHitRate();
    metrics.errorRate = this.getErrorRate();
    metrics.memoryUsage = this.getMemoryUsage();
    return metrics;
  }

  // Reset all metrics
  reset(): void {
    this.metrics.clear();
    this.startTimes.clear();
    this.renderCounts.clear();
    this.cacheHits = 0;
    this.cacheMisses = 0;
    this.errors = 0;
    this.totalRequests = 0;
  }

  // Log performance summary
  logSummary(): void {
    console.group('🔍 Auditor Dashboard Performance Summary');
    
    this.metrics.forEach((metric, component) => {
      console.log(`${component}:`, {
        'Data Load Time': `${metric.dataLoadTime.toFixed(2)}ms`,
        'Render Time': `${metric.renderTime.toFixed(2)}ms`,
        'Render Count': metric.componentRenderCount,
        'Memory Usage': metric.memoryUsage ? `${(metric.memoryUsage / 1024 / 1024).toFixed(2)}MB` : 'N/A',
      });
    });

    console.log('Global Metrics:', {
      'Cache Hit Rate': `${this.getCacheHitRate().toFixed(1)}%`,
      'Error Rate': `${this.getErrorRate().toFixed(1)}%`,
      'Total Requests': this.totalRequests,
    });

    console.groupEnd();
  }

  private getDefaultMetrics(): PerformanceMetrics {
    return {
      dataLoadTime: 0,
      renderTime: 0,
      componentRenderCount: 0,
      cacheHitRate: 0,
      errorRate: 0,
    };
  }
}

// Create singleton instance
export const performanceMonitor = new PerformanceMonitor();

// React hook for performance monitoring
export function usePerformanceMonitor(componentName: string) {
  const startRender = () => {
    performanceMonitor.startTimer(`${componentName}_render`);
    performanceMonitor.incrementRenderCount(componentName);
  };

  const endRender = () => {
    const renderTime = performanceMonitor.endTimer(`${componentName}_render`);
    performanceMonitor.recordRenderTime(componentName, renderTime);
  };

  const startDataLoad = () => {
    performanceMonitor.startTimer(`${componentName}_dataLoad`);
  };

  const endDataLoad = () => {
    const loadTime = performanceMonitor.endTimer(`${componentName}_dataLoad`);
    performanceMonitor.recordDataLoadTime(componentName, loadTime);
  };

  const recordCacheHit = () => {
    performanceMonitor.recordCacheHit();
  };

  const recordCacheMiss = () => {
    performanceMonitor.recordCacheMiss();
  };

  const recordError = () => {
    performanceMonitor.recordError();
  };

  return {
    startRender,
    endRender,
    startDataLoad,
    endDataLoad,
    recordCacheHit,
    recordCacheMiss,
    recordError,
  };
}

// Utility to measure function execution time
export function measureExecutionTime<T>(fn: () => T, operation: string): T {
  performanceMonitor.startTimer(operation);
  try {
    const result = fn();
    const duration = performanceMonitor.endTimer(operation);
    console.log(`${operation} took ${duration.toFixed(2)}ms`);
    return result;
  } catch (error) {
    performanceMonitor.endTimer(operation);
    performanceMonitor.recordError();
    throw error;
  }
}

// Utility to measure async function execution time
export async function measureAsyncExecutionTime<T>(fn: () => Promise<T>, operation: string): Promise<T> {
  performanceMonitor.startTimer(operation);
  try {
    const result = await fn();
    const duration = performanceMonitor.endTimer(operation);
    console.log(`${operation} took ${duration.toFixed(2)}ms`);
    return result;
  } catch (error) {
    performanceMonitor.endTimer(operation);
    performanceMonitor.recordError();
    throw error;
  }
} 