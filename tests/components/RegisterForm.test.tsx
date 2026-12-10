import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RegisterForm } from "@/features/auth";
import { LEGAL_VERSION } from "@/lib/legal";

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
const auth = vi.hoisted(() => ({ signUp: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth")>()),
  getAuthProvider: () => auth,
}));

beforeEach(() => vi.clearAllMocks());

describe("RegisterForm", () => {
  it("ha due checkbox non pre-spuntate e il link all'informativa", () => {
    render(<RegisterForm />);
    const boxes = screen.getAllByRole("checkbox");
    expect(boxes).toHaveLength(2);
    boxes.forEach((b) => expect(b).not.toBeChecked());
    expect(screen.getByRole("link", { name: "Informativa privacy completa" })).toHaveAttribute(
      "href",
      "/legal#privacy",
    );
    expect(screen.getByRole("link", { name: "termini di servizio" })).toHaveAttribute(
      "href",
      "/legal#termini",
    );
  });

  it("senza consensi non invia", async () => {
    const user = userEvent.setup();
    render(<RegisterForm />);
    await user.click(screen.getByRole("button", { name: "Registrati" }));
    expect(screen.getAllByText("Necessario per usare Pitock.")).toHaveLength(2);
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it("invia a signUp i metadati di consenso separati", async () => {
    auth.signUp.mockResolvedValue({ needsEmailConfirmation: true });
    const user = userEvent.setup();
    render(<RegisterForm />);
    await user.type(screen.getByLabelText("Email"), "a@b.it");
    await user.type(screen.getByLabelText("Password"), "12345678");
    await user.type(screen.getByLabelText("Conferma password"), "12345678");
    for (const box of screen.getAllByRole("checkbox")) await user.click(box);
    await user.click(screen.getByRole("button", { name: "Registrati" }));
    expect(auth.signUp).toHaveBeenCalledWith("a@b.it", "12345678", {
      consent_version: LEGAL_VERSION,
      terms_accepted_at: expect.any(String),
      age_confirmed: true,
      health_consent_at: expect.any(String),
    });
  });
});
