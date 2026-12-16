import { useEffect } from "react";
import { ChatWidget } from "../../components/chat/ChatWidget";
import { FaqSection } from "../../components/landing/FaqSection";
import { Hero } from "../../components/landing/Hero";
import { PolicyStrip } from "../../components/landing/PolicyStrip";
import { ProductGrid } from "../../components/landing/ProductGrid";
import { SiteFooter } from "../../components/landing/SiteFooter";
import { SiteHeader } from "../../components/landing/SiteHeader";
import { useStorefrontStore } from "../../store/storefrontStore";

// The fictional Acme Gadgets storefront, with the support agent embedded as a chat widget.
export const LandingPage = () => {
  const loadPolicy = useStorefrontStore((s) => s.loadPolicy);
  const loadProducts = useStorefrontStore((s) => s.loadProducts);

  useEffect(() => {
    void loadPolicy();
    void loadProducts();
  }, [loadPolicy, loadProducts]);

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
