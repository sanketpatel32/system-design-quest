/** Three short, unscored problems with one shared aim. Reuse the lesson cases, including their controls. */
export type ProblemSet = {
  slug: string
  title: string
  goal: string
  steps: [[number, string], [number, string], [number, string]]
}

export const sets: ProblemSet[] = [
  {
    slug: 'checkout', title: 'Follow an order',
    goal: 'Get one payment, the right points and a receipt to the customer.',
    steps: [[224, 'Payment'], [237, 'Points'], [354, 'Receipt']],
  },
  {
    slug: 'station', title: 'Catch the 08:15',
    goal: 'Make a departure easy to find, recover a booking and show the new platform in time.',
    steps: [[801, 'Find'], [212, 'Book'], [522, 'Board']],
  },
  {
    slug: 'match', title: 'Survive the final over',
    goal: 'Keep scores live through a crowd, a restart and a duplicated wicket.',
    steps: [[15, 'Score'], [218, 'Feed'], [96, 'Wicket']],
  },
  {
    slug: 'release', title: 'Ship a checkout update',
    goal: 'Catch a wrong setting, keep old tills working and finish the last booking.',
    steps: [[228, 'Setup'], [231, 'Upgrade'], [803, 'Drain']],
  },
  {
    slug: 'messages', title: 'Get a message through',
    goal: 'Fix a stuck send button, recover missing directions and clear an unread badge.',
    steps: [[530, 'Send'], [540, 'Receive'], [343, 'Read']],
  },
  {
    slug: 'tickets', title: 'Sell the last ticket',
    goal: 'Handle a booking rush, settle two claims on one seat and check a late payment.',
    steps: [[95, 'Queue'], [353, 'Reserve'], [94, 'Pay']],
  },
  {
    slug: 'keyboard', title: 'Leave the mouse behind',
    goal: 'Reach a missing action, keep your place and catch a broken checkout in a test.',
    steps: [[209, 'Reach'], [526, 'Focus'], [527, 'Test']],
  },
  {
    slug: 'power', title: 'Keep the shop open',
    goal: 'Prepare for a power cut affecting one rack, a whole zone or an entire region.',
    steps: [[62, 'Rack'], [55, 'Zone'], [56, 'Region']],
  },
  {
    slug: 'deadline', title: 'Beat a timeout',
    goal: 'Trim a slow lookup, budget for an optional offer and protect live searches.',
    steps: [[221, 'Query'], [239, 'Offer'], [356, 'Load']],
  },
  {
    slug: 'uploads', title: 'Save the upload',
    goal: 'Move large files off the app server, reconnect mid-upload and protect a newer version.',
    steps: [[61, 'Route'], [232, 'Resume'], [113, 'Verify']],
  },
  {
    slug: 'office', title: 'Connect a new office',
    goal: 'Find space for the new desks, connect two floors and send a print job to another office.',
    steps: [[243, 'Address'], [550, 'Switch'], [245, 'Print']],
  },
  {
    slug: 'connection', title: 'Find the checkout delay',
    goal: 'Trace a timeout, interpret three response times and catch a two-second surge.',
    steps: [[543, 'Timeout'], [717, 'Route'], [605, 'Traffic']],
  },
  {
    slug: 'orders', title: 'Whose order is it?',
    goal: 'Catch an unknown customer, update Maya’s address and count orders for a new sign-up.',
    steps: [[261, 'Import'], [263, 'Move'], [262, 'Count']],
  },
  {
    slug: 'recovery', title: 'Protect the receipt',
    goal: 'Keep a sale through a crash, copy it to a warehouse and undo a cleanup without losing later orders.',
    steps: [[269, 'Save'], [725, 'Copy'], [806, 'Restore']],
  },
  {
    slug: 'report', title: 'Close the monthly accounts',
    goal: 'Read only March, choose a plan for a large export and show a refund in the totals.',
    steps: [[554, 'Dates'], [265, 'Export'], [556, 'Refund']],
  },
  {
    slug: 'player', title: 'Keep the music playing',
    goal: 'Survive a broken cover, give the mixer time to run and save the settings through a restart.',
    steps: [[281, 'Cover'], [282, 'Mixer'], [289, 'Settings']],
  },
  {
    slug: 'gallery', title: 'Where did the photo go?',
    goal: 'Open the same photo in two apps, make room for a thumbnail and release both images when you close the tab.',
    steps: [[283, 'Open'], [561, 'Fit'], [562, 'Close']],
  },
  {
    slug: 'limits', title: 'Find the hidden limit',
    goal: 'Get a delayed job, a failed import and a slow report running on a machine that looks idle.',
    steps: [[565, 'CPU'], [731, 'Memory'], [569, 'Disk']],
  },
  {
    slug: 'privacy', title: 'What leaves the shop?',
    goal: 'Choose the fields a courier, a sales analyst and an audit reviewer need to do their jobs.',
    steps: [[301, 'Parcel'], [579, 'Sale'], [575, 'Export']],
  },
  {
    slug: 'approval', title: 'Can this build ship?',
    goal: 'Catch an unexpected dependency, restrict who can publish and investigate a suspiciously clean test report.',
    steps: [[309, 'Build'], [669, 'Access'], [661, 'Tests']],
  },
  {
    slug: 'departures', title: 'Open the station',
    goal: 'Pack an update, find room for a new copy and give the timetable enough time to load.',
    steps: [[321, 'Pack'], [322, 'Place'], [809, 'Start']],
  },
  {
    slug: 'sale', title: 'Get ready for 10:00',
    goal: 'Keep the extra workers, start them before tickets go on sale and check that the fleet can survive maintenance.',
    steps: [[585, 'Plan'], [328, 'Start'], [741, 'Cover']],
  },
  {
    slug: 'on-call', title: 'Take the morning shift',
    goal: 'Route a report alert, help a customer with a missing ticket and restore seat numbers after a bad import.',
    steps: [[690, 'Triage'], [327, 'Reply'], [330, 'Repair']],
  },
  {
    slug: 'changes', title: 'Keep both edits',
    goal: 'Merge a price and a label, a pair of typing changes and a live address edit during a migration.',
    steps: [[72, 'Menu'], [73, 'Text'], [505, 'Address']],
  },
]
