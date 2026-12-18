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
  'f3-networking': [
    { title: 'Packets and addresses', goal: 'Read a packet by layer and decide which addresses share a subnet.', ids: [241, 242, 243] },
    { title: 'Joining a local network', goal: 'Explain how a device gets an address and reaches a neighbour.', ids: [245, 601, 550] },
    { title: 'Across network boundaries', goal: 'Follow a packet through a gateway, a tunnel and a route to another network.', ids: [244, 549, 541] },
    { title: 'Transport connections', goal: 'Choose a transport and explain how a connection survives loss or a busy receiver.', ids: [247, 248, 249, 606] },
    { title: 'Names and DNS caches', goal: 'Resolve a name and plan when clients can safely switch to a new address.', ids: [246, 805] },
    { title: 'From a URL to a page', goal: 'Follow a browser request through encryption, HTTP and the response.', ids: [251, 250, 254] },
    { title: 'Network performance', goal: 'Distinguish bandwidth limits, delayed acknowledgements and wireless loss.', ids: [253, 548, 544, 604] },
    { title: 'Diagnosing broken paths', goal: 'Use connection symptoms, route probes and packet size to narrow down a failure.', ids: [543, 717, 804, 605] },
    { title: 'Serving traffic at scale', goal: 'Trace requests through proxies, load balancers and reusable connections.', ids: [252, 719, 542] },
    { title: 'Streaming and real time', goal: 'Choose a connection for a chat message, a service call or a video conversation.', ids: [714, 715, 716, 545] },
    { title: 'From data centres to the edge', goal: 'Identify where capacity runs out between a server rack and a nearby edge.', ids: [602, 718] },
    { title: 'Trust and availability', goal: 'Distinguish name authenticity, mail identity and resilience to traffic floods.', ids: [603, 546, 547] },
  ],
  'f4-databases': [
    { title: 'A reliable schema', goal: 'Turn business rules into tables, types and constraints that prevent invalid data.', ids: [261, 559, 263] },
    { title: 'Reading related data', goal: 'Combine related rows, find repeated queries and traverse a hierarchy.', ids: [262, 273, 553] },
    { title: 'Choosing a data model', goal: 'Decide when to use documents, JSON columns or shared relational tables.', ids: [271, 560, 557] },
    { title: 'Indexes and keys', goal: 'Choose keys and indexes for the queries an application needs to run.', ids: [264, 552, 551, 720] },
    { title: 'Reading a query plan', goal: 'Explain why the planner chose a scan and how statistics and cached plans affect it.', ids: [265, 722, 621, 724] },
    { title: 'Tracking down slow reads', goal: 'Measure a slow query, estimate its working set and decide when to precompute results.', ids: [624, 625, 558, 556] },
    { title: 'Concurrent transactions', goal: 'Predict which updates can interfere and what each reader can see.', ids: [266, 267, 268] },
    { title: 'Keeping work moving', goal: 'Handle contention, bound waits and let several workers claim jobs safely.', ids: [721, 626, 623, 274] },
    { title: 'Managing growing tables', goal: 'Load a large dataset, reclaim space and retire old partitions.', ids: [622, 723, 554] },
    { title: 'Changing live data', goal: 'Roll out a schema change and keep a history of important records.', ids: [272, 555] },
    { title: 'Durability and recovery', goal: 'Distinguish what a log, a replica and a restorable backup protect.', ids: [269, 270, 725, 806] },
  ],
  'f5-os': [
    { title: 'Running a program', goal: 'Follow a thread from a scheduling decision to a system call.', ids: [281, 282, 284] },
    { title: 'Memory inside a process', goal: 'Trace an allocation through virtual pages, the heap and garbage collection.', ids: [283, 561, 562] },
    { title: 'Process lifetimes', goal: 'Explain how a process starts, replaces its program and exits.', ids: [807, 290, 726] },
    { title: 'Locality and memory pressure', goal: 'Connect memory access patterns to cache misses, translation costs and swapping.', ids: [563, 646, 727, 645] },
    { title: 'Communicating between processes', goal: 'Choose how processes exchange data and track the resources they hold.', ids: [566, 647, 285] },
    { title: 'Scheduling asynchronous work', goal: 'Choose a runtime and size a pool for tasks that wait on I/O.', ids: [568, 644, 730, 728] },
    { title: 'Protecting shared state', goal: 'Find a race and decide how readers and writers should coordinate.', ids: [286, 641, 642, 564] },
    { title: 'Waiting and progress', goal: 'Trace a stalled queue and identify which thread can unblock it.', ids: [288, 287, 643] },
    { title: 'Scaling across cores', goal: 'Estimate the speedup from more workers and evaluate read-heavy designs.', ids: [567, 729] },
    { title: 'Files and durability', goal: 'Track a write from a file descriptor through memory to durable storage.', ids: [289, 648, 570] },
    { title: 'Container boundaries', goal: 'Explain what a container can see and how resource limits affect it.', ids: [649, 565, 731] },
    { title: 'Finding a bottleneck', goal: 'Use machine metrics and process profiles to explain where time went.', ids: [569, 650] },
  ],
}

export function chapterIds(region: RegionId) {
  return chapterPlan[region]!.flatMap((chapter) => chapter.ids)
}
