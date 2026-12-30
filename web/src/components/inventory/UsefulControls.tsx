import { CloseButton, Kbd, Modal } from '@heroui/react';
import React from 'react';
import { Locale } from '../../store/locale';

interface Props {
  infoVisible: boolean;
  setInfoVisible: React.Dispatch<React.SetStateAction<boolean>>;
}

const CONTROLS: { keys: string[]; locale: string }[] = [
  { keys: ['RMB'], locale: 'ui_rmb' },
  { keys: ['ALT', 'LMB'], locale: 'ui_alt_lmb' },
  { keys: ['CTRL', 'LMB'], locale: 'ui_ctrl_lmb' },
  { keys: ['SHIFT', 'Drag'], locale: 'ui_shift_drag' },
  { keys: ['CTRL', 'SHIFT', 'LMB'], locale: 'ui_ctrl_shift_lmb' },
];

const UsefulControls: React.FC<Props> = ({ infoVisible, setInfoVisible }) => (
  <Modal.Backdrop isOpen={infoVisible} onOpenChange={setInfoVisible}>
    <Modal.Container placement="center" size="md">
      <Modal.Dialog>
        <Modal.Header className="flex-row items-center justify-between">
          <Modal.Heading>{Locale.ui_usefulcontrols || 'Useful controls'}</Modal.Heading>
          <CloseButton aria-label={Locale.ui_close || 'Close'} onPress={() => setInfoVisible(false)} />
        </Modal.Header>
        <Modal.Body>
          <ul className="flex flex-col gap-4">
            {CONTROLS.map(({ keys, locale }) => (
              <li key={locale} className="flex items-center justify-between gap-6 text-sm">
                <span className="text-foreground">{Locale[locale]}</span>
                <span className="flex shrink-0 gap-1">
                  {keys.map((key) => (
                    <Kbd key={key}>{key}</Kbd>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </Modal.Body>
      </Modal.Dialog>
    </Modal.Container>
  </Modal.Backdrop>
);

export default UsefulControls;
