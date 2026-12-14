import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { BuilderState, Project } from "@/types";
import { useBuilder } from "./store";
import { FollowUpQueue } from "./chat/FollowUpQueue";

const project = { id: "p_test", name: "Test" } as Project;
const state = (): BuilderState =>
  ({
    files: [{ path: "src/App.tsx", content: "", language: "tsx" }],
    html: "<html></html>",
    messages: [{ id: "m_reply", role: "assistant", text: "Working", steps: [], createdAt: new Date().toISOString() }],
    versions: [],
    logs: [],
    instructions: "",
  }) as unknown as BuilderState;

describe("follow-ups while the AI works", () => {
  beforeEach(() => {
    useBuilder.getState().init(project, state());
    useBuilder.setState({ streamingId: "m_reply" });
  });

  it("queues a follow-up and notes it on the running reply", () => {
    useBuilder.getState().followUp("Make the header blue", "build", "INR");
    const st = useBuilder.getState();
    expect(st.followUps).toMatchObject([{ text: "Make the header blue", mode: "build", currency: "INR" }]);
    expect(st.s!.messages[0].steps!.at(-1)!.label).toMatch(/Got your follow-up: "Make the header blue"/);
  });

  it("shortens long follow-ups in the note", () => {
    useBuilder.getState().followUp("x".repeat(80), "plan", "INR");
    expect(useBuilder.getState().s!.messages[0].steps!.at(-1)!.label).toContain("…");
  });

  it("lists queued follow-ups and removes one", async () => {
    useBuilder.getState().followUp("First", "build", "INR");
    useBuilder.getState().followUp("Second", "plan", "INR");
    render(<FollowUpQueue />);
    expect(screen.getByText("Up next (2)")).toBeInTheDocument();
    const items = screen.getAllByRole("listitem");
    expect(within(items[0]).getByText("First")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove follow-up: First" }));
    expect(screen.getByText("Up next (1)")).toBeInTheDocument();
    expect(useBuilder.getState().followUps.map((f) => f.text)).toEqual(["Second"]);
  });

  it("renders nothing when the queue is empty", () => {
    const { container } = render(<FollowUpQueue />);
    expect(container).toBeEmptyDOMElement();
  });
});
