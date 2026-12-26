'use client';

import { useState, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';

import DifficultyBadge from '@/components/DifficultyBadge';
import ProblemPanel from '@/components/ProblemPanel';
import CapsuleAction from '@/components/CapsuleAction';
import type { Question } from '@/lib/types';
import { getQuestionTopics } from '@/lib/question-topics';
import { pickSurpriseOpener } from '@/lib/satire';

type Difficulty = 'Easy' | 'Medium' | 'Hard';

interface QuestionWithTopics extends Question { topics: string[] }

interface ActiveQuestion {
  question: QuestionWithTopics;
  maxFreq: number;
  surpriseNote?: string | null;
}

export default function SortableQuestionTable({
  questions,
  companySlug,
}: {
  questions: Question[];
  companySlug?: string;
}) {
  const [diffFilter, setDiffFilter] = useState<Set<Difficulty>>(new Set());
  const [topicFilter, setTopicFilter] = useState<Set<string>>(new Set());
  const [active, setActive] = useState<ActiveQuestion | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const touchMoved = useRef(false);

  const questionsWithTopics = useMemo(
    () => questions.map(q => ({ ...q, topics: getQuestionTopics(q.title) })),
    [questions],
  );

  const availableTopics = useMemo(() => {
    const count: Record<string, number> = {};
    questionsWithTopics.forEach(q => q.topics.forEach(t => { count[t] = (count[t] || 0) + 1; }));
    return Object.entries(count).sort((a, b) => b[1] - a[1]).map(([t]) => t);
  }, [questionsWithTopics]);

  const toggle = <T,>(set: Set<T>, val: T) => {
    const next = new Set(set);
    if (next.has(val)) {
      next.delete(val);
    } else {
      next.add(val);
    }
    return next;
  };

  const visible = useMemo(() => {
    let arr = questionsWithTopics;
    if (diffFilter.size > 0) arr = arr.filter(q => diffFilter.has(q.difficulty as Difficulty));
    if (topicFilter.size > 0) arr = arr.filter(q => q.topics.some(t => topicFilter.has(t)));
    // Default: sort by frequency descending
    return [...arr].sort((a, b) => b.frequency - a.frequency);
  }, [questionsWithTopics, diffFilter, topicFilter]);

  const maxFreq = useMemo(() => Math.max(...questions.map(q => q.frequency), 1), [questions]);
  const hasFilters = diffFilter.size > 0 || topicFilter.size > 0;

  const openPanel = useCallback((q: QuestionWithTopics) => {
    setActive({ question: q, maxFreq });
  }, [maxFreq]);

  const closePanel = useCallback(() => setActive(null), []);

  // Some mobile browsers do not reliably synthesize click events for table rows
  // after a touch gesture. Activate the same action explicitly at touch end.
  const activateQuestion = useCallback((q: QuestionWithTopics) => {
    openPanel(q);
  }, [openPanel]);

  const surpriseMe = useCallback(() => {
    if (visible.length === 0) return;
    const pick = visible[Math.floor(Math.random() * visible.length)];
    setActive({ question: pick, maxFreq, surpriseNote: pickSurpriseOpener() });
  }, [visible, maxFreq]);

  return (
    <>
      {/* Filter bar — difficulty + topic chips */}
      <div className="filter-bar" role="group" aria-label="Filter questions">
        <span className="filter-group-label">Difficulty</span>
        {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map(d => (
          <button
            key={d}
            type="button"
            className={`filter-chip ${d.toLowerCase()}${diffFilter.has(d) ? ' active' : ''}`}
            onClick={() => setDiffFilter(prev => toggle(prev, d))}
            aria-pressed={diffFilter.has(d)}
          >
            {d}
          </button>
        ))}

        {availableTopics.length > 0 && (
          <>
            <div className="filter-divider" aria-hidden="true" />
            <span className="filter-group-label">Topic</span>
            {availableTopics.slice(0, 8).map(t => (
              <button
                key={t}
                type="button"
                className={`filter-chip${topicFilter.has(t) ? ' active' : ''}`}
                onClick={() => setTopicFilter(prev => toggle(prev, t))}
                aria-pressed={topicFilter.has(t)}
              >
                {t}
              </button>
            ))}
          </>
        )}

        {hasFilters && (
          <button type="button" className="filter-clear"
            onClick={() => { setDiffFilter(new Set()); setTopicFilter(new Set()); }}>
            Clear
          </button>
        )}

        {/* Surprise Me — opens a random question from the current filtered list */}
        <CapsuleAction
          variant="gold"
          type="button"
          className="surprise-btn"
          onClick={surpriseMe}
          onTouchEnd={e => { e.preventDefault(); surpriseMe(); }}
          title="Pick a random question to humble yourself"
        >
          Surprise me
        </CapsuleAction>

        <span className="filter-count-badge" aria-live="polite">
          {visible.length} of {questions.length}
        </span>
      </div>

      <div className="question-table-wrap company-table-wrap">
        <table className="question-table company-question-table" aria-label="Interview questions">
          <thead>
            <tr>
              <th scope="col" className="th-num">No.</th>
              <th scope="col" className="th-title">Problem</th>
              <th scope="col" className="th-diff">Difficulty</th>
              <th scope="col" className="th-freq">Frequency</th>
            </tr>
          </thead>
          <tbody>
            {visible.map(q => (
              <tr
                key={q.id || q.title}
                className="question-row"
                onClick={() => activateQuestion(q)}
                onTouchStart={e => {
                  const touch = e.touches[0];
                  touchStart.current = { x: touch.clientX, y: touch.clientY };
                  touchMoved.current = false;
                }}
                onTouchMove={e => {
                  const start = touchStart.current;
                  const touch = e.touches[0];
                  if (start && touch) {
                    const movedX = touch.clientX - start.x;
                    const movedY = touch.clientY - start.y;
                    if (Math.hypot(movedX, movedY) > 10) touchMoved.current = true;
                  }
                }}
                onTouchEnd={e => {
                  const wasScroll = touchMoved.current;
                  touchStart.current = null;
                  touchMoved.current = false;
                  if (!wasScroll) {
                    e.preventDefault();
                    activateQuestion(q);
                  }
                }}
                onTouchCancel={() => {
                  touchStart.current = null;
                  touchMoved.current = false;
                }}
                tabIndex={0}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    activateQuestion(q);
                  }
                }}

                aria-label={`${q.title} — click to view details`}
                style={{ cursor: 'pointer' }}
              >
                <td className="td-num">{q.id ?? '—'}</td>
                <td className="td-title">
                  <span className="mobile-q-num">{q.id != null ? `#${q.id}` : '—'}</span>
                  <span className="td-title-text">{q.title}</span>
                  {q.topics.length > 0 && (
                    <div className="question-tags" aria-label="Topic tags">
                      {q.topics.map(t => <span key={t} className="question-tag">{t}</span>)}
                    </div>
                  )}
                </td>
                <td className="td-diff"><DifficultyBadge difficulty={q.difficulty} /></td>
                <td className="td-freq">
                  <div className="freq-bar-wrap">
                    <div className="freq-bar" aria-hidden="true">
                      <div className="freq-bar-fill" style={{ width: `${(q.frequency / maxFreq) * 100}%` }} />
                    </div>
                    <span>{q.frequency.toFixed(1)}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {visible.length === 0 && (
          <p className="empty-table-state">
            No questions match. Either this company is merciful, or you filtered too bravely.{' '}
            {hasFilters && (
              <button type="button" className="filter-clear"
                onClick={() => { setDiffFilter(new Set()); setTopicFilter(new Set()); }}>
                Clear filters
              </button>
            )}
          </p>
        )}
      </div>

      {/* Right-side problem panel. Render at document.body so a mobile
          overflow/stacking context cannot clip or hide the fixed panel. */}
      {active && typeof document !== 'undefined' && createPortal(
        <ProblemPanel
          questionId={active.question.id}
          title={active.question.title}
          difficulty={active.question.difficulty}
          frequency={active.question.frequency}
          maxFreq={active.maxFreq}
          leetcodeUrl={active.question.leetcode_url}
          topics={active.question.topics}
          currentCompanySlug={companySlug}
          surpriseNote={active.surpriseNote}
          onClose={closePanel}
        />,
        document.body,
      )}

    </>
  );
}
