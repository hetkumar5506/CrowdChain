"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, ShieldCheck, AlarmCheck, Link, X } from "reicon-react";

export type ToastType = "success" | "error" | "info" | "loading";

export interface ToastAction {
  label: string;
  url?: string;
  onClick?: () => void;
}

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  action?: ToastAction;
  duration?: number;
}

interface ToastContextType {
  toasts: ToastItem[];
  toast: {
    add: (options: Omit<ToastItem, "id">) => string;
    success: (message: string, options?: Partial<Omit<ToastItem, "id" | "message" | "type">>) => string;
    error: (message: string, options?: Partial<Omit<ToastItem, "id" | "message" | "type">>) => string;
    info: (message: string, options?: Partial<Omit<ToastItem, "id" | "message" | "type">>) => string;
    loading: (message: string, options?: Partial<Omit<ToastItem, "id" | "message" | "type">>) => string;
    dismiss: (id: string) => void;
  };
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const add = useCallback(
    ({ type, title, message, action, duration = 5000 }: Omit<ToastItem, "id">) => {
      const id = Math.random().toString(36).substring(2, 9);
      const newToast: ToastItem = { id, type, title, message, action, duration };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0 && type !== "loading") {
        setTimeout(() => {
          dismiss(id);
        }, duration);
      }

      return id;
    },
    [dismiss]
  );

  const success = useCallback(
    (message: string, options?: Partial<Omit<ToastItem, "id" | "message" | "type">>) => {
      return add({ type: "success", message, ...options });
    },
    [add]
  );

  const error = useCallback(
    (message: string, options?: Partial<Omit<ToastItem, "id" | "message" | "type">>) => {
      return add({ type: "error", message, ...options });
    },
    [add]
  );

  const info = useCallback(
    (message: string, options?: Partial<Omit<ToastItem, "id" | "message" | "type">>) => {
      return add({ type: "info", message, ...options });
    },
    [add]
  );

  const loading = useCallback(
    (message: string, options?: Partial<Omit<ToastItem, "id" | "message" | "type">>) => {
      return add({ type: "loading", message, duration: 0, ...options });
    },
    [add]
  );

  return (
    <ToastContext.Provider value={{ toasts, toast: { add, success, error, info, loading, dismiss } }}>
      {children}
      <ToasterContainer toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context.toast;
}

function ToasterContainer({
  toasts,
  dismiss,
}: {
  toasts: ToastItem[];
  dismiss: (id: string) => void;
}) {
  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 left-0 right-0 sm:left-auto sm:right-5 mx-auto sm:mx-0 z-50 flex flex-col items-center sm:items-end gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence mode="sync">
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.92, transition: { duration: 0.15 } }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className={`pointer-events-auto toast-card toast-${t.type}`}
          >
            <div className="toast-icon">
              {t.type === "success" && <CheckCircle size={16} />}
              {t.type === "error" && <ShieldCheck size={16} />}
              {t.type === "info" && <AlarmCheck size={16} />}
              {t.type === "loading" && (
                <div className="toast-spinner" />
              )}
            </div>

            <div className="toast-content">
              {t.title && <div className="toast-title">{t.title}</div>}
              <div className="toast-message">{t.message}</div>
              {t.action && (
                <div className="toast-action-wrap">
                  {t.action.url ? (
                    <a
                      href={t.action.url}
                      target="_blank"
                      rel="noreferrer"
                      className="toast-action-link"
                    >
                      <span>{t.action.label}</span>
                      <Link size={11} />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={t.action.onClick}
                      className="toast-action-btn"
                    >
                      {t.action.label}
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="toast-close-btn"
              aria-label="Dismiss toast"
            >
              <X size={13} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
