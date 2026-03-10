import React, { useState } from 'react';

type TabId = 'buildings' | 'upgrades' | 'stats';

interface Props {
  children: (activeTab: TabId) => React.ReactNode;
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'buildings', label: '건물' },
  { id: 'upgrades', label: '업그레이드' },
  { id: 'stats', label: '통계' },
];

const TabPanel: React.FC<Props> = ({ children }) => {
  const [active, setActive] = useState<TabId>('buildings');

  return (
    <div className="tab-panel">
      <div className="tab-panel__tabs" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={active === tab.id}
            className={`tab-btn ${active === tab.id ? 'tab-btn--active' : ''}`}
            onClick={() => setActive(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="tab-panel__content" role="tabpanel">
        {children(active)}
      </div>
    </div>
  );
};

export default TabPanel;
