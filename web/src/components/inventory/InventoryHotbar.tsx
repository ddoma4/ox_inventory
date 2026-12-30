import { cn } from '@heroui/react';
import React, { useEffect, useRef, useState } from 'react';
import { isSlotWithItem } from '../../helpers';
import useNuiEvent from '../../hooks/useNuiEvent';
import { useAppSelector } from '../../store';
import { selectLeftInventory } from '../../store/inventory';
import SlideUp from '../utils/transitions/SlideUp';
import ItemFace, { getItemImage, Hotkey } from './ItemFace';

const InventoryHotbar: React.FC = () => {
  const [hotbarVisible, setHotbarVisible] = useState(false);
  const items = useAppSelector(selectLeftInventory).items.slice(0, 5);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  useNuiEvent('toggleHotbar', () => {
    clearTimeout(timer.current);
    setHotbarVisible(!hotbarVisible);
    if (!hotbarVisible) timer.current = setTimeout(() => setHotbarVisible(false), 3000);
  });

  return (
    <SlideUp in={hotbarVisible}>
      <div className="fixed inset-x-0 bottom-[2vh] flex justify-center gap-(--slot-gap)">
        {items.map((item) => {
          const filled = isSlotWithItem(item);

          return (
            <div
              key={`hotbar-${item.slot}`}
              className={cn('ox-panel item-image size-(--slot) rounded-2xl', !filled && 'opacity-70')}
              style={{ backgroundImage: filled ? getItemImage(item) : 'none' }}
            >
              {filled ? (
                <ItemFace item={item} hotkey />
              ) : (
                <div className="flex p-1.5">
                  <Hotkey slot={item.slot} empty />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </SlideUp>
  );
};

export default InventoryHotbar;
