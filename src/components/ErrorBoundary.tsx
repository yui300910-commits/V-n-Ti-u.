import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Đã xảy ra sự cố không mong muốn.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F9F7F4] text-[#181615] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E5E0D8] p-8">
            <p className="text-xs font-medium text-[#7C2332] mb-2">Thông báo hệ thống</p>
            <h1 className="font-display text-2xl font-semibold mb-3">
              Không thể hiển thị trang này
            </h1>
            <p className="text-sm text-[#66605A] leading-relaxed mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] transition-colors cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
