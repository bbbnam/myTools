import React from 'react';
import { BP_SCAN_ROWS } from '../../utils/bpScan';

export default function BpScanGuide({ guideRef, readings, ...props }) {
  return (
    <div className="bp-scanner__guide" ref={guideRef} aria-hidden="true" {...props}>
      {BP_SCAN_ROWS.map(row => (
        <div key={row.key} style={{ top: `${row.top * 100}%`, height: `${row.height * 100}%` }}>
          <span className={readings?.[row.key] ? 'bp-scanner__read' : ''}>
            {row.label}{readings?.[row.key] ? ` ${readings[row.key]}` : ''}
          </span>
        </div>
      ))}
    </div>
  );
}
