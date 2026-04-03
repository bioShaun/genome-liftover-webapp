"use client";

import React from "react";
import { AlertCircle } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n";

interface ConfigPanelProps {
  loadingConfig: boolean;
  loadError: boolean;
  allSpecies: string[];
  availableSources: string[];
  availableTargets: string[];
  selectedSpecies: string;
  selectedSource: string;
  selectedTarget: string;
  onSpeciesChange: (val: string) => void;
  onSourceChange: (val: string) => void;
  onTargetChange: (val: string) => void;
}

export function ConfigPanel({
  loadingConfig,
  loadError,
  allSpecies,
  availableSources,
  availableTargets,
  selectedSpecies,
  selectedSource,
  selectedTarget,
  onSpeciesChange,
  onSourceChange,
  onTargetChange,
}: ConfigPanelProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-4 p-5 rounded-md border border-border/60 bg-muted/20">
      <h3 className="text-xs font-semibold uppercase tracking-widest text-primary/80 mb-3">
        {t.assemblyConfig}
      </h3>

      {loadError && (
        <div className="flex items-center gap-2 text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{t.loadFailed}</span>
        </div>
      )}

      {loadingConfig ? (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground/80">{t.species}</label>
            <Select value={selectedSpecies || null} onValueChange={(val: string | null) => onSpeciesChange(val ?? "")}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder={t.speciesPlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {allSpecies.map((sp) => (
                  <SelectItem key={sp} value={sp} className="capitalize">
                    {sp}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-4">
            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-foreground/80">{t.sourceBuild}</label>
              <Select key={`source-${selectedSpecies}`} disabled={!selectedSpecies} value={selectedSource || null} onValueChange={(val: string | null) => onSourceChange(val ?? "")}>
                <SelectTrigger className="bg-background w-full">
                  <SelectValue placeholder={t.sourcePlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {availableSources.map((src) => (
                    <SelectItem key={src} value={src}>{src}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 min-w-0">
              <label className="text-xs font-medium text-foreground/80">{t.targetBuild}</label>
              <Select key={`target-${selectedSource}`} disabled={!selectedSource} value={selectedTarget || null} onValueChange={(val: string | null) => onTargetChange(val ?? "")}>
                <SelectTrigger className="bg-background w-full">
                  <SelectValue placeholder={t.targetPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {availableTargets.map((tgt) => (
                    <SelectItem key={tgt} value={tgt}>{tgt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
