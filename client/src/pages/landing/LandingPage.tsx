import { ChatWidget } from "../../components/chat/ChatWidget";
import { FaqSection } from "../../components/landing/FaqSection";
import { Hero } from "../../components/landing/Hero";
import { PolicyStrip } from "../../components/landing/PolicyStrip";
import { ProductGrid } from "../../components/landing/ProductGrid";
import { SiteFooter } from "../../components/landing/SiteFooter";
import { SiteHeader } from "../../components/landing/SiteHeader";

// The fictional Acme Gadgets storefront, with the support agent embedded as a chat widget.
export const LandingPage = () => {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <main>
        <Hero />
        <ProductGrid />
        <PolicyStrip />
        <FaqSection />
      </main>
      <SiteFooter />
      <ChatWidget />
    </div>
  );
};
