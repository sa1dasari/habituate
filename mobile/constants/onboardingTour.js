/**
 * First-time-user onboarding tour: 4 steps (design board 129, centered
 * popup — SKYLINE.md section 5 step 7). Each step is a full-screen modal
 * dialog with a drawn skyline illustration (top 80%) and title/body copy
 * (bottom 20%); see TourIllustration.js for the pictures. There is no
 * spotlighting of real UI elements anymore (board 129 replaced the old
 * spotlight-cutout design) — copy is unchanged from the prior tour, the
 * Community step is dropped (not in v1, COMMUNITY_ENABLED false) per the
 * owner's board 129 sign-off.
 *
 * `picture` is the TourIllustration scene index (0-3) for that step.
 */

export const TOUR_STEPS = [
  {
    id: 'skyline',
    picture: 0,
    title: 'This is your skyline',
    body: 'Every habit is a tower. Build a floor each day and your tower grows.',
  },
  {
    id: 'hold-to-build',
    picture: 1,
    title: 'Hold to build',
    body: 'Press and hold the top of a tower for about a second. Let go early and nothing is built.',
  },
  {
    id: 'tap-a-tower',
    picture: 2,
    title: 'Tap a tower for more',
    body: 'See its run, edit it, add a day you missed, or ask about it. Tap a tower to open its sheet.',
  },
  {
    id: 'profile',
    picture: 3,
    title: 'Your settings',
    body: 'Accessibility, privacy and notifications live in Profile. Change them any time.',
  },
].map((step, i, arr) => ({ ...step, eyebrow: `${i + 1} OF ${arr.length}` }));
