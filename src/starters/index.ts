/*
 * What: the starter layouts, four finished pages to begin with.
 * Why:  an empty page is hard to start from, and a theme only shows its character on real content.
 * How:  each page is written in the short form [type, properties, widgets inside]. make() turns
 *       it into widgets and complains about every typing mistake. A button names its dialog by
 *       the dialog's section name; buildStarter() puts the real id in its place.
 * Connected files: studio/EmptyState.tsx (offers them), model/tree.ts (builds them),
 *       starters/starters.test.ts (checks them).
 * Imports:
 *   - flatten, make: build widgets and list them
 *   - WidgetNode: type of a widget in the tree
 *   - Seed: the short form
 */
import { flatten, make } from '../model/tree.ts';
import type { WidgetNode } from '../model/types.ts';
import type { Seed } from '../widgets/define.ts';

export interface Starter {
  name: string;
  /** What it is good for, in a few words. */
  description: string;
  /** Boxes [left, top, width, height] on an area of 96 × 60: a small picture of the layout. */
  sketch: readonly (readonly [number, number, number, number])[];
  page: Seed;
}

/** A card with an icon, a title and a sentence. */
const feature = (icon: string, title: string, text: string): Seed => ['card', {}, [['icon', { icon, tile: true }], ['heading', { level: '3', text: title }], ['text', { text, muted: true }]]];

/** One question with its answer. */
const question = (title: string, text: string, open = false): Seed => ['accordionItem', { title, open }, [['text', { text }]]];

/** A card with one number. */
const number = (label: string, value: string, change: string, trend: string, good: boolean): Seed => ['card', {}, [['stat', { label, value, change, trend, good }]]];

/** A box with its price, in three sizes. The middle one stands out. */
const box = (title: string, price: string, items: string, best = false): Seed => [
  'card',
  { tone: best ? 'band' : 'plain' },
  [
    ['heading', { level: '3', text: title }],
    ['text', { size: 'lead', text: price }],
    ['list', { marker: 'check', items }],
    ['button', { label: `Choose ${title}`, variant: best ? 'primary' : 'outline', action: 'dialog', dialog: 'order' }],
  ],
];

const product: Seed = [
  'page',
  { title: 'Morning Loaf: fresh bread by seven', description: 'A neighborhood bakery that brings warm bread to your door before breakfast.' },
  [
    ['navbar', { brand: 'Morning Loaf', brandIcon: 'coffee', links: [{ label: 'How it works', href: '#how' }, { label: 'Boxes', href: '#boxes' }, { label: 'Questions', href: '#questions' }], button: 'Order a box', buttonHref: '#boxes' }],
    ['section', {}, [
      ['grid', { columns: 2, tablet: 1, align: 'center' }, [
        ['stack', { align: 'start' }, [
          ['badge', { text: 'Now baking in Riverside' }],
          ['heading', { level: '1', text: 'Fresh bread at your door by seven' }],
          ['text', { size: 'lead', muted: true, text: 'We bake at night and deliver by bike, so your breakfast is still warm. Skip a week or stop whenever you like.' }],
          ['row', {}, [
            ['button', { label: 'See the boxes', size: 'large', action: 'link', href: '#boxes' }],
            ['button', { label: 'How it works', size: 'large', variant: 'ghost', icon: 'arrow-right', iconSide: 'end', action: 'link', href: '#how' }],
          ]],
          ['rating', { value: 5, text: '4.8 from 312 neighbors' }],
        ]],
        ['image', { ratio: 'photo', alt: 'A paper bag of warm bread on a doorstep' }],
      ]],
    ]],
    ['section', { tone: 'soft', anchor: 'how' }, [
      ['heading', { text: 'From our oven to your table' }],
      ['grid', { columns: 3, tablet: 3 }, [
        feature('calendar', 'Pick your days', 'Every day, weekends only or just on Mondays. Change it until six the evening before.'),
        feature('moon', 'We bake at night', 'The dough rests for a full day. The loaves come out of the oven between four and five.'),
        feature('truck', 'You wake up to it', 'A paper bag hangs on your door by seven. No doorbell, no plastic.'),
      ]],
    ]],
    ['section', { anchor: 'boxes' }, [
      ['stack', { align: 'center' }, [['heading', { text: 'Pick your box' }], ['text', { muted: true, text: 'Prices are per delivery. There is no contract.' }]]],
      ['grid', { columns: 3, tablet: 3 }, [
        box('Small', '$9', 'One sourdough loaf\nFour rolls\nEnough for two'),
        box('Family', '$16', 'Two loaves\nEight rolls\nThe cake of the week', true),
        box('Office', '$38', 'Four loaves\nTwenty rolls\nButter and jam'),
      ]],
    ]],
    ['section', { tone: 'soft', width: 'narrow', align: 'center' }, [['quote', { text: 'The children now race to the door in the morning. We have not been late for school since.', author: 'Dana Whitlock', role: 'Family box, since spring' }]]],
    ['section', { width: 'narrow', anchor: 'questions' }, [
      ['heading', { text: 'Good to know' }],
      ['accordion', {}, [
        question('What if I am away?', 'Skip any day until six the evening before. You only pay for bread that we deliver.', true),
        question('Do you bake without gluten?', 'Not yet. We work with wheat and rye in one room, so we cannot promise a bread without traces.'),
        question('Which streets do you reach?', 'Everything within four miles of the bakery. That is as far as a loaf stays warm on a bike.'),
      ]],
    ]],
    ['section', { tone: 'band', align: 'center' }, [['heading', { text: 'Tomorrow could start with warm bread' }], ['button', { label: 'Order a box', size: 'large', action: 'link', href: '#boxes' }]]],
    ['section', { as: 'footer' }, [
      ['grid', { columns: 3, tablet: 3 }, [
        ['stack', {}, [['heading', { level: '4', text: 'Morning Loaf' }], ['text', { size: 'small', muted: true, text: '12 Canal Street, Riverside\nOpen from 7 to 2, closed on Tuesdays' }]]],
        ['menu', { title: 'Bakery', links: [{ label: 'How it works', href: '#how', icon: '' }, { label: 'Boxes', href: '#boxes', icon: '' }] }],
        ['menu', { title: 'Help', links: [{ label: 'Questions', href: '#questions', icon: '' }, { label: 'Back to the top', href: '#', icon: '' }] }],
      ]],
    ]],
    ['dialog', { title: 'Order your first box', anchor: 'order' }, [
      ['form', { message: 'Thank you! We will write to you tonight.' }, [
        ['input', { label: 'Name', required: true }],
        ['input', { label: 'Email', type: 'email', required: true }],
        ['select', { label: 'First delivery', options: 'Tomorrow\nNext Saturday\nNext Monday', placeholder: '' }],
        ['button', { label: 'Send the order', action: 'submit' }],
      ]],
    ]],
  ],
];

