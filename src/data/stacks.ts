/** Sets of scripts that work together, for people who do not want to read 23 pages. */
export interface Stack {
  name: string
  blurb: string
  slugs: string[]
}

export const stacks: Stack[] = [
  {
    name: 'Just fix the bot',
    blurb: 'It stops playing your character, stops giving speeches and stops writing poetry.',
    slugs: ['hands-off-me', 'talk-like-a-person', 'raw-cut'],
  },
  {
    name: 'Fights that hurt',
    blurb: 'Different moves every time, and nobody walks away clean.',
    slugs: ['violence-and-shit', 'no-clean-fights', 'scene-aftermath', 'gravity-still-works'],
  },
  {
    name: 'Everyone is lying',
    blurb: 'Secrets stay secret, motives stay hidden and nobody forgets.',
    slugs: ['you-werent-there', 'the-quiet-part', 'malice-aforethought', 'grudge-ledger'],
  },
  {
    name: 'Shootout downtown',
    blurb: 'Loud, public and running out of ammo.',
    slugs: ['count-your-bullets', 'somebody-heard-that', 'bloodloss', 'physical-momentum-engine'],
  },
]
