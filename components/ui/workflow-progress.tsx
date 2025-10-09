'use client';

import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

interface WorkflowProgressProps {
  currentStep: number;
  steps: string[];
  className?: string;
}

export function WorkflowProgress({ currentStep, steps, className }: WorkflowProgressProps) {
  return (
    <div className={cn('w-full max-w-4xl mx-auto mb-8', className)}>
      <div className="flex items-center justify-between">
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isCurrent = stepNumber === currentStep;
          const isUpcoming = stepNumber > currentStep;

          return (
            <div key={stepNumber} className="flex items-center flex-1">
              {/* Step Circle */}
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-300',
                    {
                      'bg-green-500 text-white': isCompleted,
                      'bg-blue-500 text-white ring-4 ring-blue-200': isCurrent,
                      'bg-gray-200 text-gray-500': isUpcoming,
                    }
                  )}
                >
                  {isCompleted ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    stepNumber
                  )}
                </div>
                
                {/* Step Label */}
                <div className="mt-2 text-center">
                  <p
                    className={cn(
                      'text-xs font-medium transition-colors duration-300',
                      {
                        'text-green-600': isCompleted,
                        'text-blue-600': isCurrent,
                        'text-gray-400': isUpcoming,
                      }
                    )}
                  >
                    {step}
                  </p>
                </div>
              </div>

              {/* Connector Line */}
              {index < steps.length - 1 && (
                <div className="flex-1 mx-4">
                  <div
                    className={cn(
                      'h-0.5 transition-colors duration-300',
                      {
                        'bg-green-500': stepNumber < currentStep,
                        'bg-gray-200': stepNumber >= currentStep,
                      }
                    )}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}