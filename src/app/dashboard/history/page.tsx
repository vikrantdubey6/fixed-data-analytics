"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Report } from "@/types";
import { useAuth } from "@/context/auth-context";
import { useRouter } from 'next/navigation';

export default function HistoryPage() {
    const [reports, setReports] = useState<Report[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const { user } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (user) {
            try {
                const historyKey = `reportHistory_${user.email}`;
                const storedHistory = localStorage.getItem(historyKey);
                if (storedHistory) {
                    setReports(JSON.parse(storedHistory));
                }
            } catch (error) {
                console.error("Failed to parse report history:", error);
                // Handle corrupted data, e.g., by clearing it
                // localStorage.removeItem(`reportHistory_${user.email}`);
            }
        }
        setIsLoading(false);
    }, [user]);

    const handleViewReport = (report: Report) => {
        sessionStorage.setItem('processedData', JSON.stringify(report));
        router.push('/dashboard');
    }

    return (
        <div className="space-y-6 animate-in fade-in-50 duration-500">
            <div className="flex items-center gap-3">
                <History className="h-6 w-6 text-primary" />
                <div>
                    <h1 className="text-2xl font-bold">Report History</h1>
                    <p className="text-muted-foreground">Review your past data analysis reports.</p>
                </div>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Past Reports</CardTitle>
                    <CardDescription>
                        Here are the reports you've generated previously.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {isLoading ? (
                            <p>Loading history...</p>
                        ) : reports.length > 0 ? (
                            reports.map((report) => (
                                <div key={report.id} className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                                    <div className="flex items-center gap-4">
                                        <FileText className="h-6 w-6 text-muted-foreground" />
                                        <div>
                                            <p className="font-semibold">{report.name}</p>
                                            <p className="text-sm text-muted-foreground">
                                                Generated on {report.date} &bull; {report.records} records
                                            </p>
                                        </div>
                                    </div>
                                    <Button variant="outline" size="sm" onClick={() => handleViewReport(report)}>
                                        View Report
                                    </Button>
                                </div>
                            ))
                        ) : (
                           <div className="text-center py-10 border-2 border-dashed rounded-lg">
                                <p className="text-muted-foreground">You have no past reports.</p>
                                <Button variant="link" onClick={() => router.push('/')}>Analyze a new dataset</Button>
                           </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