const dashboard: Seed = [
  'page',
  { title: 'Repairs this week', description: 'An overview of the repairs, parts and customers of a bike workshop.', width: 1200 },
  [
    ['navbar', { brand: 'Spoke & Chain', brandIcon: 'wrench', links: [{ label: 'Overview', href: '#' }, { label: 'Repairs', href: '#repairs' }, { label: 'Parts', href: '#parts' }], button: '' }],
    ['section', { as: 'main' }, [
      ['row', { justify: 'between' }, [
        ['stack', {}, [['heading', { level: '1', text: 'This week' }], ['text', { muted: true, text: 'Monday to Saturday, all three workbenches' }]]],
        ['button', { label: 'New repair', icon: 'wrench', action: 'dialog', dialog: 'new-repair' }],
      ]],
      ['alert', { tone: 'warning', title: 'Chains are running low', text: 'Six are left, and you used nine last week.' }],
      ['grid', { columns: 4, tablet: 2 }, [
        number('Open repairs', '14', '3 more than last week', 'up', false),
        number('Ready for pickup', '6', '2 more than yesterday', 'up', true),
        number('Average wait', '2.4 days', 'Half a day shorter', 'down', true),
        number('Income', '$3,180', '8% more than last week', 'up', true),
      ]],
      ['grid', { columns: 2, tablet: 1, split: 'first' }, [
        ['card', {}, [['chart', { title: 'Finished repairs per day', bars: [{ label: 'Mon', value: 9 }, { label: 'Tue', value: 12 }, { label: 'Wed', value: 7 }, { label: 'Thu', value: 14 }, { label: 'Fri', value: 17 }, { label: 'Sat', value: 11 }] }]]],
        ['card', { anchor: 'parts' }, [
          ['heading', { level: '3', text: 'Parts in stock' }],
          ['progress', { label: 'Inner tubes', value: 82 }],
          ['progress', { label: 'Brake pads', value: 64 }],
          ['progress', { label: 'Tires', value: 47 }],
          ['progress', { label: 'Chains', value: 12 }],
        ]],
      ]],
      ['table', { anchor: 'repairs', caption: 'Next in line', rows: 'Bike | Customer | Job | Due\nBlue city bike | Noor Haddad | New brakes | Today, 4 pm\nGravel bike | Tom Lindqvist | Wheel truing | Tomorrow\nCargo bike | Lena Ortiz | Battery check | Thursday\nFolding bike | Sam Adeyemi | Full service | Friday' }],
    ]],
    ['dialog', { title: 'New repair', anchor: 'new-repair' }, [
      ['form', { message: 'The repair is on the list.' }, [
        ['input', { label: 'Customer', required: true }],
        ['select', { label: 'Job', options: 'Full service\nBrakes\nGears\nFlat tire\nSomething else' }],
        ['textarea', { label: 'What is wrong?', rows: 3 }],
        ['switch', { label: 'Send a message when it is ready' }],
        ['button', { label: 'Add to the list', action: 'submit' }],
      ]],
    ]],
  ],
];

