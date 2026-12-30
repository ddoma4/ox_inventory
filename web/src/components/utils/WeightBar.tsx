import { Meter } from '@heroui/react';
import React from 'react';

/** How full an inventory is. The accent turns into a warning as it gets close to the limit. */
const WeightBar: React.FC<{ weight: number; maxWeight: number; label: string }> = ({ weight, maxWeight, label }) => {
  const percent = Math.min((weight / maxWeight) * 100, 100);

  return (
    <Meter
      aria-label={label}
      value={percent}
      size="sm"
      color={percent >= 95 ? 'danger' : percent >= 75 ? 'warning' : 'accent'}
    >
      <Meter.Track>
        <Meter.Fill />
      </Meter.Track>
    </Meter>
  );
};

export default WeightBar;
