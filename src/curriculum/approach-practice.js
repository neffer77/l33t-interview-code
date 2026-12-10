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
  ];

  const get = id => prompts.find(prompt => prompt.id === id);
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

  window.CodeopolisApproachPractice = { prompts, variants, get, seen, answer, expose, choose };
})();
