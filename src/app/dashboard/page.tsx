"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Dashboard from '@/components/dashboard';
import type { Report } from '@/types';
import { LoaderCircle } from 'lucide-react';

export default function DashboardPage() {
  const [processedData, setProcessedData] = useState<Report | null>(null);
  const router = useRouter();

  useEffect(() => {
    try {
      const data = sessionStorage.getItem('processedData');
      if (data) {
        setProcessedData(JSON.parse(data));
      } else {
        // If no data in session, redirect to home to upload a file.
        router.push('/');
      }
    } catch (error) {
      console.error("Failed to parse processed data from session storage:", error);
      router.push('/');
    }
  }, [router]);

  if (!processedData) {
     return (
        <div className="flex justify-center items-center h-[80vh]">
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
              <p>Loading analysis...</p>
            </div>
        </div>
      )
  }

  return (
    <Dashboard initialData={processedData} />
  );
}
