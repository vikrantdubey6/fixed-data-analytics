
"use client"
import { UploadCloud, LoaderCircle, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { CleanedData } from '@/types';
import { useState, useCallback } from 'react';
import { useDropzone, FileRejection } from 'react-dropzone';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

type FileUploadProps = {
  onFileSubmit: (file: File) => void;
  isLoading: boolean;
};

const MAX_FILE_SIZE = 10485760; // 10 MB

export default function FileUpload({ onFileSubmit, isLoading }: FileUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const { toast } = useToast();

  const onDrop = useCallback((acceptedFiles: File[], fileRejections: FileRejection[]) => {
    if (fileRejections.length > 0) {
        fileRejections.forEach(({ file, errors }) => {
            errors.forEach(error => {
                if (error.code === 'file-too-large') {
                    toast({
                        variant: "destructive",
                        title: "File is too large",
                        description: `The file "${file.name}" exceeds the 10MB limit.`,
                    });
                } else {
                     toast({
                        variant: "destructive",
                        title: "File upload error",
                        description: error.message,
                    });
                }
            });
        });
        setFile(null);
    } else if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
    }
  }, [toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    multiple: false,
    maxSize: MAX_FILE_SIZE,
  });
  
  const handleAnalyzeClick = () => {
    if (file) {
      onFileSubmit(file);
    }
  };

  return (
    <Card className="w-full text-center shadow-2xl shadow-primary/10 rounded-xl bg-card">
      <CardContent className="p-6">
        <div {...getRootProps()} className={`p-10 border-2 border-dashed border-border rounded-lg bg-background cursor-pointer hover:border-primary transition-colors ${isDragActive ? 'border-primary bg-primary/5' : ''}`}>
          <input {...getInputProps()} />
          <div className="flex flex-col items-center justify-center text-muted-foreground">
            <UploadCloud className="h-12 w-12 mb-4 text-primary" />
             {file ? (
                <div className="flex items-center text-foreground font-medium">
                    <FileText className="h-5 w-5 mr-2" />
                    <span>{file.name}</span>
                </div>
            ) : isDragActive ? (
              <p className="text-primary font-semibold">Drop the file here ...</p>
            ) : (
              <>
                <p className="font-semibold text-foreground">Drag & drop or click to upload</p>
                <p className="text-sm mt-1">Supported formats: CSV, PDF, DOCX (Max 10MB)</p>
              </>
            )}
          </div>
        </div>
        <Button 
            onClick={handleAnalyzeClick} 
            disabled={isLoading || !file} 
            className={cn("mt-6 w-full", (isLoading || !file) ? "" : "glowing-btn")}
            size="lg"
        >
          {isLoading ? (
            <>
              <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
              Analyzing Data...
            </>
          ) : (
            'Generate Report'
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
