import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';

interface AdminSearchBarProps {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  totalCount: number;
  filteredCount: number;
  rightSlot?: React.ReactNode;
}

export const AdminSearchBar: React.FC<AdminSearchBarProps> = ({
  value,
  onChange,
  placeholder,
  totalCount,
  filteredCount,
  rightSlot,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="relative flex-1 min-w-0">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-9 pr-9 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1F4D]/25 focus:border-[#0B1F4D] text-slate-900 placeholder:text-slate-400"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
        <span className="text-xs font-mono text-slate-500 tabular-nums whitespace-nowrap">
          Showing <strong className="text-slate-900">{filteredCount}</strong> of{' '}
          <strong className="text-slate-900">{totalCount}</strong>
        </span>
        {rightSlot}
      </div>
    </div>
  );
};

interface AdminSubjectHeaderProps {
  subjectGroup: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}

export const AdminSubjectHeader: React.FC<AdminSubjectHeaderProps> = ({
  subjectGroup,
  title,
  description,
  actions,
}) => (
  <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div className="min-w-0">
      <span className="block text-[11px] font-mono uppercase tracking-[0.14em] text-blue-700 font-semibold">
        {subjectGroup}
      </span>
      <h2 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
        {title}
      </h2>
      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{description}</p>
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
    )}
  </div>
);

export const ChatUserAvatar: React.FC<{
  photoUrl?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'student' | 'admin';
}> = ({ photoUrl, name, size = 'md', tone = 'student' }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  const sizeClass =
    size === 'sm'
      ? 'w-6 h-6 text-[10px]'
      : size === 'lg'
      ? 'w-10 h-10 text-sm'
      : 'w-9 h-9 text-xs';

  const initial = (name || 'S').trim().charAt(0).toUpperCase() || 'S';

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-full object-cover border border-slate-200 bg-slate-100 shrink-0`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} rounded-full font-bold inline-flex items-center justify-center shrink-0 border ${
        tone === 'admin'
          ? 'bg-[#0B1F4D] text-white border-[#0B1F4D]'
          : 'bg-blue-100 text-[#0B1F4D] border-blue-200'
      }`}
    >
      {initial}
    </span>
  );
};
