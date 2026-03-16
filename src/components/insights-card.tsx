
"use client";
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Lightbulb, TrendingUp, AlertTriangle, CheckCircle, Bot, Send, Sparkles } from 'lucide-react';
import { getInsights, questionInsights } from '@/app/actions';
import type { Insight } from '@/types';
import { Separator } from './ui/separator';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';

type InsightsCardProps = {
  initialInsights: Insight | null;
  dataSummary: string;
  analysisResults: string;
  cleanedData: string;
};

function renderInsight(insight: string) {
    const parts = insight.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={index} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>;
        }
        return part;
    });
}

function AskAI({ cleanedData }: { cleanedData: string }) {
    const [question, setQuestion] = useState('');
    const [answer, setAnswer] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();

    const handleAskQuestion = async () => {
        if (!question) return;
        setIsLoading(true);
        setAnswer('');
        const result = await questionInsights(cleanedData, question);
        if ('error' in result) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: result.error,
            });
        } else if (result.answer) {
            setAnswer(result.answer);
        }
        setIsLoading(false);
    };

    return (
        <div className="space-y-2 pt-4">
            <h4 className="font-semibold text-sm flex items-center gap-2"><Bot className="h-5 w-5 text-accent"/> Ask a Question</h4>
            <p className="text-xs text-muted-foreground">
                Ask a question about your data, and the AI will find an answer. For example: "what is the average age?"
            </p>
            <div className="flex gap-2">
                <Input 
                    placeholder="Type your question..." 
                    value={question} 
                    onChange={(e) => setQuestion(e.target.value)} 
                    onKeyDown={(e) => e.key === 'Enter' && handleAskQuestion()}
                />
                <Button onClick={handleAskQuestion} disabled={isLoading || !question} size="icon">
                     {isLoading ? <Sparkles className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
            </div>
            {isLoading && <Skeleton className="h-8 w-full mt-2" />}
            {answer && (
                <div className="text-sm text-foreground/90 bg-primary/5 p-3 rounded-md border border-primary/20 mt-2">
                    {answer}
                </div>
            )}
        </div>
    );
}

export default function InsightsCard({ initialInsights, dataSummary, analysisResults, cleanedData }: InsightsCardProps) {
  const [insights, setInsights] = useState<Insight | null>(initialInsights);
  const [isLoading, setIsLoading] = useState(!initialInsights);

  useEffect(() => {
    const fetchInsights = async () => {
      if (insights?.summary) return; // Don't fetch if we already have real insights

      setIsLoading(true);
      const result = await getInsights(dataSummary, analysisResults, cleanedData);
      
      if ('error' in result || !result.insights) {
        setInsights({
          summary: "Could not load insights. The AI may have been unable to process this dataset.",
          keyTrends: [],
          potentialRisks: [],
          recommendations: [],
        });
      } else {
        setInsights(result.insights);
      }
      setIsLoading(false);
    };

    fetchInsights();
  }, [dataSummary, analysisResults, cleanedData, insights]);

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex items-center gap-2">
            <Lightbulb className="h-6 w-6 text-primary" />
            <CardTitle>AI-Generated Insights</CardTitle>
        </div>
        <CardDescription>Key findings and actionable recommendations from your data.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : insights ? (
          <>
            <div>
              <h4 className="font-semibold mb-2">Executive Summary</h4>
              <p className="text-sm text-foreground/90 bg-primary/5 p-3 rounded-md border border-primary/20">{insights.summary}</p>
            </div>

            {insights.keyTrends.length > 0 && (
                <div>
                    <h4 className="font-semibold mb-2 flex items-center gap-2 text-primary/90"><TrendingUp className="h-5 w-5"/> Key Trends & Patterns</h4>
                    <ul className="list-disc list-inside space-y-2 pl-2 text-sm text-muted-foreground">
                        {insights.keyTrends.map((item, index) => <li key={index}>{renderInsight(item)}</li>)}
                    </ul>
                </div>
            )}

            {insights.potentialRisks.length > 0 && (
                <div>
                    <h4 className="font-semibold mb-2 flex items-center gap-2 text-amber-600"><AlertTriangle className="h-5 w-5"/> Potential Risks & Concerns</h4>
                    <ul className="list-disc list-inside space-y-2 pl-2 text-sm text-muted-foreground">
                        {insights.potentialRisks.map((item, index) => <li key={index}>{renderInsight(item)}</li>)}
                    </ul>
                </div>
            )}
            
            {insights.recommendations.length > 0 && (
                <div>
                    <h4 className="font-semibold mb-2 flex items-center gap-2 text-emerald-600"><CheckCircle className="h-5 w-5"/> Actionable Recommendations</h4>
                    <ul className="list-disc list-inside space-y-2 pl-2 text-sm text-muted-foreground">
                        {insights.recommendations.map((item, index) => <li key={index}>{renderInsight(item)}</li>)}
                    </ul>
                </div>
            )}
          </>
        ) : (
          <p className="text-muted-foreground text-center py-8">No insights could be generated for this dataset.</p>
        )}
        <Separator/>
        <AskAI cleanedData={cleanedData} />
      </CardContent>
    </Card>
  );
}
