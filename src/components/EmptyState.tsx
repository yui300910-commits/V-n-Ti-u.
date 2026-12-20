import React from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="bg-white border border-[#E5E0D8] px-6 py-14 text-center">
      <h3 className="font-display text-lg font-medium text-[#181615] mb-2">{title}</h3>
      <p className="text-sm text-[#66605A] max-w-md mx-auto leading-relaxed mb-5">
        {description}
      </p>
      {action}
    </div>
  );
}

export function AdminLockBanner({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white border border-[#E5E0D8] px-6 py-14 text-center">
      <p className="text-xs font-medium text-[#7C2332] mb-2">Khu vực giới hạn</p>
      <h2 className="font-display text-2xl font-semibold text-[#181615] mb-3">{title}</h2>
      <p className="text-sm text-[#66605A] max-w-lg mx-auto leading-relaxed">
        {description}
      </p>
    </div>
  );
}
