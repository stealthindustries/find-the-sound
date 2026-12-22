// Find The Sound. Everything stays in the browser: no network calls, no logging.

const isHeard = (tab) => Boolean(tab.audible && !tab.mutedInfo?.muted);

// ---------- Runs inside the page ----------
function paintPage(on, flash) {
  const ID = 'find-the-sound-border';
  const MARK = '🔊 ';
  let host = document.getElementById(ID);

  if (!on) {
    host?.remove();
    globalThis.__findTheSoundObserver?.disconnect();
    globalThis.__findTheSoundObserver = null;
    if (document.title.startsWith(MARK)) document.title = document.title.slice(MARK.length);
    return;
  }

  if (!host) {
    host = document.createElement('div');
    host.id = ID;
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText =
      'all:initial!important;position:fixed!important;inset:0!important;' +
      'pointer-events:none!important;z-index:2147483647!important;';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      .glow {
        position: absolute; inset: 0; box-sizing: border-box;
        border: 10px solid #ff2bd6;
        animation: color 6s linear infinite, pulse 1.6s ease-in-out infinite;
      }
      .glow.flash { animation: color 6s linear infinite, flash .25s ease-in-out 6; }
      @keyframes color {
        0%, 100% { border-color: #ff2bd6; color: #ff2bd6; }
        33% { border-color: #00f0ff; color: #00f0ff; }
        66% { border-color: #b6ff00; color: #b6ff00; }
      }
      @keyframes pulse {
        0%, 100% { opacity: .65; box-shadow: inset 0 0 18px 2px currentColor; }
        50% { opacity: 1; box-shadow: inset 0 0 70px 14px currentColor; }
      }
      @keyframes flash {
        0%, 100% { opacity: .2; box-shadow: inset 0 0 20px 4px currentColor; }
        50% { opacity: 1; box-shadow: inset 0 0 160px 50px currentColor; }
      }
      @media (prefers-reduced-motion: reduce) {
        .glow, .glow.flash { animation: none; color: #ff2bd6; box-shadow: inset 0 0 50px 10px currentColor; }
      }
    </style><div class="glow"></div>`;
    const glow = root.querySelector('.glow');
    glow.addEventListener('animationend', () => glow.classList.remove('flash'));
    document.documentElement.append(host);
  }

  if (flash) {
    const glow = host.shadowRoot?.querySelector('.glow');
    if (glow) {
      glow.classList.remove('flash');
      void glow.offsetWidth; // restart the animation
      glow.classList.add('flash');
    }
  }

  // Players rewrite the title on every song, so put the mark back.
  // Capped per second so a page that insists on its own title can't loop with us.
  let edits = 0;
  let since = Date.now();
  const markTitle = () => {
    if (!host.isConnected || !document.title || document.title.startsWith(MARK)) return;
    if (Date.now() - since > 1000) { edits = 0; since = Date.now(); }
    if (++edits > 5) return;
    document.title = MARK + document.title;
  };
  markTitle();
  if (!globalThis.__findTheSoundObserver && document.head) {
    globalThis.__findTheSoundObserver = new MutationObserver(markTitle);
    globalThis.__findTheSoundObserver.observe(document.head, {
      childList: true, subtree: true, characterData: true,
    });
  }
}

// ---------- Keeping pages and the badge in step ----------
async function refreshTab(tabId, flash = false) {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab.discarded) return;
    await chrome.scripting.executeScript({
      target: { tabId }, func: paintPage, args: [isHeard(tab), flash],
    });
  } catch {
    // Tab closed, or a page Chrome doesn't let extensions touch (Settings, Web Store).
  }
}

async function refreshBadge() {
  const count = (await chrome.tabs.query({ audible: true })).filter(isHeard).length;
  await chrome.action.setBadgeBackgroundColor({ color: '#ff2bd6' });
  await chrome.action.setBadgeText({ text: count ? String(count) : '' });
}

async function refreshAll() {
  for (const tab of await chrome.tabs.query({ audible: true })) refreshTab(tab.id);
  await refreshBadge();
}

chrome.tabs.onUpdated.addListener((tabId, change, tab) => {
  const soundChanged = 'audible' in change || 'mutedInfo' in change;
  if (soundChanged || (change.status === 'complete' && tab.audible)) refreshTab(tabId);
  if (soundChanged) refreshBadge();
});
chrome.tabs.onRemoved.addListener(refreshBadge);
chrome.runtime.onInstalled.addListener(refreshAll);
chrome.runtime.onStartup.addListener(refreshAll);

// ---------- Jump ----------
async function jump() {
  const audible = await chrome.tabs.query({ audible: true });
  const heard = audible.filter(isHeard);
  const list = (heard.length ? heard : audible).sort((a, b) => a.id - b.id);
  if (!list.length) {
    await chrome.action.setBadgeText({ text: 'none' });
    setTimeout(refreshBadge, 1500);
    return;
  }

  // Only move on to the next one if the user is really looking at a playing tab now.
  // If Chrome is behind another app, the first press just brings the tab forward.
  const windows = await chrome.windows.getAll();
  const front = windows.find((w) => w.focused);
  const here = front ? list.findIndex((t) => t.active && t.windowId === front.id) : -1;
  const target = list[(here + 1) % list.length];

  await chrome.tabs.update(target.id, { active: true });
  const win = windows.find((w) => w.id === target.windowId);
  if (win?.state === 'minimized') await chrome.windows.update(win.id, { state: 'normal' });
  await chrome.windows.update(target.windowId, { focused: true });
  await refreshTab(target.id, true);
}

// ---------- Silence everything / bring it back ----------
async function silence() {
  const { silenced = [] } = await chrome.storage.session.get('silenced');
  const heard = (await chrome.tabs.query({ audible: true })).filter(isHeard);
  const setMuted = (ids, muted) =>
    Promise.allSettled(ids.map((id) => chrome.tabs.update(id, { muted })));

  if (heard.length) {
    const ids = heard.map((t) => t.id);
    await chrome.storage.session.set({ silenced: [...new Set([...silenced, ...ids])] });
    await setMuted(ids, true);
  } else {
    await chrome.storage.session.set({ silenced: [] });
    await setMuted(silenced, false);
  }
}

chrome.action.onClicked.addListener(jump);
chrome.commands.onCommand.addListener((command) => {
  if (command === 'jump') jump();
  if (command === 'silence') silence();
});
