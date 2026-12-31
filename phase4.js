// Phase 4: adaptive learning layer for Codeopolis.
// This file intentionally extends the Phase 3 game instead of replacing app.js.

const PHASE4_CHALLENGES=[
{id:'contains-duplicate',title:'Contains Duplicate',diff:'Easy',pattern:'Hash Set',district:'hash',fn:'contains_duplicate',money:120,rp:18,prompt:'Return True if any value appears at least twice in nums.',starter:'def contains_duplicate(nums):\n    pass',hint:'A set can tell you whether a value has already appeared.',lesson:'Sets are ideal when you only care whether something has been seen.',complexity:'O(n) time · O(n) space',public:[["([1,2,3,1],)",'True'],["([1,2,3,4],)",'False']],hidden:[["([],)",'False'],["([1,1],)",'True']],phase4:true,companies:['Foundations','Amazon-style'],solution:'def contains_duplicate(nums):\n    return len(nums) != len(set(nums))'},
{id:'group-anagrams',title:'Group Anagrams',diff:'Medium',pattern:'Hash Map',district:'hash',fn:'group_anagrams',money:260,rp:45,prompt:'Group words that have the same letters with the same counts. The order of the groups and of the words in each group does not matter.',starter:'def group_anagrams(strs):\n    pass',hint:'Use the sorted letters as a dictionary key, so words with the same letters in a different order go in one group.',lesson:'One dictionary key represents each group. Sorting keeps every repeated letter, which a set of letters would lose.',complexity:'O(n · k log k) with sorting signatures',normalize:'groups',public:[["(['eat','tea','tan','ate','nat','bat'],)","[['eat','tea','ate'],['tan','nat'],['bat']]"],["([''],)","[['']]" ]],hidden:[["([],)",'[]'],["(['a'],)","[['a']]"],["(['abb','aab','bab'],)","[['abb','bab'],['aab']]"]],phase4:true,companies:['Meta-style','Foundations'],solution:'def group_anagrams(strs):\n    groups = {}\n    for s in strs:\n        key = tuple(sorted(s))\n        groups.setdefault(key, []).append(s)\n    return list(groups.values())'},
{id:'top-k-frequent',title:'Top K Frequent Elements',diff:'Medium',pattern:'Bucket / Hash Map',district:'hash',fn:'top_k_frequent',money:280,rp:50,prompt:'Return the k most frequent values.',starter:'def top_k_frequent(nums, k):\n    pass',hint:'Count frequencies, then use buckets indexed by frequency.',lesson:'Frequency buckets can avoid sorting every item.',complexity:'O(n) target time',normalize:'unordered',public:[["([1,1,1,2,2,3], 2)",'[1,2]'],["([1], 1)",'[1]']],hidden:[["([4,4,4,5,5,6,6,6,6], 2)",'[4,6]']],phase4:true,companies:['Meta-style','Amazon-style'],solution:'def top_k_frequent(nums, k):\n    counts = {}\n    for n in nums:\n        counts[n] = counts.get(n, 0) + 1\n    buckets = [[] for _ in range(len(nums)+1)]\n    for n, count in counts.items():\n        buckets[count].append(n)\n    out=[]\n    for count in range(len(buckets)-1,0,-1):\n        for n in buckets[count]:\n            out.append(n)\n            if len(out)==k:\n                return out'},
{id:'product-except-self',title:'Product of Array Except Self',diff:'Medium',pattern:'Prefix / Suffix',district:'arrays',fn:'product_except_self',money:280,rp:48,prompt:'Return an array where output[i] is the product of every nums value except nums[i], without division.',starter:'def product_except_self(nums):\n    pass',hint:'Write prefix products into the result, then multiply by a running suffix product.',lesson:'Prefix and suffix accumulators remove the need for repeated work.',complexity:'O(n) time · O(1) extra output-excluded space',public:[["([1,2,3,4],)",'[24,12,8,6]'],["([-1,1,0,-3,3],)",'[0,0,9,0,0]']],hidden:[["([2,3],)",'[3,2]'],["([0,4,0],)",'[0,0,0]'],["([7],)",'[1]'],["([-2,-2,-2],)",'[4,4,4]']],phase4:true,companies:['Google-style','Foundations'],solution:'def product_except_self(nums):\n    out=[1]*len(nums)\n    prefix=1\n    for i in range(len(nums)):\n        out[i]=prefix\n        prefix*=nums[i]\n    suffix=1\n    for i in range(len(nums)-1,-1,-1):\n        out[i]*=suffix\n        suffix*=nums[i]\n    return out'},
{id:'valid-palindrome',title:'Valid Palindrome',diff:'Easy',pattern:'Two Pointers',district:'arrays',fn:'is_palindrome',money:130,rp:20,prompt:'Return True if a string is a palindrome after ignoring non-alphanumeric characters and case.',starter:'def is_palindrome(s):\n    pass',hint:'Move left/right pointers inward, skipping characters you should ignore.',lesson:'Two pointers are especially natural when symmetry matters.',complexity:'O(n) time · O(1) space',public:[["('A man, a plan, a canal: Panama',)",'True'],["('race a car',)",'False']],hidden:[["(' ',)",'True'],["('0P',)",'False']],phase4:true,companies:['Foundations'],solution:'def is_palindrome(s):\n    l, r = 0, len(s)-1\n    while l < r:\n        while l < r and not s[l].isalnum(): l += 1\n        while l < r and not s[r].isalnum(): r -= 1\n        if s[l].lower() != s[r].lower(): return False\n        l += 1; r -= 1\n    return True'},
{id:'container-water',title:'Container With Most Water',diff:'Medium',pattern:'Two Pointers',district:'arrays',fn:'max_area',money:300,rp:52,prompt:'Each height is a vertical wall, one unit apart from its neighbors. Return the largest area between two walls: their distance times the shorter height.',starter:'def max_area(height):\n    pass',hint:'The shorter wall limits area, so move that pointer inward.',lesson:'A greedy pointer move can eliminate candidates that cannot beat the current pair.',complexity:'O(n) time · O(1) space',public:[["([1,8,6,2,5,4,8,3,7],)",'49'],["([1,1],)",'1']],hidden:[["([4,3,2,1,4],)",'16'],["([5,4,3,2,1],)",'6']],phase4:true,companies:['Meta-style','Google-style'],solution:'def max_area(height):\n    l,r=0,len(height)-1\n    best=0\n    while l<r:\n        best=max(best,(r-l)*min(height[l],height[r]))\n        if height[l] < height[r]: l += 1\n        else: r -= 1\n    return best'},
{id:'character-replacement',title:'Longest Repeating Character Replacement',diff:'Medium',pattern:'Sliding Window',district:'arrays',fn:'character_replacement',money:310,rp:55,prompt:'Return the length of the longest contiguous substring you can make all one letter with at most k replacements.',starter:'def character_replacement(s, k):\n    pass',hint:'Count letters as the window grows and drops from the left. The highest count seen so far works as a bound for finding the longest length.',lesson:'For any window, its length minus its most frequent letter count is the number of replacements needed.',complexity:'O(n) time',public:[["('ABAB', 2)",'4'],["('AABABBA', 1)",'4']],hidden:[["('', 2)",'0'],["('AAAA', 0)",'4'],["('AABBB', 1)",'4']],phase4:true,companies:['Meta-style'],solution:'def character_replacement(s, k):\n    counts={}\n    left=best=maxf=0\n    for right,ch in enumerate(s):\n        counts[ch]=counts.get(ch,0)+1\n        maxf=max(maxf,counts[ch])\n        while right-left+1-maxf > k:\n            counts[s[left]]-=1\n            left+=1\n        best=max(best,right-left+1)\n    return best'},
{id:'min-window',title:'Minimum Window Substring',diff:'Hard',pattern:'Sliding Window',district:'arrays',fn:'min_window',money:520,rp:100,prompt:'Return the shortest substring of s containing every letter in t, including repeats. Return an empty string if there is none.',starter:'def min_window(s, t):\n    pass',hint:'Track what t needs and what the window has. Save and shrink only when every required count is met.',lesson:'Advanced sliding windows often track how many constraints are currently satisfied.',complexity:'O(|s| + |t|) time',public:[["('ADOBECODEBANC', 'ABC')","'BANC'"],["('a','a')","'a'"]],hidden:[["('a','aa')","''"],["('aa','aa')","'aa'"],["('ABBCBA', 'AABC')","'ABBCBA'"]],phase4:true,companies:['Google-style','Meta-style'],solution:'def min_window(s, t):\n    if not t: return ""\n    need={}\n    for ch in t: need[ch]=need.get(ch,0)+1\n    have={}; formed=0; required=len(need)\n    left=0; best=(float("inf"),0,0)\n    for right,ch in enumerate(s):\n        have[ch]=have.get(ch,0)+1\n        if ch in need and have[ch]==need[ch]: formed+=1\n        while formed==required:\n            if right-left+1 < best[0]: best=(right-left+1,left,right)\n            c=s[left]; have[c]-=1\n            if c in need and have[c] < need[c]: formed-=1\n            left+=1\n    return "" if best[0]==float("inf") else s[best[1]:best[2]+1]'},
{id:'daily-temperatures',title:'Daily Temperatures',diff:'Medium',pattern:'Monotonic Stack',district:'structures',fn:'daily_temperatures',money:300,rp:55,prompt:'For each day, return how many days until a warmer temperature, or 0.',starter:'def daily_temperatures(temperatures):\n    pass',hint:'Keep indices in a stack whose temperatures are monotonically decreasing.',lesson:'Monotonic stacks efficiently answer nearest-greater-element questions.',complexity:'O(n) time · O(n) space',public:[["([73,74,75,71,69,72,76,73],)",'[1,1,4,2,1,1,0,0]'],["([30,40,50,60],)",'[1,1,1,0]']],hidden:[["([30,60,90],)",'[1,1,0]'],["([73,72,73,75],)",'[3,1,1,0]']],phase4:true,companies:['Amazon-style','Foundations'],solution:'def daily_temperatures(temperatures):\n    out=[0]*len(temperatures); stack=[]\n    for i,t in enumerate(temperatures):\n        while stack and temperatures[stack[-1]] < t:\n            j=stack.pop(); out[j]=i-j\n        stack.append(i)\n    return out'},
{id:'largest-rectangle',title:'Largest Rectangle in Histogram',diff:'Hard',pattern:'Monotonic Stack',district:'structures',fn:'largest_rectangle_area',money:540,rp:105,prompt:'Return the largest rectangle area in a histogram.',starter:'def largest_rectangle_area(heights):\n    pass',hint:'Use a monotonic increasing stack of (start_index, height).',lesson:'When a monotonic condition breaks, the stack tells you exactly which spans are now finalized.',complexity:'O(n) time',public:[["([2,1,5,6,2,3],)",'10'],["([2,4],)",'4']],hidden:[["([],)",'0'],["([1],)",'1'],["([2,1,2],)",'3'],["([2,4,4],)",'8']],phase4:true,companies:['Google-style'],solution:'def largest_rectangle_area(heights):\n    stack=[]; best=0\n    for i,h in enumerate(heights+[0]):\n        start=i\n        while stack and stack[-1][1] > h:\n            idx,height=stack.pop(); best=max(best,height*(i-idx)); start=idx\n        stack.append((start,h))\n    return best'},
{id:'search-rotated',title:'Search in Rotated Sorted Array',diff:'Medium',pattern:'Binary Search',district:'search',fn:'search_rotated',money:320,rp:58,prompt:'Given a rotated sorted array of distinct numbers, return the target’s index in this array, or -1 if it is missing.',starter:'def search_rotated(nums, target):\n    pass',hint:'At every midpoint, at least one half is still normally sorted.',lesson:'Binary search works whenever each comparison lets you discard a guaranteed region.',complexity:'O(log n) time',public:[["([4,5,6,7,0,1,2], 0)",'4'],["([4,5,6,7,0,1,2], 3)",'-1']],hidden:[["([1], 0)",'-1'],["([1],1)",'0'],["([6,7,0,1,2,3,4,5], 7)",'1']],phase4:true,companies:['Meta-style','Google-style'],solution:'def search_rotated(nums, target):\n    l,r=0,len(nums)-1\n    while l<=r:\n        m=(l+r)//2\n        if nums[m]==target: return m\n        if nums[l] <= nums[m]:\n            if nums[l] <= target < nums[m]: r=m-1\n            else: l=m+1\n        else:\n            if nums[m] < target <= nums[r]: l=m+1\n            else: r=m-1\n    return -1'},
{id:'find-min-rotated',title:'Find Minimum in Rotated Sorted Array',diff:'Medium',pattern:'Binary Search',district:'search',fn:'find_min',money:300,rp:54,prompt:'Return the minimum value in a rotated sorted array of unique values.',starter:'def find_min(nums):\n    pass',hint:'Compare the midpoint to the right edge to decide which side contains the rotation.',lesson:'Binary search can target structural boundaries, not just exact values.',complexity:'O(log n) time',public:[["([3,4,5,1,2],)",'1'],["([4,5,6,7,0,1,2],)",'0']],hidden:[["([11,13,15,17],)",'11'],["([5,6,1,2,3],)",'1']],phase4:true,companies:['Foundations'],solution:'def find_min(nums):\n    l,r=0,len(nums)-1\n    while l<r:\n        m=(l+r)//2\n        if nums[m] > nums[r]: l=m+1\n        else: r=m\n    return nums[l]'},
{id:'merge-intervals',title:'Merge Intervals',diff:'Medium',pattern:'Intervals',district:'arrays',fn:'merge_intervals',money:310,rp:56,prompt:'Merge all overlapping intervals and return the merged list.',starter:'def merge_intervals(intervals):\n    pass',hint:'Sort by start time, then compare each interval to the most recently merged interval.',lesson:'Sorting often converts global overlap problems into a single linear scan.',complexity:'O(n log n) time',normalize:'intervals',public:[["([[1,3],[2,6],[8,10],[15,18]],)",'[[1,6],[8,10],[15,18]]'],["([[1,4],[4,5]],)",'[[1,5]]']],hidden:[["([],)",'[]'],["([[1,4],[0,4]],)",'[[0,4]]']],phase4:true,companies:['Amazon-style','Foundations'],solution:'def merge_intervals(intervals):\n    intervals=sorted(intervals)\n    out=[]\n    for start,end in intervals:\n        if not out or start > out[-1][1]: out.append([start,end])\n        else: out[-1][1]=max(out[-1][1],end)\n    return out'},
{id:'meeting-rooms',title:'Meeting Rooms',diff:'Easy',pattern:'Intervals',district:'arrays',fn:'can_attend_meetings',money:160,rp:25,prompt:'Return True if a person can attend every meeting without overlap. One meeting may start exactly when another ends.',starter:'def can_attend_meetings(intervals):\n    pass',hint:'Sort intervals by start and compare adjacent meetings.',lesson:'Once intervals are ordered, many overlap checks become local.',complexity:'O(n log n) time',public:[["([[0,30],[5,10],[15,20]],)",'False'],["([[7,10],[2,4]],)",'True']],hidden:[["([],)",'True'],["([[2,5],[0,2]],)",'True'],["([[3,6],[1,4]],)",'False'],["([[4,7]],)",'True']],phase4:true,companies:['Amazon-style'],solution:'def can_attend_meetings(intervals):\n    intervals=sorted(intervals)\n    return all(intervals[i-1][1] <= intervals[i][0] for i in range(1,len(intervals)))'},
{id:'house-robber',title:'House Robber',diff:'Medium',pattern:'Dynamic Programming',district:'dp',fn:'rob',money:300,rp:58,prompt:'Return the maximum amount you can rob without robbing adjacent houses.',starter:'def rob(nums):\n    pass',hint:'At each house choose between skipping it or adding it to the best result from two houses back.',lesson:'Many DP problems reduce to a tiny rolling state.',complexity:'O(n) time · O(1) space',public:[["([1,2,3,1],)",'4'],["([2,7,9,3,1],)",'12']],hidden:[["([],)",'0'],["([5],)",'5']],phase4:true,companies:['Foundations','Amazon-style'],solution:'def rob(nums):\n    prev2=prev1=0\n    for n in nums:\n        prev2,prev1=prev1,max(prev1,prev2+n)\n    return prev1'},
{id:'decode-ways',title:'Decode Ways',diff:'Medium',pattern:'Dynamic Programming',district:'dp',fn:'num_decodings',money:330,rp:62,prompt:'Digits map 1→A through 26→Z. Return the number of valid decodings.',starter:'def num_decodings(s):\n    pass',hint:'A position may extend a valid one-digit decode and sometimes a valid two-digit decode.',lesson:'DP often counts paths through a constrained state graph.',complexity:'O(n) time · O(1) space',public:[["('12',)",'2'],["('226',)",'3']],hidden:[["('06',)",'0'],["('1',)",'1'],["('230',)",'0']],phase4:true,companies:['Google-style'],solution:'def num_decodings(s):\n    if not s or s[0]=="0": return 0\n    two,one=1,1\n    for i in range(1,len(s)):\n        cur=0\n        if s[i] != "0": cur += one\n        if 10 <= int(s[i-1:i+1]) <= 26: cur += two\n        two,one=one,cur\n    return one'},
{id:'lis',title:'Longest Increasing Subsequence',diff:'Medium',pattern:'Dynamic Programming / Binary Search',district:'dp',fn:'length_of_lis',money:360,rp:68,prompt:'Return the length of the longest strictly increasing subsequence.',starter:'def length_of_lis(nums):\n    pass',hint:'For the O(n log n) version, maintain the smallest possible tail for each subsequence length.',lesson:'The tails array compresses many candidate subsequences into only the information future values need.',complexity:'O(n log n) target',public:[["([10,9,2,5,3,7,101,18],)",'4'],["([0,1,0,3,2,3],)",'4']],hidden:[["([7,7,7,7],)",'1'],["([],)",'0']],phase4:true,companies:['Google-style','Meta-style'],solution:'def length_of_lis(nums):\n    import bisect\n    tails=[]\n    for n in nums:\n        i=bisect.bisect_left(tails,n)\n        if i==len(tails): tails.append(n)\n        else: tails[i]=n\n    return len(tails)'},
{id:'partition-subset',title:'Partition Equal Subset Sum',diff:'Medium',pattern:'Dynamic Programming',district:'dp',fn:'can_partition',money:360,rp:70,prompt:'Split the positive integers in nums into two groups with equal sums, using each item exactly once. Return True if possible.',starter:'def can_partition(nums):\n    pass',hint:'If the total is even, ask whether a subset can reach half. For each item, start only from sums you could reach before this item.',lesson:'Track reachable sums. Build new sums from the previous set before merging them so each item can be used only once.',complexity:'O(n · target) time · O(target) space',public:[["([1,5,11,5],)",'True'],["([1,2,3,5],)",'False']],hidden:[["([2,2,1,1],)",'True'],["([2,2,3,5],)",'False']],phase4:true,companies:['Meta-style'],solution:'def can_partition(nums):\n    total=sum(nums)\n    if total%2: return False\n    target=total//2; reachable={0}\n    for n in nums:\n        reachable |= {x+n for x in list(reachable) if x+n<=target}\n    return target in reachable'},
{id:'unique-paths',title:'Unique Paths',diff:'Medium',pattern:'Grid DP',district:'dp',fn:'unique_paths',money:290,rp:55,prompt:'A robot moves only right/down in an m×n grid. Return the number of unique paths.',starter:'def unique_paths(m, n):\n    pass',hint:'Each cell can be reached from the cell above plus the cell to the left.',lesson:'Grid DP is often just a spatial form of recurrence bookkeeping.',complexity:'O(mn) time; O(n) space possible',public:[["(3,7)",'28'],["(3,2)",'3']],hidden:[["(1,1)",'1']],phase4:true,companies:['Foundations'],solution:'def unique_paths(m, n):\n    row=[1]*n\n    for _ in range(m-1):\n        for j in range(n-2,-1,-1): row[j]+=row[j+1]\n    return row[0]'},
{id:'jump-game',title:'Jump Game',diff:'Medium',pattern:'Greedy',district:'arrays',fn:'can_jump',money:300,rp:56,prompt:'Start at the first index of a non-empty list. Each number is the maximum distance you may jump forward. Return True if you can reach the last index.',starter:'def can_jump(nums):\n    pass',hint:'Track the farthest index you can reach. Only use a jump from an index you can already reach.',lesson:'You may jump less than the maximum. You can skip a zero if your farthest reachable index already goes past it.',complexity:'O(n) time · O(1) space',public:[["([2,3,1,1,4],)",'True'],["([3,2,1,0,4],)",'False']],hidden:[["([0],)",'True'],["([2,0,0],)",'True']],phase4:true,companies:['Amazon-style'],solution:'def can_jump(nums):\n    far=0\n    for i,n in enumerate(nums):\n        if i>far: return False\n        far=max(far,i+n)\n    return True'},
{id:'min-path-sum',title:'Minimum Path Sum',diff:'Medium',pattern:'Grid DP',district:'dp',fn:'min_path_sum',money:330,rp:62,prompt:'Return the minimum sum path from top-left to bottom-right moving only right/down.',starter:'def min_path_sum(grid):\n    pass',hint:'The cheapest path into a cell comes from the cheaper of its top and left neighbors.',lesson:'Optimization DP replaces path enumeration with the best known partial result.',complexity:'O(rows × cols) time',public:[["([[1,3,1],[1,5,1],[4,2,1]],)",'7'],["([[1,2,3],[4,5,6]],)",'12']],hidden:[["([[5]],)",'5'],["([[1,9,9],[1,8,1],[1,2,1]],)",'6']],phase4:true,companies:['Google-style'],solution:'def min_path_sum(grid):\n    dp=[float("inf")]*len(grid[0]); dp[0]=0\n    for row in grid:\n        for j,v in enumerate(row):\n            dp[j]=v+min(dp[j],dp[j-1] if j else float("inf"))\n    return dp[-1]'},
{id:'course-schedule',title:'Course Schedule',diff:'Medium',pattern:'Topological Sort',district:'graphs',fn:'can_finish',money:360,rp:72,prompt:'Given num_courses and prerequisite pairs [course, prerequisite], return whether all courses can be finished.',starter:'def can_finish(num_courses, prerequisites):\n    pass',hint:'A directed cycle makes completion impossible. Use indegrees/Kahn BFS or DFS cycle coloring.',lesson:'Dependency ordering is a graph problem even when the domain talks about courses or jobs.',complexity:'O(V + E) time',public:[["(2, [[1,0]])",'True'],["(2, [[1,0],[0,1]])",'False']],hidden:[["(1, [])",'True']],phase4:true,companies:['Amazon-style','Google-style'],solution:'def can_finish(num_courses, prerequisites):\n    graph=[[] for _ in range(num_courses)]; indeg=[0]*num_courses\n    for course,pre in prerequisites:\n        graph[pre].append(course); indeg[course]+=1\n    q=[i for i,d in enumerate(indeg) if d==0]; seen=0\n    while q:\n        node=q.pop(); seen+=1\n        for nxt in graph[node]:\n            indeg[nxt]-=1\n            if indeg[nxt]==0: q.append(nxt)\n    return seen==num_courses'},
{id:'connected-components',title:'Number of Connected Components',diff:'Medium',pattern:'DFS / Union Find',district:'graphs',fn:'count_components',money:350,rp:68,prompt:'Given n nodes labeled 0..n-1 and undirected edges, return the number of connected components.',starter:'def count_components(n, edges):\n    pass',hint:'Build adjacency and start a traversal from each unseen node, or union endpoints.',lesson:'Counting components is repeated graph discovery.',complexity:'O(V + E) time',public:[["(5, [[0,1],[1,2],[3,4]])",'2'],["(5, [[0,1],[1,2],[2,3],[3,4]])",'1']],hidden:[["(3, [])",'3'],["(5, [[0,1],[2,3]])",'3']],phase4:true,companies:['Meta-style'],solution:'def count_components(n, edges):\n    graph=[[] for _ in range(n)]\n    for a,b in edges: graph[a].append(b); graph[b].append(a)\n    seen=set(); count=0\n    for i in range(n):\n        if i in seen: continue\n        count+=1; stack=[i]; seen.add(i)\n        while stack:\n            node=stack.pop()\n            for nxt in graph[node]:\n                if nxt not in seen: seen.add(nxt); stack.append(nxt)\n    return count'},
{id:'redundant-connection',title:'Redundant Connection',diff:'Medium',pattern:'Union Find',district:'graphs',fn:'find_redundant_connection',money:360,rp:70,prompt:'A tree gained one extra edge. Return the edge that creates the cycle.',starter:'def find_redundant_connection(edges):\n    pass',hint:'Union endpoints. The first edge whose endpoints already share a root is redundant.',lesson:'Union-Find is a compact way to maintain connectivity as edges arrive.',complexity:'Near O(n) amortized',public:[["([[1,2],[1,3],[2,3]],)",'[2,3]'],["([[1,2],[2,3],[3,4],[1,4],[1,5]],)",'[1,4]']],hidden:[["([[1,2],[2,3],[1,3]],)",'[1,3]'],["([[1,2],[3,4],[2,3],[1,4]],)",'[1,4]']],phase4:true,companies:['Google-style'],solution:'def find_redundant_connection(edges):\n    parent=list(range(len(edges)+1))\n    def find(x):\n        while x!=parent[x]:\n            parent[x]=parent[parent[x]]; x=parent[x]\n        return x\n    for a,b in edges:\n        ra,rb=find(a),find(b)\n        if ra==rb: return [a,b]\n        parent[ra]=rb'},
{id:'rotting-oranges',title:'Rotting Oranges',diff:'Medium',pattern:'BFS',district:'graphs',fn:'oranges_rotting',money:340,rp:66,prompt:'Each minute, rotten oranges infect adjacent fresh oranges. Return minutes until none are fresh, or -1.',starter:'def oranges_rotting(grid):\n    pass',hint:'Start BFS simultaneously from every rotten orange; each BFS layer is one minute.',lesson:'Multi-source BFS models processes that expand outward in parallel.',complexity:'O(rows × cols) time',public:[["([[2,1,1],[1,1,0],[0,1,1]],)",'4'],["([[2,1,1],[0,1,1],[1,0,1]],)",'-1']],hidden:[["([[0,2]],)",'0']],phase4:true,companies:['Amazon-style'],solution:'def oranges_rotting(grid):\n    from collections import deque\n    q=deque(); fresh=0\n    for r,row in enumerate(grid):\n        for c,v in enumerate(row):\n            if v==2: q.append((r,c,0))\n            elif v==1: fresh+=1\n    minutes=0\n    while q:\n        r,c,minutes=q.popleft()\n        for dr,dc in ((1,0),(-1,0),(0,1),(0,-1)):\n            nr,nc=r+dr,c+dc\n            if 0<=nr<len(grid) and 0<=nc<len(grid[0]) and grid[nr][nc]==1:\n                grid[nr][nc]=2; fresh-=1; q.append((nr,nc,minutes+1))\n    return -1 if fresh else minutes'},
{id:'word-search',title:'Word Search',diff:'Medium',pattern:'Backtracking',district:'graphs',fn:'exist',money:370,rp:72,prompt:'Return True if word can be formed by adjacent horizontal/vertical cells without reusing a cell.',starter:'def exist(board, word):\n    pass',hint:'Start DFS from matching cells and mark a cell used only for the current recursive path.',lesson:'Backtracking explores choices while undoing temporary state after each branch.',complexity:'O(rows × cols × 4^L) worst case',public:[["([['A','B','C','E'],['S','F','C','S'],['A','D','E','E']], 'ABCCED')",'True'],["([['A','B','C','E'],['S','F','C','S'],['A','D','E','E']], 'ABCB')",'False']],hidden:[["([['a']], 'a')",'True'],["([['A','A','B'],['A','C','A']], 'CAAAB')",'True']],phase4:true,companies:['Meta-style','Google-style'],solution:'def exist(board, word):\n    rows,cols=len(board),len(board[0])\n    def dfs(r,c,i):\n        if i==len(word): return True\n        if r<0 or c<0 or r>=rows or c>=cols or board[r][c]!=word[i]: return False\n        ch=board[r][c]; board[r][c]="#"\n        ok=dfs(r+1,c,i+1) or dfs(r-1,c,i+1) or dfs(r,c+1,i+1) or dfs(r,c-1,i+1)\n        board[r][c]=ch\n        return ok\n    return any(dfs(r,c,0) for r in range(rows) for c in range(cols))'}
];

