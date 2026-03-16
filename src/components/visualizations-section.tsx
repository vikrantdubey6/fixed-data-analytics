
"use client";
import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Presentation, BarChart, LineChart as LineChartIcon, PieChart as PieChartIcon, AreaChart as AreaChartIcon, ScatterChart, X, PlusCircle, WandSparkles, Bot, Send, AlertTriangle } from 'lucide-react';
import type { VisualizationSuggestion } from '@/types';
import { getVisualizations, generateVisualization, explainVisualization } from '@/app/actions';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { BarChartViz, LineChartViz, PieChartViz, AreaChartViz, ScatterChartViz } from './charts';
import { useToast } from '@/hooks/use-toast';
import { Separator } from './ui/separator';
import * as marked from 'marked';
import { ScrollArea } from './ui/scroll-area';

const chartComponents: { [key: string]: { component: React.ComponentType<any>, icon: React.ComponentType<any> } } = {
  'Bar Chart': { component: BarChartViz, icon: BarChart },
  'Line Chart': { component: LineChartViz, icon: LineChartIcon },
  'Pie Chart': { component: PieChartViz, icon: PieChartIcon },
  'Area Chart': { component: AreaChartViz, icon: AreaChartIcon },
  'Scatter Plot': { component: ScatterChartViz, icon: ScatterChart },
};

