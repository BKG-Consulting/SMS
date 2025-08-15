import React from 'react';
import { CheckCircle, Circle, Loader2 } from 'lucide-react';

interface ProgressStep {
  id: string;
  label: string;
  status: 'pending' | 'loading' | 'completed' | 'error';
}

interface ProgressIndicatorProps {
  steps: ProgressStep[];
  currentStep?: string;
  className?: string;
}

export function ProgressIndicator({ steps, currentStep, className = '' }: ProgressIndicatorProps) {
  return (
    <div className={`space-y-3 ${className}`}>
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center gap-3">
          <div className="flex-shrink-0">
            {step.status === 'completed' && (
              <CheckCircle className="h-5 w-5 text-green-600" />
            )}
            {step.status === 'loading' && (
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            )}
            {step.status === 'pending' && (
              <Circle className="h-5 w-5 text-gray-400" />
            )}
            {step.status === 'error' && (
              <Circle className="h-5 w-5 text-red-600" />
            )}
          </div>
          <div className="flex-1">
            <p className={`text-sm font-medium ${
              step.status === 'completed' ? 'text-green-600' :
              step.status === 'loading' ? 'text-blue-600' :
              step.status === 'error' ? 'text-red-600' :
              'text-gray-500'
            }`}>
              {step.label}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
} 