CHALLENGES.push(...PHASE4_CHALLENGES);

const PHASE4_REFERENCE_SOLUTIONS={
  'two-sum':'def two_sum(nums, target):\n    seen={}\n    for i,n in enumerate(nums):\n        need=target-n\n        if need in seen: return [seen[need],i]\n        seen[n]=i',
  'valid-parens':'def is_valid(s):\n    pairs={")":"(","]":"[","}":"{"}; stack=[]\n    for ch in s:\n        if ch in "([{": stack.append(ch)\n        elif not stack or stack.pop()!=pairs[ch]: return False\n    return not stack',
  'max-profit':'def max_profit(prices):\n    low=float("inf"); best=0\n    for p in prices:\n        low=min(low,p); best=max(best,p-low)\n    return best',
  'binary-search':'def search(nums, target):\n    l,r=0,len(nums)-1\n    while l<=r:\n        m=(l+r)//2\n        if nums[m]==target:return m\n        if nums[m]<target:l=m+1\n        else:r=m-1\n    return -1',
  'longest-substring':'def length_of_longest_substring(s):\n    last={}; left=best=0\n    for right,ch in enumerate(s):\n        if ch in last and last[ch]>=left:left=last[ch]+1\n        last[ch]=right; best=max(best,right-left+1)\n    return best',
  'three-sum':'def three_sum(nums):\n    nums.sort(); out=[]\n    for i,a in enumerate(nums):\n        if i and a==nums[i-1]: continue\n        l,r=i+1,len(nums)-1\n        while l<r:\n            total=a+nums[l]+nums[r]\n            if total<0:l+=1\n            elif total>0:r-=1\n            else:\n                out.append([a,nums[l],nums[r]]); l+=1; r-=1\n                while l<r and nums[l]==nums[l-1]:l+=1\n    return out',
  'num-islands':'def num_islands(grid):\n    if not grid:return 0\n    rows,cols=len(grid),len(grid[0]); count=0\n    def flood(r,c):\n        if r<0 or c<0 or r>=rows or c>=cols or grid[r][c]!="1":return\n        grid[r][c]="0"\n        flood(r+1,c);flood(r-1,c);flood(r,c+1);flood(r,c-1)\n    for r in range(rows):\n        for c in range(cols):\n            if grid[r][c]=="1":count+=1;flood(r,c)\n    return count',
  'coin-change':'def coin_change(coins, amount):\n    dp=[amount+1]*(amount+1);dp[0]=0\n    for x in range(1,amount+1):\n        for coin in coins:\n            if coin<=x:dp[x]=min(dp[x],1+dp[x-coin])\n    return -1 if dp[amount]>amount else dp[amount]'
};