function AIGenerateChart({ headers, onAdd }: { headers: string[], onAdd: (viz: Omit<VisualizationSuggestion, 'id' | 'description'>) => void }) {
    const [prompt, setPrompt] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const handleGenerate = async () => {
        if (!prompt) return;
        setIsLoading(true);
        const result = await generateVisualization(headers, prompt);
        if (result.error) {
            toast({ variant: 'destructive', title: 'Chart Generation Failed', description: result.error });
        } else if (result.visualization) {
            onAdd(result.visualization);
            setPrompt('');
            toast({ title: 'Chart Generated', description: 'Your new chart has been added below.' });
        }
        setIsLoading(false);
    };

    return (
        <div className="p-4 border-t">
             <h4 className="font-semibold text-sm flex items-center gap-2 mb-2"><Bot className="h-5 w-5 text-accent"/> AI Chart Generator</h4>
            <p className="text-xs text-muted-foreground mb-2">
                Ask for a chart in plain language. For example: "Show me a bar chart of total sales by region" or "What is the trend of revenue over time?".
            </p>
            <div className="flex gap-2">
                <Input 
                    placeholder="Type your chart request..." 
                    value={prompt} 
                    onChange={(e) => setPrompt(e.target.value)} 
                    onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                />
                <Button onClick={handleGenerate} disabled={isLoading || !prompt}>
                    {isLoading ? <WandSparkles className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    <span className="sr-only">Generate</span>
                </Button>
            </div>
        </div>
    );
}

const isColumnNumeric = (column: string, data: string): boolean => {
    const lines = data.trim().split('\n');
    if (lines.length < 2) return false;
    const headers = lines[0].split(',').map(h => h.trim());
    const columnIndex = headers.indexOf(column);
    if (columnIndex === -1) return false;

    // Check a sample of up to 10 rows to infer type
    const sample = lines.slice(1, 11);
    const numericCount = sample.reduce((acc, line) => {
        const values = line.split(',');
        const value = values[columnIndex]?.trim();
        if (value && !isNaN(parseFloat(value.replace(/[^0-9.-]/g, '')))) {
            return acc + 1;
        }
        return acc;
    }, 0);

    // If more than 50% of the sample is numeric, assume it's a numeric column
    return sample.length > 0 && (numericCount / sample.length) > 0.5;
};


function VisualizationCard({ viz, cleanedData, onRemove }: { viz: VisualizationSuggestion, cleanedData: string, onRemove: (id: number) => void }) {
    const [fallbackViz, setFallbackViz] = useState<VisualizationSuggestion | null>(null);
    const [validationError, setValidationError] = useState<string | null>(null);

    const currentViz = fallbackViz || viz;

    useEffect(() => {
        let error = null;
        let fallback = null;

        const isValueColNumeric = isColumnNumeric(viz.valueColumn, cleanedData);

        if (viz.type === 'Bar Chart' || viz.type === 'Line Chart' || viz.type === 'Area Chart') {
            if (!isValueColNumeric) {
                error = `Y-axis requires a numeric column, but '${viz.valueColumn}' is not. Showing a count of records instead.`;
                fallback = { ...viz, aggregation: 'Count' as import('@/types').AggregationType, title: `Count of Records by ${viz.labelColumn}` };
            }
        }
        
        if (viz.type === 'Scatter Plot') {
            const isValueCol2Numeric = viz.valueColumn2 ? isColumnNumeric(viz.valueColumn2, cleanedData) : true;
            if (!isValueColNumeric || !isValueCol2Numeric) {
                error = `Scatter plots require numeric X and Y axes. '${viz.valueColumn}' or '${viz.valueColumn2}' are not numeric.`;
                // No simple fallback for scatter, so we just show the error.
            }
        }
        
        setValidationError(error);
        setFallbackViz(fallback);
    }, [viz, cleanedData]);


    const ChartInfo = chartComponents[currentViz.type];
    if (!ChartInfo) return null;
    const ChartComponent = ChartInfo.component;

    return (
        <ExplainVisualizationDialog viz={currentViz} cleanedData={cleanedData}>
            <Card className="overflow-hidden relative group flex flex-col cursor-pointer hover:border-primary transition-all">
                <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 z-10" onClick={(e) => { e.stopPropagation(); onRemove(viz.id); }}>
                    <X className="h-4 w-4" />
                </Button>
                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                    <div className="flex-1 pr-4">
                        <CardTitle className="text-base font-medium">{currentViz.title}</CardTitle>
                        <CardDescription className="text-xs mt-1">{currentViz.description}</CardDescription>
                    </div>
                    <ChartInfo.icon className="h-4 w-4 text-muted-foreground mt-1" />
                </CardHeader>
                <CardContent className="flex-1 flex flex-col items-center justify-center">
                    {validationError && (
                         <div className="mb-2 p-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            <span>{validationError}</span>
                         </div>
                    )}
                    <ChartComponent data={cleanedData} labelColumn={currentViz.labelColumn} valueColumn={currentViz.valueColumn} valueColumn2={currentViz.valueColumn2} aggregation={currentViz.aggregation} />
                </CardContent>
            </Card>
        </ExplainVisualizationDialog>
    );
}

export default function VisualizationsSection({ initialVisualizations, cleanedData }: { initialVisualizations?: VisualizationSuggestion[], cleanedData: string }) {
  const [visualizations, setVisualizations] = useState<VisualizationSuggestion[]>(initialVisualizations || []);
  const [isLoading, setIsLoading] = useState(!initialVisualizations);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [nextId, setNextId] = useState(100);

  const headers = useMemo(() => {
    const lines = cleanedData.trim().split('\n');
    return lines.length > 0 ? lines[0].split(',').map(h => h.trim()) : [];
  }, [cleanedData]);

  useEffect(() => {
    if (initialVisualizations) {
      setVisualizations(initialVisualizations);
      setIsLoading(false);
      return;
    }
    const fetchVisualizations = async () => {
      setIsLoading(true);
      const result = await getVisualizations(cleanedData);
      if ('visualizations' in result) {
        setVisualizations(result.visualizations);
      } else {
        console.error(result.error);
        setVisualizations([]);
      }
      setIsLoading(false);
    };
    fetchVisualizations();
  }, [cleanedData, initialVisualizations]);

  const addVisualization = (newViz: Omit<VisualizationSuggestion, 'id' | 'description'>) => {
    const vizWithDefaults: VisualizationSuggestion = {
      ...newViz,
      id: nextId,
      description: `A custom chart showing the relationship between ${newViz.labelColumn} and ${newViz.valueColumn}.`
    };
    setVisualizations(prev => [...prev, vizWithDefaults]);
    setNextId(prev => prev + 1);
    setIsAddDialogOpen(false);
  };

  const removeVisualization = (id: number) => {
    setVisualizations(prev => prev.filter(viz => viz.id !== id));
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Presentation className="h-6 w-6 text-primary" />
            <CardTitle>AI-Powered Visualizations</CardTitle>
          </div>
           <AddVisualizationDialog headers={headers} onAdd={addVisualization} open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <Button variant="outline" size="sm">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Custom Chart
                </Button>
            </AddVisualizationDialog>
        </div>
        <CardDescription>AI has analyzed and summarized your data into these visualizations. You can also generate your own charts with the AI assistant below.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="grid gap-8 md:grid-cols-2">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-72 w-full" />)}
          </div>
        ) : visualizations.length > 0 ? (
          <div className="grid gap-8 md:grid-cols-2">
            {visualizations.map((viz) => (
                <VisualizationCard key={viz.id} viz={viz} cleanedData={cleanedData} onRemove={removeVisualization} />
            ))}
          </div>
        ) : (
            <div className="text-center py-12 border-2 border-dashed border-border rounded-lg">
                <p className="text-muted-foreground mb-4">The AI couldn't suggest any visualizations. You can still create one manually.</p>
                <AddVisualizationDialog headers={headers} onAdd={addVisualization} open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Your First Chart
                    </Button>
                </AddVisualizationDialog>
            </div>
        )}
      </CardContent>
      <AIGenerateChart headers={headers} onAdd={addVisualization} />
    </Card>
  );
}

