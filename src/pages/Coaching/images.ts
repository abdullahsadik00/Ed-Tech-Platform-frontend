// Screenshots and the walkthrough video of the real app running the "Sharma Classes"
// demo centre (backend: npm run demo:centre). Served from public/ so they can be
// re-recorded without code changes: npm run record:walkthrough (see README).
const shot = (name: string, height: number) => ({
  src: `/coaching/${name}-1600.webp`,
  srcSmall: `/coaching/${name}-800.webp`,
  width: 1600,
  height,
});

export const coachingShots = {
  members: shot('members', 1000),
  editor: shot('editor', 1000),
  student: shot('student', 1000),
  learners: shot('learners', 1000),
} as const;

export const walkthrough = {
  video: '/coaching/walkthrough.mp4',
  poster: '/coaching/walkthrough-poster.webp',
} as const;