const PRACTICE_PLAYLISTS={
  adaptive:{name:'Adaptive Coach',description:'Prioritizes weak, decayed, and recently failed patterns.',ids:[]},
  foundations:{name:'Foundations Mix',description:'Core interview patterns before specialization.',visibleLimit:12,ids:['two-sum','contains-duplicate','valid-parens','valid-palindrome','binary-search','find-min-rotated','max-profit','meeting-rooms','house-robber','search-insert','valid-anagram','group-anagrams']},
  arrays:{name:'Arrays & Windows',description:'Pointers, sliding windows, intervals, prefix/suffix, and greedy.',ids:['max-profit','longest-substring','three-sum','product-except-self','valid-palindrome','container-water','character-replacement','min-window','merge-intervals','meeting-rooms','jump-game','min-subarray-len']},
  graphs:{name:'Graphs & Traversal',description:'DFS, BFS, topological ordering, Union-Find, backtracking, and tree recursion.',ids:['num-islands','course-schedule','connected-components','redundant-connection','rotting-oranges','word-search','invert-tree','max-depth-tree','same-tree','level-order','validate-bst','kth-smallest-bst','lca-bst','subsets']},
  dp:{name:'Dynamic Programming',description:'State transitions, grid DP, subset DP, and optimization.',ids:['coin-change','house-robber','decode-ways','lis','partition-subset','unique-paths','min-path-sum','combination-sum']},
  meta:{name:'Meta-style Practice',description:'A broad practice mix inspired by common interview categories; not a claimed current question list.',ids:['group-anagrams','container-water','character-replacement','search-rotated','lis','connected-components','word-search','reverse-list','middle-list','remove-nth','word-dictionary']},
  google:{name:'Google-style Practice',description:'Algorithm-heavy practice mix; not a claimed current question list.',ids:['product-except-self','min-window','largest-rectangle','search-rotated','decode-ways','min-path-sum','course-schedule','redundant-connection','word-search','k-closest','trie-operations','median-stream']},
  amazon:{name:'Amazon-style Practice',description:'Practical data-structure and graph mix; not a claimed current question list.',ids:['contains-duplicate','top-k-frequent','kth-largest','daily-temperatures','meeting-rooms','house-robber','jump-game','course-schedule','rotting-oranges','last-stone','merge-two-lists','task-scheduler']}
};

