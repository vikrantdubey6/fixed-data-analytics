
"use client"

import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, AreaChart, Area, Scatter, ScatterChart as RechartsScatterChart, ZAxis, RadialBarChart, RadialBar, PolarAngleAxis, ReferenceLine } from 'recharts';
import { ChartContainer, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import type { AggregationType } from '@/types';
import { X } from 'lucide-react';
import { Label as RechartsLabel } from 'recharts';


type ChartProps = {
    data: string;
    labelColumn: string;
    valueColumn: string;
    valueColumn2?: string;
    aggregation: AggregationType;
    comparisonValueColumn?: string;
}

const chartConfig = (valueName: string, valueName2?: string) => {
    const config: ChartConfig = {
        value: {
            label: valueName,
            color: "hsl(var(--chart-2))",
        },
        value2: {
            label: valueName2 || 'Secondary',
            color: "hsl(var(--chart-1))",
        },
        Actual: {
             label: 'Actual',
             color: "hsl(var(--chart-2))",
        },
        Predicted: {
            label: 'Predicted',
            color: "hsl(var(--chart-1))",
        }
    }
    return config;
};

const PIE_COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

function generateChartData(csvData: string, labelKey: string, valueKey: string, aggregation: AggregationType, valueKey2?: string, comparisonKey?: string): any[] {
    if (!csvData) return [];
    const lines = csvData.trim().split('\n');
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const dataLines = lines.slice(1);
    
    const labelIndex = headers.indexOf(labelKey);
    const valueIndex = headers.indexOf(valueKey);
    const valueIndex2 = valueKey2 ? headers.indexOf(valueKey2) : -1;
    const comparisonIndex = comparisonKey ? headers.indexOf(comparisonKey) : -1;

    if (labelIndex === -1 || valueIndex === -1) return [];

    const cleanNumeric = (val: string | undefined): number => {
        if (typeof val !== 'string' || val.trim() === '') return NaN;
        const cleanedVal = val.replace(/[^0-9.-]/g, '');
        if (cleanedVal === '') return NaN;
        return parseFloat(cleanedVal);
    }
    
    const rawData = dataLines.map(line => {
        const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
        let label, value, value2, comparisonValue;
        
        const currentLabel = values[labelIndex];
        const currentValue = cleanNumeric(values[valueIndex]);
        
        if (aggregation === 'None') {
            const row: any = {};
            // Use 'name' for the label key for consistency in charts
            row['name'] = currentLabel;
            row[valueKey] = currentValue;

            if (valueKey2 && valueIndex2 !== -1 && values[valueIndex2]) {
                 row[valueKey2] = cleanNumeric(values[valueIndex2]);
            }
            if (comparisonKey && comparisonIndex !== -1 && values[comparisonIndex]) {
                 row[comparisonKey] = cleanNumeric(values[comparisonIndex]);
            }
            return row;
        }
        
        const result: any = { name: currentLabel, value: currentValue };

        if (valueIndex2 !== -1 && values[valueIndex2]) {
             result.value2 = cleanNumeric(values[valueIndex2]);
        }
        return result;
    }).filter(d => {
        if (aggregation === 'None') {
            const valueVal = d[valueKey];
            return d.name !== undefined && valueVal !== undefined && !isNaN(valueVal) && Number.isFinite(valueVal);
        }
         const valueVal = d.value;
         return d.name && valueVal !== undefined && !isNaN(valueVal) && Number.isFinite(valueVal);
    });

    if (rawData.length === 0) return [];
    
    if (aggregation === 'None') {
        if (rawData.length > 500) {
            const sampledData = [];
            const step = Math.floor(rawData.length / 500);
            for (let i = 0; i < rawData.length; i += step) {
                sampledData.push(rawData[i]);
            }
            return sampledData;
        }
        return rawData;
    }

    const groupedData: { [key: string]: number[] } = {};
    const groupedData2: { [key: string]: number[] } = {};

    rawData.forEach(item => {
        if (!groupedData[item.name]) {
            groupedData[item.name] = [];
        }
        groupedData[item.name].push(item.value);
        
        if (item.value2 !== undefined) {
             if (!groupedData2[item.name]) {
                groupedData2[item.name] = [];
            }
            groupedData2[item.name].push(item.value2);
        }
    });

    return Object.keys(groupedData).map(key => {
        const values = groupedData[key];
        const values2 = groupedData2[key] || [];

        let aggregatedValue: number;
        let aggregatedValue2: number | undefined = undefined;

        switch (aggregation) {
            case 'Sum':
                aggregatedValue = values.reduce((acc, v) => acc + v, 0);
                if(values2.length > 0) aggregatedValue2 = values2.reduce((acc, v) => acc + v, 0);
                break;
            case 'Average':
                aggregatedValue = values.reduce((acc, v) => acc + v, 0) / values.length;
                if(values2.length > 0) aggregatedValue2 = values2.reduce((acc, v) => acc + v, 0) / values2.length;
                break;
            case 'Count':
                aggregatedValue = values.length;
                 if(values2.length > 0) aggregatedValue2 = values2.length;
                break;
            default:
                aggregatedValue = 0;
        }
        
        const result: any = { name: key, value: aggregatedValue };
        if (aggregatedValue2 !== undefined) {
            result.value2 = aggregatedValue2;
        }
        return result;
    });
}


export function BarChartViz({ data, labelColumn, valueColumn, aggregation }: ChartProps) {
    const chartData = generateChartData(data, labelColumn, valueColumn, aggregation);
    if(chartData.length === 0) return <p className="text-muted-foreground text-center p-4">Could not generate chart with selected columns.</p>
    
    return (
        <ChartContainer config={chartConfig(valueColumn)} className="min-h-[200px] w-full">
            <ResponsiveContainer width="100%" height={250}>
                <BarChart data={chartData} accessibilityLayer>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="name" tickLine={false} tickMargin={10} axisLine={false} tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }}/>
                    <Tooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                    <Legend />
                    <Bar dataKey="value" name={`${aggregation} of ${valueColumn}`} fill="var(--color-value)" radius={8} />
                </BarChart>
            </ResponsiveContainer>
        </ChartContainer>
    )
}

