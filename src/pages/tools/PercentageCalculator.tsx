import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, X } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEO/SEOHead";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { MAX_SUBJECTS, passLine, scoreBand, summarize, validatePassMark } from "@/lib/tools/percentage";

interface Row {
  id: number;
  name: string;
  obtained: string;
  max: string;
}

const CANONICAL = "https://simplelecture.com/tools/percentage-calculator/";
// Kept under 60 characters including the brand suffix.
const TITLE = "Percentage Calculator for SSLC, PUC & CBSE | SimpleLecture";
const DESCRIPTION =
  "Free exam marks percentage calculator for SSLC, PUC and CBSE results. Add subject marks to get your total, percentage and a simple grade band instantly.";

// Visible FAQ below; FAQPage JSON-LD is built from the same list so the two never drift.
const FAQS = [
  {
    q: "How is the percentage calculated?",
    a: "Add the marks you scored in all subjects, divide by the total maximum marks, and multiply by 100. For example, 450 out of 500 is 90%.",
  },
  {
    q: "Is this an official result or grade calculator?",
    a: "No. It gives a simple percentage of your total marks. Boards may use their own grading, rounding or best-of-subjects rules, so always check your official marks card.",
  },
  {
    q: "Does it work for SSLC, PUC and CBSE marks?",
    a: "Yes. Enter the marks obtained and maximum marks for each subject (up to 6) from your SSLC, PUC, CBSE or any other exam, and it works out the total and percentage.",
  },
  {
    q: "Is the percentage calculator free?",
    a: "Yes. It is free to use, needs no sign-up, and works on mobile and desktop.",
  },
];

const STRUCTURED_DATA = [
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Percentage Calculator",
    url: CANONICAL,
    description: DESCRIPTION,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  },
];

let nextId = 1;
const newRow = (): Row => ({ id: nextId++, name: "", obtained: "", max: "" });
const initialRows = () => [newRow(), newRow(), newRow()];

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

