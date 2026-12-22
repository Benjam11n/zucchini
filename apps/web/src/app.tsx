import { ArrowRight, ArrowUpRight } from "lucide-react";

import { githubRepositoryUrl, latestReleaseUrl } from "./constants";
import PixelBlast from "./pixel-blast";

const copyrightYear = new Date().getFullYear();

export default function App() {
  return (
    <div className="page-shell">
      <div aria-hidden="true" className="pixel-blast">
        <PixelBlast />
        <div className="pixel-blast-noise" />
        <div className="pixel-blast-vignette" />
      </div>
      <nav className="nav">
        <div className="logo">
          <img
            alt="Zucchini"
            src="/branding/app-icon.png"
            width="40"
            height="40"
          />
          <span>Zucchini</span>
        </div>
        <a
          href={githubRepositoryUrl}
          className="btn btn-secondary"
          style={{ fontSize: "0.9rem", padding: "8px 16px" }}
        >
          GitHub
        </a>
      </nav>

      <main>
        <section className="hero">
          <h1>Track habits with momentum.</h1>
          <p className="lede">
            Stay consistent without the cloud. Zucchini keeps your routines
            where they belong, on your machine.
          </p>
          <div className="actions">
            <a href={latestReleaseUrl} className="btn btn-primary">
              Download for macOS <ArrowUpRight size={16} />
            </a>
            <a href={githubRepositoryUrl} className="btn btn-secondary">
              View Source <ArrowRight size={18} />
            </a>
          </div>
          <p className="download-meta">
            Latest release from <a href={latestReleaseUrl}>GitHub Releases</a>
          </p>

          <div className="app-preview-container">
            <div className="app-preview">
              <img
                alt="Zucchini desktop app showing today's habits and progress"
                className="app-preview-image"
                decoding="async"
                height="1051"
                loading="eager"
                src="/product/zucchini-app-preview.webp"
                width="1440"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <p>&copy; {copyrightYear} Zucchini. Built for individuals.</p>
      </footer>
    </div>
  );
}
