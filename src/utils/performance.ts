// ===== PERFORMANCE MONITORING UTILITY =====

import React, { useEffect } from 'react';

interface PerformanceMetric {
  name: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  metadata?: Record<string, any>;
}

interface CacheMetric {
  type: 'hit' | 'miss' | 'expired';
  key: string;
  timestamp: number;
  ttl?: number;
}

interface ApiMetric {
  endpoint: string;
  method: string;
  duration: number;
  status: 'success' | 'error';
  timestamp: number;
  metadata?: Record<string, any>;
}

class PerformanceMonitor {
  private metrics: Map<string, PerformanceMetric> = new Map();
  private cacheMetrics: CacheMetric[] = [];
  private apiMetrics: ApiMetric[] = [];
  private isEnabled: boolean = process.env.NODE_ENV === 'development';

  // ===== TIMING FUNCTIONS =====
  startTimer(name: string, metadata?: Record<string, any>): string {
    if (!this.isEnabled) return name;
    
    const metric: PerformanceMetric = {
      name,
      startTime: performance.now(),
      metadata,
    };
    
    this.metrics.set(name, metric);
    return name;
  }

  endTimer(name: string): number | null {
    if (!this.isEnabled) return null;
    
    const metric = this.metrics.get(name);
    if (!metric) return null;
    
    metric.endTime = performance.now();
    metric.duration = metric.endTime - metric.startTime;
    
    console.debug(`[Performance] ${name}: ${metric.duration.toFixed(2)}ms`, metric.metadata);
    return metric.duration;
  }

  // ===== CACHE MONITORING =====
  recordCacheHit(key: string, type: string, ttl?: number): void {
    if (!this.isEnabled) return;
    
    this.cacheMetrics.push({
      type: 'hit',
      key,
      timestamp: Date.now(),
      ttl,
    });
    
    console.debug(`[Cache] HIT: ${type}/${key}`);
  }

  recordCacheMiss(key: string, type: string): void {
    if (!this.isEnabled) return;
    
    this.cacheMetrics.push({
      type: 'miss',
      key,
      timestamp: Date.now(),
    });
    
    console.debug(`[Cache] MISS: ${type}/${key}`);
  }

  recordCacheExpired(key: string, type: string, ttl?: number): void {
    if (!this.isEnabled) return;
    
    this.cacheMetrics.push({
      type: 'expired',
      key,
      timestamp: Date.now(),
      ttl,
    });
    
    console.debug(`[Cache] EXPIRED: ${type}/${key}`);
  }

  // ===== API MONITORING =====
  recordApiCall(endpoint: string, method: string, duration: number, status: 'success' | 'error', metadata?: Record<string, any>): void {
    if (!this.isEnabled) return;
    
    this.apiMetrics.push({
      endpoint,
      method,
      duration,
      status,
      timestamp: Date.now(),
      metadata,
    });
    
    const statusColor = status === 'success' ? 'green' : 'red';
    console.debug(`[API] ${method} ${endpoint}: ${duration.toFixed(2)}ms (${status})`, metadata);
  }

  // ===== ANALYTICS =====
  getCacheStats(): {
    hits: number;
    misses: number;
    expired: number;
    hitRate: number;
    averageTTL: number;
  } {
    const hits = this.cacheMetrics.filter(m => m.type === 'hit').length;
    const misses = this.cacheMetrics.filter(m => m.type === 'miss').length;
    const expired = this.cacheMetrics.filter(m => m.type === 'expired').length;
    const total = hits + misses + expired;
    const hitRate = total > 0 ? (hits / total) * 100 : 0;
    
    const ttlValues = this.cacheMetrics
      .filter(m => m.ttl)
      .map(m => m.ttl!);
    const averageTTL = ttlValues.length > 0 
      ? ttlValues.reduce((sum, ttl) => sum + ttl, 0) / ttlValues.length 
      : 0;
    
    return {
      hits,
      misses,
      expired,
      hitRate,
      averageTTL,
    };
  }

