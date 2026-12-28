import { ArrowRight, BookOpen, Compass, RotateCcw } from 'lucide-react';
import {
  STORY_CHAPTERS,
  type RecordedChoice,
  type StoryChapter,
  type StoryChoice,
  type StoryEnding,
} from '../story/storyData';

interface StoryPanelProps {
  chapter: StoryChapter | null;
  selectedChoice: StoryChoice | null;
  ending: StoryEnding | null;
  history: RecordedChoice[];
  onPickChoice: (choice: StoryChoice) => void;
  onContinue: () => void;
  onRestart: () => void;
  onOpenAtelier: () => void;
}

export function StoryPanel({
  chapter,
  selectedChoice,
  ending,
  history,
  onPickChoice,
  onContinue,
  onRestart,
  onOpenAtelier,
}: StoryPanelProps) {
  if (ending) {
    return (
      <section
        aria-label="Épilogue de Chrono Odyssée"
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(760px,94vw)] rounded-xl border border-[#cfa455]/35 bg-[rgba(14,17,24,0.95)] shadow-[0_18px_48px_rgba(0,0,0,0.58)] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 text-xs text-[#e6c47e]">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Épilogue</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#c7ccd5]">{ending.subtitle}</span>
          </div>
          <span className="text-xs text-[#9ea4ae] tabular-nums">
            {history.length} / {STORY_CHAPTERS.length} chapitres
          </span>
        </div>

        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f5f1e8] mb-2">
          {ending.title}
        </h2>
        <p className="text-sm text-[#c9ced6] leading-relaxed mb-4">{ending.epilogue}</p>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#a6abb5] border-t border-white/10 pt-3 mb-4">
          {history.map((item) => (
            <span key={item.chapterId}>
              <strong className="text-[#e6c47e] font-medium">{item.chapterTitle}:</strong>{' '}
              {item.label}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onOpenAtelier}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/15 bg-[#1b202b] text-xs font-medium text-[#e6e1d7] hover:border-[#cfa455]/55 transition-colors whitespace-nowrap shrink-0"
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            Retour à l’Atelier
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#cfa455] text-[#14171d] text-xs font-semibold hover:bg-[#dfb567] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Rejouer l’histoire
          </button>
        </div>
      </section>
    );
  }

  if (!chapter) return null;

  return (
    <section
      aria-label={`Chapitre ${chapter.index}: ${chapter.title}`}
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(780px,94vw)] rounded-xl border border-[#cfa455]/30 bg-[rgba(14,17,24,0.95)] shadow-[0_18px_48px_rgba(0,0,0,0.56)] p-4 sm:p-5"
    >
      {/* Chapter progress line & unboxed metadata */}
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
          <span className="font-semibold text-[#e6c47e]">
            Chapitre {chapter.index} sur {STORY_CHAPTERS.length}
          </span>
          <span aria-hidden="true" className="text-[#69707d]">·</span>
          <span className="text-[#c7ccd5]">{chapter.eraLabel}</span>
          <span aria-hidden="true" className="text-[#69707d] hidden sm:inline">·</span>
          <span className="text-[#9ea4ae] hidden sm:inline">{chapter.speaker}</span>
        </div>

        {/* Crisp static chapter progress bars */}
        <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
          {STORY_CHAPTERS.map((c) => (
            <span
              key={c.id}
              className={`h-1 rounded-full transition-colors ${
                c.index < chapter.index
                  ? 'w-5 bg-[#cfa455]'
                  : c.index === chapter.index
                  ? 'w-7 bg-[#f2cf84]'
                  : 'w-4 bg-white/15'
              }`}
            />
          ))}
        </div>
      </div>

      <h2 className="font-display text-lg sm:text-xl font-bold text-[#f5f1e8] mb-1.5">
        {chapter.title}
      </h2>

      {!selectedChoice ? (
        <>
          <p className="text-[13px] sm:text-sm text-[#cfd4dc] leading-relaxed mb-1.5">
            {chapter.paragraphs[0]}
          </p>
          <p className="text-[13px] sm:text-sm text-[#a8aeb8] leading-relaxed mb-3.5 hidden sm:block">
            {chapter.paragraphs[1]}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {chapter.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => onPickChoice(choice)}
                className="text-left px-3.5 py-2.5 rounded-lg border border-[#cfa455]/30 bg-[#1a202b] hover:bg-[#242c3b] hover:border-[#cfa455]/75 text-xs sm:text-[13px] font-medium text-[#f2eee6] transition-colors flex items-center justify-between gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#cfa455]"
              >
                <span>{choice.label}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#e6c47e] shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <p className="text-[13px] sm:text-sm text-[#e0e4ea] leading-relaxed max-w-xl">
            <span className="font-semibold text-[#e6c47e]">{selectedChoice.label} — </span>
            {selectedChoice.consequence}
          </p>
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#cfa455] text-[#14171d] text-xs font-semibold hover:bg-[#dfb567] transition-colors whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f5f1e8]"
          >
            <span>
              {selectedChoice.nextChapterId ? 'Chapitre suivant' : 'Voir l’épilogue'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
