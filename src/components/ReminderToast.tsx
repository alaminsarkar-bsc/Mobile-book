import React from 'react';
import { ArrowRight, BellRing, BookOpen, X } from 'lucide-react';
import type { ReminderTargetView } from '../types/bookStore';

export interface ActiveReminderToast {
  id: string;
  title: string;
  body: string;
  targetView: ReminderTargetView;
  ctaLabel: string;
}

interface ReminderToastProps {
  reminder: ActiveReminderToast | null;
  onAction: (targetView: ReminderTargetView) => void;
  onDismiss: () => void;
}

export const ReminderToast: React.FC<ReminderToastProps> = ({
  reminder,
  onAction,
  onDismiss,
}) => {
  if (!reminder) return null;

  const isReader = reminder.targetView === 'reader';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:w-[370px] z-[88] bg-white border border-emerald-200 rounded-2xl shadow-[0_18px_50px_-15px_rgba(11,31,77,0.35)] overflow-hidden"
    >
      <div className="h-1 bg-gradient-to-r from-[#0B1F4D] via-[#0F766E] to-amber-500" />
      <div className="p-4 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
          {isReader ? (
            <BookOpen className="w-5 h-5" />
          ) : (
            <BellRing className="w-5 h-5" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-[13px] font-bold text-[#0B1F4D] leading-snug pr-5">
            {reminder.title}
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            {reminder.body}
          </p>
          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAction(reminder.targetView)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B1F4D] hover:bg-[#132F73] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>{reminder.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="px-2.5 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 text-xs font-medium cursor-pointer"
            >
              পরে দেখব
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close reminder"
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
