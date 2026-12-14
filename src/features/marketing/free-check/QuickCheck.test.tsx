import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QuickCheck } from "./QuickCheck";

const renderAt = (url = "/free-check") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <QuickCheck />
    </MemoryRouter>,
  );

describe("QuickCheck", () => {
  it("explains a bad address instead of running", async () => {
    renderAt();
    await userEvent.type(screen.getByLabelText(/live app's address/i), "github.com/me/shop");
    await userEvent.click(screen.getByRole("button", { name: /check my app/i }));
    expect(screen.getByText(/for a github link, use import instead/i)).toBeInTheDocument();
    expect(screen.queryByText(/checking/i)).not.toBeInTheDocument();
  });

  it("runs the check and shows the score and the locked checks", async () => {
    renderAt("/free-check?url=myshop.in");
    expect(screen.getByLabelText(/live app's address/i)).toHaveValue("myshop.in");
    await userEvent.click(screen.getByRole("button", { name: /check my app/i }));
    expect(await screen.findByText("Database rules")).toBeInTheDocument();
    expect(screen.getByText(/myshop\.in/)).toBeInTheDocument();
  });

  it("shows an error for a site that is down", async () => {
    renderAt("/free-check?url=broken.example.com");
    await userEvent.click(screen.getByRole("button", { name: /check my app/i }));
    expect(await screen.findByText(/could not load that site/i)).toBeInTheDocument();
  });
});
