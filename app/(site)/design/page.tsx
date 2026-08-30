import { DesignSection } from '@/components/design/DesignSection';
import { TypeSpecimen } from '@/components/design/TypeSpecimen';
import { ColorSwatch } from '@/components/design/ColorSwatch';
import { TestControls } from '@/components/design/TestControls';

export const dynamic = 'force-static';

export default function DesignPage() {
  return (
    <main className="design-page">
      <header className="design-header">
        <p className="technical-label">
          NEOWEB / DESIGN SYSTEM / PHASE 3
        </p>

        <h1>Visual Laboratory</h1>

        <p className="design-introduction">
          A working environment for developing the visual
          language of neoweb.
        </p>
      </header>
      <DesignSection number="01" title="COLOR">
        <div className="color-grid">
          <ColorSwatch
            name="Brand"
            variable="--color-brand"
          />

          <ColorSwatch
            name="Brand Text"
            variable="--color-brand-text"
          />

          <ColorSwatch
            name="Accent"
            variable="--color-accent"
          />

          <ColorSwatch
            name="Ink"
            variable="--color-text"
          />

          <ColorSwatch
            name="Ink Soft"
            variable="--color-text-soft"
          />

          <ColorSwatch
            name="Page"
            variable="--color-page"
          />

          <ColorSwatch
            name="Surface"
            variable="--color-surface"
          />

          <ColorSwatch
            name="Surface Alt"
            variable="--color-surface-alt"
          />

          <ColorSwatch
            name="Border Hairline"
            variable="--color-border-hairline"
          />

          <ColorSwatch
            name="Border"
            variable="--color-border"
          />

          <ColorSwatch
            name="Border Strong"
            variable="--color-border-strong"
          />
        </div>
      </DesignSection>

      <DesignSection number="02" title="TYPOGRAPHY">
        <TypeSpecimen label="DISPLAY">
          <h2 className="display-xl">
            Bringing a Discarded
            <br />
            BornHack 2019 Badge
            <br />
            Back to Life
          </h2>
        </TypeSpecimen>

        <TypeSpecimen label="BODY">
          <p className="body-large">
            A discarded conference badge from Myrorna
            became a programmable embedded platform.
            What started as electronic salvage became an
            investigation into hardware, firmware, buses,
            displays and everything in between.
          </p>
        </TypeSpecimen>

        <TypeSpecimen label="TECHNICAL">
          <p className="mono-large">
            EFM32HG322F64 / USART1 / ST7789 / 3.3V
          </p>
        </TypeSpecimen>

        <TypeSpecimen label="HEADINGS">
          <h1>Heading One</h1>
          <h2>Heading Two</h2>
          <h3>Heading Three</h3>
          <h4>Heading Four</h4>
        </TypeSpecimen>

        <TypeSpecimen label="TEXT">
          <p>
            Technical writing needs comfortable line
            length, generous line height and enough
            contrast without becoming harsh.
          </p>

          <p>
            This is a second paragraph so we can judge
            vertical rhythm rather than looking only at
            isolated typography specimens.
          </p>
        </TypeSpecimen>

        <TypeSpecimen label="LINKS">
          <p>
            <a href="#">A normal content link</a>
          </p>
        </TypeSpecimen>
      </DesignSection>

      <DesignSection number="03" title="ARTICLE">
        <article className="article-test">
          <div className="article-meta">
            <span>ARTICLE / EMBEDDED</span>
            <span>2026-08-05</span>
          </div>

          <div className="article-rule" />

          <h2>
            Bringing a Discarded
            <br />
            BornHack 2019 Badge
            <br />
            Back to Life
          </h2>

          <p className="article-excerpt">
            A discarded conference badge from Myrorna
            became a programmable embedded platform.
          </p>

          <div className="article-details">
            <span>EFM32HG322F64</span>
            <span>ST7789</span>
            <span>USART1</span>
          </div>
        </article>
      </DesignSection>

      <DesignSection number="04" title="PROJECT">
        <div className="project-test">
          <div className="project-header">
            <span>PROJECT / ACTIVE</span>
            <span>2026</span>
          </div>

          <h2>LT1074 Switching Bench Supply</h2>

          <p>
            Adjustable laboratory power supply with
            voltage and current regulation.
          </p>

          <div className="project-specs">
            <div>
              <span>STATUS</span>
              <strong>ACTIVE</strong>
            </div>

            <div>
              <span>STARTED</span>
              <strong>2026</strong>
            </div>

            <div>
              <span>ARTICLES</span>
              <strong>03</strong>
            </div>

            <div>
              <span>NOTES</span>
              <strong>—</strong>
            </div>
          </div>
        </div>
      </DesignSection>

      <DesignSection number="05" title="MUSIC / STRUCTURE">
        <div className="track-list">
          <div>
            <span>01</span>
            <span>Transformer &amp; Rectifier</span>
          </div>

          <div>
            <span>02</span>
            <span>Switching Stage</span>
          </div>

          <div>
            <span>03</span>
            <span>Current Regulation</span>
          </div>

          <div>
            <span>04</span>
            <span>Output Filtering</span>
          </div>

          <div>
            <span>05</span>
            <span>Testing</span>
          </div>
        </div>
      </DesignSection>

      <DesignSection number="06" title="CONTROLS">
        <TestControls />
      </DesignSection>

      <DesignSection number="07" title="TECHNICAL">
        <div className="technical-test">
          <p>
            <code>docker compose up -d --build app</code>
          </p>

          <pre>
            {`SELECT
    id,
    title,
    status
FROM articles
WHERE status = 'published'
ORDER BY published_at DESC;`}
          </pre>
        </div>
      </DesignSection>
    </main>
  );
}
