import Navbar from "@/components/layout/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import ProblemSection from "@/components/landing/ProblemSection";
import HowItWorksSection from "@/components/landing/HowItWorksSection";
import OrbitScoreSection from "@/components/landing/OrbitScoreSection";
import SkillGapSection from "@/components/landing/SkillGapSection";
import CareerPathFinderSection from "@/components/landing/CareerPathFinderSection";
import RoadmapSection from "@/components/landing/RoadmapSection";
import CareerTwinSection from "@/components/landing/CareerTwinSection";
import DailyMissionsSection from "@/components/landing/DailyMissionsSection";
import FAQSection from "@/components/landing/FAQSection";
import CTASection from "@/components/landing/CTASection";
import Footer from "@/components/layout/Footer";

export default function Home() {
  return (
    <main
      id="top"
      className="min-h-screen"
    >
      <Navbar />

      <HeroSection />

      <ProblemSection />

      <HowItWorksSection />

      <OrbitScoreSection />

      <SkillGapSection />

      <CareerPathFinderSection />

      <RoadmapSection />

      <CareerTwinSection />

      <DailyMissionsSection />

      <FAQSection />

      <CTASection />

      <Footer />
    </main>
  );
}