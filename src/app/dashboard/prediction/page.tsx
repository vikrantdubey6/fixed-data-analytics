
"use client";

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { LoaderCircle, Send, WandSparkles, HelpCircle, CheckCircle, Sigma, Cpu, FlaskConical, Bot, Sparkles, BarChart, FileDiff, AreaChart } from 'lucide-react';
import { createPredictor, runWhatIfPrediction } from '@/app/actions';
import type { PredictorArtifact, WhatIfScenarioOutput } from '@/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { ChartContainer } from '@/components/ui/chart';
import { Bar, BarChart as RechartsBarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip as RechartsTooltip, Cell } from 'recharts';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PerformanceLineChart } from '@/components/charts';


const MetricCard = ({ title, value, tooltip, icon: Icon }: { title: string, value: string, tooltip: string, icon: React.ElementType }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger><Icon className="h-4 w-4 text-muted-foreground" /></TooltipTrigger>
                    <TooltipContent><p>{tooltip}</p></TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
        </CardContent>
    </Card>
);

const FeatureSignalsChart = ({ data }: { data: { feature: string, value: number, strength: string }[] }) => {
    const sortedData = [...data].sort((a,b) => a.value - b.value);
    
    const strengthColors: Record<string, string> = {
        'weak': 'hsl(var(--chart-1))',
        'moderate': 'hsl(var(--chart-2))',
        'strong': 'hsl(var(--chart-5))',
    }

    return (
        <Card>
            <CardHeader>
                <div className='flex items-center gap-2'>
                    <Sigma className="h-5 w-5 text-primary"/>
                    <CardTitle>Feature Signals</CardTitle>
                </div>
                <CardDescription>Which factors have the strongest relationship with the target?</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={{}} className="h-48 w-full">
                    <ResponsiveContainer>
                        <RechartsBarChart data={sortedData} layout="vertical" margin={{ left: 20 }}>
                            <CartesianGrid horizontal={false} />
                            <XAxis type="number" hide />
                            <YAxis type="category" dataKey="feature" tick={false} axisLine={false} tickLine={false} width={80} />
                            <RechartsTooltip 
                                cursor={{fill: 'hsl(var(--muted))'}}
                                contentStyle={{background: "hsl(var(--background))", border: "1px solid hsl(var(--border))"}}
                                labelFormatter={(label) => data.find(d => d.feature === label)?.feature}
                                formatter={(value, name, props) => [`${(value as number).toFixed(3)} (${props.payload.strength})`, 'Strength']}
                            />
                            <Bar dataKey="value" name="Strength" radius={4}>
                                {sortedData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={strengthColors[entry.strength]} />
                                ))}
                                {sortedData.map((entry, index) => (
                                    <text key={`label-${index}`} x={5} y={(index * (192/data.length)) + (192/data.length)/2} fill="hsl(var(--primary-foreground))" textAnchor="start" dominantBaseline="middle" className="text-xs font-semibold">{entry.feature}</text>
                                ))}
                            </Bar>
                        </RechartsBarChart>
                    </ResponsiveContainer>
                </ChartContainer>
            </CardContent>
        </Card>
    );
};

const ConfusionMatrix = ({ data }: { data: { name: string, actual: number, predicted: number }[] }) => {
    const truePos = data.find(d => d.name === "True Positive")?.predicted || 0;
    const falseNeg = data.find(d => d.name === "False Negative")?.predicted || 0;
    const trueNeg = data.find(d => d.name === "True Negative")?.predicted || 0;
    const falsePos = data.find(d => d.name === "False Positive")?.predicted || 0;

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead></TableHead>
                    <TableHead className="text-center font-bold">Predicted: Positive</TableHead>
                    <TableHead className="text-center font-bold">Predicted: Negative</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                <TableRow>
                    <TableCell className="font-bold align-middle">Actual:<br/>Positive</TableCell>
                    <TableCell className="text-center bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300 text-lg p-4">{truePos}</TableCell>
                    <TableCell className="text-center bg-red-50 dark:bg-red-900/30 text-red-800 dark:text-red-300 p-4">{falseNeg}</TableCell>
                </TableRow>
                 <TableRow>
                    <TableCell className="font-bold align-middle">Actual:<br/>Negative</TableCell>
                    <TableCell className="text-center bg-red-50 dark:bg-red-900/30 text-red-800 dark:text-red-300 p-4">{falsePos}</TableCell>
                    <TableCell className="text-center bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-300 text-lg p-4">{trueNeg}</TableCell>
                </TableRow>
            </TableBody>
        </Table>
    )
}