const event: Seed = [
  'page',
  { title: 'Clay Weekend', description: 'Two days at the potter’s wheel, for people who have never touched clay.' },
  [
    ['section', { tone: 'band', align: 'center', as: 'header' }, [
      ['badge', { text: 'March 7 and 8, Kiln House' }],
      ['heading', { level: '1', text: 'Clay Weekend' }],
      ['text', { size: 'lead', text: 'Two days at the potter’s wheel, for people who have never touched clay.' }],
      ['button', { label: 'Save a seat', size: 'large', action: 'link', href: '#sign-up' }],
    ]],
    ['section', { as: 'main' }, [
      ['grid', { columns: 2, tablet: 1, align: 'start' }, [
        ['stack', {}, [
          ['heading', { text: 'What happens when' }],
          ['timeline', { entries: [
            { when: 'Saturday, 10:00', title: 'First touch', text: 'Coffee, aprons and a ball of clay for everyone.' },
            { when: 'Saturday, 13:00', title: 'At the wheel', text: 'You center, open and pull your first bowl. The second one is always better.' },
            { when: 'Sunday, 10:00', title: 'Trim and glaze', text: 'Give your bowls a foot and choose from twelve glazes.' },
            { when: 'Two weeks later', title: 'Pick up', text: 'We fire everything twice. Your bowls are then safe for the dishwasher.' },
          ] }],
        ]],
        ['card', { anchor: 'sign-up' }, [
          ['heading', { level: '3', text: 'Save your seat' }],
          ['form', { message: 'Your seat is saved. See you in March!' }, [
            ['input', { label: 'Name', required: true }],
            ['input', { label: 'Email', type: 'email', required: true, help: 'We only write about this weekend.' }],
            ['radioGroup', { label: 'Which days?', options: 'Both days\nOnly Saturday\nOnly Sunday' }],
            ['slider', { label: 'Friends you bring', min: 0, max: 4, value: 1 }],
            ['checkbox', { label: 'I need a seat without steps' }],
            ['button', { label: 'Save my seat', action: 'submit' }],
          ]],
        ]],
      ]],
    ]],
    ['section', { tone: 'soft' }, [
      ['tabs', { label: 'Practical information' }, [
        ['tab', { label: 'What to bring' }, [['list', { marker: 'check', items: 'Clothes that may get dirty\nShort fingernails\nA towel\nA box for the way home' }]]],
        ['tab', { label: 'Getting there' }, [['text', { text: 'Kiln House is at 14 Mill Lane, ten minutes on foot from the station. There are six parking spots in the yard.' }]]],
        ['tab', { label: 'If you cancel' }, [['text', { text: 'Until one week before, you get all your money back. After that, a friend can take your seat.' }]]],
      ]],
    ]],
    ['section', { as: 'footer', align: 'center' }, [['text', { size: 'small', muted: true, text: 'Kiln House, 14 Mill Lane' }]]],
  ],
];

