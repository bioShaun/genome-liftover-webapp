"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Languages, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { ConfigPanel } from "@/components/config-panel";
import { InputPanel } from "@/components/input-panel";
import { ResultsTable } from "@/components/results-table";
import {
  API_BASE_URL,
  formatChromForDisplay,
  parseInputLine,
  parseInputText,
  type AssembliesResponse,
  type AssemblyPair,
  type LiftoverResultItem,
  type SpeciesConfigMap,
} from "@/lib/liftover-types";

export function LiftoverWorkspace() {
  const { locale, t, toggleLocale } = useI18n();

  // State
  const [pairs, setPairs] = useState<AssemblyPair[]>([]);
  const [speciesConfig, setSpeciesConfig] = useState<SpeciesConfigMap>({});
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [selectedSpecies, setSelectedSpecies] = useState<string>("");
  const [selectedSource, setSelectedSource] = useState<string>("");
  const [selectedTarget, setSelectedTarget] = useState<string>("");

  const [inputText, setInputText] = useState("");
  const [isConverting, setIsConverting] = useState(false);
  const [results, setResults] = useState<LiftoverResultItem[] | null>(null);
  const [conversionPath, setConversionPath] = useState<string[] | null>(null);
  const loadFailedMessageRef = useRef(t.loadFailed);

  useEffect(() => {
    loadFailedMessageRef.current = t.loadFailed;
  }, [t.loadFailed]);

  // Initialization
  useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_BASE_URL}/assemblies`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Failed to load assemblies (${res.status})`);
        }
        return res.json();
      })
      .then((data: AssembliesResponse) => {
        setPairs(data.assemblies || []);
        setSpeciesConfig(data.species_config || {});
        setLoadingConfig(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error(err);
        setLoadError(true);
        toast.error(loadFailedMessageRef.current);
        setLoadingConfig(false);
      });
    return () => controller.abort();
  }, []);

  // Derived state for selectors
  const allSpecies = useMemo(() => Array.from(new Set(pairs.map((p) => p.species))), [pairs]);

  const availableSources = useMemo(() => {
    if (!selectedSpecies) return [];
    return Array.from(new Set(pairs.filter((p) => p.species === selectedSpecies).map((p) => p.source)));
  }, [pairs, selectedSpecies]);

  const availableTargets = useMemo(() => {
    if (!selectedSpecies || !selectedSource) return [];
    return Array.from(
      new Set(
        pairs.filter((p) => p.species === selectedSpecies && p.source === selectedSource).map((p) => p.target)
      )
    );
  }, [pairs, selectedSpecies, selectedSource]);

  const validParsedRowsCount = useMemo(() => {
    const lines = inputText.split("\n").map((l) => l.trim()).filter(Boolean);
    return lines.reduce((acc, line) => (parseInputLine(line) ? acc + 1 : acc), 0);
  }, [inputText]);

  // Handlers
  const handleSpeciesChange = (val: string) => {
    setSelectedSpecies(val);
    setSelectedSource("");
    setSelectedTarget("");
  };

  const handleSourceChange = (val: string) => {
    setSelectedSource(val);
    setSelectedTarget("");
  };

  const handleTargetChange = (val: string) => {
    setSelectedTarget(val);
  };

  const handleConvert = async () => {
    if (!selectedSpecies || !selectedSource || !selectedTarget) {
      toast.error(t.selectRequired);
      return;
    }

    const coordinates = parseInputText(inputText);
    if (coordinates.length === 0) {
      toast.error(t.noValidCoords);
      return;
    }
    if (coordinates.length > 1000) {
      toast.error(t.maxCoords);
      return;
    }

    setIsConverting(true);
    setResults(null);
    setConversionPath(null);

    try {
      const res = await fetch(`${API_BASE_URL}/liftover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          species: selectedSpecies,
          source: selectedSource,
          target: selectedTarget,
          coordinates,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.detail?.error || t.convertError);
      }

      setResults(data.results || []);
      setConversionPath(data.path || null);
      toast.success(t.convertSuccess(data.results.length));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t.convertError);
    } finally {
      setIsConverting(false);
    }
  };

  const buildTsvContent = () => {
    if (!results) return "";
    const header = "Input_Genome\tInput_Chrom\tInput_Start\tInput_End\tOutput_Genome\tOutput_Chrom\tOutput_Start\tOutput_End\tError\n";
    const rows = results
      .map((r) => {
        const formattedInputChrom = formatChromForDisplay(selectedSpecies, r.input.chrom, speciesConfig);
        if (r.success && r.output) {
          const formattedOutputChrom = formatChromForDisplay(selectedSpecies, r.output.chrom, speciesConfig);
          return `${selectedSource}\t${formattedInputChrom}\t${r.input.start}\t${r.input.end}\t${selectedTarget}\t${formattedOutputChrom}\t${r.output.start}\t${r.output.end}`;
        }
        return `${selectedSource}\t${formattedInputChrom}\t${r.input.start}\t${r.input.end}\t\tUnmapped\t-\t-\t${r.error || ""}`;
      })
      .join("\n");
    return header + rows;
  };

  const copyToClipboard = () => {
    if (!results) return;
    navigator.clipboard.writeText(buildTsvContent());
    toast.success(t.copiedClipboard);
  };

  const handleDownload = () => {
    if (!results) return;
    const blob = new Blob([buildTsvContent()], { type: "text/tab-separated-values" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "liftover_results.tsv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start w-full max-w-[1400px] mx-auto p-4 md:p-8">
      {/* Left Column: Input & Configuration */}
      <div className="lg:col-span-4 space-y-8">
        <div className="space-y-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-light tracking-tight text-primary mb-2 whitespace-nowrap" style={{ fontFamily: "ui-serif, Georgia, Cambria, Times New Roman, Times, serif" }}>
              {t.title}
            </h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {t.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Link href="/about">
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <BookOpen className="w-4 h-4 mr-1" />
                {t.aboutLink}
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              onClick={toggleLocale}
              title={locale === "en" ? "切换到中文" : "Switch to English"}
            >
              <Languages className="w-4 h-4 mr-1" />
              {locale === "en" ? "中文" : "EN"}
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <ConfigPanel
            loadingConfig={loadingConfig}
            loadError={loadError}
            allSpecies={allSpecies}
            availableSources={availableSources}
            availableTargets={availableTargets}
            selectedSpecies={selectedSpecies}
            selectedSource={selectedSource}
            selectedTarget={selectedTarget}
            onSpeciesChange={handleSpeciesChange}
            onSourceChange={handleSourceChange}
            onTargetChange={handleTargetChange}
          />

          <InputPanel
            inputText={inputText}
            onInputChange={setInputText}
            validCount={validParsedRowsCount}
            isConverting={isConverting}
            canConvert={!isConverting && !!inputText.trim() && !!selectedTarget}
            onConvert={handleConvert}
          />
        </div>
      </div>

      {/* Right Column: Results Table */}
      <ResultsTable
        results={results}
        conversionPath={conversionPath}
        species={selectedSpecies}
        speciesConfig={speciesConfig}
        sourceGenome={selectedSource}
        targetGenome={selectedTarget}
        onCopy={copyToClipboard}
        onDownload={handleDownload}
      />
    </div>
  );
}