const WhatIfScenario = ({ predictor, onNewPrediction }: { predictor: PredictorArtifact, onNewPrediction: (result: WhatIfScenarioOutput) => void}) => {
    const [rowData, setRowData] = useState<Record<string, any>>({});
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<WhatIfScenarioOutput | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        const initialData: Record<string, any> = {};
        predictor.features.forEach(feature => {
            const colSchema = predictor.schema.find(c => c.name === feature);
            const colStats = predictor.preprocessing.stats[feature];

            if (colSchema?.dataType === 'numeric' && colStats?.median) {
                initialData[feature] = colStats.median;
            } else if (colSchema?.dataType === 'categorical' && colStats?.uniqueValues?.length) {
                initialData[feature] = colStats.uniqueValues[0];
            }
             else {
                initialData[feature] = '';
            }
        });
        setRowData(initialData);
    }, [predictor]);

    const handleRun = async () => {
        setIsLoading(true);
        setResult(null);
        const apiResult = await runWhatIfPrediction(predictor, rowData);
        if ('error' in apiResult) {
            toast({ variant: 'destructive', title: 'Scenario Failed', description: apiResult.error });
        } else {
            setResult(apiResult.result);
            onNewPrediction(apiResult.result);
        }
        setIsLoading(false);
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <FlaskConical className="h-5 w-5 text-primary" />
                    <CardTitle>What-If Scenario</CardTitle>
                </div>
                <CardDescription>Change the inputs below to see how they affect the predicted outcome.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {predictor.features.map(feature => {
                        const colSchema = predictor.schema.find(c => c.name === feature);
                        const colStats = predictor.preprocessing.stats[feature];
                        const isNumeric = colSchema?.dataType === 'numeric';
                        const uniqueValues = colStats?.uniqueValues || [];
                        const isOutOfRange = isNumeric && colStats?.min !== undefined && colStats?.max !== undefined && (rowData[feature] < colStats.min || rowData[feature] > colStats.max);

                        return (
                            <div key={feature} className="space-y-1">
                                <Label htmlFor={feature} className="truncate">{feature}</Label>
                                {isNumeric ? (
                                    <Input
                                        id={feature}
                                        type={'number'}
                                        value={rowData[feature] || ''}
                                        onChange={(e) => setRowData({...rowData, [feature]: parseFloat(e.target.value) || 0 })}
                                        className={isOutOfRange ? 'border-amber-500 focus-visible:ring-amber-500' : ''}
                                    />
                                ) : (
                                    <Select
                                        value={rowData[feature] || ''}
                                        onValueChange={(value) => setRowData({...rowData, [feature]: value})}
                                    >
                                        <SelectTrigger id={feature}><SelectValue placeholder="Select a value" /></SelectTrigger>
                                        <SelectContent>
                                            {uniqueValues.map(val => <SelectItem key={String(val)} value={String(val)}>{String(val)}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                )}
                                {isOutOfRange && (
                                     <p className="text-xs text-amber-600">
                                        Warning: Value is outside typical range ({colStats.min} - {colStats.max}).
                                    </p>
                                )}
                            </div>
                        )
                    })}
                </div>
                <Button onClick={handleRun} disabled={isLoading} className="mt-4">
                    {isLoading ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin"/> : <WandSparkles className="mr-2 h-4 w-4"/>}
                    Predict Outcome
                </Button>
            </CardContent>
            {result && (
                <CardFooter>
                    <div className="w-full space-y-2">
                         <Separator />
                        <h4 className="font-semibold pt-4">Scenario Result</h4>
                        <div className="flex items-baseline gap-4 p-4 border rounded-lg bg-muted">
                           <p>Predicted {predictor.target}:</p>
                           <p className="text-2xl font-bold text-primary">{String(result.prediction)}</p>
                        </div>
                        <div className="flex items-start gap-3 text-sm">
                            <Bot className="h-4 w-4 mt-1 text-accent shrink-0"/>
                            <p className="text-muted-foreground">{result.explanation}</p>
                        </div>
                    </div>
                </CardFooter>
            )}
        </Card>
    )
}

export default function PredictionPage() {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [predictor, setPredictor] = useState<PredictorArtifact | null>(null);
  const [fileContent, setFileContent] = useState<string | null>(null);
  const router = useRouter();
  const { toast } = useToast();
  
  const performanceData = useMemo(() => {
    if (!predictor || predictor.task !== 'REGRESSION' || !predictor.sample || !predictor.predictions) return [];
    
    // Ensure we don't go out of bounds if prediction/sample lengths differ
    const sampleSize = Math.min(predictor.sample.length, predictor.predictions.length, 50);

    return Array.from({ length: sampleSize }, (_, i) => ({
      ID: i + 1,
      Actual: predictor.sample[i]?.[predictor.target],
      Predicted: predictor.predictions[i],
    }));

  }, [predictor]);


  useEffect(() => {
    try {
      const data = sessionStorage.getItem('processedData');
      if (data) {
        const parsedData = JSON.parse(data);
        setFileContent(parsedData.cleanedData.data);
        if (parsedData.predictor) {
            setPredictor(parsedData.predictor);
        }
      } else {
        router.push('/');
      }
    } catch (error) {
       console.error("Failed to parse data from session storage:", error);
       router.push('/');
    }
  }, [router]);

  const handleCreatePredictor = async () => {
    if (!prompt || !fileContent) return;
    setIsLoading(true);
    setPredictor(null);

    const result = await createPredictor(fileContent, prompt);

    if ('error' in result) {
      toast({
        variant: 'destructive',
        title: 'Predictor Creation Failed',
        description: result.error,
      });
    } else {
      setPredictor(result.predictor);
      // Save predictor to session storage
      const data = sessionStorage.getItem('processedData');
      if (data) {
          const parsedData = JSON.parse(data);
          parsedData.predictor = result.predictor;
          sessionStorage.setItem('processedData', JSON.stringify(parsedData));
      }

      toast({
        title: 'Predictor Ready',
        description: `Successfully built a ${result.predictor.task.toLowerCase()} model to predict "${result.predictor.target}".`,
      });
    }
    setIsLoading(false);
  };
  
  if (fileContent === null && !predictor) {
      return (
      <div className="flex justify-center items-center h-[80vh]">
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
          <p>Loading data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-500">
      <div className="flex items-center gap-3">
        <Cpu className="h-6 w-6 text-primary" />
        <div>
          <h1 className="text-2xl font-bold">Predictive Analytics</h1>
          <p className="text-muted-foreground">Build a model to predict future outcomes and run what-if scenarios.</p>
        </div>
      </div>
      
      {!predictor && (
        <Card>
            <CardHeader>
            <CardTitle>Define Your Prediction Goal</CardTitle>
            <CardDescription>
                Describe what you want to predict in plain language. The AI will analyze your data, build a model, and generate an interactive dashboard.
            </CardDescription>
            </CardHeader>
            <CardContent>
            <div className="flex gap-2">
                <Input 
                placeholder='e.g., "Predict the total sales" or "Which customers are likely to churn?"'
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreatePredictor()}
                />
                <Button onClick={handleCreatePredictor} disabled={isLoading || !prompt}>
                {isLoading ? (
                    <>
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    Building...
                    </>
                ) : (
                    <>
                    <WandSparkles className="mr-2 h-4 w-4" />
                    Build Predictor
                    </>
                )}
                </Button>
            </div>
            </CardContent>
        </Card>
      )}

      {isLoading && (
        <div className="text-center py-12">
            <LoaderCircle className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-lg font-semibold">AI is building the predictor...</p>
            <p className="text-muted-foreground">This may take a moment. The model is analyzing signals and generating baseline predictions.</p>
        </div>
      )}

      {predictor ? (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="space-y-1">
                    <h2 className="text-xl font-semibold">Predicting: <span className="text-primary">{predictor.target}</span></h2>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Badge variant="outline">Version: {predictor.version}</Badge>
                        <Badge variant="outline">Task: {predictor.task}</Badge>
                        <Badge variant="outline">Sample Size: {predictor.sample.length}</Badge>
                    </div>
                </div>
                <Button variant="outline" onClick={() => { setPredictor(null); setPrompt(''); }}> <FileDiff className="mr-2 h-4 w-4" /> Build New Predictor</Button>
            </div>
             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {predictor.task === 'REGRESSION' ? (
                    <>
                        <MetricCard title="R-Squared" value={(predictor.metrics as any).rSquared?.toFixed(2) ?? 'N/A'} tooltip="How well the model explains the variance in the target. Higher is better (max 1.0)." icon={HelpCircle}/>
                        <MetricCard title="RMSE" value={(predictor.metrics as any).rmse?.toFixed(2) ?? 'N/A'} tooltip="Root Mean Squared Error. The typical prediction error in the target's units. Lower is better." icon={HelpCircle}/>
                    </>
                ) : (
                    <>
                        <MetricCard title="Accuracy" value={`${((predictor.metrics as any).accuracy * 100).toFixed(1)}%`} tooltip="Overall percentage of correct predictions." icon={CheckCircle}/>
                        <MetricCard title="Precision" value={`${((predictor.metrics as any).precision * 100).toFixed(1)}%`} tooltip="Of the positive predictions, how many were correct." icon={HelpCircle}/>
                        <MetricCard title="Recall" value={`${((predictor.metrics as any).recall * 100).toFixed(1)}%`} tooltip="Of all actual positives, how many did the model find." icon={HelpCircle}/>
                        <MetricCard title="F1-Score" value={(predictor.metrics as any).f1Score?.toFixed(2)} tooltip="A combined measure of precision and recall. Higher is better." icon={HelpCircle}/>
                    </>
                )}
            </div>
            <div className="grid gap-6 md:grid-cols-2">
                <FeatureSignalsChart data={predictor.featureSignals.slice(0,5)} />
                 <Card>
                    <CardHeader>
                        <div className='flex items-center gap-2'>
                           {predictor.task === 'REGRESSION' ? <AreaChart className="h-5 w-5 text-primary"/> : <BarChart className="h-5 w-5 text-primary"/>}
                           <CardTitle>Model Performance</CardTitle>
                        </div>
                        <CardDescription>How well do the predictions match the actual data on the sample data?</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {predictor.task === 'REGRESSION' ?
                            <PerformanceLineChart chartData={performanceData} />
                            : <ConfusionMatrix data={(predictor.metrics as any).confusionMatrix} />
                        }
                    </CardContent>
                </Card>
            </div>
             <WhatIfScenario predictor={predictor} onNewPrediction={(result) => console.log(result)} />
        </div>
      ) : !isLoading && (
        <div className="text-center py-12 border-2 border-dashed rounded-lg">
            <p className="text-muted-foreground">Your prediction dashboard will appear here once a predictor is built.</p>
        </div>
      )}
    </div>
  );
}
