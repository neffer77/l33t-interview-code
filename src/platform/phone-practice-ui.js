// Only the current scored mission can use the shared submission path.
// The separate practice library and starter drill never submit a City solve.
(() => {
  'use strict';
  const M = window.CodeopolisPhonePractice;
  const A = window.CodeopolisApproachPractice;
  const H = A?.scratch;
  const T = A?.dispatchTransfer;
  const U = A?.heldOutTransfer;
  const R = A?.missedOperations;
  const drills = {
    stack: { id: 'valid-parens', label: 'Stack operations', choices: 'stackChoice', trace: 'stackTrace', model: A?.stackOps, leadRetry: true, singleRetry: true },
    finalStack: { id: 'valid-parens', label: 'Final stack check', practiceLabel: 'Predict the final stack check',
      choices: 'finalStackChoice', trace: 'finalStackTrace', model: A?.finalStackOps, codingNav: true, leadRetry: true },
    dictionary: { id: 'two-sum', label: 'Dictionary operations', choices: 'dictionaryChoice', trace: 'dictionaryTrace', model: A?.dictionaryOps, codingNav: true },
    set: { id: 'contains-duplicate', label: 'Set operations', choices: 'setChoice', trace: 'setTrace', model: A?.setOps, codingNav: true },
    queue: { id: 'level-order', label: 'Queue operations', choices: 'queueChoice', trace: 'queueTrace', model: A?.queueOps, codingNav: true },
    recursion: { id: 'max-depth-tree', label: 'Recursive calls', choices: 'recursionChoice', trace: 'recursionTrace', model: A?.recursionOps, codingNav: true },
    shelf: { id: 'binary-search', label: 'Inclusive shelf binary search operations', practiceLabel: 'Practice shelf binary search operations', choices: 'shelfChoice', trace: 'shelfTrace', model: A?.shelfOps, codingNav: true, leadRetry: true, revealFirst: true },
    stock: { id: 'max-profit', label: 'Earlier-price running minimum operations', practiceLabel: 'Practice running minimum operations', choices: 'stockChoice', trace: 'stockTrace', model: A?.stockOps, codingNav: true, leadRetry: true, revealFirst: true },
    anagram: { id: 'valid-anagram', label: 'Signed character frequency operations', practiceLabel: 'Practice signed frequency operations', choices: 'anagramChoice', trace: 'anagramTrace', model: A?.anagramOps, codingNav: true, leadRetry: true, revealFirst: true },
    insert: { id: 'search-insert', label: 'Lower-bound insertion operations', practiceLabel: 'Practice lower-bound insertion operations', choices: 'insertChoice', trace: 'insertTrace', model: A?.insertOps, codingNav: true, leadRetry: true, revealFirst: true },
    minimum: { id: 'find-min-rotated', label: 'Minimum-boundary binary search operations', practiceLabel: 'Practice minimum-boundary binary search operations', choices: 'minimumChoice', trace: 'minimumTrace', model: A?.minimumOps, codingNav: true, leadRetry: true, revealFirst: true },
    histogram: { id: 'largest-rectangle', label: 'Monotonic histogram stack operations', practiceLabel: 'Practice monotonic histogram stack operations', choices: 'histogramChoice', trace: 'histogramTrace', model: A?.histogramOps, codingNav: true, leadRetry: true, revealFirst: true },
    lastStone: { id: 'last-stone', label: 'Heap smash operations', practiceLabel: 'Practice heap smash operations', choices: 'lastStoneChoice', trace: 'lastStoneTrace', model: A?.lastStoneOps, codingNav: true, leadRetry: true, revealFirst: true },
    middleList: { id: 'middle-list', label: 'Fast and slow pointer operations', practiceLabel: 'Practice fast and slow pointer operations', choices: 'middleListChoice', trace: 'middleListTrace', model: A?.middleListOps, codingNav: true, leadRetry: true, revealFirst: true },
    reverseList: { id: 'reverse-list', label: 'Linked list reversal operations', practiceLabel: 'Practice linked list reversal operations', choices: 'reverseListChoice', trace: 'reverseListTrace', model: A?.reverseListOps, codingNav: true, leadRetry: true, revealFirst: true },
    mergeLists: { id: 'merge-two-lists', label: 'Linked list merge operations', practiceLabel: 'Practice linked list merge operations', choices: 'mergeListsChoice', trace: 'mergeListsTrace', model: A?.mergeListsOps, codingNav: true, leadRetry: true, revealFirst: true },
    redundant: { id: 'redundant-connection', label: 'Union Find operations', practiceLabel: 'Practice Union Find operations', choices: 'redundantChoice', trace: 'redundantTrace', model: A?.redundantOps, codingNav: true, leadRetry: true, revealFirst: true },
    components: { id: 'connected-components', label: 'Connected component DFS operations', practiceLabel: 'Practice connected component DFS operations', choices: 'componentsChoice', trace: 'componentsTrace', model: A?.componentsOps, codingNav: true, leadRetry: true, revealFirst: true },
    sameTree: { id: 'same-tree', label: 'Tree equality operations', practiceLabel: 'Practice tree equality operations', choices: 'sameTreeChoice', trace: 'sameTreeTrace', model: A?.sameTreeOps, codingNav: true, leadRetry: true, revealFirst: true },
    invertTree: { id: 'invert-tree', label: 'Tree mirror operations', practiceLabel: 'Practice tree mirror operations', choices: 'invertTreeChoice', trace: 'invertTreeTrace', model: A?.invertTreeOps, codingNav: true, leadRetry: true, revealFirst: true },
    validateBst: { id: 'validate-bst', label: 'BST inherited-bound operations', practiceLabel: 'Practice BST inherited-bound operations', choices: 'validateBstChoice', trace: 'validateBstTrace', model: A?.validateBstOps, codingNav: true, leadRetry: true, revealFirst: true },
    kthBst: { id: 'kth-smallest-bst', label: 'BST inorder stack operations', practiceLabel: 'Practice BST inorder stack operations', choices: 'kthBstChoice', trace: 'kthBstTrace', model: A?.kthBstOps, codingNav: true, leadRetry: true, revealFirst: true },
    lca: { id: 'lca-bst', label: 'BST ancestor node-walk operations', practiceLabel: 'Practice BST ancestor node-walk operations', choices: 'lcaChoice', trace: 'lcaTrace', model: A?.lcaOps, codingNav: true, leadRetry: true, revealFirst: true },
    subsets: { id: 'subsets', label: 'Subsets include/exclude operations', choices: 'subsetsChoice', trace: 'subsetsTrace', model: A?.subsetsOps, codingNav: true, leadRetry: true, revealFirst: true },
    validPalindrome: { id: 'valid-palindrome', label: 'Valid Palindrome pointer operations', choices: 'palindromeChoice', trace: 'palindromeTrace', model: A?.palindromeOps, codingNav: true, leadRetry: true, revealFirst: true },
    topKFrequent: { id: 'top-k-frequent', label: 'Top K Frequent heap operations', choices: 'topKChoice', trace: 'topKTrace', model: A?.topKOps, codingNav: true, leadRetry: true, revealFirst: true },
    combinationSum: { id: 'combination-sum', label: 'Combination Sum backtracking operations', choices: 'comboChoice', trace: 'comboTrace', model: A?.comboOps, codingNav: true, leadRetry: true, revealFirst: true },
    kthLargest: { id: 'kth-largest', label: 'Kth Largest heap operations', choices: 'kthChoice', trace: 'kthTrace', model: A?.kthOps, codingNav: true, leadRetry: true, revealFirst: true },
    meetingRooms: { id: 'meeting-rooms', label: 'Meeting Rooms interval operations', choices: 'meetingChoice', trace: 'meetingTrace', model: A?.meetingOps, codingNav: true, leadRetry: true, revealFirst: true },
    oranges: { id: 'rotting-oranges', label: 'Rotting Oranges BFS wave operations', choices: 'orangesChoice', trace: 'orangesTrace', model: A?.orangesOps, codingNav: true, leadRetry: true, revealFirst: true },
    minPath: { id: 'min-path-sum', label: 'Minimum path rolling cost operations', choices: 'minPathChoice', trace: 'minPathTrace', model: A?.minPathOps, codingNav: true, leadRetry: true, revealFirst: true },
    partitionSubset: { id: 'partition-subset', label: 'Partition reachable sums operations', choices: 'partitionChoice', trace: 'partitionTrace', model: A?.partitionOps, codingNav: true, leadRetry: true, revealFirst: true },
    lis: { id: 'lis', label: 'LIS smallest tails operations', choices: 'lisChoice', trace: 'lisTrace', model: A?.lisOps, codingNav: true, leadRetry: true, revealFirst: true },
    uniquePaths: { id: 'unique-paths', label: 'Unique Paths rolling row operations', choices: 'pathsChoice', trace: 'pathsTrace', model: A?.pathsOps, codingNav: true, leadRetry: true, revealFirst: true },
    decodeWays: { id: 'decode-ways', label: 'Decode Ways rolling DP operations', choices: 'decodeChoice', trace: 'decodeTrace', model: A?.decodeOps, codingNav: true, leadRetry: true, revealFirst: true },
    jumpGame: { id: 'jump-game', label: 'Jump Game reach operations', choices: 'jumpChoice', trace: 'jumpTrace', model: A?.jumpOps, codingNav: true, leadRetry: true, revealFirst: true },
    containerWater: { id: 'container-water', label: 'Container two-pointer operations', choices: 'containerChoice', trace: 'containerTrace', model: A?.containerOps, codingNav: true, leadRetry: true, revealFirst: true },
    groupAnagrams: { id: 'group-anagrams', label: 'Anagram dictionary bucket operations', choices: 'anagramGroupChoice', trace: 'anagramGroupTrace', model: A?.anagramGroupOps, codingNav: true, leadRetry: true, revealFirst: true },
    rotated: { id: 'search-rotated', label: 'Rotated search interval operations', choices: 'rotatedChoice', trace: 'rotatedTrace', model: A?.rotatedOps, codingNav: true, leadRetry: true, revealFirst: true },
    wordSearch: { id: 'word-search', label: 'Word search backtracking operations', choices: 'wordChoice', trace: 'wordTrace', model: A?.wordOps, codingNav: true, leadRetry: true, revealFirst: true },
    robber: { id: 'house-robber', label: 'Rolling DP operations', choices: 'robberChoice', trace: 'robberTrace', model: A?.robberOps, codingNav: true, leadRetry: true, revealFirst: true },
    mergeIntervals: { id: 'merge-intervals', label: 'Interval merge operations', choices: 'mergeChoice', trace: 'mergeTrace', model: A?.mergeOps, codingNav: true, leadRetry: true, revealFirst: true },
    product: { id: 'product-except-self', label: 'Prefix and suffix operations', choices: 'productChoice', trace: 'productTrace', model: A?.productOps, codingNav: true, leadRetry: true, revealFirst: true },
    subarray: { id: 'min-subarray-len', label: 'Positive sum window operations', choices: 'subarrayChoice', trace: 'subarrayTrace', model: A?.subarrayOps, codingNav: true, leadRetry: true, revealFirst: true },
    replacement: { id: 'character-replacement', label: 'Replacement budget operations', choices: 'replaceChoice', trace: 'replaceTrace', model: A?.replaceOps, codingNav: true, leadRetry: true, revealFirst: true },
    minWindow: { id: 'min-window', label: 'Minimum window operations', choices: 'minWindowChoice', trace: 'minWindowTrace', model: A?.minWindowOps, codingNav: true, leadRetry: true, revealFirst: true },
    window: { id: 'longest-substring', label: 'Sliding window operations', choices: 'windowChoice', trace: 'windowTrace', model: A?.windowOps, codingNav: true, leadRetry: true, revealFirst: true },
    lastIndexWindow: { id: 'longest-substring', label: 'Assemble last-index dictionary operations', practiceLabel: 'Practice last-index window operations', choices: 'lastIndexWindowChoice', trace: 'lastIndexWindowTrace', model: A?.lastIndexWindowOps, codingNav: true, leadRetry: true, revealFirst: true },
    coin: { id: 'coin-change', label: 'DP table operations', practiceLabel: 'Practice DP table operations', choices: 'coinChoice', trace: 'coinTrace', model: A?.coinOps, codingNav: true, leadRetry: true, revealFirst: true },
    course: { id: 'course-schedule', label: 'Topological sort operations', choices: 'courseChoice', trace: 'courseTrace', model: A?.courseOps, codingNav: true, leadRetry: true, revealFirst: true },
    temperatures: { id: 'daily-temperatures', label: 'Monotonic stack operations', choices: 'temperaturesChoice', trace: 'temperaturesTrace', model: A?.temperaturesOps, codingNav: true, leadRetry: true, revealFirst: true },
    median: { id: 'median-stream', label: 'Two heap operations', choices: 'medianChoice', trace: 'medianTrace', model: A?.medianOps, codingNav: true, leadRetry: true, revealFirst: true },
    wildcard: { id: 'word-dictionary', label: 'Wildcard DFS', choices: 'wildcardChoice', trace: 'wildcardTrace', model: A?.wildcardOps, codingNav: true, leadRetry: true, revealFirst: true },
    trie: { id: 'trie-operations', label: 'Trie operations', choices: 'trieChoice', trace: 'trieTrace', model: A?.trieOps, codingNav: true, leadRetry: true, revealFirst: true },
    schedule: { id: 'task-scheduler', label: 'Frequency operations', choices: 'scheduleChoice', trace: 'scheduleTrace', model: A?.scheduleOps, codingNav: true, leadRetry: true, revealFirst: true },
    linked: { id: 'remove-nth', label: 'Linked list operations', choices: 'linkedChoice', trace: 'linkedTrace', model: A?.linkedOps, codingNav: true, leadRetry: true, revealFirst: true },
    heap: { id: 'k-closest', label: 'Heap operations', choices: 'heapChoice', trace: 'heapTrace', model: A?.heapOps, codingNav: true, leadRetry: true, revealFirst: true },
    threeSum: { id: 'three-sum', label: 'Pointer operations', choices: 'threeSumChoice', trace: 'threeSumTrace', model: A?.threeSumOps, codingNav: true, leadRetry: true, revealFirst: true },
    island: { id: 'num-islands', label: 'Python guards', practiceLabel: 'Practice Python guards', choices: 'islandChoice', trace: 'islandTrace', model: A?.islandOps, codingNav: true, leadRetry: true },
    islandBfs: { id: 'num-islands', label: 'Alternate BFS', practiceLabel: 'Practice alternate BFS', choices: 'islandBfsChoice', trace: 'islandBfsTrace', model: A?.islandBfsOps, codingNav: true, leadRetry: true, revealFirst: true },
  };
  if (!M) return;

  const ROUTE = 'codeopolis.phonePractice.route';
  const STARTER = 'two-sum';
  const MOCK_ASSEMBLE = 'Assemble checks don’t count toward this timed mock.';
  const MOCK_COPIED = 'This Python draft is marked assisted and won’t count toward timed mocks.';
  const CITY_BRIEF = 'Supply order: find the two crates that fill the order. Your first pass unlocks a house or park.';
  const city = () => window.Codeopolis?.game;
  const construction = () => window.Codeopolis?.ManualConstructionLoop;
  const catalogBrief = id => window.Codeopolis?.LearningCityLoop?.catalogBrief?.(state,id);
  const approachJobBrief = id => (id === 'binary-search'
    ? construction()?.shelfJobBrief?.(state, city()?.world)
    : construction()?.activeJobBrief?.(state, city()?.world, id))||catalogBrief(id);
  const approachFor = id => A?.getForChallenge(id, approachJobBrief(id));
  const sameMission = view => view.scope === 'mission' && view.parent.id === view.exercise?.id;
  const sameStarter = view => view.scope === 'starter';
  const starterDrill = view => view.scope === 'starter-drill';
  const earnedWithTiles = () => !!city()?.state?.r4Construction?.starterAssisted;
  const starterCityReady = () => !!(city()?.world && construction()?.completeAssistedStarter
    && window.Codeopolis?.phaserCity?.catalog?.open);
  const buildReady = view => (sameStarter(view) || starterDrill(view)) && earnedWithTiles()
    && starterCityReady() && !!construction()?.starterOffer(city()?.state, city()?.world);
  const STARTER_FILLED = 'Supply order filled. Choose your first building. No Daily Quest credit for this assisted starter.';
  const STARTER_WAIT = 'Python passed. Waiting for City to finish loading.';
  const STARTER_RETRY = 'Python passed, but City couldn’t open. Reload, then check your assembled solution again.';
  const followReady = view => !sameMission(view) && !!view.exercise?.followUp && (view.passed || (sameStarter(view) && earnedWithTiles()));
  let active;
  let scheduled = false;
  let returnFocus = null;
  let returnFrame = 0;
  let cityBootFailed = false;
  // The page may redraw the editor while Write Python is open. Hold only
  // this session's bounded history, never write it into the saved draft.
  let pendingBoardUndo = null;
  const unsavedScratch = new Map();
  // Remember this input preference only for this page visit. A Library board
  // can share an exercise ID with a scored mission without sharing its mode.
  const quickAppendBoards = new Set();
  const boardKey = (exercise, scope) => scope + ':' + exercise.id;
  const fingerprint = view => M.acceptedFingerprint(view.exercise, view.draft, view.scope);
  const isAccepted = view => !!view.exercise && !!view.accepted && view.accepted === fingerprint(view);
  // Practice-only boards do not have a reward ledger. Remember their first
  // successful check for the lifetime of the tab, including a reload.
  const celebratedBoards = new Set();
  function firstPracticeAcceptance(view) {
    const key = 'codeopolis.phonePractice.celebrated.' + boardKey(view.exercise, view.scope);
    if (celebratedBoards.has(key)) return false;
    celebratedBoards.add(key);
    try {
      const store = storage('sessionStorage');
      if (store?.getItem(key)) return false;
      store?.setItem(key, '1');
    } catch { /* memory fallback remains authoritative for this page */ }
    return true;
  }
  function acceptBoard(view, first) {
    const identity = fingerprint(view);
    if (!identity) return;
    const fresh = !isAccepted(view);
    view.accepted = identity;
    const quality = state.quality || {};
    if (!M.canCelebrateAcceptance({newAcceptance: fresh, first,
      reducedMotion: quality.reducedMotion === true || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
      celebrations: quality.celebrations})) return;
    // Render only on the transition, not in draw/updateButtons. The burst is
    // decorative, never steals focus or intercepts a touch, and self-cleans.
    const row = view.panel.querySelector('.pp-run');
    if (!row) return;
    const confetti = el('span', 'pp-accept-confetti');
    confetti.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 12; i++) {
      const piece = el('i');
      piece.style.setProperty('--pp-flight-x', ((i % 6) * 12 - 30) + 'px');
      piece.style.setProperty('--pp-flight-y', (-18 - (i % 3) * 18) + 'px');
      piece.style.setProperty('--pp-spin', ((i % 4) * 80 - 120) + 'deg');
      confetti.append(piece);
    }
    row.append(confetti);
    setTimeout(() => confetti.remove(), 1000);
  }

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
      if (view?.exercise) store?.setItem(ROUTE, JSON.stringify({ parent: view.parent.id, exercise: view.exercise.id, library: view.scope === 'library' }));
      else if (view?.prep) store?.setItem(ROUTE, JSON.stringify({parent: view.parent.id, context: view.prepContext, prep: view.prep}));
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
  function missionRewardText(challenge) {
    // Same solved-ID gate as an assisted replay in submitCode. The resource
    // name comes from the shared reward resolver, not an estimate of payout.
    if (state.solved.includes(challenge.id)) return 'No new first-solve reward on replay.';
    const resources = window.Codeopolis?.ConceptResources;
    const resourceId = resources?.conceptKey({ challenge });
    const label = resources?.RESOURCE_DEFS?.[resourceId]?.name || 'a reward';
    return 'First pass can earn ' + label + ' for your city.';
  }
  function syncNeighborhoodBrief(view) {
    const job = construction()?.activeJobBrief?.(state, city()?.world, view.parent.id);
    const label = job && 'City job: ' + job;

    // Update only this line when the City changes, without replacing the
    // editor, focus, or a partly assembled board.
    const typed = view.card.querySelector('[data-code-city-job]');
    if (!label) typed?.remove();
    else if (typed) text(typed, label);
    else {
      const brief = el('p', 'muted', label);
      brief.dataset.codeCityJob = '';
      if (view.parent.id === 'binary-search') brief.dataset.shelfJob = '';
      view.card.querySelector(':scope > h3')?.after(brief);
    }

    const assembled = view.panel.querySelector('[data-pp-city-job]');
    if (!label || !sameMission(view)) assembled?.remove();
    else if (assembled) text(assembled, label);
    else if (view.missionReward?.isConnected) {
      const brief = el('p', 'pp-subtle', label);
      brief.dataset.ppCityJob = '';
      view.missionReward.before(brief);
    }
  }

  function syncPaidStarter(view) {
    const owned = construction()?.paidStarterOffer?.(city()?.state, city()?.world, view.parent.id);
    const control = view.paidStarter;
    const available = !!(owned?.def?.name && city() && window.Codeopolis?.phaserCity?.catalog);
    if (control.hidden === available) control.hidden = !available;
    if (!available) return;
    control.dataset.ppId = owned.id;
    text(control, 'Place your paid ' + owned.def.name);
  }

  function mockScoring(view) {
    const mock = typeof currentMock === 'function' ? currentMock() : null;
    if (!mock?.problemIds.includes(view.parent.id)) return null;
    return { copied: typeof state.assemblyEditorSources?.[view.parent.id] === 'string' };
  }

  function syncMockScoring(view) {
    const mock = mockScoring(view);
    view.mockEntry.hidden = !mock;
    text(view.mockEntry, mock
      ? MOCK_ASSEMBLE + ' ' + (mock.copied ? MOCK_COPIED : 'For mock credit, submit your own Python here.')
      : '');
    if (mock) view.openPractice.setAttribute('aria-describedby', view.mockEntry.id);
    else view.openPractice.removeAttribute('aria-describedby');
    if (view.mockBoard) {
      view.mockBoard.hidden = !mock;
      text(view.mockBoard, mock ? MOCK_ASSEMBLE + (mock.copied ? ' ' + MOCK_COPIED : '') : '');
      if (mock) view.writeControl.setAttribute('aria-describedby', view.mockBoard.id);
      else view.writeControl.removeAttribute('aria-describedby');
    }
    if (view.writeControl) {
      const backOnly = view.scope === 'library' && M.get(view.parent.id)?.library;
      view.writeControl.dataset.ppAction = mock ? 'mock-python' : backOnly ? 'back-code' : 'write';
      text(view.writeControl, mock ? (mock.copied ? 'Back to Python' : 'Back to mock Python')
        : backOnly ? 'Back to Code' : 'Write Python');
    }
  }

  function updateButtons(view) {
    syncMockScoring(view);
    syncNeighborhoodBrief(view);
    syncPaidStarter(view);
    if (!view.exercise) return;
    const starterOfferOpen = buildReady(view);
    if (view.build) view.build.hidden = !starterOfferOpen;
    if (view.starterReceipt) {
      // The durable City grant is not a verdict for the current draft.
      view.starterReceipt.hidden = !earnedWithTiles() || (view.passed && starterOfferOpen);
    }
    if (view.follow) view.follow.hidden = view.busy || !followReady(view);
    const ready = M.ready(view.exercise, view.draft);
    const status = runtimeStatus();
    const disabled = view.busy || status !== 'ready' || !ready;
    const accepted = isAccepted(view);
    const check = view.panel.querySelector('[data-pp-action="check"]');
    const run = view.panel.querySelector('[data-pp-action="run"]');
    if (run) run.disabled = disabled || accepted;
    if (check) {
      check.disabled = disabled || accepted;
      check.classList.toggle('pp-accepted', accepted);
      check.classList.toggle('pp-primary', !accepted);
      text(check, accepted ? '✓ Solution accepted' : 'Check solution');
    }
    if (view.cityReturn) view.cityReturn.hidden = !(accepted && sameMission(view));
    if (view.preview) text(view.preview, M.code(view.exercise, view.draft));
    paintNotice(view);
    if (view.missionReward) text(view.missionReward, missionRewardText(view.parent));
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
    paintNotice(view);
  }

  function paintNotice(view) {
    if (!view.notice) return;
    const { noticeTone: tone, noticeValue: message } = view;
    view.notice.className = 'pp-notice' + (tone ? ' pp-notice--' + tone : '');
    const unscored = tone === 'pass' && view.passed && mockScoring(view);
    text(view.notice, unscored ? message + ' This check did not score the mock.' : message);
  }
  function invalidate(view) {
    view.ticket += 1;
    view.missionRun = null;
    view.missionReceipt = null;
    view.busy = false;
    view.passed = false;
    view.accepted = null;
    view.panel.querySelector('.pp-accept-confetti')?.remove();
    view.starterWaiting = false;
    setNotice(view, '');
  }
  function commit(view, draft) {
    if (JSON.stringify(view.draft) === JSON.stringify(draft)) return false;
    view.history = [...view.history.slice(-19), view.draft];
    view.draft = draft;
    invalidate(view);
    view.saveBlocked = !M.save(storage('localStorage'), view.exercise, draft, view.scope);
    return true;
  }

  function start(view, exercise, library) {
    const scope = M.resolveRoute(exercise, view.parent.id, library);
    if (!scope || !getPracticeChallenge(exercise)) return;
    invalidate(view);
    view.scope = scope;
    view.transferConfirm = false;
    view.exercise = exercise;
    view.draft = M.load(storage('localStorage'), exercise, scope);
    view.history = [];
    if (pendingBoardUndo?.parent === view.parent.id && pendingBoardUndo.exercise === exercise
        && pendingBoardUndo.scope === scope) {
      // Do not apply an old undo stack to a draft that changed elsewhere.
      if (pendingBoardUndo.snapshot === JSON.stringify(view.draft)) view.history = pendingBoardUndo.history;
      pendingBoardUndo = null;
    }
    view.selected = null;
    view.quickAppend = exercise.mode === 'tiles' && quickAppendBoards.has(boardKey(exercise, scope));
    view.saveBlocked = false;
    view.panel.hidden = false;
    view.switcher.hidden = true;
    view.card.classList.add('pp-active');
    writeRoute(view);
    draw(view, null, false);
  }
  function close(view, focusEditor = true) {
    invalidate(view);
    view.exercise = null;
    view.transferConfirm = false;
    view.scope = null;
    view.panel.hidden = true;
    view.card.classList.remove('pp-active');
    view.switcher.hidden = false;
    writeRoute(null);
    syncMockScoring(view);
    const target = focusEditor ? view.editor : view.switcher.querySelector('[data-pp-action="open"]');
    target?.focus({ preventScroll: true });
  }
  function canCarryDraft(view) {
    // The separate Library, even when it shows this ID, is not this mission.
    return (sameMission(view) || sameStarter(view)) && view.exercise?.mode === 'tiles'
      && view.draft.order.length > 0 && view.parent.id === liveChallenge()?.id && view.editor.isConnected;
  }
  function applyEditorPlan(view,plan) {
    if(!plan||view!==active||view.parent.id!==liveChallenge()?.id||!view.editor.isConnected)return false;
    const id=view.parent.id,keys=['attempts','assemblyEditorSources','assemblyTypedBackups'];
    const prior=keys.map(key=>[key,Object.hasOwn(state,key),state[key]]);
    // Write one durable save containing all three parts before touching the
    // visible editor. A storage failure leaves the prior typed draft intact.
    state.attempts={...state.attempts,[id]:plan.draft};
    state.assemblyEditorSources={...state.assemblyEditorSources,[id]:plan.source};
    state.assemblyTypedBackups={...state.assemblyTypedBackups,[id]:plan.backups};
    try{persist(false)}catch{
      for(const [key,had,value] of prior)if(had)state[key]=value;else delete state[key];
      return false;
    }
    view.editor.value=plan.draft;
    // Existing input handling owns typed judge cancellation, neighborhood
    // draft tracking and editor syntax updates. Do not bypass it.
    view.editor.dispatchEvent(new Event('input',{bubbles:true}));
    return true;
  }

  function syncEditorRecovery(view) {
    const region=view.recovery;
    if(!region)return;
    const id=view.parent.id,backups=M.editorBackups(state,id),assisted=typeof state.assemblyEditorSources?.[id]==='string';
    const mock=!!mockScoring(view),key=JSON.stringify([backups,assisted,mock]);
    if(view.recoveryKey===key)return;
    view.recoveryKey=key;view.recoveryCopies=backups;
    region.replaceChildren();region.hidden=!assisted&&!backups.length;
    if(region.hidden)return;
    if(assisted&&!mock)region.append(el('p','pp-subtle','Assemble-assisted Python. Editing or restoring a draft does not count as independent work.'));
    if(backups.length){
      const label=el('p','pp-subtle','Previous typed drafts saved for this mission (last '+M.editorBackupLimit+').');
      region.append(label,button('Restore previous typed draft','restore-typed',{id:'0'}));
      if(backups.length>1){
        const versions=el('details','pp-preview');
        versions.append(el('summary',null,'Older typed drafts'));
        for(let i=1;i<backups.length;i++){
          const preview=(backups[i].split('\n').find((line,j)=>j>0&&line.trim())||backups[i]||'(blank draft)').trim().slice(0,72);
          versions.append(el('p','pp-subtle',preview),button('Restore typed draft '+(i+1),'restore-typed',{id:String(i)}));
        }
        region.append(versions);
      }
    }
  }
  function restoreTyped(view,index){
    if(view.exercise||view.prep||view.scratchRound||view.switcher.hidden||!Number.isInteger(index))return;
    const draft=view.recoveryCopies?.[index],current=M.editorBackups(state,view.parent.id);
    if(typeof draft!=='string'||current[index]!==draft)return syncEditorRecovery(view);
    const plan=M.editorPlan(state,view.parent.id,view.parent.starter,view.editor.value,{restore:draft});
    if(!applyEditorPlan(view,plan)){
      const note=el('p','pp-notice pp-notice--fail','This device could not save the restored draft. Your editor is unchanged.');
      note.setAttribute('role','status');view.recovery.append(note);return;
    }
    syncEditorRecovery(view);view.editor.focus({preventScroll:true});
  }

  function writePython(view, replace = false, carry = true) {
    if (carry && canCarryDraft(view) && (!mockScoring(view) || replace)) {
      const source=M.code(view.exercise,view.draft);
      const plan=M.editorPlan(state,view.parent.id,view.parent.starter,view.editor.value,{source});
      if(!applyEditorPlan(view,plan)){
        setNotice(view,'Could not save the handoff. Your typed draft is unchanged; try again.','fail');
        return;
      }
    }
    if ((sameMission(view) || sameStarter(view)) && view.exercise?.mode === 'tiles') {
      pendingBoardUndo = view.history.length ? {
        parent: view.parent.id, exercise: view.exercise, scope: view.scope,
        snapshot: JSON.stringify(view.draft), history: view.history.slice(),
      } : null;
    }
    close(view);
    syncEditorRecovery(view);
    if (!carry) view.editor.scrollIntoView({ block: 'nearest' });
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

  let heldOutWake=null,heldOutWakeAt=null,heldOutRun=null;
  const timedMockActive=()=>typeof currentMock==='function'&&!!currentMock();
  const transferTracks=()=>U?.tracks||[U,U?.hash].filter(Boolean);
  const transferTrack=id=>transferTracks().find(track=>track.trackId===id);
  const transferAction=id=>id==='stack'?'held-out-open':'held-out-'+id+'-open';
  function addHeldOutEntry(view) {
    const deadlines=[];
    let waits=view.switcher.querySelector('.pp-held-out-waits');
    for(const track of transferTracks()){
      const isStack=track.trackId==='stack',action=transferAction(track.trackId);
      const waitAttr=isStack?'data-held-out-wait':'data-held-out-'+track.trackId+'-wait';
      const entry=view.switcher.querySelector('[data-pp-action="'+action+'"]');
      let note=view.switcher.querySelector('['+waitAttr+']');
      const gate=timedMockActive()?null:track.gate(state);
      const waiting=gate&&!gate.ready?gate.deadline:null;
      if(waiting!=null){
        deadlines.push(waiting);
        if(!waits){waits=el('div','pp-subtle pp-held-out-waits');waits.setAttribute('aria-label','Delayed practice availability');view.switcher.prepend(waits)}
        if(!note){note=el('p','pp-held-out-wait');note.setAttribute(waitAttr,'');waits.append(note)}
        text(note,(isStack?'Unseen interview challenge opens ':track.sourceName+' transfer opens ')+new Date(waiting).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'2-digit'}));
      }else note?.remove();
      if(!gate?.ready){entry?.remove();continue}
      const data=track.load(storage('localStorage'),state);
      const label=isStack?(data?.first?'Review unseen challenge result':data?'Resume unseen Python challenge':'Start unseen Python challenge')
        :(data?.first?'Review '+track.sourceName+' transfer result':data?'Resume '+track.sourceName+' transfer':'Start '+track.sourceName+' transfer');
      if(entry)text(entry,label);
      else view.switcher.insertBefore(button(label,action),view.switcher.querySelector('.pp-subtle'));
    }
    if(waits&&!deadlines.length)waits.remove();
    const waiting=deadlines.sort((a,b)=>a-b)[0]??null;
    if(heldOutWakeAt!==waiting){
      clearTimeout(heldOutWake);heldOutWakeAt=waiting;
      if(waiting!=null)heldOutWake=setTimeout(()=>{heldOutWakeAt=null;schedule()},Math.min(Math.max(1,waiting-Date.now()),2147483647));
    }
  }

  function openHeldOut(view,trackId='stack'){
    if(timedMockActive())return false;
    const track=transferTrack(trackId),gate=track?.gate(state);if(!gate?.ready)return false;
    if(heldOutRun){
      if(heldOutRun.owner===state&&heldOutRun.trial.trackId===trackId&&heldOutRun.trial.sourceAt===gate.sourceAt){
        showScratch(view,heldOutRun.trial);return true;
      }
      return false;
    }
    const data=track.open(storage('localStorage'),state);
    if(!data){
      let status=view.switcher.querySelector('[data-held-out-error]');
      if(!status){status=el('p','pp-notice');status.dataset.heldOutError='';status.setAttribute('role','status');view.switcher.append(status)}
      text(status,'Cannot open this saved challenge yet. Check your device clock or storage.');
      return false;
    }
    view.switcher.querySelector('[data-held-out-error]')?.remove();
    const passed=data.passedDraft!=null&&data.draft===data.passedDraft;
    showScratch(view,{...data,heldOut:true,trackId,problem:track.problem,notice:passed?'Current saved draft passed all Python tests.':'',tone:passed?'pass':''});
    window.Codeopolis?.events?.emit?.('held-out:changed');
    return true;
  }

  // Deliberate Progress navigation, never select a new canonical job. A
  // partial board remains saved with its own undo identity; do not carry it
  // into either Python editor or interrupt an existing pending judge.
  function resumeHeldOutFromProgress(trackId='stack'){
    const owner=state,mission=liveChallenge()?.id,gate=transferTrack(trackId)?.gate(owner);
    if(!mission||!gate?.ready||timedMockActive()||heldOutRun&&heldOutRun.trial.trackId!==trackId)return false;
    mount();
    if(!active||active.parent.id!==mission||active.busy||active.scratchRound?.busy&&!active.scratchRound.heldOut)return false;
    const shell=document.querySelector('#codeopolisIonicShell'),nav=window.Codeopolis?.ionicShell;
    if(shell&&!shell.hidden&&nav?.go)nav.go('challenge');
    else if(typeof switchTab==='function')switchTab('challenge');
    else return false;
    mount();
    if(state!==owner||liveChallenge()?.id!==mission||active?.parent.id!==mission)return false;
    if(active.exercise)writePython(active,false,false);
    if(active.prep)closeApproach(active,false);
    return openHeldOut(active,trackId)&&active.scratchRound?.trackId===trackId&&!active.approach.hidden;
  }

  function resumeMissedFromProgress(id){
    const owner=state,mission=liveChallenge()?.id,store=storage('localStorage');
    const ready=()=>R?.rows(store).find(row=>row.card.id===id&&row.status==='ready');
    const busy=()=>heldOutRun||active?.busy||active?.scratchRound?.busy
      ||(typeof pendingSubmission!=='undefined'&&pendingSubmission)
      ||(typeof typedCheck!=='undefined'&&typedCheck?.pending);
    if(!mission||!ready()||timedMockActive()||busy())return false;
    mount();
    if(active?.parent.id!==mission||busy())return false;
    const shell=document.querySelector('#codeopolisIonicShell'),nav=window.Codeopolis?.ionicShell;
    if(shell&&!shell.hidden&&nav?.go)nav.go('challenge');
    else if(typeof switchTab==='function')switchTab('challenge');
    else return false;
    mount();
    if(state!==owner||liveChallenge()?.id!==mission||active?.parent.id!==mission||!ready()||busy())return false;
    if(active.exercise)writePython(active,false,false);
    if(active.prep)closeApproach(active,false);
    showMissedCard(active,id);
    // Opening merely reads the existing delayed record; it never selects a job.
    return active.prep?.mode==='missed-card'&&active.prep.id===id&&!active.approach.hidden;
  }
  window.CodeopolisPhonePracticeUI={resumeHeldOutFromProgress,resumeMissedFromProgress};

  function addScratchEntry(view) {
    addHeldOutEntry(view);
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
      || !scratch.draft.trim() || scratch.draft.trim() === scratch.problem.starter.trim()
      || (scratch.heldOut&&(scratch.saveBlocked===true||!transferTrack(scratch.trackId)?.gate(state)?.ready||timedMockActive()));
    view.scratchField.readOnly = scratch.busy === true;
    for (const key of view.approach.querySelectorAll('.phase43-editor-toolbar button, [data-pp-action="scratch-select"]')) {
      key.disabled = scratch.busy === true;
    }
    text(view.scratchRuntime, status === 'error' ? 'Python is unavailable. Reconnect and reload.'
      : status !== 'ready' ? 'Python is loading. You can write while you wait.' : '');
    text(view.scratchFeedback, scratch.notice ?? '');
    view.scratchFeedback.className = 'pp-notice' + (scratch.tone ? ' pp-notice--' + scratch.tone : '');
    text(view.scratchFirst, scratch.first ? (scratch.heldOut?'First completed check: ':'First check: ') + firstCheckText[scratch.first.outcome] : '');
    text(view.scratchSaveNote, scratch.saveBlocked ? 'This device could not save the current draft.' : '');
    const badge = view.scratchBadges.get(scratch.problem);
    if (badge) paintScratchBadge(badge, scratch.problem, scratch);
  }

  function openScratchProblem(view, problem = H?.problems[0]) {
    if (!problem || view.scratchRound?.busy || view.scratchRound?.problem === problem) return;
    showScratch(view, loadScratch(problem));
  }

  function showScratch(view, scratch, focus = true) {
    if (scratch.heldOut ? (!transferTrack(scratch.trackId)?.gate(state)?.ready||transferTrack(scratch.trackId).gate(state).sourceAt!==scratch.sourceAt||timedMockActive()) : !H?.ready(storage('localStorage'))) return;
    view.prep = null;
    view.scratchRound = scratch;
    view.approach.dataset.ppSection = scratch.heldOut?'held-out':'scratch';
    writeRoute(null);
    const { problem } = scratch;
    openApproachPanel(view);
    const { top, heading } = approachHeader(view, scratch.heldOut?'Unseen interview challenge':'Try it from scratch', problem.title);
    const choices = el('div', 'pp-scratch-picker');
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', 'Practice problem');
    view.scratchBadges = new Map();
    for (const option of (scratch.heldOut?[]:H.problems)) {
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
    field.maxLength = scratch.heldOut?U.draftLimit:H.draftLimit;
    field.value = view.scratchRound.draft;
    field.addEventListener('input', () => {
      scratch.draft = field.value;
      scratch.saveBlocked = scratch.heldOut?!transferTrack(scratch.trackId).saveDraft(storage('localStorage'),state,field.value):!H.saveDraft(storage('localStorage'), problem, field.value);
      if(!scratch.heldOut){if (scratch.saveBlocked) unsavedScratch.set(problem, scratch);else unsavedScratch.delete(problem)}
      else if(!scratch.saveBlocked)window.Codeopolis?.events?.emit?.('held-out:changed');
      updateScratch(view);
    });
    // Bound the sticky Python shortcut row to its own editor, not the
    // whole practice panel: it must never float over the problem picker.
    const workspace = el('div', 'pp-scratch-workspace');
    workspace.append(field);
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
    view.approach.replaceChildren(top, ...(scratch.heldOut?[]:[choices]), el('p', 'pp-prompt', problem.prompt), el('h4', null, 'Examples'), examples,
      tools, view.scratchRuntime, workspace, view.scratchFeedback, view.scratchFirst, view.scratchSaveNote,
      el('p', 'pp-think', scratch.heldOut?'Write your own Python. No hints or code pieces in this challenge. First completed check is kept even when you try again. This is a separate practice result, not City rewards, mastery or an interview score.':'Practice only. This does not change your city or interview score.'));
    updateScratch(view);
    if (focus) heading.focus();
  }

  async function checkHeldOut(view){
    const trial=view.scratchRound,owner=state,track=transferTrack(trial?.trackId),gate=track?.gate(owner),store=storage('localStorage');
    const saved=track?.load(store,owner);
    if(!trial?.heldOut||view.scratchCheck.disabled||heldOutRun||timedMockActive()||!gate?.ready
      ||saved?.sourceAt!==trial.sourceAt||saved.draft!==trial.draft||typeof judge!=='function')return;
    const run={owner,trial,source:trial.draft};heldOutRun=run;
    const live=()=>active?.scratchRound===trial?active:null;
    trial.busy=true;trial.notice='Running Python…';trial.tone='';updateScratch(view);
    try{
      const problem=trial.problem,examples=M.verdict(await judge(problem,run.source,problem.public),problem.public.length,false);
      let outcome=null;
      if(examples.kind==='fail')outcome='examples';
      else if(examples.kind==='pass'){
        const extra=M.verdict(await judge(problem,run.source,problem.hidden),problem.hidden.length,true);
        if(extra.kind==='pass')outcome='passed';else if(extra.kind==='fail')outcome='additional';
      }
      if(!outcome){trial.notice='Python did not finish the checks. No result recorded. Try again.';return}
      const result=state===owner&&heldOutRun===run?track.finishCheck(store,owner,outcome,run.source):null;
      if(!result){trial.notice='The saved challenge changed or could not save. No result recorded.';return}
      trial.first=result.first;trial.latest=result.latest;trial.passedDraft=result.passedDraft;
      window.Codeopolis?.events?.emit?.('held-out:changed');
      trial.notice=outcome==='passed'?'All Python tests passed.':outcome==='examples'?'Examples did not pass.':'Examples passed, but another test failed.';
      trial.tone=outcome==='passed'?'pass':'fail';
    }catch{trial.notice='Python could not finish the checks. No result recorded. Try again.'}
    finally{
      if(heldOutRun===run)heldOutRun=null;
      trial.busy=false;if(!trial.tone)trial.tone='fail';
      const current=live();if(current){updateScratch(current);current.scratchFeedback.focus()}
    }
  }

  async function checkScratch(view) {
    if(view.scratchRound?.heldOut)return checkHeldOut(view);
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

  function prepContext(id) {
    const repair=state.buildingOperations?.pendingRepair,origin=state.worldOriginMissions?.active;
    if(repair?.challengeId===id&&origin?.source==='repair'&&origin.repairId===repair.repairId)return ['repair',repair.repairId,repair.x,repair.y,repair.placedAt].join(':');
    const job = state.r4Construction?.neighborhoodJob;
    return job?.challengeId === id ? [job.buildingId, job.x, job.y, job.placedAt].join(':') : catalogBrief(id)?'catalog:'+state.learningCity.active.buildingId:'';
  }

  function paintPrep(view, changes) {
    view.prep = { ...view.prep, ...changes };
    view.prepContext = prepContext(view.parent.id);
    view.approach.dataset.ppSection = view.prep.mode;
    view.scratchRound = null;
    writeRoute(view);
    openApproachPanel(view);
  }

  function prepNav(view, mode) {
    const nav = el('div', 'pp-row pp-prep-nav');
    nav.setAttribute('role', 'group');
    nav.setAttribute('aria-label', 'Practice options');
    if ((mode === 'job' || drills[mode]?.codingNav) && A.variants.length) nav.append(button('Mixed review', 'mixed-open'));
    if ((mode === 'job' || mode === 'mixed') && T?.ready(storage('localStorage'))) {
      nav.append(button('Review stack and queue', 'dispatch-open'));
    }
    if ((mode === 'job' || mode === 'mixed') && !timedMockActive() && R?.rows(storage('localStorage')).length) {
      const due = R.rows(storage('localStorage')).filter(row=>row.status==='ready').length;
      nav.append(button('Missed operations' + (due ? ' · '+due+' due' : ''), 'missed-open'));
    }
    if (mode !== 'job' && approachFor(view.parent.id)) nav.append(button('This job', 'prep-job'));
    nav.append(button('Write Python', 'approach-write'));
    if (drills[mode]?.codingNav) nav.append(button('Assemble', 'approach-assemble'));
    return nav;
  }

  function validMixedRound(value) {
    const index = Number.isInteger(value?.index) && value.index >= 0 && value.index <= A.variants.length ? value.index : 0;
    const revealed = value?.revealed === true;
    const answer = revealed && A.variants[index]?.choices.some(choice => choice[0] === value?.answer) ? value.answer : undefined;
    return { index, revealed, answer };
  }

  function optionButtons(prompt, answer, action, marker) {
    const choices = el('div', 'pp-approach-choices');
    const codeChoice = Object.values(drills).some(drill => drill.choices === marker);
    for (const [key, label] of prompt.choices) {
      const choice = button(codeChoice ? null : label, action, { id: key, disabled: answer != null });
      if (codeChoice) choice.append(el('code', null, label));
      choice.dataset[marker] = key;
      if (answer === key) choice.dataset.chosen = '';
      choices.append(choice);
    }
    return choices;
  }

  function showThinkFirst(view, value, focus = 'heading') {
    const round = validMixedRound(value);
    paintPrep(view, { mode: 'mixed', round });
    const prompt = A.variants[round.index];
    const { top, heading } = approachHeader(view, 'Mixed review',
      prompt ? 'Scenario ' + (round.index + 1) + ' of ' + A.variants.length : 'Round complete');
    const nav = prepNav(view, 'mixed');
    if (!prompt) {
      const timing = H?.load(storage('localStorage')).began
        ? (H.ready(storage('localStorage')) ? 'Try it from scratch is now available in Code.' : 'Try it from scratch opens in Code two days after your first answer.')
        : 'Answer at least one scenario to start the two-day wait for Try it from scratch.';
      view.approach.replaceChildren(top, nav, el('p', 'pp-prompt', 'You’ve reached the end of this practice round. It doesn’t change your coding job or city rewards.'),
        el('p', 'pp-think', timing), button('Practice again', 'mixed-again'));
      const store = storage('localStorage');
      const due = T?.opensAt(store);
      if (due != null && !T.ready(store)) {
        const hint = el('p', 'pp-think');
        hint.dataset.dispatchDue = '';
        const date = new Date(due);
        const time = el('time', null, new Intl.DateTimeFormat(undefined, {
          weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
        }).format(date));
        time.dateTime = date.toISOString();
        hint.append('Stack and queue review opens ', time, '. Find it in Think first.');
        view.approach.append(hint);
      }
      if (focus) heading.focus();
      return;
    }
    const question = el('p', 'pp-prompt', prompt.prompt);
    question.dataset.thinkPrompt = '';
    const actions = el('div', 'pp-row');
    actions.append(button('Skip', 'think-next'));
    const children = [top, nav, question];
    if (prompt.before) {
      const source = el('pre', null);
      source.dataset.thinkSource = '';
      source.append(el('code', null, prompt.before));
      children.push(source);
    }
    let target = heading;
    if (!round.revealed) {
      children.push(el('p', 'pp-think', prompt.before
        ? 'Predict the output before showing the choices.'
        : 'Think of your first move. When you’re ready, compare it with the choices.'));
      actions.prepend(button('Show choices', 'think-reveal', { style: 'pp-button pp-primary' }));
    } else {
      const choices = optionButtons(prompt, round.answer, 'think-answer', 'thinkChoice');
      const status = approachFeedback(prompt, round.answer);
      children.push(choices, status);
      if (focus === 'choices') target = choices.firstElementChild;
      if (round.answer != null) {
        actions.replaceChildren(button(round.index === A.variants.length - 1 ? 'Finish round' : 'Next scenario',
          'think-next', { style: 'pp-button pp-primary' }));
        if (prompt.trace) {
          const trace = el('pre', null, prompt.trace);
          trace.dataset.thinkTrace = '';
          children.push(trace);
        }
        if (prompt.retry && round.answer !== prompt.correct) {
          actions.prepend(button('Try this scenario again', 'think-retry'));
        }
        if (focus === 'feedback') target = status;
      }
    }
    view.approach.replaceChildren(...children, actions);
    if (focus) target.focus();
  }

  function showDispatchTransfer(view, revealed = false, focus = 'heading', fromJob = view.prep?.dispatchFromJob === true) {
    const store = storage('localStorage');
    if (!T?.ready(store)) return fromJob ? showApproach(view, view.parent.id, focus) : showThinkFirst(view, view.prep?.round, focus);
    const prompt = T.scenario, answer = T.load(store).answer;
    revealed = revealed === true || answer != null;
    paintPrep(view, { mode: 'dispatch-transfer', revealed, dispatchFromJob: fromJob });
    const { top, heading } = approachHeader(view, 'Stack and queue review', prompt.title);
    const nav = prepNav(view, 'dispatch-transfer');
    nav.prepend(button(fromJob ? 'Back to this job' : 'Back to Mixed review', 'dispatch-back'));
    const question = el('p', 'pp-prompt', prompt.prompt);
    question.dataset.dispatchPrompt = '';
    const children = [top, nav, question];
    let target = heading;
    if (!revealed) {
      children.push(el('p', 'pp-think', 'Predict both outputs before showing the choices.'),
        button('Show choices', 'dispatch-reveal', { style: 'pp-button pp-primary' }));
    } else {
      const choices = optionButtons(prompt, answer, 'dispatch-answer', 'dispatchChoice');
      const status = approachFeedback(prompt, answer);
      children.push(choices, status);
      if (focus === 'choices') target = choices.firstElementChild;
      if (answer != null) {
        const trace = el('pre', null, prompt.trace);
        trace.dataset.dispatchTrace = '';
        const python = el('details');
        python.dataset.dispatchPython = '';
        const code = el('pre');
        code.append(el('code', null, prompt.python));
        python.append(el('summary', null, 'Show the Python'), code);
        children.push(trace, python, el('p', 'pp-think', 'Optional recall. No city rewards or mastery credit.'));
        if (focus === 'feedback') target = status;
      }
    }
    view.approach.replaceChildren(...children);
    if (focus) target.focus();
  }

  function recallDueTime(at) {
    const date=new Date(at);
    const time=el('time',null,new Intl.DateTimeFormat(undefined,{
      weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'
    }).format(date));
    time.dateTime=date.toISOString();
    return time;
  }
  const recallOutcome=(card,result)=>result?.answer===card.correct?'Correct':'Not yet correct';
  function showMissedList(view, focus='heading') {
    if(timedMockActive())return showApproach(view,view.parent.id,focus);
    paintPrep(view,{mode:'missed-list'});
    const {top,heading}=approachHeader(view,'Optional 24-hour recall','Missed operations');
    const children=[top,prepNav(view,'missed-list'),el('p','pp-prompt','A short new Python prediction follows a missed operation after one day. An immediate correction does not restart its clock.')];
    for(const row of R?.rows(storage('localStorage'))||[]){
      const section=el('section','pp-missed-card');
      section.dataset.missedCard=row.card.id;
      section.append(el('p','pp-eyebrow',row.card.title));
      if(row.status==='waiting'){
        const line=el('p','pp-think');line.append('Opens ',recallDueTime(row.due));
        section.append(line);
      }else{
        const reviewed=row.status==='reviewed';
        if(reviewed)section.append(el('p','pp-think','First delayed answer: '+recallOutcome(row.card,row.first)+'. Latest: '+recallOutcome(row.card,row.latest)+'.'));
        section.append(button(reviewed?'Review result':'Recall operation','missed-card',{id:row.card.id,style:'pp-button pp-primary'}));
      }
      children.push(section);
    }
    children.push(el('p','pp-think','Optional recognition practice only. No city rewards, mastery or independent coding credit.'));
    view.approach.replaceChildren(...children);
    if(focus)heading.focus({preventScroll:true});
  }
  function showMissedCard(view,id,revealed=false,retry=false,focus='heading') {
    if(timedMockActive())return showApproach(view,view.parent.id,focus);
    const store=storage('localStorage'),row=R?.rows(store).find(r=>r.card.id===id);
    if(!row||row.status==='waiting')return showMissedList(view,focus);
    const card=row.card;
    retry=!!row.first&&retry===true;
    const answer=retry?null:row.latest?.answer;
    revealed=revealed||answer!=null;
    paintPrep(view,{mode:'missed-card',id,revealed,retry});
    const {top,heading}=approachHeader(view,retry?'Practice retry · after feedback':'Optional delayed operation',card.title);
    const nav=prepNav(view,'missed-card');
    nav.prepend(button('Back to missed operations','missed-open'));
    const source=el('pre','pp-stack-before');
    source.dataset.missedSource='';
    source.append(el('code',null,card.before));
    const children=[top,nav,el('p','pp-prompt','What does this Python print?'),source];
    let target=heading;
    if(!revealed)children.push(el('p','pp-think','Predict the output before revealing the choices.'),button('Show choices','missed-reveal',{style:'pp-button pp-primary'}));
    else{
      const choices=optionButtons(card,answer,'missed-answer','missedChoice');
      const status=approachFeedback(card,answer);
      children.push(choices,status);
      if(focus==='choices')target=choices.firstElementChild;
      if(answer!=null){
        const result=el('p','pp-think','First delayed answer: '+recallOutcome(card,row.first)+'. Latest: '+recallOutcome(card,row.latest)+'.');
        result.dataset.missedResult='';
        const expected=el('pre','pp-stack-result');expected.append(el('code',null,card.choices.find(c=>c[0]===card.correct)[1]));
        children.push(el('p','pp-subtle','Actual output'),expected,result,
          button('Try again for practice','missed-retry'),el('p','pp-think','Retries follow feedback. Neither answer earns city rewards or mastery.'));
        if(focus==='feedback')target=status;
      }
    }
    view.approach.replaceChildren(...children);
    if(focus)target.focus();
  }

  function showApproach(view, id, focus = 'heading') {
    const prompt = approachFor(id);
    if (!prompt) return showThinkFirst(view, view.prep?.round, focus);
    const isJob = id === view.parent.id;
    const revealed = A.seen(state, id);
    const answer = A.answer(state, id);
    paintPrep(view, { mode: 'job', id });
    const { top, heading } = approachHeader(view,
      isJob ? (prompt.revealFirst ? 'This job · ' + (prompt.recallLabel || 'Boundary recall') : 'This job') : 'Approach example', prompt.title);
    const nav = isJob ? prepNav(view, 'job') : el('div', 'pp-row pp-prep-nav');
    if (!isJob) nav.append(button('This job', 'prep-job'), button('Mixed review', 'mixed-open'));
    const choices = revealed ? optionButtons(prompt, answer, 'approach-answer', 'approachChoice') : null;
    const status = revealed ? approachFeedback(prompt, answer) : null;
    const more = el('details', 'pp-more-approaches');
    const links = el('div', 'pp-row');
    if (!prompt.jobBrief) {
      for (const next of A.prompts) if (next.id !== id) links.append(button(next.title, 'approach-prompt', { id: next.id }));
    }
    more.append(el('summary', null, 'More approach examples'), links);
    const nextMode = el('div', 'pp-row pp-exercises');
    if (!revealed) nextMode.append(button('Show choices', 'approach-reveal', { style: 'pp-button pp-primary' }));
    if (isJob && (answer != null || M.get(id)?.mission)) {
      if (M.get(id)?.mode === 'tiles') nextMode.append(button('Assemble', 'approach-assemble'));
      if (answer != null) {
        const available = Object.entries(drills).filter(([, drill]) => drill.id === id && drill.model);
        for (const [index, [mode, drill]] of available.entries()) {
          nextMode.append(button(drill.practiceLabel ?? 'Practice ' + drill.label.toLowerCase(),
            'operation-open', { id: mode, style: index === 0 ? 'pp-button pp-primary' : 'pp-button' }));
        }
      }
    }
    // Name the actual City work, but never give an ordinary Code visit a plot.
    const job = prompt.jobBrief ? construction()?.neighborhoodContract(state, city()?.world) : null;
    const origin = state.r4Construction?.neighborhoodJob;
    const brief = job && origin?.challengeId === id && origin.x === job.x && origin.y === job.y
      && origin.buildingId === job.buildingId && origin.placedAt === job.placedAt
      ? [el('p', 'pp-eyebrow', job.brief)] : [];
    const context = prompt.revealFirst
      ? [el('p', 'pp-eyebrow', approachJobBrief(id)), el('p', 'pp-subtle', view.parent.prompt)]
      : brief;
    const body = revealed ? [choices, status] : [el('p', 'pp-think', 'Think of your answer before showing the choices.')];
    const boundary = prompt.boundary ? shelfBoundaryFigure(prompt.boundary) : null;
    if(answer!=null&&prompt.boundary)body.push(shelfBoundaryOutcome(prompt.boundary));
    const tree=prompt.treePath?bstPathFigure(prompt.treePath):null;
    if(answer!=null&&prompt.treePath)body.push(bstPathOutcome(prompt.treePath));
    if (answer != null && prompt.trace) {
      const trace = el('details', 'pp-preview');
      const source = el('pre', null);
      source.append(el('code', null, prompt.trace));
      trace.append(el('summary', null, 'See the Python trace'), source);
      body.push(trace);
    }
    view.approach.replaceChildren(top, nav, ...context, el('p', 'pp-prompt', prompt.prompt), ...(boundary?[boundary]:[]), ...(tree?[tree]:[]), ...body, nextMode,
      el('p', 'pp-think', prompt.jobBrief
        ? 'Optional practice. Only passing the Python tests earns city rewards.'
        : 'Choice reveal counts as help on this problem. Only passing the Python tests earns city rewards.'),
      ...(links.childElementCount ? [more] : []));
    if (focus === 'choices') choices?.firstElementChild?.focus();
    else if (focus === 'feedback') status?.focus();
    else if (focus) heading.focus({ preventScroll: true });
  }

  function shelfBoundaryFigure({values,lo,hi}) {
    const figure=el('figure','pp-shelf-boundary');
    figure.dataset.shelfBoundary='';
    const caption=el('figcaption','pp-subtle','Example sorted Python list · inclusive bounds');
    const range=el('p','pp-shelf-range','lo = hi = '+lo+' · one candidate remains');
    const cells=el('div','pp-shelf-cells');
    cells.style?.setProperty('--shelf-count',String(values.length));
    cells.setAttribute('role','img');
    cells.setAttribute('aria-label','Sorted array: '+values.map((v,i)=>'index '+i+', value '+v+(i>=lo&&i<=hi?', still in range':', eliminated')).join('; ')+'. Both lo and hi point to index '+lo+'.');
    for(const [i,v] of values.entries()){
      const cell=el('div','pp-shelf-cell');
      cell.dataset.shelfIndex=String(i);
      const candidate=i>=lo&&i<=hi;
      cell.dataset.shelfState=candidate?'candidate':'eliminated';
      const pointer=el('span','pp-shelf-pointer',i===lo&&i===hi?'lo↓ hi↓':'');
      if(i===lo&&i===hi)pointer.dataset.shelfPointer='';
      cell.append(pointer,el('span','pp-shelf-index',String(i)),el('strong','pp-shelf-value',String(v)));
      cells.append(cell);
    }
    figure.append(caption,range,cells,el('p','pp-shelf-legend','Top: index · bottom: value. Dimmed shelves are outside the remaining range.'));
    return figure;
  }

  function shelfBoundaryOutcome({values,lo,hi}) {
    const mid=Math.floor((lo+hi)/2),value=values[mid],out=el('section','pp-shelf-outcome');
    out.dataset.shelfOutcome='';
    out.append(el('h4',null,'What happens after checking shelf '+mid+'?'),
      el('p',null,'mid = (lo + hi) // 2 = '+mid+'; nums[mid] = '+value),
      el('p','pp-shelf-branch','If target = '+value+': return '+mid+' (the index, not the value).'),
      el('p','pp-shelf-branch','If target > '+value+': lo = '+(mid+1)+', hi = '+hi+'. No candidates left.'),
      el('p','pp-shelf-branch','If target < '+value+': lo = '+lo+', hi = '+(mid-1)+'. No candidates left.'),
      el('p','pp-shelf-rule','while lo <= hi keeps searching when the pointers meet. On a miss the bounds cross, and the loop ends.'));
    return out;
  }

  // Real path from the exact existing lesson; the candidate remains
  // neutral until a response. Other tree branches are intentionally omitted.
  function bstPathFigure({values,branches,frame}) {
    const [root,parent,child]=values,[first,second]=branches;
    const fig=el('figure','pp-bst-path');fig.dataset.bstPath='';
    const diagram=el('div','pp-bst-diagram');
    diagram.dataset.bstFirst=first;diagram.setAttribute('role','img');
    diagram.setAttribute('aria-label','Tree path only: root '+root+', '+first+' child '+parent+', then '+second+' child '+child+'. Current recursive frame '+(frame==='child'?child:parent)+'.');
    const node=(kind,v)=>{
      const n=el('div','pp-bst-node');n.dataset.bstNode=kind;n.dataset.bstValue=String(v);
      if(kind===frame)n.dataset.bstFrame='';
      n.append(el('strong',null,String(v)),el('span',null,kind==='root'?'Root':kind===frame?'Current frame':kind==='child'?'Next child':'Parent'));
      return n;
    };
    const edge=(kind,dir)=>{
      const n=el('span','pp-bst-edge',dir==='right'?'↘ right':'↙ left');
      n.dataset.bstEdge=kind;n.dataset.bstBranch=dir;return n;
    };
    diagram.append(node('root',root),edge('first',first),node('parent',parent),edge('second',second),node('child',child));
    const text=frame==='child'?'Follow the complete ancestor path to the current frame.':'Current parent frame '+parent+'; follow its '+second+' branch to '+child+'.';
    fig.append(el('figcaption','pp-subtle','Ancestor path · other branches omitted'),diagram,el('p','pp-bst-legend',text));
    return fig;
  }
  function bstPathOutcome({values,branches}) {
    const [root,parent,key]=values;
    let lo=null,hi=null;
    for(const [i,d] of branches.entries()){
      if(d==='left')hi=hi==null?values[i]:Math.min(hi,values[i]);
      else lo=lo==null?values[i]:Math.max(lo,values[i]);
    }
    const bound=n=>n==null?'None':String(n),valid=(lo==null||key>lo)&&(hi==null||key<hi);
    const out=el('section','pp-bst-outcome');out.dataset.bstPathOutcome='';out.dataset.bstLo=bound(lo);out.dataset.bstHi=bound(hi);out.dataset.bstValid=String(valid);
    const check=valid?'Both strict comparisons pass.':lo!=null&&key<=lo?key+' ≤ '+lo+' violates the inherited lower bound.':key+' ≥ '+hi+' violates the inherited upper bound.';
    out.append(el('h4',null,'Actual inherited bounds'),el('p',null,'valid(child, '+bound(lo)+', '+bound(hi)+')'),
      el('p',null,check+' '+(valid?'This key fits the interval.':'Reject this subtree.')),
      el('p','pp-subtle','Root '+root+' and parent '+parent+' both constrain the child. The endpoints are excluded.'));
    return out;
  }

  function lastIndexWindowFigure({values,left,right,previous}) {
    const figure=el('figure','pp-window-boundary');
    figure.dataset.windowBoundary='';
    const cells=el('div','pp-window-cells');
    cells.style?.setProperty('--window-count',String(values.length));
    cells.setAttribute('role','img');
    const role=i=>i===right?'incoming':i<left?'outside':i<right?'active':'future';
    cells.setAttribute('aria-label','Before adding the incoming character: '+values.map((v,i)=>
      'index '+i+', character '+v+', '+role(i)+(i===left?', left boundary':'')+(i===previous?', previous occurrence':'')).join('; '));
    for(const [i,v] of values.entries()){
      const cell=el('div','pp-window-cell');
      cell.dataset.windowIndex=String(i);cell.dataset.windowState=role(i);
      if(i===left)cell.dataset.windowLeft='';
      if(i===previous)cell.dataset.windowPrevious='';
      if(i===right)cell.dataset.windowRight='';
      const labels=[i===left?'left↓':'',i===right?'right↓':'',i===previous?'last↓':''].filter(Boolean).join(' ');
      cell.append(el('span','pp-window-marker',labels),el('span','pp-window-index',String(i)),el('strong','pp-window-char',String(v)));
      cells.append(cell);
    }
    figure.append(el('figcaption','pp-subtle','Before adding '+JSON.stringify(values[right])+' · previous index '+previous),cells,
      el('p','pp-window-legend','Dimmed: outside or unread · green: current window · gold: incoming. Left can stay or advance.'));
    return figure;
  }

  // Every card renders each original object once. An arrow identifies
  // the actual next reference rather than implying a copied value or
  // a finished merged prefix whose old links were already detached.
  function mergeListFigure(graph,after=false,mode="mergeLists") {
    const fig=el('figure','pp-merge-figure');
    fig.dataset.mergeListFigure=after?'after':'before';
    if(graph.example)fig.dataset.listExample=graph.example;
    const pointers=el('div','pp-merge-pointers');
    const names=n=>n==null?'None':n==='S'?'S (dummy)':n;
    for(const [variable,target] of Object.entries(graph.refs)){
      const p=el('div','pp-merge-pointer');
      p.dataset.mergeListRef=variable;p.dataset.mergeListTarget=target??'None';
      p.append(el('b',null,variable),el('span',null,' → '+names(target)));
      pointers.append(p);
    }
    const nodes=el('div','pp-merge-nodes');
    for(const [id,value,next] of graph.nodes){
      const card=el('div','pp-merge-node');
      card.dataset.mergeListNode=id;card.dataset.mergeListNext=next??'None';
      card.dataset.mergeListValue=value==null?'sentinel':String(value);
      card.append(el('span','pp-merge-identity',id==='S'?'S · dummy':id+' · '+value),
        el('span','pp-merge-edge','next → '+names(next)));
      nodes.append(card);
    }
    fig.append(el('figcaption','pp-subtle',(after?'Correct operation · actual pointer state':'Before · actual node identities')+(graph.example?' · '+graph.example:'')),pointers,nodes);
    if(!graph.nodes.length)fig.append(el('p','pp-merge-legend','No nodes in this chain.'));
    if(!after&&graph.nodes.length)fig.append(el('p','pp-merge-legend','Letters identify objects, not values. Each arrow is a real next reference.'));
    else if(after)fig.append(el('p','pp-merge-legend',mode==='middleList'?'Only variable references move; all original next links remain unchanged.':mode==='reverseList'?'Only the existing nodes and references are used; no new node is created.':'The original shipment nodes are reused. S, when shown, is only the temporary dummy.'));
    if(Object.hasOwn(graph,'condition')){
      const condition=el('p','pp-merge-result','Loop condition: '+(graph.condition?'True':'False'));
      condition.dataset.mergeListCondition=String(graph.condition);fig.append(condition);
    }
    if(Object.hasOwn(graph,'returned')){
      const returned=el('p','pp-merge-result','Returned reference → '+names(graph.returned)+(mode==='middleList'?' (the original middle node).':mode==='reverseList'?' (the new head).':' (not the dummy).'));
      returned.dataset.mergeListReturned=graph.returned??'None';fig.append(returned);
    }
    return fig;
  }

  function componentFigure(data,after=false){
    const fig=el('figure','pp-merge-figure pp-component-figure');
    fig.dataset.componentFigure=after?'after':'before';
    fig.append(el('figcaption','pp-subtle',after?'Correct operation · actual DFS state':'Before · actual graph and containers'));
    if(data.edges.length)fig.append(el('p','pp-component-roads','Roads: '+data.edges.map(([a,b])=>a+' ↔ '+b).join(' · ')));
    const vertices=el('div','pp-merge-nodes pp-component-nodes');
    for(let id=0;id<data.n;id++){
      const row=el('div','pp-merge-node pp-component-node'),neighbors=data.graph?.[id];
      row.dataset.componentVertex=String(id);row.dataset.componentNeighbors=neighbors?JSON.stringify(neighbors):'uncreated';
      const state=data.seen?data.seen.includes(id)?'seen':'unseen':'unknown';
      row.dataset.componentSeen=state;
      row.append(el('strong','pp-merge-identity','Vertex '+id),
        el('span','pp-merge-edge',neighbors?'graph['+id+'] = ['+neighbors.join(', ')+']':'List not created'));
      if(state!=='unknown')row.append(el('span','pp-component-seen',state==='seen'?'Discovered':'Not seen'));
      vertices.append(row);
    }
    fig.append(vertices);
    if(data.independent===true)fig.append(el('p','pp-merge-legend','Each neighbor row is its own list object.'));
    const state=el('div','pp-component-state');
    const add=(name,value,text)=>{const p=el('p',null,text);p.dataset[name]=JSON.stringify(value);state.append(p)};
    if(data.seen)add('componentSeenSet',data.seen,'seen = {'+data.seen.join(', ')+'}'+(!data.seen.length?' (empty set)':''));
    if(Object.hasOwn(data,'count'))add('componentCount',data.count,'count = '+data.count+' components');
    if(Object.hasOwn(data,'start'))add('componentStart',data.start,'start = '+data.start);
    if(Object.hasOwn(data,'node'))add('componentCurrent',data.node,'node = '+data.node);
    if(data.stack){
      const stack=el('div','pp-component-stack');stack.dataset.componentStack=JSON.stringify(data.stack);
      stack.append(el('span','pp-subtle','stack · last item is top'));
      const cells=el('div','pp-component-stack-cells');
      for(const [i,id] of data.stack.entries()){
        const item=el('span','pp-component-stack-item',String(id)+(i===data.stack.length-1?' ↑ top':''));
        item.dataset.componentStackValue=String(id);cells.append(item);
      }
      if(!data.stack.length)cells.append(el('span','pp-subtle','[] · empty'));
      stack.append(cells);state.append(stack);
    }
    if(data.eligible)add('componentEligible',data.eligible,'Eligible starts with this seen set: '+data.eligible.join(', '));
    if(Object.hasOwn(data,'returned'))add('componentReturned',data.returned,'Returns '+data.returned+' components');
    if(state.childElementCount)fig.append(state);
    return fig;
  }

  function islandGridFigure(data,after=false){
    const fig=el('figure','pp-merge-figure pp-island-figure');
    fig.dataset.islandGridFigure=after?'after':'before';
    fig.append(el('figcaption','pp-subtle',after?'Correct operation · actual Python state':'Before · grid (row, column)'));
    const coord=p=>'('+p.join(', ')+')',same=(a,b)=>a?.[0]===b?.[0]&&a?.[1]===b?.[1];
    const grid=el('div','pp-island-grid');
    for(const [r,values] of data.grid.entries()){
      const row=el('div','pp-island-row');
      row.append(el('span','pp-island-axis','r '+r));
      for(const [c,value] of values.entries()){
        const node=el('div','pp-island-cell');
        node.dataset.islandCell=r+','+c;node.dataset.islandValue=value;
        node.dataset.islandMark=data.seen?(data.seen.some(p=>same(p,[r,c]))?'seen':'unseen'):'unknown';
        if(same(data.current,[r,c]))node.dataset.islandCurrent='';
        if(same(data.neighbor,[r,c]))node.dataset.islandNeighbor='';
        node.append(el('strong',null,coord([r,c])),el('span',null,value==="1"?"1 · Land":"0 · Water"));
        if(data.seen&&value==="1")node.append(el('small',null,node.dataset.islandMark==='seen'?'Seen':'Unseen'));
        if(same(data.current,[r,c]))node.append(el('small','pp-island-reference','Current / seed'));
        if(same(data.neighbor,[r,c]))node.append(el('small','pp-island-reference','Neighbor'));
        row.append(node);
      }
      grid.append(row);
    }
    fig.append(grid);
    const state=el('div','pp-component-state');
    const add=(name,value,text)=>{const p=el('p',null,text);p.dataset[name]=JSON.stringify(value);state.append(p)};
    if(data.seen)add('islandSeenSet',data.seen,'seen = '+(data.seen.length?'{'+data.seen.map(coord).join(', ')+'}':'set()'));
    if(data.current)add('islandCurrentPair',data.current,'r, c = '+coord(data.current));
    if(data.neighbor)add('islandNeighborPair',data.neighbor,'nr, nc = '+coord(data.neighbor));
    if(data.probes){
      const probes=el('div','pp-island-probes');probes.dataset.islandProbes=JSON.stringify(data.probes);
      for(const [i,p] of data.probes.entries()){
        const item=el('span','pp-island-probe',coord(p)+(after?' · '+(data.accepted[i]?'Continue':'Return'):''));
        item.dataset.islandProbe=JSON.stringify(p);
        if(after)item.dataset.islandAccepted=String(data.accepted[i]);
        probes.append(item);
      }
      state.append(probes);
    }
    if(data.queue){
      const queue=el('div','pp-component-stack');queue.dataset.islandQueue=JSON.stringify(data.queue);
      queue.append(el('span','pp-subtle','deque · FIFO front → back'));
      const cells=el('div','pp-component-stack-cells');
      for(const [i,p] of data.queue.entries()){
        const item=el('span','pp-component-stack-item',coord(p)+(i===0?' ← front':''));
        item.dataset.islandQueueValue=JSON.stringify(p);cells.append(item);
      }
      if(!data.queue.length)cells.append(el('span','pp-subtle','[] · empty'));
      queue.append(cells);state.append(queue);
    }
    if(data.counts)add('islandCounts',data.counts,data.counts[0]+' scans · '+data.counts[1]+' deque removals · '+data.counts[2]+' neighbor checks');
    if(state.childElementCount)fig.append(state);
    return fig;
  }

  function histogramFigure(data,after=false){
    const fig=el('figure','pp-merge-figure pp-histogram-figure');
    fig.dataset.histogramFigure=after?'after':'before';
    fig.append(el('figcaption','pp-subtle',after?'Correct operation · actual Python state':'Before · indexed lot heights'));
    const bars=el('div','pp-histogram-bars'),values=data.scan?data.scan.map(v=>v[1]):data.heights;
    for(const [i,v] of values.entries()){
      const bar=el('div','pp-histogram-bar'),graphic=el('div','pp-histogram-columns'),column=el('span','pp-histogram-column');
      bar.dataset.histogramIndex=String(i);bar.dataset.histogramValue=v==null?'unknown':String(v);
      column.dataset.histogramHeight=v==null?'unknown':String(v);
      if(data.scan&&i===data.heights.length)bar.dataset.histogramSentinel='';
      if(data.right===i)bar.dataset.histogramRight='';
      if(data.start===i)bar.dataset.histogramStart='';
      if(data.rectangle&&i>=data.rectangle.start&&i<data.rectangle.end){
        const fill=el('span','pp-histogram-finalized');fill.dataset.histogramHeight=String(data.rectangle.height);
        bar.dataset.histogramInRectangle='';column.append(fill);
      }
      graphic.append(column);
      bar.append(el('strong','pp-histogram-value',v==null?'?':String(v)),graphic,el('span','pp-subtle','i '+i));
      if(Object.hasOwn(bar.dataset,'histogramSentinel'))bar.append(el('small','pp-histogram-tag','Sentinel'));
      if(data.right===i)bar.append(el('small','pp-histogram-tag','Right'));
      if(data.start===i)bar.append(el('small','pp-histogram-tag','Start'));
      bars.append(bar);
    }
    if(!values.length)bars.append(el('span','pp-subtle','[] · no real lots'));
    fig.append(bars);
    if(data.heights.some(v=>v==null))fig.append(el('p','pp-merge-legend','? = earlier height not supplied in this snapshot.'));
    if(data.scan)fig.append(el('p','pp-merge-legend','Trailing 0 is a temporary sentinel, not an input lot.'));
    const state=el('div','pp-component-state');
    const add=(name,value,text)=>{const p=el('p',null,text);p.dataset[name]=JSON.stringify(value);state.append(p)};
    const pair=p=>'('+p.join(', ')+')';
    if(data.stack){
      const stack=el('div','pp-component-stack');stack.dataset.histogramStack=JSON.stringify(data.stack);
      stack.append(el('span','pp-subtle',data.topOnly?'stack · shown top pair only':'stack · (start, height), last item is top'));
      const cells=el('div','pp-component-stack-cells');
      for(const [i,p] of data.stack.entries()){
        const item=el('span','pp-component-stack-item',pair(p)+(i===data.stack.length-1?' ↑ top':''));
        item.dataset.histogramStackPair=JSON.stringify(p);cells.append(item);
      }
      if(!data.stack.length)cells.append(el('span','pp-subtle',data.topOnly?'Shown top removed; earlier entries unknown':'[] · empty'));
      stack.append(cells);state.append(stack);
    }
    // Local Python variables and visual bar flags are distinct data.
    // Never conflate an indexed bar height with a variable not yet set.
    for(const key of ['right','height','start','top','best'])if(Object.hasOwn(data,key))
      add('histogramVar'+key[0].toUpperCase()+key.slice(1),data[key],key+' = '+data[key]);
    if(data.popped)add('histogramPopped',data.popped,'Popped top first: '+data.popped.map(pair).join(' → '));
    if(data.rectangle){const r=data.rectangle;
      add('histogramRectangle',r,'Finalized lots '+r.start+'–'+(r.end-1)+': width '+r.width+' × height '+r.height+' = '+r.area+'. Right '+r.end+' is excluded.');
    }
    if(Object.hasOwn(data,'returned'))add('histogramReturned',data.returned,'Returns maximum area '+data.returned);
    if(state.childElementCount)fig.append(state);
    return fig;
  }

  function showOperations(view, mode, answers, index, focus = 'heading', retryUsed = false, revealed = false) {
    const drill = drills[mode];
    if (!drill?.model || view.parent.id !== drill.id || !approachFor(drill.id) || A.answer(state, drill.id) == null) {
      return showApproach(view, view.parent.id, focus);
    }
    const { steps, read } = drill.model;
    answers = read(answers);
    index = Number.isInteger(index) ? Math.min(Math.max(0, index), answers.length, steps.length - 1) : 0;
    const step = steps[index], picked = answers[index];
    revealed = !drill.revealFirst || revealed === true || picked != null;
    paintPrep(view, { mode, answers, index, retryUsed: !!drill.singleRetry && retryUsed === true, revealed });
    const { top, heading } = approachHeader(view, view.parent.title + ' · ' + (index + 1) + ' of ' + steps.length, drill.label);
    const nav = prepNav(view, mode);
    const before = el('pre', 'pp-stack-before');
    before.append(el('code', null, step.before));
    const choices = optionButtons(step, picked, 'operation-answer', drill.choices);
    const children = [top, nav, el('p', 'pp-eyebrow', step.title), el('p', 'pp-prompt', step.question)];
    if(step.listTrace){children.push(mergeListFigure(step.listTrace.before,false,mode));if(step.listTrace.alternate)children.push(mergeListFigure(step.listTrace.alternate.before,false,mode));}
    else if(step.componentTrace)children.push(componentFigure(step.componentTrace.before));
    else children.push(el('p', 'pp-subtle', 'Before'), before);
    if(step.gridTrace)children.push(islandGridFigure(step.gridTrace.before));
    if(step.histogramTrace)children.push(histogramFigure(step.histogramTrace.before));
    if(step.windowBoundary)children.push(lastIndexWindowFigure(step.windowBoundary));
    if(step.treePath)children.push(bstPathFigure(step.treePath));
    if (revealed) children.push(choices);
    else children.push(el('p', 'pp-think', 'Predict the Python code before showing the choices.'),
      button('Show choices', 'operation-reveal', { style: 'pp-button pp-primary' }));
    let target = heading, retryResult = null;
    if (picked != null) {
      const status = approachFeedback(step, picked);
      if (step.note) status.append(' ', step.note);
      const trace = el('pre', 'pp-stack-result');
      trace.dataset[drill.trace] = '';
      trace.append(el('code', null, step.choices.find(choice => choice[0] === picked)[3]));
      const actions = el('div', 'pp-row');
      const isLast = index === steps.length - 1;
      const canRetry = !view.prep.retryUsed && !!drill.model.retry?.(answers, index);
      const leadRetry = canRetry && (drill.leadRetry || (mode === 'dictionary' && isLast));
      const next = button(isLast ? 'Done with practice' : 'Next operation',
        isLast ? 'prep-job' : 'operation-next', { style: leadRetry ? 'pp-button' : 'pp-button pp-primary' });
      const resultTitle = el('p', 'pp-subtle', 'Result of your choice');
      if (leadRetry) {
        retryResult = el('div', 'pp-retry-result');
        retryResult.dataset[mode + 'RetryResult'] = '';
        const retry = button('Try this step again', 'operation-retry', { style: 'pp-button pp-primary' });
        status.id = 'pp-' + mode + '-retry-reason';
        trace.id = 'pp-' + mode + '-retry-trace';
        retry.setAttribute('aria-describedby', status.id + ' ' + trace.id);
        actions.append(retry, next);
        retryResult.append(status, resultTitle, trace, actions);
        children.push(retryResult);
      } else {
        actions.append(next);
        if (canRetry) actions.append(button('Try this step again', 'operation-retry'));
        children.push(status, resultTitle, trace, actions);
      }
      if(step.treePath)children.push(bstPathOutcome(step.treePath));
      if(step.listTrace){children.push(mergeListFigure(step.listTrace.after,true,mode));if(step.listTrace.alternate)children.push(mergeListFigure(step.listTrace.alternate.after,true,mode));}
      if(step.componentTrace)children.push(componentFigure(step.componentTrace.after,true));
      if(step.gridTrace)children.push(islandGridFigure(step.gridTrace.after,true));
      if(step.histogramTrace)children.push(histogramFigure(step.histogramTrace.after,true));
      if(picked!==step.correct){
        const missed=A?.missedOperations,card=missed?.sourceCard(mode,step.id),row=card&&missed.load(storage('localStorage'),card.id);
        if(row){
          const note=el('p','pp-think');
          note.append('A separate recall is saved in Think first → Missed operations.');
          if(Date.now()<row.sourceAt+86400000)note.append(' Opens ',recallDueTime(row.sourceAt+86400000),'.');
          else note.append(' Available to review.');
          children.push(note);
        }
      }
      if (focus === 'feedback') target = status;
    }
    view.approach.replaceChildren(...children);
    if (focus === 'choices') choices.firstElementChild?.focus();
    else if (focus === 'feedback' && retryResult) {
      // Keep the explanation, result, and both actions in the same short viewport.
      target.focus({ preventScroll: true });
      retryResult.scrollIntoView({ block: 'center', behavior: 'instant' });
    } else if (focus) target.focus();
  }

  function restorePrep(view, prep, moreApproachesOpen = false) {
    // A cold Code card may mount before the real City/catalog origin is
    // resolved. Preserve the saved city-only operation route, but never reveal
    // it until the exact existing origin gate validates the current job.
    if (['stock','shelf'].includes(prep.mode) && !approachFor(view.parent.id)) return;
    view.prep = prep;
    if (prep.mode === 'missed-list') return showMissedList(view,false);
    if (prep.mode === 'missed-card') return showMissedCard(view,prep.id,prep.revealed,prep.retry,false);
    if (prep.mode === 'mixed') return showThinkFirst(view, prep.round, false);
    if (prep.mode === 'dispatch-transfer') return showDispatchTransfer(view, prep.revealed, false);
    if (Object.hasOwn(drills, prep.mode)) return showOperations(view, prep.mode, prep.answers, prep.index, false, prep.retryUsed, prep.revealed);
    if (prep.mode === 'job') {
      const id = prep.id === view.parent.id || A.prompts.some(prompt => prompt.id === prep.id) ? prep.id : view.parent.id;
      showApproach(view, id, false);
      const more = view.approach.querySelector('.pp-more-approaches');
      if (moreApproachesOpen && more) more.open = true;
    }
  }

  function closeApproach(view, restoreFocus = true) {
    const entry = view.scratchRound?.heldOut?transferAction(view.scratchRound.trackId):view.scratchRound ? 'scratch-open' : 'think-open';
    view.scratchRound = null;
    view.prep = null;
    writeRoute(null);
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
    const trayHeading = el('div', 'pp-row pp-tray-heading');
    trayHeading.append(el('h4', null, 'Code pieces'), button('Tap to append', 'quick-mode', {
      pressed: view.quickAppend,
    }));
    tray.append(trayHeading);
    const available = exercise.tiles.filter(tile => !draft.order.includes(tile.id));
    for (const tile of available) {
      const piece = button(null, view.quickAppend ? 'append-piece' : 'select', {
        id: tile.id, style: 'pp-button pp-tile',
        pressed: view.quickAppend ? undefined : view.selected === tile.id,
        label: view.quickAppend ? 'Append: ' + tile.lines.join(' ') : undefined,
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
    else if (!draft.order.length) board.append(el('p', 'pp-subtle', view.quickAppend
      ? 'Tap a piece to add it at the end.'
      : 'Pick a piece to begin.'));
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

  function draw(view, focusAction, previewOpen = view.preview?.parentElement?.open === true) {
    const { exercise, panel } = view;
    if (!exercise) return;
    panel.replaceChildren();
    view.input = null;
    view.preview = null;
    view.missionReward = null;

    const bar = el('div', 'pp-top');
    const heading = el('div');
    heading.append(el('p', 'pp-eyebrow', sameMission(view) ? 'This mission · Assisted Python' : starterDrill(view) ? 'Practice only' : 'Assisted practice'),
      el('h3', null, exercise.title || (exercise.mode === 'gap' ? 'Fill the gap' : getPracticeChallenge(exercise).title)));
    const mock = mockScoring(view);
    const write = button('Write Python', 'write');
    view.writeControl = write;
    view.mockBoard = el('p', 'pp-mock-note');
    view.mockBoard.id = 'pp-mock-board';
    heading.lastElementChild.tabIndex = -1;
    heading.lastElementChild.dataset.ppTitle = '';
    bar.append(heading, write);
    panel.append(bar, view.mockBoard);
    let handoffHint=null;
    if (canCarryDraft(view)) {
      const choice = el('div', 'pp-row pp-reset');
      if(mock){
        if (view.transferConfirm) {
          const warning = 'This will replace your Python draft. Submissions for this problem will be marked assisted and won’t count toward timed mocks.';
          choice.append(el('span', null, warning), button('Copy as assisted Python', 'transfer'),
            button('Keep typed draft', 'cancel-transfer'));
        } else {
          choice.append(el('span', 'pp-subtle', 'You can return to Python without copying these pieces.'),
            button('Use assembled Python', 'confirm-transfer'));
        }
      }else{
        choice.append(el('span','pp-subtle','Write Python copies these pieces, even if unfinished. Your prior typed draft stays recoverable.'));
        choice.append(button('Keep typed draft','write-no-copy',{style:'pp-button pp-quiet'}));
      }
      if(mock)panel.append(choice);else handoffHint=choice;
    }
    if (exercise.mode === 'tiles' && view.scope === 'library') {
      const group = el('div', 'pp-row pp-exercises');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', 'Practice challenges');
      for (const id of M.challengeIds) {
        const challenge = findChallenge(id);
        if (challenge) group.append(button(challenge.title, 'exercise', { id, pressed: exercise.id === id }));
      }
      panel.append(group, el('p', 'pp-subtle', 'Practice only. This does not change your current mission or earn City rewards.'));
    } else if (exercise.mode === 'gap') {
      panel.append(button('Back to code pieces', 'exercise', { id: 'contains-duplicate' }));
    }
    if (starterDrill(view)) {
      panel.append(button('Back to Two Sum', 'exercise', { id: STARTER }),
        el('p', 'pp-subtle', 'This practice does not award city supplies or interview mastery.'));
    }
    if (sameStarter(view)) panel.append(el('p', 'pp-subtle', CITY_BRIEF));
    if (sameMission(view)) {
      view.missionReward = el('p', 'pp-subtle');
      view.missionReward.dataset.ppMissionReward = '';
      panel.append(view.missionReward);
    }
    panel.append(el('p', 'pp-prompt', exercise.prompt || getPracticeChallenge(exercise).prompt));
    if (exercise.think) panel.append(el('p', 'pp-think', exercise.think));
    const actions = el('div', 'pp-row pp-run code-action-row');
    actions.setAttribute('role', 'group');
    actions.setAttribute('aria-label', 'Run assembled Python');
    actions.append(button('Run examples', 'run'), button('Check solution', 'check', { style: 'pp-button pp-primary' }));
    panel.append(actions);
    // Do not push the primary judge controls below the short-phone viewport.
    if(handoffHint)panel.append(handoffHint);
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
    view.starterReceipt = sameStarter(view) ? el('p', 'pp-subtle',
      'Starter supplies already earned. Check solution to test this draft.') : null;
    result.append(view.runNote, view.notice, view.saveNote);
    if (view.starterReceipt) result.append(view.starterReceipt);
    view.cityReturn = button('Return to City', 'return-city', { style: 'pp-button pp-primary' });
    view.cityReturn.hidden = true;
    result.append(view.build, view.cityReturn, view.follow);
    panel.append(result);
    if (exercise.mode === 'tiles') drawAssembly(view);
    else if (exercise.mode === 'choice') drawChoice(view);
    else drawGap(view);
    const footer = el('div', 'pp-footer');
    if (exercise.mode !== 'choice') {
      const details = el('details', 'pp-preview');
      details.open = previewOpen;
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

  // A judge belongs to an exact in-memory owner/job/board source, not to a
  // disposable card DOM node. Only mount's passive replacement path may
  // transfer its unique ticket; editing, closing or changing routes clears it.
  function missionBoardMatches(view, run) {
    return !!view && !!run && run.owner === state && view.ticket === run.ticket
      && view.parent.id === run.id && liveChallenge()?.id === run.id
      && sameMission(view) && !view.panel.hidden
      && M.code(view.exercise, view.draft) === run.source
      && (!construction()?.currentView || construction().currentView() === 'challenge');
  }
  function missionRunMatches(view, run) {
    return missionBoardMatches(view, run) && view.missionRun === run
      && prepContext(run.id) === run.job;
  }
  function restoreMissionRun(previous, view) {
    const run = previous.missionRun || previous.missionReceipt;
    if (!missionBoardMatches(previous, run)
        || !sameMission(view) || view.parent.id !== run.id
        || M.code(view.exercise, view.draft) !== run.source) return false;
    if (previous.busy && missionRunMatches(previous, run)) {
      previous.missionRun = null;
      view.missionRun = run;
      view.ticket = run.ticket;
      view.busy = true;
      setNotice(view, previous.noticeValue, previous.noticeTone);
      return true;
    }
    // A committed solve can consume its catalog job before the canonical
    // result returns. Retain presentation lineage only, never the pending
    // token or isCurrent permission, for that exact old job -> no job change.
    // An actual recorded result is required before this can mark a board.
    if (run.job && prepContext(run.id) === '') {
      previous.missionRun = previous.missionReceipt = null;
      view.missionReceipt = run;
      view.ticket = run.ticket;
    }
    return false;
  }

  async function runMission(view, challenge, source) {
    const run = {owner:state,id:challenge.id,source,job:prepContext(view.parent.id),ticket:++view.ticket};
    view.missionRun = run;
    const currentRun = () => {
      // A synchronous render may detach the old card just before the
      // MutationObserver's mount. Reconcile the live matching board once,
      // rather than invalidating a judge solely because layout changed.
      if (missionRunMatches(active, run) && !active.panel.isConnected) mount();
      return missionRunMatches(active, run) && active.panel.isConnected;
    };
    if (!currentRun() || typeof submitCode !== 'function') { view.missionRun = null; return; }
    view.busy = true;
    setNotice(view, 'Running Python…');
    updateButtons(view);
    try {
      const result = await submitCode({ kind: 'assemble', challengeId: challenge.id, source, isCurrent: currentRun });
      const recordedReceipt = () => result?.recorded && result.passed && !!run.job
        && (active?.missionReceipt === run || active?.missionRun === run)
        && missionBoardMatches(active, run) && prepContext(run.id) === '';
      if (recordedReceipt() && !active.panel.isConnected) mount();
      const live = currentRun() ? active
        : recordedReceipt() && active.panel.isConnected ? active : null;
      if (!live || result?.status === 'stale') return;
      const failure = result?.failure;
      if (result?.status === 'passed') {
        live.passed = true;
        setNotice(live, result.recorded
          ? 'Mission cleared. This was an assisted solve.'
          : 'All Python tests passed. Replay complete. No Daily Quest credit.', 'pass');
        // A scored first pass has the existing full City reward celebration.
        // The accepted button is still visible when its overlay closes.
        acceptBoard(live, false);
        live.busy = false;
        updateButtons(live);
      } else if (result?.status === 'visible' && failure) {
        setNotice(live, 'Example ' + (failure.index + 1) + ' · Expected ' + failure.expected + '. Got ' + (failure.error || failure.actual) + '.', 'fail');
      } else if (result?.status === 'hidden') {
        const check = M.sourceAdvice?.(challenge.id,source,'hidden') || live.exercise.hiddenCheck || 'Check nested pairs, empty input, and where the final return belongs.';
        setNotice(live, 'Examples passed, but another test failed. ' + check, 'fail');
      } else if (result?.status === 'busy') {
        setNotice(live, 'A Python submission is still running. Try again in a moment.');
      } else setNotice(live, [result?.message || 'Python did not finish all the tests. Try again.',M.sourceAdvice?.(challenge.id,source,result?.message)].filter(Boolean).join(' '), 'fail');
    } catch {
      if (currentRun()) setNotice(active, 'Python could not complete this run. Try again.', 'fail');
    } finally {
      const stillMatching = currentRun();
      // Clear only our own in-flight token, never a later retry or edited
      // board. A context switch leaves no stranded Running notice.
      if (active?.missionRun === run) {
        const live = active;
        live.missionRun = null;
        live.busy = false;
        if (live.noticeValue === 'Running Python…' || (!stillMatching && !(live.passed && live.accepted))) setNotice(live, '');
        if (live.panel.isConnected) updateButtons(live);
      }
      if (active?.missionReceipt === run) active.missionReceipt = null;
      if (view.missionRun === run) { view.missionRun = null; view.busy = false; }
    }
  }

  function finishStarter(view, challenge) {
    const ownJob = sameStarter(view) && liveChallenge()?.id === STARTER;
    if (!ownJob) return;
    const loop = construction();
    if (starterCityReady() && loop.currentView() === 'challenge') {
      loop.completeAssistedStarter(city()?.state, city()?.world, challenge);
    }
    if (buildReady(view)) setNotice(view, STARTER_FILLED, 'pass');
    else if (!starterCityReady() && !state.solved.includes(STARTER)
        && !city()?.state?.r4Construction?.starterSuppliesIssued) {
      // Keep only the current judged board eligible. Edits, a rerun and
      // leaving Assemble invalidate this result, not the saved pieces.
      view.starterWaiting = true;
      setNotice(view, cityBootFailed ? STARTER_RETRY : STARTER_WAIT, 'pass');
    } else setNotice(view, 'All Python tests passed. No new starter supplies awarded.', 'pass');
  }

  function resolveWaitingStarter() {
    const view = active;
    if (!view?.starterWaiting || !view.passed || !view.panel.isConnected
        || liveChallenge()?.id !== STARTER || !sameStarter(view)) return;
    if (cityBootFailed) {
      setNotice(view, STARTER_RETRY, 'pass');
    } else if (starterCityReady()) {
      view.starterWaiting = false;
      if (construction().currentView() === 'challenge') {
        finishStarter(view, getPracticeChallenge(view.exercise));
        if (!view.starterWaiting) acceptBoard(view, !view.starterEarnedBefore && earnedWithTiles());
      }
      else setNotice(view, 'City is ready. Go back to Two Sum and check your solution to claim supplies.', 'pass');
      updateButtons(view);
    }
  }

  async function run(view, includePrivate) {
    if (!view.exercise || isAccepted(view) || view.busy || runtimeStatus() !== 'ready' || !M.ready(view.exercise, view.draft)) return;
    const challenge = getPracticeChallenge(view.exercise);
    const source = M.code(view.exercise, view.draft);
    if (!challenge || typeof judge !== 'function') return;
    if (sameMission(view) && includePrivate) return runMission(view, challenge, source);
    const ticket = ++view.ticket;
    const currentRun = () => active === view && view.panel.isConnected && view.ticket === ticket && liveChallenge()?.id === view.parent.id;
    view.busy = true;
    view.passed = false;
    view.starterEarnedBefore = earnedWithTiles();
    view.starterWaiting = false;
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
        setNotice(view, [visible.detail || 'Python did not finish the examples. Try again.',M.sourceAdvice?.(challenge.id,source,visible.detail)].filter(Boolean).join(' '), 'fail');
      } else if (!includePrivate) {
        setNotice(view, 'Examples passed. Check the solution when you’re ready.', 'pass');
      } else {
        const checked = M.verdict(await judge(challenge, source, challenge.hidden), challenge.hidden.length, true);
        if (!currentRun()) return;
        if (checked.kind === 'pass') {
          view.passed = true;
          if (sameStarter(view)) finishStarter(view, challenge);
          else setNotice(view, starterDrill(view)
            ? 'All checks passed. Looking first means only earlier crates can match.'
            : 'Assisted practice complete. All Python tests passed.', 'pass');
          if (!view.starterWaiting) acceptBoard(view, sameStarter(view)
            ? !view.starterEarnedBefore && earnedWithTiles() : firstPracticeAcceptance(view));
          if (view.follow) view.follow.hidden = !followReady(view);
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
    if (view !== active) return;
    if(action==='restore-typed')return restoreTyped(view,Number(id));
    if (action === 'paid-starter') {
      construction()?.resumePaidStarter?.(city()?.state, city()?.world, view.parent.id, id, { focusPlacement: event.detail === 0 });
      return syncPaidStarter(view);
    }
    if (action === 'think-open') return showApproach(view, view.parent.id);
    if (action === 'approach-close') return closeApproach(view);
    if(action==='held-out-open'||/^held-out-[a-z]+-open$/.test(action)){
      const heldTrack=transferTracks().find(t=>transferAction(t.trackId)===action);
      if(heldTrack)return openHeldOut(view,heldTrack.trackId);
    }
    if (action === 'scratch-open') return openScratchProblem(view);
    if (action === 'scratch-resume') {
      const problem = H?.resume(storage('localStorage'));
      if (problem?.id === id) return openScratchProblem(view, problem);
      return addScratchEntry(view);
    }
    if (action === 'scratch-select') {
      const problem = H?.problems.find(option => option.id === id);
      if (problem && view.scratchRound&&!view.scratchRound.heldOut) return openScratchProblem(view, problem);
    }
    if (action === 'scratch-check') return void checkScratch(view);
    const prep = view.prep;
    const atJob = prep?.mode === 'job';
    const round = prep?.mode === 'mixed' ? prep.round : null;
    if (action === 'prep-job') return showApproach(view, view.parent.id);
    if(action==='missed-open'&&prep&&R?.rows(storage('localStorage')).length)return showMissedList(view);
    if(action==='missed-card'&&prep?.mode==='missed-list')return showMissedCard(view,id);
    if(prep?.mode==='missed-card'&&!timedMockActive()){
      if(action==='missed-reveal'&&!prep.revealed)return showMissedCard(view,prep.id,true,prep.retry,'choices');
      if(action==='missed-retry'&&!prep.retry&&R.load(storage('localStorage'),prep.id)?.first)return showMissedCard(view,prep.id,false,true);
      if(action==='missed-answer'&&prep.revealed&&R.choose(storage('localStorage'),prep.id,id,prep.retry)){
        window.Codeopolis?.events?.emit?.('missed-operation:changed');
        return showMissedCard(view,prep.id,true,false,'feedback');
      }
    }
    if (action === 'mixed-open') return showThinkFirst(view, prep?.round);
    if (action === 'mixed-again') return showThinkFirst(view);
    if (action === 'dispatch-open' && (round || atJob)) return showDispatchTransfer(view, false, 'heading', atJob);
    if (prep?.mode === 'dispatch-transfer') {
      if (action === 'dispatch-back') return prep.dispatchFromJob ? showApproach(view, view.parent.id) : showThinkFirst(view, prep.round);
      if (action === 'dispatch-reveal') return showDispatchTransfer(view, true, 'choices');
      if (action === 'dispatch-answer' && prep.revealed && T.choose(storage('localStorage'), id)) {
        return showDispatchTransfer(view, true, 'feedback');
      }
    }
    if (action === 'think-next' && round) return showThinkFirst(view, { index: round.index + 1 });
    if (action === 'think-reveal' && round) return showThinkFirst(view, { ...round, revealed: true }, 'choices');
    if (action === 'think-retry' && round?.answer != null) {
      const prompt = A.variants[round.index];
      if (prompt?.retry && round.answer !== prompt.correct) {
        return showThinkFirst(view, { ...round, answer: undefined }, 'choices');
      }
    }
    if (action === 'think-answer' && round?.revealed && round.answer == null
        && A.variants[round.index]?.choices.some(choice => choice[0] === id)) {
      H?.begin(storage('localStorage'));
      T?.begin(storage('localStorage'), A.variants[round.index].id);
      return showThinkFirst(view, { ...round, answer: id }, 'feedback');
    }
    if (action === 'approach-prompt' && atJob && A.prompts.some(prompt => prompt.id === id)) return showApproach(view, id);
    if (action === 'approach-reveal' && atJob) {
      const prompt = approachFor(prep.id);
      if (!prompt) return;
      if (A.expose(state, prompt.id)) persist(false);
      return showApproach(view, prompt.id, 'choices');
    }
    if (action === 'approach-write' && prep) {
      closeApproach(view, false);
      return view.editor.focus();
    }
    const operationsDrill = drills[prep?.mode];
    const fromOperations = operationsDrill?.codingNav && view.parent.id === operationsDrill.id;
    if (action === 'approach-assemble' && (fromOperations || (atJob && prep.id === view.parent.id))
        && (A.answer(state, view.parent.id) != null || M.get(view.parent.id)?.mission)) {
      const exercise = M.get(view.parent.id);
      if (exercise?.mode !== 'tiles') return;
      closeApproach(view, false);
      start(view, exercise, false);
      return view.panel.querySelector('[data-pp-title]')?.focus();
    }
    if (action === 'approach-answer' && atJob) {
      if (!approachFor(prep.id) || !A.choose(state, prep.id, id)) return;
      persist(false);
      return showApproach(view, prep.id, 'feedback');
    }
    if (action === 'operation-open' && atJob && Object.hasOwn(drills, id) && prep.id === drills[id].id) {
      return showOperations(view, id, [], 0);
    }
    if (prep && Object.hasOwn(drills, prep.mode)) {
      if (action === 'operation-reveal' && !prep.revealed) return showOperations(view, prep.mode, prep.answers, prep.index, 'choices', prep.retryUsed, true);
      if (action === 'operation-next' && prep.answers[prep.index] != null) {
        return showOperations(view, prep.mode, prep.answers, prep.index + 1);
      }
      if (action === 'operation-retry') {
        if (prep.retryUsed) return;
        const drill = drills[prep.mode];
        const answers = drill.model.retry?.(prep.answers, prep.index);
        if (answers) showOperations(view, prep.mode, answers, prep.index, 'choices', drill.singleRetry, true);
        return;
      }
      if (action === 'operation-answer' && prep.revealed) {
        const model=drills[prep.mode].model;
        const answers = model.record(prep.answers, prep.index, id);
        if (answers) {
          const missed=A?.missedOperations,step=model.steps[prep.index];
          if(missed?.sourceCard(prep.mode,step.id)&&!timedMockActive()&&missed.noteMiss(storage('localStorage'),prep.mode,step.id,id))
            window.Codeopolis?.events?.emit?.('missed-operation:changed');
          showOperations(view, prep.mode, answers, prep.index, 'feedback', prep.retryUsed);
        }
        return;
      }
    }
    if (action === 'open' || action === 'library-open') {
      const current = M.get(view.parent.id);
      const library = action === 'library-open' || current?.mode !== 'tiles';
      const exercise = library && !current?.library ? M.get(M.challengeIds[0]) : current;
      start(view, exercise, library);
      view.panel.querySelector('[data-pp-title]')?.focus({ preventScroll: true });
      return;
    }
    if (!view.exercise) return;
    if (action === 'mock-python' || action === 'write-no-copy') return writePython(view, false, false);
    if (action === 'write') return writePython(view);
    if (action === 'back-code') return close(view, false);
    if (action === 'confirm-transfer' || action === 'cancel-transfer') {
      view.transferConfirm = action === 'confirm-transfer';
      return draw(view, view.transferConfirm ? 'cancel-transfer' : 'confirm-transfer');
    }
    if (action === 'transfer' && view.transferConfirm) return writePython(view, true);
    if (action === 'build') return construction()?.openStarterBuild(city()?.state, city()?.world);
    if (action === 'return-city' && sameMission(view) && isAccepted(view)) {
      if (window.Codeopolis?.ionicShell?.go) return window.Codeopolis.ionicShell.go('city');
      return window.switchTab?.('city');
    }
    if (action === 'exercise') {
      start(view, M.get(id), view.scope === 'library');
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
    if (action === 'quick-mode' && view.exercise?.mode === 'tiles') {
      const key = boardKey(view.exercise, view.scope);
      view.quickAppend = !view.quickAppend;
      if (view.quickAppend) quickAppendBoards.add(key);
      else quickAppendBoards.delete(key);
      view.selected = null;
      return draw(view, 'quick-mode');
    }
    if (action === 'append-piece' && view.quickAppend && view.exercise?.mode === 'tiles') {
      if (view.draft.order.includes(id)) return;
      const order = view.draft.order;
      if (!commit(view, M.change(view.exercise, view.draft, { type: 'put', id, index: order.length }))) return;
      view.selected = null;
      draw(view);
      const next = view.panel.querySelector('[data-pp-tile]')
        || view.panel.querySelector('[data-pp-action="run"]:not(:disabled)')
        || view.panel.querySelector('[data-pp-action="quick-mode"]');
      next?.focus({ preventScroll: true });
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
        view.saveBlocked = !M.save(storage('localStorage'), view.exercise, view.draft, view.scope);
      } else {
        view.draft = M.fresh(view.exercise);
        view.history = [];
        view.saveBlocked = !M.clear(storage('localStorage'), view.exercise, view.scope);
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
      draw(view);
      const focus = action === 'put'
        ? view.panel.querySelector('[data-pp-tile], [data-pp-action="run"]:not(:disabled)')
        : action === 'remove' ? view.panel.querySelector('[data-pp-tile="' + tileId + '"]')
          : view.panel.querySelector('[data-pp-action="' + action + '"]:not(:disabled)')
            || view.panel.querySelector('[data-pp-piece="' + tileId + '"]');
      focus?.focus({ preventScroll: true });
    }
  }

  // The new card can be mounted before the same Code surface is visible.
  // Keep the exact return intent briefly through that layout transaction,
  // but never reclaim focus after a new user gesture or another workspace.
  function clearReturnFocus() {
    returnFocus = null;
    if (returnFrame) cancelAnimationFrame(returnFrame);
    returnFrame = 0;
  }
  function restoreReturnFocus(view) {
    const request = returnFocus;
    if (!request) return;
    const selected = document.querySelector('#codeopolisIonicShell')?.dataset.view
      || document.querySelector('.tabs button.active[data-tab]')?.dataset.tab
      || document.body.dataset.codeopolisView || 'challenge';
    if (request.mission !== liveChallenge()?.id || selected !== 'challenge'
        || performance.now() >= request.until || document.activeElement !== document.body) {
      clearReturnFocus();
      return;
    }
    if (view?.parent.id === request.mission) {
      let target = null;
      if (request.kind === 'board-run') {
        if (view.exercise?.id !== request.exercise || view.scope !== request.scope || view.panel.hidden) {
          clearReturnFocus();
          return;
        }
        target = view.panel.querySelector('[data-pp-action="run"]:not(:disabled)');
      } else if (!view.switcher.hidden) {
        target = request.kind === 'editor' ? view.editor : view.switcher.querySelector('[data-pp-action="think-open"]');
      }
      if (target?.isConnected && !target.disabled && target.getClientRects().length && getComputedStyle(target).visibility === 'visible') {
        target.focus({ preventScroll: true });
        if (document.activeElement === target) { clearReturnFocus(); return; }
      }
    }
    if (!returnFrame) returnFrame = requestAnimationFrame(() => {
      returnFrame = 0;
      restoreReturnFocus(active);
    });
  }
  function mount() {
    scheduled = false;
    const editor = document.querySelector('#challengeTab #editor');
    const card = editor?.closest('.challenge');
    const parent = liveChallenge();
    if (!card || !parent) return;
    if (pendingBoardUndo && pendingBoardUndo.parent !== parent.id) pendingBoardUndo = null;
    if (active?.editor === editor && active.parent.id === parent.id && active.panel.isConnected) {
      if(active.scratchRound?.heldOut){
        const gate=transferTrack(active.scratchRound.trackId)?.gate(state);
        if(!gate?.ready||gate.sourceAt!==active.scratchRound.sourceAt||timedMockActive())closeApproach(active,false);
      }
      if (['missed-list','missed-card'].includes(active.prep?.mode)&&timedMockActive())closeApproach(active,false);
      if (['stock','shelf'].includes(active.prep?.mode) && (active.prepContext !== prepContext(parent.id) || !approachFor(parent.id))) closeApproach(active, false);
      if (!active.prep && !active.exercise) {
        const route = readRoute();
        if (route?.parent === parent.id && ['stock','shelf'].includes(route.prep?.mode)
            && route.context === prepContext(parent.id) && approachFor(parent.id)) restorePrep(active, route.prep);
      }
      addScratchEntry(active);
      updateScratch(active);
      updateButtons(active);
      syncEditorRecovery(active);
      restoreReturnFocus(active);
      return;
    }
    const previous = active?.parent.id === parent.id ? active : null;
    if (active?.editor === editor) {
      active.panel.remove();
      active.approach.remove();
      active.switcher.remove();
      active.paidStarter.remove();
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
    if (prompt || A?.variants.length) switcher.append(button('Think first', 'think-open'));
    const board = M.get(parent.id);
    const hasTiles = board?.mode === 'tiles';
    const openPractice = button(hasTiles ? 'Assemble' : 'Practice library', 'open', { style: 'pp-button pp-primary' });
    const mockEntry = el('p', 'pp-mock-note');
    mockEntry.id = 'pp-mock-entry';
    mockEntry.hidden = true;
    switcher.append(openPractice, mockEntry,
      el('span', 'pp-subtle', hasTiles
        ? (parent.id === STARTER ? CITY_BRIEF + ' Assemble keeps its own saved code pieces.' : board.mission
          ? 'Assemble resumes the saved code pieces, not a conversion of your typed Python.'
          : 'Practice with code pieces instead of typing every line.')
        : 'Try code pieces on separate practice problems. This does not switch your current mission.'));
    if (hasTiles && board.library) switcher.append(button('Practice library', 'library-open', { style: 'pp-button pp-quiet' }));
    const paidStarter = button('', 'paid-starter', { style: 'pp-button pp-paid-starter' });
    paidStarter.dataset.ppPaidStarter = '';
    paidStarter.hidden = true;
    const recovery=el('section','pp-editor-recovery');recovery.hidden=true;switcher.append(recovery);
    const view = { parent, editor, card, panel, approach, switcher, paidStarter, openPractice, mockEntry, recovery, ticket: 0, noticeValue: '', noticeTone: '', busy: false };
    active = view;
    panel.addEventListener('click', event => handleClick(view, event));
    switcher.addEventListener('click', event => handleClick(view, event));
    approach.addEventListener('click', event => handleClick(view, event));
    paidStarter.addEventListener('click', event => handleClick(view, event));
    card.prepend(paidStarter, switcher, panel, approach);
    syncMockScoring(view);
    syncNeighborhoodBrief(view);
    syncPaidStarter(view);
    syncEditorRecovery(view);
    addScratchEntry(view);
    const route = readRoute();
    if (previous?.scratchRound) showScratch(view, previous.scratchRound, false);
    else if (previous?.prep && previous.prepContext === prepContext(parent.id)) {
      // A runtime redraw replaces the details element even though the same
      // approach is active. Keep already exposed touch targets available.
      restorePrep(view, previous.prep, previous.approach.querySelector('.pp-more-approaches')?.open === true);
    } else if (previous?.exercise) {
      // A readiness or layout render can replace the card while storage is disabled.
      start(view, previous.exercise, previous.scope === 'library');
      view.draft = previous.draft;
      view.history = previous.history;
      view.selected = previous.selected;
      view.passed = previous.passed;
      view.accepted = previous.accepted;
      view.starterEarnedBefore = previous.starterEarnedBefore;
      view.starterWaiting = previous.starterWaiting;
      view.saveBlocked = previous.saveBlocked;
      view.transferConfirm = previous.transferConfirm;
      if (!restoreMissionRun(previous, view) && !previous.busy) setNotice(view, previous.noticeValue, previous.noticeTone);
      draw(view, previous.transferFocus, previous.preview?.parentElement?.open === true);
    } else if (route?.parent === parent.id) {
      if (route.prep && route.context === prepContext(parent.id)) restorePrep(view, route.prep);
      else if (route.exercise) start(view, M.get(route.exercise), route.library);
    }
    restoreReturnFocus(view);
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(mount);
  }
  // Touch browsers may release on Write Python but retarget their subsequent
  // compatibility click. Keep the genuine press/release identity, finishing at
  // native click time (so the new editor retains focus after native mouse
  // focus handling). If no click arrives, finish once after a short grace.
  // Mouse and keyboard activation still use the usual delegated click path.
  function bindWriteTouch() {
    let press=null,released=null,completed=null,wait=null;
    const near=(a,e)=>Math.hypot(e.clientX-a.x,e.clientY-a.y)<=12;
    function clearRelease(){clearTimeout(wait);wait=null;released=null;}
    function finish(p){
      clearRelease();
      if(p.view!==active||!p.view.exercise||p.view.panel.hidden||
          p.view.parent.id!==liveChallenge()?.id||!p.view.editor.isConnected)return false;
      completed={x:p.x,y:p.y,id:p.id,at:performance.now()};
      writePython(p.view,false,p.action==='write');
      return true;
    }
    document.addEventListener('pointerdown',e=>{
      clearRelease();completed=null;press=null;
      if(!e.isTrusted||e.pointerType!=='touch'||!e.isPrimary)return;
      const button=e.target.closest?.('button[data-pp-action="write"],button[data-pp-action="write-no-copy"]');
      if(button&&!button.disabled&&active?.exercise&&active.panel.contains(button))
        press={button,action:button.dataset.ppAction,view:active,id:e.pointerId,x:e.clientX,y:e.clientY};
    },true);
    document.addEventListener('pointermove',e=>{
      if(press?.id===e.pointerId&&!near(press,e))press=null;
    },true);
    document.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId)press=null},true);
    document.addEventListener('pointerup',e=>{
      if(press?.id!==e.pointerId)return;
      const p=press;press=null;
      if(!e.isTrusted||!near(p,e)||e.target.closest?.('button')!==p.button||
          p.view!==active||!p.view.exercise||p.view.panel.hidden||!p.view.editor.isConnected||
          !p.button.isConnected||p.button.dataset.ppAction!==p.action||p.button.disabled)return;
      released={view:p.view,action:p.action,x:e.clientX,y:e.clientY,id:e.pointerId,at:performance.now()};
      const token=released;
      wait=setTimeout(()=>{if(released===token)finish(token)},100);
    },true);
    document.addEventListener('click',e=>{
      if(!e.isTrusted||!e.detail)return;
      const p=released||completed;
      if(!p||performance.now()-p.at>=700||!(e.pointerId===p.id||near(p,e)))return;
      if(released&&!finish(p))return;
      completed=null;
      e.preventDefault();e.stopImmediatePropagation();
    },true);
  }

  // A genuine approach-return or delayed retry gesture can straddle a
  // passive same-job Challenge redraw, unlike the disposable button
  // carrying its click. Transfer only the exact route, durable recall
  // record and same visible action; never submit an answer or transfer a
  // different lesson, job, editor owner, gesture or tab.
  function approachWriteIdentity(view,action='approach-write') {
    const tab = document.querySelector('#codeopolisIonicShell')?.dataset.view
      || document.querySelector('.tabs button.active[data-tab]')?.dataset.tab
      || document.body.dataset.codeopolisView || 'challenge';
    if (tab !== 'challenge' || !view?.prep || view.approach.hidden || !view.approach.isConnected
        || !view.editor.isConnected || view.parent.id !== liveChallenge()?.id
        || view.prepContext !== prepContext(view.parent.id)) return null;
    let recall=null;
    if(action==='missed-retry'){
      const prep=view.prep,record=R?.load(storage('localStorage'),prep.id);
      if(prep.mode!=='missed-card'||prep.retry||timedMockActive()||!record?.first)return null;
      recall=JSON.stringify(record);
    }else if(action!=='approach-write')return null;
    return { owner: state, mission: view.parent.id, context: view.prepContext, route: JSON.stringify(view.prep),action,recall };
  }

  // The base renderer temporarily replaces the long result with a much
  // shorter typed card. Its Code scrollport can clamp scrollTop even if
  // the same missed operation is restored in the following microtask.
  // Preserve the visible Retry anchor only for that exact result.
  function captureMissedRetryAnchor(view) {
    const mark=approachWriteIdentity(view,'missed-retry');
    const scroll=document.querySelector('#challengeTab');
    const b=mark&&view.approach.querySelector('[data-pp-action="missed-retry"]');
    if(!scroll?.isConnected||!b?.isConnected||b.disabled)return null;
    const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    if(hit!==b&&!b.contains(hit))return null;
    return {mark,scroll,top:r.top,left:r.left,width:scroll.clientWidth,height:scroll.clientHeight};
  }
  function restoreMissedRetryAnchor(anchor,view) {
    if(!anchor)return;
    const {mark,scroll}=anchor,live=approachWriteIdentity(view,'missed-retry');
    if(!live||mark.owner!==live.owner||mark.mission!==live.mission||mark.context!==live.context||
       mark.route!==live.route||mark.recall!==live.recall||!scroll.isConnected||
       scroll!==document.querySelector('#challengeTab')||scroll.clientWidth!==anchor.width||scroll.clientHeight!==anchor.height)return;
    const b=view.approach.querySelector('[data-pp-action="missed-retry"]');
    if(!b?.isConnected||b.disabled)return;
    const r=b.getBoundingClientRect();
    if(Math.abs(r.left-anchor.left)>1)return;
    scroll.scrollTop+=r.top-anchor.top;
  }

  function bindApproachWriteTouch() {
    let press=null,released=null,completed=null,wait=null;
    const near=(p,e)=>Math.hypot(e.clientX-p.x,e.clientY-p.y)<=12;
    const clear=()=>{clearTimeout(wait);wait=null;released=null};
    const target=e=>e?.closest?.('button[data-pp-action="approach-write"],button[data-pp-action="missed-retry"]');
    function matches(mark) {
      const live=approachWriteIdentity(active,mark.action);
      return !!live&&mark.owner===live.owner&&mark.mission===live.mission
        &&mark.context===live.context&&mark.route===live.route&&mark.recall===live.recall;
    }
    function owns(mark,x,y){
      const b=target(document.elementFromPoint(x,y));
      return !!b&&b.dataset.ppAction===mark.action&&!b.disabled&&b.isConnected&&active?.approach.contains(b);
    }
    function finish(mark){
      clear();
      if(!matches(mark)||!owns(mark,mark.x,mark.y))return false;
      completed={x:mark.x,y:mark.y,id:mark.id,at:performance.now()};
      const view=active;
      if(mark.action==='missed-retry')showMissedCard(view,view.prep.id,false,true);
      else{closeApproach(view,false);view.editor.focus()}
      return true;
    }
    document.addEventListener('pointerdown',e=>{
      clear();press=null;completed=null;
      if(!e.isTrusted||e.pointerType!=='touch'||!e.isPrimary)return;
      const b=target(e.target),identity=b&&approachWriteIdentity(active,b.dataset.ppAction);
      if(identity&&b&&!b.disabled&&active.approach.contains(b))
        press={...identity,id:e.pointerId,x:e.clientX,y:e.clientY};
    },true);
    document.addEventListener('pointermove',e=>{if(press?.id===e.pointerId&&!near(press,e))press=null},true);
    document.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId)press=null;if(released?.id===e.pointerId)clear()},true);
    document.addEventListener('pointerup',e=>{
      if(press?.id!==e.pointerId)return;
      const p=press;press=null;
      if(!e.isTrusted||!near(p,e)||!matches(p)||!owns(p,e.clientX,e.clientY))return;
      released={...p,x:e.clientX,y:e.clientY,at:performance.now()};
      const token=released;wait=setTimeout(()=>{if(released===token)finish(token)},100);
    },true);
    document.addEventListener('keydown',e=>{if(e.isTrusted){press=null;clear();completed=null}},true);
    document.addEventListener('click',e=>{
      if(!e.isTrusted||!e.detail)return;
      const p=released||completed;
      if(!p||performance.now()-p.at>=700||!(e.pointerId===p.id||near(p,e)))return;
      if(released&&!finish(p))return;
      completed=null;e.preventDefault();e.stopImmediatePropagation();
    },true);
  }

  function boot() {
    bindWriteTouch();
    bindApproachWriteTouch();
    // A pending return is a layout repair, never permission to compete with
    // another tap, key, or a deliberate focus change.
    for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, e => {
      if (e.isTrusted) clearReturnFocus();
    }, true);
    document.addEventListener('focusin', e => {
      if (e.target !== document.body) clearReturnFocus();
    }, true);
    window.addEventListener('blur', clearReturnFocus);
    const render = window.renderChallenge;
    if (typeof render === 'function') {
      window.renderChallenge = function (...args) {
        const entry = active?.switcher.querySelector('[data-pp-action="think-open"]');
        const parentId = liveChallenge()?.id;
        if (active?.transferConfirm && active.parent.id === parentId) {
          const focused = document.activeElement;
          const action = focused?.dataset?.ppAction;
          active.transferFocus = active.panel.contains(focused) && (action === 'cancel-transfer' || action === 'transfer')
            ? action : null;
        }
        // Same-mission readiness can replace the whole card just after a
        // deliberate return to Think first or Write Python. Preserve the
        // exact focused control, not focus on an unrelated mission/tab.
        const editor = active?.editor;
        const focused = document.activeElement;
        const boardRun = active?.exercise&&!active.panel.hidden
          ? active.panel.querySelector('[data-pp-action="run"]:not(:disabled)') : null;
        const kind = active?.parent.id===parentId ? focused===editor ? 'editor'
          : focused===entry ? 'think' : boardRun&&focused===boardRun ? 'board-run' : null : null;
        const target = kind==='editor' ? editor : kind==='board-run' ? boardRun : entry;
        const boardIntent = kind==='board-run' ? {exercise:active.exercise.id,scope:active.scope} : {};
        if (returnFocus?.mission !== parentId) clearReturnFocus();
        const retryAnchor=captureMissedRetryAnchor(active);
        const result = render.apply(this, args);
        if(retryAnchor)queueMicrotask(()=>{
          // Mount now if the actual same card was replaced. Do not wait
          // for an animation frame or allow an old gesture to retarget.
          if(!active?.editor.isConnected)mount();
          restoreMissedRetryAnchor(retryAnchor,active);
        });
        if (kind && target && !target.isConnected && document.activeElement === document.body) {
          returnFocus = {mission:parentId,kind,...boardIntent,until:performance.now()+3000};
          schedule();
        }
        return result;
      };
    }
    mount();
    const challenge = document.querySelector('#challengeTab');
    if (challenge) new MutationObserver(schedule).observe(challenge, { childList: true, subtree: true });
    // Runtime messages outside Challenge can change availability without replacing the editor.
    const runtime = document.querySelector('#pythonStatus');
    if (runtime) new MutationObserver(schedule).observe(runtime, { childList: true, subtree: true, attributes: true });
    window.Codeopolis?.events?.on?.('civilization:phaser-ready', () => {
      cityBootFailed = false;
      // Run after queued card redraws so only the live board can claim.
      schedule();
      queueMicrotask(resolveWaitingStarter);
    });
    window.Codeopolis?.events?.on?.('civilization:phaser-fallback', () => {
      cityBootFailed = true;
      schedule();
      queueMicrotask(resolveWaitingStarter);
    });
    for (const event of ['world:tool', 'economy:spent', 'world:building-placed',
      'world:building-unplaced', 'world:building-demolished', 'world:city-restored',
      'r4:neighborhood-completed']) window.Codeopolis?.events?.on?.(event, schedule);
    document.addEventListener('visibilitychange', schedule);
    window.addEventListener('pageshow', schedule);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