const article: Seed = [
  'page',
  { title: 'How to read a tide table', description: 'What the numbers mean, and how to use them to stay safe on the beach.' },
  [
    ['navbar', { brand: 'Shoreline Notes', links: [{ label: 'The rule', href: '#rule' }, { label: 'Spring tides', href: '#spring' }, { label: 'Read on', href: '#more' }], button: '' }],
    ['section', { as: 'article', width: 'narrow' }, [
      ['breadcrumbs', { links: [{ label: 'Home', href: '#' }, { label: 'Guides', href: '#more' }, { label: 'Tides', href: '' }] }],
      ['heading', { level: '1', text: 'How to read a tide table' }],
      ['text', { size: 'lead', muted: true, text: 'Two times and two heights are all you need to know when a beach is wide, when it is gone, and when to turn around.' }],
      ['row', {}, [['avatar', { name: 'Ada Moreno' }], ['text', { size: 'small', text: 'Ada Moreno\n5 minutes to read' }]]],
      ['image', { alt: 'A wide beach at low tide', caption: 'The same beach, six hours later, is under four meters of water.' }],
      ['text', { text: 'Most coasts have two high tides and two low tides a day. From high to low takes a little over six hours. Because the moon moves on, everything happens about fifty minutes later the next day.' }],
      ['text', { text: 'A tide table lists the time and the height of each one. The height is measured from a level that the sea almost never falls below, so it tells you how much water is added on top of the depth in your chart.' }],
      ['heading', { text: 'The rule of twelfths', anchor: 'rule' }],
      ['text', { text: 'The water does not rise evenly. It starts slowly, runs fastest in the middle, and slows down again. Sailors divide the whole rise into twelve parts:' }],
      ['chart', { title: 'How much the water rises in each hour, in twelfths', bars: [1, 2, 3, 3, 2, 1].map((value, at) => ({ label: `Hour ${at + 1}`, value })) }],
      ['text', { text: 'If the sea rises six meters, half a meter comes in the first hour, but three meters come in the third and fourth hour together. That is the part that surprises people.' }],
      ['alert', { tone: 'warning', title: 'Walk out while the water falls', text: 'Turn back before low tide, not after it. The way home may cross a channel that fills first.', dismiss: false }],
      ['heading', { text: 'Spring tides and neap tides', anchor: 'spring' }],
      ['text', { text: 'Around the new moon and the full moon, sun and moon pull in line. High tides are then higher and low tides lower. These are spring tides, and they have nothing to do with the season. In the weeks between, at the half moon, the difference is small. Those are neap tides.' }],
      ['table', { caption: 'An example day', rows: 'Tide | Time | Height\nLow | 05:12 | 0.6 m\nHigh | 11:24 | 6.6 m\nLow | 17:37 | 0.7 m\nHigh | 23:49 | 6.4 m' }],
      ['quote', { text: 'The sea is on time every day. It is people who are late.', author: 'A harbor master', role: 'who asked not to be named' }],
    ]],
    ['section', { tone: 'soft', anchor: 'more' }, [
      ['heading', { text: 'Read on' }],
      ['grid', { columns: 3, tablet: 3 }, [
        feature('cloud', 'Clouds that bring wind', 'Three shapes to know before you leave the harbor.'),
        feature('map-pin', 'Maps for walkers', 'Why the coast on your map is not where the water is.'),
        feature('leaf', 'What grows on salt', 'Five plants that show how far the sea comes in.'),
      ]],
    ]],
    ['section', { as: 'footer' }, [['row', { justify: 'between' }, [['text', { size: 'small', muted: true, text: 'Shoreline Notes' }], ['link', { text: 'Back to the top' }]]]]],
  ],
];

/** The layouts, in the order the empty page offers them. */
export const STARTERS: readonly Starter[] = [
  { name: 'Product page', description: 'Prices, questions, an order form', sketch: [[6, 5, 14, 3], [60, 5, 30, 3], [6, 14, 38, 5], [6, 22, 30, 3], [6, 29, 14, 5], [52, 13, 38, 21], [6, 40, 25, 15], [35, 40, 26, 15], [65, 40, 25, 15]], page: product },
  { name: 'Dashboard', description: 'Numbers, a chart, a table', sketch: [[6, 5, 22, 5], [6, 15, 18, 10], [28, 15, 18, 10], [50, 15, 18, 10], [72, 15, 18, 10], [6, 30, 50, 25], [60, 30, 30, 4], [60, 37, 30, 4], [60, 44, 30, 4], [60, 51, 30, 4]], page: dashboard },
  { name: 'Event with sign-up', description: 'A program next to a form', sketch: [[0, 0, 96, 22], [6, 29, 34, 4], [6, 37, 30, 3], [6, 44, 32, 3], [6, 51, 28, 3], [50, 28, 40, 27]], page: event },
  { name: 'Article', description: 'Long text, easy to read', sketch: [[22, 5, 44, 5], [22, 13, 30, 3], [22, 20, 52, 16], [22, 41, 52, 3], [22, 47, 52, 3], [22, 53, 38, 3]], page: article },
];

/** Builds the widgets of a starter, with new ids. */
export function buildStarter({ page }: Starter): WidgetNode {
  const root = make(page);
  const nodes = flatten(root);
  for (const { props } of nodes) {
    const dialog = nodes.find((node) => node.type === 'dialog' && props.dialog && node.props.anchor === props.dialog);
    // These widgets were made just now, so changing them in place affects nobody else.
    if (dialog) props.dialog = dialog.id;
  }
  return root;
}
