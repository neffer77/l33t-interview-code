// Short, scenario-based reps. The only saved data is exposure and the first answer.
(() => {
  'use strict';
  const prompts = [
    {
      id: 'two-sum', title: 'Two Sum',
      prompt: 'Two crates must add up to a target weight. Return their original positions. In one pass, what should you keep for fast lookup?',
      correct: 'map',
      choices: [
        ['set', 'A set of earlier values', 'A set can tell you the other weight is present, but cannot give you its index. A dictionary maps weight to original index.'],
        ['map', 'A dictionary from weight to original index', 'Right. Look up the missing weight and get its original index directly. Check before storing the current crate so you never match it to itself.'],
        ['sum', 'The running sum of earlier values', 'A running sum combines every weight you saw. It cannot find the one partner or its position. Keep a dictionary of weights and their indices.'],
      ],
    },
    {
      id: 'contains-duplicate', title: 'Contains Duplicate',
      prompt: 'As crate IDs come in, stop as soon as one repeats. You do not need its position or frequency. What is the simplest tool for fast lookup?',
      correct: 'set',
      choices: [
        ['list', 'A list of every value already seen', 'A list works, but scanning it for every new ID can take quadratic time. A set is simpler for fast membership checks.'],
        ['counts', 'A dictionary of counts for each value', 'Counts would work, but you only need to know if an ID has appeared. A set does that without keeping counts.'],
        ['set', 'A set of values already seen', 'Right. Membership is all you need. Check the ID, then add it if it is new.'],
      ],
    },
    {
      id: 'num-islands', title: 'Number of Islands',
      prompt: 'To mark a whole island, a recursive visit checks a cell and can call itself on its neighbors. When should the visit return immediately?',
      correct: 'stop',
      choices: [
        ['stop', 'Outside the grid, on water, or already visited', 'Right. Return for water, out of bounds, or a cell already visited. Mark fresh land before calling its neighbors so two cells cannot keep calling each other.'],
        ['water', 'Only when the cell is water', 'Water is one stopping case. You also need to stop at the edge and on cells already visited, or you can go out of bounds or revisit forever.'],
        ['after', 'After calling all four neighbors', 'Check before recursing. Return early for outside the grid, water, or already-visited cells; otherwise the calls may never stop.'],
      ],
    },
  ];

  // These variants are not live challenges and never enter the save or judge.
  const variants = [
    {
      prompt: 'The depot reads one delivery ID at a time. Flag the first repeated ID. You never need its position or how many times it appeared. What would you remember for fast lookups?',
      correct: 'set',
      choices: [
        ['list', 'A list of all earlier IDs', 'A list works, but checking each new ID could scan the whole list. A set lets you check membership directly.'],
        ['counts', 'A dictionary of counts for every ID', 'Counts work, but they are extra bookkeeping here. You only need to know whether an ID is present.'],
        ['set', 'A set of IDs already seen', 'Right. Membership is enough. Check for the ID, then add it if it is new.'],
      ],
    },
    {
      prompt: 'The transit desk looks up a bay by station code. Different stations can share a bay. What would you store to return the bay quickly when someone gives you a code?',
      correct: 'map',
      choices: [
        ['map', 'A dictionary from station code to bay', 'Right. The code is the lookup key and the bay is its stored value. Different keys can share the same value.'],
        ['set', 'A set of station codes', 'A set can tell you the station exists, but not its bay. Store the bay as the value in a dictionary keyed by station code.'],
        ['reverse', 'A dictionary from bay to one station code', 'That is the reverse of the requested lookup, and a shared bay would overwrite a station. Use the station code as your key.'],
      ],
    },
    {
      prompt: 'Archive rooms can contain smaller rooms, with no fixed depth. Count all the boxes, including those in nested rooms. Which plan reuses the same counting rule at every level?',
      correct: 'recurse',
      choices: [
        ['first', 'Add only the room and its immediate children', 'That misses boxes deeper in the archive. Each smaller room needs to apply the same count to its own rooms.'],
        ['recurse', 'Call the same count on each smaller room and add the results', 'Right. Include the current room’s boxes and sum each smaller room’s count. A room with no smaller rooms is the base case: return just its own count.'],
        ['fixed', 'Write one loop for each of three levels', 'The depth is unknown, so three loops can miss boxes. Use a rule that works at any depth by solving one smaller room at a time.'],
      ],
    },
    {
      id: 'dispatch-removal',
      prompt: 'Two terminals at the dispatch desk receive the same tickets in the same order. What does each terminal print?',
      before: [
        'from collections import deque',
        '',
        'a = []',
        "a.append('Depot')",
        "a.append('Park')",
        'print(a.pop())',
        '',
        'b = deque()',
        "b.append('Depot')",
        "b.append('Park')",
        'print(b.popleft())',
      ].join('\n'),
      correct: 'park-depot',
      retry: true,
      trace: [
        'After append: [Depot, Park] in both.',
        'A prints Park; Depot remains.',
        'B prints Depot; Park remains.',
        'A: last in, first out (LIFO).',
        'B: first in, first out (FIFO).',
      ].join('\n'),
      choices: [
        ['depot-park', 'A: Depot · B: Park', 'The two results are reversed. A takes from the end; B takes from the front.'],
        ['park-park', 'A: Park · B: Park', 'A does print Park. B uses popleft(), not pop(), so it takes the older ticket.'],
        ['park-depot', 'A: Park · B: Depot', 'Right. append() put both tickets at the end in order. The removal methods take from opposite ends.'],
        ['depot-depot', 'A: Depot · B: Depot', 'B does print Depot. A uses list.pop() with no index, so it takes the newer ticket.'],
      ],
    },
  ];

  const dispatchScenario = {
    title: 'Morning dispatch',
    prompt: 'Two city crews each log Bridge, then Clinic. Crew A uses a stack; crew B uses a queue. Each crew dispatches one job, then both log Pump. B dispatches again, then A. Which jobs go out on those last two dispatches?',
    correct: 'clinic-pump',
    choices: [
      ['bridge-pump', 'B: Bridge · A: Pump', 'B already dispatched Bridge the first time; it cannot dispatch Bridge again.'],
      ['clinic-pump', 'B: Clinic · A: Pump', 'Right. B takes the oldest remaining job, Clinic. A takes its newest job, Pump.'],
      ['pump-pump', 'B: Pump · A: Pump', 'Pump is newest at both desks, but only A takes the newest. B serves in arrival order.'],
      ['pump-bridge', 'B: Pump · A: Bridge', 'That uses the wrong end at both desks. B serves the oldest; A removes the newest.'],
    ],
    trace: [
      'First dispatch: A sends Clinic; B sends Bridge.',
      'After Pump arrives: A [Bridge, Pump], B [Clinic, Pump].',
      'Then B sends Clinic; A sends Pump.',
      'A: list.pop() takes the newest job (LIFO).',
      'B: deque.popleft() takes the oldest job (FIFO).',
    ].join('\n'),
    python: [
      'from collections import deque',
      'a = ["Bridge", "Clinic"]',
      'b = deque(["Bridge", "Clinic"])',
      'a.pop()',
      'b.popleft()',
      'a.append("Pump")',
      'b.append("Pump")',
      'print(b.popleft(), a.pop())',
    ].join('\n'),
  };
  const dispatchKey = 'codeopolis.dispatchTransfer.v1';
  const dispatchDelay = 24 * 60 * 60 * 1000;
  const validDispatchChoice = id => dispatchScenario.choices.some(([choice]) => choice === id);
  function readDispatch(storage) {
    try {
      const saved = JSON.parse(storage?.getItem(dispatchKey) || '{}') || {};
      const began = Number.isSafeInteger(saved.began) && saved.began > 0 ? saved.began : null;
      return { began, answer: began != null && validDispatchChoice(saved.answer) ? saved.answer : null };
    } catch { return { began: null, answer: null }; }
  }
  function writeDispatch(storage, data) {
    try { storage?.setItem(dispatchKey, JSON.stringify(data)); return !!storage; }
    catch { return false; }
  }
  const dispatchTransfer = {
    scenario: dispatchScenario,
    load: readDispatch,
    begin(storage, scenarioId, now = Date.now()) {
      if (scenarioId !== 'dispatch-removal' || readDispatch(storage).began != null) return false;
      return writeDispatch(storage, { began: now, answer: null });
    },
    opensAt(storage) {
      const { began } = readDispatch(storage);
      if (began == null) return null;
      const deadline = began + dispatchDelay;
      return Number.isFinite(new Date(deadline).getTime()) ? deadline : null;
    },
    ready(storage, now = Date.now()) {
      const due = dispatchTransfer.opensAt(storage);
      return due != null && now >= due;
    },
    choose(storage, id, now = Date.now()) {
      const saved = readDispatch(storage);
      if (saved.answer != null || !validDispatchChoice(id) || !dispatchTransfer.ready(storage, now)) return false;
      return writeDispatch(storage, { ...saved, answer: id });
    },
  };

  // A briefing for this job, not another problem in the practice carousel.
  const stackBrief = {
    id: 'valid-parens', title: 'Valid Parentheses',
    prompt: 'These records use (), [] and {}. Every closing bracket must match its opener without crossing another pair. Which opener should you check next?',
    correct: 'stack',
    jobBrief: true,
    countsAsHint: false,
    choices: [
      ['totals', 'Keep a total for each bracket type', 'Totals match in ([)], but ) reaches past the still-open [. You need the order, not just the totals.'],
      ['stack', 'Check the most recent unmatched opener', 'Right. Check the last opener first: in ([)], ) finds [ on top. That mismatch makes the record invalid. A stack keeps this order.'],
      ['queue', 'Check the earliest unmatched opener', 'A queue would match ) to ( first in ([)] and miss the crossing. The most recent unmatched opener must close first.'],
    ],
  };

  // Each card uses its own short, real Python example. A wrong answer never
  // changes the next example or the job's saved first answer.
  const stackSteps = [
    {
      id: 'make', title: 'Make a stack', question: 'Which line makes an empty list you can use as a stack?',
      before: 'No stack yet', correct: 'list',
      choices: [
        ['dict', 'stack = {}', 'That makes a dictionary, not a list. Use [] for an empty list.', 'stack = {} (dict)'],
        ['list', 'stack = []', 'Yes. This list starts empty, and its last item will be the top of the stack.', 'stack = [] (list)'],
        ['set', 'stack = set()', 'That makes a set for membership, not a list with a last item. Use [].', 'stack = set() (set)'],
      ],
    },
    {
      id: 'push', title: 'Push an opener', question: 'You just read "[". Which line puts opener on top, at the end of this list?',
      before: "stack = ['(']; opener = '['", correct: 'append',
      choices: [
        ['append', 'stack.append(opener)', 'Yes. append adds the opener at the end, where it is now the top item.', "stack = ['(', '[']"],
        ['push', 'stack.push(opener)', 'Python lists have no push method. Use append(opener).', "AttributeError; stack = ['(']"],
        ['add', 'stack.add(opener)', 'add is a set method. On a list, use append(opener).', "AttributeError; stack = ['(']"],
      ],
    },
    {
      id: 'pop', title: 'Pop the latest opener', question: 'Which line returns the latest opener and removes it from this list?',
      before: "stack = ['(', '[']", correct: 'pop', note: 'LIFO means last in, first out. Use if not stack: to check for an empty list before popping.',
      choices: [
        ['oldest', 'stack.pop(0)', 'That removes the oldest opener (FIFO), not the latest. Use pop() with no index.', "returns '('; stack = ['[']"],
        ['peek', 'stack[-1]', 'That reads the latest opener but leaves it in the list. Use pop() to remove it too.', "returns '['; stack = ['(', '[']"],
        ['pop', 'stack.pop()', 'Yes. pop() returns and removes the last item.', "returns '['; stack = ['(']"],
      ],
    },
  ];
  function operations(steps, allowRetry = false) {
    function read(value) {
      const valid = [];
      if (!Array.isArray(value)) return valid;
      for (const step of steps) {
        const key = value[valid.length];
        if (!step.choices.some(choice => choice[0] === key)) break;
        valid.push(key);
      }
      return valid;
    }
    return {
      steps, read,
      record(value, index, key) {
        const answers = read(value);
        if (index !== answers.length || !steps[index]?.choices.some(choice => choice[0] === key)) return null;
        return [...answers, key];
      },
      ...(allowRetry ? {
        retry(value, index) {
          const answers = read(value);
          if (index < 0 || index !== answers.length - 1 || answers[index] === steps[index]?.correct) return null;
          return answers.slice(0, index);
        },
      } : {}),
    };
  }
  const stackOps = operations(stackSteps, true);

  const finalStackOps = operations([
    {
      id: 'finish', title: 'After the last character',
      question: 'All closing brackets matched. What will this Python line return?',
      before: "s = '([]'\nstack = ['(']\nreturn not stack",
      correct: 'false',
      note: 'This checks for leftover openers after the loop. The guard before stack.pop() checks for a closer with no opener.',
      choices: [
        ['true', 'True', 'Matching every closer is not enough. The unmatched opener makes the stack non-empty.', 'returns False'],
        ['false', 'False', 'Yes. The unmatched opener makes the list truthy, so not stack is False.', 'returns False'],
        ['none', 'None', 'The function reached an explicit return. not produces a bool; this non-empty list makes it False.', 'returns False'],
      ],
    },
  ], true);

  const dictionaryOps = operations([
    {
      id: 'make', title: 'Make a dictionary',
      question: 'Which line starts a dictionary that can store a weight and its earlier index?',
      before: 'No weights seen yet', correct: 'dict',
      choices: [
        ['dict', 'seen = {}', 'Yes. A dictionary lets you use the weight as the key and its index as the value.', 'seen = {} (dict)'],
        ['set', 'seen = set()', 'A set remembers whether a weight appeared, but does not store an index.', 'seen = set() (set)'],
        ['list', 'seen = []', 'A list is indexed by position. Here you want to look up an index by weight.', 'seen = [] (list)'],
      ],
    },
    {
      id: 'lookup', title: 'Get the earlier index',
      question: 'You know need is in seen. Which expression gives you the index stored for that weight?',
      before: 'seen = {3: 0}\nneed = 3', correct: 'earlier-index',
      choices: [
        ['membership', 'need in seen', 'This checks whether the key exists. It returns a boolean, not the index.', 'returns True'],
        ['earlier-index', 'seen[need]', 'Yes. The key 3 maps to its earlier index, 0.', 'returns 0'],
        ['value-test', 'need in seen.values()', 'That checks the stored indices, not which weights have appeared.', 'returns False'],
      ],
    },
    {
      id: 'order', title: 'Check before you store',
      question: 'You are at the second 3. Which line belongs first so you can use two different items?',
      before: 'nums = [3, 3], target = 6\nseen = {3: 0}, n = 3, i = 1\nneed = 3', correct: 'check-first',
      choices: [
        ['store-first', 'seen[n] = i', 'That overwrites index 0 with 1. Looking up the complement now would match the same item twice.', 'seen[3] is 1; the pair would be [1, 1]'],
        ['index-key', 'if i in seen:', 'The keys are weights, not indices. Checking for 1 misses the earlier 3.', '1 is not a key in {3: 0}'],
        ['check-first', 'if need in seen:', 'Yes. Look up the earlier 3 before storing this one. If there is no match, then store seen[n] = i.', 'seen[3] is 0; the pair is [0, 1]'],
      ],
    },
  ], true);

  const setOps = operations([
    {
      id: 'make', title: 'Make a set',
      question: 'You only need to remember whether an ID has appeared. Which line starts an empty set?',
      before: 'No IDs seen yet', correct: 'set',
      choices: [
        ['dict', 'seen = {}', 'That makes an empty dictionary. Use set() when you only need membership.', 'seen = {} (dict)'],
        ['set', 'seen = set()', 'Yes. A set stores unique IDs and supports fast membership checks.', 'seen = set() (empty set)'],
        ['list', 'seen = []', 'That makes a list. Testing list membership may scan every item.', 'seen = [] (list)'],
      ],
    },
    {
      id: 'membership', title: 'Check one ID',
      question: 'Which Python expression tells you whether this specific ID has been seen?',
      before: 'seen = {4}\nn = 8', correct: 'membership',
      choices: [
        ['subscript', 'seen[n]', 'Sets do not have indices or key-value lookups. Use in for membership.', 'TypeError: a set is not subscriptable'],
        ['nonempty', 'len(seen) > 0', 'That only checks whether the set has any IDs, not whether it contains 8.', 'True: the set contains 4'],
        ['membership', 'n in seen', 'Yes. The expression checks for 8 itself, so it is False here.', 'False: 8 is not in {4}'],
      ],
    },
    {
      id: 'remember', title: 'Check before adding',
      question: 'You just read 8. Which order tells you whether it was already seen before you remember it?',
      before: 'seen = {4}\nn = 8', correct: 'check-first',
      choices: [
        ['add-first', 'seen.add(n) → n in seen', 'Adding the new ID first makes it look like a repeat. Test membership before inserting.', '8 in seen is True after inserting 8'],
        ['append', 'n in seen → seen.append(n)', 'The order is right, but a set uses add(), not the list method append().', 'False, then AttributeError; seen = {4}'],
        ['check-first', 'n in seen → seen.add(n)', 'Yes. The check is False, so it is a new ID. Add it now so a later 8 will match.', 'False, then seen = {4, 8}'],
      ],
    },
  ], true);

  const queueBrief = {
    id: 'level-order', title: 'Binary Tree Level Order Traversal',
    prompt: 'Node 3 has children 9 (left) and 20 (right). You queued 9, then 20. Which should come out first to visit this level left to right?',
    correct: 'fifo',
    choices: [
      ['latest', 'The newest queued node', 'That takes 20 before 9. A stack gives you the newest entry, but this level needs the oldest entry first.'],
      ['fifo', 'The oldest queued node', 'Right. Take 9 before 20. A queue is first in, first out (FIFO). Take the current queue length before the level so newly added children wait for the next one.'],
      ['smallest', 'The node with the smaller value', '9 comes first here because it was queued first, not because it is smaller. Swapping the values would not change the visit order.'],
    ],
  };
  const queueOps = operations([
    {
      id: 'make', title: 'Start with the root',
      question: 'Which Python code starts a deque with the root already waiting?',
      before: 'root.val = 3\nchildren (left to right): 9, 20', correct: 'deque',
      choices: [
        ['empty', 'from collections import deque\nqueue = deque()', 'That starts an empty queue, so the loop never visits the root. Seed it with [root].', 'queue values: []'],
        ['deque', 'from collections import deque\nqueue = deque([root])', 'Yes. The list gives deque one item: the root node, whose value is 3.', 'queue values: [3]'],
        ['list', 'queue = [root]', 'The root is there, but a list has no popleft() method. Use deque so both ends are available.', 'queue values: [3] (list, not deque)'],
      ],
    },
    {
      id: 'enqueue', title: 'Add the right child',
      question: 'You visited 3. Its left child 9 is already waiting. How do you add its right child without letting it jump the line?',
      before: 'queue values (front → back): [9]\nnode.right.val = 20', correct: 'append',
      choices: [
        ['appendleft', 'queue.appendleft(node.right)', 'This puts 20 at the front, ahead of 9. Add at the back to keep the level in order.', 'queue values: [20, 9]'],
        ['append', 'queue.append(node.right)', 'Yes. Append puts the new node behind 9, so 9 is still next.', 'queue values: [9, 20]'],
        ['extend', 'queue.extend(node.right)', 'Extend expects something iterable. A tree node is one item, so use append.', 'TypeError: the node is not iterable\nqueue values: [9]'],
      ],
    },
    {
      id: 'dequeue', title: 'Take the next node',
      question: '9 arrived before 20. Which line removes and returns the next node?',
      before: 'queue values (front → back): [9, 20]', correct: 'popleft',
      choices: [
        ['pop', 'node = queue.pop()', 'pop() removes from the back, so 20 comes out before 9. That is stack order.', 'returns 20\nqueue values: [9]'],
        ['peek', 'node = queue[0]', 'This looks at 9 without removing it. The queue would still start with 9 on the next read.', 'returns 9\nqueue values: [9, 20] (unchanged)'],
        ['popleft', 'node = queue.popleft()', 'Yes. Remove from the front to visit the oldest queued node and move on to 20.', 'returns 9\nqueue values: [20]'],
      ],
    },
  ], true);

  const recursionBrief = {
    id: 'max-depth-tree', title: 'Maximum Depth of Binary Tree',
    prompt: 'From node 3, one branch goes 3 → 9 → 5 → 2, and another goes 3 → 20. How can one recursive rule find the deepest route even when you do not know which side is deeper?',
    correct: 'both-subtrees',
    choices: [
      ['pick-right', 'Follow the right child whenever it exists', 'That finds 3 → 20 in this tree but misses the deeper left branch. The side with a child is not necessarily the deepest.'],
      ['both-subtrees', 'Ask both children for their depth', 'Right. Each call returns the deepest path in that child’s subtree. Keep the larger result and count the current node too.'],
      ['total-nodes', 'Count the nodes on both sides and add them', 'That counts the size of the tree. Depth counts nodes along just one path from the root to a leaf.'],
    ],
  };
  const recursionOps = operations([
    {
      id: 'base', title: 'Stop at an empty child',
      question: 'The recursive call has reached a missing child. Which Python guard returns its depth?',
      before: 'root = None', correct: 'zero',
      choices: [
        ['one', 'if root is None:\n    return 1', 'A missing child is not a node. Returning 1 would also make a leaf look two levels deep.', 'max_depth(None) returns 1'],
        ['zero', 'if root is None:\n    return 0', 'Yes. An empty subtree contains zero nodes on any path. This also stops the recursive calls.', 'max_depth(None) returns 0'],
        ['skip', 'left_depth = max_depth(root.left)', 'An empty child is None, with no .left. Check the base case before accessing children.', 'AttributeError: None has no attribute left'],
      ],
    },
    {
      id: 'calls', title: 'Measure both children',
      question: 'At node 3, which Python code gets the depth of each branch without guessing?',
      before: 'root.val = 3\nleft branch: 9 → 5 → 2\nright branch: 20', correct: 'both',
      choices: [
        ['right-first', 'depth = max_depth(root.right if root.right is not None else root.left)', 'The right child exists, but its branch is shorter. This code never measures the left branch.', 'right_depth = 1\nleft branch skipped'],
        ['same', 'left_depth = max_depth(root)\nright_depth = max_depth(root)', 'Neither call moves to a smaller subtree, so the same root keeps calling itself instead of reaching None.', 'RecursionError: the root never changes'],
        ['both', 'left_depth = max_depth(root.left)\nright_depth = max_depth(root.right)', 'Yes. Each call handles one smaller subtree and returns its own depth.', 'left_depth = 3\nright_depth = 1'],
      ],
    },
    {
      id: 'combine', title: 'Return this node’s depth',
      question: 'Both calls are back. Which line returns the deepest path including node 3?',
      before: 'left_depth = 3\nright_depth = 1', correct: 'max-plus-one',
      choices: [
        ['max-only', 'return max(left_depth, right_depth)', 'That keeps the deeper branch but does not count node 3 itself.', 'max(3, 1) returns 3'],
        ['sum', 'return 1 + left_depth + right_depth', 'Adding both sides joins two branches. A root-to-leaf path only follows one of them.', '1 + 3 + 1 returns 5'],
        ['max-plus-one', 'return 1 + max(left_depth, right_depth)', 'Yes. Use the deeper child path, then add one for node 3.', '1 + max(3, 1) returns 4'],
      ],
    },
  ], true);

  // Coordinates are immutable (row, column) values, not implicit
  // wraparound edges. Each diagram is a single real Python snapshot.
  // Canonical outcomes are only rendered after an actual response.
  const gridTrace=(before,operation)=>{
    const after=JSON.parse(JSON.stringify(before)),g=before.grid;
    const contains=(cell,points)=>points.some(p=>p[0]===cell[0]&&p[1]===cell[1]);
    const eligible=([r,c])=>r>=0&&r<g.length&&c>=0&&c<g[0].length&&g[r][c]==='1'&&!contains([r,c],before.seen||[]);
    if(operation==='bounds')after.accepted=before.probes.map(([r,c])=>r>=0&&r<g.length&&c>=0&&c<g[0].length);
    if(operation==='guard'||operation==='eligible')after.accepted=before.probes.map(eligible);
    if(operation==='recursive'){
      const visit=([r,c])=>{if(r<0||r>=g.length||c<0||c>=g[0].length||g[r][c]!=='1'||contains([r,c],after.seen))return;
        after.seen.push([r,c]);for(const p of [[r-1,c],[r+1,c],[r,c-1],[r,c+1]])visit(p)};
      visit(before.current);
    }
    if(operation==='seed'){after.seen.push(before.current);after.queue=[before.current]}
    if(operation==='fifo')after.current=after.queue.shift();
    if(operation==='discover'){after.seen.push(before.neighbor);after.queue.push(before.neighbor)}
    if(operation==='cost'){
      const q=[[0,0]],seen=[[0,0]];let pops=0,checks=0;
      while(q.length){const [r,c]=q.shift();pops++;
        for(const p of [[r-1,c],[r+1,c],[r,c-1],[r,c+1]]){checks++;if(eligible(p)&&!contains(p,seen)){seen.push(p);q.push(p)}}}
      after.seen=seen;after.queue=q;after.counts=[g.length*g[0].length,pops,checks];
    }
    if(after.seen)after.seen.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    return {before,after};
  };
  const islandOps = operations([
    {
      id: 'edge', title: 'Check bounds before indexing',
      question: 'Which guard keeps visit from reading outside the grid? Try one step left and one step right past its ends.',
      before: "grid = [['1', '0', '1']]\nrows = 1, cols = 3\nleft: (0, -1); right: (0, 3)", correct: 'bounds',
      gridTrace:gridTrace({grid:[['1','0','1']],probes:[[0,-1],[0,3]]},'bounds'),
      choices: [
        ['upper-only', 'if r >= rows or c >= cols:\n    return',
          'One end is protected. What is the smallest allowed index?',
          'c = -1 slips past the guard and reads the last column.'],
        ['bounds', 'if not (0 <= r < rows and 0 <= c < cols):\n    return',
          'Yes. Both indices must be in range. Python lets -1 read the last element, but the grid has no wraparound.',
          'Both outside calls return; no indexing.'],
        ['index-first', "if grid[r][c] == '0':\n    return",
          'The water check assumes there is a cell to read. When can you make that assumption?',
          'c = 3 raises IndexError; c = -1 reads the last column.'],
      ],
    },
    {
      id: 'skip', title: 'Skip water or visited land',
      question: 'Bounds are already checked. Which code stops on water and also stops a second visit to land?',
      before: "grid = [['1', '0', '1']]\nseen = {(0, 0)}\ncheck (0, 0), (0, 1), (0, 2)", correct: 'water-or-seen',
      gridTrace:gridTrace({grid:[['1','0','1']],seen:[[0,0]],probes:[[0,0],[0,1],[0,2]]},'guard'),
      choices: [
        ['both', "if grid[r][c] == '0' and (r, c) in seen:\n    return",
          'The checks are asking different questions. Does the same cell need to satisfy both to make you stop?',
          'This stops neither the revisited land nor the new water.'],
        ['water-only', "if grid[r][c] == '0':\n    return",
          'That stops on water. What happens when a neighbor sends you back to land you marked?',
          'Water stops; the revisited land continues.'],
        ['water-or-seen', "if grid[r][c] == '0' or (r, c) in seen:\n    return",
          'Yes. Either reason is enough to return. Only the fresh land at (0, 2) should continue.',
          '(0, 0) and (0, 1): stop for either reason.\n(0, 2): keep visiting.'],
      ],
    },
    {
      id: 'mark', title: 'Mark land before visiting neighbors',
      question: 'You just found fresh land at (0, 0). Which block visits all four directions without bouncing between the two cells?',
      before: "grid = [['1', '1']]\nseen = set()\nvisit(0, 0)", correct: 'mark-first',
      gridTrace:gridTrace({grid:[['1','1']],seen:[],current:[0,0]},'recursive'),
      choices: [
        ['mark-last', 'visit(r - 1, c)\nvisit(r + 1, c)\nvisit(r, c - 1)\nvisit(r, c + 1)\nseen.add((r, c))',
          '(0, 1) calls back left. Has (0, 0) been marked yet?',
          '(0,0) → (0,1) → (0,0) …\nRecursionError: no marks.'],
        ['mark-first', 'seen.add((r, c))\nvisit(r - 1, c)\nvisit(r + 1, c)\nvisit(r, c - 1)\nvisit(r, c + 1)',
          'Yes. Mark the current coordinates first. Neighbor calls can now return when they try to revisit this cell.',
          'The call back to (0, 0) stops: already in seen.\nBoth land cells are marked.'],
        ['diagonal', 'seen.add((r, c))\nvisit(r + 1, c + 1)',
          'Marking is in the right place. Which cell actually shares an edge with (0, 0)?',
          '(1, 1) is outside the grid. The right-hand land at (0, 1) is never visited.'],
      ],
    },
  ], true);

  // Same island, alternative traversal. Predict the operations rather than
  // treating a recognized DFS solution as independent BFS evidence.
  const islandBfsOps = operations([
    {
      id: 'queue', title: 'Start a FIFO frontier',
      question: 'DFS uses recursive calls. For BFS, keep a FIFO queue of discovered land. Which Python block starts at (0, 0) and marks it immediately?',
      before: "grid = [['1', '1'], ['1', '1']]\nr, c = 0, 0\nseen = set()", correct: 'init-queue',
      gridTrace:gridTrace({grid:[['1','1'],['1','1']],seen:[],current:[0,0]},'seed'),
      choices: [
        ['unmarked', 'from collections import deque\nq = deque([(r, c)])', 'The queue is ready, but the seed must already be marked so its neighbors cannot enqueue it again.', 'q = [(0, 0)]; seen = set()'],
        ['init-queue', 'from collections import deque\nq = deque([(r, c)])\nseen.add((r, c))', 'Yes. A deque gives fast FIFO removal. Mark when you discover land, including the first cell.', 'q = [(0, 0)]; seen = {(0, 0)}'],
        ['flat', 'from collections import deque\nq = deque((r, c))\nseen.add((r, c))', 'The queue needs one coordinate pair, not two separate numbers.', 'q = [0, 0]; unpacking the first number fails'],
      ],
    },
    {
      id: 'fifo', title: 'Remove the oldest discovered cell',
      question: 'Which Python operation removes the oldest pair, rather than using a stack?',
      before: 'q = deque([(1, 0), (0, 1)])', correct: 'fifo',
      gridTrace:gridTrace({grid:[['1','1'],['1','1']],seen:[[0,0],[0,1],[1,0]],queue:[[1,0],[0,1]]},'fifo'),
      choices: [
        ['lifo', 'r, c = q.pop()', 'pop takes the newest item. A stack can also traverse an island, but this is not FIFO BFS.', 'r, c = (0, 1); q = [(1, 0)]'],
        ['list-pop', 'r, c = q.pop(0)', 'This is list syntax; deque.pop does not accept an index.', 'TypeError: deque.pop takes no arguments'],
        ['fifo', 'r, c = q.popleft()', 'Yes. popleft takes the oldest entry in constant time.', 'r, c = (1, 0); q = [(0, 1)]'],
      ],
    },
    {
      id: 'eligible', title: 'Find eligible land safely',
      question: 'Inside a helper for a neighboring cell, which Python guard accepts only in-bounds fresh land?',
      before: "rows, cols = 2, 2\ngrid = [['1', '1'], ['1', '0']]\nseen = {(0, 0)}\ncheck (-1, 0), (0, 0), (1, 1), (0, 1)", correct: 'eligible',
      gridTrace:gridTrace({grid:[['1','1'],['1','0']],seen:[[0,0]],probes:[[-1,0],[0,0],[1,1],[0,1]]},'eligible'),
      choices: [
        ['index-first', "if grid[nr][nc] == '1' and (nr, nc) not in seen:\n    return True", 'Indexing before bounds checks can wrap negative indices or raise IndexError.', '(-1, 0) reads the last row instead of rejecting'],
        ['eligible', "if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == '1' and (nr, nc) not in seen:\n    return True", 'Yes. Python short-circuits the bounds checks before indexing; only fresh land can enter the queue.', 'Only (0, 1) is eligible.'],
        ['seen-only', 'if (nr, nc) not in seen:\n    return True', 'Unseen water and out-of-bounds coordinates are also absent from seen.', '(-1, 0), (1, 1), and (0, 1) all enter'],
      ],
    },
    {
      id: 'mark', title: 'Mark before enqueueing',
      question: 'Both (1, 0) and (0, 1) border (1, 1) in this square of land. Which block runs as soon as a neighbor qualifies, so it enters the queue only once?',
      before: "grid = [['1', '1'], ['1', '1']]\nq = deque([(0, 1)])\nseen = {(0, 0), (1, 0), (0, 1)}\nnr, nc = 1, 1", correct: 'mark-enqueue',
      gridTrace:gridTrace({grid:[['1','1'],['1','1']],seen:[[0,0],[0,1],[1,0]],queue:[[0,1]],neighbor:[1,1]},'discover'),
      choices: [
        ['mark-late', 'q.append((nr, nc))  # mark only when removed', 'When the other parent is removed, (1, 1) is still unmarked. It can enqueue the same cell again.', '(1, 1) enters the queue twice, wasting work.'],
        ['wrong-cell', 'seen.add((r, c))\nq.append((nr, nc))', 'The current cell is already marked. Mark the newly discovered neighbor, not its parent.', '(1, 1) remains unseen and can enter again.'],
        ['mark-enqueue', 'seen.add((nr, nc))\nq.append((nr, nc))', 'Yes. Marking on discovery means both parents can see that the cell has already been queued.', '(1, 1) enters once; the other parent skips it.'],
      ],
    },
    {
      id: 'cost', title: 'Explain the cost, not the loop count',
      question: 'The outer grid scan and the queue loop look nested. Why is this BFS still O(rows × cols) time?',
      before: 'Example: a 2 × 2 island\n4 cells discovered once, at most 4 neighbor checks per cell', correct: 'linear',
      gridTrace:gridTrace({grid:[['1','1'],['1','1']]},'cost'),
      choices: [
        ['quadratic', 'Every nested loop multiplies the cost', 'The queue is not rebuilt for every grid cell. Already marked cells are skipped.', '4 queue removals total, not 4 × 4.'],
        ['linear', 'Scan each cell; enqueue each land cell once', 'Yes. Each cell is scanned once and each visited land cell checks at most four directions. Seen and the queue need at most grid-size space; recursive DFS also has grid-size worst-case stack space.', '4 scans + 4 removals + at most 16 neighbor checks = O(rows × cols).'],
        ['constant', 'The queue makes the whole algorithm O(1)', 'Each deque operation is constant-time, not the whole traversal. More land means more operations.', 'A larger grid increases both the scan and the traversal.'],
      ],
    },
  ], true);

  const threeSumBrief = {
    id: 'three-sum', title: '3Sum',
    prompt: 'Find three values that sum to zero, with no repeated triplets. How can you narrow the search without trying every possible triple?',
    correct: 'fix-and-sweep',
    choices: [
      ['all-three', 'Try every combination of three positions', 'This checks all possibilities but takes cubic time. Sorting lets a single pair scan replace two nested searches.'],
      ['fix-and-sweep', 'Sort, fix one value, then move two pointers', 'Right. In a sorted list, fix one value and scan the remaining positions from both ends. A low sum needs a larger left value; a high sum needs a smaller right value.'],
      ['set-only', 'Remove every duplicate value with a set', 'You need distinct positions, not necessarily distinct values. For example, [-1, -1, 2] is a valid triplet. Skip repeated answers rather than removing all duplicate inputs.'],
    ],
  };

  const threeSumOps = operations([
    {
      id: 'sort', title: 'Sort and choose two other positions',
      question: 'Which Python block makes the values ordered and chooses two positions strictly after the fixed index i?',
      before: 'nums = [2, -1, 0, -1, -4, 1]\ni = 1', correct: 'sort-and-fix',
      choices: [
        ['sort-and-fix', 'nums.sort()\nlo, hi = i + 1, len(nums) - 1',
          'Yes. Python sorts the list in place. The two indices are both after i, so no position is reused.',
          'nums = [-4, -1, -1, 0, 1, 2]\ni = 1, lo = 2, hi = 5'],
        ['same-index', 'nums.sort()\nlo, hi = i, len(nums) - 1',
          'Starting lo at i reuses the fixed position. Start at i + 1.',
          'i = 1, lo = 1: same position twice'],
        ['return-list', 'nums = nums.sort()\nlo, hi = i + 1, len(nums) - 1',
          'list.sort() changes the list and returns None. Do not assign its return value.',
          'nums = None; len(nums) raises TypeError'],
      ],
    },
    {
      id: 'low', title: 'Increase a sum that is too low',
      question: 'Inside while lo < hi, the total is negative. Which update can increase it without skipping a possible pair?',
      before: 'nums = [-4, -2, 0, 1, 2, 5]\ni = 0, lo = 1, hi = 5\ntotal = -4 + (-2) + 5 = -1', correct: 'raise-low',
      choices: [
        ['lower-high', 'hi -= 1', 'That selects an equal or smaller right value, which cannot raise the total.',
          'hi = 4; next sum = -4 (smaller)'],
        ['raise-low', 'lo += 1', 'Yes. A larger left value can increase the total. No smaller right value could make the old total reach zero.',
          'lo = 2; next sum = 1'],
        ['move-anchor', 'i += 1', 'Keep the fixed value during this scan. There can be other valid pairs with it.',
          'Changes the fixed value before its pair scan is finished'],
      ],
    },
    {
      id: 'high', title: 'Decrease a sum that is too high',
      question: 'The new total is positive. Which update can lower it while keeping the same fixed value?',
      before: 'nums = [-4, -2, 0, 1, 2, 5]\ni = 0, lo = 2, hi = 5\ntotal = -4 + 0 + 5 = 1', correct: 'lower-high',
      choices: [
        ['raise-low', 'lo += 1', 'This selects an equal or larger left value, so it cannot lower the sum.',
          'lo = 3; next sum = 2'],
        ['both', 'lo += 1\nhi -= 1', 'Changing both can skip a valid pair. Only the right edge is ruled out for the current left value.',
          'lo = 3, hi = 4; skips pairs without checking them'],
        ['lower-high', 'hi -= 1', 'Yes. Lower the right value. The next total may still be too low or too high; repeat until the pointers meet.',
          'hi = 4; next sum = -2'],
      ],
    },
    {
      id: 'hit', title: 'Record the match, then skip repeats',
      question: 'The sum is zero. Which block adds this triplet once and safely skips repeated pair values?',
      before: 'nums = [-2, 0, 0, 2, 2]\na = -2, lo = 1, hi = 4\nout = []', correct: 'take-and-skip',
      choices: [
        ['skip-first', 'lo += 1\nhi -= 1\nout.append([a, nums[lo], nums[hi]])',
          'Here the repeated values happen to match. With distinct neighbors, moving first can record the wrong triplet. Append before moving, then skip repeat values.',
          'Moves to indices 2 and 3 before recording; the original hit is lost in general'],
        ['take-and-skip', 'out.append([a, nums[lo], nums[hi]])\nlo += 1\nhi -= 1\nwhile lo < hi and nums[lo] == nums[lo - 1]:\n    lo += 1\nwhile lo < hi and nums[hi] == nums[hi + 1]:\n    hi -= 1',
          'Yes. Record first, move both, then skip repeated values. Check lo < hi before indexing so Python stops safely when the pointers meet.',
          'out = [[-2, 0, 2]]\nlo = 3, hi = 3; stop'],
        ['keep-pair', 'out.append([a, nums[lo], nums[hi]])',
          'This records the correct triplet, but the pointers never move. while lo < hi will repeat the same pair.',
          'out = [[-2, 0, 2]], lo = 1, hi = 4; same match again'],
      ],
    },
    {
      id: 'anchor', title: 'Skip a repeated fixed value',
      question: 'At the start of for i, a in enumerate(nums), which guard skips a repeated fixed value without accidentally skipping the first item?',
      before: 'nums = [-2, -2, 0, 2]\ni = 0 first, then i = 1', correct: 'skip-anchor',
      note: 'The sorted two-pointer sweep is O(n²) time and O(1) pointer workspace excluding output and sorting. Python list.sort() can use O(n) extra workspace.',
      choices: [
        ['unguarded', 'if a == nums[i - 1]:\n    continue', 'At i = 0, Python reads nums[-1], the last item. An all-equal list could skip the first anchor and miss [0, 0, 0].',
          'On [0, 0, 0], the first anchor is skipped'],
        ['skip-anchor', 'if i > 0 and a == nums[i - 1]:\n    continue',
          'Yes. Keep the first occurrence of each fixed value; a later duplicate would only repeat the scan for the same fixed value.',
          'i = 0 scans; i = 1 skips the second -2'],
        ['skip-all', 'if nums.count(a) > 1:\n    continue', 'Repeated values can form valid triples at different positions. This would skip every occurrence, not just duplicate answers.',
          'Both -2 anchors are skipped, missing possible matches'],
      ],
    },
  ], true);

  const shelfBrief = {
    id: 'binary-search', title: 'Binary Search',
    prompt: 'Both ends of your remaining search point to shelf 4. What should you do next, including if that shelf doesn’t have the target?',
    correct: 'check-and-move',
    // An illustrative sorted input, not the player's real judge input or draft.
    // Shelf 4 is Python index 4, matching the inclusive singleton operation.
    boundary: Object.freeze({values:Object.freeze([-1,0,3,5,9,12]),lo:4,hi:4}),
    jobBrief: true,
    countsAsHint: false,
    revealFirst: true,
    choices: [
      ['stop-at-equal', 'Stop when both ends point to shelf 4', 'Both ends are inclusive, so shelf 4 is still a candidate. Stopping now could miss the target.'],
      ['check-and-move', 'Check shelf 4, then move past it if it doesn’t match', 'Right. Check the last candidate. After a miss, discard shelf 4 from the range; there’s nothing left to search in this example.'],
      ['keep-midpoint', 'Check shelf 4, but keep it in range if it doesn’t match', 'Keeping the midpoint after ruling it out can leave both ends unchanged, so you check the same shelf 4 again. Move the boundary past the tested shelf.'],
    ],
  };

  const shelfOps = operations([
    {
      id:'bounds', title:'Include every valid shelf index',
      question:'A sorted shelf list has four values. Which Python bounds include the first and last indices, but never an out-of-range index?',
      before:'nums = [-2, 0, 3, 9]\ntarget = 9', correct:'inclusive-bounds',
      choices:[
        ['past-end','lo, hi = 0, len(nums)','hi is a valid candidate in this version. Index 4 does not exist; an absent high target can make Python index past the list.','wrong: hi = 4; last valid index = 3'],
        ['inclusive-bounds','lo, hi = 0, len(nums) - 1','Yes. Both endpoints are inclusive. For an empty list hi becomes -1, so there is no candidate.','lo = 0, hi = 3'],
        ['skip-first','lo, hi = 1, len(nums) - 1','Python lists are zero-indexed. Starting at 1 misses the first value, including a matching singleton.','wrong: index 0 excluded'],
      ],
    },
    {
      id:'loop', title:'Keep checking while a candidate remains',
      question:'The phone Assemble board caps its loop at bit_length() rounds to avoid accidental infinite loops. Which guard also checks a single remaining shelf?',
      before:'nums = [5]\nlo = hi = 0; target = 5', correct:'bounded-loop',
      note:'A standard interview implementation uses while lo <= hi; the bounded board implements the same shrinking inclusive search. For n > 0, bit_length() is floor(log₂ n) + 1.',
      choices:[
        ['exclusive-guard','for _ in range(len(nums).bit_length()):\n    if lo >= hi:\n        break','lo == hi means one candidate remains, not zero. This guard skips a possible match.','wrong: singleton skipped'],
        ['bounded-loop','for _ in range(len(nums).bit_length()):\n    if lo > hi:\n        break','Yes. Only a crossed interval is empty. One candidate remains when lo == hi, so the loop can check it.','one candidate: check index 0'],
        ['too-few','for _ in range(len(nums).bit_length() - 1):\n    if lo > hi:\n        break','A list of length 1 needs one comparison. Subtracting one permits none and may miss the last candidate in longer lists.','wrong: zero rounds for [5]'],
      ],
    },
    {
      id:'mid', title:'Find the middle index with integer division',
      question:'The inclusive range is 0 through 3. Which expression picks a valid middle Python list index?',
      before:'lo = 0, hi = 3\nnums = [-2,0,3,9]', correct:'integer-mid',
      choices:[
        ['float-mid','    mid = (lo + hi) / 2','Python / gives a float, such as 1.5. List indices must be integers.','wrong: mid = 1.5'],
        ['integer-mid','    mid = (lo + hi) // 2','Yes. // floors the average to an integer within the current bounds.','mid = 1; nums[mid] = 0'],
        ['wrong-order','    mid = lo + hi // 2','Without parentheses, // runs first. With lo = 2 and hi = 3 this happens to fit, but lo = 3 and hi = 4 gives 5 outside the interval.','wrong on 3..4: mid = 5'],
      ],
    },
    {
      id:'found', title:'Return the shelf index on equality',
      question:'The value at the tested midpoint equals the target. Which block answers the stated problem instead of returning the supply code itself?',
      before:'nums = [-2,0,3,9]\nmid = 2, target = 3', correct:'return-index',
      choices:[
        ['return-value','    if nums[mid] == target:\n        return nums[mid]','The function must return the index, not the number stored there. The value 3 is at index 2.','wrong: returns 3 instead of 2'],
        ['return-index','    if nums[mid] == target:\n        return mid','Yes. Equality completes the search immediately, including when both bounds are equal.','returns index 2'],
        ['return-flag','    if nums[mid] == target:\n        return True','A Boolean only reports that some match exists. It is not the requested location.','wrong: returns True rather than 2'],
      ],
    },
    {
      id:'singleton', title:'Finish only after checking the last candidate',
      question:'Within the board, the previous equality check has already failed. The remaining range has exactly one shelf. Which optional early-exit guard is safe here?',
      before:'lo = hi = mid = 4\nnums[mid] = 9; target = 10\n# equality already checked', correct:'singleton-miss',
      choices:[
        ['two-left','    if lo + 1 == hi:\n        break','Two candidates can still include the target. On [1,3] searching 3, the midpoint tests 1 first; this exits before checking 3.','wrong: can stop before last candidate'],
        ['singleton-miss','    if lo == hi:\n        break','Yes, now that equality has already been tested. A one-candidate miss ends the search. In standard while lo <= hi, updating the boundary would also end it.','one candidate tested and ruled out'],
        ['all-ranges','    if lo <= hi:\n        break','This condition is true for every nonempty search range, so it can terminate after the first nonmatching midpoint even if other candidates remain.','wrong: abandons a nonempty range'],
      ],
    },
    {
      id:'narrow', title:'Discard the tested midpoint and impossible half',
      question:'The shelf list is sorted. The midpoint is too small. Which block moves the appropriate boundary strictly past the rejected midpoint, and handles the opposite comparison too?',
      before:'nums = [1,3,5,7]\nlo = 0, mid = 1, hi = 3\ntarget = 7; nums[mid] = 3', correct:'discard-mid',
      choices:[
        ['keep-mid','    if nums[mid] < target:\n        lo = mid\n    else:\n        hi = mid','The tested midpoint remains a candidate. With [1,3] and target 3, floor midpoint stays at 0 and the bounded loop can miss index 1.','wrong: lo = 1; ruled-out midpoint remains'],
        ['discard-mid','    if nums[mid] < target:\n        lo = mid + 1\n    else:\n        hi = mid - 1','Yes. Sorted order rules out all values through mid when too small, or from mid onward when too large. Both updates strictly shrink the interval.','lo = 2, hi = 3; indices 2..3 remain'],
        ['reverse-half','    if nums[mid] < target:\n        hi = mid - 1\n    else:\n        lo = mid + 1','This keeps the impossible half. When 3 is too small, every value to its left is also too small. Search right instead.','wrong: hi = 0; target discarded'],
      ],
    },
    {
      id:'missing', title:'Report a missing supply code after the loop',
      question:'The search has no candidates left and no equality return happened. Which line, outside the loop, satisfies the problem’s missing-value contract?',
      before:'nums = [1,3,5]\ntarget = 4; lo > hi', correct:'return-miss',
      note:'Each nonmatching step halves the remaining range: O(log n) time and O(1) extra space (empty input is immediate).',
      choices:[
        ['insertion-index','return lo','The lower boundary can be useful for a different insertion-position problem, but here an absent value must return -1.','wrong: returns an insertion position'],
        ['return-miss','return -1','Yes. Returning -1 outside the loop handles an absent value and the empty list without inventing an index.','returns -1'],
        ['return-none','return None','The caller expects -1 specifically, not None. The two values are not interchangeable.','wrong: returns None'],
      ],
    },
  ], true);

  const stockBrief = {
    id: 'max-profit', title: 'Best Time to Buy and Sell Stock',
    prompt: 'The depot sees prices [7, 1, 5] in that order. If you sell at today’s price of 5, which earlier price gives you the best buy?',
    correct: 'earlier-low',
    jobBrief: true,
    countsAsHint: false,
    revealFirst: true,
    recallLabel: 'Price recall',
    choices: [
      ['first-price', 'Buy at 7, the first price', '7 is earlier, but it is not the lowest earlier price. Buying at 1 and selling at 5 gives a profit of 4.'],
      ['earlier-low', 'Buy at 1, the lowest earlier price', 'Right. You can buy at 1 before selling at 5. In this example, the best profit so far is 4.'],
      ['today', 'Buy at 5, today’s price', 'The buy must happen before the sale. Compare today’s 5 with the lowest earlier price, 1.'],
    ],
    trace: 'best = max(best, 5 - 1)  # best becomes 4\nlow = min(low, 5)      # low stays 1\n\n# [7, 6, 4]: no later price is higher, so best stays 0.',
  };

  const stockOps = operations([
    {
      id: 'floor', title: 'Initialize the cheapest earlier price safely',
      question: 'Before any buying day has been considered, which Python value allows the first real price to become the minimum without inventing a free purchase or reading an empty list?',
      before: 'prices = [4,5]; no earlier price yet', correct: 'infinite-low',
      choices: [
        ['zero-low', 'low = 0', 'That invents a zero-price buying day when every real price is positive. In [4,5] it could claim profit 5 instead of 1.', 'wrong: phantom purchase at 0'],
        ['infinite-low', 'low = float("inf")', 'Yes. Positive infinity is greater than any finite price, so the first real earlier price replaces it. No indexing is needed until the loop runs.', 'low = inf; no purchase yet'],
        ['first-unchecked', 'low = prices[0]', 'This can also work with a nonempty guard, but accessing prices[0] directly fails for an empty list. The infinity sentinel handles that case without indexing.', 'wrong on empty input: IndexError'],
      ],
    },
    {
      id: 'best', title: 'Start with zero profit rather than a fictitious trade',
      question: 'For a decreasing market such as [7,6,4], no profitable buy followed by a later sale exists. Which initial maximum allows the player to choose no transaction?',
      before: 'prices = [7,6,4]; no positive profit', correct: 'zero-profit',
      choices: [
        ['negative-profit', 'best = -1', 'A decline or a single day should return zero, not a fabricated loss. With [7,6], this could return −1.', 'wrong: starts with a loss'],
        ['zero-profit', 'best = 0', 'Yes. Zero means no profitable transaction found, which is valid when every later price is equal or lower. Only larger gains replace it.', 'best = 0'],
        ['price-as-profit', 'best = prices[0]', 'A price is not a profit. This also indexes an empty input and can return a nonexistent gain.', 'wrong: starts with a purchase price'],
      ],
    },
    {
      id: 'scan', title: 'Start selling candidates on the second day',
      question: 'The buy must happen strictly before the sell. Which loop enumerates valid sale-day indices in this solution, where each iteration will include prices[day - 1] among its buying candidates?',
      before: 'prices = [7,1,5]; day 0 has no earlier buy', correct: 'later-sale-days',
      choices: [
        ['start-zero-day', 'for day in range(len(prices)):', 'At day 0, prices[day - 1] is prices[-1], the last price in Python. This wrongly looks into the future: [7,1] can claim profit 6.', 'wrong: day - 1 wraps to last price'],
        ['later-sale-days', 'for day in range(1, len(prices)):', 'Yes. Each sale day now has at least one earlier buying candidate. An empty or single-day list never enters the loop, so the answer remains zero.', 'sale days = 1, 2'],
        ['skip-last-sale', 'for day in range(1, len(prices) - 1):', 'The range end is exclusive; this omits the final sale day. [1,2] would miss the only profitable transaction.', 'wrong: final sale day excluded'],
      ],
    },
    {
      id: 'buy', title: 'Keep the cheapest strictly earlier buying day',
      question: 'Today is day 2 in [1,3,6]. The previous running low is 1 and yesterday cost 3. Which update incorporates yesterday without losing the cheapest earlier day or treating today as a buy?',
      before: 'day = 2; low = 1; prices[day - 1] = 3; prices[day] = 6', correct: 'earlier-price',
      choices: [
        ['yesterday-only', '    low = prices[day - 1]', 'Yesterday is eligible, but might not be cheapest. Dropping the previous low misses buying at 1 then selling at 6 for profit 5.', 'wrong: low becomes 3'],
        ['earlier-price', '    low = min(low, prices[day - 1])', 'Yes. Keep the lesser of the previous running low and yesterday. Before calculating today’s gain, low is now the smallest price among all strictly earlier days.', 'low = min(1,3) = 1'],
        ['today-only-start', '    low = min(low, prices[day])', 'With this exact setup the loop starts at day 1, so this skips day 0 entirely. [1,3] would miss the valid profit 2. Comparing the current price in a loop that starts at day 0 can be another valid formulation with best initialized to zero, but it is not this earlier-day invariant.', 'wrong: first buy day omitted'],
      ],
    },
    {
      id: 'gain', title: 'Compare today’s possible gain with the best previous trade',
      question: 'After buying at 2, an earlier sale at 6 already gave profit 4. Today’s price is 3. Which update keeps the globally best gain instead of overwriting it with today’s smaller gain?',
      before: 'low = 2; prices[day] = 3; best = 4', correct: 'max-difference',
      choices: [
        ['overwrite-profit', '    best = prices[day] - low', 'This gets today’s gain 1 but forgets the previous best 4. The answer is the maximum across every valid sale day.', 'wrong: best drops to 1'],
        ['max-difference', '    best = max(best, prices[day] - low)', 'Yes. Sale price minus earlier buy price is today’s possible gain. max retains 4 even though today’s gain is 1. Zero also protects a decreasing market.', 'best = max(4,3-2) = 4'],
        ['reverse-profit', '    best = max(best, low - prices[day])', 'Profit is revenue minus cost, not cost minus revenue. Reversing subtraction can treat price declines as gains.', 'wrong: subtraction backwards'],
      ],
    },
    {
      id: 'return', title: 'Return the best profit after every possible later sale',
      question: 'The full scan of [7,1,5,3,6,4] leaves low = 1 and best = 5. Which return value matches the mission’s request, including a zero result when no trade is worthwhile?',
      before: 'low = 1; best = 5; all sale days processed', correct: 'return-best',
      choices: [
        ['return-low', 'return low', 'This returns the cheapest buying price 1, not the largest later-sale profit 5.', 'wrong: returns 1'],
        ['return-best', 'return best', 'Yes. Each day is processed once with a constant number of values. O(n) time and O(1) extra space; no input mutation. Empty, one-day, equal and decreasing prices return 0.', 'returns best = 5'],
        ['return-latest', 'return prices[-1] - low', 'This measures selling on the final day only, and could miss an earlier peak. Here it returns 3 instead of 5.', 'wrong: returns final-day gain 3'],
      ],
    },
  ], true);

  const heapBrief = {
    id: 'k-closest', title: 'K Closest Points to Origin',
    prompt: 'A city planner receives locations one at a time and needs only the k nearest to the origin. If you can retain at most k points, which point should you remove whenever a new one makes the collection too large?',
    correct: 'bounded-heap',
    choices: [
      ['nearest', 'Remove the nearest retained point', 'That would discard the very points you want. Keep the closest points and remove the farthest.'],
      ['bounded-heap', 'Remove the farthest retained point using a max-heap', 'Right. Keep at most k points, with the farthest of them easy to remove. Python heapq is a min-heap, so use negative squared distances.'],
      ['latest', 'Always remove the newest point', 'The newest point could be closer than everything already stored. Compare distances, not arrival order.'],
    ],
  };

  const heapOps = operations([
    {
      id: 'make', title: 'Start a Python heap',
      question: 'Which code initializes an empty heap that heapq can modify?',
      before: 'No points retained yet', correct: 'make-list',
      choices: [
        ['dict', 'import heapq\nheap = {}', 'A dictionary is not the list that heapq expects. Use an empty list.', 'heap is a dict; heappush raises TypeError'],
        ['set', 'import heapq\nheap = set()', 'A set does not implement heap indexing. It would also lose duplicates.', 'heap is a set; heappush raises TypeError'],
        ['make-list', 'import heapq\nheap = []', 'Yes. heapq maintains the heap invariant on a list; an empty list already satisfies it.', 'heap = []'],
      ],
    },
    {
      id: 'push', title: 'Keep the farthest at the root',
      question: 'The new point is farther away than either retained point. Which operation makes it easy to remove the farthest using Python’s min-heap?',
      before: 'heap = [(-4, 2, 0), (-1, 1, 0)]\nx = -3; y = 0; distance = 9', correct: 'negative',
      choices: [
        ['negative', 'heapq.heappush(heap, (-distance, x, y))', 'Yes. -9 is the smallest key, so the farthest point becomes the root.', 'heap[0] = (-9, -3, 0); len(heap) = 3'],
        ['positive', 'heapq.heappush(heap, (distance, x, y))', 'That mixes positive and negative priorities. The new farthest point would not become the root.', 'heap[0] = (-4, 2, 0); len(heap) = 3'],
        ['append', 'heap.append((-distance, x, y))', 'Appending alone does not maintain a heap. The new key needs to move up to the root.', 'heap[0] = (-4, 2, 0); len(heap) = 3'],
      ],
    },
    {
      id: 'trim', title: 'Remove the farthest when over capacity',
      question: 'k is 2 and the heap contains 3 points. Which block removes the farthest and keeps exactly 2?',
      before: 'heap = [(-9, -3, 0), (-1, 1, 0), (-4, 2, 0)]\nk = 2', correct: 'trim',
      choices: [
        ['tail', 'if len(heap) > k:\n    heap.pop()', 'list.pop removes the last list item, not the heap root. That would lose the point at (2, 0).', 'retained keys: -9, -1'],
        ['trim', 'if len(heap) > k:\n    heapq.heappop(heap)', 'Yes. heappop removes the minimum key (-9), which means the farthest point. The two closest remain.', 'retained keys: -4, -1'],
        ['peek', 'if len(heap) > k:\n    farthest = heap[0]', 'Reading the root leaves all three points in the heap.', 'heap still has 3 points'],
      ],
    },
    {
      id: 'finish', title: 'Return coordinates, not priorities',
      question: 'The judge expects the original points. Which line extracts x and y without returning the distance keys?',
      before: 'heap = [(-4, 2, 0), (-1, 1, 0)]', correct: 'coordinates',
      choices: [
        ['keys', 'return [-d for d, x, y in heap]', 'That returns squared distances, not the original coordinate pairs.', 'returns [4, 1]'],
        ['heap', 'return heap', 'That returns three-item tuples with priority keys, not two-coordinate points.', 'returns [(-4, 2, 0), (-1, 1, 0)]'],
        ['coordinates', 'return [[x, y] for _, x, y in heap]', 'Yes. Unpack each tuple, ignore its priority and keep both original coordinates.', 'returns [[2, 0], [1, 0]]'],
      ],
    },
  ], true);

  const linkedBrief = {
    id: 'remove-nth', title: 'Remove Nth Node From End',
    prompt: 'A route is a chain of linked stops. Remove the nth stop from the end, without counting the length first. How can two pointers find the stop immediately before the one to remove?',
    correct: 'gap',
    choices: [
      ['double-speed', 'Move one pointer twice as fast as the other', 'That finds a middle point, not an arbitrary position n from the end. Create a fixed gap of n instead.'],
      ['gap', 'Keep fast exactly n nodes ahead of slow', 'Right. Start at a dummy node before the head, move fast n steps, then advance both together until fast is at the tail. Slow is just before the removal.'],
      ['value', 'Compare node values until they match', 'Repeated values do not tell you where a node is in the chain. Move node references using .next instead.'],
    ],
  };

  const linkedOps = operations([
    {
      id: 'dummy', title: 'Make a sentinel before the head',
      question: 'Which Python code creates a dummy node that points to the original head and starts both references there?',
      before: 'head: 1 → 2 → 3 → None\nListNode(val, next)', correct: 'dummy',
      choices: [
        ['head-only', 'dummy = head\nfast = slow = dummy', 'That only aliases the original first node. You have no predecessor to update if the head must be removed.', 'dummy/fast/slow all point to node 1'],
        ['dummy', 'dummy = ListNode(0, head)\nfast = slow = dummy', 'Yes. The sentinel is a new node before head; both pointers start there.', 'dummy(0) → 1 → 2 → 3\nfast = slow = dummy'],
        ['unlinked', 'dummy = ListNode(0)\nfast = slow = dummy', 'The new dummy has no link to head. Set its next reference to the original head.', 'dummy.next = None; original chain disconnected'],
      ],
    },
    {
      id: 'gap', title: 'Advance fast by n links',
      question: 'n is 3, and both pointers start at dummy. Which block gives fast exactly the required lead while leaving slow at dummy?',
      before: 'dummy → 1 → 2 → 3 → None\nn = 3; fast = slow = dummy', correct: 'gap',
      choices: [
        ['short', 'for _ in range(n - 1):\n    fast = fast.next', 'That advances only two links, so the gap is too small. Make n moves, not n−1.', 'fast at 2; slow at dummy'],
        ['move-slow', 'for _ in range(n):\n    slow = slow.next', 'Slow needs to remain behind the gap. Move fast, not slow.', 'slow at 3; fast at dummy'],
        ['gap', 'for _ in range(n):\n    fast = fast.next', 'Yes. range(n) makes exactly three advances and leaves slow at its predecessor.', 'fast at 3 (tail); slow at dummy'],
      ],
    },
    {
      id: 'walk', title: 'Keep the gap while moving together',
      question: 'n is 2. Fast is at node 2 and slow at dummy. Which loop stops with slow immediately before the second-to-last node (4)?',
      before: 'dummy → 1 → 2 → 3 → 4 → 5 → None\nfast at 2; slow at dummy', correct: 'walk',
      choices: [
        ['walk', 'while fast.next is not None:\n    fast = fast.next\n    slow = slow.next', 'Yes. Three steps preserve the gap. Fast ends at 5 and slow at 3, before node 4.', 'fast at 5; slow at 3'],
        ['past-end', 'while fast is not None:\n    fast = fast.next\n    slow = slow.next', 'That takes one extra step: fast becomes None, and slow reaches the node to remove, not its predecessor.', 'fast = None; slow at 4'],
        ['fast-only', 'while fast.next is not None:\n    fast = fast.next', 'The gap becomes larger because slow never advances. Move both references together.', 'fast at 5; slow at dummy'],
      ],
    },
    {
      id: 'unlink', title: 'Skip a node and return the actual head',
      question: 'n equals the length (3), so slow is at dummy. Which code removes node 1 and returns the new head, preserving the surviving nodes?',
      before: 'dummy → 1 → 2 → 3 → None\nslow at dummy; head still points to 1', correct: 'return-dummy',
      choices: [
        ['old-head', 'slow.next = slow.next.next\nreturn head', 'The link from dummy has changed, but the original head variable still points to the removed node.', 'returned chain: 1 → 2 → 3'],
        ['return-dummy', 'slow.next = slow.next.next\nreturn dummy.next', 'Yes. Redirect the predecessor’s link around node 1, and return the new first node.', 'returned chain: 2 → 3'],
        ['return-sentinel', 'slow.next = slow.next.next\nreturn dummy', 'The extra sentinel is only a tool for manipulating links. Do not include it in the returned list.', 'returned chain: 0 → 2 → 3'],
      ],
    },
  ], true);

  const scheduleBrief = {
    id: 'task-scheduler', title: 'Task Scheduler',
    prompt: 'The city runs jobs with a cooldown between identical job types. Idle time is allowed. Which information tells you how many intervals are unavoidable?',
    correct: 'frequency',
    choices: [
      ['input-order', 'Keep every job in its original input order', 'The jobs can be reordered. Input order can create avoidable idle time.'],
      ['frequency', 'Count each type, then the highest frequency and every type tied for it', 'Right. The most frequent types force cooldown gaps. Every tied type needs a final slot, and other jobs may fill all gaps.'],
      ['distinct', 'Only count the distinct job types', 'Two queues can have the same distinct labels but very different repetitions and cooldown gaps. Keep frequencies.'],
    ],
  };

  const scheduleOps = operations([
    {
      id: 'count', title: 'Count repeated task labels',
      question: 'Which Python code keeps the frequency of each label, including all repeated jobs?',
      before: "tasks = ['A', 'A', 'B', 'C', 'C']", correct: 'counter',
      choices: [
        ['set', 'counts = set(tasks)', 'A set keeps which labels exist, but loses how often each one occurs.', "counts = {'A', 'B', 'C'}; repetitions lost"],
        ['counter', 'from collections import Counter\ncounts = Counter(tasks)', 'Yes. Counter is a dictionary-like collection that counts each occurrence.', "counts = {'A': 2, 'B': 1, 'C': 2}"],
        ['dict', 'counts = dict.fromkeys(tasks, 1)', 'This assigns 1 to every distinct label instead of incrementing on each occurrence.', "counts = {'A': 1, 'B': 1, 'C': 1}"],
      ],
    },
    {
      id: 'maximum', title: 'Find the largest frequency safely',
      question: 'Which code finds the highest frequency and still works when the task queue is empty?',
      before: "counts = Counter({'A': 3, 'B': 2})\nEmpty case: Counter()", correct: 'max-default',
      choices: [
        ['no-default', 'most = max(counts.values())', 'This finds 3 for the nonempty queue, but max raises ValueError for an empty iterable without a default.', 'nonempty: 3; empty: ValueError'],
        ['labels', 'most = len(counts)', 'This counts distinct task types, not the largest number of repetitions.', 'nonempty: 2; empty: 0'],
        ['max-default', 'most = max(counts.values(), default=0)', 'Yes. Look at the frequencies, not the labels; the default handles zero tasks safely.', 'nonempty: 3; empty: 0'],
      ],
    },
    {
      id: 'ties', title: 'Count every type tied for the most',
      question: 'Three types each occur three times; D occurs once. Which expression counts exactly the three tied maxima?',
      before: "counts = Counter({'A': 3, 'B': 3, 'C': 3, 'D': 1})\nmost = 3", correct: 'all-ties',
      choices: [
        ['one', 'ties = 1', 'At least one type is most frequent, but there can be more than one. All tied types need a final slot.', 'ties = 1 (misses B and C)'],
        ['all-ties', 'ties = sum(count == most for count in counts.values())', 'Yes. Each comparison contributes 1 for a tie and 0 otherwise, so all three maximum-frequency labels count.', 'ties = 3'],
        ['all-labels', 'ties = len(counts)', 'This includes D, which does not have the maximum frequency and need not occupy a final slot.', 'ties = 4'],
      ],
    },
    {
      id: 'span', title: 'Compare required cooldown span and total work',
      question: 'Which code handles both a queue with idle gaps and a queue with enough other jobs to fill every gap?',
      before: 'Idle case: len(tasks)=10, most=3, ties=3, n=4\nFull case: len(tasks)=10, most=2, ties=5, n=1', correct: 'max-span',
      choices: [
        ['span-only', 'span = (most - 1) * (n + 1) + ties\nreturn span', 'The cooldown frame is only a lower bound; it can be shorter than the total number of jobs.', 'idle: 13; full: 7 (too short)'],
        ['count-only', 'return len(tasks)', 'If cooldown gaps cannot be filled, you must count idle intervals too.', 'idle: 10 (too short); full: 10'],
        ['max-span', 'span = (most - 1) * (n + 1) + ties\nreturn max(len(tasks), span)', 'Yes. The frame counts the required gaps and all last tied slots. Total jobs is the other lower bound.', 'idle: 13; full: 10'],
      ],
    },
  ], true);

  const trieBrief = {
    id: 'trie-operations', title: 'Implement Trie',
    prompt: 'The city indexes street names. It must answer exact-name and prefix lookups without scanning all stored names. What should it remember as names share a beginning?',
    correct: 'prefix-tree',
    choices: [
      ['whole-set', 'Store complete names in a set and scan it for each prefix', 'A set is good for exact names, but a prefix lookup would still scan stored names.'],
      ['prefix-tree', 'Use a dictionary of child characters at each prefix and an end-of-word marker', 'Right. Reuse shared character paths, then distinguish a complete word from a path that is only a prefix.'],
      ['first-char', 'Keep only the first letter of every name', 'Names can share a first letter while differing later. You need every character along the path.'],
    ],
  };

  const trieOps = operations([
    {
      id: 'insert', title: 'Keep the common path when inserting',
      question: 'The trie contains apple. Which Python code inserts the character path for apricot without deleting apple?',
      before: "root contains apple\nw = 'apricot'", correct: 'insert-path',
      choices: [
        ['overwrite', 'node = root\nfor ch in w:\n    node[ch] = {}\n    node = node[ch]', 'Assigning a new dictionary at every step overwrites the shared a branch. Apple would disappear.', 'apricot path exists; apple path lost'],
        ['look-only', 'node = root\nfor ch in w:\n    node = node[ch]', 'Ordinary indexing follows existing paths but raises KeyError at the missing r branch.', "KeyError: 'r'"],
        ['insert-path', 'node = root\nfor ch in w:\n    node = node.setdefault(ch, {})', 'Yes. setdefault creates an empty child only if it is missing and returns the existing or new dictionary.', 'both apple and apricot paths exist'],
      ],
    },
    {
      id: 'terminal', title: 'Mark the end of a word',
      question: 'Apple already exists, and we have followed the path for app. Which code marks app as a full word while preserving the longer word?',
      before: "node at app: {'l': {'e': {'#': True}}}", correct: 'terminal',
      choices: [
        ['terminal', 'node["#"] = True', 'Yes. The marker is separate from character children, so app and apple can both remain complete words.', "node = {'l': {'e': {'#': True}}, '#': True}"],
        ['alias', 'node = True', 'Reassigning the local variable does not mark the nested dictionary in the trie.', "node variable is True; app is not marked"],
        ['clear', 'node.clear()\nnode["#"] = True', 'Clearing this node deletes the children used by apple. Add the marker without clearing anything.', "node = {'#': True}; apple path lost"],
      ],
    },
    {
      id: 'lookup', title: 'Follow a lookup without changing the trie',
      question: 'Only cat is stored. Which block rejects a lookup for cax when x is missing, without creating any nodes?',
      before: "root = {'c': {'a': {'t': {'#': True}}}}\nw = 'cax'", correct: 'read-path',
      choices: [
        ['create', 'node = root\nfor ch in w:\n    node = node.setdefault(ch, {})', 'setdefault is useful for insertion, but during lookup it creates the missing x path. A prefix search could then incorrectly succeed.', 'x branch created; trie changed'],
        ['read-path', 'node = root\nfor ch in w:\n    if ch not in node:\n        return False\n    node = node[ch]', 'Yes. Check each child before following it. The missing x returns False and the stored trie remains unchanged.', 'False; trie unchanged'],
        ['first', 'node = root[w[0]]', 'This follows only c, not the remaining characters. That cannot distinguish cat from cax.', 'only c checked; missing x not examined'],
      ],
    },
    {
      id: 'exact', title: 'Distinguish exact search from prefix search',
      question: 'Only apple is stored. The entire app path exists, but app itself was never inserted. Which result handles both query types correctly?',
      before: "node at app: {'l': {'e': {'#': True}}}\nop = 'search' or 'startsWith'", correct: 'exact',
      choices: [
        ['prefix-only', 'return True', 'A full path is sufficient for startsWith, but not for exact search. App is not a stored word yet.', 'search: True (wrong); startsWith: True'],
        ['terminal-only', 'return "#" in node', 'This checks whether app is complete for both queries. A prefix may exist without a terminal marker.', 'search: False; startsWith: False (wrong)'],
        ['exact', 'return "#" in node if op == "search" else True', 'Yes. After a successful path lookup, only exact search requires the end-of-word marker.', 'search: False; startsWith: True'],
      ],
    },
  ], true);

  const wildcardBrief = {
    id: 'word-dictionary', title: 'Design Add and Search Words',
    prompt: 'The city searches stored names, where a dot can match exactly one letter. A dot can have several possible children. How should the trie decide if any full word matches?',
    correct: 'wildcard-dfs',
    choices: [
      ['one-branch', 'Follow the first child at a dot and stop', 'The first child might fail even though another child matches. Try all real possibilities until one succeeds.'],
      ['wildcard-dfs', 'Explore each possible child with DFS, consume one character, and require an end-of-word marker', 'Right. At a literal, follow the matching child; at a dot, test each real child. A match must end at a stored word.'],
      ['skip-dot', 'Skip the dot without moving to another trie node', 'A dot stands for exactly one letter, not zero. It must consume one character and one child edge.'],
    ],
  };

  const wildcardOps = operations([
    {
      id: 'base', title: 'Stop at an actual stored word',
      question: 'Only bad is stored. The search has consumed all of ba but ba was never added. Which recursive base case returns the correct result?',
      before: "w = 'ba'; i = 2\nnode = {'d': {'#': True}}", correct: 'base-terminal',
      choices: [
        ['path-only', 'def dfs(i, node):\n    if i == len(w):\n        return True', 'Reaching the end of the pattern is not enough: the node must represent a complete stored word.', 'True (wrong: ba is only a prefix)'],
        ['base-terminal', 'def dfs(i, node):\n    if i == len(w):\n        return "#" in node', 'Yes. Check the end-of-word marker once the entire pattern is consumed.', 'False; ba was not stored'],
        ['unconditional', 'def dfs(i, node):\n    return "#" in node', 'This stops at the first trie node even if more pattern characters remain.', 'checks marker before consuming the pattern'],
      ],
    },
    {
      id: 'dot', title: 'Explore real children at a wildcard',
      question: 'Bad and dog are stored. Which branch handles .og, including the possibility that the first child fails but a later one succeeds?',
      before: "w = '.og'; i = 0\nnode has children 'b' and 'd'\nAt some nodes '#' is a terminal marker.", correct: 'all-children',
      choices: [
        ['first-child', '    ch = w[i]\n    if ch == ".":\n        return next((dfs(i+1, child) for k, child in node.items() if k != "#"), False)', 'next takes only the first evaluation. The b branch fails, but d could match dog.', 'False on .og (wrong: never tries d)'],
        ['marker', '    ch = w[i]\n    if ch == ".":\n        return any(dfs(i+1, child) for child in node.values())', 'The terminal value True is not a child dictionary. For a dot after a stored prefix, DFS could try a Boolean and raise TypeError.', 'may traverse the # marker as a child'],
        ['all-children', '    ch = w[i]\n    if ch == ".":\n        return any(k != "#" and dfs(i+1, child) for k, child in node.items())', 'Yes. Exclude the terminal marker, advance one character, and accept if any real branch matches.', 'b fails; d succeeds; True for .og'],
      ],
    },
    {
      id: 'literal', title: 'Follow one matching literal child',
      question: 'The current node represents d in dog. The next character is o. Which line checks that the child exists and searches the remaining suffix?',
      before: "w = 'dog'; i = 1; ch = 'o'\nnode = {'o': {'g': {'#': True}}}", correct: 'literal-child',
      choices: [
        ['exists-only', '    return ch in node', 'This checks o but does not check the rest of the pattern. Dox could incorrectly succeed.', 'True even if the remaining suffix fails'],
        ['literal-child', '    return ch in node and dfs(i+1, node[ch])', 'Yes. Python short-circuits if the child is missing; otherwise consume the character and move to its node.', 'moves to o, then g, then checks terminal'],
        ['same-node', '    return ch in node and dfs(i+1, node)', 'The index advances but the trie node stays at d. The next character is looked up at the wrong depth.', 'still checks children of d'],
      ],
    },
    {
      id: 'start', title: 'Start at the root and first character',
      question: 'The nested DFS function is ready. Which code starts a new lookup without skipping characters or losing the stored trie?',
      before: "root contains bad and dog\nw = '.og'\ndfs(i, node) is defined", correct: 'root-start',
      choices: [
        ['skip-first', 'return dfs(1, root)', 'Starting at index 1 skips the leading dot without following an edge.', 'tries o at root; False'],
        ['empty-root', 'return dfs(0, {})', 'An empty dictionary contains no stored names. Start from the real root.', 'False; stored paths ignored'],
        ['root-start', 'return dfs(0, root)', 'Yes. Start at index zero and the actual root, leaving the trie unchanged.', 'True; dog matches .og'],
      ],
    },
  ], true);

  const medianBrief = {
    id: 'median-stream', title: 'Find Median from Data Stream',
    prompt: 'The city receives a stream of permit prices. After each insertion, it needs the median without sorting every earlier price again. Which structure keeps the middle values accessible?',
    correct: 'two-heaps',
    choices: [
      ['one-heap', 'Only keep a min-heap of all prices and read the root', 'The root is the smallest price, not the median. A single heap does not expose both sides of the middle.'],
      ['two-heaps', 'Keep a max-heap of the lower half and min-heap of the upper half, balanced', 'Right. The two roots are the middle candidates. Keep lower at the same size or one larger, and every lower value at most every upper value.'],
      ['average', 'Maintain only the running sum and divide by the count', 'That calculates the mean. The median depends on order and is robust to extreme prices.'],
    ],
  };

  const medianOps = operations([
    {
      id: 'lower', title: 'Push a value into the lower max-heap',
      question: 'Python heapq is a min-heap. Lower contains the original value -5. Which code inserts -3 while making the larger original value the root?',
      before: 'import heapq\nlo = [5]; hi = []; x = -3', correct: 'lower-negative',
      choices: [
        ['positive', 'heapq.heappush(lo, x)', 'Storing x directly mixes signed originals and negated priorities. The root would decode to positive 3 instead of -3.', 'lo[0] = -3; decoded root = 3 (wrong)'],
        ['lower-negative', 'heapq.heappush(lo, -x)', 'Yes. Negate each original so the smallest stored key represents the largest lower value.', 'lo[0] = 3; decoded root = -3'],
        ['append', 'lo.append(-x)', 'Appending alone does not repair the heap invariant. The root would still represent -5.', 'lo = [5, 3]; decoded root = -5'],
      ],
    },
    {
      id: 'partition', title: 'Move the largest lower value to upper',
      question: 'Lower now has -5 and -3, expressed as negated keys. Which code moves only the largest original lower value to the ordinary min-heap upper?',
      before: 'lo = [3, 5]; hi = []', correct: 'move-largest',
      choices: [
        ['same-sign', 'heapq.heappush(hi, heapq.heappop(lo))', 'Upper stores actual values, not negated priorities. Move -3, not positive 3.', 'lo = [5]; hi = [3] (wrong sign)'],
        ['tail', 'heapq.heappush(hi, -lo.pop())', 'list.pop removes the final array item, which represents -5 here, not the heap root for -3.', 'lo = [3]; hi = [-5] (wrong partition)'],
        ['move-largest', 'heapq.heappush(hi, -heapq.heappop(lo))', 'Yes. heappop removes the largest lower original via the negative key; negate it back before storing it in upper.', 'lo = [5]; hi = [-3]'],
      ],
    },
    {
      id: 'balance', title: 'Rebalance the heap sizes',
      question: 'After moving a value to upper, upper has two and lower has one. Which block restores lower to the same size or one more?',
      before: 'lo = [5]; hi = [-3, 1]', correct: 'balance-size',
      choices: [
        ['balance-size', 'if len(hi) > len(lo):\n    heapq.heappush(lo, -heapq.heappop(hi))', 'Yes. Pop the smallest original upper value and negate when moving it to the lower max-heap.', 'lo = [3, 5]; hi = [1]'],
        ['wrong-condition', 'if len(lo) > len(hi):\n    heapq.heappush(lo, -heapq.heappop(hi))', 'The imbalance is upper larger, so that condition is false. Lower would incorrectly remain smaller.', 'len(lo) = 1; len(hi) = 2'],
        ['wrong-sign', 'if len(hi) > len(lo):\n    heapq.heappush(lo, heapq.heappop(hi))', 'Lower needs negated values; pushing -3 directly would decode to positive 3.', 'lo[0] = -3; decoded root = 3 (wrong)'],
      ],
    },
    {
      id: 'median', title: 'Read the median with the correct sign',
      question: 'Which expression appends one correct median for both odd and even counts, including negative original values?',
      before: 'Odd: lo=[3,5], hi=[1]\nEven: lo=[5], hi=[-3]\nout = []', correct: 'median-sign',
      choices: [
        ['abs', 'out.append(float(abs(lo[0])) if len(lo)>len(hi) else (abs(lo[0])+hi[0])/2)', 'abs loses the original sign. Negation reverses the stored priority even when the original was negative.', 'odd: 3.0; even: 1.0 (wrong)'],
        ['always-average', 'out.append((-lo[0] + hi[0]) / 2)', 'With an odd count lower holds the extra middle value. Averaging would use the next larger value and may fail on one item.', 'odd: -1.0; even: -4.0'],
        ['median-sign', 'out.append(float(-lo[0]) if len(lo)>len(hi) else (-lo[0]+hi[0])/2)', 'Yes. For odd, use the largest lower original; for even, average it with the smallest upper original. Undo negation, never abs.', 'odd: -3.0; even: -4.0'],
      ],
    },
  ], true);

  const temperaturesBrief = {
    id: 'daily-temperatures', title: 'Daily Temperatures',
    prompt: 'The city records each day’s temperature and needs the number of days until a strictly warmer day. What should you keep while scanning the days from left to right?',
    correct: 'waiting-indices',
    choices: [
      ['all-values', 'Store all earlier temperatures in a set', 'A set loses their original indices and does not preserve the waiting order. We need positions to calculate days waited.'],
      ['waiting-indices', 'Keep indices of unresolved days in a decreasing-temperature stack', 'Right. When today is warmer than the day at the top, resolve that earlier index. Equal temperatures are not warmer. Each index enters and leaves the stack at most once.'],
      ['running-max', 'Keep just the highest temperature seen so far', 'A later day can be warmer than several lower earlier days without breaking the maximum. Keep the unresolved indices.'],
    ],
  };

  const temperaturesOps = operations([
    {
      id: 'initialize', title: 'Start with unresolved days and zero answers',
      question: 'Unresolved days must return 0 if no warmer day ever appears. Which Python setup creates one answer per day and an empty stack?',
      before: 'temperatures = [73, 73, 75]', correct: 'initialize',
      choices: [
        ['initialize', 'out = [0] * len(temperatures)\nstack = []', 'Yes. Reserve one answer slot for each day; the stack will hold unresolved indices.', 'out = [0, 0, 0]; stack = []'],
        ['empty-output', 'out = []\nstack = []', 'Later assignment at an original index needs a slot to write into. An empty list cannot be indexed yet.', 'out[0] = 2 raises IndexError'],
        ['preload', 'out = [0] * len(temperatures)\nstack = temperatures[:]', 'The stack must start empty and store day indices, not temperatures that are not yet processed.', 'stack = [73, 73, 75] (values, not indices)'],
      ],
    },
    {
      id: 'warmer', title: 'Resolve only strictly warmer days',
      question: 'Day 1 has the same temperature as unresolved day 0. Which loop condition checks the stack safely and does not treat equal temperatures as warmer?',
      before: 'temperatures = [73, 73, 75]\nstack = [0]; i = 1; t = 73', correct: 'strict-warmer',
      choices: [
        ['equal-warmer', 'while stack and temperatures[stack[-1]] <= t:', 'Equal temperature does not resolve the earlier day. This would incorrectly pop day 0.', 'day 0 incorrectly resolved after 1 day'],
        ['strict-warmer', 'while stack and temperatures[stack[-1]] < t:', 'Yes. The stack guard prevents indexing an empty list, and < requires a strictly warmer day.', 'day 0 remains unresolved'],
        ['unsafe-index', 'while temperatures[stack[-1]] < t:', 'Without the stack guard, an empty stack raises IndexError before the comparison.', 'empty stack: IndexError'],
      ],
    },
    {
      id: 'distance', title: 'Pop an earlier index and record its waiting time',
      question: 'Today is day 3 at 74. The top unresolved index is day 2 at 69. Which loop body records the right answer for day 2 and removes it?',
      before: 'temperatures = [75, 70, 69, 74]\nstack = [0, 1, 2]; i = 3\nout = [0, 0, 0, 0]', correct: 'distance',
      choices: [
        ['value-distance', 'j = stack.pop()\nout[j] = temperatures[i] - temperatures[j]', 'That is a temperature difference, not a number of days.', 'out[2] = 5 (wrong units)'],
        ['today-index', 'j = stack.pop()\nout[i] = i - j', 'The earlier day j was waiting. Writing to today would overwrite the wrong answer.', 'out[3] = 1; out[2] = 0'],
        ['distance', 'j = stack.pop()\nout[j] = i - j', 'Yes. Record the difference between day indices in the earlier day’s slot. The loop can then resolve the next waiting day.', 'out[2] = 1; stack = [0, 1]'],
      ],
    },
    {
      id: 'remember', title: 'Remember today’s unresolved position',
      question: 'After resolving both lower-temperature days, only day 0 remains. Which line adds today so a future warmer day can resolve it?',
      before: 'stack = [0]; i = 3; t = 74', correct: 'remember-index',
      choices: [
        ['remember-index', 'stack.append(i)', 'Yes. Keep the original index, so later comparisons can read its temperature and record the number of days.', 'stack = [0, 3]'],
        ['remember-value', 'stack.append(t)', 'Temperature 74 is not a valid day index in this four-element list.', 'stack = [0, 74] (wrong kind)'],
        ['forget', 'stack.clear()', 'Day 0 and today may still get warmer later. Clearing loses unresolved days.', 'stack = [] (waiting days lost)'],
      ],
    },
  ], true);

  const courseBrief = {
    id: 'course-schedule', title: 'Course Schedule',
    prompt: 'City construction permits have prerequisite approvals. A permit can be completed only after every prerequisite. What lets you find whether all permits can finish, even if a cycle hides in one part of the network?',
    correct: 'indegree-queue',
    choices: [
      ['input-order', 'Process the permits in their listed order', 'The input order need not be a valid approval order. A permit with unmet prerequisites has to wait.'],
      ['indegree-queue', 'Track each permit’s unmet prerequisites and queue the ones with none', 'Right. Kahn’s algorithm repeatedly takes a ready permit, reduces its dependents’ remaining prerequisites, and checks that every permit finished. A cycle leaves some waiting forever.'],
      ['seen-pair', 'Use only a set of prerequisite pairs', 'A set may remove repeated pairs, but it does not tell you which permits can be completed or which remain blocked.'],
    ],
  };

  const courseOps = operations([
    {
      id: 'setup', title: 'Build separate adjacency lists and indegree counters',
      question: 'There are three permits. Which Python setup creates an independent list of dependents for every permit and starts their unmet prerequisites at zero?',
      before: 'num_courses = 3', correct: 'independent-lists',
      choices: [
        ['aliased', 'dependents = [[]] * num_courses\nindegree = [0] * num_courses', 'Multiplication repeats the same mutable list reference. Adding a dependent to permit 0 would add it to every list.', 'After dependents[0].append(2): [[2], [2], [2]]'],
        ['independent-lists', 'dependents = [[] for _ in range(num_courses)]\nindegree = [0] * num_courses', 'Yes. The comprehension makes a distinct empty list for each permit. The zero integers are immutable.', 'After dependents[0].append(2): [[2], [], []]'],
        ['flat', 'dependents = [0] * num_courses\nindegree = [0] * num_courses', 'Each adjacency entry must be a list; an integer cannot accept dependents with append.', 'dependents[0].append(2): AttributeError'],
      ],
    },
    {
      id: 'edges', title: 'Point from prerequisite to dependent',
      question: 'Each pair is [course, prerequisite]. Permit 2 needs both 0 and 1. Which Python block records the dependents and counts the two unmet prerequisites of permit 2?',
      before: 'prerequisites = [[2, 0], [2, 1]]\ndependents = [[], [], []]\nindegree = [0, 0, 0]', correct: 'forward-edge',
      choices: [
        ['reversed-edge', 'for course, prereq in prerequisites:\n    dependents[course].append(prereq)\n    indegree[prereq] += 1', 'This reverses the approval relationship. Reversing all edges preserves cycle existence, but it makes the queue represent the opposite schedule rather than ready permits.', 'indegree = [1, 1, 0]; would start with 2 before 0 and 1'],
        ['wrong-counter', 'for course, prereq in prerequisites:\n    dependents[prereq].append(course)\n    indegree[prereq] += 1', 'The adjacency direction is right, but the prerequisite count belongs to the dependent course, not the prerequisite.', 'indegree = [1, 1, 0]; counters disagree with links'],
        ['forward-edge', 'for course, prereq in prerequisites:\n    dependents[prereq].append(course)\n    indegree[course] += 1', 'Yes. When a prerequisite finishes, visit its dependents. Every edge increases the dependent course’s unmet prerequisite count.', 'dependents = [[2], [2], []]; indegree = [0, 0, 2]'],
      ],
    },
    {
      id: 'ready', title: 'Start a FIFO queue with zero-indegree permits',
      question: 'Which Python code queues only permits that currently have no unmet prerequisites and begins the completed counter at zero?',
      before: 'from collections import deque\nindegree = [0, 0, 2]', correct: 'zero-ready',
      choices: [
        ['positive-ready', 'ready = deque(i for i, count in enumerate(indegree) if count > 0)\nfinished = 0', 'Positive indegree means the permit still has prerequisites, so it is blocked.', 'ready = deque([2]) (blocked)'],
        ['zero-ready', 'ready = deque(i for i, count in enumerate(indegree) if count == 0)\nfinished = 0', 'Yes. A deque stores the ready indices and supports efficient popleft for the next permit.', 'ready = deque([0, 1]); finished = 0'],
        ['all-ready', 'ready = deque(range(len(indegree)))\nfinished = 0', 'This includes blocked permit 2, incorrectly allowing it before 0 and 1 finish.', 'ready = deque([0, 1, 2]) (2 is blocked)'],
      ],
    },
    {
      id: 'decrement', title: 'Unblock a dependent only when its last prerequisite finishes',
      question: 'Permit 0 has just finished; 2 depends on both 0 and 1. Which loop body reduces the remaining count and adds 2 to the queue only when it is actually ready?',
      before: 'course = ready.popleft()  # 0\nfinished += 1\ndependent = 2\nindegree = [0, 0, 2]\nready = deque([1])', correct: 'decrement',
      choices: [
        ['early-ready', 'indegree[dependent] -= 1\nready.append(dependent)', 'After only one prerequisite completes, permit 2 still needs permit 1. Queueing it now loses that requirement.', 'indegree[2] = 1; ready = deque([1, 2]) (too early)'],
        ['wrong-direction', 'indegree[dependent] += 1\nif indegree[dependent] == 0:\n    ready.append(dependent)', 'Completing a prerequisite removes a requirement, not adds one. The remaining count should decrease.', 'indegree[2] = 3 (wrong)'],
        ['decrement', 'indegree[dependent] -= 1\nif indegree[dependent] == 0:\n    ready.append(dependent)', 'Yes. At count 1 it stays blocked; after permit 1 completes, the count reaches zero and 2 is queued exactly once.', 'after 0: indegree[2] = 1; after 1: zero, queue 2'],
      ],
    },
    {
      id: 'finish', title: 'Check every permit completed, not just queue empty',
      question: 'There are three permits; 0 is independent and 1 and 2 depend on each other. After processing 0 the queue is empty. Which return detects that hidden cycle?',
      before: 'num_courses = 3\nfinished = 1\nready = deque()\nindegree = [0, 1, 1]', correct: 'all-finished',
      choices: [
        ['queue-empty', 'return not ready', 'A queue ends empty both when every permit finishes and when a cycle prevents further progress.', 'True (misses the cycle)'],
        ['some-finished', 'return finished > 0', 'Finishing one independent permit does not prove the remaining permits can finish.', 'True (misses the cycle)'],
        ['all-finished', 'return finished == num_courses', 'Yes. Since only ready permits are processed, finishing all of them proves completion is possible; here 1 != 3.', 'False; two permits remain blocked'],
      ],
    },
  ], true);

  const coinBrief = {
    id: 'coin-change', title: 'Coin Change',
    prompt: 'A city shop needs the fewest supply tokens whose values add to an exact cost. You can reuse each token type. For values 1, 3, 4 and cost 6, which plan avoids getting trapped by the largest token?',
    correct: 'best-smaller',
    choices: [
      ['greedy-largest', 'Always pick the largest token that fits', 'For 6 this chooses 4 + 1 + 1, three tokens, but 3 + 3 uses only two. Greedy is not always optimal.'],
      ['best-smaller', 'Store the fewest tokens for each smaller total; try each type as the final token', 'Right. An optimal solution ending in a token of value c uses an optimal solution for total-c, plus one. Reuse those smaller answers.'],
      ['one-each', 'Try each type at most once', 'Token types can be reused, so forbidding repetition loses valid solutions such as 3 + 3.'],
    ],
  };

  const coinOps = operations([
    {
      id: 'base', title: 'Initialize a minimum-cost table with a zero base',
      question: 'Costs are nonnegative integers and token values are positive. Which Python list marks unknown totals as unreachable and makes total zero cost exactly zero tokens?',
      before: 'coins = [1, 3, 4]; amount = 6', correct: 'zero-base',
      choices: [
        ['zero-everywhere', 'unreachable = amount + 1\nbest = [0] * (amount + 1)', 'Zero at every index falsely claims every positive total has a zero-token solution.', 'best = [0, 0, 0, 0, 0, 0, 0] (wrong)'],
        ['zero-base', 'unreachable = amount + 1\nbest = [unreachable] * (amount + 1)\nbest[0] = 0', 'Yes. Any reachable positive total needs at most amount tokens because each token is at least 1; amount + 1 is a safe unreachable marker.', 'best = [0, 7, 7, 7, 7, 7, 7]'],
        ['too-short', 'unreachable = amount + 1\nbest = [unreachable] * amount\nbest[0] = 0', 'The table needs a slot for the target itself, including when amount is zero. This list is one entry too short.', 'best[6] is out of range'],
      ],
    },
    {
      id: 'totals', title: 'Fill smaller totals before the target',
      question: 'Which loop computes every positive total, including the target last, so smaller answers exist before you reuse them?',
      before: 'amount = 6; best[0] = 0', correct: 'inclusive-totals',
      choices: [
        ['exclusive', 'for total in range(1, amount):', 'Python range excludes the stop value, so best[6] would never be computed.', 'last total = 5'],
        ['backwards', 'for total in range(amount, 0, -1):', 'The first total would depend on entries that have not yet been computed.', 'first total = 6; smaller answers missing'],
        ['inclusive-totals', 'for total in range(1, amount + 1):', 'Yes. This bottom-up order includes amount and computes all smaller totals first.', 'totals = 1, 2, 3, 4, 5, 6'],
      ],
    },
    {
      id: 'guard', title: 'Try only token types that fit the current total',
      question: 'At total 2 the token 3 is too large. Which Python guard prevents accessing a negative index that Python would interpret as a position from the end of the list?',
      before: 'coins = [1, 3, 4]; total = 2', correct: 'guard-coin',
      choices: [
        ['negative-index', 'for coin in coins:\n    if coin > 0:', 'All token values are positive, including 3 and 4. That does not prevent total-coin from being negative.', 'coin 3 reads best[-1] (last slot, not a smaller total)'],
        ['guard-coin', 'for coin in coins:\n    if coin <= total:', 'Yes. Only try token values at most the current total, so total-coin is between zero and total-1.', 'only coin 1 fits total 2'],
        ['strictly-less', 'for coin in coins:\n    if coin < total:', 'An exact-match token should be allowed; it uses best[0] plus one.', 'would skip coin 3 at total 3'],
      ],
    },
    {
      id: 'minimum', title: 'Keep the cheapest valid predecessor plus one',
      question: 'At total 6, using token 3 leaves total 3, which takes one token. Which update compares this candidate with the best known count for total 6?',
      before: 'total = 6; coin = 3\nbest[3] = 1; best[6] = 7', correct: 'minimum',
      choices: [
        ['overwrite', 'best[total] = best[total - coin] + 1', 'This overwrites any better answer found from a different token; a later token could make the result worse.', 'candidate = 2; a later worse candidate can replace it'],
        ['add-value', 'best[total] = min(best[total], best[total - coin] + coin)', 'The cost is number of tokens, not their values. Adding 3 instead of 1 gives the wrong count.', 'best[6] = 4 (wrong units)'],
        ['minimum', 'best[total] = min(best[total], best[total - coin] + 1)', 'Yes. One new token plus the cheapest smaller solution; take the minimum across every possible final token.', 'best[6] = 2'],
      ],
    },
    {
      id: 'finish', title: 'Return failure only when the target stayed unreachable',
      question: 'With only token 2, cost 3 is impossible. Which final expression returns -1 for that case but still returns 0 for cost zero?',
      before: 'coins = [2]; amount = 3\nunreachable = 4; best = [0, 4, 1, 4]', correct: 'unreachable-result',
      choices: [
        ['sentinel', 'return best[amount]', 'The internal marker 4 is not the specified impossible result -1.', '4 (wrong)'],
        ['zero-failure', 'return -1 if best[amount] == 0 else best[amount]', 'Total zero is a valid zero-token solution, not failure; the unreachable table entry is the marker.', 'amount 3: 4; amount 0: -1 (both wrong)'],
        ['unreachable-result', 'return -1 if best[amount] == unreachable else best[amount]', 'Yes. Translate only the marker to -1; every other entry is a real minimum, including zero.', 'amount 3: -1; amount 0: 0'],
      ],
    },
  ], true);

  const windowBrief = {
    id: 'longest-substring', title: 'Longest Substring Without Repeating Characters',
    prompt: 'A city scanner reads a continuous stream of characters. It needs the longest contiguous stretch with no repeat. In "abba", the second b means the old window must shrink. Which plan keeps a valid window while scanning once?',
    correct: 'shrink-window',
    choices: [
      ['reset-window', 'Throw away the whole window at every repeat', 'That loses useful characters that can remain in the next valid stretch, such as in "dvdf".'],
      ['shrink-window', 'Keep a set and move the left edge until the repeated character is gone', 'Right. Each character enters the window at the right and leaves at most once at the left, so the total scan is linear.'],
      ['sort-first', 'Sort the characters and count distinct ones', 'Sorting destroys the original order, but the answer must be a contiguous substring.'],
    ],
  };

  const windowOps = operations([
    {
      id: 'init', title: 'Declare the window and the record',
      question: 'Before scanning the characters, which Python variables represent an empty window, its left edge, and a longest length of zero?',
      before: 's = "abba"', correct: 'init-window',
      choices: [
        ['init-dict', 'seen = {}\nleft = 0\nbest = 0', 'Empty braces make a dictionary, not a set. This approach needs set membership plus add and remove.', 'type(seen) = dict'],
        ['init-window', 'seen = set()\nleft = 0\nbest = 0', 'Yes. An empty set supports membership checks, and both the edge and record start at zero.', 'seen = set(); left = 0; best = 0'],
        ['init-one', 'seen = set()\nleft = 1\nbest = 1', 'The first character is at index zero, and the empty input must return zero.', 'left = 1; empty input would return 1'],
      ],
    },
    {
      id: 'right', title: 'Advance the right boundary one character at a time',
      question: 'Which Python loop provides both the index of the incoming character and its value?',
      before: 's = "abba"', correct: 'enumerate-right',
      choices: [
        ['value-only', 'for ch in s:', 'This provides characters but not their indices, which are needed for right-left+1.', 'ch = "a"; no right index'],
        ['enumerate-right', 'for right, ch in enumerate(s):', 'Yes. enumerate yields (index, value) starting at zero.', '(0, "a"), (1, "b"), (2, "b"), (3, "a")'],
        ['range-no-value', 'for ch in range(len(s)):', 'The variable ch is an integer index, not the incoming character.', 'ch = 0 (integer)'],
      ],
    },
    {
      id: 'shrink', title: 'Shrink until the new character fits',
      question: 'At the second b of "abba", seen is {"a", "b"} and left is 0. Which Python loop removes enough old characters to make adding b safe?',
      before: 'right = 2; ch = "b"\nseen = {"a", "b"}; left = 0', correct: 'shrink-while',
      choices: [
        ['shrink-if', 'if ch in seen:\n    seen.remove(s[left])\n    left += 1', 'An if removes only a; the previous b is still present and the resulting window would contain duplicate b.', 'left = 1; previous b still present'],
        ['shrink-while', 'while ch in seen:\n    seen.remove(s[left])\n    left += 1', 'Yes. Remove a, then the old b; the new b can enter safely at index 2.', 'left = 2; seen = set()'],
        ['shrink-new', 'while ch in seen:\n    seen.remove(ch)\n    left += 1', 'Removing b instead of the actual leftmost a makes the set and substring disagree.', 'left = 1; seen = {"a"} (not its substring)'],
      ],
    },
    {
      id: 'add', title: 'Add the incoming character after shrinking',
      question: 'The repeated character is gone from the window. How do you insert the incoming character into the Python set?',
      before: 'seen = set(); ch = "b"', correct: 'add-char',
      choices: [
        ['list-append', 'seen.append(ch)', 'append is a list method, not a set method.', 'AttributeError: set has no append'],
        ['add-char', 'seen.add(ch)', 'Yes. The set again equals the distinct characters in the current window.', 'seen = {"b"}'],
        ['dict-key', 'seen[ch] = True', 'A set does not support assigning keys like a dictionary.', 'TypeError: set does not support item assignment'],
      ],
    },
    {
      id: 'longest', title: 'Record the best window, then return after scanning',
      question: 'The previous best is 2, and the current window spans indices 2 through 3 inclusive. Which code updates the record for every window and returns after the loop?',
      before: 'left = 2; right = 3; best = 2', correct: 'longest',
      choices: [
        ['length-minus-one', '    best = max(best, right - left)\nreturn best', 'Both endpoints are included: indices 2 and 3 make two characters, not one.', 'window length wrongly calculated as 1'],
        ['longest', '    best = max(best, right - left + 1)\nreturn best', 'Yes. The current length is right-left+1, and the final return stays outside the loop.', 'window length = 2; best = 2'],
        ['return-early', '    return right - left + 1', 'Returning inside the loop stops at the first character instead of considering later windows.', 'returns before later windows'],
      ],
    },
  ], true);

  // The Assemble board uses a last-index dictionary rather than the
  // alternate shrinking set above. Preserve that older practice and its
  // recall identifiers; offer the exact dictionary technique separately.
  const lastIndexWindowOps = operations([
    {
      id: 'setup', title: 'Remember the last index of each character',
      question: 'The Assemble approach tracks where each character was last seen. Which empty Python structure can map a character to its most recent index?',
      before: 's = "abba"', correct: 'empty-last',
      choices: [
        ['empty-set', 'last = set()\nleft = 0\nbest = 0', 'A set checks membership but cannot look up a previous index. The other sliding-window method uses a set and removes characters.', 'set() has no character-to-index mapping'],
        ['empty-last', 'last = {}\nleft = 0\nbest = 0', 'Yes. Keys are characters, values are indices. Start the left edge and record at zero.', 'last = {}; left = 0; best = 0'],
        ['past-first', 'last = {}\nleft = 1\nbest = 0', 'The first character is at index zero; starting at one may exclude a valid first character.', 'left = 1 (skips index 0)'],
      ],
    },
    {
      id: 'active-repeat', title: 'An old copy is still inside the window',
      question: 'The second b is arriving. Which Python block keeps the window distinct without ever retreating?',
      before: 'last = {"a": 0, "b": 1}\nleft = 0; right = 2; ch = "b"',
      windowBoundary: {values:['a','b','b','a'],left:0,right:2,previous:1},
      correct: 'guarded-max',
      choices: [
        ['ignore-repeat', 'if ch in last:\n    left = left', 'The old b at index 1 is still inside the window. Doing nothing would allow two bs.', 'left = 0; window "abb" is invalid'],
        ['guarded-max', 'if ch in last:\n    left = max(left, last[ch] + 1)', 'Right. Move past the old b to index 2. The max prevents the boundary ever moving backward.', 'left = max(0, 1 + 1) = 2; window "b"'],
        ['keep-copy', 'if ch in last:\n    left = max(left, last[ch])', 'Keeping the old occurrence at index 1 includes both copies. Move one index past it.', 'left = 1; window "bb" is invalid'],
      ],
    },
    {
      id: 'stale-repeat', title: 'The earlier a is already outside the window',
      question: 'The final a is arriving. The dictionary still remembers a at index 0. Which block updates left without letting eliminated characters back in?',
      before: 'last = {"a": 0, "b": 2}\nleft = 2; right = 3; ch = "a"',
      windowBoundary: {values:['a','b','b','a'],left:2,right:3,previous:0},
      correct: 'keep-left',
      choices: [
        ['jump-back', 'if ch in last:\n    left = last[ch] + 1', 'The old a is already outside the window. Assigning 1 moves left backward and brings both bs back into the substring.', 'left = 1; window "bba" is invalid'],
        ['keep-left', 'if ch in last:\n    left = max(left, last[ch] + 1)', 'Yes. max(2, 1) keeps left at 2. Adding the last a produces the valid window "ba".', 'left = max(2, 0 + 1) = 2; window "ba"'],
        ['skip-new', 'if ch in last:\n    left = right', 'A historical repeat is not necessarily inside the current window. Jumping to right discards the valid b.', 'left = 3; window "a" (too short)'],
      ],
    },
    {
      id: 'remember', title: 'Remember the new index, then measure',
      question: 'After checking the previous occurrence, which lines remember the new right index and measure the inclusive current window?',
      before: 'last = {"a": 0, "b": 2}\nleft = 2; right = 3; ch = "a"; best = 2',
      correct: 'remember-measure',
      choices: [
        ['remember-left', 'last[ch] = left\nwidth = right - left + 1\nbest = max(best, width)', 'The incoming a is at right, not left. A future repeat needs its actual most recent position.', 'last["a"] = 2 (wrong index)'],
        ['remember-measure', 'last[ch] = right\nwidth = right - left + 1\nbest = max(best, width)', 'Right. Update only after comparing the old index, then record the inclusive length. In the full scan, return best after the loop. Average dictionary lookup is O(1); the scan takes O(n) time and O(min(n, alphabet size)) space.', 'last["a"] = 3; width = 2; best = 2'],
        ['width-exclusive', 'last[ch] = right\nwidth = right - left\nbest = max(best, width)', 'Both endpoints belong to the window; the length must include the incoming character.', 'width = 1 instead of 2'],
      ],
    },
  ], true);

  const minWindowBrief = {
    id: 'min-window', title: 'Minimum Window Substring',
    prompt: 'A city scanner must find the shortest continuous stretch containing an entire order, including repeated letters. AABC needs two As, not just one. Which plan keeps every required count while searching?',
    correct: 'count-target',
    choices: [
      ['presence', 'Use a set of the target letters and stop when they are all present', 'A set loses the second A. ABBC contains the right letters but does not fill AABC.'],
      ['count-target', 'Count target and window letters, then shrink while every count is met', 'Right. Track the number of distinct requirements met exactly when a count reaches its target; save the best valid window before shrinking.'],
      ['sort', 'Sort both strings and find a match', 'Sorting destroys contiguity and cannot find the shortest substring of the original order.'],
    ],
  };

  const minWindowOps = operations([
    {
      id: 'count', title: 'Count the full order, including repeats',
      question: 'The order is AABC. Which Python setup retains its multiplicities and handles an empty order before scanning?',
      before: 't = "AABC"', correct: 'count-target',
      choices: [
        ['set-target', 'need = set(t)', 'A set stores A once; it cannot represent the two required As.', "need = {'A', 'B', 'C'} (one A lost)"],
        ['count-target', 'if not t:\n    return ""\nneed = {}\nfor ch in t:\n    need[ch] = need.get(ch, 0) + 1', 'Yes. A dictionary stores each count, and an empty target already has an empty shortest window.', "need = {'A': 2, 'B': 1, 'C': 1}"],
        ['reset-count', 'need = {}\nfor ch in t:\n    need[ch] = 1', 'Overwriting with one loses repeats just like a set.', 'need["A"] = 1, expected 2'],
      ],
    },
    {
      id: 'expand', title: 'Grow the right edge and count incoming letters',
      question: 'Which Python code initializes the window, enumerates incoming characters, and increases their counts?',
      before: 's = "ABBCBA"; t = "AABC"', correct: 'expand',
      choices: [
        ['overwrite', 'have = {}\nfor right, ch in enumerate(s):\n    have[ch] = 1', 'The second occurrence would overwrite the count rather than increment it.', 'second B: have["B"] = 1 (wrong)'],
        ['expand', 'have = {}\nleft = met = 0\nstart = stop = 0\nfor right, ch in enumerate(s):\n    have[ch] = have.get(ch, 0) + 1', 'Yes. The right edge and counts advance together; left and met start at zero.', 'second B: have["B"] = 2'],
        ['value-only', 'have = {}\nfor ch in s:\n    have[ch] = have.get(ch, 0) + 1', 'Counts are correct, but right index is needed to record the window boundaries.', 'right index missing'],
      ],
    },
    {
      id: 'meet', title: 'Count a requirement only when its full count is reached',
      question: 'AABC requires two As. After the first A enters, which condition leaves met unchanged until the second A?',
      before: 'need["A"] = 2; have["A"] = 1; met = 0', correct: 'meet-exact',
      choices: [
        ['meet-presence', '    if ch in need:\n        met += 1', 'Presence is not enough. The first A has not met the requirement, and later extra As would double-count.', 'first A: met = 1 (wrong)'],
        ['meet-exact', '    if have[ch] == need.get(ch):\n        met += 1', 'Yes. When the count first equals the target, one distinct requirement becomes met; extra copies do not increase met.', 'first A: met = 0; second A: met = 1'],
        ['meet-at-least', '    if ch in need and have[ch] >= need[ch]:\n        met += 1', 'This increments for every surplus copy, making met larger than the number of distinct requirements.', 'third A: met = 2 (wrong)'],
      ],
    },
    {
      id: 'shrink', title: 'Record the shortest valid window before shrinking',
      question: 'All distinct requirements are met. Which code keeps shrinking while valid, saving a shorter window using an exclusive stop index?',
      before: 'met = 3; len(need) = 3; left = 0; right = 5', correct: 'shrink-valid',
      choices: [
        ['shrink-once', '    if met == len(need):\n        start, stop = left, right + 1', 'Only one shrink would be possible per incoming character, and overwriting may lose a better earlier window.', 'one candidate only; could miss shortest'],
        ['shrink-valid', '    while met == len(need):\n        size = right - left + 1\n        if start == stop or size < stop - start:\n            start, stop = left, right + 1', 'Yes. Record every valid candidate before advancing left, and use right + 1 for Python slicing.', 'candidate size = 6; exclusive stop = 6'],
        ['shrink-invalid', '    while met < len(need):\n        start, stop = left, right + 1', 'That shrinks an incomplete order, which can discard letters still needed to become valid.', 'records an invalid candidate'],
      ],
    },
    {
      id: 'release', title: 'Release a leftmost character and notice a lost requirement',
      question: 'The window contains exactly two As and needs two. Which code detects that dropping one A breaks the requirement, then moves left?',
      before: 'old = "A"; have["A"] = 2; need["A"] = 2; met = 3', correct: 'release',
      choices: [
        ['release-always', '        old = s[left]\n        met -= 1\n        have[old] -= 1\n        left += 1', 'Dropping a surplus or irrelevant character does not lose a requirement. Only the exact threshold matters.', 'would decrement met for irrelevant letters'],
        ['release', '        old = s[left]\n        if have[old] == need.get(old):\n            met -= 1\n        have[old] -= 1\n        left += 1', 'Yes. Check before decrementing: exactly enough becomes too few, so the shrink loop stops.', 'met = 2; have["A"] = 1; left = 1'],
        ['release-after', '        old = s[left]\n        have[old] -= 1\n        if have[old] == need.get(old):\n            met -= 1\n        left += 1', 'Checking equality after removal misses the exact-to-too-few transition and wrongly counts surplus-to-exact as failure.', 'met falsely stays 3'],
      ],
    },
    {
      id: 'finish', title: 'Return the saved window, or empty if none exists',
      question: 'For s = ABBCBA and an order AABC, start is 0 and stop is 6. What Python return retrieves that exact interval and also returns empty when start and stop stayed at zero?',
      before: 'start = 0; stop = 6', correct: 'finish',
      choices: [
        ['finish-off-one', 'return s[start:stop-1]', 'Python already excludes stop. Subtracting one drops the last A.', 'ABBCB (missing A)'],
        ['finish', 'return s[start:stop]', 'Yes. The stop boundary is exclusive, and an unset zero-to-zero interval gives an empty string.', 'ABBCBA'],
        ['finish-length', 'return stop - start', 'The task asks for the substring, not just its length.', '6 (integer, not substring)'],
      ],
    },
  ], true);

  const replaceBrief = {
    id: 'character-replacement', title: 'Longest Repeating Character Replacement',
    prompt: 'A city sign can replace at most k characters to make a continuous stretch all the same letter. In AABBB with one replacement, ABBB works. What makes a sliding window useful?',
    correct: 'frequency-budget',
    choices: [
      ['distinct', 'Count distinct letters; allow at most k distinct letters', 'The number of distinct letters does not tell you how many positions need replacing.'],
      ['frequency-budget', 'Count letter frequencies and shrink when length minus the largest frequency exceeds k', 'Right. The cheapest way to make a window uniform is to keep its most frequent letter and replace the others. For longest length, a historical maximum frequency can serve as a safe bound.'],
      ['reset', 'Reset the whole window whenever a different letter arrives', 'You can change some letters; resetting loses useful contiguous candidates.'],
    ],
  };

  const replaceOps = operations([
    {
      id: 'setup', title: 'Declare dictionary counts and window boundaries',
      question: 'Which Python setup starts with no characters counted, a zero left boundary and a zero longest length?',
      before: 's = "AABBB"; k = 1', correct: 'setup',
      choices: [
        ['set', 'counts = set()\nleft = best = most_seen = 0', 'A set cannot store the number of occurrences of each character.', 'type(counts) = set'],
        ['setup', 'counts = {}\nleft = best = most_seen = 0', 'Yes. A dictionary records frequencies. Zero is also the correct answer for empty input.', 'counts = {}; left = best = most_seen = 0'],
        ['one', 'counts = {}\nleft = best = most_seen = 1', 'The first index is zero and an empty string must return zero.', 'empty input would return 1'],
      ],
    },
    {
      id: 'count', title: 'Grow the right edge and count every arrival',
      question: 'At the second A, which Python loop keeps both the position and frequency?',
      before: 'counts = {"A": 1}; incoming ch = "A"', correct: 'count',
      choices: [
        ['reset', 'for right, ch in enumerate(s):\n    counts[ch] = 1', 'Overwriting resets the count rather than incrementing it.', 'counts["A"] = 1 (wrong)'],
        ['count', 'for right, ch in enumerate(s):\n    counts[ch] = counts.get(ch, 0) + 1', 'Yes. enumerate gives the position and get supplies zero for a new letter.', 'counts["A"] = 2'],
        ['value-only', 'for ch in s:\n    counts[ch] = counts.get(ch, 0) + 1', 'Frequency is correct, but the right boundary is unavailable.', 'right index missing'],
      ],
    },
    {
      id: 'bound', title: 'Keep the highest frequency seen so far',
      question: 'Our historical maximum is 2 and the incoming B now has count 3. Which expression updates the bound without lowering it when a smaller count appears?',
      before: 'most_seen = 2; counts["B"] = 3; ch = "B"', correct: 'keep-bound',
      choices: [
        ['frequency', '    most_seen = counts[ch]', 'The incoming letter may have a smaller count than another letter. This can lose a valid longest candidate.', 'a later count of 1 would lower the bound'],
        ['keep-bound', '    most_seen = max(most_seen, counts[ch])', 'Yes. This maximum never decreases. After a left drop it can exceed the current maximum; it is a historical bound for the longest length, not proof that every retained window is valid.', 'most_seen = 3'],
        ['sum', '    most_seen = sum(counts.values())', 'That gives the whole window length, not the largest single frequency.', 'most_seen would count every letter'],
      ],
    },
    {
      id: 'budget', title: 'Shrink only when the replacement budget is exceeded',
      question: 'At AABB the length is 4 and the largest count is 2. With k=2 the window is allowed; with k=1 it must shrink. Which Python condition handles both?',
      before: 'left = 0; right = 3; most_seen = 2; k = 2', correct: 'budget',
      choices: [
        ['budget-strict', '    while right - left + 1 - most_seen >= k:', 'Equality is allowed; shrinking at exactly two replacements can miss ABAB with k=2.', '2 >= 2 is True (wrong: budget is enough)'],
        ['budget', '    while right - left + 1 - most_seen > k:', 'Yes. The estimated replacements are window length minus the historical maximum; only shrink when that bound exceeds k.', '2 > 2 is False; with k=1 it is True'],
        ['budget-distinct', '    while len(counts) > k:', 'The dictionary length counts keys, including letters with zero count, not replacements.', 'distinct keys do not measure edits'],
      ],
    },
    {
      id: 'drop', title: 'Remove the actual leftmost character',
      question: 'For AABB with k=1, the old left edge is an A. Which Python update shrinks one position and keeps counts synchronized?',
      before: 's = "AABBB"; left = 0; counts = {"A": 2, "B": 2}', correct: 'drop',
      choices: [
        ['drop-right', '        counts[ch] -= 1\n        left += 1', 'The incoming letter is at the right edge; dropping its count does not match moving the left edge.', 'removes B incorrectly'],
        ['drop', '        counts[s[left]] -= 1\n        left += 1', 'Yes. Count the departing A down before advancing its index; the historical bound remains unchanged.', 'counts["A"] = 1; left = 1'],
        ['skip', '        left += 1', 'Moving left without decrementing the departing count makes the dictionary disagree with the window.', 'counts["A"] incorrectly stays 2'],
      ],
    },
    {
      id: 'best', title: 'Keep the best length and return after scanning',
      question: 'The current candidate spans indices 1 through 4 inclusive and the best so far is 3. Which code updates the record without returning early?',
      before: 'left = 1; right = 4; best = 3', correct: 'best',
      choices: [
        ['off-by-one', '    best = max(best, right - left)\nreturn best', 'The interval is inclusive: 1 through 4 contains four characters.', 'best = 3 (wrong)'],
        ['best', '    best = max(best, right - left + 1)\nreturn best', 'Yes. Record the length and continue scanning. The historical frequency bound preserves the optimal longest length without proving every candidate is currently valid.', 'best = 4'],
        ['return-early', '    return right - left + 1', 'Returning inside the loop stops before longer later windows are considered.', 'returns after the first iteration'],
      ],
    },
  ], true);

  const subarrayBrief = {
    id: 'min-subarray-len', title: 'Minimum Size Subarray Sum',
    prompt: 'The city needs a continuous stretch of positive shipments with total at least a target. For target 8 and shipments [1, 1, 1, 8], the shortest stretch has length 1. Which plan finds it in one scan?',
    correct: 'positive-window',
    choices: [
      ['sort', 'Sort the shipments and take the biggest values first', 'Sorting loses original contiguous order. The result must be a continuous stretch.'],
      ['positive-window', 'Keep a running sum and shrink the left edge repeatedly whenever the sum reaches the target', 'Right. Values are positive, so expanding increases the sum and shrinking decreases it. Each value enters and leaves at most once. This reasoning does not apply to arbitrary negative values.'],
      ['one-window', 'Return the first window whose sum reaches the target', 'The first valid window may be longer than a later one, or may contain removable values.'],
    ],
  };

  const subarrayOps = operations([
    {
      id: 'setup', title: 'Initialize the sum, left boundary and missing-answer marker',
      question: 'Which Python variables start with an empty window and mark the best length as larger than every possible nonempty answer?',
      before: 'target = 8; nums = [1, 1, 1, 8]', correct: 'setup',
      choices: [
        ['zero-best', 'left = total = best = 0', 'A minimum starting at zero can never increase to a positive valid length.', 'best = 0; min(0, 4) stays 0'],
        ['setup', 'left = total = 0\nbest = len(nums) + 1', 'Yes. The best length is 5, larger than the entire four-item array. It stays at the marker if no window qualifies.', 'left = 0; total = 0; best = 5'],
        ['full-best', 'left = total = 0\nbest = len(nums)', 'A whole-array length could be a real answer, so this cannot distinguish no qualifying window.', 'best = 4, ambiguous'],
      ],
    },
    {
      id: 'expand', title: 'Grow the window using its actual values and indices',
      question: 'At the final shipment, the sum of earlier shipments is 3 and the new value is 8. Which loop provides both index and value and increases the running sum?',
      before: 'total = 3; incoming value = 8; right = 3', correct: 'expand',
      choices: [
        ['reset', 'for right, value in enumerate(nums):\n    total = value', 'Resetting loses every other shipment still inside the window.', 'total = 8 (missing earlier 3)'],
        ['expand', 'for right, value in enumerate(nums):\n    total += value', 'Yes. The running total now matches the whole interval from left through right.', 'total = 11'],
        ['index-only', 'for value in range(len(nums)):\n    total += value', 'This adds array indices instead of shipment values, and does not retain the right boundary.', 'adds 3 instead of 8'],
      ],
    },
    {
      id: 'shrink', title: 'Keep shrinking while the sum meets or exceeds the target',
      question: 'With [1, 1, 1, 8], total 11 and target 8, which guard can remove all three leading 1s and still evaluate the single exact-match 8?',
      before: 'total = 11; target = 8; left = 0; right = 3', correct: 'while-valid',
      choices: [
        ['if-valid', '    if total >= target:', 'An if only shrinks once at the last index, missing shorter valid windows.', 'left advances once; length 1 missed'],
        ['while-valid', '    while total >= target:', 'Yes. Continue recording and shrinking until the window stops qualifying; equality also counts.', 'valid lengths 4, 3, 2, 1'],
        ['strict', '    while total > target:', 'Exactly 8 is a qualifying sum, and this condition would miss the best length of one.', 'stops at total = 8 before recording length 1'],
      ],
    },
    {
      id: 'measure', title: 'Measure and save each valid window before removing a value',
      question: 'The currently valid window is just index 3, so left and right are both 3. Which Python update records the length of one?',
      before: 'left = 3; right = 3; best = 2; total = 8', correct: 'measure',
      choices: [
        ['off-by-one', '        best = min(best, right - left)', 'Both endpoints are included. This would record zero for a one-element interval.', 'best = 0 (wrong)'],
        ['measure', '        best = min(best, right - left + 1)', 'Yes. Save the current valid length while both endpoints still belong to the window.', 'best = 1'],
        ['max', '        best = max(best, right - left + 1)', 'The task asks for the shortest length, not the longest.', 'best stays 2 (wrong)'],
      ],
    },
    {
      id: 'drop', title: 'Remove the actual leftmost shipment and move its index',
      question: 'The leftmost value in the window is 1. Which Python code keeps the running sum and left edge consistent as the window shrinks?',
      before: 'total = 11; left = 0; nums[left] = 1', correct: 'drop-left',
      choices: [
        ['drop-right', '        total -= value\n        left += 1', 'The incoming value is on the right. Removing it while moving left makes the sum inconsistent.', 'total = 3, not 10'],
        ['drop-left', '        total -= nums[left]\n        left += 1', 'Yes. Subtract the value that actually leaves before advancing the left edge.', 'total = 10; left = 1'],
        ['skip', '        left += 1', 'Without subtracting the departing number, the sum never decreases and the while loop can run past the array.', 'total falsely stays 11'],
      ],
    },
    {
      id: 'finish', title: 'Return zero only when no qualifying window was found',
      question: 'If target 11 and the array [1, 1] cannot reach it, best remains the marker 3. Which return translates that marker to zero?',
      before: 'nums = [1, 1]; best = 3', correct: 'finish',
      choices: [
        ['marker', 'return best', 'The internal marker is not a valid result; it is larger than the array.', '3 (wrong)'],
        ['finish', 'return 0 if best > len(nums) else best', 'Yes. Return zero for the marker, but keep any actual valid minimum including the whole array.', '0'],
        ['full-failure', 'return 0 if best >= len(nums) else best', 'A window covering the whole array can be a valid answer, so equality must not mean failure.', 'would reject an exact whole-array solution'],
      ],
    },
  ], true);

  const productBrief = {
    id: 'product-except-self', title: 'Product of Array Except Self',
    prompt: 'Each city warehouse needs the product of every other warehouse’s stock count. For [2, 0, 4], the result is [0, 8, 0]. Which plan works in linear time without division, even with zeros?',
    correct: 'prefix-suffix',
    choices: [
      ['divide', 'Multiply everything, then divide by the current count', 'Division is forbidden. A zero count also makes that quotient undefined, and zero total alone cannot recover the nonzero product at the zero index.'],
      ['prefix-suffix', 'Store the product to the left, then multiply by the product to the right', 'Right. Neither product includes the current index. Two passes take O(n) time, and two running products need O(1) extra space apart from the required O(n) output list.'],
      ['repeat', 'For each warehouse, multiply all the other counts from scratch', 'That is correct but repeats almost the same scan n times, making it O(n²) time.'],
    ],
  };

  const productOps = operations([
    {
      id: 'ones', title: 'Start with the multiplication identity',
      question: 'An empty product is 1. Which Python setup allocates one answer slot per number, and initializes both running products?',
      before: 'nums = [2, 3, 4]', correct: 'ones',
      choices: [
        ['zeros', 'out = [0] * len(nums)\nprefix = suffix = 0', 'Multiplying from zero wipes out every product, even when there are no zero inputs.', 'out = [0, 0, 0]; prefix = suffix = 0'],
        ['ones', 'out = [1] * len(nums)\nprefix = suffix = 1', 'Yes. Each running product starts at one, so the boundary with no numbers on one side is handled naturally.', 'out = [1, 1, 1]; prefix = suffix = 1'],
        ['empty', 'out = []\nprefix = suffix = 1', 'An empty list has no writable answer slots. Assigning out[0] would raise IndexError.', 'out = []; out[0] does not exist'],
      ],
    },
    {
      id: 'prefix', title: 'Save the left product before including this number',
      question: 'At index 1, prefix is 2 and nums[1] is 3. Which forward loop stores only numbers strictly to the left at each index?',
      before: 'nums = [2, 3, 4]\ni = 1; prefix = 2\nout = [1, 1, 1]', correct: 'store-prefix',
      choices: [
        ['include-self', 'for i in range(len(nums)):\n    prefix *= nums[i]\n    out[i] = prefix', 'Updating first includes nums[i] in its own answer. Save the prefix before multiplying the current value.', 'out[1] = 6 (includes 3); prefix = 6'],
        ['store-prefix', 'for i in range(len(nums)):\n    out[i] = prefix\n    prefix *= nums[i]', 'Yes. Store 2 at index 1, then include 3 in prefix for the following index.', 'out[1] = 2; prefix = 6'],
        ['add', 'for i in range(len(nums)):\n    out[i] = prefix\n    prefix += nums[i]', 'Addition tracks a sum rather than a product; the next index would have an incorrect left product.', 'out[1] = 2; prefix = 5 (wrong)'],
      ],
    },
    {
      id: 'reverse', title: 'Visit every index from right to left',
      question: 'The forward pass has stored [1, 2, 6]. Which Python range visits indices 2, 1, and 0 in exactly that order?',
      before: 'nums = [2, 3, 4]\nout = [1, 2, 6]; suffix = 1', correct: 'reverse-range',
      choices: [
        ['stop-zero', 'for i in range(len(nums) - 1, 0, -1):', 'The stop is exclusive. This omits index 0 and would never multiply its right product.', 'indices: 2, 1 (0 missed)'],
        ['reverse-range', 'for i in range(len(nums) - 1, -1, -1):', 'Yes. Start at the final valid index, step backward, and stop just before -1.', 'indices: 2, 1, 0'],
        ['start-length', 'for i in range(len(nums), -1, -1):', 'The first index would be 3, outside a list of length 3.', 'indices: 3, 2, 1, 0 (3 is invalid)'],
      ],
    },
    {
      id: 'suffix', title: 'Combine the stored left product with the current right product',
      question: 'During the reverse pass at index 1, the stored left product is 2 and suffix is 4. Which update excludes the current value 3?',
      before: 'nums = [2, 3, 4]\ni = 1; suffix = 4\nout = [1, 2, 6]', correct: 'combine-first',
      choices: [
        ['update-first', '    suffix *= nums[i]\n    out[i] *= suffix', 'Updating suffix first includes nums[i] in the answer, so the result is multiplied by its own value.', 'out[1] = 24 (includes 3); suffix = 12'],
        ['overwrite', '    out[i] = suffix\n    suffix *= nums[i]', 'Overwriting discards the left product. We need both sides.', 'out[1] = 4 (missing 2); suffix = 12'],
        ['combine-first', '    out[i] *= suffix\n    suffix *= nums[i]', 'Yes. Multiply the left and right products first, then include the current number for the next index to the left.', 'out[1] = 8; suffix = 12'],
      ],
    },
    {
      id: 'zero', title: 'Predict a zero-index answer without division',
      question: 'After the forward pass on [2, 0, 4], the answer slots contain [1, 2, 0]. On the reverse pass at index 1, suffix is 4. What are the new out[1] and suffix?',
      before: 'nums = [2, 0, 4]\ni = 1; suffix = 4\nout = [1, 2, 0]', correct: 'zero-index',
      choices: [
        ['zero-answer', 'out[1] = 0; suffix = 0', 'The zero belongs to the current index, which must be excluded. Multiplying the other two counts gives 8.', 'out[1] = 0 (wrong)'],
        ['zero-index', 'out[1] = 8; suffix = 0', 'Yes. Save 2 × 4 before incorporating the zero into the right product. The other two output slots will be zero.', 'out = [0, 8, 0] after the pass'],
        ['keep-suffix', 'out[1] = 8; suffix = 4', 'The answer at index 1 is right, but failing to include its zero leaves the next index with a false nonzero right product.', 'suffix = 4 (wrong)'],
      ],
    },
    {
      id: 'cost', title: 'Handle two zeros and account for space honestly',
      question: 'For [0, 3, 0], every index still has at least one zero among the other numbers. Which result and cost describe the two-pass method?',
      before: 'nums = [0, 3, 0]\noutput has three slots; prefix and suffix each hold one number', correct: 'two-zeros',
      choices: [
        ['zero-positions', '[3, 0, 3]; O(n) time', 'Excluding one zero still leaves the other zero in the product. Both zero positions must also return zero.', 'output [3, 0, 3] (wrong)'],
        ['two-zeros', '[0, 0, 0]; O(n) time, O(1) extra space excluding output', 'Yes. Both scans are linear; only the two running products (and loop index) are extra storage. Including the required n-element output list, space is O(n).', 'out = [0, 0, 0]; two passes; output O(n)'],
        ['constant-total', '[0, 0, 0]; O(1) total space including output', 'The result is correct but an n-element output list occupies O(n) space. Constant space applies only when we exclude that required list.', 'output O(n), not O(1)'],
      ],
    },
  ], true);

  const mergeBrief = {
    id: 'merge-intervals', title: 'Merge Intervals',
    prompt: 'The city has overlapping road-work closures, including closures that share an endpoint. For [[8, 10], [1, 4], [4, 5]], the merged result is [[1, 5], [8, 10]]. Which plan avoids checking every pair?',
    correct: 'sort-frontier',
    choices: [
      ['input-order', 'Scan the input order and compare only adjacent closures', 'Overlapping closures can be far apart in unsorted input. This would not reliably combine them.'],
      ['sort-frontier', 'Sort by start, then compare each interval with the last merged interval', 'Right. Sorting makes earlier completed intervals safely separate. For a closed interval, touching endpoints count as overlap. Extend the last right endpoint only when necessary.'],
      ['all-pairs', 'Compare every pair of closures repeatedly', 'This can discover overlap, but repeatedly checking pairs costs more than an O(n log n) sort and a single linear scan.'],
    ],
  };

  const mergeOps = operations([
    {
      id: 'setup', title: 'Initialize a fresh output list',
      question: 'Which Python setup starts with an empty merged result, without aliasing the input or inventing an interval?',
      before: 'intervals = [[8, 10], [1, 4], [4, 5]]', correct: 'empty-list',
      choices: [
        ['alias', 'merged = intervals', 'This aliases the input and starts with all the unmerged intervals, including overlaps.', 'merged is intervals (wrong)'],
        ['empty-list', 'merged = []', 'Yes. The answer begins empty, so the first interval can be treated like a fresh separate interval.', 'merged = []'],
        ['dummy', 'merged = [[0, 0]]', 'A dummy interval is not part of the input and can incorrectly join nearby intervals.', 'merged = [[0, 0]] (invented interval)'],
      ],
    },
    {
      id: 'sort', title: 'Sort pairs by start and unpack both endpoints',
      question: 'Which Python loop visits the earliest closure first and unpacks each two-element interval into start and end, without rearranging the input itself?',
      before: 'intervals = [[8, 10], [1, 4], [4, 5]]', correct: 'sorted-pairs',
      choices: [
        ['unsorted', 'for start, end in intervals:', 'The original order is unsorted. Later intervals may start before the last merged interval, breaking the scan invariant.', 'first pair = (8, 10) (wrong)'],
        ['sorted-pairs', 'for start, end in sorted(intervals):', 'Yes. Python compares lists by their first item, then their second. sorted returns a new outer list and unpacking gives you both endpoints.', 'first pair = (1, 4); then (4, 5), (8, 10)'],
        ['sort-return', 'for start, end in intervals.sort():', 'list.sort changes the original list in place and returns None, so this loop cannot iterate over its result.', 'TypeError: None is not iterable'],
      ],
    },
    {
      id: 'gap', title: 'Check empty output first and separate only a strict gap',
      question: 'Closed intervals [1, 4] and [4, 5] overlap at 4. Which guard safely handles an empty output and starts a separate interval only if there is a gap?',
      before: 'merged = [[1, 4]]\nstart = 4; end = 5', correct: 'strict-gap',
      choices: [
        ['touch-separate', '    if not merged or start >= merged[-1][1]:', 'Equality is still overlap for closed intervals. Using >= incorrectly separates two touching intervals.', '4 >= 4 is True (wrongly separate)'],
        ['strict-gap', '    if not merged or start > merged[-1][1]:', 'Yes. Python short-circuits or if merged is empty, avoiding an invalid [-1] access. A strict > keeps shared endpoints together.', '4 > 4 is False → extend [1, 4]'],
        ['unsafe-order', '    if start > merged[-1][1] or not merged:', 'This checks the last item before checking whether it exists, so an empty output raises IndexError.', 'empty merged → IndexError'],
      ],
    },
    {
      id: 'append', title: 'Append a new non-overlapping pair and continue',
      question: 'The last merged closure ends at 5 and the next starts at 8. Which code adds the new independent pair without modifying the previous one?',
      before: 'merged = [[1, 5]]\nstart = 8; end = 10\nstrict gap = True', correct: 'fresh-pair',
      choices: [
        ['extend-list', '        merged.extend([start, end])\n        continue', 'extend adds the two numbers as separate list entries, not a new interval pair.', 'merged = [[1, 5], 8, 10] (wrong shape)'],
        ['fresh-pair', '        merged.append([start, end])\n        continue', 'Yes. Construct a fresh two-element list, keeping the existing interval unchanged. Continue prevents the overlap branch from running.', 'merged = [[1, 5], [8, 10]]'],
        ['replace', '        merged[-1] = [start, end]\n        continue', 'Replacing the last interval loses the earlier separate closure.', 'merged = [[8, 10]] (lost [1, 5])'],
      ],
    },
    {
      id: 'nested', title: 'Never shrink a covered right endpoint',
      question: 'The current merged interval [1, 10] fully contains [2, 3]. Which update covers both intervals without moving the right edge backward?',
      before: 'merged = [[1, 10]]\nstart = 2; end = 3\nstrict gap = False', correct: 'extend-max',
      choices: [
        ['overwrite-end', '    merged[-1][1] = end', 'The nested interval ends earlier. Overwriting shrinks the covered range from 10 to 3.', 'merged = [[1, 3]] (lost coverage)'],
        ['extend-max', '    merged[-1][1] = max(merged[-1][1], end)', 'Yes. Keep the larger right endpoint, so a nested interval changes nothing and a longer overlap extends coverage.', 'merged = [[1, 10]]'],
        ['min-end', '    merged[-1][1] = min(merged[-1][1], end)', 'Minimum gives the smaller endpoint, losing the remainder of the longer closure.', 'merged = [[1, 3]] (wrong)'],
      ],
    },
    {
      id: 'finish', title: 'Return the result and count the actual cost',
      question: 'If no closures overlap, there can be n output pairs. What should you return, and how much time and space does this sorted-copy method use?',
      before: 'intervals = [[2, 2], [0, 0]]\nmerged = [[0, 0], [2, 2]]', correct: 'finish-cost',
      choices: [
        ['last-only', 'return merged[-1]; O(n log n) time', 'The task asks for the complete list of merged intervals. Returning only the last pair loses all earlier intervals and fails on empty input.', '[2, 2] (wrong shape)'],
        ['finish-cost', 'return merged; O(n log n) time, O(n) auxiliary space', 'Yes. Sorting takes O(n log n) time and the scan is O(n). sorted creates an O(n) copy even excluding output; the output can also occupy O(n) space. Zero-length intervals are valid.', '[[0, 0], [2, 2]]; output O(n); sorted copy O(n)'],
        ['scan-cost', 'return merged; O(n) time, O(1) auxiliary space', 'The result is right, but this ignores the sort and the newly allocated sorted list. Only the scan uses constant working storage apart from lists.', 'sort O(n log n); sorted copy O(n)'],
      ],
    },
  ], true);

  const robberBrief = {
    id: 'house-robber', title: 'House Robber',
    prompt: 'Along a city street, you can collect the amounts in nonadjacent houses only. For [2, 1, 1, 2], the optimal choice is the two end houses for 4. Which plan finds the best total without testing every subset?',
    correct: 'rolling-dp',
    choices: [
      ['parity', 'Compare the total of all even-indexed houses to all odd-indexed houses', 'The two optimal end houses have different index parity. Both fixed parity plans give 3 and miss 4.'],
      ['rolling-dp', 'For each house, keep the best result if you skip it or take it with the best total two houses back', 'Right. Taking this house excludes the previous house. Skipping keeps the previous best. These two exhaustive choices reduce the problem to two rolling totals.'],
      ['greedy', 'Always take the largest remaining house first and discard its neighbors', 'A large single house can exclude two smaller houses whose combined value is larger. For [4, 5, 4], taking 5 loses the optimal 8.'],
    ],
  };

  const robberOps = operations([
    {
      id: 'init', title: 'Initialize both rolling best totals to zero',
      question: 'Before the first house, no money has been collected. Which Python initialization also works when nums is empty?',
      before: 'nums = [2, 1, 1, 2]', correct: 'init-zero',
      choices: [
        ['first', 'two_back = prev = nums[0]', 'This gives both states credit for a house not yet processed, and nums[0] raises IndexError for an empty list.', 'two_back = prev = 2 (already counted)'],
        ['init-zero', 'two_back = prev = 0', 'Yes. There are no houses in either earlier prefix. Empty input can return zero without accessing an index.', 'two_back = 0; prev = 0'],
        ['negative', 'two_back = prev = -1', 'A valid empty collection is worth zero, not negative one. This would undercount the first house.', 'two_back = prev = -1 (wrong)'],
      ],
    },
    {
      id: 'skip', title: 'Skipping keeps the best total through the previous house',
      question: 'At the last house worth 2, prev is 3 (best through index 2) and two_back is 2 (best through index 1). Which Python loop takes the current amount and computes the skip option?',
      before: 'nums = [2, 1, 1, 2]\namount = 2; two_back = 2; prev = 3', correct: 'skip-prev',
      choices: [
        ['skip-two', 'for amount in nums:\n    skip = two_back', 'If you skip the current house, you may still collect the previous one. Using two_back needlessly discards that possibility.', 'skip = 2 (too small)'],
        ['skip-prev', 'for amount in nums:\n    skip = prev', 'Yes. Skipping the current house keeps the best legal total through the previous house.', 'skip = 3'],
        ['add-prev', 'for amount in nums:\n    skip = prev + amount', 'That is not skipping: it adds the current house and may count the adjacent previous house too.', 'skip = 5 (invalid)'],
      ],
    },
    {
      id: 'take', title: 'Taking the house must exclude its immediate neighbor',
      question: 'Two houses back, the best total is 2; the previous-prefix total is 3. To take the last house worth 2, which Python expression guarantees no adjacent houses?',
      before: 'amount = 2; two_back = 2; prev = 3', correct: 'take-two-back',
      choices: [
        ['take-prev', '    take = prev + amount', 'The previous-prefix best might include the house immediately before this one. Adding both can violate the rule.', 'take = 5 (may include adjacent houses)'],
        ['take-two-back', '    take = two_back + amount', 'Yes. The immediate predecessor is excluded, so the previous legal prefix and this house can coexist.', 'take = 4'],
        ['take-alone', '    take = amount', 'Taking the current house does not forbid earlier nonadjacent houses, so this misses their profit.', 'take = 2 (too small)'],
      ],
    },
    {
      id: 'choose', title: 'Keep the better legal option',
      question: 'At the final house, the skip total is 3 and the take total is 4. Which Python update selects the maximum feasible total?',
      before: 'skip = 3; take = 4', correct: 'max-choice',
      choices: [
        ['both', '    best_here = skip + take', 'These are competing plans, not independent bonuses; adding them counts houses twice and may violate adjacency.', 'best_here = 7 (invalid)'],
        ['min-choice', '    best_here = min(skip, take)', 'The problem asks for maximum value, so this discards the optimal plan.', 'best_here = 3 (too small)'],
        ['max-choice', '    best_here = max(skip, take)', 'Yes. The two possible legal decisions are exhaustive. Keep the higher result; the end houses give 4.', 'best_here = 4'],
      ],
    },
    {
      id: 'update', title: 'Advance both states without overwriting the old prev',
      question: 'At index 2 of [2, 1, 1, 2], the prior best is 2 and best_here is 3. Which Python update shifts the old prev into two_back, preserving the nonadjacent invariant for the final house?',
      before: 'i = 2; amount = 1\ntwo_back = 2; prev = 2\nbest_here = 3', correct: 'tuple-update',
      choices: [
        ['overwrite-old', '    prev = best_here\n    two_back = prev', 'This overwrites prev before copying the previous value. The next take can incorrectly combine adjacent houses: 3 + 2 = 5.', 'two_back = 3; prev = 3 (wrong)'],
        ['tuple-update', '    two_back, prev = prev, best_here', 'Yes. Python evaluates the right-hand side first, so two_back receives the old prev (2) and prev receives 3. The next legal take is 2 + 2 = 4.', 'two_back = 2; prev = 3'],
        ['wrong-shift', '    two_back, prev = best_here, prev', 'This puts the new best in the wrong state and leaves prev stale; the next decision no longer represents the correct prefixes.', 'two_back = 3; prev = 2 (wrong)'],
      ],
    },
    {
      id: 'finish', title: 'Return the complete-prefix best and count the actual cost',
      question: 'When all houses are processed, prev is the full-prefix best. What should you return, and how does the cost scale for empty, one-house and zero-amount inputs?',
      before: 'nums = [] → prev = 0\nnums = [5] → prev = 5\nnums = [0] → prev = 0\nnums = [2, 1, 1, 2] → prev = 4', correct: 'return-prev',
      choices: [
        ['return-two', 'return two_back; O(n) time', 'two_back excludes the final house position. It can be stale even for a single house, returning zero instead of five.', '[5] → 0 (wrong)'],
        ['return-prev', 'return prev; O(n) time, O(1) auxiliary space', 'Yes. There is one pass, and the algorithm keeps only a constant number of running totals and temporaries. Empty and zero-only inputs return 0; a single house returns its amount.', '[] → 0; [5] → 5; [0] → 0; [2, 1, 1, 2] → 4'],
        ['dp-array', 'return prev; O(n) auxiliary space', 'The result is correct but there is no array of all DP states here. Rolling variables use constant auxiliary space.', 'rolling states O(1), not O(n)'],
      ],
    },
  ], true);

  const wordBrief = {
    id: 'word-search', title: 'Word Search',
    prompt: 'A city courier must spell a word by walking horizontally or vertically between letter tiles, never using a tile twice on the same route. On [A, B, B], BBA works from the rightmost B, even if the first B leads to a dead end. Which search plan can recover?',
    correct: 'current-path-dfs',
    choices: [
      ['global-visited', 'Use DFS and mark each visited tile forever across all possible starts', 'A tile that led to a dead end on one route may still be essential on another. Permanent marks incorrectly reject valid routes.'],
      ['current-path-dfs', 'Use DFS for the next letter, mark only the current path, and undo marks when returning', 'Right. The path remembers which coordinates this route already used. Try orthogonal neighbors for the next letter; undo temporary marks on every return so alternative paths can reuse those tiles.'],
      ['diagonal', 'Search all eight surrounding tiles and allow a matching tile to be revisited', 'Only horizontal and vertical neighbors are allowed. A matching letter does not make an already-used coordinate reusable on the same route.'],
    ],
  };

  const wordOps = operations([
    {
      id: 'setup', title: 'Use a temporary coordinate set and four orthogonal steps',
      question: 'Which Python setup remembers coordinates on the current route and permits exactly the four horizontal or vertical directions?',
      before: 'board = [["A", "B"], ["C", "D"]]\nstarting at (0, 0)', correct: 'orthogonal',
      choices: [
        ['letters', 'path = set()\nsteps = ((1, 0), (-1, 0))', 'A set is useful, but this only searches vertically. It cannot reach a matching letter immediately to the right.', 'right neighbor (0, 1) is missing'],
        ['orthogonal', 'path = set()\nsteps = ((1, 0), (-1, 0), (0, 1), (0, -1))', 'Yes. Coordinate tuples identify exact tiles even when their letters match. The four offsets cover down, up, right and left, without diagonals.', 'valid from (0, 0): (1, 0), (0, 1)'],
        ['diagonals', 'path = set()\nsteps = ((1, 1), (-1, -1), (1, -1), (-1, 1))', 'These are diagonal steps, which the rules specifically forbid.', 'would walk (0, 0) to (1, 1) (invalid)'],
      ],
    },
    {
      id: 'done', title: 'Stop successfully as soon as every letter is matched',
      question: 'After matching the only letter A at (0, 0), one recursive call is dfs(1, 0, 1). Which first guard accepts completion before looking at that next coordinate?',
      before: 'board = [["A"]]; word = "A"\nr = 1; c = 0; i = 1', correct: 'finished-first',
      choices: [
        ['early', 'def dfs(r, c, i):\n    if i == len(word) - 1:\n        return True', 'At i == len(word) - 1 there is still one letter to verify. This may accept even the wrong final tile.', 'last letter not checked (wrong)'],
        ['finished-first', 'def dfs(r, c, i):\n    if i == len(word):\n        return True', 'Yes. i counts the next letter, and i == len(word) means nothing remains to match. The next coordinate can be outside the board because it is never read.', 'i = 1; len(word) = 1 → True'],
        ['index-first', 'def dfs(r, c, i):\n    if board[r][c] == word[i]:\n        return True', 'This reads a potentially out-of-bounds coordinate or word index, and matching one letter is not proof the whole word is found.', 'IndexError at r = 1 or i = 1'],
      ],
    },
    {
      id: 'bounds', title: 'Reject out-of-bounds coordinates safely, including ragged rows',
      question: 'The second row has just one column. Which short-circuit guard rejects (1, 1), negative coordinates and missing rows before reading the board?',
      before: 'board = [["A", "B"], ["C"]]\nr = 1; c = 1', correct: 'ragged-bounds',
      choices: [
        ['rectangular', '    if not (0 <= r < len(board) and 0 <= c < len(board[0])):\n        return False', 'The first row length is not the length of every row. On a ragged board, (1, 1) is invalid even though row 0 has two cells.', 'passes bounds (wrong); board[1][1] raises IndexError'],
        ['ragged-bounds', '    if not (0 <= r < len(board) and 0 <= c < len(board[r])):\n        return False', 'Yes. Check the row before indexing board[r], then check the actual chosen row length. and short-circuits when the row is invalid.', 'len(board[1]) = 1; c = 1 → False'],
        ['negative-index', '    if r >= len(board) or c >= len(board[r]):\n        return False', 'This forgets lower bounds; Python negative indices silently wrap to the last row or column.', 'r = -1 can read the last row (wrong)'],
      ],
    },
    {
      id: 'reject', title: 'Reject used coordinates or a mismatched next letter',
      question: 'On the classic board, the route has matched A→B→C at indices (0,0), (0,1), (0,2). For word ABCB, the next B at (0,1) has the right letter but is already on the route. Which guard rejects it?',
      before: 'board row 0 = ["A", "B", "C", "E"]\nword = "ABCB"; i = 3\nr = 0; c = 1; path = {(0,0), (0,1), (0,2)}', correct: 'reject-path-letter',
      choices: [
        ['letter-only', '    if board[r][c] != word[i]:\n        return False', 'The letter matches, but its coordinate has already been used. This can incorrectly revisit B.', 'letter matches → would reuse (0, 1)'],
        ['reject-path-letter', '    if (r, c) in path or board[r][c] != word[i]:\n        return False', 'Yes. Either a reused coordinate or wrong letter is enough to reject this branch. Matching duplicate letters on different unused tiles is allowed.', 'coordinate already in path → False'],
        ['both-reject', '    if (r, c) in path and board[r][c] != word[i]:\n        return False', 'and only rejects when both errors happen together. The already-used B matches the desired letter, so this incorrectly continues.', 'True and False → False (would reuse)'],
      ],
    },
    {
      id: 'search', title: 'Mark the current coordinate and search for the next letter',
      question: 'At A in the upper-left corner, which Python code marks this coordinate and tries any of the four neighbors for the next letter B?',
      before: 'board = [["A", "B"], ["C", "D"]]\nword = "AB"; r = 0; c = 0; i = 0; path = set()', correct: 'mark-and-recurse',
      choices: [
        ['no-mark', '    found = any(dfs(r + dr, c + dc, i + 1)\n                for dr, dc in steps)', 'Without marking the current coordinate, a later step can walk back to it on this same route.', 'path remains empty (reuse possible)'],
        ['mark-and-recurse', '    path.add((r, c))\n    found = any(dfs(r + dr, c + dc, i + 1)\n                for dr, dc in steps)', 'Yes. Mark A, then seek B at i + 1. Down is C and up is invalid, but right finds B. any stops at the first success.', 'path = {(0, 0)}; right matches B → found = True'],
        ['all-neighbors', '    path.add((r, c))\n    found = all(dfs(r + dr, c + dc, i + 1)\n                for dr, dc in steps)', 'Only one neighboring path needs to work. all requires every neighbor to succeed, including the invalid ones.', 'down is C → found = False (wrong)'],
      ],
    },
    {
      id: 'undo', title: 'Undo the mark before returning, even when a branch succeeds',
      question: 'For word BBA on [A, B, B], starting at the middle B leads to a dead end at the right B. The next starting tile must be free to try right→middle→left. Which code preserves that ability?',
      before: 'board = [["A", "B", "B"]]; word = "BBA"\ncurrent (0, 2) is a dead end\npath = {(0, 1), (0, 2)}; found = False', correct: 'always-undo',
      choices: [
        ['global-visited', '    return found', 'This leaves the right B marked after failure, then the middle B too. The next starting attempt cannot use either tile. It falsely rejects BBA; both must become available again.', 'path stays {(0, 1), (0, 2)}; next start blocked'],
        ['always-undo', '    path.remove((r, c))\n    return found', 'Yes. Remove this call’s mark regardless of found. When the failed start unwinds, both B coordinates are free and the next start finds BBA. Successful returns also restore the temporary state.', 'path = {(0, 1)}; after parent returns: set(); BBA → True'],
        ['only-failed', '    if not found:\n        path.remove((r, c))\n    return found', 'Failure cleanup permits retries, but successful paths still leak their temporary marks across returns. Restoring every mark keeps the DFS contract consistent even if call results are later reused.', 'found = True → mark leaks (wrong invariant)'],
      ],
    },
    {
      id: 'start', title: 'Try every actual starting coordinate and handle empty words',
      question: 'A valid route may start anywhere, and an empty word is already satisfied. Which return searches each existing cell on a ragged board and stops on success?',
      before: 'board = [["A", "B", "C", "E"],\n         ["S", "F", "C", "S"],\n         ["A", "D", "E", "E"]]', correct: 'every-start',
      choices: [
        ['first-cell', 'return dfs(0, 0, 0)', 'Some routes start elsewhere, such as SEE at (1, 3). Checking only the upper-left tile misses them.', 'SEE → False (wrong)'],
        ['every-start', 'return not word or any(\n    dfs(r, c, 0) for r, row in enumerate(board)\n    for c in range(len(row))\n)', 'Yes. ABCCED and SEE are reachable, ABCB is not without reusing B, and an empty word returns True even on an empty board. With L letters and R×C cells, O(R·C·4^L) is a loose exponential upper bound; path and call stack use O(L) extra space for the current route, capped by available cells.', 'ABCCED → True; SEE → True; ABCB → False; empty word → True'],
        ['all-starts', 'return not word or all(\n    dfs(r, c, 0) for r, row in enumerate(board)\n    for c in range(len(row))\n)', 'One valid start is sufficient, not all of them. all also returns True for an empty board even with a nonempty word.', 'ABCCED → False (not every tile starts it)'],
      ],
    },
  ], true);

  const rotatedBrief = {
    id: 'search-rotated', title: 'Search in Rotated Sorted Array',
    prompt: 'A city supply list of distinct sorted IDs was rotated once. In [6, 7, 0, 1, 2, 3, 4, 5], ID 7 is at index 1. Which plan finds its original array index without scanning every item?',
    correct: 'sorted-half',
    choices: [
      ['regular', 'Use ordinary binary search: if target is bigger than the middle value, always go right', 'Rotation can put larger values to the left of a small middle. Here 7 > 1 but 7 is on the left.'],
      ['sorted-half', 'Check the middle, find the half that is sorted, and use its endpoints to choose the next half', 'Right. With distinct numbers, at least one half is normally sorted. Test whether the target can be in that half’s value range, then discard the other half.'],
      ['sort-again', 'Sort the list and use ordinary binary search on the sorted version', 'Sorting changes the target’s index and costs O(n log n). The task asks for the index in the rotated input itself.'],
    ],
  };

  const rotatedOps = operations([
    {
      id: 'setup', title: 'Use inclusive bounds for the remaining candidates',
      question: 'Which Python initialization makes both lo and hi valid candidate indices for a nonempty list, and produces an empty interval for []?',
      before: 'nums = [6, 7, 0, 1, 2, 3, 4, 5]\nn = 8', correct: 'inclusive-bounds',
      choices: [
        ['past-end', 'lo, hi = 0, len(nums)', 'hi is inclusive here. len(nums) is past the last valid index, and can be read later by the sorted-right test.', 'lo = 0; hi = 8 (invalid)'],
        ['inclusive-bounds', 'lo, hi = 0, len(nums) - 1', 'Yes. Every index from 0 to 7 is a candidate. On an empty list, hi is -1 and the range is already empty.', 'lo = 0; hi = 7; empty → hi = -1'],
        ['skip-first', 'lo, hi = 1, len(nums) - 1', 'Index 0 could hold the target. Starting at 1 incorrectly excludes it.', 'lo = 1; hi = 7 (0 missed)'],
      ],
    },
    {
      id: 'scan', title: 'Continue even when exactly one candidate remains',
      question: 'Which Python loop includes a one-element remaining interval and uses integer division to compute its midpoint?',
      before: 'lo = 0; hi = 7\nthen consider lo = hi = 6', correct: 'scan-mid',
      choices: [
        ['strict-loop', 'while lo < hi:\n    mid = (lo + hi) // 2', 'This stops before checking the last remaining candidate. With lo == hi, the loop must still test that index.', 'lo = hi = 6 → skipped (wrong)'],
        ['scan-mid', 'while lo <= hi:\n    mid = (lo + hi) // 2', 'Yes. Inclusive bounds keep the last candidate. // gives an integer index halfway between the endpoints.', 'lo = 0, hi = 7 → mid = 3; singleton mid = 6'],
        ['float-mid', 'while lo <= hi:\n    mid = (lo + hi) / 2', 'Python / produces a float. Indexing nums with a float raises TypeError.', 'mid = 3.5 (not a list index)'],
      ],
    },
    {
      id: 'match', title: 'Check equality with the middle before discarding a side',
      question: 'The middle value is the target. Which Python condition returns its actual index before any interval update?',
      before: 'nums = [4, 5, 6, 7, 0, 1, 2]\nlo = 0; hi = 6; mid = 3\ntarget = 7; nums[mid] = 7', correct: 'match-first',
      choices: [
        ['return-value', '    if nums[mid] == target:\n        return nums[mid]', 'The task asks for an index, not the matching value. Returning 7 gives the wrong answer for this array.', '7 (value, not index)'],
        ['match-first', '    if nums[mid] == target:\n        return mid', 'Yes. Once the middle matches, its exact index is the answer, regardless of which side is sorted.', 'return 3'],
        ['midpoint-order', '    if nums[mid] > target:\n        return mid', 'A greater midpoint is not a match. Rotation also means value order alone does not identify its target index.', '7 > 7 is False; exact match missed'],
      ],
    },
    {
      id: 'which', title: 'Identify the sorted left half using its endpoints',
      question: 'In [4, 5, 6, 7, 0, 1, 2], indices 0 through 3 are ascending. Which Python guard identifies the sorted left half, even when it contains only the midpoint?',
      before: 'lo = 0; mid = 3; hi = 6\nnums[lo] = 4; nums[mid] = 7; nums[hi] = 2', correct: 'left-sorted',
      choices: [
        ['wrong-side', '    if nums[mid] <= nums[hi]:', 'This identifies sortedness on the right, not the left. In the example it evaluates false even though the left is sorted.', '7 <= 2 is False (left is sorted)'],
        ['left-sorted', '    if nums[lo] <= nums[mid]:', 'Yes. With distinct rotated values, if the left endpoint is no larger than the midpoint, that half is ascending. Equality handles a one-cell half.', '4 <= 7 is True'],
        ['descending', '    if nums[lo] > nums[mid]:', 'A drop between these endpoints means the rotation break lies in the left half, not that the left half is ascending.', '4 > 7 is False (wrong test)'],
      ],
    },
    {
      id: 'left', title: 'Keep the sorted left half only if its inclusive range contains the target',
      question: 'The sorted left half is [4,5,6,7] but target 0 is outside its range. Which update discards it, while still retaining the left endpoint when target is 4?',
      before: 'nums = [4, 5, 6, 7, 0, 1, 2]\nlo = 0; mid = 3; hi = 6; target = 0', correct: 'keep-left-range',
      choices: [
        ['exclude-left', '        if nums[lo] < target < nums[mid]:\n            hi = mid - 1\n        else:\n            lo = mid + 1', 'The lower endpoint is a candidate. Strict < at nums[lo] would discard index 0 when target equals 4.', 'target = 4 would wrongly set lo = 4'],
        ['keep-left-range', '        if nums[lo] <= target < nums[mid]:\n            hi = mid - 1\n        else:\n            lo = mid + 1', 'Yes. The midpoint was already checked, but the left endpoint remains eligible. Target 0 is outside the sorted left range, so keep indices 4 through 6.', 'target 0 → lo = 4; target 4 → hi = 2'],
        ['keep-mid', '        if nums[lo] <= target < nums[mid]:\n            hi = mid\n        else:\n            lo = mid', 'The midpoint cannot match because it was checked. Keeping it can repeat the same interval forever when mid equals lo or hi.', 'lo = mid = 0 → no progress'],
      ],
    },
    {
      id: 'right', title: 'Use the sorted right half’s range and discard the checked midpoint',
      question: 'The right half of [6,7,0,1,2,3,4,5] is sorted, but its values cannot contain target 7. Which code keeps the correct half, and includes the right endpoint if the target is 5?',
      before: 'nums = [6, 7, 0, 1, 2, 3, 4, 5]\nlo = 0; mid = 3; hi = 7\nnums[mid] = 1; nums[hi] = 5; target = 7', correct: 'keep-right-range',
      choices: [
        ['wrong-half', '    else:\n        if nums[mid] < target <= nums[hi]:\n            hi = mid - 1\n        else:\n            lo = mid + 1', 'The range test is correct but the updates are reversed. Target 7 is outside 1…5, so moving lo to 4 discards its true index 1.', 'target 7 → lo = 4 (index 1 lost)'],
        ['keep-right-range', '    else:\n        if nums[mid] < target <= nums[hi]:\n            lo = mid + 1\n        else:\n            hi = mid - 1', 'Yes. The right endpoint is included, and the checked midpoint is excluded. Target 7 is outside, so keep the left interval; target 5 belongs to the sorted right half.', 'target 7 → hi = 2 (keep index 1); target 5 → lo = 4'],
        ['exclude-right', '    else:\n        if nums[mid] < target < nums[hi]:\n            lo = mid + 1\n        else:\n            hi = mid - 1', 'Strict < on the right endpoint misses target 5, even though it is a valid candidate at hi. Only the already-checked midpoint should be exclusive.', 'target 5 → hi = 2 (index 7 lost)'],
      ],
    },
    {
      id: 'finish', title: 'Return the missing marker only after the interval is empty',
      question: 'What should you return after lo > hi, when no candidate remains? With distinct rotated sorted numbers, what is the cost of halving the interval every iteration?',
      before: 'nums = [1]; target = 0\nlo = 0; hi = -1 after the check\nempty [] starts with lo = 0; hi = -1', correct: 'absent',
      choices: [
        ['zero-absent', 'return 0', 'Index 0 can be a genuine match, so it cannot represent missing. A one-element list [1] must return -1 for target 0, but 0 for target 1.', 'missing → 0 (wrong)'],
        ['absent', 'return -1', 'Yes. Return -1 when the candidates are exhausted. Every iteration discards the checked midpoint and roughly half the interval, giving O(log n) time and O(1) auxiliary space for distinct values. Duplicate values would require additional care identifying sorted halves.', '[] → -1; [1], target 0 → -1; target 1 → 0'],
        ['last-mid', 'return mid', 'The final middle was not a match; returning it invents an answer. For empty input, mid was never assigned at all.', 'empty → UnboundLocalError'],
      ],
    },
  ], true);

  const anagramGroupBrief = {
    id: 'group-anagrams', title: 'Group Anagrams',
    prompt: 'A city clerk groups labels that use exactly the same letters with the same counts. abb and bab belong together, but aab belongs separately. Which plan groups the original labels without comparing every pair?',
    correct: 'canonical-buckets',
    choices: [
      ['letter-set', 'Use the unordered set of letters as a shared key', 'abb and aab both have the set {a, b}, but different counts. A set loses the repeated letters that distinguish their groups.'],
      ['canonical-buckets', 'Give every word a canonical hashable signature that preserves every letter, then use it as a dictionary bucket', 'Right. Sorting letters preserves counts, so anagrams share one signature. A dictionary maps each hashable signature to a list of original words, avoiding repeated pair comparisons.'],
      ['sort-output', 'Sort every original label and return the sorted labels', 'Sorting helps identify a group, but the result must contain the original words in lists, not just their signatures.'],
    ],
  };

  const anagramGroupOps = operations([
    {
      id: 'setup', title: 'Use a dictionary from canonical key to a list of original words',
      question: 'Which Python setup creates an empty mapping, so the signature for each new word can find or initialize its group?',
      before: 'strs = ["abb", "aab", "bab"]', correct: 'dict-init',
      choices: [
        ['list-init', 'groups = []', 'A list is indexed by integer positions, not by arbitrary tuple signatures. It cannot directly locate a bucket by canonical key.', 'groups is a list (wrong lookup type)'],
        ['dict-init', 'groups = {}', 'Yes. An empty dictionary can store key → list of original words as each distinct signature appears.', 'groups = {} (dictionary)'],
        ['set-init', 'groups = set()', 'A set only records membership, not a mapping from signature to a list. It also cannot preserve duplicates as group values by itself.', 'groups is a set (no mapped buckets)'],
      ],
    },
    {
      id: 'scan', title: 'Visit each original word, including duplicates and empty strings',
      question: 'Which Python loop visits each original string exactly once, preserving its spelling, repeated occurrences and empty strings?',
      before: 'strs = ["abb", "bab", "abb", ""]', correct: 'scan-original',
      choices: [
        ['unique', 'for word in set(strs):', 'Converting the input to a set discards identical occurrences, but duplicates must appear in the output as many times as supplied.', 'one "abb" occurrence is lost'],
        ['scan-original', 'for word in strs:', 'Yes. Each input occurrence is processed, including the second abb and the empty string. Only the key will be transformed later.', 'word = "abb", "bab", "abb", ""'],
        ['indices', 'for word in range(len(strs)):', 'This gives integer indices rather than strings; the next letter-sorting operation would fail unless you separately read strs[word].', 'word = 0 instead of "abb"'],
      ],
    },
    {
      id: 'key', title: 'Preserve repeated letters in an immutable, hashable key',
      question: 'For abb and bab, the sorted letters are [a,b,b]; for aab they are [a,a,b]. Which Python key preserves the counts and can be used in a dictionary?',
      before: 'word = "bab"\nother labels: "abb", "aab"', correct: 'tuple-key',
      choices: [
        ['set-key', '    key = frozenset(word)', 'frozenset is hashable, but it loses duplicate letters. abb, bab and aab all collapse incorrectly to the same key.', 'abb, bab, aab → frozenset({a,b}) (wrong)'],
        ['sorted-list', '    key = sorted(word)', 'sorted preserves every repeated letter, but returns a mutable list. Python dictionaries cannot hash list keys.', 'key = ["a", "b", "b"]; TypeError on lookup'],
        ['tuple-key', '    key = tuple(sorted(word))', 'Yes. sorted preserves letter counts; tuple converts the sorted list to an immutable hashable tuple. abb and bab share a key, while aab gets a distinct key.', 'abb/bab → (a,b,b); aab → (a,a,b)'],
      ],
    },
    {
      id: 'bucket', title: 'Initialize only missing buckets; append the original word',
      question: 'The dictionary already contains a group for the letters a,b,b with original word abb. Which Python update adds bab to that existing list without replacing it?',
      before: 'groups = {("a","b","b"): ["abb"]}\nkey = ("a","b","b"); word = "bab"', correct: 'append-original',
      choices: [
        ['overwrite', '    groups[key] = [word]', 'Assigning a new list every time replaces the existing group and loses abb. It should only create the bucket on the first occurrence of its key.', 'group = ["bab"] (lost "abb")'],
        ['append-original', '    groups.setdefault(key, []).append(word)', 'Yes. setdefault returns the existing list if the key is present, otherwise stores and returns the new empty list. append mutates that bucket, adding the original spelling.', 'group = ["abb", "bab"]'],
        ['append-key', '    groups.setdefault(key, []).append(key)', 'The tuple is the group identifier, not the original word. Appending it returns sorted letter tuples instead of the supplied strings.', 'group = ["abb", (a,b,b)] (wrong shape)'],
      ],
    },
    {
      id: 'duplicates', title: 'Keep repeated occurrences and the empty-string group',
      question: 'One empty string and two occurrences of abb have already been processed. If the next word is another empty string, what should the existing empty-tuple bucket contain after append?',
      before: 'groups = {(): [""], ("a","b","b"): ["abb", "abb"]}\nword = ""; key = ()', correct: 'keep-duplicates',
      choices: [
        ['unique-empty', 'groups[()] = [""]', 'This collapses two occurrences into one. Identical strings are still distinct input entries.', 'empty group = [""] (lost one)'],
        ['keep-duplicates', 'groups[()] = ["", ""]', 'Yes. sorted("") produces an empty list, tuple gives (), and append adds the second empty string to the existing bucket. The repeated abb entries also stay intact.', 'empty group = ["", ""]; abb group = ["abb", "abb"]'],
        ['skip-empty', 'skip the empty-string entry', 'The empty string is a valid word, distinct from an empty input list. Two empty strings form a group of two.', 'second empty string lost (wrong)'],
      ],
    },
    {
      id: 'finish', title: 'Return the lists of original words, rather than dictionary keys',
      question: 'The dictionary has one bucket for abb and bab and another for aab. Which return produces the requested nested list, regardless of the order of groups?',
      before: 'groups = {("a","b","b"): ["abb", "bab"],\n          ("a","a","b"): ["aab"]}', correct: 'return-groups',
      choices: [
        ['return-keys', 'return list(groups)', 'Iterating directly over a dictionary returns its keys, the sorted-letter tuples instead of lists of original words.', '[(a,b,b), (a,a,b)] (wrong shape)'],
        ['return-groups', 'return list(groups.values())', 'Yes. Return the bucket lists. Empty input gives []. With N words and maximum length K≥2, sorting costs O(N·K log K) time; K≤1 takes O(N). Canonical keys need O(N·K) space and the output lists store O(N) references, so total storage including grouping/output is O(N·max(1,K)) (strings are not copied).', '[["abb", "bab"], ["aab"]]; empty input → []'],
        ['return-items', 'return list(groups.items())', 'items includes both keys and values as pairs. The requested result contains only the word lists, not their signature metadata.', '[((a,b,b), ["abb", "bab"]), ...] (wrong shape)'],
      ],
    },
  ], true);

  const containerBrief = {
    id: 'container-water', title: 'Container With Most Water',
    prompt: 'City engineers need the largest water cross-section between two vertical retaining walls, one unit apart. Water spills over the shorter wall. Which plan checks promising pairs without examining every pair?',
    correct: 'shorter-wall-plan',
    choices: [
      ['tallest-walls', 'Use the two tallest walls, regardless of distance', 'Two tall adjacent walls may hold less water than two shorter, more distant walls. Both the distance and the limiting height matter.'],
      ['shorter-wall-plan', 'Start at both ends, save each area, then move the shorter wall inward', 'Right. Starting with the widest pair gives a useful bound: keeping the shorter wall and reducing width cannot improve on its current area, so discard that wall and continue.'],
      ['both-inward', 'Move both walls inward after measuring each pair', 'Moving both can discard a promising pair with one of the current walls. Eliminate only a wall that cannot lead to a better area.'],
    ],
  };

  const containerOps = operations([
    {
      id: 'setup', title: 'Start with the widest possible pair',
      question: 'Which Python initialization puts the left and right pointers on the first and last wall, and tracks the best area seen?',
      before: 'height = [5, 4, 3, 2, 1]', correct: 'endpoints',
      choices: [
        ['past-end', 'left, right = 0, len(height)\nbest = 0', 'len(height) is the count, not the last valid index. height[right] would be out of range.', 'left = 0; right = 5 (out of range)'],
        ['endpoints', 'left, right = 0, len(height) - 1\nbest = 0', 'Yes. The last valid index is len(height)-1. Begin at maximal width; best starts at zero because wall heights are nonnegative.', 'left = 0; right = 4; best = 0'],
        ['adjacent', 'left, right = 0, 1\nbest = 0', 'An adjacent pair starts at width 1. Moving inward from there misses wider pairs, including the optimum here.', 'left = 0; right = 1 (width 1)'],
      ],
    },
    {
      id: 'guard', title: 'Use two distinct walls',
      question: 'Which loop continues only while the pointers identify two different walls in left-to-right order?',
      before: 'left = 2; right = 3\nafter one move: left = 3; right = 3', correct: 'distinct-walls',
      choices: [
        ['inclusive', 'while left <= right:', 'Equality means the pointers refer to the same wall, not a container. Skip that unnecessary iteration.', '3 <= 3 is True (same wall)'],
        ['distinct-walls', 'while left < right:', 'Yes. Only strict left < right forms a pair. The loop ends once they meet, and this guard also skips the loop if there are fewer than two walls.', '2 < 3 is True; 3 < 3 is False'],
        ['crossed', 'while left > right:', 'The endpoints start left of right, so this would skip every valid pair and return zero.', '2 > 3 is False (skips a valid pair)'],
      ],
    },
    {
      id: 'height', title: 'Water is capped by the shorter wall',
      question: 'At heights 5 and 1, water spills over the height-1 wall. Which Python expression gives the actual water level?',
      before: 'height = [5, 4, 3, 2, 1]\nleft = 0; right = 4', correct: 'shorter-height',
      choices: [
        ['tall-height', '    shorter = max(height[left], height[right])', 'The taller wall is not the limiting side. Water above the shorter side spills out.', 'shorter = 5 (too high)'],
        ['shorter-height', '    shorter = min(height[left], height[right])', 'Yes. min returns 1, the maximum possible water depth at this pair.', 'shorter = 1'],
        ['sum-height', '    shorter = height[left] + height[right]', 'Adding the wall heights gives neither the level nor the area. The depth is bounded by both walls.', 'shorter = 6 (too high)'],
      ],
    },
    {
      id: 'area', title: 'Width is distance between the wall positions',
      question: 'The wall locations are 0 and 4, each one unit apart. There are four unit gaps, not five walls of width. Which area expression works?',
      before: 'left = 0; right = 4; shorter = 1', correct: 'width-area',
      choices: [
        ['inclusive-width', '    area = (right - left + 1) * shorter', 'The +1 counts positions inclusively, not the distance between them. Even adjacent walls would be treated as width 2.', 'area = 5 (one unit too wide)'],
        ['height-only', '    area = shorter', 'This measures just the depth. A wider pair of the same depth holds more.', 'area = 1 (missing width)'],
        ['width-area', '    area = (right - left) * shorter', 'Yes. The gap between indices 0 and 4 is width 4, and the shorter height is 1. Their area is 4.', 'width = 4; area = 4'],
      ],
    },
    {
      id: 'best', title: 'Record the current pair before moving',
      question: 'A previous pair held area 6 and the current pair holds area 4. What update preserves the largest area visited so far?',
      before: 'best = 6; area = 4', correct: 'keep-best',
      choices: [
        ['overwrite-best', '    best = area', 'Replacing best every time would forget the earlier area of 6 and leave only the smaller current area.', 'best = 4 (lost earlier maximum)'],
        ['keep-best', '    best = max(best, area)', 'Yes. Save the area of this pair before dropping either wall. If it is smaller, the previous maximum remains; if larger, the new area replaces it.', 'best = 6 (keeps maximum)'],
        ['add-area', '    best += area', 'Areas of different pairs are alternatives, not parts to add together. We want one maximum container.', 'best = 10 (not an actual pair)'],
      ],
    },
    {
      id: 'move', title: 'Discard only the limiting wall',
      question: 'The widest pair in [5,4,3,2,1] holds 4. Keeping height 1 and moving height 5 inward cannot beat 4 because width shrinks. Which Python move can discover a better pair?',
      before: 'height = [5, 4, 3, 2, 1]\nleft = 0; right = 4; best = 4', correct: 'move-shorter',
      choices: [
        ['move-taller', '    if height[left] > height[right]:\n        left += 1\n    else:\n        right -= 1', 'This removes the taller left wall first. Keeping the shorter height-1 wall cannot improve the area, and the true best pair (indices 0 and 3) is lost. Always moving the taller wall on this descending input returns 4, not 6.', 'left = 1; right = 4; next area = 3 (wrong)'],
        ['move-both', '    left += 1\n    right -= 1', 'Moving both throws away the useful left wall at index 0. Its pair with index 3 gives area 6, so do not discard the taller side too.', 'left = 1; right = 3; next area = 4 (misses 6)'],
        ['move-shorter', '    if height[left] < height[right]:\n        left += 1\n    else:\n        right -= 1', 'Yes. Removing the shorter wall is safe: every narrower pair retaining it is capped by that same height, so cannot beat the area just recorded. Here right moves to 3, and the next area is 3 × 2 = 6. With equal heights, either wall can safely move; this code moves right.', 'left = 0; right = 3; next area = 6'],
      ],
    },
    {
      id: 'finish', title: 'Return the maximum area, not the final pair',
      question: 'After the pointers meet, best is 6. Which statement returns the largest area across all checked pairs?',
      before: 'best = 6; left = right = 1', correct: 'return-best',
      choices: [
        ['return-width', 'return right - left', 'The pointers meeting means width is now zero; the maximum was saved earlier.', 'return 0 (lost the best area)'],
        ['return-best', 'return best', 'Yes. Each iteration advances one pointer, so there are at most n−1 moves for n≥2: O(n) time and O(1) extra space. The input is never changed. With zero or one wall there is no pair, so this implementation naturally returns 0.', 'return 6; no pair → 0'],
        ['return-pair', 'return [left, right]', 'The problem asks for an area, not pointer indices. At termination both pointers refer to the same wall anyway.', 'return [1, 1] (wrong shape)'],
      ],
    },
  ], true);

  const jumpBrief = {
    id: 'jump-game', title: 'Jump Game',
    prompt: 'A survey team starts at the first city waystation. Each sign gives the maximum number of stations the team may jump forward; it may jump less. Can the team reach the last station without planning every possible route?',
    correct: 'farthest-plan',
    choices: [
      ['largest-jump', 'Always take the full jump printed on the current sign', 'The numbers are maximum distances, not mandatory jumps. In [2,3,0,0,0], taking the full first jump lands at a dead end; taking one step instead reaches the sign that can reach the end.'],
      ['farthest-plan', 'Track the farthest reachable station and extend it only from stations already reachable', 'Right. Every index up to that frontier can be reached because jumps may be shorter than the listed maximum. Once an index lies beyond the frontier, it cannot provide a jump.'],
      ['zero-fails', 'Treat any zero on the route as a roadblock', 'Zeros prevent jumping from that one station; they do not prevent jumping over it. [2,0,0] can reach the last station directly.'],
    ],
  };

  const jumpOps = operations([
    {
      id: 'setup', title: 'Begin at station zero and find the destination index',
      question: 'The team starts at index 0. Which Python initialization tracks the farthest station reachable so far and the last valid index of the list?',
      before: 'nums = [2, 3, 1, 1, 4]', correct: 'start-last',
      choices: [
        ['past-end', 'farthest = 0\nlast = len(nums)', 'len(nums) is the number of stations, not the last valid index. The goal is index 4, not index 5.', 'farthest = 0; last = 5 (outside list)'],
        ['start-last', 'farthest = 0\nlast = len(nums) - 1', 'Yes. Only the first station is known reachable before scanning, and zero-based indexing puts the destination at len(nums)-1.', 'farthest = 0; last = 4'],
        ['already-done', 'farthest = len(nums) - 1\nlast = len(nums) - 1', 'This assumes that the destination is already reachable, even for blocked inputs such as [1,0,2]. Reachability must be earned by valid jumps.', 'farthest = 4 (assumed without evidence)'],
      ],
    },
    {
      id: 'scan', title: 'Read the index and the maximum step together',
      question: 'Which Python loop gives both a station index and its maximum jump distance, in increasing index order?',
      before: 'nums = [2, 3, 1, 1, 4]', correct: 'enumerate',
      choices: [
        ['values-only', 'for step in nums:', 'This gives only the jump sizes. Computing the destination requires the current station index too.', 'step = 2, 3, 1, 1, 4; no index'],
        ['enumerate', 'for i, step in enumerate(nums):', 'Yes. enumerate supplies pairs of zero-based index and value, so i + step is the farthest destination from that station.', '(i, step) = (0,2), (1,3), (2,1), ...'],
        ['reversed', 'for i, step in enumerate(reversed(nums)):', 'Reverse traversal with enumerate starts the index count at zero while reading the last station first. It would use jump sizes from stations whose reachability is not established.', '(i, step) = (0,4) (wrong station)'],
      ],
    },
    {
      id: 'guard', title: 'Never use a jump from an unreachable station',
      question: 'In [1,0,2], the first jump reaches index 1, then cannot extend farther. Which condition rejects index 2 before using its jump, but allows index 1 exactly at the frontier?',
      before: 'nums = [1, 0, 2]; farthest = 1\nreachable i = 1; unreachable i = 2', correct: 'reachable-guard',
      choices: [
        ['guard-equal', '    if i >= farthest:\n        return False', 'Equality is reachable: index 1 is exactly the farthest known station. This guard rejects valid frontier stations, including index 0 at the start.', '1 >= 1 is True (wrong: index 1 is reachable)'],
        ['guard-reversed', '    if i < farthest:\n        return False', 'Indices strictly below the frontier are already reachable; the danger is going past it. Without the correct guard, the unreachable station 2 may falsely extend reach.', '2 < 1 is False (wrong: station 2 gets used)'],
        ['reachable-guard', '    if i > farthest:\n        return False', 'Yes. Use a jump only after confirming its source is reachable. Index 1 equals the frontier and is valid; index 2 is past it and its maximum step cannot help. [1,0,2] is False.', '1 > 1 is False; 2 > 1 is True → False'],
      ],
    },
    {
      id: 'extend', title: 'Keep the largest known reachable index',
      question: 'The team can already reach index 3. It scans index 1, which offers zero steps. Which Python update preserves the known route to index 3?',
      before: 'nums = [3, 0, 0, 1, 0]\ni = 1; step = 0; farthest = 3', correct: 'extend-max',
      choices: [
        ['overwrite', '    farthest = i + step', 'This overwrites reach with 1, losing a valid earlier jump to index 3. Then the guard would incorrectly reject index 2, even though index 3 can reach the destination.', 'farthest = 1 (lost index 3)'],
        ['extend-max', '    farthest = max(farthest, i + step)', 'Yes. Reach never shrinks: max(3, 1+0)=3. When the scan reaches index 3, its step of 1 will extend the frontier to index 4.', 'farthest = 3; index 3 remains reachable'],
        ['add', '    farthest += step', 'The new possible destination is i + step, not farthest + step. Adding directly to the frontier can claim a jump from a station that did not offer it.', 'farthest = 3 here; wrong for other steps'],
      ],
    },
    {
      id: 'success', title: 'Stop as soon as the destination is within reach',
      question: 'The destination is index 4, and a reachable station now allows the team to jump as far as index 5. Which test correctly recognizes that the team can choose a shorter jump to reach index 4?',
      before: 'last = 4; farthest = 5', correct: 'reach-last',
      choices: [
        ['equal-last', '    if farthest == last:\n        return True', 'Equality alone misses jumps whose maximum goes past the goal. The team can choose any shorter positive jump; reaching beyond the goal is enough.', '5 == 4 is False (misses a valid goal)'],
        ['reach-last', '    if farthest >= last:\n        return True', 'Yes. Reaching the destination or any farther index proves success. A one-station input [0] succeeds because the starting and last indices are both zero.', '5 >= 4 is True → True'],
        ['strict-last', '    if farthest > last:\n        return True', 'Strictly greater excludes exactly reaching the destination, which is valid and often the only way to finish.', '4 > 4 is False (misses exact reach)'],
      ],
    },
    {
      id: 'zeros', title: 'A zero can be skipped; an unreachable gap cannot',
      question: 'Both routes contain zero. What are the correct outcomes if every jump is a maximum rather than a mandatory distance?',
      before: 'A: [2, 0, 0]\nB: [1, 0, 2]', correct: 'zero-can-skip',
      choices: [
        ['both-fail', 'A: False; B: False', 'The zero in A does not matter: a jump of two from station 0 reaches the destination directly.', 'A incorrectly marked False'],
        ['both-pass', 'A: True; B: True', 'The step of 2 in B is located at index 2, which cannot be reached from index 1. It may not be used to prove success.', 'B incorrectly marked True'],
        ['zero-can-skip', 'A: True; B: False', 'Yes. For A, index 0 establishes farthest=2, the last index. For B, farthest=1 and the zero cannot extend it. Index 2 is unreachable, so the guard returns False.', 'A: 0 → 2; True. B: stops at 1; False.'],
      ],
    },
    {
      id: 'finish', title: 'Return a boolean, with explicit failure if no goal was proved',
      question: 'The success check returns True inside the loop. Which final statement expresses failure if execution ever reaches the end without proving the destination reachable?',
      before: 'No success returned during the scan.', correct: 'return-false',
      choices: [
        ['return-reach', 'return farthest', 'The required output is a boolean, not the largest reachable index. Return an explicit True or False.', 'returns integer (wrong type)'],
        ['return-false', 'return False', 'Yes. This is a defensive final return; with the stated non-empty input, the earlier guard or the success check will decide the outcome first. Empty input is outside this mission’s contract. Each index is visited at most once, giving O(n) time and O(1) extra space.', 'return False (no success proved)'],
        ['return-true', 'return True', 'If the success condition was never proved, an unconditional True after the scan would claim a route without evidence. Keep success in the reach-last condition.', 'returns True without proof'],
      ],
    },
  ], true);

  const decodeBrief = {
    id: 'decode-ways', title: 'Decode Ways',
    prompt: 'The city registry receives digit messages where 1 maps to A and 26 to Z. Messages can contain one- or two-digit letters. How can it count all valid readings without listing every possible message?',
    correct: 'count-both',
    choices: [
      ['count-max', 'Keep whichever of the one-digit or two-digit readings has more possibilities', 'This is a count of distinct readings, not an optimization. In 12, both A B and L are valid, so their counts must be added.'],
      ['count-both', 'Count valid prefixes ending in one digit or two digits, and add their counts', 'Right. Each valid reading ends either in one letter from one digit or one from two digits. The two cases cannot overlap, so add the previous prefix counts when the suffix is legal.'],
      ['count-greedy', 'Always read two digits if they form a valid letter', 'That discards valid single-digit readings. 226 has three readings: B B F, V F and B Z.'],
    ],
  };
  const decodeOps = operations([
    {
      id: 'guard', title: 'A message cannot start with zero',
      question: 'A single zero is not a letter. Which guard also safely handles an empty message before indexing s[0]?',
      before: 's = "06" or s = ""', correct: 'guard-zero',
      choices: [
        ['any-zero', 'if not s or "0" in s:\n    return 0', 'This rejects valid 10 and 20: zero is legal as part of these two-digit letters.', '10 wrongly rejected'],
        ['guard-zero', 'if not s or s[0] == "0":\n    return 0', 'Yes. Python short-circuits or, so an empty string never indexes s[0]. Leading zero cannot start a decoding.', '06 → 0; empty → 0'],
        ['only-empty', 'if not s:\n    return 0', 'This misses a leading zero. 06 cannot be read as 6 because codes cannot begin with zero.', '06 not rejected'],
      ],
    },
    {
      id: 'base', title: 'Seed the empty prefix and first valid digit',
      question: 'After the guard, the first digit is valid. The empty prefix contributes one way to finish a valid pair. What are the two initial prefix counts?',
      before: 's = "12"; prefix "" and prefix "1"', correct: 'base-counts',
      choices: [
        ['base-zero', 'two_back = 0\nprev = 1', 'The empty prefix must supply one continuation for the pair 12. A zero there loses the reading L.', '12 would count only A B'],
        ['base-counts', 'two_back = prev = 1', 'Yes. The empty prefix in the recurrence has one way to append a valid first pair; the first nonzero digit has one reading. This is not saying an empty input is a letter.', 'two_back = 1; prev = 1'],
        ['base-two', 'two_back = prev = 2', 'Neither prefix has two distinct readings. Starting at two doubles every later count.', 'both counts incorrectly doubled'],
      ],
    },
    {
      id: 'scan', title: 'Read the second digit onward',
      question: 'Which loop visits every remaining position, giving access to both s[i] and the previous digit?',
      before: 's = "226"; first digit already counted', correct: 'scan-index',
      choices: [
        ['scan-zero', 'for i in range(len(s)):', 'Index 0 is already initialized. At i=0, s[i-1] would refer to the last digit, not a preceding digit.', 'i = 0, 1, 2 (wrong start)'],
        ['scan-index', 'for i in range(1, len(s)):', 'Yes. Begin at 1 and include the last valid index. Each pass counts the prefix ending at i.', 'i = 1, 2'],
        ['scan-stop', 'for i in range(1, len(s) - 1):', 'The range endpoint is excluded. This would omit the final digit and return the count of a shorter prefix.', 'i = 1 only'],
      ],
    },
    {
      id: 'reset', title: 'Start each new prefix at zero ways',
      question: 'At each new digit, neither route has yet been accepted. What goes inside the loop before evaluating the one- and two-digit endings?',
      before: 's = "226"; i = 2; prev = 2; two_back = 1', correct: 'reset-ways',
      choices: [
        ['carry', '    ways = prev', 'That assumes a legal single-digit route before checking it. Zero cannot be appended alone, and a later addition would count single-digit routes twice.', 'ways = 2 (unearned routes)'],
        ['reset-ways', '    ways = 0', 'Yes. Count only legal endings of the new prefix. Reset every pass, then add each available route.', 'ways = 0'],
        ['reset-one', '    ways = 1', 'There is no guaranteed route. A message such as 230 has no legal ending at the zero.', 'ways = 1 (unearned route)'],
      ],
    },
    {
      id: 'single', title: 'A zero cannot extend a reading alone',
      question: 'The registry is reading 230. At its final zero, which Python condition adds the previous prefix count only when a one-digit letter exists?',
      before: 's = "230"; i = 2; prev = 2; ways = 0', correct: 'single-nonzero',
      choices: [
        ['allow-zero', '    if s[i] >= "0":\n        ways += prev', 'Every digit, including zero, passes this check. It would falsely consider 23 + 0 a valid reading.', 'ways = 2 (invalid zero alone)'],
        ['single-nonzero', '    if s[i] != "0":\n        ways += prev', 'Yes. Any nonzero digit can end a reading on its own. Zero cannot, so in 230 the count stays zero until the pair test.', 'ways = 0 (zero cannot stand alone)'],
        ['single-old', '    if s[i] != "0":\n        ways += two_back', 'A one-digit letter extends the prefix only one digit back. In 226, the final 6 can extend both readings of 22, not just the single reading of 2.', '226 loses one single-digit route'],
      ],
    },
    {
      id: 'pair', title: 'Slice exactly the last two digits and convert',
      question: 'At i=2 in 226, the candidate pair is 26. Which Python slice includes the preceding and current digit?',
      before: 's = "226"; i = 2', correct: 'pair-slice',
      choices: [
        ['slice-excludes', '    pair = int(s[i - 1:i])', 'The end index is excluded, so this reads only the preceding digit 2.', 'pair = 2'],
        ['pair-slice', '    pair = int(s[i - 1:i + 1])', 'Yes. The two-character slice is "26"; int converts it to 26 so the numeric validity check can follow.', 'pair = 26'],
        ['slice-prefix', '    pair = int(s[:i + 1])', 'This converts the entire prefix 226 instead of just the final two digits.', 'pair = 226'],
      ],
    },
    {
      id: 'double', title: 'Add the two-digit route only for 10 through 26',
      question: 'In 226, single-digit F already contributes two readings; pair 26 contributes one more. Which condition includes valid 10 and 20 but rejects 06, 27 and 30?',
      before: 'pair = 26; ways = 2; two_back = 1', correct: 'pair-valid',
      choices: [
        ['pair-zero', '    if 1 <= pair <= 26:\n        ways += two_back', 'int("06") becomes 6, but the original two characters 06 cannot encode a letter. A two-digit code must be at least 10.', '06 incorrectly accepted as a pair'],
        ['pair-exclusive', '    if 10 < pair < 26:\n        ways += two_back', 'The bounds must be inclusive. 10 and 26 are valid codes, and 226 would lose the B Z reading.', '26 rejected; ways = 2'],
        ['pair-valid', '    if 10 <= pair <= 26:\n        ways += two_back', 'Yes. Add, rather than replace or maximize, the ways from the prefix two digits back. 226 gives 2+1=3; 27 only B G; in 230 the final 30 and single zero both fail, giving 0.', 'ways = 3; 27 → 1; 230 → 0'],
      ],
    },
    {
      id: 'advance', title: 'Advance the two prefix counts simultaneously',
      question: 'The next digit will need the previous count and the count just calculated. Which Python assignment keeps the old prev before replacing it?',
      before: 'two_back = 1; prev = 2; ways = 3', correct: 'swap',
      choices: [
        ['overwrite', '    prev = ways\n    two_back = prev', 'This overwrites prev first and loses the old count of 2. Both variables become 3, which double-counts future pairs.', 'two_back = 3; prev = 3 (lost 2)'],
        ['swap', '    two_back, prev = prev, ways', 'Yes. Python evaluates the right side first, so the old prev becomes two_back and the new ways becomes prev.', 'two_back = 2; prev = 3'],
        ['reverse-swap', '    prev, two_back = prev, ways', 'This leaves prev unchanged and puts the newest count in the older slot. The order of the targets matters.', 'two_back = 3; prev = 2 (reversed)'],
      ],
    },
    {
      id: 'finish', title: 'Return the count for the whole message',
      question: 'After scanning the last digit, prev is the entire message count. Which return also works when a single valid digit never enters the loop?',
      before: 's = "226"; prev = 3; two_back = 2', correct: 'return-prev',
      choices: [
        ['return-ways', 'return ways', 'For a one-digit string the loop never runs, so ways has not been assigned. prev was initialized to one for that case.', 'single "1" raises an error'],
        ['return-prev', 'return prev', 'Yes. 226 has three readings, 1 has one, and 230 has none. Each digit is examined once and only constant-size prefix counts and a two-character slice are needed: O(n) time and O(1) auxiliary space.', '226 → 3; 1 → 1; 230 → 0'],
        ['return-two', 'return two_back', 'That is the count of the prefix before the final digit, not the whole message.', '226 would return 2'],
      ],
    },
  ], true);

  const pathsBrief = {
    id: 'unique-paths', title: 'Unique Paths',
    prompt: 'A city survey robot starts in the top-left of a rectangular street grid and travels to the bottom-right. It may only move right or down. How can the city count different routes without storing them all?',
    correct: 'sum-entry',
    choices: [
      ['max-entry', 'Keep the larger route count from above or from the left', 'This counts all distinct routes, not a best route. Paths entering from above and left are distinct, so both must count.'],
      ['sum-entry', 'Add the counts from above and the left at each cell', 'Right. Every route enters the cell from one of those two directions, never both as its final move. The first row and first column have exactly one route each.'],
      ['multiply-entry', 'Multiply the route counts from above and left', 'The robot arrives from one or the other direction, not both. Adding the disjoint possibilities counts routes; multiplying would invent combinations.'],
    ],
  };
  const pathsOps = operations([
    {
      id: 'init', title: 'Give the whole first row one route per cell',
      question: 'The grid is 3 rows and 4 columns. Each cell on the top row is reached by moving only right. Which Python list initializes these four prefix counts?',
      before: 'm = 3; n = 4; first row', correct: 'init-ones',
      choices: [
        ['init-width', 'row = [1] * m', 'm is the number of rows, not columns. A rolling row needs one slot for each of the n columns.', 'row = [1, 1, 1] (wrong width)'],
        ['init-ones', 'row = [1] * n', 'Yes. All n top-row cells have one path from the start. Integers are immutable, so this list repetition is safe.', 'row = [1, 1, 1, 1]'],
        ['init-zeros', 'row = [0] * n', 'A zero would mean those cells have no paths, even though all top-row cells can be reached by moving right.', 'row = [0, 0, 0, 0] (no routes)'],
      ],
    },
    {
      id: 'rows', title: 'Start at the second physical row',
      question: 'The first row is already initialized. Which outer loop advances through all remaining rows exactly once?',
      before: 'm = 3; indices 0, 1, 2; row 0 done', correct: 'rows-after-top',
      choices: [
        ['rows-all', 'for _ in range(m):', 'This runs three passes instead of two. It would count paths through an extra nonexistent row.', '3 updates (one extra)'],
        ['rows-after-top', 'for _ in range(1, m):', 'Yes. Indices 1 and 2 are the remaining rows. The underscore convention signals that the row index itself is not used.', '2 updates: rows 1 and 2'],
        ['rows-columns', 'for _ in range(1, n):', 'The outer loop advances through physical rows, not columns. With a rectangular grid, swapping the dimensions here counts the wrong height.', '3 updates (wrong height)'],
      ],
    },
    {
      id: 'cols', title: 'Visit columns from left to right, skipping the boundary',
      question: 'The first column must stay 1. To add the already-updated current row cell on the left, what order should the next columns use?',
      before: 'row = [1, 1, 1, 1]; n = 4', correct: 'cols-left-right',
      choices: [
        ['cols-reverse', '    for col in range(n - 1, 0, -1):', 'With this top-left-to-bottom-right recurrence, right-to-left leaves the left neighbor from the previous row. A reverse DP can work with different boundaries and a right neighbor, but not this update.', 'col = 3, 2, 1 (stale left)'],
        ['cols-zero', '    for col in range(n):', 'At col=0, col-1 is -1 in Python and reads the last element. It would corrupt the first-column boundary.', 'col = 0 reads row[-1]'],
        ['cols-left-right', '    for col in range(1, n):', 'Yes. Visit 1, 2, 3 in increasing order, so row[col-1] already belongs to the current physical row and column zero remains one.', 'col = 1, 2, 3'],
      ],
    },
    {
      id: 'combine', title: 'Combine the old above count with the new left count',
      question: 'At col=2 of the second physical row, two routes reach the left neighbor and one reaches the cell above. Which Python operation counts all three?',
      before: 'row = [1, 2, 1, 1]; col = 2', correct: 'add-above-left',
      choices: [
        ['overwrite', '        row[col] = row[col - 1]', 'This loses the old above count of one, so only the routes entering from the left survive.', 'row = [1, 2, 2, 1] (lost above)'],
        ['add-above-left', '        row[col] += row[col - 1]', 'Yes. row[col] still contains the previous physical row (above), and row[col-1] has just been updated (left). 1 + 2 = 3; no separate grid is needed.', 'row = [1, 2, 3, 1]'],
        ['max-entry', '        row[col] = max(row[col], row[col - 1])', 'This would optimize a value, not count all disjoint routes. Both above and left entries lead to distinct complete paths.', 'row = [1, 2, 2, 1] (not a sum)'],
      ],
    },
    {
      id: 'trace', title: 'Keep the updated row for the next pass',
      question: 'The 3×4 grid started at [1,1,1,1]. After the next row, [1,2,3,4], which row does the final left-to-right pass produce?',
      before: 'row = [1, 2, 3, 4]; next physical row', correct: 'rolling-trace',
      choices: [
        ['reset-row', '[1, 2, 3, 4]', 'Resetting to all ones every outer pass would discard the above counts. Carry the existing row forward.', 'reset erases paths from above'],
        ['stale-left', '[1, 3, 5, 7]', 'Those numbers add two old row values. After updating col=1 to 3, col=2 must use that new 3, rather than old 2.', 'col 2 mistakenly uses old left = 2'],
        ['rolling-trace', '[1, 3, 6, 10]', 'Yes. First 2+1=3; then 3+3=6; finally 4+6=10. The old current slot plus the freshly updated left slot carries both dimensions in one list.', 'row = [1, 3, 6, 10]'],
      ],
    },
    {
      id: 'boundaries', title: 'A one-row or one-column grid has a single route',
      question: 'What happens if the city is just one long straight street, horizontal (1×5) or vertical (5×1)?',
      before: 'A: m=1, n=5; B: m=5, n=1', correct: 'single-axis',
      choices: [
        ['five-each', 'A: 5; B: 5', 'Five cells do not mean five paths. There is only one sequence of moves along either straight street.', 'counts cells, not paths'],
        ['single-axis', 'A: 1; B: 1', 'Yes. A never enters the outer loop. B never enters its inner loop. The initialized one is preserved in either case, including a 1×1 grid.', '1×5 → 1; 5×1 → 1'],
        ['zero-vertical', 'A: 1; B: 0', 'The first column remains one because down is the only legal move. An empty inner loop does not mean an unreachable destination.', 'incorrectly rejects one column'],
      ],
    },
    {
      id: 'finish', title: 'Return the bottom-right count',
      question: 'The rolling row now represents the bottom physical row. Which Python expression returns the destination?',
      before: 'row = [1, 3, 6, 10]', correct: 'return-last',
      choices: [
        ['return-sum', 'return sum(row)', 'This counts paths to all cells on the bottom row, not just the destination.', 'returns 20 (wrong endpoint)'],
        ['return-last', 'return row[-1]', 'Yes. Python index -1 is the last cell, the bottom-right destination. For positive m,n, each grid cell is visited at most once: O(mn) time and O(n) auxiliary space.', 'returns 10'],
        ['return-first', 'return row[0]', 'This is the bottom-left boundary, always one. It would work only for a differently oriented recurrence, or a single column.', 'returns 1 (bottom-left)'],
      ],
    },
  ], true);

  const lisBrief = {
    id: 'lis', title: 'Longest Increasing Subsequence',
    prompt: 'The city records daily delivery totals in chronological order. Select days (you may skip days) so each selected total is strictly larger than the previous one. How can we find the longest possible run without storing every candidate?',
    correct: 'smallest-tails',
    choices: [
      ['sort-first', 'Sort the totals and count distinct values', 'Sorting changes the order of days. For [3,2,1], the longest increasing subsequence has length 1, not 3.'],
      ['smallest-tails', 'Keep the smallest possible last value for each achievable length', 'Right. A smaller ending leaves at least as many opportunities to extend a subsequence later. The smallest endings are ordered, so binary search can find which length to update.'],
      ['count-neighbors', 'Only count consecutive increases', 'You may skip days. [1,5,2,3] has an increasing subsequence [1,2,3] of length 3, even though those days are not consecutive.'],
    ],
  };
  const lisOps = operations([
    {
      id: 'import', title: 'Import the binary search insertion tool',
      question: 'Python provides a standard-library routine that returns the leftmost insertion index for a value in a sorted list. Which import makes that routine directly available?',
      before: 'Goal: locate the first ending ≥ value', correct: 'import-left',
      choices: [
        ['import-left', 'from bisect import bisect_left', 'Yes. bisect_left returns the first index whose element is greater than or equal to the value, or len(tails) if none exists. It does not insert anything.', 'bisect_left available'],
        ['import-right', 'from bisect import bisect_right', 'That finds the first element strictly greater than the value. Equal values would be placed after an existing equal tail and could increase the length incorrectly.', 'equal value would pass existing tail'],
        ['import-insort', 'from bisect import insort_left', 'insort_left inserts into the list and shifts elements. We need an index to choose between replacing and appending, not automatic insertion.', 'insertion mutates list'],
      ],
    },
    {
      id: 'init', title: 'Start with no achieved positive lengths',
      question: 'Which Python data structure initially represents the smallest possible ending for every achievable positive length?',
      before: 'No delivery totals scanned yet', correct: 'empty-tails',
      choices: [
        ['seed-zero', 'tails = [0]', 'Zero is not a delivery value we have processed. Seeding it would create a phantom length and behave incorrectly for negative or empty inputs.', 'length 1 before scanning (wrong)'],
        ['empty-tails', 'tails = []', 'Yes. Index j will represent the smallest ending of a subsequence of length j+1. At the start, no positive length is achievable.', 'tails = []'],
        ['empty-set', 'tails = set()', 'A set has no ordered indices, so it cannot represent endings by length or support bisect_left.', 'no ordered index'],
      ],
    },
    {
      id: 'order', title: 'Scan values in their original order',
      question: 'Delivery totals are [3,2,1]. Which Python loop respects their chronological order, including duplicates?',
      before: 'nums = [3,2,1]', correct: 'scan-original',
      choices: [
        ['scan-sorted', 'for value in sorted(nums):', 'Sorting invents an increasing sequence by moving later days earlier. The original decreasing input has answer 1.', 'order becomes [1,2,3] (wrong)'],
        ['scan-original', 'for value in nums:', 'Yes. A subsequence may skip entries but never reorder them. Each new value can extend only lengths achieved by earlier entries.', 'scan = 3, 2, 1'],
        ['scan-set', 'for value in set(nums):', 'A set discards repeated values and does not preserve the input order. Both properties matter to subsequences.', 'order no longer guaranteed'],
      ],
    },
    {
      id: 'find', title: 'Find the first ending at least as large',
      question: 'The current endings are [2,5,7] and the next total is 5. Which Python operation finds the position to update without counting equality as an increase?',
      before: 'tails = [2,5,7]; value = 5', correct: 'find-left',
      choices: [
        ['find-right', '    i = bisect_right(tails, value)', 'bisect_right would give index 2. That would allow equal 5 to extend a sequence that already ends in 5. With four equal values, it incorrectly gives length 4.', 'i = 2 (equal value extends)'],
        ['find-left', '    i = bisect_left(tails, value)', 'Yes. The first ending ≥ 5 is at index 1. Equality replaces the existing ending rather than extending a strictly increasing subsequence.', 'i = 1; equal tail replaces'],
        ['find-end', '    i = len(tails)', 'Always choosing the end allows any value to extend the longest sequence, even one smaller than its last value.', 'i = 3 (not a valid extension)'],
      ],
    },
    {
      id: 'grow', title: 'Append only when every existing ending is smaller',
      question: 'The sorted endings [2,5,7] receive value 9. Binary search yields i=3. Which conditional and operation adds a newly achievable length?',
      before: 'tails = [2,5,7]; i = 3; value = 9', correct: 'append-end',
      choices: [
        ['append-any', '    if i >= 0:\n        tails.append(value)', 'Every insertion index is nonnegative, including when the value equals or is less than an existing tail. This would append every value.', 'could append smaller or equal values'],
        ['append-end', '    if i == len(tails):\n        tails.append(value)', 'Yes. If there is no tail ≥ value, all endings are smaller. Appending represents an achievable new longest length. The same condition works for an empty list.', 'tails = [2,5,7,9]'],
        ['replace-end', '    if i == len(tails):\n        tails[i] = value', 'Python assignment at index len(tails) raises IndexError; append grows the list.', 'IndexError at i = 3'],
      ],
    },
    {
      id: 'replace', title: 'Replace an ending without increasing the length',
      question: 'The endings are [2,5,7] and the next total is 4, so i=1. Which alternative branch leaves the best possible ending for length 2?',
      before: 'tails = [2,5,7]; i = 1; value = 4', correct: 'replace-tail',
      choices: [
        ['keep-tail', '    else:\n        pass', 'Keeping the larger ending misses future extensions. On [4,1,2,3], replacing 4 with 1 is necessary to achieve length 3.', 'tails = [2,5,7] (missed improvement)'],
        ['insert-tail', '    else:\n        tails.insert(i, value)', 'Inserting creates an extra slot without demonstrating a longer sequence and shifts all higher-length endings. Only the current slot should improve.', 'tails = [2,4,5,7] (false length)'],
        ['replace-tail', '    else:\n        tails[i] = value', 'Yes. The earlier length-one ending is smaller than 4, so length two can end at 4. This leaves more room to extend later without changing the known maximum length.', 'tails = [2,4,7]'],
      ],
    },
    {
      id: 'trace', title: 'Smallest endings are not necessarily one subsequence',
      question: 'After values [3,5,6,2,4], the endings are [2,4,6]. What does that list tell us?',
      before: '[3,5,6] → [2,5,6] → [2,4,6]', correct: 'minimal-tails',
      choices: [
        ['actual-sequence', '[2,4,6] is the actual increasing subsequence', '6 occurred before 2 and 4. The endings for different lengths may come from different subsequences and cannot simply be returned as one.', '6 is earlier than 2 and 4'],
        ['minimal-tails', 'The maximum length is 3; the endings need not occur together', 'Yes. The actual subsequence [3,5,6] proves length three is achievable. The final tails list stores minimal endings for each length, not one reconstructed subsequence.', 'length 3; tails = [2,4,6]'],
        ['last-length', 'The maximum length is 6, the last ending', '6 is a delivery total, not a count of selected days. The number of ending slots is the achieved maximum length.', 'last value is not a length'],
      ],
    },
    {
      id: 'finish', title: 'Return the number of achieved lengths',
      question: 'After all totals were scanned, tails contains three endings. Which Python expression returns the requested length, including 0 for empty input?',
      before: 'tails = [2,4,6]; empty input would give []', correct: 'return-length',
      choices: [
        ['return-last', 'return tails[-1]', 'That returns the last ending value (6) rather than the number of achieved lengths. It also raises IndexError when the input is empty.', 'returns 6; empty raises IndexError'],
        ['return-length', 'return len(tails)', 'Yes. There is exactly one slot per achieved length, so the answer is the list length. Each of n values performs O(log n) binary search and O(1) amortized append or replacement: O(n log n) time and O(n) auxiliary space.', 'returns 3; empty → 0'],
        ['return-tails', 'return tails', 'The task requests an integer length, not endings or a reconstructed subsequence.', 'returns [2,4,6] (wrong type)'],
      ],
    },
  ], true);

  const partitionBrief = {
    id: 'partition-subset', title: 'Partition Equal Subset Sum',
    prompt: 'Two city depots must divide a shipment of crates with positive integer weights. Every crate belongs to exactly one depot. How can you check whether their total weights can be equal without trying every assignment?',
    correct: 'half-reachable',
    choices: [
      ['sort-alternate', 'Sort crates and alternate between the two depots', 'An alternating assignment is only one choice and can miss a valid split. For [1,5,11,5], one depot can take 11 and the other 1+5+5.'],
      ['half-reachable', 'Check for an even total, then track subset sums up to half', 'Right. If one subset reaches half the total, all remaining crates automatically total the other half. Store the sums reachable after each crate, using that crate at most once.'],
      ['count-crates', 'Divide the number of crates in half', 'Equal total weight is required, not equal number of crates. One depot could have a single heavy crate and the other several lighter ones.'],
    ],
  };
  const partitionOps = operations([
    {
      id: 'total', title: 'Find the total weight of every crate',
      question: 'The shipment weights are [1,5,11,5], including two separate crates weighing 5. Which Python expression adds every weight?',
      before: 'nums = [1,5,11,5]', correct: 'sum-all',
      choices: [
        ['sum-distinct', 'total = sum(set(nums))', 'That removes the second crate of weight 5. Each physical crate counts even when two have the same weight.', 'total = 17 (missing crate)'],
        ['sum-all', 'total = sum(nums)', 'Yes. Include every item by its position in the input; the total is 22.', 'total = 22'],
        ['count-items', 'total = len(nums)', 'This counts four crates rather than their total weight.', 'total = 4 (count, not weight)'],
      ],
    },
    {
      id: 'parity', title: 'Reject odd totals immediately',
      question: 'The shipment [1,2,3,5] has total 11. Which Python condition rejects a total that cannot split into equal integer weights?',
      before: 'total = 11', correct: 'odd-check',
      choices: [
        ['even-check', 'if total % 2 == 0:\n    return False', 'Even totals are the possible ones; this condition rejects them and lets odd totals through.', '11 is not rejected'],
        ['odd-check', 'if total % 2:\n    return False', 'Yes. Odd totals leave remainder 1 in Python. No two equal integer sums can add to an odd number.', '11 % 2 = 1; return False'],
        ['count-odd', 'if len(nums) % 2:\n    return False', 'The number of crates need not be even. Their two weights must match, not their crate counts.', '4 items but weight 11 is odd'],
      ],
    },
    {
      id: 'half', title: 'Calculate the exact integer target',
      question: 'The total is even and equals 22. Which Python operation gives the integer target each depot must reach?',
      before: 'total = 22', correct: 'half-integer',
      choices: [
        ['half-float', 'target = total / 2', 'Python true division creates 11.0, a float. Here an integer state space is intended, and integer division keeps exact integer arithmetic even for very large values.', 'target = 11.0 (float)'],
        ['half-remainder', 'target = total % 2', 'The remainder is zero because the total is even; it is not the equal group weight.', 'target = 0 (remainder)'],
        ['half-integer', 'target = total // 2', 'Yes. The prior parity check guarantees no remainder. Integer floor division produces exactly 11.', 'target = 11 (int)'],
      ],
    },
    {
      id: 'seed', title: 'Initialize the reachable-sums set with zero',
      question: 'Before any crates have been examined, selecting nothing gives a sum of zero. Which Python initialization preserves that starting state?',
      before: 'No items processed yet', correct: 'seed-zero',
      choices: [
        ['seed-empty', 'reachable = set()', 'An empty set has no reachable sums to extend. Then even the first crate cannot create a sum, and every update stays empty.', 'reachable = set() (no starting sum)'],
        ['seed-dict', 'reachable = {}', 'Empty braces construct a dictionary in Python, not a set. The algorithm needs set membership and union.', 'reachable = {} (dict)'],
        ['seed-zero', 'reachable = {0}', 'Yes. This is a set containing the achievable sum 0 from selecting no crates. Adding the first crate to zero produces its weight.', 'reachable = {0}'],
      ],
    },
    {
      id: 'scan', title: 'Process each physical crate exactly once',
      question: 'Two different crates can have identical weights; [2,2,3,5] contains two crates weighing 2 but only one weighing 3. Which Python loop preserves each distinct item?',
      before: 'nums = [2,2,3,5]', correct: 'scan-items',
      choices: [
        ['scan-unique', 'for value in set(nums):', 'Deduplicating weights loses one of the two physical crates. The reachable sums set can deduplicate totals, not the input items.', 'scan = 2,3,5 (one crate lost)'],
        ['scan-items', 'for value in nums:', 'Yes. The two equal weights are separate items and each gets one update. The next card ensures an item is never used twice during its own update.', 'scan = 2, 2, 3, 5'],
        ['scan-range', 'for value in range(len(nums)):', 'That loops through indices 0,1,2,3, which are not the crate weights. A loop using indices would need to read nums[index].', 'scan = 0,1,2,3 (indices)'],
      ],
    },
    {
      id: 'snapshot', title: 'Create new sums from the old set before merging',
      question: 'The two weight-2 crates give {0,2,4}. The next crate weighs 3, target=6. Which update builds a separate set using only sums that existed before this crate?',
      before: 'reachable = {0,2,4}; value = 3; target = 6', correct: 'snapshot-sums',
      choices: [
        ['reuse-item', '    for subtotal in range(target + 1):\n        if subtotal in reachable and subtotal + value <= target:\n            reachable.add(subtotal + value)', 'An ascending scan reuses the same crate: 0 creates 3, then that new 3 creates 6. There is only one crate of weight 3. This is an unbounded update, not a one-use subset update.', '3 + 3 = 6 (same crate reused)'],
        ['snapshot-sums', '    new_totals = {subtotal + value for subtotal in reachable\n                  if subtotal + value <= target}', 'Yes. The original set stays unchanged while the comprehension builds a separate set. From 0 and 2 we get 3 and 5. Since all weights are positive, a sum above target can never shrink back to target; the cap is safe.', 'new_totals = {3,5}; old reachable unchanged'],
        ['add-alone', '    new_totals = {value}', 'This includes only the crate by itself and misses valid combinations with previously processed crates, such as 2+3=5.', 'new_totals = {3} (missing 5)'],
      ],
    },
    {
      id: 'merge', title: 'Keep both old sums and newly achievable sums',
      question: 'The old sums are {0,2,4} and the new sums are {3,5}. Which Python operation keeps all possibilities, including those that skip this crate?',
      before: 'reachable = {0,2,4}; new_totals = {3,5}', correct: 'merge-union',
      choices: [
        ['merge-replace', '    reachable = new_totals', 'That loses every possibility that skips the current crate. We need both including and excluding choices.', 'reachable = {3,5} (lost old sums)'],
        ['merge-union', '    reachable |= new_totals', 'Yes. Set union keeps old and new sums. Only after building the separate set do we mutate reachable. Equal totals merge automatically without losing a physical crate.', 'reachable = {0,2,3,4,5}'],
        ['merge-intersect', '    reachable &= new_totals', 'Intersection keeps only sums present in both sets, discarding legal possibilities from either choice alone.', 'reachable = set() (no overlap)'],
      ],
    },
    {
      id: 'finish', title: 'Check membership in the final set',
      question: 'The first shipment [2,2,3,5] cannot reach target 6; [1,5,11,5] can reach target 11. Which expression returns the required Boolean?',
      before: 'A: target=6, reachable={0,2,3,4,5}; B: target=11, 11 is reachable', correct: 'return-membership',
      choices: [
        ['return-count', 'return len(reachable) == target', 'The number of reachable totals tells us how many sums are possible, not whether the particular target is possible.', 'counts set entries (wrong question)'],
        ['return-bool', 'return bool(reachable)', 'This is always true because the seed 0 is reachable, even when the target is missing.', 'A: True (wrong)'],
        ['return-membership', 'return target in reachable', 'Yes. A is false, B is true. For positive weights and integer target T, at most T+1 sums are stored, giving O(n(T+1)) time and O(T+1) auxiliary space (the usual O(nT)/O(T) for T≥1). Empty input, if given, reaches 0 with two empty groups.', 'A: False; B: True; empty → True'],
      ],
    },
  ], true);

  const minPathBrief = {
    id: 'min-path-sum', title: 'Minimum Path Sum',
    prompt: 'A city survey team crosses a rectangular grid of street costs from the top-left to the bottom-right, moving only right or down. Count the cost of every visited cell, including both ends. How can you find the cheapest route without listing every route?',
    correct: 'cheapest-prefix',
    choices: [
      ['raw-cheapest', 'Always move to the cheaper neighboring cell', 'A locally cheap cell can lead to a costly suffix. The full path cost matters, not just the next street weight.'],
      ['cheapest-prefix', 'Keep the cheapest accumulated cost to each cell', 'Right. A route enters from above or from the left. Keep the cheaper accumulated total, then add the current cell weight once. One rolling row is enough.'],
      ['count-routes', 'Add the number of routes from above and left', 'That solves Unique Paths, which counts routes rather than comparing their costs. Here minimize the sum of visited cell weights.'],
    ],
  };
  const minPathOps = operations([
    {
      id: 'init', title: 'Create one cost slot per column',
      question: 'The grid has 2 rows and 3 columns. Initially, no actual cell has been reached. Which Python list reserves one slot per column with an unreachable sentinel?',
      before: 'grid = [[1,2,3],[4,5,6]]', correct: 'init-inf',
      choices: [
        ['init-zero', 'costs = [0] * len(grid[0])', 'Zero for every column makes nonexistent routes from above look free. Only the virtual predecessor of the start should be zero.', 'costs = [0,0,0] (free nonexistent routes)'],
        ['init-inf', 'costs = [float("inf")] * len(grid[0])', 'Yes. Positive infinity prevents an absent route from winning the minimum. The list has one slot for each of the three columns.', 'costs = [inf,inf,inf]'],
        ['init-height', 'costs = [float("inf")] * len(grid)', 'len(grid) is the number of rows, not columns. The rectangular example needs three slots, not two.', 'costs = [inf,inf] (wrong width)'],
      ],
    },
    {
      id: 'seed', title: 'Give only the virtual starting predecessor zero cost',
      question: 'The top-left cell costs 1. Before reading its weight, which Python assignment allows that first cell to be reached without inventing a route elsewhere?',
      before: 'costs = [inf,inf,inf]; grid[0][0] = 1', correct: 'seed-start',
      choices: [
        ['seed-weight', 'costs[0] = grid[0][0]', 'The recurrence will add the cell weight later. Seeding with 1 would count the top-left weight twice.', 'virtual predecessor = 1 (double count)'],
        ['seed-start', 'costs[0] = 0', 'Yes. This is the zero-cost virtual predecessor of the top-left cell, not the cost of the cell itself. Its weight gets added during the first update.', 'costs = [0,inf,inf]'],
        ['seed-last', 'costs[-1] = 0', 'That creates a free route into the last column rather than into the top-left square.', 'costs = [inf,inf,0]'],
      ],
    },
    {
      id: 'rows', title: 'Visit physical rows from top to bottom',
      question: 'The rolling list must represent the previous physical row before the next scan. Which outer Python loop starts with the top row and advances downward?',
      before: 'grid = [[1,2,3],[4,5,6]]', correct: 'scan-rows',
      choices: [
        ['rows-reverse', 'for row in reversed(grid):', 'Scanning from the bottom would use the wrong boundary and predecessors. A bottom-up algorithm needs a different recurrence and destination seed.', 'first row read is [4,5,6]'],
        ['rows-skip', 'for row in grid[1:]:', 'The top row has not been computed yet; all of its weights must pass through the recurrence.', 'top row skipped'],
        ['scan-rows', 'for row in grid:', 'Yes. When a row finishes, its costs become the above values for the following row.', 'scan [1,2,3], then [4,5,6]'],
      ],
    },
    {
      id: 'cols', title: 'Read each column index and its weight left to right',
      question: 'The current physical row is [0,5,1]. Which Python loop visits its columns in order and provides both the column index and cell weight?',
      before: 'row = [0,5,1]', correct: 'enumerate-cells',
      choices: [
        ['reverse-cells', '    for col, weight in reversed(list(enumerate(row))):', 'This recurrence needs the newly updated left neighbor. A right-to-left scan would read a stale left slot.', 'col order = 2,1,0 (wrong)'],
        ['enumerate-cells', '    for col, weight in enumerate(row):', 'Yes. enumerate provides (0,0), (1,5), (2,1), in left-to-right order. The current slot and already-updated left slot have the intended meanings.', 'col order = 0,1,2; weights = 0,5,1'],
        ['sorted-cells', '    for col, weight in enumerate(sorted(row)):', 'Sorting moves street weights to different physical coordinates. The actual grid geometry must stay unchanged.', 'row order becomes [0,1,5] (wrong)'],
      ],
    },
    {
      id: 'above', title: 'Read the old rolling cost at this column',
      question: 'In the bottom row of [[1,8,9],[2,1,4],[0,5,1]], column zero has been updated to 3. The old cost above column one is still 4. Which expression reads that accumulated cost?',
      before: 'costs = [3,4,8]; col = 1; weight = 5', correct: 'old-above',
      choices: [
        ['above-left', '        above = costs[col - 1]', 'Column zero has already been updated for this row. That is the left neighbor, not above.', 'above = 3 (actually left)'],
        ['old-above', '        above = costs[col]', 'Yes. Until the current slot is overwritten, costs[col] holds the cheapest route total to the cell above.', 'above = 4'],
        ['above-weight', '        above = weight', 'The current cell weight is 5, not the accumulated total to a predecessor.', 'above = 5 (current raw weight)'],
      ],
    },
    {
      id: 'left', title: 'Read the updated left cost and block an absent left neighbor',
      question: 'At bottom-row column one, the cell to the left weighs 0, but the cheapest path reaching it costs 3. Which Python operation obtains the correct left route total and handles column zero?',
      before: 'row = [0,5,1]; costs = [3,4,8]; col = 1', correct: 'new-left',
      choices: [
        ['raw-left', '        left = row[col - 1] if col else float("inf")', 'The raw neighbor weight 0 is not its path total 3. Comparing raw cell weights would ignore the cost of reaching them.', 'left = 0 (raw weight, wrong)'],
        ['wrap-left', '        left = costs[col - 1]', 'At col=0, Python index -1 wraps to the last column. That creates a route from a nonexistent left neighbor.', 'col=0 accidentally reads costs[-1]'],
        ['new-left', '        left = costs[col - 1] if col else float("inf")', 'Yes. The previous slot was just updated in this row, so it holds the accumulated left cost. At col=0 there is no left neighbor; infinity blocks it.', 'left = 3; col=0 → inf'],
      ],
    },
    {
      id: 'combine', title: 'Add this cell weight to the cheaper complete prefix',
      question: 'Above costs 4, left costs 3, and this cell costs 5. Which update computes the cheapest complete route into this cell?',
      before: 'above = 4; left = 3; weight = 5; col = 1', correct: 'add-minimum',
      choices: [
        ['skip-weight', '        costs[col] = min(above, left)', 'This would omit the weight of the current cell, which every route into it must pay.', 'costs[col] = 3 (missing weight)'],
        ['add-minimum', '        costs[col] = weight + min(above, left)', 'Yes. Choose the cheaper accumulated prefix (3), then pay the current cell once (5), giving 8.', 'costs = [3,8,8]'],
        ['sum-both', '        costs[col] = weight + above + left', 'A single route enters from one predecessor, not both. Adding both overcounts the cost.', 'costs[col] = 12 (two prefixes)'],
      ],
    },
    {
      id: 'finish', title: 'Return the bottom-right total',
      question: 'The last row now has accumulated costs [3,8,9]. Which return gives the requested destination cost? On a single row or column, there is only one legal route.',
      before: 'costs = [3,8,9]; grid = [[0],[2],[0]] would end at 2', correct: 'return-last',
      choices: [
        ['return-min', 'return min(costs)', 'That returns the cheapest cell anywhere in the bottom row (3). The destination is specifically the last column.', 'returns 3 (wrong endpoint)'],
        ['return-sum', 'return sum(costs)', 'The slots are alternative accumulated totals to different destinations, not pieces to add together.', 'returns 20 (wrong total)'],
        ['return-last', 'return costs[-1]', 'Yes. The last slot is the bottom-right total, 9. A one-row or one-column grid accumulates every weight on its sole route, including zeros. For R rows and C columns, O(R·C) time and O(C) auxiliary space.', 'returns 9; [[0],[2],[0]] → 2'],
      ],
    },
  ], true);

  const orangesBrief = {
    id: 'rotting-oranges', title: 'Rotting Oranges',
    prompt: 'The city produce depot stores empty slots (0), fresh oranges (1) and rotten oranges (2). Every minute, all currently rotten oranges spread to adjacent fresh oranges (up, down, left, right). How can we count the total minutes or detect an unreachable fresh orange?',
    correct: 'simultaneous-waves',
    choices: [
      ['single-source', 'Start with just one rotten orange and spread from it', 'Other initially rotten oranges spread at the same time, including in disjoint areas. Starting from one can give too many minutes or miss reachable fruit.'],
      ['simultaneous-waves', 'Put every rotten orange in a queue, then process one wave per minute', 'Right. Multi-source breadth-first search advances all initial sources simultaneously. Newly infected oranges wait until the next minute to spread.'],
      ['depth-first', 'Follow each infection chain to the end before processing other fruit', 'That ignores the shared clock. Infection chains run in parallel, not to completion one at a time. A FIFO queue separates the current and next waves.'],
    ],
  };
  const orangesOps = operations([
    {
      id: 'setup', title: 'Initialize a FIFO queue and count of fresh oranges',
      question: 'Which Python setup gives an efficient first-in-first-out queue and starts the fresh count at zero before scanning?',
      before: 'No grid cells scanned yet', correct: 'init-deque',
      choices: [
        ['init-stack', 'ready = []\nfresh = 0', 'A list can be used for a stack, but the BFS operations here need deque.popleft() for O(1) removal from the front. A plain list has no popleft method.', 'list has no popleft'],
        ['init-deque', 'from collections import deque\nready = deque()\nfresh = 0', 'Yes. deque.append puts new cells at the back and deque.popleft removes older cells at the front in constant time. Count fresh oranges during initialization.', 'ready = deque([]); fresh = 0'],
        ['init-set', 'ready = set()\nfresh = 0', 'A set does not preserve FIFO order and has no append or popleft. The queue needs coordinates in wave order.', 'unordered set (wrong queue)'],
      ],
    },
    {
      id: 'scan', title: 'Read every cell with both coordinates',
      question: 'In grid [[2,1,0],[1,0,2]], which Python loops enumerate all row and column indices together with their values?',
      before: 'grid has 2 rows and 3 columns', correct: 'scan-grid',
      choices: [
        ['scan-row-only', 'for y, line in enumerate(grid):\n    for x, cell in enumerate(grid[0]):', 'The inner loop would always scan row zero, missing rotten and fresh cells from later rows.', 'second row repeats first row'],
        ['scan-grid', 'for y, line in enumerate(grid):\n    for x, cell in enumerate(line):', 'Yes. Each row is scanned once, and each cell contributes its own coordinates and value. Empty slots are still observed, but not queued.', 'visits (0,0)…(1,2)'],
        ['scan-transposed', 'for y, line in enumerate(grid):\n    for x, cell in enumerate(reversed(line)):', 'Reversing cell values associates them with the wrong coordinates unless the indices are also transformed. We need actual physical positions.', 'row values mapped to wrong columns'],
      ],
    },
    {
      id: 'seed', title: 'Seed every rotten source and count all fresh cells',
      question: 'The grid [[2,1,0],[1,0,2]] contains rotten oranges at (0,0) and (1,2). Which initialization puts both in the minute-zero queue and counts the two fresh oranges?',
      before: 'ready initially empty; fresh = 0', correct: 'seed-sources',
      choices: [
        ['seed-one', '        if cell == 2 and not ready:\n            ready.append((y, x))\n        elif cell == 1:\n            fresh += 1', 'That seeds only the first source. In [2,1,1,1,1,1,2], the two ends must spread simultaneously to finish in three minutes.', 'ready = [(0,0)] (missing second source)'],
        ['seed-fresh', '        if cell == 1:\n            ready.append((y, x))\n        elif cell == 2:\n            fresh += 1', 'Fresh oranges cannot infect neighbors until they become rotten. This reverses the queue and count roles.', 'queues fresh oranges (wrong)'],
        ['seed-sources', '        if cell == 2:\n            ready.append((y, x))\n        elif cell == 1:\n            fresh += 1', 'Yes. Both initially rotten oranges enter before the clock starts. Empty slots (0) do neither, and fresh counts each uninfected fruit once.', 'ready = [(0,0),(1,2)]; fresh = 2'],
      ],
    },
    {
      id: 'clock', title: 'Advance the clock only when fresh fruit and a frontier remain',
      question: 'If there are no fresh oranges initially (even if some rotten oranges are queued), the answer is zero. Which Python condition starts successive minutes only when spread can still matter?',
      before: 'minutes = 0; ready may be nonempty; fresh may be 0', correct: 'clock-fresh',
      choices: [
        ['clock-ready', 'minutes = 0\nwhile ready:\n    minutes += 1', 'A remaining rotten queue alone does not mean another minute is needed. A grid [[0,2]] already has no fresh fruit, so it must return zero.', 'counts an unnecessary minute'],
        ['clock-fresh', 'minutes = 0\nwhile ready and fresh:\n    minutes += 1', 'Yes. Each outer iteration represents one minute, and it is needed only while both the frontier and fresh fruit remain. A positive fresh count with an empty frontier will be impossible.', 'no fresh → 0 iterations'],
        ['clock-fresh-only', 'minutes = 0\nwhile fresh:\n    minutes += 1', 'If the queue empties while a fresh orange is isolated, this keeps looping without any way to make progress.', 'unreachable fruit can loop forever'],
      ],
    },
    {
      id: 'wave', title: 'Freeze the number of cells belonging to this minute',
      question: 'The row [2,1,1] starts with one source. During minute one it can infect the next cell, but that cell cannot infect the far cell until minute two. Which Python loop processes exactly the queue size at the start of the current minute?',
      before: 'ready = [(0,0)]; fresh = 2; minutes = 1', correct: 'fixed-wave',
      choices: [
        ['unbounded-wave', '    while ready:\n        y, x = ready.popleft()', 'An inner while consumes newly appended cells immediately, so the full chain could spread in the same minute. The two fresh cells in [2,1,1] need two minutes.', 'same-minute chain (wrong)'],
        ['lifo-wave', '    for _ in range(len(ready)):\n        y, x = ready.pop()', 'Removing from the back lets a newly appended cell jump ahead of another existing source in this wave. Maintain first-in-first-out ordering.', 'newer cells may jump the frontier'],
        ['fixed-wave', '    for _ in range(len(ready)):\n        y, x = ready.popleft()', 'Yes. range(len(ready)) is evaluated once when the loop begins. New cells append behind those already waiting, so they are processed only on the next outer iteration.', 'minute one consumes one original source'],
      ],
    },
    {
      id: 'neighbors', title: 'Visit only four orthogonal neighboring positions',
      question: 'A rotten orange at (1,1) can infect cells above, below, left and right. Which Python loop generates exactly those coordinates from the current position?',
      before: 'y = 1; x = 1', correct: 'orthogonal',
      choices: [
        ['diagonal', '        for dy, dx in ((-1,-1),(-1,1),(1,-1),(1,1)):\n            row, col = y + dy, x + dx', 'Those are diagonals, which cannot spread infection under the stated rule. In [[2,0],[0,1]], the fresh orange remains unreachable.', 'diagonal spread (not allowed)'],
        ['orthogonal', '        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):\n            row, col = y + dy, x + dx', 'Yes. Exactly one coordinate changes by one. The next step checks whether each candidate actually exists in the grid.', 'neighbors = (0,1),(2,1),(1,0),(1,2)'],
        ['absolute', '        for row, col in ((-1,0),(1,0),(0,-1),(0,1)):\n            pass', 'Those are offsets, not neighbors of the current (1,1). Add each offset to the current coordinates.', 'neighbors stuck near (0,0)'],
      ],
    },
    {
      id: 'bounds', title: 'Check row bounds before indexing that row',
      question: 'A candidate from the first row may have row = -1. Python accepts negative indices, so which check prevents wrapping and also verifies the column exists?',
      before: 'row = -1; col = 0; grid = [[2,1],[1,0]]', correct: 'fresh-bounds',
      choices: [
        ['negative-wrap', '            inside = row < len(grid) and col < len(grid[row])', 'This omits lower bounds. Python grid[-1] accesses the last row, which would allow infection to wrap around the map.', 'inside = True for row=-1 (wrong)'],
        ['fresh-bounds', '            inside = (0 <= row < len(grid)\n                      and 0 <= col < len(grid[row]))', 'Yes. Python and short-circuits, so grid[row] is indexed only after confirming the row exists; both negative and past-edge coordinates are excluded.', 'inside = False'],
        ['swap-bounds', '            inside = 0 <= col < len(grid) and 0 <= row < len(grid[0])', 'Rows and columns are swapped. A grid may be rectangular rather than square, so these are not the real coordinate bounds.', 'checks against wrong dimensions'],
      ],
    },
    {
      id: 'infect', title: 'Mark a fresh orange before it enters the next wave',
      question: 'In [2,1,2], both sources can see the middle fresh cell during the same minute. Which Python action infects it once so the other source cannot enqueue or count it again?',
      before: 'grid = [[2,1,2]]; row=0; col=1; fresh=1; inside=True', correct: 'mark-enqueue',
      choices: [
        ['queue-before-mark', '            if inside and grid[row][col] == 1:\n                fresh -= 1\n                ready.append((row, col))', 'It stays marked fresh, so the second source can also decrement the count and enqueue it. Mark it rotten immediately when discovered, before another source checks it.', 'same cell queued twice; fresh can become -1'],
        ['mark-enqueue', '            if inside and grid[row][col] == 1:\n                grid[row][col] = 2\n                fresh -= 1\n                ready.append((row, col))', 'Yes. Only fresh cells qualify. Marking before enqueue means the second source sees 2 and skips it. The fresh count changes once, and the new orange waits for the next wave.', 'grid = [[2,2,2]]; fresh = 0; one enqueue'],
        ['queue-empty', '            if inside and grid[row][col] != 2:\n                grid[row][col] = 2\n                fresh -= 1\n                ready.append((row, col))', 'This also infects empty slots (0), which are not oranges. Empty slots must block spread and must not change the fresh count.', 'empty slots incorrectly infected'],
      ],
    },
    {
      id: 'finish', title: 'Return elapsed time only if no fresh orange remains',
      question: 'If the queue is empty but one fresh orange remains, what should the function return? When no fresh orange remains, return the number of elapsed minutes, including zero for an empty or already finished grid.',
      before: 'A: minutes=2, fresh=1; B: minutes=3, fresh=0', correct: 'return-time',
      choices: [
        ['always-time', 'return minutes', 'A finite elapsed time does not prove success. A fresh orange can be isolated behind empty slots, so return -1 if any remain.', 'A: 2 (wrong); B: 3'],
        ['return-time', 'return minutes if fresh == 0 else -1', 'Yes. A is unreachable and returns -1; B returns 3. No initial fresh fruit, including empty input, returns 0. Each cell is scanned once and enqueued at most once: O(rows·cols) time and O(rows·cols) queue space for a rectangular grid.', 'A: -1; B: 3; empty → 0'],
        ['return-fresh', 'return fresh', 'This returns the number of oranges still fresh, not elapsed minutes or the required impossible marker.', 'A: 1; B: 0 (wrong result type of count)'],
      ],
    },
  ], true);

  const meetingBrief = {
    id: 'meeting-rooms', title: 'Meeting Rooms',
    prompt: 'The city hall clerk has one calendar and several bookings [start, end] with start before end. Can every meeting fit without a conflict? A new meeting may start exactly when the previous one ends. The bookings are not necessarily in time order.',
    correct: 'sorted-neighbors',
    choices: [
      ['duration-sort', 'Sort by duration, then compare nearby bookings', 'Short and long bookings can conflict regardless of their duration. Sorting by length does not place simultaneous meetings next to each other.'],
      ['sorted-neighbors', 'Sort by start time, then check consecutive meetings', 'Right. Once sorted by start, any conflict must be detected at adjacent meetings. A strict overlap means the later start falls before the previous end.'],
      ['count-times', 'Count only the number of meetings at each start time', 'Different start times can still overlap, such as [1,5] and [3,4]. Check time ranges, not just exact starts.'],
    ],
  };
  const meetingOps = operations([
    {
      id: 'sort', title: 'Order meetings without modifying the input',
      question: 'The clerk receives [[7,10],[2,4]]. Which Python operation puts the earliest start first while retaining the original booking list?',
      before: 'intervals = [[7,10],[2,4]]', correct: 'sorted-copy',
      choices: [
        ['sort-none', 'ordered = intervals.sort()', 'list.sort() updates the original list in place and returns None. We need an iterable ordered list while preserving the caller’s bookings.', 'ordered = None; input changed'],
        ['sorted-copy', 'ordered = sorted(intervals)', 'Yes. Python compares each two-item list lexicographically, first by start and then by end in a tie. sorted returns a new list.', 'ordered = [[2,4],[7,10]]'],
        ['reverse-input', 'ordered = intervals[::-1]', 'Reversing happens to work on this pair but is not sorting. A general unsorted calendar may still be out of order.', 'reverses only; no sorting guarantee'],
      ],
    },
    {
      id: 'scan', title: 'Visit each adjacent pair',
      question: 'With three sorted meetings, which loop gives indices 1 and 2, so ordered[i-1] is the previous meeting and ordered[i] is the next? Empty or single-meeting calendars need no pair checks.',
      before: 'ordered = [[0,2],[2,5],[4,6]]; n = 3', correct: 'adjacent-range',
      choices: [
        ['wrap-first', 'for i in range(len(ordered)):', 'At i=0, ordered[i-1] means ordered[-1], which wraps to the last meeting. This compares an unrelated pair.', 'i = 0 compares last with first'],
        ['adjacent-range', 'for i in range(1, len(ordered)):', 'Yes. Starting at 1 and stopping before len checks each neighbor exactly once. Empty and single-meeting calendars skip the loop entirely.', 'i = 1, 2; empty/single → no checks'],
        ['skip-last', 'for i in range(1, len(ordered)-1):', 'The stop is exclusive. This omits i=2, where [2,5] and [4,6] overlap.', 'i = 1 only; misses final pair'],
      ],
    },
    {
      id: 'endpoints', title: 'Read previous end and next start',
      question: 'For ordered = [[0,30],[5,10],[15,20]] and i=1, which endpoints reveal whether the next meeting begins before the preceding one ends?',
      before: 'previous = [0,30]; next = [5,10]', correct: 'read-endpoints',
      choices: [
        ['only-starts', '    previous_end = ordered[i-1][0]\n    next_start = ordered[i][0]', 'The previous start 0 says nothing about when its room becomes available. A long meeting may still be running.', 'previous_end = 0 (wrong); next_start = 5'],
        ['both-ends', '    previous_end = ordered[i-1][1]\n    next_start = ordered[i][1]', 'The next end 10 is not its arrival time. Comparing end times can miss a later-starting meeting that finishes after the previous one.', 'previous_end = 30; next_start = 10 (wrong)'],
        ['read-endpoints', '    previous_end = ordered[i-1][1]\n    next_start = ordered[i][0]', 'Yes. Index 1 is the previous end 30; index 0 is the next start 5. A later meeting nested inside a longer one is still a conflict.', 'previous_end = 30; next_start = 5'],
      ],
    },
    {
      id: 'overlap', title: 'Touching endpoints do not overlap',
      question: 'Previous meeting [0,2] ends at 2; the next [2,5] starts at 2. Which test identifies only genuine overlaps? Compare with [2,5] followed by [4,6].',
      before: 'A: previous_end=2, next_start=2; B: previous_end=5, next_start=4', correct: 'strict-overlap',
      choices: [
        ['touch-reject', '    if next_start <= previous_end:', 'This incorrectly treats equality as overlap. At time 2 one meeting ends and the other begins, so both fit.', 'A: True (wrong); B: True'],
        ['strict-overlap', '    if next_start < previous_end:', 'Yes. Equality leaves no overlap. But 4 < 5 detects a real clash in B.', 'A: False (touching); B: True (conflict)'],
        ['reverse-overlap', '    if next_start > previous_end:', 'A later start strictly after the previous end is a gap, not a conflict. This reverses the condition.', 'A: False; B: False (missed clash)'],
      ],
    },
    {
      id: 'reject', title: 'Reject a conflict immediately',
      question: 'The current pair [2,5], [4,6] overlaps. Can any remaining booking make these meetings both attendable? Which statement belongs inside the overlap branch?',
      before: 'next_start = 4; previous_end = 5; overlap is True', correct: 'reject-inside',
      choices: [
        ['skip-conflict', '        continue', 'That ignores a real conflict and may eventually accept a calendar that cannot fit.', 'skips known conflict (wrong)'],
        ['reject-inside', '        return False', 'Yes. A single overlap means the person cannot attend every meeting; immediately return False.', 'returns False'],
        ['accept-conflict', '        return True', 'True means every meeting is compatible. We have already identified two incompatible meetings.', 'returns True (wrong)'],
      ],
    },
    {
      id: 'finish', title: 'Accept only after all pairs pass',
      question: 'In [[0,2],[2,5],[4,6]], the first pair fits but the second overlaps. Which return is correctly positioned after every successful comparison? What should empty and single-meeting calendars return?',
      before: 'No rejection so far; the loop must finish before success', correct: 'accept-after',
      choices: [
        ['accept-early', '    return True', 'Inside the loop, this would accept after the first non-overlapping pair and miss a later conflict. Empty and single-meeting inputs would fall through without a Boolean.', 'returns early; empty → None'],
        ['accept-after', 'return True', 'Yes. Return True outside the loop only after no pair conflicts; empty and single-meeting schedules fit. For n meetings, sorting is O(n log n) time and scanning O(n); the sorted copy needs O(n) auxiliary space.', 'all pairs clear → True; empty/single → True'],
        ['reject-all', 'return False', 'If every pair fits, the entire start-ordered schedule fits. Returning False would reject perfectly valid meetings.', 'all clear → False (wrong)'],
      ],
    },
  ], true);

  const kthBrief = {
    id: 'kth-largest', title: 'Kth Largest Element',
    prompt: 'The city dispatch desk receives delivery scores one by one. It needs the kth highest score (ties count as separate deliveries), with 1 ≤ k ≤ number of scores. Which small collection can keep just the strongest k candidates without sorting everything?',
    correct: 'retain-largest',
    choices: [
      ['remove-largest', 'Keep k candidates by repeatedly removing the largest', 'Removing the largest keeps the weakest scores rather than the desired strongest ones.'],
      ['retain-largest', 'Keep k candidates in a min-heap; remove the smallest when over capacity', 'Right. Python heapq exposes the smallest retained value. Once the heap holds the strongest k values, that smallest one is exactly kth largest.'],
      ['unique-values', 'Put scores in a set so repeated values only count once', 'Tied deliveries occupy separate ranks. A set would lose duplicates and change the requested answer.'],
    ],
  };
  const kthOps = operations([
    {
      id: 'import', title: 'Import the Python min-heap operations',
      question: 'Which Python import lets you call heapq.heappush and heapq.heappop on a list?',
      before: 'No heap operations imported', correct: 'import-heapq',
      choices: [
        ['import-queue', 'import queue', 'queue.PriorityQueue uses a different class and interface. It does not provide the heapq functions this approach calls.', 'heapq name not defined'],
        ['import-heapq', 'import heapq', 'Yes. heapq maintains a min-heap on an ordinary Python list; heappush inserts and heappop removes the minimum.', 'heapq.heappush and heapq.heappop available'],
        ['import-math', 'import math', 'math supplies numerical functions, not heap operations.', 'heapq name not defined'],
      ],
    },
    {
      id: 'initialize', title: 'Start with no invented candidates',
      question: 'nums = [-4,-9], k = 1. Which list initialization ensures that no fabricated score can outrank these negative values?',
      before: 'No scores read; k = 1', correct: 'empty-list',
      choices: [
        ['fake-zeros', 'heap = [0] * k', 'A zero is greater than both actual scores -4 and -9. Inserting invented zeros can leave 0 as the answer even though it was not in the input.', 'heap = [0] (fake score)'],
        ['empty-list', 'heap = []', 'Yes. The heap starts empty; every candidate must come from the input. Empty lists already satisfy the heap invariant.', 'heap = []'],
        ['dict-heap', 'heap = {}', 'heapq expects a list with indexed storage, not a dictionary.', 'heap is a dict; heappush raises TypeError'],
      ],
    },
    {
      id: 'scan', title: 'Count every input value, including ties',
      question: 'For nums = [-2,-2,-5], k = 2, which loop preserves the two separate deliveries scored -2?',
      before: 'nums = [-2,-2,-5]', correct: 'scan-original',
      choices: [
        ['deduplicate', 'for value in set(nums):', 'A set drops a duplicate -2, incorrectly making -5 the second-ranked value.', 'visits only -2 and -5 (wrong)'],
        ['scan-original', 'for value in nums:', 'Yes. Each input value is considered once, including duplicates. The top two values can both be -2.', 'visits -2, -2, -5'],
        ['scan-index', 'for value in range(len(nums)):', 'range yields indices 0, 1, 2, not the scores. Use the actual numbers.', 'visits 0, 1, 2 (wrong)'],
      ],
    },
    {
      id: 'push', title: 'Push the value and maintain the heap invariant',
      question: 'heap = [2,5] and value = 1. Which operation makes 1 the root while retaining every current candidate until the next capacity check?',
      before: 'heap = [2,5]; value = 1', correct: 'push-value',
      choices: [
        ['plain-append', '    heap.append(value)', 'append simply places 1 at the tail. The root remains 2 even though 1 is smaller, breaking the heap invariant.', 'heap = [2,5,1]; root = 2 (wrong)'],
        ['negative-push', '    heapq.heappush(heap, -value)', 'Negating is useful to simulate a max-heap, as in K Closest. Here we need the original minimum so we can remove the weakest candidate.', 'heap gets -1 (wrong score)'],
        ['push-value', '    heapq.heappush(heap, value)', 'Yes. heappush maintains the min-heap order. All three actual scores remain, and the smallest is now the root.', 'heap[0] = 1; len(heap) = 3'],
      ],
    },
    {
      id: 'capacity', title: 'Trim only when more than k values are retained',
      question: 'k = 2. Right after reading scores 5 and 3, the heap has two values. Which condition preserves both and removes a candidate only when a third arrives?',
      before: 'heap = [3,5]; k = 2; len(heap) = 2', correct: 'strict-cap',
      choices: [
        ['pop-at-k', '    if len(heap) >= k:', 'At size exactly k this prematurely removes the second candidate. The heap would retain at most k-1 scores and k=1 could leave it empty.', 'True at size 2 (wrong)'],
        ['strict-cap', '    if len(heap) > k:', 'Yes. Exactly k candidates is fine. Only size k+1 needs one removal, returning the heap to size k.', 'False at size 2; True at size 3'],
        ['pop-before-k', '    if len(heap) < k:', 'This removes scores before the heap is full and fails to trim when the heap becomes too large.', 'False at size 2; False at size 3 (wrong)'],
      ],
    },
    {
      id: 'discard', title: 'Remove the smallest candidate, not the last list item',
      question: 'k = 2; after adding 1 the heap is [1,5,2]. Which operation removes the weakest score and leaves the two largest, 5 and 2?',
      before: 'heap = [1,5,2]; k = 2', correct: 'pop-smallest',
      choices: [
        ['tail-pop', '        heap.pop()', 'list.pop() removes the last item, 2. It keeps the weakest 1 and discards a score we actually need.', 'keeps [1,5] (wrong)'],
        ['peek-only', '        heap[0]', 'Reading the root does not remove it. The heap stays too large and incorrectly retains 1.', 'still keeps all three'],
        ['pop-smallest', '        heapq.heappop(heap)', 'Yes. heappop removes the minimum and repairs the heap. The two largest remain; the lower of those two is the second largest.', 'removes 1; heap = [2,5]'],
      ],
    },
    {
      id: 'finish', title: 'Return the root of the retained top-k heap',
      question: 'After all input, k = 2 and heap = [2,5]. Which return gives the kth largest value? What about k=1, k=n, and tied negative scores?',
      before: 'heap = [2,5]; k = 2; [-2,-2,-5], k=2 → ? ', correct: 'return-root',
      choices: [
        ['return-max', 'return max(heap)', 'That returns the largest overall, 5, rather than the second largest. Only k=1 would happen to work.', 'returns 5 (wrong rank)'],
        ['return-tail', 'return heap[-1]', 'A heap is not a sorted list, so its final element need not have any particular rank.', 'returns 5 (wrong rank)'],
        ['return-root', 'return heap[0]', 'Yes. The smallest of the retained k largest is kth largest: 2. Ties count separately, so [-2,-2,-5], k=2 returns -2. For k=1 the root is the maximum; for k=n it is the minimum. With valid k, time is O(n log k) for k≥2 (O(n) for k=1), auxiliary space O(k).', 'returns 2; duplicate negative example → -2'],
      ],
    },
  ], true);

  const comboBrief = {
    id: 'combination-sum', title: 'Combination Sum',
    prompt: 'A city contractor needs an exact material order using distinct positive crate sizes. Each size may be reused any number of times, and input sizes need not be sorted. Return each unique combination, not different permutations of the same crates. Which search state fits?',
    correct: 'take-or-skip',
    choices: [
      ['each-once', 'Choose each size at most once, then advance', 'That cannot find [2,2] for target 4 with candidate 2. This problem allows reuse.'],
      ['take-or-skip', 'Track a candidate index and remaining target; take it again or skip forward', 'Right. A fixed index order makes each combination unique, even if the input is unsorted. Staying at an index allows reuse; moving forward ends choices of that size.'],
      ['restart-every-time', 'Try every candidate from the beginning after each choice', 'That generates different permutations of the same combination, such as [2,3] and [3,2]. Keep a monotonic index.'],
    ],
  };
  const comboOps = operations([
    {
      id: 'setup', title: 'Separate saved combinations from the active path',
      question: 'Which Python setup creates two independent empty lists, one for completed combinations and one mutable current choice path?',
      before: 'No crates chosen; no solutions saved', correct: 'empty-lists',
      choices: [
        ['alias-lists', 'out = path = []', 'Both names now refer to the same list. Editing the current path would edit the result list too.', 'out and path share one list (wrong)'],
        ['empty-lists', 'out, path = [], []', 'Yes. The completed results and the current mutable path are independent lists.', 'out = []; path = [] (separate lists)'],
        ['seed-result', 'out, path = [[]], []', 'An empty combination is only a solution when the remaining target is zero. Pre-seeding would add an invalid result for positive targets.', 'out = [[]] (premature answer)'],
      ],
    },
    {
      id: 'helper', title: 'Define recursive state: index and remaining target',
      question: 'The search is considering candidate 3 at index 1 after using one crate of size 2 toward target 7. Which helper signature keeps both the current position and the remaining amount?',
      before: 'candidates = [2,3,6]; i = 1; remaining = 5', correct: 'index-remaining',
      choices: [
        ['remaining-only', 'def dfs(remaining):', 'With no index, the helper cannot distinguish which candidate sizes have already been skipped and may restart permutations.', 'loses the next allowed index'],
        ['index-only', 'def dfs(i):', 'The helper needs to know whether the chosen sizes have met the target, overshot, or need more crates.', 'loses remaining target'],
        ['index-remaining', 'def dfs(i, remaining):', 'Yes. The index fixes which sizes may still be used; remaining is target minus the sum of the current path. The helper can reuse or skip the current value.', 'dfs(1, 5); path = [2]'],
      ],
    },
    {
      id: 'success', title: 'Save a copy when the remaining target is zero',
      question: 'The path is [2,2,3] and remaining = 0. The helper will later pop entries from path while exploring other branches. Which code records the solution without changing it later?',
      before: 'path = [2,2,3]; remaining = 0; out = []', correct: 'save-copy',
      choices: [
        ['save-alias', '    if remaining == 0:\n        out.append(path)\n        return', 'This stores a reference to the same mutable path. Backtracking changes that saved answer, possibly leaving it empty.', 'saved answer changes when path is popped'],
        ['save-copy', '    if remaining == 0:\n        out.append(path[:])\n        return', 'Yes. The slice creates a new list with the current values; later pop() calls do not change the saved combination. Check zero before the exhausted/negative guard.', 'out = [[2,2,3]] (independent copy)'],
        ['return-only', '    if remaining == 0:\n        return', 'This ends the successful branch but never adds its combination to out.', 'out remains [] (missing solution)'],
      ],
    },
    {
      id: 'stop', title: 'Stop only exhausted or overshot recursive branches',
      question: 'candidates = [9,2], remaining = 4, i = 0. The current 9 is too large, but later 2 is usable. Which guard lets the search skip 9 instead of incorrectly stopping this entire branch?',
      before: 'i = 0; candidates[i] = 9; remaining = 4', correct: 'exhausted-negative',
      choices: [
        ['stop-oversized', '    if i == len(candidates) or remaining < 0 or candidates[i] > remaining:\n        return', 'That extra condition is unsafe on unsorted input. It prevents reaching candidate 2, missing the valid [2,2] solution.', 'stops at 9; misses [2,2]'],
        ['exhausted-negative', '    if i == len(candidates) or remaining < 0:\n        return', 'Yes. If no indices remain, or the total overshot (all sizes are positive), this branch cannot succeed. At 9 with remaining 4, still allow the skip branch to reach 2.', 'guard = False; later skip can reach 2'],
        ['negative-only', '    if remaining < 0:\n        return', 'Without the exhausted-index check, a skipped final candidate can lead to candidates[len(candidates)], which is outside the list.', 'exhausted i can raise IndexError'],
      ],
    },
    {
      id: 'take-value', title: 'Append the actual candidate to the mutable path',
      question: 'candidates = [9,2], i = 1, path = [2]. Which Python lines record choosing one more crate of size 2?',
      before: 'path = [2]; i = 1; remaining = 2', correct: 'append-value',
      choices: [
        ['append-index', '    value = candidates[i]\n    path.append(i)', 'i is the position, not the crate size. The completed answer must contain actual numeric candidate values.', 'path = [2,1] (wrong size)'],
        ['append-value', '    value = candidates[i]\n    path.append(value)', 'Yes. Read the positive value once and append that actual candidate to the path, ready for the recursive take branch.', 'path = [2,2]; value = 2'],
        ['append-list', '    value = candidates[i]\n    path.append(candidates)', 'This appends the whole input list as one item instead of the chosen value.', 'path = [2,[9,2]] (wrong)'],
      ],
    },
    {
      id: 'reuse', title: 'Keep the same index when taking a reusable size',
      question: 'After taking the first 2 toward target 4, remaining = 2. Which recursive call keeps candidate 2 available so another copy may complete the combination?',
      before: 'candidates = [2,3]; i = 0; value = 2; remaining before take = 4; path = [2]', correct: 'reuse-index',
      choices: [
        ['advance-on-take', '    dfs(i + 1, remaining - value)', 'Advancing immediately makes each candidate usable only once. With [2,3], target 4, it misses [2,2].', 'dfs(1, 2); 2 cannot be reused'],
        ['reuse-index', '    dfs(i, remaining - value)', 'Yes. Stay at the same index and subtract the actual positive value. The next call can take another 2, then remaining reaches zero.', 'dfs(0, 2); 2 still available'],
        ['subtract-index', '    dfs(i, remaining - i)', 'Subtract the value, not its index. At i=0 this fails to reduce remaining and recursion cannot terminate on that take branch.', 'dfs(0, 4) (no progress)'],
      ],
    },
    {
      id: 'restore', title: 'Undo the last take before trying the skip branch',
      question: 'The take branch has just returned. At this frame, path = [2,3] includes the one candidate just appended (3). Which operation restores the earlier prefix [2]?',
      before: 'path = [2,3]; last appended value = 3', correct: 'pop-path',
      choices: [
        ['clear-all', '    path.clear()', 'Clearing erases the earlier prefix [2] as well. The parent frame still owns those choices.', 'path = [] (lost prefix)'],
        ['pop-path', '    path.pop()', 'Yes. Remove exactly the last value appended by this frame. Earlier choices are preserved so the skip branch starts from the right state.', 'path = [2]'],
        ['leave-choice', '    pass', 'Keeping 3 contaminates the skip branch: its remaining target would say 3 was not chosen while path still contains it.', 'path = [2,3] (wrong)'],
      ],
    },
    {
      id: 'skip', title: 'Advance one index without spending target',
      question: 'The take branch has been undone. At i=0 with remaining=4, which call tries combinations that skip size 2 entirely and start considering size 3 next?',
      before: 'candidates = [2,3]; i = 0; remaining = 4; path = []', correct: 'skip-next',
      choices: [
        ['skip-spends', '    dfs(i + 1, remaining - value)', 'Skipping does not append any value, so it must not subtract that value from the remaining amount.', 'dfs(1, 2) (wrong amount)'],
        ['skip-restart', '    dfs(0, remaining)', 'Restarting can revisit the same state indefinitely and permits permutations. Skip must make progress to the next index.', 'dfs(0, 4) (no progress)'],
        ['skip-next', '    dfs(i + 1, remaining)', 'Yes. Move forward one index with the same remaining target and restored path. Once skipped, earlier sizes cannot reappear later, preventing duplicate permutations.', 'dfs(1, 4); path unchanged'],
      ],
    },
    {
      id: 'finish', title: 'Start from the full target and return saved combinations',
      question: 'Which outer-function action explores all allowed choices starting at index 0, then returns the list of independent solutions rather than one temporary path?',
      before: 'candidates = [2,3,6,7]; target = 7; out = []; path = []', correct: 'start-return',
      choices: [
        ['start-next', 'dfs(1, target)\nreturn out', 'Starting at index 1 excludes candidate 2 entirely, so [2,2,3] would be missed.', 'misses [2,2,3]'],
        ['start-return', 'dfs(0, target)\nreturn out', 'Yes. Start at the first index with the full remaining amount and return all saved combinations. With n distinct positive sizes, smallest size m, and target T, depth is O(n + T/m) excluding results (plus one overshoot). Search can be exponential; copying each output adds its length.', 'out = [[2,2,3],[7]]'],
        ['return-path', 'dfs(0, target)\nreturn path', 'After all branches restore their choices, path is empty. The copied combinations are in out.', 'returns [] (wrong list)'],
      ],
    },
  ], true);

  const topKBrief = {
    id: 'top-k-frequent', title: 'Top K Frequent Elements',
    prompt: 'The city wants to stock the k most frequently requested supplies. A supply ID may appear many times; the output contains distinct IDs, not request counts. Which approach lets us retain the k most common IDs without sorting all requests?',
    correct: 'count-then-retain',
    choices: [
      ['largest-id', 'Keep the k largest supply IDs', 'A large ID may be rare. Frequency is the number of requests, not the numeric ID.'],
      ['count-then-retain', 'Count every ID, then keep a size-k min-heap ordered by count', 'Right. Count all requests first; then retain the k most frequent distinct values. A frequency bucket approach can also meet the linear-time target.'],
      ['first-k', 'Return the first k distinct IDs', 'An ID appearing near the end may be the most common. Read the whole list before selecting.'],
    ],
  };
  const topKOps = operations([
    {
      id: 'imports', title: 'Choose tools for counting and priority',
      question: 'Which Python imports give a frequency dictionary and a min-heap?',
      before: 'Need counts by ID; heap must expose its smallest frequency', correct: 'imports',
      choices: [
        ['deque', 'from collections import deque\nimport heapq', 'A deque stores a sequence, not automatic frequency counts.', 'No Counter available'],
        ['imports', 'from collections import Counter\nimport heapq', 'Yes. Counter is a dictionary-like collection of counts; heapq maintains the smallest tuple at the root.', 'Counter and heapq available'],
        ['set-import', 'import heapq', 'heapq supports priority, but the following Counter call also needs its import.', 'Counter not imported'],
      ],
    },
    {
      id: 'count', title: 'Count all requests before choosing winners',
      question: 'nums = [9,1,1,1,2,2]. Which Python line builds counts for every distinct ID?',
      before: 'nums = [9,1,1,1,2,2]', correct: 'count-all',
      choices: [
        ['set-ids', 'counts = set(nums)', 'A set removes duplicates and loses how often each ID appeared.', 'set loses repeat counts'],
        ['count-all', 'counts = Counter(nums)', 'Yes. Counter counts every input, preserving one key per ID, including negative IDs and those with late repeat requests.', 'counts = {9:1, 1:3, 2:2}'],
        ['first-k-count', 'counts = Counter(nums[:k])', 'Counting only the first k requests can miss the actual frequent IDs. Read the entire list.', 'counts only an input prefix'],
      ],
    },
    {
      id: 'heap', title: 'Create an empty candidate heap',
      question: 'Which Python initialization lets us push one (frequency, ID) pair per distinct value?',
      before: 'No IDs retained yet; k = 2', correct: 'empty-heap',
      choices: [
        ['seed-zero', 'heap = [0]', 'Zero is an extra fake candidate, and mixing integers with tuples can cause a comparison error.', 'heap = [0] (not empty)'],
        ['empty-heap', 'heap = []', 'Yes. Start with an empty list; heapq functions keep its heap invariant as real tuples arrive.', 'heap = []'],
        ['heap-dict', 'heap = {}', 'heapq works on a list, not on a dict.', 'heap is a dict'],
      ],
    },
    {
      id: 'scan', title: 'Scan each distinct ID and its real count',
      question: 'counts = {9:1, 1:3, 2:2}. Which loop binds v to the ID and n to its count?',
      before: 'Current dictionary entry: ID 1 occurs 3 times', correct: 'items-value-count',
      choices: [
        ['keys-only', 'for v in counts:', 'Iterating dictionary keys yields v only; the following push also needs n.', 'v = 1; n missing'],
        ['items-value-count', 'for v, n in counts.items():', 'Yes. items() gives key-value pairs, one per distinct ID. v is the ID and n is its frequency.', 'v = 1; n = 3'],
        ['reverse-binding', 'for n, v in counts.items():', 'This reverses the meaning: n becomes the ID and v becomes the count, which breaks priority.', 'n = 1; v = 3 (wrong meaning)'],
      ],
    },
    {
      id: 'priority', title: 'Put frequency first in the heap tuple',
      question: 'A rare ID 9 has frequency 1; ID 1 has frequency 3. Which push makes the rare ID have lower priority?',
      before: 'v = 1; n = 3; heap already holds (1,9)', correct: 'count-first',
      choices: [
        ['value-first', '    heapq.heappush(heap, (v, n))', 'Python compares tuples from left to right. Putting the ID first ranks numeric IDs, not their frequencies.', 'priority = ID (wrong)'],
        ['count-first', '    heapq.heappush(heap, (n, v))', 'Yes. Smaller frequency comes first; a tie compares numeric ID as a secondary key. The heap holds one pair per distinct ID.', 'push (3,1); root stays (1,9)'],
        ['negative-count', '    heapq.heappush(heap, (-n, v))', 'With negative counts the smallest heap key is the largest real frequency, so popping would discard the most popular item.', 'push (-3,1); frequent ID becomes root'],
      ],
    },
    {
      id: 'limit', title: 'Trim only when more than k pairs are retained',
      question: 'k = 2, and two frequency pairs are already retained. After pushing the third, which condition keeps exactly the best two?',
      before: 'len(heap) = 3; k = 2', correct: 'strict-cap',
      choices: [
        ['at-cap', '    if len(heap) >= k:', 'This also pops when exactly k are present, so the heap retains at most k-1.', 'pops even at size 2'],
        ['strict-cap', '    if len(heap) > k:', 'Yes. At exactly k, retain every pair. Only after an extra pair arrives should the smallest be removed.', '3 > 2; trim one pair'],
        ['under-cap', '    if len(heap) < k:', 'That trims while still building the heap and fails to remove extras once it grows.', '3 < 2 is False (too many)'],
      ],
    },
    {
      id: 'evict', title: 'Remove the least frequent retained candidate',
      question: 'The min-heap contains (1,9), (3,1), (2,2) and k = 2. Which line removes the lowest frequency, leaving IDs 1 and 2?',
      before: 'root = (1,9); size = 3', correct: 'pop-min',
      choices: [
        ['pop-last', '        heap.pop()', 'The last list entry is not guaranteed to have the smallest frequency; a heap is not a fully sorted list.', 'last item not necessarily minimum'],
        ['pop-min', '        heapq.heappop(heap)', 'Yes. Remove the smallest pair and restore the heap invariant. After each iteration the retained pairs are the best k seen so far.', 'removed (1,9); retain (2,2), (3,1)'],
        ['clear-heap', '        heap.clear()', 'Clearing throws away all the earlier winners. Remove just one minimum.', 'heap = []'],
      ],
    },
    {
      id: 'finish', title: 'Return IDs, not counts or sorted requests',
      question: 'The heap retains tuples (2,2), (3,1). Return k distinct values, in any order. Which expression extracts the IDs?',
      before: 'heap = [(2,2), (3,1)]; k = 2', correct: 'return-values',
      choices: [
        ['return-counts', 'return [n for n, _ in heap]', 'The first element is the frequency. These are counts, not supply IDs.', 'returns [2,3] (wrong)'],
        ['return-values', 'return [v for _, v in heap]', 'Yes. The judge ignores output order; examples have a unique top-k set. With tied boundary counts the tuple chooses a numeric-ID tie break. For n requests, u distinct IDs and 1 ≤ k ≤ u, this heap solution costs O(n + u log(k+1)) time and O(u+k) space. Frequency buckets indexed 0 through n offer O(n) time and space for the stated linear-time target.', 'returns [2,1]'],
        ['return-pairs', 'return heap', 'That returns both frequencies and IDs in tuples. The required output is a list of values only.', 'returns [(2,2),(3,1)]'],
      ],
    },
  ], true);

  const palindromeBrief = {
    id: 'valid-palindrome', title: 'Valid Palindrome',
    prompt: 'A city register must read the same from either end once spaces and punctuation are ignored and case is normalized. Digits still count. How can you compare the register without creating a second string?',
    correct: 'skip-compare-inward',
    choices: [
      ['compare-raw', 'Compare every character directly from both ends', 'That treats spaces, punctuation and uppercase letters as differences even when the meaningful characters match.'],
      ['skip-compare-inward', 'Use two pointers; skip non-alphanumeric characters, compare in lowercase, move inward', 'Right. The two pointers compare only meaningful mirrored characters, keeping letters and digits, without building a cleaned copy.'],
      ['sort-first', 'Sort the letters and digits before comparing', 'Sorting destroys the original order. A palindrome depends on symmetry in that order.'],
    ],
  };
  const palindromeOps = operations([
    {
      id: 'bounds', title: 'Start at the first and last valid indices',
      question: 'For s = "A!a" (length 3), which Python initialization puts the pointers at indices 0 and 2? It should also be safe when the input is empty.',
      before: 's = "A!a"; len(s) = 3', correct: 'endpoint-bounds',
      choices: [
        ['one-past', 'left, right = 0, len(s)', 'The last valid index is len(s)-1. Accessing s[3] would be outside a three-character string.', 'left = 0; right = 3 (out of bounds)'],
        ['endpoint-bounds', 'left, right = 0, len(s) - 1', 'Yes. For an empty string, right is -1 and the comparison loop must not run. No special empty-string copy is needed.', 'left = 0; right = 2'],
        ['middle-start', 'left, right = 1, len(s) - 2', 'That skips the endpoints, which might be the first mismatch.', 'left = 1; right = 1 (skipped ends)'],
      ],
    },
    {
      id: 'scan', title: 'Only compare while the pointers remain distinct',
      question: 'The pointers may meet at the middle, cross after a successful pair, or start crossed for an empty string. Which loop avoids unnecessary or unsafe comparisons?',
      before: 'Empty: left=0, right=-1; odd middle: left=right=1', correct: 'while-distinct',
      choices: [
        ['until-equal', 'while left != right:', 'For an empty string or an even-length palindrome, the pointers can cross without ever becoming equal. That risks invalid indexing.', '0 != -1 is True (unsafe)'],
        ['while-distinct', 'while left < right:', 'Yes. Once they meet or cross, no distinct mirrored pair remains. An empty or single-character input can immediately succeed.', '0 < -1 is False; 1 < 1 is False'],
        ['while-right', 'while right >= 0:', 'This ignores the left pointer and can keep comparing beyond the middle.', 'continues despite crossing'],
      ],
    },
    {
      id: 'left', title: 'Skip non-alphanumeric characters from the left',
      question: 's = "! A0A". Which guarded Python loop advances left past punctuation and whitespace but keeps letters and digits such as 0?',
      before: 'left = 0 (!); right = 4 (A)', correct: 'skip-left-alnum',
      choices: [
        ['alpha-only', '    while left < right and not s[left].isalpha():\n        left += 1', 'isalpha() excludes digits. For "0P" it skips the 0 and incorrectly accepts the string. Use isalnum() to keep both.', 'skips 0 (wrong)'],
        ['skip-left-alnum', '    while left < right and not s[left].isalnum():\n        left += 1', 'Yes. isalnum() keeps letters and numbers. Put the bound first, so short-circuit evaluation stops indexing as soon as the pointers meet.', 'left = 2 (A); digits retained'],
        ['unguarded-left', '    while not s[left].isalnum():\n        left += 1', 'An all-punctuation string has no alphanumeric character. Without the bound, this loop can run past the end.', 'may run out of bounds'],
      ],
    },
    {
      id: 'right', title: 'Apply the same guard from the opposite end',
      question: 's = "A0a !"; right starts at the last exclamation mark. Which loop moves right inward past the ignored characters, preserving the digit?',
      before: 'left = 0 (A); right = 4 (!)', correct: 'skip-right-alnum',
      choices: [
        ['move-outward', '    while left < right and not s[right].isalnum():\n        right += 1', 'Growing the right index moves outside the string, not toward the next meaningful character.', 'right = 5 (out of bounds)'],
        ['skip-right-alnum', '    while left < right and not s[right].isalnum():\n        right -= 1', 'Yes. Reduce right until it reaches a letter/digit or meets left. With both guarded skips, an all-punctuation string can safely succeed.', 'right = 2 (a)'],
        ['wrong-side', '    while left < right and not s[left].isalnum():\n        right -= 1', 'This checks the wrong character. Punctuation at the right would not be skipped.', 'right stays at ! (wrong)'],
      ],
    },
    {
      id: 'compare', title: 'Normalize the current pair and reject a mismatch',
      question: 'At the remaining pair A and a, compare ignoring case. At 0 and P, reject because the digit is meaningful. Which Python test handles both?',
      before: '"A".lower() = "a"; "0".lower() = "0"', correct: 'lower-mismatch',
      choices: [
        ['raw-compare', '    if s[left] != s[right]:\n        return False', 'This rejects "Aa" because uppercase and lowercase are different raw characters.', 'A != a → False result (wrong)'],
        ['lower-mismatch', '    if s[left].lower() != s[right].lower():\n        return False', 'Yes. The lowercase characters must match. Return False immediately for the first unequal meaningful pair, including 0 versus p.', 'A/a matches; 0/P rejects'],
        ['reject-equal', '    if s[left].lower() == s[right].lower():\n        return False', 'This rejects precisely when the mirrored characters match, reversing the condition.', 'A/a rejects (wrong)'],
      ],
    },
    {
      id: 'move', title: 'Advance both pointers after a successful pair',
      question: 'For "aBba", the outer a/a pair matches. Which update moves both pointers to the next inner pair B/b?',
      before: 'left = 0; right = 3; pair matches', correct: 'move-both',
      choices: [
        ['left-only', '    left += 1', 'Moving one pointer compares the next left character with the already matched right character. This can reject a real palindrome.', 'left = 1; right = 3 (wrong pair)'],
        ['move-both', '    left += 1\n    right -= 1', 'Yes. Move each inward exactly once after a match, preserving mirrored comparisons. For an even-length string the final pair can cross.', 'left = 1; right = 2'],
        ['both-up', '    left += 1\n    right += 1', 'The right pointer must shrink toward the center, not grow beyond the input.', 'right = 4 (out of bounds)'],
      ],
    },
    {
      id: 'finish', title: 'Return True only after all remaining pairs match',
      question: 'For "abca", a/a matches but b/c does not. Where can you safely return True, so later mismatches are not missed?',
      before: 'Outer match does not prove every inner pair matches', correct: 'return-after',
      choices: [
        ['early-true', '    return True', 'Indented inside the loop, this accepts after the first matching pair. "abca" would wrongly pass and an empty string would return None.', 'abca accepted too early'],
        ['return-after', 'return True', 'Yes. Return True outside the loop, after all meaningful pairs match or no pair remains. Each pointer moves at most n times: O(n) time and O(1) extra space. A cleaned-string copy also takes linear time, but uses O(n) extra space.', 'abca rejects; empty and "! ?" succeed'],
        ['finish-false', 'return False', 'Reaching the end means no mismatch was found. Returning False would reject correct palindromes.', 'valid inputs rejected'],
      ],
    },
  ], true);

  const anagramBrief = {
    id:'valid-anagram', title:'Valid Anagram',
    prompt:'Two crates have labels made of characters. "aab" and "abb" use the same set of letters, but one label has an extra a and the other an extra b. How can Python tell whether every character occurs the same number of times?',
    correct:'signed-frequencies',
    choices:[
      ['same-set','Compare the sets of letters in the two labels','A set forgets repetitions. Both sets are {"a","b"}, but "aab" and "abb" are not anagrams.'],
      ['signed-frequencies','Count each character from the first label, then subtract each occurrence from the second','Right. Maintain one dictionary of signed character counts. Positive means a character remains; negative means the second label has an extra one. Every individual count must finish at zero.'],
      ['same-order','Compare the two strings character by character in their original order','That fails for reorderings such as "ab" and "ba". Anagrams care about exact character multiplicities, not order.'],
    ],
  };
  const anagramOps = operations([
    {
      id:'length', title:'Reject different lengths without counting',
      question:'One label has one character and the other has two. Which early guard rejects this impossible match without excluding valid reorderings?',
      before:'s = "a"\nt = "ab"', correct:'unequal-length',
      choices:[
        ['equal-length','if len(s) == len(t):\n    return False','Equal length is necessary, not evidence of a mismatch. This rejects "ab" and "ba", which are anagrams.','wrong: equal-length reorderings rejected'],
        ['unequal-length','if len(s) != len(t):\n    return False','Yes. Anagrams consume exactly the same number of characters. Unequal lengths cannot match; equal lengths still need frequency checks.','len(s) = 1; len(t) = 2 → False'],
        ['same-string','if s != t:\n    return False','This rejects any reordering, even "ab" and "ba". Match the quantities, not the original positions.','wrong: "ab" vs "ba" rejected'],
      ],
    },
    {
      id:'counts', title:'Choose the Python frequency data structure',
      question:'Starting with no characters counted, which Python declaration can map each character to its integer count, including repeated or Unicode characters?',
      before:'s = "ååb"\ncounts has not been created', correct:'empty-dict',
      note:'Python {} creates an empty dictionary, while set() creates an empty set. A Counter from collections is also a valid frequency map, but this Assemble board practices ordinary dict operations.',
      choices:[
        ['set-init','counts = set()','A set can remember presence, not a count per character. It also has no dictionary .get() method.','wrong: membership only, no .get()'],
        ['empty-dict','counts = {}','Yes. Each character becomes a key and its residual integer count becomes the value. Unicode characters work as keys without allocating a fixed alphabet table.','counts = {} (dict)'],
        ['list-init','counts = []','A Python list is indexed by integers, not arbitrary character keys. A fixed alphabet array would require a known alphabet, which this mission does not impose.','wrong: list cannot use character keys'],
      ],
    },
    {
      id:'count-s', title:'Increment each occurrence, not just the first',
      question:'The first label contains a twice. Which loop counts all characters, defaulting an unseen character to zero before adding one?',
      before:'s = "aab"\ncounts = {}', correct:'increment-s',
      choices:[
        ['overwrite-s','for ch in s:\n    counts[ch] = 1','This remembers membership only. The second a overwrites 1 rather than increasing the count.','wrong: {"a":1, "b":1}'],
        ['increment-s','for ch in s:\n    counts[ch] = counts.get(ch, 0) + 1','Yes. .get(ch, 0) safely returns zero for a missing key. Each occurrence increments the previous count, including the repeated a.','counts = {"a":2, "b":1}'],
        ['missing-s','for ch in s:\n    counts[ch] = counts[ch] + 1','The first character has no dictionary entry. Direct lookup raises KeyError unless the key was initialized first.','wrong: KeyError on first a'],
      ],
    },
    {
      id:'count-t', title:'Subtract each occurrence in the second label',
      question:'We counted "aab" and now subtract the letters of "abb". Which loop also handles an unexpected letter instead of raising KeyError?',
      before:'t = "abb"\ncounts = {"a":2, "b":1}', correct:'decrement-t',
      choices:[
        ['add-t','for ch in t:\n    counts[ch] = counts.get(ch, 0) + 1','Adding both labels mixes their inventories. Even identical labels leave positive counts, rather than cancelling each other.','wrong: {"a":3, "b":3}'],
        ['decrement-t','for ch in t:\n    counts[ch] = counts.get(ch, 0) - 1','Yes. Cancel one occurrence at a time. The extra b takes b to -1, and an entirely new character would start from zero then become -1.','counts = {"a":1, "b":-1}'],
        ['unsafe-t','for ch in t:\n    counts[ch] = counts[ch] - 1','That works only for a character the first label already contained. For "ab" and "ac", c is absent and direct lookup raises KeyError.','wrong: unseen c can raise KeyError'],
      ],
    },
    {
      id:'answer', title:'Check every residual value, not the sum or empty dictionary',
      question:'The residual counts are +1 and -1, which sum to zero. Which final line rejects this mismatch but accepts anagrams even when the dictionary still contains zero-valued keys?',
      before:'counts = {"a":1, "b":-1}\nFor a match: {"a":0, "b":0}', correct:'zero-balances',
      note:'Average O(len(s) + len(t)) time and O(k) extra space for k distinct characters. The labels remain unchanged. Python any() treats any nonzero integer, positive or negative, as true; the empty dictionary passes because any([]) is false.',
      choices:[
        ['zero-total','return sum(counts.values()) == 0','Different residual counts can cancel numerically, as +1 and -1 do here. Each character must balance independently.','wrong: returns True for aab/abb'],
        ['zero-balances','return not any(counts.values())','Yes. Any positive or negative residual means a mismatch. When all values are zero (or no keys exist), return True.','returns False for {"a":1, "b":-1}; True for {"a":0, "b":0}'],
        ['empty-only','return not counts','The dictionary still has its keys after successful cancellation. A match can leave {"a":0,"b":0}, which is not an empty dictionary.','wrong: zero-valued keys still exist'],
      ],
    },
  ], true);

  const insertBrief = {
    id:'search-insert', title:'Search Insert Position',
    prompt:'A sorted list of distinct supply codes is [1,3,5,6]. Code 2 is absent but belongs at index 1. A larger code 7 belongs at index 4, after the last item. Which search finds the insertion index in logarithmic time?',
    correct:'lower-bound-index',
    choices:[
      ['exact-only','Find an exact match; return -1 if there is no match','That solves ordinary Binary Search, not this contract. An absent code still needs its insertion position.'],
      ['lower-bound-index','Find the first position whose code is at least the target, or the slot after the entire list','Right. Keep the first possible slot whose value is at least the target. If the target is bigger than all codes, return len(nums). Equality can itself be the boundary, so keep that midpoint.'],
      ['linear-insert','Scan each element and insert the new code into the list','A scan can find the right slot, but is O(n); actually inserting changes the input and can shift elements. The mission asks only for the index.'],
    ],
  };
  const insertOps = operations([
    {
      id:'bounds', title:'Include the insertion slot after the final element',
      question:'There are four sorted distinct values. Which bounds initially include every possible insertion index, including the slot after the last value?',
      before:'nums = [1,3,5,6]\ntarget = 7; len(nums) = 4', correct:'include-end-slot',
      choices:[
        ['last-index','lo, hi = 0, len(nums) - 1','These are inclusive exact-search boundaries. Here the answer can be 4, even though index 4 is not a readable element. Starting hi at 3 excludes the final slot.','wrong: hi = 3; insertion slot 4 excluded'],
        ['include-end-slot','lo, hi = 0, len(nums)','Yes. Candidate insertion slots are 0 through n, including n. The readable elements in the unresolved interval are [lo, hi). Empty input starts at lo = hi = 0.','lo = 0, hi = 4'],
        ['skip-zero','lo, hi = 1, len(nums)','Target 0 belongs before the first value, at index 0. Skipping that slot loses a valid answer.','wrong: index 0 excluded'],
      ],
    },
    {
      id:'loop', title:'Read only while the unresolved interval is nonempty',
      question:'The bounds meet at 4, which is the valid insertion slot after the last value. The Assemble board bounds the attempts with bit_length() for safety. Which guard finishes without reading nums[4]?',
      before:'nums = [1,3,5,6]\nlo = hi = 4', correct:'strict-loop',
      note:'For a normal interview implementation, while lo < hi is equivalent with this shrinking interval. The bounded board prevents accidental infinite loops from misordered pieces.',
      choices:[
        ['inclusive-loop','for _ in range(len(nums).bit_length()):\n    if lo > hi:\n        break','This is an exact-search-style empty guard. When lo equals hi, the insertion boundary is known. Continuing may read past the end.','wrong: still reads nums[4]'],
        ['strict-loop','for _ in range(len(nums).bit_length()):\n    if lo >= hi:\n        break','Yes. Only read a midpoint while lo < hi. Once the boundaries meet, the insertion position is known, even when it equals n. For an empty list, no comparisons are required.','lo == hi; stop without indexing'],
        ['skip-last','for _ in range(len(nums).bit_length()):\n    if lo + 1 >= hi:\n        break','One unresolved element can still decide between two insertion positions. For [5] and target 7, this would stop at 0 instead of 1.','wrong: skips one unresolved element'],
      ],
    },
    {
      id:'mid', title:'Use the lower integer midpoint',
      question:'For the half-open element range [3,4), which expression computes a valid midpoint so it never equals the excluded right endpoint?',
      before:'lo = 3, hi = 4\nnums = [1,3,5,6]', correct:'floor-mid',
      choices:[
        ['float-mid','    mid = (lo + hi) / 2','Python / produces 3.5 (a float). A list requires an integer index.','wrong: mid = 3.5'],
        ['floor-mid','    mid = (lo + hi) // 2','Yes. With lo < hi, floor division guarantees lo ≤ mid < hi. Both lo = mid + 1 and hi = mid shrink the interval.','mid = 3; nums[mid] = 6'],
        ['upper-mid','    mid = (lo + hi + 1) // 2','That rounds upward to hi. Here hi is 4, which is a valid insertion slot but not a valid list index.','wrong: mid = hi = 4'],
      ],
    },
    {
      id:'narrow', title:'Keep equality as the possible insertion boundary',
      question:'The midpoint already equals the target at index 2. Which block keeps that index as the first possible value at least target? It must also move past a midpoint when its value is strictly too small.',
      before:'nums = [1,3,5,6]\ntarget = 5; lo = 0, mid = 2, hi = 4', correct:'retain-first-ge',
      choices:[
        ['skip-equal','    if nums[mid] <= target:\n        lo = mid + 1\n    else:\n        hi = mid','<= searches for a value strictly greater than the target. Here it skips the equal value 5 and can return 3, rather than the required index 2.','wrong: lo = 3; equality excluded'],
        ['retain-first-ge','    if nums[mid] < target:\n        lo = mid + 1\n    else:\n        hi = mid','Yes. Too-small values cannot begin the first-at-least region; discard through mid. For equality or greater, the boundary could be mid. Keep it. For target 7 here, lo moves to 3 instead.','hi = 2; index 2 retained'],
        ['skip-mid-left','    if nums[mid] < target:\n        lo = mid + 1\n    else:\n        hi = mid - 1','This borrows the inclusive exact-search update. Our answer may be mid, so subtracting 1 can exclude it. In [1,3] for target 3 it returns 0 instead of 1.','wrong: hi = 1; index 2 excluded'],
      ],
    },
    {
      id:'return', title:'Return the insertion index, not a missing sentinel or value',
      question:'The bounds meet at 4 for target 7, after every existing code. What should Python return? The same line must also work when the array is empty.',
      before:'nums = [1,3,5,6]\ntarget = 7; lo = hi = 4', correct:'return-position',
      note:'Each comparison halves the unresolved interval: O(log n) time and O(1) extra space. The input is unchanged; inserting into a Python list would be a separate O(n) operation.',
      choices:[
        ['missing-sentinel','return -1','That signals absence for ordinary Binary Search. This mission asks where to insert, even for an absent target.','wrong: returns -1'],
        ['return-position','return lo','Yes. The lower boundary is the insertion position; when an exact match exists it is that index. Here return 4, and for an empty list return 0.','returns 4; empty returns 0'],
        ['return-value','return nums[lo]','The problem asks for the index, not the value. Insertion slot 4 is past the final element and cannot be read.','wrong: IndexError at nums[4]'],
      ],
    },
  ], true);

  const minimumBrief = {
    id: 'find-min-rotated', title: 'Find Minimum in Rotated Sorted Array',
    prompt: 'The city records distinct supply prices in sorted order, then starts reading from a shifted position. Find the smallest price in logarithmic time. Which comparison preserves its possible index even if the current midpoint is itself the minimum?',
    correct: 'minimum-boundary',
    choices: [
      ['linear-min', 'Scan every price once and remember the smallest', 'That returns the right value in O(n) time, but the sorted-and-rotated structure allows O(log n). Use the current right edge to halve the uncertainty.'],
      ['minimum-boundary', 'Compare the midpoint with the current right value; keep the half containing the minimum', 'Right. If the middle is greater than the right value, the rotation point lies strictly to its right. Otherwise the midpoint can itself be the minimum, so keep it. This searches for a boundary, not a known target.'],
      ['fixed-first', 'Treat the original first price as the smallest', 'The first position may be after the rotation. In [5,6,1,2,3], the minimum is 1, not 5.'],
    ],
  };
  const minimumOps = operations([
    {
      id: 'bounds', title: 'Start with inclusive valid index bounds',
      question: 'Every index in this nonempty rotated array of distinct values is initially a possible minimum. Which pair includes the first and last valid indices without indexing past the list?',
      before: 'nums = [5,6,1,2,3]; len(nums) = 5', correct: 'last-index',
      choices: [
        ['past-end', 'left, right = 0, len(nums)', 'Python indexes stop at len(nums)−1. Accessing nums[right] with right equal to len(nums) throws IndexError.', 'wrong: right = 5, outside the array'],
        ['last-index', 'left, right = 0, len(nums) - 1', 'Yes. Both bounds are inclusive and remain valid indices; the minimum is within [0,4]. A singleton starts with both at 0.', 'left = 0; right = 4'],
        ['skip-first', 'left, right = 1, len(nums) - 1', 'An unrotated array or a singleton can have its minimum at index zero. Do not discard it before comparing values.', 'wrong: excludes index 0'],
      ],
    },
    {
      id: 'guard', title: 'Continue only while more than one index remains',
      question: 'Both bounds equal 2 and the invariant says the true minimum is still in the inclusive interval. Which condition finishes the search instead of repeating the same midpoint forever?',
      before: 'left = right = 2', correct: 'distinct-bounds',
      choices: [
        ['inclusive-loop', 'while left <= right:', 'This guard is common in exact-target binary search, but here right = mid keeps the same singleton forever. Stop when one candidate remains.', 'wrong: repeats the singleton'],
        ['distinct-bounds', 'while left < right:', 'Yes. A strict comparison continues while two or more candidates remain. When bounds meet, that one index is the minimum. Single-element input skips the loop.', 'left == right; stop'],
        ['gap-only', 'while left + 1 < right:', 'This stops with two possible indices, without deciding which owns the minimum. [2,1] would return 2.', 'wrong: stops with two candidates'],
      ],
    },
    {
      id: 'mid', title: 'Compute the lower midpoint with integer division',
      question: 'For the last two candidate indices 3 and 4, the midpoint must be strictly below right so right = mid can make progress. Which expression obtains the lower integer midpoint?',
      before: 'left = 3; right = 4', correct: 'floor-mid',
      choices: [
        ['float-mid', '    mid = (left + right) / 2', 'Python / returns a float. A Python list cannot be indexed with 3.5.', 'wrong: float index 3.5'],
        ['floor-mid', '    mid = (left + right) // 2', 'Yes. Integer floor division gives 3. When left < right, left ≤ mid < right, so either left = mid + 1 or right = mid shrinks the interval.', 'mid = 3'],
        ['round-up', '    mid = (left + right + 1) // 2', 'An upper midpoint is valid for other boundary invariants, but not these updates. Here it can equal right and the right = mid branch will never shrink.', 'wrong: mid = right = 4'],
      ],
    },
    {
      id: 'greater', title: 'Discard the midpoint only when it exceeds the right edge',
      question: 'In [4,5,6,7,0,1,2], the midpoint value 7 is greater than the current right value 2. Which Python branch correctly retains the minimum to the right of index 3?',
      before: 'left = 0; mid = 3; right = 6; nums[mid] = 7; nums[right] = 2', correct: 'right-edge',
      choices: [
        ['left-edge', '    if nums[mid] > nums[left]:\n        left = mid + 1', 'The left edge does not support this decision. In [1,2,3], 2 > 1 would incorrectly discard the true minimum. Compare with the current right edge.', 'wrong: can discard the minimum in a sorted array'],
        ['right-edge', '    if nums[mid] > nums[right]:\n        left = mid + 1', 'Yes. The larger middle value is before the rotation point and cannot be the minimum. The minimum lies strictly after mid; left becomes 4.', 'left = 4; right = 6'],
        ['keep-left-mid', '    if nums[mid] > nums[right]:\n        left = mid', 'This keeps a midpoint known not to be minimal. When only two candidates remain, mid = left and the search may never progress, as in [2,1].', 'wrong: may repeat left'],
      ],
    },
    {
      id: 'smaller', title: 'Keep the midpoint when it can itself be the minimum',
      question: 'In [5,6,1,2,3], midpoint value 1 is less than the current right value 3. Which complementary branch keeps the midpoint as a possible answer?',
      before: 'left = 0; mid = 2; right = 4; nums[mid] = 1; nums[right] = 3', correct: 'keep-mid',
      choices: [
        ['discard-mid', '    else:\n        right = mid - 1', 'That exact-target update discards the current midpoint. Here nums[mid] is the true minimum 1, and the wrong branch excludes it.', 'wrong: right = 1; loses minimum 1'],
        ['keep-mid', '    else:\n        right = mid', 'Yes. The interval from mid to right is sorted, so nothing after mid is smaller. The minimum may be at mid or earlier. Keep mid; right becomes 2.', 'right = 2; index 2 retained'],
        ['discard-left', '    else:\n        left = mid + 1', 'This discards the minimum at mid and every candidate to its left. The right segment is not guaranteed to contain the minimum after mid.', 'wrong: left = 3; loses minimum 1'],
      ],
    },
    {
      id: 'return', title: 'Return the value at the remaining index',
      question: 'The bounds converge on index 2 in [5,6,1,2,3]. The actual mission asks for the minimum value, not its location. Which Python return satisfies that contract?',
      before: 'left = right = 2; nums[left] = 1', correct: 'return-value',
      choices: [
        ['return-index', 'return left', 'This returns index 2, not the requested price 1. The mission explicitly asks for the value.', 'wrong: returns 2'],
        ['return-value', 'return nums[left]', 'Yes. The only retained index is the smallest distinct value. Each step halves the interval, O(log n) time and O(1) extra space. The input stays unchanged. This variant assumes nonempty unique values; duplicates need a different equality rule.', 'returns 1'],
        ['return-first', 'return nums[0]', 'This works only when the rotation leaves the smallest value first. [5,6,1,2,3] would incorrectly return 5.', 'wrong: returns 5'],
      ],
    },
  ], true);

  const histogramBrief = {
    id: 'largest-rectangle', title: 'Largest Rectangle in Histogram',
    prompt: 'The city has a row of contiguous, unit-width construction lots with different maximum heights. Find the largest rectangular skyline that fits above consecutive lots. How can a stack determine when each possible height stops extending?',
    correct: 'monotonic-start-stack',
    choices: [
      ['sort-heights', 'Sort the heights and multiply the largest heights by their count', 'Sorting changes adjacency. A short lot between tall lots prevents a taller rectangle from spanning both.'],
      ['monotonic-start-stack', 'Keep a nondecreasing stack of earliest starts and heights; pop taller bars when the current bar is shorter', 'Right. A shorter bar finalizes each taller rectangle, at width current index minus its earliest start. The current shorter height inherits the leftmost popped start, and one trailing zero closes the remaining positive rectangles.'],
      ['highest-only', 'Find only the tallest bar and multiply its height by one', 'Several shorter neighboring lots can form a larger area. In [2,4,4], two bars of height 4 produce area 8, not 4.'],
    ],
  };
  // Each operation displays only its stated snapshot. Unknown earlier
  // heights are explicit nulls; a top-only snapshot never claims the whole
  // stack is empty. The actual sentinel does not belong to the input.
  function histogramTrace(before,operation){
    const after=JSON.parse(JSON.stringify(before));
    switch(operation){
      case 'setup':after.stack=[];after.best=0;break;
      case 'scan':after.scan=[...before.heights,0].map((h,i)=>[i,h]);break;
      case 'start':after.start=before.right;break;
      case 'guard':after.popped=[];while(after.stack.length&&after.stack.at(-1)[1]>before.height)after.popped.push(after.stack.pop());break;
      case 'pop':[after.start,after.top]=after.stack.pop();break;
      case 'area':{
        const width=before.right-before.start,area=before.top*width;
        after.rectangle={start:before.start,end:before.right,height:before.top,width,area};
        after.best=Math.max(before.best,area);break;
      }
      case 'push':after.stack.push([before.start,before.height]);break;
      case 'finish':after.returned=before.best;break;
    }
    return {before,after};
  }
  const histogramOps = operations([
    {
      id: 'setup', title: 'Create an empty stack and a zero best area',
      question: 'The histogram may be empty. Which Python declarations create a stack of (start, height) pairs and a valid initial maximum area?',
      before: 'heights = []; no rectangle yet', correct: 'empty-stack-best',
      histogramTrace:histogramTrace({heights:[]},'setup'),
      choices: [
        ['dict-stack', 'stack = {}\nbest = 0', 'A dictionary maps keys to values; it is not the list stack with append(), stack[-1] and pop() used here.', 'wrong: dictionary has no append'],
        ['empty-stack-best', 'stack = []\nbest = 0', 'Yes. A Python list supports append and pop at the end. Zero is the area of an empty histogram and cannot beat a positive rectangle.', 'stack = []; best = 0'],
        ['seed-first', 'stack = [(0, heights[0])]\nbest = heights[0]', 'Reading heights[0] fails for an empty histogram. The scan itself should add the first real bar.', 'wrong: IndexError on []'],
      ],
    },
    {
      id: 'scan', title: 'Scan every bar and one trailing zero sentinel',
      question: 'In [2,4,4], the last two tall bars never meet a shorter real bar. Which loop forces their positive heights to be finalized without modifying the supplied list?',
      before: 'heights = [2,4,4]', correct: 'sentinel-copy',
      histogramTrace:histogramTrace({heights:[2,4,4]},'scan'),
      choices: [
        ['no-sentinel', 'for right, height in enumerate(heights):', 'No shorter bar follows the final 4s. Without a separate flush step, the outstanding rectangles are never evaluated.', 'wrong: final tall rectangles remain open'],
        ['sentinel-copy', 'for right, height in enumerate(heights + [0]):', 'Yes. The temporary appended zero is not a real lot. On nonnegative heights, it closes all still-open positive rectangles at right = len(heights). Zero-height pairs need no positive area calculation.', 'scan (0,2),(1,4),(2,4),(3,0); input unchanged'],
        ['append-return', 'for right, height in enumerate(heights.append(0)):', 'append modifies the original list and returns None. enumerate(None) raises TypeError. Concatenation instead makes a separate list.', 'wrong: input changed; enumerate(None) fails'],
      ],
    },
    {
      id: 'start', title: 'Start the current rectangle at its own index',
      question: 'At index right = 2 we meet height 3 after shorter height 1. No taller stack entry needs to be popped. Which initial start gives this new 3-height rectangle the correct left boundary?',
      before: 'stack = [(0,1)]; right = 2; height = 3', correct: 'start-right',
      histogramTrace:histogramTrace({heights:[1,null,3],stack:[[0,1]],right:2,height:3},'start'),
      choices: [
        ['start-zero', '    start = 0', 'Height 3 cannot extend through the earlier lot of height 1. Starting at zero wrongly includes lots shorter than the rectangle.', 'wrong: start = 0'],
        ['start-right', '    start = right', 'Yes. The current bar always supports its own height. It can inherit an earlier start only when we pop taller bars that also supported it.', 'start = 2'],
        ['start-height', '    start = height', 'The start is an index, not a bar height. Here height is 3 while the current index is 2.', 'wrong: start = 3'],
      ],
    },
    {
      id: 'guard', title: 'Pop repeatedly while the stack top is taller than the current bar',
      question: 'A bar of height 2 arrives after heights 5 and 6. Which guard safely finalizes both taller spans, but does not pop an equal-height entry unnecessarily in this nondecreasing-stack version?',
      before: 'stack = [(0,1),(2,5),(3,6)]; right = 4; height = 2', correct: 'pop-taller',
      histogramTrace:histogramTrace({heights:[1,null,5,6,2],stack:[[0,1],[2,5],[3,6]],right:4,height:2},'guard'),
      choices: [
        ['pop-once', '    if stack and stack[-1][1] > height:', 'One pop removes only height 6. Height 5 must also be finalized at this same shorter bar, so use while rather than if.', 'wrong: height 5 remains open'],
        ['pop-taller', '    while stack and stack[-1][1] > height:', 'Yes. Python and avoids indexing an empty stack. Index [1] is the height in the stored pair. Both 6 and 5 are taller than 2 and must pop. Equal heights may remain; an alternative using >= can also work if it preserves the earliest start.', 'pop 6, then 5; stop at height 1'],
        ['wrong-field', '    while stack and stack[-1][0] > height:', 'The [0] field is an earliest index, not a height. It cannot decide which rectangle is too tall for the current bar.', 'wrong: compares start index to height'],
      ],
    },
    {
      id: 'pop', title: 'Unpack the popped pair and inherit its earliest start',
      question: 'The stack top is (3,6), and the new bar of height 2 is at index 4. Which Python line obtains its height for area calculation and also lets this shorter rectangle extend through the taller lot?',
      before: 'start = 4; stack top = (3,6)', correct: 'inherit-start',
      histogramTrace:histogramTrace({heights:[null,null,null,6,2],stack:[[3,6]],topOnly:true,start:4,right:4,height:2},'pop'),
      choices: [
        ['discard-start', '        _, top = stack.pop()', 'This gets the height but discards the earlier index. The current shorter bar can extend through all popped taller lots, so losing their earliest starts can miss the answer, such as [2,1,2].', 'wrong: start stays 4'],
        ['inherit-start', '        start, top = stack.pop()', 'Yes. Unpack the pair: start becomes 3, top becomes 6. If more taller entries pop, start moves further left. The current shorter bar inherits that earliest legal index.', 'start = 3; top = 6'],
        ['swap-pair', '        top, start = stack.pop()', 'This swaps the meanings of the fields. The height would incorrectly be 3 and the boundary would become 6, beyond the current right index.', 'wrong: top = 3; start = 6'],
      ],
    },
    {
      id: 'area', title: 'Measure the width up to, but not including, the shorter bar',
      question: 'Height 5 started at index 2 and is popped at index 4. Which update records its rectangle over lots 2 and 3, retaining the best area seen?',
      before: 'top = 5; start = 2; right = 4; best = 6', correct: 'exclusive-width',
      histogramTrace:histogramTrace({heights:[null,null,5,6,2],top:5,start:2,right:4,height:2,best:6},'area'),
      choices: [
        ['inclusive-width', '        best = max(best, top * (right - start + 1))', 'The current position is already too short for this rectangle. Adding one includes that shorter lot and invents area 15.', 'wrong: area 15'],
        ['exclusive-width', '        best = max(best, top * (right - start))', 'Yes. Valid indices are start through right−1, so width is 4−2 = 2 and area 10. Keep the greater of the new area and the previous maximum.', 'best = max(6, 5*2) = 10'],
        ['current-height', '        best = max(best, height * (right - start))', 'height is the new shorter bar, not the finalized taller height top. Using 2 in this calculation misses the completed 5-height rectangle.', 'wrong: area 4 instead of 10'],
      ],
    },
    {
      id: 'push', title: 'Push the current height with its inherited left boundary',
      question: 'The height-1 bar at index 1 popped height 2 at index 0, so start is now 0. Which line keeps the height-1 bar eligible to span all three lots in [2,1,2]?',
      before: 'right = 1; height = 1; start = 0; stack = []', correct: 'push-pair',
      histogramTrace:histogramTrace({heights:[2,1,2],right:1,height:1,start:0,stack:[]},'push'),
      choices: [
        ['push-right', '    stack.append((right, height))', 'Using right here forgets the earlier start obtained by popping taller bars. In [2,1,2] the area-3 rectangle must begin at index 0, not 1.', 'wrong: pair (1,1) loses index 0'],
        ['push-pair', '    stack.append((start, height))', 'Yes. Append the current height and earliest valid start after all taller pops finish. The stored (0,1) can later cover indices 0,1,2.', 'stack = [(0,1)]'],
        ['push-height-only', '    stack.append(height)', 'A height alone loses the left boundary and the next stack[-1][1] access expects a pair, not an integer.', 'wrong: stack contains integer 1'],
      ],
    },
    {
      id: 'finish', title: 'Return the maximum area after the sentinel iteration',
      question: 'The trailing zero has finalized the positive rectangles. For [2,1,5,6,2,3], best is 10. Which return also handles empty or all-zero input?',
      before: 'best = 10; sentinel processed', correct: 'return-best',
      histogramTrace:histogramTrace({heights:[2,1,5,6,2,3],best:10},'finish'),
      choices: [
        ['return-top-height', 'return top', 'top is only the height of the last popped bar, not the largest area. It may never be defined on an empty or all-zero histogram.', 'wrong: last popped height, not area'],
        ['return-best', 'return best', 'Yes. Each real pair is pushed once and popped at most once; the sentinel adds one scan step. O(n) time and O(n) extra space for the stack and concatenated sentinel list. Empty and all-zero input return 0.', 'returns 10; empty returns 0'],
        ['return-stack-count', 'return len(stack)', 'The stack may still contain zero-height entries. Its length is unrelated to the maximum area.', 'wrong: remaining stack size, not area'],
      ],
    },
  ], true);

  const lastStoneBrief = {
    id: 'last-stone', title: 'Last Stone Weight',
    prompt: 'Two heaviest stone shipments enter the city crusher together each round. Equal weights cancel; otherwise the difference returns to the remaining shipments. Which structure efficiently finds the two current heaviest weights each time?',
    correct: 'max-heap-smash',
    choices: [
      ['initial-sort-only', 'Sort once, then repeatedly take the last two without reordering the remainder', 'A new difference may be lighter than every remaining stone. In [9,7,6,5], the new difference 2 is lighter than both 6 and 5, which must be the next pair.'],
      ['max-heap-smash', 'Use a max-priority queue and reinsert each nonzero difference', 'Right. Python heapq is a min-heap, so store negated weights. Pop the two smallest negatives to retrieve the two heaviest originals, then put back the negative of their difference if unequal.'],
      ['smallest-first', 'Smash the two lightest shipments first', 'That changes the specified sequence. For [9,7,6], the actual heaviest-first result is 4, not 8.'],
    ],
  };
  const lastStoneOps = operations([
    {
      id: 'import', title: 'Import the standard heap module',
      question: 'This version uses heapq.heapify, heapq.heappop and heapq.heappush on a Python list. Which import makes those names available?',
      before: 'stones = [2,7,4,1,8,1]', correct: 'import-heapq',
      choices: [
        ['import-deque', 'from collections import deque', 'A deque provides efficient insertion and removal at the ends, but not removal of the current priority extreme. It does not define heapq.', 'wrong: heapq undefined'],
        ['import-heapq', 'import heapq', 'Yes. The standard heapq module supplies min-heap operations on a regular list. No special heap class is needed.', 'heapq.heapify/heappop/heappush available'],
        ['import-priority', 'from queue import PriorityQueue', 'PriorityQueue is another priority structure, but this exact list-heap approach calls the heapq module functions, which would remain undefined.', 'wrong: heapq still undefined'],
      ],
    },
    {
      id: 'negate', title: 'Make the heaviest originals the smallest heap keys',
      question: 'Python removes the smallest heap key. Which new list will let weight 9 outrank 7 and 6 without changing the supplied stones list?',
      before: 'stones = [9,7,6]; heap not yet made', correct: 'negative-copy',
      choices: [
        ['positive-copy', 'heap = list(stones)', 'With positive keys, a min-heap removes 6 first, even though the problem requires 9. Merely copying does not reverse priority.', 'wrong: keys [9,7,6] favor 6'],
        ['negative-copy', 'heap = [-weight for weight in stones]', 'Yes. For positive weights, ordering reverses under negation: -9 < -7 < -6. The comprehension constructs a separate list and does not mutate the input.', 'heap = [-9,-7,-6]; stones unchanged'],
        ['alias-input', 'heap = stones', 'That aliases the supplied list and still uses increasing weights as priorities. Heap operations then reorder and remove the original input values.', 'wrong: aliases positive input'],
      ],
    },
    {
      id: 'heapify', title: 'Establish the heap invariant before popping',
      question: 'The copied keys are [-2,-7,-4,-1,-8,-1]. Which single call establishes the min-heap invariant in place so the root is -8?',
      before: 'heap = [-2,-7,-4,-1,-8,-1]', correct: 'heapify-copy',
      choices: [
        ['assume-heap', 'pass', 'An arbitrary negative list is not necessarily a heap. The first element -2 here is not the smallest key; heappop expects the invariant already holds.', 'wrong: root remains -2'],
        ['heapify-copy', 'heapq.heapify(heap)', 'Yes. heapify rearranges the existing list into a min-heap in O(n) time. Its root is the smallest key, -8; the entire list need not be sorted.', 'heap[0] = -8'],
        ['assign-heapify', 'heap = heapq.heapify(heap)', 'heapify mutates its list in place and returns None. Reassigning heap would lose the actual heap list.', 'wrong: heap = None'],
      ],
    },
    {
      id: 'guard', title: 'Continue only while two stones actually remain',
      question: 'Each round pops twice. After equal stones cancel, the heap might be empty; if one remains, it is already the answer. Which guard handles both cases?',
      before: 'heap can be [], [-4], or [-9,-7,-6]', correct: 'two-stones',
      choices: [
        ['any-stone', 'while heap:', 'A one-stone heap is truthy. The first pop would succeed but the second would raise IndexError. No smash is possible with one stone.', 'wrong: attempts two pops from one stone'],
        ['two-stones', 'while len(heap) > 1:', 'Yes. At least two stones are needed for a round. Empty and one-element heaps skip the loop.', '0 or 1 stops; 2 or more continues'],
        ['more-than-two', 'while len(heap) > 2:', 'When exactly two remain they still need to smash. This guard would stop prematurely; [4,4] must end at 0.', 'wrong: stops on two stones'],
      ],
    },
    {
      id: 'take', title: 'Pop two smallest keys and decode both weights',
      question: 'The heap holds -9, -7 and -6. Which block returns the actual heavier and lighter original weights while removing them from the heap?',
      before: 'heap keys contain [-9,-7,-6]', correct: 'decode-pop',
      choices: [
        ['raw-pop', '    heavier = heapq.heappop(heap)\n    lighter = heapq.heappop(heap)', 'The popped keys are negative, and the names are supposed to hold actual positive weights. Subtraction using these raw keys reverses the sign of the needed difference.', 'wrong: heavier = -9, lighter = -7'],
        ['decode-pop', '    heavier = -heapq.heappop(heap)\n    lighter = -heapq.heappop(heap)', 'Yes. Pop -9 then -7, negate both to recover 9 and 7. Weight 6 remains stored as -6; the difference will be 2.', 'heavier = 9; lighter = 7; heap = [-6]'],
        ['peek-twice', '    heavier = -heap[0]\n    lighter = -heap[0]', 'Peeking does not remove either object. You would read the same stone twice and make no progress through the heap.', 'wrong: reads 9 twice; heap unchanged'],
      ],
    },
    {
      id: 'repeat', title: 'Reinsert only a nonzero difference using a negative key',
      question: 'Weights 9 and 7 smash, leaving weight 2; another weight 6 is still present. Which block puts the leftover back with the correct priority and leaves equal stones cancelled?',
      before: 'heavier = 9; lighter = 7; heap = [-6]', correct: 'reinsert-negative',
      choices: [
        ['positive-difference', '    if heavier != lighter:\n        heapq.heappush(heap, heavier - lighter)', 'Positive 2 violates the negative-key convention. The next pop would decode it as weight -2 rather than 2.', 'wrong: inserts +2 instead of -2'],
        ['reinsert-negative', '    if heavier != lighter:\n        heapq.heappush(heap, -(heavier - lighter))', 'Yes. Push -2, so the next round pops original 6 and 2 and leaves 4. If the popped weights are equal, no replacement stone is inserted.', 'heap keys [-6,-2]; next pair 6 and 2'],
        ['discard-difference', '    pass', 'Discarding both stones when they differ loses the leftover. For 9,7,6 it would return 6 rather than the required 4.', 'wrong: retains only weight 6'],
      ],
    },
    {
      id: 'finish', title: 'Return the remaining original weight or zero',
      question: 'After the final smash the heap contains [-4], or it is empty if all weights cancelled. Which return works for both cases?',
      before: 'heap = [-4] or []', correct: 'return-remainder',
      choices: [
        ['return-raw', 'return heap[0] if heap else 0', 'This avoids empty indexing but returns a negative key, -4, not the remaining weight 4.', 'wrong: returns -4'],
        ['return-remainder', 'return -heap[0] if heap else 0', 'Yes. Decode the last negative key or return 0 if there is no stone left. Heapify is O(n); each smash reduces stone count by at least one, with heap operations O(log n), so O(n log n) time and O(n) extra space for the copied heap.', 'returns 4 or 0'],
        ['return-count', 'return len(heap)', 'The length indicates how many stones remain, not their weight. A single stone of weight 4 has heap length 1.', 'wrong: returns 1 instead of 4'],
      ],
    },
  ], true);

  const middleListBrief = {
    id: 'middle-list', title: 'Middle of the Linked List',
    prompt: 'A city route is a singly linked line of checkpoints. Find its middle checkpoint in one pass without counting the line first. If there are two middle nodes, return the second. How can two references find it?',
    correct: 'fast-slow',
    choices: [
      ['sort-values', 'Sort checkpoint values and select the median value', 'The middle is based on chain position, not numeric order. Identical values can belong to distinct checkpoint nodes.'],
      ['fast-slow', 'Advance slow by one node and fast by two nodes from the same head', 'Right. For each complete two-link advance of fast, slow advances once. At the end, slow is at index floor(length/2), including the second middle for even length.'],
      ['both-one', 'Advance both references by one until one reaches the end', 'They will always occupy the same position, so they do not reveal where the middle is.'],
    ],
  };
  // The same four original objects remain linked throughout. Fast/slow
  // rebind variables; unlike reversal, no operation changes a next edge.
  function middleListTrace(nodes,refs,operation,example) {
    const before={nodes,refs,...(example?{example}:{})},after={nodes:nodes.map(n=>[...n]),refs:{...refs},...(example?{example}:{})};
    const next=node=>nodes.find(n=>n[0]===node)?.[2]??null;
    switch(operation){
      case 'seed':after.refs.slow=after.refs.fast=refs.head;break;
      case 'guard':after.condition=refs.fast!==null&&next(refs.fast)!==null;break;
      case 'slow':after.refs.slow=next(refs.slow);break;
      case 'fast':after.refs.fast=next(next(refs.fast));break;
      case 'finish':after.returned=refs.slow;break;
    }
    return {before,after};
  }
  const middleListOps = operations([
    {
      id: 'seed', title: 'Start both references at the same head',
      question: 'Which declaration means both pointers refer to the very first original node, or both are None for an empty chain?',
      before: 'head → A(0) → B(4) → C(0) → D(2) → None', correct: 'both-head',
      listTrace: middleListTrace([['A',0,'B'],['B',4,'C'],['C',0,'D'],['D',2,null]],{head:'A'},'seed'),
      choices: [
        ['both-next', 'slow = fast = head.next', 'Starting both at the second node shifts the result. For one node this returns None; for empty input accessing head.next crashes.', 'wrong: starts at B instead of A'],
        ['both-head', 'slow = fast = head', 'Yes. Both variables initially refer to the same original node, not copies. Moving a reference later does not change a node link. Empty input sets both to None.', 'slow → A; fast → A'],
        ['both-value', 'slow = fast = head.val', 'That binds both names to the integer stored in the node, not a ListNode you can follow through next references. Empty input also crashes.', 'wrong: both become integer 0'],
      ],
    },
    {
      id: 'guard', title: 'Require fast and its next node before taking two steps',
      question: 'The loop reads fast.next.next. Which Python condition uses short-circuit evaluation so it also works for empty and one-node inputs?',
      before: 'empty: fast = None\none node: fast → A → None', correct: 'safe-two-step',
      listTrace: {...middleListTrace([],{slow:null,fast:null},'guard','Empty chain'),alternate:middleListTrace([['A',0,null]],{slow:'A',fast:'A'},'guard','One node')},
      choices: [
        ['unsafe-order', 'while fast.next is not None and fast is not None:', 'Python and evaluates the left side first. With fast = None, evaluating fast.next already raises AttributeError before the second check runs.', 'wrong: reads None.next'],
        ['safe-two-step', 'while fast is not None and fast.next is not None:', 'Yes. If fast is None, Python skips the right-hand check. If fast is the final node, fast.next is None. In either case stop; otherwise the second next reference can be read safely, and may itself be None.', 'empty or one node: loop skipped'],
        ['both-or', 'while fast is not None or fast.next is not None:', 'Using or permits a final node with no next node to enter the loop. Reading fast.next.next then fails; if fast is None, evaluating the second condition also fails.', 'wrong: missing next still enters'],
      ],
    },
    {
      id: 'slow', title: 'Advance the slow reference by exactly one node',
      question: 'Starting at A, what is the slow-pointer assignment? The entire chain must remain intact; A and C happen to contain the same value.',
      before: 'slow → A(0) → B(4) → C(0) → D(2); fast → A', correct: 'slow-one',
      listTrace: middleListTrace([['A',0,'B'],['B',4,'C'],['C',0,'D'],['D',2,null]],{slow:'A',fast:'A'},'slow'),
      choices: [
        ['slow-two', '    slow = slow.next.next', 'This moves slow as quickly as fast, losing the middle relationship. On a two-node input it would reach None instead of the second node.', 'wrong: slow → C'],
        ['slow-one', '    slow = slow.next', 'Yes. Slow now refers to original B. This rebinds the variable without changing A.next or any other link.', 'slow → B; original links unchanged'],
        ['mutate-slow', '    slow.next = slow.next.next', 'This writes to A.next, unlinking B from the route. It also leaves the slow reference at A. We want to find a position, not remove a node.', 'wrong: A.next bypasses B'],
      ],
    },
    {
      id: 'fast', title: 'Advance the fast reference by two nodes',
      question: 'Slow is now B after the first step. Fast still refers to A. Which line moves fast to C, allowing it to reach the end roughly twice as quickly?',
      before: 'slow → B(4); fast → A(0) → B(4) → C(0) → D(2)', correct: 'fast-two',
      listTrace: middleListTrace([['A',0,'B'],['B',4,'C'],['C',0,'D'],['D',2,null]],{slow:'B',fast:'A'},'fast'),
      choices: [
        ['fast-one', '    fast = fast.next', 'Both pointers would move at the same pace, leaving slow near the last node instead of the middle. In the four-node example the result would be D.', 'wrong: fast → B'],
        ['fast-two', '    fast = fast.next.next', 'Yes. Fast moves to C while slow is at B. On the next iteration fast becomes None and slow reaches C, the second middle. On an odd chain fast stops at its final node.', 'fast → C; slow → B; next step slow → C, fast = None'],
        ['fast-from-slow', '    fast = slow.next.next', 'That measures two links from the already updated slow rather than from fast. Here it jumps to D and stops too early at B, the first middle.', 'wrong: fast → D, slow → B'],
      ],
    },
    {
      id: 'finish', title: 'Return the middle node, not its value or the fast pointer',
      question: 'A four-node chain has completed two iterations. Slow is C and fast is None. Which return yields the original C node and its suffix, and also works when the input is empty?',
      before: 'A(0) → B(4) → C(0) → D(2) → None; slow → C; fast = None', correct: 'return-node',
      listTrace: middleListTrace([['A',0,'B'],['B',4,'C'],['C',0,'D'],['D',2,null]],{slow:'C',fast:null},'finish'),
      choices: [
        ['return-value', 'return slow.val', 'Returning 0 gives only the stored value and loses the actual node and suffix. It also fails on empty input.', 'wrong: returns integer 0'],
        ['return-node', 'return slow', 'Yes. Return C itself with C.next still pointing to D. Even length returns the second middle; empty returns None and one node returns that same node. O(n) time and O(1) extra space: two references, no node modification or allocation.', 'returns original C → D → None; empty returns None'],
        ['return-fast', 'return fast', 'Fast is at the end of the route (or None), not its middle. For the four-node route it returns None.', 'wrong: returns None'],
      ],
    },
  ], true);

  const reverseListBrief = {
    id: 'reverse-list', title: 'Reverse Linked List',
    prompt: 'A city delivery route is a singly linked chain: each shipment points only to the next. Reverse its direction and return its new head. How can you keep every original node without copying or sorting values?',
    correct: 'reverse-links',
    choices: [
      ['sort-values', 'Sort the values in descending order and make a new list', 'Reversal preserves order in reverse, not sorted order. A(2) → B(1) → C(3) must become C(3) → B(1) → A(2).'],
      ['reverse-links', 'Save the next node, reverse the current link, then advance both references', 'Right. Keep the reversed prefix and the unprocessed suffix. Save the original next node before changing the link so neither part is lost.'],
      ['swap-head-tail', 'Exchange only the first and last node values', 'That changes values rather than the chain direction, and does not reverse intermediate nodes in longer lists.'],
    ],
  };
  // The examples use object identities, not values. A and C both hold 0.
  // One step changes only the link or reference actually assigned by Python.
  function reverseListTrace(nodes,refs,operation) {
    const before={nodes,refs},after={nodes:nodes.map(n=>[...n]),refs:{...refs}};
    const current=after.nodes.find(n=>n[0]===refs.head);
    switch(operation){
      case 'seed':after.refs.previous=null;break;
      case 'guard':after.condition=refs.head!==null;break;
      case 'save':after.refs.next_node=current[2];break;
      case 'reverse':current[2]=refs.previous;break;
      case 'previous':after.refs.previous=refs.head;break;
      case 'advance':after.refs.head=refs.next_node;break;
      case 'finish':after.returned=refs.previous;break;
    }
    return {before,after};
  }
  const reverseListOps = operations([
    {
      id: 'seed', title: 'Start with an empty reversed prefix',
      question: 'Before processing A(0) → B(2) → C(0), the reversed prefix contains no nodes. Which declaration will also make the original first node terminate at None?',
      before: 'head → A(0) → B(2) → C(0) → None; reversed prefix empty', correct: 'empty-prefix',
      listTrace: reverseListTrace([['A',0,'B'],['B',2,'C'],['C',0,null]],{head:'A'},'seed'),
      choices: [
        ['prefix-head', 'previous = head', 'That starts with A already in the reversed chain. Reversing its first link would make A point to itself.', 'wrong: A.next would point to A'],
        ['empty-prefix', 'previous = None', 'Yes. The first reversed link points to None, making A the eventual tail. An empty input already has the correct reversed prefix.', 'previous = None; head → A'],
        ['prefix-zero', 'previous = 0', 'A next reference should be a ListNode or None, not a numeric value. A zero-valued node and the end of a chain are different things.', 'wrong: previous is integer 0'],
      ],
    },
    {
      id: 'guard', title: 'Process each actual node, including zero-valued nodes',
      question: 'The current A node contains 0. Which guard still processes it, yet stops safely before reading a missing node?',
      before: 'head → A(0) → B(2); previous = None', correct: 'node-guard',
      listTrace: reverseListTrace([['A',0,'B'],['B',2,null]],{head:'A',previous:null},'guard'),
      choices: [
        ['value-guard', 'while head and head.val:', 'A is a real node even though its value is zero. This condition skips the entire remaining chain here.', 'wrong: stops at A(0)'],
        ['node-guard', 'while head is not None:', 'Yes. Test the reference, not its value. The loop processes all nodes including the last, and skips an empty input.', 'loop enters for A(0)'],
        ['next-guard', 'while head.next is not None:', 'This skips the last node, and raises AttributeError on an empty list because None has no next attribute.', 'wrong: last node skipped; empty input crashes'],
      ],
    },
    {
      id: 'save', title: 'Save the original next reference before editing',
      question: 'We are about to redirect A.next to previous. Which line preserves access to unprocessed B and C before that original link disappears?',
      before: 'previous = None; head → A(0) → B(2) → C(0)', correct: 'save-next',
      listTrace: reverseListTrace([['A',0,'B'],['B',2,'C'],['C',0,null]],{previous:null,head:'A'},'save'),
      choices: [
        ['save-value', '    next_node = head.next.val', 'This saves an integer value, not a node. It also raises AttributeError when the next reference is None.', 'wrong: saves integer 2'],
        ['save-next', '    next_node = head.next', 'Yes. Save the actual next object before rewiring. That one reference still leads to the untouched B → C suffix.', 'next_node → B → C'],
        ['save-current', '    next_node = head', 'This aliases A, not B. Once A.next is overwritten you have lost your route to B, and moving head to A again does not progress.', 'wrong: next_node → A'],
      ],
    },
    {
      id: 'reverse', title: 'Redirect the current node to the reversed prefix',
      question: 'A is already processed. B is current and C is saved. Which assignment makes the exact B node point back to A?',
      before: 'previous → A(0) → None; head → B(2) → C(0); next_node → C', correct: 'reverse-link',
      listTrace: reverseListTrace([['A',0,null],['B',2,'C'],['C',0,null]],{previous:'A',head:'B',next_node:'C'},'reverse'),
      choices: [
        ['forward-link', '    head.next = next_node', 'That leaves the original forward link unchanged. B never joins the reversed prefix.', 'wrong: B.next still C'],
        ['reverse-link', '    head.next = previous', 'Yes. B now points to A. The saved next_node still points to C, so no original node has been lost.', 'B → A → None; next_node → C'],
        ['reverse-value', '    head.next = previous.val', 'A link needs the previous node itself, not its integer value. This would sever the reversed chain; it also fails when previous is None.', 'wrong: B.next is integer 0'],
      ],
    },
    {
      id: 'previous', title: 'Advance the reversed prefix to the node just linked',
      question: 'B now points back to A. Which statement makes the reversed-prefix reference lead to both processed nodes?',
      before: 'previous → A; head → B → A → None; next_node → C', correct: 'advance-prefix',
      listTrace: reverseListTrace([['A',0,null],['B',2,'A'],['C',0,null]],{previous:'A',head:'B',next_node:'C'},'previous'),
      choices: [
        ['prefix-suffix', '    previous = next_node', 'C is not processed yet. This loses the head of the reversed prefix and can create a self-loop in the next iteration.', 'wrong: previous → unprocessed C'],
        ['advance-prefix', '    previous = head', 'Yes. The reversed prefix now begins at the actual B node, followed by A. The two equal-valued A and C nodes are distinct objects.', 'previous → B → A → None'],
        ['prefix-value', '    previous = head.val', 'Assigning the integer 2 loses the reference to B. A later next assignment needs a node, not a value.', 'wrong: previous = 2'],
      ],
    },
    {
      id: 'advance', title: 'Move to the saved unprocessed suffix',
      question: 'The current B.next now points backwards to A. Which statement moves head forward to original C, rather than revisiting an already reversed node?',
      before: 'previous → B → A → None; head → B; next_node → C', correct: 'advance-suffix',
      listTrace: reverseListTrace([['A',0,null],['B',2,'A'],['C',0,null]],{previous:'B',head:'B',next_node:'C'},'advance'),
      choices: [
        ['follow-edited-link', '    head = head.next', 'B.next was just reversed, so this goes back to A instead of forward to C. The original suffix would be skipped or processed incorrectly.', 'wrong: head → A'],
        ['advance-suffix', '    head = next_node', 'Yes. Follow the saved original link to C. When the saved reference is None, the next loop test will stop.', 'head → C; previous → B → A → None'],
        ['head-prefix', '    head = previous', 'That keeps head at the beginning of the reversed prefix, not the next unprocessed node. The loop would not make proper progress.', 'wrong: head stays B'],
      ],
    },
    {
      id: 'finish', title: 'Return the reversed head after the suffix is exhausted',
      question: 'All nodes are processed. A and C both contain 0, but C is now the first actual node. Which return preserves its original identity and works for an empty input?',
      before: 'head = None; previous → C(0) → B(2) → A(0) → None', correct: 'return-prefix',
      listTrace: reverseListTrace([['A',0,null],['B',2,'A'],['C',0,'B']],{head:null,previous:'C'},'finish'),
      choices: [
        ['return-head', 'return head', 'head is None when processing finishes, so a nonempty list would incorrectly return an empty chain.', 'wrong: returns None'],
        ['return-prefix', 'return previous', 'Yes. Return the actual C node, not a value or a copied chain. For empty input previous is None; for one node it returns that same node with next = None. Each node is processed once: O(n) time and O(1) extra space, rewiring existing next references without allocating nodes.', 'returns C → B → A → None; empty input returns None'],
        ['return-value', 'return previous.val', 'This returns only the first integer, not the ListNode and its remaining chain. It also fails on empty input.', 'wrong: returns just 0'],
      ],
    },
  ], true);

  const mergeListsBrief = {
    id: 'merge-two-lists', title: 'Merge Two Sorted Lists',
    prompt: 'Two sorted chains of shipment nodes arrive at the city depot. Each node has a value and a next reference. The merged result must keep every shipment, including duplicates, in sorted order. Which approach combines them in one pass without allocating a new chain of nodes?',
    correct: 'compare-current',
    choices: [
      ['alternating-heads', 'Alternate one node from each list until both are empty', 'Alternating is not necessarily sorted. For 1→2 and 5→6, it makes 1→5→2→6. Compare the current heads instead.'],
      ['compare-current', 'Compare the two current head values, attach the smaller node and advance that list only', 'Right. A dummy head and tail let us append the smallest current node. Advance only the list you took from; keep equal-valued nodes and attach the remaining sorted chain when either list ends.'],
      ['drop-equals', 'Keep one node for each distinct value, then sort the unique values', 'Equal shipment values are still distinct nodes. Deduplication loses required nodes, and sorting copied values is not the constant-extra-space pointer approach.'],
    ],
  };
  // Identity-labelled examples for the seven existing operations. No
  // replacement nodes are introduced except the single dummy sentinel.
  // The canonical after-state is shown only after a response.
  function mergeListTrace(nodes,refs,operation) {
    const before={nodes,refs},after={nodes:nodes.map(n=>[...n]),refs:{...refs}};
    const link=(node,next)=>{after.nodes.find(n=>n[0]===node)[2]=next};
    const next=node=>after.nodes.find(n=>n[0]===node)?.[2]??null;
    switch(operation){
      case 'dummy':after.nodes.unshift(['S',null,null]);after.refs.dummy=after.refs.tail='S';break;
      case 'guard':after.condition=!!(refs.list1&&refs.list2);break;
      case 'left':link(refs.tail,refs.list1);after.refs.list1=next(refs.list1);break;
      case 'right':link(refs.tail,refs.list2);after.refs.list2=next(refs.list2);break;
      case 'tail':after.refs.tail=next(refs.tail);break;
      case 'remaining':link(refs.tail,refs.list1||refs.list2);break;
      case 'finish':after.returned=next(refs.dummy);break;
    }
    return {before,after};
  }
  const mergeListsOps = operations([
    {
      listTrace: mergeListTrace([['A',1,'C'],['C',4,null],['B',2,'D'],['D',3,null]],{list1:'A',list2:'B'},'dummy'),
      id: 'dummy', title: 'Create one dummy node and share it with the tail',
      question: 'The output chain is initially empty. Which declaration creates a single sentinel so tail can append the first genuine node without a special head case?',
      before: 'list1: A(1) → C(4) → None\nlist2: B(2) → D(3) → None', correct: 'shared-sentinel',
      choices: [
        ['alias-input', 'dummy = tail = list1', 'This aliases an actual input node as the sentinel. Returning dummy.next would skip that real first node, and rewriting its next may lose part of the input.', 'wrong: dummy and tail point to A'],
        ['shared-sentinel', 'dummy = tail = ListNode()', 'Yes. Both variables refer to the same new dummy node. Its next is initially None; the dummy itself is not a shipment and will not be returned.', 'dummy = tail → sentinel → None'],
        ['two-sentinels', 'dummy = ListNode()\ntail = ListNode()', 'That makes two unrelated nodes. Appending through tail would not connect the result to dummy.next.', 'wrong: two disconnected sentinel nodes'],
      ],
    },
    {
      listTrace: mergeListTrace([['B',2,'D'],['D',3,null]],{list1:null,list2:'B'},'guard'),
      id: 'guard', title: 'Compare values only while both current nodes exist',
      question: 'The left list is exhausted but the right still has B(2) → D(3). The comparison body reads both .val attributes. Which loop guard safely stops comparing when either reference is None?',
      before: 'list1 = None; list2 → B(2) → D(3) → None', correct: 'both-heads',
      choices: [
        ['either-head', 'while list1 or list2:', 'This remains true when the left is None, so a comparison of list1.val raises AttributeError. The leftover chain will be handled after the loop.', 'wrong: tries to read None.val'],
        ['both-heads', 'while list1 and list2:', 'Yes. In this node model, objects are truthy and None is false. Compare only when both current node references exist. A node with value 0 is still a node.', 'loop stops; right chain remains intact'],
        ['value-guard', 'while list1.val and list2.val:', 'The condition reads .val before checking None, and it stops incorrectly at a genuine zero-valued node.', 'wrong: None access or zero treated as missing'],
      ],
    },
    {
      listTrace: mergeListTrace([['S',null,null],['A',1,'C'],['C',4,null],['B',1,'D'],['D',3,null]],{dummy:'S',tail:'S',list1:'A',list2:'B'},'left'),
      id: 'left', title: 'Attach the actual left node and advance its pointer',
      question: 'The current heads both have value 1, but are different node objects A and B. For the exact Assemble approach, ties choose the left list first. Which block uses the actual A node and preserves its next reference for the next comparison?',
      before: 'tail → dummy; list1 → A(1) → C(4); list2 → B(1) → D(3)', correct: 'take-left',
      choices: [
        ['attach-value', '    if list1.val <= list2.val:\n        tail.next = list1.val\n        list1 = list1.next', 'tail.next must reference a ListNode, not the integer stored in it. Copying only a value breaks the chain.', 'wrong: dummy.next is integer 1'],
        ['take-left', '    if list1.val <= list2.val:\n        tail.next = list1\n        list1 = list1.next', 'Yes. Link tail.next to actual A, then move list1 to C. Do not advance list2; B is still pending. Equal values represent distinct nodes.', 'dummy.next → A; list1 → C; list2 → B'],
        ['advance-before-link', '    if list1.val <= list2.val:\n        list1 = list1.next\n        tail.next = list1', 'This advances before saving or attaching A, losing the chosen node. It would incorrectly append C with value 4 before B with value 1.', 'wrong: attaches C(4); loses A(1)'],
      ],
    },
    {
      listTrace: mergeListTrace([['S',null,'A'],['A',1,'C'],['C',4,null],['B',1,'D'],['D',3,null]],{dummy:'S',tail:'A',list1:'C',list2:'B'},'right'),
      id: 'right', title: 'Otherwise attach the right node and advance only the right',
      question: 'The output tail is A(1). Current left C has value 4 and current right B has value 1. Which else block attaches B without skipping C or losing D behind B?',
      before: 'tail → A; list1 → C(4); list2 → B(1) → D(3)', correct: 'take-right',
      choices: [
        ['advance-both', '    else:\n        tail.next = list2\n        list1 = list1.next\n        list2 = list2.next', 'Only B was consumed. Moving list1 as well skips C, which still needs to appear in the result.', 'wrong: C is skipped'],
        ['take-right', '    else:\n        tail.next = list2\n        list2 = list2.next', 'Yes. Link A.next to actual B and advance list2 to D. C remains the current left candidate.', 'A.next → B; list1 → C; list2 → D'],
        ['wrong-side', '    else:\n        tail.next = list1\n        list1 = list1.next', 'The else branch means the right value is smaller. Attaching C before B would break sorted order.', 'wrong: attaches 4 before 1'],
      ],
    },
    {
      listTrace: mergeListTrace([['S',null,'A'],['A',1,'C'],['C',4,null],['B',1,'D'],['D',3,null]],{dummy:'S',tail:'S',list1:'C',list2:'B'},'tail'),
      id: 'tail', title: 'Move the output tail to the node just attached',
      question: 'We just set dummy.next to A and advanced the left input to C. The output tail variable still points to the dummy. Which line prepares it to append the next smallest node after A?',
      before: 'dummy.next → A; tail → dummy; list1 → C; list2 → B', correct: 'advance-tail',
      choices: [
        ['tail-stays', '    tail = dummy', 'Resetting tail to dummy means every later append overwrites dummy.next. Earlier merged nodes disappear from the output.', 'wrong: tail stays at dummy'],
        ['advance-tail', '    tail = tail.next', 'Yes. After either comparison branch, follow the newly written next reference. The tail now points to A, ready for the next append.', 'tail → A'],
        ['advance-input-again', '    tail = list1', 'list1 now points to the next unconsumed left node, not necessarily the last merged node. Linking through it could skip or corrupt nodes.', 'wrong: tail → unconsumed C'],
      ],
    },
    {
      listTrace: mergeListTrace([['B',2,null],['D',3,'E'],['E',5,null]],{tail:'B',list1:null,list2:'D'},'remaining'),
      id: 'remaining', title: 'Attach the entire remaining sorted chain',
      question: 'The merged prefix ends at B(2). The left input is None, and the right input points to D(3) → E(5) → None. Which line attaches the rest in constant extra space, including both nodes?',
      before: 'tail → B(2); list1 = None; list2 → D(3) → E(5) → None', correct: 'attach-chain',
      choices: [
        ['remaining-and', 'tail.next = list1 and list2', 'Python and returns the first false operand here, None. D and E would be lost.', 'wrong: tail.next = None'],
        ['attach-chain', 'tail.next = list1 or list2', 'Yes. Python or returns the first truthy operand, not merely a boolean. At least one list is exhausted, so it picks the remaining head (or None if both ended). Its next links already form the sorted suffix.', 'B.next → D → E → None'],
        ['skip-leftover-head', 'tail.next = (list1 or list2).next', 'That skips D and attaches E. It also crashes if both lists are empty. Attach the remaining head itself.', 'wrong: B.next → E; D lost'],
      ],
    },
    {
      listTrace: mergeListTrace([['S',null,'A'],['A',1,'B'],['B',1,'D'],['D',3,'C'],['C',4,null]],{dummy:'S',tail:'D',list1:'C',list2:null},'finish'),
      id: 'finish', title: 'Return the actual merged head, not the sentinel or tail',
      question: 'The dummy now points to the beginning of the merged chain. If both inputs were empty, dummy.next would still be None. Which return works for both cases?',
      before: 'dummy → A(1) → B(1) → D(3) → C(4) → None', correct: 'return-head',
      choices: [
        ['return-dummy', 'return dummy', 'The dummy is a temporary extra node and is not part of either input. Returning it inserts a bogus value and returns an extra node for two empty lists.', 'wrong: returns sentinel then real nodes'],
        ['return-head', 'return dummy.next', 'Yes. Return the first original node or None for two empty inputs. Each input node is consumed at most once, and the already sorted tail chain is attached directly. O(n+m) time, O(1) extra space: this approach rewires original next links and allocates only the sentinel.', 'returns A → B → D → C → None; empty inputs return None'],
        ['return-tail', 'return tail', 'tail refers to the last node appended in the comparison loop, not the first merged node. It can return only a suffix or even the dummy for an empty input.', 'wrong: returns only a suffix'],
      ],
    },
  ], true);

  const redundantBrief = {
    id: 'redundant-connection', title: 'Redundant Connection',
    prompt: 'The city started as a tree of n intersections numbered 1 through n, then gained one extra two-way road. Read the n roads in their given order. How can you tell when adding a road would close a cycle, rather than join two separate districts?',
    correct: 'compare-representatives',
    choices: [
      ['seen-endpoints', 'Return a road whenever both endpoint labels have appeared before', 'After 1–2 and 3–4, both labels 2 and 3 have appeared, but 2–3 still joins separate districts.'],
      ['compare-representatives', 'Use Union Find: compare the two connected-set representatives before joining', 'Right. Matching roots mean the endpoints already share a path; adding their road closes a cycle. Different roots mean the road safely joins groups.'],
      ['edge-count-only', 'Use the number of roads to choose the last road in the input', 'There may be branches after the cycle-closing road. The total edge count does not identify which insertion closes the cycle.'],
    ],
  };
  const redundantOps = operations([
    {
      id: 'setup', title: 'Give every vertex its own parent and size one',
      question: 'A tree on n labels 1 through n has n−1 edges; the extra road makes len(edges) equal n. Index 0 is unused. Which Python declarations make every label a separate group?',
      before: 'len(edges) = 4; labels 1,2,3,4', correct: 'identity-parent',
      choices: [
        ['all-zero-parents', 'parent = [0] * (len(edges) + 1)\nsizes = [1] * len(parent)', 'Every vertex points to 0, falsely placing all intersections in one group before reading any road.', 'wrong: all roots are 0'],
        ['identity-parent', 'parent = list(range(len(edges) + 1))\nsizes = [1] * len(parent)', 'Yes. Each label begins as its own representative. A size of one counts the single vertex. There are n+1 entries because labels begin at 1.', 'parent = [0,1,2,3,4]; sizes = [1,1,1,1,1]'],
        ['zero-index-short', 'parent = list(range(len(edges)))\nsizes = [1] * len(parent)', 'This omits label n. Reading an edge containing vertex 4 would index beyond the list.', 'wrong: label 4 has no parent entry'],
      ],
    },
    {
      id: 'find', title: 'Define a helper to find a representative by label',
      question: 'The helper needs to start from one vertex, follow its parent links and return the root. Which signature lets find(3) work while sharing the outer parent list?',
      before: 'parent = [0,1,1,2,4]; want root of label 3', correct: 'find-definition',
      choices: [
        ['find-no-arg', 'def find():', 'The caller passes a vertex label. Without a parameter find(3) raises TypeError.', 'wrong: helper cannot accept 3'],
        ['find-definition', 'def find(node):', 'Yes. The nested function receives the current label as node and can read and update the parent list defined outside it.', 'node = 3 in the helper'],
        ['find-parent-index', 'def find(parent):', 'This parameter would shadow the outer parent list. Calling find(3) would bind an integer to parent, rather than a vertex index.', 'wrong: parent would be integer 3'],
      ],
    },
    {
      id: 'climb', title: 'Climb to the root and shorten parent paths',
      question: 'The parent chain for 4 is 4→3→2→1, with 1 its own parent. Which loop does path halving, redirecting each visited node to its grandparent before taking that step?',
      before: 'node = 4; parent = [0,1,1,2,3]', correct: 'path-halving',
      choices: [
        ['reset-root', '    while node != parent[node]:\n        parent[node] = node\n        node = parent[node]', 'Making 4 point to itself detaches it from its connected group. Finding a root must preserve connectivity.', 'wrong: 4 becomes a separate root'],
        ['path-halving', '    while node != parent[node]:\n        parent[node] = parent[parent[node]]\n        node = parent[node]', 'Yes. First 4 points to 2 instead of 3, then 2 points to 1. The loop stops when node is its own parent. Shorter paths make later finds faster without splitting a group.', 'node = 1; parent[4] = 2'],
        ['jump-no-compression', '    while node != parent[node]:\n        node = parent[node]', 'This also finds the right root, but does not compress any links. The question asks for the path-halving version used with union by size in this Assemble mission.', 'node = 1; parent[4] still 3'],
      ],
    },
    {
      id: 'representative', title: 'Return the root after the loop finishes',
      question: 'The loop reached vertex 1 and parent[1] is 1. Which line returns the representative as a single vertex label, including when the input was already a root?',
      before: 'node = 1; parent[1] = 1', correct: 'return-root',
      choices: [
        ['return-chain', '    return parent', 'This returns the entire parent array, not the representative of this vertex. Comparing two such arrays cannot tell whether the two vertices share a root.', 'wrong: whole list returned'],
        ['return-root', '    return node', 'Yes. The loop stopped at a self-parented vertex, so node is the root. Returning outside the while loop also handles an input that started at its root.', 'returns 1'],
        ['return-inside', '        return node', 'This exits after the first step, even if node is not yet a root. If the input already was a root, the loop never runs and the function returns None.', 'wrong: may return 2 or None'],
      ],
    },
    {
      id: 'edges', title: 'Process roads in order and find both endpoint roots',
      question: 'Roads 1–2 and 3–4 were already joined. The next road is 2–3. Which loop compares the whole connected groups rather than the raw endpoint labels?',
      before: 'next edge = [2,3]; parent = [0,1,1,3,3]', correct: 'edge-roots',
      choices: [
        ['raw-endpoints', 'for a, b in edges:\n    ra, rb = a, b', 'The endpoint labels differ even if a previous path connects them. Root comparison is needed to detect an indirect cycle.', 'wrong: compares 2 and 3, not roots'],
        ['edge-roots', 'for a, b in edges:\n    ra, rb = find(a), find(b)', 'Yes. For 2–3, find(2) is 1 and find(3) is 3. Different representatives mean separate groups even though both endpoints appeared earlier.', 'ra = 1; rb = 3'],
        ['immediate-parents', 'for a, b in edges:\n    ra, rb = parent[a], parent[b]', 'An immediate parent need not be the root. For a chain 4→3→2→1, parent[4] is 3, but the representative is 1.', 'wrong: may compare intermediate links'],
      ],
    },
    {
      id: 'cycle', title: 'Return the original edge if the roots match',
      question: 'After also joining 2–3, the next input is [1,4]. Both have representative 1. Which guard identifies the extra edge and returns its original endpoints, before doing any union?',
      before: 'a = 1; b = 4; ra = rb = 1', correct: 'same-root-cycle',
      choices: [
        ['different-root-cycle', '    if ra != rb:\n        return [a, b]', 'Different roots mean the road connects two separate groups. It cannot create a cycle yet.', 'wrong: rejects a valid joining road'],
        ['same-root-cycle', '    if ra == rb:\n        return [a, b]', 'Yes. A path already connects the endpoints. This specific road closes a cycle, so return the original input pair in its given orientation.', 'returns [1,4]'],
        ['return-roots', '    if ra == rb:\n        return [ra, rb]', 'The question asks for the input edge, not both representative labels. [1,1] is not the road [1,4].', 'wrong: returns [1,1]'],
      ],
    },
    {
      id: 'size', title: 'Choose the larger group as the new root',
      question: 'The next eligible road joins ra = 1 (size 1) to rb = 3 (size 3). Before the shared attach step, which condition swaps local roots so ra is always the larger group?',
      before: 'ra = 1; size 1; rb = 3; size 3', correct: 'swap-roots',
      choices: [
        ['swap-larger', '    if sizes[ra] > sizes[rb]:\n        ra, rb = rb, ra', 'That leaves ra as the smaller group. Attaching larger trees under smaller can create longer parent chains.', 'wrong: ra stays 1 (size 1)'],
        ['swap-roots', '    if sizes[ra] < sizes[rb]:\n        ra, rb = rb, ra', 'Yes. After swapping, ra = 3 with size 3 and rb = 1 with size 1. Equal sizes may choose either root.', 'ra = 3; rb = 1'],
        ['overwrite-root', '    if sizes[ra] < sizes[rb]:\n        ra = rb', 'This overwrites the first representative without saving it. Both variables would refer to 3, losing the other group.', 'wrong: both ra and rb become 3'],
      ],
    },
    {
      id: 'join', title: 'Attach the smaller root and update the surviving size',
      question: 'Root 3 represents three vertices and root 1 represents one. Which lines join the groups without changing the input road and keep the next size comparison accurate?',
      before: 'ra = 3; rb = 1; sizes[3] = 3; sizes[1] = 1', correct: 'attach-smaller',
      choices: [
        ['attach-endpoint', '    parent[b] = a\n    sizes[a] += sizes[b]', 'The raw endpoints may be internal members, not roots. Reparenting a non-root can move only part of a group or create broken links.', 'wrong: changes raw endpoint rather than representative'],
        ['attach-smaller', '    parent[rb] = ra\n    sizes[ra] += sizes[rb]', 'Yes. Link the smaller root to the larger root and add its vertex count to the surviving root. With path compression and union by size, n edge operations take amortized O(n α(n)) time (almost linear), O(n) auxiliary space.', 'parent[1] = 3; sizes[3] = 4'],
        ['size-wrong-root', '    parent[rb] = ra\n    sizes[rb] += sizes[ra]', 'The connection is correct, but size must live at the surviving representative, ra. Future root-size comparisons would use the stale count.', 'wrong: sizes[3] remains 3'],
      ],
    },
  ], true);

  const componentsBrief = {
    id: 'connected-components', title: 'Number of Connected Components',
    prompt: 'The city has n intersections labeled 0 through n−1, connected by two-way roads. Some intersections may have no roads. How can you count groups that can reach each other without counting the same group twice?',
    correct: 'all-unseen-components',
    choices: [
      ['count-roads', 'Start with the number of intersections and subtract one for every road', 'A road inside an already connected group does not merge two new groups. A triangle has three roads but is still one component.'],
      ['all-unseen-components', 'Scan every intersection; start one traversal from each unseen intersection', 'Right. One traversal discovers an entire connected group. Mark its vertices so later starts skip that group. Isolated intersections each count once.'],
      ['endpoints-only', 'Count groups using only intersections appearing in road endpoint pairs', 'A vertex with no roads is still a group of one. Looking only at edge endpoints misses isolated intersections.'],
    ],
  };
  // Concrete snapshots are one operation at a time, not an implied full
  // traversal. The adjacency rows remain independent; seen and stack are
  // different containers. Show the canonical next state only after answer.
  function componentTrace(before,operation){
    const after=JSON.parse(JSON.stringify(before));
    switch(operation){
      case 'adjacency':after.graph=Array.from({length:before.n},()=>[]);after.independent=true;break;
      case 'edges':for(const [a,b] of before.edges){after.graph[a].push(b);after.graph[b].push(a)}break;
      case 'setup':after.seen=[];after.count=0;break;
      case 'starts':after.eligible=Array.from({length:before.n},(_,i)=>i).filter(i=>!before.seen.includes(i));after.start=before.n-1;break;
      case 'seed':after.count++;after.seen.push(before.start);after.seen.sort((a,b)=>a-b);after.stack=[before.start];break;
      case 'visit':after.node=after.stack.pop();break;
      case 'neighbors':for(const neighbor of before.graph[before.node])if(!after.seen.includes(neighbor)){after.seen.push(neighbor);after.stack.push(neighbor)}after.seen.sort((a,b)=>a-b);break;
      case 'finish':after.returned=before.count;break;
    }
    return {before,after};
  }
  const componentsOps = operations([
    {
      id: 'adjacency', title: 'Create an independent neighbor list for every vertex',
      question: 'There are four vertices, 0, 1, 2 and 3, with edges still unread. Which Python expression creates four separate lists so adding a neighbor to vertex 0 does not also modify the other three?',
      before: 'n = 4; graph not created yet', correct: 'separate-lists',
      componentTrace: componentTrace({n:4,edges:[]},'adjacency'),
      choices: [
        ['aliased-lists', 'graph = [[]] * n', 'The multiplication repeats references to the same list. Appending neighbors to vertex 0 also changes vertex 2, potentially joining separate groups.', 'wrong: all four rows share one list'],
        ['separate-lists', 'graph = [[] for _ in range(n)]', 'Yes. Each iteration creates its own empty list. Even an isolated vertex has its own row.', 'graph = [[], [], [], []] (independent lists)'],
        ['empty-graph', 'graph = []', 'This has no vertex-indexed rows. Accessing graph[0] would fail before constructing the adjacency.', 'wrong: graph[0] does not exist'],
      ],
    },
    {
      id: 'edges', title: 'Record each undirected edge in both directions',
      question: 'The road input contains [1, 0], meaning a connection in both directions. Which Python loop lets a later traversal starting at vertex 0 discover vertex 1?',
      before: 'edges = [[1,0]]; graph = [[], []]', correct: 'undirected-edges',
      componentTrace: componentTrace({n:2,edges:[[1,0]],graph:[[],[]],independent:true},'edges'),
      choices: [
        ['one-direction', 'for a, b in edges:\n    graph[a].append(b)', 'That creates only 1→0. Starting from 0 would miss 1, incorrectly counting them as separate groups. Undirected roads require both adjacency entries.', 'wrong graph = [[], [0]]'],
        ['undirected-edges', 'for a, b in edges:\n    graph[a].append(b)\n    graph[b].append(a)', 'Yes. Both endpoint rows contain the other vertex, independent of the edge pair’s order.', 'graph = [[1], [0]]'],
        ['append-edge', 'for a, b in edges:\n    graph[a].append([a,b])\n    graph[b].append([a,b])', 'The neighbor rows should hold vertex labels (integers), not pairs. A later graph[neighbor] cannot use a list as its index.', 'wrong: rows contain lists instead of vertex IDs'],
      ],
    },
    {
      id: 'setup', title: 'Initialize an empty visited set and zero components',
      question: 'Before any traversal, no vertices have been discovered and no components counted. Which declarations support add() and efficient membership checks?',
      before: 'all graph rows constructed; nothing discovered', correct: 'seen-count',
      componentTrace: componentTrace({n:3,edges:[[0,1]],graph:[[1],[0],[]]},'setup'),
      choices: [
        ['dict-seen', 'seen = {}\ncount = 0', 'An empty {} is a dict, not a set. It has no add() method; later seen.add(start) would fail.', 'wrong: empty dictionary'],
        ['seen-count', 'seen = set()\ncount = 0', 'Yes. Use a set for discovered vertex labels and increment count only when starting a new component.', 'seen empty; count = 0'],
        ['start-count-n', 'seen = set()\ncount = n', 'The chosen algorithm grows the count as it starts each unseen group. Starting at n would count every vertex again.', 'wrong: count starts at n'],
      ],
    },
    {
      id: 'starts', title: 'Scan all vertex IDs and skip already discovered ones',
      question: 'n=5 and edges connect 0–1 and 2–3. Vertex 4 has no edge. Which outer loop visits every potential starting vertex, but avoids reopening a previously discovered component?',
      before: 'range of vertices 0,1,2,3,4; seen = {0,1} after one component', correct: 'all-starts',
      componentTrace: componentTrace({n:5,edges:[[0,1],[2,3]],graph:[[1],[0],[3],[2],[]],seen:[0,1],count:1},'starts'),
      choices: [
        ['scan-edges', 'for start in range(len(edges)):\n    if start in seen:\n        continue', 'The number of edges is not the number of vertices. This can omit vertex 4, and with zero edges it would skip all isolated vertices.', 'wrong: scans 0 and 1 only'],
        ['all-starts', 'for start in range(n):\n    if start in seen:\n        continue', 'Yes. Each vertex gets a chance to start a traversal, including an isolated one. Skip any vertex already reached from an earlier start.', 'scans 0 through 4; skips seen vertices'],
        ['skip-unseen', 'for start in range(n):\n    if start not in seen:\n        continue', 'That skips fresh vertices 2, 3 and 4 and revisits 0 and 1. If seen were initially empty, the loop would never enter a first component.', 'wrong: all unseen starts skipped'],
      ],
    },
    {
      id: 'seed', title: 'Count and seed a newly discovered component exactly once',
      question: 'The loop encounters unseen vertex 2 and the other component {0,1} is already counted. What lines count the new group once, mark its first discovered vertex, and seed the stack?',
      before: 'start = 2; seen = {0,1}; count = 1', correct: 'new-component',
      componentTrace: componentTrace({n:5,edges:[[0,1],[2,3]],graph:[[1],[0],[3],[2],[]],seen:[0,1],count:1,start:2},'seed'),
      choices: [
        ['no-count', '    seen.add(start)\n    stack = [start]', 'This explores the new group but never increments the number of components. The result misses this component.', 'wrong: count stays 1'],
        ['new-component', '    count += 1\n    seen.add(start)\n    stack = [start]', 'Yes. Count the group once at its first unseen vertex. Mark it as discovered before traversal so a road leading back cannot enqueue it again.', 'count = 2; seen = {0,1,2}; stack = [2]'],
        ['count-degree', '    count += len(graph[start])\n    seen.add(start)\n    stack = [start]', 'Degree counts neighboring roads, not components. An isolated vertex has degree zero but must add one component.', 'wrong: adds road degree instead of one group'],
      ],
    },
    {
      id: 'visit', title: 'Use a Python list as a LIFO work stack',
      question: 'The current stack holds 1 and then 2. Which two lines keep exploring until the stack is empty and take the most recently discovered pending vertex?',
      before: 'stack = [1,2]', correct: 'stack-pop',
      componentTrace: componentTrace({n:3,edges:[[0,1],[1,2],[2,0]],graph:[[1,2],[0,2],[1,0]],seen:[0,1,2],count:1,stack:[1,2]},'visit'),
      choices: [
        ['peek-only', '    while stack:\n        node = stack[-1]', 'Peeking never removes the visited entry. When all its neighbors are already seen, the loop still repeats the same node forever.', 'wrong: stack still [1,2]'],
        ['stack-pop', '    while stack:\n        node = stack.pop()', 'Yes. pop() removes the last item, vertex 2, in amortized O(1) time. This is the DFS stack used by the actual mission.', 'node = 2; stack = [1]'],
        ['fifo-list', '    while stack:\n        node = stack.pop(0)', 'FIFO also explores a component correctly, but removing from the front of a Python list shifts the remaining elements and can make the traversal quadratic. Use deque.popleft() for efficient BFS; this approach uses DFS.', 'FIFO visit 1; extra list shifts'],
      ],
    },
    {
      id: 'neighbors', title: 'Mark each unseen neighbor before pushing it',
      question: 'In a triangle 0–1–2–0, vertex 0 has discovered 1 and is now considering 2. More than one already discovered vertex can lead to the same neighbor. Which code discovers each vertex only once?',
      before: 'node = 0; graph[0] = [1,2]; seen = {0,1}; stack = [1]', correct: 'mark-before-push',
      componentTrace: componentTrace({n:3,edges:[[0,1],[1,2],[2,0]],graph:[[1,2],[0,2],[1,0]],node:0,seen:[0,1],count:1,stack:[1]},'neighbors'),
      choices: [
        ['push-without-seen', '        for neighbor in graph[node]:\n            if neighbor not in seen:\n                stack.append(neighbor)', 'This does not mark a newly queued vertex. Multiple routes can keep pushing the same vertices; a cycle can make the work repeat indefinitely.', 'wrong: pushes 2 but seen remains {0,1}'],
        ['mark-before-push', '        for neighbor in graph[node]:\n            if neighbor not in seen:\n                seen.add(neighbor)\n                stack.append(neighbor)', 'Yes. Mark on discovery, not only after a later pop. Any other edge to 2 now finds it in seen, so each vertex is pushed once even in cyclic graphs.', 'seen = {0,1,2}; stack = [1,2]'],
        ['mark-current', '        for neighbor in graph[node]:\n            if neighbor not in seen:\n                seen.add(node)\n                stack.append(neighbor)', 'Adding node again does not mark the newly discovered neighbor. Vertex 2 is still absent from seen and can be pushed repeatedly.', 'wrong: 2 is queued but still undiscovered'],
      ],
    },
    {
      id: 'finish', title: 'Return the number of components, not visited vertices',
      question: 'All five vertices are now seen. They form {0,1}, {2,3} and {4}. Which return value answers the component-count question?',
      before: 'seen = {0,1,2,3,4}; count = 3', correct: 'return-count',
      componentTrace: componentTrace({n:5,edges:[[0,1],[2,3]],graph:[[1],[0],[3],[2],[]],seen:[0,1,2,3,4],count:3,stack:[]},'finish'),
      choices: [
        ['return-seen-size', 'return len(seen)', 'This counts vertices, so it returns five even though there are only three connected groups.', 'wrong: returns 5'],
        ['return-count', 'return count', 'Yes. Each first unseen start added one group, so the answer is 3. Building both adjacency entries and scanning each vertex/edge once is O(V+E) time and O(V+E) auxiliary space including adjacency; the set and stack alone use O(V).', 'returns 3 components'],
        ['return-road-count', 'return len(edges)', 'The number of roads does not determine how many groups exist, especially with cycles or isolated vertices.', 'wrong: returns 2'],
      ],
    },
  ], true);

  const sameTreeBrief = {
    id: 'same-tree', title: 'Same Tree',
    prompt: 'Compare two city directory trees. The same keys can occupy different left/right positions: one tree has key 2 as the left child of 1, the other has 2 as the right child. What comparison preserves both shape and value?',
    correct: 'matching-positions',
    choices: [
      ['sorted-keys', 'Sort and compare the keys from both trees', 'Sorting loses the original shape. Both examples have keys 1 and 2, yet they are different trees.'],
      ['matching-positions', 'Compare the two roots, then recursively compare corresponding left and right children', 'Right. Compare missing nodes, values at each matching position, and both child pairs. The entire shape and every value must match.'],
      ['root-and-count', 'Compare the root keys and the total node count', 'Matching counts and roots do not catch a different branch structure or a different value deeper in the tree.'],
    ],
  };
  const sameTreeOps = operations([
    {
      id: 'missing', title: 'Handle either absent node before reading values',
      question: 'At a matching position, both nodes might be None, or only one might be None. Which guard returns True for two missing nodes and False when exactly one is missing?',
      before: 'case A: p=None, q=None; case B: p=None, q=node(0)', correct: 'none-or-identity',
      choices: [
        ['none-and', 'if p is None and q is None:\n    return True', 'This handles both absent, but a one-absent pair falls through to .val, which raises AttributeError. Both cases need a return.', 'wrong: case B reaches p.val on None'],
        ['none-or-identity', 'if p is None or q is None:\n    return p is q', 'Yes. With at least one missing, identity is True only if both are None. It does not require separately allocated real nodes to be the same object.', 'case A True; case B False'],
        ['any-absent-true', 'if p is None or q is None:\n    return True', 'This accepts one absent node and one present node as equal. Their shapes are different even when their values would otherwise match.', 'wrong: case B True'],
      ],
    },
    {
      id: 'value', title: 'Compare the values of two present nodes',
      question: 'At this position both nodes exist. Each has key 0, but they are separate TreeNode objects. Which guard rejects different values without rejecting separately allocated equal nodes or using zero as a missing marker?',
      before: 'p.val=0; q.val=0; p and q are different objects', correct: 'compare-values',
      choices: [
        ['object-identity', 'if p is not q:\n    return False', 'Different node objects may have equal values and identical descendants. Identity comparison here would reject even a true match.', 'wrong: separate equal nodes rejected'],
        ['compare-values', 'if p.val != q.val:\n    return False', 'Yes. If values differ, the entire pair fails immediately. Equal values allow recursion to continue but do not prove the subtrees match yet.', '0 == 0: continue comparing children'],
        ['values-equal-stop', 'if p.val == q.val:\n    return True', 'This returns early when roots match and never checks differences buried below them. A matching value is only one part of the condition.', 'wrong: deeper mismatches skipped'],
      ],
    },
    {
      id: 'left', title: 'Compare left with left, including missing children',
      question: 'Both roots have key 1. Tree p has key 2 on its left; q has nothing on its left but key 2 on its right. Which recursive call detects this shape difference?',
      before: 'p.left=node(2), q.left=None; q.right=node(2)', correct: 'left-pair',
      choices: [
        ['left-cross', 'left_matches = is_same_tree(p.left, q.right)', 'This compares opposite branches and can accept mirrored arrangements. The same tree requires matching positions, not reversed shape.', 'wrong: compares two key-2 nodes'],
        ['left-pair', 'left_matches = is_same_tree(p.left, q.left)', 'Yes. The recursive call sees one present node and one missing node, so the base case returns False. No value access is attempted on None.', 'left_matches = False'],
        ['left-self', 'left_matches = is_same_tree(p.left, p.left)', 'This compares a branch with itself and says nothing about q’s left subtree.', 'wrong: ignores q.left'],
      ],
    },
    {
      id: 'right', title: 'Compare right with right, even when the left pair matches',
      question: 'A different pair of roots both have key 1 and their left children match. Their right children have key 3, but one deeper right descendant is 4 while the other is 9. Which call examines the corresponding right subtrees?',
      before: 'left_matches=True; p.right.val=3; q.right.val=3; deeper keys 4 and 9', correct: 'right-pair',
      choices: [
        ['right-root-only', 'right_matches = p.right.val == q.right.val', 'This only compares the immediate child keys, misses the deep 4-versus-9 mismatch, and raises if either right child is absent.', 'wrong: returns True for both key 3'],
        ['right-pair', 'right_matches = is_same_tree(p.right, q.right)', 'Yes. Recurse on the corresponding right positions. Every call checks presence and value before descending, so it finds the deeper mismatch.', 'right_matches = False'],
        ['right-repeat-left', 'right_matches = is_same_tree(p.left, q.left)', 'This repeats the left check and ignores the right subtree entirely.', 'wrong: repeats True from left'],
      ],
    },
    {
      id: 'combine', title: 'Require both child pairs to match',
      question: 'The matching roots passed the value check, left_matches=True, and right_matches=False. Which Boolean expression correctly rejects the whole tree pair?',
      before: 'left_matches = True; right_matches = False', correct: 'both-match',
      choices: [
        ['either-matches', 'return left_matches or right_matches', 'OR accepts a single matching side even if the other differs. Identical structure and values require both sides.', 'wrong: True or False gives True'],
        ['both-match', 'return left_matches and right_matches', 'Yes. Both must match. These separate calls compute both child results; a direct recursive and chain could short-circuit the second after the first fails. Worst-case O(n) time for n nodes in the smaller tree (plus constant for empty), O(h) auxiliary recursive stack for h the common recursion depth, up to linear in a skewed tree.', 'True and False gives False'],
        ['matches-equal', 'return left_matches == right_matches', 'Equality would also accept two False results, even though both sides differ. It is not the same as requiring both True.', 'wrong: False == False gives True'],
      ],
    },
  ], true);

  const invertTreeBrief = {
    id: 'invert-tree', title: 'Invert Binary Tree',
    prompt: 'Mirror a branching city directory. A left child must move right, a right child must move left, and their own descendants must mirror too. Which operation builds the full mirror, not just a new ordering at the root?',
    correct: 'mirror-recursively',
    choices: [
      ['swap-root', 'Swap the two children of the root only', 'That moves whole branches but leaves all deeper links in the original orientation. Every node needs a mirror.'],
      ['mirror-recursively', 'Recursively mirror both old child branches and exchange their positions', 'Right. Each call returns the mirrored child root; save both results before updating the parent’s links. A single child also moves to the opposite side.'],
      ['sort-keys', 'Sort the keys in reverse order and write them back', 'The mirror changes the shape and child links, not the ordering of values. Duplicate keys must also keep their node identities.'],
    ],
  };
  const invertTreeOps = operations([
    {
      id: 'empty', title: 'Stop at a missing child',
      question: 'invert_tree(root) may receive None as an empty tree or missing child. It must return a TreeNode or None, not a count. Which base case prevents reading child links on None?',
      before: 'root = None', correct: 'empty-none',
      choices: [
        ['empty-zero', 'if root is None:\n    return 0', 'Zero is an integer, not an absent TreeNode reference. Returning it would insert invalid child links when an ancestor swaps.', 'wrong: returns integer 0'],
        ['empty-none', 'if root is None:\n    return None', 'Yes. An empty branch mirrors to an empty branch. Return before accessing .left or .right.', 'empty tree returns None'],
        ['empty-root-value', 'if not root.val:\n    return None', 'This reads .val on None and treats a real node with key zero as absent. The reference, not its key, determines existence.', 'wrong: None has no .val; zero is a node'],
      ],
    },
    {
      id: 'right', title: 'Mirror the old right branch for the new left link',
      question: 'At node 4, old left is 2 and old right is 7 (whose left and right children are 6 and 9). Which line obtains a fully mirrored branch rooted at 7 without changing node 4’s links yet?',
      before: 'root.val = 4; root.left.val = 2; root.right.val = 7; 7.left = 6, 7.right = 9', correct: 'right-to-left',
      choices: [
        ['right-direct', 'new_left = root.right', 'This saves the right child without mirroring its own children. At node 7, leaves 6 and 9 would remain in the wrong order.', 'wrong: 7 still has left 6, right 9'],
        ['right-to-left', 'new_left = invert_tree(root.right)', 'Yes. The recursive call mirrors the entire old right subtree and returns its root. Save it for the new left link; no parent pointer has changed yet.', 'new_left is node 7 with left 9, right 6'],
        ['same-side-left', 'new_left = invert_tree(root.left)', 'That chooses the old left child for the new left position. A mirror sends it to the opposite side.', 'wrong: new_left is node 2'],
      ],
    },
    {
      id: 'left', title: 'Mirror the old left branch for the new right link',
      question: 'At node 4 the old left child is still node 2 (children 1 and 3). The newly mirrored node 7 is saved in new_left. Which line obtains the mirrored other branch without losing either child?',
      before: 'old root.left = 2; old root.right = 7; new_left = mirrored 7', correct: 'left-to-right',
      choices: [
        ['left-direct', 'new_right = root.left', 'This leaves node 2’s own children unmirrored. It is not enough to reverse only the current pair.', 'wrong: 2 still has left 1, right 3'],
        ['left-to-right', 'new_right = invert_tree(root.left)', 'Yes. Now both saved results point to fully mirrored subtrees, and the original child links at node 4 have not yet been changed.', 'new_right is node 2 with left 3, right 1'],
        ['call-root-again', 'new_right = invert_tree(root)', 'The call receives the same root again, so it never makes progress toward a missing child and can exceed Python’s recursion limit.', 'wrong: recursion repeats root 4'],
      ],
    },
    {
      id: 'swap', title: 'Swap the saved child references without overwriting',
      question: 'The old links are 2 and 7. You saved mirrored 7 in new_left and mirrored 2 in new_right. Which assignment connects them correctly without losing old left? If only one child exists, the other saved reference is simply None.',
      before: 'root.left = 2; root.right = 7; new_left = 7; new_right = 2', correct: 'swap-saved',
      choices: [
        ['overwrite-left', 'root.left = root.right\nroot.right = root.left', 'The second line reads the already overwritten left link. Both now reference node 7; node 2 is lost. Save both results before changing links.', 'wrong: left and right both reference node 7'],
        ['swap-saved', 'root.left, root.right = new_left, new_right', 'Yes. The saved references assign the old right branch to the left and old left branch to the right. A single child moves to the empty side rather than being skipped.', 'root.left = 7; root.right = 2'],
        ['swap-back', 'root.left, root.right = new_right, new_left', 'This reconnects both mirrored branches on their original sides instead of exchanging them.', 'wrong: left remains 2; right remains 7'],
      ],
    },
    {
      id: 'return', title: 'Return the same root with its mirrored child links',
      question: 'Node 4 now has mirrored 7 on the left and mirrored 2 on the right. Which return value gives the caller the entire mirrored tree, not just a branch or a key?',
      before: 'root.val = 4; root.left = 7; root.right = 2', correct: 'return-root',
      choices: [
        ['return-child', 'return new_left', 'This discards the current node and the other branch. Even a leaf would return None.', 'wrong: caller receives only node 7'],
        ['return-root', 'return root', 'Yes. Return the TreeNode reference with changed child links. Each node is visited once, O(n) time; O(h) auxiliary recursive stack space, where h is tree height (up to n for a skewed tree). No extra tree is allocated.', 'returns original node 4, now mirrored'],
        ['return-key', 'return root.val', 'The integer 4 does not contain child links. Recursive callers need the root object of the mirrored subtree.', 'wrong: returns integer 4'],
      ],
    },
  ], true);

  const validateBstBrief = {
    id: 'validate-bst', title: 'Validate Binary Search Tree',
    prompt: 'Check the city address directory for ordering errors. A node 6 can be the left child of 15, yet still be invalid when both are on the right of 10. Which check catches these deeper violations?',
    treePath: {values:[10,15,6],branches:['right','left'],frame:'parent'},
    correct: 'ancestor-bounds',
    choices: [
      ['parent-only', 'Compare each node only with its immediate children', '6 is smaller than 15, but it violates the original root 10’s lower limit. Parent-only checks miss deeper violations.'],
      ['ancestor-bounds', 'Carry strict lower and upper limits inherited from every ancestor', 'Right. Each branch narrows one bound and preserves the other. Every node must lie strictly inside its inherited interval.'],
      ['sort-first', 'Collect all keys and sort them before testing the order', 'Sorting conceals the location of keys in the original tree. An inorder traversal without sorting is another valid approach; inherited bounds can reject early.'],
    ],
  };
  const validateBstOps = operations([
    {
      id: 'helper', title: 'Carry both inherited limits in the recursive helper',
      question: 'A right branch from 10 followed by a left branch from 15 requires a key strictly between 10 and 15. What arguments allow a recursive call to keep both constraints?',
      before: 'node.val = 6; inherited lower = 10, upper = 15', correct: 'carry-bounds',
      choices: [
        ['node-only', 'def valid(node):', 'The node alone does not encode the interval created by distant ancestors. This helper needs both bounds.', 'lost inherited limits'],
        ['carry-bounds', 'def valid(node, lo, hi):', 'Yes. Each recursive frame gets a node and the strict limits that apply to its entire subtree.', 'node=6; lo=10; hi=15'],
        ['one-bound', 'def valid(node, parent):', 'A parent key alone cannot distinguish which earlier ancestor created the opposite limit.', 'parent=15; lost lower 10'],
      ],
    },
    {
      id: 'empty', title: 'An absent subtree satisfies the ordering rule',
      question: 'The next child reference is None. No key exists to violate either bound. Which base case returns before reading node.val?',
      before: 'node = None; lo = 10; hi = 15', correct: 'empty-valid',
      choices: [
        ['empty-invalid', '    if node is None:\n        return False', 'A leaf has two absent children. Rejecting either would invalidate all finite nonempty trees.', 'wrong: every leaf fails'],
        ['empty-valid', '    if node is None:\n        return True', 'Yes. Empty subtrees satisfy both ordering constraints, including an empty root.', 'empty subtree is valid'],
        ['zero-is-empty', '    if not node.val:\n        return True', 'This reads .val before checking existence, and 0 is a valid key that still needs validation.', 'None has no .val; 0 is not absent'],
      ],
    },
    {
      id: 'lower', title: 'Reject a key at or below the inherited lower bound',
      question: 'The node has key 10 and inherited lower limit 10. Duplicates are invalid; None means no lower limit. Which guard catches equality and avoids comparing a key with None?',
      treePath: {values:[10,15,10],branches:['right','left'],frame:'child'},
      before: 'node.val = 10; lo = 10; hi = 15', correct: 'strict-lower',
      choices: [
        ['lower-equality', '    if lo is not None and node.val < lo:\n        return False', 'Using < to reject would allow key 10 when lo is 10. Valid BSTs require strictly greater keys, not equal keys.', 'wrong: duplicate lower key accepted'],
        ['strict-lower', '    if lo is not None and node.val <= lo:\n        return False', 'Yes. The invalid region includes the lower endpoint. Python short-circuits the comparison when lo is None.', '10 <= 10: reject'],
        ['lower-truth', '    if lo and node.val <= lo:\n        return False', 'The number 0 is a valid real bound but is false in a truth test. Check explicitly for None.', 'wrong: zero lower bound skipped'],
      ],
    },
    {
      id: 'upper', title: 'Reject a key at or above the inherited upper bound',
      question: 'Now consider key 15, upper limit 15, lower limit 10. Which complementary Python guard enforces strict upper ordering even when the bound is zero?',
      treePath: {values:[10,15,15],branches:['right','left'],frame:'child'},
      before: 'node.val = 15; lo = 10; hi = 15', correct: 'strict-upper',
      choices: [
        ['upper-equality', '    if hi is not None and node.val > hi:\n        return False', 'The key equals the upper bound; > alone would overlook this duplicate.', 'wrong: duplicate upper key accepted'],
        ['strict-upper', '    if hi is not None and node.val >= hi:\n        return False', 'Yes. An upper limit of 15 permits keys strictly below 15. None, not zero, denotes no upper limit.', '15 >= 15: reject'],
        ['upper-reverse', '    if hi is not None and node.val <= hi:\n        return False', 'This rejects allowed smaller keys, such as 12 within (10,15). The upper test must reject keys that are too large.', 'wrong: valid smaller key rejected'],
      ],
    },
    {
      id: 'left', title: 'Preserve the lower limit while tightening the upper one',
      question: 'At node 15 in the right subtree of 10, its left child has key 6. Which call preserves the inherited lower limit and ensures the left subtree is checked before continuing?',
      treePath: {values:[10,15,6],branches:['right','left'],frame:'parent'},
      before: 'node.val = 15; lo = 10; hi = None; left = 6', correct: 'left-tighten',
      choices: [
        ['drop-lower', '    if not valid(node.left, None, node.val):\n        return False', 'This accepts the illegal key 6 because it forgets the root 10. Both ancestor constraints must survive recursion.', 'wrong interval (None,15)'],
        ['left-tighten', '    if not valid(node.left, lo, node.val):\n        return False', 'Yes. Keep lo=10 and replace hi with 15. Key 6 fails the inherited lower bound, and the left failure propagates.', 'left interval (10,15); 6 rejected'],
        ['swap-left', '    if not valid(node.left, node.val, hi):\n        return False', 'That is the right-child interval. Even a legal left key between 10 and 15 would now fail.', 'wrong interval (15,None)'],
      ],
    },
    {
      id: 'right', title: 'Preserve the upper limit while tightening the lower one',
      question: 'At node 5 in the left subtree of 10, its right child has key 12. Assuming the left subtree already passed, which line returns whether the right subtree is also valid?',
      treePath: {values:[10,5,12],branches:['left','right'],frame:'parent'},
      before: 'node.val = 5; lo = None; hi = 10; right = 12', correct: 'right-tighten',
      choices: [
        ['drop-upper', '    return valid(node.right, node.val, None)', 'This loses the root’s upper limit of 10 and would accept 12. Keep hi unchanged when moving right.', 'wrong interval (5,None)'],
        ['right-tighten', '    return valid(node.right, node.val, hi)', 'Yes. Lower limit becomes 5 and upper stays 10. A right subtree failure becomes the result for this entire subtree.', 'right interval (5,10); 12 rejected'],
        ['skip-right', '    return True', 'The current node and left subtree passing does not establish that the right subtree is ordered. This skips the violation at 12.', 'wrong: unchecked right subtree'],
      ],
    },
    {
      id: 'root', title: 'Start with no ancestor limits',
      question: 'Back in is_valid_bst, the root has no ancestors. Keys may be negative, zero or positive. Which invocation makes no unjustified numeric assumptions?',
      before: 'root exists or is None; no inherited limits', correct: 'root-unbounded',
      choices: [
        ['root-zero', 'return valid(root, 0, None)', 'This incorrectly rejects a negative or zero root. The root has no lower limit.', 'wrong: negative or zero root rejected'],
        ['root-unbounded', 'return valid(root, None, None)', 'Yes. Start with two absent limits and return the helper result. Worst-case O(n) time (each node once) and O(h) auxiliary recursive stack space; h is logarithmic if balanced and can be n if skewed.', 'root interval (None,None)'],
        ['root-key', 'return valid(root, root.val, root.val)', 'The root would equal both strict limits and fail immediately. An empty root would also raise AttributeError.', 'wrong: root excludes itself'],
      ],
    },
  ], true);

  const kthBstBrief = {
    id: 'kth-smallest-bst', title: 'Kth Smallest Element in a BST',
    prompt: 'The city wants the third-smallest address in its ordered directory tree. Each branch on the left contains smaller keys; each branch on the right contains larger keys. Rank k starts at 1 and is valid. How can you visit only as many keys as necessary?',
    correct: 'inorder-stack',
    choices: [
      ['level-order', 'Visit every level from the root downward and count nodes', 'Level order can see a large root before a smaller leaf. It does not preserve sorted key order.'],
      ['inorder-stack', 'Visit left subtree, then node, then right subtree, stopping at rank k', 'Right. Inorder traversal of a BST visits keys in increasing order. Use a list as a stack to remember pending ancestors and stop at the kth pop.'],
      ['right-first', 'Visit right subtree, node, then left subtree and count up from 1', 'Reverse inorder gives the largest keys first. The kth smallest is counted from the other end.'],
    ],
  };
  const kthBstOps = operations([
    {
      id: 'seed', title: 'Start a Python stack of pending nodes',
      question: 'The directory root has key 8, but it may not be smallest. Which empty data structure supports append() and pop() so you can remember an ancestor and retrieve the most recent one?',
      before: 'root.val = 8; k = 3; no pending nodes yet', correct: 'empty-stack',
      choices: [
        ['none-stack', 'stack = None', 'None represents the absence of an object, not an empty stack. The first append(root) would raise AttributeError.', 'no stack object to append to'],
        ['empty-stack', 'stack = []', 'Yes. A Python list is a convenient LIFO stack. Each saved item will be a TreeNode reference, not its integer key.', 'stack = []'],
        ['set-stack', 'stack = set()', 'A set has no append() method; even using add(), its pop() does not promise the most-recent node. Inorder needs last-in, first-out.', 'no guaranteed ancestor order'],
      ],
    },
    {
      id: 'outer', title: 'Continue until the valid rank is reached',
      question: 'A left descent can temporarily leave root as None while the stack still holds unvisited ancestors. The problem guarantees a valid rank. Which outer loop continues until the kth visit returns?',
      before: 'stack initially []; later root can be None with stack nonempty', correct: 'walk-valid-rank',
      choices: [
        ['while-stack', 'while stack:', 'The stack starts empty, so this would skip the whole search. A node must first be saved from root.', 'zero iterations at initialization'],
        ['walk-valid-rank', 'while True:', 'Yes. For a valid 1-indexed k, a visit eventually returns when k reaches 0. If invalid ranks were allowed, a guarded loop and explicit failure handling would be needed.', 'keeps walking until kth visit'],
        ['while-root', 'while root is not None:', 'After visiting a leaf, its right child can be None even when ancestors remain in the stack. The outer loop would stop too soon.', 'stops despite pending ancestors'],
      ],
    },
    {
      id: 'left', title: 'Save each ancestor and descend all the way left',
      question: 'Starting at node 8, then 3, then leaf 1, which code saves the actual nodes while walking down to the smallest unvisited node?',
      before: 'root.val = 8; root.left.val = 3; next left = 1; stack = []', correct: 'push-left',
      choices: [
        ['push-value', '    while root is not None:\n        stack.append(root.val)\n        root = root.left', 'This stores integers, not nodes. After popping, an integer has no .val or .right child to continue the traversal.', 'stack holds keys [8,3,1], not node references'],
        ['push-left', '    while root is not None:\n        stack.append(root)\n        root = root.left', 'Yes. Save each node before following its left link. When root is None, the last saved node is the smallest unvisited one.', 'stack nodes [8,3,1]; root = None'],
        ['push-right', '    while root is not None:\n        stack.append(root)\n        root = root.right', 'That walks toward larger keys first. The kth smallest starts on the left, not the right.', 'walks to the largest side first'],
      ],
    },
    {
      id: 'visit', title: 'Pop the most recently saved node',
      question: 'The stack holds node references [8,3,1], where 1 was saved last. Which Python operation retrieves the next smallest node and removes it from the pending stack?',
      before: 'stack nodes [8,3,1]; root = None; k = 3', correct: 'pop-last',
      choices: [
        ['pop-first', '    root = stack.pop(0)', 'pop(0) removes the oldest saved ancestor, node 8, before its smaller descendants. This is FIFO; the inorder stack needs LIFO.', 'wrong first visit: node 8'],
        ['pop-last', '    root = stack.pop()', 'Yes. pop() without an index removes the last saved node, 1. The other ancestors stay pending.', 'visit node 1; stack nodes [8,3]'],
        ['peek-last', '    root = stack[-1]', 'Peeking finds node 1 but does not remove it. A later iteration can count the same node again.', 'node 1 still pending'],
      ],
    },
    {
      id: 'rank', title: 'Count exactly one visited node',
      question: 'k was 3. You just popped and visited node 1, while 8 and 3 are still pending. Which line reduces the remaining rank by exactly one?',
      before: 'k = 3; visited 1; pending nodes [8,3]', correct: 'decrement-visit',
      choices: [
        ['count-pending', '    k -= len(stack)', 'Those two pending ancestors have not been visited. Counting them now skips a rank.', 'wrong k = 1'],
        ['decrement-visit', '    k -= 1', 'Yes. Each pop visits precisely one node in sorted order. Saving ancestors on the way down is not a visit.', 'k = 2 after visiting 1'],
        ['increase-rank', '    k += 1', 'The remaining rank should shrink as nodes are visited. Increasing it moves away from the stopping condition.', 'wrong k = 4'],
      ],
    },
    {
      id: 'stop', title: 'Return the value as soon as the kth node is visited',
      question: 'The traversal later pops node 4 as the third visit (1, 3, 4), so the remaining k is now 0. Which branch returns the requested integer without examining another subtree?',
      before: 'visited 1,3,4; root.val = 4; k = 0', correct: 'return-value',
      choices: [
        ['return-one', '    if k == 1:\n        return root.val', 'Since k was reduced after each visit, checking 1 returns one visit too early (node 3 for initial k=3).', 'wrong: returned node 3 value too early'],
        ['return-value', '    if k == 0:\n        return root.val', 'Yes. This problem asks for the integer key, unlike Lowest Common Ancestor which returns a node. Stop before reading the right child. O(h+k) time and O(h) auxiliary stack space: k visits plus at most h saved-but-unvisited nodes; h is tree height and can be n on a skewed tree.', 'returns integer 4 at rank 3'],
        ['return-node', '    if k == 0:\n        return root', 'This returns the TreeNode object instead of the required key. Return .val for this mission.', 'TreeNode object, not integer 4'],
      ],
    },
    {
      id: 'right', title: 'If not done, explore the right subtree before another pop',
      question: 'Revisit the earlier state: after popping node 3, k is 1. Its right child is 6, with left child 4. Which move prepares the next iteration to find node 4 instead of immediately counting node 6 or ignoring its subtree?',
      before: 'root.val = 3; k = 1; right = 6, whose left = 4', correct: 'right-next',
      choices: [
        ['left-again', '    root = root.left', 'The left subtree of node 3 has already been visited. Walking left again can count node 1 twice.', 'wrong: returns to visited node 1'],
        ['right-next', '    root = root.right', 'Yes. The next outer iteration again descends as far left as possible, now from 6 to 4. If the right subtree is empty, the next pending ancestor is popped instead.', 'root references 6; next left descent reaches 4'],
        ['return-right', '    return root.right.val', 'The right child is 6, but node 4 below it is smaller. Returning the child immediately skips the next proper inorder visit.', 'wrong: returns 6 instead of 4'],
      ],
    },
  ], true);

  const lcaBrief = {
    id: 'lca-bst', title: 'Lowest Common Ancestor of a BST',
    prompt: 'Two requested address nodes are in the city’s ordered directory tree. At each junction, smaller keys are on the left and greater keys on the right. Find their deepest shared ancestor, which may be one of the requested nodes. What makes the search fast?',
    correct: 'directed-walk',
    choices: [
      ['closest-value', 'Find the node whose value is closest to the two target values', 'Numeric closeness does not identify an ancestor. Both nodes must descend from (or equal) that actual node.'],
      ['directed-walk', 'Walk one branch when both targets are on the same side; otherwise stop at this node', 'Right. BST ordering lets us discard the opposite branch. If targets split, or one equals the current node, this is the deepest shared ancestor.'],
      ['scan-both', 'Always traverse both subtrees and compare every value', 'A general tree search can work, but it ignores the ordering that makes a single directed walk sufficient for a BST.'],
    ],
  };
  const lcaOps = operations([
    {
      id: 'loop', title: 'Walk actual tree nodes',
      question: 'root is a TreeNode, not a list or a numeric index. Which loop keeps examining a current node as long as there is one?',
      before: 'root.val = 6; p.val = 2; q.val = 4', correct: 'while-node',
      choices: [
        ['while-value', 'while root.val:', 'A value of 0 is valid; negative values are also valid. This is a truth test on the key rather than whether a node exists.', 'stops incorrectly at a node with value 0'],
        ['while-node', 'while root is not None:', 'Yes. This checks the actual node reference. With both target nodes present, their common ancestor is reached before the walk runs out of nodes.', 'current node 6 is present'],
        ['while-index', 'for root in range(len(root)):', 'TreeNode has children, not list indices or a length. The next node follows one branch.', 'TreeNode is not an indexed collection'],
      ],
    },
    {
      id: 'left-condition', title: 'Both targets must lie strictly left',
      question: 'At 6, p = 2 and q = 4 are both smaller. Which Python condition guarantees both nodes lie in the left subtree, without descending past a target?',
      before: 'root.val = 6; p.val = 2; q.val = 4', correct: 'both-smaller',
      choices: [
        ['either-smaller', '    if p.val < root.val or q.val < root.val:', 'With p = 2 and q = 8, this would incorrectly go left and lose the target on the right. Both must be smaller.', 'wrong for split targets 2 and 8'],
        ['both-smaller', '    if p.val < root.val and q.val < root.val:', 'Yes. The strict comparisons mean neither target is this node, and both are somewhere in the left subtree.', 'both 2 and 4 lie left of 6'],
        ['left-equality', '    if p.val <= root.val and q.val <= root.val:', 'If p = 6 and q = 2, the current node is already their ancestor. Including equality would descend past it.', 'wrong when a target equals 6'],
      ],
    },
    {
      id: 'left-move', title: 'Move the reference to the left child',
      question: 'In a separate search for 3 and 5, both are strictly smaller than 6, and the left child is node 2 (its right subtree contains 4, 3 and 5). Which line continues one level down?',
      before: 'root.val = 6; root.left.val = 2; targets 3 and 5', correct: 'move-left',
      choices: [
        ['return-left', '        return root.left', 'Node 2 is above both targets, but the deeper node 4 is their common ancestor. Keep walking until the split.', 'stops before checking node 2'],
        ['move-left', '        root = root.left', 'Yes. Reassign the local reference, not the tree’s links. Next iteration examines the left child.', 'root now references node 2'],
        ['overwrite-node', '        root.val = root.left.val', 'This mutates the tree key rather than moving to the child. It damages the BST and loses the next step.', 'mutates node 6; does not descend'],
      ],
    },
    {
      id: 'right-condition', title: 'Both targets must lie strictly right',
      question: 'Now consider a separate search starting at 6 with targets 8 and 9. After the left condition fails, which branch rules out split targets and equality?',
      before: 'root.val = 6; p.val = 8; q.val = 9', correct: 'both-greater',
      choices: [
        ['right-equality', '    elif p.val >= root.val and q.val >= root.val:', 'At node 8 on the next iteration, p = 8 equals the current node. Descending again would lose the correct ancestor.', 'wrong: descends past target node 8'],
        ['both-greater', '    elif p.val > root.val and q.val > root.val:', 'Yes. Both keys are strictly greater, so both lie in the right subtree. At node 8 the equality will stop this branch.', 'both 8 and 9 lie right of 6'],
        ['either-greater', '    elif p.val > root.val or q.val > root.val:', 'If one target is on either side, this would descend into only the right branch and lose the left target.', 'wrong for split targets 2 and 8'],
      ],
    },
    {
      id: 'right-move', title: 'Follow one right child, not a new stack',
      question: 'In a separate tree, targets 9 and 10 lie right of node 6. Its right child is node 8, whose right child is node 9 with child 10. Which line moves to node 8 for the next comparison?',
      before: 'root.val = 6; root.right.val = 8; targets 9 and 10', correct: 'move-right',
      choices: [
        ['move-wrong-side', '        root = root.left', 'The left subtree holds smaller keys, so neither greater target is there.', 'loses both requested nodes'],
        ['move-right', '        root = root.right', 'Yes. The loop follows one branch. At node 8, both keys are still greater; the next comparison continues to node 9.', 'root now references node 8'],
        ['return-right', '        return root.right', 'Node 8 is above both targets here, but node 9 is their deepest common ancestor. Examine node 8 before returning.', 'premature return on a deeper BST'],
      ],
    },
    {
      id: 'split', title: 'Return the actual ancestor at split or equality',
      question: 'At node 8 with p = 8 and q = 9, neither strict same-side test passes. At node 6 with p = 2 and q = 8 neither passes either. What should the final branch return?',
      before: 'equality at 8, split at 6; either is a common ancestor', correct: 'return-node',
      choices: [
        ['return-key', '    else:\n        return root.val', 'The numeric key is not the requested TreeNode. The judge displays the returned node’s value, but your function should return the node itself.', 'returns integer 8, not node 8'],
        ['return-node', '    else:\n        return root', 'Yes. This is the deepest common ancestor: neither child can contain both targets. Negative keys obey the same strict ordering. The directed walk costs O(h) time, O(1) auxiliary space; h may be n in a skewed tree, or logarithmic in a balanced tree.', 'returns actual node 8 (or node 6 at split)'],
        ['keep-descending', '    else:\n        root = root.right', 'At a split or an exact target, either descent leaves at least one target behind. The search must stop.', 'loses ancestor node 8'],
      ],
    },
  ], true);

  const subsetsBrief = {
    id: 'subsets', title: 'Subsets',
    prompt: 'The city can choose any combination of its distinct upgrades, including choosing none. For each new upgrade, every existing selection has two possibilities: leave it out or include it. How can you enumerate all selections?',
    correct: 'include-exclude',
    choices: [
      ['take-all', 'Keep only the current selection including every upgrade', 'That gives only the full set. The empty selection and every smaller subset are also required.'],
      ['include-exclude', 'Keep existing subsets, and make new copies that include each next value', 'Right. Each old subset represents excluding the next value; its new copy includes that value. With unique inputs, these two disjoint groups double the number of subsets each step.'],
      ['adjacent-only', 'Return only consecutive slices of the input', 'Subsets do not have to be consecutive. For [1,2,3], [1,3] is also a valid subset.'],
    ],
  };
  const subsetsOps = operations([
    {
      id: 'seed', title: 'Seed the answer with the empty subset',
      question: 'The empty input has exactly one subset, the empty selection. Which Python initialization also gives the first new value a subset to extend?',
      before: 'nums = []; no values considered yet', correct: 'empty-subset',
      choices: [
        ['empty-output', 'out = []', 'An empty result list means zero subsets. It also gives the first iteration nothing to extend, so every later result stays empty.', 'out = [] (no subsets)'],
        ['empty-subset', 'out = [[]]', 'Yes. The outer list stores results; its one inner empty list represents choosing none. When processing the first value, this produces its one-element subset.', 'out = [[]] (one subset)'],
        ['one-index', 'out = [[0]]', 'Zero is a real possible input value, not a marker for the empty selection. Never invent an element.', 'out = [[0]] (invented value)'],
      ],
    },
    {
      id: 'scan', title: 'Use the actual next input value',
      question: 'nums = [4,-2,0]. Which loop reads each unique value in its original order, including negative values and zero, rather than using positions?',
      before: 'First element = 4; second = -2; last = 0', correct: 'loop-values',
      choices: [
        ['loop-index', 'for value in range(len(nums)):', 'This binds value to indices 0,1,2 rather than 4,-2,0. The answer must contain input values, not positions.', 'value = 0,1,2 (wrong values)'],
        ['loop-values', 'for value in nums:', 'Yes. For each distinct input value, make both the exclude and include possibilities. No sorting, mutation or filtering is needed.', 'value = 4,-2,0'],
        ['positive-only', 'for value in (x for x in nums if x > 0):', 'Negative integers and zero are valid elements, not conditions for skipping. This misses many required subsets.', 'value = 4 only'],
      ],
    },
    {
      id: 'copies', title: 'Make new independent subsets from the old snapshot',
      question: 'Before processing -2, out = [[],[4]]. Which Python line creates the two include copies without mutating either old subset or aliasing it?',
      before: 'out = [[],[4]]; value = -2', correct: 'independent-copies',
      choices: [
        ['alias-old', '    with_value = [part for part in out]', 'This creates a new outer list of references to the same old inner lists. It neither includes -2 nor creates independent subsets; subsequent changes to an aliased list would affect both results.', 'with_value = [[],[4]] (old aliases)'],
        ['independent-copies', '    with_value = [part + [value] for part in out]', 'Yes. Each concatenation creates a new inner list containing the old subset plus -2. The comprehension finishes before out is extended, so this value is included only once in each new subset.', 'with_value = [[-2],[4,-2]]; out unchanged'],
        ['mutate-old', '    with_value = [part.append(value) for part in out]', 'append() changes the old lists themselves and returns None. This destroys the exclude choices and builds a list of None instead of subsets.', 'out changes; with_value = [None,None]'],
      ],
    },
    {
      id: 'extend', title: 'Preserve excludes and add all includes',
      question: 'out = [[],[4]] and with_value = [[-2],[4,-2]]. Which operation keeps the existing subsets while adding each new include subset separately?',
      before: 'Two old excludes; two new includes; -2 processed', correct: 'extend-old',
      choices: [
        ['overwrite-old', '    out = with_value', 'This discards the exclude choices [] and [4]. Both groups must remain in the final output.', 'out = [[-2],[4,-2]] (only includes)'],
        ['extend-old', '    out.extend(with_value)', 'Yes. Extend adds each new subset as a separate element. Because the input values are unique, every include subset is new and the count doubles.', 'out = [[],[4],[-2],[4,-2]]'],
        ['nest-output', '    out.append(with_value)', 'append() would add the whole collection as one nested element, not the two new subsets individually.', 'out = [[],[4],[[-2],[4,-2]]]'],
      ],
    },
    {
      id: 'finish', title: 'Return the complete power set after all values',
      question: 'For nums = [4,-2,0], each of the three distinct values independently has include/exclude choices, so there must be eight subsets. Which line returns the entire result, including the empty subset?',
      before: 'After 4: 2 subsets; after -2: 4; after 0: 8', correct: 'return-all',
      choices: [
        ['last-includes', 'return with_value', 'This returns only the subsets including the final value. For empty input with_value is not even defined.', 'loses all last-value excludes'],
        ['return-all', 'return out', 'Yes. All 2^n distinct subsets are in out. Copying and storing their elements takes O(n·2^n) time and output space (plus list overhead). Recursive include/exclude is another approach: copy at each leaf, pop on backtracking, and use O(n) auxiliary stack/path beyond output.', 'returns all 8 subsets, including []'],
        ['return-size', 'return len(out)', 'The problem asks for the actual list of subsets, not just the number of them.', 'returns 8 (not the subsets)'],
      ],
    },
  ], true);

  const cityOnly = new Map([[shelfBrief.id, shelfBrief], [stockBrief.id, stockBrief]]);
  const ownJob = new Map([[stackBrief.id, stackBrief], [queueBrief.id, queueBrief], [recursionBrief.id, recursionBrief], [threeSumBrief.id, threeSumBrief], [heapBrief.id, heapBrief], [linkedBrief.id, linkedBrief], [scheduleBrief.id, scheduleBrief], [trieBrief.id, trieBrief], [wildcardBrief.id, wildcardBrief], [medianBrief.id, medianBrief], [temperaturesBrief.id, temperaturesBrief], [courseBrief.id, courseBrief], [coinBrief.id, coinBrief], [windowBrief.id, windowBrief], [minWindowBrief.id, minWindowBrief], [replaceBrief.id, replaceBrief], [subarrayBrief.id, subarrayBrief], [productBrief.id, productBrief], [mergeBrief.id, mergeBrief], [robberBrief.id, robberBrief], [wordBrief.id, wordBrief], [rotatedBrief.id, rotatedBrief], [anagramGroupBrief.id, anagramGroupBrief], [containerBrief.id, containerBrief], [jumpBrief.id, jumpBrief], [decodeBrief.id, decodeBrief], [pathsBrief.id, pathsBrief], [lisBrief.id, lisBrief], [partitionBrief.id, partitionBrief], [minPathBrief.id, minPathBrief], [orangesBrief.id, orangesBrief], [meetingBrief.id, meetingBrief], [kthBrief.id, kthBrief], [comboBrief.id, comboBrief], [topKBrief.id, topKBrief], [palindromeBrief.id, palindromeBrief], [subsetsBrief.id, subsetsBrief], [lcaBrief.id, lcaBrief], [kthBstBrief.id, kthBstBrief], [validateBstBrief.id, validateBstBrief], [invertTreeBrief.id, invertTreeBrief], [sameTreeBrief.id, sameTreeBrief], [componentsBrief.id, componentsBrief], [redundantBrief.id, redundantBrief], [mergeListsBrief.id, mergeListsBrief], [reverseListBrief.id, reverseListBrief], [middleListBrief.id, middleListBrief], [lastStoneBrief.id, lastStoneBrief], [histogramBrief.id, histogramBrief], [minimumBrief.id, minimumBrief], [insertBrief.id, insertBrief], [anagramBrief.id, anagramBrief]]);
  const get = id => ownJob.get(id) ?? cityOnly.get(id) ?? prompts.find(prompt => prompt.id === id);
  // Offer plot-specific recall only when the real active job supplies its brief.
  const getForChallenge = (id, activeJobBrief) => cityOnly.has(id) && !activeJobBrief ? undefined : get(id);
  const answer = (state, id) => state?.approachPractice?.[id];
  const seen = (state, id) => !!get(id) && Object.hasOwn(state?.approachPractice ?? {}, id);

  function expose(state, id) {
    if (!state || !get(id) || seen(state, id)) return false;
    const old = state.approachPractice;
    state.approachPractice = { ...(old && typeof old === 'object' ? old : {}), [id]: null };
    return true;
  }

  function choose(state, id, key) {
    if (!seen(state, id) || answer(state, id) !== null || !get(id).choices.some(choice => choice[0] === key)) return false;
    state.approachPractice[id] = key;
    return true;
  }

  // Optional delayed retrieval of *specific concrete operations* missed in
  // same-job Think first. Never infer an old miss from a saved approach answer,
  // or persist one from merely opening a card. Each record is isolated from
  // mission, mastery, scratch, mixed and held-out evidence.
  const missedOperations = (() => {
    const delay = 24 * 60 * 60 * 1000;
    const make = (mode, step, model, title, before, correct, choices) =>
      ({id:mode+'-'+step,mode,step,model,title,before,correct,choices});
    const cards = [
      make('stack','push',stackOps,'List append and return value',
        'items = [8, 3]\nprint(items.append(5), len(items))','none-three',[
          ['list-three','[8, 3, 5] 3','append changes the list in place; its return value is None, not the changed list.'],
          ['none-three','None 3','Right. append(5) adds a third item and returns None.'],
          ['none-two','None 2','append modifies the list, so len(items) is now 3.']]),
      make('stack','pop',stackOps,'List pop and the new top',
        'items = [8, 3, 5]\nremoved = items.pop()\nprint(removed, items[-1])','five-three',[
          ['eight-five','8 5','pop() with no index removes the last item, not the first.'],
          ['five-five','5 5','pop removes 5 as well as returning it. The new last item is 3.'],
          ['five-three','5 3','Right. pop takes 5 from the end; the remaining top is 3.']]),
      make('dictionary','lookup',dictionaryOps,'Dictionary key lookup vs membership',
        "positions = {'Gate': 0, 'Docks': 4}\nprint(positions['Gate'], 'Gate' in positions)",'zero-true',[
          ['zero-true','0 True','Right. Brackets retrieve the stored index 0; in checks whether the key exists.'],
          ['true-true','True True','Only the membership test produces a boolean. The bracket lookup retrieves 0.'],
          ['zero-false','0 False','The key Gate exists even though its stored value is 0. Membership tests keys, not value truthiness.']]),
      make('dictionary','order',dictionaryOps,'Read an old index before updating',
        'prior = {7: 0}\nn, i = 7, 2\nold = prior[n]\nprior[n] = i\nprint(old, prior[n])','zero-two',[
          ['two-two','2 2','Reading before the assignment stores the old integer 0; the later dictionary update does not change it.'],
          ['zero-two','0 2','Right. Read index 0 before replacing it with 2. Overwriting first would lose the earlier index.'],
          ['zero-zero','0 0','The lookup preserves old as 0, but the assignment changes the dictionary entry to 2.']]),
      make('set','remember',setOps,'Set membership before inserting',
        'seen = {2}\nn = 9\nold = n in seen\nseen.add(n)\nprint(old, n in seen)','false-true',[
          ['true-true','True True','The first test happens before add(9), so 9 is not in the set yet.'],
          ['false-true','False True','Right. The membership test is False before add and True afterward.'],
          ['false-false','False False','add modifies the set, so the second membership test is True.']]),
      make('queue','dequeue',queueOps,'Deque removal and remaining front',
        'from collections import deque\nq = deque([7, 4])\nq.append(9)\nfirst = q.popleft()\nprint(first, q[0])','seven-four',[
          ['nine-seven','9 7','That would describe pop() at the back. popleft() removes the oldest item, 7.'],
          ['seven-seven','7 7','popleft removes the item as well as returning it; the next front is 4.'],
          ['seven-four','7 4','Right. popleft returns 7, leaving 4 at the front.']]),
      make('recursion','base',recursionOps,'Recursive base case and zero',
        'def depth(n):\n    if n is None:\n        return 0\n    return 1 + depth(None)\nprint(depth(None), depth(0))','zero-one',[
          ['zero-one','0 1','Right. None stops with 0; integer 0 is not None, so its call counts one node.'],
          ['zero-zero','0 0','The guard checks None identity, not truthiness. Integer 0 still reaches the recursive expression.'],
          ['one-two','1 2','The base case explicitly returns 0, not 1.']]),
      make('recursion','combine',recursionOps,'Combine recursive branch depths',
        'def combine(left, right):\n    return 1 + max(left, right)\nprint(combine(2, 4))','five',[
          ['four','4','max gives 4, but the current node contributes one more.'],
          ['seven','7','Adding both depths joins branches instead of measuring one longest path.'],
          ['five','5','Right. The deeper path has 4 nodes, plus one for the current node.']]),
      // Distinct delayed snippets keyed to actual source operations, never a
      // new generic pattern score. Keep the original eight ids unchanged.
      make('minimum','smaller',minimumOps,'Keep a possible minimum midpoint',
        'nums = [9, 10, 2, 4, 6]\nleft, right = 0, 4\nmid = (left + right) // 2\nif nums[mid] > nums[right]:\n    left = mid + 1\nelse:\n    right = mid\nprint(left, right, nums[right])','zero-two-two',[
          ['zero-one-ten','0 1 10','That would use right = mid - 1. The inclusive range must keep index 2 when it may itself hold the smallest value.'],
          ['three-four-six','3 4 6','That would advance left past the midpoint. But nums[mid] is 2, below the right edge 6, so this is the other branch.'],
          ['zero-two-two','0 2 2','Right. mid is 2 and nums[mid] < nums[right]. right = mid retains the value 2; left stays 0.']]),
      make('lastStone','negate',lastStoneOps,'Recover original max-heap weights from negative keys',
        'import heapq\nstones = [3, 11, 8]\nkeys = [-x for x in stones]\nheapq.heapify(keys)\nprint(-heapq.heappop(keys), -heapq.heappop(keys), stones[0])','eleven-eight-three',[
          ['three-eight-three','3 8 3','That is ascending original weight order. The min-heap actually sees -11 then -8, so decoding gives the largest weights first.'],
          ['eleven-eight-three','11 8 3','Right. Negating reverses priority, then negating each popped key recovers 11 and 8. The separate input stones list still starts with 3.'],
          ['negative-eleven-eight-three','-11 -8 3','These are the stored keys, not the printed weights. The extra minus on each pop restores the positive original.']]),
      make('lastStone','heapify',lastStoneOps,'Heapify mutates but returns None',
        'import heapq\nkeys = [-3, -11, -8]\nresult = heapq.heapify(keys)\nprint(result, keys[0])','none-negative-eleven',[
          ['true-negative-eleven','True -11','heapify is an in-place operation, not a success predicate. It returns None rather than True.'],
          ['none-negative-eleven','None -11','Right. result is None; keys is still the same list but now its smallest key, -11, is the heap root.'],
          ['none-negative-three','None -3','The return is None, but heapify rearranges keys in place. The smallest key becomes -11 at index zero.']]),
      make('containerWater','move',containerOps,'Move the shorter wall and recompute width',
        'height = [2, 9, 7, 6]\nleft, right = 0, 3\nif height[left] < height[right]:\n    left += 1\nelse:\n    right -= 1\nprint(left, right, (right - left) * min(height[left], height[right]))','one-three-twelve',[
          ['zero-two-four','0 2 4','That moves the taller right wall. The left height 2 is the actual limiting wall, so the condition increments left.'],
          ['one-two-seven','1 2 7','That moves both pointers. Only the shorter left wall is discarded by this if/else, preserving right at index 3.'],
          ['one-three-twelve','1 3 12','Right. Height 2 < 6 moves left to 1. The new width is 2 and the shorter new height is 6, giving area 12.']]),
      make('window','shrink',windowOps,'Remove actual left characters until a duplicate fits',
        's = "cadba"\nseen = set(s[:4])\nleft = 0\nch = s[4]\nwhile ch in seen:\n    seen.remove(s[left])\n    left += 1\nprint(left, ch in seen, len(seen))','two-false-two',[
          ['one-true-three','1 True 3','An if would remove only c, leaving the earlier a. while repeats until the incoming a is absent.'],
          ['one-false-three','1 False 3','That removes a directly while moving the left pointer only once, leaving a set inconsistent with the substring. Remove s[left], not ch.'],
          ['two-false-two','2 False 2','Right. Remove c then a; left reaches 2. Only d and b remain, so a is absent and the set length is 2.']]),
      make('uniquePaths','combine',pathsOps,'Rolling row uses the freshly updated left count',
        'row = [1, 4, 10]\nfor col in range(1, len(row)):\n    row[col] += row[col - 1]\nprint(row)','one-five-fifteen',[
          ['one-five-fourteen','[1, 5, 14]','That uses old left value 4 at column 2. The prior iteration has already updated row[1] to 5.'],
          ['one-one-one','[1, 1, 1]','That copies the left neighbor instead of adding it. The old above count is part of the new total.'],
          ['one-five-fifteen','[1, 5, 15]','Right. First 4+1 makes 5; next 10+5 makes 15. Column zero is unchanged.']]),
      make('oranges','wave',orangesOps,'Freeze the FIFO wave length before adding new cells',
        'from collections import deque\nready = deque([2, 5])\nfor _ in range(len(ready)):\n    cell = ready.popleft()\n    ready.append(cell + 10)\nprint(list(ready))','twelve-fifteen',[
          ['two-twentyfive','[2, 25]','That pops from the right: the newly appended 15 is processed immediately. popleft consumes the original front instead.'],
          ['two-five-twelve-fifteen','[2, 5, 12, 15]','That peeks or appends without removing old cells. popleft removes each original frontier item.'],
          ['twelve-fifteen','[12, 15]','Right. range(len(ready)) fixes two iterations. Both original items leave from the front; newly appended 12 and 15 wait for the next wave.']]),
    ];
    const keyFor = id => 'codeopolis.missedOperation.v1.' + id;
    const find = id => cards.find(c=>c.id===id);
    const sourceCard = (mode,step) => cards.find(c=>c.mode===mode&&c.step===step);
    const wrongSource = (card,answer) => {
      const source=card?.model.steps.find(s=>s.id===card.step);
      return !!source&&answer!==source.correct&&source.choices.some(c=>c[0]===answer);
    };
    const validAt = n => Number.isSafeInteger(n)&&n>0&&Number.isFinite(new Date(n).getTime());
    const validAnswer = (card,a) => card.choices.some(c=>c[0]===a);
    function load(storage,id){
      const card=find(id);if(!card)return null;
      try{
        const row=JSON.parse(storage?.getItem(keyFor(id))||'null');
        if(!row||!validAt(row.sourceAt)||!validAt(row.sourceAt+delay)||!wrongSource(card,row.sourceAnswer))return null;
        const validResult=r=>r&&validAt(r.at)&&r.at>=row.sourceAt+delay&&validAnswer(card,r.answer);
        if(row.first!=null&&(!validResult(row.first)||!validResult(row.latest)||row.latest.at<row.first.at))return null;
        if(row.first==null&&row.latest!=null)return null;
        return {sourceAt:row.sourceAt,sourceAnswer:row.sourceAnswer,first:row.first?{at:row.first.at,answer:row.first.answer}:null,
          latest:row.latest?{at:row.latest.at,answer:row.latest.answer}:null};
      }catch{return null}
    }
    function write(storage,id,row){try{storage?.setItem(keyFor(id),JSON.stringify(row));return !!storage}catch{return false}}
    function noteMiss(storage,mode,step,answer,now=Date.now()){
      const card=sourceCard(mode,step);
      if(!wrongSource(card,answer)||!validAt(now)||!validAt(now+delay))return false;
      try{if(storage?.getItem(keyFor(card.id))!=null)return false}catch{return false}
      return write(storage,card.id,{sourceAt:now,sourceAnswer:answer,first:null,latest:null});
    }
    function rows(storage,now=Date.now()){
      return cards.flatMap(card=>{
        const row=load(storage,card.id);if(!row)return [];
        const due=row.sourceAt+delay;
        return [{card,...row,due,status:now<due?'waiting':row.first?'reviewed':'ready'}];
      }).sort((a,b)=>a.due-b.due||a.card.id.localeCompare(b.card.id));
    }
    function summary(storage,now=Date.now()){
      const pending=rows(storage,now),ready=pending.filter(row=>row.status==='ready');
      const first=ready[0]?.card;
      return {dueCount:ready.length,next:first?{id:first.id,title:first.title}:null,
        opensAt:pending.find(row=>row.status==='waiting')?.due??null};
    }
    function choose(storage,id,answer,retry=false,now=Date.now()){
      const card=find(id),row=load(storage,id);
      if(!card||!row||!validAnswer(card,answer)||!validAt(now)||now<row.sourceAt+delay
        ||now<(row.latest?.at||0)||!!row.first!==!!retry)return false;
      const result={at:now,answer};
      return write(storage,id,{...row,first:row.first||result,latest:result});
    }
    return {cards,keyFor,sourceCard,load,noteMiss,rows,summary,choose};
  })();

  // Open practice is deliberately not the delayed-review bank: its Python,
  // outputs and choices are separate, so rehearsing now cannot reveal the
  // exact item a learner may have due tomorrow. This registry accepts no
  // game state/storage and creates no evidence or reward.
  const anytimeOperations=(()=>{
    const topics=[
      {id:'lists',title:'Lists and stacks'},
      {id:'lookup',title:'Dictionaries and sets'},
      {id:'queues',title:'Queues and breadth-first waves'},
      {id:'recursion',title:'Recursion'},
      {id:'search',title:'Binary search and moving windows'},
      {id:'heaps',title:'Heaps'},
      {id:'dp',title:'Dynamic programming'},
      {id:'list-lookups',title:'Build lookups from lists'}
    ];
    const card=(source,topic,title,before,correct,choices)=>({source,topic,title,before,correct,choices});
    const variants=[
      card('stack-push','lists','Append changes a list in place',
        'values = [4]\nresult = values.append(9)\nprint(result, values[-1])','none-nine',[
          ['nine-nine','9 9','append does not return the added item. It changes values in place and returns None.'],
          ['none-nine','None 9','Correct. append returns None, and the new last element is 9.'],
          ['none-four','None 4','The return value is None, but the list was changed. Its last element is now 9.']]),
      card('stack-pop','lists','Pop removes and returns the top',
        'items = [6, 2, 8]\nlast = items.pop()\nprint(len(items), last, items[-1])','two-eight-two',[
          ['three-eight-eight','3 8 8','pop does not merely peek at the last item. It removes 8, leaving two values.'],
          ['two-eight-two','2 8 2','Correct. pop removes the last value 8; two items remain and the new top is 2.'],
          ['two-six-eight','2 6 8','That removes the first item, as pop(0) would. Unindexed pop takes the last item.']]),
      card('dictionary-lookup','lookup','Key presence is not value truthiness',
        "flags = {'a': False, 'b': True}\nprint(flags['a'], 'a' in flags, 'z' in flags)",'false-true-false',[
          ['false-false-false','False False False','The value at a is False, but the key exists. Dictionary membership checks keys, not their truthiness.'],
          ['false-true-false','False True False','Correct. Access returns the stored False; a is present, whereas z is absent.'],
          ['true-true-false','True True False','Brackets do not test membership. The bracket lookup returns the actual stored value, False.']]),
      card('dictionary-order','lookup','Preserve a value before updating its key',
        'prior = {4: 5}\nold = prior[4]\nprior[4] = 0\nprint(old, prior[4])','five-zero',[
          ['zero-zero','0 0','The lookup occurs before the assignment; old keeps the earlier integer 5.'],
          ['five-five','5 5','old retains 5, but the assignment changes the dictionary entry itself to 0.'],
          ['five-zero','5 0','Correct. Read the old index first, then overwrite the dictionary slot.']]),
      card('set-remember','lookup','A repeated set insertion is not a second item',
        'seen = {"a", "b"}\nknown = "a" in seen\nseen.add("a")\nprint(known, len(seen))','true-two',[
          ['true-three','True 3','Sets store each distinct element once; adding an already present a does not increase length.'],
          ['false-two','False 2','a was already present before add, so the membership check is True.'],
          ['true-two','True 2','Correct. The membership check is True and adding the repeated item leaves two elements.']]),
      card('queue-dequeue','queues','FIFO removes the oldest item',
        'from collections import deque\nq = deque([9, 2])\nfirst = q.popleft()\nq.append(6)\nprint(first, list(q))','nine-two-six',[
          ['two-nine-six','2 [9, 6]','pop at the right would remove 2. popleft removes the first item, 9.'],
          ['nine-two-six','9 [2, 6]','Correct. Remove 9 from the front; append 6 behind the remaining 2.'],
          ['nine-nine-two-six','9 [9, 2, 6]','popleft is not a peek. The returned item 9 is removed from the queue.']]),
      card('recursion-base','recursion','None is not the same as a false value',
        'def depth(node):\n    if node is None:\n        return 0\n    return 1 + depth(None)\nprint(depth(False), depth(None))','one-zero',[
          ['zero-zero','0 0','A truthiness check would stop for False too. The actual guard checks None identity only.'],
          ['one-zero','1 0','Correct. False is not None; its call counts one level. None stops with zero.'],
          ['one-one','1 1','The None base case explicitly returns zero, not one. Only a non-None node adds a level.']]),
      card('recursion-combine','recursion','Combine the deepest branch only',
        'def height(left, right):\n    return 1 + max(left, right)\nprint(height(3, 6), height(0, 0))','seven-one',[
          ['ten-one','10 1','Adding both branch depths gives ten, but a longest downward path follows only one branch.'],
          ['six-zero','6 0','max alone omits the current node, which contributes one level even when both branches are empty.'],
          ['seven-one','7 1','Correct. The larger branch has six levels; the current node adds one. A leaf has height one.']]),
      card('minimum-smaller','search','Retain a midpoint that may be the minimum',
        'nums = [12, 15, 3, 7, 9]\nlo, hi = 1, 4\nmid = (lo + hi) // 2\nif nums[mid] > nums[hi]:\n    lo = mid + 1\nelse:\n    hi = mid\nprint(lo, hi, nums[hi])','one-two-three',[
          ['one-one-fifteen','1 1 15','hi = mid - 1 would lose index 2, which could be the actual minimum.'],
          ['three-four-nine','3 4 9','This is the wrong branch. nums[mid] is 3, not greater than the right value 9.'],
          ['one-two-three','1 2 3','Correct. mid is 2; keep it inside the inclusive remaining range by setting hi = mid.']]),
      card('containerWater-move','search','Move the shorter wall, then measure the new pair',
        'height = [10, 6, 4, 3]\nleft, right = 0, 3\nif height[left] < height[right]:\n    left += 1\nelse:\n    right -= 1\nprint(left, right, (right - left) * min(height[left], height[right]))','zero-two-eight',[
          ['one-three-six','1 3 6','That moves the taller left wall. The shorter right wall is the limiting one and must move inward.'],
          ['zero-two-eight','0 2 8','Correct. Move right to 2, keeping the taller wall at zero. Width 2 times shorter height 4 is 8.'],
          ['one-two-four','1 2 4','Moving both pointers loses useful possible pairs. Only the shorter wall moves.']]),
      card('window-shrink','search','Shrink repeatedly from the actual left edge',
        's = "xbyb"\nseen = set(s[:3])\nleft = 0\nch = s[3]\nwhile ch in seen:\n    seen.remove(s[left])\n    left += 1\nprint(left, sorted(seen))','two-y',[
          ['one-b-y',"1 ['b', 'y']",'One removal leaves an earlier b. The loop removes x, then the previous b.'],
          ['one-x-y',"1 ['x', 'y']",'Removing the incoming b directly misaligns the set and the actual left boundary. Remove s[left].'],
          ['two-y',"2 ['y']",'Correct. Removing x and then b advances left to 2. Only y remains before adding the new b.']]),
      card('lastStone-negate','heaps','Negative heap keys return positive maximum weights',
        'import heapq\nweights = [4, 12, 7]\nkeys = [-w for w in weights]\nheapq.heapify(keys)\nprint(-heapq.heappop(keys), -keys[0], weights[-1])','twelve-seven-seven',[
          ['four-seven-seven','4 7 7','The heap keys are negative, so the smallest key is -12. This represents the largest original weight.'],
          ['twelve-seven-seven','12 7 7','Correct. Pop and negate -12 to get 12. The next root is -7; the copied original still ends in 7.'],
          ['negative-twelve-negative-seven-seven','-12 -7 7','These are the stored keys, but the print expressions negate both to recover positive weights.']]),
      card('lastStone-heapify','heaps','Heapify returns None but changes its list',
        'import heapq\nkeys = [8, 3, 10]\nresult = heapq.heapify(keys)\nprint(result, keys[0])','none-three',[
          ['true-three','True 3','heapify is not a success predicate. It rearranges its argument and returns None.'],
          ['none-eight','None 8','The result is None, but heapify changes the list so its smallest value is at index zero.'],
          ['none-three','None 3','Correct. The smallest key 3 becomes the root; the in-place call returns None.']]),
      card('uniquePaths-combine','dp','A rolling row uses the just-updated left entry',
        'row = [1, 3, 6, 10]\nfor col in range(1, len(row)):\n    row[col] += row[col - 1]\nprint(row)','one-four-ten-twenty',[
          ['one-four-nine-sixteen','[1, 4, 9, 16]','That reuses old left entries 3 and 6. The loop works left to right, so it uses the new values 4 and 10.'],
          ['one-four-ten-twenty','[1, 4, 10, 20]','Correct. 3+1 is 4, then 6+4 is 10, then 10+10 is 20.'],
          ['one-one-one-one','[1, 1, 1, 1]','That overwrites with the left value rather than adding the old above count.']]),
      card('oranges-wave','queues','Freeze the number of queued items for this wave',
        'from collections import deque\nready = deque([3, 8])\nfor _ in range(len(ready)):\n    x = ready.popleft()\n    ready.append(2*x)\nprint(list(ready), len(ready))','six-sixteen-two',[
          ['three-thirtytwo-two','[3, 32] 2','That uses the back of the queue, processing a just-appended item ahead of the old front.'],
          ['six-sixteen-two','[6, 16] 2','Correct. The range is fixed at two iterations. Each original front leaves once; new items wait.'],
          ['three-eight-six-sixteen-four','[3, 8, 6, 16] 4','That appends but does not dequeue the original items. popleft removes each one.']]),
      // From a list we create an auxiliary lookup; the original list
      // remains a list. These distinct cards are not due-operation records.
      card('list-enumerate','list-lookups','Get each index and its value',
        'nums = [9, 4, 9]\nprint(list(enumerate(nums)))','index-value',[
          ['value-index','[(9, 0), (4, 1), (9, 2)]','enumerate produces the index first and the value second, not the reverse.'],['index-value','[(0, 9), (1, 4), (2, 9)]','Correct. enumerate gives (index, value) starting at zero. The input is still the same list.'],['one-start','[(1, 9), (2, 4), (3, 9)]','The default starting index is zero; use enumerate(nums, 1) only when a one-based count is intended.']]),
      card('list-index-map','list-lookups','Reverse the direction: value to index',
        'nums = [6, 2, 6]\npositions = {}\nfor i, value in enumerate(nums):\n    positions[value] = i\nprint(positions, nums[0])','map-latest',[
          ['map-index','{0: 6, 1: 2, 2: 6} 6','That is index to value, like the original list. The code uses the value as the dictionary key.'],['map-first','{6: 0, 2: 1} 6','A dictionary has one entry per key. Assigning key 6 again replaces its earlier index 0 with 2.'],['map-latest','{6: 2, 2: 1} 6','Correct. The list still maps index 0 to 6. The extra dictionary maps the value 6 to its latest index, 2. One key cannot store both indices unless its value is a collection.']]),
      card('list-prior-index','list-lookups','Read the earlier occurrence before updating',
        'nums = [5, 8, 5]\npositions = {}\nearlier = []\nfor i, value in enumerate(nums):\n    earlier.append(positions.get(value))\n    positions[value] = i\nprint(earlier)','prior-none-zero',[
          ['current-indices','[0, 1, 2]','Those are the current indices. The lookup happens before storing the current item.'],['prior-none-zero','[None, None, 0]','Correct. No earlier key for the first 5 or 8 means None; the second 5 finds its real earlier index 0. Zero is a valid index, not missing.'],['zero-default','[0, 0, 0]','get without a default returns None for a missing key. A zero default would confuse absence with the genuine earlier index zero.']]),
      card('list-seen-set','list-lookups','Keep only whether a value exists',
        'nums = [3, 1, 3]\nseen = set(nums)\nprint(3 in seen, len(seen), len(nums))','exists-two-three',[
          ['exists-three-three','True 3 3','A set keeps one copy of each distinct value; the duplicate 3 does not create a third member.'],['exists-two-two','True 2 2','set(nums) builds a separate auxiliary set. It does not remove duplicates from the original list.'],['exists-two-three','True 2 3','Correct. A set records membership, not index or frequency. Two distinct values are stored; the original list still has three items.']]),
      card('list-frequency','list-lookups','Keep a count for each value',
        'nums = [7, 7, 2]\ncounts = {}\nfor value in nums:\n    counts[value] = counts.get(value, 0) + 1\nprint(counts.get(7, 0), counts.get(0, 0))','count-two-zero',[
          ['count-one-zero','1 0','Assigning 1 every time would forget earlier occurrences; get retrieves the existing count before adding one.'],['count-two-zero','2 0','Correct. The repeated 7 increments its own entry twice. Key 0 is missing, so get(0, 0) returns the fallback zero.'],['count-two-one','2 1','The fallback for a missing key is 0. The loop does not create a count for a value absent from the input.']]),
    ];
    const round=id=>{
      if(id!=='mixed')return topics.some(t=>t.id===id)?variants.filter(v=>v.topic===id):[];
      const groups=topics.map(t=>variants.filter(v=>v.topic===t.id)),mixed=[];
      for(let i=0;i<Math.max(...groups.map(g=>g.length));i++)for(const group of groups)if(group[i])mixed.push(group[i]);
      return mixed;
    };
    return {topics,variants,round};
  })();

  // Complete-code practices a bounded expression or statement, never arbitrary
  // Python execution. Every accepted form is explicitly reviewed/tested.
  const completionOperations=(()=>{
    const topics=anytimeOperations.topics;
    const card=(source,topic,title,goal,before,accepted,output,explanation,wrong)=>({
      source,topic,title,goal,before,accepted,output,explanation,
      choices:source.length%3===0?[[accepted[0],explanation],...wrong]:source.length%3===1?[wrong[0],[accepted[0],explanation],wrong[1]]:[...wrong,[accepted[0],explanation]]
    });
    const variants=[
      card('stack-push','lists','Push a new item','Add 11 to the end of the existing list without replacing it.',
        'stack = [2, 5]\n___\nprint(stack)', ['stack.append(11)','stack.append( 11 )'],'[2, 5, 11]',
        'Use list.append(value) as a statement. It changes the same list and returns None.',
        [['stack = [11]','This replaces the stack and loses the earlier items.'],['stack.append([11])','This appends a nested list, not the integer 11.']]),
      card('stack-pop','lists','Remove the top item','Remove and return the most recently added value.',
        'stack = [3, 7, 14]\ntop = ___\nprint(top, stack)', ['stack.pop()','stack.pop(-1)'],'14 [3, 7]',
        'pop() removes and returns the last item; pop(-1) is the equivalent explicit index.',
        [['stack[-1]','This peeks without removing the item.'],['stack.pop(0)','This removes the oldest value from the front.']]),
      card('dictionary-lookup','lookup','Test key membership','Check whether key 6 exists, even if its value is zero.',
        'counts = {6: 0, 9: 2}\nprint(___)',['6 in counts'],'True',
        'The in operator checks dictionary keys, not their values or truthiness.',
        [['bool(counts[6])','The stored zero is false even though its key exists.'],['6 in counts.values()','This checks values instead of keys.']]),
      card('dictionary-order','lookup','Read the previous stored index','Capture the old index for 10 before overwriting it.',
        'positions = {10: 2}\nold = ___\npositions[10] = 8\nprint(old, positions[10])',['positions[10]','positions.get(10)'],'2 8',
        'Read the dictionary entry before updating the same key. Both bracket lookup and get retrieve this known key.',
        [['positions[8]','8 is the incoming index, not the known key. It raises KeyError.'],['positions','That saves the whole mutable dictionary, not the earlier integer.']]),
      card('set-remember','lookup','Remember a distinct value','Store 4 in the existing set without creating a duplicate.',
        'seen = {1, 4}\n___\nprint(sorted(seen))',['seen.add(4)','seen.add( 4 )'],'[1, 4]',
        'set.add(value) mutates the existing set. An existing member is not duplicated.',
        [['seen.remove(4)','That forgets 4 instead of keeping it.'],['seen.append(4)','Sets have no append method.']]),
      card('queue-dequeue','queues','Dequeue from the front','Take the oldest request out of the deque.',
        'from collections import deque\nq = deque([5, 11, 9])\nrequest = ___\nprint(request, list(q))',['q.popleft()'],'5 [11, 9]',
        'deque.popleft() removes and returns the leftmost request, matching FIFO order.',
        [['q.pop()','pop removes the last request, which is newer.'],['q[0]','Indexing reads the oldest request but leaves it in the queue.']]),
      card('recursion-base','recursion','Check for an absent node','Stop only for None; the value 0 is still a node.',
        'def visit(node):\n    if ___:\n        return 0\n    return 1\nprint(visit(0), visit(None))',['node is None','None is node'],'1 0',
        'is None is an identity check. Unlike a truthiness check it does not exclude zero.',
        [['not node','That stops for zero as well as None.'],['node == 0','That stops on zero and fails to stop on None.']]),
      card('recursion-combine','recursion','Return a single branch height','Choose the deeper child and include the current node.',
        'def height(left, right):\n    return ___\nprint(height(5, 2), height(0, 0))',['1 + max(left, right)','1+max(left,right)','max(left, right) + 1','max(left,right)+1'],'6 1',
        'A downward path takes only the deeper child. Add one for this node.',
        [['left + right + 1','Adding both branches describes a different path.'],['max(left, right)','The current node is missing; a leaf should have height one.']]),
      card('minimum-smaller','search','Keep the candidate midpoint','Keep index mid inside the inclusive search range because it may be the minimum.',
        'nums = [8, 1, 4, 6]\nlo, hi = 0, 3\nmid = (lo + hi) // 2\nif nums[mid] <= nums[hi]:\n    ___\nprint(lo, hi)',['hi = mid','hi=mid'],'0 1',
        'Set hi = mid, not mid - 1, because the midpoint may be the minimum.',
        [['hi = mid - 1','This discards the candidate minimum at index 1.'],['lo = mid + 1','This discards the left range including the candidate.']]),
      card('containerWater-move','search','Advance the limiting wall','The right wall is shorter. Move only its pointer inward by one.',
        'height = [8, 4, 1]\nleft, right = 0, 2\nif height[left] > height[right]:\n    ___\nprint(left, right)',['right -= 1','right-=1','right = right - 1'],'0 1',
        'Move the shorter wall inward. Keeping the taller wall leaves a chance to improve the limiting height.',
        [['left += 1','Moving the taller wall leaves the same short limiting wall.'],['right += 1','This moves outward instead of shrinking the window.']]),
      card('window-shrink','search','Remove the outgoing character','Remove the actual left-edge character before advancing left.',
        's = "zxyx"\nseen = set(s[:3])\nleft = 0\n___\nleft += 1\nprint(left, sorted(seen))',['seen.remove(s[left])','seen.discard(s[left])'],"1 ['x', 'y']",
        'Remove s[left], not the incoming duplicate. discard is equivalent here because the outgoing member exists.',
        [['seen.remove(s[3])','This removes the incoming duplicate, not the outgoing boundary.'],['seen.add(s[left])','Adding does not shrink the window.']]),
      card('lastStone-negate','heaps','Recover a positive maximum','Pop the smallest negative key and convert it back to its positive weight.',
        'import heapq\nheap = [-18, -6, -11]\nheapq.heapify(heap)\nweight = ___\nprint(weight, heap[0])',['-heapq.heappop(heap)','- heapq.heappop(heap)'],'18 -11',
        'The smallest negative key represents the largest weight. Pop it, then negate it.',
        [['heapq.heappop(heap)','That returns the stored negative key, not the weight.'],['-heap[0]','That recovers the weight but does not remove it.']]),
      card('lastStone-heapify','heaps','Build the heap in place','Rearrange keys into a min-heap without replacing the list with None.',
        'import heapq\nkeys = [12, 5, 9]\n___\nprint(keys[0], len(keys))',['heapq.heapify(keys)'],'5 3',
        'heapq.heapify(keys) changes the existing list and returns None.',
        [['keys = heapq.heapify(keys)','heapify returns None; assigning it destroys the list reference.'],['heapq.heappop(keys)','This removes an item and assumes an already valid heap.']]),
      card('uniquePaths-combine','dp','Combine old above and new left','Add the already-updated left count to the current old above count.',
        'row = [2, 5, 7]\nfor col in range(1, len(row)):\n    ___\nprint(row)',['row[col] += row[col - 1]','row[col]+=row[col-1]','row[col] = row[col] + row[col - 1]'],'[2, 7, 14]',
        'Update the current entry in place left to right: old above plus the newly updated left.',
        [['row[col] = row[col - 1]','This drops the old above count.'],['row[col] += 1','This adds a constant instead of the actual left count.']]),
      card('oranges-wave','queues','Freeze the BFS wave size','Process each of the wave’s original queue items exactly once.',
        'from collections import deque\nq = deque([1, 4, 7])\nfor _ in ___:\n    q.append(q.popleft() + 10)\nprint(list(q))',['range(len(q))','range(0, len(q))'],'[11, 14, 17]',
        'range(len(q)) evaluates the initial length once. Newly appended items wait for the next wave.',
        [['range(len(q) - 1)','This skips one original queued item.'],['range(len(q) + 1)','This processes one newly appended item prematurely.']]),
      // Build the auxiliary structure one operation at a time rather
      // than presenting a dict comprehension as unexplained magic.
      card('list-enumerate','list-lookups','Read index and value together','Complete the iterator: give each value its zero-based index, in original order.',
        'nums = [8, 4, 8]\nfor i, value in ___:\n    print(i, value)',['enumerate(nums)','enumerate(nums, 0)','enumerate(nums,0)'],'0 8\n1 4\n2 8',
        'enumerate(nums) yields index first and value second. The list does not become a dictionary by itself; you decide what to store.',
        [['nums','Looping over nums alone yields individual integers, not pairs to unpack into i and value.'],['enumerate(nums, 1)','This starts counting at 1. Python list indices start at zero by default.']]),
      card('list-index-map','list-lookups','Build value-to-index entries','Use each list value as the key and its latest index as the dictionary value. Duplicates replace earlier indices.',
        'nums = [4, 8, 4]\npositions = {}\nfor i, value in enumerate(nums):\n    ___\nprint(positions, nums)',['positions[value] = i','positions[value]=i'],'{4: 2, 8: 1} [4, 8, 4]',
        'positions[value] = i reverses the lookup direction: value to index, not list index to value. The repeated 4 replaces index 0 with index 2; nums is unchanged.',
        [['positions[i] = value','That maps index to value, duplicating the list lookup direction instead of reversing it.'],['positions.setdefault(value, i)','setdefault preserves the earliest entry when the key already exists. Here we need the latest index.']]),
      card('list-prior-index','list-lookups','Capture the index before overwriting','Look up the earlier index before updating the dictionary. Missing must be None; index 0 must stay an integer.',
        'nums = [3, 9, 3]\nprior = {}\nearlier = []\nfor i, value in enumerate(nums):\n    old = ___\n    prior[value] = i\n    earlier.append(old)\nprint(earlier, prior[3])',['prior.get(value)','prior.get(value, None)','prior.get(value,None)','prior[value] if value in prior else None'],'[None, None, 0] 2',
        'Read prior.get(value) before storing the current index. The first two calls return None; the repeated 3 finds index zero, then updates to 2. Use is not None or key membership, not truthiness.',
        [['prior.get(value, 0)','This treats a missing value the same as an actual earlier index zero. Use None to distinguish them.'],['i','This records the current index rather than looking up a previous occurrence.']]),
      card('list-seen-set','list-lookups','Build an existence-only lookup','Make a separate set of distinct list values. You only need membership, not positions or counts.',
        'nums = [2, 5, 2]\nseen = ___\nprint(2 in seen, len(seen), len(nums))',['set(nums)','{value for value in nums}'],'True 2 3',
        'set(nums) creates a new set of values; duplicates collapse. The input remains an ordered list of three elements, and the set has two members.',
        [['nums','That aliases the original list, keeping three entries and linear membership scans.'],['set(enumerate(nums))','That stores (index, value) pairs, not individual values, so 2 is not a member.']]),
      card('list-frequency','list-lookups','Build a frequency dictionary','Increment a count for each value in the list. Start a missing key at zero before the first increment.',
        'nums = [5, 5, 4]\ncounts = {}\nfor value in nums:\n    ___\nprint(counts, counts.get(9, 0))',['counts[value] = counts.get(value, 0) + 1','counts[value]=counts.get(value,0)+1'],'{5: 2, 4: 1} 0',
        'counts[value] = counts.get(value, 0) + 1 stores a count, not an index. Each occurrence increments its key; a missing query can return zero.',
        [['counts[value] = 1','This resets the count at each repetition and loses the earlier occurrence.'],['counts[value] = counts.get(value, 1) + 1','Starting at one before adding another one makes the first occurrence count as two.']]),
    ];
    function round(id){
      const order=anytimeOperations.round(id).map(v=>v.source);
      return order.map(source=>variants.find(v=>v.source===source)).filter(Boolean);
    }
    function check(card,value){
      const input=typeof value==='string'&&value.length<=80?value.trim():'';
      const correct=card.accepted.includes(input),choice=card.choices.find(c=>c[0]===input);
      return {correct,feedback:correct?card.explanation:choice?.[1]||'This is not a recognized completion for the missing operation. Compare the reference and the requested behavior; only listed equivalent forms are checked, not arbitrary Python.'};
    }
    return {topics,variants,round,check};
  })();

  // Requirement-to-structure transfer: no code or answer shown before
  // the learner commits. Accepted aliases are bounded names, never executed.
  const structureOperations=(()=>{
    const topics=[{id:'exists',title:'Exists'},{id:'count',title:'Count'},{id:'location',title:'Location'},
      {id:'order',title:'Order'},{id:'priority',title:'Priority'},{id:'relationships',title:'Relationships'}];
    const card=(source,topic,title,goal,accepted,before,output,explanation,choices)=>({source,topic,title,goal,accepted,before,output,explanation,choices});
    const variants=[
      card('need-exists','exists','Visitor permits','A park checks thousands of permit IDs repeatedly. You only need to know whether each ID was already seen; duplicates, order and counts do not matter.',
        ['set','hash set'],'seen = {"P4", "P9", "P4"}\nprint("P9" in seen, len(seen))','True 2',
        'Choose a set: unique values and typical constant-time membership, not a stored count or position. Use value in seen.',
        [['list','A list can test membership but must typically scan its values, and preserves unneeded duplicates.'],['set','Choose a set: unique values and typical constant-time membership.'],['Counter','A Counter stores per-value counts, which the problem explicitly does not need.']]),
      card('need-count','count','Building-material tally','A supply shipment can repeat material names. Keep the number of occurrences for each name in its original case; later return a count for a name that may be absent.',
        ['dict','dictionary','hash map','hashmap','counter','collections.counter'],'from collections import Counter\nstock = Counter(["wood", "stone", "wood"])\nprint(stock["wood"], stock["glass"])','2 0',
        'Use a dictionary of counts or Counter. Counter increments each matching key and returns zero for missing keys; a plain dict can use get(name, 0).',
        [['set','A set collapses duplicate names and loses their counts.'],['counter','Counter counts occurrences and gives zero for missing keys. A dictionary also works.'],['heap','A heap exposes priority, not the count for an arbitrary name.']]),
      card('need-index','location','Ordered delivery slots','The delivery slots have contiguous positions starting at zero. Given position 2, return its label directly; preserve duplicate labels and input order.',
        ['list','array','python list'],'slots = ["stone", "wood", "stone"]\nprint(slots[2], slots[0])','stone stone',
        'A list keeps ordered values and direct zero-based index lookup. A dictionary is unnecessary for dense positions; set loses order and duplicates.',
        [['list','Use a list: slots[index] retrieves the value in constant time.'],['set','A set has no positional indexing and collapses the repeated label.'],['Counter','A Counter tells how often a label occurred, not which label is at a position.']]),
      card('need-reverse-index','location','Find a parcel by code','Each unique parcel code occupies one slot. You repeatedly get a code, not a position, and must return its numeric slot efficiently even if the slot is zero.',
        ['dict','dictionary','hash map','hashmap'],'positions = {code: i for i, code in enumerate(["x7", "p2", "a8"])}\nprint(positions["x7"], positions["a8"])','0 2',
        'Map value to index in a dictionary. Typical constant-time key lookup retrieves the actual stored index, including zero.',
        [['set','A set can answer whether a code exists, but cannot store its corresponding slot.'],['list','A list maps an index to a value; reverse search typically scans it.'],['dict','Build a dictionary mapping each unique code to its index.']]),
      card('need-lifo','order','Undo city edits','The newest edit must be undone first, older edits later. Add and remove at the same end efficiently.',
        ['stack','list','lifo','list stack'],'undo = ["road", "park"]\nundo.append("house")\nprint(undo.pop(), undo.pop())','house park',
        'Use a LIFO stack, implemented by list.append and list.pop. The newest edit is removed first.',
        [['queue','FIFO reverses the required order by taking the oldest edit first.'],['stack','The last appended value is the first removed.'],['heap','A heap selects by numeric priority rather than recency.']]),
      card('need-fifo','order','Permit processing','Process applications in arrival order. New applications join the back; remove the oldest from the front in constant time without shifting all others.',
        ['queue','deque','fifo','collections.deque'],'from collections import deque\nq = deque(["permit A", "permit B"])\nq.append("permit C")\nprint(q.popleft())','permit A',
        'Use a FIFO queue backed by collections.deque. append joins the back and popleft removes the oldest efficiently.',
        [['stack','A stack removes the newest application instead of the oldest.'],['deque','deque supports efficient operations at both ends; use append and popleft.'],['heap','Heap order is based on priority and can reorder arrivals.']]),
      card('need-priority','priority','Repair triage','Repair requests arrive with distinct urgency numbers; lower means more urgent. Repeatedly insert and take the smallest urgency without sorting every request again.',
        ['heap','min heap','min-heap','priority queue','heapq'],'import heapq\nrepairs = [8, 3, 6]\nheapq.heapify(repairs)\nheapq.heappush(repairs, 2)\nprint(heapq.heappop(repairs), repairs[0])','2 3',
        'Use a min-heap / priority queue: heapq.heappush and heappop cost logarithmic time, and the smallest item is at index zero.',
        [['heap','A min-heap retrieves urgency 2 first, with 3 now at its root.'],['queue','FIFO serves arrival order, not urgency.'],['set','A set has no efficient maintained smallest-priority removal.']]),
      card('need-tree','relationships','Department hierarchy','Each department except the root has exactly one parent. There are no cycles; child departments form a hierarchy and whole subtrees can be visited.',
        ['tree','rooted tree'],'children = {"city": ["parks", "roads"], "parks": ["gardens"]}\nprint(children["city"], children["parks"])',"['parks', 'roads'] ['gardens']",
        'Model a rooted tree. Its edges represent parent-to-child relationships; use nodes with child lists or an adjacency dictionary and traverse from the root.',
        [['stack','A stack can assist depth-first traversal but cannot by itself encode parent-child edges.'],['tree','A rooted tree models the unique-parent, acyclic hierarchy.'],['set','A set stores unique departments but loses the parent-child links.']]),
      card('need-graph','relationships','Road connections','Road intersections can connect to several others in both directions. Cycles and alternate routes are allowed; you need to traverse neighbor links.',
        ['graph','adjacency list','adjacency dictionary','adjacency map'],'roads = {"A": ["B", "C"], "B": ["A", "C"], "C": ["A", "B"]}\nprint(roads["B"], "A" in roads["C"])',"['A', 'C'] True",
        'Use a graph, represented here by an adjacency dictionary. Multiple neighbors and cycles are natural; use a visited set during traversal.',
        [['tree','A tree cannot represent the allowed cycles and multiple alternate connections.'],['queue','A queue helps breadth-first traversal but does not store the network edges.'],['graph','A graph keeps neighbor lists and allows cycles.']])
    ];
    function round(id){return id==='mixed'?variants.slice():variants.filter(c=>c.topic===id);}
    function check(card,value){
      const input=typeof value==='string'&&value.length<=80?value.trim().toLowerCase():'';
      const correct=card.accepted.includes(input),choice=card.choices.find(c=>c[0].toLowerCase()===input);
      return {correct,feedback:correct?card.explanation:choice?.[1]||'Not a recognized structure for this requirement. Compare the reference and the stated access pattern.'};
    }
    return {topics,variants,round,check};
  })();

  // Constraint-to-algorithm transfer. Inputs only before attempt; runnable reference after the counterexample.
  const strategyOperations=(()=>{
    const topics=[{id:"ranges",title:"Ranges and boundaries"},{id:"graphs-state",title:"Routes and repeated states"}];
    const variants=[
      {source:"strategy-sorted-pair", topic:"ranges", title:"A sorted delivery pair",
        before:"loads = [1, 2, 4, 8]\ntarget = 6",
        checkpoints:[
          {marker:"Invariant", correct:"eliminate",
            prompt:"Find two distinct loads summing to target in an already sorted list. Which rule safely eliminates candidates?", choices:[
              ["eliminate", "Two pointers: if sum is too low, discard the left value", "With the largest remaining right value, the smallest remaining left value still falls short. No pairing with that left value can work. Move left; if too high, move right inward."],
              ["discard-right", "Discard the right value when the sum is too low", "A smaller right value only reduces the sum further. Keeping the larger value and moving left inward is the safe direction."],
              ["window", "Shrink a contiguous window until its sum matches", "The two selected loads need not be contiguous. A window tracks all items between its endpoints, not just the pair."]
            ]},
          {marker:"Counterexample", correct:"result",
            prompt:"The outer sum 1 + 8 is too high. Discard 8, then continue. Which two loads actually succeed?", choices:[
              ["outer", "1 8", "The outer loads sum to nine, not six."],
              ["result", "2 4", "Correct. After 8 is discarded, 1 + 4 is too low; moving left finds 2 + 4 = 6."],
              ["inner", "1 4", "The new outer loads sum to five. Do not stop merely because they are closer."]
            ]}
        ],
        example:"l, r = 0, len(loads) - 1\nwhile l < r:\n    total = loads[l] + loads[r]\n    if total == target:\n        print(loads[l], loads[r])\n        break\n    if total < target:\n        l += 1\n    else:\n        r -= 1"},
      {source:"strategy-positive-window", topic:"ranges", title:"A nonnegative delivery run",
        before:"loads = [2, 3, 1]\ntarget = 5",
        checkpoints:[
          {marker:"Invariant", correct:"shrink",
            prompt:"Return the shortest contiguous run with sum at least target. All loads are nonnegative and target is positive. What makes the method safe?", choices:[
              ["shrink", "Sliding window: extend until valid, then shrink while valid", "Adding nonnegative values never lowers the sum; removing them never raises it. Once the window reaches target, shrink to test shorter valid runs."],
              ["shrink-first", "Discard the left value whenever the sum is too small", "Removing a nonnegative value cannot make a too-small sum reach the target. Extend right instead."],
              ["sort", "Sort loads before searching", "Sorting changes which runs were contiguous in the original input."]
            ]},
          {marker:"Counterexample", correct:"result",
            prompt:"In this input, what is the shortest valid run length? A single load must itself reach 5 to count as length one.", choices:[
              ["one", "1", "Each individual load is below five. No length-one run works."],
              ["result", "2", "Correct. The first two loads sum to five. The full run is valid but longer."],
              ["three", "3", "The full run totals six, but its first two loads already meet the goal."]
            ]}
        ],
        example:"l = total = 0\nbest = len(loads) + 1\nfor r, x in enumerate(loads):\n    total += x\n    while total >= target:\n        best = min(best, r - l + 1)\n        total -= loads[l]\n        l += 1\nprint(best)"},
      {source:"strategy-signed-window", topic:"ranges", title:"When a refund breaks the window",
        before:"loads = [4, -3, 5]\ntarget = 1",
        checkpoints:[
          {marker:"Invariant", correct:"keep-prefix",
            prompt:"Find a contiguous run with exact sum target; amounts may be negative. Which strategy works even when adding lowers the total?", choices:[
              ["shrink", "Discard left as soon as sum exceeds target", "The negative amount may lower a future sum. A too-large window is not a safe reason to discard earlier starts for signed inputs."],
              ["keep-prefix", "Prefix sums + dictionary: look for earlier prefix = current − target", "Subtracting two cumulative sums gives the sum between them, regardless of sign. The dictionary remembers earlier prefixes, so no monotone-window assumption is required."],
              ["sort", "Sort then use pair pointers", "Sorting destroys original contiguous positions; the run may need more than two elements."]
            ]},
          {marker:"Counterexample", correct:"result",
            prompt:"A simple window discards 4 immediately because it exceeds 1. Which length of exact-sum run does it miss?", choices:[
              ["one", "1", "No individual value equals one."],
              ["result", "2", "Correct. The original 4 + (−3) equals one; discarding 4 before seeing the refund misses this valid run."],
              ["three", "3", "All three values sum to six, not one."]
            ]}
        ],
        example:"prefix, positions = 0, {0: -1}\nfor i, x in enumerate(loads):\n    prefix += x\n    if prefix - target in positions:\n        print(i - positions[prefix - target])\n        break\n    positions[prefix] = i"},
      {source:"strategy-monotone", topic:"ranges", title:"Minimum fleet capacity",
        before:"demands = [2, 6, 4]\ntrips = 2",
        checkpoints:[
          {marker:"Invariant", correct:"first-true",
            prompt:"Find the smallest daily truck capacity to ship all loads in their given order in at most two trips, without splitting loads. Testing a capacity is easy. Which rule makes binary search valid?", choices:[
              ["unsorted", "Binary search the unsorted list directly", "The loads themselves are not ordered. Search integer capacities and test whether enough trips fit."],
              ["first-true", "Binary search capacity: all larger values stay feasible", "If capacity c fits the loads in at most two trips, larger capacities also fit. Pack consecutive loads until the next would not fit. Feasibility has a false-to-true boundary."],
              ["discard-true", "If a capacity works, discard it and all smaller values", "The working midpoint might be the minimum. Keep it and search smaller candidates."]
            ]},
          {marker:"Counterexample", correct:"result",
            prompt:"Capacity 6 needs three trips (2 | 6 | 4). Capacity 7 also needs three. What is the smallest capacity that ships all loads in two trips?", choices:[
              ["six", "6", "Six can fit the largest load individually, but cannot combine it with an adjacent load."],
              ["result", "8", "Correct. Capacity eight fits 2+6 in the first trip and 4 in the second. Larger capacities remain feasible; smaller ones fail."],
              ["twelve", "12", "All loads fit in one trip, but the problem allows two. Twelve is feasible, not minimal."]
            ]}
        ],
        example:"def feasible(cap):\n    used, load = 1, 0\n    for x in demands:\n        if x > cap:\n            return False\n        if load + x > cap:\n            used += 1\n            load = 0\n        load += x\n    return used <= trips\nlo, hi = 0, sum(demands)\nwhile lo < hi:\n    mid = (lo + hi) // 2\n    if feasible(mid):\n        hi = mid\n    else:\n        lo = mid + 1\nprint(lo)"},
      {source:"strategy-shortest-road", topic:"graphs-state", title:"Fewest roads to the clinic",
        before:"roads = {\"A\": [\"B\", \"C\"], \"B\": [\"D\"], \"D\": [\"E\"], \"C\": [\"E\"], \"E\": []}",
        checkpoints:[
          {marker:"Invariant", correct:"fifo-layers",
            prompt:"Find the fewest edges from A to E in an unweighted graph. Which invariant guarantees the first discovery is shortest?", choices:[
              ["dfs", "DFS stack: return the first route found", "Depth-first search can follow a long branch before a shorter route. First reach is not necessarily shortest."],
              ["fifo-layers", "BFS queue: expand nodes in nondecreasing distance", "Each edge has equal cost. The queue processes all distance-d nodes before distance-(d+1); marking discovery prevents revisits."],
              ["weighted", "Always choose the neighbor whose name sorts first", "Names are not distances. Choosing alphabetically can take a longer path."]
            ]},
          {marker:"Counterexample", correct:"result",
            prompt:"The first depth-first branch A→B→D→E uses three edges. What distance does BFS find?", choices:[
              ["three", "3", "That is the longer DFS branch, not the shortest route."],
              ["result", "2", "Correct. A→C→E uses two edges. FIFO layers find distance two before distance three."],
              ["one", "1", "There is no direct edge from A to E."]
            ]}
        ],
        example:"from collections import deque\nq = deque([(\"A\", 0)])\nseen = {\"A\"}\nwhile q:\n    node, dist = q.popleft()\n    if node == \"E\":\n        print(dist)\n        break\n    for nxt in roads[node]:\n        if nxt not in seen:\n            seen.add(nxt)\n            q.append((nxt, dist + 1))"},
      {source:"strategy-reuse-state", topic:"graphs-state", title:"Count all permit sequences",
        before:"steps = 4",
        checkpoints:[
          {marker:"Invariant", correct:"reuse",
            prompt:"Count ordered sequences of one- or two-step moves that total steps. Many branches revisit the same remaining distance. Which invariant avoids solving it repeatedly?", choices:[
              ["greedy", "Always take the largest allowed step", "That finds one possible route, not the total number of ordered routes."],
              ["reuse", "DP: store the count for each remaining distance", "The answer from a remaining distance depends only on that distance, not the earlier choices. Add counts for disjoint first moves 1 and 2; memoize or tabulate."],
              ["visited", "Use a global visited set and skip repeated distances", "Two different prefixes may both reach the same remaining distance; both need its count. Skipping it loses valid sequences."]
            ]},
          {marker:"Counterexample", correct:"result",
            prompt:"There is exactly one empty sequence at distance zero. For distance four, how many ordered sequences of 1 and 2 exist?", choices:[
              ["three", "3", "Three counts unordered combinations; 1+2+1 and 2+1+1 are distinct sequences."],
              ["result", "5", "Correct. 1111, 112, 121, 211, 22. The recurrence is ways(n−1)+ways(n−2), with ways(0)=ways(1)=1."],
              ["four", "4", "The number of positions is not the number of valid sequences."]
            ]}
        ],
        example:"ways = [1, 1]\nfor i in range(2, steps + 1):\n    ways.append(ways[i - 1] + ways[i - 2])\nprint(ways[steps])"}
    ];
    function round(id){return id==="mixed"?variants.slice():variants.filter(c=>c.topic===id);}
    return {topics,variants,round};
  })();

  // Diagnose an intact faulty snippet. Choices are bounded known patches,
  // never executed in the UI. Original and every patch run in the Python oracle.
  const debuggingOperations=(()=>{
    const topics=[{id:'lookup',title:'Lookup and counting'},{id:'order',title:'Queues and heaps'},
      {id:'bounds',title:'Loop and search bounds'},{id:'state',title:'Mutable state and updates'}];
    const card=(source,topic,title,goal,before,brokenOutput,output,line,correct,patches)=>{
      return {source,topic,title,goal,before,brokenOutput,output,line,correct,patches,
        choices:patches.map(([id,replacement,feedback])=>[id,'Line '+line+': '+replacement.trim(),feedback])};
    };
    const variants=[
      card('bug-zero-index','lookup','The parcel that vanished','A parcel at index zero must still count as found. Print True when its key exists, even if the stored position is zero.',
        'positions = {"A": 0, "B": 4}\nprint(bool(positions.get("A")))','False','True',2,'membership',[
          ['value-test','print("A" in positions.values())','This looks among numeric positions rather than parcel-code keys. It still prints False.'],
          ['membership','print("A" in positions)','Correct. The dictionary contains the key A. Its value zero is false in a truth test, but key membership is True.'],
          ['positive','print(positions.get("A", -1) > 0)','This excludes index zero. A positive-index test is not an existence test.']]),
      card('bug-reset-count','lookup','The forgotten previous shipment','Count every material occurrence, including repeated names. Print the count for wood; three deliveries contain wood.',
        'counts = {}\nfor item in ["wood", "stone", "wood", "wood"]:\n    counts[item] = 1\nprint(counts["wood"])','1','3',3,'increment',[
          ['increment','    counts[item] = counts.get(item, 0) + 1','Correct. Read the earlier count, default to zero, then add one for this delivery.'],
          ['default-one','    counts[item] = counts.get(item, 1)','This creates an initial one but never increments it. The repeated arrivals still count as one.'],
          ['decrement','    counts[item] = counts.get(item, 0) - 1','The update subtracts for each arrival instead of adding; it returns negative three.']]),
      card('bug-fifo','order','The queue serves the wrong permit','Remove the oldest permit and print both the removed item and remaining queue. Preserve the later requests in arrival order.',
        'from collections import deque\nq = deque(["A", "B", "C"])\nfirst = q.pop()\nprint(first, list(q))',"C ['A', 'B']","A ['B', 'C']",3,'front',[
          ['peek','first = q[0]','This reads the oldest item but does not remove it; all three remain.'],
          ['last','first = q[-1]','This reads the newest item without removing anything; neither requirement is met.'],
          ['front','first = q.popleft()','Correct. pop removes the rightmost item. popleft removes and returns the oldest item at the left.']]),
      card('bug-heap-sign','order','The negative priority leak','The heap stores negative weights so the largest positive weight is removed first. Print that positive removed weight and how many entries remain.',
        'import heapq\nkeys = [-4, -12, -7]\nheapq.heapify(keys)\nweight = heapq.heappop(keys)\nprint(weight, len(keys))','-12 2','12 2',4,'negate',[
          ['peek','weight = -keys[0]','This converts the maximum to positive but merely peeks. The heap still contains three entries.'],
          ['negate','weight = -heapq.heappop(keys)','Correct. The minimum negative key represents the largest original weight; pop it and negate it.'],
          ['max','weight = max(keys)','This returns the largest stored negative key and removes nothing; it is not the largest original weight.']]),
      card('bug-loop-end','bounds','One unchecked delivery','Sum all three listed delivery amounts, including first and last. The expected sum is 14.',
        'amounts = [2, 5, 7]\ntotal = 0\nfor i in range(len(amounts) - 1):\n    total += amounts[i]\nprint(total)','7','14',3,'whole',[
          ['skip-first','for i in range(1, len(amounts)):','Starting at one skips the first delivery. The sum is 12, not 14.'],
          ['whole','for i in range(len(amounts)):','Correct. The stop of range is excluded; len(amounts) includes the last valid index, len(amounts)-1.'],
          ['empty','for i in range(len(amounts), len(amounts)):','The start equals the excluded stop, so the loop visits nothing and the sum remains zero.']]),
      card('bug-single-bound','bounds','Last possible search index','An inclusive search has narrowed to one remaining candidate at index 2. Test that candidate; target 11 is there, so print its index.',
        'nums = [3, 8, 11]\nlo, hi = 2, 2\nfound = -1\nwhile lo < hi:\n    mid = (lo + hi) // 2\n    if nums[mid] == 11:\n        found = mid\n        break\n    lo = mid + 1\nprint(found)','-1','2',4,'inclusive',[
          ['inclusive','while lo <= hi:','Correct. lo equals hi for a single remaining candidate. The inclusive loop must still examine it.'],
          ['gap','while lo + 1 < hi:','This stops even earlier, needing more than one candidate; index 2 is skipped.'],
          ['reverse','while lo > hi:','This reverses the range check; when lo equals hi it again skips the candidate.']]),
      card('bug-snapshot-alias','state','The undo snapshot changed','Save the two current edits as an independent list snapshot, then add another edit. Print the old snapshot unchanged and current size three.',
        'edits = ["road", "park"]\nsaved = edits\nedits.append("house")\nprint(saved, len(edits))',"['road', 'park', 'house'] 3","['road', 'park'] 3",2,'copy',[
          ['last','saved = edits[-1:]','This copies just the last edit, losing the earlier road from the snapshot.'],
          ['empty','saved = []','This is independent but empty. It loses the entire existing snapshot.'],
          ['copy','saved = edits.copy()','Correct. Assignment aliases the same list; copy makes a shallow independent list, sufficient for these immutable strings.']]),
      card('bug-dp-overwrite','state','The missing earlier path count','Each entry represents ways from above. Add the newly updated left count to the current above count, left to right. Print [4, 5, 8].',
        'row = [4, 1, 3]\nfor col in range(1, len(row)):\n    row[col] = row[col - 1]\nprint(row)','[4, 4, 4]','[4, 5, 8]',3,'combine',[
          ['combine','    row[col] += row[col - 1]','Correct. The current old value counts ways from above; add the already updated left value to keep both routes.'],
          ['constant','    row[col] += 1','Adding one does not include the actual accumulated number of paths from the left; this prints [4, 2, 4].'],
          ['double','    row[col] += row[col]','This doubles the old above value and never reads the updated left count.']])
    ];
    function round(id){return id==='mixed'?variants.slice():variants.filter(c=>c.topic===id);}
    function repair(card,id){
      const patch=card.patches.find(p=>p[0]===id);if(!patch)return null;
      const lines=card.before.split('\n');lines[card.line-1]=patch[1];return lines.join('\n');
    }
    return {topics,variants,round,repair};
  })();

  // Trace actual intermediate state in order. All examples and snapshots
  // are fixed authored Python, never evaluated from learner input.
  const traceOperations=(()=>{
    const topics=[{id:'containers',title:'Dictionaries and stacks'},{id:'search',title:'Pointers and search'},{id:'recurrence',title:'Recursion and dynamic programming'},{id:'frontier-priority',title:'BFS frontier and heap priority'}];
    const step=(line,marker,expression,prompt,correct,choices)=>({line,marker,expression,prompt,correct,choices});
    const trace=(source,topic,title,before,checkpoints)=>({source,topic,title,before,checkpoints});
    const variants=[
      trace('trace-counts','containers','Delivery count ledger',
        'counts = {}\nitem = "wood"\ncounts[item] = counts.get(item, 0) + 1\n# A\nitem = "stone"\ncounts[item] = counts.get(item, 0) + 1\n# B\nitem = "wood"\ncounts[item] = counts.get(item, 0) + 1\n# C',[
          step(4,'A','counts','At A, what is counts after the first update?','one',[
            ['empty','{}','The assignment already inserted the wood key.'],['one',"{'wood': 1}",'Correct. Missing wood starts at zero; adding one stores wood: 1.'],['zero',"{'wood': 0}",'The default zero is read, but the assignment stores zero plus one.']]),
          step(7,'B','counts','At B, what is counts after the stone delivery?','both',[
            ['stone',"{'stone': 1}",'Adding a different key does not erase the earlier wood key.'],['both',"{'wood': 1, 'stone': 1}",'Correct. Each key has its own count and both entries remain.'],['two',"{'wood': 2, 'stone': 1}",'Reading stone does not increment the count for wood.']]),
          step(10,'C','counts','At C, what is counts after wood returns?','increment',[
            ['reset',"{'wood': 1, 'stone': 1}",'The existing wood count is retrieved, not reset.'],['total',"{'wood': 3, 'stone': 1}",'Wood occurred twice; the stone delivery increments a separate key.'],['increment',"{'wood': 2, 'stone': 1}",'Correct. get reads the existing one for wood, then the update stores two.']])]),
      trace('trace-stack','containers','Nested permit stack',
        'stack = ["outer"]\nstack.append("inner")\n# A\nclosed = stack.pop()\n# B\nstack.append("new")\n# C',[
          step(3,'A','stack','At A, what is the stack from bottom to top?','append',[
            ['prepend',"['inner', 'outer']",'append adds to the right, not the left.'],['append',"['outer', 'inner']",'Correct. The most recent append becomes the rightmost top.'],['replace',"['inner']",'append adds an element without replacing previous entries.']]),
          step(5,'B','(closed, stack)','At B, what is (closed, stack) after pop?','lifo',[
            ['fifo',"('outer', ['inner'])",'pop without an index removes the rightmost, newest item.'],['lifo',"('inner', ['outer'])",'Correct. pop returns inner and removes it; outer remains.'],['peek',"('inner', ['outer', 'inner'])",'pop removes the item; it is not only a read.']]),
          step(7,'C','stack','At C, what does the stack contain now?','new',[
            ['all',"['outer', 'inner', 'new']",'The earlier pop removed inner before the new append.'],['new',"['outer', 'new']",'Correct. The outer item stayed, then new was appended.'],['only',"['new']",'Appending new does not discard the outer item.']])]),
      trace('trace-binary','search','Narrow an inclusive search',
        'nums = [2, 5, 9, 12, 18, 23]\ntarget = 18\nlo, hi = 0, len(nums) - 1\nmid = (lo + hi) // 2\n# A\nif nums[mid] < target:\n    lo = mid + 1\n# B\nmid = (lo + hi) // 2\n# C',[
          step(5,'A','(mid, nums[mid])','At A, what is (mid, nums[mid])?','middle',[
            ['ceil','(3, 12)','Integer floor division rounds 5 / 2 down to 2.'],['middle','(2, 9)','Correct. (0 + 5) // 2 is 2, which holds 9.'],['value','(9, 2)','mid is an index, not the value held at that index.']]),
          step(8,'B','(lo, hi)','At B, which inclusive indices remain (lo, hi)?','right',[
            ['retain','(2, 5)','Index 2 cannot be the target because 9 is smaller than 18.'],['left','(0, 1)','The target is larger than the midpoint value, so search the right half.'],['right','(3, 5)','Correct. lo becomes mid + 1, while hi remains 5.']]),
          step(10,'C','(mid, nums[mid])','At C, what is the new (mid, nums[mid])?','found',[
            ['stale','(2, 9)','The midpoint must be recomputed with the narrowed bounds.'],['found','(4, 18)','Correct. (3 + 5) // 2 is 4, holding the target 18.'],['last','(5, 23)','The midpoint is the floor average, not the upper endpoint.']])]),
      trace('trace-pointers','search','Sliding window load',
        'loads = [4, 2, 7, 1]\nleft, right = 0, 1\ntotal = loads[0] + loads[1]\n# A\nright += 1\ntotal += loads[right]\n# B\ntotal -= loads[left]\nleft += 1\n# C',[
          step(4,'A','(left, right, total)','At A, what is (left, right, total)?','start',[
            ['start','(0, 1, 6)','Correct. Both endpoints are inclusive, so 4 + 2 = 6.'],['only','(0, 1, 4)','The window includes loads[right] at index 1.'],['count','(0, 1, 2)','total is the sum, not the count of elements.']]),
          step(7,'B','(left, right, total)','At B, what is (left, right, total)?','grow',[
            ['stale','(0, 2, 6)','The new rightmost value 7 was added to the previous total.'],['new','(0, 2, 7)','Extending preserves the earlier window sum.'],['grow','(0, 2, 13)','Correct. Move right to 2 and add loads[2] = 7.']]),
          step(10,'C','(left, right, total)','At C, what is (left, right, total)?','shrink',[
            ['wrong','(1, 2, 11)','Subtract the old left value 4 before moving left, not the new value 2.'],['shrink','(1, 2, 9)','Correct. Removing 4 leaves 2 + 7 = 9.'],['stale','(0, 2, 9)','left is incremented after the subtraction.']])]),
      trace('trace-recursion','recurrence','Return through recursive frames',
        'def count(n):\n    if n == 0:\n        result = 0\n        # A\n        return result\n    child = count(n - 1)\n    result = child + n\n    if n == 1:\n        # B\n        pass\n    if n == 2:\n        # C\n        pass\n    return result\ncount(2)',[
          step(4,'A','(n, result)','At A, what are (n, result) in the base frame?','base',[
            ['caller','(2, 0)','The active recursive frame has its own n, separate from the caller.'],['base','(0, 0)','Correct. The deepest call reaches n == 0 and returns zero.'],['one','(0, 1)','This base case explicitly sets result to zero.']]),
          step(9,'B','(n, child, result)','At B, what is (n, child, result) in the n = 1 frame?','resume',[
            ['resume','(1, 0, 1)','Correct. The n = 1 frame receives child = 0, then adds its own n.'],['zero','(0, 0, 0)','The base frame already returned; execution resumed in the n = 1 caller.'],['skip','(1, 1, 2)','The child return was zero, not one.']]),
          step(12,'C','(n, child, result)','At C, what is (n, child, result) in the original frame?','return',[
            ['skip','(2, 0, 2)','The n = 2 frame receives the result of its immediate n = 1 child, not the base directly.'],['return','(2, 1, 3)','Correct. The original frame adds 2 to the child return 1.'],['same','(1, 0, 1)','That belongs to the previous frame, which has now returned.']])]),
      trace('trace-dp','recurrence','Update a rolling path row',
        'row = [2, 3, 1, 4]\nrow[1] += row[0]\n# A\nrow[2] += row[1]\n# B\nrow[3] += row[2]\n# C',[
          step(3,'A','row','At A, what is row after updating index 1?','first',[
            ['overwrite','[2, 2, 1, 4]','The += adds two to the existing three; it does not replace three.'],['first','[2, 5, 1, 4]','Correct. Index 1 now holds 3 + 2; later indices have not changed.'],['all','[2, 5, 6, 10]','Only the first assignment has executed so far.']]),
          step(5,'B','row','At B, what is row after updating index 2?','second',[
            ['old','[2, 5, 4, 4]','Index 1 already holds the new count five, not its old count three.'],['second','[2, 5, 6, 4]','Correct. Add the newly updated left count five to the old current count one.'],['replace','[2, 5, 5, 4]','The old count at index 2 still contributes one.']]),
          step(7,'C','row','At C, what is row after updating index 3?','third',[
            ['old','[2, 5, 6, 5]','The left count is now six, not its original value one.'],['third','[2, 5, 6, 10]','Correct. The old current count four plus the new left count six gives ten.'],['left','[2, 5, 6, 6]','The update includes both paths, not just the left count.']])]),
      trace('trace-bfs','frontier-priority','Search roads without duplicate visits',
        'from collections import deque\nroads = {"A": ["B", "C"], "B": ["D"], "C": ["D"]}\nq = deque(["A"])\nseen = {"A"}\n\ndef expand():\n    node = q.popleft()\n    for nxt in roads.get(node, []):\n        if nxt not in seen:\n            seen.add(nxt)\n            q.append(nxt)\n    return node\n\nnode = expand()\n# A\nnode = expand()\n# B\nnode = expand()\n# C',[
          step(15,'A','(node, list(q))','At A, which node was removed and what is the queue from front to back?','fifo',[
            ['reverse',"('A', ['C', 'B'])",'append joins the right end in neighbor order; B enters before C.'],['fifo',"('A', ['B', 'C'])",'Correct. A leaves from the front, then B and C are added in that order.'],['retain',"('A', ['A', 'B', 'C'])",'popleft removes A as well as returning it; A is no longer in the queue.']]),
          step(17,'B','(node, list(q), "D" in seen)','At B, what is (node, queue, whether D is seen)? Discovery is recorded on enqueue.','mark-on-enqueue',[
            ['late-mark',"('B', ['C', 'D'], False)",'D must be marked when it is enqueued, not when it eventually leaves the queue.'],['lifo',"('C', ['B', 'D'], True)",'That would remove C from the back. popleft is FIFO and removes B first.'],['mark-on-enqueue',"('B', ['C', 'D'], True)",'Correct. B leaves, D is marked and enqueued; C remains waiting at the front.']]),
          step(19,'C','(node, list(q))','At C, which node was removed and what is the remaining queue? C also links to D.','skip-duplicate',[
            ['duplicate',"('C', ['D', 'D'])",'D was marked before it entered from B, so the second edge cannot enqueue it again.'],['wrong-end',"('D', ['C'])",'D is the newest entry. FIFO removes the older C first, unlike pop.'],['skip-duplicate',"('C', ['D'])",'Correct. C leaves; its shared neighbor D is already seen and remains queued exactly once.']])]),
      trace('trace-heap','frontier-priority','The urgent repair moves to the front',
        'import heapq\nheap = [2, 7, 4]  # already a valid min-heap\n# A\nheapq.heappush(heap, 1)\n# B\nremoved = heapq.heappop(heap)\n# C',[
          step(3,'A','(heap[0], heap == sorted(heap))','At A, what is (next priority, is the entire list sorted)?','root-only',[
            ['sorted-claim','(2, True)','The root is the smallest, but the siblings 7 and 4 need not be in sorted order.'],['last-is-min','(4, False)','Python heapq uses a min-heap; the next priority is at index zero, not the last index.'],['root-only','(2, False)','Correct. A min-heap guarantees the smallest element at the root; the underlying list is not necessarily sorted.']]),
          step(5,'B','(heap[0], len(heap))','At B, what is (next priority, number of waiting repairs)?','new-min',[
            ['old-root','(2, 4)','heappush restores the heap invariant, so the new smaller priority becomes the root.'],['new-min','(1, 4)','Correct. A new priority 1 becomes the minimum and all four entries are retained.'],['replace-root','(1, 3)','heappush inserts rather than replaces; the earlier three repairs still exist.']]),
          step(7,'C','(removed, heap[0], sorted(heap))','At C, what is (removed, next priority, sorted remaining priorities)?','pop-min',[
            ['peek','(1, 1, [1, 2, 4, 7])','heappop removes the minimum rather than merely reading heap[0]; one repair leaves.'],['max','(7, 1, [1, 2, 4])','A standard Python min-heap removes the lowest priority value, not the highest.'],['pop-min','(1, 2, [2, 4, 7])','Correct. 1 is removed, 2 is the new minimum. sorted is only for displaying the remaining values, not a promise about heap layout.']])])
    ];
    function round(id){return id==='mixed'?variants.slice():variants.filter(c=>c.topic===id);}
    return {topics,variants,round};
  })();

  // Count a named operation on small inputs, then reason about its growth.
  // Fixed Python examples are verified offline; no timing or learner code runs
  // here. Complexity answers describe the algorithm, not a speed benchmark.
  const scalingOperations=(()=>{
    const topics=[{id:'passes',title:'One or more passes'},{id:'pairs',title:'Nested and triangular pairs'},{id:'halves-lookup',title:'Halving and lookup'}];
    const count=(prompt,correct,choices)=>({marker:'Count',prompt,correct,choices});
    const growth=(prompt,correct,choices)=>({marker:'Growth',prompt,correct,choices});
    const card=(source,topic,title,before,checkpoints)=>({source,topic,title,before,checkpoints});
    const variants=[
      card('scale-scan','passes','Inspect every delivery',
        'def work(n):\n    checks = 0\n    for i in range(n):\n        checks += 1\n    return checks\n\nprint(work(4), work(8))',[
          count('If the number of deliveries doubles from 4 to 8, how many checks does the code print?','four-eight',[
            ['four-eight','4 8','One check per delivery. Doubling the input doubles the count from four to eight.'],['four-four','4 4','The loop uses n as its stop; a larger input is not capped at four checks.'],['sixteen-sixtyfour','16 64','There is one loop, not every possible pair.']]),
          growth('As n grows, what is the time complexity of this single pass?','linear',[
            ['constant','O(1)','The counter has constant space, but visits n deliveries. Space does not make time constant.'],['linear','O(n)','The count is exactly n: twice the deliveries, twice the work. The counter uses O(1) extra space.'],['quadratic','O(n²)','One visit per item is not n visits for every item.']])]),
      card('scale-sequential','passes','Two separate checks',
        'def work(n):\n    checks = 0\n    for i in range(n):\n        checks += 1\n    for i in range(n):\n        checks += 1\n    return checks\n\nprint(work(4), work(8))',[
          count('There are two loops, one after the other. What exact counts print for 4 and 8 deliveries?','eight-sixteen',[
            ['four-eight','4 8','That counts a single pass and ignores the second loop.'],['sixteen-sixtyfour','16 64','The second loop runs after the first, not inside every iteration.'],['eight-sixteen','8 16','Add the two loop counts: n + n = 2n. Doubling n doubles the total.']]),
          growth('What is the time complexity when the two passes remain separate?','linear',[
            ['quadratic','O(n²)','Separate passes add; two nested full passes multiply.'],['linear','O(n)','2n grows linearly, so constant factor 2 is omitted. Extra counter space stays O(1).'],['logarithmic','O(log n)','Neither loop halves the remaining items. Each visits all n.']])]),
      card('scale-nested','pairs','Compare every pair of routes',
        'def work(n):\n    checks = 0\n    for i in range(n):\n        for j in range(n):\n            checks += 1\n    return checks\n\nprint(work(4), work(8))',[
          count('The inner loop runs in every outer iteration. What counts print at n=4 and n=8?','sixteen-sixtyfour',[
            ['eight-sixteen','8 16','Adding counts is for consecutive loops. Here the inner scan repeats n times.'],['sixteen-sixtyfour','16 64','There are n outer iterations and n inner checks each: 4×4 and 8×8.'],['ten-thirtysix','10 36','This is not triangular: j always scans the whole range.']]),
          growth('How does the work scale as the number of routes increases?','quadratic',[
            ['linear','O(n)','A single pass doubles work; these two nested dimensions both double.'],['logarithmic','O(log n)','There is no halving or narrowing step.'],['quadratic','O(n²)','Doubling both dimensions quadruples the count. Only the counters/indices are stored, O(1) extra space.']])]),
      card('scale-triangular','pairs','Compare only earlier stops',
        'def work(n):\n    checks = 0\n    for i in range(n):\n        for j in range(i + 1):\n            checks += 1\n    return checks\n\nprint(work(4), work(8))',[
          count('The inner bound depends on i. What counts print for n=4 and n=8?','ten-thirtysix',[
            ['ten-thirtysix','10 36','The totals are 1+2+3+4=10 and 1+…+8=36; the loop is triangular.'],['sixteen-sixtyfour','16 64','The inner loop does not run n times on every outer iteration.'],['six-twentyeight','6 28','That omits the self comparison; range(i + 1) includes j=i.']]),
          growth('Even with the shorter inner range, what is the time complexity as n grows?','quadratic',[
            ['constant','O(1)','The inner loop is shorter early, but the total still grows with n.'],['quadratic','O(n²)','n(n+1)/2 still has a dominant n² term. Doubling n approaches four times the work; it is not exactly four for small n.'],['linear','O(n)','The number of inner checks averages about n/2, not a fixed constant.']])]),
      card('scale-halving','halves-lookup','Halve the remaining range',
        'def work(n):\n    steps = 0\n    while n > 1:\n        n //= 2\n        steps += 1\n    return steps\n\nprint(work(4), work(8))',[
          count('Each step halves the remaining size with floor division. What counts print for sizes 4 and 8?','two-three',[
            ['four-eight','4 8','This is not a one-item-at-a-time scan. Half the range disappears each step.'],['two-three','2 3','4→2→1 takes 2 steps; 8→4→2→1 takes 3. Doubling adds one halving.'],['three-four','3 4','The loop stops at 1; it does not take an extra step from 1 to 0.']]),
          growth('For positive n, what time complexity follows from halving until one remains?','logarithmic',[
            ['linear','O(n)','Doubling n adds one iteration instead of doubling the total.'],['logarithmic','O(log n)','A base-two logarithm counts halvings. The loop uses O(1) extra space; this is a model of binary-search narrowing.'],['constant','O(1)','The number of iterations is small, but it is not bounded by a fixed constant as n grows.']])]),
      card('scale-dictionary','halves-lookup','Build once, then find a permit',
        'def work(n):\n    table = {}\n    inserts = 0\n    for i in range(n):\n        table[i] = True\n        inserts += 1\n    found = -1 in table\n    lookups = 1\n    return inserts, lookups\n\nprint(work(4), work(8))',[
          count('The counter reports (insertions, membership calls), not hash-table probes or milliseconds. What prints?','four-one-eight-one',[
            ['five-nine','5 9','Those totals combine insertions and lookups; the code returns a tuple of both counts.'],['four-one-eight-one','(4, 1) (8, 1)','Building inserts each key once; membership is called once even when the key is absent.'],['four-four-eight-eight','(4, 4) (8, 8)','There is one membership operation after the loop, not one lookup per key.']]),
          growth('Assume ordinary integer keys and normal Python hashing. What are the average lookup cost after building, and the average total build cost?','average-lookup-linear-build',[
            ['constant-both','O(1) lookup; O(1) build','A typical lookup is constant time, but inserting n keys still takes n operations.'],['linear-both','O(n) lookup; O(n) build','A list scan may be linear; typical hash-table membership is not a scan of every stored key.'],['average-lookup-linear-build','O(1) average lookup; O(n) average build','The existing dictionary lookup is average O(1), while n insertions cost O(n) on average and store O(n) keys. Collisions can worsen lookup; the count is not a timing guarantee.']])])
    ];
    function round(id){return id==='mixed'?variants.slice():variants.filter(c=>c.topic===id);}
    return {topics,variants,round};
  })();

  // A bounded sampler alternates retrieval modes and concepts. Reuse the
  // exact independently verified exercises; no new answer or grading path.
  const practiceSampler=(()=>{
    const models={prediction:anytimeOperations,completion:completionOperations,
      structure:structureOperations,debugging:debuggingOperations,tracing:traceOperations};
    const sets=[
      [['prediction','lastStone-heapify'],['completion','dictionary-order'],['structure','need-graph'],['debugging','bug-single-bound'],['tracing','trace-recursion']],
      [['prediction','set-remember'],['completion','queue-dequeue'],['structure','need-priority'],['debugging','bug-snapshot-alias'],['tracing','trace-dp']]
    ];
    function round(index){
      if(!Number.isInteger(index)||index<0)return [];
      const entries=sets[index%sets.length].map(([mode,id])=>({mode,card:models[mode].variants.find(c=>c.source===id)}));
      return entries.every(e=>e.card)?entries:[];
    }
    // Only a local session record, not a claim of independent mastery.
    // Retries cannot replace the first response or conceal choice exposure.
    function record(log,key,correct,usedChoices){
      const prev=log[key];
      return {...log,[key]:{
        firstCorrect:prev?.firstCorrect??!!correct,firstUsedChoices:prev?.firstUsedChoices??!!usedChoices,
        attempts:(prev?.attempts||0)+1,lastCorrect:!!correct,usedChoices:!!(prev?.usedChoices||usedChoices)
      }};
    }
    function summary(log){
      const rows=Object.values(log);
      return {attempted:rows.length,firstCorrect:rows.filter(r=>r.firstCorrect).length,
        firstCorrectWithoutChoices:rows.filter(r=>r.firstCorrect&&!r.firstUsedChoices).length,
        usedChoices:rows.filter(r=>r.usedChoices).length,retried:rows.filter(r=>r.attempts>1).length,
        latestCorrect:rows.filter(r=>r.lastCorrect).length};
    }
    return {round,record,summary};
  })();

  // Held-out problems use new scenarios and only a function signature.
  const depot = {
    id: 'depot',
    fn: 'first_ready',
    title: 'Depot deliveries',
    prompt: 'Each entry is [depot, change]. Start each depot at zero and process entries in order. Return the first depot to reach or exceed the positive target. Changes can be negative. Return None if no depot reaches the target.',
    starter: 'def first_ready(deliveries, target):\n    ',
    examples: [
      "([['Park', 2], ['Hill', 4], ['Park', 4]], 6) → 'Park'",
      "([['Hill', 5], ['Hill', -2]], 6) → None",
    ],
    public: [
      ["([['Park', 2], ['Hill', 4], ['Park', 4]], 6)", "'Park'"],
      ["([['Hill', 5], ['Hill', -2]], 6)", 'None'],
    ],
    hidden: [
      ['([], 5)', 'None'],
      ["([['Pier', 2], ['Hill', 2], ['Pier', 2], ['Hill', 3]], 5)", "'Hill'"],
      ["([['Pier', 4], ['Pier', -3], ['Hill', 4], ['Pier', 3], ['Hill', 2]], 5)", "'Hill'"],
      ["([['Pier', 7], ['Hill', 8], ['Pier', -7]], 6)", "'Pier'"],
    ],
  };
  const permits = {
    id: 'permits',
    fn: 'filed_requests',
    title: 'Permit requests',
    prompt: 'The city has already filed several batches of permit IDs. Return the requested IDs that appear in any filed batch, in request order. Include an ID each time it is requested if it was filed, even if it was only filed once. IDs are strings; either input can be empty.',
    starter: 'def filed_requests(batches, requests):\n    ',
    examples: [
      "([['A1', 'B2']], ['Z9', 'B2', 'B2', 'A1']) → ['B2', 'B2', 'A1']",
      "([], ['Z9', 'Z9']) → []",
    ],
    public: [
      ["([['A1', 'B2']], ['Z9', 'B2', 'B2', 'A1'])", "['B2', 'B2', 'A1']"],
      ["([], ['Z9', 'Z9'])", '[]'],
    ],
    hidden: [
      ["([['R4'], [], ['H2']], ['R4', 'X0', 'H2', 'R4'])", "['R4', 'H2', 'R4']"],
      ["([['P3', 'P3'], ['P3', 'K7']], ['P3', 'K7', 'N5'])", "['P3', 'K7']"],
      ["([['C5'], ['C8']], [])", '[]'],
      ["([['001', 'b1'], ['B1', '01']], ['b1', '001', 'B1', '1', '01'])", "['b1', '001', 'B1', '01']"],
    ],
  };
  const tunnels = {
    id: 'tunnels',
    fn: 'best_route',
    title: 'Tunnel routes',
    prompt: 'A tunnel segment is [score, branches], where branches is a list of connecting segments. Start at the entrance and follow one branch at each fork until you reach a segment with no branches. Return the largest total score of any complete route, including the entrance and the last segment. Scores can be negative. An empty plan returns 0. A route has at most 100 segments.',
    starter: 'def best_route(tunnel):\n    ',
    examples: [
      '([4, [[6, []], [2, []]]],) → 10',
      '([],) → 0',
    ],
    public: [
      ['([4, [[6, []], [2, []]]],)', '10'],
      ['([],)', '0'],
    ],
    hidden: [
      ['([1, [[2, [[3, [[8, []]]]]], [5, []]]],)', '14'],
      ['([3, [[7, [[-10, []]]], [2, [[8, []], [9, []]]]]],)', '14'],
      ['([-4, [[-7, []], [-2, []]]],)', '-6'],
      ['([6, []],)', '6'],
    ],
  };
  const street = {
    id: 'street-patrol',
    fn: 'first_revisit',
    title: 'Street patrol',
    prompt: 'A patrol starts at (0, 0), already visited. Follow moves in order, one block per letter: N/S changes y by +1/-1; E/W changes x by +1/-1. Return the move number of the first revisit, counting from 1, or -1 if none. moves contains 0 to 2,000 letters from N, S, E, W.',
    starter: 'def first_revisit(moves):\n    ',
    examples: [
      "'NESW' → 4",
      "'EEE' → -1",
    ],
    public: [
      ["('NESW',)", '4'],
      ["('EEE',)", '-1'],
    ],
    hidden: [
      ["('',)", '-1'],
      ["('EW',)", '2'],
      ["('ENNWS',)", '-1'],
      ["('ENESWN',)", '5'],
      ["('SWNESN',)", '4'],
      ["('E' * 256 + 'NS',)", '258'],
    ],
  };
  const packing = {
    id: 'packing-codes',
    fn: 'unpack_code',
    title: 'Packing codes',
    prompt: 'The city depot prints compact cargo labels. Return the unpacked label. Keep lowercase letters in order. A positive count before [ ] repeats everything inside those brackets. Groups may contain other groups and counts may have multiple digits. The code is valid, has at most 200 characters, and expands to at most 4,000 letters. An empty code returns an empty string.',
    starter: 'def unpack_code(code):\n    ',
    examples: [
      "'2[ab]c' → 'ababc'",
      "'a3[z]' → 'azzz'",
    ],
    public: [
      ["('2[ab]c',)", "'ababc'"],
      ["('a3[z]',)", "'azzz'"],
    ],
    hidden: [
      ["('',)", "''"],
      ["('2[a3[b]]c2[de]',)", "'abbbabbbcdede'"],
      ["('12[q]r2[xy]',)", "'q' * 12 + 'rxyxy'"],
      ["('2[ab]3[c]d',)", "'ababcccd'"],
      ["('1[x' * 24 + 'z' + ']' * 24,)", "'x' * 24 + 'z'"],
      ["('3999[z]b',)", "'z' * 3999 + 'b'"],
    ],
  };
  const service = {
    id: 'service-windows',
    fn: 'peak_deliveries',
    title: 'Service windows',
    prompt: 'Arrival minutes are sorted. Start at any logged arrival. The window ends at start + minutes. Count deliveries between the two times, including both ends. Count same-minute deliveries separately. Return the largest count, or 0 for an empty log. Up to 2,000 arrivals; minutes is a nonnegative integer.',
    starter: 'def peak_deliveries(arrivals, minutes):\n    ',
    examples: [
      '([0, 1, 7, 8, 9], 4) → 3',
      '([2, 9, 10], 2) → 2',
    ],
    public: [
      ['([0, 1, 7, 8, 9], 4)', '3'],
      ['([2, 9, 10], 2)', '2'],
    ],
    hidden: [
      ['([2, 5, 8], 3)', '2'],
      ['([2, 2, 2, 7], 0)', '3'],
      ['([2, 4, 11, 11, 12, 13, 14], 3)', '5'],
      ['([], 0)', '0'],
      ['([1, 2, 3, 20, 20, 21], 100)', '6'],
      ['([0, 9, 20, 21, 22, 23, 24], 9)', '5'],
      ['(list(range(0, 17964, 9)) + [20000, 20000, 20001, 20002], 2)', '4'],
    ],
  };
  const tools = {
    id: 'tool-assignments',
    fn: 'first_conflict',
    title: 'Tool assignments',
    prompt: 'The city logs one [tool, crew] assignment per row. Read the rows in order. Return the first row where a tool goes to a different crew than before. Count rows from 1. Repeating the same assignment is allowed. Return -1 if there is no conflict. IDs are strings: uppercase, lowercase and leading zeros matter. Up to 2,000 rows.',
    starter: 'def first_conflict(log):\n    ',
    examples: [
      "[['saw', 'A'], ['lift', 'B'], ['saw', 'C']] → 3",
      "[['drill', 'A'], ['wrench', 'B']] → -1",
    ],
    public: [
      ["([['saw', 'A'], ['lift', 'B'], ['saw', 'C']],)", '3'],
      ["([['drill', 'A'], ['wrench', 'B']],)", '-1'],
    ],
    hidden: [
      ['([],)', '-1'],
      ["([['lift', 'A'], ['saw', 'A'], ['lift', 'A'], ['lift', 'A']],)", '-1'],
      ["([['S1', 'Red'], ['s1', 'Blue'], ['007', 'red'], ['7', 'blue'], ['007', 'red']],)", '-1'],
      ["([['drill', 'North'], ['drill', 'North'], ['drill', 'north']],)", '3'],
      ["([['pump', 'A'], ['saw', 'B'], ['pump', 'C'], ['saw', 'D'], ['pump', 'A']],)", '3'],
      ["([['B', 'red'], ['a', 'blue'], ['a', 'blue'], ['B', 'RED'], ['a', 'RED']],)", '4'],
      ["([['T' + str(i), 'A'] for i in range(1999)] + [['T0', 'B']],)", '2000'],
    ],
  };
  const problems = [depot, permits, tunnels, street, packing, service, tools];
  const practiceKey = 'codeopolis.unaidedPython.v1';
  // Depot keeps the original record and the clock. Other problems never write it.
  const keyFor = problem => problem === depot ? practiceKey : practiceKey + '.' + problem.id;
  const delay = 48 * 60 * 60 * 1000;
  const draftLimit = 12000;
  const outcomes = ['examples', 'additional', 'passed'];
  const readDraft = value => typeof value === 'string' ? value.slice(0, draftLimit) : null;
  function scratchLoad(storage, problem = depot) {
    try {
      const saved = JSON.parse(storage?.getItem(keyFor(problem)) || '{}') || {};
      return {
        began: Number.isFinite(saved.began) && saved.began > 0 ? saved.began : null,
        draft: readDraft(saved.draft) ?? problem.starter,
        passedDraft: readDraft(saved.passedDraft),
        editedAt: Number.isSafeInteger(saved.editedAt) && saved.editedAt > 0 ? saved.editedAt : 0,
        first: outcomes.includes(saved.first?.outcome) && Number.isFinite(saved.first?.at) ? saved.first : null,
      };
    } catch { return { began: null, draft: problem.starter, first: null, passedDraft: null, editedAt: 0 }; }
  }
  function scratchSave(storage, problem, data) {
    try { storage?.setItem(keyFor(problem), JSON.stringify(data)); return !!storage; }
    catch { return false; }
  }
  function draftStatus(problem, data) {
    const authored = data.draft.trim();
    if (!authored || authored === problem.starter.trim()) return 'new';
    return data.draft === data.passedDraft ? 'passed' : 'draft';
  }
  const scratch = {
    problems,
    draftLimit,
    load: scratchLoad,
    draftStatus,
    begin(storage, now = Date.now()) {
      const data = scratchLoad(storage);
      if (data.began == null) scratchSave(storage, depot, { ...data, began: now });
    },
    opensAt(storage) {
      const { began } = scratchLoad(storage);
      if (began == null) return null;
      const deadline = began + delay;
      return Number.isFinite(new Date(deadline).getTime()) ? deadline : null;
    },
    ready(storage, now = Date.now()) {
      const deadline = scratch.opensAt(storage);
      return deadline != null && now >= deadline;
    },
    resume(storage, now = Date.now()) {
      if (!scratch.ready(storage, now)) return null;
      let latest = null;
      for (const problem of problems) {
        const data = scratchLoad(storage, problem);
        if (draftStatus(problem, data) !== 'draft') continue;
        if (!latest || data.editedAt > latest.editedAt) latest = { problem, editedAt: data.editedAt };
      }
      return latest?.problem ?? null;
    },
    saveDraft(storage, problem, draft, now = Date.now()) {
      const data = scratchLoad(storage, problem);
      const next = draft.slice(0, draftLimit);
      if (next === data.draft) return !!storage;
      // Keep edit order when two inputs happen on the same clock tick or the clock moves back.
      const editedAt = Math.max(now, ...problems.map(item => scratchLoad(storage, item).editedAt + 1));
      return scratchSave(storage, problem, { ...data, draft: next, editedAt });
    },
    finishCheck(storage, problem, outcome, source, now = Date.now()) {
      const data = scratchLoad(storage, problem);
      if (!outcomes.includes(outcome)) return data.first;
      const first = data.first ?? { at: now, outcome };
      const passedDraft = outcome === 'passed' ? readDraft(source) : data.passedDraft;
      if (data.first == null || passedDraft !== data.passedDraft) {
        scratchSave(storage, problem, { ...data, first, passedDraft });
      }
      return first;
    },
  };

  // Separate delayed, held-out Python challenge: no mixed-recall exposure
  // can open it, and no measured result enters City or SkillGraph ledgers.
  const heldOutProblem = {
    id:'adjacent-pair-cancellation', fn:'collapse_pairs', title:'Cancel neighboring pairs',
    prompt:'A row of characters is processed until no two adjacent characters are identical. Whenever two neighboring identical characters meet, delete both. Repeat until no such pair remains, then return the remaining string in its original order. Matching is exact (case and Unicode characters matter). The input has zero to 4,000 characters.',
    starter:'def collapse_pairs(s):\n    ',
    examples:["'abbc' → 'ac'","'abc' → 'abc'"],
    public:[["('abbc',)","'ac'"],["('abc',)","'abc'"]],
    hidden:[["('',)","''"],["('abccba',)","''"],["('abbaca',)","'ca'"],["('aaa',)","'a'"],
      ["('aA',)","'aA'"],["('å🙂🙂åz',)","'z'"],["('aabbc',)","'c'"],
      ["('ab' * 1000 + 'ba' * 1000,)","''"]],
  };
  function heldOutTrack({heldOutKey,heldOutSourceId,heldOutProblem,markerKey,trackId,sourceName}){
  const validSourceRow=row=>row?.id===heldOutSourceId&&row.passed===true&&row.stage==='all'&&row.skillEvidence==='independent'
    &&row.approachAssisted!==true&&row.assemblyAssisted!==true&&typeof row.at==='string'&&Number.isFinite(Date.parse(row.at));
  function graphSource(state){
    const graph=state?.skillGraphEvidence,at=graph?.challenges?.[heldOutSourceId]?.at;
    return Array.isArray(state?.solved)&&state.solved.includes(heldOutSourceId)&&graph?.version===1&&typeof at==='string'&&Number.isFinite(Date.parse(at))?at:null;
  }
  function firstSource(state){
    const at=graphSource(state);if(!at)return null;
    const marker=state[markerKey];
    if(marker?.version===1&&marker.id===heldOutSourceId&&marker.at===at)return at;
    // Conservative migration: all successful rows must still exist. A
    // first independent graph entry after an assisted first pass is NOT
    // enough. Do not infer provenance from old solved or mastery alone.
    const rows=(Array.isArray(state.history)?state.history:[]).filter(r=>r?.id===heldOutSourceId&&r.passed===true&&r.stage==='all');
    const passes=state.mastery?.[heldOutSourceId]?.passes,oldest=rows.at(-1);
    return Number.isSafeInteger(passes)&&passes>0&&rows.length===passes&&validSourceRow(oldest)&&oldest.at===at?at:null;
  }
  function heldOutGate(state,now=Date.now()){
    const source=firstSource(state);if(!source||!Number.isFinite(now))return null;
    const sourceAt=Date.parse(source),deadline=sourceAt+delay;
    return sourceAt>now||!Number.isFinite(new Date(deadline).getTime())?null:{sourceAt,deadline,ready:now>=deadline};
  }
  function heldOutLoad(storage,state,now=Date.now()){
    const gate=heldOutGate(state,now);if(!gate?.ready)return null;
    try{
      const data=JSON.parse(storage?.getItem(heldOutKey)||'null');
      if(!data||data.sourceAt!==gate.sourceAt||!Number.isSafeInteger(data.openedAt)||data.openedAt<gate.deadline||data.openedAt>now)return null;
      const first=outcomes.includes(data.first?.outcome)&&Number.isSafeInteger(data.first?.at)&&data.first.at>=data.openedAt&&data.first.at<=now?{at:data.first.at,outcome:data.first.outcome}:null;
      if((data.first||data.passedDraft!=null)&&!first)return null; // clock rollback must not erase a recorded first result
      const latest=first&&outcomes.includes(data.latest?.outcome)&&Number.isSafeInteger(data.latest?.at)&&data.latest.at>=first.at&&data.latest.at<=now?{at:data.latest.at,outcome:data.latest.outcome}:null;
      if(data.latest!=null&&!latest)return null; // never replace a future/invalid latest receipt
      return {sourceAt:gate.sourceAt,openedAt:data.openedAt,draft:readDraft(data.draft)??heldOutProblem.starter,
        first,latest,passedDraft:readDraft(data.passedDraft)};
    }catch{return null}
  }
  function heldOutSave(storage,data){
    try{if(!storage)return false;storage.setItem(heldOutKey,JSON.stringify(data));return true}catch{return false}
  }
  // A read-only Progress projection. No task text, draft, answer or score
  // is exposed by this summary, and just opening Progress cannot enroll.
  function heldOutSummary(storage,state,now=Date.now()){
    const gate=heldOutGate(state,now);
    if(!gate)return {phase:firstSource(state)?'blocked':'unearned',qualified:!!firstSource(state),previouslySolved:Array.isArray(state?.solved)&&state.solved.includes(heldOutSourceId)};
    const base={sourceAt:gate.sourceAt,deadline:gate.deadline};
    if(!gate.ready)return {...base,phase:'waiting'};
    const data=heldOutLoad(storage,state,now);
    if(data)return {...base,phase:data.first?'checked':'draft',first:data.first,latest:data.latest,
      latestUnknown:!!data.first&&!data.latest,currentDraftAccepted:data.passedDraft!=null&&data.draft===data.passedDraft};
    try{
      if(!storage)return {...base,phase:'blocked'};
      const raw=JSON.parse(storage.getItem(heldOutKey)||'null');
      // An unreadable matching record must not be reset just by reviewing
      // evidence or moving the device clock backward.
      if(raw?.sourceAt===gate.sourceAt)return {...base,phase:'blocked'};
    }catch{return {...base,phase:'blocked'}}
    return {...base,phase:'ready'};
  }
  return {
    trackId,sourceName,sourceId:heldOutSourceId,problem:heldOutProblem,draftLimit,gate:heldOutGate,load:heldOutLoad,summary:heldOutSummary,
    recordSource(state,challenge,row,first){
      if(first!==true||challenge?.id!==heldOutSourceId||!validSourceRow(row)||graphSource(state)!==row.at
        ||state.mastery?.[heldOutSourceId]?.passes!==1)return false;
      if(state[markerKey]?.at===row.at)return false;
      state[markerKey]={version:1,id:heldOutSourceId,at:row.at};
      return true;
    },
    open(storage,state,now=Date.now()){
      const gate=heldOutGate(state,now);if(!gate?.ready)return null;
      const old=heldOutLoad(storage,state,now);if(old)return old;
      // Do not recreate a matching record whose first result is currently
      // in the future after a device-clock correction.
      try{const raw=JSON.parse(storage?.getItem(heldOutKey)||'null');if(raw?.sourceAt===gate.sourceAt)return null}catch{return null}
      const data={sourceAt:gate.sourceAt,openedAt:now,draft:heldOutProblem.starter,first:null,latest:null,passedDraft:null};
      return heldOutSave(storage,data)?data:null;
    },
    saveDraft(storage,state,draft,now=Date.now()){
      const data=heldOutLoad(storage,state,now);
      if(!data||typeof draft!=='string')return false;
      return heldOutSave(storage,{...data,draft:readDraft(draft)});
    },
    finishCheck(storage,state,outcome,source,now=Date.now()){
      const data=heldOutLoad(storage,state,now);
      if(!data||!outcomes.includes(outcome)||data.draft!==source)return null;
      const receipt={at:now,outcome};
      const next={...data,first:data.first??receipt,latest:receipt,passedDraft:outcome==='passed'?source:data.passedDraft};
      return heldOutSave(storage,next)?next:null;
    },
  };

  }

  const heldOutHashProblem={
    id:'count-target-index-pairs',fn:'count_target_pairs',title:'Count matching index pairs',
    prompt:'Given a list of integers nums and an integer target, count all pairs of distinct indices i < j for which nums[i] + nums[j] equals target. Return the number of pairs, not the indices. Equal values at different positions count separately. The list may be empty, have negative numbers or zeros, or have up to 4,000 items.',
    starter:'def count_target_pairs(nums, target):\n    ',
    examples:['[1, 4, 2, 3], target 5 → 2','[-2, 5, 1], target 3 → 1'],
    public:[["([1,4,2,3],5)","2"],["([-2,5,1],3)","1"]],
    hidden:[["([],0)","0"],["([3],6)","0"],["([0,0,0],0)","3"],["([1,1,1,4,4],5)","6"],
      ["([-3,3,-3,3,0,0],0)","5"],["([4,1,4,1],5)","4"],["([2,2,2,2],4)","6"],["([1,2,3],100)","0"],["([0]*2000,0)","1999000"]],
  };
  const heldOutTransfer=heldOutTrack({heldOutKey:'codeopolis.heldOutPython.v1',heldOutSourceId:'valid-parens',heldOutProblem,
    markerKey:'heldOutPythonSource',trackId:'stack',sourceName:'Valid Parentheses'});
  const hash=heldOutTrack({heldOutKey:'codeopolis.heldOutPython.twoSum.v1',heldOutSourceId:'two-sum',heldOutProblem:heldOutHashProblem,
    markerKey:'heldOutPythonTwoSumSource',trackId:'hash',sourceName:'Two Sum'});
  const heldOutBoundaryProblem={
    id:'count-inclusive-sorted-range',fn:'count_in_range',title:'Count values in a sorted range',
    prompt:'Given a list nums sorted in nondecreasing order and integers low and high, return how many positions contain a value between low and high, including both endpoints. Repeated values at different positions count separately. Return 0 if low exceeds high. The list may be empty and contain negative or very large integers, with up to 100,000 items. Aim for logarithmic time.',
    starter:'def count_in_range(nums, low, high):\n    ',
    examples:['[-4, -1, 0, 3, 7], low -1, high 3 → 3','[1, 2, 4, 6], low 3, high 5 → 1'],
    public:[["([-4,-1,0,3,7],-1,3)","3"],["([1,2,4,6],3,5)","1"]],
    hidden:[["([],0,0)","0"],["([0,1,1,1,3],0,1)","4"],["([-2,-2,0,2],-2,2)","4"],
      ["([1,1,1],1,1)","3"],["([0,1,2],2,0)","0"],["([-10**18,-10**18,0,10**18,10**18],-10**18,10**18)","5"],
      ["([1,2,3],4,5)","0"],["([1,2,3],-2,0)","0"],["([5]*100000,5,5)","100000"]],
  };
  const boundary=heldOutTrack({heldOutKey:'codeopolis.heldOutPython.binarySearch.v1',heldOutSourceId:'binary-search',heldOutProblem:heldOutBoundaryProblem,
    markerKey:'heldOutPythonBinarySearchSource',trackId:'boundary',sourceName:'Binary Search'});
  const recordStackSource=heldOutTransfer.recordSource;
  heldOutTransfer.hash=hash;
  heldOutTransfer.boundary=boundary;
  heldOutTransfer.tracks=[heldOutTransfer,hash,boundary];
  heldOutTransfer.recordSource=(state,challenge,row,first)=>{
    const track=heldOutTransfer.tracks.find(t=>t.sourceId===challenge?.id);
    return track===heldOutTransfer?recordStackSource(state,challenge,row,first)
      :track?.recordSource(state,challenge,row,first)??false;
  };

  window.CodeopolisApproachPractice = { prompts, variants, get, getForChallenge, seen, answer, expose, choose, stackOps, finalStackOps, dictionaryOps, setOps, queueOps, recursionOps, islandOps, islandBfsOps, threeSumOps, heapOps, linkedOps, scheduleOps, trieOps, wildcardOps, medianOps, temperaturesOps, courseOps, coinOps, windowOps, lastIndexWindowOps, minWindowOps, replaceOps, subarrayOps, productOps, mergeOps, robberOps, wordOps, rotatedOps, anagramGroupOps, containerOps, jumpOps, decodeOps, pathsOps, lisOps, partitionOps, minPathOps, orangesOps, meetingOps, kthOps, comboOps, topKOps, palindromeOps, subsetsOps, lcaOps, kthBstOps, validateBstOps, invertTreeOps, sameTreeOps, componentsOps, redundantOps, mergeListsOps, reverseListOps, middleListOps, lastStoneOps, histogramOps, minimumOps, insertOps, anagramOps, stockOps, shelfOps, missedOperations, anytimeOperations, completionOperations, structureOperations, strategyOperations, debuggingOperations, traceOperations, scalingOperations, practiceSampler, scratch, dispatchTransfer, heldOutTransfer };
})();
