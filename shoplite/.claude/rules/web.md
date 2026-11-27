---
paths:
  - "web/**"
---

# Web conventions (web/)

Token values and the full rules: `docs/design-system.md`.

- Colours come from `tokens.color` in `web/src/design/tokens.ts`. No hex codes in components.
- Spacing comes from `tokens.space` (4, 8, 16, 24, 32 px). No other values.
- Corner radius from `tokens.radius`; font sizes from `tokens.font`.
- Buttons use `<Button>` from `web/src/components/Button.tsx`, never a raw `<button>`.
- Variants: `primary` for the main action, `secondary` for other actions, `link` for low-emphasis ones.
- Error text uses `tokens.color.danger`; success uses `tokens.color.success`.
- Redux: use `useAppDispatch` / `useAppSelector`, not the untyped hooks.
