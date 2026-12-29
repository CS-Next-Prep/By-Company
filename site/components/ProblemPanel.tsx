'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import DifficultyBadge from './DifficultyBadge';
import GlowButton from './GlowButton';
import { getDifficultyQuip, getCompanyCountLabel } from '@/lib/satire';

interface Company {
  slug: string;
  displayName: string;
  logo: string | null;
  frequency: number;
}

interface ProblemPanelProps {
  questionId: number | null;
  title: string;
  difficulty: string;
  frequency: number;
  maxFreq: number;
  leetcodeUrl: string;
  topics: string[];
  currentCompanySlug?: string;
  surpriseNote?: string | null;
  onClose: () => void;
}

let indexCache: Promise<{ questions: { id: number; companies: Company[] }[] }> | null = null;

function getQuestionsIndex() {
  if (!indexCache) {
    indexCache = fetch('/data/questions-index.json')
      .then(response => {
        if (!response.ok) throw new Error(`Questions index request failed: ${response.status}`);
        return response.json() as Promise<{ questions: { id: number; companies: Company[] }[] }>;
      })
      .catch(error => {
        indexCache = null;
        throw error;
      });
  }
  return indexCache;
}

export default function ProblemPanel({
  questionId,
  title,
  difficulty,
  frequency,
  maxFreq,
  leetcodeUrl,
  topics,
  currentCompanySlug,
  surpriseNote,
  onClose,
}: ProblemPanelProps) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [closing, setClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  const handleClose = useCallback(() => {
    if (closeTimerRef.current !== null) return;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, 360);
  }, [onClose]);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    if (!questionId) {
      Promise.resolve().then(() => { if (!ignore) setLoading(false); });
      return;
    }
    Promise.resolve().then(() => { if (!ignore) setLoading(true); });
    getQuestionsIndex().then(data => {
      if (!ignore) {
        const entry = data.questions.find(q => q.id === questionId);
        setCompanies(entry?.companies ?? []);
        setLoading(false);
      }
    }).catch(() => {
      if (!ignore) setLoading(false);
    });
    return () => { ignore = true; };
  }, [questionId]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') handleClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleClose]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  const freqPct = maxFreq > 0 ? Math.round((frequency / maxFreq) * 100) : 0;
  const difficultyQuip = getDifficultyQuip(difficulty, questionId, frequency, maxFreq);

  return (
    <>
      <div
        className={`panel-backdrop${closing ? ' closing' : ''}`}
        aria-hidden="true"
        onClick={handleClose}
      />

      <div
        className={`panel-prelayers${closing ? ' closing' : ''}`}
        aria-hidden="true"
      >
        <div className="panel-prelayer panel-prelayer--1" />
        <div className="panel-prelayer panel-prelayer--2" />
        <div className="panel-prelayer panel-prelayer--3" />
      </div>

      <aside
        className={`problem-panel${closing ? ' closing' : ''}`}
        aria-label={`Problem details: ${title}`}
        role="complementary"
      >
        <div className="panel-header">
          <div className="panel-stagger" style={{ flex: 1, minWidth: 0, '--stagger-i': 0 } as React.CSSProperties}>
            <div className="panel-problem-id">
              LeetCode {questionId ? `#${questionId}` : ''}
            </div>
            <h2 className="panel-title">{title}</h2>
          </div>
          <button
            type="button"
            className="panel-close"
            onClick={handleClose}
            aria-label="Close panel"
          >
            ✕
          </button>
        </div>

        {surpriseNote && (
          <div className="panel-surprise-note panel-stagger" style={{ '--stagger-i': 1 } as React.CSSProperties} role="status">
            <span className="panel-surprise-eyebrow">Surprise</span>
            <span>{surpriseNote}</span>
          </div>
        )}

        <div className="panel-stats panel-stagger" style={{ '--stagger-i': 2 } as React.CSSProperties}>
          <DifficultyBadge difficulty={difficulty} />
          <div className="panel-freq-wrap">
            <div className="panel-freq-bar">
              <div className="panel-freq-fill" style={{ width: `${freqPct}%` }} />
            </div>
            <span className="panel-freq-label">{frequency.toFixed(1)}% frequency</span>
          </div>
        </div>

        {topics.length > 0 && (
          <div className="panel-topics panel-stagger" style={{ '--stagger-i': 3 } as React.CSSProperties}>
            {topics.map(t => (
              <span key={t} className="panel-topic-chip">{t}</span>
            ))}
          </div>
        )}

        <div className="panel-lc-row panel-stagger" style={{ '--stagger-i': 4 } as React.CSSProperties}>
          <GlowButton
            size="md"
            radius={999}
            tint="#ffffff"
            tintOpacity={0.045}
            blur={12}
            textColor="#FFFFFF"
            lineColor="#BE830E"
            baseColor="#BF872B"
            href={leetcodeUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open on LeetCode ↗
          </GlowButton>
          <p className="panel-quip">{difficultyQuip}</p>
        </div>

        <div className="panel-section panel-stagger" style={{ '--stagger-i': 5 } as React.CSSProperties}>
          <div className="panel-section-label">
            {loading ? 'Asked by …' : getCompanyCountLabel(companies.length)}
          </div>

          {loading ? (
            <div className="panel-loading">Loading…</div>
          ) : (
            <div className="panel-companies">
              {companies.map((c, idx) => (
                <Link
                  key={c.slug}
                  href={`/company/${c.slug}/`}
                  className={`panel-company-row panel-company-stagger${c.slug === currentCompanySlug ? ' current' : ''}`}
                  style={{ '--row-i': Math.min(idx, 10) } as React.CSSProperties}
                  onClick={handleClose}
                >
                  <PanelLogo logo={c.logo} displayName={c.displayName} />
                  <span className="panel-company-name">{c.displayName}</span>
                  <span className="panel-company-freq">{c.frequency.toFixed(1)}%</span>
                </Link>
              ))}
              {companies.length === 0 && (
                <p className="panel-empty">No company data found for this problem.</p>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function PanelLogo({ logo, displayName }: { logo: string | null; displayName: string }) {
  const initials = displayName.split(/[\s\-]+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('');
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span className="panel-logo">
      {logo && !imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={`${displayName} logo`} loading="lazy" onError={() => setImgFailed(true)} />
      ) : (
        <span className="panel-logo-mono">{initials}</span>
      )}
    </span>
  );
}
