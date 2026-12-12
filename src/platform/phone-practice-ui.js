// Use the real judge without calling scored submission. Only the starter city reward is shared.
(() => {
  'use strict';
  const M = window.CodeopolisPhonePractice;
  const A = window.CodeopolisApproachPractice;
  const H = A?.scratch;
  if (!M) return;

  const ROUTE = 'codeopolis.phonePractice.route';
  const STARTER = 'two-sum';
  const LOOKUP_DRILL = 'two-sum-lookup-order';
  const CITY_BRIEF = 'Supply order: find the two crates that fill the order. Your first pass unlocks a house or park.';
  const city = () => window.Codeopolis?.game;
  const construction = () => window.Codeopolis?.ManualConstructionLoop;
  const shelfBrief = () => construction()?.shelfJobBrief?.(state, city()?.world);
  const approachFor = id => A?.getForChallenge(id, shelfBrief());
  const approachLabel = prompt => prompt?.revealFirst ? 'Boundary recall' : 'Pick an approach';
  const sameStarter = view => view.parent.id === STARTER && view.exercise?.id === STARTER;
  const starterDrill = view => view.parent.id === STARTER && view.exercise?.id === LOOKUP_DRILL;
  const earnedWithTiles = () => !!city()?.state?.r4Construction?.starterAssisted;
  const buildReady = view => (sameStarter(view) || starterDrill(view)) && earnedWithTiles()
    && !!construction()?.starterOffer(city()?.state, city()?.world);
  const followReady = view => !!view.exercise?.followUp && (view.passed || (sameStarter(view) && earnedWithTiles()));
  let active;
  let scheduled = false;
  const unsavedScratch = new Map();

  function storage(name) {
    try { return window[name]; } catch { return null; }
  }
  function readRoute() {
    try { return JSON.parse(storage('sessionStorage')?.getItem(ROUTE) || 'null'); }
    catch { return null; }
  }
  function writeRoute(view) {
    try {
      const store = storage('sessionStorage');
      if (view?.exercise) store?.setItem(ROUTE, JSON.stringify({ parent: view.parent.id, exercise: view.exercise.id }));
      else store?.removeItem(ROUTE);
    } catch { /* Drafts still work in the current session. */ }
  }
  function liveChallenge() {
    return typeof current === 'function' ? current() : null;
  }
  function findChallenge(id) {
    return typeof CHALLENGES !== 'undefined' ? CHALLENGES.find(item => item.id === id) : null;
  }
  function runtimeStatus() {
    return typeof pyStatus !== 'undefined' ? pyStatus : 'loading';
  }

  function el(tag, cssClass, text) {
    const node = document.createElement(tag);
    if (cssClass) node.className = cssClass;
    if (text != null) node.textContent = text;
    return node;
  }
  function button(label, action, details = {}) {
    const node = el('button', details.style || 'pp-button', label);
    node.type = 'button';
    node.dataset.ppAction = action;
    if (details.id) node.dataset.ppId = details.id;
    if (details.index != null) node.dataset.ppIndex = String(details.index);
    if (details.label) node.setAttribute('aria-label', details.label);
    if (details.pressed != null) node.setAttribute('aria-pressed', String(details.pressed));
    if (details.disabled) node.disabled = true;
    return node;
  }
  const text = (node, value) => { if (node && node.textContent !== value) node.textContent = value; };

  function getPracticeChallenge(exercise) {
    return exercise?.challenge || (exercise ? findChallenge(exercise.id) : null);
  }
  function updateButtons(view) {
    if (!view.exercise) return;
    if (view.build) view.build.hidden = !buildReady(view);
    if (view.follow) view.follow.hidden = view.busy || !followReady(view);
    const ready = M.ready(view.exercise, view.draft);
    const status = runtimeStatus();
    const disabled = view.busy || status !== 'ready' || !ready;
    for (const node of view.panel.querySelectorAll('[data-pp-action="run"],[data-pp-action="check"]')) node.disabled = disabled;
    if (view.preview) text(view.preview, M.code(view.exercise, view.draft));
    const statusText = view.busy ? 'Running Python…'
      : status === 'error' ? 'Python is unavailable. Reconnect and reload to run your code.'
      : status !== 'ready' ? 'Python is loading. You can edit in the meantime.'
      : !ready ? (view.exercise.mode === 'choice' ? 'Choose where the line goes.'
        : view.exercise.mode === 'tiles' ? 'Place all the pieces to run.' : 'Enter a condition using n, numbers and comparison operators.')
      : '';
    text(view.runNote, statusText);
  }

  function setNotice(view, message, tone = '') {
    view.noticeValue = message;
    view.noticeTone = tone;
    if (!view.notice) return;
    view.notice.className = 'pp-notice' + (tone ? ' pp-notice--' + tone : '');
    text(view.notice, message);
  }
  function invalidate(view) {
    view.ticket += 1;
    view.busy = false;
    view.passed = false;
    setNotice(view, '');
  }
  function commit(view, draft) {
    if (JSON.stringify(view.draft) === JSON.stringify(draft)) return false;
    view.history = [...view.history.slice(-19), view.draft];
    view.draft = draft;
    invalidate(view);
    view.saveBlocked = !M.save(storage('localStorage'), view.exercise, draft);
    return true;
  }

  function start(view, exercise) {
    if (!exercise || !getPracticeChallenge(exercise)) return;
    invalidate(view);
    view.exercise = exercise;
    view.draft = M.load(storage('localStorage'), exercise);
    view.history = [];
    view.selected = null;
    view.saveBlocked = false;
    view.panel.hidden = false;
    view.switcher.hidden = true;
    view.card.classList.add('pp-active');
    writeRoute(view);
    draw(view);
  }
  function close(view) {
    invalidate(view);
    view.exercise = null;
    view.panel.hidden = true;
    view.card.classList.remove('pp-active');
    view.switcher.hidden = false;
    writeRoute(null);
    view.editor.focus({ preventScroll: true });
  }
  function openApproachPanel(view) {
    view.approach.hidden = false;
    view.switcher.hidden = true;
    view.card.classList.add('pp-approach-active');
  }

  function approachHeader(view, label, name) {
    const heading = el('h3', null, name);
    heading.tabIndex = -1;
    const top = el('div', 'pp-top');
    const title = el('div');
    title.append(el('p', 'pp-eyebrow', label), heading);
    top.append(title, button('Back to ' + view.parent.title, 'approach-close'));
    return { top, heading };
  }

  function approachFeedback(prompt, answer) {
    const status = el('p', 'pp-notice');
    status.setAttribute('role', 'status');
    status.tabIndex = -1;
    const response = prompt.choices.find(choice => choice[0] === answer);
    if (response) {
      status.textContent = response[2];
      status.classList.add('pp-notice--' + (answer === prompt.correct ? 'pass' : 'fail'));
    }
    return status;
  }

  const firstCheckText = { examples: 'examples did not pass.', additional: 'additional tests did not pass.', passed: 'all tests passed.' };
  const scratchStatusText = { new: 'New', draft: 'Draft', passed: 'Passed' };
  const loadScratch = problem => unsavedScratch.get(problem) ?? { ...H.load(storage('localStorage'), problem), problem };
  function paintScratchBadge(badge, problem, data) {
    const status = H.draftStatus(problem, data);
    if (badge.dataset.status !== status) badge.dataset.status = status;
    text(badge, scratchStatusText[status]);
  }


  let scratchWake = null;
  let scratchWakeAt = null;
  function wakeScratchAt(deadline, now) {
    if (scratchWakeAt === deadline) return;
    clearTimeout(scratchWake);
    scratchWakeAt = deadline;
    if (deadline == null) return;
    // This is only a UI refresh; the persisted first answer owns eligibility.
    scratchWake = setTimeout(() => {
      scratchWakeAt = null;
      schedule();
    }, Math.min(deadline - now, 2147483647));
  }

  function renderScratchTime(view, deadline) {
    let note = view.switcher.querySelector('.pp-scratch-unlock');
    if (deadline == null) {
      if (note) {
        note.remove();
        view.switcher.classList.remove('pp-switch--scratch-wait');
      }
      return;
    }
    if (!note) {
      note = el('p', 'pp-subtle pp-scratch-unlock', 'Try it from scratch opens ');
      note.append(el('time'));
      // Keep this line above the sticky editor tools on the shortest phones.
      view.switcher.prepend(note);
      view.switcher.classList.add('pp-switch--scratch-wait');
    }
    const time = note.querySelector('time');
    const date = new Date(deadline);
    const iso = date.toISOString();
    const zoneOffset = String(date.getTimezoneOffset());
    if (time.dateTime === iso && time.dataset.zoneOffset === zoneOffset) return;
    time.dateTime = iso;
    time.dataset.zoneOffset = zoneOffset;
    text(time, date.toLocaleString(undefined, {
      weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    }));
  }

  function addScratchEntry(view) {
    const entry = view.switcher.querySelector('[data-pp-action="scratch-open"]');
    const resume = view.switcher.querySelector('[data-pp-action="scratch-resume"]');
    const store = storage('localStorage');
    const now = Date.now();
    const deadline = H?.opensAt(store);
    const ready = deadline != null && now >= deadline;
    const waiting = ready ? null : deadline ?? null;
    renderScratchTime(view, waiting);
    wakeScratchAt(waiting, now);
    if (!ready) {
      entry?.remove();
      resume?.remove();
      return;
    }
    const anchor = view.switcher.querySelector('.pp-subtle');
    if (!entry) view.switcher.insertBefore(button('Try it from scratch', 'scratch-open'), anchor);
    const problem = H.resume(store);
    if (!problem) resume?.remove();
    else if (resume) {
      resume.dataset.ppId = problem.id;
      text(resume, 'Resume ' + problem.title);
    } else view.switcher.insertBefore(button('Resume ' + problem.title, 'scratch-resume', { id: problem.id }), anchor);
  }

  function updateScratch(view) {
    const scratch = view.scratchRound;
    if (!scratch) return;
    const status = runtimeStatus();
    view.scratchCheck.disabled = scratch.busy === true || status !== 'ready'
      || !scratch.draft.trim() || scratch.draft.trim() === scratch.problem.starter.trim();
    view.scratchField.readOnly = scratch.busy === true;
    for (const key of view.approach.querySelectorAll('.phase43-editor-toolbar button, [data-pp-action="scratch-select"]')) {
      key.disabled = scratch.busy === true;
    }
    text(view.scratchRuntime, status === 'error' ? 'Python is unavailable. Reconnect and reload.'
      : status !== 'ready' ? 'Python is loading. You can write while you wait.' : '');
    text(view.scratchFeedback, scratch.notice ?? '');
    view.scratchFeedback.className = 'pp-notice' + (scratch.tone ? ' pp-notice--' + scratch.tone : '');
    text(view.scratchFirst, scratch.first ? 'First check: ' + firstCheckText[scratch.first.outcome] : '');
    text(view.scratchSaveNote, scratch.saveBlocked ? 'This device could not save the current draft.' : '');
    const badge = view.scratchBadges.get(scratch.problem);
    if (badge) paintScratchBadge(badge, scratch.problem, scratch);
  }

  function openScratchProblem(view, problem = H?.problems[0]) {
    if (!problem || view.scratchRound?.busy || view.scratchRound?.problem === problem) return;
    showScratch(view, loadScratch(problem));
  }

  function showScratch(view, scratch, focus = true) {
    if (!H?.ready(storage('localStorage'))) return;
    view.scratchRound = scratch;
    const { problem } = scratch;
    openApproachPanel(view);
    const { top, heading } = approachHeader(view, 'Try it from scratch', problem.title);
    const choices = el('div', 'pp-scratch-picker');
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', 'Practice problem');
    view.scratchBadges = new Map();
    for (const option of H.problems) {
      const card = button(option.title, 'scratch-select', {
        id: option.id, pressed: option === problem, label: option.title,
      });
      const badge = el('span', 'pp-scratch-badge');
      badge.id = 'pp-scratch-status-' + option.id;
      card.setAttribute('aria-describedby', badge.id);
      view.scratchBadges.set(option, badge);
      paintScratchBadge(badge, option, option === problem ? scratch : loadScratch(option));
      card.append(badge);
      choices.append(card);
    }
    const examples = el('ul', 'pp-scratch-examples');
    for (const example of problem.examples) examples.append(el('li', null, example));
    const field = el('textarea', 'pp-scratch-editor');
    field.setAttribute('aria-label', 'Your Python');
    field.spellcheck = false;
    field.setAttribute('autocomplete', 'off');
    field.setAttribute('autocapitalize', 'off');
    field.setAttribute('autocorrect', 'off');
    field.maxLength = H.draftLimit;
    field.value = view.scratchRound.draft;
    field.addEventListener('input', () => {
      scratch.draft = field.value;
      scratch.saveBlocked = !H.saveDraft(storage('localStorage'), problem, field.value);
      if (scratch.saveBlocked) unsavedScratch.set(problem, scratch);
      else unsavedScratch.delete(problem);
      updateScratch(view);
    });
    const tools = el('div', 'pp-row code-action-row');
    view.scratchCheck = button('Check Python', 'scratch-check', { style: 'pp-button pp-primary' });
    tools.append(view.scratchCheck);
    view.scratchField = field;
    view.scratchRuntime = el('p', 'pp-subtle');
    view.scratchFirst = el('p', 'pp-subtle');
    view.scratchSaveNote = el('p', 'pp-subtle');
    view.scratchFeedback = el('p', 'pp-notice');
    view.scratchFeedback.setAttribute('role', 'status');
    view.scratchFeedback.tabIndex = -1;
    view.approach.replaceChildren(top, choices, el('p', 'pp-prompt', problem.prompt), el('h4', null, 'Examples'), examples,
      tools, view.scratchRuntime, field, view.scratchFeedback, view.scratchFirst, view.scratchSaveNote,
      el('p', 'pp-think', 'Practice only. This does not change your city or interview score.'));
    updateScratch(view);
    if (focus) heading.focus();
  }

  async function checkScratch(view) {
    const trial = view.scratchRound;
    if (!trial || view.scratchCheck.disabled || typeof judge !== 'function') return;
    const source = trial.draft;
    const { problem } = trial;
    const current = () => active?.scratchRound === trial ? active : null;
    trial.busy = true;
    trial.notice = 'Running Python…';
    trial.tone = '';
    updateScratch(view);
    try {
      const examples = M.verdict(await judge(problem, source, problem.public), problem.public.length, false);
      if (examples.kind === 'fail') {
        trial.first = H.finishCheck(storage('localStorage'), problem, 'examples');
        const f = examples.failed[0];
        trial.notice = 'Example ' + (f.index + 1) + ' · Expected ' + f.expected + '. Got ' + (f.error || f.actual) + '.';
      } else if (examples.kind === 'pass') {
        const extra = M.verdict(await judge(problem, source, problem.hidden), problem.hidden.length, true);
        if (extra.kind === 'pass') {
          trial.first = H.finishCheck(storage('localStorage'), problem, 'passed', source);
          trial.passedDraft = source;
          if (H.load(storage('localStorage'), problem).passedDraft !== source) {
            unsavedScratch.set(problem, trial);
          }

          trial.notice = 'All Python tests passed.';
          trial.tone = 'pass';
        } else if (extra.kind === 'fail') {
          trial.first = H.finishCheck(storage('localStorage'), problem, 'additional');
          trial.notice = 'Examples passed, but another test failed.';
        } else trial.notice = extra.detail || 'Python did not finish the additional tests. Try again.';
      } else trial.notice = examples.detail || 'Python did not finish the examples. Try again.';
    } catch { trial.notice = 'Python could not finish the checks. Try again.'; }
    finally {
      trial.busy = false;
      if (!trial.tone) trial.tone = 'fail';
      const live = current();
      if (live) {
        updateScratch(live);
        live.scratchFeedback.focus();
      }
    }
  }

  function showThinkFirst(view, round = { index: 0 }, focus = 'heading') {
    view.thinkRound = round;
    openApproachPanel(view);
    const prompt = A.variants[round.index];
    const { top, heading } = approachHeader(view, 'Think first',
      prompt ? 'Scenario ' + (round.index + 1) + ' of ' + A.variants.length : 'Round complete');
    if (!prompt) {
      const timing = H?.load(storage('localStorage')).began
        ? (H.ready(storage('localStorage')) ? 'Try it from scratch is now available in Code.' : 'Try it from scratch opens in Code two days after your first answer.')
        : 'Answer at least one scenario to start the two-day wait for Try it from scratch.';
      view.approach.replaceChildren(top, el('p', 'pp-prompt', 'You’ve reached the end of this practice round. It doesn’t change your coding job or city rewards.'),
        el('p', 'pp-think', timing), button('Practice again', 'think-open'));
      if (focus) heading.focus();
      return;
    }
    const question = el('p', 'pp-prompt', prompt.prompt);
    question.dataset.thinkPrompt = '';
    const actions = el('div', 'pp-row');
    const skip = button('Skip', 'think-next');
    actions.append(skip);
    const children = [top, question];
    let target = heading;
    if (!round.revealed) {
      children.push(el('p', 'pp-think', 'Think of your first move. When you’re ready, compare it with the choices.'));
      actions.prepend(button('Show choices', 'think-reveal', { style: 'pp-button pp-primary' }));
    } else {
      const choices = el('div', 'pp-approach-choices');
      for (const [key, label] of prompt.choices) {
        const choice = button(label, 'think-answer', { id: key, disabled: round.answer != null });
        choice.dataset.thinkChoice = key;
        if (round.answer === key) choice.dataset.chosen = '';
        choices.append(choice);
      }
      const status = approachFeedback(prompt, round.answer);
      children.push(choices, status);
      if (focus === 'choices') target = choices.firstElementChild;
      if (round.answer != null) {
        actions.replaceChildren(button(round.index === A.variants.length - 1 ? 'Finish round' : 'Next scenario',
          'think-next', { style: 'pp-button pp-primary' }));
        if (focus === 'feedback') target = status;
      }
    }
    view.approach.replaceChildren(...children, actions);
    if (focus) target.focus();
  }

  function showApproach(view, id, focus = true) {
    const prompt = approachFor(id);
    if (!prompt) return;
    if (!prompt.revealFirst && A.expose(state, id)) persist(false);
    const revealed = !prompt.revealFirst || A.seen(state, id);
    view.approachId = id;
    openApproachPanel(view);
    const panel = view.approach;
    const { top, heading } = approachHeader(view, approachLabel(prompt), prompt.title);
    const choices = el('div', 'pp-approach-choices');
    const answer = A.answer(state, id);
    const status = approachFeedback(prompt, answer);
    for (const [key, label] of prompt.choices) {
      const choice = button(label, 'approach-answer', { id: key, disabled: answer != null });
      choice.dataset.approachChoice = key;
      if (answer === key) choice.dataset.chosen = '';
      choices.append(choice);
    }
    const more = el('div', 'pp-row');
    more.setAttribute('aria-label', 'Try another problem');
    if (!prompt.jobBrief) {
      for (const next of A.prompts) if (next.id !== id) more.append(button(next.title, 'approach-prompt', { id: next.id }));
    }
    const nextMode = [];
    if (id === view.parent.id && (prompt.revealFirst || answer != null)) {
      const modes = el('div', 'pp-row pp-exercises');
      modes.setAttribute('role', 'group');
      modes.setAttribute('aria-label', 'Continue ' + view.parent.title);
      if (!revealed) modes.append(button('Show choices', 'approach-reveal', { style: 'pp-button pp-primary' }));
      modes.append(button('Write Python', 'approach-write'));
      if (M.get(id)?.mode === 'tiles') modes.append(button('Assemble', 'approach-assemble'));
      nextMode.push(modes);
    }
    // Name the actual City work, but never give an ordinary Code visit a plot.
    const job = prompt.jobBrief ? construction()?.neighborhoodContract(state, city()?.world) : null;
    const origin = state.r4Construction?.neighborhoodJob;
    const brief = job && origin?.challengeId === id && origin.x === job.x && origin.y === job.y
      && origin.buildingId === job.buildingId && origin.placedAt === job.placedAt
      ? [el('p', 'pp-eyebrow', job.brief)] : [];
    const context = prompt.revealFirst
      ? [el('p', 'pp-eyebrow', shelfBrief()), el('p', 'pp-subtle', view.parent.prompt)]
      : brief;
    const body = revealed ? [choices, status]
      : [el('p', 'pp-think', 'Think of your answer before showing the choices.')];
    panel.replaceChildren(top, ...context, el('p', 'pp-prompt', prompt.prompt), ...body, ...nextMode,
      el('p', 'pp-think', prompt.jobBrief
        ? 'Optional practice. Only passing the Python tests earns city rewards.'
        : 'Practice only. Passing the Python tests is what earns city rewards. Seeing choices makes a later pass on this problem assisted.'),
      ...(more.childElementCount ? [more] : []));
    if (focus === 'choices') choices.firstElementChild?.focus();
    else if (focus) heading.focus({ preventScroll: true });
  }

  function closeApproach(view, restoreFocus = true) {
    const entry = view.scratchRound ? 'scratch-open' : view.thinkRound ? 'think-open' : 'approach-open';
    view.scratchRound = null;
    view.thinkRound = null;
    view.approachId = null;
    view.approach.hidden = true;
    view.switcher.hidden = false;
    view.card.classList.remove('pp-approach-active');
    addScratchEntry(view);
    if (restoreFocus) view.switcher.querySelector('[data-pp-action="' + entry + '"]')?.focus();
  }

  function slot(view, index, final) {
    return button(final ? 'Place at end' : 'Place here', 'put', {
      index, label: final ? undefined : 'Place before line group ' + (index + 1),
      style: 'pp-button pp-slot',
    });
  }

  function drawAssembly(view) {
    const { exercise, draft } = view;
    const tray = el('div', 'pp-tray');
    tray.append(el('h4', null, 'Code pieces'));
    const available = exercise.tiles.filter(tile => !draft.order.includes(tile.id));
    for (const tile of available) {
      const piece = button(null, 'select', {
        id: tile.id, pressed: view.selected === tile.id, style: 'pp-button pp-tile',
      });
      piece.dataset.ppTile = tile.id;
      piece.append(el('code', null, tile.lines.join('\n')));
      tray.append(piece);
    }
    if (!available.length) tray.append(el('p', 'pp-subtle', 'All pieces are on the board.'));
    if (available.some(tile => tile.id === view.selected)) {
      tray.append(button('Add to end', 'put', { index: draft.order.length, style: 'pp-button pp-quick-add' }));
    }

    const board = el('div', 'pp-board');
    const top = el('h4', null, 'Your code');
    const changes = el('div', 'pp-row pp-board-heading');
    changes.append(top, button('Undo', 'undo', { disabled: !view.history.length }));
    board.append(changes, el('code', 'pp-signature', exercise.signature));
    if (view.selected) board.append(el('p', 'pp-subtle', 'Tap where this piece should go.'));
    else if (!draft.order.length) board.append(el('p', 'pp-subtle', 'Pick a piece to begin.'));
    draft.order.forEach((id, index) => {
      if (view.selected) board.append(slot(view, index, false));
      const tile = M.tileFor(exercise, id);
      const piece = button(null, 'select', {
        id, pressed: view.selected === id, style: 'pp-button pp-piece',
        label: 'Line group ' + (index + 1) + ', indent ' + (draft.indents[id] + 1) + ': ' + tile.lines.join(' '),
      });
      piece.dataset.ppPiece = id;
      piece.style.setProperty('--pp-indent', String(draft.indents[id]));
      piece.append(el('code', null, tile.lines.join('\n')));
      board.append(piece);
    });
    if (view.selected) board.append(slot(view, draft.order.length, true));
    if (view.selected && draft.order.includes(view.selected)) {
      const edit = el('div', 'pp-row pp-edit');
      const index = draft.order.indexOf(view.selected);
      const indent = draft.indents[view.selected];
      edit.append(
        button('↑', 'up', { label: 'Move up', disabled: index < 1 }),
        button('↓', 'down', { label: 'Move down', disabled: index >= draft.order.length - 1 }),
        button('←', 'unindent', { label: 'Unindent', disabled: indent < 1 }),
        button('→', 'indent', { label: 'Indent', disabled: indent >= 4 }),
        button('Remove', 'remove')
      );
      board.append(edit);
    }
    const workspace = el('div', 'pp-workspace');
    workspace.append(tray, board);
    view.panel.append(workspace);
  }

  function drawGap(view) {
    const { exercise, draft } = view;
    const code = el('div', 'pp-gap-code');
    code.append(el('pre', null, exercise.beforeGap));
    const row = el('label', 'pp-gap-label', 'Missing condition');
    const input = el('input', 'pp-gap');
    input.type = 'text';
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.spellcheck = false;
    input.setAttribute('autocorrect', 'off');
    input.maxLength = M.gapLimit;
    input.placeholder = 'Write a comparison';
    input.value = draft.gap;
    input.addEventListener('input', () => {
      commit(view, M.change(exercise, view.draft, { type: 'gap', value: input.value }));
      text(view.saveNote, view.saveBlocked ? 'This device could not save the draft.' : '');
      updateButtons(view);
    });
    row.append(input);
    const help = el('div', 'pp-symbols');
    help.setAttribute('role', 'group');
    help.setAttribute('aria-label', 'Comparison keys');
    for (const symbol of M.gapKeys) {
      const key = button(symbol, 'symbol', { label: 'Insert ' + symbol, id: symbol });
      // On touch, retain the cursor and software keyboard when tapping punctuation.
      key.addEventListener('pointerdown', event => {
        if (document.activeElement === input) event.preventDefault();
      });
      help.append(key);
    }
    view.input = input;
    code.append(row, help, el('pre', null, '        ' + exercise.afterGap));
    view.panel.append(code);
  }

  function drawChoice(view) {
    const section = el('div', 'pp-preview');
    const line = el('p', 'pp-subtle', 'Place this line: ');
    line.append(el('code', null, 'seen[weight] = i'));
    const choices = el('div', 'pp-row pp-exercises');
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', 'Where to remember the current crate');
    for (const option of view.exercise.choices) choices.append(button(option.label, 'choice', {
      id: option.id, pressed: view.draft.choice === option.id
    }));
    view.preview = el('pre');
    section.append(line, choices, view.preview);
    view.panel.append(section);
  }

  function draw(view, focusAction) {
    const { exercise, panel } = view;
    if (!exercise) return;
    panel.replaceChildren();
    view.input = null;
    view.preview = null;

    const bar = el('div', 'pp-top');
    const heading = el('div');
    heading.append(el('p', 'pp-eyebrow', starterDrill(view) ? 'Practice only' : 'Assisted practice'),
      el('h3', null, exercise.title || (exercise.mode === 'gap' ? 'Fill the gap' : getPracticeChallenge(exercise).title)));
    const write = button('Write Python', 'write');
    heading.lastElementChild.tabIndex = -1;
    heading.lastElementChild.dataset.ppTitle = '';
    bar.append(heading, write);
    panel.append(bar);
    if (exercise.mode === 'tiles' && !sameStarter(view)) {
      const group = el('div', 'pp-row pp-exercises');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', 'Practice challenges');
      for (const id of M.challengeIds) {
        const challenge = findChallenge(id);
        if (challenge) group.append(button(challenge.title, 'exercise', { id, pressed: exercise.id === id }));
      }
      panel.append(group);
    } else if (exercise.mode === 'gap') {
      panel.append(button('Back to code pieces', 'exercise', { id: 'contains-duplicate' }));
    }
    if (starterDrill(view)) {
      panel.append(button('Back to Two Sum', 'exercise', { id: STARTER }),
        el('p', 'pp-subtle', 'This practice does not award city supplies or interview mastery.'));
    }
    if (sameStarter(view)) panel.append(el('p', 'pp-subtle', CITY_BRIEF));
    panel.append(el('p', 'pp-prompt', exercise.prompt || getPracticeChallenge(exercise).prompt));
    if (exercise.think) panel.append(el('p', 'pp-think', exercise.think));
    const actions = el('div', 'pp-row pp-run code-action-row');
    actions.setAttribute('role', 'group');
    actions.setAttribute('aria-label', 'Run assembled Python');
    actions.append(button('Run examples', 'run'), button('Check solution', 'check', { style: 'pp-button pp-primary' }));
    panel.append(actions);
    const result = el('div', 'pp-result');
    view.runNote = el('p', 'pp-subtle pp-run-note');
    view.saveNote = el('p', 'pp-subtle', view.saveBlocked ? 'This device could not save the draft.' : '');
    view.notice = el('div', 'pp-notice');
    view.notice.setAttribute('role', 'status');
    view.notice.setAttribute('aria-atomic', 'true');
    setNotice(view, view.noticeValue, view.noticeTone);
    view.follow = button(sameStarter(view) ? 'Try one missing step' : 'Fill the gap', 'exercise', {
      id: exercise.followUp, style: sameStarter(view) ? 'pp-button' : 'pp-button pp-primary'
    });
    view.follow.hidden = !followReady(view);
    view.build = button('Choose your first building', 'build', { style: 'pp-button pp-primary' });
    view.build.hidden = !buildReady(view);
    result.append(view.runNote, view.notice, view.saveNote, view.build, view.follow);
    panel.append(result);
    if (exercise.mode === 'tiles') drawAssembly(view);
    else if (exercise.mode === 'choice') drawChoice(view);
    else drawGap(view);
    const footer = el('div', 'pp-footer');
    if (exercise.mode !== 'choice') {
      const details = el('details', 'pp-preview');
      details.append(el('summary', null, 'View assembled Python'));
      view.preview = el('pre');
      details.append(view.preview);
      footer.append(details);
    }
    footer.append(button('Reset this exercise', 'confirm-reset', { style: 'pp-button pp-quiet' }));
    panel.append(footer);
    updateButtons(view);
    if (focusAction) panel.querySelector('[data-pp-action="' + focusAction + '"]:not(:disabled)')?.focus({ preventScroll: true });
  }

  async function run(view, includePrivate) {
    if (!view.exercise || view.busy || runtimeStatus() !== 'ready' || !M.ready(view.exercise, view.draft)) return;
    const challenge = getPracticeChallenge(view.exercise);
    const source = M.code(view.exercise, view.draft);
    if (!challenge || typeof judge !== 'function') return;
    const ticket = ++view.ticket;
    const currentRun = () => active === view && view.panel.isConnected && view.ticket === ticket && liveChallenge()?.id === view.parent.id;
    view.busy = true;
    view.passed = false;
    if (view.follow) view.follow.hidden = true;
    setNotice(view, 'Running Python…');
    updateButtons(view);
    try {
      const visible = M.verdict(await judge(challenge, source, challenge.public), challenge.public.length, false);
      if (!currentRun()) return;
      if (visible.kind === 'fail') {
        const failure = visible.failed[0];
        setNotice(view, 'Example ' + (failure.index + 1) + ' · Expected ' + failure.expected + '. Got ' + (failure.error || failure.actual) + '.', 'fail');
      } else if (visible.kind !== 'pass') {
        setNotice(view, visible.detail || 'Python did not finish the examples. Try again.', 'fail');
      } else if (!includePrivate) {
        setNotice(view, 'Examples passed. Check the solution when you’re ready.', 'pass');
      } else {
        const checked = M.verdict(await judge(challenge, source, challenge.hidden), challenge.hidden.length, true);
        if (!currentRun()) return;
        if (checked.kind === 'pass') {
          view.passed = true;
          const loop = construction();
          if (sameStarter(view) && loop?.currentView() === 'challenge') {
            loop.completeAssistedStarter(city()?.state, city()?.world, challenge);
          }
          const offered = buildReady(view);
          view.build.hidden = !offered;
          setNotice(view, starterDrill(view)
            ? 'All checks passed. Looking first means only earlier crates can match.'
            : offered
              ? 'Supply order filled. Choose your first building. This was an assisted pass.'
              : 'Assisted practice complete. All Python tests passed.', 'pass');
          if (view.follow && view.exercise.followUp) view.follow.hidden = false;
        } else {
          setNotice(view, checked.kind === 'fail'
            ? 'Examples passed, but another test failed. Check an edge case and try again.'
            : checked.detail || 'Python did not finish all the tests. Try again.', 'fail');
        }
      }
    } catch {
      if (currentRun()) setNotice(view, 'Python could not complete this run. Try again.', 'fail');
    } finally {
      if (currentRun()) { view.busy = false; updateButtons(view); }
    }
  }

  function handleClick(view, event) {
    const control = event.target.closest('button[data-pp-action]');
    if (!control || control.disabled) return;
    const { ppAction: action, ppId: id, ppIndex: index } = control.dataset;
    if (action === 'approach-open') return showApproach(view, view.parent.id);
    if (action === 'approach-close') return closeApproach(view);
    if (action === 'scratch-open') return openScratchProblem(view);
    if (action === 'scratch-resume') {
      const problem = H?.resume(storage('localStorage'));
      if (problem?.id === id) return openScratchProblem(view, problem);
      return addScratchEntry(view);
    }
    if (action === 'scratch-select') {
      const problem = H?.problems.find(option => option.id === id);
      if (problem && view.scratchRound) return openScratchProblem(view, problem);
    }
    if (action === 'scratch-check') return void checkScratch(view);
    if (action === 'think-open') return showThinkFirst(view);
    const round = view.thinkRound;
    if (action === 'think-next' && round) return showThinkFirst(view, { index: round.index + 1 });
    if (action === 'think-reveal' && round) return showThinkFirst(view, { ...round, revealed: true }, 'choices');
    if (action === 'think-answer' && round?.revealed && round.answer == null
        && A.variants[round.index]?.choices.some(choice => choice[0] === id)) {
      H?.begin(storage('localStorage'));
      return showThinkFirst(view, { ...round, answer: id }, 'feedback');
    }
    if (action === 'approach-prompt') return showApproach(view, id);
    if (action === 'approach-reveal') {
      const prompt = approachFor(view.approachId);
      if (view !== active || !prompt?.revealFirst || view.approachId !== view.parent.id) return;
      if (A.expose(state, prompt.id)) persist(false);
      return showApproach(view, prompt.id, 'choices');
    }
    if (action === 'approach-write' || action === 'approach-assemble') {
      const prompt = approachFor(view.approachId);
      const optionalWrite = action === 'approach-write' && prompt?.revealFirst;
      if (view !== active || view.approachId !== view.parent.id || (!optionalWrite && A?.answer(state, view.approachId) == null)) return;
      if (action === 'approach-write') {
        closeApproach(view, false);
        view.editor.focus();
      } else {
        const exercise = M.get(view.parent.id);
        if (exercise?.mode !== 'tiles') return;
        closeApproach(view, false);
        start(view, exercise);
        view.panel.querySelector('[data-pp-title]')?.focus();
      }
      return;
    }
    if (action === 'approach-answer') {
      if (view !== active || !approachFor(view.approachId) || !A.choose(state, view.approachId, id)) return;
      persist(false);
      showApproach(view, view.approachId, false);
      view.approach.querySelector('[role="status"]').focus();
      return;
    }
    if (action === 'open') {
      start(view, M.get(view.parent.id) || M.get(M.challengeIds[0]));
      view.panel.querySelector('[data-pp-title]')?.focus({ preventScroll: true });
      return;
    }
    if (!view.exercise) return;
    if (action === 'write') return close(view);
    if (action === 'build') return construction()?.openStarterBuild(city()?.state, city()?.world);
    if (action === 'exercise') {
      start(view, M.get(id));
      view.panel.querySelector('[data-pp-title]')?.focus({ preventScroll: true });
      return;
    }
    if (action === 'run' || action === 'check') return void run(view, action === 'check');
    if (action === 'choice') {
      if (!commit(view, M.change(view.exercise, view.draft, { type: 'choice', id }))) return;
      for (const node of view.panel.querySelectorAll('[data-pp-action="choice"]')) {
        node.setAttribute('aria-pressed', String(node.dataset.ppId === view.draft.choice));
      }
      text(view.saveNote, view.saveBlocked ? 'This device could not save the draft.' : '');
      updateButtons(view);
      return;
    }
    if (action === 'symbol') {
      const input = view.input;
      if (!input) return;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      if (M.canInsertGapKey(input.value, start, end, id)) {
        input.setRangeText(id, start, end, 'end');
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      input.focus();
      return;
    }
    if (action === 'select') {
      view.selected = view.selected === id ? null : id;
      draw(view);
      const focused = [...view.panel.querySelectorAll('[data-pp-action="select"]')].find(button => button.dataset.ppId === id);
      focused?.focus({ preventScroll: true });
      return;
    }
    if (action === 'confirm-reset') {
      const prompt = el('div', 'pp-row pp-reset');
      prompt.append(el('span', null, 'Clear only this practice draft?'), button('Clear draft', 'reset'), button('Keep it', 'cancel-reset'));
      control.replaceWith(prompt);
      prompt.querySelector('[data-pp-action="cancel-reset"]').focus();
      return;
    }
    if (action === 'cancel-reset') return draw(view, 'confirm-reset');
    if (action === 'reset' || action === 'undo') {
      if (action === 'undo' && !view.history.length) return;
      invalidate(view);
      if (action === 'undo') {
        view.draft = view.history.pop();
        view.saveBlocked = !M.save(storage('localStorage'), view.exercise, view.draft);
      } else {
        view.draft = M.fresh(view.exercise);
        view.history = [];
        view.saveBlocked = !M.clear(storage('localStorage'), view.exercise);
      }
      view.selected = null;
      return draw(view, action === 'undo' ? 'undo' : 'confirm-reset');
    }
    const tileId = view.selected;
    if (!tileId) return;
    const delta = ['up', 'unindent'].includes(action) ? -1 : 1;
    const kind = action === 'up' || action === 'down' ? 'move' : action === 'unindent' ? 'indent' : action;
    const changed = commit(view, M.change(view.exercise, view.draft, { type: kind, id: tileId, delta, index: Number(index) }));
    if (changed) {
      if (action === 'put' || action === 'remove') view.selected = null;
      draw(view, action === 'put' || action === 'remove' ? null : action);
      const focus = action === 'put'
        ? view.panel.querySelector('[data-pp-tile], [data-pp-action="run"]:not(:disabled)')
        : action === 'remove' ? view.panel.querySelector('[data-pp-tile="' + tileId + '"]')
          : view.panel.querySelector('[data-pp-action="' + action + '"]:not(:disabled), [data-pp-piece="' + tileId + '"]');
      focus?.focus({ preventScroll: true });
    }
  }

  function mount() {
    scheduled = false;
    const editor = document.querySelector('#challengeTab #editor');
    const card = editor?.closest('.challenge');
    const parent = liveChallenge();
    if (!card || !parent) return;
    if (active?.editor === editor && active.parent.id === parent.id && active.panel.isConnected) {
      addScratchEntry(active);
      updateScratch(active);
      updateButtons(active);
      return;
    }
    const previous = active?.parent.id === parent.id ? active : null;
    if (active?.editor === editor) {
      active.panel.remove();
      active.approach.remove();
      active.switcher.remove();
      card.classList.remove('pp-active', 'pp-approach-active');
    }
    const panel = el('section', 'pp-panel');
    panel.dataset.phonePractice = '';
    panel.setAttribute('aria-label', 'Phone Python practice');
    panel.hidden = true;
    const approach = el('section', 'pp-panel');
    approach.dataset.approachPractice = '';
    approach.setAttribute('aria-label', 'Approach practice');
    approach.hidden = true;
    const switcher = el('div', 'pp-switch');
    const prompt = approachFor(parent.id);
    if (prompt) switcher.append(button(approachLabel(prompt), 'approach-open'));
    if (A?.variants.length) switcher.append(button('Think first', 'think-open'));
    const hasTiles = M.get(parent.id)?.mode === 'tiles';
    switcher.append(button(hasTiles ? 'Assemble' : 'Practice library', 'open', { style: 'pp-button pp-primary' }),
      el('span', 'pp-subtle', hasTiles
        ? (parent.id === STARTER ? CITY_BRIEF : 'Practice with code pieces instead of typing every line.')
        : 'Try code pieces on separate practice problems. This does not switch your current mission.'));
    const view = { parent, editor, card, panel, approach, switcher, ticket: 0, noticeValue: '', noticeTone: '', busy: false };
    active = view;
    panel.addEventListener('click', event => handleClick(view, event));
    switcher.addEventListener('click', event => handleClick(view, event));
    approach.addEventListener('click', event => handleClick(view, event));
    card.prepend(switcher, panel, approach);
    addScratchEntry(view);
    const route = readRoute();
    if (previous?.scratchRound) showScratch(view, previous.scratchRound, false);
    else if (previous?.thinkRound) showThinkFirst(view, previous.thinkRound, false);
    else if (previous?.approachId) showApproach(view, previous.approachId, false);
    else if (previous?.exercise) {
      // A readiness or layout render can replace the card while storage is disabled.
      start(view, previous.exercise);
      view.draft = previous.draft;
      view.history = previous.history;
      view.selected = previous.selected;
      view.passed = previous.passed;
      view.saveBlocked = previous.saveBlocked;
      if (!previous.busy) setNotice(view, previous.noticeValue, previous.noticeTone);
      draw(view);
    } else if (route?.parent === parent.id) start(view, M.get(route.exercise));
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(mount);
  }
  function boot() {
    mount();
    const challenge = document.querySelector('#challengeTab');
    if (challenge) new MutationObserver(schedule).observe(challenge, { childList: true, subtree: true });
    // Runtime messages outside Challenge can change availability without replacing the editor.
    const runtime = document.querySelector('#pythonStatus');
    if (runtime) new MutationObserver(schedule).observe(runtime, { childList: true, subtree: true, attributes: true });
    document.addEventListener('visibilitychange', schedule);
    window.addEventListener('pageshow', schedule);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
