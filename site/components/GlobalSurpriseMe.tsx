'use client';

import { useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import ProblemPanel from './ProblemPanel';
import GlowButton from './GlowButton';
import { getQuestionTopics } from '@/lib/question-topics';
import { pickSurpriseOpener } from '@/lib/satire';

type GlobalQuestion = {
  id: number;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Unknown';
  frequency: number;
  leetcode_url: string;
  finalWeight: number;
};

let questionsCache: Promise<GlobalQuestion[]> | null = null;

function loadQuestions() {
  if (!questionsCache) {
    questionsCache = fetch('/data/global-surprise.json')
      .then(response => {
        if (!response.ok) throw new Error(`Global question index failed: ${response.status}`);
        return response.json() as Promise<{ questions: GlobalQuestion[] }>;
      })
      .then(data => data.questions)
      .catch(error => {
        questionsCache = null;
        throw error;
      });
  }
  return questionsCache;
}

function pickWeighted(questions: GlobalQuestion[]) {
  const totalWeight = questions.reduce((sum, question) => sum + question.finalWeight, 0);
  if (totalWeight <= 0) return questions[Math.floor(Math.random() * questions.length)];

  let target = Math.random() * totalWeight;
  for (const question of questions) {
    target -= question.finalWeight;
    if (target <= 0) return question;
  }
  return questions[questions.length - 1];
}

export default function GlobalSurpriseMe() {
  const [active, setActive] = useState<{ question: GlobalQuestion; note: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const surpriseMe = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const questions = await loadQuestions();
      if (questions.length > 0) {
        setActive({ question: pickWeighted(questions), note: pickSurpriseOpener() });
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const handlePanelClose = useCallback(() => setActive(null), []);

  const activeQuestion = active?.question ?? null;
  const questionTopics = activeQuestion ? getQuestionTopics(activeQuestion.title) : [];
  const maxFrequency = activeQuestion ? 100 : 1;

  return (
    <>
      <div className="global-surprise">
        <div className="global-surprise-copy">
          <h2>Feeling unreasonably confident?</h2>
        </div>
        <GlowButton
          size="md"
          radius={999}
          tint="#ffffff"
          tintOpacity={0.045}
          blur={12}
          textColor="#F5F5F7"
          lineColor="#BE830E"
          baseColor="#BF872B"
          type="button"
          className="global-surprise-btn"
          onClick={surpriseMe}
          disabled={loading}
          aria-busy={loading}
          title="Statistically more likely to ruin your evening"
        >
          {loading ? 'Choosing your fate…' : 'Surprise me'}
        </GlowButton>
        {error && (
          <p className="global-surprise-error" role="alert">
            Even the randomizer refused to hurt you. Please try again.
          </p>
        )}
      </div>

      {active && activeQuestion && typeof document !== 'undefined' && createPortal(
        <ProblemPanel
          questionId={activeQuestion.id}
          title={activeQuestion.title}
          difficulty={activeQuestion.difficulty}
          frequency={activeQuestion.frequency}
          maxFreq={maxFrequency}
          leetcodeUrl={activeQuestion.leetcode_url}
          topics={questionTopics}
          surpriseNote={active.note}
          onClose={handlePanelClose}
        />,
        document.body,
      )}
    </>
  );
}
