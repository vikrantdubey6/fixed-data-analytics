"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import VisualizationsSection from '@/components/visualizations-section';
import { LoaderCircle } from 'lucide-react';

type ProcessedData = {
  cleanedData: {
    data: string;
  };
};

export default function AnalyticsPage() {
  const [processedData, setProcessedData] = useState<ProcessedData | null>(null);
  const router = useRouter();

  useEffect(() => {
    const data = sessionStorage.getItem('processedData');
    if (data) {
      setProcessedData(JSON.parse(data));
    } else {
      router.push('/');
    }
  }, [router]);

  if (!processedData) {
    return (
      <div className="flex justify-center items-center h-[80vh]">
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
          <p>Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in-50 duration-500">
      <VisualizationsSection cleanedData={processedData.cleanedData.data} />
    </div>
  );
}
