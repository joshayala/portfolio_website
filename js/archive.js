// Archive viewer: timeline tabs, pager, demo media, and the mixedMessages terminal.
(() => {
  const tablist = document.querySelector('[data-archive-tabs]');
  if (!tablist) return;

  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
  const names = tabs.map((tab) => tab.querySelector('.text-sm').textContent.replace(/\s+/g, ' ').trim());
  const prevButton = document.querySelector('[data-archive-prev]');
  const nextButton = document.querySelector('[data-archive-next]');
  const prevLabel = document.querySelector('[data-archive-prev-label]');
  const nextLabel = document.querySelector('[data-archive-next-label]');
  const count = document.querySelector('[data-archive-count]');
  const video = document.querySelector('[data-demo-video]');
  const liveFrame = document.querySelector('[data-live-frame]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wideScreen = window.matchMedia('(min-width: 40rem)');

  let current = -1;

  function select(index, { focus = false, updateHash = true } = {}) {
    if (index < 0 || index >= tabs.length || index === current) return;
    current = index;

    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
    if (focus) tabs[index].focus();

    prevButton.disabled = index === 0;
    nextButton.disabled = index === tabs.length - 1;
    prevLabel.textContent = index > 0 ? `← ${names[index - 1]}` : '';
    nextLabel.textContent = index < tabs.length - 1 ? `${names[index + 1]} →` : '';
    count.textContent = `${index + 1} / ${tabs.length}`;

    if (updateHash) history.replaceState(null, '', `#${tabs[index].dataset.project}`);
    onPanelShown(tabs[index].dataset.project);
  }

  function indexFromHash() {
    const project = decodeURIComponent(location.hash.slice(1));
    return tabs.findIndex((tab) => tab.dataset.project === project);
  }

  function onPanelShown(project) {
    if (video) {
      if (project === 'jamming' && !reducedMotion.matches) video.play().catch(() => { });
      else video.pause();
    }
    if (project === 'appointment-planner') loadLiveFrame();
    if (project === 'mixed-messages') terminal.start();
  }

  // The live app is only embedded on screens wide enough to use it; phones get a screenshot.
  function loadLiveFrame() {
    if (liveFrame && !liveFrame.src && wideScreen.matches) liveFrame.src = liveFrame.dataset.src;
  }

  wideScreen.addEventListener('change', () => {
    if (tabs[current]?.dataset.project === 'appointment-planner') loadLiveFrame();
  });

  tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)));

  tablist.addEventListener('keydown', (event) => {
    const keys = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: tabs.length - 1 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    select(Math.min(Math.max(keys[event.key], 0), tabs.length - 1), { focus: true });
  });

  // Arrow keys page through projects when nothing else on the page has focus.
  document.addEventListener('keydown', (event) => {
    if (document.activeElement !== document.body || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') select(current - 1);
    if (event.key === 'ArrowRight') select(current + 1);
  });

  function page(step) {
    select(current + step);
    if (tablist.getBoundingClientRect().top < 0) tablist.scrollIntoView({ block: 'start' });
  }

  prevButton.addEventListener('click', () => page(-1));
  nextButton.addEventListener('click', () => page(1));

  window.addEventListener('hashchange', () => select(indexFromHash(), { updateHash: false }));

  // mixedMessages terminal
  const terminal = (() => {
    const root = document.querySelector('[data-terminal]');
    const scroller = root.querySelector('[data-terminal-scroll]');
    const lines = root.querySelector('[data-terminal-lines]');
    const form = root.querySelector('[data-terminal-form]');
    const input = root.querySelector('[data-terminal-input]');
    const prompt = form.querySelector('label').textContent;
    const commandHistory = [];
    let historyIndex = 0;
    let started = false;
    let sourcePromise;

    const loadSource = () => {
      sourcePromise ??= fetch('./data/mixed-messages/main.js').then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      });
      return sourcePromise;
    };

    function print(text, className = '') {
      const line = document.createElement('p');
      line.className = `whitespace-pre-wrap break-words ${className}`;
      line.textContent = text;
      lines.append(line);
    }

    function echo(command) {
      const line = document.createElement('p');
      line.className = 'whitespace-pre-wrap break-words';
      const promptSpan = document.createElement('span');
      promptSpan.className = 'text-[#6dbdb2]';
      promptSpan.textContent = `${prompt} `;
      line.append(promptSpan, command);
      lines.append(line);
    }

    async function runMain() {
      try {
        const source = await loadSource();
        // The original runs as a plain (non-strict) script, as it did under Node, so its implicit global still
        // works. Its console.log calls are routed into the terminal.
        new Function('console', source)({ log: (...args) => print(args.join(' ')) });
      } catch (error) {
        print(`Could not load main.js (${error.message}).`, 'text-red-400');
      }
    }

    async function run(rawCommand) {
      const command = rawCommand.trim();
      echo(rawCommand);
      if (command) {
        commandHistory.push(command);
        historyIndex = commandHistory.length;
      }

      if (command === '' || /^node (\.\/)?main(\.js)?$/.test(command)) {
        await runMain();
      } else if (command === 'help') {
        print('node main.js   run the program (or just press Enter)');
        print('cat main.js    show the original source');
        print('ls             list files');
        print('clear          clear the screen');
      } else if (command === 'cat main.js' || command === 'cat ./main.js') {
        try {
          print(await loadSource(), 'text-zinc-400');
        } catch (error) {
          print(`cat: main.js: ${error.message}`, 'text-red-400');
        }
      } else if (command === 'ls') {
        print('LICENSE    README.md    main.js');
      } else if (command === 'clear') {
        lines.replaceChildren();
      } else if (command === 'node') {
        print('This terminal only runs main.js. Try: node main.js', 'text-zinc-400');
      } else if (command.startsWith('node ')) {
        print(`Error: Cannot find module '${command.slice(5).trim()}'`, 'text-red-400');
      } else if (command.startsWith('cat ')) {
        print(`cat: ${command.slice(4).trim()}: No such file or directory`, 'text-red-400');
      } else {
        print(`zsh: command not found: ${command.split(/\s+/)[0]}`, 'text-red-400');
      }
      scroller.scrollTop = scroller.scrollHeight;
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = input.value;
      input.value = '';
      run(value);
    });

    input.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      historyIndex = Math.min(Math.max(historyIndex + (event.key === 'ArrowUp' ? -1 : 1), 0), commandHistory.length);
      input.value = commandHistory[historyIndex] ?? '';
    });

    root.querySelector('[data-terminal-run]').addEventListener('click', () => run('node main.js'));

    // Clicking the terminal focuses the prompt, unless the visitor is selecting text.
    scroller.addEventListener('click', () => {
      if (window.getSelection().isCollapsed) input.focus({ preventScroll: true });
    });

    return {
      start() {
        if (started) return;
        started = true;
        run('node main.js');
      },
    };
  })();

  select(Math.max(indexFromHash(), 0), { updateHash: indexFromHash() !== -1 });
})();
