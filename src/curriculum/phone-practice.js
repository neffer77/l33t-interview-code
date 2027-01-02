// Content and pure helpers for the assisted phone editor. No game-state writes.
(function (window) {
  'use strict';

  const tile = (id, indent, lines) => ({ id, indent, lines });
  const exercises = Object.freeze({
    'two-sum': {
      id: 'two-sum', version: 1, mode: 'tiles',
      signature: 'def two_sum(nums, target):',
      followUp: 'two-sum-lookup-order',
      think: 'Look for the missing value before saving the current index, so you never use the same crate twice.',
      tiles: [
        tile('remember', 1, ['seen[n] = i']),
        tile('found', 1, ['if need in seen:', '    return [seen[need], i]']),
        tile('seen', 0, ['seen = {}']),
        tile('no', 0, ['return []']),
        tile('loop', 0, ['for i, n in enumerate(nums):']),
        tile('need', 1, ['need = target - n']),
      ],
    },
    'valid-parens': {
      id: 'valid-parens', version: 1, mode: 'tiles', mission: true,
      signature: 'def is_valid(s):',
      tiles: [
        tile('finish', 0, ['return not stack']),
        tile('empty', 1, ['if not stack:', '    return False']),
        tile('pairs', 0, ["pairs = {')': '(', ']': '[', '}': '{'}"]),
        tile('opener', 1, ["if ch in '([{':", '    stack.append(ch)', '    continue']),
        tile('match', 1, ['if stack.pop() != pairs.get(ch):', '    return False']),
        tile('scan', 0, ['for ch in s:']),
        tile('stack', 0, ['stack = []']),
      ],
    },
    'max-profit': {
      id: 'max-profit', version: 1, mode: 'tiles', mission: true,
      signature: 'def max_profit(prices):',
      hiddenCheck: 'Check the earliest buying day and whether a losing market returns 0.',
      tiles: [
        tile('profit', 1, ['best = max(best, prices[day] - low)']),
        tile('finish', 0, ['return best']),
        tile('scan', 0, ['for day in range(1, len(prices)):']),
        tile('floor', 0, ['low = float("inf")']),
        tile('buy', 1, ['low = min(low, prices[day - 1])']),
        tile('best', 0, ['best = 0']),
      ],
    },
    'binary-search': {
      id: 'binary-search', version: 1, mode: 'tiles', mission: true,
      signature: 'def search(nums, target):',
      hiddenCheck: 'Check an empty range and what happens when just one index remains.',
      tiles: [
        tile('singleton', 1, ['if lo == hi:', '    break']),
        tile('bounds', 0, ['lo, hi = 0, len(nums) - 1']),
        tile('narrow', 1, ['if nums[mid] < target:', '    lo = mid + 1', 'else:', '    hi = mid - 1']),
        tile('found', 1, ['if nums[mid] == target:', '    return mid']),
        tile('miss', 0, ['return -1']),
        tile('mid', 1, ['mid = (lo + hi) // 2']),
        // The ordinary search halves the range at each step. Keep that same
        // bound when pieces are in an incorrect order on the phone fallback.
        tile('loop', 0, ['for _ in range(len(nums).bit_length()):']),
        tile('empty', 1, ['if lo > hi:', '    break']),
      ],
    },
    'three-sum': {
      id: 'three-sum', version: 1, mode: 'tiles', mission: true,
      signature: 'def three_sum(nums):',
      hiddenCheck: 'Check for repeated triplets and make sure each match uses three different positions.',
      tiles: [
        tile('take', 2, ['out.append([a, nums[lo], nums[hi]])', 'lo += 1', 'hi -= 1']),
        tile('ends', 1, ['lo, hi = i + 1, len(nums) - 1']),
        tile('finish', 0, ['return out']),
        tile('anchor', 0, ['for i, a in enumerate(nums):']),
        tile('skip-repeat', 2, ['while lo < hi and nums[lo] == nums[lo - 1]:', '    lo += 1']),
        tile('setup', 0, ['nums.sort()', 'out = []']),
        // A bounded sweep also terminates if these pieces are out of order.
        tile('sweep', 1, ['for _ in range(hi - lo):', '    if lo >= hi:', '        break']),
        tile('unique', 1, ['if i and a == nums[i - 1]:', '    continue']),
        tile('steer', 2, ['total = a + nums[lo] + nums[hi]', 'if total < 0:', '    lo += 1', '    continue', 'if total > 0:', '    hi -= 1', '    continue']),
      ],
    },
    'daily-temperatures': {
      id: 'daily-temperatures', version: 1, mode: 'tiles', mission: true,
      signature: 'def daily_temperatures(temperatures):',
      hiddenCheck: 'Check equal temperatures and what you return when no warmer day comes.',
      tiles: [
        tile('remember', 1, ['days.append(day)']),
        tile('unresolved', 1, ['for _ in range(len(days)):', '    previous = days[-1]', '    if temperatures[previous] > temp:', '        break']),
        tile('waits', 0, ['waits = [0] * len(temperatures)']),
        tile('resolve', 2, ['days.pop()', 'waits[previous] = day - previous']),
        tile('stack', 0, ['days = []']),
        tile('finish', 0, ['return waits']),
        tile('equal', 2, ['if temperatures[previous] == temp:', '    break']),
        tile('scan', 0, ['for day, temp in enumerate(temperatures):']),
      ],
    },
    'product-except-self': {
      id: 'product-except-self', version: 1, mode: 'tiles', mission: true,
      signature: 'def product_except_self(nums):',
      think: 'Each output needs the product on its left and the product on its right. Use each running product before you include the current number.',
      hiddenCheck: 'Try two zeros. After leaving out either one, there is still a zero in the product.',
      tiles: [
        tile('apply-right', 1, ['out[i] *= suffix']),
        tile('finish', 0, ['return out']),
        tile('advance-left', 1, ['prefix *= n']),
        tile('reset-right', 0, ['suffix = 1']),
        tile('backward', 0, ['for i in reversed(range(len(nums))):']),
        tile('setup', 0, ['out = [1] * len(nums)', 'prefix = 1']),
        tile('advance-right', 1, ['suffix *= nums[i]']),
        tile('forward', 0, ['for i, n in enumerate(nums):']),
        tile('store-left', 1, ['out[i] = prefix']),
      ],
    },
    'meeting-rooms': {
      id: 'meeting-rooms', version: 1, mode: 'tiles', mission: true,
      signature: 'def can_attend_meetings(intervals):',
      think: 'Sort by start time. For each pair of neighbors, which is earlier: the next start or the previous end?',
      hiddenCheck: 'What if the next meeting starts exactly when the previous meeting ends? They do not overlap.',
      tiles: [
        tile('reject', 2, ['return False']),
        tile('bounds', 1, ['previous_end = ordered[i - 1][1]', 'next_start = ordered[i][0]']),
        tile('finish', 0, ['return True']),
        tile('sort', 0, ['ordered = sorted(intervals)']),
        tile('overlap', 1, ['if next_start < previous_end:']),
        tile('scan', 0, ['for i in range(1, len(ordered)):']),
      ],
    },
    'coin-change': {
      id: 'coin-change', version: 1, mode: 'tiles', mission: true,
      signature: 'def coin_change(coins, amount):',
      think: 'Start with zero coins for amount 0. For each bigger total, try every coin as the last coin and keep the cheapest way to make the rest.',
      hiddenCheck: 'The largest coin can be a trap: 6 takes two 3s, not 4 + 1 + 1. Return -1 when no combination reaches the amount.',
      tiles: [
        tile('coins', 1, ['for coin in coins:']),
        tile('answer', 0, ['return best[amount]']),
        tile('limit', 0, ['unreachable = amount + 1']),
        tile('choose', 3, ['candidate = best[total - coin] + 1', 'best[total] = min(best[total], candidate)']),
        tile('base', 0, ['best[0] = 0']),
        tile('unreachable', 0, ['if best[amount] == unreachable:', '    return -1']),
        tile('totals', 0, ['for total in range(1, amount + 1):']),
        tile('fits', 2, ['if coin <= total:']),
        tile('table', 0, ['best = [unreachable] * (amount + 1)']),
      ],
    },
    'longest-substring': {
      id: 'longest-substring', version: 1, mode: 'tiles', mission: true,
      signature: 'def length_of_longest_substring(s):',
      think: 'Store each character’s most recent index in a dictionary. When it repeats, move past the old copy only if it is still inside the window.',
      hiddenCheck: 'In abba, the final a repeats outside the current window. Keep the left edge where it is; the answer is 2.',
      tiles: [
        tile('width', 1, ['width = right - left + 1']),
        tile('remember', 1, ['last[ch] = right']),
        tile('finish', 0, ['return best']),
        tile('repeat', 1, ['if ch in last:']),
        tile('setup', 0, ['last = {}', 'left = 0', 'best = 0']),
        tile('record', 1, ['best = max(best, width)']),
        tile('advance', 2, ['left = max(left, last[ch] + 1)']),
        tile('scan', 0, ['for right, ch in enumerate(s):']),
      ],
    },
    'min-subarray-len': {
      id: 'min-subarray-len', version: 1, mode: 'tiles', mission: true,
      signature: 'def min_subarray_len(target, nums):',
      think: 'All numbers are positive, so expanding right increases the sum and removing the leftmost value decreases it. While a window meets the target, record its length before removing a value. Keep shrinking until it no longer meets the target.',
      hiddenCheck: 'With target 8 and [1, 1, 1, 8], shrink several times at the last value to find length 1. If even the total cannot reach the target, return 0 rather than the whole array length.',
      tiles: [
        tile('drop', 2, ['total -= nums[left]', 'left += 1']),
        tile('add', 1, ['total += value']),
        tile('finish', 0, ['return 0 if best > len(nums) else best']),
        tile('shrink', 1, ['while total >= target:']),
        tile('setup', 0, ['left = total = 0', 'best = len(nums) + 1']),
        tile('measure', 2, ['best = min(best, right - left + 1)']),
        tile('scan', 0, ['for right, value in enumerate(nums):']),
      ],
    },
    'largest-rectangle': {
      id: 'largest-rectangle', version: 1, mode: 'tiles', mission: true,
      signature: 'def largest_rectangle_area(heights):',
      think: 'Use a Python list as a stack: append to push, peek with stack[-1], and pop the most recent bar. A shorter bar ends taller rectangles at right − 1 and inherits the earliest start you pop. One extra zero closes the rectangles still open at the end.',
      hiddenCheck: 'In [2, 1, 2], the middle bar of height 1 can reach back to the first bar. In [2, 4, 4], the two tall bars are still on the stack at the end: a final zero lets you count their area.',
      tiles: [
        tile('area', 2, ['best = max(best, top * (right - start))']),
        tile('push', 1, ['stack.append((start, height))']),
        tile('finish', 0, ['return best']),
        tile('taller', 1, ['while stack and stack[-1][1] > height:']),
        tile('setup', 0, ['stack = []', 'best = 0']),
        tile('pop', 2, ['start, top = stack.pop()']),
        tile('scan', 0, ['for right, height in enumerate(heights + [0]):']),
        tile('start', 1, ['start = right']),
      ],
    },
    'min-window': {
      id: 'min-window', version: 1, mode: 'tiles', mission: true,
      signature: 'def min_window(s, t):',
      think: 'Keep two dictionaries: what the target needs and what the window has. A letter counts as met only when its full count is reached. Once every letter is met, save the window if it’s smaller, then shrink from the left.',
      hiddenCheck: 'AABC needs two As. In ABBCBA the As are at opposite ends, so ABBC is too short on As even though it has the right letters.',
      tiles: [
        tile('release', 2, ['old = s[left]', 'if have[old] == need.get(old):', '    met -= 1']),
        tile('finish', 0, ['return s[start:stop]']),
        tile('meet', 1, ['if have[ch] == need.get(ch):', '    met += 1']),
        tile('setup', 0, ['have = {}', 'left = met = 0', 'start = stop = 0']),
        tile('best', 2, ['size = right - left + 1', 'if start == stop or size < stop - start:', '    start, stop = left, right + 1']),
        tile('add', 1, ['have[ch] = have.get(ch, 0) + 1']),
        tile('empty', 0, ['if not t:', '    return ""']),
        tile('advance', 2, ['have[old] -= 1', 'left += 1']),
        tile('need', 0, ['need = {}', 'for ch in t:', '    need[ch] = need.get(ch, 0) + 1']),
        tile('shrink', 1, ['while met == len(need):']),
        tile('scan', 0, ['for right, ch in enumerate(s):']),
      ],
    },
    'character-replacement': {
      id: 'character-replacement', version: 1, mode: 'tiles', mission: true,
      signature: 'def character_replacement(s, k):',
      think: 'Use a dictionary to count letters. If a window is too long for the replacement budget, drop letters from the left instead of starting over. Keep the highest count seen so far as a bound for finding the longest length.',
      hiddenCheck: 'In AABBB with one replacement, the first four letters need two edits. Slide right: ABBB becomes BBBB with one edit, so the longest length is 4.',
      tiles: [
        tile('drop', 2, ['counts[s[left]] -= 1', 'left += 1']),
        tile('finish', 0, ['return best']),
        tile('remember', 1, ['most_seen = max(most_seen, counts[ch])']),
        tile('setup', 0, ['counts = {}', 'left = best = most_seen = 0']),
        tile('budget', 1, ['while right - left + 1 - most_seen > k:']),
        tile('best', 1, ['best = max(best, right - left + 1)']),
        tile('scan', 0, ['for right, ch in enumerate(s):']),
        tile('count', 1, ['counts[ch] = counts.get(ch, 0) + 1']),
      ],
    },
    'container-water': {
      id: 'container-water', version: 1, mode: 'tiles', mission: true,
      signature: 'def max_area(height):',
      think: 'Measure width times the shorter wall, then move that wall inward. Keeping the shorter wall can’t raise the water level, and moving the other wall only makes the container narrower. If the walls tie, either can move.',
      hiddenCheck: 'With [5, 4, 3, 2, 1], the edge walls hold 4. Move the height-1 wall to find a width of 3 with a height of 2, giving 6.',
      tiles: [
        tile('best', 1, ['best = max(best, area)']),
        tile('finish', 0, ['return best']),
        tile('move', 1, ['if height[left] < height[right]:', '    left += 1', 'else:', '    right -= 1']),
        tile('shorter', 1, ['shorter = min(height[left], height[right])']),
        tile('setup', 0, ['left, right = 0, len(height) - 1', 'best = 0']),
        tile('area', 1, ['area = (right - left) * shorter']),
        tile('scan', 0, ['while left < right:']),
      ],
    },
    'valid-palindrome': {
      id: 'valid-palindrome', version: 1, mode: 'tiles', mission: true,
      signature: 'def is_palindrome(s):',
      think: 'Start at both ends. Skip punctuation and spaces with isalnum(), which keeps letters and digits. Compare the remaining characters with lower(). If they match, move both pointers inward.',
      hiddenCheck: '0P is not a palindrome: 0 is a digit and must be compared with p. isalpha() would skip the 0 and wrongly accept it.',
      tiles: [
        tile('match', 1, ['if s[left].lower() != s[right].lower():', '    return False']),
        tile('finish', 0, ['return True']),
        tile('skip-right', 1, ['while left < right and not s[right].isalnum():', '    right -= 1']),
        tile('bounds', 0, ['left, right = 0, len(s) - 1']),
        tile('move', 1, ['left += 1', 'right -= 1']),
        tile('scan', 0, ['while left < right:']),
        tile('skip-left', 1, ['while left < right and not s[left].isalnum():', '    left += 1']),
      ],
    },
    'find-min-rotated': {
      id: 'find-min-rotated', version: 1, mode: 'tiles', mission: true,
      signature: 'def find_min(nums):',
      think: 'Compare the middle value to the right end. If the middle is larger, the minimum is to its right. Otherwise the middle itself could be the minimum. Keep it when you move the right bound.',
      hiddenCheck: 'In [5, 6, 1, 2, 3], the first midpoint is already the minimum. Use right = mid to keep the 1, not right = mid - 1.',
      tiles: [
        tile('keep', 1, ['else:', '    right = mid']),
        tile('answer', 0, ['return nums[left]']),
        tile('compare', 1, ['if nums[mid] > nums[right]:', '    left = mid + 1']),
        tile('bounds', 0, ['left, right = 0, len(nums) - 1']),
        tile('mid', 1, ['mid = (left + right) // 2']),
        tile('loop', 0, ['while left < right:']),
      ],
    },
    'search-rotated': {
      id: 'search-rotated', version: 1, mode: 'tiles', mission: true,
      signature: 'def search_rotated(nums, target):',
      think: 'Check the middle first. One half is sorted. If the target is inside that half’s range, keep it. Otherwise, search the other half.',
      hiddenCheck: 'With [6, 7, 0, 1, 2, 3, 4, 5], the right half is sorted. The target 7 is outside its range, so look left for index 1.',
      tiles: [
        tile('right-sorted', 1, ['else:', '    if nums[mid] < target <= nums[hi]:', '        lo = mid + 1', '    else:', '        hi = mid - 1']),
        tile('finish', 0, ['return -1']),
        tile('match', 1, ['if nums[mid] == target:', '    return mid']),
        tile('setup', 0, ['lo, hi = 0, len(nums) - 1']),
        tile('left-sorted', 1, ['if nums[lo] <= nums[mid]:', '    if nums[lo] <= target < nums[mid]:', '        hi = mid - 1', '    else:', '        lo = mid + 1']),
        tile('scan', 0, ['while lo <= hi:', '    mid = (lo + hi) // 2']),
      ],
    },
    'group-anagrams': {
      id: 'group-anagrams', version: 1, mode: 'tiles', mission: true,
      signature: 'def group_anagrams(strs):',
      think: 'Sort each word’s letters, then turn them into a tuple you can use as a dictionary key. Add the original word to that key’s group. Return the groups, not the sorted keys.',
      hiddenCheck: 'abb and bab belong together. aab uses the same set of letters but has two a’s instead of two b’s, so it needs a different group.',
      tiles: [
        tile('bucket', 1, ['groups.setdefault(key, []).append(word)']),
        tile('finish', 0, ['return list(groups.values())']),
        tile('key', 1, ['key = tuple(sorted(word))']),
        tile('setup', 0, ['groups = {}']),
        tile('scan', 0, ['for word in strs:']),
      ],
    },
    'jump-game': {
      id: 'jump-game', version: 1, mode: 'tiles', mission: true,
      signature: 'def can_jump(nums):',
      think: 'Keep the farthest index you can reach. If you are already past it, stop: you cannot use that jump. If a reachable index can take you farther, extend your reach.',
      hiddenCheck: 'A zero is not always a roadblock. In [2, 0, 0], jump from index 0 straight to the last index.',
      tiles: [
        tile('extend', 1, ['farthest = max(farthest, i + step)']),
        tile('finish', 0, ['return False']),
        tile('blocked', 1, ['if i > farthest:', '    return False']),
        tile('setup', 0, ['farthest = 0', 'last = len(nums) - 1']),
        tile('reached', 1, ['if farthest >= last:', '    return True']),
        tile('scan', 0, ['for i, step in enumerate(nums):']),
      ],
    },
    'partition-subset': {
      id: 'partition-subset', version: 1, mode: 'tiles', mission: true,
      signature: 'def can_partition(nums):',
      think: 'An odd total cannot split evenly. Start with the sum 0. For each number, build new sums from the old set before merging them back. That way you can only use the current item once.',
      hiddenCheck: 'There is no way to make 6 from [2, 2, 3, 5]. Using two 3s would reach 6, but there is only one 3.',
      tiles: [
        tile('merge', 1, ['reachable |= new_totals']),
        tile('finish', 0, ['return target in reachable']),
        tile('odd', 0, ['if total % 2:', '    return False']),
        tile('scan', 0, ['for value in nums:']),
        tile('snapshot', 1, ['new_totals = {', '    subtotal + value for subtotal in reachable', '    if subtotal + value <= target', '}']),
        tile('total', 0, ['total = sum(nums)']),
        tile('setup', 0, ['target = total // 2', 'reachable = {0}']),
      ],
    },
    'lis': {
      id: 'lis', version: 1, mode: 'tiles', mission: true,
      signature: 'def length_of_lis(nums):',
      think: 'Keep the smallest tail for each possible length. Use bisect_left to find the first tail at least as large as the new number. Append if no such tail exists; otherwise replace it to leave room for future numbers. The tails need not be one actual subsequence.',
      hiddenCheck: 'Equal values can replace a tail but cannot extend a strictly increasing subsequence. Four copies of 7 still give length 1.',
      tiles: [
        tile('replace', 1, ['else:', '    tails[i] = value']),
        tile('finish', 0, ['return len(tails)']),
        tile('scan', 0, ['for value in nums:']),
        tile('import', 0, ['from bisect import bisect_left']),
        tile('grow', 1, ['if i == len(tails):', '    tails.append(value)']),
        tile('setup', 0, ['tails = []']),
        tile('find', 1, ['i = bisect_left(tails, value)']),
      ],
    },
    'min-path-sum': {
      id: 'min-path-sum', version: 1, mode: 'tiles', mission: true,
      signature: 'def min_path_sum(grid):',
      think: 'Keep the cheapest total to each column in one list. Before updating a cell, costs[col] is the total from above and costs[col - 1] is the updated total from the left. An absent neighbor costs infinity. Seed the start with 0 before adding its weight.',
      hiddenCheck: 'A neighbor can have a small number but be expensive to reach. Compare the whole totals from above and left, then add the current cell.',
      tiles: [
        tile('cost', 2, ['costs[col] = weight + min(above, left)']),
        tile('finish', 0, ['return costs[-1]']),
        tile('left', 2, ['left = costs[col - 1] if col else float("inf")']),
        tile('rows', 0, ['for row in grid:']),
        tile('setup', 0, ['costs = [float("inf")] * len(grid[0])', 'costs[0] = 0']),
        tile('above', 2, ['above = costs[col]']),
        tile('cells', 1, ['for col, weight in enumerate(row):']),
      ],
    },
    'unique-paths': {
      id: 'unique-paths', version: 1, mode: 'tiles', mission: true,
      signature: 'def unique_paths(m, n):',
      think: 'The first row and column have one route per cell. Move left to right: the old value is the count from above, and the value you just updated is the count from the left.',
      hiddenCheck: 'A single column has only one route, no matter how tall it is. Five cells give one all-down route, not five different routes.',
      tiles: [
        tile('combine', 2, ['row[col] += row[col - 1]']),
        tile('finish', 0, ['return row[-1]']),
        tile('cols', 1, ['for col in range(1, n):']),
        tile('setup', 0, ['row = [1] * n']),
        tile('rows', 0, ['for _ in range(1, m):']),
      ],
    },
    'decode-ways': {
      id: 'decode-ways', version: 1, mode: 'tiles', mission: true,
      signature: 'def num_decodings(s):',
      think: 'Count both ways to end the current prefix: a nonzero digit extends the previous count, and a pair from 10 to 26 extends the count from two digits back.',
      hiddenCheck: 'Zero cannot decode on its own. In 230, neither 0 nor 30 is valid, so neither 23 + 0 nor 2 + 30 works.',
      tiles: [
        tile('double', 1, ['if 10 <= pair <= 26:', '    ways += two_back']),
        tile('finish', 0, ['return prev']),
        tile('scan', 0, ['for i in range(1, len(s)):']),
        tile('single', 1, ['if s[i] != "0":', '    ways += prev']),
        tile('pair', 1, ['pair = int(s[i - 1:i + 1])']),
        tile('setup', 0, ['two_back = prev = 1']),
        tile('guard', 0, ['if not s or s[0] == "0":', '    return 0']),
        tile('advance', 1, ['two_back, prev = prev, ways']),
        tile('reset', 1, ['ways = 0']),
      ],
    },
    'house-robber': {
      id: 'house-robber', version: 1, mode: 'tiles', mission: true,
      signature: 'def rob(nums):',
      think: 'Keep the best totals through the last house and through two houses back. Skip this house to keep the first total, or take it and add the second. Move both totals forward after choosing.',
      hiddenCheck: 'Do not commit to every other position. In [2, 1, 1, 2], take the two end houses for 4 even though their indices have different parity.',
      tiles: [
        tile('skip', 1, ['skip = prev']),
        tile('finish', 0, ['return prev']),
        tile('scan', 0, ['for amount in nums:']),
        tile('choose', 1, ['best_here = max(skip, take)']),
        tile('setup', 0, ['two_back = prev = 0']),
        tile('advance', 1, ['two_back, prev = prev, best_here']),
        tile('take', 1, ['take = two_back + amount']),
      ],
    },
    'word-search': {
      id: 'word-search', version: 1, mode: 'tiles', mission: true,
      signature: 'def exist(board, word):',
      think: 'Each call checks the next letter. Mark a cell while it is on this path, then remove the mark before returning so another path can use it.',
      hiddenCheck: 'The first path that matches the early letters can get stuck. A different path may need the same cell later; undo the mark when you backtrack.',
      tiles: [
        tile('match', 1, ['if (r, c) in path or board[r][c] != word[i]:', '    return False']),
        tile('setup', 0, ['path = set()', 'steps = ((1, 0), (-1, 0), (0, 1), (0, -1))']),
        tile('undo', 1, ['path.remove((r, c))', 'return found']),
        tile('done', 1, ['if i == len(word):', '    return True']),
        tile('start', 0, ['return not word or any(', '    dfs(r, c, 0) for r, row in enumerate(board)', '    for c in range(len(row))', ')']),
        tile('helper', 0, ['def dfs(r, c, i):']),
        tile('mark', 1, ['path.add((r, c))']),
        tile('bounds', 1, ['if not (0 <= r < len(board) and 0 <= c < len(board[r])):', '    return False']),
        tile('search', 1, ['found = any(dfs(r + dr, c + dc, i + 1)', '            for dr, dc in steps)']),
      ],
    },
    'rotting-oranges': {
      id: 'rotting-oranges', version: 1, mode: 'tiles', mission: true,
      signature: 'def oranges_rotting(grid):',
      think: 'Put every rotten orange into the queue before starting the clock. The cells already in the queue at the start of a minute spread first; new ones wait for the next minute.',
      hiddenCheck: 'Two rotten oranges at opposite ends of a row spread toward the middle at the same time. Start from both, and return -1 if any fresh oranges never get reached.',
      tiles: [
        tile('clock', 0, ['minutes = 0', 'while ready and fresh:', '    minutes += 1']),
        tile('spread', 3, ['if inside and grid[row][col] == 1:', '    grid[row][col] = 2', '    fresh -= 1', '    ready.append((row, col))']),
        tile('finish', 0, ['return minutes if fresh == 0 else -1']),
        tile('layer', 1, ['for _ in range(len(ready)):', '    y, x = ready.popleft()']),
        tile('setup', 0, ['from collections import deque', 'ready = deque()', 'fresh = 0']),
        tile('bounds', 3, ['inside = (0 <= row < len(grid)', '          and 0 <= col < len(grid[row]))']),
        tile('seed', 2, ['if cell == 2:', '    ready.append((y, x))', 'elif cell == 1:', '    fresh += 1']),
        tile('neighbors', 2, ['for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):', '    row, col = y + dy, x + dx']),
        tile('scan', 0, ['for y, line in enumerate(grid):', '    for x, cell in enumerate(line):']),
      ],
    },
    'combination-sum': {
      id: 'combination-sum', version: 1, mode: 'tiles', mission: true,
      signature: 'def combination_sum(candidates, target):',
      think: 'Taking a candidate keeps the same index so you can reuse it. Undo that choice with pop() before skipping to the next index. When the remaining target is zero, save a copy of the path before it changes.',
      hiddenCheck: 'The candidates are not necessarily sorted. A value that is too large does not mean the next one is too large too.',
      tiles: [
        tile('skip', 1, ["dfs(i + 1, remaining)"]),
        tile('stop', 1, ["if i == len(candidates) or remaining < 0:","    return"]),
        tile('done', 0, ["return out"]),
        tile('setup', 0, ["out, path = [], []"]),
        tile('take', 1, ["value = candidates[i]","path.append(value)","dfs(i, remaining - value)","path.pop()"]),
        tile('helper', 0, ["def dfs(i, remaining):"]),
        tile('start', 0, ["dfs(0, target)"]),
        tile('target', 1, ["if remaining == 0:","    out.append(path[:])","    return"]),
      ],
    },
    'subsets': {
      id: 'subsets', version: 1, mode: 'tiles', mission: true,
      signature: 'def subsets(nums):',
      think: 'Start with one subset: the empty list. For each input value, keep every old subset as-is and make a new copy with that value included. Build the new copies before extending the result.',
      hiddenCheck: 'Use each number from nums, not its position. Zero and negative numbers belong in subsets too.',
      tiles: [
        tile('copies', 1, ["with_value = [part + [value] for part in out]"]),
        tile('done', 0, ["return out"]),
        tile('seed', 0, ["out = [[]]"]),
        tile('extend', 1, ["out.extend(with_value)"]),
        tile('loop', 0, ["for value in nums:"]),
      ],
    },
    'lca-bst': {
      id: 'lca-bst', version: 1, mode: 'tiles', mission: true,
      signature: 'def lowest_common_ancestor(root, p, q):',
      think: 'Compare p.val and q.val with the current node. If both are strictly smaller, go left; if both are strictly larger, go right. Otherwise, the current node is their lowest common ancestor, even if it is one of the targets.',
      hiddenCheck: 'When both targets are larger, keep going right. If you then reach either target, stop there and return that node, not its value.',
      tiles: [
        tile('right', 1, ["elif p.val > root.val and q.val > root.val:","    root = root.right"]),
        tile('found', 1, ["else:","    return root"]),
        tile('walk', 0, ["while root is not None:"]),
        tile('left', 1, ["if p.val < root.val and q.val < root.val:","    root = root.left"]),
      ],
    },
    'kth-smallest-bst': {
      id: 'kth-smallest-bst', version: 1, mode: 'tiles', mission: true,
      signature: 'def kth_smallest(root, k):',
      think: 'Left, node, right visits a BST in sorted order. Use a Python list as a stack: append() saves a node for later, and pop() retrieves the last one saved. Count only when you pop, and return as soon as the remaining rank reaches zero.',
      hiddenCheck: 'After turning right, go as far left as you can again before counting another node. The right child itself might not be the next smallest.',
      tiles: [
        tile('visit', 1, ['root = stack.pop()']),
        tile('right', 1, ['root = root.right']),
        tile('walk', 0, ['while True:']),
        tile('found', 1, ['if k == 0:', '    return root.val']),
        tile('stack', 0, ['stack = []']),
        tile('rank', 1, ['k -= 1']),
        tile('left', 1, ['while root is not None:', '    stack.append(root)', '    root = root.left']),
      ],
    },
    'validate-bst': {
      id: 'validate-bst', version: 1, mode: 'tiles', mission: true,
      signature: 'def is_valid_bst(root):',
      think: 'Checking a node against just its parent is not enough. Carry a lower and upper limit from earlier ancestors. Values must be strictly between those limits, so duplicates are not valid.',
      hiddenCheck: 'A value below the root still breaks the rules if it appears anywhere in the root’s right subtree. Keep the inherited lower limit when going left, and the inherited upper limit when going right.',
      tiles: [
        tile('right', 1, ['return valid(node.right, node.val, hi)']),
        tile('upper', 1, ['if hi is not None and node.val >= hi:', '    return False']),
        tile('start', 0, ['return valid(root, None, None)']),
        tile('missing', 1, ['if node is None:', '    return True']),
        tile('left', 1, ['if not valid(node.left, lo, node.val):', '    return False']),
        tile('helper', 0, ['def valid(node, lo, hi):']),
        tile('lower', 1, ['if lo is not None and node.val <= lo:', '    return False']),
      ],
    },
    'level-order': {
      id: 'level-order', version: 1, mode: 'tiles', mission: true,
      signature: 'def level_order(root):',
      think: 'Use a Python deque as a first-in, first-out queue. Before each level, use the current queue length to decide how many nodes to take. popleft() takes the oldest node; append() puts children at the back for the next level.',
      hiddenCheck: 'Two nodes can have the same value. Keep both and preserve left-to-right order within each level.',
      tiles: [
        tile('left', 2, ['if node.left is not None:', '    queue.append(node.left)']),
        tile('done', 0, ['return levels']),
        tile('level', 0, ['while queue:', '    level = []', '    for _ in range(len(queue)):']),
        tile('prepare', 0, ['from collections import deque', 'if root is None:', '    return []']),
        tile('visit', 2, ['node = queue.popleft()', 'level.append(node.val)']),
        tile('record', 1, ['levels.append(level)']),
        tile('queue', 0, ['queue = deque([root])', 'levels = []']),
        tile('right', 2, ['if node.right is not None:', '    queue.append(node.right)']),
      ],
    },
    'same-tree': {
      id: 'same-tree', version: 1, mode: 'tiles', mission: true,
      signature: 'def is_same_tree(p, q):',
      think: 'Compare matching positions in the two trees. Two missing nodes match; just one missing node does not. If both nodes are present, compare their values, then compare left with left and right with right.',
      hiddenCheck: 'Two trees can have the same shape but different values far below the root. Compare values on every recursive call, not just the first.',
      tiles: [
        tile('right', 0, ['right_matches = is_same_tree(p.right, q.right)']),
        tile('combine', 0, ['return left_matches and right_matches']),
        tile('missing', 0, ['if p is None or q is None:', '    return p is q']),
        tile('left', 0, ['left_matches = is_same_tree(p.left, q.left)']),
        tile('value', 0, ['if p.val != q.val:', '    return False']),
      ],
    },
    'max-depth-tree': {
      id: 'max-depth-tree', version: 1, mode: 'tiles', mission: true,
      signature: 'def max_depth(root):',
      think: 'Each recursive call returns a number: how many nodes are on its deepest path. A missing child has depth 0. Measure both children, take the larger depth, and add 1 for the current node. Unlike in Invert Binary Tree, no child links change.',
      hiddenCheck: 'Having a right child does not make that side deeper. A short right branch can sit beside a much longer left branch, so measure both.',
      tiles: [
        tile('combine', 0, ['return 1 + max(left_depth, right_depth)']),
        tile('right', 0, ['right_depth = max_depth(root.right)']),
        tile('base', 0, ['if root is None:', '    return 0']),
        tile('left', 0, ['left_depth = max_depth(root.left)']),
      ],
    },
    'invert-tree': {
      id: 'invert-tree', version: 1, mode: 'tiles', mission: true,
      signature: 'def invert_tree(root):',
      think: 'Each call receives a TreeNode or None. Return None to stop at a missing node. Recursively invert each child, then put the old right subtree on the left and the old left subtree on the right.',
      hiddenCheck: 'A node with one child still needs to swap. The existing child moves to the empty side, and its own descendants must be mirrored too.',
      tiles: [
        tile('swap', 0, ['root.left, root.right = new_left, new_right']),
        tile('finish', 0, ['return root']),
        tile('left-to-right', 0, ['new_right = invert_tree(root.left)']),
        tile('base', 0, ['if root is None:', '    return None']),
        tile('right-to-left', 0, ['new_left = invert_tree(root.right)']),
      ],
    },
    'redundant-connection': {
      id: 'redundant-connection', version: 1, mode: 'tiles', mission: true,
      signature: 'def find_redundant_connection(edges):',
      think: 'At first, every node is its own parent. Follow parent links to find each group’s root. Matching roots mean an edge closes a cycle. Different roots mean you can join the smaller group to the larger one.',
      hiddenCheck: 'After 1–2 and 3–4, both 2 and 3 have been seen, but they are still in different groups. The edge 2–3 joins the groups; 1–4 creates the cycle.',
      tiles: [
        tile('cycle', 1, ['if ra == rb:', '    return [a, b]']),
        tile('climb', 1, ['while node != parent[node]:', '    parent[node] = parent[parent[node]]', '    node = parent[node]']),
        tile('edges', 0, ['for a, b in edges:']),
        tile('join', 1, ['parent[rb] = ra', 'sizes[ra] += sizes[rb]']),
        tile('setup', 0, ['parent = list(range(len(edges) + 1))', 'sizes = [1] * len(parent)']),
        tile('by-size', 1, ['if sizes[ra] < sizes[rb]:', '    ra, rb = rb, ra']),
        tile('find', 0, ['def find(node):']),
        tile('roots', 1, ['ra, rb = find(a), find(b)']),
        tile('representative', 1, ['return node']),
      ],
    },
    'connected-components': {
      id: 'connected-components', version: 1, mode: 'tiles', mission: true,
      signature: 'def count_components(n, edges):',
      think: 'Store each edge both ways. Scan all n nodes. For each unseen start, count one component and explore with a list stack: append() adds a node, pop() takes the most recent one. Use a set to mark nodes before pushing them.',
      hiddenCheck: 'If 0 connects to 1 and 2 connects to 3, node 4 is still a component on its own. Looking only at edge endpoints would count two instead of three.',
      tiles: [
        tile('visit', 1, ['while stack:', '    node = stack.pop()']),
        tile('starts', 0, ['for start in range(n):', '    if start in seen:', '        continue']),
        tile('edges', 0, ['for a, b in edges:', '    graph[a].append(b)', '    graph[b].append(a)']),
        tile('finish', 0, ['return count']),
        tile('enqueue', 2, ['for neighbor in graph[node]:', '    if neighbor not in seen:', '        seen.add(neighbor)', '        stack.append(neighbor)']),
        tile('adjacency', 0, ['graph = [[] for _ in range(n)]']),
        tile('seed', 1, ['count += 1', 'seen.add(start)', 'stack = [start]']),
        tile('setup', 0, ['seen = set()', 'count = 0']),
      ],
    },
    'course-schedule': {
      id: 'course-schedule', version: 1, mode: 'tiles', mission: true,
      signature: 'def can_finish(num_courses, prerequisites):',
      think: 'Use a deque for the courses you can take now. If course 2 needs both 0 and 1, wait for both before adding 2 to the back of the queue.',
      hiddenCheck: 'A cycle can hide in another part of the graph. A queue that starts moving is not enough; every course must come out.',
      tiles: [
        tile('complete', 2, ['indegree[dependent] -= 1']),
        tile('ready', 0, ['ready = deque(i for i, count in enumerate(indegree) if count == 0)', 'finished = 0']),
        tile('deque', 0, ['from collections import deque']),
        tile('take', 0, ['while ready:', '    course = ready.popleft()', '    finished += 1']),
        tile('finish', 0, ['return finished == num_courses']),
        tile('edges', 0, ['for course, prereq in prerequisites:', '    dependents[prereq].append(course)', '    indegree[course] += 1']),
        tile('unblock', 2, ['if indegree[dependent] == 0:', '    ready.append(dependent)']),
        tile('setup', 0, ['dependents = [[] for _ in range(num_courses)]', 'indegree = [0] * num_courses']),
        tile('dependents', 1, ['for dependent in dependents[course]:']),
      ],
    },
    'top-k-frequent': {
      id: 'top-k-frequent', version: 1, mode: 'tiles', mission: true,
      signature: 'def top_k_frequent(nums, k):',
      think: 'Count the whole list first. Push (count, value) pairs, so the heap keeps the most common values, not the biggest numbers.',
      hiddenCheck: 'A rare 9 can lose to a common 1. Do not stop counting after the first few numbers; the most common values can appear late.',
      tiles: [
        tile('push', 1, ['heapq.heappush(heap, (n, v))']),
        tile('counts', 0, ['counts = Counter(nums)']),
        tile('values', 0, ['return [v for _, v in heap]']),
        tile('counter', 0, ['from collections import Counter']),
        tile('scan', 0, ['for v, n in counts.items():']),
        tile('pop', 2, ['heapq.heappop(heap)']),
        tile('empty', 0, ['heap = []']),
        tile('heapq', 0, ['import heapq']),
        tile('over-limit', 1, ['if len(heap) > k:']),
      ],
    },
    'median-stream': {
      id: 'median-stream', version: 1, mode: 'tiles', mission: true,
      signature: 'def median_stream(nums):',
      think: 'Store the lower half in a max-heap (negated values) and upper half in a min-heap. Move the largest lower value to upper, then move back if upper grows larger. Lower has the same size or one extra.',
      hiddenCheck: 'Undo the sign by negating, not abs(): a negative original may be the median. Odd count reads the lower top; even averages both tops. Emit one median per input without changing the stream.',
      tiles: [
        tile('odd', 1, ['if len(lo) > len(hi):', '    out.append(float(-lo[0]))']),
        tile('partition', 1, ['heapq.heappush(hi, -heapq.heappop(lo))']),
        tile('finish', 0, ['return out']),
        tile('seed', 0, ['lo = []', 'hi = []', 'out = []']),
        tile('balance', 1, ['if len(hi) > len(lo):', '    heapq.heappush(lo, -heapq.heappop(hi))']),
        tile('import', 0, ['import heapq']),
        tile('even', 1, ['else:', '    out.append((-lo[0] + hi[0]) / 2)']),
        tile('lower', 1, ['heapq.heappush(lo, -x)']),
        tile('loop', 0, ['for x in nums:']),
      ],
    },
    'word-dictionary': {
      id: 'word-dictionary', version: 1, mode: 'tiles', mission: true,
      signature: 'def word_dictionary(operations, values):',
      think: 'Use the same trie as Insert/Search. DFS tracks the character index and current node. A dot must consume exactly one real child; any successful child is enough. At the end, require an end-of-word marker.',
      hiddenCheck: 'Do not stop after one failed wildcard branch: a later sibling can match. The "#" marker is not a letter or child. Exact length matters, even when every query character is a dot.',
      tiles: [
        tile('wildcard', 2, ['if ch == ".":', '    return any(dfs(i+1, child) for key, child in node.items() if key != "#")']),
        tile('finish', 0, ['return out']),
        tile('seed', 0, ['root = {}', 'out = []']),
        tile('base', 2, ['if i == len(word):', '    return "#" in node']),
        tile('query', 1, ['else:', '    out.append(search(word))']),
        tile('literal', 2, ['return ch in node and dfs(i+1, node[ch])']),
        tile('search', 0, ['def search(word):', '    def dfs(i, node):']),
        tile('add', 1, ['if op == "add":', '    node = root', '    for ch in word:', '        node = node.setdefault(ch, {})', '    node["#"] = True']),
        tile('character', 2, ['ch = word[i]']),
        tile('start', 1, ['return dfs(0, root)']),
        tile('loop', 0, ['for op, word in zip(operations, values):']),
      ],
    },
    'trie-operations': {
      id: 'trie-operations', version: 1, mode: 'tiles', mission: true,
      signature: 'def trie_operations(operations, values):',
      think: 'A trie stores one dictionary per prefix. Insert creates missing child dictionaries and marks the final one with "#" (end of word). A prefix needs only an existing path; exact search also needs that marker.',
      hiddenCheck: 'Follow every character, not just the first. A path may exist without an inserted complete word. Reset to root for each operation, and do not create missing paths during lookup.',
      tiles: [
        tile('result', 2, ['out.append(node is not None and (op == "startsWith" or "#" in node))']),
        tile('mark', 2, ['node["#"] = True']),
        tile('seed', 0, ['root = {}', 'out = []']),
        tile('walk', 2, ['for ch in word:', '    node = node.get(ch)', '    if node is None:', '        break']),
        tile('finish', 0, ['return out']),
        tile('build', 2, ['for ch in word:', '    node = node.setdefault(ch, {})']),
        tile('insert', 1, ['if op == "insert":']),
        tile('else', 1, ['else:']),
        tile('loop', 0, ['for op, word in zip(operations, values):', '    node = root']),
      ],
    },
    'task-scheduler': {
      id: 'task-scheduler', version: 1, mode: 'tiles', mission: true,
      signature: 'def least_interval(tasks, n):',
      think: 'Count tasks by label. The most frequent labels force (most - 1) blocks of n + 1 intervals, then one last slot for every label tied at most. Other tasks can fill those gaps.',
      hiddenCheck: 'Count every tied maximum, not just one or two. If there are enough other tasks to eliminate idle time, total task count is the lower bound; an empty queue takes zero intervals.',
      tiles: [
        tile('span', 0, ['span = (most - 1) * (n + 1) + ties']),
        tile('finish', 0, ['return max(len(tasks), span)']),
        tile('counts', 0, ['counts = Counter(tasks)']),
        tile('ties', 0, ['ties = sum(count == most for count in counts.values())']),
        tile('import', 0, ['from collections import Counter']),
        tile('maximum', 0, ['most = max(counts.values(), default=0)']),
      ],
    },
    'k-closest': {
      id: 'k-closest', version: 1, mode: 'tiles', mission: true,
      signature: 'def k_closest(points, k):',
      think: 'Squared distance x*x + y*y avoids square roots. Negate distance in Python’s min-heap so the farthest retained point is popped when the heap grows past k.',
      hiddenCheck: 'A small x-coordinate need not be close to the origin. Preserve duplicate points if they are among the k closest, and return coordinates rather than their distances.',
      tiles: [
        tile('pop', 2, ['heapq.heappop(heap)']),
        tile('finish', 0, ['return [[x, y] for _, x, y in heap]']),
        tile('seed', 0, ['heap = []']),
        tile('distance', 1, ['distance = x*x + y*y']),
        tile('import', 0, ['import heapq']),
        tile('limit', 1, ['if len(heap) > k:']),
        tile('push', 1, ['heapq.heappush(heap, (-distance, x, y))']),
        tile('loop', 0, ['for x, y in points:']),
      ],
    },
    'remove-nth': {
      id: 'remove-nth', version: 1, mode: 'tiles', mission: true,
      signature: 'def remove_nth_from_end(head, n):',
      think: 'Use a dummy before the head. Give fast an n-node lead, then move both pointers until fast is at the tail. Slow is immediately before the node to remove.',
      hiddenCheck: 'When n equals the list length, the removed node is the original head. Return dummy.next, not the old head; n is valid (1 through the list length).',
      tiles: [
        tile('skip', 0, ['slow.next = slow.next.next']),
        tile('seed', 0, ['fast = slow = dummy']),
        tile('together', 1, ['fast = fast.next', 'slow = slow.next']),
        tile('finish', 0, ['return dummy.next']),
        tile('dummy', 0, ['dummy = ListNode(0, head)']),
        tile('gap', 0, ['for _ in range(n):', '    fast = fast.next']),
        tile('advance', 0, ['while fast.next is not None:']),
      ],
    },
    'middle-list': {
      id: 'middle-list', version: 1, mode: 'tiles', mission: true,
      signature: 'def middle_node(head):',
      think: 'Slow moves one node while fast moves two. When fast cannot take two more steps, slow is at the middle. For even length, it reaches the second middle.',
      hiddenCheck: 'Check fast is not None before reading fast.next. An empty list returns None; return the actual slow node and its remaining chain, not just its value.',
      tiles: [
        tile('fast', 1, ['fast = fast.next.next']),
        tile('finish', 0, ['return slow']),
        tile('seed', 0, ['slow = fast = head']),
        tile('slow', 1, ['slow = slow.next']),
        tile('loop', 0, ['while fast is not None and fast.next is not None:']),
      ],
    },
    'merge-two-lists': {
      id: 'merge-two-lists', version: 1, mode: 'tiles', mission: true,
      signature: 'def merge_two_lists(list1, list2):',
      think: 'A dummy node lets you attach the smaller current head without a special first-node case. Advance only the list you took from, then move tail.',
      hiddenCheck: 'Alternating nodes works for some examples, but not uneven or overlapping lists. Keep duplicates and attach the entire leftover chain when either list ends.',
      tiles: [
        tile('remaining', 0, ['tail.next = list1 or list2']),
        tile('left', 1, ['if list1.val <= list2.val:', '    tail.next = list1', '    list1 = list1.next']),
        tile('finish', 0, ['return dummy.next']),
        tile('advance', 1, ['tail = tail.next']),
        tile('dummy', 0, ['dummy = tail = ListNode()']),
        tile('right', 1, ['else:', '    tail.next = list2', '    list2 = list2.next']),
        tile('loop', 0, ['while list1 and list2:']),
      ],
    },
    'reverse-list': {
      id: 'reverse-list', version: 1, mode: 'tiles', mission: true,
      signature: 'def reverse_list(head):',
      think: 'Keep the reversed part in previous. Save head.next before changing the link; otherwise you lose the rest of the original list.',
      hiddenCheck: 'Reversing is about node order, not sorting values. The original first node becomes the tail with next = None; an empty list returns None.',
      tiles: [
        tile('reverse', 1, ['head.next = previous']),
        tile('finish', 0, ['return previous']),
        tile('save', 1, ['next_node = head.next']),
        tile('seed', 0, ['previous = None']),
        tile('advance', 1, ['head = next_node']),
        tile('loop', 0, ['while head is not None:']),
        tile('previous', 1, ['previous = head']),
      ],
    },
    'last-stone': {
      id: 'last-stone', version: 1, mode: 'tiles', mission: true,
      signature: 'def last_stone_weight(stones):',
      think: 'Python heapq is a min-heap. Negate weights to take the two heaviest first; equal stones cancel, otherwise the difference joins the heap.',
      hiddenCheck: 'If all stones cancel, return 0, not an original weight. After each smash, put the leftover difference back before choosing the next pair.',
      tiles: [
        tile('repeat', 1, ['if heavier != lighter:', '    heapq.heappush(heap, -(heavier - lighter))']),
        tile('finish', 0, ['return -heap[0] if heap else 0']),
        tile('negate', 0, ['heap = [-weight for weight in stones]']),
        tile('take', 1, ['heavier = -heapq.heappop(heap)', 'lighter = -heapq.heappop(heap)']),
        tile('import', 0, ['import heapq']),
        tile('loop', 0, ['while len(heap) > 1:']),
        tile('heapify', 0, ['heapq.heapify(heap)']),
      ],
    },
    'kth-largest': {
      id: 'kth-largest', version: 1, mode: 'tiles', mission: true,
      signature: 'def find_kth_largest(nums, k):',
      think: 'Start with an empty min-heap. Push each number and pop the smallest when you have more than k. The smallest one left is the kth largest.',
      hiddenCheck: 'Count repeated values separately. In [-2, -2, -5], the second largest is -2. Start empty so made-up zeros cannot outrank real negative numbers.',
      tiles: [
        tile('push', 1, ['heapq.heappush(heap, value)']),
        tile('finish', 0, ['return heap[0]']),
        tile('heapq', 0, ['import heapq']),
        tile('pop', 2, ['heapq.heappop(heap)']),
        tile('empty', 0, ['heap = []']),
        tile('over-limit', 1, ['if len(heap) > k:']),
        tile('scan', 0, ['for value in nums:']),
      ],
    },
    'merge-intervals': {
      id: 'merge-intervals', version: 1, mode: 'tiles', mission: true,
      signature: 'def merge_intervals(intervals):',
      think: 'After sorting by start, compare each pair with the last interval you kept. What should change when one interval sits inside another?',
      hiddenCheck: 'Try a short interval nested inside a longer one. Should the merged right edge move backward?',
      tiles: [
        tile('commit', 1, ['merged[-1][1] = end']),
        tile('finish', 0, ['return merged']),
        tile('start', 1, ['if not merged or start > merged[-1][1]:', '    merged.append([start, end])', '    continue']),
        tile('setup', 0, ['merged = []']),
        tile('extend', 1, ['end = max(merged[-1][1], end)']),
        tile('scan', 0, ['for start, end in sorted(intervals):']),
      ],
    },
    'num-islands': {
      id: 'num-islands', version: 1, mode: 'tiles', mission: true,
      signature: 'def num_islands(grid):',
      think: 'Scan for unseen land. Count it once, then use a stack to explore the whole island. Mark each cell before adding it to the stack.',
      hiddenCheck: 'An island can bend back up or left. Walk all four edge directions, but never diagonally.',
      tiles: [
        tile('neighbors', 3, ['add_land(y - 1, x)', 'add_land(y + 1, x)', 'add_land(y, x - 1)', 'add_land(y, x + 1)']),
        tile('mark', 1, ['cell = (r, c)', 'if grid[r][c] == "1" and cell not in seen:', '    seen.add(cell)', '    stack.append(cell)']),
        tile('finish', 0, ['return islands']),
        tile('start', 2, ['add_land(r, c)', 'if not stack:', '    continue', 'islands += 1']),
        tile('helper', 0, ['def add_land(r, c):']),
        tile('scan', 0, ['for r, row in enumerate(grid):', '    for c in range(len(row)):']),
        tile('bounds', 1, ['if not 0 <= r < len(grid):', '    return', 'if not 0 <= c < len(grid[r]):', '    return']),
        tile('pop', 2, ['while stack:', '    y, x = stack.pop()']),
        tile('setup', 0, ['seen = set()', 'stack = []', 'islands = 0']),
      ],
    },
    'two-sum-lookup-order': {
      id: 'two-sum-lookup-order', title: 'Can a crate match itself?', version: 1, mode: 'choice', tiles: [],
      signature: 'def supply_pair(weights, total):',
      prompt: 'Return two different crate positions that fill the order, or an empty list. Where does the line that remembers this crate belong?',
      choices: [
        { id: 'before', label: 'Before checking' },
        { id: 'after', label: 'After checking' },
      ],
      challenge: {
        fn: 'supply_pair',
        public: [['([2,7,11], 9)', '[0,1]'], ['([3], 6)', '[]']],
        hidden: [['([3,3], 6)', '[0,1]'], ['([1,2,5], 8)', '[]'], ['([-4,0,2], -4)', '[0,1]']],
      },
    },
    'contains-duplicate': {
      id: 'contains-duplicate', version: 1, mode: 'tiles', mission: true, library: true,
      signature: 'def contains_duplicate(nums):',
      think: 'Before moving a piece, think about what you need to remember from the numbers you have already seen.',
      followUp: 'repeated-positive',
      tiles: [
        tile('no', 0, ['return False']),
        tile('repeat', 1, ['if n in seen:']),
        tile('seen', 0, ['seen = set()']),
        tile('yes', 2, ['return True']),
        tile('loop', 0, ['for n in nums:']),
        tile('remember', 1, ['seen.add(n)']),
      ],
    },
    'search-insert': {
      id: 'search-insert', version: 1, mode: 'tiles', mission: true, library: true,
      signature: 'def search_insert(nums, target):',
      think: 'What should your bounds mean if the target belongs at the very end?',
      tiles: [
        tile('mid', 1, ['mid = (lo + hi) // 2']),
        tile('answer', 0, ['return lo']),
        tile('bounds', 0, ['lo, hi = 0, len(nums)']),
        tile('step', 1, ['if nums[mid] < target:', '    lo = mid + 1', 'else:', '    hi = mid']),
        // Bound even an incorrectly arranged loop for Scriptable's main-thread fallback.
        tile('loop', 0, ['for _ in range(len(nums).bit_length()):', '    if lo >= hi:', '        break']),
      ],
    },
    'valid-anagram': {
      id: 'valid-anagram', version: 1, mode: 'tiles', mission: true, library: true,
      signature: 'def is_anagram(s, t):',
      think: 'Think about the difference between seeing the same letters and seeing the same number of each letter.',
      tiles: [
        tile('count-t', 0, ['for ch in t:', '    counts[ch] = counts.get(ch, 0) - 1']),
        tile('answer', 0, ['return not any(counts.values())']),
        tile('counts', 0, ['counts = {}']),
        tile('count-s', 0, ['for ch in s:', '    counts[ch] = counts.get(ch, 0) + 1']),
        tile('length', 0, ['if len(s) != len(t):', '    return False']),
      ],
    },
    'repeated-positive': {
      id: 'repeated-positive', version: 1, mode: 'gap', library: true, tiles: [],
      signature: 'def repeated_positive(nums):',
      prompt: 'Return True if a strictly positive number appears more than once. Zero and negative numbers never count.',
      beforeGap: 'def repeated_positive(nums):\n    seen = set()\n    for n in nums:\n        if (',
      afterGap: '):\n            continue\n        if n in seen:\n            return True\n        seen.add(n)\n    return False\n',
      challenge: {
        fn: 'repeated_positive',
        public: [["([0, 0, -2, -2, 1],)", 'False'], ["([4, -2, 4],)", 'True']],
        hidden: [['([],)', 'False'], ['([0, 0, 1, 1],)', 'True'], ['([-1, -1],)', 'False']],
      },
    },
  });

  const challengeIds = Object.freeze(Object.keys(exercises).filter(id => exercises[id].mode === 'tiles' && exercises[id].library));
  const get = id => Object.hasOwn(exercises, id) ? exercises[id] : null;
  // Old sessions did not distinguish library and Code. A library board
  // restored from one of those sessions must remain non-scoring.
  function resolveRoute(exercise, parentId, library = exercise?.library === true) {
    if (!exercise || (library !== true && library !== false)) return null;
    if (library) return exercise.library === true ? 'library' : null;
    if (exercise.mission === true && exercise.id === parentId) return 'mission';
    if (parentId === 'two-sum' && exercise.id === parentId) return 'starter';
    if (parentId === 'two-sum' && exercise.id === 'two-sum-lookup-order') return 'starter-drill';
    return null;
  }
  function coverage(challenges) {
    const result = { canonical: [], starter: [], practiceOnly: [], missing: [] };
    for (const id of new Set(challenges.map(c => c.id))) {
      const exercise = get(id);
      const bucket = exercise?.mode !== 'tiles' ? 'missing' : exercise.mission ? 'canonical'
        : id === 'two-sum' ? 'starter' : 'practiceOnly';
      result[bucket].push(id);
    }
    return result;
  }
  const tileFor = (exercise, id) => exercise.tiles.find(candidate => candidate.id === id);
  const choiceFor = (exercise, id) => exercise.choices?.find(candidate => candidate.id === id);
  const gapLimit = 120;
  const gapKeys = Object.freeze(['<','<=','>','>=','==','!=','(',')']);
  const cleanGap = value => typeof value === 'string' ? value.replace(/[\x00-\x1f\x7f]/g, ' ').trim().slice(0, gapLimit) : '';
  function canInsertGapKey(value,start,end,key) {
    return typeof value === 'string' && gapKeys.includes(key)
      && Number.isInteger(start) && Number.isInteger(end) && start>=0 && end>=start && end<=value.length
      && value.length-(end-start)+key.length<=gapLimit;
  }
  // The gap is a comparison exercise, not another unrestricted Python entry point.
  // Block calls, comprehensions and unbounded expressions before using the iOS fallback.
  const validGap = value => Boolean(value) && !value.replace(/\bn\b|\b(?:not|and|or|True|False)\b|\d{1,9}|[<>=!()+\- ]/g, '');
  const validIndent = (value, fallback) => Number.isInteger(value) && value >= 0 && value <= 4 ? value : fallback;

  function fresh(exercise) {
    return {
      version: exercise.version,
      order: [],
      indents: Object.fromEntries(exercise.tiles.map(({ id, indent }) => [id, indent])),
      gap: '',
      ...(exercise.mode === 'choice' ? { choice: '' } : {}),
    };
  }

  function restore(exercise, value) {
    const draft = fresh(exercise);
    if (!value || value.version !== exercise.version) return draft;
    if (Array.isArray(value.order)) {
      draft.order = [...new Set(value.order.slice(0, 32).filter(id => tileFor(exercise, id)))];
    }
    for (const { id, indent } of exercise.tiles) {
      draft.indents[id] = validIndent(value.indents?.[id], indent);
    }
    if (exercise.mode === 'gap') draft.gap = cleanGap(value.gap);
    if (exercise.mode === 'choice' && choiceFor(exercise, value.choice)) draft.choice = value.choice;
    return draft;
  }

  function change(exercise, value, action) {
    const draft = restore(exercise, value);
    if (exercise.mode === 'gap') {
      if (action.type === 'gap') draft.gap = cleanGap(action.value);
      return draft;
    }
    if (exercise.mode === 'choice') {
      if (action.type === 'choice' && choiceFor(exercise, action.id)) draft.choice = action.id;
      return draft;
    }
    if (!tileFor(exercise, action.id)) return draft;
    const index = draft.order.indexOf(action.id);
    switch (action.type) {
      case 'put': {
        if (!Number.isInteger(action.index)) break;
        if (index !== -1) draft.order.splice(index, 1);
        // Slots are measured against the list before moving the selection.
        const position = action.index - (index !== -1 && index < action.index ? 1 : 0);
        draft.order.splice(Math.min(draft.order.length, Math.max(0, position)), 0, action.id);
        break;
      }
      case 'move': {
        const to = index + action.delta;
        if (index !== -1 && Number.isInteger(to) && to >= 0 && to < draft.order.length) {
          draft.order.splice(index, 1);
          draft.order.splice(to, 0, action.id);
        }
        break;
      }
      case 'remove':
        if (index !== -1) draft.order.splice(index, 1);
        break;
      case 'indent':
        if (index !== -1) draft.indents[action.id] = validIndent(draft.indents[action.id] + action.delta, draft.indents[action.id]);
        break;
    }
    return draft;
  }

  function code(exercise, value) {
    const draft = restore(exercise, value);
    if (exercise.mode === 'gap') return exercise.beforeGap + (draft.gap || '...') + exercise.afterGap;
    if (exercise.mode === 'choice') {
      // This drill inserts one fixed line at one of two vetted places. No
      // player-supplied Python is executable through its choice field.
      const line = '        seen[weight] = i';
      return [
        exercise.signature, '    seen = {}', '    for i, weight in enumerate(weights):',
        draft.choice === 'before' ? line : '',
        '        need = total - weight', '        if need in seen:', '            return [seen[need], i]',
        draft.choice === 'after' ? line : (draft.choice ? '' : '        # Place the missing line'),
        '    return []', '',
      ].filter((text, index, lines) => text || index === lines.length - 1).join('\n');
    }
    const lines = draft.order.flatMap(id => {
      const prefix = '    '.repeat(1 + draft.indents[id]);
      return tileFor(exercise, id).lines.map(line => prefix + line);
    });
    return [exercise.signature, ...(lines.length ? lines : ['    pass']), ''].join('\n');
  }

  function ready(exercise, value) {
    const draft = restore(exercise, value);
    if (exercise.mode === 'choice') return !!choiceFor(exercise, draft.choice);
    return exercise.mode === 'gap' ? validGap(draft.gap) : draft.order.length === exercise.tiles.length;
  }

  // The exact executable source (including indentation) and exercise version
  // are the verdict identity. A City receipt alone is never an acceptance.
  function acceptedFingerprint(exercise, value, scope) {
    return ready(exercise, value) ? JSON.stringify([scope, exercise.id, exercise.version, code(exercise, value)]) : null;
  }
  function canCelebrateAcceptance({newAcceptance, first, reducedMotion = false, celebrations = true}) {
    return newAcceptance === true && first === true && !reducedMotion && celebrations !== false;
  }

  const key = (exercise, scope) => exercise.library && scope === 'mission'
    ? 'codeopolis.phonePractice.missionDraft.' + exercise.id
    : 'codeopolis.phonePractice.draft.' + exercise.id;
  function load(storage, exercise, scope) {
    try { return restore(exercise, JSON.parse(storage.getItem(key(exercise, scope)))); }
    catch { return fresh(exercise); }
  }
  function save(storage, exercise, value, scope) {
    try { storage.setItem(key(exercise, scope), JSON.stringify(restore(exercise, value))); return true; }
    catch { return false; }
  }
  function clear(storage, exercise, scope) {
    try { storage.removeItem(key(exercise, scope)); return true; }
    catch { return false; }
  }

  // Handoff is a pure plan. Only the existing Code editor's same-job UI
  // may persist it. Keep the six most recent unique typed drafts verbatim.
  const editorBackupLimit = 6;
  function editorBackups(state,id) {
    const list=state?.assemblyTypedBackups?.[id];
    return Array.isArray(list)?[...new Set(list.filter(value=>typeof value==='string'))].slice(0,editorBackupLimit):[];
  }
  function editorPlan(state,id,starter,current,request) {
    const exercise=get(id);
    if(!exercise||exercise.mode!=='tiles'||(!exercise.mission&&id!=='two-sum')||typeof current!=='string'||!request)return null;
    const oldSource=state?.assemblyEditorSources?.[id],backups=editorBackups(state,id);
    const restoring=Object.hasOwn(request,'restore');
    const draft=restoring?request.restore:request.source;
    if(typeof draft!=='string'||(restoring?typeof oldSource!=='string'||!backups.includes(draft):!draft))return null;
    const source=restoring?oldSource:draft;
    // The unchanged generated editor is already represented on its board;
    // do not bury earlier typed work when tapping Write Python repeatedly.
    const saveCurrent=current!==starter&&current!==draft&&current!==oldSource;
    return {draft,source,backups:saveCurrent?[current,...backups.filter(v=>v!==current)].slice(0,editorBackupLimit):backups};
  }

  // These are narrow, source-grounded explanations after the real judge
  // rejects a board. They do not assess correctness or change its verdict.
  function sourceAdvice(id,source,failure) {
    if(id!=='binary-search'||typeof source!=='string')return '';
    const lines=source.split('\n'),at=text=>lines.findIndex(line=>line.trim()===text);
    const mid=at('mid = (lo + hi) // 2'),loop=at('for _ in range(len(nums).bit_length()):');
    if(/IndentationError|unexpected indent/i.test(String(failure))&&mid>=0&&(loop<0||mid<loop)&&/^ {8}/.test(lines[mid]))
      return 'The mid line is indented as a loop body but appears before its loop. Move mid inside the search loop, after checking the range is not empty.';
    const singleton=at('if lo == hi:'),found=at('if nums[mid] == target:');
    if(singleton>=0&&found>=0&&singleton<found)return 'When lo equals hi, one index remains. Check that candidate before breaking; equality of the bounds does not mean the search is finished.';
    return '';
  }

  const boundedText = value => typeof value === 'string' ? value.slice(0, 180) : '';
  function verdict(result, expectedCount, privateCases) {
    if (!Number.isInteger(expectedCount) || expectedCount < 1 || !result || result.timedOut || result.fatal) {
      return {
        kind: 'unavailable',
        detail: result?.timedOut ? 'The run timed out. Shorten or check your loop and try again.'
          : (privateCases ? '' : boundedText(result?.fatal)) || 'Python did not finish this run. Try again.',
      };
    }
    if (!Array.isArray(result.results) || result.results.length !== expectedCount) return { kind: 'unavailable' };
    const found = new Set();
    const failed = [];
    for (const row of result.results) {
      if (!row || !Number.isInteger(row.index) || row.index < 0 || row.index >= expectedCount || found.has(row.index) || typeof row.ok !== 'boolean') {
        return { kind: 'unavailable' };
      }
      found.add(row.index);
      if (!row.ok) {
        failed.push(privateCases ? { index: row.index } : {
          index: row.index, expected: boundedText(row.expected), actual: boundedText(row.actual), error: boundedText(row.error),
        });
      }
    }
    return { kind: failed.length ? 'fail' : 'pass', failed, count: expectedCount };
  }

  window.CodeopolisPhonePractice = Object.freeze({ challengeIds, coverage, resolveRoute, get, tileFor, fresh, restore, change, code, ready, load, save, clear, verdict, editorPlan, editorBackups, editorBackupLimit, sourceAdvice, acceptedFingerprint, canCelebrateAcceptance, gapKeys, gapLimit, canInsertGapKey });
})(window);
