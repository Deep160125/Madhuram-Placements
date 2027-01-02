import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

let toastCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, variant = 'success', durationMs = 4200) => {
      if (!message) return;
      const id = ++toastCounter;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      if (durationMs > 0) {
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, durationMs);
      }
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {toasts.length > 0 && (
        <div className="toast-viewport" role="region" aria-label="Notifications">
          {toasts.map((t) => {
            const Icon =
              t.variant === 'error'
                ? AlertCircle
                : t.variant === 'info'
                  ? Info
                  : CheckCircle2;
            return (
              <div
                key={t.id}
                role={t.variant === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`toast-item toast-${t.variant}`}
              >
                <Icon size={17} className="toast-icon" />
                <span className="toast-text">{t.message}</span>
                <button
                  type="button"
                  className="toast-close"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Dismiss notification"
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      showToast: () => {},
      dismissToast: () => {},
    };
  }
  return ctx;
}
