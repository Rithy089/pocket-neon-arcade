import type { ReactNode, CSSProperties } from 'react';
import { ArrowUpRight, Award, Coins, Gamepad2, Palette, Settings2, ShoppingBag, Trophy, Volume2, VolumeX } from 'lucide-react';
import { PALETTES, PaletteId } from '../utils/themes';
import type { GameSettings } from '../types/game';

interface Props {
  children: ReactNode;
  score: number;
  highScore: number;
  shards: number;
  palette: PaletteId;
  muted: boolean;
  bloomMode: GameSettings['bloomMode'];
  onMute: () => void;
  onOpenPalettes: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
}

export function ArcadeCabinet(props: Props) {
  const theme = PALETTES[props.palette];
  return <main className={`arcade-shell ${props.bloomMode !== 'high' ? 'performance-mode' : ''} ${props.bloomMode === 'off' ? 'bloom-off' : ''}`} style={{
    '--accent': theme.primary, '--accent-alt': theme.secondary, '--scene-bg': theme.background, '--game-filter': theme.filter,
  } as CSSProperties}>
    <header className="site-header">
      <a className="arcade-logo" href="#arcade" aria-label="Pocket Neon Arcade"><Gamepad2 /><span>POCKET<span>NEON ARCADE</span></span></a>
      <span className="header-status"><span className="status-dot" /> LOCAL ARCADE / ALWAYS OPEN</span>
      <div className="header-actions"><button onClick={props.onMute} aria-label={props.muted ? 'Unmute all audio' : 'Mute all audio'} aria-pressed={props.muted}>{props.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button><button onClick={props.onOpenSettings} aria-label="Open settings"><Settings2 size={18} /></button></div>
    </header>
    <div className="arcade-layout" id="arcade">
      <aside className="arcade-intro">
        <div className="eyebrow"><span className="status-dot" /> VOL. 01 / CAMBODIA NEON EDITION</div>
        <h1>ANGKOR LIGHTS.<br /><span>NEON ENERGY.</span></h1>
        <p>Break through glowing Angkor Wat prangs, Bayon stone towers, and Phnom Penh skylines. Awaken Sacred Temple Relics and defeat the Angkor Guardian.</p>
        <div className="game-card">
          <span className="game-card-number">01</span>
          <div>
            <small>NOW PLAYING • CAMBODIA EDITION</small>
            <h2>NEON<br />BRICK BREAKER</h2>
            <span className="game-tags">ANGKOR WAT / BAYON / PHNOM PENH</span>
          </div>
          <svg className="angkor-emblem" viewBox="0 0 64 40" width="46" height="28" aria-hidden="true">
            <path d="M4 36 H60 M8 36 V26 H56 V36 M12 26 L15 16 L18 26 M21 26 L25 11 L29 26 M28 26 L32 4 L36 26 M35 26 L39 11 L43 26 M46 26 L49 16 L52 26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <nav className="arcade-nav" aria-label="Arcade menu">
          <button onClick={props.onOpenShop}><ShoppingBag /><span>Cyber shop<small>UPGRADES &amp; ANGKOR GARUDA CHASSIS</small></span><ArrowUpRight /></button>
          <button onClick={props.onOpenLeaderboard}><Trophy /><span>Hall of fame<small>NEON BRICK BREAKER / LOCAL TOP 5</small></span><ArrowUpRight /></button>
          <button onClick={props.onOpenAchievements}><Award /><span>Achievements<small>TEMPLE RELICS &amp; SKYLINE GOALS</small></span><ArrowUpRight /></button>
          <button onClick={props.onOpenPalettes}><Palette /><span>Neon palettes<small>{theme.name.toUpperCase()}</small></span><ArrowUpRight /></button>
        </nav>
        <div className="session-tip"><span>KHMER TIP / 01</span><p>Break golden Sacred Temple Relics (✦) to trigger Angkor Blessing for +18% Overdrive charge and bonus coins.</p></div>
      </aside>
      <section className="cabinet" aria-label="Neon Brick Breaker arcade cabinet">
        <div className="cabinet-title"><span><span className="status-dot" /> PLAYER ONE</span><span>FREE PLAY <Gamepad2 size={14} /></span></div>
        <div className="cabinet-scoreboard" aria-label="Scoreboard">
          <div><small>1UP SCORE</small><strong>{props.score.toString().padStart(6, '0')}</strong></div>
          <div><small><Trophy size={11} /> PERSONAL BEST</small><strong>{props.highScore.toString().padStart(6, '0')}</strong></div>
          <button onClick={props.onOpenShop} aria-label={`${props.shards} Neon Coins. Open cyber shop`}><small><Coins size={11} /> NEON COINS</small><strong>{props.shards.toLocaleString()}</strong></button>
        </div>
        {props.children}
      </section>
    </div>
    <footer className="site-footer"><span>BUILT FOR THE ONE-MORE-TRY.</span><span>NO DOWNLOADS. JUST PLAY.</span></footer>
  </main>;
}