export function GroupedBarChartViz({ data, labelColumn, valueColumn, valueColumn2, aggregation }: ChartProps & {valueColumn2: string}) {
    const chartData = generateChartData(data, labelColumn, valueColumn, aggregation, valueColumn2);
    if(chartData.length === 0) return <p className="text-muted-foreground text-center p-4">Could not generate chart with selected columns.</p>
    
    const config = chartConfig(valueColumn, valueColumn2);

    return (
        <ChartContainer config={config} className="min-h-[200px] w-full">
            <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData} accessibilityLayer>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="name" tickLine={false} tickMargin={10} axisLine={false} tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }}/>
                    <Tooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                    <Legend />
                    <Bar dataKey="value" name={valueColumn} fill="var(--color-value)" radius={4} />
                    <Bar dataKey="value2" name={valueColumn2} fill="var(--color-value2)" radius={4} />
                </BarChart>
            </ResponsiveContainer>
        </ChartContainer>
    )
}


export function LineChartViz({ data, labelColumn, valueColumn, valueColumn2, aggregation }: ChartProps) {
    const chartData = generateChartData(data, labelColumn, valueColumn, aggregation, valueColumn2);
    if(chartData.length === 0) return <p className="text-muted-foreground text-center p-4">Could not generate chart with selected columns.</p>

    const config = chartConfig(valueColumn, valueColumn2);
    const primaryName = `${aggregation} of ${valueColumn}`;

    return (
        <ChartContainer config={config} className="min-h-[200px] w-full">
            <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData} accessibilityLayer>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }}/>
                    <YAxis tick={{ fontSize: 12 }}/>
                    <Tooltip content={<ChartTooltipContent />} />
                    <Legend />
                    <Line type="monotone" dataKey="value" name={primaryName} stroke="var(--color-value)" strokeWidth={2} activeDot={{ r: 8 }} dot={false} />
                </LineChart>
            </ResponsiveContainer>
        </ChartContainer>
    )
}

export function PieChartViz({ data, labelColumn, valueColumn, aggregation }: ChartProps) {
  const chartData = generateChartData(data, labelColumn, valueColumn, aggregation);
  if(chartData.length === 0) return <p className="text-muted-foreground text-center p-4">Could not generate chart with selected columns.</p>

  return (
    <ChartContainer config={chartConfig(valueColumn)} className="min-h-[200px] w-full">
        <ResponsiveContainer width="100%" height={250}>
            <PieChart accessibilityLayer>
                <Tooltip content={<ChartTooltipContent nameKey="name" />} />
                <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                    {chartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                </Pie>
                <Legend />
            </PieChart>
        </ResponsiveContainer>
    </ChartContainer>
  )
}

export function AreaChartViz({ data, labelColumn, valueColumn, aggregation }: ChartProps) {
    const chartData = generateChartData(data, labelColumn, valueColumn, aggregation);
    if(chartData.length === 0) return <p className="text-muted-foreground text-center p-4">Could not generate chart with selected columns.</p>

    return (
        <ChartContainer config={chartConfig(valueColumn)} className="min-h-[200px] w-full">
            <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={chartData} accessibilityLayer>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }}/>
                    <Tooltip content={<ChartTooltipContent />} />
                    <defs>
                        <linearGradient id="fillValue" x1="0" y1="0" x2="0" y2="1">
                        <stop
                            offset="5%"
                            stopColor="var(--color-value)"
                            stopOpacity={0.8}
                        />
                        <stop
                            offset="95%"
                            stopColor="var(--color-value)"
                            stopOpacity={0.1}
                        />
                        </linearGradient>
                    </defs>
                    <Legend />
                    <Area type="monotone" dataKey="value" name={`${aggregation} of ${valueColumn}`} stroke="var(--color-value)" strokeWidth={2} fill="url(#fillValue)" />
                </AreaChart>
            </ResponsiveContainer>
        </ChartContainer>
    )
}