  getApiStats(): {
    totalCalls: number;
    averageDuration: number;
    successRate: number;
    slowestEndpoint: string;
    fastestEndpoint: string;
  } {
    if (this.apiMetrics.length === 0) {
      return {
        totalCalls: 0,
        averageDuration: 0,
        successRate: 0,
        slowestEndpoint: '',
        fastestEndpoint: '',
      };
    }
    
    const totalCalls = this.apiMetrics.length;
    const averageDuration = this.apiMetrics.reduce((sum, m) => sum + m.duration, 0) / totalCalls;
    const successRate = (this.apiMetrics.filter(m => m.status === 'success').length / totalCalls) * 100;
    
    const slowest = this.apiMetrics.reduce((slowest, current) => 
      current.duration > slowest.duration ? current : slowest
    );
    const fastest = this.apiMetrics.reduce((fastest, current) => 
      current.duration < fastest.duration ? current : fastest
    );
    
    return {
      totalCalls,
      averageDuration,
      successRate,
      slowestEndpoint: slowest.endpoint,
      fastestEndpoint: fastest.endpoint,
    };
  }

  // ===== REPORTING =====
  generateReport(this: PerformanceMonitor): {
    cache: ReturnType<PerformanceMonitor['getCacheStats']>;
    api: ReturnType<PerformanceMonitor['getApiStats']>;
    recommendations: string[];
  } {
    const cacheStats = this.getCacheStats();
    const apiStats = this.getApiStats();
    const recommendations: string[] = [];
    
    // Cache recommendations
    if (cacheStats.hitRate < 50) {
      recommendations.push('Consider increasing cache TTL or implementing more aggressive caching');
    }
    if (cacheStats.expired > cacheStats.hits) {
      recommendations.push('Cache TTL might be too short, consider increasing it');
    }
    
    // API recommendations
    if (apiStats.averageDuration > 1000) {
      recommendations.push('API calls are slow, consider implementing request caching or optimization');
    }
    if (apiStats.successRate < 95) {
      recommendations.push('API error rate is high, investigate server issues');
    }
    
    return {
      cache: cacheStats,
      api: apiStats,
      recommendations,
    };
  }

  // ===== UTILITY =====
  clear(): void {
    this.metrics.clear();
    this.cacheMetrics = [];
    this.apiMetrics = [];
  }

  enable(): void {
    this.isEnabled = true;
  }

  disable(): void {
    this.isEnabled = false;
  }
}

// ===== SINGLETON INSTANCE =====
export const performanceMonitor = new PerformanceMonitor();

// ===== HOOKS FOR REACT COMPONENTS =====
export const usePerformanceMonitor = () => {
  return {
    startTimer: performanceMonitor.startTimer.bind(performanceMonitor),
    endTimer: performanceMonitor.endTimer.bind(performanceMonitor),
    recordCacheHit: performanceMonitor.recordCacheHit.bind(performanceMonitor),
    recordCacheMiss: performanceMonitor.recordCacheMiss.bind(performanceMonitor),
    recordCacheExpired: performanceMonitor.recordCacheExpired.bind(performanceMonitor),
    recordApiCall: performanceMonitor.recordApiCall.bind(performanceMonitor),
    getStats: () => performanceMonitor.generateReport(),
  };
};

// ===== HIGHER-ORDER COMPONENT FOR PERFORMANCE TRACKING =====
export function withPerformanceTracking<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  componentName: string
) {
  return function PerformanceTrackedComponent(props: P) {
    useEffect(() => {
      const timerName = `${componentName}_mount`;
      performanceMonitor.startTimer(timerName);
      return () => {
        performanceMonitor.endTimer(timerName);
      };
    }, []);
    return React.createElement(WrappedComponent, props);
  };
}

// ===== DECORATOR FOR API CALLS =====
export const trackApiCall = (endpoint: string, method: string) => {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;
    descriptor.value = async function (this: any, ...args: any[]) {
      const startTime = performance.now();
      try {
        const result = await originalMethod.apply(this, args);
        const duration = performance.now() - startTime;
        performanceMonitor.recordApiCall(endpoint, method, duration, 'success');
        return result;
      } catch (error) {
        const duration = performance.now() - startTime;
        let errorMessage = 'Unknown error';
        if (error && typeof error === 'object' && 'message' in error) {
          errorMessage = (error as any).message;
        }
        performanceMonitor.recordApiCall(endpoint, method, duration, 'error', { error: errorMessage });
        throw error;
      }
    };
    return descriptor;
  };
}; 