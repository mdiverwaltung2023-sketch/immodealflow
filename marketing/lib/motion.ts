/** Motion tokens — mirror the CSS custom properties in app/globals.css. */
export const ease = [0.22, 1, 0.36, 1] as const;

export const duration = {
  micro: 0.2,
  base: 0.4,
  reveal: 0.7,
  hero: 1.1,
} as const;

export const stagger = 0.08;

export const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: duration.reveal, ease } },
};

export const viewportOnce = { once: true, margin: "0px 0px -12% 0px" } as const;
