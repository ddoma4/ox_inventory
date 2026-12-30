import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { cn } from '@heroui/react';
import React from 'react';
import { useDrop } from 'react-dnd';
import { DragSource, InventoryType } from '../../typings';
import Icon from '../utils/Icon';

interface Props {
  label: string;
  icon: IconDefinition;
  onDrop: (item: DragSource['item']) => void;
}

/** A place to drop one of the player's own items on. It lights up while such an item is being dragged. */
const DropZone: React.FC<Props> = ({ label, icon, onDrop }) => {
  const [{ canDrop, isOver }, drop] = useDrop<DragSource, void, { canDrop: boolean; isOver: boolean }>(
    () => ({
      accept: 'SLOT',
      canDrop: (source) => source.inventory === InventoryType.PLAYER,
      drop: (source) => onDrop(source.item),
      collect: (monitor) => ({ canDrop: monitor.canDrop(), isOver: monitor.isOver() }),
    }),
    [onDrop]
  );

  return (
    <div
      ref={(element) => {
        drop(element);
      }}
      className={cn(
        'flex h-(--slot) flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border px-2 text-sm font-medium text-muted transition-colors',
        canDrop && 'border-accent text-foreground',
        canDrop && isOver && 'bg-accent-soft text-accent-soft-foreground'
      )}
    >
      <Icon icon={icon} className="text-lg" />
      <span className="max-w-full truncate">{label}</span>
    </div>
  );
};

export default DropZone;
