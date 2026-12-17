/**
 * The projects shown by a real-looking photograph (scripts/photograph): each one's photo,
 * square, the device and its soft shadow on a transparent background (--transparent), so it
 * sits on a card or a panel, over its dots. These projects have a page of their own,
 * /work/<slug>/: the homepage's card opens it, and the photo grows from the card into the
 * page's panel.
 */
import type { ImageMetadata } from 'astro';
import { projects, type Project } from '@/data/projects';
import convencionadosPhoto from '@/assets/photos/convencionados-browser-transparent.webp';
import seenPhoto from '@/assets/photos/seen-iphone-transparent.webp';
import scoutingPhoto from '@/assets/photos/scouting-iphone-transparent.webp';
import framiePhoto from '@/assets/photos/framie-iphone-transparent.webp';
import bigoddsPhoto from '@/assets/photos/bigodds-iphone-transparent.webp';
import sporttransfersPhoto from '@/assets/photos/sporttransfers-iphone-transparent.webp';
import wseducaPhoto from '@/assets/photos/wseduca-browser-transparent.webp';
// (Easy2rec's: the app's own screen, no device round it)
import easy2recPhoto from '@/assets/photos/easy2rec-app-transparent.webp';
import sporttransfersPostAJob from '@/assets/photos/sporttransfers-post-a-job.jpg';
import easy2recLaunchTalk from '@/assets/photos/easy2rec-launch-talk.jpg';
import easy2recLaunchDemo from '@/assets/photos/easy2rec-launch-demo.jpg';
import easy2recSurface from '@/assets/photos/easy2rec-surface.jpg';
import easy2recLogo from '@/assets/photos/easy2rec-logo.png';
import easy2recIcon from '@/assets/photos/easy2rec-icon.png';
import easy2recAward from '@/assets/photos/easy2rec-award.jpg';

export interface Photograph {
  image: ImageMetadata;
  /** Where in the photo to keep if a frame crops it (CSS object-position) */
  focus: string;
}

export const PHOTOGRAPHS: Record<string, Photograph> = {
  convencionados: { image: convencionadosPhoto, focus: '50% 50%' },
  seen: { image: seenPhoto, focus: '50% 50%' },
  scouting: { image: scoutingPhoto, focus: '50% 50%' },
  framie: { image: framiePhoto, focus: '50% 50%' },
  bigodds: { image: bigoddsPhoto, focus: '50% 50%' },
  sporttransfers: { image: sporttransfersPhoto, focus: '50% 50%' },
  wseduca: { image: wseducaPhoto, focus: '50% 50%' },
  easy2rec: { image: easy2recPhoto, focus: '50% 50%' },
};

/** The projects with a page, in data/projects.ts's order (newest first), for the pages'
 *  previous and next */
export const workPages: Project[] = projects.filter((project) => PHOTOGRAPHS[project.slug]);

/** A project's page, or none when it has no photograph */
export const workPageHref = (slug: string) => (PHOTOGRAPHS[slug] ? `${import.meta.env.BASE_URL}work/${slug}/` : undefined);

/** The name the photo shares between the card and the page, so it grows from one into the other */
export const workTransitionName = (slug: string) => `work-${slug}`;

/**
 * More of a project, shown on its page beside its photograph (the first cell, which grows
 * from the card): pictures, or videos (muted, looping, playing only for visitors who don't
 * ask for less motion). The page lays them out in a grid by how many there are. A video is a
 * file in public/ (src: its path from the site's root), with a poster: the picture it shows
 * before it plays, and to visitors who ask for less motion.
 */
export type ProjectMedia =
  | {
      kind: 'image';
      image: ImageMetadata;
      alt: string;
      /** Where to keep if its cell crops it (CSS object-position) */
      focus?: string;
      /** 'contain' for a logo, an icon or a device on a transparent background: shown whole,
       *  with room round it, on the cell's own colour (not cropped to fill the cell). Where
       *  it sits is its focus (centred if left out) */
      fit?: 'contain';
      /** With 'contain', the room round it (CSS padding; 18% if left out). A device cut off
       *  at its bottom edge stands on the cell's bottom: no room there, and focus 50% 100% */
      pad?: string;
    }
  | {
      kind: 'video';
      src: string;
      poster?: ImageMetadata;
      alt: string;
      /** The flat colour round the video's picture, if it has one: given, the video shows
       *  whole (not cropped to its cell), on that colour, so the colour runs on to the
       *  cell's edges */
      background?: string;
    };

export const MEDIA: Record<string, ProjectMedia[]> = {
  sporttransfers: [
    {
      kind: 'video',
      src: '/videos/sporttransfers.mp4',
      poster: sporttransfersPostAJob,
      alt: 'Posting a job on SportTransfers: picking the job title, then the positions on a pitch',
      // The blue as Chrome draws the video (the file decodes to #5292ff, but plays lighter)
      background: '#5c9dff',
    },
  ],
  easy2rec: [
    // Mixed: a photo, the logo, a photo, the icon, the award, a photo
    { kind: 'image', image: easy2recLaunchTalk, alt: 'Presenting Easy2rec at its launch, at ISEP in Porto', focus: '68% 40%' },
    { kind: 'image', image: easy2recLogo, alt: 'The Easy2rec logo', fit: 'contain' },
    {
      kind: 'image',
      image: easy2recSurface,
      alt: 'Easy2rec on a Microsoft Surface: the camera, and tiles for the slides, PDFs, the browser, the whiteboard and more',
      focus: '72% 45%',
    },
    { kind: 'image', image: easy2recIcon, alt: 'The Easy2rec app icon', fit: 'contain' },
    {
      kind: 'image',
      image: easy2recAward,
      alt: 'On stage at Caixa Geral de Depósitos’s entrepreneurship support awards, holding the cheque for Easy2rec',
      focus: '40% 45%',
    },
    {
      kind: 'image',
      image: easy2recLaunchDemo,
      alt: 'A live demo at the launch: Easy2rec recording the camera and the slides side by side on the big screen',
      focus: '55% 45%',
    },
  ],
};

