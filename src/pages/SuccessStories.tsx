import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, Quote, User } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEO/SEOHead";

interface Story {
  id: string;
  name: string;
  rating: number;
  text: string;
  course: string;
}

/**
 * Only add entries here once the student's details are verifiable and they have
 * given consent to be quoted. Until then the page shows a "coming soon" note.
 */
const stories: Story[] = [];

const SuccessStories = () => {
  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Student Stories"
        description="Learn how SimpleLecture's AI-powered SSLC, PUC, NEET and JEE courses work, and what students can expect."
        canonicalUrl="https://simplelecture.com/success-stories"
      />
      <Header />
      <main className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <Badge className="mb-4">Student Stories</Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Student <span className="bg-gradient-primary bg-clip-text text-transparent">Stories</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {stories.length > 0
              ? "10th SSLC students sharing how SimpleLecture helped them prepare for board exams."
              : "Verified student stories will be shared here once they have been collected with consent."}
          </p>
        </div>

        {stories.length > 0 && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stories.map((s) => (
              <Card key={s.id} className="relative hover:shadow-hover transition-all duration-300 group overflow-hidden">
                <div className="absolute top-4 right-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Quote className="w-16 h-16 text-primary" />
                </div>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(s.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <p className="text-muted-foreground mb-6 leading-relaxed">"{s.text}"</p>
                  <Badge variant="secondary" className="mb-6 text-xs">{s.course}</Badge>
                  <div className="flex items-center gap-3 pt-4 border-t">
                    <div className="w-12 h-12 rounded-full bg-primary/10 ring-2 ring-primary/20 flex items-center justify-center">
                      <User className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-bold">{s.name}</p>
                      <p className="text-sm text-muted-foreground">10th SSLC</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default SuccessStories;
