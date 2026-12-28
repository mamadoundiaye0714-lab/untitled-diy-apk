import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORY_CHAPTERS,
  getChapterById,
  resolveStoryEnding,
  type RecordedChoice,
} from './storyData';

test('all story chapters link sequentially without broken chapter references', () => {
  assert.equal(STORY_CHAPTERS.length, 4);
  for (const ch of STORY_CHAPTERS) {
    assert.ok(ch.title.length > 0);
    assert.ok(ch.paragraphs.length >= 2);
    assert.equal(ch.choices.length, 2);
    for (const choice of ch.choices) {
      if (choice.nextChapterId !== null) {
        assert.ok(
          getChapterById(choice.nextChapterId),
          `Missing next chapter ${choice.nextChapterId} from ${ch.id}`
        );
      }
    }
  }
});

test('ending resolver maps audacity, balance, and mixed histories accurately', () => {
  const mk = (trait: 'audace' | 'equilibre'): RecordedChoice[] =>
    [0, 1, 2, 3].map((i) => ({
      chapterId: `c${i}`,
      chapterTitle: `Ch ${i}`,
      choiceId: `x${i}`,
      label: `L${i}`,
      trait,
    }));

  assert.equal(resolveStoryEnding(mk('audace')).id, 'fin-audace');
  assert.equal(resolveStoryEnding(mk('equilibre')).id, 'fin-equilibre');

  const mixed = [
    ...mk('audace').slice(0, 2),
    ...mk('equilibre').slice(0, 2),
  ];
  assert.equal(resolveStoryEnding(mixed).id, 'fin-convergence');
});
