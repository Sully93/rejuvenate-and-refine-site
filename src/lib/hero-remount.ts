// Broadcast when a full-screen overlay that locks body scroll (e.g. the
// gift-card popup) is removed. Locking scroll leaves framer-motion's cached
// scroll bounds on the home-page CinematicHero stale, pinning the hero overlay
// to the viewport. CinematicHero listens for this event and remounts its inner
// ContainerScroll to re-initialise useScroll with fresh measurements.
export const HERO_REMOUNT_EVENT = "hero-remount";
