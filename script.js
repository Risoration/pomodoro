let timer;
let isRunning = false;
let hours = 0;
let minutes = 25;
let seconds = 0;
let totalTime = 0;
let currentSessionTime = 0;
let currentState = 'pomodoro';
//time remaining when the pomodoro session started
let pomodoroStartRemaining = 0;

const domCache = {};
//Get element by id from the cache if cached, otherwise directly from DOM
const getElement = (id) => {
  if (domCache[id]) {
    return domCache[id];
  }
  const element = document.getElementById(id);
  if (element) {
    domCache[id] = element;
  }
  return element;
};
const getAll = (selector) => Array.from(document.querySelectorAll(selector));

const pad2 = (value) => {
  if (value === 0) {
    return `0`;
  }
  return String(value).padStart(2, '0');
}
const formatTime = (h, m, s) => `${pad2(h)}h ${pad2(m)}m ${pad2(s)}s`;

const renderTime = () => {
  const timeEl = getElement('time');
  if (!timeEl) {
    return;
  }
  timeEl.textContent = formatTime(hours, minutes, seconds);
};

const getStateLabel = (state) => (state === 'break' ? 'Break' : 'Pomodoro');

const setPomodoroStartRemaining = () => {
  if (currentState === 'pomodoro' && pomodoroStartRemaining === 0) {
    pomodoroStartRemaining = hours * 3600 + minutes * 60 + seconds;
  }
}

const getPomodoroStartRemaining = () => {
  return pomodoroStartRemaining;
}

const setStartButton = (label, handler) => {
  const startButton = getElement('start-button');
  if (!startButton) {
    return;
  }
  startButton.innerHTML = label;
  if (handler) {
    startButton.setAttribute('onclick', handler);
  }
};

const setStartButtonMode = (mode) => {
  const action =
    mode === 'pause' ? 'Pause' : mode === 'resume' ? 'Resume' : 'Start';
  const label = `${action} ${getStateLabel(currentState)}`;
  const handler = mode === 'pause' ? 'pauseTimer()' : 'startTimer()';
  setStartButton(label, handler);
};

const setPrimaryButtonsColor = (color) => {
  getAll('.primary-button').forEach((button) => {
    button.setAttribute('style', `color: ${color};`);
  });
};

const setResetButtonColor = (color) => {
  const resetButton = getElement('reset-button');
  if (resetButton) {
    resetButton.setAttribute('style', `background-color: ${color};`);
  }
};

const setContainerColor = (color) => {
  const container = getElement('container');
  if (container) {
    container.setAttribute('style', `background-color:${color};`);
  }
};

const setBodyTheme = (state, color) => {
  const body = document.querySelector('body');
  if (!body) {
    return;
  }
  body.setAttribute('style', `background-color: ${color};`);
  body.classList.toggle('mode-start', state === 'pomodoro');
  body.classList.toggle('mode-break', state === 'break');
};

const STATE_CONFIG = {
  pomodoro: {
    minutes: 25,
    bodyColor: '#af4646',
    containerColor: 'rgb(219, 89, 89)',
    accentColor: '#af4646',
  },
  break: {
    minutes: 5,
    bodyColor: '#6060bb',
    containerColor: 'rgb(116, 116, 231)',
    accentColor: ' #6060bb',
  },
};

const resetTimeForState = (state) => {
  const config = STATE_CONFIG[state];
  if (!config) {
    return;
  }
  hours = 0;
  minutes = config.minutes;
  seconds = 0;
};

const applyStateUI = (state) => {
  const config = STATE_CONFIG[state];
  if (!config) {
    return;
  }
  setBodyTheme(state, config.bodyColor);
  setContainerColor(config.containerColor);
  setResetButtonColor(config.bodyColor);
  setPrimaryButtonsColor(config.accentColor);
  setStartButtonMode('start');
  renderTime();
};

const getStoredNumber = (key, defaultValue = 0) => {
  const value = Number(localStorage.getItem(key));
  return Number.isFinite(value) ? value : defaultValue;
};

const setStoredNumber = (key, value) => {
  localStorage.setItem(key, String(value));
};

const tick = ({ logLabel, handleFinish }) => {
  if (logLabel) {
    console.log(logLabel);
  }
  seconds--;
  if (seconds === -1) {
    minutes--;
    seconds = 59;
  }
  if (minutes === -1) {
    hours--;
    minutes = 59;
  }
  if (handleFinish && hours === 0 && minutes === 0 && seconds === 0) {
    if (currentState === 'pomodoro') {
      finishPomodoroSession();
      switchToBreakTimer();
    } else {
      switchToPomodoroTimer();
    }
  }
  renderTime();
};

//Set the visibility of the finish session button
const setFinishSessionVisible = (visible) => {
  const button = getElement('finish-session-button');
  if (!button) {
    return;
  }
  button.style.display = visible ? 'inline-block' : 'none';
  button.style.visibility = visible ? 'visible' : 'hidden';
};

