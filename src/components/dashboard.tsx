
'use client';

import { useState } from 'react';
import DataCard from './data-card';
import InsightsCard from './insights-card';
import VisualizationsSection from './visualizations-section';
import type { CleanedData, Report } from '@/types';
import { Button } from './ui/button';
import { Download } from 'lucide-react';
import { useRouter } from 'next/navigation';

type DashboardProps = {
  initialData: Report;
};

export default function Dashboard({ initialData }: DashboardProps) {
  const [report, setReport] = useState<Report>(initialData);
  const router = useRouter();

  const handleDataRefined = (refinedData: CleanedData) => {
    // When data is refined, the old predictor is no longer valid.
    const { predictor, ...restOfReport } = report;
    const newReport = {...restOfReport, cleanedData: refinedData};
    setReport(newReport);
    sessionStorage.setItem('processedData', JSON.stringify(newReport));
    
    // Nudge user to prediction page to rebuild predictor
    router.push('/dashboard/prediction');
  }

  const handleDownloadReport = async () => {
    // This functionality has been temporarily removed.
    // A server-side implementation is recommended.
    alert("PDF download functionality is temporarily disabled.");
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-500">
      <div className='flex justify-between items-center'>
        <div>
            <h1 className="text-2xl font-bold">Analysis for: {report.name}</h1>
            <p className="text-muted-foreground">Report generated on {new Date(report.id).toLocaleString()}.</p>
        </div>
        <Button onClick={handleDownloadReport}>
            <Download className="mr-2 h-4 w-4"/>
            Download Report
        </Button>
      </div>

      <div id="report-content" className="space-y-6 bg-background p-4">
          <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
            <DataCard cleanedData={report.cleanedData} onDataRefined={handleDataRefined} />
            <InsightsCard 
              initialInsights={report.insights}
              dataSummary={report.dataSummary}
              analysisResults={report.analysisResults}
              cleanedData={report.cleanedData.data}
            />
          </div>
          <VisualizationsSection 
            initialVisualizations={report.visualizations}
            cleanedData={report.cleanedData.data} 
          />
      </div>
    </div>
  );
}
