
"use client";

import { useState } from "react";
import FileUpload from "@/components/file-upload";
import { useToast } from "@/hooks/use-toast";
import type { Report } from "@/types";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";
import { processData } from "./actions";

const Logo = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2L2 7V17L12 22L22 17V7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
    <path d="M2 7L12 12L22 7" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
    <path d="M12 12V22" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
  </svg>
)

const FeatureIcon1 = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M14.5 3.5C14.5 3.5 16.5 2.5 18 4C19.5 5.5 18.5 7.5 18.5 7.5L8.5 17.5L5.5 18.5L6.5 15.5L14.5 7.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M12.5 5.5L16.5 9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M6 13L10.5 17.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M18 13L14 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);

const FeatureIcon2 = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 8V12L14 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);

const FeatureIcon3 = () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 8C19.6569 8 21 6.65685 21 5C21 3.34315 19.6569 2 18 2C16.3431 2 15 3.34315 15 5C15 6.65685 16.3431 8 18 8Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M6 15C7.65685 15 9 13.6569 9 12C9 10.3431 7.65685 9 6 9C4.34315 9 3 10.3431 3 12C3 13.6569 4.34315 15 6 15Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M18 22C19.6569 22 21 20.6569 21 19C21 17.3431 19.6569 16 18 16C16.3431 16 15 17.3431 15 19C15 20.6569 16.3431 22 18 22Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M8.59003 13.51L15.42 17.49" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M15.41 6.51001L8.59003 10.49" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);


