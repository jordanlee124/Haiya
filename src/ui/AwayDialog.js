import { fmt, fmtTime } from './format.js';

const $ = id => document.getElementById(id);

// Welcomes the player back after a longer absence and says what the pagoda gathered.
export class AwayDialog {
  constructor(game) {
    // "close" also fires for Escape, so a run never stays held behind a closed dialog.
    $('away').addEventListener('close', () => { if (!this.dismissed) game.setPaused(false); this.dismissed = false; });
  }

  // Takes the message away without starting the run.
  dismiss() {
    if (!$('away').open) return;
    this.dismissed = true;
    $('away').close();
  }

  show({ seconds, jade, full }, shrine, inRun) {
    $('awayTime').textContent = `You were away for ${fmtTime(seconds * 1000)}. The pagoda kept its vigil and gathered`;
    $('awayJade').textContent = `${fmt(jade)} jade`;
    $('awayFull').textContent = !full ? ''
      : `It can gather for ${fmtTime(shrine.vigilSeconds * 1000)} at most.${shrine.vigilGrows ? ' Each new best wave makes that longer.' : ''}`;
    $('awayGo').textContent = inRun ? 'Resume the run' : 'Carry on';
    if (!$('away').open) $('away').showModal();
  }
}