//increase the timer by 1 minute
const increaseTimer = () => {
  minutes += 1;
  if (minutes === 60) {
    hours++;
    minutes = 0;
  }
  renderTime();
};

//decrease the timer by 1 minute
const decreaseTimer = () => {
  if (hours === 0 && minutes === 0) {
    return;
  }
  if (hours > 0) {
    hours--;
  }

  minutes -= 1;
  renderTime();
};

const startTimer = () => {
  if (timer) {
    return;
  }
  setFinishSessionVisible(true);
  //set the time remaining when the pomodoro session started
  setPomodoroStartRemaining();
  isRunning = true;
  console.log('Timer started');
  //start the timer, tick every second
  timer = setInterval(
    () => tick({ logLabel: 'Timer running', handleFinish: true }),
    1000
  );
  setStartButtonMode('pause');
  return timer;
};

const pauseTimer = () => {
  clearInterval(timer);
  timer = null;
  setFinishSessionVisible(false);
  setStartButtonMode('resume');
  isRunning = false;
};

const resumeTimer = () => {
  //if the timer is already running, do nothing
  if (timer) {
    return;
  }
  isRunning = true;
  setFinishSessionVisible(true);
  setPomodoroStartRemaining();
  timer = setInterval(
    () => tick({ logLabel: 'Timer resumed', handleFinish: false }),
    1000
  );
  setStartButtonMode('pause');
};

const resetTimer = () => {
  //reset time 
  resetTimeForState(currentState);
  pomodoroStartRemaining = 0;
  currentSessionTime = 0;
  renderTime();
  //stop the timer
  clearInterval(timer);
  timer = null;
  setFinishSessionVisible(false);
  setStartButtonMode('start');
  isRunning = false;
};

const startBreak = () => {
  if (timer) {
    return;
  }
  console.log('Break started');
  timer = setInterval(() => {
    console.log('Break running');
  });
};

//switch to pomodoro timer
const switchToPomodoroTimer = () => {
  currentState = 'pomodoro';
  resetTimeForState(currentState);
  isRunning = false;
  timer = null;
  setFinishSessionVisible(false);
  applyStateUI(currentState);
  pomodoroStartRemaining = 0;
  currentSessionTime = 0;
};

//switch to break timer
const switchToBreakTimer = () => {
  currentState = 'break';
  resetTimeForState(currentState);
  isRunning = false;
  timer = null;
  setFinishSessionVisible(false);
  applyStateUI(currentState);
  pomodoroStartRemaining = 0;
};


const incrementSession = () => {
  const sessionCounter = getStoredNumber('session-counter', 0) + 1;
  const focusTime = getStoredNumber('total-time', 0);
  setStoredNumber('session-counter', sessionCounter);
  const sessionCounterElement = getElement('session-counter');
  if (sessionCounterElement) {
    sessionCounterElement.textContent = sessionCounter;
  }
  const focusTimeElement = getElement('focus-time');
  if (focusTimeElement) {
    focusTimeElement.textContent = formatTime(
      Math.floor(focusTime / 3600),
      Math.floor((focusTime % 3600) / 60),
      Math.floor(focusTime % 60)
    );
  }
};

//reset session variables (counter and focus time)
const resetSession = () => {
  localStorage.removeItem('session-counter');
  localStorage.removeItem('total-time');
  document.getElementById('session-counter').innerHTML = 0;
  document.getElementById('focus-time').innerHTML = '0h 0m 0s';
};

//update the total focus time
const updateTotalTime = () => {
  const storedTotal = getStoredNumber('total-time', 0);
  totalTime = storedTotal + currentSessionTime;
  setStoredNumber('total-time', totalTime);
};

const finishPomodoroSession = () => {
  //stop the timer
  clearInterval(timer);
  timer = null;
  isRunning = false;
  //update UI
  setFinishSessionVisible(false);
  setStartButtonMode('start');
  //calculate the time remaining when the session ended
  const remainingSeconds = hours * 3600 + minutes * 60 + seconds;
  currentSessionTime = Math.max(
    0,
    pomodoroStartRemaining - remainingSeconds
  );
  pomodoroStartRemaining = 0;

  //switch session state
  if (currentState === 'pomodoro') {
    //update session variables (counter and focus time)
    updateTotalTime();
    incrementSession();
    switchToBreakTimer();
  } else {
    switchToPomodoroTimer();
  }
  startTimer();
};

//initialise the session
const initialiseSession = () => {
  resetTimeForState('pomodoro');
  renderTime();
  const focusTimeElement = getElement('focus-time');
  if (focusTimeElement) {
    focusTimeElement.textContent = formatTime(0, 0, 0);
  }
  localStorage.clear();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialiseSession);
} else {
  initialiseSession();
}
