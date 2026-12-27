/** Shared look for the 404 and error pages. */
export const LOST_STYLES = `
.yume-lost {
  text-align: center; max-width: 36rem; margin: 0 auto; padding: 24px 0 8px;
}
.yume-lost-code {
  font-family: var(--font-display), serif; font-weight: 700; font-style: italic;
  font-size: clamp(88px, 18vw, 150px); line-height: 0.9;
  background: linear-gradient(135deg, var(--home-rose) 0%, var(--home-gold) 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 10px 30px color-mix(in srgb, var(--home-rose) 30%, transparent));
}
.yume-lost-title {
  margin-top: 14px;
  font-family: var(--font-display), serif; font-weight: 700; font-style: italic;
  font-size: clamp(28px, 5vw, 40px); color: var(--home-plum);
}
.yume-lost-text {
  margin-top: 10px; font-size: 15px; line-height: 1.7; color: var(--home-plum-soft);
}
.yume-lost-actions {
  margin-top: 24px; display: flex; flex-wrap: wrap; justify-content: center; gap: 10px;
}
.yume-lost-btn {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 10px 18px; border-radius: 999px;
  border: 1px solid var(--home-line-strong);
  font-family: var(--font-label), serif; font-size: 13px; letter-spacing: 0.08em;
  color: var(--home-plum); text-decoration: none; cursor: pointer;
  background: color-mix(in srgb, var(--home-paper) 70%, transparent);
  transition: border-color 0.2s, transform 0.2s;
}
.yume-lost-btn:hover { border-color: var(--home-rose); transform: translateY(-1px); }
.yume-lost-btn.is-primary {
  color: #fff; border-color: transparent;
  background: linear-gradient(135deg, var(--fill-a, #e8637e), var(--fill-b, #b8405c));
  box-shadow: 0 10px 22px -10px #b8405c;
}
`;
