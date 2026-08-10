plain.install({
  id: 'pomodoro',
  label: '[timer]',
  render(el, store) {
    let state = store.get('state', {
      timeLeft: 25 * 60,
      isRunning: false,
      mode: 'work' // 'work' | 'break'
    });

    let timerInterval = null;

    const clearLocalInterval = () => {
      if (timerInterval) clearInterval(timerInterval);
    };

    const formatTime = (s) => {
      const mins = Math.floor(s / 60).toString().padStart(2, '0');
      const secs = (s % 60).toString().padStart(2, '0');
      return `${mins}:${secs}`;
    };

    const updateUI = () => {
      const display = el.querySelector('.pomo-time');
      const btn = el.querySelector('.pomo-btn');
      const label = el.querySelector('.pomo-label');
      
      if (display) display.textContent = formatTime(state.timeLeft);
      if (btn) btn.textContent = state.isRunning ? '[pause]' : '[start]';
      if (label) label.textContent = state.mode === 'work' ? 'FOCUS' : 'BREAK';
    };

    el.innerHTML = `
      <style>
        .pomo-wrap { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; font-family: monospace; }
        .pomo-label { color: #555; letter-spacing: 0.5em; margin-bottom: 1rem; }
        .pomo-time { font-size: 80px; color: #00FF99; margin-bottom: 2rem; }
        .pomo-controls { display: flex; gap: 2rem; }
        .pomo-btn { color: #aaa; cursor: pointer; font-size: 18px; }
        .pomo-btn:hover { color: #00FF99; }
      </style>
      <div class="pomo-wrap">
        <div class="pomo-label"></div>
        <div class="pomo-time"></div>
        <div class="pomo-controls">
          <div class="pomo-btn toggle-btn"></div>
          <div class="pomo-btn reset-btn">[reset]</div>
        </div>
      </div>
    `;

    const toggle = () => {
      state.isRunning = !state.isRunning;
      if (state.isRunning) {
        timerInterval = setInterval(() => {
          if (state.timeLeft > 0) {
            state.timeLeft--;
            updateUI();
            store.set('state', state);
          } else {
            // Switch mode
            state.mode = state.mode === 'work' ? 'break' : 'work';
            state.timeLeft = (state.mode === 'work' ? 25 : 5) * 60;
            state.isRunning = false;
            clearLocalInterval();
            updateUI();
            store.set('state', state);
            alert(state.mode === 'break' ? 'Time for a break!' : 'Back to work!');
          }
        }, 1000);
      } else {
        clearLocalInterval();
      }
      updateUI();
      store.set('state', state);
    };

    const reset = () => {
      clearLocalInterval();
      state = {
        timeLeft: 25 * 60,
        isRunning: false,
        mode: 'work'
      };
      updateUI();
      store.set('state', state);
    };

    el.querySelector('.toggle-btn').onclick = toggle;
    el.querySelector('.reset-btn').onclick = reset;

    updateUI();
    if (state.isRunning) {
        state.isRunning = false;
        toggle();
    }
  }
});
