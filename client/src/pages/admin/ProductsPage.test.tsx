import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as productsApi from "../../api/products";
import { useAdminStore } from "../../store/adminStore";
import { ProductsPage } from "./ProductsPage";

vi.mock("../../api/products", () => ({ getProducts: vi.fn() }));
const api = vi.mocked(productsApi);

beforeEach(() => {
  vi.resetAllMocks();
  useAdminStore.setState(useAdminStore.getInitialState(), true);
});

describe("ProductsPage", () => {
  it("lists each product with its image, category and price, and no way to edit it", async () => {
    api.getProducts.mockResolvedValue([
      {
        id: "usb-c-cable",
        name: "USB-C Cable",
        description: "Braided, 2 m.",
        price: "7.25",
        category: "accessories",
        imageUrl: "/images/products/usb-c-cable.svg",
      },
    ]);
    render(<ProductsPage />);

    const row = await screen.findByRole("row", { name: /USB-C Cable/ });
    expect(within(row).getByText("Braided, 2 m.")).toBeInTheDocument();
    expect(within(row).getByText("Accessories")).toBeInTheDocument();
    expect(within(row).getByText("$7.25")).toBeInTheDocument();
    expect(within(row).getByRole("img", { name: "USB-C Cable" })).toHaveAttribute(
      "src",
      "/images/products/usb-c-cable.svg",
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("explains an empty list", async () => {
    api.getProducts.mockResolvedValue([]);
    render(<ProductsPage />);

    expect(await screen.findByText(/Run the seed script/)).toBeInTheDocument();
  });
});
