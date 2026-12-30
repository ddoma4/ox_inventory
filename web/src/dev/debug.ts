// Sample data for `bun start`. Pick a view with ?view=shop, crafting, trunk or drop, and ?mode=light for the light theme.
// The give list shows with ?view=give, the hotbar and item notifications with ?view=hud.
import en from '../../../locales/en.json';
import { debugData } from '../utils/debugData';

const params = new URLSearchParams(location.search);
const view = params.get('view') ?? 'trunk';

const item = (name: string, label: string, extra = {}) => ({
  [name]: { name, label, stack: true, usable: true, close: true, count: 0, ...extra },
});

const items = {
  ...item('water', 'Water', { description: 'Keeps you **hydrated**.' }),
  ...item('burger', 'Burger'),
  ...item('money', 'Money'),
  ...item('black_money', 'Dirty money'),
  ...item('phone', 'Phone', {
    stack: false,
    buttons: [{ label: 'Call' }, { label: 'Red', group: 'Change case' }, { label: 'Blue', group: 'Change case' }],
  }),
  ...item('radio', 'Radio', { stack: false }),
  ...item('lockpick', 'Lockpick', { description: 'Breaks easily. Opens basic door locks.' }),
  ...item('scrapmetal', 'Scrap metal', { count: 18 }),
  ...item('garbage', 'Garbage'),
  ...item('bandage', 'Bandage'),
  ...item('armour', 'Bulletproof vest'),
  ...item('ammo-9', '9mm'),
  ...item('at_flashlight', 'Tactical flashlight'),
  ...item('at_suppressor', 'Suppressor'),
  ...item('WEAPON_PISTOL', 'Pistol', { stack: false, ammoName: 'ammo-9' }),
  ...item('WEAPON_KNIFE', 'Knife', { stack: false }),
  ...item('WEAPON_CARBINERIFLE', 'Carbine rifle', { stack: false }),
};

const leftInventory = {
  id: 'test',
  type: 'player',
  slots: 50,
  label: 'Bob Smith',
  maxWeight: 30000,
  groups: { police: 1 },
  items: [
    {
      slot: 1,
      name: 'WEAPON_PISTOL',
      weight: 1130,
      count: 1,
      metadata: {
        durability: 82,
        ammo: 12,
        serial: '482913POL771204',
        components: ['at_flashlight', 'at_suppressor'],
        registered: 'Bob Smith',
      },
    },
    { slot: 2, name: 'WEAPON_KNIFE', weight: 300, count: 1, metadata: { durability: 14 } },
    { slot: 3, name: 'phone', weight: 190, count: 1 },
    { slot: 5, name: 'bandage', weight: 575, count: 5 },
    { slot: 6, name: 'money', weight: 0, count: 125430 },
    { slot: 7, name: 'water', weight: 1500, count: 3 },
    { slot: 8, name: 'burger', weight: 440, count: 2, metadata: { durability: 38 } },
    { slot: 9, name: 'armour', weight: 3000, count: 1, metadata: { durability: 100, type: 'Police' } },
    { slot: 12, name: 'scrapmetal', weight: 14400, count: 18 },
    { slot: 13, name: 'lockpick', weight: 480, count: 3 },
    { slot: 16, name: 'ammo-9', weight: 700, count: 100 },
  ],
};

const right: Record<string, object> = {
  drop: { id: 'newdrop', type: 'newdrop', slots: 50, label: 'Drop', items: [], maxWeight: 30000 },
  trunk: {
    id: 'trunkABC123',
    type: 'trunk',
    slots: 40,
    label: 'Trunk of a vehicle with a very long registered name ABC 123',
    maxWeight: 40000,
    items: [
      { slot: 1, name: 'WEAPON_CARBINERIFLE', weight: 3100, count: 1, metadata: { durability: 64 } },
      { slot: 2, name: 'garbage', weight: 36000, count: 24 },
      { slot: 7, name: 'radio', weight: 1000, count: 1 },
    ],
  },
  shop: {
    id: 'shop',
    type: 'shop',
    slots: 7,
    label: '24/7 Supermarket',
    groups: { police: 0 },
    items: [
      { slot: 1, name: 'water', weight: 500, price: 10 },
      { slot: 2, name: 'burger', weight: 220, price: 15, count: 40 },
      { slot: 3, name: 'phone', weight: 190, price: 1250 },
      { slot: 4, name: 'lockpick', weight: 160, price: 400, currency: 'black_money' },
      { slot: 5, name: 'bandage', weight: 115, price: 3, currency: 'scrapmetal' },
      { slot: 6, name: 'radio', weight: 1000, price: 250, count: 0 },
      { slot: 7, name: 'WEAPON_CARBINERIFLE', weight: 3100, price: 5000, grade: 3 },
    ],
  },
  crafting: {
    id: 'crafting',
    type: 'crafting',
    slots: 2,
    label: 'Workbench',
    items: [
      { slot: 1, name: 'lockpick', weight: 160, duration: 5000, ingredients: { scrapmetal: 5, WEAPON_KNIFE: 0.05 } },
      { slot: 2, name: 'radio', weight: 1000, ingredients: { phone: 4, garbage: 2 } },
    ],
  },
};

document.documentElement.style.setProperty('background', 'linear-gradient(160deg, #46566b, #1d2530)', 'important');

debugData<any>(
  [
    {
      action: 'init',
      data: {
        locale: en,
        items,
        // Cloned, because the store freezes what it is given.
        leftInventory: structuredClone(leftInventory),
        imagepath: 'images',
        theme: {
          mode: params.get('mode') ?? 'dark',
          accent: params.get('accent') ?? undefined,
          blur: Number(params.get('blur') ?? 0),
          hasSelector: true,
        },
      },
    },
    { action: 'displayMetadata', data: [{ metadata: 'registered', value: 'Registered to' }] },
    ...(view === 'hud'
      ? [
          { action: 'toggleHotbar', data: undefined },
          { action: 'itemNotify', data: [leftInventory.items[5], 'ui_added', 3] },
          { action: 'itemNotify', data: [leftInventory.items[8], 'ui_removed', 1] },
        ]
      : [{ action: 'setupInventory', data: { leftInventory, rightInventory: right[view] ?? right.drop } }]),
    ...(view === 'give'
      ? [
          {
            action: 'openGiveList',
            data: {
              slot: 7,
              count: 2,
              players: ['Alice Jones', 'Kovács Péter', 'Someone with a remarkably long name', 'Dave'].map(
                (label, index) => ({ id: index + 4, label })
              ),
            },
          },
        ]
      : []),
  ],
  300
);
