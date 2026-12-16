import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as productsApi from "../../api/products";
import * as storePolicyApi from "../../api/storePolicy";
import { useStorefrontStore } from "../../store/storefrontStore";
import { LandingPage } from "./LandingPage";

vi.mock("../../api/storePolicy", () => ({ getStorePolicy: vi.fn() }));
const api = vi.mocked(storePolicyApi);
vi.mock("../../api/products", () => ({ getProducts: vi.fn() }));
const products = vi.mocked(productsApi);
// The chat has its own tests, and would call its API here.
vi.mock("../../components/chat/ChatWidget", () => ({ ChatWidget: () => null }));

const renderPage = () =>
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.resetAllMocks();
  useStorefrontStore.setState(useStorefrontStore.getInitialState(), true);
  products.getProducts.mockResolvedValue([]);
});

describe("policy text on the store page", () => {
  // Deliberately not the original values, so text that is still hardcoded fails the test.
  it("shows the values from the database in the hero, the policy strip and the FAQ", async () => {
    api.getStorePolicy.mockResolvedValue({
      returnWindowDays: 10,
      returnShippingFee: "7.50",
      refundDays: "8–9",
      freeShippingMinimum: "75.00",
      standardShippingFee: "4.25",
      standardShippingDays: "4–6",
      expressShippingFee: "20.00",
      expressShippingDays: "2",
      warrantyYears: 2,
    });
    renderPage();

    expect(await screen.findByText("10-day returns")).toBeInTheDocument();
    expect(screen.getByText("Free shipping over $75")).toBeInTheDocument();
    expect(screen.getByText("2-year warranty")).toBeInTheDocument();
    expect(screen.getByText(/Free standard shipping on orders over \$75\./)).toBeInTheDocument();
    expect(
      screen.getByText(
        /takes 4–6 business days and is free on orders over \$75 \(a flat \$4\.25 otherwise\)\. Express takes 2 business days for \$20\./,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/can come back within 10 days/)).toBeInTheDocument();
    expect(screen.getByText(/within 8–9 business days .* \$7\.50 otherwise/)).toBeInTheDocument();
    expect(screen.getByText(/a 2-year limited warranty/)).toBeInTheDocument();
  });

  it("leaves the numbers out, rather than guessing, when they can't be loaded", async () => {
    api.getStorePolicy.mockRejectedValue(new Error("offline"));
    renderPage();

    expect(await screen.findByText("Returns")).toBeInTheDocument();
    expect(screen.queryByText(/-day returns/)).not.toBeInTheDocument();
    expect(screen.getAllByText(/We can't show this answer right now/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Yes, we ship to the United States and Canada/)).toBeInTheDocument();
  });
});

describe("products on the store page", () => {
  it("shows the products from the database, and filters them by category", async () => {
    // Deliberately not the original price, so a price that is still hardcoded fails the test.
    products.getProducts.mockResolvedValue([
      {
        id: "smart-watch",
        name: "Smart Watch",
        description: "Tells the time.",
        price: "149.50",
        category: "wearables",
        imageUrl: "/images/products/smart-watch.svg",
      },
      {
        id: "desk-lamp",
        name: "Desk Lamp",
        description: "Warm light.",
        price: "30.00",
        category: "accessories",
        imageUrl: "https://example.com/lamp.png",
      },
    ]);
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole("heading", { name: "Smart Watch" })).toBeInTheDocument();
    expect(screen.getByText("Tells the time.")).toBeInTheDocument();
    expect(screen.getByText("$149.50")).toBeInTheDocument();
    expect(screen.getByText("$30.00")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Smart Watch" })).toHaveAttribute(
      "src",
      "/images/products/smart-watch.svg",
    );
    expect(screen.getByRole("img", { name: "Desk Lamp" })).toHaveAttribute(
      "src",
      "https://example.com/lamp.png",
    );
    expect(screen.queryByText("Wireless Headphones")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Wearables" }));
    expect(screen.getByRole("heading", { name: "Smart Watch" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Desk Lamp" })).not.toBeInTheDocument();
  });

  it("says so, instead of showing old prices, when they can't be loaded", async () => {
    products.getProducts.mockRejectedValue(new Error("offline"));
    renderPage();

    expect(await screen.findByText(/We can't show our products right now/)).toBeInTheDocument();
  });
});
