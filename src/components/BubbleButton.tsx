/**
 * One soap-film button (Bubble UI, ./soap-bubble), in the same film as the homepage's top
 * buttons (bubble-material.ts). It only looks the part and carries its data attributes:
 * the page's own script decides what a click does (the homepage swaps its views with
 * data-home-show). The film refracts the backdrop the page names, captured once.
 */
import { useEffect, useState } from 'react';
import { SoapBubbleButton, SoapBubbleMaterial } from './soap-bubble';
import { bubbleMaterial } from './bubble-material';
import './hero-bubbles.css';

type Props = {
  label: string;
  /** An arrow after the label (next) or before it (back) */
  arrow?: 'next' | 'back';
  /** Selector of the element behind the button */
  backdrop: string;
  /** The view the homepage shows on a click */
  show: string;
  /** Id of the view it shows */
  controls?: string;
};

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" className={back ? "bubble-cta__arrow bubble-cta__arrow--back" : "bubble-cta__arrow"}>
    <path
      d={back ? 'M13 8H4M7.5 4.5 4 8l3.5 3.5' : 'M3 8h9M8.5 4.5 12 8l-3.5 3.5'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default function BubbleButton({ label, arrow, backdrop, show, controls }: Props) {
  const [behind, setBehind] = useState<HTMLElement | null>(null);
  useEffect(() => setBehind(document.querySelector<HTMLElement>(backdrop)), [backdrop]);

  return (
    <div className="bubble-cta" data-theme="dark">
      <SoapBubbleMaterial backdrop={behind} {...bubbleMaterial}>
        <SoapBubbleButton className="hero-bubbles__button bubble-cta__button" data-home-show={show} aria-controls={controls}>
          {arrow === 'back' && <Arrow back />}
          {label}
          {arrow === 'next' && <Arrow />}
        </SoapBubbleButton>
      </SoapBubbleMaterial>
    </div>
  );
}
