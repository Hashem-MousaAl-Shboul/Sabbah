import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { recordError } from '@/utils/observability';
import { isDynamicImportError } from '@/utils/lazyImport';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onResetRoute?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  isModuleLoadError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, isModuleLoadError: false };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      isModuleLoadError: isDynamicImportError(error),
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    recordError('ui', 'error_boundary_caught', error, {
      componentStackLength: info.componentStack?.length ?? 0,
    });
    if (import.meta.env.DEV) {
      console.error('App ErrorBoundary caught error:', error);
    }
  }

  private handleRecover = () => {
    if (this.state.isModuleLoadError && typeof window !== 'undefined') {
      window.location.reload();
      return;
    }
    this.setState({ hasError: false, isModuleLoadError: false });
    if (this.props.onResetRoute) {
      this.props.onResetRoute();
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isRTL =
      typeof document !== 'undefined' ? document.documentElement.dir !== 'ltr' : true;

    return (
      <div
        dir={isRTL ? 'rtl' : 'ltr'}
        className="min-h-dvh w-full flex items-center justify-center p-6 bg-[#111622] text-white"
      >
        <div className="w-full max-w-md rounded-3xl border border-[#D4A853]/35 bg-[#1B2233] p-6 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D4A853]/15 text-[#D4A853] flex items-center justify-center">
            <AlertTriangle size={28} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-extrabold">
              {isRTL ? 'حدث خطأ غير متوقع في عرض هذه الصفحة' : 'Something went wrong'}
            </h2>
            <p className="text-xs text-white/75 leading-relaxed">
              {isRTL
                ? 'تم حفظ بياناتك وأذكارك بأمان. يمكنك العودة أو إعادة تحميل الشاشة للمتابعة.'
                : 'Your saved data is safe. Tap below to reload this view and continue.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleRecover}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#D4A853] text-[#12181B] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw size={15} />
              <span>{isRTL ? 'إعادة المحاولة' : 'Reload View'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
