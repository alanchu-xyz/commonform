// The script. All copy for the Department's collapse lives here so it is easy to tune.
// Nothing here is persisted or scored: the database contract (c1, c2, c3 → score) is untouched.
import type { VerdictKey } from './content'

export interface Stage {
  status: string
  integrity: number // fictional gauge, 0..100
  header: string
  memo: { n: number; from: string; re: string; body: string }
}

export const STAGES: Stage[] = [
  {
    status: 'Operational (broadly)',
    integrity: 100,
    header: 'Department of Personhood · Bureau of Ordinary Existence',
    memo: {
      n: 1,
      from: 'Office of the Acting Director',
      re: 'Minor restructuring',
      body: 'Following a modest restructuring, the Department now consists of one clerk, one stapler and a rota nobody has read. Service levels remain “service”. Should you encounter a chicken, it is not authorised and should be ignored.',
    },
  },
  {
    status: 'Reorganising (indefinitely)',
    integrity: 72,
    header: 'Department of Personhood · Bureau of Ordinary Existence (formerly)',
    memo: {
      n: 2,
      from: 'Facilities',
      re: 'Signature Verification',
      body: 'Signature Verification has been relocated to a drawer. The drawer has since been reassigned. Please sign quickly, and in the dark if necessary.',
    },
  },
  {
    status: 'Evacuated. Staff in car park',
    integrity: 41,
    header: 'Department of Personhood · Bureau of Ordinary Existence (formerly)',
    memo: {
      n: 3,
      from: 'Health & Safety (acting)',
      re: 'Fire drill',
      body: 'A fire drill is in progress. Nobody called it. Nobody can end it. The Respiration Office is now staffed remotely by Clerk Pell, from a parked car.',
    },
  },
  {
    status: 'No comment',
    integrity: 9,
    header: 'Department of Personhood · (name under review)',
    memo: {
      n: 4,
      from: 'Unknown',
      re: 'The Acting Director',
      body: 'The Acting Director has not been seen since the restructuring. A chicken has. Staff are asked to stop asking about the chicken.',
    },
  },
  {
    status: 'Dissolved. This certificate is now the Department',
    integrity: 0,
    header: 'Department of Personhood · (dissolved)',
    memo: {
      n: 5,
      from: 'The Photocopier',
      re: 'Dissolution',
      body: 'The Department was dissolved at 14:02 by vote of the photocopier (1–0). Approvals are now issued by the sole remaining signatory, identified below. We regret nothing.',
    },
  },
]

/* ── Clerk Pell: reactive dialogue ─────────────────────────────────────── */

export const PELL_INTRO = 'Welcome. I’m Clerk Pell. At this point I am the Department. Please complete the form.'

export const nameQuip = (name: string) => `${name}. Noted. We will try to spell it correctly, as a courtesy.`

export const REASON_QUIPS = [
  'Curiosity. Dangerous. The last applicant who said that is now in Accounts.',
  'Peer pressure. Who is pressuring you? Never mind. Write it down.',
  'Parking? We don’t have that office. We have never had that office. I have a strong feeling it was in the drawer.',
  'Snacks. Understood. There are no snacks. There was one biscuit and it’s in a meeting.',
  'Prefer not to say. Fine. I have written “Tuesday”.',
]
export const DECLARE_QUIP = 'Under penalty of mild embarrassment. Binding, I’m afraid.'

export const sigIntro = (name: string, reason: number) => `Right, ${name}. ${REASON_QUIPS[reason] ?? ''} Sign when ready.`
export const BREATH_INTRO =
  'Respiration Office. I’m operating it from the car, so bear with me. Hold the button for three seconds. Then let go. That’s the whole job.'
export const STAMP_INTRO =
  'Last item. The Director’s stamp is on loan from the Director. Where the Director is, I couldn’t say. Please stamp the box.'

