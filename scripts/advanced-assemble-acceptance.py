#!/usr/bin/env python3
"""Phone touch and real judge for ordinary Code boards.

The scoped save skips unrelated Age challenges and includes one unfinished typed
draft to protect. It grants neither target credit nor resources. The board, Learn
route, Python judge, persistence, and rewards run as shipped.
"""
import argparse
import json
import re
from pathlib import Path
from textwrap import indent

from playwright.sync_api import expect, sync_playwright

BOARDS = {
    'median-stream': {
        'title': 'Find Median from Data Stream', 'playlist': 'google',
        'signature': 'def median_stream(nums):',
        'order': ('import','seed','loop','lower','partition','balance','odd','even','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'combination-sum',
        'xp': 100, 'objective_audit_resource': 'trade', 'reward_label': 'Trade',
        'wrong': ('import heapq\n'
                  'lo = []\n'
                  'hi = []\n'
                  'out = []\n'
                  'for x in nums:\n'
                  '    heapq.heappush(lo, -x)\n'
                  '    heapq.heappush(hi, -heapq.heappop(lo))\n'
                  '    if len(hi) > len(lo):\n'
                  '        heapq.heappush(lo, -heapq.heappop(hi))\n'
                  '    if len(lo) > len(hi):\n'
                  '        out.append(float(abs(lo[0])))\n'
                  '    else:\n'
                  '        out.append((abs(lo[0]) + hi[0]) / 2)\n'
                  'return out'),
        'wrong_hidden_count': 1,
        'proof': 'existing positive examples pass, hidden negative stream rejects abs sign shortcut; nine two-heap tiles, Trade once, replay/cold',
    },
    'word-dictionary': {
        'title': 'Design Add and Search Words', 'playlist': 'meta',
        'signature': 'def word_dictionary(operations, values):',
        'order': ('seed','search','base','character','wildcard','literal','start','loop','add','query','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'trie-operations',
        'xp': 150, 'objective_audit_resource': 'trade', 'reward_label': 'Trade',
        'wrong': ('root = {}\n'
                  'out = []\n'
                  'def search(word):\n'
                  '    def dfs(i, node):\n'
                  '        if i == len(word):\n'
                  '            return "#" in node\n'
                  '        ch = word[i]\n'
                  '        if ch == ".":\n'
                  '            return next((dfs(i+1, child) for key, child in node.items() if key != "#"), False)\n'
                  '        return ch in node and dfs(i+1, node[ch])\n'
                  '    return dfs(0, root)\n'
                  'for op, word in zip(operations, values):\n'
                  '    if op == "add":\n'
                  '        node = root\n'
                  '        for ch in word:\n'
                  '            node = node.setdefault(ch, {})\n'
                  '        node["#"] = True\n'
                  '    else:\n'
                  '        out.append(search(word))\n'
                  'return out'),
        'wrong_hidden_count': 1,
        'proof': 'existing cases pass, hidden later sibling rejects first-branch wildcard shortcut; eleven nested DFS tiles, Trade once, replay/cold',
    },
    'trie-operations': {
        'title': 'Implement Trie', 'playlist': 'google',
        'signature': 'def trie_operations(operations, values):',
        'order': ('seed','loop','insert','build','mark','else','walk','result','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'task-scheduler',
        'xp': 150, 'objective_audit_resource': 'trade', 'reward_label': 'Trade',
        'wrong': ('root = {}\n'
                  'out = []\n'
                  'for op, word in zip(operations, values):\n'
                  '    node = root\n'
                  '    if op == "insert":\n'
                  '        for ch in word:\n'
                  '            node = node.setdefault(ch, {})\n'
                  '        node["#"] = True\n'
                  '    else:\n'
                  '        if op == "startsWith" and word:\n'
                  '            word = word[:1]\n'
                  '        for ch in word:\n'
                  '            node = node.get(ch)\n'
                  '            if node is None:\n'
                  '                break\n'
                  '        out.append(node is not None and (op == "startsWith" or "#" in node))\n'
                  'return out'),
        'wrong_hidden_count': 1,
        'proof': 'existing example passes; hidden missing deeper prefix rejects first-letter shortcut; nine nested trie tiles, Trade once, replay and cold drafts',
    },
    'task-scheduler': {
        'title': 'Task Scheduler', 'playlist': 'amazon',
        'signature': 'def least_interval(tasks, n):',
        'order': ('import','counts','maximum','ties','span','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'k-closest',
        'xp': 150, 'objective_audit_resource': 'trade', 'reward_label': 'Trade',
        'wrong': ('from collections import Counter\n'
                  'counts = Counter(tasks)\n'
                  'most = max(counts.values(), default=0)\n'
                  'ties = min(2, sum(count == most for count in counts.values()))\n'
                  'span = (most - 1) * (n + 1) + ties\n'
                  'return max(len(tasks), span)'),
        'wrong_hidden_count': 1,
        'proof': 'existing examples pass; three tied maximum labels reject capped ties; six counting/cooldown tiles, Trade once, replay/cold',
    },
    'k-closest': {
        'title': 'K Closest Points to Origin', 'playlist': 'google',
        'signature': 'def k_closest(points, k):',
        'order': ('import','seed','loop','distance','push','limit','pop','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'last-stone',
        'xp': 150, 'objective_audit_resource': 'trade', 'reward_label': 'Trade',
        'wrong': 'return sorted(points,key=lambda p:p[0])[:k]',
        'wrong_hidden_count': 1,
        'proof': 'original examples pass, hidden distant negative x rejects x-only sort; eight bounded max-heap tiles, Trade once, replay/cold',
    },
    'remove-nth': {
        'title': 'Remove Nth Node From End', 'playlist': 'meta',
        'signature': 'def remove_nth_from_end(head, n):',
        'order': ('dummy','seed','gap','advance','together','skip','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'middle-list',
        'xp': 150, 'objective_audit_resource': 'trade', 'reward_label': 'Trade',
        'wrong': ('if head.next is None:\n'
                  '    return None\n'
                  'dummy = ListNode(0, head)\n'
                  'fast = slow = dummy\n'
                  'for _ in range(n):\n'
                  '    fast = fast.next\n'
                  'while fast.next is not None:\n'
                  '    fast = fast.next\n'
                  '    slow = slow.next\n'
                  'slow.next = slow.next.next\n'
                  'return head'),
        'wrong_hidden_count': 1,
        'proof': 'existing examples pass, hidden head removal rejects old head; seven gap/pointer tiles, Trade once, replay and both drafts after reload',
    },
    'middle-list': {
        'title': 'Middle of the Linked List', 'playlist': 'meta',
        'signature': 'def middle_node(head):',
        'order': ('seed','loop','slow','fast','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'merge-two-lists',
        'xp': 100, 'objective_audit_resource': 'trade', 'reward_label': 'Trade',
        'wrong': ('slow = fast = head\n'
                  'while fast.next is not None:\n'
                  '    slow = slow.next\n'
                  '    fast = fast.next.next\n'
                  '    if fast is None:\n'
                  '        break\n'
                  'return slow'),
        'wrong_hidden_count': 1,
        'proof': 'odd/even examples pass, empty hidden case rejects initial dereference; five fast/slow tiles, Trade once, replay and both drafts after reload',
    },
    'merge-two-lists': {
        'title': 'Merge Two Sorted Lists', 'playlist': 'amazon',
        'signature': 'def merge_two_lists(list1, list2):',
        'order': ('dummy','loop','left','right','advance','remaining','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'reverse-list',
        'xp': 100, 'objective_audit_resource': 'trade', 'reward_label': 'Trade',
        'wrong': ('dummy = tail = ListNode()\n'
                  'while list1 and list2:\n'
                  '    tail.next = list1\n'
                  '    list1 = list1.next\n'
                  '    tail = tail.next\n'
                  '    tail.next = list2\n'
                  '    list2 = list2.next\n'
                  '    tail = tail.next\n'
                  'tail.next = list1 or list2\n'
                  'return dummy.next'),
        'wrong_hidden_count': 2,
        'proof': 'original examples pass, uneven hidden lists reject alternating nodes; seven dummy-head merge tiles, Trade once, replay and both drafts after reload',
    },
    'reverse-list': {
        'title': 'Reverse Linked List', 'playlist': 'meta',
        'signature': 'def reverse_list(head):',
        'order': ('seed','loop','save','reverse','previous','advance','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'word-search',
        'xp': 100, 'objective_audit_resource': 'trade', 'reward_label': 'Trade',
        'wrong': ('values = []\n'
                  'while head is not None:\n'
                  '    values.append(head.val)\n'
                  '    head = head.next\n'
                  'out = None\n'
                  'for value in sorted(values):\n'
                  '    out = ListNode(value, out)\n'
                  'return out'),
        'wrong_hidden_count': 2,
        'proof': 'examples pass, hidden arbitrary-order lists reject sorting; seven pointer rewiring pieces, Trade once, replay and both drafts after reload',
    },
    'last-stone': {
        'title': 'Last Stone Weight', 'playlist': 'amazon',
        'signature': 'def last_stone_weight(stones):',
        'order': ('import','negate','heapify','loop','take','repeat','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'lca-bst',
        'xp': 100, 'objective_audit_resource': 'trade', 'reward_label': 'Trade',
        'wrong': ('import heapq\n'
                  'heap = [-weight for weight in stones]\n'
                  'heapq.heapify(heap)\n'
                  'while len(heap) > 1:\n'
                  '    heavier = -heapq.heappop(heap)\n'
                  '    lighter = -heapq.heappop(heap)\n'
                  '    if heavier != lighter:\n'
                  '        heapq.heappush(heap, -(heavier - lighter))\n'
                  'return -heap[0] if heap else max(stones, default=0)'),
        'wrong_hidden_count': 2,
        'proof': 'examples pass, both complete-cancellation cases reject wrong fallback, seven max-heap tiles, Trade once, replay and both drafts after reload',
    },
    'min-subarray-len': {
        'title': 'Minimum Size Subarray Sum', 'playlist': 'arrays',
        'signature': 'def min_subarray_len(target, nums):',
        'order': ('setup','scan','add','shrink','measure','drop','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'valid-anagram',
        'objective_audit_resource': 'materials', 'reward_label': 'Materials',
        'wrong': ('left = total = 0\n'
                  'best = len(nums) + 1\n'
                  'for right, value in enumerate(nums):\n'
                  '    total += value\n'
                  '    while total >= target:\n'
                  '        best = min(best, right - left + 1)\n'
                  '        total -= nums[left]\n'
                  '        left += 1\n'
                  'return len(nums) if best > len(nums) else best'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden unreachable target rejects returning full length, seven sliding-window tiles, Materials once, replay and both drafts after reload',
    },
    'combination-sum': {
        'title': 'Combination Sum', 'playlist': 'dp',
        'signature': 'def combination_sum(candidates, target):',
        'order': ('setup','helper','target','stop','take','skip','start','done'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'subsets',
        'objective_audit_resource': 'compute', 'reward_label': 'Compute',
        'wrong': "out = []\ndef visit(start, remaining, path):\n    if remaining == 0:\n        out.append(path[::-1])\n        return\n    for j in range(start, len(candidates)):\n        value = candidates[j]\n        if value > remaining: break\n        visit(j, remaining - value, path + [value])\nvisit(0, target, [])\nreturn out[::-1]",
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, unsorted hidden case rejects prematurely breaking before a reusable candidate, eight backtracking tiles, Compute once, both drafts after replay and reload',
    },
    'subsets': {
        'title': 'Subsets', 'playlist': 'graphs',
        'signature': 'def subsets(nums):',
        'order': ('seed','loop','copies','extend','done'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'word-dictionary',
        'objective_audit_resource': 'research', 'reward_label': 'Research',
        'wrong': "out = [[]]\nfor i in range(1, len(nums) + 1):\n    out += [part + [i] for part in out]\nreturn out",
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, nonconsecutive zero/negative values reject substituting indices, five include/exclude tiles, Research once, both drafts after replay and reload',
    },
    'lca-bst': {
        'title': 'Lowest Common Ancestor of a BST', 'playlist': 'graphs',
        'signature': 'def lowest_common_ancestor(root, p, q):',
        'order': ('walk','left','right','found'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'kth-smallest-bst',
        'objective_audit_resource': 'research', 'reward_label': 'Research',
        'wrong': "while root is not None:\n    if p.val < root.val and q.val < root.val:\n        root = root.left\n    else:\n        return root",
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, both-right hidden case rejects stopping before the target ancestor, four directed-walk tiles, Research once, both drafts after replay and reload',
    },
    'kth-smallest-bst': {
        'title': 'Kth Smallest Element in a BST', 'playlist': 'graphs',
        'signature': 'def kth_smallest(root, k):',
        'order': ('stack','walk','left','visit','rank','found','right'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'validate-bst',
        'objective_audit_resource': 'research', 'reward_label': 'Research',
        'wrong': ('stack = []\n'
                  'while root is not None:\n'
                  '    stack.append(root)\n'
                  '    root = root.left\n'
                  'while stack:\n'
                  '    node = stack.pop()\n'
                  '    k -= 1\n'
                  '    if k == 0: return node.val\n'
                  '    if node.right is not None: stack.append(node.right)'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, right-then-left hidden case rejects counting the right child too early, seven inorder stack tiles, Research once, both drafts after replay and reload',
    },
    'validate-bst': {
        'title': 'Validate Binary Search Tree', 'playlist': 'graphs',
        'signature': 'def is_valid_bst(root):',
        'order': ('helper','missing','lower','upper','left','right','start'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'level-order',
        'objective_audit_resource': 'research', 'reward_label': 'Research',
        'wrong': ('if root is None: return True\n'
                  'if root.left is not None and root.left.val >= root.val: return False\n'
                  'if root.right is not None and root.right.val <= root.val: return False\n'
                  'return is_valid_bst(root.left) and is_valid_bst(root.right)'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, a deep node breaks an inherited ancestor bound, seven strict-bound tiles, Research once, both drafts after replay and reload',
    },
    'level-order': {
        'title': 'Binary Tree Level Order Traversal', 'playlist': 'graphs',
        'signature': 'def level_order(root):',
        'order': ('prepare','queue','level','visit','left','right','record','done'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'same-tree',
        'objective_audit_resource': 'research', 'reward_label': 'Research',
        'wrong': ('from collections import deque\n'
                  'if root is None: return []\n'
                  'queue, seen, levels = deque([root]), set(), []\n'
                  'while queue:\n'
                  '    level = []\n'
                  '    for _ in range(len(queue)):\n'
                  '        node = queue.popleft()\n'
                  '        if node.val in seen: continue\n'
                  '        seen.add(node.val)\n'
                  '        level.append(node.val)\n'
                  '        if node.left: queue.append(node.left)\n'
                  '        if node.right: queue.append(node.right)\n'
                  '    if level: levels.append(level)\n'
                  'return levels'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden duplicate values must both be included, eight deque tiles, Research once, separate drafts and explicit Write Python carryover after reload',
    },
    'same-tree': {
        'title': 'Same Tree', 'playlist': 'graphs',
        'signature': 'def is_same_tree(p, q):',
        'order': ('missing','value','left','right','combine'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'max-depth-tree',
        'xp': 100, 'objective_audit_resource': 'research', 'reward_label': 'Research',
        'wrong': ('if p is None or q is None:\n'
                  '    return p is q\n'
                  'return is_same_tree(p.left, q.left) and is_same_tree(p.right, q.right)'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, same-shape nested value rejects comparing shape alone, five TreeNode comparison tiles, one assisted Research reward, replay and both drafts after reload',
    },
    'max-depth-tree': {
        'title': 'Maximum Depth of Binary Tree', 'playlist': 'graphs',
        'signature': 'def max_depth(root):',
        'order': ('base','left','right','combine'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'invert-tree',
        'xp': 100, 'objective_audit_resource': 'research', 'reward_label': 'Research',
        'wrong': ('if root is None:\n'
                  '    return 0\n'
                  'return 1 + max_depth(root.right or root.left)'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, deeper-left hidden case rejects following the right child, four recursive depth tiles, one assisted Research reward, replay and both drafts after reload',
    },
    'invert-tree': {
        'title': 'Invert Binary Tree', 'playlist': 'graphs',
        'signature': 'def invert_tree(root):',
        'order': ('base','right-to-left','left-to-right','swap','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'remove-nth',
        'xp': 100,  # Ordinary Easy mission; do not apply the Medium default.
        'objective_audit_resource': 'research', 'reward_label': 'Research',
        'wrong': ('if root is None or root.left is None or root.right is None:\n'
                  '    return root\n'
                  'root.left, root.right = invert_tree(root.right), invert_tree(root.left)\n'
                  'return root'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, sparse hidden case rejects skipping a single child, five recursive TreeNode tiles, one assisted Research reward, replay and both drafts after reload',
    },
    'redundant-connection': {
        'title': 'Redundant Connection', 'playlist': 'graphs',
        'signature': 'def find_redundant_connection(edges):',
        'order': ('setup','find','climb','representative','edges','roots','cycle','by-size','join'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'connected-components',
        'objective_audit_resource': 'research', 'reward_label': 'Research',
        'wrong': ('seen = set()\n'
                  'for a, b in edges:\n'
                  '    if a in seen and b in seen: return [a, b]\n'
                  '    seen.update((a, b))'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden case rejects equating seen and connected, nine Union-Find tiles, one assisted Research reward, replay and both drafts after reload',
    },
    'min-path-sum': {
        'title': 'Minimum Path Sum', 'playlist': 'dp',
        'signature': 'def min_path_sum(grid):',
        'order': ('setup','rows','cells','above','left','cost','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'unique-paths',
        'objective_audit_resource': 'compute', 'reward_label': 'Compute',
        'wrong': ('r, c = len(grid) - 1, len(grid[0]) - 1\n'
                  'total = grid[r][c]\n'
                  'while r or c:\n'
                  '    if r and (not c or grid[r - 1][c] < grid[r][c - 1]):\n'
                  '        r -= 1\n'
                  '    else:\n'
                  '        c -= 1\n'
                  '    total += grid[r][c]\n'
                  'return total'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden case rejects choosing the cheaper neighbor, seven rolling-row tiles, one assisted Compute reward, replay and both drafts after reload',
    },
    'connected-components': {
        'title': 'Number of Connected Components', 'playlist': 'graphs',
        'signature': 'def count_components(n, edges):',
        'order': ('adjacency','edges','setup','starts','seed','visit','enqueue','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'course-schedule',
        'objective_audit_resource': 'research', 'reward_label': 'Research',
        'wrong': ('if not edges: return n\n'
                  'groups = [{node} for node in {x for edge in edges for x in edge}]\n'
                  'for a, b in edges:\n'
                  '    left = next(g for g in groups if a in g)\n'
                  '    right = next(g for g in groups if b in g)\n'
                  '    if left is not right:\n'
                  '        groups.remove(right)\n'
                  '        left.update(right)\n'
                  'return len(groups)'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden case rejects ignoring isolated nodes, eight DFS stack tiles, one assisted Research reward, replay and both drafts after reload',
    },
    'valid-palindrome': {
        'title': 'Valid Palindrome', 'playlist': 'foundations',
        'signature': 'def is_palindrome(s):',
        'order': ('bounds','scan','skip-left','skip-right','match','move','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'find-min-rotated',
        'xp': 100, 'objective_audit_resource': 'materials', 'reward_label': 'Materials',
        'wrong': ('letters = [ch.lower() for ch in s if ch.isalpha()]\n'
                  'return letters == letters[::-1]'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden case rejects dropping digits, seven two-pointer tiles, one assisted Materials reward, replay and both drafts after reload',
    },
    'find-min-rotated': {
        'title': 'Find Minimum in Rotated Sorted Array', 'playlist': 'foundations',
        'signature': 'def find_min(nums):',
        'order': ('bounds','loop','mid','compare','keep','answer'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'search-rotated',
        'objective_audit_resource': 'research', 'reward_label': 'Research',
        'wrong': ('left, right = 0, len(nums) - 1\n'
                  'while left < right:\n'
                  '    if nums[left] < nums[right]: return nums[left]\n'
                  '    mid = (left + right) // 2\n'
                  '    if nums[mid] > nums[right]: left = mid + 1\n'
                  '    else: right = mid - 1\n'
                  'return nums[left]'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden case rejects discarding the midpoint, six boundary-search tiles, one assisted Research reward, replay and both drafts after reload',
    },
    'largest-rectangle': {
        'title': 'Largest Rectangle in Histogram', 'playlist': 'google',
        'signature': 'def largest_rectangle_area(heights):',
        'order': ('setup','scan','start','taller','pop','area','push','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'min-window',
        'xp': 100, 'objective_audit_resource': 'trade', 'reward_label': 'Trade',
        'wrong': ('stack = []\n'
                  'best = 0\n'
                  'for right, height in enumerate(heights + [0]):\n'
                  '    while stack and stack[-1][1] > height:\n'
                  '        left, top = stack.pop()\n'
                  '        best = max(best, top * (right - left))\n'
                  '    stack.append((right, height))\n'
                  'return best'),
        'wrong_hidden_count': 1,
        'additional_wrong': (('stack = []\n'
                              'best = 0\n'
                              'for right, height in enumerate(heights):\n'
                              '    start = right\n'
                              '    while stack and stack[-1][1] > height:\n'
                              '        start, top = stack.pop()\n'
                              '        best = max(best, top * (right - start))\n'
                              '    stack.append((start, height))\n'
                              'return max(best, max(heights, default=0))'), 2),
        'proof': 'both typed shortcuts pass examples and fail hidden tests, eight LIFO stack tiles, one assisted Trade reward, replay and both drafts after reload',
    },
    'min-window': {
        'title': 'Minimum Window Substring', 'playlist': 'arrays',
        'signature': 'def min_window(s, t):',
        'order': ('empty','need','setup','scan','add','meet','shrink','best','release','advance','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'character-replacement',
        'xp': 100,  # The shared judge adds +50 for Medium only; retain the Hard mission's XP.
        'objective_audit_resource': 'materials',
        'reward_label': 'Materials',
        'wrong': ('if not t or len(s) < len(t):\n'
                  '    return ""\n'
                  'needed = set(t)\n'
                  'for size in range(len(t), len(s) + 1):\n'
                  '    for left in range(len(s) - size + 1):\n'
                  '        part = s[left:left + size]\n'
                  '        if needed.issubset(part):\n'
                  '            return part\n'
                  'return ""'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden case rejects ignoring repeated target letters, eleven count-and-shrink tiles, one assisted Materials reward, replay and both drafts after reload',
    },
    'character-replacement': {
        'title': 'Longest Repeating Character Replacement', 'playlist': 'arrays',
        'signature': 'def character_replacement(s, k):',
        'order': ('setup','scan','count','remember','budget','drop','best','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'container-water',
        'objective_audit_resource': 'materials',
        'wrong': ('counts = {}\n'
                  'for right, ch in enumerate(s):\n'
                  '    counts[ch] = counts.get(ch, 0) + 1\n'
                  '    if right + 1 - max(counts.values()) > k:\n'
                  '        return right\n'
                  'return len(s)'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden case rejects only checking prefixes, eight dictionary-window tiles, one assisted Materials reward, replay and both drafts after reload',
    },
    'container-water': {
        'title': 'Container With Most Water', 'playlist': 'arrays',
        'signature': 'def max_area(height):',
        'order': ('setup','scan','shorter','area','best','move','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'search-rotated',
        'objective_audit_resource': 'materials',
        'wrong': ('left, right = 0, len(height) - 1\n'
                  'best = 0\n'
                  'while left < right:\n'
                  '    area = (right - left) * min(height[left], height[right])\n'
                  '    best = max(best, area)\n'
                  '    left += 1\n'
                  'return best'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden case rejects always moving left, seven shorter-wall tiles, one assisted Materials reward, replay and both drafts after reload',
    },
    'search-rotated': {
        'title': 'Search in Rotated Sorted Array', 'playlist': 'meta',
        'signature': 'def search_rotated(nums, target):',
        'order': ('setup','scan','match','left-sorted','right-sorted','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'group-anagrams',
        'objective_audit_resource': 'research',
        'wrong': ('lo, hi = 0, len(nums) - 1\n'
                  'while lo <= hi:\n'
                  '    mid = (lo + hi) // 2\n'
                  '    if nums[mid] == target: return mid\n'
                  '    if nums[lo] <= target < nums[mid]: hi = mid - 1\n'
                  '    else: lo = mid + 1\n'
                  'return -1'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden case rejects ignoring the sorted right half, six binary-search tiles, one assisted Research reward, replay and both drafts after reload',
    },
    'group-anagrams': {
        'title': 'Group Anagrams', 'playlist': 'meta',
        'signature': 'def group_anagrams(strs):',
        'order': ('setup','scan','key','bucket','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'jump-game',
        'objective_audit_resource': 'trade',
        'typed_alternative': ('groups = {}\n'
                              'for word in strs:\n'
                              '    key = tuple(sorted(word))\n'
                              '    groups.setdefault(key, []).append(word)\n'
                              'return [group[::-1] for group in reversed(list(groups.values()))]'),
        'typed_first_example': ("[['bat'], ['nat', 'tan'], ['ate', 'tea', 'eat']]",
                                "[['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]"),
        'wrong': ('groups = {}\n'
                  'for word in strs:\n'
                  '    groups.setdefault(frozenset(word), []).append(word)\n'
                  'return list(groups.values())'),
        'wrong_hidden_count': 1,
        'proof': 'reversed groups and members pass, hidden case rejects discarding repeated letters, five dictionary tiles, one assisted reward, replay and both drafts after reload',
    },
    'jump-game': {
        'title': 'Jump Game', 'playlist': 'arrays',
        'signature': 'def can_jump(nums):',
        'order': ('setup','scan','blocked','extend','reached','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'unique-paths',
        'objective_audit_resource': 'materials',
        'wrong': 'return all(nums[:-1])',
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden case accepts skipping a zero, six greedy frontier tiles, one assisted reward, replay and both drafts after reload',
    },
    'partition-subset': {
        'title': 'Partition Equal Subset Sum', 'playlist': 'dp',
        'signature': 'def can_partition(nums):',
        'order': ('total','odd','setup','scan','snapshot','merge','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'lis',
        'objective_audit_resource': 'compute',
        'wrong': ('total = sum(nums)\n'
                  'if total % 2: return False\n'
                  'target = total // 2\n'
                  'possible = [True] + [False] * target\n'
                  'for value in nums:\n'
                  '    for subtotal in range(value, target + 1):\n'
                  '        possible[subtotal] |= possible[subtotal - value]\n'
                  'return possible[target]'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, hidden case rejects reusing one item, seven reachable-set tiles, one assisted reward, replay and both drafts after reload',
    },
    'lis': {
        'title': 'Longest Increasing Subsequence', 'playlist': 'dp',
        'signature': 'def length_of_lis(nums):',
        'order': ('import','setup','scan','find','grow','replace','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'decode-ways',
        'objective_audit_resource': 'compute',
        'wrong': ('from bisect import bisect_right\n'
                  'tails = []\n'
                  'for value in nums:\n'
                  '    i = bisect_right(tails, value)\n'
                  '    if i == len(tails): tails.append(value)\n'
                  '    else: tails[i] = value\n'
                  'return len(tails)'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, equal-value hidden case rejects nondecreasing tails, seven bisect_left tiles, one assisted reward, replay and both drafts after reload',
    },
    'unique-paths': {
        'title': 'Unique Paths', 'playlist': 'dp',
        'signature': 'def unique_paths(m, n):',
        'order': ('setup','rows','cols','combine','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'house-robber',
        'objective_audit_resource': 'compute',
        'wrong': ('if n == 1: return m\n'
                  'row = [1] * n\n'
                  'for _ in range(1, m):\n'
                  '    for col in range(1, n):\n'
                  '        row[col] += row[col - 1]\n'
                  'return row[-1]'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, single-column hidden case rejects counting cells as routes, five rolling-row tiles, one assisted reward, replay and both drafts after reload',
    },
    'decode-ways': {
        'title': 'Decode Ways', 'playlist': 'dp',
        'signature': 'def num_decodings(s):',
        'order': ('guard','setup','scan','reset','single','pair','double','advance','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'house-robber',
        'objective_audit_resource': 'compute',
        'wrong': ('if not s or s[0] == "0": return 0\n'
                  'two_back = prev = 1\n'
                  'for i in range(1, len(s)):\n'
                  '    ways = prev if s[i] != "0" else 0\n'
                  '    pair = int(s[i-1:i+1])\n'
                  '    if 10 <= pair <= 26 or s[i] == "0": ways += two_back\n'
                  '    two_back, prev = prev, ways\n'
                  'return prev'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, interior zero rejects invalid pairs, nine rolling-count tiles, one assisted reward, replay and both drafts after reload',
    },
    'house-robber': {
        'title': 'House Robber', 'playlist': 'dp',
        'signature': 'def rob(nums):',
        'order': ('setup','scan','take','skip','choose','advance','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'rotting-oranges',
        'objective_audit_resource': 'compute',
        'wrong': 'return max(sum(nums[::2]), sum(nums[1::2]))',
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, mixed-parity hidden case rejects alternating-house shortcut, seven rolling-state tiles, one assisted reward, replay and both drafts after reload',
    },
    'word-search': {
        'title': 'Word Search', 'playlist': 'graphs',
        'signature': 'def exist(board, word):',
        'order': ('setup','helper','done','bounds','match','mark','search','undo','start'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'rotting-oranges',
        'objective_audit_resource': 'research',
        'wrong': ('path = set()\n'
                  'steps = ((1,0),(-1,0),(0,1),(0,-1))\n'
                  'def dfs(r,c,i):\n'
                  '    if i == len(word): return True\n'
                  '    if not (0 <= r < len(board) and 0 <= c < len(board[r])): return False\n'
                  '    if (r,c) in path or board[r][c] != word[i]: return False\n'
                  '    path.add((r,c))\n'
                  '    return any(dfs(r+dr,c+dc,i+1) for dr,dc in steps)\n'
                  'return any(dfs(r,c,0) for r,row in enumerate(board) for c in range(len(row)))'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, failed branch rejects missing undo, nine recursive tiles, one assisted reward, replay and both drafts after reload',
    },
    'rotting-oranges': {
        'title': 'Rotting Oranges', 'playlist': 'graphs',
        'signature': 'def oranges_rotting(grid):',
        'order': ('setup','scan','seed','clock','layer','neighbors','bounds','spread','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'course-schedule',
        'objective_audit_resource': 'research',
        'wrong': ('from collections import deque\n'
                  'fresh = {(r,c) for r,row in enumerate(grid) for c,v in enumerate(row) if v == 1}\n'
                  'starts = [(r,c) for r,row in enumerate(grid) for c,v in enumerate(row) if v == 2]\n'
                  'ready = deque(starts[:1])\n'
                  'minutes = 0\n'
                  'while ready and fresh:\n'
                  '    minutes += 1\n'
                  '    for _ in range(len(ready)):\n'
                  '        r,c = ready.popleft()\n'
                  '        for cell in ((r-1,c),(r+1,c),(r,c-1),(r,c+1)):\n'
                  '            if cell in fresh:\n'
                  '                fresh.remove(cell)\n'
                  '                ready.append(cell)\n'
                  'return -1 if fresh else minutes'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass, two-source corridor rejects first-source-only shortcut, nine FIFO tiles, one assisted reward, replay and both drafts after reload',
    },
    'course-schedule': {
        'title': 'Course Schedule', 'playlist': 'graphs',
        'signature': 'def can_finish(num_courses, prerequisites):',
        'order': ('deque','setup','edges','ready','take','dependents','complete','unblock','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'merge-intervals',
        'objective_audit_resource': 'research',
        'wrong': ('edges = {tuple(pair) for pair in prerequisites}\n'
                  'return all((p, c) not in edges for c, p in edges)'),
        'wrong_hidden_count': 2,
        'proof': 'typed examples pass and disconnected cycle hidden rejects shortcut, FIFO deque in nine real tiles, one assisted reward, replay and both drafts after reload',
    },
    'top-k-frequent': {
        'title': 'Top K Frequent Elements', 'playlist': 'amazon',
        'signature': 'def top_k_frequent(nums, k):',
        'order': ('counter','heapq','counts','empty','scan','push','over-limit','pop','values'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'search-insert',
        'objective_audit_resource': 'trade',
        'typed_alternative': ('from collections import Counter\n'
                              'most_common = Counter(nums).most_common(k)\n'
                              'return sorted((value for value, count in most_common), reverse=True)'),
        'typed_first_example': ('[2, 1]', '[1, 2]'),
        'wrong': ('from collections import Counter\n'
                  'return [value for value, count in Counter(nums[:2*k]).most_common(k)]'),
        'wrong_hidden_count': 1,
        'proof': 'reversed typed solve accepted, prefix-only hidden reject, nine real tiles, one assisted reward, replay and both drafts after reload',
    },
    'kth-largest': {
        'title': 'Kth Largest Element', 'playlist': 'amazon',
        'signature': 'def find_kth_largest(nums, k):',
        'order': ('heapq','empty','scan','push','over-limit','pop','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'top-k-frequent',
        'objective_audit_resource': 'trade',
        'wrong': ('import heapq\n'
                  'heap = [0] * k\n'
                  'for value in nums:\n'
                  '    if value > heap[0]:\n'
                  '        heapq.heapreplace(heap, value)\n'
                  'return heap[0]'),
        'wrong_hidden_count': 2,
        'proof': 'typed examples pass and zero-padded heap hidden reject, seven real tiles, one assisted reward, replay and both drafts after reload',
    },
    'longest-substring': {
        'title': 'Longest Substring Without Repeating Characters', 'playlist': 'arrays',
        'signature': 'def length_of_longest_substring(s):',
        'order': ('setup','scan','repeat','advance','remember','width','record','finish'),
        'width': 320, 'height': 390, 'age': 2, 'prerequisite': 'binary-search',
        'objective_audit_resource': 'materials',
        'wrong': ('last = {}\n'
                  'left = best = 0\n'
                  'for right, ch in enumerate(s):\n'
                  '    if ch in last:\n'
                  '        left = last[ch] + 1\n'
                  '    last[ch] = right\n'
                  '    best = max(best, right - left + 1)\n'
                  'return best'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass and stale-repeat hidden reject, eight real tiles, one assisted reward, replay and both drafts after reload',
    },
    'three-sum': {
        'title': '3Sum', 'playlist': 'arrays', 'signature': 'def three_sum(nums):',
        'order': ('setup','anchor','unique','ends','sweep','steer','take','skip-repeat','finish'),
        'clue': 'repeated triplets', 'width': 320, 'height': 390, 'age': 2,
        'prerequisite': 'longest-substring',
    },
    'daily-temperatures': {
        'title': 'Daily Temperatures', 'playlist': 'amazon', 'signature': 'def daily_temperatures(temperatures):',
        'order': ('waits','stack','scan','unresolved','equal','resolve','remember','finish'),
        'clue': 'equal temperatures', 'width': 390, 'height': 500, 'age': 3,
        'prerequisite': 'unique-paths', 'swap': ('equal','resolve'),
    },
    'product-except-self': {
        'title': 'Product of Array Except Self', 'playlist': 'arrays',
        'signature': 'def product_except_self(nums):',
        'order': ('setup','forward','store-left','advance-left','reset-right',
                  'backward','apply-right','advance-right','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'top-k-frequent',
        'wrong_hidden_count': 1,
        'wrong': ('from math import prod\n'
                  'if 0 not in nums:\n'
                  '    return [prod(nums[:i] + nums[i+1:]) for i in range(len(nums))]\n'
                  'out = [0] * len(nums)\n'
                  'out[nums.index(0)] = prod(x for x in nums if x != 0)\n'
                  'return out'),
    },
    'meeting-rooms': {
        'title': 'Meeting Rooms', 'playlist': 'foundations',
        'signature': 'def can_attend_meetings(intervals):',
        'order': ('sort','scan','bounds','overlap','reject','finish'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'merge-intervals', 'xp': 100,
        'wrong': ('ordered = sorted(intervals)\n'
                  'return all(ordered[i - 1][1] < ordered[i][0] for i in range(1, len(ordered)))'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass and back-to-back hidden reject, six real tiles, one assisted reward, replay and both drafts after reload',
    },
    'num-islands': {
        'title': 'Number of Islands', 'playlist': 'graphs', 'signature': 'def num_islands(grid):',
        'order': ('setup','helper','bounds','mark','scan','start','pop','neighbors','finish'),
        'width': 320, 'height': 390, 'age': 2, 'prerequisite': 'three-sum',
        'wrong': (
            'seen = set()\n'
            'islands = 0\n'
            'for r, row in enumerate(grid):\n'
            '    for c, cell in enumerate(row):\n'
            '        if cell != "1" or (r, c) in seen:\n'
            '            continue\n'
            '        islands += 1\n'
            '        pending = [(r, c)]\n'
            '        while pending:\n'
            '            y, x = pending.pop()\n'
            '            if y >= len(grid) or x >= len(grid[y]):\n'
            '                continue\n'
            '            if grid[y][x] != "1" or (y, x) in seen:\n'
            '                continue\n'
            '            seen.add((y, x))\n'
            '            pending.extend([(y + 1, x), (y, x + 1)])\n'
            'return islands'
        ),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass and upward-detour hidden reject, nine real tiles, one assisted reward, replay and both drafts after reload',
    },
    'coin-change': {
        'title': 'Coin Change', 'playlist': 'dp', 'signature': 'def coin_change(coins, amount):',
        'order': ('limit','table','base','totals','coins','fits','choose','unreachable','answer'),
        'width': 320, 'height': 390, 'age': 3, 'prerequisite': 'num-islands',
        'objective_audit_resource': 'compute',
        'wrong': ('used = 0\n'
                  'for coin in sorted(coins, reverse=True):\n'
                  '    count, amount = divmod(amount, coin)\n'
                  '    used += count\n'
                  'return used if amount == 0 else -1'),
        'wrong_hidden_count': 1,
        'proof': 'typed examples pass and greedy hidden reject, nine real tiles, one assisted reward, replay and both drafts after reload',
    },
    'merge-intervals': {
        'title': 'Merge Intervals', 'playlist': 'arrays', 'signature': 'def merge_intervals(intervals):',
        'order': ('setup','scan','start','extend','commit','finish'),
        'clue': 'nested inside', 'width': 320, 'height': 390, 'age': 3,
        'prerequisite': 'kth-largest', 'swap': ('extend','commit'),
    },
}

LIBRARY = {
    'contains-duplicate': {
        'title': 'Contains Duplicate', 'playlist': 'foundations', 'signature': 'def contains_duplicate(nums):',
        'order': ('seen','loop','repeat','yes','remember','no'), 'width': 320, 'height': 390,
        'age': 3, 'prerequisite': 'coin-change',
        'wrong': 'return bool(nums) and nums[0] == nums[-1]',
    },
    'search-insert': {
        'title': 'Search Insert Position', 'playlist': 'foundations', 'signature': 'def search_insert(nums, target):',
        'order': ('bounds','loop','mid','step','answer'), 'width': 390, 'height': 500,
        'age': 3, 'prerequisite': 'min-subarray-len',
        'wrong': 'return 2 if target == 5 else 1',
    },
    'valid-anagram': {
        'title': 'Valid Anagram', 'playlist': 'foundations', 'signature': 'def is_anagram(s, t):',
        'order': ('length','counts','count-s','count-t','answer'), 'width': 390, 'height': 500,
        'age': 3, 'prerequisite': 'contains-duplicate',
        'wrong': 'return set(s) == set(t)',
    },
}


def run(browser, url, id, out, configure=None, size=None):
    b = dict((BOARDS | LIBRARY)[id])
    if size:b['width'],b['height']=size
    from_library = id in LIBRARY
    def open_mission(source):
        context = browser.new_context(
            viewport={'width': b['width'], 'height': b['height']},
            is_mobile=True, has_touch=True, service_workers='block',
            reduced_motion='reduce' if id in ('daily-temperatures', 'min-window') else 'no-preference',
        )
        if configure:
            configure(context)
        save = {'attempts': {id: source}, 'eraLevel': b['age'], 'ageProgression': {'level': b['age']},
                'solved': [b['prerequisite']], 'buildings': [], 'quality': {'onboardingDone': True}}
        context.add_init_script(f"""(() => {{
          if (!localStorage.getItem('codeopolis-save'))
            localStorage.setItem('codeopolis-save', {json.dumps(json.dumps(save))});
          const oldKey = 'codeopolis.phonePractice.draft.' + {json.dumps(id)};
          if ({json.dumps(from_library)} && !localStorage.getItem(oldKey))
            localStorage.setItem(oldKey, JSON.stringify({{version:1,order:{json.dumps([b['order'][0]])}}}));
        }})()""")
        page = context.new_page()
        sep = '&' if '?' in url else '?'
        page.goto(url + sep + 'r14qa=1', wait_until='domcontentloaded')
        shell = page.locator('#codeopolisIonicShell')
        learn = shell.locator('ion-tab-button[data-tab="learning"]')
        select = shell.locator('#learningTab select.learning-select')
        expect(learn).to_be_visible(timeout=30000)
        expect(shell.locator('ion-tab-button[data-tab="challenge"]')).to_be_visible()
        page.wait_for_function("() => !!Codeopolis.game?.world?.placedBuildings")
        assert page.evaluate('id => unlocked(CHALLENGES.find(c => c.id === id))', id), 'Saved prerequisite did not unlock '+id
        if id in ('partition-subset', 'jump-game', 'group-anagrams', 'search-rotated', 'container-water', 'character-replacement', 'min-window', 'largest-rectangle', 'find-min-rotated', 'valid-palindrome', 'connected-components', 'min-path-sum', 'redundant-connection', 'invert-tree', 'max-depth-tree', 'same-tree', 'level-order', 'validate-bst', 'kth-smallest-bst', 'lca-bst', 'subsets', 'combination-sum', 'last-stone', 'reverse-list', 'merge-two-lists', 'middle-list', 'remove-nth', 'k-closest', 'task-scheduler', 'trie-operations', 'word-dictionary', 'median-stream'):
            assert page.evaluate("""id => {
              const task = CHALLENGES.find(c => c.id === id);
              const age = state.eraLevel;
              try {
                state.eraLevel = 2;
                return !unlocked(task);
              } finally {
                state.eraLevel = age;
              }
            }""", id), 'The existing mission must still be locked at Age II'
        if id in ('max-depth-tree', 'same-tree', 'level-order', 'validate-bst', 'kth-smallest-bst', 'lca-bst', 'subsets', 'combination-sum', 'last-stone', 'reverse-list', 'merge-two-lists', 'middle-list', 'remove-nth', 'k-closest', 'task-scheduler', 'trie-operations', 'word-dictionary', 'median-stream'):
            assert page.evaluate("""([id, prerequisite]) => {
              const task = CHALLENGES.find(c => c.id === id);
              const solved = state.solved;
              try {
                state.solved = solved.filter(key => key !== prerequisite);
                return !unlocked(task);
              } finally {
                state.solved = solved;
              }
            }""", [id, b['prerequisite']]), b['title'] + ' must still require ' + b['prerequisite']
        learn.tap()
        expect(shell).to_have_attribute('data-view', 'learning')
        select.select_option(b['playlist'])
        shell.locator('#learningTab .learning-card').filter(has=page.locator('select.learning-select')).get_by_role(
            'button', name=b['title'], exact=True
        ).tap()
        expect(shell).to_have_attribute('data-view', 'challenge')
        return context, page, shell, page.locator('#challengeTab')

    if 'typed_alternative' in b:
        source = b['signature'] + '\n' + indent(b['typed_alternative'], '    ') + '\n'
        other, typed, _, typed_tab = open_mission(source)
        try:
            expect(typed_tab.locator('#editor')).to_have_value(source)
            submit = typed_tab.get_by_role('button', name='Submit mission', exact=True)
            expect(submit).to_be_enabled(timeout=60000)
            # Observe the real visible and hidden responses without changing them.
            typed.evaluate("""id => {
              const original = judge;
              window.alternativeJudgeRuns = [];
              judge = async (challenge, source, cases) => {
                const result = await original(challenge, source, cases);
                if (challenge.id === id) window.alternativeJudgeRuns.push(result);
                return result;
              };
            }""", id)
            submit.tap()
            result = typed.wait_for_function("""id => {
              const accepted = Codeopolis.game.state.history.some(
                e => e.id === id && e.passed && !e.assemblyAssisted && e.stage === 'all');
              const feedback = document.querySelector('#feedback')?.textContent;
              if (accepted) return {accepted: true};
              if (/Visible tests failed|Visible tests passed, but|Python did not finish/.test(feedback || ''))
                return {accepted: false, feedback};
            }""", arg=id, timeout=20000).json_value()
            assert result['accepted'], 'The real Code flow did not record the reversed typed pass: '+str(result)
            runs = typed.evaluate('() => window.alternativeJudgeRuns')
            assert len(runs) == 2 and all(row['ok'] for run in runs for row in run['results']), runs
            row = runs[0]['results'][0]
            assert (row['actual'], row['expected']) == b['typed_first_example'], row
        finally:
            other.close()

    draft = b['signature'] + '\n' + indent(b.get('wrong', 'pass  # my unfinished approach'), '    ') + '\n'
    context, page, shell, tab = open_mission(draft)
    panel = tab.locator('[data-phone-practice]')
    editor = tab.locator('#editor')
    overlay = page.locator('#rewardOverlay')
    code = shell.locator('ion-tab-button[data-tab="challenge"]')
    assemble = tab.locator('.pp-switch').get_by_role('button', name='Assemble', exact=True)
    status = panel.get_by_role('status')
    check = panel.get_by_role('button', name='Check solution', exact=True)

    def snapshot(target_page=page):
        return target_page.evaluate("""id => {
          const C=Codeopolis,s=C.game.state;
          const pass=s.history.filter(x=>x.id===id&&x.passed);
          const first=(s.codingRewards?.history||[]).filter(x=>x.firstSolve);
          return {current:s.current,typed:s.attempts[id]??null,pass,solved:[...s.solved],
            wallet:s.money,xp:s.xp,resources:C.ConceptResources.balances(s),
            firstCount:first.length,latest:first.at(-1)??null,
            origin:s.r4Construction?.neighborhoodJob??null,
            cleanMock:s.interviewReadiness?.cleanMockSolves??0,
            transfer:s.transferGeneralization?.transferSolves??0,
            unaided:localStorage.getItem('codeopolis.unaidedPython.v1')};
        }""", id)

    def assert_hidden_rejection(target_page, target_tab, hidden_count=None):
        before_shortcut = snapshot(target_page)
        typed_submit = target_tab.get_by_role('button', name='Submit mission', exact=True)
        expect(typed_submit).to_be_enabled(timeout=60000)
        typed_submit.tap()
        expect(target_tab.locator('#feedback')).to_contain_text(
            re.compile(r'Visible tests passed, but [1-9][0-9]* hidden test\(s\) failed'), timeout=20000)
        if hidden_count is not None:
            expect(target_tab.locator('#feedback')).to_contain_text(f"{hidden_count} hidden test(s) failed")
        assert snapshot(target_page) == before_shortcut
        return before_shortcut

    def board_state():
        return panel.locator('[data-pp-piece]').evaluate_all("""els => els.map(e => [
          e.dataset.ppPiece, Number(e.style.getPropertyValue('--pp-indent'))
        ])""")

    def add_pieces(order):
        for piece in order:
            tile = panel.locator(f'[data-pp-tile="{piece}"]')
            # Resolve and measure the same live node, even if the Code card redraws.
            size = page.wait_for_function("""id => {
              const node = document.querySelector(
                '#challengeTab [data-phone-practice]:not([hidden]) [data-pp-tile="' + id + '"]');
              if (!node || getComputedStyle(node).visibility !== 'visible') return null;
              const {width, height} = node.getBoundingClientRect();
              return width && height ? [width, height] : null;
            }""", arg=piece, timeout=5000).json_value()
            assert min(size) >= 44, (piece, size)
            tile.tap()
            panel.get_by_role('button', name='Add to end', exact=True).tap()

    expect(editor).to_have_value(draft)
    expect(assemble).to_be_visible()
    if 'wrong' in b:
        # A plausible typed near miss exercises the same canonical hidden gate.
        before_shortcut = assert_hidden_rejection(page, tab, b.get('wrong_hidden_count'))
    if 'additional_wrong' in b:
        wrong, hidden_count = b['additional_wrong']
        other_source = b['signature'] + '\n' + indent(wrong, '    ') + '\n'
        other, other_page, _, other_tab = open_mission(other_source)
        try:
            expect(other_tab.locator('#editor')).to_have_value(other_source)
            assert_hidden_rejection(other_page, other_tab, hidden_count)
        finally:
            other.close()
    if from_library:
        # Open the real library while this exact same problem is active. A
        # matching ID must never be enough to promote practice into a solve.
        tab.locator('.pp-switch').get_by_role('button', name='Practice library', exact=True).tap()
        expect(panel.get_by_role('heading', name=b['title'], exact=True)).to_be_visible()
        expect(panel.get_by_role('group', name='Practice challenges')).to_be_visible()
        expect(panel).to_contain_text('does not change your current mission or earn City rewards')
        expect(panel.locator('[data-pp-mission-reward]')).not_to_be_attached()
        assert [row[0] for row in board_state()] == [b['order'][0]], 'Legacy library draft was not restored'
        if id == 'contains-duplicate':
            # Simulate a pre-release old-format session for the same active
            # mission. The reload must stay in the non-paying library.
            page.evaluate("""id => sessionStorage.setItem('codeopolis.phonePractice.route',
                JSON.stringify({parent:id,exercise:id}))""", id)
            page.reload(wait_until='domcontentloaded')
            expect(code).to_be_visible(timeout=30000)
            code.tap()
            expect(panel.get_by_role('group', name='Practice challenges')).to_be_visible()
            add_pieces(b['order'][1:])
            expect(check).to_be_enabled(timeout=60000)
            check.tap()
            expect(status).to_contain_text('Assisted practice complete', timeout=20000)
            expect(page.locator('#rewardOverlay.show')).to_have_count(0)
            assert snapshot() == before_shortcut, 'A same-ID library pass changed the mission or granted a reward'
        if id == 'contains-duplicate':
            library_preview = panel.locator('details.pp-preview')
            library_preview.locator('summary').tap()
            expect(library_preview.locator('pre')).to_be_visible()
            panel.get_by_role('group', name='Practice challenges').get_by_role(
                'button', name='Search Insert Position', exact=True).tap()
            expect(library_preview.locator('pre')).to_be_hidden()
            panel.get_by_role('group', name='Practice challenges').get_by_role(
                'button', name='Contains Duplicate', exact=True).tap()
            expect(library_preview.locator('pre')).to_be_hidden()
            library_preview.locator('summary').tap()
            expect(library_preview.locator('pre')).to_be_visible()
        library_draft = board_state()
        panel.get_by_role('button', name='Back to Code', exact=True).tap(timeout=5000)
        expect(assemble).to_be_focused()
        expect(editor).to_have_value(draft)
    assemble.tap()
    expect(panel.get_by_role('heading', name=b['title'], exact=True)).to_be_visible()
    expect(panel.locator('[data-pp-city-job]')).to_have_count(0)
    expect(panel.get_by_role('group', name='Practice challenges')).to_have_count(0)
    if id == 'contains-duplicate':
        expect(panel.locator('details.pp-preview pre')).to_be_hidden()
        print('Live assembled Python preview: different Library boards and same-ID mission start closed: OK', flush=True)
    before=snapshot()
    assert before['current']==id and before['typed']==draft, before
    assert not before['pass'] and before['firstCount']==0 and not before['origin'] and id not in before['solved'], before

    reward_brief = panel.locator('[data-pp-mission-reward]')
    reward_label = b.get('reward_label')
    if reward_label:
        expect(reward_brief, 'The same Assemble mission should name its real City resource').to_have_text(
            f'First pass can earn {reward_label} for your city.', timeout=3500)
        expect(reward_brief).to_be_visible()
        bounds = reward_brief.bounding_box()
        assert bounds['x'] >= 0 and bounds['x'] + bounds['width'] <= b['width'], bounds
        assert bounds['height'] <= 72, bounds
        assert before == before_shortcut, 'Opening Assemble must not change reward or mission state'
        if out:
            page.screenshot(path=str(out/f'assemble-reward-{id}-before.png'), animations='disabled')

    if 'objective_audit_resource' in b:
        # These solves may also complete an active learning objective.
        # Observe both events so this separate bonus cannot hide a duplicate mission payout.
        page.evaluate("""() => {
          const amounts = {objectives: [], refunds: []};
          window.advancedRewardAudit = amounts;
          Codeopolis.events.on('learning-objective:completed', ({objective}) => {
            if (objective.reward?.resource) amounts.objectives.push({
              id: objective.id, resource: objective.reward.resourceId, amount: objective.reward.resource
            });
          });
          Codeopolis.events.on('learning:resources-refunded', ({resources, source}) => {
            if (source === 'learning-objective') amounts.refunds.push(resources);
          });
        }""")

    order=list(b['order'])
    swap = b.get('swap')
    if swap:
        first, second = (order.index(part) for part in swap)
        assert second == first + 1
        order[first], order[second] = order[second], order[first]
    if from_library:
        assert not board_state(), 'The library draft is not a scored attempt'
    add_pieces(order)
    if id == 'three-sum':
        piece='skip-repeat'
        panel.locator(f'[data-pp-piece="{piece}"]').tap()
        panel.get_by_role('button',name='Unindent',exact=True).tap()
        assert dict(board_state())[piece]==1
    assert [p[0] for p in board_state()]==order
    if id == 'product-except-self':
        panel.get_by_text('View assembled Python',exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_contain_text('out[i] = prefix')
        expect(source).to_contain_text('out[i] *= suffix')
        expect(source).not_to_contain_text('/')
    if id == 'largest-rectangle':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_be_visible()
        for line in ('stack = []', 'for right, height in enumerate(heights + [0]):',
                     'while stack and stack[-1][1] > height:', 'start, top = stack.pop()',
                     'best = max(best, top * (right - start))', 'stack.append((start, height))'):
            expect(source).to_contain_text(line)
    if id == 'min-window':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('if not t:', 'need[ch] = need.get(ch, 0) + 1',
                     'if have[ch] == need.get(ch):', 'while met == len(need):',
                     'start, stop = left, right + 1',
                     'if have[old] == need.get(old):', 'met -= 1',
                     'have[old] -= 1', 'return s[start:stop]'):
            expect(source).to_contain_text(line)
        baseline = source.text_content()
        best = panel.locator('[data-pp-piece="best"]')
        best.scroll_into_view_if_needed()
        scroll_before = tab.evaluate('el => el.scrollTop')
        best.tap()
        assert source.is_visible(), 'Selecting a placed tile must keep assembled Python open'
        assert source.text_content() == baseline, 'Selecting a tile must not rewrite Python'
        expect(best).to_be_focused()
        if scroll_before > 0:
            assert tab.evaluate('el => el.scrollTop') > 0, 'Selecting a tile must not jump back to the top'

        indent_action = panel.get_by_role('button', name='Indent', exact=True)
        indent_action.tap()
        expect(source).to_be_visible()
        assert '                size = right - left + 1' in source.text_content().splitlines()
        assert '            size = right - left + 1' in baseline.splitlines()
        expect(indent_action).to_be_focused()

        undo = panel.get_by_role('button', name='Undo', exact=True)
        undo.tap()
        expect(source).to_be_visible()
        assert source.text_content() == baseline
        expect(undo).to_be_focused()

        best.tap()
        move = panel.get_by_role('button', name='Move down', exact=True)
        move.tap()
        expect(source).to_be_visible()
        assert source.text_content() != baseline
        expect(move).to_be_focused()
        undo.tap()
        expect(source).to_be_visible()
        assert source.text_content() == baseline

        panel.locator('[data-pp-piece="finish"]').tap()
        panel.get_by_role('button', name='Remove', exact=True).tap()
        expect(source).to_be_visible()
        expect(source).not_to_contain_text('return s[start:stop]')
        panel.locator('[data-pp-tile="finish"]').tap()
        panel.get_by_role('button', name='Add to end', exact=True).tap()
        expect(source).to_be_visible()
        assert source.text_content() == baseline

        summary = panel.locator('details.pp-preview summary')
        assert summary.bounding_box()['height'] >= 44
        summary.press('Space')
        expect(source).to_be_hidden()
        best.tap()
        expect(source).to_be_hidden()
        summary.tap()
        expect(source).to_be_visible()
        assert source.text_content() == baseline
        page.wait_for_function("""() => {
          const source = document.querySelector('#challengeTab details.pp-preview[open] > pre');
          return source && source.offsetHeight > 44;
        }""")
        if out:
            source.scroll_into_view_if_needed()
            page.screenshot(path=str(out/'assemble-live-preview-320x390.png'), animations='disabled')

        page.evaluate('''()=>{
          const trace=window.__writeReturnTrace=[];
          const snap=(kind,e)=>{const tab=document.querySelector('#challengeTab'),ed=tab?.querySelector('#editor'),board=tab?.querySelector('[data-phone-practice]');
            trace.push({kind,event:e&&[e.type,e.target?.outerHTML?.slice(0,180),e.isTrusted,e.pointerType],
              active:document.activeElement?.outerHTML.slice(0,180),focused:ed===document.activeElement,boardHidden:board?.hidden,view:document.querySelector('#codeopolisIonicShell')?.dataset.view});
            if(trace.length>50)trace.shift();};
          const controller=new AbortController();for(const type of ['pointerdown','pointerup','click','focusin','focusout'])document.addEventListener(type,e=>snap(type,e),{capture:true,signal:controller.signal});
          const observer=new MutationObserver(()=>snap('mutation'));observer.observe(document.querySelector('#challengeTab'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class']});
          window.__stopWriteReturnTrace=()=>{controller.abort();observer.disconnect()};
        }''')
        panel.get_by_role('button', name='Write Python', exact=True).tap()
        try:
            expect(panel).not_to_be_visible()
            expect(editor).to_be_focused()
            expect(editor).to_have_value(draft)
        except Exception:
            print('Write Python focus diagnostic:',page.evaluate('()=>window.__writeReturnTrace'),flush=True)
            raise
        finally:
            page.evaluate('()=>window.__stopWriteReturnTrace?.()')
        assemble.tap()
        expect(source).to_be_hidden()
        summary.tap()
        expect(source).to_be_visible()

        learn = shell.locator('ion-tab-button[data-tab="learning"]')
        playlist = shell.locator('#learningTab select.learning-select')
        playlist_card = shell.locator('#learningTab .learning-card').filter(has=page.locator('select.learning-select'))
        learn.tap()
        playlist.select_option('foundations')
        playlist_card.get_by_role('button', name='Two Sum', exact=True).tap()
        assemble.tap()
        expect(panel.locator('details.pp-preview summary')).to_be_visible()
        expect(source).to_be_hidden()

        learn.tap()
        playlist.select_option(b['playlist'])
        playlist_card.get_by_role('button', name=b['title'], exact=True).tap()
        expect(editor).to_have_value(draft)
        assemble.tap()
        expect(source).to_be_hidden()
        assert [p[0] for p in board_state()] == order
        print('Live assembled Python preview 320×390 reduced motion: select, indent, move, remove, add, Undo, focus, close and mission isolation: OK', flush=True)
    if id == 'character-replacement':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('counts = {}', 'for right, ch in enumerate(s):',
                     'counts[ch] = counts.get(ch, 0) + 1', 'most_seen = max(most_seen, counts[ch])',
                     'while right - left + 1 - most_seen > k:', 'counts[s[left]] -= 1',
                     'left += 1', 'return best'):
            expect(source).to_contain_text(line)
    if id == 'container-water':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('while left < right:', 'shorter = min(height[left], height[right])',
                     'area = (right - left) * shorter', 'best = max(best, area)',
                     'if height[left] < height[right]:', 'right -= 1', 'return best'):
            expect(source).to_contain_text(line)
    if id == 'combination-sum':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_have_text("def combination_sum(candidates, target):\n    out, path = [], []\n    def dfs(i, remaining):\n        if remaining == 0:\n            out.append(path[:])\n            return\n        if i == len(candidates) or remaining < 0:\n            return\n        value = candidates[i]\n        path.append(value)\n        dfs(i, remaining - value)\n        path.pop()\n        dfs(i + 1, remaining)\n    dfs(0, target)\n    return out\n")
        expect(source).to_be_visible()
    if id == 'subsets':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_have_text("def subsets(nums):\n    out = [[]]\n    for value in nums:\n        with_value = [part + [value] for part in out]\n        out.extend(with_value)\n    return out\n")
        expect(source).to_be_visible()
    if id == 'lca-bst':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_have_text("def lowest_common_ancestor(root, p, q):\n    while root is not None:\n        if p.val < root.val and q.val < root.val:\n            root = root.left\n        elif p.val > root.val and q.val > root.val:\n            root = root.right\n        else:\n            return root\n")
        expect(source).to_be_visible()
    if id == 'kth-smallest-bst':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_have_text(
            'def kth_smallest(root, k):\n'
            '    stack = []\n'
            '    while True:\n'
            '        while root is not None:\n'
            '            stack.append(root)\n'
            '            root = root.left\n'
            '        root = stack.pop()\n'
            '        k -= 1\n'
            '        if k == 0:\n'
            '            return root.val\n'
            '        root = root.right\n'
        )
        expect(source).to_be_visible()
    if id == 'validate-bst':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_have_text(
            'def is_valid_bst(root):\n'
            '    def valid(node, lo, hi):\n'
            '        if node is None:\n'
            '            return True\n'
            '        if lo is not None and node.val <= lo:\n'
            '            return False\n'
            '        if hi is not None and node.val >= hi:\n'
            '            return False\n'
            '        if not valid(node.left, lo, node.val):\n'
            '            return False\n'
            '        return valid(node.right, node.val, hi)\n'
            '    return valid(root, None, None)\n'
        )
        expect(source).to_be_visible()
    if id == 'level-order':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        level_source = (
            'def level_order(root):\n'
            '    from collections import deque\n'
            '    if root is None:\n'
            '        return []\n'
            '    queue = deque([root])\n'
            '    levels = []\n'
            '    while queue:\n'
            '        level = []\n'
            '        for _ in range(len(queue)):\n'
            '            node = queue.popleft()\n'
            '            level.append(node.val)\n'
            '            if node.left is not None:\n'
            '                queue.append(node.left)\n'
            '            if node.right is not None:\n'
            '                queue.append(node.right)\n'
            '        levels.append(level)\n'
            '    return levels\n'
        )
        expect(source).to_have_text(level_source)
        expect(source).to_be_visible()
    if id == 'same-tree':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_have_text(
            'def is_same_tree(p, q):\n'
            '    if p is None or q is None:\n'
            '        return p is q\n'
            '    if p.val != q.val:\n'
            '        return False\n'
            '    left_matches = is_same_tree(p.left, q.left)\n'
            '    right_matches = is_same_tree(p.right, q.right)\n'
            '    return left_matches and right_matches')
        expect(source).to_be_visible()
    if id == 'max-depth-tree':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_have_text(
            'def max_depth(root):\n'
            '    if root is None:\n'
            '        return 0\n'
            '    left_depth = max_depth(root.left)\n'
            '    right_depth = max_depth(root.right)\n'
            '    return 1 + max(left_depth, right_depth)')
        expect(source).to_be_visible()
    if id == 'invert-tree':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_have_text(
            'def invert_tree(root):\n'
            '    if root is None:\n'
            '        return None\n'
            '    new_left = invert_tree(root.right)\n'
            '    new_right = invert_tree(root.left)\n'
            '    root.left, root.right = new_left, new_right\n'
            '    return root')
        expect(source).to_be_visible()
    if id == 'redundant-connection':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_be_visible()
        for line in ('parent = list(range(len(edges) + 1))', 'sizes = [1] * len(parent)',
                     'def find(node):', 'while node != parent[node]:', 'node = parent[node]',
                     'return node', 'for a, b in edges:', 'ra, rb = find(a), find(b)',
                     'if ra == rb:', 'return [a, b]', 'if sizes[ra] < sizes[rb]:',
                     'parent[rb] = ra', 'sizes[ra] += sizes[rb]'):
            expect(source).to_contain_text(line)
    if id == 'min-path-sum':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_be_visible()
        for line in ('costs = [float("inf")] * len(grid[0])', 'costs[0] = 0',
                     'for row in grid:', 'for col, weight in enumerate(row):',
                     'above = costs[col]', 'left = costs[col - 1] if col else float("inf")',
                     'costs[col] = weight + min(above, left)', 'return costs[-1]'):
            expect(source).to_contain_text(line)
    if id == 'connected-components':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_be_visible()
        for line in ('graph = [[] for _ in range(n)]', 'graph[a].append(b)', 'graph[b].append(a)',
                     'seen = set()', 'for start in range(n):', 'count += 1', 'stack = [start]',
                     'node = stack.pop()', 'seen.add(neighbor)', 'stack.append(neighbor)', 'return count'):
            expect(source).to_contain_text(line)
    if id == 'valid-palindrome':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_be_visible()
        for line in ('left, right = 0, len(s) - 1', 'while left < right:',
                     'not s[left].isalnum()', 'not s[right].isalnum()',
                     'if s[left].lower() != s[right].lower():', 'return False',
                     'left += 1', 'right -= 1', 'return True'):
            expect(source).to_contain_text(line)
        expect(source).not_to_contain_text('.isalpha()')
    if id == 'find-min-rotated':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_be_visible()
        for line in ('left, right = 0, len(nums) - 1', 'while left < right:',
                     'mid = (left + right) // 2', 'if nums[mid] > nums[right]:',
                     'left = mid + 1', 'right = mid', 'return nums[left]'):
            expect(source).to_contain_text(line)
        expect(source).not_to_contain_text('right = mid - 1')
    if id == 'search-rotated':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('while lo <= hi:', 'if nums[mid] == target:', 'if nums[lo] <= nums[mid]:',
                     'if nums[lo] <= target < nums[mid]:', 'if nums[mid] < target <= nums[hi]:', 'return -1'):
            expect(source).to_contain_text(line)
    if id == 'group-anagrams':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('groups = {}', 'for word in strs:', 'key = tuple(sorted(word))',
                     'groups.setdefault(key, []).append(word)', 'return list(groups.values())'):
            expect(source).to_contain_text(line)
    if id == 'jump-game':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('farthest = 0', 'for i, step in enumerate(nums):', 'if i > farthest:',
                     'farthest = max(farthest, i + step)', 'if farthest >= last:'):
            expect(source).to_contain_text(line)
    if id == 'partition-subset':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('if total % 2:', 'target = total // 2', 'reachable = {0}',
                     'subtotal + value for subtotal in reachable',
                     'if subtotal + value <= target', 'reachable |= new_totals', 'return target in reachable'):
            expect(source).to_contain_text(line)
    if id == 'lis':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('from bisect import bisect_left', 'i = bisect_left(tails, value)',
                     'tails.append(value)', 'tails[i] = value', 'return len(tails)'):
            expect(source).to_contain_text(line)
    if id == 'unique-paths':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('row = [1] * n', 'for col in range(1, n):',
                     'row[col] += row[col - 1]', 'return row[-1]'):
            expect(source).to_contain_text(line)
    if id == 'decode-ways':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('if s[i] != "0":', 'pair = int(s[i - 1:i + 1])',
                     'if 10 <= pair <= 26:', 'two_back, prev = prev, ways'):
            expect(source).to_contain_text(line)
    if id == 'house-robber':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('take = two_back + amount', 'skip = prev',
                     'best_here = max(skip, take)', 'two_back, prev = prev, best_here'):
            expect(source).to_contain_text(line)
    if id == 'word-search':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('if i == len(word):', 'path.add((r, c))',
                     'dfs(r + dr, c + dc, i + 1)', 'path.remove((r, c))', 'return found'):
            expect(source).to_contain_text(line)
    if id == 'rotting-oranges':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('ready = deque()', 'ready.append((y, x))', 'for _ in range(len(ready)):',
                     'y, x = ready.popleft()', 'grid[row][col] = 2',
                     'ready.append((row, col))', 'return minutes if fresh == 0 else -1'):
            expect(source).to_contain_text(line)
    if id == 'course-schedule':
        panel.get_by_text('View assembled Python', exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        for line in ('from collections import deque', 'course = ready.popleft()',
                     'dependents[prereq].append(course)', 'ready.append(dependent)',
                     'return finished == num_courses'):
            expect(source).to_contain_text(line)
    if id == 'num-islands':
        panel.get_by_text('View assembled Python',exact=True).tap()
        source = panel.locator('details.pp-preview pre')
        expect(source).to_contain_text(re.compile(r'seen\.add\(cell\)\n\s+stack\.append\(cell\)'))
        expect(source).to_contain_text('y, x = stack.pop()')
        for neighbor in ('y - 1, x', 'y + 1, x', 'y, x - 1', 'y, x + 1'):
            expect(source).to_contain_text(f'add_land({neighbor})')
    expect(check).to_be_enabled(timeout=60000)
    panel.get_by_role('button', name='Run examples', exact=True).tap()
    expect(status).to_contain_text('Examples passed',timeout=20000)
    assert snapshot()==before
    if reward_label:
        expect(reward_brief).to_contain_text(f'First pass can earn {reward_label}')
    if 'wrong' not in b:
        check.tap()
        expect(status).to_contain_text('another test failed',timeout=20000)
        expect(status).to_contain_text(b['clue'])
        assert snapshot()==before
        if out:
            status.scroll_into_view_if_needed()
            page.screenshot(path=str(out/f'advanced-assemble-{id}-hidden.png'))
        if id == 'three-sum':
            panel.get_by_role('button',name='Indent',exact=True).tap()
            assert dict(board_state())['skip-repeat']==2
        else:
            assert swap
            panel.locator(f'[data-pp-piece="{swap[0]}"]').tap()
            panel.get_by_role('button',name='Move up',exact=True).tap()
    corrected=board_state()
    assert [p[0] for p in corrected]==list(b['order'])
    check.tap()
    expect(overlay).to_have_class(re.compile(r'\bshow\b'),timeout=20000)
    expect(overlay.locator('.reward-kicker')).to_have_text('ASSISTED SOLVE',timeout=20000)
    expect(overlay.locator('.reward-problem')).to_have_text(b['title'])
    expect(overlay.locator('.reward-problem')).to_have_css('color','rgb(244, 243, 229)')
    accepted=snapshot()
    if id == 'subsets':
        quest=page.locator('#dailyQuest')
        expect(quest.locator('small')).to_contain_text('1/2')
    assert accepted['solved'].count(id)==1 and accepted['xp']==before['xp']+b.get('xp', 100 if from_library else 150), accepted
    reward=accepted['latest']
    if reward_label:
        expect(reward_brief).to_have_text('No new first-solve reward on replay.')
        assert page.evaluate('key => Codeopolis.ConceptResources.RESOURCE_DEFS[key].name',
                             reward['resourceId']) == reward_label, reward
    assert accepted['firstCount']==1 and reward['assisted'] is True and reward['granted']>0, accepted
    if 'objective_audit_resource' in b:
        audit=page.evaluate('() => window.advancedRewardAudit')
        objectives=audit['objectives']
        assert len({row['id'] for row in objectives})==len(objectives), audit
        assert audit['refunds']==[{row['resource']: row['amount']} for row in objectives], audit
        expected=before['resources'].copy()
        for row in objectives:
            expected[row['resource']]+=row['amount']
        assert reward['resourceId']==b['objective_audit_resource'], reward
        expected[reward['resourceId']]+=reward['granted']
        assert accepted['resources']==expected, (accepted, expected, audit)
    else:
        assert accepted['resources'][reward['resourceId']]==before['resources'][reward['resourceId']]+reward['granted'], accepted
    assert len(accepted['pass'])==1 and accepted['pass'][0]['assemblyAssisted'] is True, accepted
    assert all(accepted[k]==before[k] for k in ('typed','origin','cleanMock','transfer','unaided')), accepted
    if out:
        page.screenshot(path=str(out/f'advanced-assemble-{id}-assisted.png'),animations='disabled')
    # Use the surfaced full-size action on a short screen rather than the
    # decorative × in the corner of the card.
    claim=overlay.get_by_role('button', name='See it in your city →', exact=True)
    if claim.count():
        claim.tap()
        expect(shell).to_have_attribute('data-view','city')
        code.tap()
    else:
        overlay.get_by_role('button', name='Return to Codeopolis', exact=True).tap()
    expect(shell).to_have_attribute('data-view','challenge')
    if not panel.is_visible():
        assemble.tap()
    accepted_control=panel.get_by_role('button',name='✓ Solution accepted',exact=True)
    if accepted_control.count():
        expect(accepted_control).to_be_disabled()
        # Explicitly reset the exact verdict without changing saved Python.
        last=panel.locator('[data-pp-piece]').last
        if last.get_attribute('aria-pressed')!='true': last.tap()
        panel.get_by_role('button',name='Remove',exact=True).tap()
        panel.get_by_role('button',name='Undo',exact=True).tap()
    expect(check).to_be_enabled(timeout=60000)
    check.tap()
    expect(status).to_contain_text('All Python tests passed. Replay complete.',timeout=20000)
    if id == 'subsets':
        expect(status).to_contain_text('No Daily Quest credit.')
        expect(quest.locator('small')).to_contain_text('1/2')
    assert snapshot()==accepted
    page.reload(wait_until='domcontentloaded')
    expect(code).to_be_visible(timeout=25000)
    code.tap()
    if not panel.is_visible():
        expect(editor).to_have_value(draft)
        assemble.tap()
    expect(check).to_be_enabled(timeout=60000)
    assert board_state()==corrected and snapshot()==accepted
    # Code retains its independent editor while the restored board is open.
    # Check its saved value without summoning the OS keyboard again; the
    # dedicated phone-editor tests still cover the Write Python touch path.
    expect(editor).to_have_value(draft)
    if id == 'level-order':
        panel.get_by_role('button', name='Write Python', exact=True).tap()
        expect(editor).to_have_value(draft)
        assemble.tap()
        panel.get_by_role('button', name='Use assembled Python', exact=True).tap()
        panel.get_by_role('button', name='Replace typed draft', exact=True).tap()
        expect(editor).to_have_value(level_source)
        transferred = snapshot()
        expected_transfer = {**accepted, 'typed': level_source}
        assert transferred == expected_transfer, {key: (expected_transfer[key], transferred[key])
                                                 for key in transferred if transferred[key] != expected_transfer[key]}
    if reward_label:
        expect(reward_brief).to_have_text('No new first-solve reward on replay.')
        print(f'Assemble City reward {id} 320×390: names {reward_label}, matches the real payout, no new first reward after replay and reload: OK', flush=True)
    if from_library:
        assert page.evaluate("""id => JSON.parse(localStorage.getItem('codeopolis.phonePractice.draft.'+id)).order""", id) == [
            row[0] for row in library_draft], 'Solving the Code job overwrote the Library draft'
        print(f'Library-origin Assemble {id} {b["width"]}×{b["height"]}: real typed hidden rejection, same-ID non-paying library, one assisted Code reward, free repeat and separate drafts: OK', flush=True)
        context.close()
        return
    if id == 'subsets':
        panel.get_by_role('button', name='Write Python', exact=True).tap()
        expect(editor).to_be_visible()
        editor.fill('def subsets(nums):\n    out = [[]]\n    for value in nums:\n        out += [part + [value] for part in out]\n    return out\n')
        repeat_submit=tab.get_by_role('button',name='Re-submit',exact=True)
        expect(repeat_submit).to_be_enabled(timeout=60000)
        repeat_submit.tap()
        page.wait_for_function('() => state.daily.progress === 2 && state.daily.completed', timeout=20000)
        expect(quest.locator('small')).to_contain_text('2/2')
        expect(quest.locator('small')).to_contain_text('+150')
        print('Daily Quest ordinary 320×390: first Assemble 1/2, assisted replay uncredited, typed replay 2/2 and completion reward shown: OK', flush=True)
    if id == 'product-except-self':
        print(f'Advanced ordinary Assemble {id} {b["width"]}×{b["height"]}: typed examples pass and two-zero hidden reject, division-free board, one real assisted reward, replay and both drafts after reload: OK',flush=True)
    else:
        proof = b.get('proof', 'saved prerequisites only, Learn tap, public pass and hidden rejection, one real assisted reward, both drafts after reload')
        print(f'Advanced ordinary Assemble {id} {b["width"]}×{b["height"]}: {proof}: OK',flush=True)
    context.close()


def ordinary_cases(part=None):
    # Each run() owns a fresh browser context and normal persisted prerequisites.
    # Distribute every fourth case to a second shard, including future boards;
    # the default command keeps the full sequence for local debugging.
    if part not in (None, 1, 2):
        raise ValueError('ordinary Assemble part must be 1 or 2')
    cases=[(name,None) for index,name in enumerate(BOARDS)
           if part is None or (index % 4 == 0) == (part == 2)]
    if part != 2:
        cases.append(('min-subarray-len',(390,500)))
    return cases


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',required=True)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--library',action='store_true',help='Exercise the shared Library/Code boards')
    parser.add_argument('--ordinary-part',type=int,choices=(1,2),help='Run one non-overlapping subset of the ordinary Code boards')
    args=parser.parse_args()
    if args.library and args.ordinary_part is not None:
        parser.error('--library and --ordinary-part are mutually exclusive')
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch()
        if args.library:
            for id in LIBRARY:
                run(browser,args.url,id,args.out)
        else:
            for id,size in ordinary_cases(args.ordinary_part):
                out=args.out
                if size is not None:
                    out=out/'min-subarray-390'
                    out.mkdir(parents=True,exist_ok=True)
                run(browser,args.url,id,out,size=size)
        browser.close()


if __name__ == '__main__':
    main()
