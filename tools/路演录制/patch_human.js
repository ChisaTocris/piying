(cool) => {
  Game.frozen = true; Autotest.draw = () => {};
  Sfx.volume = 1; Sound.volume = 1; Sfx.unlock(); Sound.unlock(); window.__soundLog = [];
  // 像真人：按一次键以后，至少 cool 秒才按下一次（读完字、想一想再选）。走路（按住）不受影响。
  let lastTap = -1e9;
  const tap = Autotest.tap.bind(Autotest);
  Autotest.tap = function (code) {
    const now = Input.tick / CONFIG.fps;
    if (now - lastTap < cool) return;
    lastTap = now; tap(code);
  };
}
