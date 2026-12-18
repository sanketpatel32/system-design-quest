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
  'f2-backend': [
    { title: 'Inside a request', goal: 'Follow an HTTP request from the server entry point to the response and its logs.', ids: [221, 223, 229] },
    { title: 'Identity and permissions', goal: 'Trace a session, enforce access rules and record who made a change.', ids: [222, 225, 713, 539] },
    { title: 'Accepting user data', goal: 'Validate incoming text and files before storing or processing them.', ids: [234, 712, 232] },
    { title: 'API contracts', goal: 'Design a paginated API that can be cached and evolve without breaking clients.', ids: [236, 235, 231, 240] },
    { title: 'Safe retries', goal: 'Handle duplicate requests and late responses within a time budget.', ids: [224, 230, 239, 237] },
    { title: 'Background work', goal: 'Move slow work to a queue and handle jobs that repeatedly fail.', ids: [226, 227, 535, 354] },
    { title: 'Consistent writes', goal: 'Keep bookings and downstream events consistent when requests race.', ids: [352, 238, 353] },
    { title: 'Money and time', goal: 'Apply the right rounding and time rules to a scheduled payment.', ids: [531, 355, 711] },
    { title: 'Data maintenance', goal: 'Resume a large batch safely and track deletions across services.', ids: [538, 537] },
    { title: 'Overload and capacity', goal: 'Predict when a service will saturate and decide what work to defer.', ids: [351, 233, 356, 540] },
    { title: 'Shipping a service', goal: 'Check configuration, test service boundaries and stop a server safely.', ids: [228, 536, 803] },
  ],
}

export function chapterIds(region: RegionId) {
  return chapterPlan[region]!.flatMap((chapter) => chapter.ids)
}
