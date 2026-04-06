"use client";

import React from "react";
import { Dna, UploadCloud, Copy, Download, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { formatChromForDisplay, type LiftoverResultItem, type SpeciesConfigMap } from "@/lib/liftover-types";

interface ResultsTableProps {
  results: LiftoverResultItem[] | null;
  conversionPath: string[] | null;
  species: string;
  speciesConfig: SpeciesConfigMap;
  sourceGenome: string;
  targetGenome: string;
  onCopy: () => void;
  onDownload: () => void;
}

export function ResultsTable({ results, conversionPath, species, speciesConfig, sourceGenome, targetGenome, onCopy, onDownload }: ResultsTableProps) {
  const { t } = useI18n();
  const isMultiHop = conversionPath && conversionPath.length > 2;

  return (
    <div className="lg:col-span-8 flex flex-col h-[calc(100vh-4rem)]">
      <div className="flex-1 border border-border/80 rounded-md bg-white overflow-hidden flex flex-col shadow-sm">
        <div className="px-4 py-3 border-b border-border/60 bg-slate-50/50 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Dna className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold tracking-wide text-foreground">{t.analysisOutput}</h2>
            {results && (
              <Badge variant="secondary" className="ml-2 bg-primary/10 text-primary hover:bg-primary/15 border-0 font-mono font-medium rounded-sm">
                n={results.length}
              </Badge>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs font-medium border-border/60"
              onClick={onCopy}
              disabled={!results}
            >
              <Copy className="w-3.5 h-3.5 mr-2" /> {t.copyTsv}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs font-medium border-border/60"
              onClick={onDownload}
              disabled={!results}
            >
              <Download className="w-3.5 h-3.5 mr-2" /> {t.downloadTsv}
            </Button>
          </div>
        </div>

        {results && isMultiHop && (
          <div className="px-4 py-2 border-b border-border/60 bg-amber-50/50 flex items-center gap-2 text-xs text-amber-700">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {t.indirectConversion}: {conversionPath.join(" → ")}
            </span>
          </div>
        )}

        {!results ? (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground/60 p-8 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mb-2">
              <UploadCloud className="w-6 h-6 text-slate-300" />
            </div>
            <p className="text-sm">{t.awaitingTitle}</p>
            <p className="text-xs max-w-sm">{t.awaitingSubtitle}</p>
          </div>
        ) : (
          <ScrollArea className="flex-1 w-full relative">
            <Table>
              <TableHeader className="bg-white sticky top-0 z-10 shadow-[0_1px_0_hsl(var(--border))]">
                <TableRow className="hover:bg-transparent border-none">
                  <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{t.inputGenome}</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{t.inputRegion}</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-semibold w-[60px]">{t.status}</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{t.outputGenome}</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{t.mappedOutput}</TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-muted-foreground font-semibold text-right">{t.detailsError}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((res, i) => (
                  <TableRow
                    key={i}
                    className={`
                      border-b border-border/40 font-mono text-[13px] 
                      ${!res.success ? "opacity-60 bg-slate-50/50" : ""}
                    `}
                  >
                    <TableCell className="py-2.5">
                      <span className="text-muted-foreground text-xs">{sourceGenome}</span>
                    </TableCell>
                    <TableCell className="py-2.5">
                      <span className="text-foreground/90 font-medium">
                        {formatChromForDisplay(species, res.input.chrom, speciesConfig)}:{res.input.start}{res.input.start !== res.input.end ? `-${res.input.end}` : ""}
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5">
                      {res.success ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-rose-500/80" />
                      )}
                    </TableCell>
                    <TableCell className="py-2.5">
                      <span className="text-muted-foreground text-xs">{res.success ? targetGenome : "—"}</span>
                    </TableCell>
                    <TableCell className="py-2.5">
                      {res.success && res.output ? (
                        <span className="text-primary font-bold">
                          {formatChromForDisplay(species, res.output.chrom, speciesConfig)}:{res.output.start}{res.output.start !== res.output.end ? `-${res.output.end}` : ""}
                        </span>
                      ) : (
                        <span className="text-muted-foreground italic">—</span>
                      )}
                    </TableCell>
                    <TableCell className="py-2.5 text-right text-xs">
                      {!res.success && res.error ? (
                        <span className="text-rose-600/80 line-clamp-1" title={res.error}>
                          {res.error}
                        </span>
                      ) : (
                        <span className="text-emerald-600/70">{t.mappedFlawlessly}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </div>
    </div>
  );
}
