/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
let a;
const b = new WeakMap(),
    c = new WeakMap(),
    d = new WeakMap(),
    e = new WeakMap(),
    f = new WeakMap();

function g(h) {
    return new Proxy(h, {
        get(i, j, k) {
            if (i instanceof IDBTransaction) {
                if ("done" === j) return c.get(i);
                if ("objectStoreNames" === j) return i.objectStoreNames || d.get(i);
                if ("store" === j) return k.objectStoreNames[1] ? void 0 : k.objectStore(k.objectStoreNames[0])
            }
            return l(i[j])
        },
        has(i, j) {
            return i instanceof IDBTransaction && ("done" === j || "store" === j) || Reflect.has(i, j)
        },
        set(i, j, k) {
            return i[j] = k, !0
        }
    })
}

function h(i) {
    if (i instanceof IDBRequest) return function(p) {
        const q = new Promise(((r, s) => {
            const t = () => {
                    p.removeEventListener("success", u), p.removeEventListener("error", v)
                },
                u = () => {
                    r(l(p.result)), t()
                },
                v = () => {
                    s(p.error), t()
                };
            p.addEventListener("success", u), p.addEventListener("error", v)
        }));
        return q.then((r => {
            r instanceof IDBCursor && b.set(r, p)
        })), q
    }(i);
    if (f.has(i)) return f.get(i);
    const j = new Promise(((p, q) => {
        const r = () => {
                i.removeEventListener("complete", s), i.removeEventListener("error", t), i.removeEventListener("abort", t)
            },
            s = () => {
                p(), r()
            },
            t = () => {
                q(i.error || new DOMException("AbortError", "AbortError")), r()
            };
        i.addEventListener("complete", s), i.addEventListener("error", t), i.addEventListener("abort", t)
    }));
    return f.set(i, j), j
}

function i(j, k) {
    const p = j.transaction(k, "readonly");
    return p.store || (p.store = p.objectStore(k)), d.set(p, j.objectStoreNames), c.set(p, h(p)), g(p)
}
class j {
    constructor(k) {
        e.set(this, k)
    }
    get name() {
        return e.get(this).name
    }
    get version() {
        return e.get(this).version
    }
    get objectStoreNames() {
        return e.get(this).objectStoreNames
    }
    get done() {
        return (a || (a = h(this))).then((() => {}))
    }
    close() {
        e.get(this).close()
    }
    transaction(k, p, ...q) {
        const r = e.get(this).transaction(k, p, ...q);
        d.set(r, k), c.set(r, h(r));
        const s = g(r);
        return q[0] && q[0](s, (t => {
            t.done.catch((() => {})), t.abort()
        })), s
    }
    add(k, p, q) {
        return i(e.get(this), k).add(p, q)
    }
    clear(k) {
        return i(e.get(this), k).clear()
    }
    count(k, p) {
        return i(e.get(this), k).count(p)
    }
    delete(k, p) {
        return i(e.get(this), k).delete(p)
    }
    get(k, p) {
        return i(e.get(this), k).get(p)
    }
    getAll(k, p, q) {
        return i(e.get(this), k).getAll(p, q)
    }
    getAllFromIndex(k, p, q, r) {
        return i(e.get(this), k).getFromIndex(p, q, r)
    }
    getAllKeys(k, p, q) {
        return i(e.get(this), k).getAllKeys(p, q)
    }
    getAllKeysFromIndex(k, p, q, r) {
        return i(e.get(this), k).getKeysFromIndex(p, q, r)
    }
    getFromIndex(k, p, q) {
        return i(e.get(this), k).getFromIndex(p, q)
    }
    getKey(k, p) {
        return i(e.get(this), k).getKey(p)
    }
    getKeyFromIndex(k, p, q) {
        return i(e.get(this), k).getKeyFromIndex(p, q)
    }
    put(k, p, q) {
        return i(e.get(this), k).put(p, q)
    }
}

function k(p) {
    return p instanceof IDBCursor ? new Proxy(p, {
        get(q, r) {
            if ("value" === r) return l(q.value);
            const s = q[r];
            return "function" == typeof s ? s.bind(q) : s
        }
    }) : p
}

function l(p) {
    if ("function" == typeof p) return g(p);
    if (p instanceof IDBRequest) return h(p);
    if (p instanceof IDBTransaction) return g(p);
    if (p instanceof IDBCursor) return k(p);
    const q = new WeakMap,
        r = {
            get(s, t) {
                if (q.has(s)) {
                    const u = q.get(s)[t];
                    if (void 0 !== u) return u
                }
                let v = s[t];
                return "function" == typeof v && (v = g(v)), "value" === t && (v = l(v)), q.has(s) || q.set(s, {}), q.get(s)[t] = v, v
            }
        };
    return new Proxy(p, r)
}
async function* m(p) {
    let q = await p;
    if (!q) return;
    for (b.set(q, b.get(p)), p = void 0; q;) yield k(q), q = await q.continue()
}
const n = ["get", "getKey", "getAll", "getAllKeys", "count"],
    o = ["put", "add", "delete", "clear"];
async function openDB(p, q, {
    blocked: r,
    blocking: s,
    terminated: t,
    upgrade: u
} = {}) {
    const v = indexedDB.open(p, q),
        w = h(v);
    return u && v.addEventListener("upgradeneeded", (x => {
        u(new j(v.result), x.oldVersion, x.newVersion, g(v.transaction))
    })), r && v.addEventListener("blocked", (x => r(x.oldVersion, x.newVersion, x))), w.then((x => (s && x.addEventListener("versionchange", (y => s(x.version, y.newVersion, y))), t && x.addEventListener("close", (() => t())), x))).catch((x => {
        throw x
    })), w
}
async function deleteDB(p, {
    blocked: q
} = {}) {
    const r = indexedDB.deleteDatabase(p);
    return q && r.addEventListener("blocked", (s => q(s.oldVersion, s))), h(r).then((() => {}))
}
const wrap = p => new j(p),
    unwrap = p => e.get(p);
export {
    deleteDB,
    openDB,
    unwrap,
    wrap
};
//# sourceMappingURL=index.js.map
