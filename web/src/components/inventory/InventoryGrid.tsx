import { cn, ScrollShadow, Surface } from '@heroui/react';
import { faWeightHanging } from '@fortawesome/free-solid-svg-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { Inventory } from '../../typings';
import Icon from '../utils/Icon';
import WeightBar from '../utils/WeightBar';
import { inventoryIcon } from './inventoryIcon';
import InventorySlot from './InventorySlot';
import { getTotalWeight } from '../../helpers';
import { useAppSelector } from '../../store';
import { useIntersection } from '../../hooks/useIntersection';

const PAGE_SIZE = 30;

const formatKg = (grams: number) => (grams / 1000).toLocaleString('en-us', { maximumFractionDigits: 2 });

const InventoryGrid: React.FC<{ inventory: Inventory }> = ({ inventory }) => {
  const weight = useMemo(
    () => (inventory.maxWeight !== undefined ? Math.floor(getTotalWeight(inventory.items) * 1000) / 1000 : 0),
    [inventory.maxWeight, inventory.items]
  );
  const [page, setPage] = useState(0);
  const { ref, entry } = useIntersection({ threshold: 0.5 });
  const isBusy = useAppSelector((state) => state.inventory.isBusy);

  useEffect(() => {
    if (entry && entry.isIntersecting) {
      setPage((prev) => ++prev);
    }
  }, [entry]);

  return (
    <Surface className={cn('ox-panel flex flex-col gap-3 rounded-3xl p-4', isBusy && 'pointer-events-none')}>
      <header className="flex h-9 flex-col justify-between">
        <div className="flex items-baseline justify-between gap-4 px-0.5">
          {/* Zero basis: a long name is cut off instead of widening the panel. */}
          <h2 className="w-0 flex-1 truncate text-base font-semibold">
            <Icon icon={inventoryIcon(inventory.type)} className="me-2 text-sm text-muted" />
            {inventory.label}
          </h2>
          {!!inventory.maxWeight && (
            <p className="text-sm text-muted tabular-nums">
              <Icon icon={faWeightHanging} className="me-1 text-xs" />
              <span className="font-medium text-foreground">{formatKg(weight)}</span> / {formatKg(inventory.maxWeight)}{' '}
              kg
            </p>
          )}
        </div>
        {!!inventory.maxWeight && (
          <WeightBar weight={weight} maxWeight={inventory.maxWeight} label={inventory.label || inventory.type} />
        )}
      </header>
      <ScrollShadow
        hideScrollBar
        size={24}
        className="grid h-[calc(5*var(--slot)+4*var(--slot-gap))] auto-rows-(--slot) grid-cols-[repeat(5,var(--slot))] gap-(--slot-gap) overflow-y-auto"
      >
        {inventory.items.slice(0, (page + 1) * PAGE_SIZE).map((item, index) => (
          <InventorySlot
            key={`${inventory.type}-${inventory.id}-${item.slot}`}
            item={item}
            ref={index === (page + 1) * PAGE_SIZE - 1 ? ref : null}
            inventoryType={inventory.type}
            inventoryGroups={inventory.groups}
            inventoryId={inventory.id}
          />
        ))}
      </ScrollShadow>
    </Surface>
  );
};

export default InventoryGrid;
