// ============================================================
// Breath Capacity — standards & reference data
// Single source of truth for all rating tables, so every page
// renders identical bands. All tables from the planning doc:
//   BOLT / Buteyko CO₂ norms (Artour Rakhimov, NormalBreathing.com)
//   Max hold population norms (freediving / swim training literature)
//   Resting breathing rate ranges (standard physiology references)
// ============================================================

export type Protocol = 'bolt' | 'hold' | 'rate';

export interface Band {
  /** inclusive lower bound of the band */
  min: number;
  /** exclusive upper bound; null = open-ended */
  max: number | null;
  label: string;
  note: string;
}

export interface ProtocolDef {
  id: Protocol;
  name: string;
  short: string;
  measures: string;
  /** seconds, or breaths per minute for rate */
  unit: 's' | 'bpm';
  /** step-by-step protocol shown on the instructions screen */
  steps: string[];
  bands: Band[];
  /** suggested retest interval, plain language */
  retest: string;
  /** protocol-specific warning line */
  warning: string;
  /** colour tokens */
  color: string;
  soft: string;
}

export const PROTOCOLS: Record<Protocol, ProtocolDef> = {
  bolt: {
    id: 'bolt',
    name: 'BOLT test',
    short: 'CO₂ tolerance',
    measures: 'Time from a normal exhale to your first urge to breathe. A measure of CO₂ tolerance and chronic over-breathing — not oxygen storage.',
    unit: 's',
    steps: [
      'Breathe gently and quietly through your nose for 60 seconds.',
      'Take a normal, small exhale — do not force a big breath out.',
      'Pinch your nose shut and start the timer.',
      'Stop at the first physical urge to breathe — a twitch, a diaphragm contraction, or a strong desire. This is NOT the maximum you can hold.',
      'Resume gentle breathing. Your BOLT score is the time in seconds.',
    ],
    bands: [
      { min: 0, max: 10, label: 'Severely over-breathing', note: 'You are almost certainly over-breathing day to day. Gentle, quiet nose breathing is the fastest fix — retest daily.' },
      { min: 10, max: 20, label: 'Poor CO₂ tolerance', note: 'Your body calls for air early. Relaxed, extended-exhale practice tends to raise this quickly.' },
      { min: 20, max: 40, label: 'Average — most people', note: 'You sit where most of the population sits. There is a lot of headroom on the table.' },
      { min: 40, max: 60, label: 'Good — many athletes', note: 'A strong tolerance that many athletes train for years to reach. Retest daily to keep trending.' },
      { min: 60, max: null, label: 'Excellent — elite endurance', note: 'Elite endurance territory. Maintain gently; do not chase higher numbers aggressively.' },
    ],
    retest: 'Daily is useful for training feedback — it responds within days.',
    warning: 'Stop at the first urge to breathe. This is a tolerance test, not a hold-until-maximum test.',
    color: 'var(--color-full)',
    soft: 'var(--color-full-soft)',
  },
  hold: {
    id: 'hold',
    name: 'Maximum breath hold',
    short: 'Oxygen / full-lung tolerance',
    measures: 'The maximum time you can hold your breath after a full, comfortable inhale. A tolerance test for oxygen and CO₂ build-up together.',
    unit: 's',
    steps: [
      'Take 3–4 calm, deep breaths. Do not hyperventilate — hyperventilating before a hold is dangerous.',
      'Inhale to a full, comfortable capacity — about 90–95%. Do not force it to the absolute maximum.',
      'Pinch your nose, close your mouth, and start the timer.',
      'Hold until you must breathe, then release and breathe out calmly.',
      'Rest for at least twice the hold duration before any repeat.',
    ],
    bands: [
      { min: 0, max: 45, label: 'Below average', note: 'A short hold is normal for a sedentary adult. It improves reliably with consistent, relaxed practice.' },
      { min: 45, max: 90, label: 'Average sedentary adult', note: 'You are right at the population norm. Gentle progress comes from relaxation and rest.' },
      { min: 90, max: 180, label: 'Good — typical fit athlete', note: 'A solid hold typical of a fit athlete. Keep rest discipline; this is where sessions begin to matter.' },
      { min: 180, max: 300, label: 'Excellent — swimmer / diver training', note: 'Serious swimmer or diver territory. Progress now is measured in seconds per month.' },
      { min: 300, max: null, label: 'Elite — freediver territory', note: 'Do not self-train to push this further without coaching. Never practise to blackout, ever.' },
    ],
    retest: 'At most 1–2 times per week. Always rest 2× the hold duration between attempts.',
    warning: 'Perform with a partner present. Blackout (hypoxic syncope) can occur with no warning.',
    color: 'var(--color-grad-preview-start)',
    soft: 'var(--color-full-soft)',
  },
  rate: {
    id: 'rate',
    name: 'Resting breathing rate',
    short: 'Breaths per minute at rest',
    measures: 'How many breaths you take per minute at rest. Lower rates generally mean better respiratory economy.',
    unit: 'bpm',
    steps: [
      'Sit relaxed for 3 minutes before you start.',
      'Count every inhale — or every chest rise — for 60 seconds.',
      'Record the count. Optionally repeat 3 times and average.',
      'Do not force your breathing to be slow — measure it as it naturally is.',
    ],
    bands: [
      { min: 0, max: 8, label: 'Unusually low', note: 'Seen in some trained athletes, but verify your technique. See a professional if you have symptoms.' },
      { min: 8, max: 12, label: 'Efficient / athletic', note: 'A slow, economical rate typical of regular breath work or athletic conditioning.' },
      { min: 12, max: 20, label: 'Normal healthy range', note: 'The textbook healthy range for a resting adult. No action needed.' },
      { min: 20, max: null, label: 'Rapid — possible stress', note: 'Possible stress or over-breathing. Worth a professional check if it is persistent at rest.' },
    ],
    retest: 'Best taken first thing in the morning, before coffee — it trends with stress and conditioning.',
    warning: 'Sit for a full 3 minutes before counting, and never force the count.',
    color: 'var(--color-empty)',
    soft: 'var(--color-empty-soft)',
  },
};

export const PROTOCOL_LIST: Protocol[] = ['bolt', 'hold', 'rate'];

export const SCREENING = [
  'Are you pregnant?',
  'Have you ever lost consciousness from breath-holding?',
  'Do you have heart or lung disease, or high blood pressure?',
  'Do you currently have a respiratory infection (cold, flu, or COVID)?',
];

export const REFERENCES = {
  bolt: 'Buteyko Breathing Method literature — BOLT norms via Artour Rakhimov / NormalBreathing.com.',
  hold: 'Published population norms for static breath-hold from swim and freediving training literature.',
  rate: 'Standard physiology references for resting respiratory rate (12–20 breaths/min in healthy adults).',
};
