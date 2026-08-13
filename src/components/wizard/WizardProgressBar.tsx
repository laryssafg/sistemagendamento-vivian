import React from 'react';
import { Check } from 'lucide-react';

interface WizardProgressBarProps {
  currentStep: number;
  totalSteps: number;
  steps: string[];
  onStepClick?: (stepNumber: number) => void;
}

export const WizardProgressBar: React.FC<WizardProgressBarProps> = ({
  currentStep,
  steps,
  onStepClick,
}) => {
  return (
    <div className="w-full bg-white/40 backdrop-blur-xl border-b border-white/60 py-4 px-4 sm:px-8 shadow-2xs sticky top-[73px] z-20">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between relative">
          {/* Linha de progresso no fundo */}
          <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-white/60 w-full -z-0" />
          <div
            className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-[#8B5E5E] transition-all duration-300 -z-0"
            style={{
              width: `${((currentStep - 1) / (steps.length - 1)) * 100}%`,
            }}
          />

          {steps.map((label, index) => {
            const stepNumber = index + 1;
            const isCompleted = stepNumber < currentStep;
            const isCurrent = stepNumber === currentStep;
            const isClickable = stepNumber < currentStep;

            return (
              <div
                key={label}
                className="flex flex-col items-center relative z-10 group"
              >
                <button
                  type="button"
                  onClick={() => isClickable && onStepClick?.(stepNumber)}
                  disabled={!isClickable}
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-xs sm:text-sm font-semibold transition-all duration-200 ${
                    isCompleted
                      ? 'bg-[#8B5E5E] text-white shadow-xs cursor-pointer hover:bg-[#7A5050]'
                      : isCurrent
                      ? 'bg-white border-2 border-[#8B5E5E] text-[#8B5E5E] shadow-sm ring-4 ring-[#E8C1C1]/30 font-bold'
                      : 'bg-white/60 text-[#A68A8A] border border-white/80 cursor-not-allowed backdrop-blur-xs'
                  }`}
                >
                  {isCompleted ? <Check className="w-4 h-4 stroke-[3]" /> : stepNumber}
                </button>
                <span
                  className={`text-[10px] sm:text-xs font-medium mt-1.5 hidden sm:block ${
                    isCurrent
                      ? 'text-[#8B5E5E] font-bold'
                      : isCompleted
                      ? 'text-[#5D4037]'
                      : 'text-[#A68A8A]'
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
