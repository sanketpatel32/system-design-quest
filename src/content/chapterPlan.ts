import type { RegionId } from './types'

type Plan = { title: string; goal: string; ids: number[] }

// This sequence drives the map, lesson numbers and the next lesson after a quiz.
export const chapterPlan: Partial<Record<RegionId, Plan[]>> = {
  'f1-frontend': [
    { title: 'From HTML to pixels', goal: 'Trace how a browser turns a document into a visible page.', ids: [801, 201, 202] },
    { title: 'Layout across screens', goal: 'Choose a layout that works on small screens and in other languages.', ids: [528, 216, 217, 524] },
    { title: 'Accessible forms', goal: 'Build a form people can finish with a keyboard or a phone.', ids: [209, 212, 802, 526] },
    { title: 'Events and UI state', goal: 'Follow a click through an asynchronous update without losing user input.', ids: [203, 215, 213, 530] },
    { title: 'Rendering and navigation', goal: 'Decide what to render on the server and how to handle navigation.', ids: [204, 341, 523] },
    { title: 'Storage and offline use', goal: 'Keep data fresh across tabs and through a lost connection.', ids: [205, 206, 214, 343] },
    { title: 'Live data', goal: 'Show updates quickly and recover when the server disagrees.', ids: [218, 342, 344] },
    { title: 'Browser security', goal: 'Decide which origins, scripts and requests a page can trust.', ids: [207, 208, 521] },
    { title: 'Faster page loads', goal: 'Find what delays a page and prioritize the files it needs first.', ids: [210, 211, 522, 529] },
    { title: 'Smooth interactions', goal: 'Prevent layout jumps, blocked clicks and memory leaks.', ids: [345, 346, 220, 219] },
    { title: 'Testing and monitoring', goal: 'Catch a regression in tests and measure its effect on real users.', ids: [527, 525] },
  ],
}

export function chapterIds(region: RegionId) {
  return chapterPlan[region]!.flatMap((chapter) => chapter.ids)
}
