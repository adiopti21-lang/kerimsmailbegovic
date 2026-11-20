import "./setup-rtl";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ChatWidget from "@/components/ChatWidget";
import { MAX_MESSAGE_CHARS } from "@/lib/chat/limits";

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
  );
});

async function openChat() {
  const user = userEvent.setup();
  const { container } = render(<ChatWidget />);
  await user.click(container.querySelector("button") as HTMLButtonElement);
  return { user, box: (await screen.findByRole("textbox")) as HTMLTextAreaElement };
}

describe("ChatWidget length limit", () => {
  it("caps the textarea at the shared limit", async () => {
    const { box } = await openChat();
    expect(MAX_MESSAGE_CHARS).toBe(3500);
    expect(box.maxLength).toBe(3500);
  });

  it("shows a counter that follows the typing", async () => {
    const { user, box } = await openChat();
    expect(screen.getByText("0 / 3500")).toBeTruthy();
    await user.type(box, "Zdravo");
    expect(screen.getByText("6 / 3500")).toBeTruthy();
  });

  it("switches the counter to a warning near the limit", async () => {
    const { box } = await openChat();
    const { fireEvent } = await import("@testing-library/react");
    fireEvent.change(box, { target: { value: "a".repeat(3400) } });
    const counter = screen.getByText("3400 / 3500");
    expect(counter.getAttribute("data-warn")).toBe("true");
    fireEvent.change(box, { target: { value: "a".repeat(10) } });
    expect(screen.getByText("10 / 3500").getAttribute("data-warn")).toBe("false");
  });
});
