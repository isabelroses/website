const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

export function setFilteredVisibility(
  element: HTMLElement,
  shown: boolean,
  animate = true,
) {
  for (const animation of element.getAnimations()) animation.cancel();
  element.hidden = !shown;

  if (shown && animate && !reducedMotion.matches) {
    element.animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 200, easing: "ease-out" },
    );
  }
}
