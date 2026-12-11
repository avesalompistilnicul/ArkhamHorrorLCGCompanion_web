import { createContext, useContext } from 'react';

export type Screen =
  | { name: 'menu' }
  | { name: 'quick' }
  | { name: 'newCampaign' }
  | { name: 'standalone' }
  | { name: 'hub'; id: string };

export interface Nav {
  screen: Screen;
  go: (s: Screen) => void;
  openCampaignLog: (campaignId: string) => void;
  openResolution: (campaignId: string) => void;
  /** The chaos bag of the standalone game being played. */
  openStandaloneBag: () => void;
}

export const NavContext = createContext<Nav>({
  screen: { name: 'menu' }, go: () => {}, openCampaignLog: () => {}, openResolution: () => {}, openStandaloneBag: () => {},
});
export const useNav = () => useContext(NavContext);
