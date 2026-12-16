import { Route, Routes } from "react-router";
import { AdminLayout } from "./components/admin/AdminLayout";
import { ConversationDetailPage } from "./pages/admin/ConversationDetailPage";
import { ConversationsPage } from "./pages/admin/ConversationsPage";
import { KnowledgePage } from "./pages/admin/KnowledgePage";
import { OrdersPage } from "./pages/admin/OrdersPage";
import { OverviewPage } from "./pages/admin/OverviewPage";
import { ProductsPage } from "./pages/admin/ProductsPage";
import { ResetPasswordPage } from "./pages/admin/ResetPasswordPage";
import { TicketsPage } from "./pages/admin/TicketsPage";
import { ChatPage } from "./pages/chat/ChatPage";
import { LandingPage } from "./pages/landing/LandingPage";

export const App = () => {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/chat" element={<ChatPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<OverviewPage />} />
        <Route path="conversations" element={<ConversationsPage />} />
        <Route path="conversations/:id" element={<ConversationDetailPage />} />
        <Route path="tickets" element={<TicketsPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="knowledge" element={<KnowledgePage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
      </Route>
    </Routes>
  );
};
