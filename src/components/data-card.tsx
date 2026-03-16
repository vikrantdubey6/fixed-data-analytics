import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Sparkles, CheckCircle, Info, Download, Bot } from 'lucide-react';
import type { CleanedData } from '@/types';
import { useMemo, useState } from 'react';
import { Button } from './ui/button';
import { refineData } from '@/app/actions';
import { Input } from './ui/input';
import { useToast } from '@/hooks/use-toast';
import { Separator } from './ui/separator';

type DataCardProps = {
  cleanedData: CleanedData;
  onDataRefined: (refinedData: CleanedData) => void;
};

function CsvDataTable({ csvData }: { csvData: string }) {
  const { headers, rows } = useMemo(() => {
    const lines = csvData.trim().split('\n');
    const headers = lines[0] ? lines[0].split(',') : [];
    const rows = lines.slice(1).map(line => line.split(','));
    return { headers, rows };
  }, [csvData]);

  if (headers.length === 0) {
    return (
      <ScrollArea className="h-64 w-full rounded-md border p-4 font-mono text-xs bg-muted/50">
        <pre>{csvData}</pre>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    );
  }

  return (
    <ScrollArea className="h-64 w-full rounded-md border">
      <Table className="font-mono text-xs">
        <TableHeader>
          <TableRow>
            {headers.map((header, index) => (
              <TableHead key={index} className="whitespace-nowrap">{header.trim()}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, rowIndex) => (
            <TableRow key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <TableCell key={cellIndex} className="whitespace-nowrap">{cell.trim()}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}

function RefineWithAI({ currentData, onDataRefined, suggestions }: { currentData: string, onDataRefined: (refinedData: CleanedData) => void, suggestions: string[] }) {
    const [command, setCommand] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const handleRefine = async () => {
        if (!command) return;
        setIsLoading(true);
        const result = await refineData(currentData, command);
        if (result.error) {
            toast({
                variant: 'destructive',
                title: 'Refinement Failed',
                description: result.error,
            });
        } else if (result.refinedData) {
            onDataRefined({
                data: result.refinedData,
                suggestions: [...suggestions, `Applied custom command: "${command}".`]
            });
            toast({
                title: 'Data Refined',
                description: 'Your cleaning command has been applied to the data.',
            });
            setCommand('');
        }
        setIsLoading(false);
    };

    return (
        <div className="space-y-2 pt-4">
            <h4 className="font-semibold text-sm flex items-center gap-2"><Bot className="h-5 w-5 text-accent"/> AI Cleaning Assistant</h4>
            <p className="text-xs text-muted-foreground">
                Give commands to clean the data. For example: "remove all rows where sales are zero" or "fill missing age values with 25".
            </p>
            <div className="flex gap-2">
                <Input 
                    placeholder="Type your cleaning command..." 
                    value={command} 
                    onChange={(e) => setCommand(e.target.value)} 
                    onKeyDown={(e) => e.key === 'Enter' && handleRefine()}
                />
                <Button onClick={handleRefine} disabled={isLoading || !command}>
                    {isLoading ? 'Refining...' : 'Refine'}
                </Button>
            </div>
        </div>
    );
}

export default function DataCard({ cleanedData, onDataRefined }: DataCardProps) {
  const handleDownload = () => {
    const blob = new Blob([cleanedData.data], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.href) {
      URL.revokeObjectURL(link.href);
    }
    link.href = URL.createObjectURL(blob);
    link.download = 'cleaned_data.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="lg:col-span-1">
      <CardHeader>
        <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" />
            <CardTitle>Smart Data Cleaning</CardTitle>
        </div>
        <CardDescription>AI-corrected data and improvement suggestions.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
            <div className="flex items-center justify-between mb-2">
                <div className='flex items-center gap-2'>
                    <h4 className="font-semibold text-sm">Cleaned Data</h4>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Info className="h-4 w-4 text-muted-foreground cursor-pointer" />
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>This table shows a preview of your cleaned data.</p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </div>
                <Button variant="outline" size="sm" onClick={handleDownload}>
                    <Download className="mr-2 h-4 w-4" />
                    Download CSV
                </Button>
            </div>
            <CsvDataTable csvData={cleanedData.data} />
        </div>
        <div>
          <h4 className="font-semibold mb-2 text-sm">AI Suggestions</h4>
          <div className="space-y-2">
            {cleanedData.suggestions.map((suggestion, index) => (
              <div key={index} className="flex items-start gap-2">
                <CheckCircle className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <p className="text-sm text-muted-foreground">{suggestion}</p>
              </div>
            ))}
          </div>
        </div>
        <Separator />
        <RefineWithAI currentData={cleanedData.data} suggestions={cleanedData.suggestions} onDataRefined={onDataRefined} />
      </CardContent>
    </Card>
  );
}
