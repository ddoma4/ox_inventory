import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faArrowDown,
  faCopy,
  faEllipsis,
  faGun,
  faHandHoldingHand,
  faHandPointer,
  faScrewdriverWrench,
} from '@fortawesome/free-solid-svg-icons';
import { Dropdown, Label } from '@heroui/react';
import React, { useState } from 'react';
import { onUse } from '../../dnd/onUse';
import { onGive } from '../../dnd/onGive';
import { onDrop } from '../../dnd/onDrop';
import { Items } from '../../store/items';
import { fetchNui } from '../../utils/fetchNui';
import { Locale } from '../../store/locale';
import { setClipboard } from '../../utils/setClipboard';
import { useAppDispatch, useAppSelector } from '../../store';
import { closeContextMenu } from '../../store/contextMenu';
import Icon from '../utils/Icon';

interface Entry {
  id: string;
  label: string;
  icon?: IconDefinition;
  onAction?: () => void;
  children?: Entry[];
}

/** Buttons defined on the item. Those that share a `group` go into one submenu. */
const customEntries = (buttons: { label: string; group?: string }[], slot: number): Entry[] => {
  const entries: Entry[] = [];

  buttons.forEach((button, index) => {
    const entry: Entry = {
      id: `custom-${index}`,
      label: button.label,
      icon: faEllipsis,
      onAction: () => fetchNui('useButton', { id: index + 1, slot }),
    };

    if (!button.group) return entries.push(entry);

    const group = entries.find((other) => other.children && other.label === button.group);
    if (group) group.children!.push({ ...entry, icon: undefined });
    else
      entries.push({
        id: `group-${index}`,
        label: button.group,
        icon: faEllipsis,
        children: [{ ...entry, icon: undefined }],
      });
  });

  return entries;
};

const renderEntry = ({ id, label, icon, onAction, children }: Entry) => {
  const item = (
    <Dropdown.Item key={id} id={id} textValue={label} onAction={onAction}>
      {icon && <Icon icon={icon} className="text-muted" />}
      <Label>{label}</Label>
      {children && <Dropdown.SubmenuIndicator />}
    </Dropdown.Item>
  );

  if (!children) return item;

  return (
    <Dropdown.SubmenuTrigger key={id}>
      {item}
      <Dropdown.Popover>
        <Dropdown.Menu aria-label={label}>{children.map(renderEntry)}</Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown.SubmenuTrigger>
  );
};

const InventoryContext: React.FC = () => {
  const { coords, item } = useAppSelector((state) => state.contextMenu);
  const dispatch = useAppDispatch();

  // The menu stays in place while it fades out, after the store has dropped the coordinates.
  const [anchor, setAnchor] = useState({ x: 0, y: 0 });
  if (coords && coords !== anchor) setAnchor(coords);

  if (!item) return null;

  const metadata = item.metadata;
  const buttons = Items[item.name]?.buttons as unknown as { label: string; group?: string }[] | undefined;

  const entries: Entry[] = [
    { id: 'use', label: Locale.ui_use || 'Use', icon: faHandPointer, onAction: () => onUse(item) },
    { id: 'give', label: Locale.ui_give || 'Give', icon: faHandHoldingHand, onAction: () => onGive(item) },
    {
      id: 'drop',
      label: Locale.ui_drop || 'Drop',
      icon: faArrowDown,
      onAction: () => onDrop({ item, inventory: 'player' }),
    },
  ];

  if (metadata?.ammo > 0)
    entries.push({
      id: 'removeAmmo',
      label: Locale.ui_remove_ammo || 'Remove ammo',
      icon: faGun,
      onAction: () => fetchNui('removeAmmo', item.slot),
    });

  if (metadata?.serial)
    entries.push({
      id: 'copy',
      label: Locale.ui_copy || 'Copy serial number',
      icon: faCopy,
      // Copying moves the focus, which the menu holds on to until it has closed.
      onAction: () => setTimeout(() => setClipboard(metadata.serial), 200),
    });

  if (metadata?.components?.length > 0)
    entries.push({
      id: 'attachments',
      label: Locale.ui_removeattachments || 'Remove attachments',
      icon: faScrewdriverWrench,
      children: metadata!.components.map((component: string, index: number) => ({
        id: `component-${index}`,
        label: Items[component]?.label || component,
        onAction: () => fetchNui('removeComponent', { component, slot: item.slot }),
      })),
    });

  if (buttons?.length) entries.push(...customEntries(buttons, item.slot));

  return (
    <Dropdown isOpen={coords !== null} onOpenChange={(open) => !open && dispatch(closeContextMenu())}>
      {/* The menu opens at the cursor, so its trigger is an invisible point there. */}
      <Dropdown.Trigger
        aria-label={item.name}
        excludeFromTabOrder
        className="pointer-events-none fixed size-0 opacity-0"
        style={{ left: anchor.x, top: anchor.y }}
      />
      <Dropdown.Popover placement="bottom start">
        <Dropdown.Menu aria-label={item.name}>{entries.map(renderEntry)}</Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
};

export default InventoryContext;
