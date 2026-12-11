import { createContext, useContext } from 'react';

export type Screen =
  | { name: 'menu' }
  | { name: 'quick' }
  | { name: 'newCampaign' }
  | { name: 'standalone' }
  | { name: 'oneShot' }
  | { name: 'hub'; id: string };

export interface Nav {
  screen: Screen;
  go: (s: Screen) => void;
  openCampaignLog: (campaignId: string) => void;
  openResolution: (campaignId: string) => void;
  /** The chaos bag of the standalone game being played. */
  openStandaloneBag: () => void;
  /** Read the resolution reached in a standalone game. */
  openStandaloneResolutions: () => void;
}

export const NavContext = createContext<Nav>({
  screen: { name: 'menu' }, go: () => {}, openCampaignLog: () => {}, openResolution: () => {}, openStandaloneBag: () => {}, openStandaloneResolutions: () => {},
});
export const useNav = () => useContext(NavContext);