const RECALL_QUESTIONS=[
{pattern:'Hash Map',q:'What is the main reason to introduce a hash map in an interview solution?',options:['To preserve sorting','To trade extra memory for fast lookup','To guarantee recursion','To reduce all algorithms to O(1)'],answer:1},
{pattern:'Two Pointers',q:'When is a two-pointer approach especially promising?',options:['When relationships depend on two positions in ordered or symmetric data','Only for graphs','Only when recursion is banned','Whenever input is a dictionary'],answer:0},
{pattern:'Sliding Window',q:'What distinguishes a sliding-window problem?',options:['The answer depends on a contiguous region whose validity can be updated incrementally','It always requires sorting','It always uses a heap','It only works on matrices'],answer:0},
{pattern:'Monotonic Stack',q:'What does a monotonic stack help avoid?',options:['Repeated scans for the next greater/smaller boundary','Hash collisions','Graph cycles','Binary search'],answer:0},
{pattern:'Binary Search',q:'What must be true for binary search reasoning to work?',options:['Every midpoint comparison must let you discard a guaranteed region','The array must contain unique positive values','You must use recursion','The answer must be an index'],answer:0},
{pattern:'Intervals',q:'What is often the first useful transformation for interval problems?',options:['Sort by start/end boundary','Convert to a tree','Reverse every interval','Use BFS'],answer:0},
{pattern:'DFS / BFS',q:'What question should make you think “graph traversal”?',options:['How are states/nodes connected and which are reachable?','How can I sort this list?','How can I calculate a prefix sum?','How do I find a median?'],answer:0},
{pattern:'Dynamic Programming',q:'What are the two strongest clues for DP?',options:['Overlapping subproblems and reusable optimal/counting state','Sorted input and unique values','Only recursion and trees','Constant-size input'],answer:0},
{pattern:'Greedy',q:'What must a greedy choice preserve?',options:['It must leave a state where locally best progress cannot block the global solution','It must enumerate every possibility','It must always sort descending','It must use O(1) time'],answer:0},
{pattern:'Union Find',q:'What does Union-Find maintain efficiently?',options:['Connectivity among dynamically joined components','Substring frequencies','Heap order','Matrix prefixes'],answer:0},
// Fresh transfer prompts: do not expose the pattern until a choice is committed.
{scenario:true,pattern:'Hash Map',q:'A depot receives unsorted crate IDs. For each repeated ID, report the index where it first appeared, without scanning earlier crates again. Which approach fits?',options:['A set of seen IDs','A dictionary from ID to first index','A queue of every crate','A heap of crate indices'],answer:1,why:'Fast membership alone is not enough: the dictionary also stores the earlier index.'},
{scenario:true,pattern:'Two Pointers',q:'Two sorted shipping weights must add to a target. You can return any matching pair and want constant extra space. Which approach fits?',options:['A dictionary of previous weights','Repeated binary searches from each weight','A pointer at each end, shrinking toward the target','A priority queue of all weights'],answer:2,why:'Sorted weights let you move one endpoint to increase or decrease the sum without storing past weights.'},
{scenario:true,pattern:'Sliding Window',q:'An inspector wants the longest uninterrupted sequence of street signals with at most two distinct colors. Each addition or removal can update color counts. Which approach fits?',options:['Maintain a moving contiguous region and counts','Sort the entire signal list by color','Store only the total count of each color','Split the street into fixed blocks of two'],answer:0,why:'The region must stay contiguous; expand right and shrink left only when the constraint breaks.'},
{scenario:true,pattern:'Monotonic Stack',q:'For every tower, find the first strictly taller tower to its right in one pass. Which approach fits?',options:['Keep a FIFO queue of every tower','Sort towers by height','Scan right again from each tower','Keep unresolved tower indices in height order and pop smaller ones'],answer:3,why:'The current taller tower resolves shorter waiting indices; each index is pushed and popped at most once.'},
{scenario:true,pattern:'Binary Search',q:'Find the smallest integer bus capacity that serves all riders in a fixed number of trips. If a capacity works, all larger capacities also work. Which approach fits?',options:['Try each capacity from smallest to largest','Halve the candidate capacity range using feasibility checks','Always choose the largest capacity','Sort all trip counts then take their median'],answer:1,why:'Feasibility is monotonic, so each midpoint test discards an entire side of the integer range.'},
{scenario:true,pattern:'Intervals',q:'Permit reservations are unsorted start and end times. Combine overlapping reservation periods into their union. Which approach fits?',options:['Count every possible time unit','Visit reservations in input order and merge neighbors','Sort by start time and merge against the latest end','Sort by duration and take the longest'],answer:2,why:'Sorted starts let you distinguish a genuine gap from an overlap and preserve the maximum end.'},
{scenario:true,pattern:'DFS / BFS',q:'Every road takes exactly one minute. Find the fewest roads from a depot to an emergency shelter, with some intersections reachable by several routes. Which approach fits?',options:['A FIFO queue exploring one distance layer at a time','Recursive depth-first search that stops at the first shelter','A stack exploring the deepest route first','Sort intersections by ID'],answer:0,why:'Breadth-first exploration visits all distance-k nodes before distance-(k+1), so the first shelter visit is shortest.'},
{scenario:true,pattern:'Dynamic Programming',q:'Count how many ways to tile a sidewalk of length n using 1- and 2-tile pieces. The last piece determines a smaller version of the same counting problem. Which approach fits?',options:['Always take the longer tile','Enumerate every complete arrangement independently','Sort the pieces then choose one of each','Store counts for smaller lengths and reuse them'],answer:3,why:'Ways(n) combines ways(n-1) and ways(n-2); these overlapping subproblems can reuse computed counts.'},
{scenario:true,pattern:'Greedy',q:'A repair crew can do only one maintenance job at a time. Pick as many non-overlapping jobs as possible, regardless of their duration or value. Which approach fits?',options:['Pick the job with the shortest duration first','Pick the earliest finishing compatible job each time','Pick the earliest starting job each time','Pick the longest job each time'],answer:1,why:'Finishing as early as possible leaves at least as much time for later jobs as any alternative first job.'},
{scenario:true,pattern:'Union Find',q:'Road connections are added one by one. After each addition, answer whether two districts are in the same connected component; no roads are removed. Which approach fits?',options:['Sort all edges after every addition','Maintain a heap of connected intersections','Maintain disjoint sets, merging their roots when a road is added','Run a full traversal for each pair query'],answer:2,why:'Components only merge, so disjoint sets maintain connectivity efficiently without traversing the whole graph for every query.'},
// Extra data-structure and recursive-call transfer prompts; keep all earlier save identities.
{scenario:true,pattern:'Hash Set',q:'A checkpoint receives a stream of permit IDs. Flag the first repeat immediately; you need neither its original position nor its frequency. Which approach uses only the necessary information?',options:['A list of every earlier ID','A dictionary of counts','A set of IDs already seen','A queue of pending permits'],answer:2,why:'A set supports fast membership checks and stores no extra index or count.'},
{scenario:true,pattern:'Stack',q:'A permit uses pairs of opening and closing symbols. When closing a permit section, the last unmatched opener must be the one that closes. Which approach fits?',options:['Keep unmatched openers in last-in-first-out order','Process openers in arrival order','Count each type of opener without order','Sort all opening symbols'],answer:0,why:'The latest opener must match the closer; a LIFO structure detects crossed pairs and unmatched closers.'},
{scenario:true,pattern:'Tree DFS',q:'A city directory branches into at most two sub-offices at each office. Using the same function on each branch, calculate the longest chain of offices from the root. Which approach fits?',options:['Return the number of offices in both branches added together','Follow only the left branch','Return the depth of the first leaf found','Return 0 for a missing node, then combine both child depths'],answer:3,why:'Each child returns its own depth. The parent adds one to the larger depth; the missing-node base case stops recursive calls.'},
{scenario:true,pattern:'Heap',q:'Permit bids arrive one at a time. Keep only the k highest offers and update the smallest of those offers efficiently rather than sorting every bid. Which approach fits?',options:['Keep a list of all bids and sort after each arrival','Keep a min-heap containing at most the best k values','Keep a FIFO queue of only the first k bids','Keep a set of distinct bid values'],answer:1,why:'The smallest retained value is the root of a min-heap; removing it when the size exceeds k preserves the k largest, including duplicates.'}
];