function AddVisualizationDialog({ children, headers, onAdd, open, onOpenChange }: { children: React.ReactNode, headers: string[], onAdd: (viz: Omit<VisualizationSuggestion, 'id' | 'description'>) => void, open: boolean, onOpenChange: (open: boolean) => void }) {
  const [type, setType] = useState<string>('');
  const [labelColumn, setLabelColumn] = useState<string>('');
  const [valueColumn, setValueColumn] = useState<string>('');
  const [valueColumn2, setValueColumn2] = useState<string>('');
  const [aggregation, setAggregation] = useState<string>('Sum');

  const handleSubmit = () => {
    if (type && labelColumn && valueColumn) {
      const newViz: Omit<VisualizationSuggestion, 'id' | 'description'> = { 
        type: type as any, 
        labelColumn, 
        valueColumn,
        title: `${type} of ${valueColumn} by ${labelColumn}`,
        aggregation: type === 'Scatter Plot' ? 'None' : (aggregation as any),
      };
      if (type === 'Scatter Plot' && valueColumn2) {
        newViz.valueColumn2 = valueColumn2;
        newViz.title += ` and ${valueColumn2}`;
      }
      onAdd(newViz);
      setType('');
      setLabelColumn('');
      setValueColumn('');
      setValueColumn2('');
    }
  };

  const isScatter = type === 'Scatter Plot';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>
            {children}
        </DialogTrigger>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Add New Visualization</DialogTitle>
                <DialogDescription>Manually configure a chart to add to your dashboard.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="chart-type">Chart Type</Label>
                    <Select value={type} onValueChange={setType}>
                        <SelectTrigger id="chart-type">
                            <SelectValue placeholder="Select a chart type" />
                        </SelectTrigger>
                        <SelectContent>
                            {Object.keys(chartComponents).map(key => (
                                <SelectItem key={key} value={key}>{key}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="label-column">{isScatter ? 'X-Axis (Category)' : 'Label Column (Category)'}</Label>
                    <Select value={labelColumn} onValueChange={setLabelColumn}>
                        <SelectTrigger id="label-column">
                            <SelectValue placeholder="Select a column" />
                        </SelectTrigger>
                        <SelectContent>
                            {headers.map(header => (
                                <SelectItem key={header} value={header}>{header}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="value-column">{isScatter ? 'Y-Axis (Value)' : 'Value Column (Numeric)'}</Label>
                    <Select value={valueColumn} onValueChange={setValueColumn}>
                        <SelectTrigger id="value-column">
                            <SelectValue placeholder="Select a column" />
                        </SelectTrigger>
                        <SelectContent>
                            {headers.map(header => (
                                <SelectItem key={header} value={header}>{header}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                {!isScatter && (
                    <div className="space-y-2">
                        <Label htmlFor="aggregation">Aggregation</Label>
                        <Select value={aggregation} onValueChange={setAggregation}>
                            <SelectTrigger id="aggregation">
                                <SelectValue placeholder="Select aggregation" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Sum">Sum</SelectItem>
                                <SelectItem value="Average">Average</SelectItem>
                                <SelectItem value="Count">Count</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                )}
                {isScatter && (
                    <div className="space-y-2">
                        <Label htmlFor="value-column-2">Dot Size (Optional, Numeric)</Label>
                        <Select value={valueColumn2} onValueChange={setValueColumn2}>
                            <SelectTrigger id="value-column-2">
                                <SelectValue placeholder="Select a column for dot size" />
                            </SelectTrigger>
                            <SelectContent>
                                {headers.map(header => (
                                    <SelectItem key={header} value={header}>{header}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                )}
            </div>
            <Button onClick={handleSubmit} disabled={!type || !labelColumn || !valueColumn}>Add Chart</Button>
        </DialogContent>
    </Dialog>
  );
}

function ExplainVisualizationDialog({ children, viz, cleanedData }: { children: React.ReactNode, viz: VisualizationSuggestion, cleanedData: string }) {
    const [explanation, setExplanation] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const ChartInfo = chartComponents[viz.type];
    const ChartComponent = ChartInfo?.component;

    const handleOpen = async (isOpen: boolean) => {
        if (isOpen && !explanation && !isLoading) {
            setIsLoading(true);
            const result = await explainVisualization(cleanedData, viz);
            if (result.explanation) {
                setExplanation(result.explanation);
            } else {
                setExplanation(result.error || 'Could not load an explanation.');
            }
            setIsLoading(false);
        }
    };

    return (
        <Dialog onOpenChange={handleOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{viz.title}</DialogTitle>
                    <DialogDescription>{viz.description}</DialogDescription>
                </DialogHeader>
                <Separator />
                <ScrollArea className="max-h-[60vh] p-4">
                    <div className="space-y-4">
                        {isLoading ? (
                            <div className="space-y-2 py-4">
                                <Skeleton className="h-4 w-1/3" />
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-4/5" />
                            </div>
                        ) : (
                            <div 
                              className="prose prose-sm prose-p:text-muted-foreground prose-strong:text-foreground text-foreground max-w-none" 
                              dangerouslySetInnerHTML={{ __html: marked.parse(explanation) }} 
                            />
                        )}
                        {ChartComponent && (
                            <div className="h-64">
                                <ChartComponent 
                                    data={cleanedData} 
                                    labelColumn={viz.labelColumn} 
                                    valueColumn={viz.valueColumn} 
                                    valueColumn2={viz.valueColumn2} 
                                    aggregation={viz.aggregation} 
                                />
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
    );
}

    