export function ScatterChartViz({ data, labelColumn, valueColumn, aggregation, comparisonValueColumn }: ChartProps) {
    const chartData = generateChartData(data, labelColumn, valueColumn, 'None', undefined, comparisonValueColumn);

    if (chartData.length === 0) {
        return <p className="text-muted-foreground text-center p-4">Could not generate chart with selected columns.</p>;
    }
    
    // Remap data for comparison view
    const mappedData = comparisonValueColumn
        ? chartData.map(d => ({
            [comparisonValueColumn]: d[comparisonValueColumn], // Actual values
            [valueColumn]: d[valueColumn], // Predicted values
        }))
        : chartData;
    
    const yAxisDataKey = valueColumn;
    const xAxisDataKey = comparisonValueColumn || labelColumn;

    const yAxisLabel = comparisonValueColumn ? "Predicted Value" : valueColumn;
    const xAxisLabel = comparisonValueColumn ? "Actual Value" : labelColumn;
    
    const allValues = mappedData.flatMap(d => [d[xAxisDataKey], d[yAxisDataKey]]).filter(v => isFinite(v));
    const dataMin = Math.min(...allValues);
    const dataMax = Math.max(...allValues);
    const domain: [number, number] = [dataMin, dataMax];

    return (
        <ChartContainer config={chartConfig(labelColumn, valueColumn)} className="min-h-[200px] w-full">
            <ResponsiveContainer width="100%" height={300}>
                <RechartsScatterChart
                    margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
                >
                    <CartesianGrid />
                     <XAxis type="number" dataKey={xAxisDataKey} name={xAxisLabel} tick={{ fontSize: 12 }} domain={domain} >
                         <RechartsLabel value={xAxisLabel} offset={-15} position="insideBottom" />
                    </XAxis>
                    <YAxis type="number" dataKey={yAxisDataKey} name={yAxisLabel} tick={{ fontSize: 12 }} domain={domain}>
                        <RechartsLabel value={yAxisLabel} angle={-90} position="insideLeft" style={{ textAnchor: 'middle' }} />
                    </YAxis>
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<ChartTooltipContent />} />
                    <Legend />
                    {comparisonValueColumn ? (
                         <>
                            <ReferenceLine
                                x={domain[0]} y={domain[0]}
                                x2={domain[1]} y2={domain[1]}
                                ifOverflow="visible"
                                stroke="hsl(var(--muted-foreground))"
                                strokeDasharray="3 3"
                            >
                                <RechartsLabel value="Perfect Prediction" position="insideTopLeft" fontSize={10} fill="hsl(var(--muted-foreground))" />
                            </ReferenceLine>
                            <Scatter name="Comparison" data={mappedData} fill="var(--color-Predicted)" opacity={0.6} />
                         </>
                    ) : (
                        <Scatter name={`${valueColumn} vs ${labelColumn}`} data={mappedData} fill="var(--color-value)" opacity={0.6} />
                    )}
                </RechartsScatterChart>
            </ResponsiveContainer>
        </ChartContainer>
    )
}

export function GaugeChart({ value }: { value: number }) {
  const chartData = [{ name: 'score', value, fill: 'hsl(var(--primary))' }];
  
  return (
    <ChartContainer config={{ score: { label: 'Confidence', color: "hsl(var(--primary))"}}} className="mx-auto aspect-square h-full">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          startAngle={-210}
          endAngle={30}
          innerRadius="75%"
          outerRadius="100%"
          barSize={20}
          data={chartData}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar background dataKey="value" cornerRadius={10} />
          <Tooltip content={<ChartTooltipContent hideLabel />} />
          <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="fill-foreground text-3xl font-bold">
            {`${value}%`}
          </text>
           <text x="50%" y="65%" textAnchor="middle" dominantBaseline="middle" className="fill-muted-foreground text-sm">
            Confidence Score
          </text>
        </RadialBarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}


export function PerformanceLineChart({ chartData }: { chartData: { ID: number; Actual: any; Predicted: any; }[] }) {
    if(!chartData || chartData.length === 0) return <p className="text-muted-foreground text-center p-4">Could not generate performance chart.</p>
    
    const config = chartConfig('Actual', 'Predicted');

    return (
        <ChartContainer config={config} className="min-h-[200px] w-full">
            <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData} accessibilityLayer>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="ID" tick={{ fontSize: 12 }}/>
                    <YAxis tick={{ fontSize: 12 }}/>
                    <Tooltip content={<ChartTooltipContent />} />
                    <Legend />
                    <Line type="monotone" dataKey="Actual" stroke="var(--color-Actual)" strokeWidth={2} activeDot={{ r: 8 }} dot={false} />
                    <Line type="monotone" dataKey="Predicted" stroke="var(--color-Predicted)" strokeWidth={2} activeDot={{ r: 8 }} dot={false} />
                </LineChart>
            </ResponsiveContainer>
        </ChartContainer>
    )
}