state.learning=Object.assign({playlist:'adaptive',timerMinutes:30,timerActive:false,timerStartedAt:null,timerProblemId:null,recallCorrect:0,recallTotal:0,lastRecall:null,pendingRecall:null,recallSeed:null,recallPresentation:null,sessionSolved:0,sessionStartedAt:null},state.learning||{});
for(const c of CHALLENGES){const m=masteryFor(c.id);if(m.strength==null)m.strength=m.passes?Math.min(100,45+m.passes*12):0;if(m.intervalDays==null)m.intervalDays=1;if(m.nextReviewAt==null&&m.lastSolvedAt)m.nextReviewAt=new Date(new Date(m.lastSolvedAt).getTime()+86400000).toISOString();state.mastery[c.id]=m}
persist(false);

const basePythonHarness=pythonHarness;
pythonHarness=function(c,code,cases){if(!c.normalize||c.normalize==='triplets')return basePythonHarness(c,code,cases);const payload=JSON.stringify(cases);let normalizer='def normalize(v):\n    return v';if(c.normalize==='groups')normalizer='def normalize(v):\n    return sorted([sorted(list(group)) for group in v])';if(c.normalize==='unordered')normalizer='def normalize(v):\n    return sorted(list(v))';if(c.normalize==='intervals')normalizer='def normalize(v):\n    return sorted([list(x) for x in v])';return `import json, traceback, time, copy\n${normalizer}\nns={}\ntry:\n    exec(${JSON.stringify(code)}, ns)\n    fn=ns.get(${JSON.stringify(c.fn)})\n    if not callable(fn):\n        raise NameError('Expected a function named ${c.fn}')\n    cases=json.loads(${JSON.stringify(payload)})\n    results=[]\n    started=time.perf_counter()\n    for idx,pair in enumerate(cases):\n        args=eval(pair[0], {})\n        expected=eval(pair[1], {})\n        try:\n            actual=fn(*copy.deepcopy(args))\n            ok=normalize(actual)==normalize(expected)\n            results.append({'index':idx,'ok':ok,'actual':repr(actual),'expected':repr(expected),'error':None})\n        except Exception as e:\n            results.append({'index':idx,'ok':False,'actual':None,'expected':repr(expected),'error':type(e).__name__+': '+str(e)})\n    elapsed=(time.perf_counter()-started)*1000\n    json.dumps({'fatal':None,'elapsed':elapsed,'results':results})\nexcept Exception as e:\n    json.dumps({'fatal':type(e).__name__+': '+str(e),'trace':traceback.format_exc(limit=2),'elapsed':0,'results':[]})`};

function daysSince(value){if(!value)return 999;return Math.max(0,(Date.now()-new Date(value).getTime())/86400000)}
function effectiveStrength(c){const m=masteryFor(c.id);if(!m.passes)return 0;const decay=Math.max(0,daysSince(m.lastSolvedAt)-m.intervalDays)*4;const failurePenalty=Math.max(0,m.attempts-m.passes)*3;return Math.max(0,Math.round((m.strength||50)-decay-failurePenalty))}
function dueForAdaptive(c){const m=masteryFor(c.id);return !!m.nextReviewAt&&new Date(m.nextReviewAt).getTime()<=Date.now()}
function adaptiveScore(c){if(!unlocked(c))return -9999;const m=masteryFor(c.id);let score=100-effectiveStrength(c);if(!state.solved.includes(c.id))score+=35;if(dueForAdaptive(c))score+=45;const recent=state.history.slice(0,12).find(h=>h.id===c.id);if(recent&&!recent.passed)score+=30;const district=state.districtXP[c.district]||0;score+=Math.max(0,35-district/8);if(state.current===c.id)score-=12;return score}
function adaptiveQueue(limit=8){
  // Older challenge packs share IDs. Recommend the same canonical problem
  // used by selectChallenge, never duplicate one job in the player's queue.
  const seen=new Set();
  return CHALLENGES.filter(c=>{if(seen.has(c.id))return false;seen.add(c.id);return unlocked(c)})
    .sort((a,b)=>adaptiveScore(b)-adaptiveScore(a)).slice(0,limit);
}
function playlistChallenges(key=state.learning.playlist){const p=PRACTICE_PLAYLISTS[key]||PRACTICE_PLAYLISTS.adaptive;if(key==='adaptive')return adaptiveQueue(12);return p.ids.map(id=>CHALLENGES.find(c=>c.id===id)).filter(c=>c&&unlocked(c))}
function playlistUnlockGate(key){
  if((key!=='graphs'&&key!=='dp')||playlistChallenges(key).length)return null;
  const first=PRACTICE_PLAYLISTS[key].ids.map(id=>CHALLENGES.find(c=>c.id===id)).filter(Boolean)
    .map(c=>({problem:c.title,...challengeUnlockRequirements(c)}))
    .sort((a,b)=>a.age-b.age||Number(!!a.previous)-Number(!!b.previous))[0];
  return first?{age:first.age,prerequisite:first.previous?.title||null,problem:first.problem}:null;
}
function chooseNextAdaptive(){const choices=playlistChallenges();if(!choices.length)return null;const currentIndex=choices.findIndex(c=>c.id===state.current);return choices[(currentIndex+1+choices.length)%choices.length]||choices[0]}
function selectRecommended(){const c=adaptiveQueue(1)[0];if(c)selectChallenge(c.id)}
function setPlaylist(key){if(!PRACTICE_PLAYLISTS[key])return;state.learning.playlist=key;persist(false);renderLearning();renderMission()}

function scheduleMastery(c,passed){const m=masteryFor(c.id);if(passed){m.strength=Math.min(100,(m.strength||20)+18);m.intervalDays=Math.min(30,Math.max(1,Math.round((m.intervalDays||1)*1.8)));m.nextReviewAt=new Date(Date.now()+m.intervalDays*86400000).toISOString()}else{m.strength=Math.max(0,(m.strength||20)-12);m.intervalDays=1;m.nextReviewAt=new Date(Date.now()+86400000).toISOString()}state.mastery[c.id]=m}

const baseSubmitCode=submitCode;
submitCode=async function(){
  const c=current(),result=await baseSubmitCode.apply(this,arguments);
  if(!result?.recorded)return result;
  scheduleMastery(c,result.passed);
  if(result.passed){state.learning.sessionSolved=(state.learning.sessionSolved||0)+1;showWalkthroughButton(c)}
  persist(false);renderLearning();return result;
};

const baseRunVisibleTests=runVisibleTests;
runVisibleTests=async function(){if(state.learning.timerActive&&state.learning.timerProblemId!==current().id){state.learning.timerProblemId=current().id;state.learning.timerStartedAt=Date.now();persist(false)}return baseRunVisibleTests()};

function referenceSolution(c){return c.solution||PHASE4_REFERENCE_SOLUTIONS[c.id]||null}
function showWalkthroughButton(c=current()){const fb=$('#feedback');if(!fb||!state.solved.includes(c.id))return;if(!fb.querySelector('.walkthrough-btn'))fb.insertAdjacentHTML('beforeend',`<div class="actions"><button class="btn walkthrough-btn" onclick="showWalkthrough('${c.id}')">📘 Post-solve walkthrough</button></div>`)}
function showWalkthrough(id){const c=CHALLENGES.find(x=>x.id===id);if(!c)return;const sol=referenceSolution(c);const fb=$('#feedback');if(!fb)return;fb.innerHTML+=`<div class="walkthrough"><h4>${esc(c.pattern)} walkthrough</h4><p>${esc(c.lesson)}</p><p><b>Recognition clue:</b> ${esc(c.hint)}</p><p><b>Target:</b> ${esc(c.complexity)}</p>${sol?`<details><summary>Reference solution</summary><pre>${esc(sol)}</pre></details>`:''}<p class="muted">Reference solutions are for post-solve study. Re-code the pattern later from memory rather than memorizing syntax.</p></div>`}

function startTimer(minutes=state.learning.timerMinutes){state.learning.timerMinutes=Number(minutes)||30;state.learning.timerActive=true;state.learning.timerStartedAt=Date.now();state.learning.timerProblemId=current().id;state.learning.sessionStartedAt=state.learning.sessionStartedAt||new Date().toISOString();persist(false);renderLearning()}
function stopTimer(){state.learning.timerActive=false;state.learning.timerStartedAt=null;state.learning.timerProblemId=null;persist(false);renderLearning()}
function timerRemaining(){if(!state.learning.timerActive||!state.learning.timerStartedAt)return state.learning.timerMinutes*60;return Math.max(0,state.learning.timerMinutes*60-Math.floor((Date.now()-state.learning.timerStartedAt)/1000))}
function renderTimer(){const el=$('#interviewTimer');if(!el)return;const remaining=timerRemaining();if(state.learning.timerActive&&remaining<=0){state.learning.timerActive=false;persist(false);el.innerHTML='<b>⏰ Interview block complete.</b><div class="muted">Review your reasoning, then submit or inspect the walkthrough after solving.</div>';return}const min=Math.floor(remaining/60),sec=remaining%60;el.innerHTML=`<div class="timer-clock">${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}</div><div class="muted">${state.learning.timerActive?`Timed: ${esc((CHALLENGES.find(c=>c.id===state.learning.timerProblemId)||current()).title)}`:'Interview timer is idle.'}</div><div class="actions">${state.learning.timerActive?'<button class="btn" onclick="stopTimer()">Stop</button>':`<button class="btn" onclick="startTimer(20)">20 min</button><button class="btn" onclick="startTimer(30)">30 min</button><button class="btn" onclick="startTimer(45)">45 min</button>`}</div>`}
setInterval(()=>{if(state.learning.timerActive)renderTimer()},1000);

