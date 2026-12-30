import { faHandHoldingHand, faHandPointer, faKeyboard, faPalette, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Button, Input, Surface } from '@heroui/react';
import React, { useState, useRef, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../store';
import { selectItemAmount, setItemAmount } from '../../store/inventory';
import { onUse } from '../../dnd/onUse';
import { onGive } from '../../dnd/onGive';
import { fetchNui } from '../../utils/fetchNui';
import { Locale } from '../../store/locale';
import { hasThemeSelector } from '../../utils/theme';
import Icon from '../utils/Icon';
import DropZone from './DropZone';
import UsefulControls from './UsefulControls';

const formatAmount = (n: number) => (n > 0 ? n.toLocaleString('en-US') : '0');
const digitsOnly = (s: string) => s.replace(/\D/g, '');
const countDigitsBefore = (s: string, index: number) => digitsOnly(s.substring(0, index)).length;

const InventoryControl: React.FC = () => {
  const itemAmount = useAppSelector(selectItemAmount);
  const dispatch = useAppDispatch();

  const [infoVisible, setInfoVisible] = useState(false);
  const [value, setValue] = useState(formatAmount(itemAmount));
  const inputRef = useRef<HTMLInputElement>(null);
  const cursorRef = useRef<number | null>(null);

  const commitValue = (raw: string, cursorIndex: number) => {
    const digitsBefore = countDigitsBefore(raw, cursorIndex);
    const num = parseInt(digitsOnly(raw), 10) || 0;

    setValue(formatAmount(num));
    dispatch(setItemAmount(num));
    cursorRef.current = digitsBefore;
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) =>
    commitValue(event.target.value, event.target.selectionStart ?? 0);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const el = event.currentTarget;
    const pos = el.selectionStart ?? 0;

    if (pos !== el.selectionEnd) return;

    if (event.key === 'Backspace' && el.value[pos - 1] === ',') {
      event.preventDefault();
      commitValue(el.value.slice(0, pos - 2) + el.value.slice(pos), pos - 2);
    } else if (event.key === 'Delete' && el.value[pos] === ',') {
      event.preventDefault();
      commitValue(el.value.slice(0, pos) + el.value.slice(pos + 2), pos);
    }
  };

  useEffect(() => {
    if (!inputRef.current || cursorRef.current === null) return;
    let newPos = 0;
    let count = 0;

    for (let i = 0; i < value.length && count < cursorRef.current; i++) {
      if (/\d/.test(value[i])) count++;
      newPos++;
    }

    inputRef.current.setSelectionRange(newPos, newPos);
    cursorRef.current = null;
  }, [value]);

  return (
    <Surface className="ox-panel flex w-36 flex-col gap-3 rounded-3xl p-4">
      <Input
        aria-label="Amount"
        inputMode="numeric"
        variant="secondary"
        fullWidth
        className="text-center font-medium tabular-nums"
        ref={inputRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
      />
      <DropZone label={Locale.ui_use || 'Use'} icon={faHandPointer} onDrop={onUse} />
      <DropZone label={Locale.ui_give || 'Give'} icon={faHandHoldingHand} onDrop={onGive} />
      <div className="flex gap-2">
        <Button
          isIconOnly
          variant="tertiary"
          className="flex-1"
          aria-label={Locale.ui_usefulcontrols || 'Useful controls'}
          onPress={() => setInfoVisible(true)}
        >
          <Icon icon={faKeyboard} />
        </Button>
        {hasThemeSelector() && (
          <Button
            isIconOnly
            variant="tertiary"
            className="flex-1"
            aria-label={Locale.ui_theme || 'Appearance'}
            onPress={() => fetchNui('openTheme')}
          >
            <Icon icon={faPalette} />
          </Button>
        )}
      </div>
      <Button variant="tertiary" fullWidth className="px-2" onPress={() => fetchNui('exit')}>
        <Icon icon={faXmark} />
        <span className="truncate">{Locale.ui_close || 'Close'}</span>
      </Button>
      <UsefulControls infoVisible={infoVisible} setInfoVisible={setInfoVisible} />
    </Surface>
  );
};

export default InventoryControl;
