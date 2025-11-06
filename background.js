const getHostMap = async () => {
  const { doomedDarkHostMap = {} } = await browser.storage.local.get("doomedDarkHostMap");
  return doomedDarkHostMap;
};

const setHostMap = async (doomedDarkHostMap) => {
  return browser.storage.local.set({ doomedDarkHostMap });
};

const getHostname = (url) => {
  try { return new URL(url).hostname; } catch { return null; }
};

const extinguish = (isDark) => {
    const id = "none-more-black";
    const el = document.getElementById(id) || Object.assign(document.createElement("style"), { id });
    el.textContent = `
      :root { filter: invert(1) hue-rotate(180deg); }
      img, video { filter: invert(1) hue-rotate(180deg); }
    `;

    if (el.isConnected && !isDark) el.remove(); 
    else if (!el.isConnected && isDark) document.documentElement.appendChild(el);
    return !!el.isConnected;
};
  

browser.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== "lights_out") return;
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  const hostname = getHostname(tab.url);
  if (!hostname) return;

  const hostMap = await getHostMap();
  const setDark = !hostMap[hostname];
  const [{ result }] = await browser.scripting.executeScript({
    target: { tabId: tab.id },
    world: "MAIN",
    func: extinguish,
    args: [setDark],
  });

  if (result) {
    hostMap[hostname] = true;
  } else {
    delete hostMap[hostname];
  }
  return setHostMap(hostMap);
});

browser.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== "complete") return;

  const hostname = getHostname(tab.url);
  if (!hostname) return;

  const hostMap = await getHostMap();
  const isDark = !!hostMap[hostname];

  if (isDark) {
    await browser.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN",
      func: extinguish,
      args: [true],
    });
  }
});

