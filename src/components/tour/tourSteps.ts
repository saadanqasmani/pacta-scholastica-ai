/** One step of the guided tour. */
export interface TourStep {
  id: string;
  title: string;
  body: string;
  /** Screen to open before showing the step. */
  route?: string;
  /** CSS selectors to highlight; the first visible match wins. None: a centred card. */
  targets?: string[];
  /** Leave the step out when none of its targets is on screen (e.g. master-only controls). */
  optional?: boolean;
}

const tab = (path: string, windowKey: string) => [
  `[data-tour-tab="${path}"]`,
  `[data-tour-window="${windowKey}"]`,
  'main h1',
];

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to IRIS',
    body:
      'IRIS, the International Relations Intelligent System, is the workspace for university international offices. ' +
      'Two tools lead it: Early Warning, which spots partnerships and recruitment markets that are about to slip, ' +
      'and the Partner Matchmaker, which finds who you should partner with from IMG/IPI data. We start with those. ' +
      'This tour takes about two minutes.',
    route: '/',
  },
  {
    id: 'early-warning',
    title: 'Early Warning: what is about to happen',
    body:
      'IRIS watches every partnership: exchange numbers, contact, MOU milestones, satisfaction and response times. ' +
      'It flags the ones slipping months before they quietly die, with the reasons, and forecasts which countries ' +
      'will send students next year. In the sample network these figures are sample data.',
    route: '/',
    targets: ['[data-tour="early-warning"]'],
  },
  {
    id: 'early-warning-screen',
    title: 'Risk meters and forecasts',
    body:
      'Each partnership gets a risk meter, a trend line projected one year ahead, and the signals behind its score. ' +
      'The Recruitment forecast tab shows which source countries are likely to rise or slip, and why.',
    route: '/early-warning',
    targets: tab('/early-warning', 'overview'),
  },
  {
    id: 'matchmaker',
    title: 'Partner Matchmaker',
    body:
      'Like a professional network for international offices, driven by data. IRIS compares IMG and IPI scores ' +
      'across institutions and suggests who each university should partner with, with a match score and reasons.',
    route: '/',
    targets: ['[data-tour="matchmaker"]'],
  },
  {
    id: 'matchmaker-screen',
    title: 'Match cards',
    body:
      'Matches are scored from both sides: they are strong where you are weak, and you are strong where they are ' +
      'weak. Your profile shows how much of your gaps your current network covers, and the top matches are picked ' +
      'to fill the areas it leaves open. Each card shows what you gain, what they gain, and a button to start an MOU.',
    route: '/matchmaker',
    targets: tab('/matchmaker', 'overview'),
  },
  {
    id: 'windows',
    title: 'Five windows',
    body:
      'IRIS is organized into five windows: Executive Overview, Academic Relations, Mobility, Recruitment, and ' +
      'Library & Settings. On a computer they sit in the sidebar on the left, which you can close and reopen with the arrow at its top. On a phone they sit in the tab bar at the bottom, and the menu button opens the full list.',
    route: '/',
    targets: ['[data-tour="windows"]'],
  },
  {
    id: 'tabs',
    title: 'Screens inside each window',
    body: 'Each window holds several screens, listed under its name. Click one to switch.',
    route: '/',
    targets: ['[data-tour="tabs"]'],
    optional: true,
  },
  {
    id: 'key-figures',
    title: 'Key figures, with sources',
    body:
      "Your institution's key figures. Hover over a figure (or tap it on a phone) to see where it comes from. " +
      'Anything marked Sample is demo data, not a real figure.',
    route: '/',
    targets: ['[data-tour="key-figures"]'],
    optional: true,
  },
  {
    id: 'metrics',
    title: 'Your network at a glance',
    body:
      'Active partnerships, MOUs waiting for a response, the balance of incoming and outgoing students, and items ' +
      'that need your action.',
    route: '/',
    targets: ['[data-tour="metrics"]'],
  },
  {
    id: 'agenda',
    title: 'Automated agenda',
    body:
      'IRIS builds this agenda from your live data: expiring MOUs, quiet partners, unanswered requests. ' +
      'Click an item to go straight to it.',
    route: '/',
    targets: ['[data-tour="agenda"]'],
    optional: true,
  },
  {
    id: 'diagnostics',
    title: 'IMG/IPI Diagnostics',
    body:
      'The backbone of IRIS. It opens on your latest report: the full diagnosis of your gap (IMG) and capacity (IPI), ' +
      'then an action plan of what to fix now, what to plan next and what to keep, with the part of your organization ' +
      'behind each shortfall and the order to fix them in. Retake it with new numbers and everything recalculates.',
    route: '/diagnostics',
    targets: tab('/diagnostics', 'overview'),
  },
  {
    id: 'profile',
    title: 'University Profile',
    body: "An AI-generated analysis of your institution: its strengths, risks and strategic priorities.",
    route: '/profile',
    targets: tab('/profile', 'overview'),
  },
  {
    id: 'analytics',
    title: 'Partner Analytics',
    body: 'Performance across all your partnership agreements, compared side by side.',
    route: '/partner-analytics',
    targets: tab('/partner-analytics', 'overview'),
  },
  {
    id: 'partners',
    title: 'Academic Relations: Partner Discovery',
    body:
      'AI recommendations for new partner universities, ranked by strategic fit. Open any university to see its ' +
      'profile and key figures, or start an MOU with it.',
    route: '/partners',
    targets: tab('/partners', 'iar'),
  },
  {
    id: 'partnerships',
    title: 'Partnership Management',
    body: 'Track joint projects, research collaborations and incoming requests from partners.',
    route: '/partnerships',
    targets: tab('/partnerships', 'iar'),
  },
  {
    id: 'mou',
    title: 'MOU Management',
    body: 'Draft, negotiate and sign memorandums of understanding clause by clause, with AI suggestions.',
    route: '/mou',
    targets: tab('/mou', 'iar'),
  },
  {
    id: 'mobility',
    title: 'Mobility',
    body: 'Track incoming and outgoing students, manage applications and generate learning agreements. Student tracking shows each student by stage, from applied and pre-departure through arrival to post-mobility.',
    route: '/mobility',
    targets: ['[data-tour-window="mobility"]', 'main h1'],
  },
  {
    id: 'recruitment',
    title: 'Recruitment',
    body: 'Follow international student recruitment by country and by stage.',
    route: '/recruitment',
    targets: tab('/recruitment', 'recruitment'),
  },
  {
    id: 'intelligence',
    title: 'Market Intelligence',
    body: 'AI analysis of recruitment markets, with strategic recommendations.',
    route: '/intelligence',
    targets: tab('/intelligence', 'recruitment'),
  },
  {
    id: 'documentation',
    title: 'Student Documentation',
    body: 'The documents each applicant needs, country-specific rules, and where every student stands: Student Tracking lists each student with verified, pending and rejected documents.',
    route: '/documentation',
    targets: tab('/documentation', 'recruitment'),
  },
  {
    id: 'library',
    title: 'Data Library: feed the AI',
    body:
      "Upload research papers, your university's statistics, national statistics and agreements. Everything here " +
      "feeds the AI's answers.",
    route: '/library',
    targets: tab('/library', 'system'),
  },
  {
    id: 'settings',
    title: 'Settings',
    body: 'Choose whether Otto answers online or stays offline, and adjust your preferences.',
    route: '/settings',
    targets: tab('/settings', 'system'),
  },
  {
    id: 'download',
    title: 'Download the app',
    body: 'Invited testers can get IRIS for Windows and Android here, with a download code from the IRIS team.',
    route: '/download',
    targets: tab('/download', 'system'),
    optional: true,
  },
  {
    id: 'search',
    title: 'Search everything',
    body: 'Press Ctrl K (⌘K on a Mac) or tap here to jump to any screen or ask IRIS a question.',
    route: '/',
    targets: ['[data-tour="search"]'],
    optional: true,
  },
  {
    id: 'institution',
    title: 'Switch institution',
    body: 'View IRIS as any university in the network. Every screen follows the institution you pick here.',
    route: '/',
    targets: ['[data-tour="institution"]'],
    optional: true,
  },
  {
    id: 'ask',
    title: 'Ask Otto',
    body:
      "Otto, the AI assistant: click Osman's face to chat. It talks in Dr. Osman Gültekin's style (professional and warm, with the odd dad joke) and quietly draws on your live data, your Data Library and Osman's research. It is an AI, not Osman himself. Ask it to draft an MOU, log incoming or outgoing students, draft a learning agreement, add a university to IRIS or send a partnership request, and it shows what it will do for you to check and confirm first. Partnership requests come with a formal letter you can edit, and you choose to send them inside IRIS or by email. Sending email is still in development, so for now Otto says your email isn't connected and offers to send it inside IRIS. Anything official Otto drafts is written formally. Attach a file with the paperclip and Otto reads it for you, or saves it to your Data Library when you ask. You can also run Otto on your own device: a one-time download of about 1 GB, after which it answers privately, even offline. With no connection it still understands the question and answers from your data. With your own account, your chat history is kept for you on every device you sign in on. Conversations with Otto are saved to train and improve it.",
    route: '/',
    targets: ['[data-tour="ask"]'],
  },
  {
    id: 'account',
    title: 'Your account',
    body: 'Appearance, language and sign out live here.',
    route: '/',
    targets: ['[data-tour="account"]'],
  },
  {
    id: 'replay',
    title: 'Take the tour any time',
    body: "You can replay this tour from here whenever you like. That's it: you're ready to use IRIS.",
    route: '/',
    targets: ['[data-tour="tour-button"]'],
  },
];

export const TOUR_SEEN_KEY = 'iris-tour-seen-v1';
const START_EVENT = 'iris:start-tour';

export function hasSeenTour(): boolean {
  try {
    return localStorage.getItem(TOUR_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

export function markTourSeen(): void {
  try {
    localStorage.setItem(TOUR_SEEN_KEY, '1');
  } catch {
    /* storage blocked: the tour may show again, which is harmless */
  }
}

export function startTour(): void {
  window.dispatchEvent(new Event(START_EVENT));
}

export function onStartTour(fn: () => void): () => void {
  window.addEventListener(START_EVENT, fn);
  return () => window.removeEventListener(START_EVENT, fn);
}
