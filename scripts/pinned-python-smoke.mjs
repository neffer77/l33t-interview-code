// Exercise the exact staged interpreter, not system CPython or a stub.
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
const version=JSON.parse(fs.readFileSync('package.json','utf8')).dependencies.pyodide;
const base=path.resolve(process.argv[2]||'_site','vendor/pyodide',version)+path.sep;
const {loadPyodide}=await import(pathToFileURL(path.join(base,'pyodide.mjs')).href);
const python=await loadPyodide({indexURL:base,packageBaseUrl:base});
assert.equal(python.version,version);
const result=JSON.parse(await python.runPythonAsync(`
import json, collections, heapq
def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target-n in seen:
            return [seen[target-n], i]
        seen[n]=i
    return []
h=[]
for value in [-3,0,4,4]:
    heapq.heappush(h,value)
json.dumps([two_sum([3,3],6),two_sum([1,9,3],4),len(set([1,1,2])),collections.Counter(['a','b','a'])['a'],heapq.heappop(h)])
`));
assert.deepEqual(result,[[0,1],[0,2],2,2,-3]);
console.log('Exact staged Pyodide '+version+' passes real Python dictionary, set, Counter and heap operations.');