export default function Home() {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { toast } = useToast();
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();

  const handleFileSubmit = async (file: File) => {
    setIsLoading(true);
    const reader = new FileReader();
    
    reader.onload = async () => {
      try {
        const fileContent = reader.result as string;
        const result = await processData(fileContent, file.name);

        if ('error' in result) {
          handleError(result.error as string);
        } else if ('cleanedData' in result) {
          const report: Report = {
            id: new Date().toISOString(),
            name: file.name,
            date: new Date().toLocaleDateString('en-CA'),
            records: result.cleanedData.data.split('\n').length - 1,
            cleanedData: result.cleanedData,
            dataSummary: result.dataSummary,
            analysisResults: result.analysisResults,
            insights: null as any,
            visualizations: [],
          };
          handleDataProcessed(report);
        } else {
            handleError("The analysis returned an unexpected result format.");
        }
      } catch (e: any) {
        console.error("Error in file processing:", e);
        handleError(`An unexpected client-side error occurred: ${e.message}`);
      } finally {
        setIsLoading(false);
      }
    };

    reader.onerror = () => {
      handleError("Failed to read the file.");
      setIsLoading(false);
    };

    reader.readAsText(file);
  };

  const handleDataProcessed = (report: Report) => {
    sessionStorage.setItem('processedData', JSON.stringify(report));
    
    if (user) {
      try {
        const historyKey = `reportHistory_${user.email}`;
        const history: Report[] = JSON.parse(localStorage.getItem(historyKey) || '[]');
        history.unshift(report);
        localStorage.setItem(historyKey, JSON.stringify(history.slice(0, 20)));
      } catch (e) {
        console.error("Could not save to history:", e);
      }
    }
    
    if (isAuthenticated) {
      router.push('/dashboard');
    } else {
      toast({
        title: "Analysis Complete",
        description: "Log in or sign up to view your detailed report.",
        action: (
          <Button onClick={() => router.push('/login')}>Login</Button>
        ),
      });
    }
  };

  const handleError = (error: string) => {
    toast({
      variant: "destructive",
      title: "An error occurred",
      description: error,
    });
    setIsLoading(false);
  };

  const featureVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: i * 0.2,
        duration: 0.5,
      },
    }),
  };
  
  const features = [
    { icon: <FeatureIcon1 />, title: "Smart Data Cleaning", description: "AI automatically cleans your data, handling missing values, duplicates, and formatting issues." },
    { icon: <FeatureIcon2 />, title: "AI-Generated Insights", description: "Discover key trends, patterns, and risks with AI-powered textual summaries of your data." },
    { icon: <FeatureIcon3 />, title: "Interactive Visualizations", description: "Get instant charts and graphs, and build your own to explore your data visually." }
  ]

  return (
    <div className="flex flex-col min-h-screen bg-transparent">
      <main className="flex-1">
        <section id="hero" className="w-full pt-20 pb-24 md:pt-32 md:pb-36 lg:pt-40 lg:pb-48">
          <div className="container mx-auto px-4 text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h1 className="text-4xl md:text-6xl font-extrabold tracking-tighter mb-6 bg-clip-text text-transparent bg-gradient-to-r from-primary via-blue-400 to-indigo-600">
                Instant Clarity from Complex Data
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-10">
                Stop drowning in spreadsheets. Upload your data and let our AI instantly clean it, reveal insights, and generate visualizations. Your automated data analyst is here.
              </p>
              <div className="w-full max-w-2xl mx-auto">
                <FileUpload 
                    onFileSubmit={handleFileSubmit}
                    isLoading={isLoading} 
                  />
              </div>
              <p className="text-xs text-muted-foreground mt-4">Get started by uploading a file. Your interactive report awaits.</p>
            </motion.div>
          </div>
        </section>

        <section id="features" className="w-full py-16 bg-muted/30">
            <div className="container mx-auto px-4 text-center">
                <h2 className="section-title">Transform Your Data Workflow</h2>
                <p className="text-muted-foreground max-w-2xl mx-auto mb-12">DataScribe AI provides an end-to-end solution for data analysis, from cleaning to insight.</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {features.map((feature, i) => (
                      <motion.div 
                        key={feature.title}
                        className="p-8 attractive-card flex flex-col items-center text-center"
                        custom={i}
                        variants={featureVariants}
                        initial="hidden"
                        whileInView="visible"
                        viewport={{ once: true }}
                      >
                        <div className="mb-4 text-primary">{feature.icon}</div>
                        <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                        <p className="text-muted-foreground">{feature.description}</p>
                      </motion.div>
                    ))}
                </div>
            </div>
        </section>
        
        <section id="how-it-works" className="w-full py-20">
          <div className="container mx-auto px-4 text-center">
            <h2 className="section-title">Get Your Analysis in 3 Simple Steps</h2>
            <div className="grid md:grid-cols-3 gap-8 text-left mt-12">
              <div className="flex flex-col items-center text-center">
                <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary font-bold text-2xl mb-4">1</div>
                <h3 className="font-bold text-xl mb-2">Upload Your Data</h3>
                <p className="text-muted-foreground">Securely upload your CSV, PDF, or DOCX file. We take a quick sample to get started.</p>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary font-bold text-2xl mb-4">2</div>
                <h3 className="font-bold text-xl mb-2">AI Performs Analysis</h3>
                <p className="text-muted-foreground">Our AI cleans the data, generates key insights, and suggests the best visualizations to tell your data's story.</p>
              </div>
              <div className="flex flex-col items-center text-center">
                <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary font-bold text-2xl mb-4">3</div>
                <h3 className="font-bold text-xl mb-2">Explore Your Report</h3>
                <p className="text-muted-foreground">Log in to view your interactive dashboard, customize charts, and ask questions about your data.</p>
              </div>
            </div>
          </div>
        </section>
        
        <section id="pricing" className="w-full py-16 bg-muted/30">
          <div className="container mx-auto px-4 text-center">
            <h2 className="section-title">Pricing Plans</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-12">Choose a plan that fits your needs. Start for free.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <PricingCard title="Free" price="$0" features={["1 report/day", "Basic data cleaning", "AI Insights", "Email support"]} popular={false} />
              <PricingCard title="Pro" price="$29" features={["Unlimited reports", "Advanced data cleaning", "Custom visualizations", "Priority support"]} popular={true} />
              <PricingCard title="Enterprise" price="Contact Us" features={["Team accounts", "API access", "Dedicated support", "Custom integrations"]} popular={false} />
            </div>
          </div>
        </section>

        <section id="cta" className="w-full py-24">
            <div className="container mx-auto px-4 text-center">
                 <h2 className="section-title">Ready to Unlock Your Data's Potential?</h2>
                 <p className="text-muted-foreground mb-8 max-w-xl mx-auto">Get started for free today. No credit card required. See what insights are hidden in your data in just a few minutes.</p>
                 <Button size="lg" onClick={() => router.push('/signup')}>
                    Get Started Free <ArrowRight className="ml-2 h-5 w-5"/>
                </Button>
            </div>
        </section>

      </main>
    </div>
  );
}

const PricingCard = ({ title, price, features, popular }: { title: string; price: string; features: string[]; popular: boolean; }) => (
  <motion.div
    className={`p-8 flex flex-col attractive-card ${popular ? 'border-primary ring-2 ring-primary' : ''}`}
    whileHover={{ y: -5, boxShadow: "0px 10px 20px rgba(0,0,0,0.1)"}}
    >
    {popular && <div className="text-center"><span className="text-xs font-bold bg-primary text-primary-foreground py-1 px-3 rounded-full -mt-12 mb-4 inline-block">Most Popular</span></div>}
    <h3 className="text-2xl font-bold text-center mb-4">{title}</h3>
    <p className="text-4xl font-bold text-center mb-6">{price}<span className="text-lg font-normal text-muted-foreground">{price.startsWith('$') ? '/mo' : ''}</span></p>
    <ul className="space-y-4 text-muted-foreground flex-1">
      {features.map(feature => (
        <li key={feature} className="flex items-center">
          <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
          {feature}
        </li>
      ))}
    </ul>
    <Button className="w-full mt-8" variant={popular ? 'default' : 'outline'}>
      Get Started
    </Button>
  </motion.div>
);
