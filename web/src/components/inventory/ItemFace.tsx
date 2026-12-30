import { cn, Kbd } from '@heroui/react';
import React from 'react';
import { Locale } from '../../store/locale';
import { SlotWithItem } from '../../typings';
import { getItemLabel, getItemUrl } from '../../helpers';

export const formatWeight = (weight: number) =>
  weight >= 1000
    ? `${(weight / 1000).toLocaleString('en-us', { maximumFractionDigits: 2 })}kg`
    : `${weight.toLocaleString('en-us')}g`;

export const getItemImage = (item: SlotWithItem) => {
  const url = getItemUrl(item);
  return url ? `url("${url}")` : 'none';
};

export const Hotkey: React.FC<{ slot: number; empty?: boolean }> = ({ slot, empty }) => (
  <Kbd className={cn('h-4.5 min-w-4.5 justify-center rounded-md px-1 text-[0.6875rem]', empty && 'opacity-50')}>
    {slot}
  </Kbd>
);

// A plain element, because an inventory can show hundreds of these at once.
const Durability: React.FC<{ percent: number }> = ({ percent }) => (
  <div className="mx-0.5 h-1 overflow-hidden rounded-full bg-default">
    <div
      className={cn(
        'h-full rounded-full transition-[width] duration-300',
        percent > 50 ? 'bg-success' : percent > 20 ? 'bg-warning' : 'bg-danger'
      )}
      style={{ width: `${Math.min(percent, 100)}%` }}
    />
  </div>
);

const Price: React.FC<{ price: number; currency?: string }> = ({ price, currency }) => {
  const isCash = !currency || currency === 'money' || currency === 'black_money';

  return (
    <div
      className={cn(
        'mx-auto flex items-center gap-1 rounded-full bg-surface px-1.5 text-[0.6875rem] font-semibold tabular-nums',
        isCash && (currency === 'black_money' ? 'text-danger' : 'text-success')
      )}
    >
      {!isCash && <img src={getItemUrl(currency)} alt="" className="size-3.5 object-contain" />}
      {isCash && (Locale.$ || '$')}
      {price.toLocaleString('en-us')}
    </div>
  );
};

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  item: SlotWithItem;
  hotkey?: boolean;
  shop?: boolean;
}

/** What a filled slot shows: hotkey, weight, count, price or durability, and the name. */
const ItemFace: React.FC<Props> = ({ item, hotkey, shop, ...props }) => (
  <div {...props} className="item-slot-wrapper flex h-full flex-col justify-between p-1.5">
    <div className="flex items-center gap-1 text-[0.6875rem] leading-none tabular-nums">
      {hotkey && <Hotkey slot={item.slot} />}
      {item.weight > 0 && <span className="text-muted">{formatWeight(item.weight)}</span>}
      {item.count > 0 && <span className="ms-auto font-semibold">{item.count.toLocaleString('en-us')}×</span>}
    </div>
    <div className="flex flex-col gap-0.5">
      {shop && item.price !== undefined && item.price > 0 && <Price price={item.price} currency={item.currency} />}
      {!shop && item.durability !== undefined && <Durability percent={item.durability} />}
      <p className="truncate text-center text-[0.6875rem] font-medium">{getItemLabel(item)}</p>
    </div>
  </div>
);

export default ItemFace;