function recallQuestion(){if(state.learning.lastRecall){const last=RECALL_QUESTIONS.findIndex(q=>q.q===state.learning.lastRecall);return RECALL_QUESTIONS[(last+1)%RECALL_QUESTIONS.length]}const weak=adaptiveQueue(5).map(c=>c.pattern);return RECALL_QUESTIONS.find(q=>weak.some(p=>p.includes(q.pattern)||q.pattern.includes(p)))||RECALL_QUESTIONS[0]}
// Recall order: deterministic per persistent seed, randomized across blocks.
function recallShuffle(values,seed){
  const copy=values.slice();let x=seed>>>0;
  for(let i=copy.length-1;i>0;i--){
    x=(x+0x6D2B79F5)>>>0;let z=x;z=Math.imul(z^z>>>15,z|1);z^=z+Math.imul(z^z>>>7,z|61);
    const j=Math.floor(((z^z>>>14)>>>0)/4294967296*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}
function recallChoiceOrder(seed,ordinal,answer){
  const block=Math.floor(ordinal/4),slot=ordinal%4;
  const correctPosition=recallShuffle([0,1,2,3],(seed^Math.imul(block+1,0x9e3779b9))>>>0)[slot];
  const distractors=recallShuffle([0,1,2,3].filter(i=>i!==answer),(seed^Math.imul(ordinal+1,0x85ebca6b)^0xc2b2ae35)>>>0);
  distractors.splice(correctPosition,0,answer);
  return distractors;
}
function recallPresentation(){
  const l=state.learning,ordinal=Math.max(0,Math.floor(Number(l.recallTotal)||0)),saved=l.recallPresentation;
  const old=saved&&RECALL_QUESTIONS.find(q=>q.q===saved.question);
  if(old&&saved.ordinal===ordinal&&Array.isArray(saved.order)&&saved.order.length===4&&[0,1,2,3].every(i=>saved.order.includes(i)))return {q:old,order:saved.order};
  if(!Number.isInteger(l.recallSeed))l.recallSeed=Math.floor(Math.random()*4294967296)>>>0;
  const q=recallQuestion(),order=recallChoiceOrder(l.recallSeed,ordinal,q.answer);
  l.recallPresentation={question:q.q,ordinal,order};persist(false);return {q,order};
}
function recallAccuracy(){
  const {recallCorrect,recallTotal}=state.learning;
  const percent=recallTotal?Math.round(recallCorrect/recallTotal*100):0;
  return `Recall accuracy: ${percent}% (${recallCorrect}/${recallTotal})`;
}
function recallPairExample(pattern){
  if(pattern==='Hash Map'){
    return '<strong>Unsorted Two Sum:</strong> In <code>[8, 3, 1, 5]</code>, target 8, use <code>seen = {}</code> to store earlier values and indices. At 5, look for <code>target - 5</code> (3) before storing 5, so you cannot reuse its index. Sorted order can tell you which end to move instead.';
  }
  if(pattern==='Two Pointers'){
    return '<strong>Sorted pair search:</strong> In <code>[1, 3, 5, 8]</code>, target 8, 1 + 8 is too high, so <code>right -= 1</code>. Now 1 + 5 is too low, so <code>left += 1</code>. You reach 3 + 5. Without sorted order, use a dictionary to look up the complement.';
  }
  return '';
}
function renderRecallPointerPrediction(){
  return `<details id="recallPointerPrediction">
    <summary>Try another pair (optional)</summary>
    <p>In <code>[1, 2, 6, 9]</code>, target 8, the two endpoints give <strong>1 + 9 = 10</strong>. Which pointer moves next?</p>
    <div class="recall-prediction-options">
      <button type="button" class="btn" aria-pressed="false" onclick="answerRecallPointerPrediction(false,this)">Move left pointer</button>
      <button type="button" class="btn" aria-pressed="false" onclick="answerRecallPointerPrediction(true,this)">Move right pointer</button>
    </div>
    <div class="recall-prediction-result" role="status"></div>
    <button type="button" class="btn recall-prediction-retry" hidden onclick="retryRecallPointerPrediction(this)">Try once more</button>
  </details>`;
}
function setRecallPointerChoices(prediction,enabled,selected){
  for(const choice of prediction.querySelectorAll('.recall-prediction-options button')){
    choice.setAttribute('aria-pressed',String(choice===selected));
    if(enabled){choice.removeAttribute('aria-disabled');choice.removeAttribute('tabindex')}
    else{choice.setAttribute('aria-disabled','true');choice.tabIndex=-1}
  }
}
function answerRecallPointerPrediction(moveRight,button){
  const prediction=$('#recallPointerPrediction');
  if(!prediction?.open||!prediction.contains(button)||button.getAttribute('aria-disabled')==='true')return;
  setRecallPointerChoices(prediction,false,button);
  const result=prediction.querySelector('[role="status"]');
  if(!moveRight&&!prediction.dataset.retryStarted){
    result.textContent='Not quite. Moving left picks a value at least as large, so it cannot lower the sum.';
    prediction.querySelector('.recall-prediction-retry').hidden=false;
    return;
  }
  const feedback=moveRight?'Correct.':'Not quite.';
  result.innerHTML=`<strong>${feedback}</strong> The sum is too high, so move right inward to a smaller value: <code>right -= 1</code>.`;
}
function retryRecallPointerPrediction(button){
  const prediction=$('#recallPointerPrediction');
  if(!prediction?.open||!prediction.contains(button)||button.hidden||prediction.dataset.retryStarted)return;
  prediction.dataset.retryStarted='true';
  setRecallPointerChoices(prediction,true);
  prediction.querySelector('.recall-prediction-options button').focus({preventScroll:true});
  button.hidden=true;
}
// Optional operation prediction after either conceptual recall outcome.
// A retry never changes the scored recall or the active Python mission.
function binaryRecallPrediction(pending,ordinal){
  if(pending?.q?.pattern!=='Binary Search')return null;
  const lower=Math.max(0,Math.floor(Number(ordinal)||0))%2===1;
  return {target:lower?5:13,mid:2,options:['lo = mid + 1','hi = mid - 1','lo = mid'],answer:lower?1:0,
    why:lower?'9 is greater than 5, so the midpoint and everything to its right cannot be the answer. Move hi to mid - 1.':'9 is less than 13, so the midpoint and everything to its left cannot be the answer. Move lo to mid + 1.'};
}
function renderRecallBinaryPrediction(pending){
  const q=binaryRecallPrediction(pending,state.learning.recallTotal);
  if(!q)return '';
  return renderRecallOperationCard(q,{
    id:'recallBinaryPrediction',field:'binaryBoundaryChoice',attribute:'data-binary-boundary',handler:'answerRecallBinaryPrediction',
    title:'Try a Python boundary (optional)',
    question:`Searching sorted <code>[2, 5, 9, 13, 18]</code> for ${q.target}: <code>lo = 0</code>, <code>hi = 4</code>, <code>mid = 2</code>. The value at mid is 9. Which update safely removes the midpoint and its irrelevant half?`
  });
}
function otherRecallPrediction(pending){
  if(!pending?.q)return null;
  switch(pending.q.pattern){
    case 'Hash Set':return {question:'A new permit ID is n. You need a collection that supports n in seen and records n for later membership checks. Which Python initialization and update fits?',
      options:['seen = {}; seen.add(n)','seen = set(); seen.add(n)','seen = []; seen.append(n)'],answer:1,
      why:'set() creates an empty set, add(n) records the ID, and n in seen checks membership in average O(1) time. {} is a dictionary; a list requires a scan.'};
    case 'Stack':return {question:'You have already checked if not stack: return False. An unmatched opener remains. Which Python operation removes and returns the most recent opener so you can compare it with the current closer?',
      options:['opener = stack.pop(0)','opener = stack[-1]','opener = stack.pop()'],answer:2,
      why:'A Python list is a LIFO stack with append() and pop(). pop() removes and returns the last opener; pop(0) removes the first and stack[-1] only peeks. The empty guard prevents IndexError on an unmatched closer.'};
    case 'Tree DFS':return {question:'In def depth(node), the missing-node base case is if node is None: return 0. For a real node, which Python recursive return computes the longest path to a leaf?',
      options:['return 1 + max(depth(node.left), depth(node.right))','return depth(node.left) + depth(node.right)','return 1 + depth(node.left)'],answer:0,
      why:'The recursive calls return each child’s depth; take the larger and count the current node once. Summing counts both paths; going only left can miss a deeper right branch. None returns 0.'};
    case 'Heap':return {question:'import heapq; best is a min-heap. After heapq.heappush(best, n), len(best) > k. Which operation removes the smallest retained value and keeps the best k bids?',
      options:['best.pop()','heapq.heappop(best)','best.remove(max(best))'],answer:1,
      why:'heapq.heappop(best) removes the minimum root and restores the heap order in O(log k) time. A list pop removes an arbitrary last element; removing the maximum discards a best bid.'};
    case 'Hash Map':return {question:'You scan nums with index i and value n. To find an earlier complement quickly and return its original index, which Python initialization and update stores the value-to-index mapping?',
      options:['seen = set(); seen.add(n)','seen = {}; seen[n] = i','seen = []; seen.append(n)'],answer:1,
      why:'A dictionary maps each value n to its index i, so seen[target - n] can retrieve the earlier index. A set gives membership only; a list needs a scan for a value. Start with seen = {} and save the index after checking the complement.'};
    case 'Monotonic Stack':return {question:'Temperatures are [76, 72, 75]. Unresolved indices are stack = [0, 1]. Today i = 2 is warmer than the temperature at the top, 72. Which action gives the index whose waiting time you can now fill?',
      options:['j = stack.pop(0)','j = stack.pop()','stack.append(i)'],answer:1,
      why:'Pop the most recent unresolved index 1 (72). Its wait is i - j = 1. Index 0 (76) stays unresolved; 75 is not warmer than 76.'};
    case 'Dynamic Programming':return {question:'House values are [2, 7, 9]. You cannot take adjacent houses. prev2 = 2 is the best through the first house; prev1 = 7 is the best through the second. Which Python update gives the best through the third?',
      options:['best = prev1 + 9','best = min(prev1, prev2 + 9)','best = max(prev1, prev2 + 9)'],answer:2,
      why:'Skip this house and keep 7, or take 9 plus the compatible earlier best 2. max(7, 11) is 11; adding 9 to prev1 could take adjacent houses.'};
    case 'Sliding Window':return {question:'In s = "abca", left = 0 and right = 3. counts = {"a": 2, "b": 1, "c": 1}. To shrink this window by one character, update the count of the outgoing character and then move left. Which Python step preserves the counts?',
      options:['left += 1; counts[s[left]] -= 1','counts[s[left]] = 0; left += 1','counts[s[left]] -= 1; left += 1'],answer:2,
      why:'Remove the old left character first: counts["a"] becomes 1, then left becomes 1. Decrementing after the move removes the wrong character; setting the count to zero loses the remaining a.'};
    case 'Intervals':return {question:'The sorted interval list already has out = [[1, 7]]. The next overlapping interval is [3, 4], with end = 4. Which Python update merges it without losing any previously covered region?',
      options:['out[-1][1] = end','out[-1][1] = max(out[-1][1], end)','out[-1][1] = min(out[-1][1], end)'],answer:1,
      why:'The merged interval must still reach 7. max(7, 4) preserves the farther end even when a new interval is entirely contained inside the last one.'};
    case 'DFS / BFS':return {question:'Breadth-first search visits queued nodes in arrival order. You have queue = deque(["A", "B"]) from collections. Which Python operation removes the earliest queued node and returns it as node?',
      options:['node = queue.popleft()','node = queue.pop()','node = queue.pop(0)'],answer:0,
      why:'deque.popleft() removes A from the left in O(1) time. pop() removes B from the right, and deque.pop() does not take an index. FIFO preserves breadth-first order.'};
    case 'Greedy':return {question:'In Jump Game, reach = 4 is the farthest index you know is reachable. You are examining reachable index i = 2, where nums[i] = 3. Which Python update preserves the farthest reachable index before continuing?',
      options:['reach = min(reach, i + nums[i])','reach += nums[i]','reach = max(reach, i + nums[i])'],answer:2,
      why:'The new candidate reach is 2 + 3 = 5. Keep max(4, 5), which is 5; adding to the previous reach assumes a jump from an index you are not currently examining.'};
    case 'Union Find':return {question:'parent = [0, 0, 2, 2]. find(1) = 0 and find(3) = 2. To join the two groups, which update links the two roots (assuming either root may be chosen)?',
      options:['parent[2] = 0','parent[3] = 1','parent[0] = 0'],answer:0,
      why:'Link root 2 to root 0, so all nodes pointing to 2 join the group rooted at 0. Repointing only node 3 could leave node 2 disconnected.'};
    default:return null;
  }
}
function renderRecallOperationPrediction(pending){
  const q=otherRecallPrediction(pending);
  if(!q)return '';
  return renderRecallOperationCard(q,{
    id:'recallOperationPrediction',field:'operationChoice',attribute:'data-recall-operation',handler:'answerRecallOperationPrediction',
    title:'Try a Python operation (optional)',question:esc(q.question)
  });
}
function renderRecallOperationCard(q,config){
  const stored=state.learning.pendingRecall?.[config.field];
  const selected=Number.isInteger(stored)&&stored>=0&&stored<q.options.length?stored:null;
  return `<details id="${config.id}"${selected!==null?' open':''}>
    <summary>${config.title}</summary>
    <p>${config.question}</p>
    <div class="recall-prediction-options">${q.options.map((option,i)=>`<button type="button" class="btn" ${config.attribute}="${i}" aria-pressed="${selected===i}"${selected!==null?' disabled':''} onclick="${config.handler}(${i},this)"><code>${esc(option)}</code></button>`).join('')}</div>
    <div class="recall-prediction-result" role="status" tabindex="-1">${selected!==null?`<strong>${selected===q.answer?'Correct.':'Not quite.'}</strong> ${esc(q.why)}`:''}</div>
    <p class="muted">Optional practice · does not change your Recall score or city rewards.</p>
  </details>`;
}
function commitRecallOperation(index,button,pending,q,config){
  const details=$('#'+config.id);
  if(!q||!details?.open||!details.contains(button)||button.disabled||!button.hasAttribute(config.attribute)||Number(button.getAttribute(config.attribute))!==index||
    !Number.isInteger(index)||index<0||index>=q.options.length||Number.isInteger(state.learning.pendingRecall[config.field]))return;
  state.learning.pendingRecall[config.field]=index;
  persist(false);
  details.outerHTML=config.render(pending);
  $('#'+config.id+' [role="status"]')?.focus({preventScroll:true});
}
function answerRecallBinaryPrediction(index,button){
  const pending=recallPending(),q=binaryRecallPrediction(pending,state.learning.recallTotal);
  commitRecallOperation(index,button,pending,q,{id:'recallBinaryPrediction',field:'binaryBoundaryChoice',attribute:'data-binary-boundary',render:renderRecallBinaryPrediction});
}
function answerRecallOperationPrediction(index,button){
  const pending=recallPending(),q=otherRecallPrediction(pending);
  commitRecallOperation(index,button,pending,q,{id:'recallOperationPrediction',field:'operationChoice',attribute:'data-recall-operation',render:renderRecallOperationPrediction});
}
// A receipt is created only at a newly committed answer. Never reconstruct
// how much an old saved pending explanation may have earned.
function recallRewardReceipt(p,ok){
  const r=p?.rewardReceipt;
  if(!r||r.baseResearch!==(ok?4:0)||!Number.isSafeInteger(r.dailyResearch)
     ||r.dailyResearch<0||(!ok&&r.dailyResearch!==0))return null;
  return {baseResearch:r.baseResearch,dailyResearch:r.dailyResearch};
}
function recallRewardText(receipt){
  if(!receipt)return '';
  const base=receipt.baseResearch?'+4 Research points':'No Research points this answer';
  const daily=receipt.dailyResearch?` · +${receipt.dailyResearch} Research points from Memory Calibration`:'';
  return base+daily+'. Research points unlock technology; coding jobs earn city supplies.';
}
function recallPending(){
  const p=state.learning.pendingRecall;
  const q=p&&RECALL_QUESTIONS.find(x=>x.q===p.question);
  return q&&state.learning.lastRecall===q.q&&Number.isInteger(p.selected)&&p.selected>=0&&p.selected<q.options.length
    ?{q,selected:p.selected,ok:p.selected===q.answer,rewardReceipt:recallRewardReceipt(p,p.selected===q.answer)}:null;
}
// Recall feedback is one optional bridge into ordinary judged practice.
// Use canonical IDs and the real challenge gate; no substitute/unlock.
function recallPracticeCandidate(pattern){
  const seen=new Set();
  const candidates=CHALLENGES.filter(c=>{
    if(seen.has(c.id))return false;
    seen.add(c.id);
    return c.pattern===pattern&&unlocked(c);
  });
  const rank=c=>(state.solved.includes(c.id)?4:0)+(state.current===c.id?2:0)+(c.diff==='Easy'?0:1);
  return candidates.sort((a,b)=>rank(a)-rank(b))[0]||null;
}
function renderRecallPractice(){
  const box=$('#recallPractice'),pending=recallPending();
  if(!box)return;
  const c=pending&&recallPracticeCandidate(pending.q.pattern);
  const existing=box.querySelector('[data-recall-practice]');
  if(!c){if(existing)box.replaceChildren();box.hidden=true;return}
  box.hidden=false;
  if(existing?.dataset.recallPractice===c.id)return;
  box.innerHTML=`<p class="muted">Apply ${esc(pending.q.pattern)} in a real coding problem (optional).</p><button type="button" class="btn" data-recall-practice="${esc(c.id)}" onclick="launchRecallPractice(this)">Practice: ${esc(c.title)}</button>`;
}
function launchRecallPractice(button){
  const box=$('#recallPractice'),pending=recallPending();
  if(!pending||!box?.contains(button)||!button.matches('[data-recall-practice]'))return;
  const c=recallPracticeCandidate(pending.q.pattern);
  if(!c||c.id!==button.dataset.recallPractice){renderRecallPractice();return}
  // Ordinary practice owns draft/context isolation and real Python grading.
  // Keep pending feedback until the learner explicitly taps Next recall.
  selectChallenge(c.id);
}
function refreshRecallRewardReceipt(){
  const label=$('#recallRewardReceipt'),pending=recallPending();
  if(!label||!pending?.rewardReceipt)return;
  const text=recallRewardText(pending.rewardReceipt);
  if(label.textContent!==text)label.textContent=text;
}
function recallCardContent(q,pending,presentation){
  if(!pending)return `<span class="tag">${esc(q.scenario?'Which approach?':q.pattern)}</span><p><b>${esc(q.q)}</b></p>${presentation.order.map(i=>`<button class="recall-option" data-recall-choice="${i}" onclick="answerRecall(${i},this)">${esc(q.options[i])}</button>`).join('')}`;
  const example=recallPairExample(q.pattern);
  const receipt=pending.rewardReceipt?recallRewardText(pending.rewardReceipt):'';
  return `<div class="feedback ${pending.ok?'pass':'fail'}"><b>${pending.ok?'✅ Correct':'❌ Not quite'}</b><br>${esc(q.options[q.answer])}${q.scenario?`<p><strong>${esc(q.pattern)}</strong> · ${esc(q.why)}</p>`:''}</div>${example?`<p id="recallPairExample">${example}</p>`:''}${receipt?`<p id="recallRewardReceipt" aria-live="polite">${esc(receipt)}</p>`:''}<button class="btn" data-recall-next${example?' aria-describedby="recallPairExample"':''} onclick="nextRecall(this)">Next recall</button>`;
}
function answerRecall(index,button){
  const drill=$('#recallDrill'),card=drill?.closest('[data-recall-card]');
  if(!drill?.contains(button)||recallPending()||!button.matches('[data-recall-choice]')||Number(button.dataset.recallChoice)!==Number(index))return;
  const q=RECALL_QUESTIONS.find(item=>item.q===card?.dataset.recallQuestion);
  if(!q||!Number.isInteger(Number(index))||index<0||index>=q.options.length)return;
  const ok=Number(index)===q.answer,baseResearch=ok?4:0;
  state.learning.recallTotal++;
  if(ok){state.learning.recallCorrect++;state.research+=baseResearch}
  else state.happiness=Math.max(25,state.happiness-1);
  state.learning.lastRecall=q.q;
  state.learning.pendingRecall={question:q.q,selected:Number(index),rewardReceipt:{baseResearch,dailyResearch:0}};
  persist(false);
  card.dataset.recallCard='feedback:'+q.q;
  drill.innerHTML=recallCardContent(q,recallPending());
  const accuracy=$('#recallAccuracy');
  accuracy.textContent=recallAccuracy();
  if(q.pattern==='Two Pointers')accuracy.insertAdjacentHTML('afterend',renderRecallPointerPrediction());
  const binaryPrediction=renderRecallBinaryPrediction(recallPending())||renderRecallOperationPrediction(recallPending());
  if(binaryPrediction)accuracy.insertAdjacentHTML('afterend',binaryPrediction);
  renderRecallPractice();
  drill.querySelector('button').focus({preventScroll:true});
}
function nextRecall(button){
  const drill=$('#recallDrill');
  if(!recallPending()||!drill?.contains(button)||!button.matches('[data-recall-next]'))return;
  state.learning.pendingRecall=null;state.learning.recallPresentation=null;
  persist(false);
  renderLearning();
}

function learningCityChoice(c,job,noteId){
  const building=job.buildingId==='park'?'Recovery Park':'Housing Block';
  const jobLabel=job.depot?'Start supply depot job':'Start '+building+' job';
  return `<div class="playlist-city-choice">
    <b>${esc(c.title)} · ${building} ${job.depot?'depot job':'city job'}</b>
    <p class="muted" id="${noteId}">${esc(job.brief)} Regular practice does not complete this city job.</p>
    <div class="playlist-city-actions">
      <button type="button" class="btn primary" data-playlist-city-job aria-describedby="${noteId}">${jobLabel}</button>
      <button type="button" class="btn" data-playlist-ordinary aria-describedby="${noteId}">Practice: ${esc(c.title)}</button>
    </div>
  </div>`;
}
function bindLearningCityChoice(container,c,job,refresh,statusId){
  container.querySelector('[data-playlist-ordinary]').onclick=()=>selectChallenge(c.id);
  container.querySelector('[data-playlist-city-job]').onclick=()=>{
    const C=window.Codeopolis;
    if(!C?.ManualConstructionLoop?.launchPlaylistNeighborhoodJob(state,C.game?.world,job)){
      refresh();
      const status=document.getElementById(statusId);
      if(status)status.textContent='That city job is no longer available.';
      return;
    }
    // Switching modes can reuse the same problem editor; update its brief
    // after attaching the verified City origin, without replacing the draft.
    renderChallenge();
  };
}
function renderAdaptiveCoachChoice(c=adaptiveQueue(1)[0]){
  const container=$('#learningCoachChoice');
  if(!container)return;
  const C=window.Codeopolis;
  const job=c&&C?.ManualConstructionLoop?.playlistNeighborhoodOffer?.(state,C.game?.world,c.id);
  container.innerHTML=job?learningCityChoice(c,job,'learningCoachJobNote')
    :'<button class="btn primary" onclick="selectRecommended()">Practice highest priority</button>';
  if(job)bindLearningCityChoice(container,c,job,renderAdaptiveCoachChoice,'learningCoachStatus');
}

function renderPlaylistChoices(){
  const container=$('#learningPlaylistChoices');
  if(!container)return;
  const C=window.Codeopolis, flow=C?.ManualConstructionLoop, world=C?.game?.world;
  const playlist=PRACTICE_PLAYLISTS[state.learning.playlist]||PRACTICE_PLAYLISTS.adaptive;
  const choices=playlistChallenges().slice(0,playlist.visibleLimit??10);
  // Keep the real city handoff visible in the default mix, without changing
  // the order of the other recommendations or any themed mix.
  const depot=flow?.playlistNeighborhoodOffer?.(state,world,'max-profit');
  if(depot&&state.learning.playlist==='adaptive'){
    const index=choices.findIndex(c=>c.id===depot.challengeId);
    const stock=index>=0?choices.splice(index,1)[0]:CHALLENGES.find(c=>c.id===depot.challengeId);
    if(stock)choices.unshift(stock);
  }
  if(!choices.length){
    const gate=playlistUnlockGate(state.learning.playlist);
    if(!gate){container.innerHTML='<span class="muted">No missions from this mix are open yet.</span>';return}
    const age='Age '+(['I','II','III','IV','V','VI'][gate.age-1]||gate.age);
    const lock=gate.prerequisite
      ?(state.eraLevel>=gate.age?`${age} reached. Solve ${gate.prerequisite} to open ${gate.problem}.`
        :`First opens at ${age}. Solve ${gate.prerequisite} to open ${gate.problem}.`)
      :`First opens at ${age}.`;
    const starterCity=()=>Boolean(C?.R14PlayerAcceptance?.firstRun?.());
    const starter=starterCity();
    container.innerHTML=`<div class="playlist-city-choice"><p id="learningUnlockNote">${esc(lock)}${starter?' Place your first building to open Town Center.':''}</p>
      <div class="playlist-city-actions"><button type="button" class="btn" data-playlist-town aria-describedby="learningUnlockNote">${starter?'Go to starter City':'See Town Center requirements'}</button></div></div>`;
    container.querySelector('[data-playlist-town]').onclick=()=>{
      if(!playlistUnlockGate(state.learning.playlist)){renderPlaylistChoices();return}
      const goToCity=()=>{if(C?.ionicShell?.go)C.ionicShell.go('city');else switchTab('city')};
      // The first-run City already knows whether to earn, resume, or build.
      // Town Center is not on that map until the first building is placed.
      if(starterCity()){goToCity();return}
      const town=C?.phaserCity?.ages;
      if(!town?.open){
        const status=$('#learningPlaylistStatus');
        if(status)status.textContent='The city is still opening. Try again in a moment.';
        return;
      }
      // Navigate only; Town Center reads the current gate and never advances on open.
      goToCity();
      town.open();
    };
    return;
  }
  let offered=null;
  container.innerHTML=choices.map(c=>{
    const job=c.id==='max-profit'?depot:flow?.playlistNeighborhoodOffer?.(state,world,c.id);
    if(!job)return `<button class="btn mini" onclick="selectChallenge('${c.id}')">${esc(c.title)}</button>`;
    offered={c,job};
    return learningCityChoice(c,job,'learningCityJobNote');
  }).join(' ');
  if(offered)bindLearningCityChoice(container,offered.c,offered.job,renderPlaylistChoices,'learningPlaylistStatus');
}

function renderLearning(){const tab=$('#learningTab');if(!tab)return;const queue=adaptiveQueue(8),playlist=PRACTICE_PLAYLISTS[state.learning.playlist]||PRACTICE_PLAYLISTS.adaptive;const pending=recallPending(),presentation=pending?null:recallPresentation(),q=pending?.q||presentation.q;const playlistOptions=Object.entries(PRACTICE_PLAYLISTS).map(([key,p])=>`<option value="${key}" ${state.learning.playlist===key?'selected':''}>${esc(p.name)}</option>`).join('');const markup=`
<div class="learning-grid">
  <section class="learning-card"><h3>🧭 Adaptive Coach</h3><p class="muted">Scores problems using mastery strength, time decay, failures, district weakness, and whether a problem is new.</p><div id="learningCoachChoice"></div><div id="learningCoachStatus" class="muted" role="status"></div><div class="adaptive-list">${queue.map((c,i)=>{const m=masteryFor(c.id);return `<button class="adaptive-row" onclick="selectChallenge('${c.id}')"><b>${i+1}. ${esc(c.title)}</b><span>${esc(c.pattern)} · strength ${effectiveStrength(c)}% ${dueForAdaptive(c)?'· REVIEW DUE':''}</span></button>`}).join('')}</div></section>
  <section class="learning-card"><h3>🗂️ Practice Playlist</h3><select class="learning-select" onchange="setPlaylist(this.value)">${playlistOptions}</select><p class="muted">${esc(playlist.description)}</p><div id="learningPlaylistChoices"></div><div id="learningPlaylistStatus" class="muted" role="status"></div></section>
  <section class="learning-card"><h3>⏱️ Interview Mode</h3><div id="interviewTimer"></div><p class="muted">Timer is deliberately client-side and does not auto-fail you. The goal is realistic pacing plus post-session reflection.</p></section>
  <section class="learning-card" data-recall-card="${esc((pending?'feedback:':'question:')+q.q)}" data-recall-question="${esc(q.q)}"><h3>🧠 Recall Drill</h3><div id="recallDrill">${recallCardContent(q,pending,presentation)}</div><div id="recallAccuracy" class="muted" role="status">${recallAccuracy()}</div>${pending&&q.pattern==='Two Pointers'?renderRecallPointerPrediction():''}${pending?(renderRecallBinaryPrediction(pending)||renderRecallOperationPrediction(pending)):''}<div id="recallPractice" hidden></div></section>
</div>`;
  // Update the other Learn cards without ever detaching the same Recall
  // card. This preserves focus, the pending explanation and optional retry.
  const grid=tab.querySelector(':scope > .learning-grid');
  const template=document.createElement('template');template.innerHTML=markup.trim();
  const fresh=template.content.firstElementChild;
  const existing=grid?.querySelector(':scope > [data-recall-card]'),next=fresh.querySelector('[data-recall-card]');
  if(grid&&existing&&existing.dataset.recallCard===next.dataset.recallCard&&grid.children.length===fresh.children.length){
    const previous=[...grid.children],incoming=[...fresh.children];
    for(let i=0;i<previous.length;i++)if(previous[i]!==existing)previous[i].replaceWith(incoming[i]);
  }else if(grid)grid.replaceWith(fresh);
  else tab.append(fresh);
  window.CodeopolisAnytimePythonPractice?.mount(tab);
  renderAdaptiveCoachChoice(queue[0]);renderPlaylistChoices();renderRecallPractice();renderTimer()
}

// Refresh on entry, including placement/removal that occurred while Learn was closed.
const baseLearningSwitchTab=switchTab;
switchTab=function(name){const result=baseLearningSwitchTab.apply(this,arguments);if(name==='learning'){renderAdaptiveCoachChoice();renderPlaylistChoices();renderRecallPractice()}return result};

const baseRender=render;
render=function(){baseRender();renderLearning();showWalkthroughButton();const phase=$('#phaseLabel');if(phase)phase.textContent='Phase 4 · Adaptive Learning'};

const baseRenderMission=renderMission;
renderMission=function(){const choices=state.learning.playlist==='adaptive'?adaptiveQueue(12):playlistChallenges();const filtered=choices.length?choices:CHALLENGES.filter(unlocked);mission.innerHTML=filtered.slice(0,18).map(c=>{const m=masteryFor(c.id),strength=effectiveStrength(c);return `<button class="btn" style="width:100%;margin:4px 0;text-align:left" onclick="selectChallenge('${c.id}')">${state.solved.includes(c.id)?'✅':'▶️'} ${esc(c.title)} <span class="muted">· ${esc(c.pattern)} · ${strength}%${dueForAdaptive(c)?' · review':''}</span></button>`}).join('');};

const baseNextChallenge=nextChallenge;
nextChallenge=function(){if(state.learning.playlist&&state.learning.playlist!=='adaptive'){const next=chooseNextAdaptive();if(next){state.current=next.id;persist();switchTab('challenge');return}}const recommended=adaptiveQueue(2).find(c=>c.id!==state.current);if(recommended&&state.eraLevel>=3){state.current=recommended.id;persist();switchTab('challenge');return}baseNextChallenge()};

const baseRenderStats=renderStats;
renderStats=function(){baseRenderStats();const root=$('#statsTab');if(!root)return;const unlockedProblems=CHALLENGES.filter(unlocked),avg=unlockedProblems.length?Math.round(unlockedProblems.reduce((s,c)=>s+effectiveStrength(c),0)/unlockedProblems.length):0,due=unlockedProblems.filter(dueForAdaptive).length;root.insertAdjacentHTML('afterbegin',`<div class="phase4-metrics"><div class="metric"><b>${CHALLENGES.length}</b><div class="muted">problem bank</div></div><div class="metric"><b>${avg}%</b><div class="muted">effective mastery</div></div><div class="metric"><b>${due}</b><div class="muted">adaptive reviews due</div></div><div class="metric"><b>${state.learning.recallTotal?Math.round(state.learning.recallCorrect/state.learning.recallTotal*100):0}%</b><div class="muted">recall accuracy</div></div></div>`)};

// Ensure the new layer is visible immediately after app.js finishes its initial render.
render();
