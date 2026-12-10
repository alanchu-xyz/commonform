import type { ReactNode } from 'react'
import { CommonformIntro, createIntroAudioBridge } from '../intro'
import type { IntroCopy } from '../intro'
import { audio } from '../audio'
import '../intro/commonform-intro.css'
import './presentation.css' // must come after the intro stylesheet (token + font bridge)

/** House voice for Form HU-1. Module-scope so the object is referentially stable. */
const COPY: Partial<IntroCopy> = {
  ariaLabel: 'Form HU-1. Application for Permission to Be Human.',
  office: 'Department of Personhood',
  formCode: 'Form HU-1',
  revision: 'Rev. 12-26',
  headline: ['Your personhood is', 'under review.'],
  stampTop: 'NOT YET',
  stampBottom: 'APPROVED', // hands off to the .stamp-mark already printed on the first page of the form
  sealRing: 'COMMONFORM • DEPARTMENT OF PERSONHOOD • IN TRIPLICATE • ',
}

/** Silent until the user turns Sound on (the engine no-ops while disabled), so this is safe unconditionally. */
const onCue = createIntroAudioBridge(audio)

/**
 * Wraps the application. Plays the cinematic opening once per tab session, then dissolves into the form.
 * `skip` (shared ?c= links, i.e. someone arriving to look at a certificate) mounts the app directly.
 */
export default function IntroGate({ skip, children }: { skip?: boolean; children: ReactNode }) {
  return (
    <CommonformIntro play={!skip} rememberKey="hu1" cueLeadMs={30} copy={COPY} onCue={onCue}>
      {children}
    </CommonformIntro>
  )
}
