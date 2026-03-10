import React, { useEffect, useMemo, useState } from 'react';
import { useGame } from './hooks/useGame';
import { useAuth } from './hooks/useAuth';
import ResourceBar from './components/ResourceBar';
import CoreButton from './components/CoreButton';
import TabPanel from './components/TabPanel';
import BuildingList from './components/BuildingList';
import UpgradeList from './components/UpgradeList';
import StatsPanel from './components/StatsPanel';
import SettingsModal from './components/SettingsModal';
import OfflineRewardModal from './components/OfflineRewardModal';
import ToastLayer from './components/ToastLayer';
import AuthPanel from './components/AuthPanel';

const App: React.FC = () => {
  const auth = useAuth();
  const game = useGame({ user: auth.user, authLoading: auth.loading });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [offlineDismissed, setOfflineDismissed] = useState(false);

  useEffect(() => {
    setOfflineDismissed(false);
  }, [game.offlineReward?.reward, game.offlineReward?.seconds]);

  const showOffline = game.offlineReward && !offlineDismissed;
  const saveModeLabel = useMemo(() => {
    if (!auth.user) {
      return '브라우저 로컬 저장';
    }
    if (game.cloudStatus === 'syncing') {
      return 'PostgreSQL 동기화 중';
    }
    if (game.cloudStatus === 'error') {
      return '클라우드 저장 오류';
    }
    return 'PostgreSQL 클라우드 저장';
  }, [auth.user, game.cloudStatus]);

  return (
    <div className="app">
      <ResourceBar
        hash={game.state.hash}
        hashPerSec={game.passivePerSec}
        clickValue={game.clickValue}
        genesisShards={game.state.genesisShards}
        onOpenSettings={() => setSettingsOpen(true)}
        authControls={(
          <AuthPanel
            loading={auth.loading}
            user={auth.user}
            providers={auth.providers}
            authError={auth.authError}
            cloudStatus={game.cloudStatus}
            cloudError={game.cloudError}
            onLogin={auth.startLogin}
            onLogout={auth.logout}
          />
        )}
      />

      <main className="main-layout">
        <div className="main-layout__left">
          <CoreButton
            state={game.state}
            onClickCore={game.doClick}
            reduceMotion={game.state.settings.reduceMotion}
          />
        </div>
        <div className="main-layout__right">
          <TabPanel>
            {(tab) => {
              if (tab === 'buildings') {
                return <BuildingList state={game.state} onBuy={game.buyBuilding} />;
              }
              if (tab === 'upgrades') {
                return (
                  <UpgradeList
                    state={game.state}
                    onBuyUpgrade={game.buyUpgrade as any}
                    onBuyBuildingUpgrade={game.buyBuildingUpgrade}
                    canPrestige={game.canDoPrestige}
                    prestigeShardGain={game.prestigeShardGain}
                    onPrestige={game.doPrestige}
                  />
                );
              }
              return (
                <StatsPanel
                  totalClicks={game.state.totalClicks}
                  lifetimeHash={game.state.lifetimeHash}
                  totalBuildingsPurchased={game.state.totalBuildingsPurchased}
                  clickValue={game.clickValue}
                  bestHashPerSec={game.state.bestHashPerSec}
                  totalPrestiges={game.state.totalPrestiges}
                  sessionStartedAt={game.state.sessionStartedAt}
                  now={game.state.lastActiveAt}
                />
              );
            }}
          </TabPanel>
        </div>
      </main>

      <ToastLayer
        subscribe={game.subscribeToasts}
        getToasts={game.getToasts}
        reduceMotion={game.state.settings.reduceMotion}
      />

      {settingsOpen && (
        <SettingsModal
          settings={game.state.settings}
          accountLabel={auth.user ? `${auth.user.displayName} (${auth.user.provider})` : '비로그인'}
          saveModeLabel={saveModeLabel}
          onToggle={game.toggleSetting}
          onReset={game.resetSave}
          onForceSave={game.forceSave}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {showOffline && game.offlineReward && (
        <OfflineRewardModal
          reward={game.offlineReward.reward}
          seconds={game.offlineReward.seconds}
          onClaim={() => {
            game.applyOfflineReward(game.offlineReward!.reward);
            setOfflineDismissed(true);
          }}
          onDismiss={() => {
            game.dismissOfflineReward();
            setOfflineDismissed(true);
          }}
        />
      )}
    </div>
  );
};

export default App;
