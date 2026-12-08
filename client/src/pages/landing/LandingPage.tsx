import { ChatWidget } from "../../components/chat/ChatWidget";
import { DemoBanner } from "../../components/landing/DemoBanner";
import { Hero } from "../../components/landing/Hero";
import { PolicyStrip } from "../../components/landing/PolicyStrip";
import { ProductGrid } from "../../components/landing/ProductGrid";
import { SiteFooter } from "../../components/landing/SiteFooter";
import { SiteHeader } from "../../components/landing/SiteHeader";

// The fictional Acme Gadgets storefront, with the support agent embedded as a chat widget.
export const LandingPage = () => {
  return (
    <div className="min-h-screen bg-white">
      <DemoBanner />
      <SiteHeader />
      <main>
        <Hero />
        <ProductGrid />
        <PolicyStrip />
      </main>
      <SiteFooter />
      <ChatWidget />
    </div>
  );
};