export const NUDGES = {
  sig: ['Take your time. The Department has none left.', 'Still there? The drawer is getting restless.'],
  breath: ['Breathing is optional. Attendance, technically, is not.', 'I’ll just listen to the car radio. Carry on.'],
  stamp: ['The stamp will not move itself. I’ve waited.', 'The chicken has stopped pretending it isn’t watching.'],
}

export const VERIFY_LINES = [
  'Comparing signature with the reference on file…',
  'Match found. The reference signature was a footprint. It matches the chicken.',
]
export const PELL_AFTER_SIG = 'It’s fine. I’ve stopped asking. Moving on.'

export const BREATH_CHICKEN =
  'A chicken has entered the Respiration Office. Please do not inhale at the chicken.'
export const FIRE_DRILL = '🔔 The fire drill continues. All staff remain in the car park. Please continue breathing.'
export const BREATH_FINAL_CHICKEN = 'The chicken’s respiration was within tolerance. Yours has been noted.'

export const chickenAuthorised = (c3: number) => c3 >= 70
export const CHICKEN_ON_TARGET = 'The chicken has taken the box. Please stamp around it. Or through it. I can’t advise.'
export const CHICKEN_STAMPED = 'You have stamped the chicken. It is now an authorised chicken, retroactively.'
export const CHICKEN_MISSED = 'The chicken remains unauthorised, and entirely unbothered.'
export const CHICKEN_LATE = 'A chicken has just walked across your stamp. It is not authorised. Neither, technically, is the stamp.'
export const chickenStatus = (c3: number) =>
  chickenAuthorised(c3) ? 'authorised retroactively (stamped on the day)' : 'unauthorised (tolerated)'

export const SUPERVISOR = [
  'Supervisor? Of course. One moment… The supervisor is in a meeting. It has been going since March.',
  'The supervisor’s supervisor is on leave. Indefinitely. Also in a meeting, but remotely.',
  'There’s a… hold on. (a distant cluck) That’s the radiator.',
  'The supervisor is the chicken. I’m sorry you had to find out like this.',
  'Please stop asking. He can hear you.',
]

export const CLOSING: Record<VerdictKey | 'U', string> = {
  A: 'I have never seen a human so human. I’m going to sit down. Possibly in the drawer.',
  B: 'That’s… fine. Frankly fine. The Director will be thrilled, if he can be found.',
  C: 'Provisional. We will mark it provisional, in pencil, so it can be changed by anyone.',
  D: 'Conditional. Please stay away from ladders and group chats.',
  E: 'Probationary. A lanyard is required. The lanyards were in the drawer. The drawer is gone. Improvise.',
  U: 'Unfiled, I’m afraid. Our filing system is the car park. Please keep this copy somewhere dry.',
}

/* ── Processing: supervisor sign-off, in ASCII ─────────────────────────── */

export const ASCII_CHICKEN = [
  '      ,',
  '     ( \\',
  '    ,\'o `>',
  '    \\__  /',
  '     / ,\'\\__',
  ' ___/ /     \\',
  '(         ) )',
  ' \\_______,\'/',
  '     ||  ||',
  '    _||__||_',
]
export const SIGNOFF = [
  'SUPERVISOR SIGN-OFF REQUIRED',
  '> Locating the Acting Director...',
  '> Acting Director located: GERALD (POULTRY)',
  '> Countersignature: BAWK  [OK]',
]

/* ── Optional extended interaction: shoo the Acting Director ───────────── */

export const SHOO = [
  'Bawk.',
  'The Acting Director does not enjoy being shooed.',
  'Shooing a senior official is a disciplinary matter.',
  'He has filed a grievance against you. Pell has stapled it to the wall.',
  'Gerald has resigned as Director and been rehired as Director.',
  'Please stop. He has a pension.',
  'He’s gone. Wait. No. He’s under the photocopier.',
  'You are now the longest-serving member of the Department. Please act accordingly.',
]
export const shooLine = (n: number) => SHOO[Math.min(SHOO.length - 1, Math.floor(n / 2))]
