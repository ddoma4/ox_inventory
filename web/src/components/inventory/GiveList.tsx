import { faHandHoldingHand, faUser } from '@fortawesome/free-solid-svg-icons';
import { Button, CloseButton, Surface } from '@heroui/react';
import React, { useState } from 'react';
import { getItemLabel, isSlotWithItem } from '../../helpers';
import useNuiEvent from '../../hooks/useNuiEvent';
import { useAppSelector } from '../../store';
import { selectLeftInventory } from '../../store/inventory';
import { Locale } from '../../store/locale';
import { fetchNui } from '../../utils/fetchNui';
import Icon from '../utils/Icon';

interface GiveRequest {
  slot: number;
  count: number;
  players: { id: number; label: string }[];
}

/** Nearby players to choose from, when an item can go to more than one of them. */
const GiveList: React.FC = () => {
  const items = useAppSelector(selectLeftInventory).items;
  const [request, setRequest] = useState<(GiveRequest & { itemName?: string }) | null>(null);

  useNuiEvent<GiveRequest>('openGiveList', (data) => setRequest({ ...data, itemName: items[data.slot - 1]?.name }));

  const item = request && items[request.slot - 1];

  // Gone as well once the slot holds something else, so that nobody gives away the wrong item.
  if (!request || !item || !isSlotWithItem(item) || item.name !== request.itemName) return null;

  const give = (target: number) => {
    fetchNui('giveItemToPlayer', { target, slot: request.slot, count: request.count });
    setRequest(null);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[2.5vh] z-40 flex justify-center px-4">
      <Surface
        role="group"
        aria-label={Locale.ui_give_to || 'Give to'}
        className="ox-panel pointer-events-auto flex max-w-[60rem] flex-col gap-3 rounded-3xl p-4"
      >
        <header className="flex items-center gap-2 text-sm">
          <Icon icon={faHandHoldingHand} className="text-muted" />
          <h2 className="font-semibold">{Locale.ui_give_to || 'Give to'}</h2>
          <span className="truncate text-muted">
            {request.count > 0 && `${Math.min(request.count, item.count).toLocaleString('en-us')}× `}
            {getItemLabel(item)}
          </span>
          <CloseButton aria-label={Locale.ui_close || 'Close'} className="ms-auto" onPress={() => setRequest(null)} />
        </header>
        <div className="flex max-h-24 flex-wrap justify-center gap-2 overflow-y-auto">
          {request.players.map(({ id, label }) => (
            <Button key={id} variant="tertiary" onPress={() => give(id)}>
              <Icon icon={faUser} />
              <span className="max-w-48 truncate">{label}</span>
              <span className="text-muted tabular-nums">{id}</span>
            </Button>
          ))}
        </div>
      </Surface>
    </div>
  );
};

export default GiveList;
