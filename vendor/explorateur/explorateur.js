// node_modules/svelte/src/internal/shared/utils.js
var me = Array.isArray, ot = Array.prototype.indexOf, pc = Array.prototype.includes, bc = Array.from, i = Object.defineProperty, a = Object.getOwnPropertyDescriptor, o = Object.getOwnPropertyDescriptors, s = Object.prototype, c = Array.prototype, l = Object.getPrototypeOf, u = Object.isExtensible, d = Object.prototype.hasOwnProperty;
function f(e) {
	return typeof e == "function";
}
var p = () => {};
function m(e) {
	return typeof e?.then == "function";
}
function h(e) {
	return e();
}
function g(e) {
	for (var t = 0; t < e.length; t++) e[t]();
}
function _(e, t, n = !1) {
	return e === void 0 ? n ? t() : t : e;
}
function v(e, t) {
	if (Array.isArray(e)) return e;
	if (t === void 0) return Array.from(e);
	if (!(Symbol.iterator in Object(e))) {
		let n = Math.min(t, e.length);
		return Array.from({ length: n }, (t, n) => e[n]);
	}
	let n = [];
	for (let r of e) if (n.push(r), n.length === t) break;
	return n;
}
var y = 2048, b = 4096, x = 8192, S = 16384, C = 32768, w = 1 << 25, ee = 65536, te = 1 << 19, T = 1 << 28, ne = 1 << 20, re = 1 << 21, ie = 1 << 22, ae = 1 << 23, E = 1 << 26, oe = Symbol("$state"), se = Symbol("component"), ce = Symbol("legacy props"), le = Symbol("attributes"), ue = Symbol("class"), de = Symbol("style"), fe = Symbol("text"), pe = Symbol("form reset"), e = !!globalThis.document?.contentType && /* @__PURE__ */ globalThis.document.contentType.includes("xml"), 
// node_modules/svelte/src/constants.js
he = {}, ge = Symbol("uninitialized"), _e = "http://www.w3.org/2000/svg", ve = "http://www.w3.org/1998/Math/MathML";
function ye(e) {
	console.warn("https://svelte.dev/e/hydration_mismatch");
}
// node_modules/svelte/src/internal/client/dom/hydration.js
var D = !1;
function be(e) {
	D = e;
}
var xe = !1;
function Se(e) {
	xe = e;
}
var O;
function Ce(e) {
	if (e === null) throw ye(), he;
	return O = e;
}
function we() {
	return Ce(/* @__PURE__ */ ii(O));
}
function k(e) {
	if (D) {
		if (/* @__PURE__ */ ii(O) !== null) throw ye(), he;
		O = e;
	}
}
function Te(e = 1) {
	if (D) {
		for (var t = e, n = O; t--;) n = /* @__PURE__ */ ii(n);
		O = n;
	}
}
function Ee(e = !0) {
	for (var t = 0, n = O;;) {
		if (di(n) === 8) {
			var r = vi(n) ?? "";
			if (r === "]") {
				if (t === 0) return n;
				--t;
			} else (r === "[" || r === "[!" || r.startsWith("[?") || r[0] === "[" && !isNaN(Number(r.slice(1)))) && (t += 1);
		}
		var i = /* @__PURE__ */ ii(n);
		e && _i(n), n = i;
	}
}
function et(e) {
	if (!e || di(e) !== 8) throw ye(), he;
	return vi(e) ?? "";
}
// node_modules/svelte/src/internal/client/reactivity/equality.js
function tt(e) {
	return e === this.v;
}
function nt(e, t) {
	return e == e ? e !== t || typeof e == "object" && !!e || typeof e == "function" : t == t;
}
function rt(e) {
	return !nt(e, this.v);
}
// node_modules/svelte/src/internal/shared/errors.js
function it(e) {
	throw Error("https://svelte.dev/e/lifecycle_outside_component");
}
function at(e) {
	throw Error("https://svelte.dev/e/effect_update_depth_exceeded");
}
function t(e) {
	throw Error("https://svelte.dev/e/invalid_bundler_config");
}
// node_modules/svelte/src/internal/flags/index.js
var st = !1, 
// node_modules/svelte/src/internal/client/dom/task.js
ct = [];
function lt() {
	var e = ct;
	ct = [], g(e);
}
function ut(e) {
	if (ct.length === 0 && !yn) {
		var t = ct;
		queueMicrotask(() => {
			t === ct && lt();
		});
	}
	ct.push(e);
}
function dt() {
	for (; ct.length > 0;) lt();
}
// node_modules/svelte/src/internal/client/reactivity/status.js
var ft = ~(y | b);
function pt(e, t) {
	e.f = e.f & ft | t;
}
function mt(e) {
	e.f & 512 || e.edges === null ? pt(e, 0) : pt(e, b);
}
function ht(e, t) {
	return e === null && it({ name: t }), e.c ??= new Map((
	// node_modules/svelte/src/internal/shared/context.js
	function(e) {
		let t = e.p;
		for (; t !== null && t.c === null;) t = t.p;
		return t?.c ?? null;
	})(e) || void 0);
}
// node_modules/svelte/src/internal/client/context.js
var gt = null;
function _t(e) {
	gt = e;
}
function A(e) {
	return ht(gt, "getContext").get(e);
}
function vt(e, t) {
	return ht(gt, "setContext").set(e, t), t;
}
function j(e, t = !1, n) {
	gt = {
		p: gt,
		i: !1,
		c: null,
		e: null,
		s: e,
		x: null,
		r: U,
		l: st && !t ? {
			s: null,
			u: null,
			$: []
		} : null
	};
}
function M(e) {
	var t = gt, n = t.e;
	if (n !== null) {
		t.e = null;
		for (var r of n) oa(r);
	}
	return e !== void 0 && (t.x = e), t.i = !0, gt = t.p, yt(e);
}
function yt(e = {}) {
	return i(e, se, { value: !0 }), e;
}
function bt() {
	return !st || gt !== null && gt.l === null;
}
// node_modules/svelte/src/internal/client/custom-renderer/state.js
var xt = null;
function St(e = !1) {
	var t = U, n = H, r = gt, i = cn;
	return function(a = i) {
		lo(t), co(n), _t(r), Se(e), a !== null && !(t.f & 16384) && wt(a).activate();
	};
}
function Ct(e = !0) {
	Se(!1), lo(null), co(null), _t(null), e && cn?.deactivate();
}
function wt(e) {
	for (; e.merged !== null;) e = e.merged;
	return e;
}
/*#__NO_SIDE_EFFECTS__*/
function Tt(e) {
	var t = 2 | y;
	return U !== null && (U.f |= te), {
		ctx: gt,
		deps: null,
		dv: null,
		edges: null,
		effects: null,
		equals: tt,
		f: t,
		fn: e,
		reactions: null,
		mv: 0,
		rv: 0,
		v: ge,
		wv: 0,
		parent: U,
		ac: null
	};
}
/*#__NO_SIDE_EFFECTS__*/
function N(e) {
	let t = /* @__PURE__ */ Tt(e);
	return fo(t), t;
}
/*#__NO_SIDE_EFFECTS__*/
function Et(e) {
	let t = /* @__PURE__ */ Tt(e);
	return t.equals = rt, t;
}
function en(e) {
	var t = e.effects;
	if (t !== null) {
		e.effects = null;
		for (var n = 0; n < t.length; n += 1) ga(t[n]);
	}
}
function tn(e) {
	var t = U, n = e.parent;
	if (!no && n !== null && e.v !== ge && n.f & 24576) return console.warn("https://svelte.dev/e/derived_inert"), mt(e), e.v;
	lo(n);
	try {
		return en(e), ps(e);
	} finally {
		lo(t);
	}
}
function nn(e) {
	if (us(e)) {
		var t = _n?.records, n = t?.get(e), r = n === void 0 ? null : cs(e);
		if (n !== void 0 && as(n.deps, n.dv, r)) {
			if (ls(r)) return;
			t.delete(e), vs(e, n);
		} else tn(e);
	}
}
function rn(e) {
	return e;
}
function an(e) {
	if (e.effects !== null) for (let t of e.effects) t.teardown && t.fn !== null && ws(t);
}
// node_modules/svelte/src/internal/client/reactivity/batch.js
var on = null, sn = null, cn = null, ln = null, un = null;
function dn(e) {
	un = e;
}
function fn(e) {
	var t = un = {
		reverted_values: new Map(un?.reverted_values),
		derived_cache: null,
		parent: un
	};
	for (let [n, r] of e ?? []) t.reverted_values.set(n, r);
	return t;
}
function pn(e, t) {
	for (var n = un; n !== null; n = n.parent) {
		var r = n.reverted_values;
		if (t !== void 0) {
			var i = r.get(e);
			if (i === void 0 || i.v === hn(e)) continue;
			r.set(t, {
				v: t.v,
				wv: rs(),
				e: !1,
				assigned: !1
			});
		}
		r.delete(e), n.derived_cache?.clear();
	}
}
var mn = null;
function hn(e) {
	return (mn?.get(e) ?? e).v;
}
var gn = null, _n = null, vn = null, yn = !1, bn = null, xn = null, Sn = 0, Cn = 0;
function wn() {
	return ++Cn;
}
var Tn = 1, En = null, er = 0, tr = [], nr = [], rr = class e {
	id = Tn++;
	started = !1;
	linked = !0;
	prev = null;
	next = null;
	async_deriveds = null;
	current = /* @__PURE__ */ new Map();
	previous = /* @__PURE__ */ new Map();
	records = null;
	folded = [];
	#e = null;
	#t = null;
	#n = null;
	#r = [];
	#i = null;
	#a = null;
	#o = [];
	#s = null;
	#c = null;
	is_fork = !1;
	merged = null;
	merge_requests = null;
	constructor() {
		sn === null ? on = sn = this : (sn.next = this, this.prev = sn), sn = this;
	}
	#l() {
		return !1;
	}
	#u(e) {
		if (this.#s?.has(e)) return !0;
		if (this.#c?.has(e)) return !1;
		if (e.f & 268435456) return !0;
		for (var t = this.folded.length - 1; t >= 0; t--) {
			var n = this.folded[t];
			if (n.#s?.has(e)) return !0;
			if (n.#c?.has(e)) return !1;
		}
		return !1;
	}
	is_skipped(e) {
		for (var t = e; t !== null; t = t.parent) if (this.#u(t)) return !0;
		return !1;
	}
	is_blocked_by(e, t = null) {
		return !1;
	}
	is_boundary_ready(e) {
		return !0;
	}
	skip_effect(e) {
		(this.#s ??= /* @__PURE__ */ new Set()).add(e), this.#c?.delete(e);
	}
	unskip_effect(e) {
		(this.#s?.delete(e) || !this.#c?.has(e) && e.f & 268435456) && this.revalidate_branch(e), (this.#c ??= /* @__PURE__ */ new Set()).add(e);
	}
	get has_skipped_branches() {
		return this.#s !== null && this.#s.size > 0;
	}
	unskip_new_effect(e) {
		(this.#c ??= /* @__PURE__ */ new Set()).add(e);
	}
	revalidate_branch(e) {
		for (var t = e.first; t !== null; t = t.next) {
			var n = t.f;
			!(n & 24576) && !this.#u(t) && (!(n & 131168) && t.fn !== null && this.schedule(t, b), this.revalidate_branch(t));
		}
	}
	#d(e) {
		var t = [];
		for (let i of this.#o) if (!(i.f & 24576 || !(i.f & 6144))) {
			for (var n = i, r = !1; n.parent !== null;) if ((n = n.parent).f & 96) {
				if (n.wv === e) {
					r = !0;
					break;
				}
				n.wv = e;
			}
			r || t.push(n);
		}
		return this.#o = [], t;
	}
	#f() {
		for (var e = this; e !== null;) e = e.#p();
	}
	#p() {
		if (cn = ln = this, this.#n !== null && this.#r.length > 0) {
			for (let e of this.#r) {
				var t = this.#n.get(e) ?? 0;
				t <= 1 ? this.#n.delete(e) : this.#n.set(e, t - 1);
			}
			this.#r.length = 0;
		}
		if (un?.derived_cache?.clear(), this.started = !0, En = this.id, this.#a !== null) {
			for (let [e, t] of this.#a) this.#x(e, t);
			this.#a.clear();
		}
		this.activate();
		var n = bn = [], r = [], i = xn = [];
		for (er + 1; this.#o.length > 0;) {
			Sn++ > 1e3 && (this.#C(), or());
			var a = ++er, o = this.#d(a);
			tr.push(o), nr.push(a);
			try {
				for (let e = 0; e < o.length; e++) {
					var s = o[e];
					s.f & 16384 || this.#m(s, n, r, a);
				}
			} catch (e) {
				let t = this.#l();
				if (t) this.#y(r), this.#y(n), this.#y(this.#o), this.#y(i);
				else {
					for (let e of this.#o) pt(e, 0);
					for (let e of i) pt(e, 0);
				}
				this.#o = [];
				for (let e of o) gr(e, 0);
				throw t || this.discard(), e;
			} finally {
				tr.pop(), nr.pop();
			}
			if (this.#o.length > 0) {
				for (let e of r) this.#o.push(e);
				for (let e of n) this.#o.push(e);
				r.length = 0, n.length = 0;
			}
		}
		if (cn = null, i.length > 0) {
			var c = e.ensure();
			for (let e of i) e.f & 6144 && c.schedule(e, b);
		}
		if (xn = bn = null, this.merge_requests !== null && this.merge_requests.size > 0) {
			let e = Array.from(this.merge_requests, wt).filter((e) => e !== this && e.linked && !e.is_fork).sort((e, t) => e.id - t.id);
			if (this.merge_requests.clear(), e.length > 0) {
				this.#y(r), this.#y(n);
				for (var l = this, u = e.length; u--;) {
					var d = e[u];
					d !== l && (d.#_(l), l = d);
				}
				return l;
			}
		}
		let f = this.#h();
		if (f) return this.#y(r), this.#y(n), f.#_(this), f;
		this.#S(!0), this.#b(this.#e);
		var p = sr, m = cr;
		try {
			sr = !0, fr(n, fr(r));
		} finally {
			sr = p, cr = m;
		}
		this.#i?.resolve();
		var h = cn;
		if (this.#n?.size || this.#o.length !== 0 && h === null || this.#C(), h !== null && un !== null) for (let [e, t] of un.reverted_values) h.previous.get(e)?.wv !== t.wv && un.reverted_values.delete(e);
		return h;
	}
	#m(e, t, n, r) {
		e.wv = r - 1;
		for (var i = e.first; i !== null;) {
			var a = i.f, o = !!(a & 96);
			if (!(o && i.wv < r || a & 139264 || this.#u(i)) && i.fn !== null) {
				o ? a & 64 && (i.wv = r - 1) : a & 4 ? t.push(i) : a & 1048576 ? n.push(i) : us(i) && ws(i);
				var s = i.first;
				if (s !== null) {
					i = s;
					continue;
				}
			}
			for (; i !== null;) {
				var c = i.next;
				if (c !== null) {
					i = c;
					break;
				}
				i = i.parent;
			}
		}
	}
	#h() {
		for (var e = this.prev; e !== null; e = e.prev) if (!e.is_fork && this.#g(e)) return e;
		return null;
	}
	#g(e) {
		for (let t of this.current.keys()) if (e.current.has(t)) return !0;
		return !1;
	}
	#_(e) {
		if (e.merge_requests !== null) {
			for (let t of e.merge_requests) (this.merge_requests ??= /* @__PURE__ */ new Set()).add(t);
			e.merge_requests.clear();
		}
		for (let [t, n] of e.current) {
			if (!this.previous.has(t)) {
				let n = e.previous.get(t);
				n && this.previous.set(t, n);
			}
			this.current.set(t, n);
		}
		for (let [t, n] of e.records ?? []) t.f & 16 || (this.records?.get(t), (this.records ??= /* @__PURE__ */ new Map()).set(t, n), e.records?.delete(t));
		if (e.#r.length > 0) {
			for (let t of e.#r) this.#r.push(t);
			e.#r.length = 0;
		}
		if (e.#a !== null) {
			for (let [t, n] of e.#a) this.#v(t, n);
			e.#a.clear();
		}
		let t = () => e.discard();
		this.oncommit(t), this.ondiscard(t), e.merged = this, e.#C();
	}
	#v(e, t) {
		(t === 2048 || this.#a?.get(e) !== 2048) && (this.#a ??= /* @__PURE__ */ new Map()).set(e, t);
	}
	#y(e) {
		for (var t = 0; t < e.length; t += 1) {
			var n = e[t], r = n.f & (y | b);
			r !== 0 && (this.#v(n, n.dv === null ? b : r), pt(n, 0));
		}
	}
	capture(e, t, n, r = !1, i = null) {
		var a = this.previous.get(e), o = function(e, t) {
			for (var n = e.next; n !== null && (n.is_fork || !n.current.has(t));) n = n.next;
			return n;
		}(this, e);
		a === void 0 && ((a = o?.previous.get(e)) !== void 0 || e.v === ge && e.f & 4194306 || (a = {
			v: e.v,
			wv: e.wv,
			e: (e.f & ae) !== 0,
			assigned: (e.f & E) !== 0
		}), a !== void 0 && this.previous.set(e, a)), no ? pn(e) : a !== void 0 && (un?.reverted_values.set(e, a), un?.derived_cache?.clear());
		var s = {
			v: t,
			wv: n ? e.wv : rs(),
			e: r,
			assigned: !!(e.f & 2),
			async: (e.f & ie) !== 0
		};
		this.current.set(e, s), sr && (cr ??= /* @__PURE__ */ new Set()).add(e), mn?.set(e, s), n && ts(), gn?.delete(e), !this.is_fork && o !== null && o.previous.set(e, s), !this.is_fork && !n && o === null && function(e, t) {
			ts(), e.v = t.v, e.wv = t.wv, e.f = t.e ? e.f | ae : e.f & ~ae, e.f & 2 && (e.f |= E, mt(e));
		}(e, s), n || (Cn++, this.mark(e, y, i));
	}
	deactivate() {
		cn = ln = _n = null;
	}
	flush() {
		var e = fn(this.previous);
		try {
			this.#f();
		} finally {
			Sn = 0, xn = bn = vn = null, un = e.parent, this.deactivate();
		}
	}
	discard() {
		this.#b(this.#t), this.#C(), this.#i?.resolve();
	}
	commit_writes() {}
	increment(e) {}
	decrement(e) {}
	oncommit(e) {
		(this.#e ??= /* @__PURE__ */ new Map()).set(e, ur?.size ? ur : null);
	}
	ondiscard(e) {
		(this.#t ??= /* @__PURE__ */ new Map()).set(e, ur?.size ? ur : null);
	}
	#b(e) {
		e !== null && e.size !== 0 && (nc(() => {
			for (let [n, r] of e) if (r === null) n(this);
			else {
				var t = fn();
				for (let [e, n] of r) t.reverted_values.has(e) && t.reverted_values.set(e, n);
				try {
					n(this);
				} finally {
					un = t.parent;
				}
			}
		}), e.clear());
	}
	settled() {
		return (this.#i ??= function() {
			var e, t;
			return {
				promise: new Promise((n, r) => {
					e = n, t = r;
				}),
				resolve: e,
				reject: t
			};
		}()).promise;
	}
	static ensure() {
		if (cn === null) {
			let t = cn = new e();
			ln === null && !yn && ut(() => {
				t.started || t.flush();
			});
		}
		return cn;
	}
	activate() {
		cn = this, _n = this, En !== this.id && (En = null);
	}
	with_view(e) {
		return _n === this ? e() : function(e) {
			var t = _n;
			_n = null;
			try {
				return e();
			} finally {
				_n = t;
			}
		}(() => (this.activate(), e()));
	}
	get_record(e) {
		return this.records?.get(e);
	}
	mark(e, t, n = null) {
		var r = e.reactions;
		if (r !== null) for (var i = bt(), a = r.length, o = 0; o < a; o++) {
			var s = r[o], c = s.f;
			if (i || s !== U) {
				var l = (c & y) === 0;
				if (sa && c & 131072) {
					if (!this.is_fork) {
						l && pt(s, t);
						var u = s;
						pr.size === 0 && ut(mr), pr.set(u, this);
					}
				} else if (c & 2) {
					l && pt(s, t);
					var d = s;
					gn?.delete(d), d.mv !== Cn && (d.mv = Cn, this.mark(d, b, n));
				} else if (l) {
					var f = s;
					c & 16 && lr !== null && (pt(f, t), lr.add(f)), n === null ? this.schedule(f, t) : (pt(f, t), n.push(f));
				}
			}
		}
	}
	schedule(e, t) {
		vn = e, ln === this || !this.started && !this.is_fork && e === H || !this.started && !this.is_fork && this.prev === null && this.next === null && _n === null ? this.#x(e, t) : (e.f & 2097152 || (t = b), this.#v(e, t));
	}
	#x(e, t) {
		e.f & 2048 || pt(e, t), this.#o.push(e);
	}
	#S(e = !1) {
		var t = this.records;
		if (t !== null) {
			this.records = null;
			for (let [n, r] of t) n.f & 16386 || (e && vs(n, r), bs(n));
		}
	}
	#C() {
		if (this.linked) {
			var e = this.prev, t = this.next;
			e === null ? on = t : e.next = t, t === null ? sn = e : t.prev = e, this.linked = !1, this.#S();
		}
	}
};
function ir(e) {
	return ar(e);
}
function ar(e) {
	var t = yn, n = _n === cn ? null : _n;
	yn = !0;
	try {
		var r;
		for (e && (ar(), r = e());;) {
			if (dt(), cn === null) return r;
			cn.flush();
		}
	} finally {
		yn = t, _n = n;
	}
}
function or() {
	try {
		at();
	} catch (e) {
		ta(e, vn);
	}
}
var sr = !1, cr = null, lr = null, ur = null;
function dr(e) {
	if ((e.f & 32772) != 4) return !1;
	for (var t = e.b; t !== null; t = t.parent) if (t.is_pending) return t.defer_effect(e), !0;
	return !1;
}
function fr(e, t = null) {
	var n = e.length;
	if (n === 0) return t;
	for (var r = 0; r < n;) {
		var i = e[r++];
		if (!(i.f & 24576) && !cn?.is_skipped(i) && !dr(i) && us(i)) {
			lr = /* @__PURE__ */ new Set();
			var a = go;
			if (ws(i), i.edges === null && i.first === null && i.nodes === null && i.teardown === null && i.ac === null && va(i), lr?.size > 0) {
				var o = un;
				t !== null && fn(t);
				var s = ur;
				ur = new Map(t);
				try {
					for (let e of lr) {
						if (e.f & 24576 || cn?.is_skipped(e)) continue;
						let t = [e], n = e.parent;
						for (; n !== null;) lr.has(n) && (lr.delete(n), t.push(n)), n = n.parent;
						for (let e = t.length - 1; e >= 0; e--) {
							let n = t[e];
							n.f & 24576 || cn?.is_skipped(n) || ws(n);
						}
					}
				} finally {
					ur = s, lr?.clear(), un = o;
				}
			}
			if (go !== a && cn !== null && cr !== null) for (let e of cr) {
				var c = cn.current.get(e);
				c !== void 0 && c.wv > a && (t ??= /* @__PURE__ */ new Map()).set(e, c);
			}
		}
		cr?.clear();
	}
	return lr = null, t;
}
var pr = /* @__PURE__ */ new Map();
function mr() {
	ir(() => {
		let e = pr;
		pr = /* @__PURE__ */ new Map();
		for (let [t, n] of e) {
			let e = hr.get(t);
			t.f & 16384 || !(t.f & 10240) && (t.f & 4096 || pt(t, b), us(t) === !1) || Sr(e);
		}
	});
}
var hr = /* @__PURE__ */ new WeakMap();
function gr(e, t) {
	if (!(t !== 0 && e.f & 32 && e.wv < t)) {
		pt(e, 0);
		for (var n = e.first; n !== null;) gr(n, t), n = n.next;
	}
}
function _r(e, t) {
	return {
		f: 0,
		v: e,
		reactions: null,
		equals: tt,
		rv: 0,
		wv: 0
	};
}
/*#__NO_SIDE_EFFECTS__*/
function P(e, t) {
	let n = _r(e, t);
	return fo(n), n;
}
/*#__NO_SIDE_EFFECTS__*/
function vr(e, t = !1, n = !0) {
	let r = _r(e);
	return t || (r.equals = rt), st && n && gt !== null && gt.l !== null && (gt.l.s ??= []).push(r), r;
}
function yr(e) {
	if (H !== null) {
		var t = H.f;
		(t & 131072 || !so && t & 4194322) && bt() && (uo === null || !uo.has(e)) && function(e) {
			throw Error("https://svelte.dev/e/state_unsafe_mutation");
		}();
	}
}
function F(e, t, n = !1) {
	return yr(e), br(e, t, n);
}
function br(e, t, n = !1) {
	return xr(e, n ? I(t) : t, xn);
}
function xr(e, t, n = null) {
	var r = e.equals(t) && !(e.f & 8388608), i = mn?.get(e);
	if (!r || i !== void 0 && (i.e || !e.equals.call(i, t))) {
		var a = rr.ensure();
		(e.f & 67110914) == 2050 && tn(e), a.capture(e, t, r, !1, n), bt() && U !== null && !(U.f & 6240) && function(e) {
			oo !== null && (ho ??= []).push(e);
		}(e);
	} else no && pn(e);
	return t;
}
function Sr(e) {
	{
		let t = e.v + 1;
		yr(e), xr(e, t, xn);
	}
}
function Cr(e) {
	br(e, e.v + 1);
}
function wr(e) {
	return ((no && e.wv <= ro ? un?.reverted_values.get(e) : void 0) ?? mn?.get(e) ?? e).v;
}
function I(e) {
	if (typeof e != "object" || !e || oe in e || se in e) return e;
	let t = l(e);
	if (t !== s && t !== c) return e;
	var n = /* @__PURE__ */ new Map(), r = me(e), i = /* @__PURE__ */ P(0), o = null, f = So, p = (e) => {
		if (So === f) return e();
		var t = H, n = So;
		co(null), Co(f);
		var r = e();
		return co(t), Co(n), r;
	};
	r && n.set("length", /* @__PURE__ */ P(e.length, o));
	var m = (e, t) => p(() => {
		var e = t?.writable ? t.value : ge, n = /* @__PURE__ */ P(e, o);
		try {
			n.v = I(e);
		} catch {}
		return n;
	});
	return new Proxy(e, {
		defineProperty(e, t, r) {
			"value" in r && r.configurable !== !1 && r.enumerable !== !1 && r.writable !== !1 || function(e) {
				throw Error("https://svelte.dev/e/state_descriptors_fixed");
			}(), yr(i);
			var a = n.get(t);
			return a === void 0 ? p(() => {
				var e = /* @__PURE__ */ P(r.value, o);
				return n.set(t, e), e;
			}) : br(a, r.value, !0), !0;
		},
		deleteProperty(e, t) {
			yr(i);
			var r = n.get(t);
			if (r === void 0) {
				var o = a(e, t);
				if (o === void 0) return !0;
				r = m(t, o), n.set(t, r);
			} else if (hn(r) === ge) return no && pn(r, i), !0;
			return br(r, ge), Cr(i), !0;
		},
		get(r, i, s) {
			if (i === oe) return e;
			var c = n.get(i);
			if (c === void 0) {
				var l = i in r, u = l ? a(r, i) : void 0;
				(!l || u?.writable || !u && H !== null) && (c = p(() => /* @__PURE__ */ P(u ? I(r[i]) : ge, o)), n.set(i, c));
			}
			if (c !== void 0) {
				var d = W(c);
				return d === ge ? Reflect.get(t, i, s) : d;
			}
			return Reflect.get(r, i, s);
		},
		getOwnPropertyDescriptor(e, t) {
			this.has?.(e, t);
			var r = Reflect.getOwnPropertyDescriptor(e, t), i = n.get(t);
			if (i === void 0 && r === void 0 && H !== null && (i = m(t, r), n.set(t, i)), i !== void 0) {
				var a = W(i);
				if (a === ge) return;
				if (r && "value" in r) r.value = a;
				else return {
					enumerable: !0,
					configurable: !0,
					value: a,
					writable: !0
				};
			}
			return r;
		},
		has(e, r) {
			if (r === oe) return !0;
			var i = n.get(r), s = i === void 0 && Reflect.has(e, r);
			return i !== void 0 || (U !== null || H !== null) && (!s || a(e, r)?.writable) ? (i === void 0 && (i = p(() => /* @__PURE__ */ P(s ? I(e[r]) : ge, o)), n.set(r, i)), W(i) !== ge || r in t) : s;
		},
		set(e, o, c, l) {
			yr(i);
			var d = n.get(o), f = a(e, o), h = d === void 0 ? f !== void 0 : hn(d) !== ge;
			if (!h && f === void 0 && o in e && (!(a(t, o) ?? a(s, o))?.writable || !u(e))) return !0;
			if (r && o === "length") for (var g = c; g < hn(d); g += 1) {
				var _ = n.get(g + "");
				_ === void 0 && g in e && (_ = m(g + "", a(e, g)), n.set(g + "", _)), _ !== void 0 && br(_, ge);
			}
			if (d === void 0) (!h || f?.writable) && (d = m(o, f), br(d, I(c)), n.set(o, d));
			else {
				var v = p(() => I(c));
				br(d, v);
			}
			if (f?.set && f.set.call(l, c), !h) {
				if (r && typeof o == "string") {
					var y = n.get("length"), b = Number(o);
					Number.isInteger(b) && b >= hn(y) && br(y, b + 1);
				}
				Cr(i);
			}
			return !0;
		},
		ownKeys(e) {
			W(i);
			var t = Reflect.ownKeys(e).filter((e) => {
				var t = n.get(e);
				return t === void 0 || wr(t) !== ge;
			});
			for (var [r, a] of n) wr(a) !== ge && !d.call(e, r) && t.push(r);
			return t;
		},
		setPrototypeOf() {
			(function(e) {
				throw Error("https://svelte.dev/e/state_prototype_fixed");
			})();
		}
	});
}
// node_modules/svelte/src/internal/client/dom/operations.js
var Tr, Er = t, ei = t;
function ti() {
	return document.createTextNode("");
}
function ni() {
	return document.createTextNode("");
}
/*@__NO_SIDE_EFFECTS__*/
function ri(e) {
	return Er.call(e);
}
/*@__NO_SIDE_EFFECTS__*/
function ii(e) {
	return ei.call(e);
}
function L(e, t) {
	if (!D) return /* @__PURE__ */ ri(e);
	var n = /* @__PURE__ */ ri(O);
	if (n === null) n = hi(O, ti());
	else if (t && di(n) !== 3) {
		var r = ti();
		return gi(n, r), Ce(r), r;
	}
	return t && ui(n), Ce(n), n;
}
function R(e, t = !1) {
	if (!D) {
		var n = /* @__PURE__ */ ri(e);
		return n instanceof Comment && vi(n) === "" ? /* @__PURE__ */ ii(n) : n;
	}
	if (t) {
		if (di(O) !== 3) {
			var r = ti();
			return O && gi(O, r), Ce(r), r;
		}
		ui(O);
	}
	return O;
}
function z(e, t = !1) {
	if (!D) return /* @__PURE__ */ ri(e);
	var n = L(e, t);
	return k(e), n;
}
function B(e, t = 1, n = !1) {
	let r = D ? O : e;
	for (var i; t--;) i = r, r = /* @__PURE__ */ ii(r);
	if (!D) return r;
	if (n) {
		if (di(r) !== 3) {
			var a = ti();
			return r === null ? i && function(e, t) {
				e.after(t);
			}(i, a) : gi(r, a), Ce(a), a;
		}
		ui(r);
	}
	return Ce(r), r;
}
function ai() {
	return ur !== null && (U.f & C) !== 0;
}
function oi(e, t, n) {
	return t == null || t === "http://www.w3.org/1999/xhtml" ? n ? document.createElement(e, { is: n }) : document.createElement(e) : n ? document.createElementNS(t, e, { is: n }) : document.createElementNS(t, e);
}
function si() {
	return document.createDocumentFragment();
}
function ci(e = "") {
	return document.createComment(e);
}
function li(e, t, n = "") {
	if (t.startsWith("xlink:")) e.setAttributeNS("http://www.w3.org/1999/xlink", t, n);
	else return e.setAttribute(t, n);
}
function ui(e) {
	if (e.nodeValue.length < 65536) return;
	let t = e.nextSibling;
	for (; t !== null && di(t) === 3;) t.remove(), e.nodeValue += t.nodeValue, t = e.nextSibling;
}
function di(e) {
	if (e != null) return e.nodeType;
}
function fi(e) {
	return e.nodeName;
}
function pi(e) {
	return e.lastChild;
}
function mi(e) {
	return e.parentNode;
}
function hi(e, t) {
	return e.appendChild(t);
}
function gi(e, t) {
	e.before(t);
}
function _i(e) {
	e.remove();
}
function vi(e) {
	return e.nodeValue;
}
function yi(e, t) {
	return e.getAttribute(t);
}
function bi(e, t) {
	e.removeAttribute(t);
}
function xi(e, t) {
	return e.hasAttribute(t);
}
function Si(e, t) {
	e.innerHTML = t;
}
function Ci(e, t, n, r) {
	e.addEventListener(t, n, r);
}
function wi(e, t, n, r) {
	e.style.setProperty(t, n, r);
}
function Ti(e, t) {
	e.style.removeProperty(t);
}
function Ei(e, t, n) {
	e.classList.toggle(t, n);
}
// node_modules/svelte/src/internal/client/error-handling.js
function ea(e) {
	var t = U;
	if (t === null) return e;
	if (!(t.f & 32768) && !(t.f & 4)) throw e;
	ta(e, t);
}
function ta(e, t) {
	if (e === he) throw e;
	if (!(t !== null && t.f & 16384)) {
		for (; t !== null;) {
			if (t.f & 128 && !(t.f & 33570816)) {
				if (!(t.f & 32768)) throw e;
				try {
					t.b.error(e);
					return;
				} catch (t) {
					e = t;
				}
			}
			t = t.parent;
		}
		throw e;
	}
}
// node_modules/svelte/src/internal/client/reactivity/effects.js
function na(e) {
	U === null && (H === null && function(e) {
		throw Error("https://svelte.dev/e/effect_orphan");
	}({ rune: e }), function(e) {
		throw Error("https://svelte.dev/e/effect_in_unowned_derived");
	}()), no && function(e) {
		throw Error("https://svelte.dev/e/effect_in_teardown");
	}({ rune: e });
}
function ra(e, t) {
	var n = U;
	n !== null && n.f & 8192 && (e |= x);
	var r = {
		ctx: gt,
		deps: null,
		dv: null,
		edges: null,
		nodes: null,
		f: e | y | 512,
		first: null,
		fn: t,
		last: null,
		next: null,
		parent: n,
		b: n && n.b,
		prev: null,
		teardown: null,
		wv: 0,
		ac: null,
		r: xt
	}, i = r;
	if (e & 4) bn === null ? rr.ensure().schedule(r, y) : bn.push(r);
	else if (t !== null) {
		try {
			ws(r);
		} catch (e) {
			throw ga(r), e;
		}
		i.edges === null && i.teardown === null && i.nodes === null && i.first === i.last && !(i.f & 524288) && (i = i.first, e & 16 && e & 65536 && i !== null && (i.f |= ee));
	}
	if (i !== null && (i.parent = n, n !== null && function(e, t) {
		var n = t.last;
		n === null ? t.last = t.first = e : (n.next = e, e.prev = n, t.last = e);
	}(i, n), H !== null && H.f & 2 && !(e & 64))) {
		var a = H;
		(a.effects ??= []).push(i);
	}
	return r;
}
function ia(e) {
	let t = ra(0, null);
	return pt(t, 0), t.teardown = e, t;
}
function aa(e) {
	na("$effect");
	var t = U.f;
	if (!H && t & 32 && gt !== null && !gt.i) {
		var n = gt;
		(n.e ??= []).push(e);
	} else return oa(e);
}
function oa(e) {
	return ra(4, e);
}
var sa = !1;
function ca(e) {
	return ra(4, e);
}
function la(e, t = 0) {
	return ra(t, e);
}
function V(e, t = [], n = [], r = []) {
	(
	// node_modules/svelte/src/internal/client/reactivity/async.js
	function(e, t, n, r) {
		r(t.map(bt() ? Tt : Et));
	})(r, t, n, (t) => {
		ra(0, () => {
			e(...t.map(W));
		});
	});
}
function ua(e, t = 0) {
	return ra(16 | t, e);
}
function da(e) {
	return ra(32 | te, e);
}
function fa(e) {
	var t = e.teardown;
	if (t !== null) {
		e.teardown = null;
		let n = no, r = ro, i = un, a = H;
		io(!0), co(null);
		try {
			t.call(null);
		} catch (t) {
			ta(t, e.parent);
		} finally {
			io(n, r), dn(i), co(a);
		}
	}
}
function pa(e, t = !1, n = null) {
	var r = n === null ? e.first : n.next;
	for (n === null && (e.first = e.last = null); r !== null;) {
		var i = r.next;
		r.f & 64 ? (n !== null && va(r), ha(r)) : ga(r, t), r = i;
	}
}
function ma(e) {
	for (var t = e.first; t !== null;) {
		var n = t.next;
		t.f & 64 ? (va(t), ha(t)) : t.f & 32 || ga(t), t = n;
	}
}
function ha(e) {
	e.parent = e.prev = e.next = null, function(e) {
		for (let t = nr.length - 1; t >= 0; t--) e.wv >= nr[t] && tr[t].push(e);
	}(e);
}
function ga(e, t = !0) {
	var n = !1;
	t && e.nodes !== null && e.nodes.end !== null && (_a(e.nodes.start, e.nodes.end), n = !0), e.f |= w, pa(e, t && !n), Cs(e);
	var r = e.nodes && e.nodes.t;
	if (r !== null) for (let e of r) e.stop();
	fa(e), e.f ^= w, e.f |= S;
	var i = e.parent;
	i !== null && i.first !== null && va(e), e.next = e.prev = e.teardown = e.ctx = e.deps = e.dv = e.edges = e.fn = e.nodes = e.ac = e.b = e.r = null;
}
function _a(e, t) {
	for (; e !== null;) {
		var n = e === t ? null : /* @__PURE__ */ ii(e);
		_i(e), e = n;
	}
}
function va(e) {
	var t = e.parent, n = e.prev, r = e.next;
	n !== null && (n.next = r), r !== null && (r.prev = n), t !== null && (t.first === e && (t.first = r), t.last === e && (t.last = n));
}
function ya(e, t, n = !0) {
	var r = [];
	e.f |= 256, ba(e, r, !0);
	var i = () => {
		n && ga(e), t && t();
	}, a = r.length;
	if (a > 0) {
		var o = un, s = () => {
			if (!--a) {
				var e = un;
				try {
					o && (o.derived_cache?.clear(), dn(o)), i();
				} finally {
					o && dn(e);
				}
			}
		};
		for (var c of r) c.out(s);
	} else i();
}
function ba(e, t, n) {
	if (!(e.f & 8192)) {
		e.f ^= x;
		var r = e.nodes && e.nodes.t;
		if (r !== null) for (let e of r) (e.is_global || n) && t.push(e);
		for (var i = e.first; i !== null;) {
			var a = i.next;
			if (!(i.f & 268435520)) {
				var o = !!(i.f & 65536) || !!(i.f & 32) && !!(e.f & 16);
				ba(i, t, o ? n : !1);
			}
			i = a;
		}
	}
}
function xa(e) {
	if (e.f & 8448) {
		var t = (e.f & T) === 0;
		t && (e.f &= -257), Sa(e, !0, t);
	}
}
function Sa(e, t, n) {
	e.f &= ~x, e.f & 6144 && rr.ensure().schedule(e, b);
	for (var r = e.first; r !== null;) {
		var i = r.next, a = !!(r.f & 65536) || !!(r.f & 32);
		r.f & 268435776 || Sa(r, a ? t : !1, n), r = i;
	}
	var o = e.nodes && e.nodes.t;
	if (n && o !== null) for (let e of o) (e.is_global || t) && e.in();
}
function Ca(e, t) {
	if (e.nodes) for (var n = e.nodes.start, r = e.nodes.end; n !== null;) {
		var i = n === r ? null : /* @__PURE__ */ ii(n);
		hi(t, n), n = i;
	}
}
// node_modules/svelte/src/internal/client/legacy.js
var wa = null, 
// node_modules/svelte/src/internal/client/dom/elements/misc.js
Ta = !1;
function Ea() {
	Ta || (Ta = !0, Ci(document, "reset", (e) => {
		if (!(e.target instanceof HTMLFormElement)) return;
		let t = e.target;
		Promise.resolve().then(function n() {
			if (e.eventPhase !== Event.NONE) setTimeout(n);
			else if (!e.defaultPrevented) {
				var r = Reflect.get(HTMLFormElement.prototype, "elements", t);
				for (let e of r) e[pe]?.();
			}
		});
	}, { capture: !0 }));
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/shared.js
function eo(e) {
	var t = H, n = U;
	co(null), lo(null);
	try {
		return e();
	} finally {
		co(t), lo(n);
	}
}
function to(e, t, n, r = n) {
	e.addEventListener(t, () => eo(n));
	let i = e[pe];
	e[pe] = i ? () => {
		i(), r(!0);
	} : () => r(!0), Ea();
}
// node_modules/svelte/src/internal/client/runtime.js
var no = !1, ro = 0;
function io(e, t = go) {
	no = e, ro = t;
}
var ao = {
	v: void 0,
	wv: 0,
	e: !1,
	assigned: !1
}, H = null, oo = null, so = !1;
function co(e) {
	H = e;
}
var U = null;
function lo(e) {
	U = e;
}
var uo = null;
function fo(e) {
	H !== null && (H.f & 2097152 || H.f & 2) && (uo ??= /* @__PURE__ */ new Set()).add(e);
}
var po = null, mo = null, ho = null, go = 1, _o = [], vo = 1, yo = 1;
function bo() {
	return yo - vo - (po === null ? 0 : po.length);
}
var xo = 0, So = 0;
function Co(e) {
	So = e;
}
var wo = 0, To = null, Eo = 0, es = 0;
function ts() {
	(wo !== 0 || mn !== null) && (To?.clear(), es++, Eo = wn());
}
function ns() {
	wo = 0, To = null;
}
function rs(e = !1) {
	return e || ts(), ++go;
}
function is(e) {
	return mn === null ? (nn(e), e.wv) : e.f & 2 ? rn(e).wv : (mn.get(e) ?? e).wv;
}
function as(e, t, n = null) {
	if (e !== null) {
		wo !== 0 && mn !== null && (wo += t.length) > 1e5 && (To ??= /* @__PURE__ */ new Map());
		for (var r = 0; r < t.length; r++) {
			var i = is(e[r]);
			if (ls(n)) return !0;
			if (i !== t[r]) return !1;
		}
	}
	return !0;
}
function os(e, t, n = null, r = null) {
	if (e !== null) for (var i = 0; i < e.length; i++) {
		if (ls(n)) return !1;
		var a = e[i];
		if (a.f & 2) {
			var o = a;
			if (mn === null ? nn(a) : o = rn(a), ls(n)) return !1;
			if (o.wv > t) {
				if (o === a ? a.f & 67108864 : !("dv" in o)) return !0;
				if (r === null) r = /* @__PURE__ */ new Set();
				else if (r.has(o)) continue;
				if (os(o.deps, t, n, r)) return !0;
				r.add(o);
			}
		} else if (is(a) > t) return !0;
	}
	return !1;
}
function ss(e) {
	return !!(e.f & 4194320) && _n?.get_record(e) || e;
}
function cs(e) {
	var t = e.f & 2 ? e.parent : e;
	return ls(t) ? null : t;
}
function ls(e) {
	return e !== null && !!(e.f & 16384);
}
function us(e) {
	var t = e.f;
	if (!(t & 6144)) return !1;
	if ((t & 67110912) == 2048) return !0;
	var n = cs(e);
	if (t & 67108864) {
		if (os(e.deps, e.wv, n)) return !0;
	} else {
		var r = ss(e), i = r.deps, a = r.dv;
		if (a === null) return !0;
		if (wo !== 0 && (t & 514) == 2 && mn === null) {
			var o = e, s = Eo;
			if (o.mv === s) return !1;
			if (!as(i, a, n)) return !0;
			s === Eo && !ls(n) && (o.mv = s);
		} else if (!as(i, a, n)) return !0;
	}
	return ls(n) || t & 512 && pt(e, 0), !1;
}
function ds(e, t, n, r = y) {
	var i = e.reactions;
	if (i !== null && !(uo !== null && uo.has(e))) for (var a = 0; a < i.length; a++) {
		var o = i[a];
		if (o.f & 2) {
			var s = o;
			if (s.mv === n) continue;
			s.mv = n, ds(s, t, n, b);
		} else t === o && rr.ensure().schedule(t, r);
	}
}
var fs = null;
function ps(e) {
	var t = po, n = vo, r = mo, i = ho, a = H, o = oo, s = uo, c = gt, l = so, u = So, d = e.f, f = e.deps;
	vo = yo, ho = mo = po = null, H = d & 96 ? null : e, uo = null, oo = e, _t(e.ctx), so = !1, So = ++xo;
	var p = fs;
	fs = null;
	try {
		e.f |= re;
		var m = (0, e.fn)();
		if (e.f |= C, hs(e, d, m, !1), ho !== null && bt() && !so && yo > vo && !(e.f & 6146)) for (var h = wn(), g = 0; g < ho.length; g++) ds(ho[g], e, h);
		return ho !== null && a !== null && a === o && a !== e && (i === null ? i = ho : i.push(...ho)), m;
	} catch (t) {
		var _ = t;
		try {
			_ = ea(t);
		} finally {
			hs(e, d, _, _ === t);
		}
		return _;
	} finally {
		fs?.signal, po !== null && ms(po, po.length), f !== null && ms(f, bo()), e.f ^= re, yo = vo, vo = n, po = t, mo = r, ho = i, H = a, oo = o, uo = s, _t(c), so = l, So = u, fs = p;
	}
}
function ms(e, t) {
	if (vo === 1) for (let n = 0; n < t; n++) e[n].rv = 0;
	else for (let n = t - 1; n >= 0; n--) e[n].rv = _o.pop();
}
function hs(e, t, n, r) {
	var i = e.deps, a = yo - vo, o = e.dv;
	if (!(e.f & 16384)) {
		if (t & 2 && no) (function(e, t, n, r, i) {
			for (var a = 0, o = bo(), s = 0; s < t; s++) {
				var c = s < o ? e[s] : po[s - o];
				a = Math.max(a, tc(c));
			}
			ao = {
				v: r,
				wv: a,
				e: i,
				assigned: (n & E) !== 0
			};
		})(i, a, t, n, r);
		else if (t & 2 && mn === null && on !== null && on.next !== null && _s(e, t), po === null && mn === null && o !== null && a === i?.length && e.edges === i && !(t & 4194320)) {
			for (var s = 0; s < a; s++) o[s] = i[s].wv;
			o.length !== a && (o.length = a), t & 2 && gs(e, n, r);
		} else (function(e, t, n, r, i) {
			var a = !(t & 4194304) && (t & 32784) != 32784 ? !1 : _n !== null && _n === cn, o = e.deps, s = o, c = bo();
			(po !== null || c !== o?.length) && (s = c === 0 ? po : o.slice(0, c).concat(po ?? []));
			var l = (!a && mn === null ? e.dv : mo) ?? [];
			if (mn === null) for (var u = 0; u < n; u++) l[u] = s[u].wv;
			else for (u = 0; u < n; u++) {
				var d = s[u];
				d.f & 2 ? l[u] ??= -1 : l[u] = (mn.get(d) ?? d).wv;
			}
			if (mn !== null && t & 2) {
				var f = e, p = mn.get(f);
				for (a = p !== void 0 && p.wv !== f.wv, u = 0; !a && u < n; u++) d = s[u], a = l[u] !== d.wv || !!(d.f & 6144);
				a || _s(f, t);
			}
			l.length !== n && (l.length = n);
			var m = a || ys(e), h = H !== null && !so && !!(e.f & 512), g = e.edges;
			if (a && g !== null) {
				if (po !== null) {
					e.edges = g = g.slice();
					for (d of po) pc.call(g, d) || (g.push(d), h && (d.reactions ??= []).push(e));
				}
			} else if (!m && g === o) {
				if (g !== null) for (u = c; u < g.length; u++) Ss(e, g[u]);
				if (h && po !== null) for (d of po) (d.reactions ??= []).push(e);
				e.edges = s;
			} else {
				var _ = new Set(s);
				if (m) for (var v = on; v !== null; v = v.next) for (d of v.records?.get(e)?.deps ?? []) _.add(d);
				var y = m ? Array.from(_) : s;
				for (d of g ?? []) _.delete(d) || Ss(e, d);
				if (h) for (d of _) (d.reactions ??= []).push(e);
				e.edges = y;
			}
			if (a) {
				var b = _n;
				(b.records ??= /* @__PURE__ */ new Map()).set(e, t & 2 ? {
					deps: s,
					dv: l,
					v: r,
					e: i,
					wv: function(e, t, n, r) {
						return e.wv;
					}(e, b, r, i),
					ac: fs
				} : {
					deps: s,
					dv: l,
					ac: fs
				});
			} else e.deps = s, e.dv = l, t & 2 && (gs(e, r, i), _n?.records?.delete(e));
		})(e, t, a, n, r);
	}
}
function gs(e, t, n) {
	var r = e.f & ~E;
	(n || r & 8388608 || !e.equals(t)) && (e.v = t, e.wv = rs(!0), r = n ? r | ae : r & ~ae), e.f = r, mt(e);
}
function _s(e, t) {
	var n = e.dv;
	if (!(n === null || n.length === 0 || t & 67108864)) for (var r, i = on; i !== null; i = i.next) i !== _n && !i.records?.has(e) && (r ??= {
		deps: e.deps,
		dv: n.slice(),
		v: e.v,
		wv: e.wv,
		e: (t & ae) !== 0
	}, (i.records ??= /* @__PURE__ */ new Map()).set(e, r));
}
function vs(e, t) {
	if (e.deps = t.deps, e.dv = e.f & 2 ? t.dv.slice() : t.dv, e.f & 2) {
		var n = e;
		n.v = t.v, n.wv = t.wv, n.f = (t.e ? n.f | ae : n.f & ~ae) & ~E, mt(n);
	}
	e.ac = t.ac ?? null, t.ac = null;
}
function ys(e) {
	for (var t = on; t !== null; t = t.next) if (t.records?.has(e)) return !0;
	return !1;
}
function bs(e) {
	var t = e.edges, n = e.deps;
	if (!(t === n || ys(e))) {
		for (var r of t) n !== null && pc.call(n, r) || Ss(e, r);
		e.edges = n;
	}
}
function xs(e, t) {
	var n = e.reactions ??= [];
	pc.call(n, t) || n.push(t);
}
function Ss(e, t) {
	let n = t.reactions;
	if (n !== null) {
		var r = ot.call(n, e);
		if (r !== -1) {
			var i = n.length - 1;
			i === 0 ? n = t.reactions = null : (n[r] = n[i], n.pop());
		}
	}
	if (n === null && t.f & 2 && (po === null || !pc.call(po, t))) {
		var a = t;
		a.f & 512 && (a.f ^= 512, gn?.delete(a)), a.v !== ge && mt(a), function(e) {
			if (e.effects !== null) for (let t of e.effects) (t.teardown || t.f & 0x8000000) && (t.teardown?.(), t.fn !== null && (t.teardown = p), Cs(t), pa(t));
		}(a), Cs(a);
	}
}
function Cs(e) {
	var t = e.edges;
	if (t !== null) for (var n = 0; n < t.length; n++) Ss(e, t[n]);
}
function ws(e) {
	var t = e.f;
	if (!(t & 16384)) {
		pt(e, 0);
		var n = U;
		U = e;
		try {
			if (t & 16777232 ? ma(e) : pa(e), fa(e), e.f & 16384) return;
			var r = ps(e);
			e.teardown = typeof r == "function" ? r : null, t & 96 || (e.wv = go);
		} finally {
			U = n;
		}
	}
}
async function Ts() {
	await Promise.resolve(), ir();
}
function W(e) {
	var t = e.f, n = !!(t & 2), r = !1;
	wa?.add(e);
	var i = null, a = !1;
	if (H !== null && !so && !(U !== null && U.f & 16384) && (uo === null || !uo.has(e))) {
		r = n && !(e.f & 512) && !!(H.f & 512);
		var o = H.deps;
		if (H.f & 2097152) e.rv < vo && (vo !== 1 && _o.push(e.rv), e.rv = yo++, po === null ? (o === null || o[e.rv - vo] !== e) && (po = [e]) : po.push(e)), a = !0;
		else {
			i = H;
			var s = H.edges;
			s !== null && pc.call(s, e) || (H.edges = s === null ? [e] : [...s, e]), xs(e, H);
		}
	}
	if (no) {
		var c = ec(e);
		if (c !== void 0) {
			if (c.e) throw c.v;
			return c.v;
		}
	}
	var l;
	if (n) {
		var u = e, d = !(t & 32768) && u.edges === null;
		if (r && (u.f |= 512), !(t & 512) && !d) {
			var f = wo === 0;
			f && (wo = 1, Eo = wn());
			try {
				mn === null ? nn(u) : l = rn(u);
			} finally {
				f && ns(), r && (an(u), Es(u));
			}
		} else mn === null ? nn(u) : l = rn(u);
		if (l !== void 0 && a) {
			var p = e.rv - vo, m = mo ??= Array(p + 1), h = m[p];
			h === void 0 ? m[p] = l.wv : h !== l.wv && (m[p] = -1);
		}
	} else mn !== null && (l = mn.get(e));
	if (i !== null && function(e, t, n) {
		var r = ss(e), i = r.deps;
		r.dv === null || i !== null && pc.call(i, t) || (r.deps = i === null ? [t] : [...i, t], r.dv.push(n));
	}(i, e, l === void 0 ? e.wv : l.wv), l !== void 0 && l !== e) {
		if (l.e) throw l.v;
		return l.v;
	}
	if (e.f & 8388608) throw e.v;
	return e.v;
}
function Es(e) {
	if (e.f |= 512, e.edges !== null) for (let t of e.edges) xs(t, e), t.f & 2 && !(t.f & 512) && (an(t), Es(t));
}
function ec(e) {
	var t = e.wv > ro ? void 0 : un?.reverted_values.get(e);
	if (!(e.f & 2)) return t;
	var n = (un ?? fn()).derived_cache ??= /* @__PURE__ */ new Map(), r = n.get(e);
	if (r !== void 0) return r;
	var i = t ?? mn?.get(e), a = i === void 0 ? (e.f & E) !== 0 : i.assigned, o = i === void 0 && !a ? e.dv : null, s = e.deps ?? [], c = a || o !== null, l = o?.length ?? s.length;
	i ??= {
		v: e.v,
		wv: e.wv,
		e: (e.f & ae) !== 0,
		assigned: (e.f & E) !== 0
	};
	for (var u = 0; c && u < l; u++) {
		var d = tc(s[u]);
		c = o === null ? d <= i.wv : d === o[u];
	}
	return c ? r = i : (tn(e), r = ao, i.wv < r.wv && !i.e && !r.e && e.equals.call(i, r.v) && (r.wv = i.wv)), n.set(e, r), r;
}
function tc(e) {
	return (ec(e) ?? mn?.get(e) ?? e).wv;
}
function nc(e) {
	var t = so;
	try {
		return so = !0, e();
	} finally {
		so = t;
	}
}
function rc(e) {
	if (!(typeof e != "object" || !e || e instanceof EventTarget)) {
		if (oe in e) ic(e);
		else if (!Array.isArray(e)) for (let t in e) {
			let n = e[t];
			typeof n == "object" && n && oe in n && ic(n);
		}
	}
}
function ic(e, t = /* @__PURE__ */ new Set()) {
	if (typeof e == "object" && e && !(e instanceof EventTarget) && !t.has(e)) {
		t.add(e), e instanceof Date && e.getTime();
		for (let n in e) try {
			ic(e[n], t);
		} catch {}
		let n = l(e);
		if (n !== Object.prototype && n !== Array.prototype && n !== Map.prototype && n !== Set.prototype && n !== Date.prototype) {
			let t = o(n);
			for (let n in t) {
				let r = t[n].get;
				if (r) try {
					r.call(e);
				} catch {}
			}
		}
	}
}
[.../* @__PURE__ */ "allowfullscreen.async.autofocus.autoplay.checked.controls.default.disabled.formnovalidate.indeterminate.inert.ismap.loop.multiple.muted.nomodule.novalidate.open.playsinline.readonly.required.reversed.seamless.selected.webkitdirectory.defer.disablepictureinpicture.disableremoteplayback".split(".")];
var ac = ["touchstart", "touchmove"];
function oc(e) {
	return ac.includes(e);
}
// node_modules/svelte/src/internal/client/dom/elements/events.js
var sc = Symbol("events"), cc = Symbol("propagation stopped at"), lc = /* @__PURE__ */ new Set(), uc = /* @__PURE__ */ new Set();
function dc(e, t, n, r = {}) {
	var i = xt != null;
	function a(...e) {
		if (i) return eo(() => n?.apply(this, e));
		var a = e[0];
		if (r.capture || _c.call(t, a), r.capture || a[cc] !== t) return eo(() => n?.call(this, a));
	}
	return Ci(t, e, a, r), a;
}
function fc(e, t, n, r, i) {
	var a = {
		capture: r,
		passive: i
	}, o = dc(e, t, n, a);
	xt == null && (t === document.body || t === window || t === document || t instanceof HTMLMediaElement) && ia(() => {
		{
			let n = t, r = e, i = o, s = a;
			n.removeEventListener(r, i, s);
		}
	});
}
function G(e, t, n) {
	(t[sc] ??= {})[e] = n;
}
function n(e) {
	for (var t = 0; t < e.length; t++) lc.add(e[t]);
	for (var n of uc) n(e);
}
var mc = /* @__PURE__ */ new Map(), hc = null, gc = !1;
function _c(e) {
	var t = this, n = e.cancelBubble;
	if (!(n && e[cc] === t)) {
		n || delete e[cc];
		var r = t.ownerDocument, a = e.type, o = e.composedPath?.() || [], s = o[0] || e.target;
		hc = e, gc || (gc = !0, setTimeout(() => {
			gc = !1, hc = null;
		}));
		var c = 0, l = hc === e && e[sc];
		if (l) {
			var u = o.indexOf(l);
			if (u !== -1 && (t === document || t === window)) {
				e[sc] = t;
				return;
			}
			var d = o.indexOf(t);
			if (d === -1) return;
			u <= d && (c = u);
		}
		if ((s = o[c] || e.target) !== t) {
			i(e, "currentTarget", {
				configurable: !0,
				get() {
					return s || r;
				}
			});
			var f = H, p = U;
			co(null), lo(null);
			try {
				for (var m, h = []; s !== null && s !== t;) {
					try {
						var g = s[sc]?.[a];
						g == null || s.disabled && e.target !== s || g.call(s, e);
					} catch (e) {
						m ? h.push(e) : m = e;
					}
					if (e.cancelBubble) {
						n || (e[cc] = t);
						break;
					}
					c++, s = c < o.length ? o[c] : null;
				}
				if (m) {
					for (let e of h) queueMicrotask(() => {
						throw e;
					});
					throw m;
				}
			} finally {
				s = null, e[sc] = t, delete e.currentTarget, co(f), lo(p);
			}
		}
	}
}
// node_modules/svelte/src/internal/client/dom/reconciler.js
var vc = globalThis?.window?.trustedTypes && /* @__PURE__ */ globalThis.window.trustedTypes.createPolicy("svelte-trusted-html", { createHTML: (e) => e });
// node_modules/svelte/src/internal/client/dom/template.js
function yc(e, t) {
	var n = U;
	n.nodes === null && (n.nodes = {
		start: e,
		end: t,
		a: null,
		t: null
	});
}
/*#__NO_SIDE_EFFECTS__*/
function r(e, t) {
	var n = !!(t & 1), r, i = !e.startsWith("<!>");
	return () => {
		if (D) return yc(O, null), O;
		r === void 0 && (r = function(e) {
			var t, n = oi("template");
			return Si(n, (t = e.replaceAll("<!>", "<!---->"), vc?.createHTML(t) ?? t)), n.content;
		}(i ? e : "<!>" + e), n || (r = /* @__PURE__ */ ri(r)));
		var t = function(e, t) {
			return document.importNode(e, t);
		}(r, !0);
		return n ? yc(/* @__PURE__ */ ri(t), pi(t)) : yc(t, t), t;
	};
}
function xc(e = "") {
	if (!D) {
		var t = function(e) {
			return document.createTextNode(e);
		}(e + "");
		return yc(t, t), t;
	}
	var n = O;
	return di(n) === 3 ? ui(n) : (gi(n, n = ti()), Ce(n)), yc(n, n), n;
}
function K() {
	if (D) return yc(O, null), O;
	var e = si(), t = ci(""), n = ni();
	return hi(e, t), hi(e, n), yc(t, n), e;
}
function q(e, t) {
	if (D) {
		var n = U;
		n.f & 32768 && n.nodes.end !== null || (n.nodes.end = O), we();
	} else e !== null && gi(e, t);
}
// node_modules/svelte/src/internal/client/dom/blocks/boundary.js
var Sc = ee | te, Cc = class {
	parent;
	is_pending = !1;
	transform_error;
	#e;
	#t = D ? O : null;
	#n;
	#r;
	#i;
	#a = null;
	#o = null;
	#s = null;
	#c = null;
	local_pending_count = 0;
	#l = [];
	effect_pending = null;
	effect_pending_subscriber = null;
	constructor(e, t, n, r) {
		this.#e = e, this.#n = t, this.#r = (e) => {
			var t = U;
			t.b = this, t.f |= 128, n(e);
		}, this.parent = U.b, this.transform_error = r ?? this.parent?.transform_error ?? ((e) => e), this.#i = ua(() => {
			if (D) {
				let e = et(this.#t);
				if (we(), e.startsWith("[?")) {
					let t = JSON.parse(e.slice(2));
					this.#d(t);
				} else this.#u();
			} else this.#m();
		}, Sc), D && (this.#e = O);
	}
	#u() {
		var e = D;
		try {
			this.#a = da(() => this.#r(this.#e));
		} catch (t) {
			e && be(!0), this.error(t);
		}
	}
	#d(e) {
		let t = this.#n.failed, { reset: n, invoke_onerror: r } = this.#f(e);
		ut(r), t && (this.#s = da(() => {
			t(this.#e, () => e, () => n);
		}));
	}
	#f(e) {
		var t = !1, n = !1;
		let r = () => {
			this.#p() || (t ? console.warn("https://svelte.dev/e/svelte_boundary_reset_noop") : (t = !0, n && function(e) {
				throw Error("https://svelte.dev/e/svelte_boundary_reset_onerror");
			}(), this.#s !== null && ya(this.#s, () => {
				this.#s = null;
			}), this.#h(() => {
				this.#m();
			})));
		};
		return {
			reset: r,
			invoke_onerror: () => {
				if (!this.#p()) try {
					n = !0, this.#n.onerror?.(e, r), n = !1;
				} catch (e) {
					ta(e, this.#i && this.#i.parent);
				}
			}
		};
	}
	#p() {
		return (this.#i.f & (S | w)) !== 0;
	}
	#m() {
		try {
			this.local_pending_count = 0, this.#a = da(() => {
				this.#r(this.#e);
			}), rr.ensure();
		} catch (e) {
			this.error(e);
		}
	}
	defer_effect(e) {
		this.#l.push(e);
	}
	#h(e) {
		var t = U, n = H, r = gt;
		lo(this.#i), co(this.#i), _t(this.#i.ctx);
		try {
			return rr.ensure().with_view(e);
		} finally {
			lo(t), co(n), _t(r);
		}
	}
	is_ready(e) {
		return e.is_boundary_ready(this.#a);
	}
	reveal() {
		this.is_pending = !1, this.#o && ya(this.#o, () => {
			this.#o = null;
		}), this.#c &&= (gi(this.#e, this.#c), null);
	}
	queue_effects(e) {
		for (let t of this.#l) pt(t, y), e.push(t);
		this.#l.length = 0;
	}
	update_effect_pending(e) {}
	error(e) {
		throw e;
	}
}, 
// node_modules/svelte/src/internal/client/render.js
wc = !0;
function J(e, t) {
	var n = t == null ? "" : typeof t == "object" ? `${t}` : t;
	n !== (e[fe] ??= vi(e)) && (e[fe] = n, e.nodeValue = `${n}`);
}
function Tc(e, { target: t, anchor: n, props: r = {}, events: i, context: a, intro: o = !0, transformError: s, renderer: c }) {
	var l = void 0, u = function(e) {
		rr.ensure();
		let t = ra(64 | te, e);
		return (e = {}) => new Promise((n) => {
			e.outro ? ya(t, () => {
				ga(t), n(void 0);
			}) : (ga(t), n(void 0));
		});
	}(() => {
		var u = n ?? hi(t, ni());
		new Cc(u, { pending: () => {} }, (t) => {
			j({});
			var n = gt;
			if (a && (n.c = a), i && (r.$$events = i), D && yc(t, null), wc = o, l = e(t, r) || yt(), wc = !0, D && (U.nodes.end = O, O === null || di(O) !== 8 || vi(O) !== "]")) throw ye(), he;
			M();
		}, s);
		var d = c ? null : function(e) {
			var t = /* @__PURE__ */ new Set(), n = (n) => {
				for (var r = 0; r < n.length; r++) {
					var i = n[r];
					if (!t.has(i)) {
						t.add(i);
						var a = oc(i);
						for (let t of [e, document]) {
							var o = mc.get(t);
							o === void 0 && (o = /* @__PURE__ */ new Map(), mc.set(t, o));
							var s = o.get(i);
							s === void 0 ? (t.addEventListener(i, _c, { passive: a }), o.set(i, 1)) : o.set(i, s + 1);
						}
					}
				}
			};
			return n(bc(lc)), uc.add(n), () => {
				for (var r of t) for (let t of [e, document]) {
					var i = mc.get(t), a = i.get(r);
					--a == 0 ? (t.removeEventListener(r, _c), i.delete(r), i.size === 0 && mc.delete(t)) : i.set(r, a);
				}
				uc.delete(n);
			};
		}(t);
		return () => {
			if (d?.(), u !== n) {
				var e = mi(u);
				e && function(e, t) {
					return e.removeChild(t);
				}(e, u);
			}
		};
	});
	return Ec.set(l, u), l;
}
var Ec = /* @__PURE__ */ new WeakMap(), 
// node_modules/svelte/src/internal/client/dom/blocks/branches.js
el = class {
	anchor;
	#e = /* @__PURE__ */ new Map();
	#t = /* @__PURE__ */ new Map();
	#n = /* @__PURE__ */ new Map();
	#r = /* @__PURE__ */ new Set();
	#i = !0;
	#a = null;
	#o = null;
	constructor(e, t = !0) {
		this.anchor = e, this.#i = t, this.#a = xt;
	}
	#s(e, t) {
		if (this.#e.has(t)) {
			if (e && t.is_skipped(e)) pt(e, y), this.#c(t);
			else {
				var n = this.#e.get(t), r = this.#t.get(n);
				if (r) xa(r), this.#r.delete(n);
				else {
					var i = this.#n.get(n);
					i && (this.#t.set(n, i.effect), this.#n.delete(n), _i(pi(i.fragment)), gi(this.anchor, i.fragment), r = i.effect, r.f &= ~T, xa(r));
				}
				this.#c(t);
				for (let [e, t] of this.#t) {
					if (e === n || this.#r.has(e)) continue;
					let i = () => {
						if (Array.from(this.#e.values()).includes(e)) {
							var n = si();
							Ca(t, n), t.f |= T, xa(t), hi(n, ni()), this.#n.set(e, {
								effect: t,
								fragment: n
							});
						} else ga(t);
						this.#r.delete(e), this.#t.delete(e);
					};
					this.#i || !r ? (this.#r.add(e), ya(t, i, !1)) : i();
				}
			}
		}
	}
	#c = (e) => {
		for (let t of this.#e.keys()) t !== e && t.linked || this.#e.delete(t);
		let t = Array.from(this.#e.values());
		for (let [e, n] of this.#n) t.includes(e) || (ga(n.effect), this.#n.delete(e));
	};
	ensure(e, t) {
		var n = cn, r = ai();
		if (t && !this.#t.has(e) && !this.#n.has(e)) {
			if (r) {
				var i = si(), a = ni();
				hi(i, a);
				var o = da(() => t(a));
				o.f |= T, n.unskip_new_effect(o), this.#n.set(e, {
					effect: o,
					fragment: i
				});
			} else this.#t.set(e, da(() => t(this.anchor)));
		}
		if (this.#e.set(n, e), D && (this.anchor = O), r) {
			for (let [t, r] of this.#t) t === e ? n.unskip_effect(r) : n.skip_effect(r);
			for (let [t, r] of this.#n) t === e ? n.unskip_effect(r.effect) : n.skip_effect(r.effect);
			this.#o ??= this.#s.bind(this, U), n.oncommit(this.#o), n.ondiscard(this.#c);
		} else if (this.#s(null, n), n !== null && n.has_skipped_branches) {
			var s = this.#t.get(e);
			s !== void 0 && n.unskip_effect(s);
		}
	}
}, 
// node_modules/svelte/src/internal/client/dom/blocks/await.js
tl = 0, nl = 1, rl = 2;
// node_modules/svelte/src/internal/client/dom/blocks/if.js
function Y(e, t, n = !1) {
	var r;
	D && (r = O, we());
	var i = new el(e);
	function a(e, t) {
		if (D) {
			var n = et(r);
			if (e !== parseInt(n.substring(1))) {
				var a = Ee();
				Ce(a), i.anchor = a, be(!1), i.ensure(e, t), be(!0);
				return;
			}
		}
		i.ensure(e, t);
	}
	ua(() => {
		var e = !1;
		t((t, n = 0) => {
			e = !0, a(n, t);
		}), e || a(-1, null);
	}, n ? ee : 0);
}
// node_modules/svelte/src/internal/client/dom/blocks/key.js
var il = Symbol("NaN");
function al(e, t, n) {
	D && we();
	var r = new el(e), i = !bt();
	ua(() => {
		var e = t();
		e !== e && (e = il), i && typeof e == "object" && e && (e = {}), r.ensure(e, n);
	});
}
// node_modules/svelte/src/internal/shared/attributes.js
function ol(e) {
	return typeof e == "object" ? function(e) {
		var t = [], n = /* @__PURE__ */ new Map();
		function r(e) {
			var r = t.length;
			if (t.push(e), !sl.test(e)) {
				var i = n.get(e);
				i ? i.push(r) : n.set(e, [r]);
			}
		}
		function i() {
			for (t.pop(); t[t.length - 1] === "";) t.pop();
		}
		function a(e) {
			if (e) {
				if (typeof e == "string" || typeof e == "number") {
					t.length && r(" ");
					for (var o of ("" + e).match(/[^ \t\n\r\f\v\u00a0\ufeff]+|[ \t\n\r\f\v\u00a0\ufeff]/g) || []) r(o);
				} else if (me(e)) for (var s = 0; s < e.length; s++) a(e[s]);
				else if (typeof e == "object") for (var c in e) {
					var l = e[c];
					if (l && c) a(c);
					else if (l === !1) for (var u of c.split(sl)) {
						var d = n.get(u);
						if (d) {
							n.delete(u);
							for (var f of d) f < t.length - 2 ? t[f] = t[f + 1] = "" : (i(), i());
						}
					}
				}
			}
		}
		return a(e), t.join("");
	}(e) : e ?? "";
}
var sl = /[ \t\n\r\f\v\u00a0\ufeff]+/;
function cl(e, t) {
	for (var n = 0; (n = e.indexOf(t, n)) >= 0;) {
		var r = n + t.length;
		if ((n === 0 || sl.test(e[n - 1])) && (r === e.length || sl.test(e[r]))) {
			if (r === e.length) return e.substring(0, n - 1);
			e = e.substring(0, n) + e.substring(r + 1);
		} else n = r;
	}
	return e;
}
function ll(e, t = !1) {
	var n = t ? " !important;" : ";", r = "";
	for (var i of Object.keys(e)) {
		var a = e[i];
		a != null && a !== "" && (r += " " + i + ": " + a + n);
	}
	return r;
}
function ul(e) {
	return e[0] !== "-" || e[1] !== "-" ? e.toLowerCase() : e;
}
// node_modules/svelte/src/internal/client/dom/blocks/each.js
function dl(e, t) {
	return t;
}
function fl(e) {
	var t = /* @__PURE__ */ new Set();
	for (let n of e.pending.values()) for (let r of n) t.add(e.items.get(r).e);
	return t;
}
function pl(e, t, n = !0) {
	for (var r = e.pending.size > 0 ? fl(e) : void 0, i = 0; i < t.length; i++) {
		var a = t[i];
		r?.has(a) ? (a.f |= T, Ca(a, si()), xa(a), a !== e.effect.last && (Sl(e, a.prev, a.next), Sl(e, e.effect.last, a), Sl(e, a, null))) : ga(t[i], n);
	}
}
function ml(e, t) {
	if (e.outrogroups !== null) {
		for (let n of e.outrogroups) if (n.pending.has(t) || n.done.has(t)) return !0;
	}
	return !1;
}
var hl = /* @__PURE__ */ new WeakMap(), gl = {};
function _l() {
	var e = hl.get(xt ?? gl);
	if (e) return e;
	var t = ni();
	return hl.set(xt ?? gl, t), t;
}
function vl(e, t, n, r, i, a = null) {
	var o = e, s = /* @__PURE__ */ new Map();
	if (t & 4) {
		var c = e;
		o = D ? Ce(/* @__PURE__ */ ri(c)) : hi(c, ni());
	}
	D && we();
	var l = null, u = /* @__PURE__ */ Et(() => {
		var e = n();
		return me(e) ? e : e == null ? [] : bc(e);
	}), d = /* @__PURE__ */ new Map(), f = 0;
	function p(e) {
		if (!(g.effect.f & 16384)) {
			if (g.pending.delete(e), f === 1) return;
			var n = W(u);
			g.fallback = l, function(e, t, n, r, i) {
				var a = !!(r & 8), o = t.length, s = e.items, c = yl(e.effect.first), l, u = null, d, f = [], p = [], m, h, g, _;
				if (a) for (_ = 0; _ < o; _ += 1) m = t[_], h = i(m, _), (g = s.get(h).e).f & 268435456 || (g.nodes?.a?.measure(), (d ??= /* @__PURE__ */ new Set()).add(g));
				for (_ = 0; _ < o; _ += 1) {
					if (m = t[_], h = i(m, _), g = s.get(h).e, e.outrogroups !== null) for (let t of e.outrogroups) t.pending.delete(g), t.done.delete(g);
					if (g.f & 8192 && (xa(g), a && (g.nodes?.a?.unfix(), (d ??= /* @__PURE__ */ new Set()).delete(g))), g.f & 268435456) {
						if (g.f ^= T, a && g.nodes?.a?.unfix(), g === c) xl(g, null, n), xa(g);
						else {
							var v = u ? u.next : c;
							g === e.effect.last && (e.effect.last = g.prev), g.prev && (g.prev.next = g.next), g.next && (g.next.prev = g.prev), Sl(e, u, g), Sl(e, g, v), xl(g, v, n), xa(g), u = g, f = [], p = [], c = yl(u.next);
							continue;
						}
					}
					if (g !== c) {
						if (l !== void 0 && l.has(g)) {
							if (f.length < p.length) {
								var y = p[0], b;
								u = y.prev;
								var x = f[0], S = f[f.length - 1];
								for (b = 0; b < f.length; b += 1) xl(f[b], y, n);
								for (b = 0; b < p.length; b += 1) l.delete(p[b]);
								Sl(e, x.prev, S.next), Sl(e, u, x), Sl(e, S, y), c = y, u = S, --_, f = [], p = [];
							} else l.delete(g), xl(g, c, n), Sl(e, g.prev, g.next), Sl(e, g, u === null ? e.effect.first : u.next), Sl(e, u, g), u = g;
							continue;
						}
						for (f = [], p = []; c !== null && c !== g;) (l ??= /* @__PURE__ */ new Set()).add(c), p.push(c), c = yl(c.next);
						if (c === null) continue;
					}
					g.f & 268435456 || f.push(g), u = g, c = yl(g.next);
				}
				if (e.outrogroups !== null) {
					for (let t of e.outrogroups) t.pending.size === 0 && (pl(e, bc(t.done)), e.outrogroups?.delete(t));
					e.outrogroups.size === 0 && (e.outrogroups = null);
				}
				if (c !== null || l !== void 0) {
					var C = [];
					if (l !== void 0) for (g of l) g.f & 8192 || C.push(g);
					for (; c !== null;) !(c.f & 268443648) && c !== e.fallback && C.push(c), c = yl(c.next);
					var w = C.length;
					if (w > 0) {
						var ee = r & 4 && o === 0 ? n : null;
						if (a) {
							for (_ = 0; _ < w; _ += 1) {
								var te = C[_].nodes?.a;
								te?.measure(), te?.capture_size();
							}
							for (_ = 0; _ < w; _ += 1) C[_].nodes?.a?.set_position();
							for (_ = 0; _ < w; _ += 1) C[_].nodes?.a?.set_transform();
						}
						(function(e, t, n) {
							for (var r = [], i = t.length, a, o = 0; o < i; o++) {
								let n = t[o];
								ya(n, () => {
									if (a) {
										if (a.pending.delete(n), a.done.add(n), a.pending.size === 0) {
											var t = e.outrogroups;
											pl(e, bc(a.done)), t.delete(a), t.size === 0 && (e.outrogroups = null);
										}
									} else r.push(n);
								}, !1);
							}
							if (r.length === i) {
								var s = n !== null && e.pending.size === 0;
								if (s) {
									var c = n, l = mi(c);
									(function(e) {
										e.textContent = "";
									})(l), hi(l, c), e.items.clear();
								}
								pl(e, t, !s);
							} else {
								a = {
									pending: new Set(t),
									done: new Set(r)
								};
								for (let e of r) a.pending.delete(e);
								(e.outrogroups ??= /* @__PURE__ */ new Set()).add(a);
							}
						})(e, C, ee);
					}
				}
				a && ut(() => {
					if (d !== void 0) for (g of d) g.nodes?.a?.apply();
				});
			}(g, n, o, t, r), l !== null && (n.length === 0 ? l.f & 268435456 ? (l.f ^= T, xl(l, null, o)) : xa(l) : ya(l, () => {
				l = null;
			})), h();
		}
	}
	function m(e) {
		g.pending.delete(e), g.effect.f & 16384 || h();
	}
	function h() {
		for (var e, t = g.effect.last; t !== null;) {
			var n = t.prev;
			if (t.f & 32 && t !== l) {
				if (!(t.f & 268435456)) break;
				!(e ??= fl(g)).has(t) && !ml(g, t) && ga(t);
			}
			t = n;
		}
	}
	var g = {
		effect: ua(() => {
			var e = ++f === 1, c = W(u), h = c.length;
			let g = !1;
			D && et(o) === "[!" != (h === 0) && (o = Ee(), Ce(o), be(!1), g = !0);
			for (var _ = /* @__PURE__ */ new Set(), v = cn, y = ai() || !1, b = 0; b < h; b += 1) {
				D && di(O) === 8 && vi(O) === "]" && (o = O, g = !0, be(!1));
				var x = c[b], S = r(x, b), C = e ? null : s.get(S);
				C ? (C.v && xr(C.v, x), C.i && xr(C.i, b), y && v.unskip_effect(C.e)) : (C = bl(s, e ? o : _l(), x, S, b, i, t, n), e || (C.e.f |= T), y && v.unskip_new_effect(C.e), s.set(S, C)), _.add(S);
			}
			if (h === 0 && a && !l && (e ? l = da(() => a(o)) : (l = da(() => a(_l())), l.f |= T, y && v.unskip_new_effect(l))), y && l !== null && (h === 0 ? v.unskip_effect(l) : v.skip_effect(l)), h > _.size && function(e) {
				throw Error("https://svelte.dev/e/each_key_duplicate");
			}({
				a: "",
				b: "",
				value: ""
			}), D && h > 0 && Ce(Ee()), !e || y) {
				if (d.set(v, _), y) {
					if (s.size !== _.size) for (let [e, t] of s) _.has(e) || v.skip_effect(t.e);
					v.oncommit(p), v.ondiscard(m);
				} else if (p(v), v !== null && v.has_skipped_branches) {
					for (let e of _) {
						var w = s.get(e);
						w !== void 0 && v.unskip_effect(w.e);
					}
					h === 0 && l !== null && v.unskip_effect(l);
				}
			}
			g && be(!0), W(u);
		}),
		flags: t,
		items: s,
		pending: d,
		outrogroups: null,
		fallback: l
	};
	D && (o = O);
}
function yl(e) {
	for (; e !== null && !(e.f & 32);) e = e.next;
	return e;
}
function bl(e, t, n, r, i, a, o, s) {
	var c = o & 1 ? o & 16 ? _r(n) : /* @__PURE__ */ vr(n, !1, !1) : null, l = o & 2 ? _r(i) : null;
	return {
		v: c,
		i: l,
		e: da(() => (a(t, c ?? n, l ?? i, s), () => {
			e.delete(r);
		}))
	};
}
function xl(e, t, n) {
	if (e.nodes) for (var r = e.nodes.start, i = e.nodes.end, a = t && !(t.f & 268435456) ? t.nodes.start : n; r !== null;) {
		var o = /* @__PURE__ */ ii(r);
		if (gi(a, r), r === i) return;
		r = o;
	}
}
function Sl(e, t, n) {
	t === null ? e.effect.first = n : t.next = n, n === null ? e.effect.last = t : n.prev = t;
}
// node_modules/svelte/src/internal/client/dom/blocks/html.js
function Cl(e, t, n = !1, r = !1, i = !1, a = !1, o) {
	var s = e, c = "";
	if (n) {
		var l = e;
		D && (s = Ce(/* @__PURE__ */ ri(l)));
	}
	V(() => {
		var e = U;
		if (c === (c = t() ?? "")) D && we();
		else if (n && !D) e.nodes = null, Si(l, c), c !== "" && yc(/* @__PURE__ */ ri(l), pi(l));
		else if (e.nodes !== null && (_a(e.nodes.start, e.nodes.end), e.nodes = null), c !== "") {
			if (D) {
				vi(O);
				for (var a = we(), o = a; a !== null && (di(a) !== 8 || vi(a) !== "");) o = a, a = /* @__PURE__ */ ii(a);
				if (a === null) throw ye(), he;
				yc(O, o), s = Ce(a);
			} else {
				var u = oi(r ? "svg" : i ? "math" : "template", r ? _e : i ? ve : void 0);
				Si(u, c);
				var d = r || i ? u : u.content;
				if (yc(/* @__PURE__ */ ri(d), pi(d)), r || i) for (; /* @__PURE__ */ ri(d);) gi(s, /* @__PURE__ */ ri(d));
				else gi(s, d);
			}
		}
	});
}
// node_modules/svelte/src/internal/client/dom/blocks/snippet.js
function wl(e, t, ...n) {
	var r = new el(e);
	ua(() => {
		let e = t() ?? null;
		r.ensure(e, e && ((t) => e(t, ...n)));
	}, ee);
}
// node_modules/svelte/src/internal/client/dom/blocks/svelte-component.js
function Tl(e, t, n) {
	var r;
	D && (r = O, we());
	var i = new el(e);
	ua(() => {
		var e = t() ?? null;
		if (D && et(r) === "[" != (e !== null)) {
			var a = Ee();
			Ce(a), i.anchor = a, be(!1), i.ensure(e, e && ((t) => n(t, e))), be(!0);
		} else i.ensure(e, e && ((t) => n(t, e)));
	}, ee);
}
var El = {
	tick: (e) => requestAnimationFrame(e),
	now: () => performance.now(),
	tasks: /* @__PURE__ */ new Set()
};
// node_modules/svelte/src/internal/client/loop.js
function eu() {
	let e = El.now();
	El.tasks.forEach((t) => {
		t.c(e) || (El.tasks.delete(t), t.f());
	}), El.tasks.size !== 0 && El.tick(eu);
}
// node_modules/svelte/src/internal/client/dom/elements/transitions.js
function tu(e, t) {
	eo(() => {
		e.dispatchEvent(new CustomEvent(t));
	});
}
function nu(e) {
	if (e === "float") return "cssFloat";
	if (e === "offset") return "cssOffset";
	if (e.startsWith("--")) return e;
	let t = e.split("-");
	return t.length === 1 ? t[0] : t[0] + t.slice(1).map((e) => e[0].toUpperCase() + e.slice(1)).join("");
}
function ru(e) {
	let t = {}, n = e.split(";");
	for (let e of n) {
		let [n, r] = e.split(":");
		if (!n || r === void 0) break;
		let i = nu(n.trim());
		t[i] = r.trim();
	}
	return t;
}
var iu = (e) => e;
function au(e, t, n, r) {
	var i = !!(e & 1), a = !!(e & 2), o = i && a, s = !!(e & 4), c = i && wc, l = o ? "both" : i ? "in" : "out", u, d = t.inert, f = t.style.overflow, p, m;
	function h() {
		return eo(() => u ??= n()(t, r?.() ?? {}, { direction: l }));
	}
	var g = {
		is_global: s,
		in() {
			c = !1, t.inert = d, i ? (a || p?.abort(), p = ou(t, h(), m, 1, () => {
				tu(t, "introstart");
			}, () => {
				tu(t, "introend"), p?.abort(), p = u = void 0, t.style.overflow = f;
			})) : (m?.abort(), m?.reset?.());
		},
		out(e) {
			a ? (t.inert = !0, m = ou(t, h(), p, 0, () => {
				tu(t, "outrostart");
			}, () => {
				tu(t, "outroend"), e?.();
			})) : (e?.(), u = void 0);
		},
		stop: () => {
			p?.abort(), m?.abort();
		}
	}, _ = U;
	if ((_.nodes.t ??= []).push(g), c && !s) {
		for (var v = _.parent; v && v.f & 65536;) for (; (v = v.parent) && !(v.f & 16););
		c = !v || !!(v.f & 32768);
	}
	c && ca(() => {
		c && nc(() => g.in());
	});
}
function ou(e, t, n, r, i, a) {
	var o = r === 1, s = !1;
	if (f(t)) {
		var c;
		return ut(() => {
			s || (c = ou(e, t({ direction: o ? "in" : "out" }), n, r, i, a));
		}), {
			abort: () => {
				s = !0, c?.abort();
			},
			deactivate: () => c?.deactivate(),
			reset: () => c?.reset(),
			t: () => c?.t() ?? 1 - r
		};
	}
	n?.deactivate();
	let { delay: l = 0, duration: u = 0, css: d, tick: m, easing: h = iu } = t ?? {};
	var g, _ = () => 1 - r;
	function v() {
		_ = () => r, m?.(r, 1 - r), a();
	}
	function y() {
		i();
		var t = n?.t() ?? 1 - r;
		n?.abort();
		var a = r - t, s = u * Math.abs(a);
		if (s) {
			var c = [], l = !1;
			if (d) for (var f = Math.ceil(s / (1e3 / 60)), p = 0; p <= f; p += 1) {
				var y = t + a * h(p / f), b = ru(d(y, 1 - y));
				c.push(b), l ||= b.overflow === "hidden";
			}
			l && (e.style.overflow = "hidden"), _ = () => {
				var e = g.currentTime;
				return t + a * h(e / s);
			}, m && function(e) {
				let t;
				return El.tasks.size === 0 && El.tick(eu), {
					promise: new Promise((n) => {
						El.tasks.add(t = {
							c: e,
							f: n
						});
					}),
					abort() {
						El.tasks.delete(t);
					}
				};
			}(() => {
				if (g.playState !== "running") return !1;
				var e = _();
				return m(e, 1 - e), !0;
			}), g = e.animate(c, {
				duration: s,
				fill: "forwards"
			}), g.onfinish = v;
		} else {
			if (d && !o) {
				var x = ru(d(r, 1 - r));
				g = e.animate([x, x], {
					duration: 0,
					fill: "forwards"
				});
			}
			v();
		}
	}
	return !u && !l ? y() : ut(() => {
		if (!s) {
			var t = [];
			if (o && n === void 0 && (m && m(0, 1), d)) {
				var r = ru(d(0, 1));
				t.push(r, r);
			}
			g = e.animate(t, {
				duration: l,
				fill: "forwards"
			}), g.onfinish = () => {
				g.cancel(), y();
			};
		}
	}), {
		abort: () => {
			s = !0, g && (g.cancel(), g.effect = null, g.onfinish = p);
		},
		deactivate: () => {
			a = p;
		},
		reset: () => {
			r === 0 && m?.(1, 0);
		},
		t: () => _()
	};
}
// node_modules/svelte/src/internal/client/dom/elements/actions.js
function su(e, t, n) {
	ca(() => {
		var r = nc(() => t(e, n?.()) || {});
		if (n && r?.update) {
			var i = !1, a = {};
			la(() => {
				var e = n();
				rc(e), i && nt(a, e) && (a = e, r.update(e));
			}, ne), i = !0;
		}
		if (r?.destroy) return () => r.destroy();
	});
}
// node_modules/svelte/src/internal/client/dom/elements/class.js
function X(e, t, n, r, i, a) {
	var o = e[ue];
	if (D || o !== n || o === void 0) {
		var s = function(e, t, n) {
			var r = e == null ? "" : "" + e;
			if (t && (r = r ? r + " " + t : t), n) for (var i of Object.keys(n)) n[i] ? r = r ? r + " " + i : i : r.length && (r = cl(r, i));
			return r === "" ? null : r;
		}(n, r, a);
		D && s === yi(e, "class") || (s == null ? bi(e, "class") : t ? e.className = s : li(e, "class", s)), e[ue] = n;
	} else if (a && i !== a) for (var c in a) {
		var l = !!a[c];
		(i == null || l !== !!i[c]) && Ei(e, c, l);
	}
	return a;
}
// node_modules/svelte/src/internal/client/dom/elements/style.js
function cu(e, t = {}, n, r) {
	for (var i in n) {
		var a = n[i];
		t[i] !== a && (n[i] == null ? Ti(e, i) : wi(e, i, a, r));
	}
}
function lu(e, t, n, r) {
	var i = e[de];
	if (D || i !== t) {
		var a = function(e, t) {
			if (t) {
				var n = "", r, i;
				if (Array.isArray(t) ? (r = t[0], i = t[1]) : r = t, e) {
					e = String(e).trim();
					var a = !1, o = 0, s = [];
					r && s.push(...Object.keys(r).map(ul)), i && s.push(...Object.keys(i).map(ul));
					var c = 0, l = "", u = null;
					let t = e.length;
					for (var d = 0; d <= t; d++) {
						var f = e[d];
						if (a) a === f && (a = !1);
						else if (f === "/" && e[d + 1] === "*") {
							var p = e.indexOf("*/", d + 2);
							if (p === -1) break;
							l += e.slice(c, d), d = p + 1, c = d + 1;
						} else f === "\"" || f === "'" ? a = f : f === "(" ? o++ : f === ")" ? o-- : o === 0 && (f === ":" && u === null ? u = ul((l + e.slice(c, d)).trim()) : (f === ";" || d === t) && (u !== null && !s.includes(u) && (l += e.slice(c, d), n += " " + l.trim() + ";"), c = d + 1, l = "", u = null));
					}
				}
				return r && (n += ll(r)), i && (n += ll(i, !0)), (n = n.trim()) === "" ? null : n;
			}
			return e == null ? null : String(e);
		}(t, r);
		D && a === yi(e, "style") || (a == null ? bi(e, "style") : function(e, t) {
			e.style.cssText = t;
		}(e, a)), e[de] = t;
	} else r && (Array.isArray(r) ? (cu(e, n?.[0], r[0]), cu(e, n?.[1], r[1], "important")) : cu(e, n, r));
	return r;
}
// node_modules/svelte/src/internal/client/dom/elements/attributes.js
var uu = Symbol("is custom element"), du = Symbol("is html"), fu = e ? "link" : "LINK";
function pu(e) {
	if (D) {
		var t = !1, n = () => {
			if (!t) {
				if (t = !0, xi(e, "value")) {
					var n = e.value;
					Z(e, "value", null), e.value = n;
				}
				if (xi(e, "checked")) {
					var r = e.checked;
					Z(e, "checked", null), e.checked = r;
				}
			}
		};
		e[pe] = n, ut(n), Ea();
	}
}
function mu(e, t) {
	var n = hu(e);
	n.value === (n.value = t ?? void 0) || xt == null && typeof t == "string" && e.value === t || function(e, t) {
		e.value = t ?? "";
	}(e, t);
}
function Z(e, t, n, r) {
	var i = hu(e);
	if (!(D && (i[t] = yi(e, t), t === "src" || t === "srcset" || t === "href" && fi(e) === fu))) {
		var a = i[t];
		a !== (i[t] = n) && (n == null ? bi(e, t) : typeof n != "string" && function(e) {
			var t = yi(e, "is"), n = t || fi(e), r = gu.get(n);
			if (r) return r;
			r = /* @__PURE__ */ new Set(), customElements && (t || n.includes("-")) && !customElements.get(t || n.toLowerCase()) || gu.set(n, r);
			for (var i, a = e, s = Element.prototype; s !== a;) {
				for (var c in i = o(a)) i[c].set && c !== "innerHTML" && c !== "textContent" && c !== "innerText" && r.add(c);
				a = l(a);
			}
			return r;
		}(e).has(t) ? e[t] = n : (!D || typeof n != "number" && typeof n != "boolean" || a !== String(n)) && li(e, t, n));
	}
}
function hu(e) {
	return e[le] ??= {
		[uu]: fi(e).includes("-"),
		[du]: xt == null && e.namespaceURI === "http://www.w3.org/1999/xhtml"
	};
}
var gu = /* @__PURE__ */ new Map();
// node_modules/svelte/src/internal/client/dom/elements/bindings/input.js
function _u(e, t, n = t) {
	var r = /* @__PURE__ */ new WeakSet();
	to(e, "input", async (i) => {
		var a = i ? e.defaultValue : e.value;
		if (a = vu(e) ? yu(a) : a, n(a), cn !== null && r.add(cn), await Ts(), a !== (a = t())) {
			var o = e.selectionStart, s = e.selectionEnd, c = e.value.length;
			if (e.value = a ?? "", s !== null) {
				var l = e.value.length;
				o === s && s === c && l > c ? (e.selectionStart = l, e.selectionEnd = l) : (e.selectionStart = o, e.selectionEnd = Math.min(s, l));
			}
		}
	}), (D && e.defaultValue !== e.value || nc(t) == null && e.value) && (n(vu(e) ? yu(e.value) : e.value), cn !== null && r.add(cn)), la(() => {
		var n = t();
		e === document.activeElement && r.has(_n) || vu(e) && n === yu(e.value) || (e.type !== "date" || n || e.value) && n !== e.value && (e.value = n ?? "");
	});
}
function vu(e) {
	var t = e.type;
	return t === "number" || t === "range";
}
function yu(e) {
	return e === "" ? null : +e;
}
var bu = /* @__PURE__ */ new class e {
	#e = /* @__PURE__ */ new WeakMap();
	#t;
	#n;
	static entries = /* @__PURE__ */ new WeakMap();
	constructor(e) {
		this.#n = e;
	}
	observe(e, t) {
		var n = this.#e.get(e) || /* @__PURE__ */ new Set();
		return n.add(t), this.#e.set(e, n), this.#r().observe(e, this.#n), () => {
			var n = this.#e.get(e);
			n.delete(t), n.size === 0 && (this.#e.delete(e), this.#t.unobserve(e));
		};
	}
	#r() {
		return this.#t ??= new ResizeObserver((t) => {
			for (var n of t) {
				e.entries.set(n.target, n);
				for (var r of this.#e.get(n.target) || []) r(n);
			}
		});
	}
}({ box: "border-box" });
function xu(e, t, n) {
	var r = bu.observe(e, () => n(e[t]));
	ca(() => (nc(() => n(e[t])), r));
}
// node_modules/svelte/src/internal/client/dom/elements/bindings/this.js
function Su(e, t) {
	return e === t || e?.[oe] === t;
}
function Cu(e = yt(), t, n, r) {
	var i = gt.r, a = U;
	return ca(() => {
		var o, s;
		return la(() => {
			o = s, s = r?.() || [], nc(() => {
				Su(n(...s), e) || (t(e, ...s), o && Su(n(...o), e) && t(null, ...o));
			});
		}), () => {
			let r = a;
			for (; r !== i && r.parent !== null && r.parent.f & 33554432;) r = r.parent;
			let o = () => {
				s && Su(n(...s), e) && t(null, ...s);
			}, c = r.teardown;
			r.teardown = () => {
				o(), c?.();
			};
		};
	}), e;
}
// node_modules/svelte/src/internal/client/dom/legacy/lifecycle.js
function wu(e = !1) {
	let t = gt, n = t.l.u;
	if (!n) return;
	let r = () => rc(t.s);
	if (e) {
		let e = 0, n = {}, i = /* @__PURE__ */ Tt(() => {
			let r = !1, i = t.s;
			for (let e in i) i[e] !== n[e] && (n[e] = i[e], r = !0);
			return r && e++, e;
		});
		r = () => W(i);
	}
	n.b.length && function(e) {
		return na("$effect.pre"), ra(0, e);
	}(() => {
		Tu(t, r), g(n.b);
	}), aa(() => {
		let e = nc(() => n.m.map(h));
		return () => {
			for (let t of e) typeof t == "function" && t();
		};
	}), n.a.length && aa(() => {
		Tu(t, r), g(n.a);
	});
}
function Tu(e, t) {
	if (e.l.s) for (let t of e.l.s) W(t);
	t();
}
// node_modules/svelte/src/store/utils.js
function Eu(e, t, n) {
	if (e == null) return t(void 0), n && n(void 0), p;
	let r = nc(() => e.subscribe(t, n));
	return r.unsubscribe ? () => r.unsubscribe() : r;
}
// node_modules/svelte/src/store/shared/index.js
var ed = [];
function td(e, t = p) {
	let n = null, r = /* @__PURE__ */ new Set();
	function i(t) {
		if (nt(e, t) && (e = t, n)) {
			let t = !ed.length;
			for (let t of r) t[1](), ed.push(t, e);
			if (t) {
				for (let e = 0; e < ed.length; e += 2) ed[e][0](ed[e + 1]);
				ed.length = 0;
			}
		}
	}
	function a(t) {
		i(t(e));
	}
	return {
		set: i,
		update: a,
		subscribe: function(o, s = p) {
			let c = [o, s];
			return r.add(c), r.size === 1 && (n = t(i, a) || p), o(e), () => {
				if (r.delete(c), r.size === 0 && n) {
					let e = n;
					n = null, e();
				}
			};
		}
	};
}
// node_modules/svelte/src/internal/client/reactivity/store.js
var nd = !1, rd = Symbol("unmounted");
function Q(e, t, n) {
	let r = n[t] ??= {
		store: null,
		source: /* @__PURE__ */ vr(void 0),
		unsubscribe: p
	};
	if (r.store !== e && !(rd in n)) {
		if (r.unsubscribe(), r.store = e ?? null, e == null) r.source.v = void 0, r.unsubscribe = p;
		else {
			var i = !0;
			r.unsubscribe = Eu(e, (e) => {
				i ? r.source.v = e : F(r.source, e);
			}), i = !1;
		}
	}
	return e && rd in n ? function(e) {
		let t;
		return Eu(e, (e) => t = e)(), t;
	}(e) : W(r.source);
}
function id() {
	let e = {};
	return [e, function() {
		ia(() => {
			for (var t in e) e[t].unsubscribe();
			i(e, rd, {
				enumerable: !1,
				value: !0
			});
		});
	}];
}
// node_modules/svelte/src/internal/client/reactivity/props.js
var ad = {
	get(e, t) {
		if (!e.exclude.has(t)) return e.props[t];
	},
	set(e, t) {
		return !1;
	},
	getOwnPropertyDescriptor(e, t) {
		if (!e.exclude.has(t) && t in e.props) return {
			enumerable: !0,
			configurable: !0,
			value: e.props[t]
		};
	},
	has(e, t) {
		return !e.exclude.has(t) && t in e.props;
	},
	ownKeys(e) {
		return Reflect.ownKeys(e.props).filter((t) => !e.exclude.has(t));
	}
};
/*#__NO_SIDE_EFFECTS__*/
function od(e, t, n) {
	return new Proxy({
		props: e,
		exclude: t
	}, ad);
}
var sd = {
	get(e, t) {
		let n = e.props.length;
		for (; n--;) {
			let r = e.props[n];
			if (f(r) && (r = r()), typeof r == "object" && r && t in r) return r[t];
		}
	},
	set(e, t, n) {
		let r = e.props.length;
		for (; r--;) {
			let i = e.props[r];
			f(i) && (i = i());
			let o = a(i, t);
			if (o && o.set) return o.set(n), !0;
		}
		return !1;
	},
	getOwnPropertyDescriptor(e, t) {
		let n = e.props.length;
		for (; n--;) {
			let r = e.props[n];
			if (f(r) && (r = r()), typeof r == "object" && r && t in r) {
				let e = a(r, t);
				return e && !e.configurable && (e.configurable = !0), e;
			}
		}
	},
	has(e, t) {
		if (t === oe || t === ce) return !1;
		for (let n of e.props) if (f(n) && (n = n()), n != null && t in n) return !0;
		return !1;
	},
	ownKeys(e) {
		let t = [];
		for (let n of e.props) if (f(n) && (n = n()), n) {
			for (let e in n) t.includes(e) || t.push(e);
			for (let e of Object.getOwnPropertySymbols(n)) t.includes(e) || t.push(e);
		}
		return t;
	}
};
function cd(...e) {
	return new Proxy({ props: e }, sd);
}
function $(e, t, n, r) {
	var i = !st || !!(n & 2), o = !!(n & 8), s = !!(n & 16), c = r, l = !0, u = void 0, d = () => s && i ? (u ??= /* @__PURE__ */ Tt(r), W(u)) : (l && (l = !1, c = s ? nc(r) : r), c);
	let f;
	if (o) {
		var p = oe in e || ce in e;
		f = a(e, t)?.set ?? (p && t in e ? (n) => e[t] = n : void 0);
	}
	var m, h = !1;
	o ? [m, h] = function(e) {
		var t = nd;
		try {
			return nd = !1, [e(), nd];
		} finally {
			nd = t;
		}
	}(() => e[t]) : m = e[t], m === void 0 && r !== void 0 && (m = d(), f && (i && function(e) {
		throw Error("https://svelte.dev/e/props_invalid_value");
	}({ key: t }), f(m)));
	var g = i ? () => {
		var n = e[t];
		return n === void 0 ? d() : (l = !0, n);
	} : () => {
		var n = e[t];
		return n !== void 0 && (c = void 0), n === void 0 ? c : n;
	};
	if (i && !(n & 4)) return g;
	if (f) {
		var _ = e.$$legacy;
		return (function(e, t) {
			return arguments.length > 0 ? ((!i || !t || _ || h) && f(t ? g() : e), e) : g();
		});
	}
	var v = (n & 1 ? Tt : Et)(g);
	o && W(v);
	var y = U;
	return (function(e, t) {
		if (arguments.length > 0) {
			let n = t ? W(v) : i && o ? I(e) : e;
			return F(v, n), c !== void 0 && (c = n), e;
		}
		return y.f & 16384 ? v.v : W(v);
	});
}
// node_modules/svelte/src/index-client.js
function ld(e) {
	gt === null && it({ name: "onMount" }), st && gt.l !== null ? function(e) {
		var t = e.l;
		return t.u ??= {
			a: [],
			b: [],
			m: []
		};
	}(gt).m.push(e) : aa(() => {
		let t = nc(e);
		if (typeof t == "function") return t;
	});
}
// node_modules/svelte/src/internal/disclose-version.js
(function() {
	if (Tr === void 0) {
		Tr = window;
		var e = Element.prototype, t = Node.prototype, n = Text.prototype;
		Er = a(t, "firstChild").get, ei = a(t, "nextSibling").get, u(e) && (e[ue] = void 0, e[le] = null, e[de] = void 0, e.__e = void 0), u(n) && (n[fe] = void 0);
	}
})(), typeof window < "u" && ((globalThis.__svelte ??= {}).v ??= /* @__PURE__ */ new Set()).add("5");
// node_modules/@svar-ui/lib-dom/dist/index.js
function ud(e, t = "data-id") {
	let n = e;
	for (!n.tagName && e.target && (n = e.target); n;) {
		if (n.getAttribute && n.getAttribute(t)) return n;
		n = n.parentNode;
	}
	return null;
}
function dd(e, t = "data-id") {
	let n = ud(e, t);
	return n ? n.getAttribute(t) : null;
}
function fd(e, t = "data-id") {
	let n = ud(e, t);
	return n ? pd(n, t) : null;
}
function pd(e, t = "data-id") {
	let n = e.getAttribute(t);
	return n ? function(e) {
		if (e.startsWith(":")) return e.substring(1);
		let t = +e;
		return isNaN(t) ? e : t;
	}(n) : null;
}
function md(e) {
	return typeof e == "string" ? ":" + e : e;
}
var hd = {
	detect: () => !0,
	addEvent: function(e, t, n) {
		return e.addEventListener(t, n), () => e.removeEventListener(t, n);
	},
	addGlobalEvent: function(e, t) {
		return document.addEventListener(e, t), () => document.removeEventListener(e, t);
	},
	getTopNode: function() {
		return window.document.body;
	}
};
function gd(e) {
	Object.assign(hd, e);
}
function _d(e, t, n) {
	hd.addEvent(e, n, function(e) {
		let r = ud(e);
		if (!r) return;
		let i = pd(r);
		if (typeof t == "function") return t(i, e);
		let a, o = e.target;
		for (; o != r;) {
			if ((a = o.dataset ? o.dataset.action : null) && t[a]) {
				t[a](i, e);
				return;
			}
			o = o.parentNode;
		}
		t[n] && t[n](i, e);
	});
}
function vd(e, t) {
	_d(e, t, "click"), t.dblclick && _d(e, t.dblclick, "dblclick");
}
function yd(e, t, n) {
	for (let r = 0; r < Cd.length; r++) {
		if (r === n) continue;
		let i = Cd[r], a = i.props.parent?.();
		if (a && e.contains(a) && i.node.contains(t)) return !0;
	}
	return !1;
}
var bd = /* @__PURE__ */ new Date(), xd = !1, Sd = [], Cd = [], wd = (e) => {
	let t = e.target;
	if (xd || !t.isConnected) xd = !1;
	else for (let n = Cd.length - 1; n >= 0; n--) {
		let { node: r, date: i, props: a } = Cd[n];
		if (!(i > bd) && !r.contains(t) && r !== t && (yd(r, t, n) || (a.callback && a.callback(e), a.modal || e.defaultPrevented))) break;
	}
}, Td = (e) => {
	bd = /* @__PURE__ */ new Date(), xd = !0;
	for (let t = Cd.length - 1; t >= 0; t--) {
		let { node: n } = Cd[t];
		if (!n.contains(e.target) && n !== e.target) {
			xd = !1;
			break;
		}
	}
};
function Ed(e, t) {
	Sd.length || (Sd = [
		hd.addGlobalEvent("click", wd, e),
		hd.addGlobalEvent("contextmenu", wd, e),
		hd.addGlobalEvent("mousedown", Td, e)
	]), typeof t != "object" && (t = { callback: t });
	let n = {
		node: e,
		date: /* @__PURE__ */ new Date(),
		props: t
	};
	return Cd.push(n), { destroy() {
		(function(e, t) {
			for (let n = e.length - 1; n >= 0; n--) if (e[n] === t) {
				e.splice(n, 1);
				break;
			}
		})(Cd, n), Cd.length || (Sd.forEach((e) => e()), Sd = []);
	} };
}
var ef = (e) => e.indexOf("bottom") !== -1, tf = (e) => e.indexOf("left") !== -1, nf = (e) => e.indexOf("right") !== -1, rf = (e) => e.indexOf("top") !== -1, af = (e) => e.indexOf("fit") !== -1, of = (e) => e.indexOf("overlap") !== -1, sf = (e) => e.split("-").every((e) => ["center", "fit"].indexOf(e) > -1), cf = (e) => {
	let t = e.match(/(start|center|end)/);
	return t ? t[0] : null;
}, lf, uf, df, ff;
function pf(e, t, n = "bottom", r = 0, i = 0) {
	if (!e) return null;
	lf = r, uf = i, df = "auto";
	let a = 0, o = 0, s = n, c = mf(e), l = of(n) ? hd.getTopNode(e) : c;
	if (!c) return null;
	let u = c.getBoundingClientRect(), d = e.getBoundingClientRect(), f = l.getBoundingClientRect(), p = window.getComputedStyle(l), m = {
		left: 0,
		top: 0,
		bottom: 0,
		right: 0
	};
	for (let e in m) {
		let t = `border-${e}-width`;
		m[e] = parseFloat(p.getPropertyValue(t));
	}
	if (t) {
		let e = function(e, t) {
			let n = 0, r = hd.getTopNode(e);
			for (; e && e !== r;) {
				let r = getComputedStyle(e).position;
				if ((r === "absolute" || r === "relative" || r === "fixed") && (n = parseInt(getComputedStyle(e).zIndex) || 0), (e = e.parentNode) === t) break;
			}
			return n;
		}(t, c);
		a = Math.max(e + 1, 20);
	}
	if (t) {
		if (ff = t.getBoundingClientRect(), af(n) && (df = ff.width + "px"), n !== "point") {
			if (sf(n)) af(n) ? lf = 0 : (lf = f.width / 2, o = 1), uf = (f.height - d.height) / 2;
			else {
				let e = +!of(n);
				lf = nf(n) ? ff.right + e : ff.left - e, uf = ef(n) ? ff.bottom + 1 : ff.top;
				let t = cf(n);
				t && (nf(n) || tf(n) ? t === "center" ? uf -= (d.height - ff.height) / 2 : t === "end" && (uf -= d.height - ff.height) : (ef(n) || rf(n)) && (t === "center" ? lf -= (d.width - ff.width) / 2 : t === "end" && (lf -= d.width - ff.width), of(n) || (lf += 1)));
			}
		}
	} else ff = {
		left: r,
		right: r,
		top: i,
		bottom: i
	};
	let h = (tf(n) || nf(n)) && (ef(n) || rf(n));
	tf(n) && (o = 2);
	let g = lf - d.width - f.left;
	t && tf(n) && !h && g < 0 && (lf = ff.right, o = 0, s = s.replace("left", "right"));
	let _ = lf + d.width * (1 - o / 2) - f.right;
	if (_ > 0) {
		if (!nf(n)) lf = f.right - m.right - d.width;
		else {
			let e = ff.left - f.x - d.width;
			t && !h && e >= 0 ? (lf = ff.left - d.width, s = s.replace("right", "left")) : lf -= _ + m.right;
		}
	}
	o && (lf = Math.round(lf - d.width * o / 2));
	let v = g < 0 || _ > 0 || !h;
	rf(n) && (uf = ff.top - d.height, t && uf < f.y && v && (uf = ff.bottom, s = s.replace("top", "bottom")));
	let y = uf + d.height - f.bottom;
	return y > 0 && (t && ef(n) && v ? (uf -= d.height + ff.height + 1, s = s.replace("bottom", "top")) : uf -= y + m.bottom), lf -= u.left + m.left, uf -= u.top + m.top, lf = (of(n) ? lf : Math.max(lf, 0)) + l.scrollLeft, uf = (of(n) ? uf : Math.max(uf, 0)) + l.scrollTop, df ||= "auto", {
		at: s,
		x: lf,
		y: uf,
		z: a,
		width: df
	};
}
function mf(e) {
	let t = hd.getTopNode(e);
	for (e &&= e.parentElement; e;) {
		let n = getComputedStyle(e).position;
		if (e === t || n === "relative" || n === "absolute" || n === "fixed") return e;
		e = e.parentNode;
	}
	return null;
}
var hf = (/* @__PURE__ */ new Date()).valueOf();
function gf() {
	return hf += 1;
}
function _f(e) {
	return e < 10 ? "0" + e : e.toString();
}
function vf(e) {
	let t = _f(e);
	return t.length == 2 ? "0" + t : t;
}
function yf(e) {
	let t = Math.floor(e / 11) * 11;
	return {
		start: t,
		end: t + 11
	};
}
function bf(e) {
	let t = (e.getDay() + 6) % 7, n = new Date(e.valueOf());
	n.setDate(e.getDate() + (3 - t)), n.setHours(0, 0, 0, 0);
	let r = new Date(n.getFullYear(), 0, 1), i = Math.round((n.getTime() - r.getTime()) / 864e5);
	return 1 + Math.floor(i / 7);
}
var xf = ["", ""], Sf = /%[a-zA-Z]/g;
function Cf(e, t) {
	return typeof e == "function" ? e : function(n) {
		return n ? (n.getMonth || (n = new Date(n)), e.replace(Sf, (e) => function(e, t, n) {
			switch (e) {
				case "%d": return _f(t.getDate());
				case "%m": return _f(t.getMonth() + 1);
				case "%j": return t.getDate();
				case "%n": return t.getMonth() + 1;
				case "%y": return _f(t.getFullYear() % 100);
				case "%Y": return t.getFullYear();
				case "%D": return n.dayShort[t.getDay()];
				case "%l": return n.dayFull[t.getDay()];
				case "%M": return n.monthShort[t.getMonth()];
				case "%F": return n.monthFull[t.getMonth()];
				case "%h": return _f((t.getHours() + 11) % 12 + 1);
				case "%g": return (t.getHours() + 11) % 12 + 1;
				case "%G": return t.getHours();
				case "%H": return _f(t.getHours());
				case "%i": return _f(t.getMinutes());
				case "%a": return ((t.getHours() > 11 ? n.pm : n.am) || xf)[0];
				case "%A": return ((t.getHours() > 11 ? n.pm : n.am) || xf)[1];
				case "%s": return _f(t.getSeconds());
				case "%S": return vf(t.getMilliseconds());
				case "%W": return _f(bf(t));
				case "%w": {
					let e = n.weekStart ?? 1;
					if (e === 1) return _f(bf(t));
					let r = (t.getDay() - e + 7) % 7, i = (1 - e + 7) % 7, a = new Date(t.valueOf());
					return a.setDate(t.getDate() + (i - r)), _f(bf(a));
				}
				case "%c": {
					let e = t.getFullYear() + "";
					return e += "-" + _f(t.getMonth() + 1), e += "-" + _f(t.getDate()), e += "T", e += _f(t.getHours()), e += ":" + _f(t.getMinutes()), e += ":" + _f(t.getSeconds());
				}
				case "%Q": return Math.floor(t.getMonth() / 3) + 1;
				default: return e;
			}
		}(e, n, t))) : "";
	};
}
function wf(e) {
	return e && typeof e == "object" && !Array.isArray(e);
}
function Tf(e, t) {
	for (let n in t) {
		let r = t[n];
		e[n] = wf(e[n]) && wf(r) ? Tf({ ...e[n] }, t[n]) : t[n];
	}
	return e;
}
function Ef(e) {
	return {
		getGroup(t) {
			let n = e[t];
			return (e) => n && n[e] || e;
		},
		getRaw() {
			return e;
		},
		extend(t, n) {
			if (!t) return this;
			let r;
			return r = n ? Tf({ ...t }, e) : Tf({ ...e }, t), Ef(r);
		}
	};
}
// node_modules/@svar-ui/svelte-menu/src/helpers/index.js
function ep(e, t) {
	return e.map((e, n) => {
		let r = t(e, n);
		return e.data && e.data.length && (r.data = ep(e.data, t)), r;
	}).filter(Boolean);
}
function tp(e, t) {
	let n = [];
	return e.forEach((e) => {
		if (e.data) {
			let r = tp(e.data, t);
			r.length && n.push({
				...e,
				data: r
			});
		} else t(e) && n.push(e);
	}), n;
}
var np = {}, 
// node_modules/@svar-ui/svelte-menu/src/components/MenuOption.svelte
rp = /* @__PURE__ */ r("<i></i>"), ip = /* @__PURE__ */ r("<span class=\"wx-value svelte-17xsse5\"> </span>"), ap = /* @__PURE__ */ r("<span class=\"wx-subtext svelte-17xsse5\"> </span>"), op = /* @__PURE__ */ r("<i class=\"wx-sub-icon wxi-angle-right svelte-17xsse5\"></i>"), sp = /* @__PURE__ */ r("<div><!> <!> <!> <!></div>");
n(["click"]);
// node_modules/@svar-ui/svelte-menu/src/components/Menu.svelte
var cp = /* @__PURE__ */ r("<div class=\"wx-separator svelte-1spurxm\"></div>"), lp = /* @__PURE__ */ r("<!> <!>", 1), up = /* @__PURE__ */ r("<div data-wx-menu=\"true\"></div>");
function dp(e, t) {
	j(t, !0);
	let n = $(t, "left", 3, 0), r = $(t, "top", 3, 0), i = $(t, "at", 3, "bottom"), a = $(t, "parent", 3, null), o = $(t, "mount", 3, null), s = $(t, "context", 3, null), c = $(t, "css", 3, ""), l = /* @__PURE__ */ P(-1e4), u = /* @__PURE__ */ P(-1e4), d = /* @__PURE__ */ P(20), f = /* @__PURE__ */ P(void 0), p = /* @__PURE__ */ P(void 0), m = /* @__PURE__ */ P(!1), h = /* @__PURE__ */ P(null);
	function g() {
		let e = pf(W(p), a(), i(), n(), r());
		e && (F(l, e.x, !0), F(u, e.y, !0), F(f, e.width, !0));
		let t = e?.z ?? 20, o = a() ? function(e) {
			let t = [], n = e, r = hd.getTopNode(e);
			for (; n && n !== r && !n.getAttribute("data-wx-portal-root");) getComputedStyle(n).position === "absolute" && t.push(n), n = n.parentNode;
			return t;
		}(a()) : [], s = 0;
		for (let e of o) {
			let t = parseInt(getComputedStyle(e).zIndex, 10);
			t > s && (s = t);
		}
		s >= t && (t = s + 1), F(d, t, !0);
	}
	o() && o()(g), ld(g), aa(() => {
		g();
	});
	let _ = /* @__PURE__ */ N(() => function(e) {
		return ep(e, (t, n) => {
			let r = {
				...t,
				id: t.id || gf()
			};
			return r.type && (r.comp = r.type), r.comp === "separator" && e[n - 1]?.comp === "separator" ? null : r;
		});
	}(t.options));
	function v() {
		t.onclick && t.onclick({
			action: null,
			option: null
		});
	}
	function y(e, t) {
		F(m, e, !0), F(h, t, !0);
	}
	var b = up();
	vl(b, 21, () => W(_), (e) => e.id, (e, n) => {
		var r = lp(), i = R(r), a = (e) => {
			q(e, cp());
		}, o = (e) => {
			(function(e, t) {
				j(t, !0);
				let n;
				var r = sp();
				let i;
				var a = L(r), o = (e) => {
					var n = rp();
					V(() => X(n, 1, `wx-icon ${t.option.icon ?? ""}`, "svelte-17xsse5")), q(e, n);
				};
				Y(a, (e) => {
					t.option.icon && e(o);
				});
				var s = B(a, 2), c = (e) => {
					let n = /* @__PURE__ */ N(() => {
						var e = t.option.comp;
						return np[e] || e;
					});
					var r = K();
					Tl(R(r), () => W(n), (e, n) => {
						n(e, {
							get item() {
								return t.option;
							},
							get option() {
								return t.option;
							}
						});
					}), q(e, r);
				}, l = (e) => {
					var n = ip(), r = z(n, !0);
					V(() => J(r, t.option.text)), q(e, n);
				};
				Y(s, (e) => {
					t.option.comp ? e(c) : e(l, -1);
				});
				var u = B(s, 2), d = (e) => {
					var n = ap(), r = z(n, !0);
					V(() => J(r, t.option.subtext)), q(e, n);
				};
				Y(u, (e) => {
					t.option.subtext && e(d);
				});
				var f = B(u, 2), p = (e) => {
					q(e, op());
				};
				Y(f, (e) => {
					t.option.data && e(p);
				}), k(r), Cu(r, (e) => n = e, () => n), V((e) => {
					i = X(r, 1, `wx-option ${(t.option.css || "") ?? ""}`, "svelte-17xsse5", i, { "wx-disabled": t.option.disabled }), Z(r, "data-id", e);
				}, [() => md(t.option.id)]), fc("mouseenter", r, function() {
					t.onshow(t.option.data ? t.option.id : !1, n);
				}), G("click", r, function(e) {
					t.option.data ? (e.stopPropagation(), t.onshow(t.option.id, n)) : t.onclick(e);
				}), q(e, r), M();
			})(e, {
				get option() {
					return W(n);
				},
				onshow: y,
				onclick: (e) => {
					if (!W(n).data && !e.defaultPrevented) {
						let r = {
							context: s(),
							action: W(n),
							option: W(n),
							event: e
						};
						W(n).handler && W(n).handler(r), t.onclick && t.onclick(r), e.stopPropagation();
					}
				}
			});
		};
		Y(i, (e) => {
			W(n).comp === "separator" ? e(a) : e(o, -1);
		});
		var l = B(i, 2), u = (e) => {
			dp(e, {
				get css() {
					return c();
				},
				get options() {
					return W(n).data;
				},
				at: "right-overlap",
				get parent() {
					return W(h);
				},
				get context() {
					return s();
				},
				get onclick() {
					return t.onclick;
				}
			});
		};
		Y(l, (e) => {
			W(n).data && W(m) === W(n).id && e(u);
		}), q(e, r);
	}), k(b), su(b, (e, t) => Ed?.(e, t), () => ({
		callback: v,
		modal: !0,
		parent: () => a()
	})), Cu(b, (e) => F(p, e), () => W(p)), V(() => {
		X(b, 1, `wx-menu ${c() ?? ""}`, "svelte-1spurxm"), lu(b, `position:absolute;top:${W(u) ?? ""}px;left:${W(l) ?? ""}px;width:${W(f) ?? ""};z-index:${W(d) ?? ""}`);
	}), fc("mouseleave", b, function() {
		F(m, !1);
	}), q(e, b), M();
}
// node_modules/@svar-ui/svelte-core/src/components/helpers/getInputId.js
function fp(e) {
	let t = A("wx-input-id");
	return e || t || gf();
}
// node_modules/@svar-ui/svelte-core/src/components/TextArea.svelte
n(["input", "change"]);
// node_modules/@svar-ui/svelte-core/src/components/Button.svelte
var pp = /* @__PURE__ */ r("<i></i>"), mp = /* @__PURE__ */ r("<button><!> <!></button>");
function hp(e, t) {
	j(t, !0);
	let n = $(t, "type", 3, ""), r = $(t, "css", 3, ""), i = $(t, "icon", 3, ""), a = $(t, "disabled", 3, !1), o = $(t, "title", 3, ""), s = $(t, "text", 3, ""), c = /* @__PURE__ */ N(() => {
		let e = n() ? n().split(" ").filter((e) => e !== "").map((e) => "wx-" + e).join(" ") : "";
		return r() + (r() ? " " : "") + e;
	}), l = (e) => {
		t.onclick && t.onclick(e);
	};
	var u = mp();
	let d;
	var f = L(u), p = (e) => {
		var t = pp();
		V(() => X(t, 1, ol(i()), "svelte-1gdo8eb")), q(e, t);
	};
	Y(f, (e) => {
		i() && e(p);
	});
	var m = B(f, 2), h = (e) => {
		var n = K();
		wl(R(n), () => t.children), q(e, n);
	}, g = (e) => {
		var t = xc();
		V(() => J(t, s())), q(e, t);
	};
	Y(m, (e) => {
		t.children ? e(h) : e(g, -1);
	}), k(u), V(() => {
		Z(u, "title", o()), d = X(u, 1, `wx-button ${W(c)}`, "svelte-1gdo8eb", d, { "wx-icon": i() && !t.children }), u.disabled = a(), Z(u, "data-tooltip-text", t.tooltip);
	}), G("click", u, l), q(e, u), M();
}
n(["click"]);
// node_modules/@svar-ui/svelte-core/src/components/Checkbox.svelte
var gp = /* @__PURE__ */ r("<span class=\"svelte-1em60wg\"> </span>"), _p = /* @__PURE__ */ r("<div><input type=\"checkbox\" class=\"svelte-1em60wg\"/> <label class=\"svelte-1em60wg\"><span class=\"svelte-1em60wg\"></span> <!></label></div>");
n(["change"]);
// node_modules/@svar-ui/svelte-core/src/components/Popup.svelte
var vp = /* @__PURE__ */ r("<div><!></div>"), 
// node_modules/@svar-ui/svelte-core/src/components/helpers/InlineDropdown.svelte
yp = /* @__PURE__ */ r("<div><!></div>"), 
// node_modules/@svar-ui/svelte-core/src/components/Dropdown.svelte
bp = /* @__PURE__ */ new Set([
	"$$slots",
	"$$events",
	"$$legacy",
	"position",
	"align",
	"autoFit",
	"inline",
	"oncancel",
	"width"
]), xp = /* @__PURE__ */ r("<!> <span class=\"wx-portal-node svelte-x4xo5c\"></span>", 1);
function Sp(e, t) {
	j(t, !0);
	let n = $(t, "position", 3, "bottom"), r = $(t, "align", 3, "start"), i = $(t, "autoFit", 3, !0), a = $(t, "inline", 3, !1), o = $(t, "width", 3, "100%"), s = /* @__PURE__ */ od(t, bp), c = /* @__PURE__ */ P(void 0), l = /* @__PURE__ */ P(void 0), u = /* @__PURE__ */ N(() => `${n()}-${r()}`);
	ld(() => {
		F(c, W(l).parentNode, !0);
	});
	var d = xp(), f = R(d), m = (e) => {
		(function(e, t) {
			j(t, !0);
			let n = $(t, "position", 7, "bottom"), r = $(t, "align", 7, "start"), i = $(t, "autoFit", 3, !0), a = $(t, "oncancel", 3, null), o = $(t, "width", 3, "100%"), s = $(t, "css", 3, ""), c;
			aa(() => {
				if (i()) {
					let e = c.getBoundingClientRect(), t = document.body.getBoundingClientRect();
					return e.right >= t.right && r("end"), e.bottom >= t.bottom && n("top"), `${n()}-${r()}`;
				}
			});
			function l(e) {
				a() && a()(e);
			}
			var u = yp();
			wl(L(u), () => t.children ?? p), k(u), su(u, (e, t) => Ed?.(e, t), () => l), Cu(u, (e) => c = e, () => c), V(() => {
				X(u, 1, `wx-dropdown wx-${n()}-${r()} ${s() ?? ""}`, "svelte-9noiw1"), lu(u, `width:${o() ?? ""}`);
			}), q(e, u), M();
		})(e, cd({
			get oncancel() {
				return t.oncancel;
			},
			get position() {
				return n();
			},
			get align() {
				return r();
			},
			get autoFit() {
				return i();
			},
			get width() {
				return o();
			}
		}, () => s));
	}, h = (e) => {
		eg(e, {
			children: (e, n) => {
				(function(e, t) {
					j(t, !0);
					let n = $(t, "left", 3, 0), r = $(t, "top", 3, 0), i = $(t, "at", 3, "bottom"), a = $(t, "parent", 3, null), o = $(t, "width", 3, "auto"), s = $(t, "css", 3, ""), c = $(t, "trackScroll", 3, !1), l = /* @__PURE__ */ P(null), u = /* @__PURE__ */ P(0), d = /* @__PURE__ */ P(0), f = /* @__PURE__ */ P("auto"), m;
					function h() {
						if (!W(l)) return;
						let e = pf(W(l), a(), i(), n(), r());
						e && (F(u, e.x, !0), F(d, e.y, !0), F(f, function(e) {
							return a() && (o() + "").indexOf("%") > -1 ? o().replace(/(\d+)%/, (e, t) => (t = t * a().offsetWidth / 100 + "px", o().replace(e, t))) : o() && o() !== "auto" ? o() : e;
						}(e.width), !0));
					}
					function g(e) {
						t.oncancel && e.target !== m && W(l) && !W(l).contains(e.target) && t.oncancel(e);
					}
					ld(() => {
						let e;
						return requestAnimationFrame(() => {
							h(), c() && (m = mf(W(l))) && m.addEventListener("scroll", g, !0), a() && (e = new ResizeObserver(h), e.observe(a()));
						}), () => {
							c() && m && m.removeEventListener("scroll", g, !0), e && e.disconnect();
						};
					}), aa(() => {
						h();
					});
					function _(e) {
						t.oncancel && t.oncancel(e);
					}
					var v = vp();
					wl(L(v), () => t.children ?? p), k(v), su(v, (e, t) => Ed?.(e, t), () => ({
						callback: _,
						parent: () => a()
					})), Cu(v, (e) => F(l, e), () => W(l)), V(() => {
						X(v, 1, `wx-popup ${s() ?? ""}`, "svelte-1fl9pq9"), lu(v, `position:absolute;top:${W(d) ?? ""}px;left:${W(u) ?? ""}px;width:${W(f) ?? ""};`);
					}), q(e, v), M();
				})(e, cd({
					get parent() {
						return W(c);
					},
					get at() {
						return W(u);
					},
					get oncancel() {
						return t.oncancel;
					},
					get width() {
						return o();
					}
				}, () => s));
			},
			$$slots: { default: !0 }
		});
	};
	Y(f, (e) => {
		a() ? e(m) : e(h, -1);
	}), Cu(B(f, 2), (e) => F(l, e), () => W(l)), q(e, d), M();
}
// node_modules/@svar-ui/svelte-core/src/components/ColorSelect.svelte
n(["click"]);
// node_modules/@svar-ui/core-locales/locales/en.js
var Cp = {
	core: {
		ok: "OK",
		cancel: "Cancel",
		select: "Select",
		"No data": "No data",
		"Rows per page": "Rows per page",
		"Total pages": "Total pages"
	},
	calendar: {
		monthFull: [
			"January",
			"February",
			"March",
			"April",
			"May",
			"June",
			"July",
			"August",
			"September",
			"October",
			"November",
			"December"
		],
		monthShort: [
			"Jan",
			"Feb",
			"Mar",
			"Apr",
			"May",
			"Jun",
			"Jul",
			"Aug",
			"Sep",
			"Oct",
			"Nov",
			"Dec"
		],
		dayFull: [
			"Sunday",
			"Monday",
			"Tuesday",
			"Wednesday",
			"Thursday",
			"Friday",
			"Saturday"
		],
		dayShort: [
			"Sun",
			"Mon",
			"Tue",
			"Wed",
			"Thu",
			"Fri",
			"Sat"
		],
		hours: "Hours",
		minutes: "Minutes",
		done: "Done",
		clear: "Clear",
		today: "Today",
		am: ["am", "AM"],
		pm: ["pm", "PM"],
		weekStart: 0,
		clockFormat: 24
	},
	formats: {
		timeFormat: "%H:%i",
		dateFormat: "%m/%d/%Y",
		monthYearFormat: "%F %Y",
		yearFormat: "%Y"
	},
	lang: "en-US"
}, 
// node_modules/@svar-ui/core-locales/locales/fr.js
wp = {
	core: {
		ok: "OK",
		cancel: "Annuler",
		select: "Sélectionner",
		"No data": "Pas de données",
		"Rows per page": "Lignes par page",
		"Total pages": "Nombre total de pages"
	},
	calendar: {
		monthFull: [
			"Janvier",
			"Février",
			"Mars",
			"Avril",
			"Mai",
			"Juin",
			"Juillet",
			"Août",
			"Septembre",
			"Octobre",
			"Novembre",
			"Décembre"
		],
		monthShort: [
			"Jan",
			"Fév",
			"Mar",
			"Avr",
			"Mai",
			"Juin",
			"Juil",
			"Aôu",
			"Sep",
			"Oct",
			"Nov",
			"Déc"
		],
		dayFull: [
			"Dimanche",
			"Lundi",
			"Mardi",
			"Mercredi",
			"Jeudi",
			"Vendredi",
			"Samedi"
		],
		dayShort: [
			"Dim",
			"Lun",
			"Mar",
			"Mer",
			"Jeu",
			"Ven",
			"Sam"
		],
		hours: "Heures",
		minutes: "Minutes",
		done: "Fini",
		clear: "Effacer",
		today: "Aujourd'hui",
		weekStart: 1,
		clockFormat: 24
	},
	formats: {
		timeFormat: "%H:%i",
		dateFormat: "%d/%m/%Y",
		monthYearFormat: "%F %Y",
		yearFormat: "%Y"
	},
	lang: "fr-FR"
};
// node_modules/@svar-ui/svelte-core/src/components/helpers/locale.js
function Tp() {
	return Ef(Cp);
}
// node_modules/@svar-ui/svelte-core/src/components/ColorPicker.svelte
n(["keydown", "input"]), n(["click"]);
// node_modules/@svar-ui/svelte-core/src/components/helpers/SuggestDropdown.svelte
var Ep = /* @__PURE__ */ new Set([
	"$$slots",
	"$$events",
	"$$legacy",
	"items",
	"children",
	"onselect",
	"onready",
	"virtualized",
	"checkboxes",
	"multiselect",
	"value"
]), em = /* @__PURE__ */ r("<!> <!>", 1), tm = /* @__PURE__ */ r("<div><!></div>"), nm = /* @__PURE__ */ r("<div class=\"wx-list-wrapper svelte-1eimhpm\"><div class=\"wx-list-content svelte-1eimhpm\"><!></div></div>"), rm = /* @__PURE__ */ r("<div class=\"wx-no-data svelte-1eimhpm\"> </div>"), im = /* @__PURE__ */ r("<div class=\"wx-list svelte-1eimhpm\"><!></div>");
function am(e, t) {
	j(t, !0);
	let n = (e, n) => {
		let r = () => (n?.()).data;
		var i = em(), a = R(i), o = (e) => {
			{
				let n = /* @__PURE__ */ N(() => t.value && t.value.includes(r().id));
				(function(e, t) {
					j(t, !0);
					let n = $(t, "label", 3, ""), r = $(t, "inputValue", 3, ""), i = $(t, "value", 15, !1), a = $(t, "disabled", 3, !1), o = $(t, "css", 3, ""), s = I(fp(t.id));
					var c = _p(), l = L(c);
					pu(l);
					var u = B(l, 2), d = B(L(u), 2), f = (e) => {
						var t = gp(), r = z(t, !0);
						V(() => J(r, n())), q(e, t);
					};
					Y(d, (e) => {
						n() && e(f);
					}), k(u), k(c), V(() => {
						X(c, 1, `wx-checkbox ${o() ?? ""}`, "svelte-1em60wg"), Z(l, "id", s), l.disabled = a(), function(e, t) {
							var n = hu(e);
							n.checked !== (n.checked = t ?? void 0) && (e.checked = t);
						}(l, i()), mu(l, r()), Z(u, "for", s);
					}), G("change", l, function({ target: e }) {
						i(e.checked), t.onchange && t.onchange({
							value: i(),
							inputValue: r()
						});
					}), q(e, c), M();
				})(e, {
					css: "wx-list-checkbox",
					get name() {
						return r().id;
					},
					get value() {
						return W(n);
					}
				});
			}
		};
		Y(a, (e) => {
			t.checkboxes && e(o);
		});
		var s = B(a, 2), c = (e) => {
			var n = K();
			wl(R(n), () => t.children, () => ({ option: r() })), q(e, n);
		}, l = (e) => {
			var t = xc();
			V(() => J(t, r().label)), q(e, t);
		};
		Y(s, (e) => {
			t.children ? e(c) : e(l, -1);
		}), q(e, i);
	}, r = (e) => {
		var t = K();
		vl(R(t), 19, () => W(w), (e) => e.id, (e, t, r) => {
			var i = K(), a = R(i), o = (e) => {
				var i = tm();
				let a;
				var o = L(i);
				n(o, () => ({ data: W(t) })), k(i), Cu(i, (e) => F(c, e), () => W(c)), V((e) => {
					a = X(i, 1, "wx-item svelte-1eimhpm", null, a, { "wx-focus": W(r) + W(C).start === W(l) }), Z(i, "data-id", e);
				}, [() => md(W(t).id)]), q(e, i);
			}, s = (e) => {
				var i = tm();
				let a;
				var o = L(i);
				n(o, () => ({ data: W(t) })), k(i), V((e) => {
					a = X(i, 1, "wx-item svelte-1eimhpm", null, a, { "wx-focus": W(r) + W(C).start === W(l) }), Z(i, "data-id", e);
				}, [() => md(W(t).id)]), q(e, i);
			};
			Y(a, (e) => {
				W(r) + W(C).start === 0 ? e(o) : e(s, -1);
			}), q(e, i);
		}), q(e, t);
	}, i = $(t, "items", 19, () => []), a = $(t, "virtualized", 3, !1), o = /* @__PURE__ */ od(t, Ep), s = /* @__PURE__ */ P(void 0), c = /* @__PURE__ */ P(void 0), l = /* @__PURE__ */ P(null), u = /* @__PURE__ */ P(0), d = /* @__PURE__ */ P(24), f = !1, p = (A("wx-i18n") || Tp()).getGroup("core"), { move: m, keydown: h, init: g, navigate: _ } = (
	// node_modules/@svar-ui/svelte-core/src/components/helpers/listnav.js
	function() {
		let e = null, t = !1, n = !1, r, i, a, o, s = (e, t, s, c, l) => {
			r = e, i = t, a = s, o = c, n = l;
		}, c = (n) => {
			e = n, t = e !== null, a(e);
		}, l = (t, n) => {
			let a = t === null ? null : Math.max(0, Math.min(e + t, i.length - 1));
			a !== e && (c(a), r ? u(a, n) : requestAnimationFrame(() => u(a, n)));
		}, u = (e, t) => {
			if (!n && e !== null && r) {
				let n = r.querySelectorAll(".wx-list > .wx-item")[e];
				n && (n.scrollIntoView({ block: "nearest" }), t && t.preventDefault());
			}
		};
		return {
			move: (t) => {
				let n = fd(t), r = i.findIndex((e) => e.id === n);
				r !== e && c(r);
			},
			keydown: (n, r) => {
				switch (n.code) {
					case "Enter":
						t ? o() : c(0);
						break;
					case "Space":
						t || c(0);
						break;
					case "Escape":
					case "Tab":
						a(e = null);
						break;
					case "ArrowDown":
						l(t ? 1 : r || 0, n);
						break;
					case "ArrowUp": l(t ? -1 : r || 0, n);
				}
			},
			init: s,
			navigate: l
		};
	})(), v = (e) => {
		W(s) && (W(s).scrollTop = e * W(d) - W(s).clientHeight + W(d), F(u, W(s).scrollTop, !0));
	}, y = (e, t) => {
		_(e, t), Ts().then(() => {
			v(W(l));
		});
	}, b = (e, t) => {
		W(l) !== 0 && W(l) !== i().length - 1 && (e.key == "ArrowDown" || e.key == "ArrowUp") && e.preventDefault(), h(e, t), Ts().then(() => {
			if (W(s)) {
				if (W(w).find((e) => e.id === W(l))) {
					let e = W(s).scrollTop <= W(l) * W(d), t = W(s).scrollTop + W(s).clientHeight >= W(l) * W(d) + W(d);
					e ? t || v(W(l)) : (W(s).scrollTop = W(l) * W(d), F(u, W(s).scrollTop, !0));
				} else v(W(l));
			}
		});
	}, x = (e) => {
		e && e.stopPropagation();
		let n, r = i()[W(l)]?.id;
		n = t.multiselect ? t.value.includes(r) ? t.value.filter((e) => e !== r) : [...t.value, r] : r, t.onselect && t.onselect({ id: n });
	}, S = /* @__PURE__ */ N(() => Math.ceil(W(s)?.clientHeight / W(d))), C = /* @__PURE__ */ N(() => {
		if (!a()) return {
			start: 0,
			end: i().length
		};
		if (!i().length) return {
			start: 0,
			end: 0
		};
		let e = Math.floor(W(u) / W(d)), t = e + W(S);
		return {
			start: Math.max(0, e - 3),
			end: Math.min(i().length, t + 3)
		};
	}), w = /* @__PURE__ */ N(() => {
		if (!a()) return i();
		let { start: e, end: t } = W(C);
		return i().slice(e, t).map((e) => ({ ...e }));
	}), ee = /* @__PURE__ */ N(() => W(C).start * W(d)), te = /* @__PURE__ */ N(() => i().length * W(d)), T = (e) => {
		a() && F(u, e.target.scrollTop, !0);
	};
	aa(() => {
		if (!f) {
			let e = W(c)?.clientHeight;
			e && (F(d, e, !0), f = !0);
		}
	}), aa(() => {
		g(W(s), i(), (e) => F(l, e, !0), x, a(), v);
	}), aa(() => {
		i(), a() && F(u, 0);
	}), ld(() => {
		t.onready && t.onready({
			navigate: a() ? y : _,
			keydown: a() ? b : h,
			move: m
		});
	});
	var ne = K(), re = R(ne), ie = (e) => {
		var t = K();
		al(R(t), i, (e) => {
			Sp(e, cd({ oncancel: () => _(null) }, () => o, {
				children: (e, t) => {
					var n = im(), o = L(n), c = (e) => {
						var t = K(), n = R(t), i = (e) => {
							var t = nm(), n = L(t), i = L(n);
							r(i), k(n), k(t), V(() => {
								lu(t, `height: ${W(te)}px;`), lu(n, `transform: translateY(${W(ee)}px);`);
							}), q(e, t);
						}, o = (e) => {
							r(e);
						};
						Y(n, (e) => {
							a() ? e(i) : e(o, -1);
						}), q(e, t);
					}, l = (e) => {
						var t = rm(), n = z(t, !0);
						V((e) => J(n, e), [() => p("No data")]), q(e, t);
					};
					Y(o, (e) => {
						i().length ? e(c) : e(l, -1);
					}), k(n), Cu(n, (e) => F(s, e), () => W(s)), G("click", n, x), G("mousemove", n, m), fc("scroll", n, T), q(e, n);
				},
				$$slots: { default: !0 }
			}));
		}), q(e, t);
	};
	Y(re, (e) => {
		W(l) !== null && e(ie);
	}), q(e, ne), M();
}
// node_modules/@svar-ui/svelte-core/src/components/Combo.svelte
n(["click", "mousemove"]), n([
	"click",
	"keydown",
	"input"
]);
// node_modules/@svar-ui/svelte-core/src/components/Text.svelte
var om = /* @__PURE__ */ r("<input type=\"password\" class=\"svelte-1uul0pm\"/>"), sm = /* @__PURE__ */ r("<input type=\"number\" class=\"svelte-1uul0pm\"/>"), cm = /* @__PURE__ */ r("<input class=\"svelte-1uul0pm\"/>"), lm = /* @__PURE__ */ r("<i></i>"), um = /* @__PURE__ */ r("<i class=\"wx-icon wxi-close svelte-1uul0pm\"></i> <!>", 1), dm = /* @__PURE__ */ r("<div><!> <!></div>");
function fm(e, t) {
	j(t, !0);
	let n = $(t, "value", 15, ""), r = $(t, "readonly", 3, !1), i = $(t, "focus", 3, !1), a = $(t, "select", 3, !1), o = $(t, "type", 3, "text"), s = $(t, "placeholder", 3, ""), c = $(t, "disabled", 3, !1), l = $(t, "error", 3, !1), u = $(t, "title", 3, ""), d = $(t, "css", 3, ""), f = $(t, "icon", 3, ""), p = $(t, "clear", 3, !1), m = I(fp(t.id)), h = /* @__PURE__ */ N(() => f() && d().indexOf("wx-icon-left") === -1 ? "wx-icon-right " + d() : d()), g = /* @__PURE__ */ N(() => f() && d().indexOf("wx-icon-left") !== -1), _;
	ld(() => {
		setTimeout(() => {
			i() && _ && _.focus(), a() && _ && _.select();
		}, 1);
	});
	let v = () => t.onchange && t.onchange({
		value: n(),
		input: !0
	}), y = () => t.onchange && t.onchange({ value: n() });
	function b(e) {
		e.stopPropagation(), n(""), t.onchange && t.onchange({ value: n() });
	}
	var x = dm();
	let S;
	var C = L(x), w = (e) => {
		var t = om();
		pu(t), Cu(t, (e) => _ = e, () => _), V(() => {
			Z(t, "id", m), t.readOnly = r(), t.disabled = c(), Z(t, "placeholder", s()), Z(t, "title", u());
		}), G("input", t, v), G("change", t, y), _u(t, n), q(e, t);
	}, ee = (e) => {
		var t = sm();
		pu(t), Cu(t, (e) => _ = e, () => _), V(() => {
			Z(t, "id", m), t.readOnly = r(), t.disabled = c(), Z(t, "placeholder", s()), Z(t, "title", u());
		}), G("input", t, v), G("change", t, y), _u(t, n), q(e, t);
	}, te = (e) => {
		var t = cm();
		pu(t), Cu(t, (e) => _ = e, () => _), V(() => {
			Z(t, "id", m), t.readOnly = r(), t.disabled = c(), Z(t, "placeholder", s()), Z(t, "title", u());
		}), G("input", t, v), G("change", t, y), _u(t, n), q(e, t);
	};
	Y(C, (e) => {
		o() == "password" ? e(w) : o() == "number" ? e(ee, 1) : e(te, -1);
	});
	var T = B(C, 2), ne = (e) => {
		var t = um(), n = R(t), r = B(n, 2), i = (e) => {
			var t = lm();
			V(() => X(t, 1, `wx-icon ${f() ?? ""}`, "svelte-1uul0pm")), q(e, t);
		};
		Y(r, (e) => {
			W(g) && e(i);
		}), G("click", n, b), q(e, t);
	}, re = (e) => {
		var t = lm();
		V(() => X(t, 1, `wx-icon ${f() ?? ""}`, "svelte-1uul0pm")), q(e, t);
	};
	Y(T, (e) => {
		p() && !c() && n() ? e(ne) : f() && e(re, 1);
	}), k(x), V(() => {
		S = X(x, 1, `wx-text ${W(h) ?? ""}`, "svelte-1uul0pm", S, {
			"wx-error": l(),
			"wx-disabled": c(),
			"wx-clear": p()
		}), Z(x, "data-tooltip-text", t.tooltip);
	}), q(e, x), M();
}
n([
	"input",
	"change",
	"click"
]);
// node_modules/@svar-ui/svelte-core/src/components/calendar/Header.svelte
var pm = /* @__PURE__ */ r("<i class=\"wx-pager wxi-angle-left svelte-4lsrsp\"></i>"), mm = /* @__PURE__ */ r("<span class=\"wx-spacer svelte-4lsrsp\"></span>"), hm = /* @__PURE__ */ r("<i class=\"wx-pager wxi-angle-right svelte-4lsrsp\"></i>"), gm = /* @__PURE__ */ r("<div class=\"wx-header svelte-4lsrsp\"><!>  <span class=\"wx-label svelte-4lsrsp\"> </span> <!></div>");
n(["click"]);
// node_modules/@svar-ui/svelte-core/src/components/calendar/Button.svelte
var _m = /* @__PURE__ */ r("<button class=\"svelte-2s2nwk\"><!></button>");
function vm(e, t) {
	var n = _m();
	wl(L(n), () => t.children ?? p), k(n), G("click", n, function(...e) {
		t.onclick?.apply(this, e);
	}), q(e, n);
}
n(["click"]);
// node_modules/@svar-ui/svelte-core/src/components/calendar/Month.svelte
var ym = /* @__PURE__ */ r("<div class=\"wx-weekday svelte-16msgyq\"> </div>"), bm = /* @__PURE__ */ r("<div> </div>"), xm = /* @__PURE__ */ r("<div><div class=\"wx-weekdays svelte-16msgyq\"></div> <div class=\"wx-days svelte-16msgyq\"></div></div>"), 
// node_modules/@svar-ui/svelte-core/src/components/calendar/Year.svelte
Sm = /* @__PURE__ */ r("<div> </div>"), Cm = /* @__PURE__ */ r("<div class=\"wx-months svelte-9himwl\"></div> <div class=\"wx-buttons svelte-9himwl\"><!></div>", 1), 
// node_modules/@svar-ui/svelte-core/src/components/calendar/Duodecade.svelte
wm = /* @__PURE__ */ r("<div> </div>"), Tm = /* @__PURE__ */ r("<div class=\"wx-years svelte-8yi4l4\"></div> <div class=\"wx-buttons svelte-8yi4l4\"><!></div>", 1), 
// node_modules/@svar-ui/svelte-core/src/components/calendar/helpers.js
Em = {
	month: {
		component: function(e, t) {
			j(t, !0);
			let n = $(t, "part", 3, ""), r = $(t, "markers", 3, null), i = $(t, "css", 3, ""), a = (A("wx-i18n") || Tp()).getRaw().calendar, o = (a.weekStart || 7) % 7, s = a.dayShort.slice(o).concat(a.dayShort.slice(0, o)), c = (e, t, n) => new Date(e.getFullYear(), e.getMonth() + (t || 0), e.getDate() + (n || 0)), l = n() !== "normal";
			function u(e) {
				let t = e.getDay();
				return t === 0 || t === 6;
			}
			let d = { click: function(e, n) {
				n.stopPropagation(), t.onchange && t.onchange(new Date(e)), t.oncancel && t.oncancel();
			} }, f = /* @__PURE__ */ N(() => n() == "normal" ? [t.value ? c(t.value).valueOf() : 0] : t.value ? [t.value.start ? c(t.value.start).valueOf() : 0, t.value.end ? c(t.value.end).valueOf() : 0] : [0, 0]), p = /* @__PURE__ */ N(() => {
				let e = function() {
					let e = c(t.current, 0, 1 - t.current.getDate());
					return e.setDate(e.getDate() - (e.getDay() - (o - 7)) % 7), e;
				}(), n = function() {
					let e = c(t.current, 1, -t.current.getDate());
					return e.setDate(e.getDate() + (6 - e.getDay() + o) % 7), e;
				}(), i = t.current.getMonth(), a = [];
				for (let t = e; t <= n; t.setDate(t.getDate() + 1)) {
					let e = {
						day: t.getDate(),
						in: t.getMonth() === i,
						date: t.valueOf()
					}, n = "";
					if (n += e.in ? "" : " wx-inactive", n += W(f).indexOf(e.date) > -1 ? " wx-selected" : "", l) {
						let t = e.date == W(f)[0], r = e.date == W(f)[1];
						t && !r ? n += " wx-left" : r && !t && (n += " wx-right"), e.date > W(f)[0] && e.date < W(f)[1] && (n += " wx-inrange");
					}
					if (n += u(t) ? " wx-weekend" : "", r()) {
						let e = r()(t);
						e && (n += " " + e);
					}
					a.push({
						...e,
						css: n
					});
				}
				return a;
			});
			var m = xm(), h = L(m);
			vl(h, 21, () => s, dl, (e, t) => {
				var n = ym(), r = z(n, !0);
				V(() => J(r, W(t))), q(e, n);
			}), k(h);
			var g = B(h, 2);
			vl(g, 21, () => W(p), (e) => e.date, (e, t) => {
				var n = bm();
				let r;
				var i = z(n, !0);
				V(() => {
					r = X(n, 1, `wx-day ${W(t).css ?? ""}`, "svelte-16msgyq", r, { "wx-out": !W(t).in }), Z(n, "data-id", W(t).date), J(i, W(t).day);
				}), q(e, n);
			}), k(g), su(g, (e, t) => vd?.(e, t), () => d), k(m), V(() => X(m, 1, `wx-month ${i() ?? ""}`, "svelte-16msgyq")), q(e, m), M();
		},
		next: function(e) {
			return (e = new Date(e)).setMonth(e.getMonth() + 1), e;
		},
		prev: function(e) {
			return (e = new Date(e)).setMonth(e.getMonth() - 1), e;
		}
	},
	year: {
		component: function(e, t) {
			j(t, !0);
			let n = $(t, "value", 15), r = $(t, "current", 15), i = A("wx-i18n").getRaw().calendar, a = i.monthShort, o = /* @__PURE__ */ N(() => r().getMonth()), s = { click: function(e, i) {
				(e || e === 0) && (i.stopPropagation(), r().setMonth(e), r(new Date(r())), t.onshift && t.onshift({})), t.part === "normal" && n(new Date(r())), t.oncancel && t.oncancel();
			} };
			var c = Cm(), l = R(c);
			vl(l, 21, () => a, dl, (e, t, n) => {
				var r = Sm();
				let i;
				Z(r, "data-id", n);
				var a = z(r, !0);
				V(() => {
					i = X(r, 1, "wx-month svelte-9himwl", null, i, { "wx-current": W(o) === n }), J(a, W(t));
				}), q(e, r);
			}), k(l), su(l, (e, t) => vd?.(e, t), () => s);
			var u = B(l, 2);
			vm(L(u), {
				onclick: function() {
					let e = new Date(eh(n(), t.part) || r());
					e.setMonth(r().getMonth()), e.setFullYear(r().getFullYear()), t.onchange && t.onchange(e);
				},
				children: (e, t) => {
					Te();
					var n = xc();
					V(() => J(n, i.done)), q(e, n);
				},
				$$slots: { default: !0 }
			}), k(u), q(e, c), M();
		},
		next: function(e) {
			return (e = new Date(e)).setFullYear(e.getFullYear() + 1), e;
		},
		prev: function(e) {
			return (e = new Date(e)).setFullYear(e.getFullYear() - 1), e;
		}
	},
	duodecade: {
		component: function(e, t) {
			j(t, !0);
			let n = A("wx-i18n").getRaw().calendar, r = $(t, "value", 15), i = $(t, "current", 15), a = /* @__PURE__ */ N(() => i().getFullYear()), o = /* @__PURE__ */ N(() => {
				let { start: e, end: t } = yf(W(a)), n = [];
				for (let r = e; r <= t; ++r) n.push(r);
				return n;
			}), s = { click: function(e, n) {
				e && (n.stopPropagation(), i().setFullYear(e), i(new Date(i())), t.onshift && t.onshift({})), t.part === "normal" && r(new Date(i())), t.oncancel && t.oncancel();
			} };
			var c = Tm(), l = R(c);
			vl(l, 21, () => W(o), dl, (e, t, n) => {
				var r = wm();
				let i;
				var o = z(r, !0);
				V(() => {
					i = X(r, 1, "wx-year svelte-8yi4l4", null, i, {
						"wx-current": W(a) == W(t),
						"wx-prev-decade": n === 0,
						"wx-next-decade": n === 11
					}), Z(r, "data-id", W(t)), J(o, W(t));
				}), q(e, r);
			}), k(l), su(l, (e, t) => vd?.(e, t), () => s);
			var u = B(l, 2);
			vm(L(u), {
				onclick: function() {
					let e = new Date(eh(r(), t.part) || i());
					e.setFullYear(i().getFullYear()), t.onchange && t.onchange(e);
				},
				children: (e, t) => {
					Te();
					var r = xc();
					V(() => J(r, n.done)), q(e, r);
				},
				$$slots: { default: !0 }
			}), k(u), q(e, c), M();
		},
		next: function(e) {
			return (e = new Date(e)).setFullYear(e.getFullYear() + 10), e;
		},
		prev: function(e) {
			return (e = new Date(e)).setFullYear(e.getFullYear() - 10), e;
		}
	}
};
function eh(e, t) {
	let n;
	if (t === "normal") n = e;
	else {
		let { start: r, end: i } = e;
		n = t === "left" ? r : (t == "right" || r) && i;
	}
	return n;
}
// node_modules/@svar-ui/svelte-core/src/components/calendar/Panel.svelte
var th = /* @__PURE__ */ r("<div class=\"wx-button-item svelte-msimvu\"><!></div>"), nh = /* @__PURE__ */ r("<div class=\"wx-buttons svelte-msimvu\"></div>"), rh = /* @__PURE__ */ r("<div><div class=\"wx-wrap svelte-msimvu\"><!> <div><!> <!></div></div></div>");
// node_modules/@svar-ui/svelte-core/src/Locale.svelte
function ih(e, t) {
	j(t, !0);
	let n = $(t, "words", 3, null), r = $(t, "optional", 3, !1), i = A("wx-i18n");
	i && n() === null || (i ||= Ef(Cp), i = i.extend(n(), r()), vt("wx-i18n", i));
	var a = K();
	wl(R(a), () => t.children ?? p), q(e, a), M();
}
// node_modules/@svar-ui/svelte-core/src/components/Calendar.svelte
function ah(e, t) {
	j(t, !0);
	let n = $(t, "value", 15), r = $(t, "current", 15), i = $(t, "markers", 3, null), a = $(t, "buttons", 19, () => ["clear", "today"]), o = $(t, "css", 3, "");
	function s(e) {
		(!r() || e) && r(n() ? new Date(n()) : /* @__PURE__ */ new Date()), r().setDate(1);
	}
	function c(e) {
		let r = e.value;
		r ? (n(new Date(r)), s(!0)) : n(null), t.onchange && t.onchange({ value: n() });
	}
	s(n()), ih(e, {
		children: (e, t) => {
			(function(e, t) {
				j(t, !0);
				let n = A("wx-i18n").getGroup("calendar"), r = $(t, "current", 15), i = $(t, "part", 3, "normal"), a = $(t, "markers", 3, null), o = $(t, "buttons", 19, () => ["clear", "today"]), s = $(t, "css", 3, ""), c = /* @__PURE__ */ P("month"), l = /* @__PURE__ */ N(() => Array.isArray(o()) ? o() : o() ? ["clear", "today"] : []);
				function u() {
					W(c) === "duodecade" ? F(c, "year") : W(c) === "year" && F(c, "month");
				}
				function d(e) {
					let { diff: n } = e;
					if (n === 0) W(c) === "month" ? F(c, "year") : W(c) === "year" && F(c, "duodecade");
					else {
						if (n) {
							let e = Em[W(c)];
							r(n > 0 ? e.next(r()) : e.prev(r()));
						}
						t.onshift && t.onshift();
					}
				}
				function f(e) {
					F(c, "month"), t.onchange && t.onchange({
						select: !0,
						value: e
					});
				}
				let p = /* @__PURE__ */ N(() => Em[W(c)].component);
				var m = rh(), h = L(m), g = L(h);
				(function(e, t) {
					j(t, !0);
					let { calendar: n, formats: r } = A("wx-i18n").getRaw(), i = /* @__PURE__ */ N(() => t.date.getFullYear()), a = /* @__PURE__ */ N(() => {
						switch (t.type) {
							case "month": return Cf(r.monthYearFormat, n)(t.date);
							case "year": return Cf(r.yearFormat, n)(t.date);
							case "duodecade": {
								let { start: e, end: t } = yf(W(i)), a = Cf(r.yearFormat, n);
								return `${a(new Date(e, 0, 1))} - ${a(new Date(t, 11, 31))}`;
							}
						}
					});
					var o = gm(), s = L(o), c = (e) => {
						var n = pm();
						G("click", n, () => t.onshift && t.onshift({
							diff: -1,
							type: t.type
						})), q(e, n);
					}, l = (e) => {
						q(e, mm());
					};
					Y(s, (e) => {
						t.part == "right" ? e(l, -1) : e(c);
					});
					var u = B(s, 2), d = z(u, !0), f = B(u, 2), p = (e) => {
						var n = hm();
						G("click", n, () => t.onshift && t.onshift({
							diff: 1,
							type: t.type
						})), q(e, n);
					}, m = (e) => {
						q(e, mm());
					};
					Y(f, (e) => {
						t.part == "left" ? e(m, -1) : e(p);
					}), k(o), V(() => J(d, W(a))), G("click", u, function() {
						t.onshift && t.onshift({
							diff: 0,
							type: t.type
						});
					}), q(e, o), M();
				})(g, {
					get date() {
						return r();
					},
					get part() {
						return i();
					},
					get type() {
						return W(c);
					},
					onshift: d
				});
				var _ = B(g, 2), v = L(_);
				Tl(v, () => W(p), (e, n) => {
					n(e, {
						get value() {
							return t.value;
						},
						get part() {
							return i();
						},
						get markers() {
							return a();
						},
						onchange: f,
						oncancel: u,
						onshift: d,
						get current() {
							return r();
						},
						set current(e) {
							r(e);
						}
					});
				});
				var y = B(v, 2), b = (e) => {
					var r = nh();
					vl(r, 21, () => W(l), dl, (e, r) => {
						var i = th();
						vm(L(i), {
							onclick: (e) => function(e, n) {
								e.preventDefault(), t.onchange && t.onchange({ value: n });
							}(e, function(e) {
								if (e === "done") return -1;
								if (e === "clear") return null;
								if (e === "today") return /* @__PURE__ */ new Date();
							}(W(r))),
							children: (e, t) => {
								Te();
								var i = xc();
								V((e) => J(i, e), [() => n(W(r))]), q(e, i);
							},
							$$slots: { default: !0 }
						}), k(i), q(e, i);
					}), k(r), q(e, r);
				};
				Y(y, (e) => {
					W(c) === "month" && W(l).length > 0 && e(b);
				}), k(_), k(h), k(m), V(() => X(m, 1, `wx-calendar ${i() !== "normal" && i() !== "both" ? "wx-part" : ""} ${s() ?? ""}`, "svelte-msimvu")), q(e, m), M();
			})(e, {
				get value() {
					return n();
				},
				get markers() {
					return i();
				},
				get buttons() {
					return a();
				},
				get css() {
					return o();
				},
				onchange: c,
				get current() {
					return r();
				},
				set current(e) {
					r(e);
				}
			});
		},
		$$slots: { default: !0 }
	}), M();
}
// node_modules/@svar-ui/svelte-core/src/components/DatePicker.svelte
var oh = /* @__PURE__ */ r("<div class=\"wx-datepicker svelte-zdfuqh\"><!> <!></div>");
// node_modules/@svar-ui/svelte-core/src/components/RadioButton.svelte
n(["click"]), n(["click"]), n(["click"]), n([
	"click",
	"keydown",
	"input"
]), n(["input", "click"]), n(["change"]);
// node_modules/@svar-ui/svelte-core/src/components/RichSelect.svelte
var sh = /* @__PURE__ */ r("<span class=\"wx-placeholder svelte-e7wnft\"> </span>"), ch = /* @__PURE__ */ r("<i class=\"wx-icon wxi-close svelte-e7wnft\"></i>"), lh = /* @__PURE__ */ r("<i class=\"wx-icon wxi-angle-down svelte-e7wnft\"></i>"), uh = /* @__PURE__ */ r("<div tabindex=\"0\"><div class=\"wx-label svelte-e7wnft\"><!></div> <!> <!></div>");
n(["click", "keydown"]);
// node_modules/@svar-ui/svelte-core/src/components/Segmented.svelte
var dh = /* @__PURE__ */ r("<i></i>"), fh = /* @__PURE__ */ r("<span class=\"wx-label svelte-u999f3\"> </span>"), ph = /* @__PURE__ */ r("<!> <!>", 1), mh = /* @__PURE__ */ r("<button><!></button>"), hh = /* @__PURE__ */ r("<div></div>");
// node_modules/@svar-ui/svelte-core/src/components/Counter.svelte
n(["click"]), n(["change", "click"]), n(["input", "change"]), n(["change"]), n(["click"]), n(["click", "input"]);
// node_modules/svelte/src/transition/index.js
var gh = (e) => e;
function _h(e, { delay: t = 0, duration: n = 400, easing: r = gh } = {}) {
	let i = +getComputedStyle(e).opacity;
	return {
		delay: t,
		duration: n,
		easing: r,
		css: (e) => `opacity: ${e * i}`
	};
}
// node_modules/@svar-ui/svelte-core/src/components/Notice.svelte
var vh = /* @__PURE__ */ r("<div role=\"status\" aria-live=\"polite\"><div class=\"wx-text svelte-1an2ktv\"> </div> <div class=\"wx-button svelte-1an2ktv\"><i class=\"wxi-close svelte-1an2ktv\"></i></div></div>");
n(["click"]);
// node_modules/@svar-ui/svelte-core/src/components/Notices.svelte
var yh = /* @__PURE__ */ r("<div class=\"wx-notices svelte-1jwem6\"></div>"), 
// node_modules/@svar-ui/svelte-core/src/components/Modal.svelte
bh = /* @__PURE__ */ r("<div class=\"wx-header svelte-hp3aby\"> </div>"), xh = /* @__PURE__ */ r("<div class=\"wx-button svelte-hp3aby\"><!></div>"), Sh = /* @__PURE__ */ r("<div class=\"wx-buttons svelte-hp3aby\"></div>"), Ch = /* @__PURE__ */ r("<div tabindex=\"0\"><div class=\"wx-window svelte-hp3aby\"><!> <div><!></div> <!></div></div>");
function wh(e, t) {
	j(t, !0);
	let n = (A("wx-i18n") || Tp()).getGroup("core"), r = $(t, "title", 3, ""), i = $(t, "buttons", 19, () => ["cancel", "ok"]), a = $(t, "css", 3, ""), o;
	ld(() => {
		o.focus();
	});
	var s = Ch(), c = L(s), l = L(c), u = (e) => {
		var n = K();
		wl(R(n), () => t.header), q(e, n);
	}, d = (e) => {
		var t = bh(), n = z(t, !0);
		V(() => J(n, r())), q(e, t);
	};
	Y(l, (e) => {
		t.header ? e(u) : r() && e(d, 1);
	});
	var f = B(l, 2);
	wl(L(f), () => t.children), k(f);
	var p = B(f, 2), m = (e) => {
		var n = K();
		wl(R(n), () => t.footer), q(e, n);
	}, h = (e) => {
		var r = Sh();
		vl(r, 21, i, dl, (e, r) => {
			var i = xh(), a = L(i);
			{
				let e = /* @__PURE__ */ N(() => W(r) === "ok" ? "primary" : "secondary");
				hp(a, {
					get type() {
						return `block ${W(e) ?? ""}`;
					},
					onclick: (e) => function(e, n) {
						let r = {
							event: e,
							button: n
						};
						n === "cancel" ? t.oncancel && t.oncancel(r) : t.onconfirm && t.onconfirm(r);
					}(e, W(r)),
					children: (e, t) => {
						Te();
						var i = xc();
						V((e) => J(i, e), [() => n(W(r))]), q(e, i);
					},
					$$slots: { default: !0 }
				});
			}
			k(i), q(e, i);
		}), k(r), q(e, r);
	};
	Y(p, (e) => {
		t.footer ? e(m) : i() && e(h, 1);
	}), k(c), k(s), Cu(s, (e) => o = e, () => o), V(() => X(s, 1, `wx-modal ${a() ?? ""}`, "svelte-hp3aby")), G("keydown", s, function(e) {
		switch (e.code) {
			case "Enter": {
				let n = e.target.tagName;
				if (n === "TEXTAREA" || n === "BUTTON") return;
				t.onconfirm && t.onconfirm({ event: e });
				break;
			}
			case "Escape": t.oncancel && t.oncancel({ event: e });
		}
	}), au(3, s, () => _h, () => ({ duration: 100 })), q(e, s), M();
}
n(["keydown"]);
// node_modules/@svar-ui/svelte-core/src/components/Globals.svelte
var Th = /* @__PURE__ */ r("<!> <!> <!>", 1);
// node_modules/@svar-ui/svelte-core/src/components/TimePicker.svelte
n(["click"]);
// node_modules/@svar-ui/svelte-core/src/components/Portal.svelte
var Eh = /* @__PURE__ */ r("<div class=\"wx-portal svelte-jkl1y1\"><div><!></div></div>");
function eg(e, t) {
	j(t, !0);
	let n = null, r = $(t, "theme", 15, ""), i = [], a = (e) => {
		i && i.push(e);
	};
	r() === "" && r(A("wx-theme")), ld(() => {
		(t.target || function(e) {
			let t = hd.getTopNode(e);
			for (; e !== t && !e.getAttribute("data-wx-portal-root");) e = e.parentNode;
			return e;
		}(n)).appendChild(n), i && i.forEach((e) => e());
	}), function(e) {
		gt === null && it({ name: "onDestroy" }), ld(() => () => nc(e));
	}(() => {
		n && n.parentNode && n.parentNode.removeChild(n);
	});
	var o = { mount: a }, s = Eh(), c = L(s);
	return wl(L(c), () => t.children ?? p, () => ({ mount: a })), k(c), Cu(c, (e) => n = e, () => n), k(s), V(() => X(c, 1, `wx-${r() ?? ""}-theme`, "svelte-jkl1y1")), q(e, s), M(o);
}
// node_modules/svelte/src/internal/flags/legacy.js
n(["mousemove"]), st = !0;
// node_modules/@svar-ui/svelte-core/src/themes/Willow.svelte
var tg = /* @__PURE__ */ r("<link rel=\"preconnect\" href=\"https://cdn.svar.dev\" crossorigin=\"\"/> <!> <link rel=\"stylesheet\" href=\"https://cdn.svar.dev/fonts/wxi/wx-icons.css\"/>", 1), ng = /* @__PURE__ */ r("<div class=\"wx-theme wx-willow-theme\" style=\"height:100%\"><!></div>");
function rg(e, t) {
	j(t, !0);
	let n = $(t, "fonts", 3, !0);
	vt("wx-theme", "willow");
	var r = K();
	(
	// node_modules/svelte/src/internal/client/dom/blocks/svelte-head.js
	function(e, t) {
		let n = null, r = D;
		var i;
		if (D) {
			n = O;
			for (var a = /* @__PURE__ */ ri(document.head); a !== null && (di(a) !== 8 || vi(a) !== e);) a = /* @__PURE__ */ ii(a);
			if (a === null) be(!1);
			else {
				var o = /* @__PURE__ */ ii(a);
				_i(a), Ce(o);
			}
		}
		D || (i = hi(document.head, ni()));
		try {
			ua(() => {
				var e = da(() => {
					ia(() => {
						var t = e?.nodes;
						t?.end && mi(t.start) && _a(t.start, t.end);
					}), t(i);
				});
				D || (e.nodes === null ? e.nodes = {
					start: i,
					end: i,
					a: null,
					t: null
				} : e.nodes.end = i);
			});
		} finally {
			r && (be(!0), Ce(n));
		}
	})("1msxdmv", (e) => {
		var t = K(), r = R(t), i = (e) => {
			var t = tg();
			(
			// node_modules/@svar-ui/svelte-core/src/themes/FontOpenSans.svelte
			function(e) {
				var t = K();
				Cl(R(t), () => "<style>\n@font-face {\nfont-family: 'Open Sans';\nfont-style: normal;\nfont-weight: 500;\nsrc: local(''),\n      url('https://cdn.svar.dev/fonts/open-sans/500.woff2') format('woff2'),\n      url('https://cdn.svar.dev/fonts/open-sans/500.woff') format('woff');\n}\n@font-face {\nfont-family: 'Open Sans';\nfont-style: normal;\nfont-weight: 400;\nsrc: local(''),\n      url('https://cdn.svar.dev/fonts/open-sans/regular.woff2') format('woff2'),\n      url('https://cdn.svar.dev/fonts/open-sans/regular.woff') format('woff');\n}\n@font-face {\nfont-family: 'Open Sans';\nfont-style: normal;\nfont-weight: 600;\nsrc: local(''),\n      url('https://cdn.svar.dev/fonts/open-sans/600.woff2') format('woff2'),\n      url('https://cdn.svar.dev/fonts/open-sans/600.woff') format('woff');\n}\n@font-face {\nfont-family: 'Open Sans';\nfont-style: normal;\nfont-weight: 700;\nsrc: local(''),\n      url('https://cdn.svar.dev/fonts/open-sans/700.woff2') format('woff2'),\n      url('https://cdn.svar.dev/fonts/open-sans/700.woff') format('woff');\n}\n  </style>"), q(e, t);
			})(B(R(t), 2), {}), Te(2), q(e, t);
		};
		Y(r, (e) => {
			n() && e(i);
		}), q(e, t);
	});
	var i = R(r), a = (e) => {
		var n = ng();
		wl(L(n), () => t.children), k(n), q(e, n);
	};
	Y(i, (e) => {
		t.children && e(a);
	}), q(e, r), M();
}
(/* @__PURE__ */ new Date()).valueOf();
// node_modules/@svar-ui/lib-svelte/dist/index.js
var ig = Array.isArray, ag = Object.defineProperty, og = globalThis.process?.env?.NODE_ENV, sg = og && !og.toLowerCase().startsWith("prod"), cg = [];
function lg(e, t, n, r = {}) {
	function i(e) {
		if (r.capture || dg.call(t, e), !e.cancelBubble) return function(e) {
			return e();
		}(() => n?.call(this, e));
	}
	return e.startsWith("pointer") || e.startsWith("touch") || e === "wheel" ? function(e) {
		if (cg.length === 0) {
			var t = cg;
			queueMicrotask(() => {
				t === cg && function() {
					var e = cg;
					cg = [], function(e) {
						for (var t = 0; t < e.length; t++) e[t]();
					}(e);
				}();
			});
		}
		cg.push(e);
	}(() => {
		t.addEventListener(e, i, r);
	}) : t.addEventListener(e, i, r), i;
}
var ug = null;
function dg(e) {
	var t = this, n = t.ownerDocument, r = e.type, i = e.composedPath?.() || [], a = i[0] || e.target;
	ug = e;
	var o = 0, s = ug === e && e.__root;
	if (s) {
		var c = i.indexOf(s);
		if (c !== -1 && (t === document || t === window)) {
			e.__root = t;
			return;
		}
		var l = i.indexOf(t);
		if (l === -1) return;
		c <= l && (o = c);
	}
	if ((a = i[o] || e.target) !== t) {
		ag(e, "currentTarget", {
			configurable: !0,
			get() {
				return a || n;
			}
		});
		try {
			for (var u, d = []; a !== null;) {
				var f = a.assignedSlot || a.parentNode || a.host || null;
				try {
					var p = a["__" + r];
					if (p != null && (!a.disabled || e.target === a)) {
						if (ig(p)) {
							var [m, ...h] = p;
							m.apply(a, [e, ...h]);
						} else p.call(a, e);
					}
				} catch (e) {
					u ? d.push(e) : u = e;
				}
				if (e.cancelBubble || f === t || f === null) break;
				a = f;
			}
			if (u) {
				for (let e of d) queueMicrotask(() => {
					throw e;
				});
				throw u;
			}
		} finally {
			e.__root = t, delete e.currentTarget;
		}
	}
}
if (sg) {
	let e = function(e) {
		if (!(e in globalThis)) {
			let t;
			Object.defineProperty(globalThis, e, {
				configurable: !0,
				get: () => {
					if (t !== void 0) return t;
					{
						let t = e;
						if (sg) {
							let e = /* @__PURE__ */ Error(`rune_outside_svelte
The \`${t}\` rune is only available inside \`.svelte\` and \`.svelte.js/ts\` files
https://svelte.dev/e/rune_outside_svelte`);
							throw e.name = "Svelte error", e;
						}
						throw Error("https://svelte.dev/e/rune_outside_svelte");
					}
				},
				set: (e) => {
					t = e;
				}
			});
		}
	};
	e("$state"), e("$effect"), e("$derived"), e("$inspect"), e("$props"), e("$bindable");
}
var fg = { addEvent: function(e, t, n, r = {}) {
	var i = lg(t, e, n, r);
	return () => {
		e.removeEventListener(t, i, r);
	};
} };
// node_modules/@svar-ui/svelte-core/src/index.js
gd(fg);
// node_modules/@svar-ui/svelte-menu/src/components/ActionMenu.svelte
var pg = /* @__PURE__ */ r("<span data-menu-ignore=\"true\"><!></span>"), mg = /* @__PURE__ */ r("<!> <!>", 1);
function hg(e, t) {
	j(t, !0);
	let n = $(t, "at", 3, "bottom"), r = $(t, "resolver", 3, null), i = $(t, "dataKey", 3, "contextId"), a = $(t, "filter", 3, null), o = $(t, "css", 3, ""), s = /* @__PURE__ */ N(() => `data-${i().replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`), c = /* @__PURE__ */ N(() => W(l) !== null && a() ? tp(t.options, (e) => a()(e, W(l))) : t.options), l = /* @__PURE__ */ P(null), u = /* @__PURE__ */ P(null), d = /* @__PURE__ */ P(0), f = /* @__PURE__ */ P(0);
	function m(e) {
		F(u, null), t.onclick && t.onclick(e);
	}
	function h(e, t) {
		if (!e) {
			F(u, null);
			return;
		}
		if (e.defaultPrevented) return;
		let n = e.target;
		n && n.dataset && n.dataset.menuIgnore || (F(d, e.clientX + 1), F(f, e.clientY + 1), F(l, t === void 0 ? fd(n, W(s)) : t, !0), r() && (F(l, r()(W(l), e), !0), !W(l))) || (F(u, n, !0), e.preventDefault());
	}
	var g = { show: h }, _ = mg(), v = R(_), y = (e) => {
		var n = pg();
		wl(L(n), () => t.children ?? p), k(n), G("click", n, h), q(e, n);
	};
	Y(v, (e) => {
		t.children && e(y);
	});
	var b = B(v, 2), x = (e) => {
		eg(e, {
			children: (e, t) => {
				var r = K();
				al(R(r), () => W(u), (e) => {
					dp(e, {
						get css() {
							return o();
						},
						get at() {
							return n();
						},
						get top() {
							return W(f);
						},
						get left() {
							return W(d);
						},
						get mount() {
							return (t?.()).mount;
						},
						get parent() {
							return W(u);
						},
						get context() {
							return W(l);
						},
						onclick: m,
						get options() {
							return W(c);
						}
					});
				}), q(e, r);
			},
			$$slots: { default: !0 }
		});
	};
	return Y(b, (e) => {
		W(u) && e(x);
	}), q(e, _), M(g);
}
// node_modules/@svar-ui/svelte-menu/src/components/MenuBar.svelte
n(["click"]), n(["click"]);
// node_modules/@svar-ui/svelte-menu/src/components/DropDownMenu.svelte
var gg = /* @__PURE__ */ r("<span data-menu-ignore=\"true\"><!></span> <!>", 1);
n(["click"]);
// node_modules/@svar-ui/svelte-menu/src/components/ContextMenu.svelte
var _g = /* @__PURE__ */ r("<span data-menu-ignore=\"true\"><!></span>"), vg = /* @__PURE__ */ r("<!> <!>", 1);
n(["contextmenu"]);
// node_modules/@svar-ui/svelte-uploader/src/helpers/consts.js
var yg = "wx-uploader-api", 
// node_modules/@svar-ui/uploader-locales/locales/en.js
bg = { uploader: {
	B: "B",
	KB: "KB",
	MB: "MB",
	GB: "GB",
	TB: "TB",
	PB: "PB",
	EB: "EB",
	"Drop files here or": "Drop files here or",
	"select files": "select files"
} }, 
// node_modules/@svar-ui/svelte-uploader/src/components/Uploader.svelte
xg = /* @__PURE__ */ r("<input type=\"file\" class=\"input svelte-17jyxou\"/> <!>", 1), Sg = /* @__PURE__ */ r("<div class=\"dropzone svelte-17jyxou\"><span> <span class=\"action svelte-17jyxou\"> </span></span></div>"), Cg = /* @__PURE__ */ r("<div><input type=\"file\" class=\"input svelte-17jyxou\"/> <!></div>");
// node_modules/@svar-ui/filemanager-store/dist/index.js
n(["change", "click"]), n(["click"]), (/* @__PURE__ */ new Date()).valueOf();
var wg = class {
	constructor(e) {
		let t = {
			id: 0,
			$level: 0,
			data: [],
			parent: null
		}, n = /* @__PURE__ */ new Map();
		n.set(0, t), this._pool = n, e && e.length && this.parse(e, 0);
	}
	parse(e, t) {
		let n = this._pool;
		for (let r = 0; r < e.length; r++) {
			let i = e[r];
			i.parent = i.parent || t, i.data = null, n.set(i.id, i);
		}
		for (let t = 0; t < e.length; t++) {
			let r = e[t], i = n.get(r.parent);
			i && (i.data ||= [], i.data.push(r));
		}
		let r = n.get(t);
		this.setLevel(r, r.$level + 1, !1);
	}
	add(e, t) {
		let n = this._pool.get(e.parent || 0);
		e.$level = n.$level + 1, this._pool.set(e.id, e), n.data ? t === -1 ? n.data = [...n.data, e] : Eg(n, t, e) : n.data = [e];
	}
	addAfter(e, t) {
		if (!t) return this.add(e, -1);
		let n = this.byId(t), r = this.byId(n.parent), i = e_(r, n.id) + 1;
		e.parent = r.id, e.$level = r.$level + 1, this.add(e, i);
	}
	remove(e) {
		let t = this._pool.get(e);
		this._remove(t);
		let n = this._pool.get(t.parent);
		n.data = n.data.filter((t) => t.id != e), this._clearBranch(n);
	}
	_remove(e) {
		e.data && e.data.forEach((e) => this._remove(e)), this._pool.delete(e.id);
	}
	update(e, t) {
		let n = this._pool.get(e), r = this._pool.get(n.parent), i = e_(r, n.id);
		n = {
			...n,
			...t
		}, r && i >= 0 && (r.data[i] = n, r.data = [...r.data]), this._pool.set(n.id, n);
	}
	move(e, t, n) {
		let r = this._pool.get(e), i = t === "child", a = this._pool.get(n), o = a.$level + +!!i;
		if (!r || !a) return;
		let s = this._pool.get(r.parent), c = i ? a : this._pool.get(a.parent);
		c.data ||= [];
		let l = e_(s, r.id);
		{
			let e = [...s.data];
			e.splice(l, 1), s.data = e;
		}
		let u = i ? c.data.length : e_(c, a.id) + +(t === "after");
		if (Eg(c, u, r), s.id === c.id && l === u) return null;
		r.parent = c.id, r.$level !== o && (r.$level = o, this.setLevel(r, o + 1, !0)), this.update(r.id, r), this._clearBranch(s);
	}
	_clearBranch(e) {
		e.data && !e.data.length && (e.open && delete e.open, this.update(e.id, { data: null }));
	}
	toArray() {
		let e = [], t = this._pool.get(0).data;
		return t && Tg(t, e), e;
	}
	byId(e) {
		return this._pool.get(e);
	}
	getBranch(e) {
		return this._pool.get(e).data;
	}
	forEach(e) {
		this._pool.forEach((t, n) => {
			n !== 0 && e(t);
		});
	}
	eachChild(e, t) {
		let n = this.byId(t);
		!n || !n.data || n.data.forEach((t, n) => {
			e(this.byId(t.id), n), this.eachChild(e, t.id);
		});
	}
	setLevel(e, t, n) {
		e.data &&= e.data.map((e) => (n && (e = { ...e }, this._pool.set(e.id, e)), e.$level = t, e.data && this.setLevel(e, t + 1, n), e));
	}
};
function Tg(e, t) {
	e.forEach((e) => {
		t.push(e), e.open === !0 && Tg(e.data, t);
	});
}
function Eg(e, t, n) {
	let r = [...e.data];
	r.splice(t, 0, n), e.data = r;
}
function e_(e, t) {
	return e?.data.findIndex((e) => e.id === t);
}
var t_ = 2, n_ = class {
	constructor(e) {
		e && (this._writable = e.writable, this._async = e.async), this._values = {}, this._state = {};
	}
	setState(e, t = 0) {
		let n = {};
		return this._wrapProperties(e, this._state, this._values, "", n, t), n;
	}
	getState() {
		return this._values;
	}
	getReactive() {
		return this._state;
	}
	_wrapProperties(e, t, n, r, i, a) {
		for (let o in e) {
			let s = t[o], c = n[o], l = e[o];
			if (s && (c === l && typeof l != "object" || l instanceof Date && c instanceof Date && c.getTime() === l.getTime())) continue;
			let u = r + (r ? "." : "") + o;
			s ? (s.__parse(l, u, i, a) && (n[o] = l), a & t_ ? i[u] = s.__trigger : s.__trigger()) : (t[o] = l && l.__reactive ? this._wrapNested(l, l, u, i) : this._wrapWritable(l), n[o] = l), i[u] = i[u] || null;
		}
	}
	_wrapNested(e, t, n, r) {
		let i = this._wrapWritable(e);
		return this._wrapProperties(e, i, t, n, r, 0), i.__parse = (e, n, r, a) => (this._wrapProperties(e, i, t, n, r, a), !1), i;
	}
	_wrapWritable(e) {
		let t = [], n = function() {
			for (let n = 0; n < t.length; n++) t[n](e);
		};
		return {
			subscribe: (n) => (t.push(n), this._async ? setTimeout(n, 1, e) : n(e), () => {
				let e = t.indexOf(n);
				e >= 0 && t.splice(e, 1);
			}),
			__trigger: () => {
				t.length && (this._async ? setTimeout(n, 1) : n());
			},
			__parse: function(t) {
				return e = t, !0;
			}
		};
	}
};
function r_(e, t) {
	return Object.defineProperty(e, "__reactive", {
		value: !0,
		enumerable: !1,
		writable: !1
	}), e;
}
var i_ = class {
	constructor(e, t, n, r) {
		this._setter = typeof e == "function" ? e : e.setState.bind(e), this._routes = t, this._parsers = n, this._prev = {}, this._triggers = /* @__PURE__ */ new Map(), this._sources = /* @__PURE__ */ new Map(), this._routes.forEach((e) => {
			e.in.forEach((t) => {
				let n = this._triggers.get(t) || [];
				n.push(e), this._triggers.set(t, n);
			}), e.out.forEach((t) => {
				let n = this._sources.get(t) || {};
				e.in.forEach((e) => n[e] = !0), this._sources.set(t, n);
			});
		}), this._routes.forEach((e) => {
			e.length = Math.max(...e.in.map((e) => a_(e, this._sources, 1)));
		}), this._bus = r;
	}
	init(e) {
		let t = {};
		for (let n in e) if (this._prev[n] !== e[n]) {
			let r = this._parsers[n];
			t[n] = r ? r(e[n]) : e[n];
		}
		this._prev = this._prev ? {
			...this._prev,
			...e
		} : { ...e }, this.setState(t), this._bus && this._bus.exec("init-state", t);
	}
	setStateAsync(e) {
		let t = this._setter(e, t_);
		return this._async ? Object.assign(this._async.signals, t) : this._async = {
			signals: t,
			timer: setTimeout(this._applyState.bind(this), 1)
		}, t;
	}
	_applyState() {
		let e = this._async;
		if (e) {
			this._async = null, this._triggerUpdates(e.signals, []);
			for (let t in e.signals) {
				let n = e.signals[t];
				n && n();
			}
		}
	}
	setState(e, t = []) {
		let n = this._setter(e);
		return this._triggerUpdates(n, t), n;
	}
	_triggerUpdates(e, t) {
		let n = Object.keys(e), r = !t.length;
		t ||= [];
		for (let e = 0; e < n.length; e++) {
			let r = n[e], i = this._triggers.get(r);
			i && i.forEach((e) => {
				t.indexOf(e) == -1 && t.push(e);
			});
		}
		r && this._execNext(t);
	}
	_execNext(e) {
		for (; e.length;) {
			e.sort((e, t) => e.length < t.length ? 1 : -1);
			let t = e[e.length - 1];
			e.splice(e.length - 1), t.exec(e);
		}
	}
};
function a_(e, t, n) {
	let r = t.get(e);
	if (!r) return n;
	let i = Object.keys(r).map((e) => a_(e, t, n + 1));
	return Math.max(...i);
}
var o_ = class {
	constructor() {
		this._nextHandler = null, this._handlers = {}, this._tag = /* @__PURE__ */ new WeakMap(), this.exec = this.exec.bind(this);
	}
	on(e, t, n) {
		let r = this._handlers[e];
		r ? n && n.intercept ? r.unshift(t) : r.push(t) : r = this._handlers[e] = [t], n && n.tag && this._tag.set(t, n.tag);
	}
	intercept(e, t, n) {
		this.on(e, t, {
			...n,
			intercept: !0
		});
	}
	detach(e) {
		for (let t in this._handlers) {
			let n = this._handlers[t];
			for (let t = n.length - 1; t >= 0; t--) this._tag.get(n[t]) === e && n.splice(t, 1);
		}
	}
	async exec(e, t) {
		let n = this._handlers[e];
		if (n) for (let e = 0; e < n.length; e++) {
			let r = n[e](t);
			if (r === !1 || r && r.then && await r === !1) return;
		}
		return this._nextHandler && await this._nextHandler.exec(e, t), t;
	}
	setNext(e) {
		return this._nextHandler = e;
	}
}, s_ = 1024;
function c_(e) {
	return e < s_ ? `${e} B` : e < s_ ** 2 ? `${(e / s_).toFixed(1)} KB` : e < s_ ** 3 ? `${(e / s_ ** 2).toFixed(1)} MB` : `${(e / s_ ** 3).toFixed(1)} GB`;
}
function l_(e, t) {
	t ||= {
		key: "name",
		order: "asc"
	};
	let n = e.filter((e) => e.type === "folder"), r = e.filter((e) => e.type !== "folder"), i = n.sort(f_(t)), a = r.sort(f_(t));
	return [...i, ...a];
}
function u_(e, t) {
	return typeof e == "string" ? e.localeCompare(t, void 0, { numeric: !0 }) : typeof e == "object" ? e.getTime() - t.getTime() : (e ?? 0) - (t ?? 0);
}
function d_(e, t) {
	return typeof e == "string" ? -e.localeCompare(t, void 0, { numeric: !0 }) : typeof t == "object" ? t.getTime() - e.getTime() : (t ?? 0) - (e ?? 0);
}
function f_({ key: e, order: t }) {
	let n = t === "asc" ? u_ : d_;
	return (t, r) => n(t[e], r[e]);
}
function p_(e, t) {
	let n = e === "/" ? 1 : e.split("/").length;
	return n >= t.length ? null : t[n].id;
}
function m_(e) {
	return e.length > 1 ? e[e.length - 2].id : null;
}
var h_ = class extends wg {
	constructor(e) {
		super([{
			id: "/",
			name: "My files",
			open: !0,
			$level: 1,
			parent: 0,
			ext: "",
			type: "folder"
		}]), this.parse(e, "/");
	}
	parse(e, t, n) {
		!e || !e.length || (e.forEach((e) => this.parseId(e, n ? t : void 0)), super.parse(e, t));
	}
	parseId(e, t) {
		if (e.parent === 0) return;
		let n = e.id, r = n.lastIndexOf("/");
		if (e.parent = t ?? (r === 0 ? "/" : n.slice(0, r)), e.name = n.slice(r + 1), e.type = e.type || "file", e.type !== "folder") {
			let t = e.name.lastIndexOf("."), n = t === -1 ? "" : e.name.slice(t + 1);
			e.ext = n === "new" ? "" : n?.toLocaleLowerCase();
		}
	}
	getParents(e) {
		let t = [], n = this.byId(e);
		if (!n) return t;
		for (; n.id !== 0;) t.push(n), n = this.byId(n.parent);
		return t.reverse();
	}
	findFiles(e, t = "/") {
		let n = [], r = e.toLocaleLowerCase();
		return this.eachChild((e) => {
			e.name.toLowerCase().indexOf(r) !== -1 && n.push(e);
		}, t), n;
	}
	add(e, t) {
		let n = this.byId(e.parent || "/"), r = e.data ? [...e.data] : null;
		e.data = null, super.add(e, t ?? n.data ? n.data.length : 0), r && r.forEach((e) => this.add(e));
	}
	renameFiles(e, t, n) {
		let r = this.byId(e), i = this.normalizeFile(r, t), a = [];
		return i.data?.forEach((e) => a.push(this.renameFiles(e.id, i.id, n))), a.length && (i.data = a), n[e] = i.id, i;
	}
	copyFiles(e, t, n) {
		let r = {};
		return e.forEach((e) => {
			let i = this.renameFiles(e, t, r);
			this.add(i), n && this.remove(e), r[e] = i.id;
		}), r;
	}
	moveFiles(e, t) {
		if (this.byId(e[0]).parent !== t) return this.copyFiles(e, t, !0);
	}
	serialize(e = "/") {
		let t = [], n = this.byId(e);
		return n ? (n.data?.forEach((e) => {
			let { id: n, date: r, type: i, size: a, lazy: o } = e, s = {
				id: n,
				date: r,
				type: i ?? "file"
			};
			o && (s.lazy = o), a && (s.size = a), t.push(s);
			let c = this.serialize(n);
			c.length && t.push(...c);
		}), t) : null;
	}
	normalizeFile(e, t) {
		let n = e.name, r = n.lastIndexOf("."), i = r === -1 ? "" : n.slice(r + 1), a = i ? `.${i}` : "", o = r === -1 ? n : n.slice(0, r), s = t + (t === "/" ? "" : "/") + o;
		for (; this.byId(s + a);) {
			let e = ".new";
			s += e, o += e;
		}
		return {
			...e,
			id: s + a,
			name: o + a,
			parent: t,
			ext: i.toLocaleLowerCase()
		};
	}
}, g_ = class extends n_ {
	in;
	_router;
	constructor(e) {
		super({
			writable: e,
			async: !1
		});
		let t = [];
		for (let e = 0; e < 2; e++) t.push({
			in: ["data", `panels.${e}.path`],
			out: [`panels.${e}._crumbs`],
			exec: (t) => {
				let { data: n, panels: r } = this.getState(), i = [];
				i[e] = { _crumbs: n.getParents(r[e].path) }, this.setState({ panels: i }, t);
			}
		}), t.push({
			in: [
				"data",
				`panels.${e}.path`,
				`panels.${e}._sorts`,
				"search"
			],
			out: [`panels.${e}._files`],
			exec: (t) => {
				let { data: n, panels: r, search: i } = this.getState(), a;
				a = i ? n.findFiles(i, r[e].path) : n.byId(r[e].path)?.data || [];
				let { path: o, _sorts: s } = r[e];
				a = l_(a, s[o]);
				let c = [];
				c[e] = { _files: a }, this.setState({ panels: c }, t);
			}
		}), t.push({
			in: [
				"data",
				`panels.${e}.selected`,
				`panels.${e}._sorts`
			],
			out: [`panels.${e}._selected`],
			exec: (t) => {
				let { data: n, panels: r } = this.getState(), i = [];
				r[e].selected.forEach((e) => {
					let t = n.byId(e);
					t && i.push(t);
				});
				let { path: a, _sorts: o } = r[e], s = l_(i, o[a]), c = [];
				c[e] = { _selected: s }, this.setState({ panels: c }, t);
			}
		});
		this._router = new i_(super.setState.bind(this), t, { data: (e) => new h_(e) });
		let n = this.in = new o_();
		n.on("select-file", ({ id: e, toggle: t, range: n, panel: r, type: i }) => {
			let { panels: a, activePanel: o } = this.getState();
			typeof r > "u" && (r = o), e || (t = n = !1);
			let s = [...a[r].selected];
			if (t) {
				let t = s.indexOf(e);
				t === -1 ? s.push(e) : s.splice(t, 1);
			} else if (n && a[r]._lastSelected) {
				let t = a[r]._files, n = t.findIndex((e) => e.id == a[r]._lastSelected), i = t.findIndex((t) => t.id == e);
				i < n && ([n, i] = [i, n]);
				let o = t.slice(n, i + 1).map((e) => e.id);
				s = [.../* @__PURE__ */ new Set([...s, ...o])];
			} else s = e ? [e] : [];
			let c = [];
			c[r] = {
				selected: s,
				_lastSelected: e,
				_selectNavigation: i === "navigation"
			}, this.setState({ panels: c });
		}), n.on("set-path", ({ id: e, panel: t, selected: r }) => {
			let { data: i, activePanel: a } = this.getState(), o = i.byId(e);
			if (o) {
				let i = [];
				typeof t > "u" && (t = a), i[t] = { path: e }, this.setState({ panels: i }), n.exec("select-file", { panel: t }), r && r.forEach((e) => n.exec("select-file", {
					id: e,
					panel: t,
					toggle: !0
				})), o.lazy && n.exec("request-data", { id: e });
			}
		}), n.on("provide-data", ({ id: e, data: t }) => {
			let { mode: n, data: r } = this.getState(), i = r.byId(e);
			i && (i.lazy || (i.data = []), i.lazy = !1, r.parse(t, e, n === "search"), this.setState({ data: r }));
		}), n.on("open-tree-folder", ({ id: e, mode: t }) => {
			let { data: n } = this.getState();
			n.update(e, { open: t }), this.setState({ data: n });
		}), n.on("show-preview", ({ mode: e }) => {
			this.setState({ preview: e });
		}), n.on("rename-file", (e) => {
			let { id: t, name: n } = e, { data: r, panels: i } = this.getState(), a = r.byId(t);
			if (a.name !== n) {
				a.name = n;
				let o = r.normalizeFile(a, a.parent);
				e.newId = o.id, o.data = null, r.add(o);
				let s = { [t]: o.id };
				a.data?.forEach((e) => s = {
					...r.moveFiles([e.id], o.id),
					...s
				});
				let c = i.map((e) => ({
					selected: e.selected,
					_crumbs: e._crumbs,
					_lastSelected: e._lastSelected,
					_sorts: e._sorts
				}));
				r.remove(t), this._updatePanels(c, s), this.setState({
					data: r,
					panels: c
				});
			}
		}), n.on("create-file", (e) => {
			let { file: t, parent: r } = e, { data: i } = this.getState(), a = i.normalizeFile(t, r);
			a.type = t.type || "file", e.newId = a.id, i.add(a), this.setState({ data: i }), n.exec("select-file", { id: a.id });
		}), n.on("delete-files", ({ ids: e }) => {
			let { data: t, panels: n } = this.getState(), r = n.map((e) => ({
				selected: e.selected,
				_crumbs: e._crumbs,
				_lastSelected: e._lastSelected,
				_sorts: e._sorts
			}));
			e.forEach((e) => t.remove(e)), this._updatePanels(r, {}), this.setState({
				data: t,
				panels: r
			});
		}), n.on("copy-files", (e) => {
			let { ids: t, target: r } = e;
			if (this._isPlacedIntoSelf(t, r)) {
				console.error("You cannot copy a folder into itself"), e.skipProvider = !0;
				return;
			}
			let { data: i, panels: a, activePanel: o } = this.getState(), s = i.copyFiles(t, r);
			e.newIds = t.map((e) => s[e]), this.setState({ data: i }), a[o].path == r && (n.exec("select-file", {}), t.forEach((e) => {
				n.exec("select-file", {
					id: s[e],
					toggle: !0
				});
			}));
		}), n.on("move-files", (e) => {
			let { ids: t, target: r } = e;
			if (this._isPlacedIntoSelf(t, r)) {
				console.error("You cannot move a folder into itself"), e.skipProvider = !0;
				return;
			}
			let { data: i, panels: a, activePanel: o } = this.getState(), s = i.moveFiles(t, r);
			if (s) {
				e.newIds = t.map((e) => s[e]);
				let c = a.map((e) => ({
					selected: e.selected,
					_crumbs: e._crumbs,
					_lastSelected: e._lastSelected,
					_sorts: e._sorts
				}));
				this._updatePanels(c, s, !0), this.setState({
					data: i,
					panels: c
				}), a[o].path == r && (n.exec("select-file", {}), t.forEach((e) => {
					n.exec("select-file", {
						id: s[e],
						toggle: !0
					});
				}));
			}
		});
		let r = null;
		n.on("filter-files", ({ text: e }) => {
			if (!e) {
				r && this.setState({ ...r });
				return;
			}
			n.exec("select-file", {});
			let { panels: t, mode: i } = this.getState();
			r ||= {
				panels: t,
				mode: i,
				search: ""
			}, this.setState({
				mode: "search",
				search: e
			});
		}), n.on("set-mode", ({ mode: e }) => {
			let { activePanel: t } = this.getState(), n = [];
			n[t] = { _selectNavigation: !1 };
			let i = {
				mode: e,
				search: "",
				panels: n
			};
			r = null, this.setState(i);
		}), n.on("set-active-panel", ({ panel: e }) => {
			this.setState({ activePanel: e });
		}), n.on("sort-files", ({ key: e, order: t, panel: n, path: r }) => {
			let { activePanel: i, panels: a } = this.getState();
			n ??= i, r ??= a[n].path;
			let o = [];
			o[n] = { _sorts: {
				...a[n]._sorts,
				[r]: {
					key: e,
					order: t
				}
			} }, this.setState({ panels: o });
		}), this.initOnce();
	}
	initOnce() {
		let e = [];
		for (let t = 0; t < 2; t++) e[t] = r_({
			_crumbs: [],
			_files: [],
			_selected: [],
			_sorts: {},
			path: "/",
			selected: [],
			...e[t]
		});
		let t = {
			panels: r_(e),
			data: [],
			search: ""
		};
		this._router.init(t);
	}
	init(e) {
		let t = { ...e };
		this._router.init(t);
	}
	setState(e, t) {
		return this._router.setState(e, t);
	}
	getFile(e) {
		let { data: t } = this.getState();
		return t.byId(e) || null;
	}
	serialize(e) {
		let { data: t } = this.getState();
		return t.serialize(e);
	}
	_updatePanels(e, t, n) {
		let { data: r } = this.getState();
		e.forEach((e) => {
			let i = [];
			e.selected.forEach((e) => {
				r.byId(e) ? i.push(e) : !n && t[e] && i.push(t[e]);
			}), e.selected = i, r.byId(e._lastSelected) || (e._lastSelected = n ? null : t[e._lastSelected] || null);
			let a = {};
			Object.keys(e._sorts).forEach((i) => {
				r.byId(i) ? a[i] = e._sorts[i] : t[i] && !n && (a[t[i]] = e._sorts[i]);
			}), e._sorts = a;
			let o = e._crumbs[e._crumbs.length - 1];
			o?.id !== "/" && (t[o.id] ? e.path = t[o.id] : r.byId(o.id) || (e.path = "/"));
		});
	}
	_isPlacedIntoSelf(e, t) {
		return e.some((e) => e === t || this.getState().data.getParents(t).some((t) => t.id === e));
	}
};
function __(e) {
	switch (e) {
		case "body": return [{
			icon: "wxi-content-paste",
			text: "Paste",
			hotkey: "Ctrl+V",
			id: "paste"
		}];
		case "add": return [
			{
				icon: "mdi mdi-folder-plus-outline",
				text: "Add new file",
				id: "add-file"
			},
			{
				icon: "mdi mdi-file-plus-outline",
				text: "Add new folder",
				id: "add-folder"
			},
			{
				icon: "mdi mdi-file-upload-outline",
				text: "Upload file",
				id: "upload",
				comp: "upload"
			}
		];
		case "multiselect": return [
			{
				icon: "wxi-content-copy",
				text: "Copy",
				hotkey: "Ctrl+C",
				id: "copy"
			},
			{
				icon: "wxi-content-cut",
				text: "Cut",
				hotkey: "Ctrl+X",
				id: "move"
			},
			{ comp: "separator" },
			{
				icon: "wxi-close",
				text: "Delete",
				hotkey: "Delete",
				id: "delete"
			}
		];
		default: return [
			e === "folder" ? null : {
				icon: "wxi-download",
				text: "Download",
				hotkey: "Ctrl+D",
				id: "download"
			},
			{
				icon: "wxi-content-copy",
				text: "Copy",
				hotkey: "Ctrl+C",
				id: "copy"
			},
			{
				icon: "wxi-content-cut",
				text: "Cut",
				hotkey: "Ctrl+X",
				id: "move"
			},
			{
				icon: "wxi-content-paste",
				text: "Paste",
				hotkey: "Ctrl+V",
				id: "paste"
			},
			{ comp: "separator" },
			{
				icon: "wxi-edit",
				text: "Rename",
				hotkey: "Ctrl+R",
				id: "rename"
			},
			{
				icon: "wxi-close",
				text: "Delete",
				hotkey: "Delete",
				id: "delete"
			}
		].filter((e) => e !== null);
	}
}
function v_(e, t = "data-id") {
	let n = e;
	for (!n.tagName && e.target && (n = e.target); n;) {
		if (n.getAttribute && n.getAttribute(t)) return n;
		n = n.parentNode;
	}
	return null;
}
function y_(e, t = "data-id") {
	let n = v_(e, t);
	return n ? n.getAttribute(t) : null;
}
(/* @__PURE__ */ new Date()).valueOf();
function b_(e, t) {
	let { api: n } = t;
	function r(e) {
		let r = e.code.replace("Key", "").toLowerCase();
		(function(e, r) {
			let i = t.getPanel(), a = i.selected, o = r.ctrlKey || r.metaKey, s = r.shiftKey, c, l = a?.[0] ? n.getFile(a[0]) : null;
			c = a?.length ? a.length > 1 ? t.menuOptions("multiselect") : t.menuOptions(l.type, l) : t.menuOptions("body");
			let u = `${o ? "ctrl+" : ""}${s ? "shift+" : ""}${e}`, d = c ? c.find((e) => e.hotkey?.toLowerCase() === u) : !1, f = t.performAction;
			if (d) switch (u) {
				case "ctrl+c":
					f("copy");
					break;
				case "ctrl+x":
					f("move");
					break;
				case "ctrl+v":
					f("paste", l);
					break;
				case "delete":
					f("delete");
					break;
				case "ctrl+r":
					r.preventDefault(), f("rename", l);
					break;
				case "ctrl+d":
					r.preventDefault(), f("download", l);
					break;
				default: d.handler?.({ context: l });
			}
			switch (e) {
				case "enter": {
					if (o || s) break;
					let { _crumbs: e, _selectNavigation: t } = i;
					if (t) {
						let t = m_(e);
						if (t) {
							let r = p_(t, e);
							n.exec("set-path", {
								id: t,
								selected: [r]
							});
						}
					} else if (a.length === 1) {
						let e = n.getFile(a[0]);
						e && n.exec(e.type === "folder" ? "set-path" : "open-file", { id: e.id });
					}
					break;
				}
				case "arrowup":
				case "arrowleft": {
					let { _files: e, _selected: t, path: r, _selectNavigation: a } = i, c;
					if (t.length) {
						let i = t.at(0).id, a = e.findIndex((e) => e.id === i);
						if (a !== -1) {
							let t = a - 1;
							e[t] ? c = e[t].id : r !== "/" && !(o || s) && n.exec("select-file", { type: "navigation" });
						}
					} else {
						if (a) break;
						if (r !== "/") {
							n.exec("select-file", { type: "navigation" });
							break;
						}
						c = e.at(0)?.id;
					}
					c && n.exec("select-file", {
						id: c,
						toggle: o,
						range: s
					});
					break;
				}
				case "arrowdown":
				case "arrowright": {
					let { _files: e, _selected: t, path: r, _selectNavigation: a } = i, c;
					if (t.length) {
						let n = t.at(-1).id, r = e.findIndex((e) => e.id === n);
						if (r !== -1) {
							let t = r + 1;
							e[t] && (c = e[t].id);
						}
					} else {
						if (r !== "/" && !a) {
							n.exec("select-file", { type: "navigation" });
							break;
						}
						c = e.at(0)?.id;
					}
					c && n.exec("select-file", {
						id: c,
						toggle: o,
						range: s
					});
				}
			}
		})(r, e), r == "tab" && setTimeout(() => {
			let e = document.activeElement;
			e.className.indexOf("table") != -1 && n.exec("set-active-panel", { panel: +y_(e, "data-panel") });
		});
	}
	return e.addEventListener("keydown", r), { destroy: () => {
		e.removeEventListener("keydown", r);
	} };
}
// node_modules/@svar-ui/svelte-filemanager/src/components/Cards/Item.svelte
var x_ = /* @__PURE__ */ r("<div class=\"wx-back-item svelte-1wo30xi\"><div><i class=\"wxi-arrow-left svelte-1wo30xi\"></i> <span class=\"svelte-1wo30xi\"> </span></div></div>"), S_ = /* @__PURE__ */ r("<div class=\"wx-preview wx-file-preview svelte-1wo30xi\"><img class=\"wx-card-preview svelte-1wo30xi\"/></div>"), C_ = /* @__PURE__ */ r("<div class=\"wx-preview wx-file-icon svelte-1wo30xi\"><img class=\"wx-card-preview svelte-1wo30xi\" alt=\"\"/></div>"), w_ = /* @__PURE__ */ r("<div class=\"wx-preview svelte-1wo30xi\"><i></i></div>"), T_ = /* @__PURE__ */ r("<div class=\"wx-info svelte-1wo30xi\"><div class=\"wx-folder-name svelte-1wo30xi\"><span class=\"wx-type svelte-1wo30xi\"> </span> <span class=\"wx-name svelte-1wo30xi\"><span class=\"svelte-1wo30xi\"> </span><span class=\"svelte-1wo30xi\"> </span></span></div> <div class=\"wx-more svelte-1wo30xi\"><i class=\"wxi-dots-v svelte-1wo30xi\"></i></div></div>"), E_ = /* @__PURE__ */ r("<div class=\"wx-info svelte-1wo30xi\"><div class=\"wx-file-name svelte-1wo30xi\"><span class=\"wx-name svelte-1wo30xi\"><span class=\"svelte-1wo30xi\"> </span><span class=\"svelte-1wo30xi\"> </span></span></div> <div class=\"wx-more svelte-1wo30xi\"><i class=\"wxi-dots-v svelte-1wo30xi\"></i></div></div>"), e1 = /* @__PURE__ */ r("<div><!> <!></div>");
function t1(e, t) {
	j(t, !0);
	let [n, r] = id(), i = A("filemanager-store"), a = A("wx-i18n").getGroup("filemanager"), o = A("filemanager-store").templates, { panels: s, activePanel: c, mode: l } = i.getReactiveState(), u = /* @__PURE__ */ N(() => Q(s, "$panels", n)[Q(c, "$activePanel", n)].selected), d = /* @__PURE__ */ N(() => o.preview(t.item, 214, 163)), f = /* @__PURE__ */ N(() => o.icon(t.item, "big")), p = /* @__PURE__ */ N(() => {
		var e = t.item.name, n = e.lastIndexOf("."), r = n > 0 && n < e.length - 1 ? Math.min(10, e.length - n) : Math.min(5, e.length);
		return [e.slice(0, -r), e.slice(-r)];
	}), m = /* @__PURE__ */ N(() => v(W(p), 2)), h = /* @__PURE__ */ N(() => W(m)[0]), g = /* @__PURE__ */ N(() => W(m)[1]);
	var _ = K(), y = R(_), b = (e) => {
		var r = K(), i = R(r), o = (e) => {
			var n = x_(), r = L(n);
			let i;
			var o = z(B(L(r), 2), !0);
			k(r), k(n), V((e, n) => {
				i = X(r, 1, "wx-back svelte-1wo30xi", null, i, { "wx-selected": t.item.navigation }), Z(r, "data-id", e), J(o, n);
			}, [() => md("/wx-filemanager-parent-link"), () => a("Back to parent folder")]), q(e, n);
		};
		Y(i, (e) => {
			Q(l, "$mode", n) !== "search" && e(o);
		}), q(e, r);
	}, x = (e) => {
		var n = e1();
		let r;
		var i = L(n), o = (e) => {
			var t = S_(), n = z(t);
			V((e) => {
				Z(n, "alt", e), Z(n, "src", W(d));
			}, [() => a("A miniature file preview")]), q(e, t);
		}, s = (e) => {
			var t = C_(), n = z(t);
			V(() => Z(n, "src", W(f))), q(e, t);
		}, c = (e) => {
			var n = w_(), r = z(n);
			V(() => X(r, 1, `wxi-${t.item.type ?? ""}`, "svelte-1wo30xi")), q(e, n);
		};
		Y(i, (e) => {
			W(d) ? e(o) : W(f) ? e(s, 1) : e(c, -1);
		});
		var l = B(i, 2), p = (e) => {
			var n = T_(), r = L(n), i = L(r), o = z(i, !0), s = B(i, 2), c = L(s), l = z(c, !0), u = z(B(c), !0);
			k(s), k(r);
			var d = B(r, 2);
			k(n), V((e, t) => {
				J(o, e), J(l, W(h)), J(u, W(g)), Z(d, "data-action-id", t);
			}, [() => a("Folder"), () => md(t.item.id)]), q(e, n);
		}, m = (e) => {
			var n = E_(), r = L(n), i = L(r), a = L(i), o = z(a, !0), s = z(B(a), !0);
			k(i), k(r);
			var c = B(r, 2);
			k(n), V((e) => {
				J(o, W(h)), J(s, W(g)), Z(c, "data-action-id", e);
			}, [() => md(t.item.id)]), q(e, n);
		};
		Y(l, (e) => {
			t.item.type === "folder" ? e(p) : e(m, -1);
		}), k(n), V((e, t) => {
			r = X(n, 1, "wx-item svelte-1wo30xi", null, r, { "wx-selected": e }), Z(n, "data-id", t);
		}, [() => W(u)?.length && W(u).indexOf(t.item.id) >= 0, () => md(t.item.id)]), q(e, n);
	};
	Y(y, (e) => {
		t.item.id === "/wx-filemanager-parent-link" ? e(b) : e(x, -1);
	}), q(e, _), M(), r();
}
// node_modules/@svar-ui/svelte-filemanager/src/components/Cards/Panel.svelte
var n1 = /* @__PURE__ */ r("<div class=\"wx-not-found svelte-1lpj0x3\"><div class=\"wx-not-found-text svelte-1lpj0x3\"> </div></div>"), r1 = /* @__PURE__ */ r("<div tabindex=\"0\"></div>");
function i1(e, t) {
	j(t, !0);
	let n = () => Q(l, "$panels", a), r = () => Q(u, "$activePanel", a), i = () => Q(d, "$mode", a), [a, o] = id(), s = A("filemanager-store"), c = A("wx-i18n").getGroup("filemanager"), { panels: l, activePanel: u, mode: d } = s.getReactiveState(), f = /* @__PURE__ */ N(() => n()[r()]._files), p = /* @__PURE__ */ N(() => n()[r()].selected), m = /* @__PURE__ */ N(() => n()[r()].path), h = /* @__PURE__ */ N(() => n()[r()]._crumbs), g = /* @__PURE__ */ N(() => n()[r()]._selectNavigation);
	function _(e, t) {
		let n = t && (t.ctrlKey || t.metaKey), i = t && t.shiftKey;
		if (e === "/wx-filemanager-parent-link") {
			if (W(p).length && (n || i)) return;
			s.exec("select-file", { type: "navigation" });
			return;
		}
		let a = e === "body" && t ? null : e, o = t.target.className.indexOf("wx-more") !== -1 || t.target.className.indexOf("wxi-dots-v") !== -1;
		s.exec("select-file", {
			id: a,
			toggle: n && !o,
			range: i && !o,
			panel: r()
		});
	}
	function v(e) {
		if (e === "/wx-filemanager-parent-link") return W(h).length > 1 && s.exec("set-path", {
			id: W(h)[W(h).length - 2].id,
			panel: r(),
			selected: [W(h)[W(h).length - 1].id]
		}), void 0;
		i() === "search" && s.exec("filter-files", { text: "" });
		let t = W(f).find((t) => t.id === e);
		t && (t.type == "folder" ? s.exec("set-path", {
			id: t.id,
			panel: r()
		}) : s.exec("open-file", { id: t.id }));
	}
	function y(e, t) {
		(!W(p)?.length || !W(p).filter((t) => t?.id === e).length > 0) && _(e, t);
	}
	let b = /* @__PURE__ */ N(() => W(m) === "/" ? W(f) : [{
		id: "/wx-filemanager-parent-link",
		name: c("Back to parent folder"),
		navigation: W(g)
	}, ...W(f)]);
	var x = K(), S = R(x), C = (e) => {
		var t = n1(), n = z(L(t), !0);
		k(t), V((e) => J(n, e), [() => c("Looks like nothing is here")]), q(e, t);
	}, w = (e) => {
		var t = r1();
		let n;
		vl(t, 21, () => W(b), dl, (e, t) => {
			t1(e, { get item() {
				return W(t);
			} });
		}), k(t), su(t, (e, t) => vd?.(e, t), () => ({
			click: _,
			dblclick: v,
			context: y
		})), V((e) => {
			n = X(t, 1, "wx-cards svelte-1lpj0x3", null, n, { "wx-has-back-link": W(m) !== "/" && i() !== "search" }), Z(t, "data-id", e);
		}, [() => md("body")]), q(e, t);
	};
	Y(S, (e) => {
		i() == "search" && !W(b).length ? e(C) : e(w, -1);
	}), q(e, x), M(), o();
}
// node_modules/@svar-ui/svelte-filemanager/src/components/ui/Icon.svelte
var a1 = /* @__PURE__ */ r("<i data-menu-ignore=\"true\"></i>");
function o1(e, t) {
	j(t, !0);
	let n = $(t, "name", 3, ""), r = $(t, "spin", 3, !1);
	var i = a1();
	V(() => X(i, 1, `wx-icon wxi-${n() ?? ""} 
	${r() ? "wx-spin" : ""} 
	${t.onclick ? "wx-clickable" : ""}`, "svelte-2tyjm7")), G("click", i, () => {
		t.onclick && t.onclick();
	}), q(e, i), M();
}
n(["click"]);
// node_modules/@svar-ui/svelte-filemanager/src/components/SearchView.svelte
var s1 = /* @__PURE__ */ r("<!> ", 1), c1 = /* @__PURE__ */ r("<div class=\"wx-search svelte-1rb78bw\"><div class=\"wx-toolbar svelte-1rb78bw\"><div class=\"wx-back-icon svelte-1rb78bw\"><!></div> <div class=\"wx-text svelte-1rb78bw\"> <!></div></div> <!></div>");
function l1(e, t) {
	j(t, !0);
	let [n, r] = id(), i = A("wx-i18n").getGroup("filemanager"), a = A("filemanager-store"), { panels: o, activePanel: s } = a.getReactiveState(), c = /* @__PURE__ */ N(() => Q(o, "$panels", n)[Q(s, "$activePanel", n)]._crumbs);
	var l = c1(), u = L(l), d = L(u);
	o1(L(d), {
		name: "angle-left",
		onclick: function() {
			a.exec("filter-files", { text: "" });
		}
	}), k(d);
	var f = B(d, 2), p = L(f);
	vl(B(p), 17, () => W(c), dl, (e, t, n) => {
		var r = s1(), a = R(r), o = (e) => {
			q(e, xc("/"));
		};
		Y(a, (e) => {
			n && e(o);
		});
		var s = B(a);
		V((e) => J(s, ` ${e ?? ""}`), [() => W(t).id == "/" ? i(W(t).name) : W(t).name]), q(e, r);
	}), k(f), k(u), i1(B(u, 2), {}), k(l), V((e) => J(p, `${e ?? ""} `), [() => i("Search results in")]), q(e, l), M(), r();
}
// node_modules/@svar-ui/svelte-filemanager/src/components/Info.svelte
var u1 = /* @__PURE__ */ r("<div class=\"wx-img-wrapper svelte-3v0h3x\"><img class=\"svelte-3v0h3x\"/></div>"), d1 = /* @__PURE__ */ r("<div class=\"wx-icon-wrapper svelte-3v0h3x\"><img/></div>"), f1 = /* @__PURE__ */ r("<i></i>"), p1 = /* @__PURE__ */ r("<div class=\"wx-icon-wrapper svelte-3v0h3x\"><!></div>"), m1 = /* @__PURE__ */ r("<span class=\"wx-name svelte-3v0h3x\"> </span> <span class=\"wx-value svelte-3v0h3x\"> </span>", 1), h1 = /* @__PURE__ */ r("<span class=\"wx-name svelte-3v0h3x\"> </span> <span class=\"wx-value svelte-3v0h3x\"> </span> <!> <span class=\"wx-name svelte-3v0h3x\"> </span> <span class=\"wx-value svelte-3v0h3x\"> </span>", 1), g1 = /* @__PURE__ */ r("<span class=\"wx-name svelte-3v0h3x\"> </span> <span class=\"wx-value svelte-3v0h3x\"> </span> <span class=\"wx-name svelte-3v0h3x\"> </span> <span class=\"wx-value svelte-3v0h3x\"> </span> <!>", 1), _1 = /* @__PURE__ */ r("<div class=\"wx-preview svelte-3v0h3x\"><div class=\"wx-toolbar svelte-3v0h3x\"><div class=\"wx-name svelte-3v0h3x\"> </div> <div class=\"wx-icons svelte-3v0h3x\"><!> <!></div></div> <!></div> <div class=\"wx-info-panel svelte-3v0h3x\"><div class=\"wx-title svelte-3v0h3x\"> </div> <div class=\"wx-list svelte-3v0h3x\"><!> <!></div></div>", 1), v1 = /* @__PURE__ */ r("<div class=\"wx-icon-wrapper svelte-3v0h3x\"><i></i></div>"), y1 = /* @__PURE__ */ r("<div class=\"wx-no-info-panel svelte-3v0h3x\"><div class=\"wx-toolbar svelte-3v0h3x\"><div class=\"wx-name svelte-3v0h3x\"> </div> <div class=\"wx-icons svelte-3v0h3x\"><!></div></div> <div class=\"wx-no-info-wrapper svelte-3v0h3x\"><div class=\"wx-no-info svelte-3v0h3x\"><!> <span class=\"wx-text svelte-3v0h3x\"> </span></div></div></div>"), b1 = /* @__PURE__ */ r("<div class=\"wx-wrapper svelte-3v0h3x\"><!></div>");
function x1(e, t) {
	j(t, !0);
	let n = () => Q(l, "$panels", i), r = () => Q(u, "$activePanel", i), [i, a] = id(), { preview: o, icon: s } = A("filemanager-store").templates, c = A("filemanager-store"), { panels: l, activePanel: u, preview: d, search: f } = c.getReactiveState(), p = A("wx-i18n"), h = p.getGroup("filemanager"), g = Cf("%D, %d %F %Y, %H:%i", p.getRaw().calendar), _ = /* @__PURE__ */ N(() => Q(f, "$search", i) && !n()[r()]._selected.length), y = /* @__PURE__ */ N(() => W(_) ? n()[r()]._files : n()[r()]._selected);
	function b() {
		c.exec("download-file", { id: W(y)[0].id });
	}
	function x() {
		c.exec("show-preview", { mode: !Q(d, "$rPreview", i) });
	}
	function S(e) {
		return e.type === "folder" ? h("Folder") : e.ext || h("Unknown file");
	}
	let C = /* @__PURE__ */ N(() => {
		let e, t, n, r, i, a, c, l;
		if (W(y).length === 1 && !W(_)) {
			t = W(y)[0], e = t.name;
			let a = o(t, 400, 500);
			a ? (n = a, r = "") : (r = s(t, "big"), n = ""), i = t.type !== "folder";
		} else {
			if (t = i = null, e = "", W(y).length) {
				let t = 0, n = 0, r = 0, i = [], o;
				W(y).forEach((e) => {
					e.size === void 0 && (o = !0, t = void 0), o || (t += e.size), i.push(S(e)), e.type === "folder" ? n++ : r++;
				});
				let s = new Set(i);
				a = s.size > 1 ? h("multiple") : [...s][0], c = function(e, t) {
					return (e ? `${e} ${h(e > 1 ? "folders" : "folder")} ` : "") + (t ? `${t} ${h(t > 1 ? "files" : "file")}` : "");
				}(n, r), l = t, W(_) || (e = h("Multiple files"));
			}
			r = s({ type: W(_) ? "search" : W(y).length ? "multiple" : "none" }, "big"), n = "";
		}
		return {
			name: e,
			item: t,
			previewSrc: n,
			iconSrc: r,
			showDownloadIcon: i,
			type: a,
			totalCount: c,
			totalSize: l
		};
	});
	async function w(e) {
		if (!t.extraInfo || !e) return null;
		try {
			return await t.extraInfo(e);
		} catch (e) {
			return console.log(e), null;
		}
	}
	let ee = /* @__PURE__ */ N(() => w(W(C).item));
	var T = b1(), ne = L(T), re = (e) => {
		var n = _1(), r = R(n), i = L(r), a = L(i), o = z(a, !0), s = B(a, 2), c = L(s), l = (e) => {
			o1(e, {
				name: "download",
				onclick: b
			});
		};
		Y(c, (e) => {
			W(C).showDownloadIcon && e(l);
		});
		var u = B(c, 2), d = (e) => {
			o1(e, {
				name: "close",
				onclick: x
			});
		};
		Y(u, (e) => {
			t.narrowMode && e(d);
		}), k(s), k(i);
		var f = B(i, 2), p = (e) => {
			var t = u1(), n = z(t);
			V((e) => {
				Z(n, "src", W(C).previewSrc), Z(n, "alt", e);
			}, [() => h("A miniature file preview")]), q(e, t);
		}, y = (e) => {
			var t = d1(), n = z(t);
			V((e) => {
				Z(n, "src", W(C).iconSrc), Z(n, "alt", e);
			}, [() => h("A miniature file preview")]), q(e, t);
		}, w = (e) => {
			var t = p1(), n = L(t), r = (e) => {
				var t = f1();
				V(() => X(t, 1, `wx-icon wxi-${W(C).item.type ?? ""}`, "svelte-3v0h3x")), q(e, t);
			}, i = (e) => {
				var t = f1();
				V(() => X(t, 1, `wx-icon wxi-${W(_) ? "search" : "file-multiple-outline"}`, "svelte-3v0h3x")), q(e, t);
			};
			Y(n, (e) => {
				W(C).item ? e(r) : e(i, -1);
			}), k(t), q(e, t);
		};
		Y(f, (e) => {
			W(C).previewSrc ? e(p) : W(C).iconSrc ? e(y, 1) : e(w, -1);
		}), k(r);
		var T = B(r, 2), ne = L(T), re = z(ne, !0), ae = B(ne, 2), E = L(ae), oe = (e) => {
			var t = h1(), n = R(t), r = z(n, !0), i = B(n, 2), a = z(i, !0), o = B(i, 2), s = (e) => {
				var t = m1(), n = R(t), r = z(n, !0), i = z(B(n, 2), !0);
				V((e, t) => {
					J(r, e), J(i, t);
				}, [() => h("Size"), () => c_(W(C).item.size)]), q(e, t);
			};
			Y(o, (e) => {
				W(C).item.size !== void 0 && e(s);
			});
			var c = B(o, 2), l = z(c, !0), u = z(B(c, 2), !0);
			V((e, t, n, i) => {
				J(r, e), J(a, t), J(l, n), J(u, i);
			}, [
				() => h("Type"),
				() => S(W(C).item),
				() => h("Date"),
				() => g(W(C).item.date)
			]), q(e, t);
		}, se = (e) => {
			var t = g1(), n = R(t), r = z(n, !0), i = B(n, 2), a = z(i, !0), o = B(i, 2), s = z(o, !0), c = B(o, 2), l = z(c, !0), u = B(c, 2), d = (e) => {
				var t = m1(), n = R(t), r = z(n, !0), i = z(B(n, 2), !0);
				V((e, t) => {
					J(r, e), J(i, t);
				}, [() => h("Size"), () => c_(W(C).totalSize)]), q(e, t);
			};
			Y(u, (e) => {
				W(C).totalSize !== void 0 && e(d);
			}), V((e, t) => {
				J(r, e), J(a, W(C).totalCount), J(s, t), J(l, W(C).type);
			}, [() => h("Count"), () => h("Type")]), q(e, t);
		};
		Y(E, (e) => {
			W(C).item ? e(oe) : e(se, -1);
		}), function(e, t, n, r, i) {
			D && we();
			var a = bt(), o = ge, s = a ? _r(o) : /* @__PURE__ */ vr(o, !1, !1), c = a ? _r(o) : /* @__PURE__ */ vr(o, !1, !1);
			s.f |= ie, c.f |= ie;
			var l = new el(e), u = {}, d = (e) => null;
			ua(() => {
				var a = U, o = cn, f = t(), p = {};
				u = p;
				let h = D && m(f) === (vi(e) === "[!");
				if (h && (Ce(Ee()), be(!1)), m(f)) {
					var g = St(), _ = !1, v = !0;
					let e = (t) => {
						if (!(a.f & 16384 || !((e, t) => e === u)(p, o))) {
							if (v && D) queueMicrotask(() => e(t));
							else {
								_ = !0;
								var n = d(o);
								if (v) try {
									t(n === null ? xr : (e, t) => n.capture(e, t, e.equals(t)));
								} catch (e) {
									ta(e, a);
								}
								else if (n !== null) {
									var r = cn;
									g(n);
									try {
										t((e, t) => n.capture(e, t, e.equals(t)));
									} catch (e) {
										ta(e, a);
									} finally {
										Ct(!1), n.flush(), r?.linked && r.activate();
									}
								} else {
									g(null), cn === o && o.deactivate(), rr.ensure();
									try {
										t(xr);
									} catch (e) {
										ta(e, a);
									} finally {
										Ct(!1), yn || ir();
									}
								}
							}
						}
					};
					f.then((t) => {
						e((e) => {
							e(s, t), l.ensure(nl, r && ((e) => r(e, s)));
						});
					}, (t) => {
						e((e) => {
							throw e(c, t), l.ensure(rl, i), t;
						});
					}), v = !1, D ? l.ensure(tl, n) : ut(() => {
						_ || e(() => {
							l.ensure(tl, n);
						});
					});
				} else d(o) === o ? o.capture(s, f, s.equals(f)) : xr(s, f), l.ensure(nl, r && ((e) => r(e, s)));
				h && be(!0);
			}, te);
		}(B(E, 2), () => W(ee), null, (e, t) => {
			var n = K(), r = R(n), i = (e) => {
				var n = K();
				vl(R(n), 17, () => Object.entries(W(t)), dl, (e, t) => {
					let n = /* @__PURE__ */ Et(() => v(W(t), 2));
					var r = m1(), i = R(r), a = z(i, !0), o = z(B(i, 2), !0);
					V(() => {
						J(a, W(n)[0]), J(o, W(n)[1]);
					}), q(e, r);
				}), q(e, n);
			};
			Y(r, (e) => {
				W(t) && e(i);
			}), q(e, n);
		}), k(ae), k(T), V((e) => {
			J(o, W(C).name), J(re, e);
		}, [() => W(_) ? h("Found") : h("Information")]), q(e, n);
	}, ae = (e) => {
		var n = y1(), r = L(n), i = L(r), a = z(i, !0), o = B(i, 2), s = L(o), c = (e) => {
			o1(e, {
				name: "close",
				onclick: x
			});
		};
		Y(s, (e) => {
			t.narrowMode && e(c);
		}), k(o), k(r);
		var l = B(r, 2), u = L(l), d = L(u), f = (e) => {
			var t = u1(), n = z(t);
			V((e) => {
				Z(n, "src", W(C).previewSrc), Z(n, "alt", e);
			}, [() => h("A miniature file preview")]), q(e, t);
		}, p = (e) => {
			var t = d1(), n = z(t);
			V((e) => {
				Z(n, "src", W(C).iconSrc), Z(n, "alt", e);
			}, [() => h("A miniature file preview")]), q(e, t);
		}, m = (e) => {
			var t = v1(), n = z(t);
			V(() => X(n, 1, `wx-icon wxi-${W(_) ? "search" : "message-question-outline"}`, "svelte-3v0h3x")), q(e, t);
		};
		Y(d, (e) => {
			W(C).previewSrc ? e(f) : W(C).iconSrc ? e(p, 1) : e(m, -1);
		});
		var g = z(B(d, 2), !0);
		k(u), k(l), k(n), V((e) => {
			J(a, W(C).name), J(g, e);
		}, [() => W(_) ? "" : h("Select file or folder to view details")]), q(e, n);
	};
	Y(ne, (e) => {
		W(y).length ? e(re) : e(ae, -1);
	}), k(T), q(e, T), M(), a();
}
// node_modules/@svar-ui/grid-locales/locales/en.js
var S1 = { grid: {
	"Add before": "Add before",
	"Add after": "Add after",
	Copy: "Copy",
	Cut: "Cut",
	Paste: "Paste",
	Delete: "Delete",
	"New row": "New row",
	"Move up": "Move up",
	"Move down": "Move down",
	Undo: "Undo",
	Redo: "Redo",
	selected: "selected"
} };
(/* @__PURE__ */ new Date()).valueOf();
var C1 = class {
	constructor(e) {
		this._nextHandler = null, this._dispatch = e, this.exec = this.exec.bind(this);
	}
	async exec(e, t) {
		return this._dispatch(e, t), this._nextHandler && await this._nextHandler.exec(e, t), t;
	}
	setNext(e) {
		return this._nextHandler = e;
	}
};
(/* @__PURE__ */ new Date()).valueOf();
function w1(e, t) {
	if (typeof e == "number" || typeof e == "string" || typeof e == "boolean" || e === null) return e === t;
	if (typeof e != typeof t || (e === null || t === null) && e !== t || e instanceof Date && t instanceof Date && e.getTime() !== t.getTime()) return !1;
	if (typeof e == "object") {
		if (Array.isArray(e) && Array.isArray(t)) {
			if (e.length !== t.length) return !1;
			for (let n = e.length - 1; n >= 0; n--) if (!w1(e[n], t[n])) return !1;
			return !0;
		}
		return function(e, t) {
			if (Object.keys(e).length !== Object.keys(t).length) return !1;
			for (let n in t) if (!w1(e[n], t[n])) return !1;
			return !0;
		}(e, t);
	}
	return e === t;
}
function T1(e) {
	if (typeof e != "object" || !e) return e;
	if (e instanceof Date) return new Date(e);
	if (e instanceof Array) return e.map(T1);
	let t = {};
	for (let n in e) t[n] = T1(e[n]);
	return t;
}
var E1 = 2, e0 = class {
	constructor(e) {
		e && (this._writable = e.writable, this._async = e.async), this._values = {}, this._state = {};
	}
	setState(e, t = 0) {
		let n = {};
		return this._wrapProperties(e, this._state, this._values, "", n, t), n;
	}
	getState() {
		return this._values;
	}
	getReactive() {
		return this._state;
	}
	_wrapProperties(e, t, n, r, i, a) {
		for (let o in e) {
			let s = t[o], c = n[o], l = e[o];
			if (s && (c === l && typeof l != "object" || l instanceof Date && c instanceof Date && c.getTime() === l.getTime())) continue;
			let u = r + (r ? "." : "") + o;
			s ? (s.__parse(l, u, i, a) && (n[o] = l), a & E1 ? i[u] = s.__trigger : s.__trigger()) : (t[o] = l && l.__reactive ? this._wrapNested(l, l, u, i) : this._wrapWritable(l), n[o] = l), i[u] = i[u] || null;
		}
	}
	_wrapNested(e, t, n, r) {
		let i = this._wrapWritable(e);
		return this._wrapProperties(e, i, t, n, r, 0), i.__parse = (e, n, r, a) => (this._wrapProperties(e, i, t, n, r, a), !1), i;
	}
	_wrapWritable(e) {
		let t = [], n = function() {
			for (let n = 0; n < t.length; n++) t[n](e);
		};
		return {
			subscribe: (n) => (t.push(n), this._async ? setTimeout(n, 1, e) : n(e), () => {
				let e = t.indexOf(n);
				e >= 0 && t.splice(e, 1);
			}),
			__trigger: () => {
				t.length && (this._async ? setTimeout(n, 1) : n());
			},
			__parse: function(t) {
				return e = t, !0;
			}
		};
	}
}, t0 = class {
	constructor(e, t, n, r) {
		this._setter = typeof e == "function" ? e : e.setState.bind(e), this._routes = t, this._parsers = n, this._prev = {}, this._triggers = /* @__PURE__ */ new Map(), this._sources = /* @__PURE__ */ new Map(), this._routes.forEach((e) => {
			e.in.forEach((t) => {
				let n = this._triggers.get(t) || [];
				n.push(e), this._triggers.set(t, n);
			}), e.out.forEach((t) => {
				let n = this._sources.get(t) || {};
				e.in.forEach((e) => n[e] = !0), this._sources.set(t, n);
			});
		}), this._routes.forEach((e) => {
			e.length = Math.max(...e.in.map((e) => n0(e, this._sources, 1)));
		}), this._bus = r;
	}
	init(e) {
		let t = {};
		for (let n in e) if (this._prev[n] !== e[n]) {
			let r = this._parsers[n];
			t[n] = r ? r(e[n]) : e[n];
		}
		this._prev = this._prev ? {
			...this._prev,
			...e
		} : { ...e }, this.setState(t), this._bus && this._bus.exec("init-state", t);
	}
	setStateAsync(e) {
		let t = this._setter(e, E1);
		return this._async ? Object.assign(this._async.signals, t) : this._async = {
			signals: t,
			timer: setTimeout(this._applyState.bind(this), 1)
		}, t;
	}
	_applyState() {
		let e = this._async;
		if (e) {
			this._async = null, this._triggerUpdates(e.signals, []);
			for (let t in e.signals) {
				let n = e.signals[t];
				n && n();
			}
		}
	}
	setState(e, t = []) {
		let n = this._setter(e);
		return this._triggerUpdates(n, t), n;
	}
	_triggerUpdates(e, t) {
		let n = Object.keys(e), r = !t.length;
		t ||= [];
		for (let e = 0; e < n.length; e++) {
			let r = n[e], i = this._triggers.get(r);
			i && i.forEach((e) => {
				t.indexOf(e) == -1 && t.push(e);
			});
		}
		r && this._execNext(t);
	}
	_execNext(e) {
		for (; e.length;) {
			e.sort((e, t) => e.length < t.length ? 1 : -1);
			let t = e[e.length - 1];
			e.splice(e.length - 1), t.exec(e);
		}
	}
};
function n0(e, t, n) {
	let r = t.get(e);
	if (!r) return n;
	let i = Object.keys(r).map((e) => n0(e, t, n + 1));
	return Math.max(...i);
}
var r0 = class {
	constructor() {
		this._nextHandler = null, this._handlers = {}, this._tag = /* @__PURE__ */ new WeakMap(), this.exec = this.exec.bind(this);
	}
	on(e, t, n) {
		let r = this._handlers[e];
		r ? n && n.intercept ? r.unshift(t) : r.push(t) : r = this._handlers[e] = [t], n && n.tag && this._tag.set(t, n.tag);
	}
	intercept(e, t, n) {
		this.on(e, t, {
			...n,
			intercept: !0
		});
	}
	detach(e) {
		for (let t in this._handlers) {
			let n = this._handlers[t];
			for (let t = n.length - 1; t >= 0; t--) this._tag.get(n[t]) === e && n.splice(t, 1);
		}
	}
	async exec(e, t) {
		let n = this._handlers[e];
		if (n) for (let e = 0; e < n.length; e++) {
			let r = n[e](t);
			if (r === !1 || r && r.then && await r === !1) return;
		}
		return this._nextHandler && await this._nextHandler.exec(e, t), t;
	}
	setNext(e) {
		return this._nextHandler = e;
	}
};
function i0(e, t) {
	return (t.getter || function(e) {
		return (t) => t[e];
	}(t.id))(e);
}
function a0(e, t, n) {
	return (t.setter || function(e) {
		return (t, n) => t[e] = n;
	}(t.id))(e, n);
}
function o0(e, t) {
	let n = i0(e, t) ?? "";
	return t.template ? n = t.template(n, e, t) : t.optionsMap && (n = Array.isArray(n) ? n.map((e) => t.optionsMap.get(e)).join(", ") : t.optionsMap.get(n)), typeof n > "u" ? "" : n + "";
}
function s0(e, t, n, r, i) {
	let a = /\n|"|;|,/;
	for (let o = 0; o < t[0][e].length; o++) {
		let s = [];
		for (let n = 0; n < t.length; n++) {
			let r = (t[n][e][o].text || "") + "";
			a.test(r) && (r = "\"" + r.replace(/"/g, "\"\"") + "\""), s.push(r);
		}
		n += (n ? i : "") + s.join(r);
	}
	return n;
}
var c0 = "portrait", l0 = 100, u0 = "a4", d0 = {
	a3: {
		width: 11.7,
		height: 16.5
	},
	a4: {
		width: 8.27,
		height: 11.7
	},
	letter: {
		width: 8.5,
		height: 11
	}
};
function f0(e, t, n) {
	let r = [];
	return e.forEach((i, a) => {
		let o = i[t];
		for (let i = 0; i < n.length; i++) {
			r[i] || (r[i] = []);
			let s = { ...o[i] };
			if (r[i][a] !== null) {
				if (!a && !s.rowspan && !s.colspan) {
					let r = 1, o = e[a + r][t][i], c = s.width;
					for (; !o.rowspan && !o.colspan;) r++, o = e[a + r][t][i], c += o.width;
					s.colspan = r, s.width = c, s.height = n[i];
				}
				if (r[i].push(s), !s.collapsed && s.colspan > 1) {
					let t = s.colspan - 1;
					if (s.colspan + a > e.length) {
						let n = s.colspan - (s.colspan + a - e.length);
						s.colspan = n, s.width = e.slice(a, a + t + 1).reduce((e, t) => e + t.width, 0), n > 1 && (t = n - 1);
					}
					for (let e = 0; e < t; e++) r[i].push(null);
				}
				if (s.rowspan > 1) {
					let e = s.rowspan;
					for (let t = 1; t < e; t++) r[i + t] || (r[i + t] = []), r[i + t].push(null);
				}
			}
		}
		if (i.collapsed) for (let e = 0; e < r.length; e++) {
			let t = r[e], n = t[a];
			if (n && n.collapsed) {
				if (t[a] = null, !e) break;
			} else {
				let e = n || t.findLast((e) => e?.colspan >= 1);
				e && (--e.colspan, e.width -= i.width);
			}
		}
	}), r.map((e) => e.filter((e) => e && e.colspan !== 0));
}
function p0(e = {}) {
	let { mode: t, ppi: n, paper: r } = e;
	return {
		mode: t || c0,
		ppi: n || l0,
		paper: r || u0
	};
}
function m0(e, t) {
	return e.flexgrow ? `min-width:${t}px;width:auto` : `width:${e.width}px; max-width:${e.width}px; height:${e.height}px`;
}
function h0(e, t, n) {
	let r = e[n.id];
	if (n.filter.type === "richselect" && r) {
		let e = n.filter.config?.options || t.find(({ id: e }) => e == n.id).options;
		e && (r = e.find(({ id: e }) => e == r).label);
	}
	return r ?? "";
}
var g0 = [
	"resize-column",
	"hide-column",
	"update-cell"
], _0 = [
	"delete-row",
	"update-row",
	"update-cell"
], v0 = ["move-item"], y0 = ["resize-column", "move-item"], b0 = class {
	undo = [];
	redo = [];
	progress = {};
	in;
	getState;
	setState;
	_previousValues = {};
	constructor(e, t, n) {
		this.in = e, this.getState = t, this.setState = n, this.setHandlers(), this.resetStateHistory();
	}
	getHandlers() {
		return {
			"add-row": { handler: (e) => ({
				action: "delete-row",
				data: { id: e.id },
				source: {
					action: "add-row",
					data: e
				}
			}) },
			"delete-row": { handler: (e) => {
				let { id: t } = e, { data: n } = this.getPrev(), r = n.findIndex((e) => e.id === t);
				return {
					action: "add-row",
					data: {
						id: t,
						row: n[r],
						before: r < n.length - 1 ? n[r + 1].id : void 0
					},
					source: {
						action: "delete-row",
						data: e
					}
				};
			} },
			"update-cell": { handler: (e) => {
				let { id: t, column: n } = e, r = i0(this.getRow(t), this.getColumn(n));
				return w1(r, e.value) ? null : {
					action: "update-cell",
					data: {
						id: t,
						column: n,
						value: r
					},
					source: {
						action: "update-cell",
						data: e
					}
				};
			} },
			"update-row": { handler: (e) => {
				let { id: t, row: n } = e, r = this.getRow(t);
				for (let e in n) Object.keys(r).includes(e) || (r[e] = void 0);
				return {
					action: "update-row",
					data: {
						id: t,
						row: r
					},
					source: {
						action: "update-row",
						data: e
					}
				};
			} },
			"copy-row": { handler: (e) => {
				let { id: t } = e, { data: n } = this.getState(), r = n.findIndex((e) => e.id === t), i = n[r];
				return {
					action: "delete-row",
					data: { id: t },
					source: {
						action: "add-row",
						data: {
							id: t,
							row: i,
							before: r < n.length - 1 ? n[r + 1].id : void 0
						}
					}
				};
			} },
			"resize-column": { handler: (e) => {
				let { id: t, width: n } = e, r = this.getColumn(t), { _sizes: i } = this.getState();
				return {
					action: "resize-column",
					data: {
						id: t,
						width: r.width ?? i.columnWidth
					},
					source: {
						action: "resize-column",
						data: {
							id: t,
							width: n
						}
					}
				};
			} },
			"hide-column": { handler: (e) => {
				let { id: t } = e;
				return {
					action: "hide-column",
					data: {
						id: t,
						mode: this.getColumn(t).hidden
					},
					source: {
						action: "hide-column",
						data: e
					}
				};
			} },
			"collapse-column": { handler: (e) => {
				let { id: t, row: n, mode: r } = e;
				return {
					action: "collapse-column",
					data: {
						id: t,
						row: n,
						mode: typeof r == "boolean" ? !r : r
					},
					source: {
						action: "collapse-column",
						data: e
					}
				};
			} },
			"move-item": { handler: (e) => {
				let { id: t, target: n, mode: r } = e, { flatData: i } = this.getPrev(), a = i.findIndex((e) => e.id === t);
				return {
					action: "move-item",
					data: {
						id: t,
						target: i[a + (a ? -1 : 1)].id,
						mode: a ? "after" : "before"
					},
					source: {
						action: "move-item",
						data: {
							id: t,
							target: n,
							mode: r
						}
					}
				};
			} },
			"open-row": { handler: (e) => {
				let { id: t, nested: n } = e;
				return {
					action: "close-row",
					data: {
						id: t,
						nested: n
					},
					source: {
						action: "open-row",
						data: e
					}
				};
			} },
			"close-row": { handler: (e) => {
				let { id: t, nested: n } = e;
				return {
					action: "open-row",
					data: {
						id: t,
						nested: n
					},
					source: {
						action: "close-row",
						data: e
					}
				};
			} }
		};
	}
	resetHistory() {
		this.undo = [], this.redo = [], this.progress = {}, this.resetStateHistory();
	}
	getPrev() {
		return this._previousValues;
	}
	setHandlers() {
		let e = this.getHandlers();
		for (let t in e) this.in.intercept(t, (e) => {
			if (!(e.eventSource === "undo" || e.eventSource === "redo" || e.skipUndo)) {
				if (y0.includes(t)) {
					(e.inProgress && !this.progress[t] || typeof e.inProgress != "boolean") && (v0.includes(t) && this.setPrev("flatData"), g0.includes(t) && this.setPrev("columns")), this.progress[t] = e.inProgress;
					return;
				}
				_0.includes(t) && this.setPrev("data"), g0.includes(t) && this.setPrev("columns");
			}
		}), this.in.on(t, (n) => {
			if (n.eventSource === "undo" || n.eventSource === "redo" || n.skipUndo || n.inProgress) return;
			let r = e[t].handler(n);
			r && this.addToHistory(r);
		});
	}
	setPrev(e) {
		this._previousValues[e] = T1(this.getState()[e]);
	}
	addToHistory(e) {
		this.undo.push(e), this.redo = [], this.setStateHistory();
	}
	handleUndo() {
		if (!this.undo.length) return;
		let e = this.undo.pop();
		this.redo.push({
			...e.source,
			source: e
		}), this.in.exec(e.action, {
			...e.data,
			eventSource: "undo"
		}), this.setStateHistory();
	}
	handleRedo() {
		if (!this.redo.length) return;
		let e = this.redo.pop();
		this.undo.push({
			...e.source,
			source: e
		}), this.in.exec(e.action, {
			...e.data,
			eventSource: "redo"
		}), this.setStateHistory();
	}
	resetStateHistory() {
		this.setState({ history: {
			undo: 0,
			redo: 0
		} });
	}
	setStateHistory() {
		this.setState({ history: {
			undo: this.undo.length,
			redo: this.redo.length
		} });
	}
	getRow(e) {
		let { data: t } = this.getPrev();
		return this.getState().tree ? this.getTreeRow(t, e) : t.find((t) => t.id === e);
	}
	getTreeRow(e, t) {
		for (let n = 0; n < e.length; n++) {
			if (e[n].id === t) return e[n];
			if (e[n].data) {
				let r = this.getTreeRow(e[n].data, t);
				if (r) return r;
			}
		}
		return null;
	}
	getColumn(e) {
		let { columns: t } = this.getPrev();
		return t.find((t) => t.id === e);
	}
};
function x0() {
	return !0;
}
function S0(e, t) {
	return typeof e > "u" || e === null ? -1 : typeof t > "u" || t === null ? 1 : e === t ? 0 : e > t ? 1 : -1;
}
function C0(e, t) {
	return -S0(e, t);
}
var w0 = 28, T0 = 20;
function E0(e, t, n, r, i) {
	let a = document.createElement("div"), o = document.createElement("div"), s = document.body, c, l;
	i = i ? `${i}px` : "auto", o.className = t, a.classList.add(`wx-${n}-theme`), a.style.cssText = `height:auto;position:absolute;top:0px;left:100px;overflow:hidden;width=${i};white-space:nowrap;`, a.appendChild(o), s.appendChild(a), typeof e != "object" && (e = [e]);
	for (let t = 0; t < e.length; t++) {
		o.innerText = e[t] + "";
		let n = a.getBoundingClientRect(), i = Math.ceil(n.width) + (r && r.length ? r[t] : 0), s = Math.ceil(n.height);
		c = Math.max(c || 0, i), l = Math.max(l || 0, s);
	}
	return a.remove(), {
		width: c,
		height: l
	};
}
function ev(e, t, n, r, i) {
	let a = [];
	for (let o = 0; o < e.length; o++) {
		let s = e[o][t], c = s.length;
		for (let e = 0; e < c; e++) {
			let { text: o, vertical: c, collapsed: l, rowspan: u, css: d } = s[e];
			if (!o) {
				a[e] = Math.max(a[e] || 0, r);
				continue;
			}
			let f = 0;
			if (c && !l) {
				let c = `wx-measure-cell-${t}`;
				if (c += d ? ` ${d}` : "", f = E0(o, c, i).width, (u > 1 || !s[e + 1]) && n > e + 1) {
					let t = u || n - e, i = a.slice(e, e + t).reduce((e, t) => e + t, 0);
					if (i < f) {
						let n = Math.ceil((f - i) / t);
						for (let i = e; i < e + t; i++) a[i] = (a[i] || r) + n;
					}
					continue;
				}
			}
			a[e] = Math.max(a[e] || r, f);
		}
	}
	return a;
}
var tv = {
	text: (e, t) => e ? e.toString().toLowerCase().indexOf(t.toLowerCase()) !== -1 : !t,
	richselect: (e, t) => typeof t != "number" && !t || e == t,
	datepicker: (e, t) => !t || e && e.getFullYear() === t.getFullYear() && e.getMonth() === t.getMonth() && e.getDate() === t.getDate(),
	multiselect: (e, t) => !t || t?.length === 0 ? !0 : Array.isArray(e) ? e?.some((e) => t.includes(e)) : e && t.includes(e)
};
function nv(e) {
	return tv[e];
}
var rv = class extends e0 {
	in;
	_router;
	_branches;
	_xlsxWorker;
	_historyManager;
	constructor(e) {
		super({
			writable: e,
			async: !1
		});
		let t = {
			rowHeight: 37,
			columnWidth: 160,
			headerHeight: 36,
			footerHeight: 36
		};
		this._router = new t0(super.setState.bind(this), [{
			in: [
				"columns",
				"sizes",
				"_skin"
			],
			out: ["_columns", "_sizes"],
			exec: (e) => {
				let { columns: t, sizes: n, _skin: r } = this.getState(), i = this.copyColumns(t), a = i.reduce((e, t) => Math.max(t.header.length, e), 0), o = i.reduce((e, t) => Math.max(t.footer.length, e), 0);
				i.forEach(this.setCollapsibleColumns);
				let s = this.normalizeSizes(i, n, a, o, r);
				for (let e = 0; e < i.length; e++) this.normalizeColumns(i, e, "header", a, s), this.normalizeColumns(i, e, "footer", o, s);
				this.setState({
					_columns: i,
					_sizes: s
				}, e);
			}
		}, {
			in: [
				"data",
				"tree",
				"_filterIds"
			],
			out: ["flatData", "_rowHeightFromData"],
			exec: (e) => {
				let { data: t, tree: n, dynamic: r, _filterIds: i } = this.getState(), a = i && new Set(i), o = n ? this.flattenRows(t, [], i) : a ? t.filter((e) => a.has(e.id)) : t, s = !r && o.some((e) => e.rowHeight);
				this.setState({
					flatData: o,
					_rowHeightFromData: s
				}, e);
			}
		}], { sizes: (e) => ({
			...t,
			...e
		}) });
		let n = this.in = new r0();
		n.on("close-editor", ({ ignore: e }) => {
			let { editor: t } = this.getState();
			t && (e || n.exec("update-cell", t), this.setState({ editor: null }));
		}), n.on("open-editor", ({ id: e, column: t }) => {
			let r = this.getState().editor;
			r && n.exec("close-editor", {});
			let i = this.getRow(e), a = t ? this.getColumn(t) : this.getNextEditor(i);
			if (a?.editor) {
				let t = a.editor;
				if (typeof t == "function" && (t = t(i, a)), !t) return;
				r = {
					column: a.id,
					id: e,
					value: i0(i, a) ?? "",
					renderedValue: o0(i, a),
					type: t.type || t
				}, typeof t == "object" && t.config && (r.config = t.config, t.config.options && (r.options = t.config.options)), a.options && !r.options && (r.options = a.options), this.setState({ editor: r });
			}
		}), n.on("editor", ({ value: e }) => {
			let t = this.getState().editor;
			if (t) {
				t = { ...t }, t.value = e;
				let n = this.getColumn(t.column), r = { ...this.getRow(t.id) };
				a0(r, n, e), t.renderedValue = o0(r, n), this.setState({ editor: t });
			}
		}), n.on("add-row", (e) => {
			let t = this.getState(), { data: r } = t, { select: i, _filterIds: a } = t, { row: o, before: s, after: c, select: l } = e;
			if (e.id = o.id = e.id || o.id || av(), s || c) {
				let t = s || c, n = r.findIndex((e) => e.id === t);
				(r = [...r]).splice(n + +!!c, 0, e.row);
			} else r = [...r, e.row];
			let u = { data: r };
			a && (u._filterIds = [...a, e.id]), this.setState(u), (typeof l != "boolean" || l) && (l || i) && n.exec("select-row", {
				id: o.id,
				show: !0
			});
		}), n.on("delete-row", (e) => {
			let { data: t, selectedRows: n, focusCell: r, editor: i } = this.getState(), { id: a } = e, o = { data: t.filter((e) => e.id !== a) };
			this.isSelected(a) && (o.selectedRows = n.filter((e) => e !== a)), i?.id === a && (o.editor = null), this.setState(o), r?.row === a && this.in.exec("focus-cell", { eventSource: "delete-row" });
		}), n.on("update-cell", (e) => {
			let t = this.getState(), { data: n } = t;
			n = [...n];
			let { tree: r } = t, { id: i, column: a, value: o } = e, s = this.getColumn(a);
			if (r) {
				let e = { ...this._branches[i] };
				a0(e, s, o);
				let t = this.updateTreeRow(e);
				e.$parent === 0 && (n = t);
			} else {
				let e = n.findIndex((e) => e.id === i), t = { ...n[e] };
				a0(t, s, o), n[e] = t;
			}
			this.setState({ data: n });
		}), n.on("update-row", (e) => {
			let { data: t } = this.getState(), { id: n, row: r } = e, i = t.findIndex((e) => e.id === n);
			t = [...t], t[i] = {
				...t[i],
				...r
			}, this.setState({ data: t });
		}), n.on("select-row", ({ id: e, toggle: t, range: n, mode: r, show: i, column: a }) => {
			let o = this.getState(), { focusCell: s } = o, { selectedRows: c } = o;
			if (c.length || (n = t = !1), n) {
				let { data: t } = this.getState(), n = t.findIndex((e) => e.id === c[c.length - 1]), r = t.findIndex((t) => t.id === e);
				n > r && ([n, r] = [r, n]), t.slice(n, r + 1).forEach((e) => {
					this.isSelected(e.id) || c.push(e.id);
				});
			} else if (t && this.isSelected(e)) {
				if (r === !0) return;
				c = c.filter((t) => t !== e);
			} else if (t) {
				if (r === !1) return;
				c.push(e);
			} else c = [e];
			this.setState({ selectedRows: [...c] }), s?.row !== e && this.in.exec("focus-cell", { eventSource: "select-row" }), i && this.in.exec("scroll", {
				row: e,
				column: a
			});
		}), this.in.on("focus-cell", (e) => {
			let { row: t, column: n, eventSource: r } = e, { _columns: i, split: a } = this.getState();
			t && n ? (this.setState({ focusCell: {
				row: t,
				column: n
			} }), r !== "click" && ((!a.left || i.findIndex((t) => t.id === e.column) >= a.left) && (!a.right || i.findIndex((t) => t.id === e.column) < i.length - a.right) ? this.in.exec("scroll", {
				row: t,
				column: n
			}) : this.in.exec("scroll", { row: t }))) : this.setState({ focusCell: null });
		}), n.on("resize-column", (e) => {
			let { id: t, auto: n, maxRows: r, inProgress: i } = e;
			if (i === !1) return;
			let a = e.width || 0, o = [...this.getState().columns], s = this.getColumn(t);
			if (n) {
				if (n === "data" || n === !0) {
					let { flatData: e, _skin: t } = this.getState(), n = e.length;
					r && (n = Math.min(r, n)), a = function(e, t, n) {
						let r = [], i = [], a = "wx-measure-cell-body";
						a += e.css ? ` ${e.css}` : "";
						for (let n = 0; n < t.length; n++) {
							let a = o0(t[n], e);
							a && (r.push(a), e.treetoggle ? i.push(t[n].$level * w0 + (t[n].$count ? w0 : 0) + (e.draggable ? w0 : 0)) : e.draggable && i.push(w0));
						}
						return E0(r, a, n, i).width;
					}(s, e.slice(0, n), t);
				}
				if (n === "header" || n === !0) {
					let { _skin: e } = this.getState();
					a = Math.max(function(e, t) {
						let n = "wx-measure-cell-header", r = e.sort ? T0 : 0, i = e.header, a;
						if (typeof i == "string") return E0(i, n, t).width + r;
						Array.isArray(i) || (i = [i]);
						for (let e = 0; e < i.length; e++) {
							let o = i[e], s = E0(typeof o == "string" ? o : o.text, n + (typeof o == "string" ? "" : ` ${o.css}`), t).width;
							e === i.length - 1 && (s += r), a = Math.max(a || 0, s);
						}
						return a;
					}(s, e), a);
				}
			}
			s.width = Math.max(17, a), delete s.flexgrow, this.setState({ columns: o });
		}), n.on("hide-column", (e) => {
			let { id: t, mode: n } = e, r = [...this.getState().columns], i = this.getColumn(t), a = r.reduce((e, t) => e + +!t.hidden, 0);
			!n || a > 1 ? (i.hidden = !i.hidden, this.setState({ columns: r })) : e.skipUndo = !0;
		}), n.on("sort-rows", (e) => {
			let { key: t, add: n, sort: r } = e, i = this.getState(), { columns: a, data: o, tree: s } = i;
			if (r) {
				let e = [...o];
				e.sort(r), this.setState({ data: e });
				return;
			}
			let { order: c = "asc" } = e, l = i.sortMarks, u = Object.keys(l), d = u.length;
			!n || !d || d === 1 && l[t] ? l = { [t]: { order: c } } : (d === 1 && (l[u[0]] = {
				...l[u[0]],
				index: 0
			}), l = {
				...l,
				[t]: {
					order: c,
					index: typeof n == "number" ? n : l[t]?.index ?? d
				}
			});
			let f = Object.keys(l).sort((e, t) => l[e].index - l[t].index).map((e) => ({
				key: e,
				order: l[e].order
			}));
			this.setState({ sortMarks: l });
			let p = function(e, t) {
				if (!e || !e.length) return;
				let n = e.map((e) => {
					let n = t.find((t) => t.id == e.key);
					return function(e, t) {
						if (typeof t.sort == "function") return function(n, r) {
							let i = t.sort(n, r);
							return e === "asc" ? i : -i;
						};
						let n = e === "asc" ? S0 : C0;
						return function(e, r) {
							return n(i0(e, t), i0(r, t));
						};
					}(e.order, n);
				});
				return e.length === 1 ? n[0] : function(e, t) {
					for (let r = 0; r < n.length; r++) {
						let i = n[r](e, t);
						if (i !== 0) return i;
					}
					return 0;
				};
			}(f, a);
			if (p) {
				let e = [...o];
				s ? this.sortTree(e, p) : e.sort(p), this.setState({ data: e });
			}
		}), n.on("filter-rows", (e) => {
			let { value: t, key: n, filter: r } = e;
			if (!Object.keys(e).length) {
				this.setState({
					filterValues: {},
					_filterIds: null
				});
				return;
			}
			let i = this.getState(), { data: a, tree: o, _columns: s } = i, c = i.filterValues, l = {};
			n && (c = {
				...c,
				[n]: t
			}, l.filterValues = c);
			let u = r ?? function(e, t) {
				let n = [];
				for (let r in e) {
					let i = t.find((e) => e.id == r), { config: a, type: o } = i.header.find((e) => e.filter).filter, s = e[r];
					n.push((e) => {
						let t = i0(e, i);
						return a?.handler ? a.handler(t, s) : nv(o)(t, s);
					});
				}
				return (e) => {
					for (let t = 0; t < n.length; t++) if (!n[t](e)) return !1;
					return !0;
				};
			}(c, s), d = [];
			o ? d = this.filterTree(a, u, d) : a.forEach((e) => {
				u(e) && d.push(e.id);
			}), l._filterIds = d, this.setState(l);
		}), n.on("collapse-column", (e) => {
			let { id: t, row: n, mode: r } = e, i = [...this.getState().columns], a = this.getColumn(t).header, o = Array.isArray(a) ? a[n] : a;
			typeof o == "object" && (o.collapsed = r ?? !o.collapsed, this.setState({ columns: i }));
		}), n.on("move-item", (e) => {
			let { id: t, inProgress: n } = e, { target: r, mode: i = "after" } = e, { data: a, flatData: o, tree: s } = this.getState(), c = o.findIndex((e) => e.id === t), l, u;
			if (i === "up" || i === "down") {
				if (i === "up") {
					if (c === 0) return;
					l = c - 1, i = "before";
				} else if (i === "down") {
					if (c === o.length - 1) return;
					l = c + 1, i = "after";
				}
				r = o[l] && o[l].id;
			} else l = o.findIndex((e) => e.id === r);
			c !== -1 && l !== -1 && n !== !1 && (s || (u = this.moveItem(t, r, a, i)), this.setState({ data: s ? this.normalizeTreeRows(u) : u }));
		}), n.on("copy-row", (e) => {
			let { id: t, target: n, mode: r = "after" } = e, i = this.getState(), { flatData: a, _filterIds: o } = i, { data: s } = i, c = this.getRow(t);
			if (!c) return;
			let l = {
				...c,
				id: av()
			};
			e.id = l.id;
			let u = a.findIndex((e) => e.id === n);
			if (u === -1) return;
			s.splice(u + +(r === "after"), 0, l), s = [...s];
			let d = { data: s };
			o && (d._filterIds = [...o, l.id]), this.setState(d);
		}), n.on("open-row", (e) => {
			let { id: t, nested: n } = e;
			this.toggleBranch(t, !0, n);
		}), n.on("close-row", (e) => {
			let { id: t, nested: n } = e;
			this.toggleBranch(t, !1, n);
		}), n.on("export-data", (e) => new Promise((t, n) => {
			let r = e.format || "csv", i = `${e.fileName || "data"}.${r}`;
			if (r === "csv") {
				let n = function(e, t) {
					let n = /\n|"|;|,/, r = "", i = t.rows || "\n", a = t.cols || "	", o = e._columns, s = e.flatData;
					t.header !== !1 && o[0].header && (r = s0("header", o, r, a, i));
					for (let e = 0; e < s.length; e++) {
						let t = [];
						for (let r = 0; r < o.length; r++) {
							let i = o0(s[e], o[r]);
							n.test(i) && (i = "\"" + i.replace(/"/g, "\"\"") + "\""), t.push(i);
						}
						r += (r ? i : "") + t.join(a);
					}
					return t.footer !== !1 && o[0].footer && (r = s0("footer", o, r, a, i)), r;
				}(this.getState(), e.csv || {});
				e.download === !1 ? e.result = n : function(e, t) {
					let n = document.createElement("a");
					n.href = URL.createObjectURL(e), n.download = t, document.body.appendChild(n), n.click(), document.body.removeChild(n);
				}(new Blob(["﻿" + n], { type: "text/csv" }), i), t(!0);
			} else n();
		})), n.on("hotkey", ({ key: e, event: t, isInput: n }) => {
			switch (e) {
				case "arrowup": {
					let { flatData: e, focusCell: r, select: i } = this.getState();
					if (t.preventDefault(), n) return;
					let a = r ? r.column : this._getFirstVisibleColumn()?.id, o = r ? this.getPrevRow(r.row)?.id : e[e.length - 1]?.id;
					a && o && (this.in.exec("focus-cell", {
						row: o,
						column: a,
						eventSource: "key"
					}), i && this.in.exec("select-row", { id: o }));
					break;
				}
				case "arrowdown": {
					let { flatData: e, focusCell: r, select: i } = this.getState();
					if (t.preventDefault(), n) return;
					let a = r ? r.column : this._getFirstVisibleColumn()?.id, o = r ? this.getNextRow(r.row)?.id : e[0]?.id;
					a && o && (this.in.exec("focus-cell", {
						row: o,
						column: a,
						eventSource: "key"
					}), i && this.in.exec("select-row", { id: o }));
					break;
				}
				case "arrowright": {
					let { focusCell: e } = this.getState();
					if (n) return;
					if (t.preventDefault(), e) {
						let t = this.getNextColumn(e.column, !0)?.id;
						t && this.in.exec("focus-cell", {
							row: e.row,
							column: t,
							eventSource: "key"
						});
					}
					break;
				}
				case "arrowleft": {
					let { focusCell: e } = this.getState();
					if (n) return;
					if (t.preventDefault(), e) {
						let t = this.getPrevColumn(e.column, !0)?.id;
						t && this.in.exec("focus-cell", {
							row: e.row,
							column: t,
							eventSource: "key"
						});
					}
					break;
				}
				case "tab": {
					let { editor: e, focusCell: n, select: r } = this.getState();
					if (e) {
						t.preventDefault();
						let n = e.column, i = e.id, a = this.getNextEditor(this.getRow(i), this.getColumn(n));
						if (!a) {
							let e = this.getNextRow(i);
							e && (i = e.id, a = this.getNextEditor(e));
						}
						a && (this.in.exec("open-editor", {
							id: i,
							column: a.id
						}), this.in.exec("focus-cell", {
							row: i,
							column: a.id,
							eventSource: "key"
						}), r && !this.isSelected(i) && this.in.exec("select-row", { id: i }));
					} else n && this.in.exec("focus-cell", { eventSource: "key" });
					break;
				}
				case "shift+tab": {
					let { editor: e, focusCell: n, select: r } = this.getState();
					if (e) {
						t.preventDefault();
						let n = e.column, i = e.id, a = this.getPrevEditor(this.getRow(i), this.getColumn(n));
						if (!a) {
							let e = this.getPrevRow(i);
							e && (i = e.id, a = this.getPrevEditor(e));
						}
						a && (this.in.exec("open-editor", {
							id: i,
							column: a.id
						}), this.in.exec("focus-cell", {
							row: i,
							column: a.id,
							eventSource: "key"
						}), r && !this.isSelected(i) && this.in.exec("select-row", { id: i }));
					} else n && this.in.exec("focus-cell", { eventSource: "key" });
					break;
				}
				case "escape": {
					let { editor: e } = this.getState();
					e && (this.in.exec("close-editor", { ignore: e.type != "multiselect" }), this.in.exec("focus-cell", {
						row: e.id,
						column: e.column,
						eventSource: "key"
					}));
					break;
				}
				case "f2": {
					let { editor: e, focusCell: t } = this.getState();
					!e && t && this.in.exec("open-editor", {
						id: t.row,
						column: t.column
					});
					break;
				}
				case "enter": {
					let { focusCell: e, tree: t } = this.getState();
					if (!n && t && e && this.getColumn(e.column).treetoggle) {
						let t = this.getRow(e.row);
						if (!t.data) return;
						this.in.exec(t.open ? "close-row" : "open-row", {
							id: e.row,
							nested: !0
						});
					}
					break;
				}
				case "home": {
					let { editor: e, focusCell: n } = this.getState();
					if (!e && n) {
						t.preventDefault();
						let e = this._getFirstVisibleColumn()?.id;
						this.in.exec("focus-cell", {
							row: n.row,
							column: e,
							eventSource: "key"
						});
					}
					break;
				}
				case "ctrl+home": {
					let { editor: e, focusCell: n, flatData: r, select: i } = this.getState();
					if (!e && n) {
						t.preventDefault();
						let e = r[0]?.id, n = this._getFirstVisibleColumn()?.id;
						e && n && (this.in.exec("focus-cell", {
							row: e,
							column: n,
							eventSource: "key"
						}), i && !this.isSelected(e) && this.in.exec("select-row", { id: e }));
					}
					break;
				}
				case "end": {
					let { editor: e, focusCell: n } = this.getState();
					if (!e && n) {
						t.preventDefault();
						let e = this._getLastVisibleColumn()?.id, r = n.row;
						this.in.exec("focus-cell", {
							row: r,
							column: e,
							eventSource: "key"
						});
					}
					break;
				}
				case "ctrl+end": {
					let { editor: e, focusCell: n, flatData: r, select: i } = this.getState();
					if (!e && n) {
						t.preventDefault();
						let e = r.at(-1).id, n = this._getLastVisibleColumn()?.id;
						e && n && (this.in.exec("focus-cell", {
							row: e,
							column: n,
							eventSource: "key"
						}), i && !this.isSelected(e) && this.in.exec("select-row", { id: e }));
					}
					break;
				}
				case "ctrl+z":
					this.in.exec("undo", {});
					break;
				case "ctrl+y": this.in.exec("redo", {});
			}
		}), n.on("scroll", (e) => {
			let { _columns: t, split: n, _sizes: r, flatData: i, dynamic: a, _rowHeightFromData: o } = this.getState(), s = -1, c = -1, l = 0, u = 0;
			if (e.column) {
				s = 0;
				let r = t.findIndex((t) => t.id === e.column);
				l = t[r].width;
				for (let e = n.left ?? 0; e < r; e++) {
					let n = t[e];
					n.hidden || (s += n.width);
				}
			}
			if (e.row && !a) {
				let t = i.findIndex((t) => t.id === e.row);
				t >= 0 && (o ? (c = i.slice(0, t).reduce((e, t) => e + (t.rowHeight || r.rowHeight), 0), u = i[t].rowHeight) : c = r.rowHeight * t);
			}
			this.setState({ scroll: {
				top: c,
				left: s,
				width: l,
				height: u || r.rowHeight
			} });
		}), n.on("scroll-to", (e) => {
			let t = {};
			e.top !== void 0 && (t.scrollTop = e.top), e.left !== void 0 && (t.scrollLeft = e.left), Object.keys(t).length && this.setState(t);
		}), n.on("print", (e) => {
			let t = p0(e);
			this.setState({ _print: t }), this.setStateAsync({ _print: null });
		}), n.on("undo", () => {
			this._historyManager?.handleUndo();
		}), n.on("redo", () => {
			this._historyManager?.handleRedo();
		}), this.initOnce();
	}
	getXlsxWorker(e) {
		if (!this._xlsxWorker) {
			let t = window.URL.createObjectURL(new Blob([`importScripts('${e}');`], { type: "text/javascript" }));
			this._xlsxWorker = new Promise((e) => {
				let n = new Worker(t);
				n.addEventListener("message", (t) => {
					t.data.type === "init" && e(n);
				});
			});
		}
		return this._xlsxWorker;
	}
	initOnce() {
		this._router.init({
			sortMarks: {},
			_filterIds: null,
			data: [],
			filterValues: {},
			scroll: null,
			scrollLeft: 0,
			scrollTop: 0,
			editor: null,
			focusCell: null,
			_print: null,
			history: {
				undo: 0,
				redo: 0
			},
			search: null
		});
	}
	init(e) {
		e.hasOwnProperty("_skin") && !e._skin && (e._skin = function() {
			if (typeof document > "u") return "willow";
			let e = document.querySelector("[class^=\"wx\"][class$=\"theme\"]");
			return e ? e.className.substring(3, e.className.length - 6) : "willow";
		}()), e.columns && e.columns.forEach((e) => {
			e.options && (e.optionsMap = new Map(e.options.map((e) => [e.id, e.label])));
		}), w1(this.getState().data, e.data) || (e.data = e.tree ? this.normalizeTreeRows(e.data) : this.normalizeRows(e.data), this.setState({
			_filterIds: null,
			filterValues: {},
			sortMarks: {},
			search: null
		}), this._historyManager && this._historyManager.resetHistory()), e.tree && (e.undo = !1, e.reorder = !1), e.split?.right && (e.split.right = 0), e.undo && !this._historyManager && (this._historyManager = new b0(this.in, this.getState.bind(this), this.setState.bind(this))), this._router.init({ ...e });
	}
	setState(e, t) {
		return this._router.setState(e, t);
	}
	setStateAsync(e) {
		this._router.setStateAsync(e);
	}
	getRow(e) {
		let { tree: t } = this.getState();
		return t ? this._branches[e] : this.getState().data.find((t) => t.id === e);
	}
	getRowIndex(e, t) {
		return (t ||= this.getState().flatData).findIndex((t) => t.id === e);
	}
	getNextRow(e) {
		let t = this.getState().flatData;
		return t[this.getRowIndex(e, t) + 1];
	}
	getPrevRow(e) {
		let t = this.getState().flatData;
		return t[this.getRowIndex(e, t) - 1];
	}
	getColumn(e) {
		return this.getState().columns.find((t) => t.id === e);
	}
	getNextColumn(e, t) {
		let n = this.getState()._columns, r = n.findIndex((t) => t.id === e);
		return t ? this._getFirstVisibleColumn(r + 1) : n[r + 1];
	}
	getPrevColumn(e, t) {
		let n = this.getState()._columns, r = n.findIndex((t) => t.id === e);
		return t ? this._getLastVisibleColumn(r - 1) : n[r - 1];
	}
	_getFirstVisibleColumn(e) {
		let t = this.getState()._columns, n = e ?? 0;
		for (; n < t.length && (t[n]?.hidden || t[n]?.collapsed);) n++;
		return t[n];
	}
	_getLastVisibleColumn(e) {
		let t = this.getState()._columns, n = e ?? t.length - 1;
		for (; n < t.length && (t[n]?.hidden || t[n]?.collapsed);) n--;
		return t[n];
	}
	isCellEditable(e, t) {
		let { editor: n, hidden: r } = t;
		return !n || r ? !1 : typeof n != "function" || n(e, t);
	}
	getNextEditor(e, t) {
		let n = this.getState().columns;
		if (t) {
			let e = n.findIndex((e) => e.id === t.id);
			n = n.slice(e + 1);
		}
		return n.find((t) => this.isCellEditable(e, t));
	}
	getPrevEditor(e, t) {
		let n = this.getState().columns;
		if (t) {
			let e = n.findLastIndex((e) => e.id === t.id);
			n = n.slice(0, e);
		}
		return n.findLast((t) => this.isCellEditable(e, t));
	}
	toggleBranch(e, t, n) {
		let r = this._branches[e], { data: i } = this.getState();
		if (i = [...i], e !== 0) {
			r = {
				...r,
				open: t
			};
			let e = this.updateTreeRow(r);
			r.$parent === 0 && (i = e);
		}
		n && r.data?.length && r.data.forEach((r) => {
			let a = this.toggleKids(r, t, n);
			e === 0 && (i = a);
		}), this.setState({ data: i });
	}
	toggleKids(e, t, n) {
		e = {
			...e,
			open: t
		};
		let r = this.updateTreeRow(e);
		return n && e.data?.length && e.data.forEach((e) => {
			this.toggleKids(e, t, n);
		}), r;
	}
	updateTreeRow(e) {
		let t = e.id;
		this._branches[t] = e;
		let n = this._branches[e.$parent], r = n.data.findIndex((e) => e.id === t);
		return n.data = [...n.data], n.data[r] = e, n.data;
	}
	isSelected(e) {
		return this.getState().selectedRows.indexOf(e) !== -1;
	}
	findAndRemove(e, t) {
		for (let n = 0; n < e.length; n++) {
			if (e[n].id === t) return e.splice(n, 1)[0];
			if (e[n].data) {
				let r = [...e[n].data], i = this.findAndRemove(r, t);
				if (i) return e[n] = {
					...e[n],
					data: r
				}, i;
			}
		}
		return null;
	}
	insertItem(e, t, n, r) {
		for (let i = 0; i < e.length; i++) {
			if (e[i].id === t) {
				let t = e[i], a = r === "before" ? i : i + 1;
				if (t.data) {
					if (r === "before") {
						let t = i > 0 ? e[i - 1] : null;
						return t?.data && t.open ? e[i - 1] = {
							...t,
							data: [...t.data, n]
						} : e.splice(a, 0, n), !0;
					}
					if (t.open) return e[i] = {
						...t,
						data: [n, ...t.data]
					}, !0;
				}
				return e.splice(a, 0, n), !0;
			}
			if (e[i].data && (e[i] = {
				...e[i],
				data: [...e[i].data]
			}, this.insertItem(e[i].data, t, n, r))) return !0;
		}
		return !1;
	}
	moveItem(e, t, n, r) {
		let i = [...n], a = this.findAndRemove(i, e);
		return this.insertItem(i, t, a, r), i;
	}
	copyColumns(e) {
		let t = [];
		for (let n = 0; n < e.length; n++) {
			let r = { ...e[n] };
			this.copyHeaderFooter(r, "header"), this.copyHeaderFooter(r, "footer"), t[n] = r;
		}
		return t;
	}
	copyHeaderFooter(e, t) {
		let n = e[t];
		(n = Array.isArray(n) ? [...n] : [n]).forEach((e, t) => {
			n[t] = typeof e == "string" ? { text: e } : { ...e };
		}), e[t] = n;
	}
	setCollapsibleColumns(e, t, n) {
		let r = e.header;
		for (let i = 0; i < r.length; i++) {
			let a = r[i];
			if (a.collapsible && a.collapsed) {
				if (a.collapsible !== "first") {
					e.collapsed = !0, e.width = 36, a.vertical = !0;
					let t = r.length - i;
					r = r.slice(0, i + 1), r[i].rowspan = t;
				}
				let o = a.colspan;
				if (o) {
					let e = r[i + 1], a = 1;
					e && e.colspan && !e.collapsed && (a = e.colspan);
					for (let e = a; e < o; e++) {
						let r = n[t + e];
						r && (r.hidden = !0);
					}
				}
			}
		}
	}
	normalizeColumns(e, t, n, r, i) {
		let a = e[t];
		a.width ||= a.flexgrow ? 17 : i.columnWidth, a._colindex = t + 1;
		let o = a[n], s = i[`${n}RowHeights`];
		for (let c = 0; c < r; c++) {
			let l = o[c];
			l.id = a.id, c === o.length - 1 && (l.rowspan = l.rowspan ? Math.min(l.rowspan, r - c) : r - c);
			for (let r = 1; r < l.rowspan; r++) {
				o.splice(c + r, 0, { _hidden: !0 });
				for (let i = 1; i < l.colspan; i++) e[t + i][n].splice(c + r, 0, {});
			}
			if (l.rowspan && (l.height = (l.rowspan === r ? s : s.slice(c, l.rowspan + c)).reduce((e, t) => e + t, 0), c + l.rowspan != r && l.height--), l.colspan) {
				let n = a.width, r = a.flexgrow || 0, o = l.colspan;
				for (let a = 1; a < o; a++) {
					let o = e[t + a];
					o && (o.hidden ? --l.colspan : o.flexgrow ? r += o.flexgrow : n += o.width || i.columnWidth), r ? l.flexgrow = r : l.width = n;
				}
			} else l.width = a.width, l.flexgrow = a.flexgrow;
			n === "header" && l.filter && typeof l.filter == "string" && (l.filter = { type: l.filter });
		}
		o.length > r && (o.length = r), a[n] = o;
	}
	normalizeRows(e) {
		for (let t = 0; t < e.length; t++) e[t].id || (e[t].id = av());
		return e;
	}
	normalizeTreeRows(e, t, n) {
		return !t && !n && (this._branches = { 0: { data: e } }), e.forEach((e) => {
			e.id ||= av(), e.$level = t || 0, e.$parent = n || 0, this._branches[e.id] = e, e.data && (e.data.length ? (e.$count = e.data.length, this.normalizeTreeRows(e.data, e.$level + 1, e.id)) : (delete e.data, delete e.$count, delete e.open));
		}), e;
	}
	sortTree(e, t) {
		e.sort(t), e.forEach((e) => {
			e.data && this.sortTree(e.data, t);
		});
	}
	filterTree(e, t, n) {
		return e.forEach((e) => {
			t(e) && n.push(e.id), e.data && this.filterTree(e.data, t, n);
		}), n;
	}
	flattenRows(e, t, n) {
		let r = t;
		return e.forEach((e) => {
			(!n || n.includes(e.id)) && r.push(e), e.data?.length && e.open !== !1 && this.flattenRows(e.data, r, n);
		}), r;
	}
	createFilter(e) {
		let { _columns: t } = this.getState(), n = [];
		for (let r in e) {
			let i = t.find((e) => e.id == r), { config: a, type: o } = i.header.find((e) => e.filter).filter, s = e[r];
			n.push((e) => {
				let t = i0(e, i);
				return a?.handler ? a.handler(t, s) : nv(o)(t, s);
			});
		}
		return (e) => {
			for (let t = 0; t < n.length; t++) if (!n[t](e)) return !1;
			return !0;
		};
	}
	searchRows(e, t) {
		e = e.trim().toLowerCase();
		let n = {};
		if (!e) return n;
		let { flatData: r, columns: i } = this.getState(), a = t ? i.filter((e) => t[e.id]) : i;
		return r.forEach((t) => {
			let r = {};
			a.forEach((n) => {
				let i = o0(t, n);
				String(i).toLowerCase().includes(e) && (r[n.id] = !0);
			}), Object.keys(r).length && (n[t.id] = r);
		}), n;
	}
	normalizeSizes(e, t, n, r, i) {
		let a = ev(e, "header", n, t.headerHeight, i), o = ev(e, "footer", r, t.footerHeight, i), s = a.reduce((e, t) => e + t, 0), c = o.reduce((e, t) => e + t, 0);
		return {
			...t,
			headerRowHeights: a,
			footerRowHeights: o,
			headerHeight: s,
			footerHeight: c
		};
	}
}, iv = (/* @__PURE__ */ new Date()).valueOf();
function av() {
	return "temp://" + iv++;
}
function ov(e, t = "data-id") {
	let n = e;
	for (!n.tagName && e.target && (n = e.target); n;) {
		if (n.getAttribute && n.getAttribute(t)) return n;
		n = n.parentNode;
	}
	return null;
}
(/* @__PURE__ */ new Date()).valueOf();
var sv = class {
	constructor() {
		this.store = /* @__PURE__ */ new Map();
	}
	configure(e, t) {
		this.node = t;
		for (let t in e) if (e[t]) {
			let n = t.toLowerCase().replace(/[ ]/g, ""), r = e[t];
			this.store.set(n, r);
		}
	}
}, cv = [], lv = { subscribe: (e) => {
	uv || (uv = !0, document.addEventListener("keydown", (e) => {
		if (cv.length && (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.key.length > 1 || e.key === " ")) {
			let t = [];
			e.ctrlKey && t.push("ctrl"), e.altKey && t.push("alt"), e.metaKey && t.push("meta"), e.shiftKey && t.push("shift");
			let n = e.code.replace("Key", "").toLocaleLowerCase();
			e.key === " " && (n = "space"), t.push(n);
			let r = t.join("+");
			for (let t = cv.length - 1; t >= 0; t--) {
				let i = cv[t], a = i.store.get(r) || i.store.get(n);
				a && i.node.contains(e.target) && a(e, {
					key: r,
					evKey: n
				});
			}
		}
	}));
	let t = new sv();
	return cv.push(t), e(t), () => {
		let e = cv.findIndex((e) => e === t);
		e >= 0 && cv.splice(e, 1);
	};
} }, uv = !1, dv = {
	tab: !0,
	"shift+tab": !0,
	arrowup: !0,
	arrowdown: !0,
	arrowright: !0,
	arrowleft: !0,
	enter: !0,
	escape: !0,
	f2: !0,
	home: !0,
	end: !0,
	"ctrl+home": !0,
	"ctrl+end": !0,
	"ctrl+z": !0,
	"ctrl+y": !0
};
function fv(e, { keys: t, exec: n }) {
	if (!t) return;
	function r(e) {
		let t = e.target;
		return t.tagName === "INPUT" || t.tagName === "TEXTAREA" || ov(t, "data-header-id")?.classList.contains("wx-filter") || !!t.closest(".wx-cell.wx-editor");
	}
	let i = {};
	for (let e in t) {
		let a = t[e];
		typeof a < "u" && (typeof a == "function" ? i[e] = a : a && (i[e] = (t) => {
			let i = r(t);
			n({
				key: e,
				event: t,
				isInput: i
			});
		}));
	}
	let a = lv.subscribe((t) => {
		t.configure(i, e);
	});
	return { destroy: () => {
		a();
	} };
}
function pv(e, t) {
	let n = null;
	t.scroll.subscribe((r) => {
		if (!r || r === n) return;
		n = r;
		let { left: i, top: a, height: o, width: s } = r, c = t.getHeight(), l = t.getWidth(), u = t.getScrollMargin();
		if (a >= 0) {
			let t = e.scrollTop;
			a < t ? e.scrollTop = a : a + o > t + c && (e.scrollTop = a - c + o);
		}
		if (i >= 0) {
			let t = e.scrollLeft;
			i < t ? e.scrollLeft = i : i + s > t + l - u && (e.scrollLeft = i - l + s + u);
		}
	}), t.scrollLeft?.subscribe?.((t) => {
		requestAnimationFrame(() => {
			Math.abs(e.scrollLeft - t) > 1 && (e.scrollLeft = t);
		});
	}), t.scrollTop?.subscribe?.((t) => {
		requestAnimationFrame(() => {
			Math.abs(e.scrollTop - t) > 1 && (e.scrollTop = t);
		});
	});
}
// node_modules/@svar-ui/svelte-grid/src/helpers/actions/onresize.js
function mv(e, t) {
	let n = new ResizeObserver((e) => {
		requestAnimationFrame(() => t(e[0].contentRect));
	});
	return n.observe(e.parentNode), { destroy() {
		n.disconnect();
	} };
}
// node_modules/@svar-ui/svelte-grid/src/helpers/actions/reorder.js
var hv = 5, gv = 700;
function _v(e) {
	let t = e.getBoundingClientRect(), n = document.body, r = t.top + n.scrollTop - n.clientTop || 0, i = t.left + n.scrollLeft - n.clientLeft || 0;
	return {
		y: Math.round(r),
		x: Math.round(i),
		width: e.offsetWidth,
		height: e.offsetHeight
	};
}
function vv(e, t) {
	let n = _v(t);
	return {
		x: e.clientX - n.x,
		y: e.clientY - n.y
	};
}
function yv(e, t) {
	let n = null, r, i, a = !1, o = !1, s = document.createElement("DIV");
	function c() {
		clearTimeout(r), r = null;
	}
	function l(t) {
		let r = ud(t);
		r && (n = {
			container: s,
			sourceNode: t.target,
			from: pd(r),
			pos: vv(t, e)
		}, i = n.pos, u(t));
	}
	function u(r) {
		if (!n) return;
		let c = n.pos = vv(r, e);
		if (!a) {
			if (!o && !r?.target?.getAttribute("draggable-data") && Math.abs(i.x - c.x) < hv && Math.abs(i.y - c.y) < hv) return;
			if (function(r) {
				if (a = !0, t?.start) {
					if (t.start(r, n) === !1) return !1;
					e.appendChild(s), document.body.style.cursor = "move";
				}
			}(r) === !1) return b();
		}
		if (o) {
			let e = window.scrollX || document.documentElement.scrollLeft || document.body.scrollLeft, t = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop;
			n.targetNode = document.elementFromPoint(r.pageX - e, r.pageY - t);
		} else n.targetNode = r.target;
		t?.move && t.move(r, n), s.style.left = -(n.offset ? n.offset.x : 0) + "px", s.style.top = n.pos.y + (n.offset ? n.offset.y : 0) + "px";
	}
	function d(e) {
		s.parentNode && s.parentNode.removeChild(s), s.innerHTML = "", a && t?.end && t.end(e, n), n = i = null, b();
	}
	function f(e) {
		t?.getReorder() && e.button === 0 && (y(e), window.addEventListener("mousemove", p), window.addEventListener("mouseup", m), l(e));
	}
	function p(e) {
		u(e);
	}
	function m(e) {
		d(e);
	}
	function h(n) {
		if (!t?.getReorder()) return;
		function i() {
			r && c(), n.target.removeEventListener("touchmove", g), n.target.removeEventListener("touchend", i), d(n);
		}
		r = setTimeout(() => {
			o = !0, l(n.touches[0]);
		}, gv), y(n), n.target.addEventListener("touchmove", g), n.target.addEventListener("touchend", i), e.addEventListener("contextmenu", _);
	}
	function g(e) {
		a ? (e.preventDefault(), u(e.touches[0])) : r && c();
	}
	function _(e) {
		if (a || r) return e.preventDefault(), !1;
	}
	function v(e) {
		e.preventDefault();
	}
	function y(e) {
		let { hasDraggable: n } = t.getDraggableInfo();
		(!n || e.target.getAttribute("draggable-data")) && (document.body.style.userSelect = "none", document.body.style.webkitUserSelect = "none");
	}
	function b(t) {
		a = o = !1, document.body.style.cursor = "", document.body.style.userSelect = "", document.body.style.webkitUserSelect = "", window.removeEventListener("mousemove", p), window.removeEventListener("mouseup", m), t && (e.removeEventListener("mousedown", f), e.removeEventListener("touchstart", h), e.removeEventListener("dragstart", v));
	}
	return s.className = "wx-drag-zone", s.setAttribute("tabindex", -1), e.addEventListener("mousedown", f), e.addEventListener("touchstart", h), e.addEventListener("dragstart", v), { destroy() {
		b(!0);
	} };
}
// node_modules/@svar-ui/svelte-grid/src/helpers/actions/dragscroll.js
var bv = .004;
function xv(e) {
	e.scrollSpeedFactor = 1, e.autoScrollTimer && (e.autoScrollTimer = clearTimeout(e.autoScrollTimer), e.activeAutoScroll = clearInterval(e.activeAutoScroll));
}
function Sv(e, t, n) {
	let { x: r, y: i } = n;
	e.scrollSpeedFactor += bv, r !== 0 && function(e, t, n) {
		Cv(t.node.scrollLeft + Math.round(t.sense / 3) * e.scrollSpeedFactor * n, "scrollLeft", t);
	}(e, t, r), i !== 0 && function(e, t, n) {
		Cv(t.node.scrollTop + Math.round(t.sense / 3) * e.scrollSpeedFactor * n, "scrollTop", t);
	}(e, t, i);
}
function Cv(e, t, n) {
	n.node[t] = e;
}
// node_modules/@svar-ui/svelte-grid/src/helpers/columnWidth.js
function wv(e, t, n, r, i, a) {
	let o = e ? `width:${e}px;` : "", s = e ? `min-width:${e}px;` : "", c = t ? `flex-grow:${t};` : "", l = a ? `height:${a}px;` : "", u = "";
	return n && (n.left && (u = `position:sticky;left:${r}px;`), n.right && (u = `position:sticky;right:${i}px;`)), `${s}${o}${l}${c}${u}`;
}
function Tv(e, t, n) {
	let r = "";
	if (e.fixed) for (let n in e.fixed) {
		let i = e.fixed[n] === -1;
		!i && e.fixed.leftSize && t.colspan && (i = t.colspan + e._colindex - 1 === e.fixed.leftSize), r += i ? "wx-shadow " : "wx-fixed ";
	}
	return r += t.rowspan > 1 ? "wx-rowspan " : "", r += t.colspan > 1 ? "wx-colspan " : "", r += t.vertical ? "wx-vertical " : "", r += n ? n(e) + " " : "";
}
// node_modules/@svar-ui/svelte-grid/src/components/Cell.svelte
var Ev = /* @__PURE__ */ r("<i draggable-data=\"true\" class=\"wx-draggable wxi-drag svelte-16nunsy\"></i>"), ey = /* @__PURE__ */ r("<i class=\"wx-draggable-stub svelte-16nunsy\"></i>"), ty = /* @__PURE__ */ r("<i data-action=\"toggle-row\"></i>"), ny = /* @__PURE__ */ r("<span></span> <!>", 1), ry = /* @__PURE__ */ r("<mark class=\"wx-search svelte-16nunsy\"> </mark>"), iy = /* @__PURE__ */ r("<span></span>"), ay = /* @__PURE__ */ r("<div><!> <!> <!></div>");
// node_modules/@svar-ui/svelte-grid/src/helpers/actions/resize.js
function oy(e, t) {
	let n, r;
	function i(r) {
		n = r.clientX, e.style.opacity = 1, document.body.style.cursor = "ew-resize", document.body.style.userSelect = "none", window.addEventListener("mousemove", a), window.addEventListener("mouseup", o), t && t.down && t.down(e);
	}
	function a(e) {
		r = e.clientX - n, t && t.move && t.move(r);
	}
	function o() {
		e.style.opacity = "", document.body.style.cursor = "", document.body.style.userSelect = "", t && t.up && t.up(r), window.removeEventListener("mousemove", a), window.removeEventListener("mouseup", o);
	}
	return e.addEventListener("mousedown", i), { destroy() {
		e.removeEventListener("mousedown", i);
	} };
}
// node_modules/@svar-ui/svelte-grid/src/components/inlineFilters/Richselect.svelte
var sy = /* @__PURE__ */ r("<div style=\"width:100%;\"><!></div>");
n(["keydown"]);
// node_modules/@svar-ui/svelte-grid/src/components/inlineFilters/DatePicker.svelte
var cy = /* @__PURE__ */ r("<div style=\"width:100%;\"><!></div>"), 
// node_modules/@svar-ui/svelte-grid/src/components/MultiSelect.svelte
ly = /* @__PURE__ */ r("<span class=\"wx-text svelte-1x2q8mj\"> </span>"), uy = /* @__PURE__ */ r("<span class=\"wx-placeholder svelte-1x2q8mj\"> </span>"), dy = /* @__PURE__ */ r("<i class=\"wx-icon wxi-close svelte-1x2q8mj\"></i>"), fy = /* @__PURE__ */ r("<i class=\"wx-icon wxi-angle-down svelte-1x2q8mj\"></i>"), py = /* @__PURE__ */ r("<div class=\"wx-option svelte-1x2q8mj\"><!></div>"), my = /* @__PURE__ */ r("<div class=\"wx-multiselect svelte-1x2q8mj\" tabindex=\"0\"><div class=\"wx-label svelte-1x2q8mj\"><!></div> <!> <!></div>");
function hy(e, t) {
	j(t, !0);
	let n = $(t, "value", 31, () => I([])), r = $(t, "options", 19, () => []), i = $(t, "placeholder", 3, ""), a = $(t, "clear", 3, !1), o = $(t, "text", 3, null), s = $(t, "template", 3, null), c = $(t, "cell", 3, null), l = $(t, "dropdown", 19, () => ({})), u = $(t, "autoOpen", 3, !1), d = /* @__PURE__ */ N(() => (n() || []).map((e) => r().find((t) => t.id === e)).filter(Boolean)), f = /* @__PURE__ */ P(void 0), p, m;
	ld(() => {
		u() && (W(f)?.focus(), window?.getSelection && window.getSelection().removeAllRanges());
	});
	let h = () => {
		let e = n() || [];
		if (!e.length) return 0;
		let t = r().find((t) => e.includes(t.id));
		return t ? r().indexOf(t) : 0;
	};
	function g(e) {
		e.stopPropagation(), n([]), t.onchange && t.onchange({ value: n() });
	}
	var _ = my(), v = L(_), y = L(v), b = (e) => {
		var t = xc();
		V((e) => J(t, e), [() => s()(W(d))]), q(e, t);
	}, x = (e) => {
		let n = /* @__PURE__ */ N(c);
		var r = K();
		Tl(R(r), () => W(n), (e, n) => {
			n(e, {
				get data() {
					return W(d);
				},
				get onaction() {
					return t.onaction;
				}
			});
		}), q(e, r);
	}, S = (e) => {
		var t = ly(), n = z(t, !0);
		V(() => J(n, o())), q(e, t);
	}, C = (e) => {
		var t = ly(), n = z(t, !0);
		V((e) => J(n, e), [() => W(d).map((e) => e.label).join(", ")]), q(e, t);
	}, w = (e) => {
		var t = uy(), n = z(t, !0);
		V(() => J(n, i())), q(e, t);
	}, ee = (e) => {
		q(e, xc("\xA0"));
	};
	Y(y, (e) => {
		s() ? e(b) : c() ? e(x, 1) : o() ? e(S, 2) : W(d).length ? e(C, 3) : i() ? e(w, 4) : e(ee, -1);
	}), k(v);
	var te = B(v, 2), T = (e) => {
		var t = dy();
		G("click", t, g), q(e, t);
	}, ne = (e) => {
		q(e, fy());
	};
	Y(te, (e) => {
		a() && n()?.length ? e(T) : e(ne, -1);
	});
	var re = B(te, 2);
	{
		let e = (e, n) => {
			let r = () => (n?.()).option;
			var i = py(), a = L(i), o = (e) => {
				var t = xc();
				V((e) => J(t, e), [() => s()(r())]), q(e, t);
			}, l = (e) => {
				let n = /* @__PURE__ */ N(c);
				var i = K();
				Tl(R(i), () => W(n), (e, n) => {
					n(e, {
						get data() {
							return r();
						},
						get onaction() {
							return t.onaction;
						}
					});
				}), q(e, i);
			}, u = (e) => {
				var t = xc();
				V(() => J(t, r().label)), q(e, t);
			};
			Y(a, (e) => {
				s() ? e(o) : c() ? e(l, 1) : e(u, -1);
			}), k(i), q(e, i);
		}, i = /* @__PURE__ */ N(() => n() || []);
		am(re, cd({
			get items() {
				return r();
			},
			onready: function(e) {
				p = e.navigate, m = e.keydown, u() && p(h());
			},
			onselect: function({ id: e }) {
				n(e), t.onchange && t.onchange({ value: n() });
			},
			multiselect: !0,
			checkboxes: !0,
			get value() {
				return W(i);
			},
			oncancel: function() {
				p?.(null);
			}
		}, l, {
			children: e,
			$$slots: { default: !0 }
		}));
	}
	k(_), Cu(_, (e) => F(f, e), () => W(f)), G("click", _, function() {
		p?.(h());
	}), G("keydown", _, (e) => m?.(e, h())), q(e, _), M();
}
n(["click", "keydown"]);
// node_modules/@svar-ui/svelte-grid/src/components/inlineFilters/MultiSelect.svelte
var gy = /* @__PURE__ */ r("<div style=\"width:100%;\"><!></div>");
n(["keydown"]);
// node_modules/@svar-ui/svelte-grid/src/components/inlineFilters/filters.js
var _y = {
	text: 
	// node_modules/@svar-ui/svelte-grid/src/components/inlineFilters/Text.svelte
	function(e, t) {
		j(t, !0), fm(e, cd(() => t.filter.config ?? {}, {
			get value() {
				return t.filterValue;
			},
			onchange: function({ value: e }) {
				t.action({
					value: e,
					key: t.column.id
				});
			}
		})), M();
	},
	richselect: function(e, t) {
		j(t, !0);
		let n = () => Q(a, "$data", r), [r, i] = id(), { flatData: a } = A("grid-store").getReactiveState(), o = /* @__PURE__ */ N(() => t.filter?.config?.options || t.column.options || function() {
			let e = [];
			return n().forEach((n) => {
				let r = i0(n, t.column);
				e.includes(r) || e.push(r);
			}), e.map((e) => ({
				id: e,
				label: e
			}));
		}(n())), s = /* @__PURE__ */ N(() => t.filter?.config?.template);
		var c = sy();
		(function(e, t) {
			j(t, !0);
			let n = $(t, "value", 15, ""), r = $(t, "options", 19, () => []), i = $(t, "textOptions", 3, null), a = $(t, "placeholder", 3, ""), o = $(t, "disabled", 3, !1), s = $(t, "error", 3, !1), c = $(t, "title", 3, ""), l = $(t, "textField", 3, "label"), u = $(t, "clear", 3, !1), d = $(t, "css", 3, ""), f = $(t, "dropdown", 19, () => ({})), p, m;
			function h(e) {
				p = e.navigate, m = e.keydown;
			}
			let g = /* @__PURE__ */ N(() => n() || n() === 0 ? (i() || r()).find((e) => e.id === n()) : null);
			function _({ id: e }) {
				(e || e === 0) && (n(e), p(null), t.onchange && t.onchange({ value: n() }));
			}
			function v(e) {
				e.stopPropagation(), n(""), t.onchange && t.onchange({ value: n() });
			}
			let y = () => r().findIndex((e) => e.id === n());
			var b = uh();
			let x;
			var S = L(b), C = L(S), w = (e) => {
				var n = K(), r = R(n), i = (e) => {
					var n = K();
					wl(R(n), () => t.children, () => W(g)), q(e, n);
				}, a = (e) => {
					var t = xc();
					V(() => J(t, W(g)[l()])), q(e, t);
				};
				Y(r, (e) => {
					t.children ? e(i) : e(a, -1);
				}), q(e, n);
			}, ee = (e) => {
				var t = sh(), n = z(t, !0);
				V(() => J(n, a())), q(e, t);
			}, te = (e) => {
				q(e, xc("\xA0"));
			};
			Y(C, (e) => {
				W(g) ? e(w) : a() ? e(ee, 1) : e(te, -1);
			}), k(S);
			var T = B(S, 2), ne = (e) => {
				var t = ch();
				G("click", t, v), q(e, t);
			}, re = (e) => {
				q(e, lh());
			};
			Y(T, (e) => {
				u() && !o() && n() ? e(ne) : e(re, -1);
			});
			var ie = B(T, 2), ae = (e) => {
				am(e, cd({
					get items() {
						return r();
					},
					onready: h,
					onselect: _
				}, f, {
					children: (e, n) => {
						let r = () => (n?.()).option;
						var i = K(), a = R(i), o = (e) => {
							var n = K();
							wl(R(n), () => t.children, r), q(e, n);
						}, s = (e) => {
							var t = xc();
							V(() => J(t, r()[l()])), q(e, t);
						};
						Y(a, (e) => {
							t.children ? e(o) : e(s, -1);
						}), q(e, i);
					},
					$$slots: { default: !0 }
				}));
			};
			Y(ie, (e) => {
				o() || e(ae);
			}), k(b), V(() => {
				x = X(b, 1, `wx-richselect ${d() ?? ""}`, "svelte-e7wnft", x, {
					"wx-error": s(),
					"wx-disabled": o(),
					"wx-nowrap": !t.children
				}), Z(b, "title", c()), Z(b, "data-tooltip-text", t.tooltip);
			}), G("click", b, () => p?.(y())), G("keydown", b, (e) => m?.(e, y())), q(e, b), M();
		})(L(c), cd({
			placeholder: "",
			clear: !0
		}, () => t.filter.config ?? {}, {
			get options() {
				return W(o);
			},
			get value() {
				return t.filterValue;
			},
			onchange: function({ value: e }) {
				t.action({
					value: e,
					key: t.column.id
				});
			},
			children: (e, t = p) => {
				var n = K(), r = R(n), i = (e) => {
					var n = xc();
					V((e) => J(n, e), [() => W(s)(t())]), q(e, n);
				}, a = (e) => {
					var n = xc();
					V(() => J(n, t().label)), q(e, n);
				};
				Y(r, (e) => {
					W(s) ? e(i) : e(a, -1);
				}), q(e, n);
			},
			$$slots: { default: !0 }
		})), k(c), G("keydown", c, function(e) {
			e.key !== "Tab" && e.preventDefault();
		}), q(e, c), M(), i();
	},
	datepicker: function(e, t) {
		j(t, !0);
		var n = cy();
		(function(e, t) {
			j(t, !0);
			let n = $(t, "value", 15), r = $(t, "disabled", 3, !1), i = $(t, "error", 3, !1), a = $(t, "placeholder", 3, ""), o = $(t, "format", 3, ""), s = $(t, "buttons", 19, () => ["clear", "today"]), c = $(t, "css", 3, ""), l = $(t, "title", 3, ""), u = $(t, "editable", 3, !1), d = $(t, "clear", 3, !1), f = $(t, "dropdown", 19, () => ({})), { calendar: p, formats: m } = (A("wx-i18n") || Tp()).getRaw(), h = o() || m.dateFormat, g = typeof h == "function" ? h : Cf(h, p), _ = /* @__PURE__ */ P(void 0);
			function v() {
				F(_, !1);
			}
			function y(e) {
				let r = e === n() || e && n() && e.valueOf() === n().valueOf() || !e && !n();
				n(e), r || t.onchange && t.onchange({ value: n() }), setTimeout(v, 1);
			}
			let b = /* @__PURE__ */ N(() => n() ? g(n()) : "");
			var x = oh();
			fc("scroll", Tr, v);
			var S = L(x);
			{
				let e = /* @__PURE__ */ N(() => `wx-date-input ${c()}`), o = /* @__PURE__ */ N(() => !u());
				fm(S, {
					get css() {
						return W(e);
					},
					get title() {
						return l();
					},
					get tooltip() {
						return t.tooltip;
					},
					get value() {
						return W(b);
					},
					get id() {
						return t.id;
					},
					get readonly() {
						return W(o);
					},
					get disabled() {
						return r();
					},
					get error() {
						return i();
					},
					get placeholder() {
						return a();
					},
					oninput: v,
					onchange: function({ value: e, input: t }) {
						if (!u() && !d() || t) return;
						let r = typeof u() == "function" ? u()(e) : e ? new Date(e) : null;
						r = isNaN(r) ? n() || null : r || null, y(r);
					},
					icon: "wxi-calendar",
					get clear() {
						return d();
					}
				});
			}
			var C = B(S, 2), w = (e) => {
				{
					let t = /* @__PURE__ */ N(() => (
					// node_modules/@svar-ui/svelte-core/src/components/helpers/dropdown.js
					function(e) {
						return (e ||= {}).width || (e.width = "unset"), e;
					})(f()));
					Sp(e, cd({ oncancel: v }, () => W(t), {
						children: (e, t) => {
							ah(e, {
								get buttons() {
									return s();
								},
								get value() {
									return n();
								},
								onchange: (e) => y(e.value)
							});
						},
						$$slots: { default: !0 }
					}));
				}
			};
			Y(C, (e) => {
				W(_) && !r() && e(w);
			}), k(x), G("click", x, () => F(_, !0)), q(e, x), M();
		})(L(n), cd({
			placeholder: "",
			clear: !0
		}, () => t.filter.config ?? {}, {
			get value() {
				return t.filterValue;
			},
			onchange: function({ value: e }) {
				t.action({
					value: e,
					key: t.column.id
				});
			}
		})), k(n), q(e, n), M();
	},
	multiselect: function(e, t) {
		j(t, !0);
		let n = A("wx-i18n")?.getGroup("grid") || Ef(S1).getGroup("grid"), r = /* @__PURE__ */ N(() => ({
			clear: !0,
			...t.filter?.config || {}
		})), i = /* @__PURE__ */ N(() => W(r).options || t.column.options), a = /* @__PURE__ */ N(() => {
			let e = t.filterValue?.length;
			return e ? e < 3 ? t.filterValue.map((e) => t.column.optionsMap.get(e)).join(", ") : e + " " + n("selected") : "";
		});
		var o = gy(), s = L(o);
		{
			let e = /* @__PURE__ */ N(() => t.filterValue || []);
			hy(s, cd({ placeholder: "" }, () => W(r), {
				get options() {
					return W(i);
				},
				get value() {
					return W(e);
				},
				get text() {
					return W(a);
				},
				onchange: function({ value: e }) {
					t.action({
						value: e,
						key: t.column.id
					});
				}
			}));
		}
		k(o), G("keydown", o, function(e) {
			e.key !== "Tab" && e.preventDefault();
		}), q(e, o), M();
	}
}, 
// node_modules/@svar-ui/svelte-grid/src/components/HeaderCell.svelte
vy = /* @__PURE__ */ r("<div role=\"button\" tabindex=\"0\"><div class=\"wx-text svelte-i0lrhp\"> </div></div>"), yy = /* @__PURE__ */ r("<div class=\"wx-collapse svelte-i0lrhp\" role=\"button\" tabindex=\"0\"><i></i></div>"), by = /* @__PURE__ */ r("<div class=\"wx-text svelte-i0lrhp\"> </div>"), xy = /* @__PURE__ */ r("<div class=\"wx-grip svelte-i0lrhp\" role=\"presentation\" aria-label=\"Resize column\"><div class=\"svelte-i0lrhp\"></div></div>"), Sy = /* @__PURE__ */ r("<div class=\"wx-order svelte-i0lrhp\"> </div>"), Cy = /* @__PURE__ */ r("<!> <i></i>", 1), wy = /* @__PURE__ */ r("<div class=\"wx-sort svelte-i0lrhp\"><!></div>"), Ty = /* @__PURE__ */ r("<div role=\"columnheader\"><!> <!> <!> <!></div>");
n(["keydown", "click"]);
// node_modules/@svar-ui/svelte-grid/src/components/FooterCell.svelte
var Ey = /* @__PURE__ */ r("<div class=\"wx-text svelte-1bigdvr\"> </div>"), e2 = /* @__PURE__ */ r("<div><!></div>"), 
// node_modules/@svar-ui/svelte-grid/src/components/HeaderFooter.svelte
t2 = /* @__PURE__ */ r("<div role=\"row\"></div>"), n2 = /* @__PURE__ */ r("<div role=\"rowgroup\"></div>");
function r2(e, t) {
	j(t, !0);
	let n = () => Q(s, "$split", r), [r, i] = id(), a = $(t, "type", 3, "header"), { _sizes: o, split: s } = A("grid-store").getReactiveState(), c = /* @__PURE__ */ N(() => Q(o, "$sizes", r)[`${a()}RowHeights`]), l = /* @__PURE__ */ N(() => {
		let e = [];
		if (t.columns.length) {
			let n = t.columns[0][a()].length;
			for (let r = 0; r < n; r++) {
				let n = 0;
				e.push([]), t.columns.forEach((i, o) => {
					let s = { ...i[a()][r] };
					if (n || e[r].push(s), s.colspan > 1) {
						if (n = s.colspan - 1, !x0() && i.right) {
							let e = i.right;
							for (let n = 1; n < s.colspan; n++) e -= t.columns[o + n].width;
							s.right = e;
						}
					} else n && n--;
				});
			}
		}
		return e;
	}), u = /* @__PURE__ */ N(() => n()?.left || n()?.right);
	function d(e) {
		return t.columns.find((t) => t.id === e);
	}
	function f(e, t) {
		return e.rowspan && (t += e.rowspan - 1), t === W(l).length - 1;
	}
	var p = n2();
	vl(p, 21, () => W(l), dl, (e, n, r) => {
		var i = t2();
		vl(i, 21, () => W(n), (e) => e.id, (e, n) => {
			let i = /* @__PURE__ */ N(() => d(W(n).id));
			var o = K(), s = R(o), c = (e) => {
				{
					let a = /* @__PURE__ */ N(() => f(W(n), r)), o = /* @__PURE__ */ N(() => function(e, t, n) {
						if (!n.sort) return !1;
						for (let e = W(l).length - 1; e >= 0; e--) {
							let r = n.header[e];
							if (!r.filter && !r._hidden) return t === e;
						}
						return f(e, t);
					}(W(n), r, W(i)));
					(function(e, t) {
						j(t, !0);
						let [n, r] = id(), i = A("grid-store"), { sortMarks: a } = i.getReactiveState(), o, s = /* @__PURE__ */ N(() => Q(a, "$sortMarks", n)[t.column.id]);
						function c(e) {
							o = t.cell.flexgrow ? e.parentNode.clientWidth : t.cell.width;
						}
						function l(e) {
							d(e, !0);
						}
						function u(e) {
							d(e, !1);
						}
						function d(e, n) {
							i.exec("resize-column", {
								id: t.cell.id,
								width: Math.max(1, o + e),
								inProgress: n
							});
						}
						function f(e) {
							t.column.sort && !t.cell.filter && (W(s)?.order && (W(s).order = W(s)?.order === "asc" ? "desc" : "asc"), i.exec("sort-rows", {
								key: t.cell.id,
								add: e.ctrlKey || e.metaKey,
								order: W(s)?.order
							}));
						}
						function p(e) {
							e && e.stopPropagation(), i.exec("collapse-column", {
								id: t.cell.id,
								row: t.row
							});
						}
						function m(e) {
							e.key === "Enter" && p();
						}
						function h(e) {
							e.key === "Enter" && !t.cell.filter && f(e);
						}
						let g = /* @__PURE__ */ N(() => t.cell.collapsed && t.column.collapsed), _ = /* @__PURE__ */ N(() => W(g) && !t.hasSplit && t.cell.collapsible !== "header"), v = /* @__PURE__ */ N(() => W(_) ? `top:-${t.bodyHeight / 2}px;position:absolute;` : ""), y = /* @__PURE__ */ N(() => wv(t.cell.width, t.cell.flexgrow, t.column.fixed, t.column.left, t.cell.right ?? t.column.right, t.cell.height + (W(g) && W(_) ? t.bodyHeight : 0))), b = /* @__PURE__ */ N(() => Tv(t.column, t.cell, t.columnStyle));
						function x() {
							return Object.fromEntries(Object.entries(t.cell).filter(([e]) => e !== "cell"));
						}
						var S = K(), C = R(S), w = (e) => {
							var n = vy(), r = L(n), i = z(r, !0);
							k(n), V((e) => {
								X(n, 1, `wx-cell ${W(b) ?? ""} ${(t.cell.css || "") ?? ""} wx-collapsed`, "svelte-i0lrhp"), lu(n, W(y)), Z(n, "aria-label", `Expand column ${t.cell.text || ""}`), Z(n, "aria-expanded", !t.cell.collapsed), Z(n, "data-header-id", e), lu(r, W(v)), J(i, t.cell.text || "");
							}, [() => md(t.column.id)]), G("keydown", n, m), G("click", n, p), q(e, n);
						}, ee = (e) => {
							var n = Ty();
							let r;
							var a = L(n), o = (e) => {
								var n = yy(), r = z(n);
								V(() => {
									Z(n, "aria-label", t.cell.collapsed ? "Expand column" : "Collapse column"), Z(n, "aria-expanded", !t.cell.collapsed), X(r, 1, `wxi-angle-${t.cell.collapsed ? "down" : "right"}`, "svelte-i0lrhp");
								}), G("keydown", n, m), G("click", n, p), q(e, n);
							};
							Y(a, (e) => {
								t.cell.collapsible && e(o);
							});
							var d = B(a, 2), g = (e) => {
								var n = K(), r = R(n);
								{
									let e = /* @__PURE__ */ N(x);
									Tl(r, () => t.cell.cell, (n, r) => {
										r(n, {
											get api() {
												return i;
											},
											get cell() {
												return W(e);
											},
											get column() {
												return t.column;
											},
											get row() {
												return t.row;
											},
											onaction: ({ action: e, data: t }) => i.exec(e, t)
										});
									});
								}
								q(e, n);
							}, _ = (e) => {
								(
								// node_modules/@svar-ui/svelte-grid/src/components/inlineFilters/Filter.svelte
								function(e, t) {
									j(t, !0);
									let [n, r] = id(), i = A("grid-store"), { filterValues: a } = i.getReactiveState();
									function o(e) {
										i.exec("filter-rows", e);
									}
									let s = /* @__PURE__ */ N(() => _y[t.filter.type]);
									var c = K();
									Tl(R(c), () => W(s), (e, r) => {
										r(e, {
											get filter() {
												return t.filter;
											},
											get column() {
												return t.column;
											},
											action: o,
											get filterValue() {
												return Q(a, "$filterValues", n)[t.column.id];
											}
										});
									}), q(e, c), M(), r();
								})(e, {
									get filter() {
										return t.cell.filter;
									},
									get column() {
										return t.column;
									}
								});
							}, v = (e) => {
								var n = by(), r = z(n, !0);
								V(() => J(r, t.cell.text || "")), q(e, n);
							};
							Y(d, (e) => {
								t.cell.cell ? e(g) : t.cell.filter ? e(_, 1) : e(v, -1);
							});
							var S = B(d, 2), C = (e) => {
								var t = xy();
								su(t, (e, t) => oy?.(e, t), () => ({
									down: c,
									move: l,
									up: u
								})), G("click", t, (e) => e.stopPropagation()), q(e, t);
							};
							Y(S, (e) => {
								t.column.resize && t.lastRow && !t.cell._hidden && e(C);
							});
							var w = B(S, 2), ee = (e) => {
								var t = wy(), n = L(t), r = (e) => {
									var t = Cy(), n = R(t), r = (e) => {
										var t = Sy(), n = z(t, !0);
										V(() => J(n, W(s).index + 1)), q(e, t);
									};
									Y(n, (e) => {
										W(s).index !== void 0 && e(r);
									});
									var i = B(n, 2);
									V(() => X(i, 1, `wxi-arrow-${W(s).order === "asc" ? "up" : "down"}`, "svelte-i0lrhp")), q(e, t);
								};
								Y(n, (e) => {
									W(s) && e(r);
								}), k(t), q(e, t);
							};
							Y(w, (e) => {
								t.sortRow && e(ee);
							}), k(n), V((e) => {
								r = X(n, 1, `wx-cell ${W(b) ?? ""} ${(t.cell.css || "") ?? ""}`, "svelte-i0lrhp", r, {
									"wx-filter": t.cell.filter,
									"wx-fixed-right": t.column.fixed && t.column.fixed.right
								}), lu(n, W(y)), Z(n, "data-header-id", e), Z(n, "tabindex", !t.cell._hidden && t.column.sort && !t.cell.filter ? "0" : void 0), Z(n, "aria-colindex", t.column._colindex), Z(n, "aria-colspan", t.cell.colspan > 1 ? t.cell.colspan : void 0), Z(n, "aria-rowspan", t.cell.rowspan > 1 ? t.cell.rowspan : void 0), Z(n, "aria-sort", !W(s)?.order || t.cell.filter ? "none" : W(s)?.order === "asc" ? "ascending" : "descending");
							}, [() => md(t.column.id)]), G("click", n, f), G("keydown", n, h), q(e, n);
						};
						Y(C, (e) => {
							W(g) ? e(w) : e(ee, -1);
						}), q(e, S), M(), r();
					})(e, {
						get cell() {
							return W(n);
						},
						get columnStyle() {
							return t.columnStyle;
						},
						get column() {
							return W(i);
						},
						row: r,
						get lastRow() {
							return W(a);
						},
						get bodyHeight() {
							return t.bodyHeight;
						},
						get sortRow() {
							return W(o);
						},
						get hasSplit() {
							return W(u);
						}
					});
				}
			}, p = (e) => {
				{
					let i = /* @__PURE__ */ N(() => d(W(n).id));
					(function(e, t) {
						j(t, !0);
						let n = A("grid-store"), r = /* @__PURE__ */ N(() => wv(t.cell.width, t.cell.flexgrow, t.column.fixed, t.column.left, t.cell.right ?? t.column.right, t.cell.height)), i = /* @__PURE__ */ N(() => Tv(t.column, t.cell, t.columnStyle));
						function a() {
							return Object.fromEntries(Object.entries(t.cell).filter(([e]) => e !== "cell"));
						}
						var o = e2();
						let s;
						var c = L(o), l = (e) => {
							var r = K(), i = R(r), o = (e) => {
								var r = K(), i = R(r);
								{
									let e = /* @__PURE__ */ N(a);
									Tl(i, () => t.cell.cell, (r, i) => {
										i(r, {
											get api() {
												return n;
											},
											get cell() {
												return W(e);
											},
											get column() {
												return t.column;
											},
											get row() {
												return t.row;
											},
											onaction: ({ action: e, data: t }) => n.exec(e, t)
										});
									});
								}
								q(e, r);
							}, s = (e) => {
								var n = Ey(), r = z(n, !0);
								V(() => J(r, t.cell.text || "")), q(e, n);
							};
							Y(i, (e) => {
								t.cell.cell ? e(o) : e(s, -1);
							}), q(e, r);
						};
						Y(c, (e) => {
							!t.column.collapsed && !t.cell.collapsed && e(l);
						}), k(o), V(() => {
							s = X(o, 1, `wx-cell ${W(i) ?? ""} ${(t.cell.css || "") ?? ""}`, "svelte-1bigdvr", s, { "wx-fixed-right": t.column.fixed && t.column.fixed.right }), lu(o, W(r));
						}), q(e, o), M();
					})(e, {
						get cell() {
							return W(n);
						},
						get columnStyle() {
							return t.columnStyle;
						},
						get column() {
							return W(i);
						},
						row: r
					});
				}
			};
			Y(s, (e) => {
				a() === "header" ? e(c) : e(p, -1);
			}), q(e, o);
		}), k(i), V(() => {
			X(i, 1, ol(a() === "header" ? "wx-h-row" : "wx-f-row")), lu(i, `height:${W(c)[r] ?? ""}px; display: flex`);
		}), q(e, i);
	}), k(p), V(() => {
		X(p, 1, `wx-${a()}`, "svelte-10yip7c"), lu(p, `padding-left:${t.deltaLeft ?? ""}px;width:${t.contentWidth ?? ""}px;`);
	}), q(e, p), M(), i();
}
// node_modules/@svar-ui/svelte-grid/src/components/Overlay.svelte
var i2 = /* @__PURE__ */ r("<div class=\"wx-overlay svelte-1uud3pa\"><!></div>"), 
// node_modules/@svar-ui/svelte-grid/src/components/inlineEditors/Text.svelte
a2 = /* @__PURE__ */ r("<input class=\"wx-text svelte-1uw7a81\"/>");
n(["input", "keydown"]);
// node_modules/@svar-ui/svelte-grid/src/components/inlineEditors/Combo.svelte
var o2 = /* @__PURE__ */ r("<input class=\"wx-input svelte-65hrri\"/> <!>", 1);
n(["input", "keydown"]);
// node_modules/@svar-ui/svelte-grid/src/components/inlineEditors/Datepicker.svelte
var s2 = /* @__PURE__ */ r("<span class=\"wx-text svelte-x6i98q\"> </span>"), c2 = /* @__PURE__ */ r("<div><!></div>"), l2 = /* @__PURE__ */ r("<div class=\"wx-value svelte-x6i98q\" tabindex=\"0\"><!></div> <!>", 1);
n(["click", "keydown"]);
// node_modules/@svar-ui/svelte-grid/src/components/inlineEditors/Richselect.svelte
var u2 = /* @__PURE__ */ r("<span class=\"wx-text svelte-3ipghm\"> </span>"), d2 = /* @__PURE__ */ r("<div class=\"wx-value svelte-3ipghm\" tabindex=\"0\"><!></div> <!>", 1);
n(["click", "keydown"]);
// node_modules/@svar-ui/svelte-grid/src/components/inlineEditors/MultiSelect.svelte
var f2 = /* @__PURE__ */ r("<div class=\"wx-value svelte-sbf6pd\"><!></div>");
n(["click"]);
// node_modules/@svar-ui/svelte-grid/src/components/inlineEditors/editors.js
var p2 = {
	text: function(e, t) {
		j(t, !0);
		let n = /* @__PURE__ */ P(I(t.editor.value || "")), r = /* @__PURE__ */ N(() => t.editor?.config || {}), i = /* @__PURE__ */ N(() => _(W(r).type, "text")), a = /* @__PURE__ */ P(void 0);
		ld(() => W(a).focus());
		var o = a2();
		pu(o), su(o, (e, t) => Ed?.(e, t), () => () => t.onsave(!0)), Cu(o, (e) => F(a, e), () => W(a)), V(() => {
			Z(o, "type", W(i)), mu(o, W(n));
		}), G("input", o, function() {
			F(n, W(a).value, !0), t.onapply(W(a).value);
		}), G("keydown", o, function({ key: e }) {
			e === "Enter" && t.onsave();
		}), q(e, o), M();
	},
	combo: function(e, t) {
		j(t, !0);
		let n = t.editor, r = I(n.value), i = /* @__PURE__ */ P(I(n.renderedValue)), a = /* @__PURE__ */ P(I(n.options)), o = t.editor?.config || {}, s = I(o.template), c = I(o.cell), l = I(_(o.dropdown, () => ({}), !0)), u = /* @__PURE__ */ N(() => ({
			trackScroll: !0,
			...l
		})), d = /* @__PURE__ */ N(() => W(a).findIndex((e) => e.id === r)), f, p = /* @__PURE__ */ P(void 0), m = /* @__PURE__ */ P(void 0);
		ld(() => {
			W(m).focus();
		});
		var h = o2(), g = R(h);
		pu(g), Cu(g, (e) => F(m, e), () => W(m)), ca(() => _u(g, () => W(i), (e) => F(i, e))), su(g, (e, t) => Ed?.(e, t), () => () => t.onsave(!0)), am(B(g, 2), cd({
			get items() {
				return W(a);
			},
			onready: function(e) {
				f = e.navigate, F(p, e.keydown, !0), f(W(d));
			},
			onselect: function({ id: e }) {
				t.onapply(e), t.onsave();
			}
		}, () => W(u), {
			get oncancel() {
				return t.oncancel;
			},
			children: (e, n) => {
				let r = () => (n?.()).option;
				var i = K(), a = R(i), o = (e) => {
					var t = xc();
					V((e) => J(t, e), [() => s(r())]), q(e, t);
				}, l = (e) => {
					let n = /* @__PURE__ */ N(() => c);
					var i = K();
					Tl(R(i), () => W(n), (e, n) => {
						n(e, {
							get data() {
								return r();
							},
							get onaction() {
								return t.onaction;
							}
						});
					}), q(e, i);
				}, u = (e) => {
					var t = xc();
					V(() => J(t, r().label)), q(e, t);
				};
				Y(a, (e) => {
					s ? e(o) : c ? e(l, 1) : e(u, -1);
				}), q(e, i);
			},
			$$slots: { default: !0 }
		})), G("input", g, function() {
			F(a, W(i) ? t.editor.options.filter((e) => e.label.toLowerCase().includes(W(i).toLowerCase())) : t.editor.options, !0), W(a).length ? f(-1e400) : f(null);
		}), G("keydown", g, (e) => W(p)(e, W(d))), q(e, h), M();
	},
	datepicker: function(e, t) {
		j(t, !0);
		let n = I(t.editor.value || /* @__PURE__ */ new Date()), r = t.editor?.config || {}, i = I(r.template), a = I(r.cell), o = I(_(r.dropdown, () => ({}), !0)), s = /* @__PURE__ */ N(() => ({
			trackScroll: !0,
			width: "auto",
			...o
		}));
		function c({ value: e }) {
			t.onapply(e), t.onsave();
		}
		let l;
		ld(() => {
			l.focus(), window.getSelection && window.getSelection().removeAllRanges();
		});
		var u = l2(), d = R(u), f = L(d), p = (e) => {
			var t = xc();
			V((e) => J(t, e), [() => i(n)]), q(e, t);
		}, m = (e) => {
			let n = /* @__PURE__ */ N(() => a);
			var r = K();
			Tl(R(r), () => W(n), (e, n) => {
				n(e, {
					get data() {
						return t.editor.value;
					},
					get onaction() {
						return t.onaction;
					}
				});
			}), q(e, r);
		}, h = (e) => {
			var n = s2(), r = z(n, !0);
			V(() => J(r, t.editor.renderedValue)), q(e, n);
		};
		Y(f, (e) => {
			i ? e(p) : a ? e(m, 1) : e(h, -1);
		}), k(d), Cu(d, (e) => l = e, () => l), Sp(B(d, 2), cd(() => W(s), {
			get oncancel() {
				return t.oncancel;
			},
			children: (e, r) => {
				var i = c2(), a = L(i);
				{
					let e = /* @__PURE__ */ N(() => t.editor.config?.buttons);
					ah(a, {
						get value() {
							return n;
						},
						onchange: c,
						get buttons() {
							return W(e);
						}
					});
				}
				k(i), su(i, (e, t) => Ed?.(e, t), () => () => t.onsave(!0)), q(e, i);
			},
			$$slots: { default: !0 }
		})), G("click", d, function(...e) {
			t.oncancel?.apply(this, e);
		}), G("keydown", d, (e) => e.preventDefault()), q(e, u), M();
	},
	richselect: function(e, t) {
		j(t, !0);
		let n = I(t.editor.options.find((e) => e.id === t.editor.value)), r = t.editor, i = I(r.value), a = I(r.options), o = t.editor?.config || {}, s = I(o.template), c = I(o.cell), l = I(_(o.dropdown, () => ({}), !0)), u = /* @__PURE__ */ N(() => ({
			trackScroll: !0,
			...l
		})), d = /* @__PURE__ */ N(() => a.findIndex((e) => e.id === i)), f, p = /* @__PURE__ */ P(void 0), m = /* @__PURE__ */ P(void 0);
		ld(() => {
			W(m).focus(), window && window.getSelection && window.getSelection().removeAllRanges();
		});
		var h = d2(), g = R(h), v = L(g), y = (e) => {
			var t = xc();
			V((e) => J(t, e), [() => s(n)]), q(e, t);
		}, b = (e) => {
			let r = /* @__PURE__ */ N(() => c);
			var i = K();
			Tl(R(i), () => W(r), (e, r) => {
				r(e, {
					get data() {
						return n;
					},
					get onaction() {
						return t.onaction;
					}
				});
			}), q(e, i);
		}, x = (e) => {
			var n = u2(), r = z(n, !0);
			V(() => J(r, t.editor.renderedValue)), q(e, n);
		};
		Y(v, (e) => {
			s ? e(y) : c ? e(b, 1) : e(x, -1);
		}), k(g), Cu(g, (e) => F(m, e), () => W(m)), su(g, (e, t) => Ed?.(e, t), () => () => t.onsave(!0)), am(B(g, 2), cd({
			get items() {
				return a;
			},
			onready: function(e) {
				f = e.navigate, F(p, e.keydown, !0), f(W(d));
			},
			onselect: function({ id: e }) {
				t.onapply(e), t.onsave();
			}
		}, () => W(u), {
			get oncancel() {
				return t.oncancel;
			},
			children: (e, n) => {
				let r = () => (n?.()).option;
				var i = K(), a = R(i), o = (e) => {
					var t = xc();
					V((e) => J(t, e), [() => s(r())]), q(e, t);
				}, l = (e) => {
					let n = /* @__PURE__ */ N(() => c);
					var i = K();
					Tl(R(i), () => W(n), (e, n) => {
						n(e, {
							get data() {
								return r();
							},
							get onaction() {
								return t.onaction;
							}
						});
					}), q(e, i);
				}, u = (e) => {
					var t = xc();
					V(() => J(t, r().label)), q(e, t);
				};
				Y(a, (e) => {
					s ? e(o) : c ? e(l, 1) : e(u, -1);
				}), q(e, i);
			},
			$$slots: { default: !0 }
		})), G("click", g, function(...e) {
			t.oncancel?.apply(this, e);
		}), G("keydown", g, (e) => {
			W(p)(e, W(d)), e.preventDefault();
		}), q(e, h), M();
	},
	multiselect: function(e, t) {
		j(t, !0);
		let n = I(t.editor?.config || {}), r = /* @__PURE__ */ N(() => t.editor?.options ?? []), i = /* @__PURE__ */ N(() => t.editor?.value || []), a = /* @__PURE__ */ N(() => t.editor?.renderedValue), o = /* @__PURE__ */ N(() => ({
			trackScroll: !0,
			...n.dropdown || {}
		}));
		var s = f2();
		hy(L(s), {
			get value() {
				return W(i);
			},
			get options() {
				return W(r);
			},
			get text() {
				return W(a);
			},
			get template() {
				return n.template;
			},
			get cell() {
				return n.cell;
			},
			get clear() {
				return n.clear;
			},
			get dropdown() {
				return W(o);
			},
			autoOpen: !0,
			onchange: function({ value: e }) {
				t.onapply(e);
			},
			get onaction() {
				return t.onaction;
			}
		}), k(s), su(s, (e, t) => Ed?.(e, t), () => () => t.onsave(!0)), G("click", s, () => t.onsave(!0)), q(e, s), M();
	}
}, 
// node_modules/@svar-ui/svelte-grid/src/components/inlineEditors/Editor.svelte
m2 = /* @__PURE__ */ r("<div class=\"wx-cell wx-editor svelte-18cc9rz\" tabindex=\"-1\"><!></div>");
n([
	"click",
	"dblclick",
	"keydown"
]);
// node_modules/@svar-ui/svelte-grid/src/components/print/HeaderFooter.svelte
var h2 = /* @__PURE__ */ r("<div class=\"wx-print-filter\"> </div>"), g2 = /* @__PURE__ */ r("<div class=\"wx-text\"> </div>"), _2 = /* @__PURE__ */ r("<th><!></th>"), v2 = /* @__PURE__ */ r("<tr></tr>");
function y2(e, t) {
	j(t, !0);
	let n = A("grid-store"), { filterValues: r, _columns: i, _sizes: a } = n.getState();
	var o = K();
	vl(R(o), 17, () => t.columns, dl, (e, o, s) => {
		var c = v2();
		vl(c, 21, () => W(o), (e) => e.id, (e, o) => {
			let c = /* @__PURE__ */ N(() => i.find((e) => e.id === W(o).id));
			var l = _2();
			let u;
			var d = L(l), f = (e) => {
				var t = K(), r = R(t);
				{
					let e = /* @__PURE__ */ N(() => Object.fromEntries(Object.entries(W(o)).filter(([e]) => e !== "cell")));
					Tl(r, () => W(o).cell, (t, r) => {
						r(t, {
							get api() {
								return n;
							},
							get cell() {
								return W(e);
							},
							get column() {
								return W(c);
							},
							row: s
						});
					});
				}
				q(e, t);
			}, p = (e) => {
				var t = h2(), n = z(t, !0);
				V((e) => J(n, e), [() => h0(r, i, W(o))]), q(e, t);
			}, m = (e) => {
				var t = g2(), n = z(t, !0);
				V(() => J(n, W(o).text ?? "")), q(e, t);
			};
			Y(d, (e) => {
				W(o).cell ? e(f) : W(o).filter ? e(p, 1) : e(m, -1);
			}), k(l), V((e, n) => {
				lu(l, e), u = X(l, 1, `wx-print-cell-${t.type ?? ""} ${n ?? ""}`, null, u, {
					"wx-print-cell-filter": W(o).filter,
					"wx-vertical": W(o).vertical
				}), Z(l, "rowspan", W(o).rowspan), Z(l, "colspan", W(o).colspan);
			}, [() => m0(W(o), a.columnWidth), () => function(e) {
				return t.columnStyle ? " " + t.columnStyle(e) : "";
			}(W(c))]), q(e, l);
		}), k(c), q(e, c);
	}), q(e, o), M();
}
// node_modules/@svar-ui/svelte-grid/src/components/print/Grid.svelte
var b2 = /* @__PURE__ */ r("<thead><!></thead>"), x2 = /* @__PURE__ */ r("<i class=\"wxi-drag\"></i>"), S2 = /* @__PURE__ */ r("<span class=\"wx-print-draggable\"><!></span>"), C2 = /* @__PURE__ */ r("<i></i>"), w2 = /* @__PURE__ */ r("<span></span> <!>", 1), T2 = /* @__PURE__ */ r("<span> </span>"), E2 = /* @__PURE__ */ r("<td><!> <!> <!></td>"), e4 = /* @__PURE__ */ r("<tr></tr>"), t4 = /* @__PURE__ */ r("<tfoot><!></tfoot>"), n4 = /* @__PURE__ */ r("<table><!><tbody></tbody><!></table>"), 
// node_modules/@svar-ui/svelte-grid/src/components/print/Print.svelte
r4 = /* @__PURE__ */ new Set([
	"$$slots",
	"$$events",
	"$$legacy",
	"config"
]), i4 = /* @__PURE__ */ r("<div class=\"wx-print-grid-wrapper\"><!></div>"), a4 = /* @__PURE__ */ r("<div></div>"), 
// node_modules/@svar-ui/svelte-grid/src/components/Layout.svelte
o4 = /* @__PURE__ */ r("<div class=\"wx-header-wrapper svelte-i5amn0\"><!></div>"), s4 = /* @__PURE__ */ r("<div class=\"wx-cell wx-collapsed svelte-i5amn0\"></div>"), c4 = /* @__PURE__ */ r("<div role=\"row\" tabindex=\"-1\"></div>"), l4 = /* @__PURE__ */ r("<div><div class=\"wx-table-box svelte-i5amn0\"><div class=\"wx-scroll svelte-i5amn0\"><!> <div class=\"wx-body svelte-i5amn0\"><!> <div class=\"wx-data svelte-i5amn0\"></div></div> <!></div></div></div> <!>", 1);
function u4(e, t) {
	j(t, !0);
	let n = () => Q(x, "$_columns", _), r = () => Q(w, "$_sizes", _), i = () => Q(b, "$dynamic", _), a = () => Q(S, "$data", _), o = () => Q(le, "$_rowHeightFromData", _), s = () => Q(C, "$split", _), c = () => Q(re, "$scrollLeft", _), l = () => Q(ie, "$scrollTop", _), u = () => Q(ee, "$selectedRows", _), d = () => Q(E, "$focusCell", _), f = () => Q(te, "$select", _), p = () => Q(ae, "$tree", _), m = () => Q(se, "$undo", _), h = () => Q(T, "$editor", _), g = () => Q(oe, "$_print", _), [_, v] = id(), y = A("grid-store"), { dynamic: b, _columns: x, flatData: S, split: C, _sizes: w, selectedRows: ee, select: te, editor: T, scroll: ne, scrollLeft: re, scrollTop: ie, tree: ae, focusCell: E, _print: oe, undo: se, reorder: ce, _rowHeightFromData: le } = y.getReactiveState(), ue = /* @__PURE__ */ P(0);
	ld(() => F(ue, function() {
		let e = document.createElement("div");
		e.style.cssText = "position:absolute;left:-1000px;width:100px;padding:0px;margin:0px;min-height:100px;overflow-y:scroll;", document.body.appendChild(e);
		let t = e.offsetWidth - e.clientWidth;
		return document.body.removeChild(e), t;
	}(), !0));
	let de = /* @__PURE__ */ P(0), fe = /* @__PURE__ */ N(() => n().some((e) => !e.hidden && e.flexgrow)), pe = /* @__PURE__ */ N(() => r().rowHeight), me, he = /* @__PURE__ */ P(null), ge = /* @__PURE__ */ P(null), _e = /* @__PURE__ */ N(() => {
		let e = i() ? i().rowCount : a().length;
		if (t.autoRowHeight) return W(xt) + W(rt).d + (e - W(ct)) * W(pe);
		if (!o()) return e * W(pe);
		let n = 0;
		for (let t = 0; t < e; t++) n += a()[t].rowHeight || W(pe);
		return n;
	}), ve = /* @__PURE__ */ N(() => n().reduce((e, t) => (t.hidden || (e += t.width), e), 0)), ye = /* @__PURE__ */ N(() => {
		let e = [], t = 0;
		return s().left && ((e = n().slice(0, s().left).filter((e) => !e.hidden).map((e) => ({ ...e }))).forEach((e) => {
			e.fixed = {
				left: 1,
				leftSize: s().left
			}, e.left = t, t += e.width;
		}), e.length && (e[e.length - 1].fixed.left = -1)), {
			columns: e,
			width: t
		};
	}), D = /* @__PURE__ */ N(() => {
		let e = [], t = 0;
		if (s().right) {
			e = n().slice(s().right * -1).filter((e) => !e.hidden).map((e) => ({ ...e }));
			for (let n = e.length - 1; n >= 0; n--) {
				let r = e[n];
				r.fixed = { right: 1 }, r.right = t, t += r.width;
			}
			e.length && (e[0].fixed = { right: -1 });
		}
		return {
			columns: e,
			width: t
		};
	}), be = /* @__PURE__ */ N(() => {
		let e = n().slice(s().left, n().length - (s().right ?? 0)).filter((e) => !e.hidden);
		return e.forEach((e) => {
			e.fixed = 0;
		}), e;
	}), xe = /* @__PURE__ */ N(() => {
		let e, n, r, i = c(), a = c() + t.clientWidth, o = 0, s = 0, l = 0, u = 0;
		W(be).forEach((e, t) => {
			i > l && (o = t, u = l), l += e.width, a > l && (s = t + 1);
		});
		let d = {
			header: 0,
			footer: 0
		};
		for (let e = s; e >= o; e--) ["header", "footer"].forEach((t) => {
			W(be)[e] && W(be)[e][t].forEach((n) => {
				let r = n.colspan;
				if (r && r > 1) {
					let n = r - (s - e + 1);
					n > 0 && (d[t] = Math.max(d[t], n));
				}
			});
		});
		let f = _t(o, u, "header"), p = _t(o, u, "footer"), m = f.delta, h = f.index, g = p.delta, _ = p.index;
		return W(fe) && W(ve) > t.clientWidth ? e = n = r = [
			...W(ye).columns,
			...W(be),
			...W(D).columns
		] : (e = [
			...W(ye).columns,
			...W(be).slice(o, s + 1),
			...W(D).columns
		], n = [
			...W(ye).columns,
			...W(be).slice(h, s + d.header + 1),
			...W(D).columns
		], r = [
			...W(ye).columns,
			...W(be).slice(_, s + d.footer + 1),
			...W(D).columns
		]), {
			data: e,
			header: n,
			footer: r,
			d: u,
			df: g,
			dh: m
		};
	}), Se = /* @__PURE__ */ N(() => t.header ? r().headerHeight : 0), O = /* @__PURE__ */ N(() => t.footer ? r().footerHeight : 0), Ce = /* @__PURE__ */ N(() => t.clientWidth && t.clientHeight ? W(ve) >= t.clientWidth : !1), we = /* @__PURE__ */ P(!1);
	function Te() {
		F(we, t.clientWidth && t.clientHeight ? W(_e) + W(Se) + W(O) >= t.clientHeight - (W(ve) >= t.clientWidth ? W(ue) : 0) : !1, !0);
	}
	aa(() => {
		W(de), nc(() => requestAnimationFrame(Te));
	}), aa(() => {
		t.clientHeight, nc(Te);
	});
	let Ee = /* @__PURE__ */ N(() => W(fe) && W(ve) <= t.clientWidth ? t.clientWidth - (W(we) ? W(ue) : 0) : W(ve)), et = /* @__PURE__ */ N(() => W(fe) && W(ve) <= t.clientWidth ? t.clientWidth : W(Ee) < t.clientWidth ? W(ve) + (W(we) ? W(ue) : 0) : -1), tt = /* @__PURE__ */ N(() => t.clientHeight - W(Se) - W(O) - (W(Ce) ? W(ue) : 0)), nt = /* @__PURE__ */ N(() => Math.ceil(W(tt) / W(pe)) + 1), rt = /* @__PURE__ */ N(() => {
		let e = 0, n = 0;
		if (t.autoRowHeight) {
			let t = l();
			for (; t > 0;) t -= bt[e] || W(pe), e++;
			n = l() - t;
			for (let t = Math.max(0, e - 2 - 1); t < e; t++) n -= bt[e - t] || W(pe);
			e = Math.max(0, e - 2);
		} else {
			if (o()) {
				let t = 0, r = 0;
				for (let e = 0; e < a().length; e++) {
					let n = a()[e].rowHeight || W(pe);
					if (r + n > l()) {
						t = e;
						break;
					}
					r += n;
				}
				e = Math.max(0, t - 2);
				for (let t = 0; t < e; t++) n += a()[t].rowHeight || W(pe);
				let o = 0, s = 0;
				for (let e = t + 1; e < a().length; e++) {
					let t = a()[e].rowHeight || W(pe);
					if (o++, s + t > W(tt)) break;
					s += t;
				}
				let c = Math.min(i() ? i().rowCount : a().length, t + o + 2);
				return {
					d: n,
					start: e,
					end: c
				};
			}
			e = Math.floor(l() / W(pe)), e = Math.max(0, e - 2), n = e * W(pe);
		}
		let r = Math.min(i() ? i().rowCount : a().length, e + W(nt) + 2);
		return {
			d: n,
			start: e,
			end: r
		};
	}), it = {};
	aa(() => {
		if (i() && (it.start !== W(rt).start || it.end !== W(rt).end)) {
			let { start: e, end: t } = W(rt);
			it = {
				start: e,
				end: t
			}, y.exec("request-data", { row: {
				start: e,
				end: t
			} });
		}
	});
	let at = /* @__PURE__ */ N(() => i() ? a() : a().slice(W(rt).start, W(rt).end)), ot = /* @__PURE__ */ N(() => u().filter((e) => W(at).some((t) => t.id === e))), st = /* @__PURE__ */ N(() => W(rt).start), ct = /* @__PURE__ */ P(void 0);
	function lt() {
		return !!n().find((e) => !!e.draggable);
	}
	let ut, dt, ft = {
		dblclick: (e, t) => {
			let n = {
				id: e,
				column: fd(t, "data-col-id")
			};
			y.exec("open-editor", n);
		},
		click: (e, n) => {
			if (ut) return;
			let r = fd(n, "data-col-id");
			if (d()?.id !== e && y.exec("focus-cell", {
				row: e,
				column: r,
				eventSource: "click"
			}), f() === !1) return;
			let i = t.multiselect && (n.ctrlKey || n.metaKey), a = t.multiselect && n.shiftKey;
			(i || u().length > 1 || !u().includes(e)) && y.exec("select-row", {
				id: e,
				toggle: i,
				range: a
			});
		},
		"toggle-row": (e) => {
			let t = y.getRow(e);
			y.exec(t.open === !1 ? "open-row" : "close-row", { id: e });
		},
		"ignore-click": () => !1
	}, pt = /* @__PURE__ */ N(() => ({
		top: W(Se),
		bottom: W(O),
		left: W(ye).width,
		xScroll: W(Ce),
		yScroll: W(we),
		sense: t.autoRowHeight && W(ge) ? W(ge).offsetHeight : Math.max(r().rowHeight, 40),
		node: me && me.firstElementChild
	}));
	function mt(e, n) {
		let { container: r, sourceNode: i, from: a } = n;
		if (lt() && !i.getAttribute("draggable-data")) return !1;
		F(he, a, !0), p() && y.getRow(W(he)).open && y.exec("close-row", {
			id: W(he),
			nested: !0
		});
		let o = ud(i);
		F(ge, o.cloneNode(!0), !0), W(ge).classList.remove("wx-selected"), W(ge).querySelectorAll("[tabindex]").forEach((e) => e.setAttribute("tabindex", "-1")), r.appendChild(W(ge));
		let s = c() - W(xe).d, l = W(we) ? W(ue) : 0;
		r.style.width = Math.min(t.clientWidth - l, W(fe) && W(ve) <= t.clientWidth ? W(Ee) : W(Ee) - l) + s + "px";
		let u = _v(o);
		n.offset = {
			x: s,
			y: -Math.round(u.height / 2)
		}, dt ||= e.clientY;
	}
	function ht(e, n) {
		let { from: i } = n, a = n.pos, o = _v(me);
		a.x = o.x;
		let s = W(pt).top;
		if (a.y < s) a.y = s;
		else {
			let e = o.height - (W(Ce) && W(ue) > 0 ? W(ue) : Math.round(W(pt).sense / 2)) - W(pt).bottom;
			a.y > e && (a.y = e);
		}
		if (me.contains(n.targetNode)) {
			let o = ud(n.targetNode), c = o && pd(o);
			if (c && c !== i) {
				n.to = c;
				let u = t.autoRowHeight ? W(ge)?.offsetHeight : r().rowHeight;
				if (l() === 0 || a.y > s + u - 1) {
					let t = o.getBoundingClientRect(), n = _v(W(ge)).y > t.y ? -1 : 1, r = n === 1 ? "after" : "before", a = y.getState().flatData, s = Math.abs(a.findIndex((e) => e.id === i) - a.findIndex((e) => e.id === c)), l = s === 1 ? r : r === "before" ? "after" : "before";
					if (s === 1 && (n === -1 && e.clientY > dt || n === 1 && e.clientY < dt)) return;
					dt = e.clientY, y.exec("move-item", {
						id: i,
						target: c,
						mode: l,
						inProgress: !0
					});
				}
			}
			t.onreorder && t.onreorder({
				event: e,
				context: n
			});
		}
		{
			let t = W(pt), { node: r, left: i, top: a, bottom: s, sense: c, xScroll: l, yScroll: u } = t, d = vv(e, r);
			n.scrollState ||= {
				dirX: 0,
				dirY: 0,
				scrollSpeedFactor: 1
			};
			let f = 0, p = 0;
			d.x < i + c ? f = -1 : d.x > o.width - c && (f = 1), d.y < a + Math.round(c / 2) ? p = -1 : d.y > o.height - s - Math.round(c / 2) && (p = 1), (n.scrollState.dirX !== f || n.scrollState.dirY !== p) && (xv(n), n.scrollState.dirX = f, n.scrollState.dirY = p), (l && n.scrollState.dirX !== 0 || u && n.scrollState.dirY !== 0) && function(e, t, n) {
				e.autoScrollTimer ||= setTimeout(() => {
					e.activeAutoScroll = setInterval(Sv, 15, e, t, n);
				}, 250);
			}(n, t, {
				x: n.scrollState.dirX,
				y: n.scrollState.dirY
			});
		}
	}
	function gt(e, t) {
		let { from: n, to: r } = t;
		y.exec("move-item", {
			id: n,
			target: r,
			inProgress: !1
		}), ut = setTimeout(() => {
			ut = 0;
		}, 1), F(he, F(ge, dt = null, !0), !0), xv(t);
	}
	function _t(e, t, n) {
		let r = t, i = e;
		if (W(be).length) {
			let t = W(be).length;
			for (let r = e; r >= 0; r--) W(be)[r][n].forEach((n) => {
				n.colspan > 1 && r > e - n.colspan && r < t && (t = r);
			});
			if (t !== W(be).length && t < e) {
				for (let n = t; n < e; n++) r -= W(be)[n].width;
				i = t;
			}
		}
		return {
			index: i,
			delta: r
		};
	}
	let vt = /* @__PURE__ */ N(() => W(et) > 0 ? `width:${W(et)}px;` : ""), yt, bt = [], xt = /* @__PURE__ */ P(0);
	aa(() => W(at) && t.autoRowHeight && (Ts().then(() => {
		let e = 0, t = W(st);
		Array.from(yt.children).forEach((n, r) => {
			bt[W(st) + r] = n.offsetHeight, e += n.offsetHeight, t++;
		}), F(xt, e, !0), F(ct, t, !0);
	}), void 0)), aa(() => {
		d() && (W(at).some((e) => e.id === d().row) && W(xe).data.some((e) => e.id === d().column && !e.collapsed) || y.exec("focus-cell", { eventSource: "destroy" }));
	});
	let St = /* @__PURE__ */ P(void 0);
	aa(() => {
		if (d() && (!f() || !W(ot).length || W(ot).includes(d().row))) F(St, { ...d() }, !0);
		else if (W(at).length && W(xe).data.length) {
			if (!W(St) || W(ot).length && !W(ot).includes(W(St).row) || W(at).findIndex((e) => e.id === W(St).row) === -1 || W(xe).data.findIndex((e) => e.id === W(St).column && !e.collapsed) === -1) {
				let e = W(ot)[0] || W(at)[0].id, t = W(xe).data.findIndex((e) => !e.collapsed);
				t === -1 ? F(St, null) : F(St, {
					row: e,
					column: W(xe).data[t].id
				}, !0);
			}
		} else F(St, null);
	});
	var Ct = l4(), wt = R(Ct), Tt = L(wt), Et = L(Tt), en = L(Et), tn = (e) => {
		var n = o4(), r = L(n);
		{
			let e = /* @__PURE__ */ N(() => W(tt) - +t.footer);
			r2(r, {
				get contentWidth() {
					return W(Ee);
				},
				get deltaLeft() {
					return W(xe).dh;
				},
				get columns() {
					return W(xe).header;
				},
				get columnStyle() {
					return t.columnStyle;
				},
				get bodyHeight() {
					return W(e);
				}
			});
		}
		k(n), q(e, n);
	};
	Y(en, (e) => {
		t.header && e(tn);
	});
	var nn = B(en, 2), rn = L(nn), an = (e) => {
		(function(e, t) {
			j(t, !0);
			let n = A("grid-store");
			var r = i2(), i = L(r), a = (e) => {
				let r = /* @__PURE__ */ N(() => t.overlay);
				var i = K();
				Tl(R(i), () => W(r), (e, t) => {
					t(e, { onaction: ({ action: e, data: t }) => n.exec(e, t) });
				}), q(e, i);
			}, o = /* @__PURE__ */ N(() => function(e) {
				return typeof e == "function";
			}(t.overlay)), s = (e) => {
				var n = xc();
				V(() => J(n, t.overlay)), q(e, n);
			};
			Y(i, (e) => {
				W(o) ? e(a) : e(s, -1);
			}), k(r), q(e, r), M();
		})(e, { get overlay() {
			return t.overlay;
		} });
	};
	Y(rn, (e) => {
		t.overlay && e(an);
	});
	var on = B(rn, 2);
	vl(on, 23, () => W(at), (e) => e.id, (e, n, r) => {
		let i = /* @__PURE__ */ N(() => u().indexOf(W(n).id) !== -1);
		var a = c4();
		let o;
		vl(a, 21, () => W(xe).data, (e) => e.id, (e, r) => {
			var i = K(), a = R(i), o = (e) => {
				q(e, s4());
			}, s = (e) => {
				(function(e, t) {
					j(t, !0);
					let n = () => Q(o, "$editor", r), [r, i] = id(), a = A("grid-store"), { editor: o } = a.getReactiveState();
					function s(e) {
						u(!1, e ? null : {
							row: n().id,
							column: n().column
						});
					}
					function c() {
						u(!0, {
							row: n().id,
							column: n().column
						});
					}
					function l(e) {
						a.exec("editor", { value: e });
					}
					function u(e, t) {
						a.exec("close-editor", { ignore: e }), t && a.exec("focus-cell", {
							...t,
							eventSource: "click"
						});
					}
					let d = /* @__PURE__ */ N(() => wv(t.column.width, t.column.flexgrow, t.column.fixed, t.column.left, t.column.right)), f = /* @__PURE__ */ N(() => {
						let e = t.column.editor;
						return typeof e == "function" && (e = e(t.row, t.column)), p2[typeof e == "string" ? e : e.type];
					});
					var p = m2();
					Tl(L(p), () => W(f), (e, t) => {
						t(e, {
							get editor() {
								return n();
							},
							onsave: s,
							onapply: l,
							oncancel: c,
							onaction: ({ action: e, data: t }) => a.exec(e, t)
						});
					}), k(p), V(() => {
						lu(p, W(d)), Z(p, "role", t.row.$parent === void 0 ? "cell" : "gridcell"), Z(p, "aria-readonly", t.row.$parent === void 0 ? void 0 : !t.column.editor);
					}), G("click", p, (e) => e.stopPropagation()), G("dblclick", p, (e) => e.stopPropagation()), G("keydown", p, function(e) {
						e.key === "Enter" && n() && (t.column.editor.type === "multiselect" ? l(n().value) : c());
					}), q(e, p), M(), i();
				})(e, {
					get row() {
						return W(n);
					},
					get column() {
						return W(r);
					}
				});
			}, c = (e) => {
				{
					let i = /* @__PURE__ */ N(() => W(St)?.row === W(n).id && W(St)?.column === W(r).id);
					(function(e, t) {
						j(t, !0);
						let n = () => Q(f, "$search", i), r = () => Q(d, "$focusCell", i), [i, a] = id(), o = $(t, "cellStyle", 3, null), s = $(t, "columnStyle", 3, null), c = /* @__PURE__ */ N(() => wv(t.column.width, t.column.flexgrow, t.column.fixed, t.column.left, t.column.right)), l = /* @__PURE__ */ N(() => function(e, n) {
							let r = "wx-cell";
							return r += t.column.fixed ? " " + (t.column.fixed === -1 ? "wx-shadow" : "wx-fixed") : "", r += e ? " " + e(t.column) : "", r += n ? " " + n(t.row, t.column) : "", r += t.column.treetoggle ? " wx-tree-cell" : "";
						}(s(), o())), u = A("grid-store"), { focusCell: d, search: f, reorder: p } = u.getReactiveState(), m = /* @__PURE__ */ N(() => n()?.rows[t.row.id] && n().rows[t.row.id][t.column.id]), h = /* @__PURE__ */ N(() => typeof t.column.draggable == "function" ? t.column.draggable(t.row, t.column) !== !1 : t.column.draggable), g;
						aa(() => {
							r(), t.focusable, nc(() => {
								g && t.focusable && r()?.row === t.row.id && r()?.column === t.column.id && g.focus();
							});
						});
						var _ = ay();
						let v;
						Z(_, "role", "gridcell");
						var y = L(_), b = (e) => {
							var t = K(), n = R(t), r = (e) => {
								q(e, Ev());
							}, i = (e) => {
								q(e, ey());
							};
							Y(n, (e) => {
								W(h) ? e(r) : e(i, -1);
							}), q(e, t);
						};
						Y(y, (e) => {
							Q(p, "$reorder", i) && t.column.draggable && e(b);
						});
						var x = B(y, 2), S = (e) => {
							var n = ny(), r = R(n), i = B(r, 2), a = (e) => {
								var n = ty();
								V(() => X(n, 1, `wx-table-tree-toggle wxi-menu-${t.row.open === !1 ? "right" : "down"}`, "svelte-16nunsy")), q(e, n);
							};
							Y(i, (e) => {
								t.row.$count && e(a);
							}), V(() => lu(r, `margin-left:${t.row.$level * 28}px;`)), q(e, n);
						};
						Y(x, (e) => {
							t.column.treetoggle && e(S);
						});
						var C = B(x, 2), w = (e) => {
							var n = K();
							Tl(R(n), () => t.column.cell, (e, n) => {
								n(e, {
									get api() {
										return u;
									},
									get row() {
										return t.row;
									},
									get column() {
										return t.column;
									},
									onaction: ({ action: e, data: t }) => u.exec(e, t)
								});
							}), q(e, n);
						}, ee = (e) => {
							var n = K();
							wl(R(n), () => t.children), q(e, n);
						}, te = (e) => {
							var r = iy();
							vl(r, 21, () => function(e) {
								let t = RegExp(`(${n().value.trim()})`, "gi");
								return String(e).split(t).map((e) => ({
									text: e,
									highlight: t.test(e)
								}));
							}(o0(t.row, t.column)), dl, (e, t) => {
								let n = () => W(t).text;
								var r = K(), i = R(r), a = (e) => {
									var t = ry(), r = z(t, !0);
									V(() => J(r, n())), q(e, t);
								}, o = (e) => {
									var t = xc();
									V(() => J(t, n())), q(e, t);
								};
								Y(i, (e) => {
									W(t).highlight ? e(a) : e(o, -1);
								}), q(e, r);
							}), k(r), q(e, r);
						}, T = (e) => {
							var n = xc();
							V((e) => J(n, e), [() => o0(t.row, t.column)]), q(e, n);
						};
						Y(C, (e) => {
							t.column.cell ? e(w) : t.children ? e(ee, 1) : W(m) ? e(te, 2) : e(T, -1);
						}), k(_), Cu(_, (e) => g = e, () => g), V((e, n) => {
							v = X(_, 1, ol(W(l)), "svelte-16nunsy", v, {
								"wx-shadow": t.column.fixed && t.column.fixed.left === -1 || t.column.fixed.right === -1,
								"wx-fixed-right": t.column.fixed && t.column.fixed.right
							}), lu(_, W(c)), Z(_, "data-row-id", e), Z(_, "data-col-id", n), Z(_, "tabindex", t.focusable ? "0" : "-1"), Z(_, "aria-colindex", t.column._colindex), Z(_, "aria-readonly", !t.column.editor || void 0);
						}, [() => md(t.row.id), () => md(t.column.id)]), fc("focus", _, function() {
							t.focusable && !r() && u.exec("focus-cell", {
								row: t.row.id,
								column: t.column.id,
								eventSource: "focus"
							});
						}), q(e, _), M(), a();
					})(e, {
						get row() {
							return W(n);
						},
						get column() {
							return W(r);
						},
						get columnStyle() {
							return t.columnStyle;
						},
						get cellStyle() {
							return t.cellStyle;
						},
						get reorder() {
							return ce;
						},
						get focusable() {
							return W(i);
						}
					});
				}
			};
			Y(a, (e) => {
				W(r).collapsed ? e(o) : h()?.id === W(n).id && h().column === W(r).id ? e(s, 1) : e(c, -1);
			}), q(e, i);
		}), k(a), V((e, s, c) => {
			o = X(a, 1, e, "svelte-i5amn0", o, {
				"wx-autoheight": t.autoRowHeight,
				"wx-selected": W(i),
				"wx-inactive": W(he) === W(n).id
			}), Z(a, "data-id", s), Z(a, "data-context-id", c), lu(a, `${t.autoRowHeight ? "min-height" : "height"}:${W(n).rowHeight || W(pe)}px;`), Z(a, "aria-rowindex", W(r)), Z(a, "aria-expanded", W(n).open), Z(a, "aria-level", p() ? W(n).$level + 1 : void 0), Z(a, "aria-selected", p() ? W(i) : void 0);
		}, [
			() => "wx-row" + (t.rowStyle ? " " + t.rowStyle(W(n)) : ""),
			() => md(W(n).id),
			() => md(W(n).id)
		]), q(e, a);
	}), k(on), Cu(on, (e) => yt = e, () => yt), k(nn), su(nn, (e, t) => Ed?.(e, t), () => () => d() && y.exec("focus-cell", { eventSource: "click" })), su(nn, (e, t) => vd?.(e, t), () => ft), ca(() => xu(nn, "clientHeight", (e) => F(de, e)));
	var sn = B(nn, 2), cn = (e) => {
		r2(e, {
			type: "footer",
			get contentWidth() {
				return W(Ee);
			},
			get deltaLeft() {
				return W(xe).df;
			},
			get columns() {
				return W(xe).footer;
			},
			get columnStyle() {
				return t.columnStyle;
			}
		});
	};
	Y(sn, (e) => {
		t.footer && a().length && e(cn);
	}), k(Et), su(Et, (e, t) => pv?.(e, t), () => ({
		scroll: ne,
		scrollLeft: re,
		scrollTop: ie,
		getWidth: () => t.clientWidth - (W(we) ? W(ue) : 0),
		getHeight: () => W(tt),
		getScrollMargin: () => W(ye).width + W(D).width
	})), k(Tt), Cu(Tt, (e) => me = e, () => me), su(Tt, (e, t) => mv?.(e, t), () => t.resize), su(Tt, (e, t) => yv?.(e, t), () => ({
		start: mt,
		move: ht,
		end: gt,
		getReorder: () => Q(ce, "$reorder", _),
		getDraggableInfo: () => ({ hasDraggable: lt() })
	})), su(Tt, (e, t) => fv?.(e, t), () => ({
		keys: t.hotkeys !== !1 && {
			...dv,
			"ctrl+z": m(),
			"ctrl+y": m(),
			...t.hotkeys
		},
		exec: (e) => y.exec("hotkey", e)
	})), k(wt);
	var ln = B(wt, 2), un = (e) => {
		(function(e, t) {
			j(t, !0);
			let n = /* @__PURE__ */ od(t, r4), { _skin: r, _columns: i } = A("grid-store").getState(), a = function(e, t) {
				let n = [], r = [], i = 0, a = e.filter((e) => !e.hidden), o = function(e) {
					let { mode: t, ppi: n, paper: r } = e, { width: i, height: a } = d0[r];
					return function(e, t) {
						return e * t;
					}(t === "portrait" ? i : a, n);
				}(t);
				return a.forEach((e, t) => {
					i + e.width <= o ? (i += e.width, r.push(e)) : (r.length && n.push(r), r = [e], i = e.width), t === a.length - 1 && r.length && n.push(r);
				}), n;
			}(i, t.config), o = /* @__PURE__ */ P(void 0);
			ld(() => {
				let e = document.body;
				e.classList.add("wx-print");
				let n = W(o).cloneNode(!0);
				e.appendChild(n);
				let r = `@media print { @page { size: ${t.config.paper} ${t.config.mode}; }`, i = document.createElement("style");
				i.setAttribute("type", "text/css"), i.setAttribute("media", "print"), document.getElementsByTagName("head")[0].appendChild(i), i.appendChild(document.createTextNode(r)), window.print(), i.remove(), e.classList.remove("wx-print"), n.remove();
			});
			var s = a4();
			vl(s, 21, () => a, dl, (e, t) => {
				var r = i4();
				(function(e, t) {
					j(t, !0);
					let n = A("grid-store"), { flatData: r, _sizes: i } = n.getState(), a = t.header && f0(t.columns, "header", i.headerRowHeights), o = t.footer && f0(t.columns, "footer", i.footerRowHeights);
					function s(e, t) {
						return typeof t.draggable == "function" ? t.draggable(e, t) !== !1 : t.draggable;
					}
					var c = n4();
					let l;
					var u = L(c), d = (e) => {
						var n = b2();
						y2(L(n), {
							get columns() {
								return a;
							},
							type: "header",
							get columnStyle() {
								return t.columnStyle;
							}
						}), k(n), q(e, n);
					};
					Y(u, (e) => {
						t.header && e(d);
					});
					var f = B(u);
					vl(f, 21, () => r, dl, (e, r) => {
						var a = e4();
						vl(a, 21, () => t.columns, (e) => e.id, (e, a) => {
							var o = K(), c = R(o), l = (e) => {
								var o = E2(), c = L(o), l = (e) => {
									var t = S2(), n = L(t), i = (e) => {
										q(e, x2());
									}, o = /* @__PURE__ */ N(() => s(W(r), W(a)));
									Y(n, (e) => {
										W(o) && e(i);
									}), k(t), q(e, t);
								};
								Y(c, (e) => {
									t.reorder && W(a).draggable && e(l);
								});
								var u = B(c, 2), d = (e) => {
									var t = w2(), n = R(t), i = B(n, 2), a = (e) => {
										var t = C2();
										V(() => X(t, 1, `wx-print-grid-tree-toggle wxi-menu-${W(r).open === !1 ? "right" : "down"}`)), q(e, t);
									};
									Y(i, (e) => {
										W(r).$count && e(a);
									}), V(() => lu(n, `margin-left:${W(r).$level * 28}px;`)), q(e, t);
								};
								Y(u, (e) => {
									W(a).treetoggle && e(d);
								});
								var f = B(u, 2), p = (e) => {
									var t = K();
									Tl(R(t), () => W(a).cell, (e, t) => {
										t(e, {
											get api() {
												return n;
											},
											get row() {
												return W(r);
											},
											get column() {
												return W(a);
											}
										});
									}), q(e, t);
								}, m = (e) => {
									var t = T2(), n = z(t, !0);
									V((e) => J(n, e), [() => o0(W(r), W(a))]), q(e, t);
								};
								Y(f, (e) => {
									W(a).cell ? e(p) : e(m, -1);
								}), k(o), V((e, t) => {
									X(o, 1, `wx-print-cell wx-cell ${e ?? ""}`, "svelte-cv008e"), lu(o, t);
								}, [() => function(e, n) {
									let r = "";
									return r += t.columnStyle ? " " + t.columnStyle(n) : "", r += t.cellStyle ? " " + t.cellStyle(e, n) : "";
								}(W(r), W(a)), () => m0(W(a), i.columnWidth)]), q(e, o);
							};
							Y(c, (e) => {
								W(a).collapsed || e(l);
							}), q(e, o);
						}), k(a), V((e) => {
							X(a, 1, e, "svelte-cv008e"), lu(a, `height:${W(r).rowHeight || i.rowHeight}px;`);
						}, [() => "wx-row" + (t.rowStyle ? " " + t.rowStyle(W(r)) : "")]), q(e, a);
					}), k(f);
					var p = B(f), m = (e) => {
						var n = t4();
						y2(L(n), {
							get columns() {
								return o;
							},
							type: "footer",
							get columnStyle() {
								return t.columnStyle;
							}
						}), k(n), q(e, n);
					};
					Y(p, (e) => {
						t.footer && e(m);
					}), k(c), V((e) => l = X(c, 1, "wx-print-grid svelte-cv008e", null, l, { "wx-flex-columns": e }), [() => t.columns.some((e) => e.flexgrow)]), q(e, c), M();
				})(L(r), cd({ get columns() {
					return W(t);
				} }, () => n)), k(r), q(e, r);
			}), k(s), Cu(s, (e) => F(o, e), () => W(o)), V(() => X(s, 1, `wx-${r ?? ""}-theme wx-print-container`)), q(e, s), M();
		})(e, {
			get config() {
				return g();
			},
			get rowStyle() {
				return t.rowStyle;
			},
			get columnStyle() {
				return t.columnStyle;
			},
			get cellStyle() {
				return t.cellStyle;
			},
			get header() {
				return t.header;
			},
			get footer() {
				return t.footer;
			},
			get reorder() {
				return ce;
			}
		});
	};
	Y(ln, (e) => {
		g() && e(un);
	}), V(() => {
		X(wt, 1, `wx-grid ${t.responsiveLevel ? `wx-responsive-${t.responsiveLevel}` : ""}`, "svelte-i5amn0"), lu(wt, `--header-height:${W(Se) ?? ""}px; --footer-height:${W(O) ?? ""}px;--split-left-width:${W(ye).width ?? ""}px;
		--split-right-width:${W(D).width ?? ""}px;`), lu(Tt, W(vt)), Z(Tt, "role", p() ? "treegrid" : "grid"), Z(Tt, "aria-colcount", W(xe).data.length), Z(Tt, "aria-rowcount", W(at).length), Z(Tt, "aria-multiselectable", p() && t.multiselect ? !0 : void 0), lu(Et, `overflow-x:${W(Ce) ? "scroll" : "hidden"};overflow-y:${W(we) ? "scroll" : "hidden"};`), lu(nn, `width:${W(Ee) ?? ""}px;height:${W(_e) ?? ""}px;`), lu(on, `padding-top:${W(rt).d ?? ""}px;padding-left:${W(xe).d ?? ""}px;`);
	}), fc("scroll", Et, function(e) {
		let t = e.target.scrollTop, n = e.target.scrollLeft;
		(t !== l() || n !== c()) && y.exec("scroll-to", {
			top: t,
			left: n
		});
	}), G("mousedown", nn, (e) => function(e) {
		e.shiftKey && e.preventDefault(), me.focus();
	}(e)), q(e, Ct), M(), v();
}
n(["mousedown"]);
// node_modules/@svar-ui/svelte-grid/src/components/Grid.svelte
var d4 = /* @__PURE__ */ new Set(/* @__PURE__ */ "$$slots.$$events.$$legacy.data.columns.rowStyle.columnStyle.cellStyle.selectedRows.select.multiselect.header.footer.dynamic.overlay.reorder.onreorder.autoRowHeight.sizes.split.tree.autoConfig.init.responsive.sortMarks.undo.hotkeys.filterValues".split(".")), 
// node_modules/@svar-ui/svelte-toolbar/src/helpers.js
f4 = {};
function p4(e, t) {
	f4[e] = t;
}
// node_modules/@svar-ui/svelte-toolbar/src/buttons/Separator.svelte
var m4 = /* @__PURE__ */ r("<div>&nbsp;</div>"), 
// node_modules/@svar-ui/svelte-toolbar/src/buttons/Spacer.svelte
h4 = /* @__PURE__ */ r("<div class=\"wx-spacer svelte-i5gjts\"></div>");
// node_modules/@svar-ui/svelte-toolbar/src/components/Group.svelte
n(["click"]);
// node_modules/@svar-ui/svelte-toolbar/src/buttons/Button.svelte
var g4 = /* @__PURE__ */ r("<div class=\"wx-item svelte-1s3wiw0\"><i></i> </div>");
n(["click"]);
// node_modules/@svar-ui/svelte-toolbar/src/buttons/Label.svelte
var _4 = /* @__PURE__ */ r("<div class=\"wx-label svelte-hf53ue\"><!></div>"), v4 = /* @__PURE__ */ r("<div class=\"wx-label svelte-hf53ue\"> </div>"), 
// node_modules/@svar-ui/svelte-toolbar/src/buttons/Icon.svelte
y4 = /* @__PURE__ */ r("<i></i>"), b4 = /* @__PURE__ */ r("<div class=\"wx-item svelte-1ajar0v\"><!> </div>");
n(["click"]);
// node_modules/@svar-ui/svelte-toolbar/src/buttons/Item.svelte
var x4 = /* @__PURE__ */ r("<i></i>"), S4 = /* @__PURE__ */ r("<div><!> </div>");
// node_modules/@svar-ui/svelte-grid/src/index.js
n(["click"]), p4("button", function(e, t) {
	let n = $(t, "text", 3, "");
	var r = K(), i = R(r), a = (e) => {
		var r = g4(), i = L(r), a = B(i);
		k(r), V(() => {
			X(i, 1, `${(t.icon || "wxi-empty") ?? ""} ${(t.css || "") ?? ""}`, "svelte-1s3wiw0"), J(a, ` ${n() ?? ""}`);
		}), G("click", r, function(...e) {
			t.onclick?.apply(this, e);
		}), q(e, r);
	}, o = (e) => {
		hp(e, {
			get icon() {
				return t.icon;
			},
			get type() {
				return t.type;
			},
			get css() {
				return t.css;
			},
			get title() {
				return t.title;
			},
			get text() {
				return n();
			},
			get tooltip() {
				return t.tooltip;
			},
			get disabled() {
				return t.disabled;
			},
			get onclick() {
				return t.onclick;
			}
		});
	};
	Y(i, (e) => {
		t.menu ? e(a) : e(o, -1);
	}), q(e, r);
}), p4("separator", function(e, t) {
	let n = $(t, "menu", 3, !1);
	var r = m4();
	V(() => X(r, 1, `wx-separator${n() ? "-menu" : ""}`, "svelte-1r0dt0v")), q(e, r);
}), p4("spacer", function(e) {
	q(e, h4());
}), p4("label", function(e, t) {
	var n = K(), r = R(n), i = (e) => {
		var n = _4();
		wl(L(n), () => t.children), k(n), q(e, n);
	}, a = (e) => {
		var n = v4(), r = z(n, !0);
		V(() => J(r, t.value || t.text)), q(e, n);
	};
	Y(r, (e) => {
		t.children ? e(i) : e(a, -1);
	}), q(e, n);
}), p4("item", function(e, t) {
	j(t, !0);
	let n = $(t, "id", 3, ""), r = $(t, "text", 3, ""), i = $(t, "css", 3, ""), a = $(t, "icon", 3, "");
	var o = S4(), s = L(o), c = (e) => {
		var t = x4();
		V(() => X(t, 1, ol(a()), "svelte-v98dh1")), q(e, t);
	};
	Y(s, (e) => {
		a() && e(c);
	});
	var l = B(s);
	k(o), V(() => {
		X(o, 1, `wx-label ${i() ?? ""}`, "svelte-v98dh1"), J(l, ` ${r() ?? ""}`);
	}), G("click", o, function() {
		t.onclick && t.onclick({ id: n() });
	}), q(e, o), M();
}), p4("icon", function(e, t) {
	var n = K(), r = R(n), i = (e) => {
		var n = b4(), r = L(n), i = (e) => {
			var n = y4();
			V(() => X(n, 1, `${t.icon ?? ""} ${t.css ?? ""}`, "svelte-1ajar0v")), q(e, n);
		};
		Y(r, (e) => {
			t.icon && e(i);
		});
		var a = B(r);
		k(n), V(() => J(a, ` ${t.text ?? ""}`)), G("click", n, function(...e) {
			t.onclick?.apply(this, e);
		}), q(e, n);
	}, a = (e) => {
		hp(e, {
			get icon() {
				return t.icon;
			},
			get type() {
				return t.type;
			},
			get css() {
				return t.css;
			},
			get disabled() {
				return t.disabled;
			},
			get title() {
				return t.title;
			},
			get tooltip() {
				return t.tooltip;
			},
			get onclick() {
				return t.onclick;
			}
		});
	};
	Y(r, (e) => {
		t.menu ? e(i) : e(a, -1);
	}), q(e, n);
}), gd(fg);
// node_modules/@svar-ui/svelte-filemanager/src/components/Breadcrumbs.svelte
var C4 = /* @__PURE__ */ r("<!> <div class=\"wx-item svelte-74k40v\" data-menu-ignore=\"true\"> </div>", 1), w4 = /* @__PURE__ */ r("<div class=\"wx-breadcrumbs svelte-74k40v\" data-menu-ignore=\"true\"><div class=\"wx-refresh-icon svelte-74k40v\"><!></div> <!></div>");
function T4(e, t) {
	j(t, !0);
	let n = () => Q(s, "$panels", r), [r, i] = id(), a = A("filemanager-store"), o = A("wx-i18n").getGroup("filemanager"), { panels: s } = a.getReactiveState(), c = /* @__PURE__ */ N(() => n()[t.panel]._files), l = /* @__PURE__ */ N(() => n()[t.panel]._crumbs);
	function u(e) {
		let n = p_(e, W(l));
		a.exec("set-path", {
			id: e,
			panel: t.panel,
			...n && { selected: [n] }
		});
	}
	let d = /* @__PURE__ */ P(null);
	aa(() => {
		W(c) && F(d, null);
	});
	var f = w4(), p = L(f), m = L(p);
	{
		let e = /* @__PURE__ */ N(() => !!W(d));
		o1(m, {
			name: "refresh",
			get spin() {
				return W(e);
			},
			onclick: function() {
				F(d, !0), a.exec("request-data", { id: W(l)[W(l).length - 1].id }), setTimeout(() => {
					F(d, null);
				}, 5e3);
			}
		});
	}
	k(p), vl(B(p, 2), 17, () => W(l), dl, (e, t, n) => {
		var r = C4(), i = R(r), a = (e) => {
			o1(e, { name: "angle-right" });
		};
		Y(i, (e) => {
			n && e(a);
		});
		var s = B(i, 2), c = z(s, !0);
		V((e, t) => {
			Z(s, "data-id", e), J(c, t);
		}, [() => md(W(t).id), () => W(t).id == "/" ? o(W(t).name) : W(t).name]), q(e, r);
	}), k(f), su(f, (e, t) => vd?.(e, t), () => ({ click: u })), q(e, f), M(), i();
}
// node_modules/@svar-ui/svelte-filemanager/src/components/Table/NameCell.svelte
var E4 = /* @__PURE__ */ r("<i class=\"wxi-arrow-left svelte-14cwmqn\"></i> <span class=\"wx-name svelte-14cwmqn\"> </span>", 1), e3 = /* @__PURE__ */ r("<img class=\"wx-icon svelte-14cwmqn\" alt=\"\" height=\"24px\" width=\"24px\"/>"), t3 = /* @__PURE__ */ r("<i></i>"), n3 = /* @__PURE__ */ r("<!> <span class=\"wx-name svelte-14cwmqn\"> </span>", 1), r3 = /* @__PURE__ */ r("<div class=\"wx-name-cell svelte-14cwmqn\"><!></div>");
function i3(e, t) {
	j(t, !0);
	let n = A("wx-i18n").getGroup("filemanager"), r = A("filemanager-store").templates.icon(t.row, "small");
	var i = r3(), a = L(i), o = (e) => {
		var t = E4(), r = z(B(R(t), 2), !0);
		V((e) => J(r, e), [() => n("Back to parent folder")]), q(e, t);
	}, s = (e) => {
		var n = n3(), i = R(n), a = (e) => {
			var t = e3();
			V(() => Z(t, "src", r)), q(e, t);
		}, o = (e) => {
			var n = t3();
			V(() => X(n, 1, `wxi-${t.row.type ?? ""}`, "svelte-14cwmqn")), q(e, n);
		};
		Y(i, (e) => {
			r ? e(a) : e(o, -1);
		});
		var s = z(B(i, 2), !0);
		V(() => J(s, t.row.name)), q(e, n);
	};
	Y(a, (e) => {
		t.row.id === "/wx-filemanager-parent-link" ? e(o) : e(s, -1);
	}), k(i), q(e, i), M();
}
// node_modules/@svar-ui/svelte-filemanager/src/components/UploadDropArea.svelte
var a3 = /* @__PURE__ */ r("<div><!></div>");
function o3(e, t) {
	j(t, !0);
	let [n, r] = id(), i = A("filemanager-store"), a = i.getReactiveState().activePanel, o = A(yg), s = {
		selected: () => {
			let e = dd(W(c), "data-panel");
			e && e != Q(a, "$activePanel", n) && i.exec("set-active-panel", { panel: +e });
		},
		dragEnter: () => W(c).classList.toggle("wx-active"),
		dragLeave: () => W(c).classList.toggle("wx-active")
	}, c = /* @__PURE__ */ P(void 0);
	var l = a3();
	X(l, 1, "wx-upload-area svelte-19yjzas", null, {}, { "wx-active": !1 }), wl(L(l), () => t.children ?? p), k(l), Cu(l, (e) => F(c, e), () => W(c)), su(l, (e, t) => o.droparea?.(e, t), () => ({ ...s })), q(e, l), M(), r();
}
// node_modules/@svar-ui/svelte-filemanager/src/components/Table/View.svelte
var s3 = /* @__PURE__ */ r("<div class=\"wx-wrapper svelte-1yptx75\"><!> <div><!></div></div>");
function c3(e, t) {
	j(t, !0);
	let n = () => Q(u, "$panels", r), [r, i] = id(), a = $(t, "active", 3, !1), o = A("filemanager-store"), s = A("wx-i18n"), c = s.getGroup("filemanager"), l = Cf("%d %M %Y", s.getRaw().calendar), { panels: u } = o.getReactiveState(), d = /* @__PURE__ */ N(() => n()[t.panel].selected), f = /* @__PURE__ */ N(() => n()[t.panel].path), p = /* @__PURE__ */ N(() => n()[t.panel]._crumbs), m = /* @__PURE__ */ N(() => n()[t.panel]._sorts), h = /* @__PURE__ */ N(() => n()[t.panel]._selectNavigation), g = /* @__PURE__ */ N(() => n()[t.panel]._files), _ = [
		{
			id: "name",
			header: c("Name"),
			flexgrow: 3,
			sort: !0,
			resize: !0,
			cell: i3
		},
		{
			id: "size",
			header: c("Size"),
			width: 100,
			sort: !0,
			resize: !0,
			template: (e) => typeof e == "number" ? c_(e) : ""
		},
		{
			id: "date",
			header: c("Date"),
			width: 120,
			sort: !0,
			resize: !0,
			template: (e) => e ? l(e) : ""
		}
	], v = null, y = null, b = /* @__PURE__ */ N(() => W(h) ? ["/wx-filemanager-parent-link"] : [...W(d)]);
	function x(e, n) {
		if (n && n.target.className.indexOf("wx-grip") !== -1) return;
		let r = n && (n.ctrlKey || n.metaKey), i = n && n.shiftKey;
		if (e === "/wx-filemanager-parent-link") {
			if (W(d).length && (r || i)) return;
			o.exec("select-file", { type: "navigation" });
			return;
		}
		let a = e === "body" && n ? null : e;
		!v && !y ? o.exec("select-file", {
			id: a,
			toggle: r,
			range: i,
			panel: t.panel
		}) : v = y = null;
	}
	function S(e) {
		if (e === "/wx-filemanager-parent-link") return W(p).length > 1 && o.exec("set-path", {
			id: W(p)[W(p).length - 2].id,
			panel: t.panel,
			selected: [W(p)[W(p).length - 1].id]
		}), void 0;
		let n = W(g).find((t) => t.id === e);
		n && (n.type == "folder" ? o.exec("set-path", {
			id: n.id,
			panel: t.panel
		}) : o.exec("open-file", { id: n.id }));
	}
	function C(e) {
		let n = e.key, r = W(m)[W(f)], i = r ? "asc" : "desc";
		r && r.key === n && (i = r.order === "asc" ? "desc" : "asc"), o.exec("sort-files", {
			key: n,
			order: i,
			panel: t.panel,
			path: W(f)
		});
	}
	function w(e) {
		e.intercept("sort-rows", (e) => (v = !0, C(e), !1)), e.intercept("select-row", () => !1), e.on("resize-column", () => y = !0), e.intercept("hotkey", () => !1);
	}
	let ee = /* @__PURE__ */ N(() => W(f) === "/" ? W(g) : [{
		id: "/wx-filemanager-parent-link",
		name: c("Back to parent folder")
	}, ...W(g)]), te = /* @__PURE__ */ N(() => {
		if (W(ee) && W(m)[W(f)]) {
			let { key: e, order: t } = W(m)[W(f)];
			return { [e]: { order: t } };
		}
	});
	var T = s3(), ne = L(T);
	T4(ne, { get panel() {
		return t.panel;
	} });
	var re = B(ne, 2);
	let ie;
	o3(L(re), {
		children: (e, t) => {
			(function(e, t) {
				j(t, !0);
				let n = $(t, "data", 19, () => []), r = $(t, "columns", 19, () => []), i = $(t, "rowStyle", 3, null), a = $(t, "columnStyle", 3, null), o = $(t, "cellStyle", 3, null), s = $(t, "selectedRows", 19, () => []), c = $(t, "select", 3, !0), l = $(t, "multiselect", 3, !1), u = $(t, "header", 3, !0), d = $(t, "footer", 3, !1), f = $(t, "dynamic", 3, null), p = $(t, "overlay", 3, null), m = $(t, "reorder", 3, !1), h = $(t, "onreorder", 3, null), g = $(t, "autoRowHeight", 3, !1), _ = $(t, "sizes", 19, () => ({})), v = $(t, "split", 19, () => ({ left: 0 })), y = $(t, "tree", 3, !1), b = $(t, "autoConfig", 3, !1), x = $(t, "init", 3, null), S = $(t, "responsive", 3, null), C = $(t, "sortMarks", 19, () => ({})), w = $(t, "undo", 3, !1), ee = $(t, "hotkeys", 3, null), te = $(t, "filterValues", 19, () => ({})), T = /* @__PURE__ */ od(t, d4), ne = /* @__PURE__ */ P(0), re = /* @__PURE__ */ P(0), ie = /* @__PURE__ */ P(null), ae = /* @__PURE__ */ P(null), E = new rv(td), oe = E.in, se = /-/g, ce = new C1((e, t) => {
					let n = "on" + e.replace(se, "");
					T[n] && T[n](t);
				});
				oe.setNext(ce);
				let le = E.getState.bind(E), ue = E.getReactive.bind(E), de = () => ({ data: E }), fe = oe.exec, pe = (e) => ce = ce.setNext(e), me = oe.intercept.bind(oe), he = oe.on.bind(oe), ge = oe.detach.bind(oe), _e = (e) => E.getRow(e), ve = (e) => E.getColumn(e), ye = {
					exec: fe,
					setNext: pe,
					intercept: me,
					on: he,
					detach: ge,
					getRow: _e,
					getColumn: ve,
					getState: le,
					getReactiveState: ue,
					getStores: de
				};
				vt("grid-store", {
					getState: E.getState.bind(E),
					getReactiveState: E.getReactive.bind(E),
					exec: oe.exec.bind(oe),
					getRow: E.getRow.bind(E)
				});
				let D = /* @__PURE__ */ N(() => {
					if (b() && !r().length && n().length) {
						let e = n()[0], t = [];
						for (let n in e) if (n !== "id" && n[0] !== "$") {
							let e = {
								id: n,
								header: n[0].toUpperCase() + n.slice(1)
							};
							typeof b() == "object" && (e = {
								...e,
								...b()
							}), t.push(e);
						}
						return t;
					}
					return W(ae)?.columns ?? r();
				}), be = /* @__PURE__ */ N(() => W(ae)?.sizes ?? _());
				function xe(e) {
					if (F(ne, e.width, !0), F(re, e.height, !0), S()) {
						let e = Object.keys(S()).map(Number).sort((e, t) => e - t).find((e) => W(ne) <= e) ?? null;
						e !== W(ie) && (F(ae, S()[e], !0), F(ie, e, !0));
					}
				}
				let Se = /* @__PURE__ */ N(() => A("wx-theme")), O = !0, Ce = () => {
					E.init({
						data: n(),
						columns: W(D),
						split: v(),
						sizes: W(be),
						selectedRows: s(),
						dynamic: f(),
						tree: y(),
						sortMarks: C(),
						filterValues: te(),
						select: c(),
						undo: w(),
						reorder: m(),
						_skin: W(Se)
					}), O && x() && (x()(ye), O = !1);
				};
				Ce(), aa(Ce);
				var we = {
					getState: le,
					getReactiveState: ue,
					getStores: de,
					exec: fe,
					setNext: pe,
					intercept: me,
					on: he,
					detach: ge,
					getRow: _e,
					getColumn: ve
				};
				return ih(e, {
					get words() {
						return S1;
					},
					optional: !0,
					children: (e, t) => {
						u4(e, {
							get header() {
								return u();
							},
							get footer() {
								return d();
							},
							get overlay() {
								return p();
							},
							get rowStyle() {
								return i();
							},
							get columnStyle() {
								return a();
							},
							get cellStyle() {
								return o();
							},
							get onreorder() {
								return h();
							},
							get multiselect() {
								return l();
							},
							get autoRowHeight() {
								return g();
							},
							get clientWidth() {
								return W(ne);
							},
							get clientHeight() {
								return W(re);
							},
							get responsiveLevel() {
								return W(ie);
							},
							resize: xe,
							get hotkeys() {
								return ee();
							}
						});
					},
					$$slots: { default: !0 }
				}), M(we);
			})(e, {
				init: w,
				get data() {
					return W(ee);
				},
				get columns() {
					return _;
				},
				get selectedRows() {
					return W(b);
				},
				columnStyle: () => "wx-each-cell",
				sizes: {
					rowHeight: 42,
					headerHeight: 42
				},
				get sortMarks() {
					return W(te);
				}
			});
		},
		$$slots: { default: !0 }
	}), k(re), su(re, (e, t) => vd?.(e, t), () => ({
		click: x,
		dblclick: S
	})), k(T), V((e) => {
		Z(re, "data-id", e), ie = X(re, 1, "wx-list svelte-1yptx75", null, ie, { "wx-active": a() });
	}, [() => md("body")]), G("click", T, function(...e) {
		t.onclick?.apply(this, e);
	}), G("contextmenu", T, function(...e) {
		t.oncontextmenu?.apply(this, e);
	}), q(e, T), M(), i();
}
n(["click", "contextmenu"]);
// node_modules/@svar-ui/svelte-filemanager/src/components/Panels.svelte
var l3 = /* @__PURE__ */ r("<div class=\"wx-panels svelte-1l2321i\"><div class=\"wx-item svelte-1l2321i\"><!></div> <div class=\"wx-item svelte-1l2321i\"><!></div></div>");
function u3(e, t) {
	j(t, !1);
	let n = () => Q(o, "$activePanel", r), [r, i] = id(), a = A("filemanager-store"), o = a.getReactiveState().activePanel;
	function s(e) {
		a.exec("set-active-panel", { panel: e });
	}
	wu();
	var c = l3(), l = L(c);
	Z(l, "data-panel", 0);
	var u = L(l);
	{
		let e = /* @__PURE__ */ Et(() => n() == 0);
		c3(u, {
			panel: 0,
			get active() {
				return W(e);
			},
			onclick: () => s(0),
			oncontextmenu: () => s(0)
		});
	}
	k(l);
	var d = B(l, 2);
	Z(d, "data-panel", 1);
	var f = L(d);
	{
		let e = /* @__PURE__ */ Et(() => n() == 1);
		c3(f, {
			panel: 1,
			get active() {
				return W(e);
			},
			onclick: () => s(1),
			oncontextmenu: () => s(1)
		});
	}
	k(d), k(c), V((e) => Z(c, "data-id", e), [() => md("body")]), q(e, c), M(), i();
}
// node_modules/@svar-ui/svelte-filemanager/src/components/Tree/Folder.svelte
var d3 = /* @__PURE__ */ r("<i data-action=\"toggle\"></i>"), f3 = /* @__PURE__ */ r("<span class=\"wx-toggle-placeholder svelte-168913q\"></span>"), p3 = /* @__PURE__ */ r("<li><!> <i></i> <span class=\"wx-name svelte-168913q\"> </span></li> <!>", 1);
function m3(e, t) {
	j(t, !0);
	let [n, r] = id(), { panels: i, activePanel: a } = A("filemanager-store").getReactiveState(), o = /* @__PURE__ */ N(() => Q(i, "$panels", n)[Q(a, "$activePanel", n)].path), s = $(t, "folderIcon", 3, !1), c = $(t, "folder", 19, () => ({})), l = A("wx-i18n").getGroup("filemanager"), u = /* @__PURE__ */ N(() => !!c().data?.find((e) => e.type === "folder")), d = /* @__PURE__ */ N(() => c().id == "/" ? l(c().name) : c().name), f = /* @__PURE__ */ N(() => c().$level > 1 ? (c().$level - 1) * 20 : 0), p = /* @__PURE__ */ N(() => c().open);
	var m = p3(), h = R(m);
	let g;
	var _ = L(h), v = (e) => {
		var t = d3();
		V(() => X(t, 1, `wx-toggle wxi-${W(p) ? "angle-down" : "angle-right"}`, "svelte-168913q")), q(e, t);
	}, y = (e) => {
		q(e, f3());
	};
	Y(_, (e) => {
		W(u) ? e(v) : e(y, -1);
	});
	var b = B(_, 2), x = z(B(b, 2), !0);
	k(h);
	var S = B(h, 2), C = (e) => {
		var t = K();
		vl(R(t), 17, () => c().data, (e) => e.id, (e, t, n, r) => {
			var i = K(), a = R(i), o = (e) => {
				m3(e, { get folder() {
					return W(t);
				} });
			};
			Y(a, (e) => {
				W(t).type === "folder" && e(o);
			}), q(e, i);
		}), q(e, t);
	};
	Y(S, (e) => {
		W(p) && c().data && c().data.length && W(u) && e(C);
	}), V((e) => {
		Z(h, "data-id", e), g = X(h, 1, "wx-folder svelte-168913q", null, g, { "wx-selected": W(o) === c().id }), lu(h, `padding-left: ${W(f) ?? ""}px`), X(b, 1, ol(s() || "wxi-folder"), "svelte-168913q"), J(x, W(d));
	}, [() => md(c().id)]), q(e, m), M(), r();
}
// node_modules/@svar-ui/svelte-filemanager/src/components/Tree/Tree.svelte
var h3 = /* @__PURE__ */ r("<ul class=\"svelte-kf8a4y\"></ul>"), 
// node_modules/@svar-ui/svelte-filemanager/src/components/Drive.svelte
g3 = /* @__PURE__ */ r("<div class=\"wx-drive svelte-1r2do11\"><progress class=\"wx-progress svelte-1r2do11\"></progress> <p class=\"svelte-1r2do11\"> </p></div>"), 
// node_modules/@svar-ui/svelte-filemanager/src/components/UploadButton.svelte
_3 = /* @__PURE__ */ r("<div class=\"wx-upload-button svelte-4vjcng\"><span> </span></div>");
function v3(e, t) {
	j(t, !0);
	let n = A("wx-i18n").getGroup("filemanager"), r = A(yg);
	var i = _3(), a = z(L(i), !0);
	k(i), V((e) => J(a, e), [() => n(t.option.text)]), G("click", i, function() {
		r.open({});
	}), q(e, i), M();
}
n(["click"]);
// node_modules/@svar-ui/svelte-filemanager/src/components/Sidebar.svelte
var y3 = /* @__PURE__ */ r("<div class=\"wx-button svelte-hvtgyl\"><!></div>"), b3 = /* @__PURE__ */ r("<div class=\"wx-wrapper svelte-hvtgyl\"><!> <div class=\"wx-tree svelte-hvtgyl\"><!></div> <!></div>");
function x3(e, t) {
	j(t, !0);
	let n = A("wx-i18n").getGroup("filemanager"), { showPrompt: r } = A("filemanager-modals");
	np.upload = v3;
	function i({ action: e }) {
		e && (e.id === "add-file" ? r({
			item: {
				type: "file",
				size: 0,
				date: /* @__PURE__ */ new Date()
			},
			add: !0
		}) : e.id === "add-folder" && r({
			item: {
				type: "folder",
				date: /* @__PURE__ */ new Date()
			},
			add: !0
		}));
	}
	let a = /* @__PURE__ */ N(() => t.menuOptions("add").map((e) => (e.text = n(e.text), e)));
	var o = b3(), s = L(o), c = (e) => {
		var t = y3();
		(function(e, t) {
			j(t, !0);
			let n = $(t, "at", 3, "bottom"), r = $(t, "css", 3, ""), i = /* @__PURE__ */ P(null);
			function a(e) {
				F(i, null), t.onclick && t.onclick(e);
			}
			var o = { show: function(e) {
				F(i, e.target, !0), e.preventDefault();
			} }, s = gg(), c = R(s);
			wl(L(c), () => t.children ?? p), k(c);
			var l = B(c, 2), u = (e) => {
				eg(e, {
					children: (e, o) => {
						var s = K();
						al(R(s), () => W(i), (e) => {
							dp(e, {
								get css() {
									return r();
								},
								get at() {
									return n();
								},
								get mount() {
									return (o?.()).mount;
								},
								get parent() {
									return W(i);
								},
								get options() {
									return t.options;
								},
								onclick: a
							});
						}), q(e, s);
					},
					$$slots: { default: !0 }
				});
			};
			return Y(l, (e) => {
				W(i) && e(u);
			}), G("click", c, function(e) {
				let t = e.target;
				for (; !t.dataset.menuIgnore;) F(i, t, !0), t = t.parentNode;
			}), q(e, s), M(o);
		})(L(t), {
			get options() {
				return W(a);
			},
			at: "bottom-fit",
			onclick: i,
			children: (e, t) => {
				hp(e, {
					type: "primary block",
					children: (e, t) => {
						Te();
						var r = xc();
						V((e) => J(r, e), [() => n("Add New")]), q(e, r);
					},
					$$slots: { default: !0 }
				});
			},
			$$slots: { default: !0 }
		}), k(t), q(e, t);
	};
	Y(s, (e) => {
		t.readonly || e(c);
	});
	var l = B(s, 2);
	(function(e, t) {
		j(t, !0);
		let n = () => Q(l, "$activePanel", i), r = () => Q(s, "$data", i), [i, a] = id(), o = A("filemanager-store"), { data: s, panels: c, activePanel: l } = o.getReactiveState(), u = /* @__PURE__ */ N(() => Q(c, "$panels", i)[n()]._crumbs);
		function d(e) {
			o.exec("open-tree-folder", {
				id: e,
				mode: !r().byId(e).open
			});
		}
		function f(e) {
			let t = p_(e, W(u));
			o.exec("set-path", {
				id: e,
				panel: n(),
				...t && { selected: [t] }
			});
		}
		let p = /* @__PURE__ */ P(I([]));
		aa(() => F(p, r().byId(0).data, !0));
		var m = h3();
		vl(m, 21, () => W(p), (e) => e.id, (e, t) => {
			var n = K(), r = R(n), i = (e) => {
				m3(e, { get folder() {
					return W(t);
				} });
			};
			Y(r, (e) => {
				W(t).type === "folder" && e(i);
			}), q(e, n);
		}), k(m), su(m, (e, t) => vd?.(e, t), () => ({
			click: f,
			toggle: d
		})), q(e, m), M(), a();
	})(L(l), {}), k(l), function(e, t) {
		j(t, !0);
		let n = () => Q(a, "$drive", r), [r, i] = id(), a = A("filemanager-store").getReactiveState().drive, o = A("wx-i18n").getGroup("filemanager"), s = /* @__PURE__ */ N(() => n() ? n().used : ""), c = /* @__PURE__ */ N(() => n() ? n().total : "");
		var l = K(), u = R(l), d = (e) => {
			var t = g3(), n = L(t), r = z(B(n, 2));
			k(t), V((e, t, i, a) => {
				mu(n, W(s)), Z(n, "max", W(c)), J(r, `${e ?? ""} ${t ?? ""} ${i ?? ""} ${a ?? ""}`);
			}, [
				() => c_(W(s)),
				() => o("of"),
				() => c_(W(c)),
				() => o("used")
			]), q(e, t);
		};
		Y(u, (e) => {
			W(s) && W(c) && e(d);
		}), q(e, l), M(), i();
	}(B(l, 2), {}), k(o), q(e, o), M();
}
// node_modules/@svar-ui/svelte-filemanager/src/components/ui/Search.svelte
var S3 = /* @__PURE__ */ r("<div class=\"wx-search-input svelte-1bvf1zo\"><i></i> <input type=\"text\" class=\"wx-text svelte-1bvf1zo\"/></div>");
n(["click", "input"]);
// node_modules/@svar-ui/svelte-filemanager/src/components/Toolbar.svelte
var C3 = /* @__PURE__ */ r("<div class=\"wx-name svelte-8vy4os\"> </div>"), w3 = /* @__PURE__ */ r("<div class=\"wx-sidebar-icon svelte-8vy4os\"><!></div>"), T3 = /* @__PURE__ */ r("<i class=\"wxi-eye svelte-8vy4os\"></i>"), E3 = /* @__PURE__ */ r("<div class=\"wx-preview-icon svelte-8vy4os\"><!></div>"), e6 = /* @__PURE__ */ r("<div class=\"wx-toolbar svelte-8vy4os\"><div><!> <!></div> <div class=\"wx-right svelte-8vy4os\"><!> <div class=\"wx-modes svelte-8vy4os\"><!></div></div></div>"), 
// node_modules/@svar-ui/svelte-filemanager/src/components/Cards/View.svelte
t6 = /* @__PURE__ */ r("<div class=\"wx-wrapper svelte-21tkns\"><!> <!></div>");
function n6(e, t) {
	j(t, !1);
	let [n, r] = id(), { activePanel: i } = A("filemanager-store").getReactiveState();
	wu();
	var a = t6(), o = L(a);
	T4(o, { get panel() {
		return Q(i, "$activePanel", n);
	} }), o3(B(o, 2), {
		children: (e, t) => {
			i1(e, {});
		},
		$$slots: { default: !0 }
	}), k(a), q(e, a), M(), r();
}
// node_modules/@svar-ui/svelte-filemanager/src/components/Layout.svelte
var r6 = /* @__PURE__ */ r("<div class=\"wx-info-narrow svelte-5hbdnf\"><!></div>"), i6 = /* @__PURE__ */ r("<div class=\"wx-info svelte-5hbdnf\"><!></div>"), a6 = /* @__PURE__ */ r("<div><!></div> <div class=\"wx-content svelte-5hbdnf\"><div><!></div> <!></div>", 1), o6 = /* @__PURE__ */ r("<div><!></div> <!>", 1), s6 = /* @__PURE__ */ r("<div class=\"wx-content-wrapper wx-flex svelte-5hbdnf\"><!></div>"), c6 = /* @__PURE__ */ r("<!> <!>", 1), l6 = /* @__PURE__ */ r("<div class=\"wx-filemanager wx-flex svelte-5hbdnf\"><!></div>"), 
// node_modules/@svar-ui/filemanager-locales/locales/en.js
u6 = { filemanager: {
	"My files": "My files",
	"Add New": "Add New",
	Ok: "Ok",
	Cancel: "Cancel",
	"Delete files": "Delete Files",
	Files: "Files",
	Folder: "Folder",
	"Back to parent folder": "Back to parent folder",
	Information: "Information",
	Found: "Found",
	"Are you sure you want to delete these items:": "Are you sure you want to delete these items:",
	"Enter file name": "Enter file name",
	"Enter folder name": "Enter folder name",
	Result: "Result",
	Search: "Search",
	"Search results in": "Search results in",
	"Add new file": "Add new file",
	"Add new folder": "Add new folder",
	"Upload file": "Upload file",
	Size: "Size",
	Name: "Name",
	Type: "Type",
	Date: "Date",
	Rename: "Rename",
	Cut: "Cut",
	Delete: "Delete",
	Copy: "Copy",
	Paste: "Paste",
	Download: "Download",
	Count: "Count",
	folder: "folder",
	folders: "folders",
	file: "file",
	files: "files",
	"Multiple files": "Multiple files",
	multiple: "multiple",
	Preview: "Preview",
	of: "of",
	used: "used",
	"Select file or folder to view details": "Select file or folder to view details",
	"Looks like nothing is here": "Looks like nothing is here",
	"Unknown file": "Unknown file",
	"A miniature file preview": "A miniature file preview"
} };
(/* @__PURE__ */ new Date()).valueOf();
var d6 = class {
	constructor(e) {
		this._nextHandler = null, this._dispatch = e, this.exec = this.exec.bind(this);
	}
	async exec(e, t) {
		return this._dispatch(e, t), this._nextHandler && await this._nextHandler.exec(e, t), t;
	}
	setNext(e) {
		return this._nextHandler = e;
	}
}, 
// node_modules/@svar-ui/svelte-filemanager/src/components/Modals.svelte
f6 = /* @__PURE__ */ r("<li class=\"svelte-1s98har\"> </li>"), p6 = /* @__PURE__ */ r("<ul class=\"wx-list svelte-1s98har\"></ul>"), m6 = /* @__PURE__ */ r("<!> <!> <!>", 1), 
// node_modules/@svar-ui/svelte-filemanager/src/icons.js
h6 = {
	"7z": !0,
	rar: !0,
	zip: !0,
	css: !0,
	html: !0,
	js: !0,
	php: !0,
	md: !0,
	xml: !0,
	sql: !0,
	aif: !0,
	mid: !0,
	mp3: !0,
	waw: !0,
	wma: !0,
	doc: !0,
	docx: !0,
	txt: !0,
	avi: !0,
	mov: !0,
	mp4: !0,
	mpeg: !0,
	mpg: !0,
	pdf: !0,
	xls: !0,
	xlsx: !0,
	gif: !0,
	jpg: !0,
	jpeg: !0,
	png: !0,
	psd: !0,
	tiff: !0,
	svg: !0,
	folder: !0,
	file: !0,
	multiple: !0,
	search: !0,
	none: !0
}, 
// node_modules/@svar-ui/svelte-filemanager/src/components/Filemanager.svelte
g6 = /* @__PURE__ */ new Set([
	"$$slots",
	"$$events",
	"$$legacy",
	"data",
	"mode",
	"drive",
	"preview",
	"panels",
	"activePanel",
	"readonly",
	"menuOptions",
	"extraInfo",
	"init",
	"icons",
	"previews"
]);
// node_modules/@svar-ui/svelte-filemanager/src/index.js
gd(fg);
// src/fr.js
var _6 = { filemanager: {
	"My files": "Archives",
	"Add New": "Ajouter",
	Ok: "OK",
	Cancel: "Annuler",
	"Delete files": "Supprimer",
	Files: "Fichiers",
	Folder: "Dossier",
	"Back to parent folder": "Dossier parent",
	Information: "Informations",
	Found: "Trouvé",
	"Are you sure you want to delete these items:": "Supprimer ces éléments ?",
	"Enter file name": "Nom du document",
	"Enter folder name": "Nom du dossier",
	Result: "Résultat",
	Search: "Rechercher",
	"Search results in": "Résultats dans",
	"Add new file": "Nouveau document",
	"Add new folder": "Nouveau dossier",
	"Upload file": "Importer un fichier",
	Size: "Taille",
	Name: "Nom",
	Type: "Type",
	Date: "Date",
	Rename: "Renommer",
	Cut: "Couper",
	Delete: "Supprimer",
	Copy: "Copier",
	Paste: "Coller",
	Download: "Télécharger",
	Count: "Nombre",
	folder: "dossier",
	folders: "dossiers",
	file: "fichier",
	files: "fichiers",
	"Multiple files": "Plusieurs fichiers",
	multiple: "plusieurs",
	Preview: "Aperçu",
	of: "sur",
	used: "utilisés",
	"Select file or folder to view details": "Choisissez un document",
	"Looks like nothing is here": "Ce dossier est vide",
	"Unknown file": "Document",
	"A miniature file preview": "Aperçu"
} }, v6 = [
	"janv.",
	"févr.",
	"mars",
	"avr.",
	"mai",
	"juin",
	"juil.",
	"août",
	"sept.",
	"oct.",
	"nov.",
	"déc."
], 
// src/Explorateur.svelte
y6 = /* @__PURE__ */ r("<div class=\"zone\"><!></div>");
function b6(e, t) {
	j(t, !0);
	let n = /* @__PURE__ */ P(t.donnees), r = /* @__PURE__ */ P(t.donnees.chemin ?? "/"), i, a = () => {
		let e = i.getState();
		return e.panels[e.activePanel].path;
	}, o = (() => {
		try {
			return localStorage.getItem("explorateur-mode");
		} catch {
			return null;
		}
	})() ?? (innerWidth < 768 ? "cards" : "table");
	function s(e) {
		i = e;
		let t = (e, t) => i.intercept(e, (e) => (t(e), !1));
		t("create-file", (e) => W(n).actions.ajouter(e.file, e.parent)), t("rename-file", (e) => W(n).actions.renommer(e.id, e.name)), t("move-files", (e) => W(n).actions.deplacer(e.ids, e.target)), t("delete-files", (e) => W(n).actions.supprimer(e.ids)), t("copy-files", (e) => W(n).actions.deplacer(e.ids, e.target)), t("download-file", (e) => W(n).actions.telecharger(e.id)), t("open-file", (e) => W(n).actions.ouvrir(e.id)), i.on("set-mode", (e) => {
			try {
				localStorage.setItem("explorateur-mode", e.mode);
			} catch {}
		});
	}
	function c(e) {
		if (!matchMedia("(pointer: coarse)").matches) return;
		let t = (e) => {
			let t = e.target.closest(".wx-item[data-id], .wx-row[data-id]");
			if (!t || e.target.closest(".wx-more")) return;
			let r = t.dataset.id.replace(/^:/, "");
			i.getFile(r)?.type === "folder" ? i.exec("set-path", { id: r }) : W(n).actions.ouvrir(r);
		};
		return e.addEventListener("click", t), { destroy: () => e.removeEventListener("click", t) };
	}
	function l(e, t) {
		let r = __(e).filter((e) => e.id !== "copy" && e.id !== "add-file");
		if (e !== "file" || !t) return r;
		let i = (e, r, i) => ({
			id: e,
			text: r,
			icon: i,
			handler: () => W(n).actions[e](t.id)
		});
		return [
			i("ouvrir", "Ouvrir", "wxi-eye"),
			i("modifier", "Modifier", "wxi-edit"),
			...r.filter((e) => e.id !== "paste")
		];
	}
	var u = {
		chemin: a,
		maj: function(e) {
			F(r, a()), F(n, e);
		}
	};
	return (
	// node_modules/@svar-ui/svelte-filemanager/src/themes/Willow.svelte
	function(e, t) {
		let n = $(t, "fonts", 3, !0);
		var r = K(), i = R(r), a = (e) => {
			rg(e, {
				get fonts() {
					return n();
				},
				children: (e, n) => {
					var r = K();
					wl(R(r), () => t.children), q(e, r);
				},
				$$slots: { default: !0 }
			});
		}, o = (e) => {
			rg(e, { get fonts() {
				return n();
			} });
		};
		Y(i, (e) => {
			t.children ? e(a) : e(o, -1);
		}), q(e, r);
	})(e, {
		fonts: !1,
		children: (e, t) => {
			{
				let t = /* @__PURE__ */ N(() => ({
					...wp,
					..._6,
					calendar: {
						...wp.calendar,
						monthShort: v6
					}
				}));
				ih(e, {
					get words() {
						return W(t);
					},
					children: (e, t) => {
						var i = y6(), a = L(i);
						{
							let e = /* @__PURE__ */ N(() => [{ path: W(r) }, { path: "/" }]);
							(function(e, t) {
								j(t, !0);
								let n = $(t, "data", 19, () => []), r = $(t, "mode", 3, "cards"), i = $(t, "drive", 3, null), a = $(t, "preview", 3, !1), o = $(t, "panels", 19, () => []), s = $(t, "activePanel", 3, 0), c = $(t, "readonly", 3, !1), l = $(t, "menuOptions", 3, __), u = $(t, "extraInfo", 3, null), d = $(t, "init", 3, null), f = $(t, "icons", 3, function(e, t) {
									let { type: n, ext: r } = e, i;
									return n !== "folder" && (i = n && n !== "file" && h6[n] ? n : r ? h6[r] ? r : "file" : "unknown", `https://cdn.svar.dev/icons/filemanager/vivid/${t}/${i}.svg`);
								}), m = $(t, "previews", 3, null), h = /* @__PURE__ */ od(t, g6), g = new g_(), _ = g.in, v = /-/g, y = new d6((e, t) => {
									let n = "on" + e.replace(v, "");
									h[n] && h[n](t);
								});
								_.setNext(y);
								let b = g.getState.bind(g), x = g.getReactive.bind(g), S = () => ({ data: g }), C = _.exec, w = (e) => y = y.setNext(e), ee = _.intercept.bind(_), te = _.on.bind(_), T = _.detach.bind(_), ne = (e) => g.getFile(e), re = (e) => g.serialize(e), ie = {
									getState: b,
									getReactiveState: x,
									getStores: S,
									exec: C,
									setNext: w,
									intercept: ee,
									on: te,
									detach: T,
									getFile: ne,
									serialize: re
								}, ae = () => null;
								vt("filemanager-store", {
									getReactiveState: g.getReactive.bind(g),
									exec: _.exec.bind(_),
									templates: {
										preview: m() || ae,
										icon: f() == "simple" ? ae : f()
									},
									getFile: g.getFile.bind(g)
								});
								let E = !0, oe = () => {
									g.init({
										data: n(),
										mode: r(),
										drive: i(),
										preview: a(),
										panels: o(),
										activePanel: s()
									}), E && d() && (d()(ie), E = !1);
								};
								oe(), aa(oe);
								var se = {
									getState: b,
									getReactiveState: x,
									getStores: S,
									exec: C,
									setNext: w,
									intercept: ee,
									on: te,
									detach: T,
									getFile: ne,
									serialize: re
								};
								return ih(e, {
									get words() {
										return u6;
									},
									optional: !0,
									children: (e, t) => {
										(function(e, t) {
											j(t, !0);
											let [n, r] = id(), i = A("wx-i18n").getGroup("filemanager"), a = A("filemanager-store"), { panels: o, activePanel: s } = a.getReactiveState(), c = /* @__PURE__ */ N(() => Q(o, "$rPanels", n)[Q(s, "$rActivePanel", n)].path), l = /* @__PURE__ */ P(null), u = /* @__PURE__ */ P(null), d = /* @__PURE__ */ P(""), f = /* @__PURE__ */ P(""), m = /* @__PURE__ */ P(!1);
											function h() {
												let e = W(d).trim();
												e ? (W(l).add ? a.exec("create-file", {
													file: {
														...W(l).item,
														name: e
													},
													parent: W(c)
												}) : W(f) !== e && a.exec("rename-file", {
													id: W(l).item.id,
													name: e
												}), g()) : F(m, !0);
											}
											function g() {
												F(l, F(m, null), !0), F(f, F(d, ""), !0);
											}
											function _() {
												a.exec("delete-files", { ids: W(u).selected }), F(u, null);
											}
											vt("filemanager-modals", {
												showPrompt(e) {
													F(f, F(d, e.item.name || (e.item.type === "folder" ? i("New folder") : `${i("New file")}.txt`), !0), !0), F(l, { ...e }, !0);
												},
												showConfirm(e) {
													F(u, { ...e }, !0);
												}
											});
											var v = m6(), y = R(v);
											(function(e, t) {
												j(t, !0);
												let n = /* @__PURE__ */ P(null), r = /* @__PURE__ */ P(I([]));
												vt("wx-helpers", {
													showNotice: function(e) {
														e = { ...e }, e.id = e.id || gf(), e.remove = () => F(r, W(r).filter((t) => t.id !== e.id), !0), e.expire != -1 && setTimeout(e.remove, e.expire || 5100), F(r, [...W(r), e], !0);
													},
													showModal: function(e) {
														return F(n, { ...e }, !0), new Promise((e, t) => {
															W(n).resolve = (t) => {
																F(n, null), e(t);
															}, W(n).reject = (e) => {
																F(n, null), t(e);
															};
														});
													}
												});
												var i = Th(), a = R(i);
												wl(a, () => t.children ?? p);
												var o = B(a, 2), s = (e) => {
													wh(e, {
														get title() {
															return W(n).title;
														},
														get buttons() {
															return W(n).buttons;
														},
														get onconfirm() {
															return W(n).resolve;
														},
														get oncancel() {
															return W(n).reject;
														},
														children: (e, t) => {
															Te();
															var r = xc();
															V(() => J(r, W(n).message)), q(e, r);
														},
														$$slots: { default: !0 }
													});
												};
												Y(o, (e) => {
													W(n) && e(s);
												}), function(e, t) {
													let n = $(t, "data", 19, () => []);
													var r = yh();
													vl(r, 21, n, (e) => e.id, (e, t) => {
														(function(e, t) {
															j(t, !0);
															let n = $(t, "notice", 19, () => ({}));
															var r = vh(), i = L(r), a = z(i, !0), o = z(B(i, 2));
															k(r), V(() => {
																X(r, 1, `wx-notice wx-${(n().type ? n().type : "") ?? ""}`, "svelte-1an2ktv"), J(a, n().text);
															}), G("click", o, function() {
																n().remove && n().remove();
															}), au(3, r, () => _h), q(e, r), M();
														})(e, { get notice() {
															return W(t);
														} });
													}), k(r), q(e, r);
												}(B(o, 2), { get data() {
													return W(r);
												} }), q(e, i), M();
											})(y, {
												children: (e, n) => {
													var r = K();
													wl(R(r), () => t.children ?? p), q(e, r);
												},
												$$slots: { default: !0 }
											});
											var b = B(y, 2), x = (e) => {
												{
													let t = /* @__PURE__ */ N(() => i(`Enter ${W(l).item.type} name`));
													wh(e, {
														get title() {
															return W(t);
														},
														onconfirm: h,
														oncancel: g,
														children: (e, t) => {
															fm(e, {
																get error() {
																	return W(m);
																},
																select: !0,
																focus: !0,
																get value() {
																	return W(d);
																},
																set value(e) {
																	F(d, e, !0);
																}
															});
														},
														$$slots: { default: !0 }
													});
												}
											};
											Y(b, (e) => {
												W(l) && e(x);
											});
											var S = B(b, 2), C = (e) => {
												{
													let t = /* @__PURE__ */ N(() => i("Are you sure you want to delete these items:"));
													wh(e, {
														get title() {
															return W(t);
														},
														onconfirm: _,
														oncancel: () => F(u, null),
														children: (e, t) => {
															var n = K(), r = R(n), i = (e) => {
																var t = p6();
																vl(t, 21, () => W(u).selected, dl, (e, t) => {
																	var n = f6(), r = z(n, !0);
																	V(() => J(r, W(t))), q(e, n);
																}), k(t), q(e, t);
															};
															Y(r, (e) => {
																W(u).selected && e(i);
															}), q(e, n);
														},
														$$slots: { default: !0 }
													});
												}
											};
											Y(S, (e) => {
												W(u) && e(C);
											}), q(e, v), M(), r();
										})(e, {
											children: (e, t) => {
												(function(e, t) {
													j(t, !0);
													let n = () => Q(C, "$rPanels", o), r = () => Q(S, "$rActivePanel", o), i = () => Q(b, "$rMode", o), a = () => Q(x, "$rPreview", o), [o, s] = id(), c = $(t, "readonly", 3, !1), l = /* @__PURE__ */ P(void 0), u = /* @__PURE__ */ P(void 0), d = /* @__PURE__ */ P(!1);
													function f(e) {
														new ResizeObserver((e) => {
															F(u, e[0].borderBoxSize[0].inlineSize < 768);
														}).observe(e);
													}
													function m() {
														F(d, !W(d));
													}
													function h(e) {
														W(u) && fd(e) !== "toggle-tree" && F(d, !1);
													}
													let g = A("filemanager-store"), { showPrompt: _, showConfirm: v } = A("filemanager-modals"), y = A("wx-i18n").getGroup("filemanager"), { mode: b, preview: x, activePanel: S, panels: C } = g.getReactiveState(), w = /* @__PURE__ */ N(() => n()[r()].selected), ee = /* @__PURE__ */ N(() => n()[r()].path), te = /* @__PURE__ */ P(I([])), T = {
														icon: "wxi-eye",
														text: "Preview",
														id: "preview"
													};
													function ne(e) {
														let n = W(u) ? [T] : [];
														return e === "file" && (n = [...n, ...t.menuOptions().filter((e) => e.id === "download")]), n;
													}
													function re(e, n) {
														let r = e ? g.getFile(e) : null, a = n.target.closest(".tree-item.folder"), o;
														if (c()) o = ne(r?.type);
														else {
															if (e === "body") o = t.menuOptions(e);
															else if (r) {
																if (!a && W(w).length > 1) o = W(u) ? [T, ...t.menuOptions("multiselect")] : t.menuOptions("multiselect");
																else if (e === "/") o = t.menuOptions("folder", r).filter((e) => e.id === "paste");
																else {
																	let e = t.menuOptions(r.type, r);
																	e && (o = W(u) ? [T, ...e] : e);
																}
															}
															i() === "search" && (o = o?.filter((e) => e.id !== "paste"));
														}
														if (!r?.id || W(w).length && W(w).some((e) => e === r.id) || a || g.exec("select-file", { id: r.id }), o?.length) return o.forEach((e) => {
															a && (e.hotkey = ""), e.text &&= y(e.text), e.hotkey && (e.subtext = e.hotkey);
														}), F(te, o, !0), r || {};
													}
													let ie = null;
													function ae(e) {
														let { action: t, context: n } = e;
														t && E(t.id, n, !t.hotkey);
													}
													function E(e, t, n) {
														let r = n ? [t.id] : W(w);
														switch (e) {
															case "download":
																g.exec("download-file", { id: t.id });
																break;
															case "copy":
															case "move":
																ie = {
																	action: e,
																	ids: r
																};
																break;
															case "paste":
																ie && g.exec(ie.action === "copy" ? "copy-files" : "move-files", {
																	ids: ie.ids,
																	target: t?.type === "folder" ? t.id : W(ee)
																});
																break;
															case "rename":
																_({ item: t });
																break;
															case "delete":
																v({ selected: r });
																break;
															case "preview": g.exec("show-preview", { mode: !a() });
														}
													}
													function oe() {
														return n()[r()];
													}
													async function se(e) {
														await Ts();
														let { name: t, size: n } = e.file;
														g.exec("create-file", {
															file: {
																name: t,
																size: n,
																date: /* @__PURE__ */ new Date(),
																file: e.file
															},
															parent: W(ee)
														});
													}
													var ce = l6(), le = L(ce), ue = (e) => {
														var n = r6();
														x1(L(n), {
															get narrowMode() {
																return W(u);
															},
															get extraInfo() {
																return t.extraInfo;
															}
														}), k(n), q(e, n);
													}, de = (e) => {
														var n = c6(), o = R(n);
														(function(e, t) {
															j(t, !0);
															let n = () => Q(l, "$info", i), r = () => Q(c, "$mode", i), [i, a] = id(), o = $(t, "narrowMode", 3, !1), s = A("filemanager-store"), { mode: c, preview: l, search: u } = s.getReactiveState(), d = A("wx-i18n").getGroup("filemanager"), f = [
																{
																	icon: "wxi-view-sequential",
																	id: "table"
																},
																{
																	icon: "wxi-view-grid",
																	id: "cards"
																},
																{
																	icon: "wxi-view-column",
																	id: "panels"
																}
															];
															function p(e) {
																e.preventDefault(), s.exec("show-preview", { mode: !n() });
															}
															var m = e6(), h = L(m), g = L(h), _ = (e) => {
																var t = C3(), n = z(t, !0);
																V((e) => J(n, e), [() => d("Files")]), q(e, t);
															}, v = (e) => {
																var n = w3();
																o1(L(n), {
																	onclick: () => t.onshowtree && t.onshowtree(),
																	name: "subtask"
																}), k(n), V((e) => Z(n, "data-id", e), [() => md("toggle-tree")]), q(e, n);
															};
															Y(g, (e) => {
																o() ? r() != "panels" && r() != "search" && e(v, 1) : e(_);
															}), function(e, t) {
																j(t, !0);
																let n = $(t, "value", 7, ""), r = A("wx-i18n").getGroup("filemanager"), i = null, a = /* @__PURE__ */ N(() => n() === "" ? "wxi-search" : "wxi-close");
																var o = S3(), s = L(o), c = B(s, 2);
																pu(c), Cu(c, (e) => i = e, () => i), k(o), V((e) => {
																	X(s, 1, `wx-icon ${W(a) ?? ""}`, "svelte-1bvf1zo"), mu(c, n()), Z(c, "placeholder", e);
																}, [() => r("Search")]), G("click", s, function() {
																	n(""), i.focus(), t.onsearch && t.onsearch({ value: n() });
																}), G("input", c, function(e) {
																	n(e.target.value), t.onsearch && t.onsearch({ value: n() });
																}), q(e, o), M();
															}(B(g, 2), {
																onsearch: function(e) {
																	s.exec("filter-files", { text: e.value });
																},
																get value() {
																	return Q(u, "$searchValue", i);
																}
															}), k(h);
															var y = B(h, 2), b = L(y), x = (e) => {
																var t = E3();
																(
																// node_modules/@svar-ui/svelte-core/src/components/TwoState.svelte
																function(e, t) {
																	j(t, !0);
																	let n = $(t, "value", 7, !1), r = $(t, "type", 3, ""), i = $(t, "icon", 3, ""), a = $(t, "disabled", 3, !1), o = $(t, "iconActive", 3, ""), s = $(t, "title", 3, ""), c = $(t, "css", 3, ""), l = $(t, "text", 3, ""), u = $(t, "textActive", 3, ""), d = /* @__PURE__ */ N(() => (n() ? "pressed" : "") + (r() ? " " + r() : ""));
																	function f(e) {
																		let r = !n();
																		t.onclick && t.onclick(e), e.defaultPrevented || (n(r), t.onchange && t.onchange({ value: n() }));
																	}
																	var p = K(), m = R(p), h = (e) => {
																		{
																			let r = /* @__PURE__ */ N(() => n() && u() || l()), p = /* @__PURE__ */ N(() => n() && o() || i());
																			hp(e, {
																				get title() {
																					return s();
																				},
																				get tooltip() {
																					return t.tooltip;
																				},
																				get text() {
																					return W(r);
																				},
																				get css() {
																					return c();
																				},
																				get type() {
																					return W(d);
																				},
																				get icon() {
																					return W(p);
																				},
																				onclick: f,
																				get disabled() {
																					return a();
																				},
																				children: (e, n) => {
																					var r = K();
																					wl(R(r), () => t.active), q(e, r);
																				},
																				$$slots: { default: !0 }
																			});
																		}
																	}, g = (e) => {
																		{
																			let r = /* @__PURE__ */ N(() => n() && u() || l()), p = /* @__PURE__ */ N(() => n() && o() || i());
																			hp(e, {
																				get title() {
																					return s();
																				},
																				get tooltip() {
																					return t.tooltip;
																				},
																				get text() {
																					return W(r);
																				},
																				get css() {
																					return c();
																				},
																				get type() {
																					return W(d);
																				},
																				get icon() {
																					return W(p);
																				},
																				onclick: f,
																				get disabled() {
																					return a();
																				},
																				children: (e, n) => {
																					var r = K();
																					wl(R(r), () => t.children), q(e, r);
																				},
																				$$slots: { default: !0 }
																			});
																		}
																	}, _ = (e) => {
																		{
																			let r = /* @__PURE__ */ N(() => n() && u() || l()), p = /* @__PURE__ */ N(() => n() && o() || i());
																			hp(e, {
																				get title() {
																					return s();
																				},
																				get tooltip() {
																					return t.tooltip;
																				},
																				get text() {
																					return W(r);
																				},
																				get css() {
																					return c();
																				},
																				get type() {
																					return W(d);
																				},
																				get icon() {
																					return W(p);
																				},
																				onclick: f,
																				get disabled() {
																					return a();
																				}
																			});
																		}
																	};
																	Y(m, (e) => {
																		n() && t.active ? e(h) : t.children ? e(g, 1) : e(_, -1);
																	}), q(e, p), M();
																})(L(t), {
																	onclick: p,
																	get value() {
																		return n();
																	},
																	children: (e, t) => {
																		q(e, T3());
																	},
																	$$slots: { default: !0 }
																}), k(t), q(e, t);
															};
															Y(b, (e) => {
																o() || e(x);
															});
															var S = B(b, 2);
															(function(e, t) {
																j(t, !0);
																let n = $(t, "options", 19, () => []), r = $(t, "value", 15, ""), i = $(t, "css", 3, "");
																var a = hh();
																vl(a, 21, n, (e) => e.id, (e, n) => {
																	var i = mh();
																	let a;
																	var o = L(i), s = (e) => {
																		var r = K();
																		wl(R(r), () => t.children, () => ({ option: W(n) })), q(e, r);
																	}, c = (e) => {
																		var t = ph(), r = R(t), i = (e) => {
																			var t = dh();
																			V(() => X(t, 1, `wx-icon ${W(n).icon ?? ""} ${W(n).label ? "" : "wx-only"}`, "svelte-u999f3")), q(e, t);
																		};
																		Y(r, (e) => {
																			W(n).icon && e(i);
																		});
																		var a = B(r, 2), o = (e) => {
																			var t = fh(), r = z(t, !0);
																			V(() => J(r, W(n).label)), q(e, t);
																		};
																		Y(a, (e) => {
																			W(n).label && e(o);
																		}), q(e, t);
																	};
																	Y(o, (e) => {
																		t.children ? e(s) : e(c, -1);
																	}), k(i), V(() => {
																		Z(i, "css", W(n).css), Z(i, "title", W(n).title), Z(i, "data-tooltip-text", W(n).tooltip), a = X(i, 1, "svelte-u999f3", null, a, { "wx-selected": W(n).id == r() });
																	}), G("click", i, () => function(e) {
																		r(e), t.onchange && t.onchange({ value: r() });
																	}(W(n).id)), q(e, i);
																}), k(a), V(() => X(a, 1, `wx-segmented ${i()}`, "svelte-u999f3")), q(e, a), M();
															})(L(S), {
																get value() {
																	return r();
																},
																get options() {
																	return f;
																},
																onchange: function({ value: e }) {
																	s.exec("set-mode", { mode: e });
																}
															}), k(S), k(y), k(m), V(() => X(h, 1, `wx-left ${o() ? "wx-left-narrow" : ""}`, "svelte-8vy4os")), q(e, m), M(), a();
														})(o, {
															get narrowMode() {
																return W(u);
															},
															onshowtree: m
														}), function(e, t) {
															j(t, !0);
															let n = null;
															function r(e, t) {
																n.show(e, t);
															}
															let i = $(t, "at", 3, "bottom"), a = $(t, "resolver", 3, null), o = $(t, "dataKey", 3, "contextId"), s = $(t, "filter", 3, null), c = $(t, "css", 3, "");
															var l = { show: r }, u = vg(), d = R(u), f = (e) => {
																var n = _g();
																wl(L(n), () => t.children ?? p), k(n), G("contextmenu", n, r), q(e, n);
															};
															return Y(d, (e) => {
																t.children && e(f);
															}), Cu(hg(B(d, 2), {
																get css() {
																	return c();
																},
																get at() {
																	return i();
																},
																get options() {
																	return t.options;
																},
																get resolver() {
																	return a();
																},
																get dataKey() {
																	return o();
																},
																get filter() {
																	return s();
																},
																get onclick() {
																	return t.onclick;
																}
															}), (e) => n = e, () => n), q(e, u), M(l);
														}(B(o, 2), {
															dataKey: "id",
															at: "point",
															get options() {
																return W(te);
															},
															resolver: re,
															onclick: ae,
															children: (e, n) => {
																hg(e, {
																	dataKey: "actionId",
																	get options() {
																		return W(te);
																	},
																	resolver: re,
																	onclick: ae,
																	children: (e, n) => {
																		(function(e, t) {
																			j(t, !0);
																			let n = $(t, "data", 31, () => I([])), r = $(t, "ready", 31, () => I(new Promise(() => ({})))), i = $(t, "accept", 3, ""), a = $(t, "multiple", 3, !0), o = $(t, "folder", 3, !1), s = $(t, "uploadURL", 3, ""), c = $(t, "apiOnly", 3, !1), l = $(t, "disabled", 3, !1), u = /* @__PURE__ */ P(void 0), d = /* @__PURE__ */ P(void 0), f = 0, m = {}, h = A("wx-i18n");
																			h || (h = Ef(bg), vt("wx-i18n", h));
																			let g = A("wx-i18n").getGroup("uploader"), _ = (e, t) => {
																				l() || (t ||= {}, e.addEventListener("dragenter", () => {
																					t.dragEnter && t.dragEnter(), f === 0 && F(d, !0), f++;
																				}), e.addEventListener("dragleave", () => {
																					t.dragEnter && t.dragLeave(), --f === 0 && F(d, !1);
																				}), e.addEventListener("dragover", (e) => e.preventDefault(), !0), e.addEventListener("drop", (e) => {
																					e.preventDefault(), m = t, function(e) {
																						Array.from(e.dataTransfer.items).forEach((e) => {
																							let t = e.webkitGetAsEntry();
																							t && y(t);
																						}), F(d, !1), f = 0;
																					}(e), t.dragEnter && t.dragLeave();
																				}, !0));
																			};
																			function v(e) {
																				Array.from(e.target.files).forEach((e) => b(e));
																			}
																			function y(e, t) {
																				t ||= "", e.isFile ? e.file((e) => {
																					b(e);
																				}) : e.isDirectory && e.createReader().readEntries((e) => {
																					e.forEach((e) => {
																						y(e, t + e.name + "/");
																					});
																				});
																			}
																			function b(e) {
																				let i = {
																					...m,
																					id: gf(),
																					status: "client",
																					name: e.name,
																					file: e
																				};
																				i.selected && i.selected(i), t.onchange && t.onchange(i), a() ? n([...n(), i]) : n([i]), function(e) {
																					if (!e) return;
																					let t = typeof s() == "function" ? s()(e) : function(e) {
																						let t = new FormData();
																						t.append("upload", e.file);
																						let n = {
																							method: "POST",
																							body: t
																						};
																						return fetch(s(), n).then((e) => e.json()).then((t) => ({
																							id: e.id,
																							...t
																						}), () => ({
																							id: e.id,
																							status: "error"
																						})).catch((e) => console.log(e));
																					}(e);
																					r(t.then((t) => {
																						t.status = t.status || "server", S(e.id, t);
																					}).catch((t) => {
																						S(e.id, {
																							status: "error",
																							error: t
																						});
																					}));
																				}(i), W(u).value = "";
																			}
																			function x() {
																				let e = "server";
																				for (let t = 0; t < n().length; t++) {
																					if (n()[t].status === "client") return "client";
																					n()[t].status === "error" && (e = "error");
																				}
																				return e;
																			}
																			function S(e, r) {
																				let i = n().findIndex((t) => t.id == e), a = n(n()[i] = {
																					...n()[i],
																					...r
																				}, !0), o = {
																					...a,
																					status: x()
																				};
																				a && a.uploaded && a.uploaded(o), t.onupload && t.onupload(o), a.temp && n(n().filter((t) => t.id != e));
																			}
																			function C(e) {
																				m = e || {}, W(u).click();
																			}
																			ld(() => {
																				W(u).webkitdirectory = o();
																			}), vt(yg, {
																				open: C,
																				getState: x,
																				droparea: _
																			});
																			var w = {
																				droparea: _,
																				getState: x,
																				open: C
																			}, ee = K(), te = R(ee), T = (e) => {
																				var n = xg(), r = R(n);
																				Cu(r, (e) => F(u, e), () => W(u)), wl(B(r, 2), () => t.children ?? p), V(() => {
																					Z(r, "accept", i()), r.multiple = a(), r.disabled = l();
																				}), G("change", r, v), q(e, n);
																			}, ne = (e) => {
																				var n = Cg();
																				let r;
																				var o = L(n);
																				Cu(o, (e) => F(u, e), () => W(u));
																				var s = B(o, 2), c = (e) => {
																					var n = K();
																					wl(R(n), () => t.children, () => ({ open: C })), q(e, n);
																				}, f = (e) => {
																					var t = Sg(), n = L(t), r = L(n), i = B(r), a = z(i, !0);
																					k(n), k(t), V((e, t) => {
																						J(r, `${e ?? ""}  `), J(a, t);
																					}, [() => g("Drop files here or"), () => g("select files")]), G("click", i, C), q(e, t);
																				};
																				Y(s, (e) => {
																					t.children ? e(c) : e(f, -1);
																				}), k(n), su(n, (e) => _?.(e)), V(() => {
																					r = X(n, 1, "label svelte-17jyxou", null, r, {
																						active: W(d),
																						"wx-disabled": l()
																					}), Z(o, "accept", i()), o.multiple = a(), o.disabled = l();
																				}), G("change", o, v), q(e, n);
																			};
																			return Y(te, (e) => {
																				c() ? e(T) : e(ne, -1);
																			}), q(e, ee), M(w);
																		})(e, {
																			apiOnly: !0,
																			uploadURL: se,
																			children: (e, n) => {
																				var o = s6(), s = L(o), f = (e) => {
																					var n = a6(), o = R(n);
																					let s;
																					x3(L(o), {
																						get readonly() {
																							return c();
																						},
																						get menuOptions() {
																							return t.menuOptions;
																						}
																					}), k(o), su(o, (e, t) => Ed?.(e, t), () => h), ca(() => xu(o, "clientWidth", (e) => F(l, e)));
																					var f = B(o, 2), p = L(f), m = L(p), g = (e) => {
																						c3(e, { get panel() {
																							return r();
																						} });
																					}, _ = (e) => {
																						n6(e, {});
																					};
																					Y(m, (e) => {
																						i() === "table" ? e(g) : e(_, -1);
																					}), k(p);
																					var v = B(p, 2), y = (e) => {
																						var n = i6();
																						x1(L(n), { get extraInfo() {
																							return t.extraInfo;
																						} }), k(n), q(e, n);
																					};
																					Y(v, (e) => {
																						a() && e(y);
																					}), k(f), V((e) => {
																						s = X(o, 1, "wx-sidebar svelte-5hbdnf", null, s, {
																							"wx-sidebar-narrow": W(u),
																							"wx-sidebar-visible": W(d)
																						}), lu(f, `width: calc(100% - ${W(l) ?? ""}px - 10px)`), X(p, 1, `wx-content-item${a() ? "" : "-fit"}`, "svelte-5hbdnf"), Z(p, "data-id", e);
																					}, [() => md("body")]), q(e, n);
																				}, p = (e) => {
																					var n = o6(), r = R(n), o = L(r), s = (e) => {
																						u3(e, {});
																					}, c = (e) => {
																						l1(e, {});
																					};
																					Y(o, (e) => {
																						i() === "panels" ? e(s) : e(c, -1);
																					}), k(r);
																					var l = B(r, 2), u = (e) => {
																						var n = i6();
																						x1(L(n), { get extraInfo() {
																							return t.extraInfo;
																						} }), k(n), q(e, n);
																					};
																					Y(l, (e) => {
																						a() && e(u);
																					}), V(() => X(r, 1, `wx-content-item${a() ? "" : "-fit"}`, "svelte-5hbdnf")), q(e, n);
																				};
																				Y(s, (e) => {
																					i() !== "panels" && i() !== "search" ? e(f) : e(p, -1);
																				}), k(o), q(e, o);
																			},
																			$$slots: { default: !0 }
																		});
																	},
																	$$slots: { default: !0 }
																});
															},
															$$slots: { default: !0 }
														}), q(e, n);
													};
													Y(le, (e) => {
														W(u) && a() ? e(ue) : e(de, -1);
													}), k(ce), su(ce, (e) => f?.(e)), su(ce, (e, t) => b_?.(e, t), () => ({
														api: g,
														menuOptions: c() ? ne : t.menuOptions,
														performAction: E,
														getPanel: oe
													})), q(e, ce), M(), s();
												})(e, {
													get readonly() {
														return c();
													},
													get menuOptions() {
														return l();
													},
													get extraInfo() {
														return u();
													}
												});
											},
											$$slots: { default: !0 }
										});
									},
									$$slots: { default: !0 }
								}), M(se);
							})(a, {
								get data() {
									return W(n).elements;
								},
								get mode() {
									return o;
								},
								get readonly() {
									return W(n).lecture;
								},
								get panels() {
									return W(e);
								},
								init: s,
								menuOptions: l,
								previews: (e) => W(n).apercu(e.id),
								extraInfo: (e) => W(n).infos(e.id),
								icons: (e) => W(n).icone(e)
							});
						}
						k(i), su(i, (e) => c?.(e)), q(e, i);
					},
					$$slots: { default: !0 }
				});
			}
		},
		$$slots: { default: !0 }
	}), M(u);
}
// src/index.js
function x6(e, t) {
	let n = function(e, t) {
		return function(e, t) {
			var n = xe;
			Se(!1);
			try {
				return Tc(e, t);
			} finally {
				Se(n);
			}
		}(e, t);
	}(b6, {
		target: e,
		props: { donnees: t }
	});
	return {
		maj: n.maj,
		chemin: n.chemin,
		detruire: () => function(e, t) {
			let n = Ec.get(e);
			return n ? (Ec.delete(e), n(t)) : Promise.resolve();
		}(n)
	};
}
export { x6 as monter };
