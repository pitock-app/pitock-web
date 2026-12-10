import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SiteFooter } from "@/components/layout";

const pathname = vi.hoisted(() => ({ current: "/dashboard" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

describe("SiteFooter", () => {
  it("mostra solo i link legali in italiano", () => {
    pathname.current = "/dashboard";
    render(<SiteFooter />);
    const nav = screen.getByRole("navigation", { name: "Note legali" });
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/legal#privacy");
    expect(screen.getByRole("link", { name: "Cookie" })).toHaveAttribute("href", "/cookie");
    expect(screen.getByRole("link", { name: "Termini" })).toHaveAttribute("href", "/legal#termini");
    expect(nav).toHaveTextContent(`© ${new Date().getFullYear()} Pitock`);
  });

  it("in inglese quando la landing passa lang", () => {
    pathname.current = "/";
    render(<SiteFooter lang="en" />);
    expect(screen.getByRole("link", { name: "Cookies" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/legal#termini");
  });

  it("sulla landing il footer del layout non si disegna (lo monta la landing)", () => {
    pathname.current = "/";
    render(<SiteFooter />);
    expect(screen.queryByRole("contentinfo")).toBeNull();
  });
});
