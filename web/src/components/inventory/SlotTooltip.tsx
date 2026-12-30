import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faClock,
  faFingerprint,
  faGaugeHigh,
  faGun,
  faPalette,
  faScrewdriverWrench,
  faTag,
} from '@fortawesome/free-solid-svg-icons';
import { Chip, Separator } from '@heroui/react';
import React, { useMemo } from 'react';
import { Inventory, SlotWithItem } from '../../typings';
import { Items } from '../../store/items';
import { Locale } from '../../store/locale';
import { useAppSelector } from '../../store';
import { getItemLabel, getItemUrl } from '../../helpers';
import Icon from '../utils/Icon';
import Markdown from '../utils/Markdown';

const Row: React.FC<{ label: string; icon: IconDefinition; children: React.ReactNode }> = ({
  label,
  icon,
  children,
}) => (
  <div className="flex justify-between gap-4">
    <dt className="shrink-0 text-muted">
      <Icon icon={icon} className="me-1.5" />
      {label}
    </dt>
    <dd className="min-w-0 text-end font-medium break-words">{children}</dd>
  </div>
);

const ingredientText = (name: string, count: number) => {
  const label = Items[name]?.label || name;
  if (count >= 1) return `${count}x ${label}`;
  return count === 0 ? label : `${Math.round(count * 100)}% ${label}`;
};

const SlotTooltip: React.ForwardRefRenderFunction<
  HTMLDivElement,
  { item: SlotWithItem; inventoryType: Inventory['type']; style: React.CSSProperties }
> = ({ item, inventoryType, style }, ref) => {
  const additionalMetadata = useAppSelector((state) => state.inventory.additionalMetadata);
  const itemData = Items[item.name];
  const metadata = item.metadata;
  const isCrafting = inventoryType === 'crafting';
  const ingredients = useMemo(
    () => (item.ingredients ? Object.entries(item.ingredients).sort((a, b) => a[1] - b[1]) : []),
    [item]
  );
  const description = metadata?.description || itemData?.description;
  const ammoName = itemData?.ammoName && Items[itemData.ammoName]?.label;

  const rows: [label: string, value: React.ReactNode, icon: IconDefinition][] = [];

  if (itemData && !isCrafting) {
    if (item.durability !== undefined)
      rows.push([Locale.ui_durability, `${Math.trunc(item.durability)}%`, faGaugeHigh]);
    if (metadata?.ammo !== undefined) rows.push([Locale.ui_ammo, metadata.ammo, faGun]);
    if (ammoName) rows.push([Locale.ammo_type, ammoName, faGun]);
    if (metadata?.serial) rows.push([Locale.ui_serial, metadata.serial, faFingerprint]);
    if (metadata?.components?.[0])
      rows.push([
        Locale.ui_components,
        metadata.components.map((component: string) => Items[component]?.label || component).join(', '),
        faScrewdriverWrench,
      ]);
    if (metadata?.weapontint) rows.push([Locale.ui_tint, metadata.weapontint, faPalette]);
    for (const data of additionalMetadata)
      if (metadata?.[data.metadata]) rows.push([data.value, metadata[data.metadata], faTag]);
  }

  return (
    <div
      ref={ref}
      style={style}
      className="ox-panel pointer-events-none z-50 flex w-64 flex-col gap-2.5 rounded-2xl p-3.5 text-xs"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-sm font-semibold break-words">{getItemLabel(item)}</p>
        {isCrafting ? (
          <Chip size="sm" variant="soft" className="shrink-0 tabular-nums">
            <Icon icon={faClock} />
            {(item.duration ?? 3000) / 1000}s
          </Chip>
        ) : (
          metadata?.type && (
            <Chip size="sm" variant="soft" className="shrink-0">
              {metadata.type}
            </Chip>
          )
        )}
      </div>
      {itemData && description && <Markdown content={description} className="leading-relaxed text-muted" />}
      {rows.length > 0 && (
        <>
          <Separator />
          <dl className="flex flex-col gap-1.5">
            {rows.map(([label, value, icon], index) => (
              <Row key={index} label={label} icon={icon}>
                {value}
              </Row>
            ))}
          </dl>
        </>
      )}
      {isCrafting && ingredients.length > 0 && (
        <>
          <Separator />
          <ul className="flex flex-col gap-1.5">
            {ingredients.map(([name, count]) => (
              <li key={name} className="flex items-center gap-2">
                <img
                  src={getItemUrl(name)}
                  alt=""
                  className="size-7 rounded-lg bg-surface-secondary object-contain p-0.5"
                />
                {ingredientText(name, count)}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default React.forwardRef(SlotTooltip);
