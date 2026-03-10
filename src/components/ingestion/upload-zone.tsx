"use client";

import { useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileSpreadsheet, Loader2, CheckCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type UploadState = "idle" | "dragover" | "uploading" | "success" | "error";

interface UploadZoneProps {
  onFileSelect: (file: File) => void;
  state?: UploadState;
  progress?: number;
  disabled?: boolean;
}

export function UploadZone({
  onFileSelect,
  state: controlledState,
  progress: controlledProgress = 0,
  disabled,
}: UploadZoneProps) {
  const [internalState, setInternalState] = useState<UploadState>("idle");
  const [internalProgress, setInternalProgress] = useState(0);
  const state = controlledState ?? internalState;
  const progress = controlledProgress ?? internalProgress;

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (disabled) return;
      setInternalState("idle");
      const file = e.dataTransfer.files[0];
      if (file) onFileSelect(file);
    },
    [onFileSelect, disabled]
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (disabled) return;
      setInternalState("dragover");
    },
    [disabled]
  );

  const handleDragLeave = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setInternalState("idle");
    },
    []
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelect(file);
    e.target.value = "";
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && !disabled && document.querySelector<HTMLInputElement>('input[type="file"]')?.click()}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={cn(
        "relative flex min-h-[220px] flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors",
        state === "dragover" && "border-primary bg-primary/5",
        state === "idle" && "border-muted-foreground/25 hover:border-muted-foreground/40",
        state === "uploading" && "border-primary/50",
        state === "success" && "border-green-500/50 bg-green-500/5",
        state === "error" && "border-destructive/50 bg-destructive/5"
      )}
    >
      <input
        type="file"
        accept=".xlsx,.xls,.csv,.pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv,application/pdf"
        onChange={handleInputChange}
        className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
        disabled={disabled}
      />
      <AnimatePresence mode="wait">
        {state === "idle" && (
          <motion.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3"
          >
            <div className="rounded-full bg-muted p-4">
              <Upload className="h-8 w-8 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium">Trascina un file qui</p>
              <p className="text-sm text-muted-foreground">
                oppure clicca per selezionare
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              Excel (.xlsx, .xls), CSV, PDF
            </p>
          </motion.div>
        )}
        {state === "dragover" && (
          <motion.div
            key="dragover"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3"
          >
            <FileSpreadsheet className="h-12 w-12 text-primary" />
            <p className="font-medium text-primary">Rilascia il file</p>
          </motion.div>
        )}
        {state === "uploading" && (
          <motion.div
            key="uploading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-4"
          >
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="font-medium">Elaborazione in corso...</p>
            <div className="h-2 w-48 overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full bg-primary"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.2 }}
              />
            </div>
          </motion.div>
        )}
        {state === "success" && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3"
          >
            <CheckCircle className="h-12 w-12 text-green-600 dark:text-green-400" />
            <p className="font-medium text-green-600 dark:text-green-400">
              Caricamento completato
            </p>
          </motion.div>
        )}
        {state === "error" && (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3"
          >
            <XCircle className="h-12 w-12 text-destructive" />
            <p className="font-medium text-destructive">Errore</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
