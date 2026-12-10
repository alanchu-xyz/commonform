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
      body: 'One clerk. One stapler. If you see a chicken, it is not authorised.',
    },
  },
  {
    status: 'Reorganising',
    integrity: 72,
    header: 'Department of Personhood · Bureau of Ordinary Existence (formerly)',
    memo: {
      n: 2,
      from: 'Facilities',
      re: 'Signature Verification',
      body: 'Signature Verification is in a drawer. The drawer has been reassigned. Sign fast.',
    },
  },
  {
    status: 'Car park',
    integrity: 41,
    header: 'Department of Personhood · Bureau of Ordinary Existence (formerly)',
    memo: {
      n: 3,
      from: 'Health & Safety (acting)',
      re: 'Fire drill',
      body: 'Fire drill in progress. Nobody called it. Nobody can end it.',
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
      body: 'Gerald has been promoted to Chair of the Board. He has not asked to be.',
    },
  },
  {
    status: 'This certificate is the Department',
    integrity: 0,
    header: 'Department of Personhood · (dissolved)',
    memo: {
      n: 5,
      from: 'The Photocopier',
      re: 'Dissolution',
      body: 'Dissolved 14:02, photocopier vote (1–0). Gerald now chairs the nothing. Congratulations, Gerald.',
    },
  },
]

/* ── Clerk Pell: reactive dialogue ─────────────────────────────────────── */

export const PELL_INTRO = 'I’m Clerk Pell. I am the Department. Fill in the form.'

export const nameQuip = (n: string) => `${n}. Noted. Spelling TBC.`

export const REASON_QUIPS = [
  'Curiosity. Last one is in Accounts now.',
  'Peer pressure. Write it down anyway.',
  'Parking. We never had that office. Probably the drawer.',
  'Snacks. One biscuit. It’s in a meeting.',
  'Fine. I’ve written “Tuesday”.',
]
export const DECLARE_QUIP = 'Binding, I’m afraid. Under penalty of mild embarrassment.'

export const sigIntro = (n: string, r: number) => `${REASON_QUIPS[r] ?? ''} Sign, ${n}.`
export const BREATH_INTRO = 'Hold the button for three seconds. Release. That’s the job. (I’m in the car.)'
export const STAMP_INTRO = 'Stamp the box. The Director has the other stamp. Nobody has the Director.'

export const NUDGES = {
  sig: ['Take your time. We’re out.', 'The drawer is restless.'],
  breath: ['Breathing optional. Attendance isn’t.', 'Carry on. Car radio.'],
  stamp: ['It won’t stamp itself. I checked.', 'The chicken has stopped pretending.'],
}

export const VERIFY_LINES = ['Checking signature…', 'Match. The reference is a footprint. It’s the chicken’s.']
export const PELL_AFTER_SIG = 'Stopped asking. Moving on.'

export const BREATH_CHICKEN = 'A chicken has entered. Do not inhale at it.'
export const FIRE_DRILL = '🔔 Drill continues. Please keep breathing.'
export const BREATH_FINAL_CHICKEN = 'Chicken: within tolerance. You: noted.'

export const chickenAuthorised = (c3: number) => c3 >= 70
export const CHICKEN_ON_TARGET = 'Chicken on the box. Stamp around it. Or through it.'
export const CHICKEN_STAMPED = 'Chicken stamped. Authorised, retroactively.'
export const CHICKEN_MISSED = 'Chicken unauthorised. Unbothered.'
export const CHICKEN_LATE = 'Chicken crossed your stamp. Neither is authorised.'
export const chickenStatus = (c3: number) =>
  chickenAuthorised(c3) ? 'authorised retroactively (stamped on the day)' : 'unauthorised (tolerated)'

export const SUPERVISOR = [
  'Supervisor? In a meeting. Since March.',
  'Their supervisor is on leave. Also in a meeting.',
  '(distant cluck) …The radiator.',
  'The supervisor is the chicken. Sorry.',
  'Stop asking. He can hear you.',
]

export const CLOSING: Record<VerdictKey | 'U', string> = {
  A: 'Never seen a human so human. Sitting down. Possibly in the drawer.',
  B: 'Fine. Frankly fine.',
  C: 'Provisional. In pencil. Anyone may amend.',
  D: 'Conditional. Avoid ladders and group chats.',
  E: 'Probationary. Lanyards were in the drawer. Improvise.',
  U: 'Unfiled. Our filing system is the car park. Keep this dry.',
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
  '> Locating Director… GERALD',
  '> Title: Intern → Director → Chair → THE DEPARTMENT',
  '> Countersignature: BAWK  [OK]',
]

/* ── Optional extended interaction: shoo the Acting Director ───────────── */

export const SHOO = [
  'Bawk.',
  'Gerald files a grievance. Pell staples it to the wall.',
  'Gerald resigns. Gerald is rehired. Gerald is promoted.',
  'Gerald now has a pension and a parking space. We have neither office.',
  'Gerald has been knighted. Nobody knows by whom.',
  'He’s under the photocopier. Possibly Pope.',
  'You are now the longest-serving employee. Gerald is your manager.',
]
export const shooLine = (n: number) => SHOO[Math.min(SHOO.length - 1, Math.floor(n / 2))]
