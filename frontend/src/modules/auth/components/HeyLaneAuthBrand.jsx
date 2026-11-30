import { useTranslation } from '@/shared/lib/appLanguage';
import React from 'react';
import { Link } from 'react-router-dom';

const SPOKES = Array.from({ length: 24 }, (_, k) => {
  const angle = (k * Math.PI) / 12;
  return {
    key: k,
    x1: Math.cos(angle) * 52,
    y1: Math.sin(angle) * 52,
    x2: Math.cos(angle) * 270,
    y2: Math.sin(angle) * 270,
  };
});

function LanguageToggle({ lang, onSelectLang }) {
  const { t } = useTranslation();
  return (
    <div className="lang" role="group" aria-label={t("Language")}>
      <button
        type="button"
        aria-pressed={lang === 'en'}
        onClick={() => onSelectLang('en')}
      >{t("English")}</button>
      <button
        type="button"
        aria-pressed={lang === 'or'}
        className="odia"
        lang="or"
        onClick={() => onSelectLang('or')}
      >
        ଓଡ଼ିଆ
      </button>
    </div>
  );
}

export default function HeyLaneAuthBrand({
  headline,
  points,
  linkLogoToLogin = false,
  lang = 'en',
  onSelectLang,
}) {
  const { t } = useTranslation();
  const logoImg = (
    <img
      className="brand-logo"
      src="/brand/01-SVG/HeyLane-Business-Reverse.svg"
      alt="HeyLane Business"
      width="208"
      height="57"
    />
  );

  return (
    <aside className="brand on-dark" id="brand">
      <svg
        className="wheel"
        viewBox="-300 -300 600 600"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        <circle r="290" strokeWidth="2" />
        <circle r="270" strokeWidth="1" />
        <circle r="170" strokeWidth="2" />
        <circle r="150" strokeWidth="1" />
        <circle r="52" strokeWidth="2" />
        <circle r="22" strokeWidth="2" />
        <g strokeWidth="1.5">
          {SPOKES.map((s) => (
            <line key={s.key} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />
          ))}
        </g>
        <path d="M-300 160C-190 120-120 190 0 120S190 40 300 90" strokeWidth="1.5" />
        <path d="M-300 -40C-200 -90-110 -20 0 -70S200 -130 300 -80" strokeWidth="1.5" />
      </svg>

      <div className="brand-top">
        {linkLogoToLogin ? (
          <Link to="/login" aria-label={t("HeyLane Business, back to sign in")}>
            {logoImg}
          </Link>
        ) : (
          logoImg
        )}
        <LanguageToggle lang={lang} onSelectLang={onSelectLang} />
      </div>

      <p className="m-h1" aria-hidden="true">
        {headline}
      </p>

      <div className="brand-main">
        <h1>{headline}</h1>
        <ul className="points">
          {points.map((pt) => (
            <li key={pt.text}>
              <img src={pt.icon} alt="" />
              <span>{t(pt.text)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="brand-foot">
        <span>{t("A Logisaar product · Bhubaneswar")}</span>
        <LanguageToggle lang={lang} onSelectLang={onSelectLang} />
      </div>
    </aside>
  );
}
