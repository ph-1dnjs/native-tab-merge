module.exports = function groups(render, create, fit, waitForFrame) {
  const byWindow = new Map();
  let recent;
  function paint(group) {
    const labels = group.tabs.map(win => win.getTitle() || 'Project Tabs');
    for (const win of group.tabs) render(win, labels, group.tabs.indexOf(win));
  }
  function cancelSwitch(group) {
    const pending=group.pending;
    if (!pending) return;
    group.pending=null;
    pending.cancel();
    if (!pending.win.isDestroyed()) {
      pending.win.hide();
      pending.win.setOpacity(1);
    }
  }
  function select(group,win) {
    cancelSwitch(group);
    const old=group.active;
    if (old===win) return;
    if (!waitForFrame || old.isFullScreen() || win.isVisible()) return activate(group,win);
    const bounds=old.getBounds();
    win.setBounds(bounds,false);
    const level=old.webContents.getZoomLevel();
    if (win.webContents.getZoomLevel()!==level) win.webContents.setZoomLevel(level);
    // Stage the next renderer without activating the application or exposing a blank frame.
    win.setOpacity(0);
    win.showInactive();
    const pending=group.pending={win};
    pending.cancel=waitForFrame(win,()=>{
      if (group.pending!==pending) return;
      group.pending=null;
      if (win.isDestroyed()) return;
      group.active=win;
      group.bounds=bounds;
      win.setOpacity(1);
      win.focus();
      if (!old.isDestroyed()) old.hide();
    });
  }
  function activate(group, win, bounds) {
    cancelSwitch(group);
    const old = group.active;
    recent = group;
    group.active = win;
    if (bounds) win.setBounds(bounds);
    else if (old && old !== win) win.setBounds(old.getBounds());
    if (win.isMinimized()) win.restore();
    win.show();
    if (old && old !== win) old.hide();
    paint(group);
  }
  function remove(group, win) {
    cancelSwitch(group);
    const idx = group.tabs.indexOf(win);
    group.tabs.splice(idx, 1);
    byWindow.delete(win.id);
    if (!group.tabs.length) {
      if (recent === group) recent = byWindow.values().next().value;
    } else if (group.active === win) {
      group.active = null;
      activate(group, group.tabs[Math.min(idx, group.tabs.length-1)], group.bounds);
    } else paint(group);
  }
  function insert(group, win, index, bounds) {
    group.tabs.splice(index,0,win);
    byWindow.set(win.id,group);
    activate(group,win,bounds);
    group.bounds = win.getBounds();
  }
  function attach(win) {
    if (byWindow.has(win.id)) return;
    const group = recent && !recent.active.isFullScreen() && !win.isFullScreen() ? recent : {tabs:[]};
    win.on('focus', () => {
      const g = byWindow.get(win.id);
      if (g?.active === win) recent = g;
    });
    for (const event of ['move','resize','close']) win.on(event, () => {
      const g = byWindow.get(win.id);
      if (g?.active === win) g.bounds = win.getBounds();
    });
    win.on('closed', () => {
      const g = byWindow.get(win.id);
      if (g) remove(g,win);
    });
    win.on('page-title-updated', () => setImmediate(() => {
      const g = byWindow.get(win.id);
      if (g) paint(g);
    }));
    insert(group,win,group.tabs.length);
  }
  function action(id, index, target, slot, x, y) {
    const from = byWindow.get(id);
    if (!from) return;
    if (index === -1) return create();
    const win = from.tabs[index];
    if (!win || win.isDestroyed()) return;
    if (target === -2) return win.close();
    if (target === 0) return select(from,win);
    const dest = target === -1 ? {tabs:[]} : byWindow.get(target);
    if (!dest) return;
    if (dest === from) {
      from.tabs.splice(index,1);
      from.tabs.splice(slot > index ? slot-1 : slot,0,win);
      return activate(from,win);
    }
    const bounds = from.active.getBounds();
    from.bounds = bounds;
    remove(from,win);
    insert(dest,win,slot,target === -1 ? fit(bounds,x,y) : undefined);
  }
  function cycle(id, step) {
    const g=byWindow.get(id);
    if (!g || g.tabs.length < 2) return false;
    select(g,g.tabs[(g.tabs.indexOf(g.pending?.win || g.active)+step+g.tabs.length)%g.tabs.length]);
    return true;
  }
  function merge(id) {
    const target = byWindow.get(id);
    if (!target) return;
    cancelSwitch(target);
    for (const other of new Set(byWindow.values())) {
      if (other === target) continue;
      for (const win of other.tabs) {
        byWindow.set(win.id, target);
        target.tabs.push(win);
      }
      cancelSwitch(other);
      other.active.hide();
    }
    recent = target;
    paint(target);
  }
  return {attach,action,cycle,merge,refresh: id => {const group=byWindow.get(id); if(group)paint(group);}};
};
