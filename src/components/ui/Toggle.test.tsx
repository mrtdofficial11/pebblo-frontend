import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toggle } from "./primitives";

describe("Toggle", () => {
  it("is a labelled switch that reports the new value", async () => {
    const onChange = vi.fn();
    render(<Toggle checked={false} onChange={onChange} label="Re-scan every week" hint="Off for now" />);
    const sw = screen.getByRole("switch", { name: /re-scan every week/i });
    expect(sw).not.toBeChecked();
    expect(screen.getByText("Off for now")).toBeInTheDocument();
    await userEvent.click(sw);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("does nothing when disabled", async () => {
    const onChange = vi.fn();
    render(<Toggle checked onChange={onChange} label="Alerts" disabled />);
    await userEvent.click(screen.getByRole("switch", { name: "Alerts" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
