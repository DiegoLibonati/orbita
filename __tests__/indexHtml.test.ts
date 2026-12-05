import fs from "fs";
import path from "path";

import { screen, within } from "@testing-library/dom";

const html = fs.readFileSync(
  path.resolve(__dirname, "..", "index.html"),
  "utf-8"
);
const parsed = new DOMParser().parseFromString(html, "text/html");

const getMeta = (selector: string): string =>
  parsed.head.querySelector<HTMLMetaElement>(selector)?.content ?? "";

describe("index.html", () => {
  // DOMParser documents have no window, so the body is rendered into the live
  // jsdom document for role-based queries.
  beforeEach(() => {
    document.body.innerHTML = parsed.body.innerHTML;
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  describe("metadata", () => {
    it("should describe Orbita as a free online GLB/GLTF 3D model viewer in the title", () => {
      expect(parsed.title).toBe(
        "Orbita – Free Online 3D Model Viewer (GLB/GLTF) | Three.js"
      );
    });

    it("should keep the meta description under 160 characters", () => {
      const description = getMeta('meta[name="description"]');
      expect(description).toMatch(/GLB/);
      expect(description).toMatch(/GLTF/);
      expect(description.length).toBeGreaterThan(0);
      expect(description.length).toBeLessThan(160);
    });

    it("should keep the social titles and descriptions in sync", () => {
      const ogTitle = getMeta('meta[property="og:title"]');
      const description = getMeta('meta[name="description"]');

      expect(ogTitle).toMatch(/Free Online 3D Model Viewer \(GLB\/GLTF\)/);
      expect(getMeta('meta[name="twitter:title"]')).toBe(ogTitle);
      expect(getMeta('meta[property="og:description"]')).toBe(description);
      expect(getMeta('meta[name="twitter:description"]')).toBe(description);
    });

    it("should let the page extend under the iOS safe areas", () => {
      expect(getMeta('meta[name="viewport"]')).toMatch(/viewport-fit=cover/);
    });
  });

  describe("about section", () => {
    let about: HTMLElement;

    beforeEach(() => {
      about = document.querySelector<HTMLElement>("#about")!;
    });

    it("should not keep a visually hidden SEO block", () => {
      expect(document.querySelector(".visually-hidden")).toBeNull();
    });

    it("should render the about section right after #app, outside of it", () => {
      const app = document.querySelector("#app")!;

      expect(about).toHaveClass("orbita-info");
      expect(app.contains(about)).toBe(false);
      expect(
        app.compareDocumentPosition(about) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    });

    it("should contain the page h1 and the how-to, formats and FAQ headings", () => {
      expect(document.querySelectorAll("h1")).toHaveLength(1);
      expect(
        within(about).getByRole("heading", { level: 1 })
      ).toHaveTextContent("Orbita – free online 3D model viewer");

      const h2s = within(about)
        .getAllByRole("heading", { level: 2 })
        .map((heading) => heading.textContent);
      expect(h2s).toEqual([
        "How to use",
        "Supported formats",
        "Frequently asked questions",
      ]);

      expect(
        within(about).getAllByRole("heading", { level: 3 }).length
      ).toBeGreaterThanOrEqual(3);
      expect(within(about).getAllByRole("listitem").length).toBeGreaterThan(0);
    });

    it("should render the footer right after the about section, outside of it", () => {
      const footer = document.querySelector<HTMLElement>(".orbita-footer")!;

      expect(footer.tagName).toBe("FOOTER");
      expect(about.contains(footer)).toBe(false);
      expect(about.nextElementSibling).toBe(footer);
    });

    it("should link to the author and the source code in the footer", () => {
      const footer = document.querySelector<HTMLElement>(".orbita-footer")!;

      expect(footer).toHaveTextContent(
        "Made by Diego Libonati · Source code on GitHub"
      );
      expect(
        within(footer).getByRole("link", { name: "Diego Libonati" })
      ).toHaveAttribute("href", "https://www.diegolibonati.com.ar/");
      expect(
        within(footer).getByRole("link", { name: "Source code on GitHub" })
      ).toHaveAttribute("href", "https://github.com/DiegoLibonati/orbita");
    });

    it("should keep its text between 300 and 500 words", () => {
      const words = about.textContent.trim().split(/\s+/);
      expect(words.length).toBeGreaterThanOrEqual(300);
      expect(words.length).toBeLessThanOrEqual(500);
    });
  });

  describe("after the app mounts", () => {
    beforeEach(() => {
      jest.spyOn(global, "requestAnimationFrame").mockReturnValue(1);
    });

    it("should keep the about section and its #about anchor target", async () => {
      await import("@/index");
      document.dispatchEvent(new Event("DOMContentLoaded"));

      const app = document.querySelector<HTMLDivElement>("#app")!;
      const viewerLink = within(app).getByRole("link", { name: "How to use" });
      const target = document.getElementById(
        viewerLink.getAttribute("href")!.slice(1)
      );

      expect(app.querySelector("main.orbita-page")).toBeInTheDocument();
      expect(target).toBeInTheDocument();
      expect(app).not.toContainElement(target);
      expect(
        screen.getByRole("heading", { level: 1, name: /3D model viewer/ })
      ).toBeInTheDocument();
    });
  });
});
