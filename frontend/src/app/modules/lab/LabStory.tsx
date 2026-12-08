import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useEngineeringAboutSection, useRelevantExperienceContent } from '../../lib/contentHooks';
import { FlowText } from './FlowText';
import './lab.css';
import './story.css';

type Highlight = { icon?: string; title: string; desc: string };
type Experience = {
  id: number | string;
  company: string;
  role: string;
  period: string;
  location?: string;
  collapsedSummary?: string;
  expandedSummary?: string;
  highlights?: string[];
  tags?: string[];
};

/** About (on /about since TASK-DB-0168): who I am and what I do, set large. Experience: the roles, newest first, in the same index layout. */
export function LabAbout({ headingLevel = 2 }: { headingLevel?: 1 | 2 }) {
  const about = useEngineeringAboutSection();
  const highlights = (about.highlights ?? []) as Highlight[];
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <section className="story" id="about" aria-labelledby="story-about">
      <p className="story-kicker lab-mono">{about.headingLeft} {about.headingRight}</p>
      <Heading id="story-about" className="story-headline"><FlowText as="span" text={about.roleTitle ?? ''}>{about.roleTitle}</FlowText></Heading>
      <div className="story-about-body">
        <div className="story-paragraphs">
          {about.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {about.callout ? <p className="story-callout">{about.callout}</p> : null}
        </div>
        <ul className="story-focus" role="list">
          {highlights.map((item) => (
            <li key={item.title}>
              <span className="story-focus-title">{item.title}</span>
              <span className="story-focus-desc">{item.desc}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** What I can do with AI: compact headline proof strip + interactive expandable ledger linking Roles to /about. */
export function LabCapabilities() {
  const about = useEngineeringAboutSection();
  const section = about.aiSection;
  const impact = about.impact ?? [];
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  if (!section?.items?.length) return null;

  // Lead proof bar takes the top 3 studio impact metrics; any remaining metrics pair inline with capability rows.
  const leadImpact = impact.slice(0, 3);
  const extraImpact = impact.slice(3);

  return (
    <section className="story" id="ai" aria-labelledby="story-ai">
      <p className="story-kicker lab-mono">{section.kicker}</p>
      <h2 id="story-ai" className="story-headline">{section.headline}</h2>
      {leadImpact.length ? (
        <ul className="story-impact story-impact-compact" role="list">
          {leadImpact.map((item) => (
            <li key={item.label}>
              <span className="story-impact-value">{item.value}</span>
              <span className="story-impact-label">{item.label}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <ol className="story-cap-ledger">
        {section.items.map((item, index) => {
          const isOpen = openIndex === index;
          const badge = extraImpact[index]?.value;
          const panelId = `cap-panel-${index}`;
          return (
            <li key={item.title} className="story-cap-row" data-open={isOpen}>
              <button
                type="button"
                className="story-cap-trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex((cur) => (cur === index ? null : index))}
              >
                <span className="story-cap-main">
                  <span className="story-cap-num lab-mono">{String(index + 1).padStart(2, '0')}</span>
                  <span className="story-focus-title">{item.title}</span>
                </span>
                <span className="story-cap-meta">
                  {badge ? <span className="story-cap-metric lab-mono">{badge}</span> : null}
                  <span className="story-cap-toggle lab-mono" aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </span>
              </button>
              <div id={panelId} className="story-cap-body">
                <div className="story-cap-body-inner">
                  <p className="story-focus-desc">{item.desc}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="story-cap-foot">
        <Link to="/about#experience" className="story-cap-link lab-mono">
          Roles &amp; full experience →
        </Link>
      </div>
    </section>
  );
}

export function LabExperience() {
  const content = useRelevantExperienceContent();
  const roles = content.experiences as unknown as Experience[];
  return (
    <section className="story" id="experience" aria-labelledby="story-experience">
      <p className="story-kicker lab-mono">{content.headingLeft} {content.headingRight}</p>
      <h2 id="story-experience" className="story-headline">Roles</h2>
      {content.subtitle ? <p className="story-lede">{content.subtitle}</p> : null}
      <ol className="story-roles">
        {roles.map((role, index) => (
          <li key={role.id} className="story-role">
            <span className="story-index lab-mono">{String(index + 1).padStart(2, '0')}</span>
            <div className="story-role-main">
              <p className="story-role-period lab-mono">{role.period}</p>
              <h3 className="story-role-title">{role.role}</h3>
              <p className="story-role-company">
                {role.company}
                {role.location ? ` · ${role.location}` : ''}
              </p>
              {role.collapsedSummary ? <p className="story-role-summary">{role.collapsedSummary}</p> : null}
              {role.highlights?.length ? (
                <details className="story-more">
                  <summary>Details</summary>
                  {role.expandedSummary ? <p>{role.expandedSummary}</p> : null}
                  <ul role="list">
                    {role.highlights.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                </details>
              ) : null}
              {role.tags?.length ? <p className="story-role-tags lab-mono">{role.tags.join(' · ')}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