const PercentageCalculator = () => {
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [passMark, setPassMark] = useState("");

  const summary = useMemo(() => summarize(rows), [rows]);
  const pass = validatePassMark(passMark);

  const update = (id: number, field: keyof Omit<Row, "id">, value: string) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  const addRow = () => setRows((rs) => (rs.length >= MAX_SUBJECTS ? rs : [...rs, newRow()]));
  const removeRow = (id: number) => setRows((rs) => (rs.length <= 1 ? rs : rs.filter((r) => r.id !== id)));
  const reset = () => {
    setRows(initialRows());
    setPassMark("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEOHead title={TITLE} description={DESCRIPTION} canonicalUrl={CANONICAL} structuredData={STRUCTURED_DATA} />
      <Header />
      <main className="container mx-auto px-4 py-10 md:py-16 max-w-3xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-3">Percentage Calculator</h1>
          <p className="text-muted-foreground mb-2">
            A free marks calculator for SSLC, PUC and CBSE exam results. It adds up your subject marks and works out
            your total and overall percentage, with a simple score band as a guide.
          </p>
          <p className="text-muted-foreground">
            Enter the marks you scored and the maximum marks for each subject. Your total and percentage update as you type.
          </p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-xl">Your marks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {rows.map((row, i) => {
              const n = i + 1;
              const result = summary.rows[i];
              const error = result?.status === "error" ? result.error : null;
              const errId = `subject-${row.id}-error`;
              const labelCls = i === 0 ? "sm:not-sr-only" : "sm:sr-only";
              return (
                <div key={row.id} className="rounded-lg bg-muted/40 p-3 sm:bg-transparent sm:p-0">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <div className="flex-1 space-y-1">
                      <Label htmlFor={`name-${row.id}`} className={labelCls}>
                        Subject {n}
                      </Label>
                      <Input
                        id={`name-${row.id}`}
                        aria-label={`Subject ${n} name`}
                        placeholder={`Subject ${n}`}
                        value={row.name}
                        onChange={(e) => update(row.id, "name", e.target.value)}
                      />
                    </div>
                    <div className="flex gap-2 items-end">
                      <div className="flex-1 sm:w-28 sm:flex-none space-y-1">
                        <Label htmlFor={`obt-${row.id}`} className={labelCls}>
                          Obtained
                        </Label>
                        <Input
                          id={`obt-${row.id}`}
                          type="text"
                          inputMode="decimal"
                          aria-label={`Subject ${n} marks obtained`}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? errId : undefined}
                          className={cn(error && "border-destructive")}
                          placeholder="e.g. 85"
                          value={row.obtained}
                          onChange={(e) => update(row.id, "obtained", e.target.value)}
                        />
                      </div>
                      <div className="flex-1 sm:w-28 sm:flex-none space-y-1">
                        <Label htmlFor={`max-${row.id}`} className={labelCls}>
                          Max
                        </Label>
                        <Input
                          id={`max-${row.id}`}
                          type="text"
                          inputMode="decimal"
                          aria-label={`Subject ${n} maximum marks`}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? errId : undefined}
                          className={cn(error && "border-destructive")}
                          placeholder="e.g. 100"
                          value={row.max}
                          onChange={(e) => update(row.id, "max", e.target.value)}
                        />
                      </div>
                      {rows.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove subject ${n}`}
                          onClick={() => removeRow(row.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                  {error && (
                    <p id={errId} role="alert" className="mt-1 text-sm text-destructive">
                      {error}
                    </p>
                  )}
                </div>
              );
            })}

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button type="button" variant="outline" onClick={addRow} disabled={rows.length >= MAX_SUBJECTS}>
                <Plus className="h-4 w-4 mr-1" /> Add subject
              </Button>
              <Button type="button" variant="ghost" onClick={reset}>
                Reset
              </Button>
              {rows.length >= MAX_SUBJECTS && (
                <span className="text-sm text-muted-foreground">Maximum of 6 subjects.</span>
              )}
            </div>

            <div className="space-y-1 pt-4">
              <Label htmlFor="pass-mark">Pass mark (%)</Label>
              <Input
                id="pass-mark"
                type="text"
                inputMode="decimal"
                className={cn("w-full sm:w-40", pass.status === "error" && "border-destructive")}
                placeholder="e.g. 35"
                value={passMark}
                aria-invalid={pass.status === "error" ? true : undefined}
                aria-describedby={pass.status === "error" ? "pass-mark-help pass-mark-error" : "pass-mark-help"}
                onChange={(e) => setPassMark(e.target.value)}
              />
              <p id="pass-mark-help" className="text-sm text-muted-foreground">
                Optional. Enter the pass percentage your board or school uses.
              </p>
              {pass.status === "error" && (
                <p id="pass-mark-error" role="alert" className="text-sm text-destructive">
                  {pass.error}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6 border-primary/30" aria-live="polite">
          <CardHeader>
            <CardTitle className="text-xl">Your result</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {summary.hasErrors ? (
              <p className="text-muted-foreground">Fix the highlighted subjects to see your percentage.</p>
            ) : summary.percentage === null ? (
              <p className="text-muted-foreground">
                Enter marks obtained and maximum marks for at least one subject to see your percentage.
              </p>
            ) : (
              <>
                <p>
                  Total marks: <span className="font-semibold">{fmt(summary.totalObtained)} / {fmt(summary.totalMax)}</span>
                </p>
                <p className="text-4xl font-bold text-primary">{summary.percentage.toFixed(2)}%</p>
                <p className="text-muted-foreground">
                  {scoreBand(summary.percentage)}. Score bands are a simple guide, not an official board grade.
                </p>
                {pass.status === "ok" &&
                  (() => {
                    const line = passLine(summary.percentage, pass.value);
                    return (
                      <p className={cn("font-medium", line.passed ? "text-primary" : "text-destructive")}>{line.text}</p>
                    );
                  })()}
              </>
            )}
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground mb-10">
          This calculator gives a simple percentage of total marks. Boards may use their own grading, rounding or
          best-of-subjects rules, so always check your official marks card.
        </p>

        <section aria-labelledby="faq-heading" className="mb-10">
          <h2 id="faq-heading" className="text-2xl font-bold mb-4">
            Frequently asked questions
          </h2>
          <div className="space-y-4">
            {FAQS.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold mb-1">{f.q}</h3>
                <p className="text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="text-center">
          <p className="font-semibold mb-3">Want to score higher next time?</p>
          <Button asChild>
            <Link to="/programs/">Explore courses</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PercentageCalculator;
