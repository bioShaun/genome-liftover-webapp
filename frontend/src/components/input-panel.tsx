"use client";

import React, { useRef } from "react";
import { ArrowRight, RefreshCw, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

interface InputPanelProps {
  inputText: string;
  onInputChange: (text: string) => void;
  validCount: number;
  isConverting: boolean;
  canConvert: boolean;
  onConvert: () => void;
}

export function InputPanel({
  inputText,
  onInputChange,
  validCount,
  isConverting,
  canConvert,
  onConvert,
}: InputPanelProps) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error(t.fileTooLarge);
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result;
      if (typeof text === "string") {
        onInputChange(text);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-end mb-1">
        <label className="text-xs font-semibold uppercase tracking-widest text-primary/80">
          {t.dataInput}
        </label>
        <span className="text-[10px] text-muted-foreground whitespace-nowrap">
          {t.validSegments(validCount)}
        </span>
      </div>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {t.supportedFormats}
      </p>

      <Textarea
        className="min-h-[250px] font-mono text-[13px] bg-slate-50/50 resize-y p-4 shadow-inner"
        placeholder={t.inputPlaceholder}
        value={inputText}
        onChange={(e) => onInputChange(e.target.value)}
        spellCheck={false}
      />

      <div className="flex gap-2 mt-4">
        <input
          ref={fileInputRef}
          type="file"
          accept=".bed,.txt,.tsv,.csv"
          className="hidden"
          onChange={handleFileUpload}
        />
        <Button
          variant="outline"
          size="sm"
          className="h-12 px-4 shrink-0"
          onClick={() => fileInputRef.current?.click()}
        >
          <UploadCloud className="w-4 h-4 mr-2" />
          {t.uploadFile}
        </Button>
        <Button
          className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground h-12 shadow-sm rounded flex items-center justify-center gap-2 transition-all"
          onClick={onConvert}
          disabled={!canConvert}
        >
          {isConverting ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" /> {t.translating}
            </>
          ) : (
            <>
              {t.executeLiftover} <ArrowRight className="w-4 h-4 ml-1" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
