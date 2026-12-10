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

  window.CodeopolisApproachPractice = { prompts, get, seen, answer, expose, choose };
})();
