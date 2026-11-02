import { ContactSection } from "../components/contact/ContactSection";
import { FAQSection } from "../components/faq/FAQSection";
import { FeaturesSection } from "../components/features/FeaturesSection";
import { HeroSection } from "../components/hero/HeroSection";
import { HowItWorksSection } from "../components/how-it-works/HowItWorksSection";
import { PricingSection } from "../components/pricing/PricingSection";
import SoftWellnessDashboard from "../components/SoftWellnessDashboard";

import LoginPage from "./LoginPage";


export const LandingPage = () => {
  return (
    <>
      <HeroSection />

      {/* <LoginPage /> */}

      <SoftWellnessDashboard />

      <FeaturesSection />

      <HowItWorksSection />

      <PricingSection />

      <FAQSection />

      <ContactSection />
    </>
  );
};
