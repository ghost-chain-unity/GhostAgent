import * as React from 'react';
import { CheckIcon } from '@heroicons/react/24/solid';
import { cn } from '../../lib/utils';

export interface Step {
  id: number;
  title: string;
  description?: string;
}

interface StepIndicatorProps {
  steps: Step[];
  currentStep: number;
  onStepClick?: (step: number) => void;
  className?: string;
  variant?: 'default' | 'brutal' | 'minimal';
}

function StepIndicator({
  steps,
  currentStep,
  onStepClick,
  className,
  variant = 'default',
}: StepIndicatorProps): JSX.Element {
  const isStepComplete = (stepId: number) => stepId < currentStep;
  const isStepCurrent = (stepId: number) => stepId === currentStep;
  const isStepClickable = (stepId: number) => stepId <= currentStep && onStepClick;

  if (variant === 'minimal') {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        {steps.map((step, index) => (
          <React.Fragment key={step.id}>
            <button
              type="button"
              onClick={() => isStepClickable(step.id) && onStepClick?.(step.id)}
              disabled={!isStepClickable(step.id)}
              className={cn(
                'h-2 rounded-full transition-all duration-300',
                isStepCurrent(step.id)
                  ? 'w-8 bg-neon-purple'
                  : isStepComplete(step.id)
                    ? 'w-2 bg-neon-purple/60'
                    : 'w-2 bg-muted-foreground/30',
                isStepClickable(step.id) && 'cursor-pointer hover:opacity-80'
              )}
              aria-label={`Step ${step.id}: ${step.title}`}
            />
          </React.Fragment>
        ))}
      </div>
    );
  }

  if (variant === 'brutal') {
    return (
      <div className={cn('flex items-center justify-between', className)}>
        {steps.map((step, index) => (
          <React.Fragment key={step.id}>
            <button
              type="button"
              onClick={() => isStepClickable(step.id) && onStepClick?.(step.id)}
              disabled={!isStepClickable(step.id)}
              className={cn(
                'flex flex-col items-center gap-2 group',
                isStepClickable(step.id) && 'cursor-pointer'
              )}
            >
              <div
                className={cn(
                  'relative flex h-12 w-12 items-center justify-center border-4 border-brutal-black transition-all duration-200',
                  isStepComplete(step.id)
                    ? 'bg-brutal-success text-white shadow-brutal-sm'
                    : isStepCurrent(step.id)
                      ? 'bg-brutal-yellow text-brutal-black shadow-brutal'
                      : 'bg-white text-muted-foreground',
                  isStepClickable(step.id) &&
                    !isStepCurrent(step.id) &&
                    'group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:shadow-brutal-hover'
                )}
              >
                {isStepComplete(step.id) ? (
                  <CheckIcon className="h-6 w-6" />
                ) : (
                  <span className="text-lg font-black">{step.id}</span>
                )}
              </div>
              <div className="text-center">
                <p
                  className={cn(
                    'text-sm font-bold uppercase tracking-wide',
                    isStepCurrent(step.id)
                      ? 'text-foreground'
                      : 'text-muted-foreground'
                  )}
                >
                  {step.title}
                </p>
                {step.description && (
                  <p className="text-xs text-muted-foreground mt-0.5 max-w-[100px]">
                    {step.description}
                  </p>
                )}
              </div>
            </button>

            {index < steps.length - 1 && (
              <div
                className={cn(
                  'flex-1 h-1 mx-4 border-2 border-brutal-black transition-all duration-300',
                  isStepComplete(step.id + 1) || isStepCurrent(step.id + 1)
                    ? 'bg-neon-purple'
                    : 'bg-muted'
                )}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    );
  }

  return (
    <div className={cn('flex items-center justify-between', className)}>
      {steps.map((step, index) => (
        <React.Fragment key={step.id}>
          <button
            type="button"
            onClick={() => isStepClickable(step.id) && onStepClick?.(step.id)}
            disabled={!isStepClickable(step.id)}
            className={cn(
              'flex flex-col items-center gap-2 group',
              isStepClickable(step.id) && 'cursor-pointer'
            )}
          >
            <div
              className={cn(
                'relative flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300',
                isStepComplete(step.id)
                  ? 'border-neon-purple bg-neon-purple text-white shadow-glow-purple'
                  : isStepCurrent(step.id)
                    ? 'border-neon-purple bg-neon-purple/10 text-neon-purple shadow-glow-purple'
                    : 'border-muted-foreground/30 bg-background text-muted-foreground',
                isStepClickable(step.id) &&
                  !isStepCurrent(step.id) &&
                  'group-hover:border-neon-purple/50 group-hover:bg-neon-purple/5'
              )}
            >
              {isStepComplete(step.id) ? (
                <CheckIcon className="h-5 w-5" />
              ) : (
                <span className="text-sm font-semibold">{step.id}</span>
              )}
            </div>
            <div className="text-center">
              <p
                className={cn(
                  'text-sm font-medium transition-colors',
                  isStepCurrent(step.id)
                    ? 'text-foreground'
                    : 'text-muted-foreground'
                )}
              >
                {step.title}
              </p>
              {step.description && (
                <p className="text-xs text-muted-foreground mt-0.5 max-w-[100px] hidden md:block">
                  {step.description}
                </p>
              )}
            </div>
          </button>

          {index < steps.length - 1 && (
            <div
              className={cn(
                'flex-1 h-0.5 mx-4 rounded-full transition-all duration-300',
                isStepComplete(step.id + 1) || isStepCurrent(step.id + 1)
                  ? 'bg-gradient-to-r from-neon-purple to-neon-blue'
                  : 'bg-muted-foreground/20'
              )}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

StepIndicator.displayName = 'StepIndicator';

export { StepIndicator };
