// build/dev/javascript/prelude.mjs
class CustomType {
  withFields(fields) {
    let properties = Object.keys(this).map((label) => (label in fields) ? fields[label] : this[label]);
    return new this.constructor(...properties);
  }
}

class List {
  static fromArray(array, tail) {
    return toList(array, tail);
  }
  [Symbol.iterator]() {
    return new ListIterator(this);
  }
  toArray() {
    return [...this];
  }
  atLeastLength(desired) {
    let current = this;
    while (desired-- > 0 && current)
      current = current.tail;
    return current !== undefined;
  }
  hasLength(desired) {
    let current = this;
    while (desired-- > 0 && current)
      current = current.tail;
    return desired === -1 && current instanceof Empty;
  }
  countLength() {
    let current = this;
    let length = 0;
    while (current) {
      current = current.tail;
      length++;
    }
    return length - 1;
  }
}
function prepend(element, tail) {
  return new NonEmpty(element, tail);
}
function toList(elements, tail) {
  let t = tail || List$Empty$const;
  for (let i = elements.length - 1;i >= 0; --i) {
    t = new NonEmpty(elements[i], t);
  }
  return t;
}

class ListIterator {
  #current;
  constructor(current) {
    this.#current = current;
  }
  next() {
    if (this.#current instanceof Empty) {
      return { done: true };
    } else {
      let { head, tail } = this.#current;
      this.#current = tail;
      return { value: head, done: false };
    }
  }
}

class Empty extends List {
}
var List$Empty$const = new Empty;
var List$Empty = () => List$Empty$const;
var List$isEmpty = (value) => value instanceof Empty;

class NonEmpty extends List {
  constructor(head, tail) {
    super();
    this.head = head;
    this.tail = tail;
  }
}
var List$NonEmpty = (head, tail) => new NonEmpty(head, tail);
var List$isNonEmpty = (value) => value instanceof NonEmpty;
var List$NonEmpty$first = (value) => value.head;
var List$NonEmpty$rest = (value) => value.tail;

class BitArray {
  bitSize;
  byteSize;
  bitOffset;
  rawBuffer;
  constructor(buffer, bitSize, bitOffset) {
    if (!(buffer instanceof Uint8Array)) {
      throw globalThis.Error("BitArray can only be constructed from a Uint8Array");
    }
    this.bitSize = bitSize ?? buffer.length * 8;
    this.byteSize = Math.trunc((this.bitSize + 7) / 8);
    this.bitOffset = bitOffset ?? 0;
    if (this.bitSize < 0) {
      throw globalThis.Error(`BitArray bit size is invalid: ${this.bitSize}`);
    }
    if (this.bitOffset < 0 || this.bitOffset > 7) {
      throw globalThis.Error(`BitArray bit offset is invalid: ${this.bitOffset}`);
    }
    if (buffer.length !== Math.trunc((this.bitOffset + this.bitSize + 7) / 8)) {
      throw globalThis.Error("BitArray buffer length is invalid");
    }
    this.rawBuffer = buffer;
  }
  byteAt(index) {
    if (index < 0 || index >= this.byteSize) {
      return;
    }
    return bitArrayByteAt(this.rawBuffer, this.bitOffset, index);
  }
  equals(other) {
    if (this.bitSize !== other.bitSize) {
      return false;
    }
    const wholeByteCount = Math.trunc(this.bitSize / 8);
    if (this.bitOffset === 0 && other.bitOffset === 0) {
      for (let i = 0;i < wholeByteCount; i++) {
        if (this.rawBuffer[i] !== other.rawBuffer[i]) {
          return false;
        }
      }
      const trailingBitsCount = this.bitSize % 8;
      if (trailingBitsCount) {
        const unusedLowBitCount = 8 - trailingBitsCount;
        if (this.rawBuffer[wholeByteCount] >> unusedLowBitCount !== other.rawBuffer[wholeByteCount] >> unusedLowBitCount) {
          return false;
        }
      }
    } else {
      for (let i = 0;i < wholeByteCount; i++) {
        const a = bitArrayByteAt(this.rawBuffer, this.bitOffset, i);
        const b = bitArrayByteAt(other.rawBuffer, other.bitOffset, i);
        if (a !== b) {
          return false;
        }
      }
      const trailingBitsCount = this.bitSize % 8;
      if (trailingBitsCount) {
        const a = bitArrayByteAt(this.rawBuffer, this.bitOffset, wholeByteCount);
        const b = bitArrayByteAt(other.rawBuffer, other.bitOffset, wholeByteCount);
        const unusedLowBitCount = 8 - trailingBitsCount;
        if (a >> unusedLowBitCount !== b >> unusedLowBitCount) {
          return false;
        }
      }
    }
    return true;
  }
  get buffer() {
    if (this.bitOffset !== 0 || this.bitSize % 8 !== 0) {
      throw new globalThis.Error("BitArray.buffer does not support unaligned bit arrays");
    }
    return this.rawBuffer;
  }
  get length() {
    if (this.bitOffset !== 0 || this.bitSize % 8 !== 0) {
      throw new globalThis.Error("BitArray.length does not support unaligned bit arrays");
    }
    return this.rawBuffer.length;
  }
}
function bitArrayByteAt(buffer, bitOffset, index) {
  if (bitOffset === 0) {
    return buffer[index] ?? 0;
  } else {
    const a = buffer[index] << bitOffset & 255;
    const b = buffer[index + 1] >> 8 - bitOffset;
    return a | b;
  }
}

class UtfCodepoint {
  constructor(value) {
    this.value = value;
  }
}
class Result extends CustomType {
  static isResult(data) {
    return data instanceof Result;
  }
}

class Ok extends Result {
  constructor(value) {
    super();
    this[0] = value;
  }
  isOk() {
    return true;
  }
}
var Result$Ok = (value) => new Ok(value);
var Result$isOk = (value) => value instanceof Ok;
var Result$Ok$0 = (value) => value[0];

class Error extends Result {
  constructor(detail) {
    super();
    this[0] = detail;
  }
  isOk() {
    return false;
  }
}
var Result$Error = (detail) => new Error(detail);
var Result$isError = (value) => value instanceof Error;
function isEqual(x, y) {
  let values = [x, y];
  while (values.length) {
    let a = values.pop();
    let b = values.pop();
    if (a === b)
      continue;
    if (!isObject(a) || !isObject(b))
      return false;
    let unequal = !structurallyCompatibleObjects(a, b) || unequalDates(a, b) || unequalBuffers(a, b) || unequalArrays(a, b) || unequalMaps(a, b) || unequalSets(a, b) || unequalRegExps(a, b);
    if (unequal)
      return false;
    const proto = Object.getPrototypeOf(a);
    if (proto !== null && typeof proto.equals === "function") {
      try {
        if (a.equals(b))
          continue;
        else
          return false;
      } catch {}
    }
    let [keys, get] = getters(a);
    const ka = keys(a);
    const kb = keys(b);
    if (ka.length !== kb.length)
      return false;
    for (let k of ka) {
      values.push(get(a, k), get(b, k));
    }
  }
  return true;
}
function getters(object) {
  if (object instanceof Map) {
    return [(x) => x.keys(), (x, y) => x.get(y)];
  } else {
    let extra = object instanceof globalThis.Error ? ["message"] : [];
    return [(x) => [...extra, ...Object.keys(x)], (x, y) => x[y]];
  }
}
function unequalDates(a, b) {
  return a instanceof Date && (a > b || a < b);
}
function unequalBuffers(a, b) {
  return !(a instanceof BitArray) && a.buffer instanceof ArrayBuffer && a.BYTES_PER_ELEMENT && !(a.byteLength === b.byteLength && a.every((n, i) => n === b[i]));
}
function unequalArrays(a, b) {
  return Array.isArray(a) && a.length !== b.length;
}
function unequalMaps(a, b) {
  return a instanceof Map && a.size !== b.size;
}
function unequalSets(a, b) {
  return a instanceof Set && (a.size != b.size || [...a].some((e) => !b.has(e)));
}
function unequalRegExps(a, b) {
  return a instanceof RegExp && (a.source !== b.source || a.flags !== b.flags);
}
function isObject(a) {
  return typeof a === "object" && a !== null;
}
function structurallyCompatibleObjects(a, b) {
  if (typeof a !== "object" && typeof b !== "object" && (!a || !b))
    return false;
  let nonstructural = [Promise, WeakSet, WeakMap, Function];
  if (nonstructural.some((c) => a instanceof c))
    return false;
  return a.constructor === b.constructor;
}
function divideInt(a, b) {
  return Math.trunc(divideFloat(a, b));
}
function divideFloat(a, b) {
  if (b === 0) {
    return 0;
  } else {
    return a / b;
  }
}
function makeError(variant, file, module, line, fn, message, extra) {
  let error = new globalThis.Error(message);
  error.gleam_error = variant;
  error.file = file;
  error.module = module;
  error.line = line;
  error.function = fn;
  error.fn = fn;
  for (let k in extra)
    error[k] = extra[k];
  return error;
}
// build/dev/javascript/gleam_stdlib/dict.mjs
var referenceMap = /* @__PURE__ */ new WeakMap;
var tempDataView = /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(8));
var referenceUID = 0;
function hashByReference(o) {
  const known = referenceMap.get(o);
  if (known !== undefined) {
    return known;
  }
  const hash = referenceUID++;
  if (referenceUID === 2147483647) {
    referenceUID = 0;
  }
  referenceMap.set(o, hash);
  return hash;
}
function hashMerge(a, b) {
  return a ^ b + 2654435769 + (a << 6) + (a >> 2) | 0;
}
function hashString(s) {
  let hash = 0;
  const len = s.length;
  for (let i = 0;i < len; i++) {
    hash = Math.imul(31, hash) + s.charCodeAt(i) | 0;
  }
  return hash;
}
function hashNumber(n) {
  tempDataView.setFloat64(0, n);
  const i = tempDataView.getInt32(0);
  const j = tempDataView.getInt32(4);
  return Math.imul(73244475, i >> 16 ^ i) ^ j;
}
function hashBigInt(n) {
  return hashString(n.toString());
}
function hashObject(o) {
  const proto = Object.getPrototypeOf(o);
  if (proto !== null && typeof proto.hashCode === "function") {
    try {
      const code = o.hashCode(o);
      if (typeof code === "number") {
        return code;
      }
    } catch {}
  }
  if (o instanceof Promise || o instanceof WeakSet || o instanceof WeakMap) {
    return hashByReference(o);
  }
  if (o instanceof Date) {
    return hashNumber(o.getTime());
  }
  let h = 0;
  if (o instanceof ArrayBuffer) {
    o = new Uint8Array(o);
  }
  if (Array.isArray(o) || o instanceof Uint8Array) {
    for (let i = 0;i < o.length; i++) {
      h = Math.imul(31, h) + getHash(o[i]) | 0;
    }
  } else if (o instanceof Set) {
    o.forEach((v) => {
      h = h + getHash(v) | 0;
    });
  } else if (o instanceof Map) {
    o.forEach((v, k) => {
      h = h + hashMerge(getHash(v), getHash(k)) | 0;
    });
  } else {
    const keys = Object.keys(o);
    for (let i = 0;i < keys.length; i++) {
      const k = keys[i];
      const v = o[k];
      h = h + hashMerge(getHash(v), hashString(k)) | 0;
    }
  }
  return h;
}
function getHash(u) {
  if (u === null)
    return 1108378658;
  if (u === undefined)
    return 1108378659;
  if (u === true)
    return 1108378657;
  if (u === false)
    return 1108378656;
  switch (typeof u) {
    case "number":
      return hashNumber(u);
    case "string":
      return hashString(u);
    case "bigint":
      return hashBigInt(u);
    case "object":
      return hashObject(u);
    case "symbol":
      return hashByReference(u);
    case "function":
      return hashByReference(u);
    default:
      return 0;
  }
}

class Dict {
  constructor(size, root) {
    this.size = size;
    this.root = root;
  }
}
var bits = 5;
var mask = (1 << bits) - 1;
var noElementMarker = Symbol();

class Node {
  constructor(generation, datamap, nodemap, data) {
    this.datamap = datamap;
    this.nodemap = nodemap;
    this.data = data;
    this.generation = generation;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Node))
      return false;
    if (this.datamap !== other.datamap || this.nodemap !== other.nodemap) {
      return false;
    }
    const leftData = this.data;
    const rightData = other.data;
    if (leftData.length !== rightData.length)
      return false;
    if (this.datamap === 0 && this.nodemap === 0) {
      return this.#equalsOverflowEntries(rightData);
    }
    const edgesStart = leftData.length - popcount(this.nodemap);
    for (let i = 0;i < edgesStart; i += 2) {
      if (!isEqual(leftData[i], rightData[i]) || !isEqual(leftData[i + 1], rightData[i + 1])) {
        return false;
      }
    }
    for (let i = edgesStart;i < leftData.length; ++i) {
      if (!leftData[i].equals(rightData[i]))
        return false;
    }
    return true;
  }
  #equalsOverflowEntries(otherData) {
    const data = this.data;
    entries:
      for (let i = 0;i < data.length; i += 2) {
        for (let j = 0;j < otherData.length; j += 2) {
          if (isEqual(data[i], otherData[j])) {
            if (!isEqual(data[i + 1], otherData[j + 1]))
              return false;
            continue entries;
          }
        }
        return false;
      }
    return true;
  }
  hashCode() {
    const data = this.data;
    const edgesStart = data.length - popcount(this.nodemap);
    let hash = 0;
    for (let i = 0;i < edgesStart; i += 2) {
      hash = hash + hashMerge(getHash(data[i + 1]), getHash(data[i])) | 0;
    }
    for (let i = edgesStart;i < data.length; ++i) {
      hash = hash + data[i].hashCode() | 0;
    }
    return hash;
  }
}
var emptyNode = /* @__PURE__ */ newNode(0);
var emptyDict = /* @__PURE__ */ new Dict(0, emptyNode);
var errorNil = /* @__PURE__ */ Result$Error(undefined);
function newNode(generation) {
  return new Node(generation, 0, 0, []);
}
function copyNode(node, generation) {
  if (node.generation === generation) {
    return node;
  }
  const newData = node.data.slice(0);
  return new Node(generation, node.datamap, node.nodemap, newData);
}
function copyAndSet(node, generation, idx, val) {
  if (node.data[idx] === val) {
    return node;
  }
  node = copyNode(node, generation);
  node.data[idx] = val;
  return node;
}
function copyAndInsertPair(node, generation, bit, idx, key, val) {
  const data = node.data;
  const length = data.length;
  const newData = new Array(length + 2);
  let readIndex = 0;
  let writeIndex = 0;
  while (readIndex < idx)
    newData[writeIndex++] = data[readIndex++];
  newData[writeIndex++] = key;
  newData[writeIndex++] = val;
  while (readIndex < length)
    newData[writeIndex++] = data[readIndex++];
  return new Node(generation, node.datamap | bit, node.nodemap, newData);
}
function copyAndRemovePair(node, generation, bit, idx) {
  node = copyNode(node, generation);
  const data = node.data;
  const length = data.length;
  for (let w = idx, r = idx + 2;r < length; ++r, ++w) {
    data[w] = data[r];
  }
  data.pop();
  data.pop();
  node.datamap ^= bit;
  return node;
}
function make() {
  return emptyDict;
}
function get(dict, key) {
  const result = lookup(dict.root, key, getHash(key));
  return result !== noElementMarker ? Result$Ok(result) : errorNil;
}
function has(dict, key) {
  return lookup(dict.root, key, getHash(key)) !== noElementMarker;
}
function lookup(node, key, hash) {
  for (let shift = 0;shift < 32; shift += bits) {
    const data = node.data;
    const bit = hashbit(hash, shift);
    if (node.nodemap & bit) {
      node = data[data.length - 1 - index(node.nodemap, bit)];
    } else if (node.datamap & bit) {
      const dataidx = Math.imul(index(node.datamap, bit), 2);
      return isEqual(key, data[dataidx]) ? data[dataidx + 1] : noElementMarker;
    } else {
      return noElementMarker;
    }
  }
  const overflow = node.data;
  for (let i = 0;i < overflow.length; i += 2) {
    if (isEqual(key, overflow[i])) {
      return overflow[i + 1];
    }
  }
  return noElementMarker;
}
function toTransient(dict) {
  return {
    generation: nextGeneration(dict),
    root: dict.root,
    size: dict.size,
    dict
  };
}
function fromTransient(transient) {
  if (transient.root === transient.dict.root) {
    return transient.dict;
  }
  return new Dict(transient.size, transient.root);
}
function nextGeneration(dict) {
  const root = dict.root;
  if (root.generation < Number.MAX_SAFE_INTEGER) {
    return root.generation + 1;
  }
  const queue = [root];
  while (queue.length) {
    const node = queue.pop();
    node.generation = 0;
    const nodeStart = node.data.length - popcount(node.nodemap);
    for (let i = nodeStart;i < node.data.length; ++i) {
      queue.push(node.data[i]);
    }
  }
  return 1;
}
var globalTransient = /* @__PURE__ */ toTransient(emptyDict);
function insert(dict, key, value) {
  globalTransient.generation = nextGeneration(dict);
  globalTransient.size = dict.size;
  const hash = getHash(key);
  const root = insertIntoNode(globalTransient, dict.root, key, value, hash, 0);
  if (root === dict.root) {
    return dict;
  }
  return new Dict(globalTransient.size, root);
}
function insertIntoNode(transient, node, key, value, hash, shift) {
  const data = node.data;
  const generation = transient.generation;
  if (shift > 32) {
    for (let i = 0;i < data.length; i += 2) {
      if (isEqual(key, data[i])) {
        return copyAndSet(node, generation, i + 1, value);
      }
    }
    transient.size += 1;
    return copyAndInsertPair(node, generation, 0, data.length, key, value);
  }
  const bit = hashbit(hash, shift);
  if (node.nodemap & bit) {
    const nodeidx2 = data.length - 1 - index(node.nodemap, bit);
    let child2 = data[nodeidx2];
    child2 = insertIntoNode(transient, child2, key, value, hash, shift + bits);
    return copyAndSet(node, generation, nodeidx2, child2);
  }
  const dataidx = Math.imul(index(node.datamap, bit), 2);
  if ((node.datamap & bit) === 0) {
    transient.size += 1;
    return copyAndInsertPair(node, generation, bit, dataidx, key, value);
  }
  if (isEqual(key, data[dataidx])) {
    return copyAndSet(node, generation, dataidx + 1, value);
  }
  const childShift = shift + bits;
  let child = emptyNode;
  child = insertIntoNode(transient, child, key, value, hash, childShift);
  const key2 = data[dataidx];
  const value2 = data[dataidx + 1];
  const hash2 = getHash(key2);
  child = insertIntoNode(transient, child, key2, value2, hash2, childShift);
  transient.size -= 1;
  const length = data.length;
  const nodeidx = length - 1 - index(node.nodemap, bit);
  const newData = new Array(length - 1);
  let readIndex = 0;
  let writeIndex = 0;
  while (readIndex < dataidx)
    newData[writeIndex++] = data[readIndex++];
  readIndex += 2;
  while (readIndex <= nodeidx)
    newData[writeIndex++] = data[readIndex++];
  newData[writeIndex++] = child;
  while (readIndex < length)
    newData[writeIndex++] = data[readIndex++];
  return new Node(generation, node.datamap ^ bit, node.nodemap | bit, newData);
}
function destructiveTransientDelete(key, transient) {
  const hash = getHash(key);
  transient.root = deleteFromNode(transient, transient.root, key, hash, 0);
  return transient;
}
function deleteFromNode(transient, node, key, hash, shift) {
  const data = node.data;
  const generation = transient.generation;
  if (shift > 32) {
    for (let i = 0;i < data.length; i += 2) {
      if (isEqual(key, data[i])) {
        transient.size -= 1;
        return copyAndRemovePair(node, generation, 0, i);
      }
    }
    return node;
  }
  const bit = hashbit(hash, shift);
  const dataidx = Math.imul(index(node.datamap, bit), 2);
  if ((node.nodemap & bit) !== 0) {
    const nodeidx = data.length - 1 - index(node.nodemap, bit);
    let child = data[nodeidx];
    child = deleteFromNode(transient, child, key, hash, shift + bits);
    if (child.nodemap !== 0 || child.data.length > 2) {
      return copyAndSet(node, generation, nodeidx, child);
    }
    const length = data.length;
    const newData = new Array(length + 1);
    let readIndex = 0;
    let writeIndex = 0;
    while (readIndex < dataidx)
      newData[writeIndex++] = data[readIndex++];
    newData[writeIndex++] = child.data[0];
    newData[writeIndex++] = child.data[1];
    while (readIndex < nodeidx)
      newData[writeIndex++] = data[readIndex++];
    readIndex++;
    while (readIndex < length)
      newData[writeIndex++] = data[readIndex++];
    return new Node(generation, node.datamap | bit, node.nodemap ^ bit, newData);
  }
  if ((node.datamap & bit) === 0 || !isEqual(key, data[dataidx])) {
    return node;
  }
  transient.size -= 1;
  return copyAndRemovePair(node, generation, bit, dataidx);
}
function fold(dict, state, fun) {
  const queue = [dict.root];
  while (queue.length) {
    const node = queue.pop();
    const data = node.data;
    const edgesStart = data.length - popcount(node.nodemap);
    for (let i = 0;i < edgesStart; i += 2) {
      state = fun(state, data[i], data[i + 1]);
    }
    for (let i = edgesStart;i < data.length; ++i) {
      queue.push(data[i]);
    }
  }
  return state;
}
function popcount(n) {
  n -= n >>> 1 & 1431655765;
  n = (n & 858993459) + (n >>> 2 & 858993459);
  return Math.imul(n + (n >>> 4) & 252645135, 16843009) >>> 24;
}
function index(bitmap, bit) {
  return popcount(bitmap & bit - 1);
}
function hashbit(hash, shift) {
  return 1 << (hash >>> shift & mask);
}

// build/dev/javascript/gleam_stdlib/gleam/option.mjs
class Some extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
var Option$isSome = (value) => value instanceof Some;
var Option$Some$0 = (value) => value[0];

class None extends CustomType {
}
var Option$None$const = new None;

// build/dev/javascript/gleam_stdlib/gleam/dict.mjs
function to_list(dict) {
  return fold(dict, List$Empty$const, (acc, key, value) => {
    return prepend([key, value], acc);
  });
}
function keys(dict) {
  return fold(dict, List$Empty$const, (acc, key, _) => {
    return prepend(key, acc);
  });
}
function delete$(dict, key) {
  let _pipe = toTransient(dict);
  let _pipe$1 = ((_capture) => {
    return destructiveTransientDelete(key, _capture);
  })(_pipe);
  return fromTransient(_pipe$1);
}

// build/dev/javascript/gleam_stdlib/gleam/order.mjs
class Lt extends CustomType {
}
var Order$Lt$const = new Lt;
var Order$Lt = () => Order$Lt$const;
class Eq extends CustomType {
}
var Order$Eq$const = new Eq;
var Order$Eq = () => Order$Eq$const;
class Gt extends CustomType {
}
var Order$Gt$const = new Gt;
var Order$Gt = () => Order$Gt$const;

// build/dev/javascript/gleam_stdlib/gleam/float.mjs
function max(a, b) {
  let $ = a > b;
  if ($) {
    return a;
  } else {
    return b;
  }
}
function min(a, b) {
  let $ = a < b;
  if ($) {
    return a;
  } else {
    return b;
  }
}
function absolute_value(x) {
  let $ = x >= 0;
  if ($) {
    return x;
  } else {
    return 0 - x;
  }
}
function negate(x) {
  return -1 * x;
}
function round2(x) {
  let $ = x >= 0;
  if ($) {
    return round(x);
  } else {
    return 0 - round(negate(x));
  }
}
function power2(base, exponent) {
  let fractional = ceiling(exponent) - exponent > 0;
  let $ = base < 0 && fractional || base === 0 && exponent < 0;
  if ($) {
    return new Error(undefined);
  } else {
    return new Ok(power(base, exponent));
  }
}

// build/dev/javascript/gleam_stdlib/gleam/int.mjs
function max2(a, b) {
  let $ = a > b;
  if ($) {
    return a;
  } else {
    return b;
  }
}
function compare(a, b) {
  let $ = a === b;
  if ($) {
    return Order$Eq$const;
  } else {
    let $1 = a < b;
    if ($1) {
      return Order$Lt$const;
    } else {
      return Order$Gt$const;
    }
  }
}

// build/dev/javascript/gleam_stdlib/gleam/list.mjs
class Ascending extends CustomType {
}
var Sorting$Ascending$const = new Ascending;

class Descending extends CustomType {
}
var Sorting$Descending$const = new Descending;
function length_loop(loop$list, loop$count) {
  while (true) {
    let list = loop$list;
    let count = loop$count;
    if (list instanceof Empty) {
      return count;
    } else {
      let list$1 = list.tail;
      loop$list = list$1;
      loop$count = count + 1;
    }
  }
}
function length(list) {
  return length_loop(list, 0);
}
function reverse_and_prepend(loop$prefix, loop$suffix) {
  while (true) {
    let prefix = loop$prefix;
    let suffix = loop$suffix;
    if (prefix instanceof Empty) {
      return suffix;
    } else {
      let first$1 = prefix.head;
      let rest$1 = prefix.tail;
      loop$prefix = rest$1;
      loop$suffix = prepend(first$1, suffix);
    }
  }
}
function reverse(list) {
  return reverse_and_prepend(list, List$Empty$const);
}
function contains(loop$list, loop$elem) {
  while (true) {
    let list = loop$list;
    let elem = loop$elem;
    if (list instanceof Empty) {
      return false;
    } else {
      let first$1 = list.head;
      if (isEqual(first$1, elem)) {
        return true;
      } else {
        let rest$1 = list.tail;
        loop$list = rest$1;
        loop$elem = elem;
      }
    }
  }
}
function first(list) {
  if (list instanceof Empty) {
    return new Error(undefined);
  } else {
    let first$1 = list.head;
    return new Ok(first$1);
  }
}
function filter_loop(loop$list, loop$fun, loop$acc) {
  while (true) {
    let list = loop$list;
    let fun = loop$fun;
    let acc = loop$acc;
    if (list instanceof Empty) {
      return reverse(acc);
    } else {
      let first$1 = list.head;
      let rest$1 = list.tail;
      let _block;
      let $ = fun(first$1);
      if ($) {
        _block = prepend(first$1, acc);
      } else {
        _block = acc;
      }
      let new_acc = _block;
      loop$list = rest$1;
      loop$fun = fun;
      loop$acc = new_acc;
    }
  }
}
function filter(list, predicate) {
  return filter_loop(list, predicate, List$Empty$const);
}
function map_loop(loop$list, loop$fun, loop$acc) {
  while (true) {
    let list = loop$list;
    let fun = loop$fun;
    let acc = loop$acc;
    if (list instanceof Empty) {
      return reverse(acc);
    } else {
      let first$1 = list.head;
      let rest$1 = list.tail;
      loop$list = rest$1;
      loop$fun = fun;
      loop$acc = prepend(fun(first$1), acc);
    }
  }
}
function map2(list, fun) {
  return map_loop(list, fun, List$Empty$const);
}
function map_fold_loop(loop$list, loop$fun, loop$acc, loop$list_acc) {
  while (true) {
    let list = loop$list;
    let fun = loop$fun;
    let acc = loop$acc;
    let list_acc = loop$list_acc;
    if (list instanceof Empty) {
      return [acc, reverse(list_acc)];
    } else {
      let first$1 = list.head;
      let rest$1 = list.tail;
      let $ = fun(acc, first$1);
      let acc$1 = $[0];
      let first$2 = $[1];
      loop$list = rest$1;
      loop$fun = fun;
      loop$acc = acc$1;
      loop$list_acc = prepend(first$2, list_acc);
    }
  }
}
function map_fold(list, initial, fun) {
  return map_fold_loop(list, fun, initial, List$Empty$const);
}
function try_map_loop(loop$list, loop$fun, loop$acc) {
  while (true) {
    let list = loop$list;
    let fun = loop$fun;
    let acc = loop$acc;
    if (list instanceof Empty) {
      return new Ok(reverse(acc));
    } else {
      let first$1 = list.head;
      let rest$1 = list.tail;
      let $ = fun(first$1);
      if ($ instanceof Ok) {
        let first$2 = $[0];
        loop$list = rest$1;
        loop$fun = fun;
        loop$acc = prepend(first$2, acc);
      } else {
        return $;
      }
    }
  }
}
function try_map(list, fun) {
  return try_map_loop(list, fun, List$Empty$const);
}
function take_loop(loop$list, loop$n, loop$acc) {
  while (true) {
    let list = loop$list;
    let n = loop$n;
    let acc = loop$acc;
    let $ = n <= 0;
    if ($) {
      return reverse(acc);
    } else {
      if (list instanceof Empty) {
        return reverse(acc);
      } else {
        let first$1 = list.head;
        let rest$1 = list.tail;
        loop$list = rest$1;
        loop$n = n - 1;
        loop$acc = prepend(first$1, acc);
      }
    }
  }
}
function take(list, n) {
  return take_loop(list, n, List$Empty$const);
}
function append_loop(loop$first, loop$second) {
  while (true) {
    let first2 = loop$first;
    let second = loop$second;
    if (first2 instanceof Empty) {
      return second;
    } else {
      let first$1 = first2.head;
      let rest$1 = first2.tail;
      loop$first = rest$1;
      loop$second = prepend(first$1, second);
    }
  }
}
function append(first2, second) {
  return append_loop(reverse(first2), second);
}
function flatten_loop(loop$lists, loop$acc) {
  while (true) {
    let lists = loop$lists;
    let acc = loop$acc;
    if (lists instanceof Empty) {
      return reverse(acc);
    } else {
      let list = lists.head;
      let further_lists = lists.tail;
      loop$lists = further_lists;
      loop$acc = reverse_and_prepend(list, acc);
    }
  }
}
function flatten(lists) {
  return flatten_loop(lists, List$Empty$const);
}
function fold2(loop$list, loop$initial, loop$fun) {
  while (true) {
    let list = loop$list;
    let initial = loop$initial;
    let fun = loop$fun;
    if (list instanceof Empty) {
      return initial;
    } else {
      let first$1 = list.head;
      let rest$1 = list.tail;
      loop$list = rest$1;
      loop$initial = fun(initial, first$1);
      loop$fun = fun;
    }
  }
}
function fold_right(list, initial, fun) {
  if (list instanceof Empty) {
    return initial;
  } else {
    let first$1 = list.head;
    let rest$1 = list.tail;
    return fun(fold_right(rest$1, initial, fun), first$1);
  }
}
function unique_loop(loop$list, loop$seen, loop$acc) {
  while (true) {
    let list = loop$list;
    let seen = loop$seen;
    let acc = loop$acc;
    if (list instanceof Empty) {
      return reverse(acc);
    } else {
      let first$1 = list.head;
      let rest$1 = list.tail;
      let $ = has(seen, first$1);
      if ($) {
        loop$list = rest$1;
        loop$seen = seen;
        loop$acc = acc;
      } else {
        loop$list = rest$1;
        loop$seen = insert(seen, first$1, undefined);
        loop$acc = prepend(first$1, acc);
      }
    }
  }
}
function unique(list) {
  return unique_loop(list, make(), List$Empty$const);
}
function merge_descendings(loop$list1, loop$list2, loop$compare, loop$acc) {
  while (true) {
    let list1 = loop$list1;
    let list2 = loop$list2;
    let compare3 = loop$compare;
    let acc = loop$acc;
    if (list1 instanceof Empty) {
      let list = list2;
      return reverse_and_prepend(list, acc);
    } else if (list2 instanceof Empty) {
      let list = list1;
      return reverse_and_prepend(list, acc);
    } else {
      let first1 = list1.head;
      let rest1 = list1.tail;
      let first2 = list2.head;
      let rest2 = list2.tail;
      let $ = compare3(first1, first2);
      if ($ instanceof Lt) {
        loop$list1 = list1;
        loop$list2 = rest2;
        loop$compare = compare3;
        loop$acc = prepend(first2, acc);
      } else if ($ instanceof Eq) {
        loop$list1 = rest1;
        loop$list2 = list2;
        loop$compare = compare3;
        loop$acc = prepend(first1, acc);
      } else {
        loop$list1 = rest1;
        loop$list2 = list2;
        loop$compare = compare3;
        loop$acc = prepend(first1, acc);
      }
    }
  }
}
function merge_descending_pairs(loop$sequences, loop$compare, loop$acc) {
  while (true) {
    let sequences = loop$sequences;
    let compare3 = loop$compare;
    let acc = loop$acc;
    if (sequences instanceof Empty) {
      return reverse(acc);
    } else {
      let $ = sequences.tail;
      if ($ instanceof Empty) {
        let sequence = sequences.head;
        return reverse(prepend(reverse(sequence), acc));
      } else {
        let descending1 = sequences.head;
        let descending2 = $.head;
        let rest$1 = $.tail;
        let ascending = merge_descendings(descending1, descending2, compare3, List$Empty$const);
        loop$sequences = rest$1;
        loop$compare = compare3;
        loop$acc = prepend(ascending, acc);
      }
    }
  }
}
function merge_ascendings(loop$list1, loop$list2, loop$compare, loop$acc) {
  while (true) {
    let list1 = loop$list1;
    let list2 = loop$list2;
    let compare3 = loop$compare;
    let acc = loop$acc;
    if (list1 instanceof Empty) {
      let list = list2;
      return reverse_and_prepend(list, acc);
    } else if (list2 instanceof Empty) {
      let list = list1;
      return reverse_and_prepend(list, acc);
    } else {
      let first1 = list1.head;
      let rest1 = list1.tail;
      let first2 = list2.head;
      let rest2 = list2.tail;
      let $ = compare3(first1, first2);
      if ($ instanceof Lt) {
        loop$list1 = rest1;
        loop$list2 = list2;
        loop$compare = compare3;
        loop$acc = prepend(first1, acc);
      } else if ($ instanceof Eq) {
        loop$list1 = list1;
        loop$list2 = rest2;
        loop$compare = compare3;
        loop$acc = prepend(first2, acc);
      } else {
        loop$list1 = list1;
        loop$list2 = rest2;
        loop$compare = compare3;
        loop$acc = prepend(first2, acc);
      }
    }
  }
}
function merge_ascending_pairs(loop$sequences, loop$compare, loop$acc) {
  while (true) {
    let sequences = loop$sequences;
    let compare3 = loop$compare;
    let acc = loop$acc;
    if (sequences instanceof Empty) {
      return reverse(acc);
    } else {
      let $ = sequences.tail;
      if ($ instanceof Empty) {
        let sequence = sequences.head;
        return reverse(prepend(reverse(sequence), acc));
      } else {
        let ascending1 = sequences.head;
        let ascending2 = $.head;
        let rest$1 = $.tail;
        let descending = merge_ascendings(ascending1, ascending2, compare3, List$Empty$const);
        loop$sequences = rest$1;
        loop$compare = compare3;
        loop$acc = prepend(descending, acc);
      }
    }
  }
}
function merge_all(loop$sequences, loop$direction, loop$compare) {
  while (true) {
    let sequences = loop$sequences;
    let direction = loop$direction;
    let compare3 = loop$compare;
    if (sequences instanceof Empty) {
      return sequences;
    } else if (direction instanceof Ascending) {
      if (sequences.tail instanceof Empty) {
        let sequence = sequences.head;
        return sequence;
      } else {
        let sequences$1 = merge_ascending_pairs(sequences, compare3, List$Empty$const);
        loop$sequences = sequences$1;
        loop$direction = Sorting$Descending$const;
        loop$compare = compare3;
      }
    } else if (sequences.tail instanceof Empty) {
      let sequence = sequences.head;
      return reverse(sequence);
    } else {
      let sequences$1 = merge_descending_pairs(sequences, compare3, List$Empty$const);
      loop$sequences = sequences$1;
      loop$direction = Sorting$Ascending$const;
      loop$compare = compare3;
    }
  }
}
function sequences(loop$list, loop$compare, loop$growing, loop$direction, loop$prev, loop$acc) {
  while (true) {
    let list = loop$list;
    let compare3 = loop$compare;
    let growing = loop$growing;
    let direction = loop$direction;
    let prev = loop$prev;
    let acc = loop$acc;
    let growing$1 = prepend(prev, growing);
    if (list instanceof Empty) {
      if (direction instanceof Ascending) {
        return prepend(reverse(growing$1), acc);
      } else {
        return prepend(growing$1, acc);
      }
    } else {
      let new$1 = list.head;
      let rest$1 = list.tail;
      let $ = compare3(prev, new$1);
      if (direction instanceof Ascending) {
        if ($ instanceof Lt) {
          loop$list = rest$1;
          loop$compare = compare3;
          loop$growing = growing$1;
          loop$direction = direction;
          loop$prev = new$1;
          loop$acc = acc;
        } else if ($ instanceof Eq) {
          loop$list = rest$1;
          loop$compare = compare3;
          loop$growing = growing$1;
          loop$direction = direction;
          loop$prev = new$1;
          loop$acc = acc;
        } else {
          let _block;
          if (direction instanceof Ascending) {
            _block = prepend(reverse(growing$1), acc);
          } else {
            _block = prepend(growing$1, acc);
          }
          let acc$1 = _block;
          if (rest$1 instanceof Empty) {
            return prepend(prepend(new$1, List$Empty$const), acc$1);
          } else {
            let next = rest$1.head;
            let rest$2 = rest$1.tail;
            let _block$1;
            let $1 = compare3(new$1, next);
            if ($1 instanceof Lt) {
              _block$1 = Sorting$Ascending$const;
            } else if ($1 instanceof Eq) {
              _block$1 = Sorting$Ascending$const;
            } else {
              _block$1 = Sorting$Descending$const;
            }
            let direction$1 = _block$1;
            loop$list = rest$2;
            loop$compare = compare3;
            loop$growing = prepend(new$1, List$Empty$const);
            loop$direction = direction$1;
            loop$prev = next;
            loop$acc = acc$1;
          }
        }
      } else if ($ instanceof Lt) {
        let _block;
        if (direction instanceof Ascending) {
          _block = prepend(reverse(growing$1), acc);
        } else {
          _block = prepend(growing$1, acc);
        }
        let acc$1 = _block;
        if (rest$1 instanceof Empty) {
          return prepend(prepend(new$1, List$Empty$const), acc$1);
        } else {
          let next = rest$1.head;
          let rest$2 = rest$1.tail;
          let _block$1;
          let $1 = compare3(new$1, next);
          if ($1 instanceof Lt) {
            _block$1 = Sorting$Ascending$const;
          } else if ($1 instanceof Eq) {
            _block$1 = Sorting$Ascending$const;
          } else {
            _block$1 = Sorting$Descending$const;
          }
          let direction$1 = _block$1;
          loop$list = rest$2;
          loop$compare = compare3;
          loop$growing = prepend(new$1, List$Empty$const);
          loop$direction = direction$1;
          loop$prev = next;
          loop$acc = acc$1;
        }
      } else if ($ instanceof Eq) {
        let _block;
        if (direction instanceof Ascending) {
          _block = prepend(reverse(growing$1), acc);
        } else {
          _block = prepend(growing$1, acc);
        }
        let acc$1 = _block;
        if (rest$1 instanceof Empty) {
          return prepend(prepend(new$1, List$Empty$const), acc$1);
        } else {
          let next = rest$1.head;
          let rest$2 = rest$1.tail;
          let _block$1;
          let $1 = compare3(new$1, next);
          if ($1 instanceof Lt) {
            _block$1 = Sorting$Ascending$const;
          } else if ($1 instanceof Eq) {
            _block$1 = Sorting$Ascending$const;
          } else {
            _block$1 = Sorting$Descending$const;
          }
          let direction$1 = _block$1;
          loop$list = rest$2;
          loop$compare = compare3;
          loop$growing = prepend(new$1, List$Empty$const);
          loop$direction = direction$1;
          loop$prev = next;
          loop$acc = acc$1;
        }
      } else {
        loop$list = rest$1;
        loop$compare = compare3;
        loop$growing = growing$1;
        loop$direction = direction;
        loop$prev = new$1;
        loop$acc = acc;
      }
    }
  }
}
function sort(list, compare3) {
  if (list instanceof Empty) {
    return list;
  } else {
    let $ = list.tail;
    if ($ instanceof Empty) {
      return list;
    } else {
      let x = list.head;
      let y = $.head;
      let rest$1 = $.tail;
      let _block;
      let $1 = compare3(x, y);
      if ($1 instanceof Lt) {
        _block = Sorting$Ascending$const;
      } else if ($1 instanceof Eq) {
        _block = Sorting$Ascending$const;
      } else {
        _block = Sorting$Descending$const;
      }
      let direction = _block;
      let sequences$1 = sequences(rest$1, compare3, prepend(x, List$Empty$const), direction, y, List$Empty$const);
      return merge_all(sequences$1, Sorting$Ascending$const, compare3);
    }
  }
}
function repeat_loop(loop$item, loop$times, loop$acc) {
  while (true) {
    let item = loop$item;
    let times = loop$times;
    let acc = loop$acc;
    let $ = times <= 0;
    if ($) {
      return acc;
    } else {
      loop$item = item;
      loop$times = times - 1;
      loop$acc = prepend(item, acc);
    }
  }
}
function repeat(a, times) {
  return repeat_loop(a, times, List$Empty$const);
}
function each(loop$list, loop$f) {
  while (true) {
    let list = loop$list;
    let f = loop$f;
    if (list instanceof Empty) {
      return;
    } else {
      let first$1 = list.head;
      let rest$1 = list.tail;
      f(first$1);
      loop$list = rest$1;
      loop$f = f;
    }
  }
}
function max_loop(loop$list, loop$compare, loop$max) {
  while (true) {
    let list = loop$list;
    let compare3 = loop$compare;
    let max3 = loop$max;
    if (list instanceof Empty) {
      return max3;
    } else {
      let first$1 = list.head;
      let rest$1 = list.tail;
      let $ = compare3(first$1, max3);
      if ($ instanceof Lt) {
        loop$list = rest$1;
        loop$compare = compare3;
        loop$max = max3;
      } else if ($ instanceof Eq) {
        loop$list = rest$1;
        loop$compare = compare3;
        loop$max = max3;
      } else {
        loop$list = rest$1;
        loop$compare = compare3;
        loop$max = first$1;
      }
    }
  }
}
function max3(list, compare3) {
  if (list instanceof Empty) {
    return new Error(undefined);
  } else {
    let first$1 = list.head;
    let rest$1 = list.tail;
    return new Ok(max_loop(rest$1, compare3, first$1));
  }
}

// build/dev/javascript/gleam_stdlib/gleam/string_tree.mjs
class All extends CustomType {
}
var Direction$All$const = new All;

// build/dev/javascript/gleam_stdlib/gleam/string.mjs
class Leading extends CustomType {
}
var Direction$Leading$const = new Leading;

class Trailing extends CustomType {
}
var Direction$Trailing$const = new Trailing;
function split2(x, substring) {
  if (substring === "") {
    return graphemes(x);
  } else {
    let _pipe = x;
    let _pipe$1 = identity(_pipe);
    let _pipe$2 = split(_pipe$1, substring);
    return map2(_pipe$2, identity);
  }
}
function concat_loop(loop$strings, loop$accumulator) {
  while (true) {
    let strings = loop$strings;
    let accumulator = loop$accumulator;
    if (strings instanceof Empty) {
      return accumulator;
    } else {
      let string = strings.head;
      let strings$1 = strings.tail;
      loop$strings = strings$1;
      loop$accumulator = accumulator + string;
    }
  }
}
function concat2(strings) {
  return concat_loop(strings, "");
}
function join_loop(loop$strings, loop$separator, loop$accumulator) {
  while (true) {
    let strings = loop$strings;
    let separator = loop$separator;
    let accumulator = loop$accumulator;
    if (strings instanceof Empty) {
      return accumulator;
    } else {
      let string = strings.head;
      let strings$1 = strings.tail;
      loop$strings = strings$1;
      loop$separator = separator;
      loop$accumulator = accumulator + separator + string;
    }
  }
}
function join(strings, separator) {
  if (strings instanceof Empty) {
    return "";
  } else {
    let first$1 = strings.head;
    let rest = strings.tail;
    return join_loop(rest, separator, first$1);
  }
}
function trim(string) {
  let _pipe = string;
  let _pipe$1 = trim_start(_pipe);
  return trim_end(_pipe$1);
}

// build/dev/javascript/gleam_stdlib/gleam/dynamic/decode.mjs
class DecodeError extends CustomType {
  constructor(expected, found, path) {
    super();
    this.expected = expected;
    this.found = found;
    this.path = path;
  }
}
class Decoder extends CustomType {
  constructor(function$) {
    super();
    this.function = function$;
  }
}

class Found extends CustomType {
  constructor(value) {
    super();
    this.value = value;
  }
}
var Lookup$Found = (value) => new Found(value);
class Missing extends CustomType {
}
var Lookup$Missing$const = new Missing;
var Lookup$Missing = () => Lookup$Missing$const;
class InvalidIndex extends CustomType {
}
var Lookup$InvalidIndex$const = new InvalidIndex;
var Lookup$InvalidIndex = () => Lookup$InvalidIndex$const;
class InvalidKey extends CustomType {
}
var Lookup$InvalidKey$const = new InvalidKey;
var Lookup$InvalidKey = () => Lookup$InvalidKey$const;
var string = /* @__PURE__ */ new Decoder(decode_string);
function prefix_errors(key, errors) {
  let key$1 = key_to_string(key);
  return map2(errors, (error) => {
    return new DecodeError(error.expected, error.found, prepend(key$1, error.path));
  });
}
function continue_with_errors(next, data, field, earlier) {
  let $ = next(field).function(data);
  let $1 = $[1];
  if ($1 instanceof Empty) {
    let value = $[0];
    return [value, earlier];
  } else {
    let value = $[0];
    let later = $1;
    return [value, append(earlier, later)];
  }
}
function decode_error(expected, found) {
  return prepend(new DecodeError(expected, classify_dynamic(found), List$Empty$const), List$Empty$const);
}
function missing_field_error(key) {
  return prepend(new DecodeError("Field", "Nothing", prepend(key_to_string(key), List$Empty$const)), List$Empty$const);
}
function at(path, inner) {
  let decode_inner = inner.function;
  let step = (inner2, key) => {
    return (data) => {
      let $ = lookup_field(data, key);
      if ($ instanceof Found) {
        let child = $.value;
        let $1 = inner2(child);
        let $2 = $1[1];
        if ($2 instanceof Empty) {
          return $1;
        } else {
          let value = $1[0];
          let errors = $2;
          return [value, prefix_errors(key, errors)];
        }
      } else if ($ instanceof Missing) {
        return [decode_inner(data)[0], missing_field_error(key)];
      } else if ($ instanceof InvalidIndex) {
        return [decode_inner(data)[0], decode_error("Indexable", data)];
      } else {
        return [decode_inner(data)[0], decode_error("Dict", data)];
      }
    };
  };
  return new Decoder(fold_right(path, decode_inner, step));
}
function subfield(field_path, field_decoder, next) {
  let inner_decoder = at(field_path, field_decoder);
  let decode_inner = inner_decoder.function;
  return new Decoder((data) => {
    let $ = decode_inner(data);
    let $1 = $[1];
    if ($1 instanceof Empty) {
      let value = $[0];
      return next(value).function(data);
    } else {
      let value = $[0];
      let errors = $1;
      return continue_with_errors(next, data, value, errors);
    }
  });
}
function run(data, decoder) {
  let $ = decoder.function(data);
  let maybe_invalid_data = $[0];
  let errors = $[1];
  if (errors instanceof Empty) {
    return new Ok(maybe_invalid_data);
  } else {
    return new Error(errors);
  }
}
function success(data) {
  return new Decoder((_) => {
    return [data, List$Empty$const];
  });
}
function decode_string(data) {
  let $ = is_string(data);
  if ($) {
    return [identity2(data), List$Empty$const];
  } else {
    return ["", decode_error("String", data)];
  }
}
function map3(decoder, transformer) {
  return new Decoder((d) => {
    let $ = decoder.function(d);
    let data = $[0];
    let errors = $[1];
    return [transformer(data), errors];
  });
}
function identity2(value) {
  return value;
}

// build/dev/javascript/gleam_stdlib/gleam_stdlib.mjs
var Nil = undefined;
function identity(x) {
  return x;
}
function parse_int(value) {
  if (/^[-+]?(\d+)$/.test(value)) {
    return Result$Ok(parseInt(value));
  } else {
    return Result$Error(Nil);
  }
}
function to_string(term) {
  return term.toString();
}
function graphemes(string2) {
  const iterator = graphemes_iterator(string2);
  if (iterator) {
    return arrayToList(Array.from(iterator).map((item) => item.segment));
  } else {
    return arrayToList(string2.match(/./gsu));
  }
}
var segmenter = undefined;
function graphemes_iterator(string2) {
  if (globalThis.Intl && Intl.Segmenter) {
    segmenter ||= new Intl.Segmenter;
    return segmenter.segment(string2)[Symbol.iterator]();
  }
}
function split(xs, pattern) {
  return arrayToList(xs.split(pattern));
}
function starts_with(haystack, needle) {
  return haystack.startsWith(needle);
}
var unicode_whitespaces = [
  " ",
  "\t",
  `
`,
  "\v",
  "\f",
  "\r",
  "",
  "‎",
  "‏",
  "\u2028",
  "\u2029"
].join("");
var trim_start_regex = /* @__PURE__ */ new RegExp(`^[${unicode_whitespaces}]*`);
var trim_end_regex = /* @__PURE__ */ new RegExp(`[${unicode_whitespaces}]*$`);
function trim_start(string2) {
  return string2.replace(trim_start_regex, "");
}
function trim_end(string2) {
  return string2.replace(trim_end_regex, "");
}
function ceiling(float) {
  return Math.ceil(float);
}
function floor(float) {
  return Math.floor(float);
}
function round(float) {
  return Math.round(float);
}
function power(base, exponent) {
  return Math.pow(base, exponent);
}
function classify_dynamic(data) {
  if (typeof data === "string") {
    return "String";
  } else if (typeof data === "boolean") {
    return "Bool";
  } else if (isResult(data)) {
    return "Result";
  } else if (isList(data)) {
    return "List";
  } else if (data instanceof BitArray) {
    return "BitArray";
  } else if (data instanceof Dict) {
    return "Dict";
  } else if (Number.isInteger(data)) {
    return "Int";
  } else if (Array.isArray(data)) {
    return `Array`;
  } else if (typeof data === "number") {
    return "Float";
  } else if (data === null) {
    return "Nil";
  } else if (data === undefined) {
    return "Nil";
  } else {
    const type = typeof data;
    return type.charAt(0).toUpperCase() + type.slice(1);
  }
}
function byte_size(string2) {
  return new TextEncoder().encode(string2).length;
}
var MIN_I32 = -(2 ** 31);
var MAX_I32 = 2 ** 31 - 1;
var U32 = 2 ** 32;
var MAX_SAFE = Number.MAX_SAFE_INTEGER;
var MIN_SAFE = Number.MIN_SAFE_INTEGER;
function float_to_string(float) {
  const string2 = float.toString().replace("+", "");
  if (string2.indexOf(".") >= 0) {
    return string2;
  } else {
    const index2 = string2.indexOf("e");
    if (index2 >= 0) {
      return string2.slice(0, index2) + ".0" + string2.slice(index2);
    } else if (globalThis.Number.isInteger(float)) {
      return string2 + ".0";
    } else {
      return "//js(" + string2 + ")";
    }
  }
}

class Inspector {
  #references = new Set;
  inspect(v) {
    const t = typeof v;
    if (v === true)
      return "True";
    if (v === false)
      return "False";
    if (v === null)
      return "//js(null)";
    if (v === undefined)
      return "Nil";
    if (t === "string")
      return this.#string(v);
    if (t === "bigint" || Number.isSafeInteger(v))
      return v.toString();
    if (t === "number")
      return float_to_string(v);
    if (v instanceof UtfCodepoint)
      return this.#utfCodepoint(v);
    if (v instanceof BitArray)
      return this.#bit_array(v);
    if (v instanceof RegExp)
      return `//js(${v})`;
    if (v instanceof Date)
      return `//js(Date("${v.toISOString()}"))`;
    if (v instanceof globalThis.Error)
      return `//js(${v.toString()})`;
    if (v instanceof Function) {
      const args = [];
      for (const i of Array(v.length).keys())
        args.push(String.fromCharCode(i + 97));
      return `//fn(${args.join(", ")}) { ... }`;
    }
    if (this.#references.size === this.#references.add(v).size) {
      return "//js(circular reference)";
    }
    let printed;
    if (Array.isArray(v)) {
      printed = `#(${v.map((v2) => this.inspect(v2)).join(", ")})`;
    } else if (isList(v)) {
      printed = this.#list(v);
    } else if (v instanceof CustomType) {
      printed = this.#customType(v);
    } else if (v instanceof Dict) {
      printed = this.#dict(v);
    } else if (v instanceof Set) {
      return `//js(Set(${[...v].map((v2) => this.inspect(v2)).join(", ")}))`;
    } else {
      printed = this.#object(v);
    }
    this.#references.delete(v);
    return printed;
  }
  #object(v) {
    const name = Object.getPrototypeOf(v)?.constructor?.name || "Object";
    const props = [];
    for (const k of Object.keys(v)) {
      props.push(`${this.inspect(k)}: ${this.inspect(v[k])}`);
    }
    const body = props.length ? " " + props.join(", ") + " " : "";
    const head = name === "Object" ? "" : name + " ";
    return `//js(${head}{${body}})`;
  }
  #dict(map4) {
    let body = "dict.from_list([";
    let first2 = true;
    body = fold(map4, body, (body2, key, value) => {
      if (!first2)
        body2 = body2 + ", ";
      first2 = false;
      return body2 + "#(" + this.inspect(key) + ", " + this.inspect(value) + ")";
    });
    return body + "])";
  }
  #customType(record) {
    const props = Object.keys(record).map((label) => {
      const value = this.inspect(record[label]);
      return isNaN(parseInt(label)) ? `${label}: ${value}` : value;
    }).join(", ");
    return props ? `${record.constructor.name}(${props})` : record.constructor.name;
  }
  #list(list) {
    if (List$isEmpty(list)) {
      return "[]";
    }
    let char_out = 'charlist.from_string("';
    let list_out = "[";
    let current = list;
    while (List$isNonEmpty(current)) {
      let element = current.head;
      current = current.tail;
      if (list_out !== "[") {
        list_out += ", ";
      }
      list_out += this.inspect(element);
      if (char_out) {
        if (Number.isInteger(element) && element >= 32 && element <= 126) {
          char_out += String.fromCharCode(element);
        } else {
          char_out = null;
        }
      }
    }
    if (char_out) {
      return char_out + '")';
    } else {
      return list_out + "]";
    }
  }
  #string(str) {
    let new_str = '"';
    for (let i = 0;i < str.length; i++) {
      const char = str[i];
      switch (char) {
        case `
`:
          new_str += "\\n";
          break;
        case "\r":
          new_str += "\\r";
          break;
        case "\t":
          new_str += "\\t";
          break;
        case "\f":
          new_str += "\\f";
          break;
        case "\\":
          new_str += "\\\\";
          break;
        case '"':
          new_str += "\\\"";
          break;
        default:
          if (char < " " || char > "~" && char < " ") {
            new_str += "\\u{" + char.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0") + "}";
          } else {
            new_str += char;
          }
      }
    }
    new_str += '"';
    return new_str;
  }
  #utfCodepoint(codepoint2) {
    return `//utfcodepoint(${String.fromCodePoint(codepoint2.value)})`;
  }
  #bit_array(bits2) {
    if (bits2.bitSize === 0) {
      return "<<>>";
    }
    let acc = "<<";
    for (let i = 0;i < bits2.byteSize - 1; i++) {
      acc += bits2.byteAt(i).toString();
      acc += ", ";
    }
    if (bits2.byteSize * 8 === bits2.bitSize) {
      acc += bits2.byteAt(bits2.byteSize - 1).toString();
    } else {
      const trailingBitsCount = bits2.bitSize % 8;
      acc += bits2.byteAt(bits2.byteSize - 1) >> 8 - trailingBitsCount;
      acc += `:size(${trailingBitsCount})`;
    }
    acc += ">>";
    return acc;
  }
}
function key_to_string(key) {
  if (typeof key === "string")
    return key;
  if (Number.isInteger(key))
    return "" + key;
  if (typeof key === "number")
    return float_to_string(key);
  return "<" + classify_dynamic(key) + ">";
}
function lookup_field(data, key) {
  if (data instanceof Dict) {
    const result = get(data, key);
    return Result$isOk(result) ? Lookup$Found(Result$Ok$0(result)) : Lookup$Missing();
  }
  if (data instanceof WeakMap || data instanceof Map) {
    return data.has(key) ? Lookup$Found(data.get(key)) : Lookup$Missing();
  }
  const key_is_int = Number.isInteger(key);
  if (key_is_int && key >= 0 && key < 8 && isList(data)) {
    for (let i = 0;List$isNonEmpty(data); i++, data = List$NonEmpty$rest(data)) {
      if (i === key)
        return Lookup$Found(List$NonEmpty$first(data));
    }
    return Lookup$InvalidIndex();
  }
  if (data !== null && typeof data === "object") {
    return key in data ? Lookup$Found(data[key]) : Lookup$Missing();
  }
  return key_is_int ? Lookup$InvalidIndex() : Lookup$InvalidKey();
}
function is_string(data) {
  return typeof data === "string";
}
function arrayToList(array) {
  let list = List$Empty();
  let i = array.length;
  while (i--) {
    list = List$NonEmpty(array[i], list);
  }
  return list;
}
function isList(data) {
  return List$isEmpty(data) || List$isNonEmpty(data);
}
function isResult(data) {
  return Result$isOk(data) || Result$isError(data);
}
// build/dev/javascript/gleam_erlang/gleam/erlang/process.mjs
class Normal extends CustomType {
}
var ExitReason$Normal$const = new Normal;
class Killed extends CustomType {
}
var ExitReason$Killed$const = new Killed;
class Anything extends CustomType {
}
var AnythingSelectorTag$Anything$const = new Anything;

class Process extends CustomType {
}
var ProcessMonitorFlag$Process$const = new Process;
class TimerNotFound extends CustomType {
}
var Cancelled$TimerNotFound$const = new TimerNotFound;
class Kill extends CustomType {
}
var KillFlag$Kill$const = new Kill;

// build/dev/javascript/gleam_stdlib/gleam/result.mjs
function map4(result, fun) {
  if (result instanceof Ok) {
    let x = result[0];
    return new Ok(fun(x));
  } else {
    return result;
  }
}
function try$(result, fun) {
  if (result instanceof Ok) {
    let x = result[0];
    return fun(x);
  } else {
    return result;
  }
}
function unwrap(result, default$) {
  if (result instanceof Ok) {
    let v = result[0];
    return v;
  } else {
    return default$;
  }
}
function all(results) {
  return try_map(results, (result) => {
    return result;
  });
}
// build/dev/javascript/gleam_otp/gleam/otp/system.mjs
class Running extends CustomType {
}
var Mode$Running$const = new Running;
class Suspended extends CustomType {
}
var Mode$Suspended$const = new Suspended;
class NoDebug extends CustomType {
}
var DebugOption$NoDebug$const = new NoDebug;

// build/dev/javascript/gleam_otp/gleam/otp/actor.mjs
class InitTimeout extends CustomType {
}
var StartError$InitTimeout$const = new InitTimeout;

// build/dev/javascript/gleam_otp/gleam/otp/supervision.mjs
class Permanent extends CustomType {
}
var Restart$Permanent$const = new Permanent;
class Transient extends CustomType {
}
var Restart$Transient$const = new Transient;
class Temporary extends CustomType {
}
var Restart$Temporary$const = new Temporary;
class Supervisor extends CustomType {
}
var ChildType$Supervisor$const = new Supervisor;

// build/dev/javascript/gleam_otp/gleam/otp/factory_supervisor.mjs
class SimpleOneForOne extends CustomType {
}
var Strategy$SimpleOneForOne$const = new SimpleOneForOne;

// build/dev/javascript/gleam_stdlib/gleam/bool.mjs
function guard(requirement, consequence, alternative) {
  if (requirement) {
    return consequence;
  } else {
    return alternative();
  }
}

// build/dev/javascript/gleam_stdlib/gleam/function.mjs
function identity3(x) {
  return x;
}
// build/dev/javascript/gleam_json/gleam_json_ffi.mjs
function identity4(x) {
  return x;
}

// build/dev/javascript/gleam_json/gleam/json.mjs
class UnexpectedEndOfInput extends CustomType {
}
var DecodeError$UnexpectedEndOfInput$const = new UnexpectedEndOfInput;
function string2(input) {
  return identity4(input);
}
function bool(input) {
  return identity4(input);
}
// build/dev/javascript/houdini/houdini.ffi.mjs
function escape(string3) {
  return string3.replaceAll(/[><&"']/g, (replaced) => {
    switch (replaced) {
      case ">":
        return "&gt;";
      case "<":
        return "&lt;";
      case "'":
        return "&#39;";
      case "&":
        return "&amp;";
      case '"':
        return "&quot;";
      default:
        return replaced;
    }
  });
}

// build/dev/javascript/lustre/lustre/internals/constants.mjs
var empty_list = List$Empty$const;
var error_nil = /* @__PURE__ */ new Error(undefined);
function singleton_list(item) {
  return prepend(item, empty_list);
}

// build/dev/javascript/lustre/lustre/vdom/vattr.ffi.mjs
var GT = /* @__PURE__ */ Order$Gt();
var LT = /* @__PURE__ */ Order$Lt();
var EQ = /* @__PURE__ */ Order$Eq();
function compare3(a, b) {
  if (a.name === b.name) {
    return EQ;
  } else if (a.name < b.name) {
    return LT;
  } else {
    return GT;
  }
}

// build/dev/javascript/lustre/lustre/vdom/vattr.mjs
class Attribute extends CustomType {
  constructor(kind, name, value) {
    super();
    this.kind = kind;
    this.name = name;
    this.value = value;
  }
}
class Property extends CustomType {
  constructor(kind, name, value) {
    super();
    this.kind = kind;
    this.name = name;
    this.value = value;
  }
}
class Event2 extends CustomType {
  constructor(kind, name, handler, include, prevent_default, stop_propagation, debounce, throttle) {
    super();
    this.kind = kind;
    this.name = name;
    this.handler = handler;
    this.include = include;
    this.prevent_default = prevent_default;
    this.stop_propagation = stop_propagation;
    this.debounce = debounce;
    this.throttle = throttle;
  }
}
class Handler extends CustomType {
  constructor(prevent_default, stop_propagation, message) {
    super();
    this.prevent_default = prevent_default;
    this.stop_propagation = stop_propagation;
    this.message = message;
  }
}
class Never extends CustomType {
  constructor(kind) {
    super();
    this.kind = kind;
  }
}
var attribute_kind = 0;
var property_kind = 1;
var event_kind = 2;
var never_kind = 0;
var never = /* @__PURE__ */ new Never(never_kind);
var always_kind = 2;
function attribute(name, value) {
  return new Attribute(attribute_kind, name, value);
}
function property(name, value) {
  return new Property(property_kind, name, value);
}
function event(name, handler, include, prevent_default, stop_propagation, debounce, throttle) {
  return new Event2(event_kind, name, handler, include, prevent_default, stop_propagation, debounce, throttle);
}
function merge(loop$attributes, loop$merged) {
  while (true) {
    let attributes = loop$attributes;
    let merged = loop$merged;
    if (attributes instanceof Empty) {
      return merged;
    } else {
      let $ = attributes.head;
      if ($ instanceof Attribute) {
        let $1 = $.name;
        if ($1 === "") {
          let rest = attributes.tail;
          loop$attributes = rest;
          loop$merged = merged;
        } else if ($1 === "class") {
          let $2 = $.value;
          if ($2 === "") {
            let rest = attributes.tail;
            loop$attributes = rest;
            loop$merged = merged;
          } else {
            let $3 = attributes.tail;
            if ($3 instanceof Empty) {
              let attribute$1 = $;
              let rest = $3;
              loop$attributes = rest;
              loop$merged = prepend(attribute$1, merged);
            } else {
              let $4 = $3.head;
              if ($4 instanceof Attribute && $4.name === "class") {
                let kind = $.kind;
                let class1 = $2;
                let rest = $3.tail;
                let class2 = $4.value;
                let value = class1 + " " + class2;
                let attribute$1 = new Attribute(kind, "class", value);
                loop$attributes = prepend(attribute$1, rest);
                loop$merged = merged;
              } else {
                let attribute$1 = $;
                let rest = $3;
                loop$attributes = rest;
                loop$merged = prepend(attribute$1, merged);
              }
            }
          }
        } else if ($1 === "style") {
          let $2 = $.value;
          if ($2 === "") {
            let rest = attributes.tail;
            loop$attributes = rest;
            loop$merged = merged;
          } else {
            let $3 = attributes.tail;
            if ($3 instanceof Empty) {
              let attribute$1 = $;
              let rest = $3;
              loop$attributes = rest;
              loop$merged = prepend(attribute$1, merged);
            } else {
              let $4 = $3.head;
              if ($4 instanceof Attribute && $4.name === "style") {
                let kind = $.kind;
                let style1 = $2;
                let rest = $3.tail;
                let style2 = $4.value;
                let value = style1 + ";" + style2;
                let attribute$1 = new Attribute(kind, "style", value);
                loop$attributes = prepend(attribute$1, rest);
                loop$merged = merged;
              } else {
                let attribute$1 = $;
                let rest = $3;
                loop$attributes = rest;
                loop$merged = prepend(attribute$1, merged);
              }
            }
          }
        } else {
          let attribute$1 = $;
          let rest = attributes.tail;
          loop$attributes = rest;
          loop$merged = prepend(attribute$1, merged);
        }
      } else {
        let attribute$1 = $;
        let rest = attributes.tail;
        loop$attributes = rest;
        loop$merged = prepend(attribute$1, merged);
      }
    }
  }
}
function prepare(attributes) {
  if (attributes instanceof Empty) {
    return attributes;
  } else if (attributes.tail instanceof Empty) {
    return attributes;
  } else {
    let _pipe = attributes;
    let _pipe$1 = sort(_pipe, (a, b) => {
      return compare3(b, a);
    });
    return merge(_pipe$1, empty_list);
  }
}

// build/dev/javascript/lustre/lustre/attribute.mjs
function attribute2(name, value) {
  return attribute(name, value);
}
function property2(name, value) {
  return property(name, value);
}
function boolean_attribute(name, value) {
  if (value) {
    return attribute2(name, "");
  } else {
    return property2(name, bool(false));
  }
}
function class$(name) {
  return attribute2("class", name);
}
function none() {
  return class$("");
}
function id(value) {
  return attribute2("id", value);
}
function style(property3, value) {
  if (property3 === "") {
    return class$("");
  } else if (value === "") {
    return class$("");
  } else {
    return attribute2("style", property3 + ":" + value + ";");
  }
}
function disabled(is_disabled) {
  return boolean_attribute("disabled", is_disabled);
}

// build/dev/javascript/lustre/lustre/effect.mjs
class Effect extends CustomType {
  constructor(synchronous, before_paint, after_paint) {
    super();
    this.synchronous = synchronous;
    this.before_paint = before_paint;
    this.after_paint = after_paint;
  }
}

class Actions extends CustomType {
  constructor(dispatch, emit, select, root, provide, subscribe, unsubscribe) {
    super();
    this.dispatch = dispatch;
    this.emit = emit;
    this.select = select;
    this.root = root;
    this.provide = provide;
    this.subscribe = subscribe;
    this.unsubscribe = unsubscribe;
  }
}
var empty = /* @__PURE__ */ new Effect(empty_list, empty_list, empty_list);
function none2() {
  return empty;
}
function from(effect) {
  let task = (actions) => {
    let dispatch = actions.dispatch;
    return effect(dispatch);
  };
  return new Effect(singleton_list(task), empty.before_paint, empty.after_paint);
}
function do_comap_select(_, _1, _2) {
  return;
}
function do_comap_actions(actions, f) {
  return new Actions((message) => {
    return actions.dispatch(f(message));
  }, actions.emit, (selector) => {
    return do_comap_select(actions, selector, f);
  }, actions.root, actions.provide, (name, decoder) => {
    return actions.subscribe(name, map3(decoder, f));
  }, actions.unsubscribe);
}
function do_map(effects, f) {
  return map2(effects, (effect) => {
    return (actions) => {
      return effect(do_comap_actions(actions, f));
    };
  });
}
function map5(effect, f) {
  return new Effect(do_map(effect.synchronous, f), do_map(effect.before_paint, f), do_map(effect.after_paint, f));
}
function perform(effect, dispatch, emit, select, root, provide, subscribe, unsubscribe) {
  let actions = new Actions(dispatch, emit, select, root, provide, subscribe, unsubscribe);
  return each(effect.synchronous, (run2) => {
    return run2(actions);
  });
}

// build/dev/javascript/lustre/lustre/internals/mutable_map.ffi.mjs
function empty2() {
  return null;
}
function get2(map6, key) {
  return map6?.get(key);
}
function get_or_compute(map6, key, compute) {
  return map6?.get(key) ?? compute();
}
function has_key(map6, key) {
  return map6 && map6.has(key);
}
function insert2(map6, key, value) {
  map6 ??= new Map;
  map6.set(key, value);
  return map6;
}
function remove(map6, key) {
  map6?.delete(key);
  return map6;
}

// build/dev/javascript/lustre/lustre/internals/ref.ffi.mjs
function sameValueZero(x, y) {
  if (typeof x === "number" && typeof y === "number") {
    return x === y || x !== x && y !== y;
  }
  return x === y;
}

// build/dev/javascript/lustre/lustre/internals/ref.mjs
function equal_lists(loop$xs, loop$ys) {
  while (true) {
    let xs = loop$xs;
    let ys = loop$ys;
    if (xs instanceof Empty) {
      if (ys instanceof Empty) {
        return true;
      } else {
        return false;
      }
    } else if (ys instanceof Empty) {
      return false;
    } else {
      let x = xs.head;
      let xs$1 = xs.tail;
      let y = ys.head;
      let ys$1 = ys.tail;
      let $ = sameValueZero(x, y);
      if ($) {
        loop$xs = xs$1;
        loop$ys = ys$1;
      } else {
        return $;
      }
    }
  }
}

// build/dev/javascript/lustre/lustre/vdom/vnode.mjs
class Fragment extends CustomType {
  constructor(kind, key, children, keyed_children) {
    super();
    this.kind = kind;
    this.key = key;
    this.children = children;
    this.keyed_children = keyed_children;
  }
}
class Element extends CustomType {
  constructor(kind, key, namespace, tag, attributes, children, keyed_children, self_closing, void$) {
    super();
    this.kind = kind;
    this.key = key;
    this.namespace = namespace;
    this.tag = tag;
    this.attributes = attributes;
    this.children = children;
    this.keyed_children = keyed_children;
    this.self_closing = self_closing;
    this.void = void$;
  }
}
class Text extends CustomType {
  constructor(kind, key, content) {
    super();
    this.kind = kind;
    this.key = key;
    this.content = content;
  }
}
class UnsafeInnerHtml extends CustomType {
  constructor(kind, key, namespace, tag, attributes, inner_html) {
    super();
    this.kind = kind;
    this.key = key;
    this.namespace = namespace;
    this.tag = tag;
    this.attributes = attributes;
    this.inner_html = inner_html;
  }
}
class Map2 extends CustomType {
  constructor(kind, key, mapper, child) {
    super();
    this.kind = kind;
    this.key = key;
    this.mapper = mapper;
    this.child = child;
  }
}
class Memo extends CustomType {
  constructor(kind, key, dependencies, view) {
    super();
    this.kind = kind;
    this.key = key;
    this.dependencies = dependencies;
    this.view = view;
  }
}
var fragment_kind = 0;
var element_kind = 1;
var text_kind = 2;
var unsafe_inner_html_kind = 3;
var map_kind = 4;
var memo_kind = 5;
function fragment(key, children, keyed_children) {
  return new Fragment(fragment_kind, key, children, keyed_children);
}
function element(key, namespace, tag, attributes, children, keyed_children, self_closing, void$) {
  return new Element(element_kind, key, namespace, tag, prepare(attributes), children, keyed_children, self_closing, void$);
}
function is_void_html_element(tag, namespace) {
  if (namespace === "") {
    if (tag === "area") {
      return true;
    } else if (tag === "base") {
      return true;
    } else if (tag === "br") {
      return true;
    } else if (tag === "col") {
      return true;
    } else if (tag === "embed") {
      return true;
    } else if (tag === "hr") {
      return true;
    } else if (tag === "img") {
      return true;
    } else if (tag === "input") {
      return true;
    } else if (tag === "link") {
      return true;
    } else if (tag === "meta") {
      return true;
    } else if (tag === "param") {
      return true;
    } else if (tag === "source") {
      return true;
    } else if (tag === "track") {
      return true;
    } else if (tag === "wbr") {
      return true;
    } else {
      return false;
    }
  } else {
    return false;
  }
}
function text(key, content) {
  return new Text(text_kind, key, content);
}
function unsafe_inner_html(key, namespace, tag, attributes, inner_html) {
  return new UnsafeInnerHtml(unsafe_inner_html_kind, key, namespace, tag, prepare(attributes), inner_html);
}
function map6(element2, mapper) {
  if (element2 instanceof Map2) {
    let child_mapper = element2.mapper;
    return new Map2(map_kind, element2.key, (handler) => {
      return identity3(mapper)(child_mapper(handler));
    }, identity3(element2.child));
  } else {
    return new Map2(map_kind, element2.key, identity3(mapper), identity3(element2));
  }
}
function memo(key, dependencies, view) {
  return new Memo(memo_kind, key, dependencies, view);
}
function to_keyed(key, node) {
  if (node instanceof Fragment) {
    return new Fragment(node.kind, key, node.children, node.keyed_children);
  } else if (node instanceof Element) {
    return new Element(node.kind, key, node.namespace, node.tag, node.attributes, node.children, node.keyed_children, node.self_closing, node.void);
  } else if (node instanceof Text) {
    return new Text(node.kind, key, node.content);
  } else if (node instanceof UnsafeInnerHtml) {
    return new UnsafeInnerHtml(node.kind, key, node.namespace, node.tag, node.attributes, node.inner_html);
  } else if (node instanceof Map2) {
    let child = node.child;
    return new Map2(node.kind, key, node.mapper, to_keyed(key, child));
  } else {
    let view = node.view;
    return new Memo(node.kind, key, node.dependencies, () => {
      return to_keyed(key, view());
    });
  }
}

// build/dev/javascript/lustre/lustre/element.mjs
class Html extends CustomType {
}
var DocumentType$Html$const = new Html;

class HeadOnly extends CustomType {
}
var DocumentType$HeadOnly$const = new HeadOnly;

class BodyOnly extends CustomType {
}
var DocumentType$BodyOnly$const = new BodyOnly;

class HeadAndBody extends CustomType {
}
var DocumentType$HeadAndBody$const = new HeadAndBody;

class Other extends CustomType {
}
var DocumentType$Other$const = new Other;
function element2(tag, attributes, children) {
  return element("", "", tag, attributes, children, empty2(), false, is_void_html_element(tag, ""));
}
function namespaced(namespace, tag, attributes, children) {
  return element("", namespace, tag, attributes, children, empty2(), false, is_void_html_element(tag, namespace));
}
function text2(content) {
  return text("", content);
}
function none3() {
  return text("", "");
}
function fragment2(children) {
  return fragment("", children, empty2());
}
function unsafe_raw_html(namespace, tag, attributes, inner_html) {
  return unsafe_inner_html("", namespace, tag, attributes, inner_html);
}
function memo2(dependencies, view) {
  return memo("", dependencies, view);
}
function ref(value) {
  return identity3(value);
}
function map7(element3, f) {
  return map6(element3, f);
}

// build/dev/javascript/lustre/lustre/element/html.mjs
function text3(content) {
  return text2(content);
}
function style2(attrs, css) {
  return unsafe_raw_html("", "style", attrs, css);
}
function h3(attrs, children) {
  return element2("h3", attrs, children);
}
function main(attrs, children) {
  return element2("main", attrs, children);
}
function div(attrs, children) {
  return element2("div", attrs, children);
}
function p(attrs, children) {
  return element2("p", attrs, children);
}
function span(attrs, children) {
  return element2("span", attrs, children);
}
function svg(attrs, children) {
  return namespaced("http://www.w3.org/2000/svg", "svg", attrs, children);
}
function button(attrs, children) {
  return element2("button", attrs, children);
}
function textarea(attrs, content) {
  return element2("textarea", prepend(property2("value", string2(content)), attrs), prepend(text2(content), List$Empty$const));
}

// build/dev/javascript/lustre/lustre/vdom/patch.mjs
class Patch extends CustomType {
  constructor(index2, path, removed, changes, children) {
    super();
    this.index = index2;
    this.path = path;
    this.removed = removed;
    this.changes = changes;
    this.children = children;
  }
}
class ReplaceText extends CustomType {
  constructor(kind, content) {
    super();
    this.kind = kind;
    this.content = content;
  }
}
class ReplaceInnerHtml extends CustomType {
  constructor(kind, inner_html) {
    super();
    this.kind = kind;
    this.inner_html = inner_html;
  }
}
class Update extends CustomType {
  constructor(kind, added, removed) {
    super();
    this.kind = kind;
    this.added = added;
    this.removed = removed;
  }
}
class Move extends CustomType {
  constructor(kind, key, before) {
    super();
    this.kind = kind;
    this.key = key;
    this.before = before;
  }
}
class Replace extends CustomType {
  constructor(kind, index2, with$) {
    super();
    this.kind = kind;
    this.index = index2;
    this.with = with$;
  }
}
class Remove extends CustomType {
  constructor(kind, index2) {
    super();
    this.kind = kind;
    this.index = index2;
  }
}
class Insert extends CustomType {
  constructor(kind, children, before) {
    super();
    this.kind = kind;
    this.children = children;
    this.before = before;
  }
}
var replace_text_kind = 0;
var replace_inner_html_kind = 1;
var update_kind = 2;
var move_kind = 3;
var remove_kind = 4;
var replace_kind = 5;
var insert_kind = 6;
function new$3(index2, removed, changes, children) {
  return new Patch(index2, empty_list, removed, changes, children);
}
function replace_text(content) {
  return new ReplaceText(replace_text_kind, content);
}
function replace_inner_html(inner_html) {
  return new ReplaceInnerHtml(replace_inner_html_kind, inner_html);
}
function update(added, removed) {
  return new Update(update_kind, added, removed);
}
function move(key, before) {
  return new Move(move_kind, key, before);
}
function remove2(index2) {
  return new Remove(remove_kind, index2);
}
function replace2(index2, with$) {
  return new Replace(replace_kind, index2, with$);
}
function insert3(children, before) {
  return new Insert(insert_kind, children, before);
}
function add_parent(child, index2) {
  return new Patch(index2, prepend(child.index, child.path), child.removed, child.changes, child.children);
}

// build/dev/javascript/lustre/lustre/runtime/transport.mjs
class Mount extends CustomType {
  constructor(kind, open_shadow_root, will_adopt_styles, observed_attributes, observed_properties, requested_contexts, provided_contexts, vdom, memos) {
    super();
    this.kind = kind;
    this.open_shadow_root = open_shadow_root;
    this.will_adopt_styles = will_adopt_styles;
    this.observed_attributes = observed_attributes;
    this.observed_properties = observed_properties;
    this.requested_contexts = requested_contexts;
    this.provided_contexts = provided_contexts;
    this.vdom = vdom;
    this.memos = memos;
  }
}
class Reconcile extends CustomType {
  constructor(kind, patch, memos) {
    super();
    this.kind = kind;
    this.patch = patch;
    this.memos = memos;
  }
}
class Emit extends CustomType {
  constructor(kind, name, data) {
    super();
    this.kind = kind;
    this.name = name;
    this.data = data;
  }
}
class Provide extends CustomType {
  constructor(kind, key, value) {
    super();
    this.kind = kind;
    this.key = key;
    this.value = value;
  }
}
class Subscribe extends CustomType {
  constructor(kind, key) {
    super();
    this.kind = kind;
    this.key = key;
  }
}
class Unsubscribe extends CustomType {
  constructor(kind, key) {
    super();
    this.kind = kind;
    this.key = key;
  }
}
class Batch extends CustomType {
  constructor(kind, messages) {
    super();
    this.kind = kind;
    this.messages = messages;
  }
}
var ServerMessage$isBatch = (value) => value instanceof Batch;
class AttributeChanged extends CustomType {
  constructor(kind, name, value) {
    super();
    this.kind = kind;
    this.name = name;
    this.value = value;
  }
}
var ServerMessage$isAttributeChanged = (value) => value instanceof AttributeChanged;
class PropertyChanged extends CustomType {
  constructor(kind, name, value) {
    super();
    this.kind = kind;
    this.name = name;
    this.value = value;
  }
}
var ServerMessage$isPropertyChanged = (value) => value instanceof PropertyChanged;
class EventFired extends CustomType {
  constructor(kind, path, name, event2) {
    super();
    this.kind = kind;
    this.path = path;
    this.name = name;
    this.event = event2;
  }
}
var ServerMessage$isEventFired = (value) => value instanceof EventFired;
class ContextProvided extends CustomType {
  constructor(kind, key, value) {
    super();
    this.kind = kind;
    this.key = key;
    this.value = value;
  }
}
var ServerMessage$isContextProvided = (value) => value instanceof ContextProvided;
var mount_kind = 0;
var reconcile_kind = 1;
var emit_kind = 2;
var provide_kind = 3;
var subscribe_kind = 4;
var unsubscribe_kind = 5;
function mount(open_shadow_root, will_adopt_styles, observed_attributes, observed_properties, requested_contexts, provided_contexts, vdom, memos) {
  return new Mount(mount_kind, open_shadow_root, will_adopt_styles, observed_attributes, observed_properties, requested_contexts, provided_contexts, vdom, memos);
}
function reconcile(patch, memos) {
  return new Reconcile(reconcile_kind, patch, memos);
}
function emit(name, data) {
  return new Emit(emit_kind, name, data);
}
function provide(key, value) {
  return new Provide(provide_kind, key, value);
}
function subscribe(key) {
  return new Subscribe(subscribe_kind, key);
}
function unsubscribe(key) {
  return new Unsubscribe(unsubscribe_kind, key);
}

// build/dev/javascript/lustre/lustre/vdom/path.mjs
class Root extends CustomType {
}
var Path$Root$const = new Root;

class Key extends CustomType {
  constructor(key, parent) {
    super();
    this.key = key;
    this.parent = parent;
  }
}

class Index extends CustomType {
  constructor(index2, parent) {
    super();
    this.index = index2;
    this.parent = parent;
  }
}

class Subtree extends CustomType {
  constructor(parent) {
    super();
    this.parent = parent;
  }
}
var separator_subtree = "\r";
var separator_element = "\t";
var separator_event = `
`;
var root = Path$Root$const;
function finish_to_string(acc) {
  if (acc instanceof Empty) {
    return "";
  } else {
    let segments = acc.tail;
    return concat2(segments);
  }
}
function do_to_string(loop$full, loop$path, loop$acc) {
  while (true) {
    let full = loop$full;
    let path = loop$path;
    let acc = loop$acc;
    if (path instanceof Root) {
      return finish_to_string(acc);
    } else if (path instanceof Key) {
      let key = path.key;
      let parent = path.parent;
      loop$full = full;
      loop$path = parent;
      loop$acc = prepend(separator_element, prepend(key, acc));
    } else if (path instanceof Index) {
      let index2 = path.index;
      let parent = path.parent;
      let acc$1 = prepend(separator_element, prepend(to_string(index2), acc));
      loop$full = full;
      loop$path = parent;
      loop$acc = acc$1;
    } else if (!full) {
      return finish_to_string(acc);
    } else {
      let parent = path.parent;
      if (acc instanceof Empty) {
        loop$full = full;
        loop$path = parent;
        loop$acc = acc;
      } else {
        let acc$1 = acc.tail;
        loop$full = full;
        loop$path = parent;
        loop$acc = prepend(separator_subtree, acc$1);
      }
    }
  }
}
function to_string3(path) {
  return do_to_string(true, path, empty_list);
}
function do_matches(loop$path, loop$candidates) {
  while (true) {
    let path = loop$path;
    let candidates = loop$candidates;
    if (candidates instanceof Empty) {
      return false;
    } else {
      let candidate = candidates.head;
      let rest = candidates.tail;
      let $ = starts_with(path, candidate);
      if ($) {
        return $;
      } else {
        loop$path = path;
        loop$candidates = rest;
      }
    }
  }
}
function matches(path, candidates) {
  if (candidates instanceof Empty) {
    return false;
  } else {
    return do_matches(to_string3(path), candidates);
  }
}
function split_subtree_path(path) {
  return split2(path, separator_subtree);
}
function add2(parent, index2, key) {
  if (key === "") {
    return new Index(index2, parent);
  } else {
    return new Key(key, parent);
  }
}
function subtree(path) {
  return new Subtree(path);
}
function event2(path, event3) {
  return do_to_string(false, path, prepend(separator_event, prepend(event3, empty_list)));
}
function child(path) {
  return do_to_string(false, path, empty_list);
}

// build/dev/javascript/lustre/lustre/vdom/cache.mjs
class Cache extends CustomType {
  constructor(events, vdoms, old_vdoms, dispatched_paths, next_dispatched_paths) {
    super();
    this.events = events;
    this.vdoms = vdoms;
    this.old_vdoms = old_vdoms;
    this.dispatched_paths = dispatched_paths;
    this.next_dispatched_paths = next_dispatched_paths;
  }
}

class Events extends CustomType {
  constructor(handlers, children) {
    super();
    this.handlers = handlers;
    this.children = children;
  }
}

class Child extends CustomType {
  constructor(mapper, events) {
    super();
    this.mapper = mapper;
    this.events = events;
  }
}

class AddedChildren extends CustomType {
  constructor(handlers, children, vdoms) {
    super();
    this.handlers = handlers;
    this.children = children;
    this.vdoms = vdoms;
  }
}

class DecodedEvent extends CustomType {
  constructor(path, handler) {
    super();
    this.path = path;
    this.handler = handler;
  }
}

class DispatchedEvent extends CustomType {
  constructor(path) {
    super();
    this.path = path;
  }
}
function compose_mapper(mapper, child_mapper) {
  return (message) => {
    return mapper(child_mapper(message));
  };
}
function new_events() {
  return new Events(empty2(), empty2());
}
function new$4() {
  return new Cache(new_events(), empty2(), empty2(), empty_list, empty_list);
}
function do_add_event(handlers, path, name, handler) {
  return insert2(handlers, event2(path, name), handler);
}
function add_attributes(handlers, path, attributes) {
  return fold2(attributes, handlers, (events, attribute3) => {
    if (attribute3 instanceof Event2) {
      let name = attribute3.name;
      let handler = attribute3.handler;
      return do_add_event(events, path, name, handler);
    } else {
      return events;
    }
  });
}
function do_add_children(loop$handlers, loop$children, loop$vdoms, loop$parent, loop$child_index, loop$nodes) {
  while (true) {
    let handlers = loop$handlers;
    let children = loop$children;
    let vdoms = loop$vdoms;
    let parent = loop$parent;
    let child_index = loop$child_index;
    let nodes = loop$nodes;
    let next = child_index + 1;
    if (nodes instanceof Empty) {
      return new AddedChildren(handlers, children, vdoms);
    } else {
      let $ = nodes.head;
      if ($ instanceof Fragment) {
        let rest = nodes.tail;
        let key = $.key;
        let nodes$1 = $.children;
        let path = add2(parent, child_index, key);
        let $1 = do_add_children(handlers, children, vdoms, path, 0, nodes$1);
        let handlers$1 = $1.handlers;
        let children$1 = $1.children;
        let vdoms$1 = $1.vdoms;
        loop$handlers = handlers$1;
        loop$children = children$1;
        loop$vdoms = vdoms$1;
        loop$parent = parent;
        loop$child_index = next;
        loop$nodes = rest;
      } else if ($ instanceof Element) {
        let rest = nodes.tail;
        let key = $.key;
        let attributes = $.attributes;
        let nodes$1 = $.children;
        let path = add2(parent, child_index, key);
        let handlers$1 = add_attributes(handlers, path, attributes);
        let $1 = do_add_children(handlers$1, children, vdoms, path, 0, nodes$1);
        let handlers$2 = $1.handlers;
        let children$1 = $1.children;
        let vdoms$1 = $1.vdoms;
        loop$handlers = handlers$2;
        loop$children = children$1;
        loop$vdoms = vdoms$1;
        loop$parent = parent;
        loop$child_index = next;
        loop$nodes = rest;
      } else if ($ instanceof Text) {
        let rest = nodes.tail;
        loop$handlers = handlers;
        loop$children = children;
        loop$vdoms = vdoms;
        loop$parent = parent;
        loop$child_index = next;
        loop$nodes = rest;
      } else if ($ instanceof UnsafeInnerHtml) {
        let rest = nodes.tail;
        let key = $.key;
        let attributes = $.attributes;
        let path = add2(parent, child_index, key);
        let handlers$1 = add_attributes(handlers, path, attributes);
        loop$handlers = handlers$1;
        loop$children = children;
        loop$vdoms = vdoms;
        loop$parent = parent;
        loop$child_index = next;
        loop$nodes = rest;
      } else if ($ instanceof Map2) {
        let rest = nodes.tail;
        let key = $.key;
        let mapper = $.mapper;
        let child2 = $.child;
        let path = add2(parent, child_index, key);
        let added = do_add_children(empty2(), empty2(), vdoms, subtree(path), 0, singleton_list(child2));
        let vdoms$1 = added.vdoms;
        let child_events = new Events(added.handlers, added.children);
        let child$1 = new Child(mapper, child_events);
        let children$1 = insert2(children, child(path), child$1);
        loop$handlers = handlers;
        loop$children = children$1;
        loop$vdoms = vdoms$1;
        loop$parent = parent;
        loop$child_index = next;
        loop$nodes = rest;
      } else {
        let rest = nodes.tail;
        let view = $.view;
        let child_node = view();
        let vdoms$1 = insert2(vdoms, view, child_node);
        let next$1 = child_index;
        let rest$1 = prepend(child_node, rest);
        loop$handlers = handlers;
        loop$children = children;
        loop$vdoms = vdoms$1;
        loop$parent = parent;
        loop$child_index = next$1;
        loop$nodes = rest$1;
      }
    }
  }
}
function add_children(cache, events, path, child_index, nodes) {
  let vdoms = cache.vdoms;
  let handlers = events.handlers;
  let children = events.children;
  let $ = do_add_children(handlers, children, vdoms, path, child_index, nodes);
  let handlers$1 = $.handlers;
  let children$1 = $.children;
  let vdoms$1 = $.vdoms;
  return [
    new Cache(cache.events, vdoms$1, cache.old_vdoms, cache.dispatched_paths, cache.next_dispatched_paths),
    new Events(handlers$1, children$1)
  ];
}
function add_child(cache, events, parent, index2, child2) {
  let children = singleton_list(child2);
  return add_children(cache, events, parent, index2, children);
}
function from_node(root2) {
  let cache = new$4();
  let $ = add_child(cache, cache.events, root, 0, root2);
  let cache$1 = $[0];
  let events$1 = $[1];
  return new Cache(events$1, cache$1.vdoms, cache$1.old_vdoms, cache$1.dispatched_paths, cache$1.next_dispatched_paths);
}
function tick(cache) {
  return new Cache(cache.events, empty2(), cache.vdoms, cache.next_dispatched_paths, empty_list);
}
function events(cache) {
  return cache.events;
}
function update_events(cache, events2) {
  return new Cache(events2, cache.vdoms, cache.old_vdoms, cache.dispatched_paths, cache.next_dispatched_paths);
}
function memos(cache) {
  return cache.vdoms;
}
function get_old_memo(cache, old, new$5) {
  return get_or_compute(cache.old_vdoms, old, new$5);
}
function keep_memo(cache, old, new$5) {
  let node = get_or_compute(cache.old_vdoms, old, new$5);
  let vdoms = insert2(cache.vdoms, new$5, node);
  return new Cache(cache.events, vdoms, cache.old_vdoms, cache.dispatched_paths, cache.next_dispatched_paths);
}
function add_memo(cache, new$5, node) {
  let vdoms = insert2(cache.vdoms, new$5, node);
  return new Cache(cache.events, vdoms, cache.old_vdoms, cache.dispatched_paths, cache.next_dispatched_paths);
}
function get_subtree(events2, path, old_mapper) {
  let child2 = get_or_compute(events2.children, path, () => {
    return new Child(old_mapper, new_events());
  });
  return child2.events;
}
function update_subtree(parent, path, mapper, events2) {
  let new_child = new Child(mapper, events2);
  let children = insert2(parent.children, path, new_child);
  return new Events(parent.handlers, children);
}
function add_event(events2, path, name, handler) {
  let handlers = do_add_event(events2.handlers, path, name, handler);
  return new Events(handlers, events2.children);
}
function do_remove_event(handlers, path, name) {
  return remove(handlers, event2(path, name));
}
function remove_event(events2, path, name) {
  let handlers = do_remove_event(events2.handlers, path, name);
  return new Events(handlers, events2.children);
}
function remove_attributes(handlers, path, attributes) {
  return fold2(attributes, handlers, (events2, attribute3) => {
    if (attribute3 instanceof Event2) {
      let name = attribute3.name;
      return do_remove_event(events2, path, name);
    } else {
      return events2;
    }
  });
}
function do_remove_children(loop$handlers, loop$children, loop$vdoms, loop$parent, loop$index, loop$nodes) {
  while (true) {
    let handlers = loop$handlers;
    let children = loop$children;
    let vdoms = loop$vdoms;
    let parent = loop$parent;
    let index2 = loop$index;
    let nodes = loop$nodes;
    let next = index2 + 1;
    if (nodes instanceof Empty) {
      return new Events(handlers, children);
    } else {
      let $ = nodes.head;
      if ($ instanceof Fragment) {
        let rest = nodes.tail;
        let key = $.key;
        let nodes$1 = $.children;
        let path = add2(parent, index2, key);
        let $1 = do_remove_children(handlers, children, vdoms, path, 0, nodes$1);
        let handlers$1 = $1.handlers;
        let children$1 = $1.children;
        loop$handlers = handlers$1;
        loop$children = children$1;
        loop$vdoms = vdoms;
        loop$parent = parent;
        loop$index = next;
        loop$nodes = rest;
      } else if ($ instanceof Element) {
        let rest = nodes.tail;
        let key = $.key;
        let attributes = $.attributes;
        let nodes$1 = $.children;
        let path = add2(parent, index2, key);
        let handlers$1 = remove_attributes(handlers, path, attributes);
        let $1 = do_remove_children(handlers$1, children, vdoms, path, 0, nodes$1);
        let handlers$2 = $1.handlers;
        let children$1 = $1.children;
        loop$handlers = handlers$2;
        loop$children = children$1;
        loop$vdoms = vdoms;
        loop$parent = parent;
        loop$index = next;
        loop$nodes = rest;
      } else if ($ instanceof Text) {
        let rest = nodes.tail;
        loop$handlers = handlers;
        loop$children = children;
        loop$vdoms = vdoms;
        loop$parent = parent;
        loop$index = next;
        loop$nodes = rest;
      } else if ($ instanceof UnsafeInnerHtml) {
        let rest = nodes.tail;
        let key = $.key;
        let attributes = $.attributes;
        let path = add2(parent, index2, key);
        let handlers$1 = remove_attributes(handlers, path, attributes);
        loop$handlers = handlers$1;
        loop$children = children;
        loop$vdoms = vdoms;
        loop$parent = parent;
        loop$index = next;
        loop$nodes = rest;
      } else if ($ instanceof Map2) {
        let rest = nodes.tail;
        let key = $.key;
        let path = add2(parent, index2, key);
        let children$1 = remove(children, child(path));
        loop$handlers = handlers;
        loop$children = children$1;
        loop$vdoms = vdoms;
        loop$parent = parent;
        loop$index = next;
        loop$nodes = rest;
      } else {
        let rest = nodes.tail;
        let view = $.view;
        let $1 = has_key(vdoms, view);
        if ($1) {
          let child2 = get2(vdoms, view);
          let nodes$1 = prepend(child2, rest);
          loop$handlers = handlers;
          loop$children = children;
          loop$vdoms = vdoms;
          loop$parent = parent;
          loop$index = index2;
          loop$nodes = nodes$1;
        } else {
          loop$handlers = handlers;
          loop$children = children;
          loop$vdoms = vdoms;
          loop$parent = parent;
          loop$index = next;
          loop$nodes = rest;
        }
      }
    }
  }
}
function remove_child(cache, events2, parent, child_index, child2) {
  return do_remove_children(events2.handlers, events2.children, cache.old_vdoms, parent, child_index, singleton_list(child2));
}
function replace_child(cache, events2, parent, child_index, prev, next) {
  let events$1 = remove_child(cache, events2, parent, child_index, prev);
  return add_child(cache, events$1, parent, child_index, next);
}
function get_handler(loop$events, loop$path, loop$mapper) {
  while (true) {
    let events2 = loop$events;
    let path = loop$path;
    let mapper = loop$mapper;
    if (path instanceof Empty) {
      return error_nil;
    } else {
      let $ = path.tail;
      if ($ instanceof Empty) {
        let key = path.head;
        let $1 = has_key(events2.handlers, key);
        if ($1) {
          let handler = get2(events2.handlers, key);
          return new Ok(map3(handler, (handler2) => {
            return new Handler(handler2.prevent_default, handler2.stop_propagation, identity3(mapper)(handler2.message));
          }));
        } else {
          return error_nil;
        }
      } else {
        let key = path.head;
        let path$1 = $;
        let $1 = has_key(events2.children, key);
        if ($1) {
          let child2 = get2(events2.children, key);
          let mapper$1 = compose_mapper(mapper, child2.mapper);
          loop$events = child2.events;
          loop$path = path$1;
          loop$mapper = mapper$1;
        } else {
          return error_nil;
        }
      }
    }
  }
}
function decode2(cache, path, name, event3) {
  let parts = split_subtree_path(path + separator_event + name);
  let $ = get_handler(cache.events, parts, identity3);
  if ($ instanceof Ok) {
    let handler = $[0];
    let $1 = run(event3, handler);
    if ($1 instanceof Ok) {
      let handler$1 = $1[0];
      return new DecodedEvent(path, handler$1);
    } else {
      return new DispatchedEvent(path);
    }
  } else {
    return new DispatchedEvent(path);
  }
}
function dispatch(cache, event3) {
  let next_dispatched_paths = prepend(event3.path, cache.next_dispatched_paths);
  let cache$1 = new Cache(cache.events, cache.vdoms, cache.old_vdoms, cache.dispatched_paths, next_dispatched_paths);
  if (event3 instanceof DecodedEvent) {
    let handler = event3.handler;
    return [cache$1, new Ok(handler)];
  } else {
    return [cache$1, error_nil];
  }
}
function handle(cache, path, name, event3) {
  let _pipe = decode2(cache, path, name, event3);
  return ((_capture) => {
    return dispatch(cache, _capture);
  })(_pipe);
}
function has_dispatched_events(cache, path) {
  return matches(path, cache.dispatched_paths);
}

// build/dev/javascript/lustre/lustre/runtime/server/runtime.mjs
class ClientDispatchedMessage extends CustomType {
  constructor(message) {
    super();
    this.message = message;
  }
}
var Message$isClientDispatchedMessage = (value) => value instanceof ClientDispatchedMessage;
class ClientRegisteredCallback extends CustomType {
  constructor(callback) {
    super();
    this.callback = callback;
  }
}
var Message$isClientRegisteredCallback = (value) => value instanceof ClientRegisteredCallback;
class ClientDeregisteredCallback extends CustomType {
  constructor(callback) {
    super();
    this.callback = callback;
  }
}
var Message$isClientDeregisteredCallback = (value) => value instanceof ClientDeregisteredCallback;
class EffectDispatchedMessage extends CustomType {
  constructor(message) {
    super();
    this.message = message;
  }
}
var Message$EffectDispatchedMessage = (message) => new EffectDispatchedMessage(message);
var Message$isEffectDispatchedMessage = (value) => value instanceof EffectDispatchedMessage;
class EffectEmitEvent extends CustomType {
  constructor(name, data) {
    super();
    this.name = name;
    this.data = data;
  }
}
var Message$EffectEmitEvent = (name, data) => new EffectEmitEvent(name, data);
var Message$isEffectEmitEvent = (value) => value instanceof EffectEmitEvent;
class EffectProvidedValue extends CustomType {
  constructor(key, value) {
    super();
    this.key = key;
    this.value = value;
  }
}
var Message$EffectProvidedValue = (key, value) => new EffectProvidedValue(key, value);
var Message$isEffectProvidedValue = (value) => value instanceof EffectProvidedValue;
class EffectRequestedContextSubscription extends CustomType {
  constructor(key, decoder) {
    super();
    this.key = key;
    this.decoder = decoder;
  }
}
var Message$EffectRequestedContextSubscription = (key, decoder) => new EffectRequestedContextSubscription(key, decoder);
var Message$isEffectRequestedContextSubscription = (value) => value instanceof EffectRequestedContextSubscription;
class EffectRemovedContextSubscription extends CustomType {
  constructor(key) {
    super();
    this.key = key;
  }
}
var Message$EffectRemovedContextSubscription = (key) => new EffectRemovedContextSubscription(key);
var Message$isEffectRemovedContextSubscription = (value) => value instanceof EffectRemovedContextSubscription;
class SystemRequestedShutdown extends CustomType {
}
var Message$SystemRequestedShutdown$const = new SystemRequestedShutdown;
var Message$isSystemRequestedShutdown = (value) => value instanceof SystemRequestedShutdown;

// build/dev/javascript/lustre/lustre/runtime/app.mjs
class App extends CustomType {
  constructor(name, init, update2, view, config) {
    super();
    this.name = name;
    this.init = init;
    this.update = update2;
    this.view = view;
    this.config = config;
  }
}
class Config2 extends CustomType {
  constructor(open_shadow_root, adopt_styles, delegates_focus, attributes, properties, contexts, is_form_associated, on_form_autofill, on_form_reset, on_form_restore, on_form_disabled, on_connect, on_adopt, on_disconnect) {
    super();
    this.open_shadow_root = open_shadow_root;
    this.adopt_styles = adopt_styles;
    this.delegates_focus = delegates_focus;
    this.attributes = attributes;
    this.properties = properties;
    this.contexts = contexts;
    this.is_form_associated = is_form_associated;
    this.on_form_autofill = on_form_autofill;
    this.on_form_reset = on_form_reset;
    this.on_form_restore = on_form_restore;
    this.on_form_disabled = on_form_disabled;
    this.on_connect = on_connect;
    this.on_adopt = on_adopt;
    this.on_disconnect = on_disconnect;
  }
}
var default_config = /* @__PURE__ */ new Config2(true, true, false, empty_list, empty_list, empty_list, false, Option$None$const, Option$None$const, Option$None$const, Option$None$const, Option$None$const, Option$None$const, Option$None$const);

// build/dev/javascript/lustre/lustre/internals/equals.ffi.mjs
var isEqual2 = (a, b) => {
  if (a === b) {
    return true;
  }
  if (a == null || b == null) {
    return false;
  }
  const type = typeof a;
  if (type !== typeof b) {
    return false;
  }
  if (type !== "object") {
    return false;
  }
  const ctor = a.constructor;
  if (ctor !== b.constructor) {
    return false;
  }
  if (Array.isArray(a)) {
    return areArraysEqual(a, b);
  }
  return areObjectsEqual(a, b);
};
var areArraysEqual = (a, b) => {
  let index2 = a.length;
  if (index2 !== b.length) {
    return false;
  }
  while (index2--) {
    if (!isEqual2(a[index2], b[index2])) {
      return false;
    }
  }
  return true;
};
var areObjectsEqual = (a, b) => {
  const properties = Object.keys(a);
  let index2 = properties.length;
  if (Object.keys(b).length !== index2) {
    return false;
  }
  while (index2--) {
    const property3 = properties[index2];
    if (!Object.hasOwn(b, property3)) {
      return false;
    }
    if (!isEqual2(a[property3], b[property3])) {
      return false;
    }
  }
  return true;
};

// build/dev/javascript/lustre/lustre/vdom/diff.mjs
class Diff extends CustomType {
  constructor(patch, cache) {
    super();
    this.patch = patch;
    this.cache = cache;
  }
}
class PartialDiff extends CustomType {
  constructor(patch, cache, events2) {
    super();
    this.patch = patch;
    this.cache = cache;
    this.events = events2;
  }
}

class AttributeChange extends CustomType {
  constructor(added, removed, events2) {
    super();
    this.added = added;
    this.removed = removed;
    this.events = events2;
  }
}
function diff_attributes(loop$controlled, loop$path, loop$events, loop$old, loop$new, loop$added, loop$removed) {
  while (true) {
    let controlled = loop$controlled;
    let path = loop$path;
    let events2 = loop$events;
    let old = loop$old;
    let new$5 = loop$new;
    let added = loop$added;
    let removed = loop$removed;
    if (old instanceof Empty) {
      if (new$5 instanceof Empty) {
        return new AttributeChange(added, removed, events2);
      } else {
        let $ = new$5.head;
        if ($ instanceof Event2) {
          let next = $;
          let new$1 = new$5.tail;
          let name = $.name;
          let handler = $.handler;
          let events$1 = add_event(events2, path, name, handler);
          let added$1 = prepend(next, added);
          loop$controlled = controlled;
          loop$path = path;
          loop$events = events$1;
          loop$old = old;
          loop$new = new$1;
          loop$added = added$1;
          loop$removed = removed;
        } else {
          let next = $;
          let new$1 = new$5.tail;
          let added$1 = prepend(next, added);
          loop$controlled = controlled;
          loop$path = path;
          loop$events = events2;
          loop$old = old;
          loop$new = new$1;
          loop$added = added$1;
          loop$removed = removed;
        }
      }
    } else if (new$5 instanceof Empty) {
      let $ = old.head;
      if ($ instanceof Event2) {
        let prev = $;
        let old$1 = old.tail;
        let name = $.name;
        let events$1 = remove_event(events2, path, name);
        let removed$1 = prepend(prev, removed);
        loop$controlled = controlled;
        loop$path = path;
        loop$events = events$1;
        loop$old = old$1;
        loop$new = new$5;
        loop$added = added;
        loop$removed = removed$1;
      } else {
        let prev = $;
        let old$1 = old.tail;
        let removed$1 = prepend(prev, removed);
        loop$controlled = controlled;
        loop$path = path;
        loop$events = events2;
        loop$old = old$1;
        loop$new = new$5;
        loop$added = added;
        loop$removed = removed$1;
      }
    } else {
      let prev = old.head;
      let remaining_old = old.tail;
      let next = new$5.head;
      let remaining_new = new$5.tail;
      let $ = compare3(prev, next);
      if ($ instanceof Lt) {
        if (prev instanceof Event2) {
          let name = prev.name;
          loop$controlled = controlled;
          loop$path = path;
          loop$events = remove_event(events2, path, name);
          loop$old = remaining_old;
          loop$new = new$5;
          loop$added = added;
          loop$removed = prepend(prev, removed);
        } else {
          loop$controlled = controlled;
          loop$path = path;
          loop$events = events2;
          loop$old = remaining_old;
          loop$new = new$5;
          loop$added = added;
          loop$removed = prepend(prev, removed);
        }
      } else if ($ instanceof Eq) {
        if (prev instanceof Attribute) {
          if (next instanceof Attribute) {
            let _block;
            let $1 = next.name;
            if ($1 === "value") {
              _block = controlled || prev.value !== next.value;
            } else if ($1 === "checked") {
              _block = controlled || prev.value !== next.value;
            } else if ($1 === "selected") {
              _block = controlled || prev.value !== next.value;
            } else {
              _block = prev.value !== next.value;
            }
            let has_changes = _block;
            let _block$1;
            if (has_changes) {
              _block$1 = prepend(next, added);
            } else {
              _block$1 = added;
            }
            let added$1 = _block$1;
            loop$controlled = controlled;
            loop$path = path;
            loop$events = events2;
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = added$1;
            loop$removed = removed;
          } else if (next instanceof Event2) {
            let name = next.name;
            let handler = next.handler;
            loop$controlled = controlled;
            loop$path = path;
            loop$events = add_event(events2, path, name, handler);
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = prepend(next, added);
            loop$removed = prepend(prev, removed);
          } else {
            loop$controlled = controlled;
            loop$path = path;
            loop$events = events2;
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = prepend(next, added);
            loop$removed = prepend(prev, removed);
          }
        } else if (prev instanceof Property) {
          if (next instanceof Property) {
            let _block;
            let $1 = next.name;
            if ($1 === "scrollLeft") {
              _block = true;
            } else if ($1 === "scrollRight") {
              _block = true;
            } else if ($1 === "value") {
              _block = controlled || !isEqual2(prev.value, next.value);
            } else if ($1 === "checked") {
              _block = controlled || !isEqual2(prev.value, next.value);
            } else if ($1 === "selected") {
              _block = controlled || !isEqual2(prev.value, next.value);
            } else {
              _block = !isEqual2(prev.value, next.value);
            }
            let has_changes = _block;
            let _block$1;
            if (has_changes) {
              _block$1 = prepend(next, added);
            } else {
              _block$1 = added;
            }
            let added$1 = _block$1;
            loop$controlled = controlled;
            loop$path = path;
            loop$events = events2;
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = added$1;
            loop$removed = removed;
          } else if (next instanceof Event2) {
            let name = next.name;
            let handler = next.handler;
            loop$controlled = controlled;
            loop$path = path;
            loop$events = add_event(events2, path, name, handler);
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = prepend(next, added);
            loop$removed = prepend(prev, removed);
          } else {
            loop$controlled = controlled;
            loop$path = path;
            loop$events = events2;
            loop$old = remaining_old;
            loop$new = remaining_new;
            loop$added = prepend(next, added);
            loop$removed = prepend(prev, removed);
          }
        } else if (next instanceof Event2) {
          let name = next.name;
          let handler = next.handler;
          let has_changes = prev.prevent_default.kind !== next.prevent_default.kind || prev.stop_propagation.kind !== next.stop_propagation.kind || prev.debounce !== next.debounce || prev.throttle !== next.throttle;
          let _block;
          if (has_changes) {
            _block = prepend(next, added);
          } else {
            _block = added;
          }
          let added$1 = _block;
          loop$controlled = controlled;
          loop$path = path;
          loop$events = add_event(events2, path, name, handler);
          loop$old = remaining_old;
          loop$new = remaining_new;
          loop$added = added$1;
          loop$removed = removed;
        } else {
          let name = prev.name;
          loop$controlled = controlled;
          loop$path = path;
          loop$events = remove_event(events2, path, name);
          loop$old = remaining_old;
          loop$new = remaining_new;
          loop$added = prepend(next, added);
          loop$removed = prepend(prev, removed);
        }
      } else if (next instanceof Event2) {
        let name = next.name;
        let handler = next.handler;
        loop$controlled = controlled;
        loop$path = path;
        loop$events = add_event(events2, path, name, handler);
        loop$old = old;
        loop$new = remaining_new;
        loop$added = prepend(next, added);
        loop$removed = removed;
      } else {
        loop$controlled = controlled;
        loop$path = path;
        loop$events = events2;
        loop$old = old;
        loop$new = remaining_new;
        loop$added = prepend(next, added);
        loop$removed = removed;
      }
    }
  }
}
function is_controlled(cache, namespace, tag, path) {
  if (tag === "input" && namespace === "") {
    return has_dispatched_events(cache, path);
  } else if (tag === "select" && namespace === "") {
    return has_dispatched_events(cache, path);
  } else if (tag === "textarea" && namespace === "") {
    return has_dispatched_events(cache, path);
  } else {
    return false;
  }
}
function do_diff(loop$old, loop$old_keyed, loop$new, loop$new_keyed, loop$moved, loop$moved_offset, loop$removed, loop$node_index, loop$patch_index, loop$changes, loop$children, loop$path, loop$cache, loop$events) {
  while (true) {
    let old = loop$old;
    let old_keyed = loop$old_keyed;
    let new$5 = loop$new;
    let new_keyed = loop$new_keyed;
    let moved = loop$moved;
    let moved_offset = loop$moved_offset;
    let removed = loop$removed;
    let node_index = loop$node_index;
    let patch_index = loop$patch_index;
    let changes = loop$changes;
    let children = loop$children;
    let path = loop$path;
    let cache = loop$cache;
    let events2 = loop$events;
    if (old instanceof Empty) {
      if (new$5 instanceof Empty) {
        let _block;
        let $ = is_browser();
        if (changes instanceof Empty) {
          if (children instanceof Empty) {
            _block = new$3(patch_index, removed, changes, children);
          } else if (!$ && children.tail instanceof Empty && removed === 0) {
            let child2 = children.head;
            _block = add_parent(child2, patch_index);
          } else {
            _block = new$3(patch_index, removed, changes, children);
          }
        } else {
          _block = new$3(patch_index, removed, changes, children);
        }
        let patch = _block;
        return new PartialDiff(patch, cache, events2);
      } else {
        let $ = add_children(cache, events2, path, node_index, new$5);
        let cache$1 = $[0];
        let events$1 = $[1];
        let insert4 = insert3(new$5, node_index - moved_offset);
        let changes$1 = prepend(insert4, changes);
        let patch = new$3(patch_index, removed, changes$1, children);
        return new PartialDiff(patch, cache$1, events$1);
      }
    } else if (new$5 instanceof Empty) {
      let prev = old.head;
      let old$1 = old.tail;
      let $ = prev.key === "" || !has_key(moved, prev.key);
      if ($) {
        let events$1 = remove_child(cache, events2, path, node_index, prev);
        loop$old = old$1;
        loop$old_keyed = old_keyed;
        loop$new = new$5;
        loop$new_keyed = new_keyed;
        loop$moved = moved;
        loop$moved_offset = moved_offset;
        loop$removed = removed + 1;
        loop$node_index = node_index;
        loop$patch_index = patch_index;
        loop$changes = changes;
        loop$children = children;
        loop$path = path;
        loop$cache = cache;
        loop$events = events$1;
      } else {
        loop$old = old$1;
        loop$old_keyed = old_keyed;
        loop$new = new$5;
        loop$new_keyed = new_keyed;
        loop$moved = moved;
        loop$moved_offset = moved_offset;
        loop$removed = removed;
        loop$node_index = node_index;
        loop$patch_index = patch_index;
        loop$changes = changes;
        loop$children = children;
        loop$path = path;
        loop$cache = cache;
        loop$events = events2;
      }
    } else {
      let prev = old.head;
      let next = new$5.head;
      if (prev.key !== next.key) {
        let old_remaining = old.tail;
        let new_remaining = new$5.tail;
        let next_did_exist = has_key(old_keyed, next.key);
        let prev_does_exist = has_key(new_keyed, prev.key);
        if (prev_does_exist) {
          if (next_did_exist) {
            let $ = has_key(moved, prev.key);
            if ($) {
              loop$old = old_remaining;
              loop$old_keyed = old_keyed;
              loop$new = new$5;
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset - 1;
              loop$removed = removed;
              loop$node_index = node_index;
              loop$patch_index = patch_index;
              loop$changes = changes;
              loop$children = children;
              loop$path = path;
              loop$cache = cache;
              loop$events = events2;
            } else {
              let match = get2(old_keyed, next.key);
              let before = node_index - moved_offset;
              let changes$1 = prepend(move(next.key, before), changes);
              let moved$1 = insert2(moved, next.key, undefined);
              loop$old = prepend(match, old);
              loop$old_keyed = old_keyed;
              loop$new = new$5;
              loop$new_keyed = new_keyed;
              loop$moved = moved$1;
              loop$moved_offset = moved_offset + 1;
              loop$removed = removed;
              loop$node_index = node_index;
              loop$patch_index = patch_index;
              loop$changes = changes$1;
              loop$children = children;
              loop$path = path;
              loop$cache = cache;
              loop$events = events2;
            }
          } else {
            let before = node_index - moved_offset;
            let $ = add_child(cache, events2, path, node_index, next);
            let cache$1 = $[0];
            let events$1 = $[1];
            let insert4 = insert3(singleton_list(next), before);
            let changes$1 = prepend(insert4, changes);
            loop$old = old;
            loop$old_keyed = old_keyed;
            loop$new = new_remaining;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset + 1;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$changes = changes$1;
            loop$children = children;
            loop$path = path;
            loop$cache = cache$1;
            loop$events = events$1;
          }
        } else if (next_did_exist) {
          let index2 = node_index - moved_offset;
          let changes$1 = prepend(remove2(index2), changes);
          let events$1 = remove_child(cache, events2, path, node_index, prev);
          loop$old = old_remaining;
          loop$old_keyed = old_keyed;
          loop$new = new$5;
          loop$new_keyed = new_keyed;
          loop$moved = moved;
          loop$moved_offset = moved_offset - 1;
          loop$removed = removed;
          loop$node_index = node_index;
          loop$patch_index = patch_index;
          loop$changes = changes$1;
          loop$children = children;
          loop$path = path;
          loop$cache = cache;
          loop$events = events$1;
        } else {
          let change = replace2(node_index - moved_offset, next);
          let $ = replace_child(cache, events2, path, node_index, prev, next);
          let cache$1 = $[0];
          let events$1 = $[1];
          loop$old = old_remaining;
          loop$old_keyed = old_keyed;
          loop$new = new_remaining;
          loop$new_keyed = new_keyed;
          loop$moved = moved;
          loop$moved_offset = moved_offset;
          loop$removed = removed;
          loop$node_index = node_index + 1;
          loop$patch_index = patch_index;
          loop$changes = prepend(change, changes);
          loop$children = children;
          loop$path = path;
          loop$cache = cache$1;
          loop$events = events$1;
        }
      } else {
        let $ = old.head;
        if ($ instanceof Fragment) {
          let $1 = new$5.head;
          if ($1 instanceof Fragment) {
            let prev$1 = $;
            let old$1 = old.tail;
            let next$1 = $1;
            let new$1 = new$5.tail;
            let $2 = do_diff(prev$1.children, prev$1.keyed_children, next$1.children, next$1.keyed_children, empty2(), 0, 0, 0, node_index, empty_list, empty_list, add2(path, node_index, next$1.key), cache, events2);
            let patch = $2.patch;
            let cache$1 = $2.cache;
            let events$1 = $2.events;
            let _block;
            if (patch.changes instanceof Empty && patch.children instanceof Empty && patch.removed === 0) {
              _block = children;
            } else {
              _block = prepend(patch, children);
            }
            let children$1 = _block;
            loop$old = old$1;
            loop$old_keyed = old_keyed;
            loop$new = new$1;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$changes = changes;
            loop$children = children$1;
            loop$path = path;
            loop$cache = cache$1;
            loop$events = events$1;
          } else {
            let prev$1 = $;
            let old_remaining$1 = old.tail;
            let next$1 = $1;
            let new_remaining$1 = new$5.tail;
            let change = replace2(node_index - moved_offset, next$1);
            let $2 = replace_child(cache, events2, path, node_index, prev$1, next$1);
            let cache$1 = $2[0];
            let events$1 = $2[1];
            loop$old = old_remaining$1;
            loop$old_keyed = old_keyed;
            loop$new = new_remaining$1;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$changes = prepend(change, changes);
            loop$children = children;
            loop$path = path;
            loop$cache = cache$1;
            loop$events = events$1;
          }
        } else if ($ instanceof Element) {
          let $1 = new$5.head;
          if ($1 instanceof Element) {
            let prev$1 = $;
            let next$1 = $1;
            if (prev$1.namespace === next$1.namespace && prev$1.tag === next$1.tag) {
              let old$1 = old.tail;
              let new$1 = new$5.tail;
              let child_path = add2(path, node_index, next$1.key);
              let controlled = is_controlled(cache, next$1.namespace, next$1.tag, child_path);
              let $2 = diff_attributes(controlled, child_path, events2, prev$1.attributes, next$1.attributes, empty_list, empty_list);
              let added_attrs = $2.added;
              let removed_attrs = $2.removed;
              let events$1 = $2.events;
              let _block;
              if (added_attrs instanceof Empty && removed_attrs instanceof Empty) {
                _block = empty_list;
              } else {
                _block = singleton_list(update(added_attrs, removed_attrs));
              }
              let initial_child_changes = _block;
              let $3 = do_diff(prev$1.children, prev$1.keyed_children, next$1.children, next$1.keyed_children, empty2(), 0, 0, 0, node_index, initial_child_changes, empty_list, child_path, cache, events$1);
              let patch = $3.patch;
              let cache$1 = $3.cache;
              let events$2 = $3.events;
              let _block$1;
              if (patch.changes instanceof Empty && patch.children instanceof Empty && patch.removed === 0) {
                _block$1 = children;
              } else {
                _block$1 = prepend(patch, children);
              }
              let children$1 = _block$1;
              loop$old = old$1;
              loop$old_keyed = old_keyed;
              loop$new = new$1;
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset;
              loop$removed = removed;
              loop$node_index = node_index + 1;
              loop$patch_index = patch_index;
              loop$changes = changes;
              loop$children = children$1;
              loop$path = path;
              loop$cache = cache$1;
              loop$events = events$2;
            } else {
              let prev$2 = $;
              let old_remaining$1 = old.tail;
              let next$2 = $1;
              let new_remaining$1 = new$5.tail;
              let change = replace2(node_index - moved_offset, next$2);
              let $4 = replace_child(cache, events2, path, node_index, prev$2, next$2);
              let cache$2 = $4[0];
              let events$3 = $4[1];
              loop$old = old_remaining$1;
              loop$old_keyed = old_keyed;
              loop$new = new_remaining$1;
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset;
              loop$removed = removed;
              loop$node_index = node_index + 1;
              loop$patch_index = patch_index;
              loop$changes = prepend(change, changes);
              loop$children = children;
              loop$path = path;
              loop$cache = cache$2;
              loop$events = events$3;
            }
          } else {
            let prev$1 = $;
            let old_remaining$1 = old.tail;
            let next$1 = $1;
            let new_remaining$1 = new$5.tail;
            let change = replace2(node_index - moved_offset, next$1);
            let $2 = replace_child(cache, events2, path, node_index, prev$1, next$1);
            let cache$1 = $2[0];
            let events$1 = $2[1];
            loop$old = old_remaining$1;
            loop$old_keyed = old_keyed;
            loop$new = new_remaining$1;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$changes = prepend(change, changes);
            loop$children = children;
            loop$path = path;
            loop$cache = cache$1;
            loop$events = events$1;
          }
        } else if ($ instanceof Text) {
          let $1 = new$5.head;
          if ($1 instanceof Text) {
            let prev$1 = $;
            let next$1 = $1;
            if (prev$1.content === next$1.content) {
              let old$1 = old.tail;
              let new$1 = new$5.tail;
              loop$old = old$1;
              loop$old_keyed = old_keyed;
              loop$new = new$1;
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset;
              loop$removed = removed;
              loop$node_index = node_index + 1;
              loop$patch_index = patch_index;
              loop$changes = changes;
              loop$children = children;
              loop$path = path;
              loop$cache = cache;
              loop$events = events2;
            } else {
              let old$2 = old.tail;
              let next$2 = $1;
              let new$22 = new$5.tail;
              let child2 = new$3(node_index, 0, singleton_list(replace_text(next$2.content)), empty_list);
              loop$old = old$2;
              loop$old_keyed = old_keyed;
              loop$new = new$22;
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset;
              loop$removed = removed;
              loop$node_index = node_index + 1;
              loop$patch_index = patch_index;
              loop$changes = changes;
              loop$children = prepend(child2, children);
              loop$path = path;
              loop$cache = cache;
              loop$events = events2;
            }
          } else {
            let prev$1 = $;
            let old_remaining$1 = old.tail;
            let next$1 = $1;
            let new_remaining$1 = new$5.tail;
            let change = replace2(node_index - moved_offset, next$1);
            let $2 = replace_child(cache, events2, path, node_index, prev$1, next$1);
            let cache$1 = $2[0];
            let events$1 = $2[1];
            loop$old = old_remaining$1;
            loop$old_keyed = old_keyed;
            loop$new = new_remaining$1;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$changes = prepend(change, changes);
            loop$children = children;
            loop$path = path;
            loop$cache = cache$1;
            loop$events = events$1;
          }
        } else if ($ instanceof UnsafeInnerHtml) {
          let $1 = new$5.head;
          if ($1 instanceof UnsafeInnerHtml) {
            let prev$1 = $;
            let old$1 = old.tail;
            let next$1 = $1;
            let new$1 = new$5.tail;
            let child_path = add2(path, node_index, next$1.key);
            let $2 = diff_attributes(false, child_path, events2, prev$1.attributes, next$1.attributes, empty_list, empty_list);
            let added_attrs = $2.added;
            let removed_attrs = $2.removed;
            let events$1 = $2.events;
            let _block;
            if (added_attrs instanceof Empty && removed_attrs instanceof Empty) {
              _block = empty_list;
            } else {
              _block = singleton_list(update(added_attrs, removed_attrs));
            }
            let child_changes = _block;
            let _block$1;
            let $3 = prev$1.inner_html === next$1.inner_html;
            if ($3) {
              _block$1 = child_changes;
            } else {
              _block$1 = prepend(replace_inner_html(next$1.inner_html), child_changes);
            }
            let child_changes$1 = _block$1;
            let _block$2;
            if (child_changes$1 instanceof Empty) {
              _block$2 = children;
            } else {
              _block$2 = prepend(new$3(node_index, 0, child_changes$1, empty_list), children);
            }
            let children$1 = _block$2;
            loop$old = old$1;
            loop$old_keyed = old_keyed;
            loop$new = new$1;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$changes = changes;
            loop$children = children$1;
            loop$path = path;
            loop$cache = cache;
            loop$events = events$1;
          } else {
            let prev$1 = $;
            let old_remaining$1 = old.tail;
            let next$1 = $1;
            let new_remaining$1 = new$5.tail;
            let change = replace2(node_index - moved_offset, next$1);
            let $2 = replace_child(cache, events2, path, node_index, prev$1, next$1);
            let cache$1 = $2[0];
            let events$1 = $2[1];
            loop$old = old_remaining$1;
            loop$old_keyed = old_keyed;
            loop$new = new_remaining$1;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$changes = prepend(change, changes);
            loop$children = children;
            loop$path = path;
            loop$cache = cache$1;
            loop$events = events$1;
          }
        } else if ($ instanceof Map2) {
          let $1 = new$5.head;
          if ($1 instanceof Map2) {
            let prev$1 = $;
            let old$1 = old.tail;
            let next$1 = $1;
            let new$1 = new$5.tail;
            let child_path = add2(path, node_index, next$1.key);
            let child_key = child(child_path);
            let $2 = do_diff(singleton_list(prev$1.child), empty2(), singleton_list(next$1.child), empty2(), empty2(), 0, 0, 0, node_index, empty_list, empty_list, subtree(child_path), cache, get_subtree(events2, child_key, prev$1.mapper));
            let patch = $2.patch;
            let cache$1 = $2.cache;
            let child_events = $2.events;
            let events$1 = update_subtree(events2, child_key, next$1.mapper, child_events);
            let _block;
            if (patch.changes instanceof Empty && patch.children instanceof Empty && patch.removed === 0) {
              _block = children;
            } else {
              _block = prepend(patch, children);
            }
            let children$1 = _block;
            loop$old = old$1;
            loop$old_keyed = old_keyed;
            loop$new = new$1;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$changes = changes;
            loop$children = children$1;
            loop$path = path;
            loop$cache = cache$1;
            loop$events = events$1;
          } else {
            let prev$1 = $;
            let old_remaining$1 = old.tail;
            let next$1 = $1;
            let new_remaining$1 = new$5.tail;
            let change = replace2(node_index - moved_offset, next$1);
            let $2 = replace_child(cache, events2, path, node_index, prev$1, next$1);
            let cache$1 = $2[0];
            let events$1 = $2[1];
            loop$old = old_remaining$1;
            loop$old_keyed = old_keyed;
            loop$new = new_remaining$1;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$changes = prepend(change, changes);
            loop$children = children;
            loop$path = path;
            loop$cache = cache$1;
            loop$events = events$1;
          }
        } else {
          let $1 = new$5.head;
          if ($1 instanceof Memo) {
            let prev$1 = $;
            let old$1 = old.tail;
            let next$1 = $1;
            let new$1 = new$5.tail;
            let $2 = equal_lists(prev$1.dependencies, next$1.dependencies);
            if ($2) {
              let cache$1 = keep_memo(cache, prev$1.view, next$1.view);
              loop$old = old$1;
              loop$old_keyed = old_keyed;
              loop$new = new$1;
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset;
              loop$removed = removed;
              loop$node_index = node_index + 1;
              loop$patch_index = patch_index;
              loop$changes = changes;
              loop$children = children;
              loop$path = path;
              loop$cache = cache$1;
              loop$events = events2;
            } else {
              let prev_node = get_old_memo(cache, prev$1.view, prev$1.view);
              let next_node = next$1.view();
              let cache$1 = add_memo(cache, next$1.view, next_node);
              loop$old = prepend(prev_node, old$1);
              loop$old_keyed = old_keyed;
              loop$new = prepend(next_node, new$1);
              loop$new_keyed = new_keyed;
              loop$moved = moved;
              loop$moved_offset = moved_offset;
              loop$removed = removed;
              loop$node_index = node_index;
              loop$patch_index = patch_index;
              loop$changes = changes;
              loop$children = children;
              loop$path = path;
              loop$cache = cache$1;
              loop$events = events2;
            }
          } else {
            let prev$1 = $;
            let old_remaining$1 = old.tail;
            let next$1 = $1;
            let new_remaining$1 = new$5.tail;
            let change = replace2(node_index - moved_offset, next$1);
            let $2 = replace_child(cache, events2, path, node_index, prev$1, next$1);
            let cache$1 = $2[0];
            let events$1 = $2[1];
            loop$old = old_remaining$1;
            loop$old_keyed = old_keyed;
            loop$new = new_remaining$1;
            loop$new_keyed = new_keyed;
            loop$moved = moved;
            loop$moved_offset = moved_offset;
            loop$removed = removed;
            loop$node_index = node_index + 1;
            loop$patch_index = patch_index;
            loop$changes = prepend(change, changes);
            loop$children = children;
            loop$path = path;
            loop$cache = cache$1;
            loop$events = events$1;
          }
        }
      }
    }
  }
}
function diff(cache, old, new$5) {
  let cache$1 = tick(cache);
  let $ = do_diff(singleton_list(old), empty2(), singleton_list(new$5), empty2(), empty2(), 0, 0, 0, 0, empty_list, empty_list, root, cache$1, events(cache$1));
  let patch = $.patch;
  let cache$2 = $.cache;
  let events2 = $.events;
  return new Diff(patch, update_events(cache$2, events2));
}

// build/dev/javascript/lustre/lustre/internals/list.ffi.mjs
var iterate = (list3, callback) => {
  if (Array.isArray(list3)) {
    for (let i = 0;i < list3.length; i++) {
      callback(list3[i]);
    }
  } else if (list3) {
    for (list3;List$NonEmpty$rest(list3); list3 = List$NonEmpty$rest(list3)) {
      callback(List$NonEmpty$first(list3));
    }
  }
};
var append4 = (a, b) => {
  if (!List$NonEmpty$rest(a)) {
    return b;
  } else if (!List$NonEmpty$rest(b)) {
    return a;
  } else {
    return append(a, b);
  }
};

// build/dev/javascript/lustre/lustre/internals/constants.ffi.mjs
var NAMESPACE_HTML = "http://www.w3.org/1999/xhtml";
var ELEMENT_NODE = 1;
var TEXT_NODE = 3;
var COMMENT_NODE = 8;
var SUPPORTS_MOVE_BEFORE = !!globalThis.HTMLElement?.prototype?.moveBefore;

// build/dev/javascript/lustre/lustre/vdom/reconciler.ffi.mjs
var setTimeout2 = globalThis.setTimeout;
var clearTimeout = globalThis.clearTimeout;
var createElementNS = (ns, name) => globalThis.document.createElementNS(ns, name);
var createTextNode = (data) => globalThis.document.createTextNode(data);
var createComment = (data) => globalThis.document.createComment(data);
var createDocumentFragment = () => globalThis.document.createDocumentFragment();
var insertBefore = (parent, node, reference) => parent.insertBefore(node, reference);
var moveBefore = SUPPORTS_MOVE_BEFORE ? (parent, node, reference) => parent.moveBefore(node, reference) : insertBefore;
var removeChild = (parent, child2) => parent.removeChild(child2);
var getAttribute = (node, name) => node.getAttribute(name);
var setAttribute = (node, name, value) => node.setAttribute(name, value);
var removeAttribute = (node, name) => node.removeAttribute(name);
var addEventListener = (node, name, handler, options) => node.addEventListener(name, handler, options);
var removeEventListener = (node, name, handler) => node.removeEventListener(name, handler);
var setInnerHtml = (node, innerHtml) => node.innerHTML = innerHtml;
var setData = (node, data) => node.data = data;
var meta = Symbol("lustre");

class MetadataNode {
  constructor(kind, parent, node, key) {
    this.kind = kind;
    this.key = key;
    this.parent = parent;
    this.children = [];
    this.node = node;
    this.endNode = null;
    this.handlers = new Map;
    this.throttles = new Map;
    this.debouncers = new Map;
  }
  get isVirtual() {
    return this.kind === fragment_kind || this.kind === map_kind;
  }
  get parentNode() {
    return this.isVirtual ? this.node.parentNode : this.node;
  }
}
var insertMetadataChild = (kind, parent, node, index2, key) => {
  const child2 = new MetadataNode(kind, parent, node, key);
  node[meta] = child2;
  parent?.children.splice(index2, 0, child2);
  return child2;
};
var getPath = (node) => {
  let path = "";
  for (let current = node[meta];current.parent; current = current.parent) {
    const separator = current.parent && current.parent.kind === map_kind ? separator_subtree : separator_element;
    if (current.key) {
      path = `${separator}${current.key}${path}`;
    } else {
      const index2 = current.parent.children.indexOf(current);
      path = `${separator}${index2}${path}`;
    }
  }
  return path.slice(1);
};

class Reconciler {
  #root = null;
  #decodeEvent;
  #dispatch;
  #debug = false;
  constructor(root2, decodeEvent, dispatch2, { debug = false } = {}) {
    this.#root = root2;
    this.#decodeEvent = decodeEvent;
    this.#dispatch = dispatch2;
    this.#debug = debug;
  }
  mount(vdom) {
    insertMetadataChild(element_kind, null, this.#root, 0, null);
    this.#insertChild(this.#root, null, this.#root[meta], 0, vdom);
  }
  push(patch, memos2 = null) {
    this.#memos = memos2;
    this.#stack.push({ node: this.#root[meta], patch });
    this.#reconcile();
  }
  #memos;
  #stack = [];
  #reconcile() {
    const stack = this.#stack;
    while (stack.length) {
      let { node, patch } = stack.pop();
      const { path, changes, removed, children: childPatches } = patch;
      iterate(path, (index2) => {
        node = node.children[index2];
      });
      const { children: childNodes } = node;
      iterate(changes, (change) => this.#patch(node, change));
      if (removed) {
        this.#removeChildren(node, childNodes.length - removed, removed);
      }
      iterate(childPatches, (childPatch) => {
        const child2 = childNodes[childPatch.index | 0];
        this.#stack.push({ node: child2, patch: childPatch });
      });
    }
  }
  #patch(node, change) {
    switch (change.kind) {
      case replace_text_kind:
        this.#replaceText(node, change);
        break;
      case replace_inner_html_kind:
        this.#replaceInnerHtml(node, change);
        break;
      case update_kind:
        this.#update(node, change);
        break;
      case move_kind:
        this.#move(node, change);
        break;
      case remove_kind:
        this.#remove(node, change);
        break;
      case replace_kind:
        this.#replace(node, change);
        break;
      case insert_kind:
        this.#insert(node, change);
        break;
    }
  }
  #insert(parent, { children, before }) {
    const fragment3 = createDocumentFragment();
    const beforeEl = this.#getReference(parent, before);
    this.#insertChildren(fragment3, null, parent, before | 0, children);
    insertBefore(parent.parentNode, fragment3, beforeEl);
  }
  #replace(parent, { index: index2, with: child2 }) {
    this.#removeChildren(parent, index2 | 0, 1);
    const beforeEl = this.#getReference(parent, index2);
    this.#insertChild(parent.parentNode, beforeEl, parent, index2 | 0, child2);
  }
  #getReference(node, index2) {
    index2 = index2 | 0;
    const { children } = node;
    const childCount = children.length;
    if (index2 < childCount)
      return children[index2].node;
    if (node.endNode)
      return node.endNode;
    if (!node.isVirtual)
      return null;
    while (node.isVirtual && node.children.length) {
      if (node.endNode)
        return node.endNode.nextSibling;
      node = node.children[node.children.length - 1];
    }
    return node.node.nextSibling;
  }
  #move(parent, { key, before }) {
    before = before | 0;
    const { children, parentNode } = parent;
    const beforeEl = children[before].node;
    let prev = children[before];
    for (let i = before + 1;i < children.length; ++i) {
      const next = children[i];
      children[i] = prev;
      prev = next;
      if (next.key === key) {
        children[before] = next;
        break;
      }
    }
    this.#moveChild(parentNode, prev, beforeEl);
  }
  #moveChildren(domParent, children, beforeEl) {
    for (let i = 0;i < children.length; ++i) {
      this.#moveChild(domParent, children[i], beforeEl);
    }
  }
  #moveChild(domParent, child2, beforeEl) {
    moveBefore(domParent, child2.node, beforeEl);
    if (child2.isVirtual) {
      this.#moveChildren(domParent, child2.children, beforeEl);
    }
    if (child2.endNode) {
      moveBefore(domParent, child2.endNode, beforeEl);
    }
  }
  #remove(parent, { index: index2 }) {
    this.#removeChildren(parent, index2, 1);
  }
  #removeChildren(parent, index2, count) {
    const { children, parentNode } = parent;
    const deleted = children.splice(index2, count);
    for (let i = 0;i < deleted.length; ++i) {
      const child2 = deleted[i];
      const { node, endNode, isVirtual, children: nestedChildren } = child2;
      removeChild(parentNode, node);
      if (endNode) {
        removeChild(parentNode, endNode);
      }
      this.#removeDebouncers(child2);
      if (isVirtual) {
        deleted.push(...nestedChildren);
      }
    }
  }
  #removeDebouncers(node) {
    const { debouncers, children } = node;
    for (const { timeout } of debouncers.values()) {
      if (timeout) {
        clearTimeout(timeout);
      }
    }
    debouncers.clear();
    iterate(children, (child2) => this.#removeDebouncers(child2));
  }
  #update({ node, handlers, throttles, debouncers }, { added, removed }) {
    iterate(removed, ({ name }) => {
      if (handlers.delete(name)) {
        removeEventListener(node, name, handleEvent);
        this.#updateDebounceThrottle(throttles, name, 0);
        this.#updateDebounceThrottle(debouncers, name, 0);
      } else {
        removeAttribute(node, name);
        SYNCED_ATTRIBUTES[name]?.removed?.(node, name);
      }
    });
    iterate(added, (attribute3) => this.#createAttribute(node, attribute3));
  }
  #replaceText({ node }, { content }) {
    setData(node, content ?? "");
  }
  #replaceInnerHtml({ node }, { inner_html }) {
    setInnerHtml(node, inner_html ?? "");
  }
  #insertChildren(domParent, beforeEl, metaParent, index2, children) {
    iterate(children, (child2) => this.#insertChild(domParent, beforeEl, metaParent, index2++, child2));
  }
  #insertChild(domParent, beforeEl, metaParent, index2, vnode) {
    switch (vnode.kind) {
      case element_kind: {
        const node = this.#createElement(metaParent, index2, vnode);
        this.#insertChildren(node, null, node[meta], 0, vnode.children);
        insertBefore(domParent, node, beforeEl);
        break;
      }
      case text_kind: {
        const node = this.#createTextNode(metaParent, index2, vnode);
        insertBefore(domParent, node, beforeEl);
        break;
      }
      case fragment_kind: {
        const marker = "lustre:fragment";
        const head = this.#createHead(marker, metaParent, index2, vnode);
        insertBefore(domParent, head, beforeEl);
        this.#insertChildren(domParent, beforeEl, head[meta], 0, vnode.children);
        if (this.#debug) {
          head[meta].endNode = createComment(` /${marker} `);
          insertBefore(domParent, head[meta].endNode, beforeEl);
        }
        break;
      }
      case unsafe_inner_html_kind: {
        const node = this.#createElement(metaParent, index2, vnode);
        this.#replaceInnerHtml({ node }, vnode);
        insertBefore(domParent, node, beforeEl);
        break;
      }
      case map_kind: {
        const head = this.#createHead("lustre:map", metaParent, index2, vnode);
        insertBefore(domParent, head, beforeEl);
        this.#insertChild(domParent, beforeEl, head[meta], 0, vnode.child);
        break;
      }
      case memo_kind: {
        const child2 = this.#memos?.get(vnode.view) ?? vnode.view();
        this.#insertChild(domParent, beforeEl, metaParent, index2, child2);
        break;
      }
    }
  }
  #createElement(parent, index2, { kind, key, tag, namespace, attributes }) {
    const node = createElementNS(namespace || NAMESPACE_HTML, tag);
    insertMetadataChild(kind, parent, node, index2, key);
    if (this.#debug && key) {
      setAttribute(node, "data-lustre-key", key);
    }
    iterate(attributes, (attribute3) => this.#createAttribute(node, attribute3));
    return node;
  }
  #createTextNode(parent, index2, { kind, key, content }) {
    const node = createTextNode(content ?? "");
    insertMetadataChild(kind, parent, node, index2, key);
    return node;
  }
  #createHead(marker, parent, index2, { kind, key }) {
    const node = this.#debug ? createComment(markerComment(marker, key)) : createTextNode("");
    insertMetadataChild(kind, parent, node, index2, key);
    return node;
  }
  #createAttribute(node, attribute3) {
    const { debouncers, handlers, throttles } = node[meta];
    const {
      kind,
      name,
      value,
      prevent_default: prevent,
      debounce: debounceDelay,
      throttle: throttleDelay
    } = attribute3;
    switch (kind) {
      case attribute_kind: {
        const valueOrDefault = value ?? "";
        if (name === "virtual:defaultValue") {
          node.defaultValue = valueOrDefault;
          return;
        } else if (name === "virtual:defaultChecked") {
          node.defaultChecked = true;
          return;
        } else if (name === "virtual:defaultSelected") {
          node.defaultSelected = true;
          return;
        }
        if (valueOrDefault !== getAttribute(node, name)) {
          setAttribute(node, name, valueOrDefault);
        }
        SYNCED_ATTRIBUTES[name]?.added?.(node, valueOrDefault);
        break;
      }
      case property_kind:
        node[name] = value;
        break;
      case event_kind: {
        if (handlers.has(name)) {
          removeEventListener(node, name, handleEvent);
        }
        const passive = prevent.kind === never_kind;
        addEventListener(node, name, handleEvent, { passive });
        this.#updateDebounceThrottle(throttles, name, throttleDelay);
        this.#updateDebounceThrottle(debouncers, name, debounceDelay);
        handlers.set(name, (event3) => this.#handleEvent(attribute3, event3));
        break;
      }
    }
  }
  #updateDebounceThrottle(map8, name, delay) {
    const debounceOrThrottle = map8.get(name);
    if (delay > 0) {
      if (debounceOrThrottle) {
        debounceOrThrottle.delay = delay;
      } else {
        map8.set(name, { delay });
      }
    } else if (debounceOrThrottle) {
      const { timeout } = debounceOrThrottle;
      if (timeout) {
        clearTimeout(timeout);
      }
      map8.delete(name);
    }
  }
  #handleEvent(attribute3, event3) {
    const { currentTarget, type } = event3;
    const { debouncers, throttles } = currentTarget[meta];
    const path = getPath(currentTarget);
    const {
      prevent_default: prevent,
      stop_propagation: stop,
      include
    } = attribute3;
    if (prevent.kind === always_kind)
      event3.preventDefault();
    if (stop.kind === always_kind)
      event3.stopPropagation();
    if (event3 instanceof window.SubmitEvent) {
      event3.detail ??= {};
      event3.detail.formData = [
        ...new FormData(event3.target, event3.submitter).entries()
      ];
    }
    const data = this.#decodeEvent(event3, path, type, include);
    const throttle = throttles.get(type);
    if (throttle) {
      const now = Date.now();
      const last = throttle.last || 0;
      if (now > last + throttle.delay) {
        throttle.last = now;
        throttle.lastEvent = event3;
        this.#dispatch(event3, data);
      }
    }
    const debounce = debouncers.get(type);
    if (debounce) {
      clearTimeout(debounce.timeout);
      debounce.timeout = setTimeout2(() => {
        if (event3 === throttles.get(type)?.lastEvent)
          return;
        this.#dispatch(event3, data);
      }, debounce.delay);
    }
    if (!throttle && !debounce) {
      this.#dispatch(event3, data);
    }
  }
}
var markerComment = (marker, key) => {
  if (key) {
    return ` ${marker} key="${escape(key)}" `;
  } else {
    return ` ${marker} `;
  }
};
var handleEvent = (event3) => {
  const { currentTarget, type } = event3;
  const handler = currentTarget[meta].handlers.get(type);
  handler(event3);
};
var syncedBooleanAttribute = (name) => {
  return {
    added(node) {
      node[name] = true;
    },
    removed(node) {
      node[name] = false;
    }
  };
};
var syncedAttribute = (name) => {
  return {
    added(node, value) {
      node[name] = value;
    }
  };
};
var SYNCED_ATTRIBUTES = {
  checked: syncedBooleanAttribute("checked"),
  selected: syncedBooleanAttribute("selected"),
  value: syncedAttribute("value"),
  autofocus: {
    added(node) {
      queueMicrotask(() => {
        node.focus?.();
      });
    }
  },
  autoplay: {
    added(node) {
      try {
        node.play?.();
      } catch (e) {
        console.error(e);
      }
    }
  }
};

// build/dev/javascript/lustre/lustre/element/keyed.mjs
function do_extract_keyed_children(loop$key_children_pairs, loop$keyed_children, loop$children) {
  while (true) {
    let key_children_pairs = loop$key_children_pairs;
    let keyed_children = loop$keyed_children;
    let children = loop$children;
    if (key_children_pairs instanceof Empty) {
      return [keyed_children, reverse(children)];
    } else {
      let rest = key_children_pairs.tail;
      let key = key_children_pairs.head[0];
      let element$1 = key_children_pairs.head[1];
      let keyed_element = to_keyed(key, element$1);
      let _block;
      if (key === "") {
        _block = keyed_children;
      } else {
        _block = insert2(keyed_children, key, keyed_element);
      }
      let keyed_children$1 = _block;
      let children$1 = prepend(keyed_element, children);
      loop$key_children_pairs = rest;
      loop$keyed_children = keyed_children$1;
      loop$children = children$1;
    }
  }
}
function extract_keyed_children(children) {
  return do_extract_keyed_children(children, empty2(), empty_list);
}
function element3(tag, attributes, children) {
  let $ = extract_keyed_children(children);
  let keyed_children = $[0];
  let children$1 = $[1];
  return element("", "", tag, attributes, children$1, keyed_children, false, is_void_html_element(tag, ""));
}
function namespaced2(namespace, tag, attributes, children) {
  let $ = extract_keyed_children(children);
  let keyed_children = $[0];
  let children$1 = $[1];
  return element("", namespace, tag, attributes, children$1, keyed_children, false, is_void_html_element(tag, namespace));
}
function fragment3(children) {
  let $ = extract_keyed_children(children);
  let keyed_children = $[0];
  let children$1 = $[1];
  return fragment("", children$1, keyed_children);
}

// build/dev/javascript/lustre/lustre/vdom/virtualise.ffi.mjs
var virtualise = (root2) => {
  const rootMeta = insertMetadataChild(element_kind, null, root2, 0, null);
  const { children } = virtualiseChildren(rootMeta, root2, root2.firstChild);
  if (children.length > 1) {
    const rootNodeMeta = insertMetadataChild(element_kind, null, root2, 0, null);
    rootMeta.kind = fragment_kind;
    rootMeta.node = globalThis.document.createTextNode("");
    rootMeta.parent = rootNodeMeta;
    rootNodeMeta.children.push(rootMeta);
    root2.insertBefore(rootMeta.node, root2.firstChild);
    return fragment3(toList2(children));
  }
  if (children.length === 1) {
    return children[0][1];
  }
  const placeholder = globalThis.document.createTextNode("");
  insertMetadataChild(text_kind, rootMeta, placeholder, 0, null);
  root2.insertBefore(placeholder, root2.firstChild);
  return none3();
};
var virtualiseChild = (meta2, domParent, child2, index2) => {
  if (child2.nodeType === COMMENT_NODE) {
    const data = child2.data.trim();
    if (data.startsWith("lustre:fragment")) {
      return virtualiseFragment(meta2, domParent, child2, index2);
    }
    if (data.startsWith("lustre:map")) {
      return virtualiseMap(meta2, domParent, child2, index2);
    }
    if (data.startsWith("lustre:memo")) {
      return virtualiseMemo(meta2, domParent, child2, index2);
    }
    return null;
  }
  if (child2.nodeType === ELEMENT_NODE) {
    return virtualiseElement(meta2, child2, index2);
  }
  if (child2.nodeType === TEXT_NODE) {
    return virtualiseText(meta2, child2, index2);
  }
  return null;
};
var virtualiseElement = (metaParent, node, index2) => {
  const key = node.getAttribute("data-lustre-key") ?? "";
  if (key) {
    node.removeAttribute("data-lustre-key");
  }
  const meta2 = insertMetadataChild(element_kind, metaParent, node, index2, key);
  const tag = node.localName;
  const namespace = node.namespaceURI;
  const isHtmlElement = !namespace || namespace === NAMESPACE_HTML;
  if (isHtmlElement && INPUT_ELEMENTS.includes(tag)) {
    virtualiseInputEvents(tag, node);
  }
  const attributes = virtualiseAttributes(node);
  const { children } = virtualiseChildren(meta2, node, node.firstChild);
  const vnode = isHtmlElement ? element3(tag, attributes, toList2(children)) : namespaced2(namespace, tag, attributes, toList2(children));
  return childResult(key, vnode, node.nextSibling);
};
var virtualiseChildren = (meta2, domParent, childNode) => {
  const children = [];
  while (childNode && (childNode.nodeType !== COMMENT_NODE || childNode.data.trim() !== "/lustre:fragment")) {
    const child2 = virtualiseChild(meta2, domParent, childNode, children.length);
    if (child2) {
      children.push([child2.key, child2.vnode]);
      childNode = child2.next;
    } else {
      childNode = childNode.nextSibling;
    }
  }
  return { children, end: childNode };
};
var virtualiseText = (meta2, node, index2) => {
  insertMetadataChild(text_kind, meta2, node, index2, null);
  return childResult("", text2(node.data), node.nextSibling);
};
var virtualiseFragment = (metaParent, domParent, node, index2) => {
  const key = parseKey(node.data);
  const meta2 = insertMetadataChild(fragment_kind, metaParent, node, index2, key);
  const { children, end } = virtualiseChildren(meta2, domParent, node.nextSibling);
  meta2.endNode = end;
  const vnode = fragment3(toList2(children));
  return childResult(key, vnode, end?.nextSibling);
};
var virtualiseMap = (metaParent, domParent, node, index2) => {
  const key = parseKey(node.data);
  const meta2 = insertMetadataChild(map_kind, metaParent, node, index2, key);
  const child2 = virtualiseNextChild(meta2, domParent, node, 0);
  if (!child2)
    return null;
  const vnode = map7(child2.vnode, (x) => x);
  return childResult(key, vnode, child2.next);
};
var virtualiseMemo = (meta2, domParent, node, index2) => {
  const key = parseKey(node.data);
  const child2 = virtualiseNextChild(meta2, domParent, node, index2);
  if (!child2)
    return null;
  domParent.removeChild(node);
  const vnode = memo2(toList2([ref({})]), () => child2.vnode);
  return childResult(key, vnode, child2.next);
};
var virtualiseNextChild = (meta2, domParent, node, index2) => {
  while (true) {
    node = node.nextSibling;
    if (!node)
      return null;
    const child2 = virtualiseChild(meta2, domParent, node, index2);
    if (child2)
      return child2;
  }
};
var childResult = (key, vnode, next) => {
  return { key, vnode, next };
};
var virtualiseAttributes = (node) => {
  const attributes = [];
  for (let i = 0;i < node.attributes.length; i++) {
    const attr = node.attributes[i];
    if (attr.name !== "xmlns") {
      attributes.push(attribute2(attr.localName, attr.value));
    }
  }
  return toList2(attributes);
};
var INPUT_ELEMENTS = ["input", "select", "textarea"];
var virtualiseInputEvents = (tag, node) => {
  const value = node.value;
  const checked = node.checked;
  if (tag === "input" && node.type === "checkbox" && !checked)
    return;
  if (tag === "input" && node.type === "radio" && !checked)
    return;
  if (node.type !== "checkbox" && node.type !== "radio" && !value)
    return;
  queueMicrotask(() => {
    node.value = value;
    node.checked = checked;
    node.dispatchEvent(new Event("input", { bubbles: true }));
    node.dispatchEvent(new Event("change", { bubbles: true }));
    if (globalThis.document.activeElement !== node) {
      node.dispatchEvent(new Event("blur", { bubbles: true }));
    }
  });
};
var parseKey = (data) => {
  const keyMatch = data.match(/key="([^"]*)"/);
  if (!keyMatch)
    return "";
  return unescapeKey(keyMatch[1]);
};
var unescapeKey = (key) => {
  return key.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#39;/g, "'");
};
var toList2 = (arr) => arr.reduceRight((xs, x) => List$NonEmpty(x, xs), empty_list);

// build/dev/javascript/lustre/lustre/runtime/client/runtime.ffi.mjs
var is_browser = () => !!globalThis.document;
class Runtime {
  constructor(root2, [model, effects], view, update2, options) {
    this.root = root2;
    this.#model = model;
    this.#view = view;
    this.#update = update2;
    this.root.addEventListener("context-request", (event3) => {
      if (!(event3.context && event3.callback))
        return;
      if (!this.#contexts.has(event3.context))
        return;
      event3.stopImmediatePropagation();
      const context = this.#contexts.get(event3.context);
      if (event3.subscribe) {
        const unsubscribe2 = () => {
          context.subscribers = context.subscribers.filter(([callback, _]) => callback !== event3.callback);
        };
        context.subscribers.push([event3.callback, unsubscribe2]);
        event3.callback(context.value, unsubscribe2);
      } else {
        event3.callback(context.value);
      }
    });
    const decodeEvent = (event3, path, name) => decode2(this.#cache, path, name, event3);
    const dispatch2 = (event3, data) => {
      const [cache, result] = dispatch(this.#cache, data);
      this.#cache = cache;
      if (Result$isOk(result)) {
        const handler = Result$Ok$0(result);
        if (handler.stop_propagation)
          event3.stopPropagation();
        if (handler.prevent_default)
          event3.preventDefault();
        this.dispatch(handler.message, false);
      }
    };
    this.#reconciler = new Reconciler(this.root, decodeEvent, dispatch2, options);
    this.#vdom = virtualise(this.root);
    this.#cache = new$4();
    this.#handleEffects(effects);
    this.#render();
  }
  root = null;
  dispatch(message, shouldFlush = false) {
    if (this.#shouldQueue) {
      this.#queue.push(message);
    } else {
      const [model, effects] = this.#update(this.#model, message);
      this.#model = model;
      this.#scheduleRender(shouldFlush);
      this.#handleEffects(effects);
    }
  }
  emit(event3, data) {
    const target = this.root.host ?? this.root;
    target.dispatchEvent(new LustreEvent(event3, data));
  }
  provide(key, value) {
    if (!this.#contexts.has(key)) {
      this.#contexts.set(key, { value, subscribers: [] });
    } else {
      const context = this.#contexts.get(key);
      if (isEqual2(context.value, value)) {
        return;
      }
      context.value = value;
      for (let i = context.subscribers.length - 1;i >= 0; i--) {
        const [subscriber, unsubscribe2] = context.subscribers[i];
        if (!subscriber) {
          context.subscribers.splice(i, 1);
          continue;
        }
        subscriber(value, unsubscribe2);
      }
    }
  }
  subscribe(key, decoder) {
    if (!key)
      return;
    this.#contextSubscriptions.get(key)?.();
    const target = this.root.host ?? this.root;
    target.dispatchEvent(new ContextRequestEvent(key, (value, unsubscribe2) => {
      const previousUnsubscribe = this.#contextSubscriptions.get(key);
      if (previousUnsubscribe !== unsubscribe2) {
        previousUnsubscribe?.();
      }
      const decoded = run(value, decoder);
      this.#contextSubscriptions.set(key, unsubscribe2);
      if (Result$isOk(decoded)) {
        this.dispatch(Result$Ok$0(decoded), true);
      }
    }, true));
  }
  unsubscribe(key) {
    const unsubscribe2 = this.#contextSubscriptions.get(key);
    if (unsubscribe2) {
      unsubscribe2();
      this.#contextSubscriptions.delete(key);
    }
  }
  unsubscribeAll() {
    for (const [_, unsubscribe2] of this.#contextSubscriptions) {
      unsubscribe2?.();
    }
    this.#contextSubscriptions.clear();
  }
  #model;
  #view;
  #update;
  #vdom;
  #cache;
  #reconciler;
  #contexts = new Map;
  #contextSubscriptions = new Map;
  #shouldQueue = false;
  #queue = [];
  #beforePaint = empty_list;
  #afterPaint = empty_list;
  #renderTimer = null;
  #actions = {
    dispatch: (message) => this.dispatch(message),
    emit: (event3, data) => this.emit(event3, data),
    select: () => {},
    root: () => this.root,
    provide: (key, value) => this.provide(key, value),
    subscribe: (key, decoder) => this.subscribe(key, decoder),
    unsubscribe: (key) => this.unsubscribe(key)
  };
  #scheduleRender(shouldFlush = false) {
    if (this.#renderTimer)
      return;
    if (shouldFlush) {
      this.#renderTimer = "sync";
      queueMicrotask(() => this.#render());
    } else {
      this.#renderTimer = window.requestAnimationFrame(() => this.#render());
    }
  }
  #handleEffects(effects) {
    this.#shouldQueue = true;
    let updateCalledDuringEffects = false;
    while (true) {
      iterate(effects.synchronous, (effect) => effect(this.#actions));
      this.#beforePaint = append4(this.#beforePaint, effects.before_paint);
      this.#afterPaint = append4(this.#afterPaint, effects.after_paint);
      if (!this.#queue.length)
        break;
      const message = this.#queue.shift();
      [this.#model, effects] = this.#update(this.#model, message);
      updateCalledDuringEffects = true;
    }
    this.#shouldQueue = false;
    return updateCalledDuringEffects;
  }
  #handleAsyncEffects(effects) {
    if (this.#handleEffects(effects)) {
      this.#scheduleRender(true);
    }
  }
  #render() {
    this.#renderTimer = null;
    const next = this.#view(this.#model);
    const { patch, cache } = diff(this.#cache, this.#vdom, next);
    this.#cache = cache;
    this.#vdom = next;
    this.#reconciler.push(patch, memos(cache));
    if (List$isNonEmpty(this.#beforePaint)) {
      const effects = makeEffect(this.#beforePaint);
      this.#beforePaint = empty_list;
      queueMicrotask(() => this.#handleAsyncEffects(effects));
    }
    if (List$isNonEmpty(this.#afterPaint)) {
      const effects = makeEffect(this.#afterPaint);
      this.#afterPaint = empty_list;
      window.requestAnimationFrame(() => this.#handleAsyncEffects(effects));
    }
  }
}
function makeEffect(synchronous) {
  return {
    synchronous,
    after_paint: empty_list,
    before_paint: empty_list
  };
}
var copiedStyleSheets = new WeakMap;
class ContextRequestEvent extends Event {
  constructor(context, callback, subscribe2) {
    super("context-request", { bubbles: true, composed: true });
    this.context = context;
    this.callback = callback;
    this.subscribe = subscribe2;
  }
}

class LustreEvent extends CustomEvent {
  isLustreEvent = true;
  constructor(name, detail) {
    super(name, { detail, bubbles: true, composed: true });
  }
}

// build/dev/javascript/lustre/lustre/runtime/client/spa.ffi.mjs
class Spa {
  #runtime;
  constructor(root2, [init, effects], update2, view) {
    this.#runtime = new Runtime(root2, [init, effects], view, update2);
  }
  send(message) {
    if (Message$isEffectDispatchedMessage(message)) {
      this.dispatch(message.message, false);
    } else if (Message$isEffectEmitEvent(message)) {
      this.emit(message.name, message.data);
    } else if (Message$isSystemRequestedShutdown(message)) {}
  }
  dispatch(message) {
    this.#runtime.dispatch(message);
  }
  emit(event3, data) {
    this.#runtime.emit(event3, data);
  }
}
var start = ({ init, update: update2, view }, selector, flags) => {
  if (!is_browser())
    return Result$Error(Error$NotABrowser());
  const root2 = selector instanceof HTMLElement ? selector : globalThis.document.querySelector(selector);
  if (!root2)
    return Result$Error(Error$ElementNotFound(selector));
  return Result$Ok(new Spa(root2, init(flags), update2, view));
};

// build/dev/javascript/lustre/lustre/runtime/server/runtime.ffi.mjs
class Runtime2 {
  #model;
  #update;
  #view;
  #config;
  #vdom;
  #cache;
  #providers = make();
  #callbacks = /* @__PURE__ */ new Set;
  constructor(init, update2, view, config, start_arguments) {
    const [model, effects] = init(start_arguments);
    this.#model = model;
    this.#update = update2;
    this.#view = view;
    this.#config = config;
    this.#vdom = this.#view(this.#model);
    this.#cache = from_node(this.#vdom);
    this.#handle_effect(effects);
  }
  send(message) {
    if (Message$isClientDispatchedMessage(message)) {
      const { message: clientMessage } = message;
      const effects = [];
      this.#handle_client_message(clientMessage, effects);
      this.#render_and_broadcast();
      for (const effect of effects) {
        this.#handle_effect(effect);
      }
    } else if (Message$isClientRegisteredCallback(message)) {
      const { callback } = message;
      this.#callbacks.add(callback);
      callback(mount(this.#config.open_shadow_root, this.#config.adopt_styles, keys(this.#config.attributes), keys(this.#config.properties), keys(this.#config.contexts), this.#providers, this.#vdom, memos(this.#cache)));
      if (Option$isSome(this.#config.on_connect)) {
        const connectMessage = Option$Some$0(this.#config.on_connect);
        const [model, effect] = this.#update(this.#model, connectMessage);
        this.#model = model;
        this.#render_and_broadcast();
        this.#handle_effect(effect);
      }
    } else if (Message$isClientDeregisteredCallback(message)) {
      const { callback } = message;
      this.#callbacks.delete(callback);
      if (Option$isSome(this.#config.on_disconnect)) {
        const disconnectMessage = Option$Some$0(this.#config.on_disconnect);
        const [model, effect] = this.#update(this.#model, disconnectMessage);
        this.#model = model;
        this.#render_and_broadcast();
        this.#handle_effect(effect);
      }
    } else if (Message$isEffectDispatchedMessage(message)) {
      const { message: appMessage } = message;
      const [model, effect] = this.#update(this.#model, appMessage);
      this.#model = model;
      this.#render_and_broadcast();
      this.#handle_effect(effect);
    } else if (Message$isEffectEmitEvent(message)) {
      const { name, data } = message;
      this.broadcast(emit(name, data));
    } else if (Message$isEffectProvidedValue(message)) {
      const { key, value } = message;
      const existing = get(this.#providers, key);
      if (Result$isOk(existing) && isEqual2(Result$Ok$0(existing), value)) {
        return;
      }
      this.#providers = insert(this.#providers, key, value);
      this.broadcast(provide(key, value));
    } else if (Message$isEffectRequestedContextSubscription(message)) {
      const { key, decoder } = message;
      this.broadcast(subscribe(key));
      this.#config.contexts = insert(this.#config.contexts, key, decoder);
    } else if (Message$isEffectRemovedContextSubscription(message)) {
      const { key } = message;
      this.broadcast(unsubscribe(key));
      this.#config.contexts = delete$(this.#config.contexts, key);
    } else if (Message$isSystemRequestedShutdown(message)) {
      this.#model = null;
      this.#update = null;
      this.#view = null;
      this.#config = null;
      this.#vdom = null;
      this.#cache = null;
      this.#providers = null;
      this.#callbacks.clear();
    }
  }
  broadcast(message) {
    for (const callback of this.#callbacks) {
      callback(message);
    }
  }
  #render_and_broadcast() {
    const next = this.#view(this.#model);
    const diff2 = diff(this.#cache, this.#vdom, next);
    this.#vdom = next;
    this.#cache = diff2.cache;
    this.broadcast(reconcile(diff2.patch, memos(diff2.cache)));
  }
  #handle_client_message(message, effects) {
    if (ServerMessage$isBatch(message)) {
      const { messages } = message;
      for (let list3 = messages;List$isNonEmpty(list3); list3 = List$NonEmpty$rest(list3)) {
        this.#handle_client_message(List$NonEmpty$first(list3), effects);
      }
    } else if (ServerMessage$isAttributeChanged(message)) {
      const { name, value } = message;
      const result = this.#handle_attribute_change(name, value);
      if (Result$isOk(result)) {
        effects.push(this.#dispatch(Result$Ok$0(result)));
      }
    } else if (ServerMessage$isPropertyChanged(message)) {
      const { name, value } = message;
      const result = this.#handle_properties_change(name, value);
      if (Result$isOk(result)) {
        effects.push(this.#dispatch(Result$Ok$0(result)));
      }
    } else if (ServerMessage$isEventFired(message)) {
      const { path, name, event: event3 } = message;
      const [cache, result] = handle(this.#cache, path, name, event3);
      this.#cache = cache;
      if (Result$isOk(result)) {
        effects.push(this.#dispatch(Result$Ok$0(result).message));
      }
    } else if (ServerMessage$isContextProvided(message)) {
      const { key, value } = message;
      const decoder = get(this.#config.contexts, key);
      if (Result$isOk(decoder)) {
        const result = run(value, Result$Ok$0(decoder));
        if (Result$isOk(result)) {
          effects.push(this.#dispatch(Result$Ok$0(result)));
        }
      }
    }
  }
  #dispatch(message) {
    const [model, effect] = this.#update(this.#model, message);
    this.#model = model;
    return effect;
  }
  #handle_attribute_change(name, value) {
    const result = get(this.#config.attributes, name);
    if (!Result$isOk(result)) {
      return result;
    }
    return Result$Ok$0(result)(value);
  }
  #handle_properties_change(name, value) {
    const decoder = get(this.#config.properties, name);
    if (!Result$isOk(decoder)) {
      return decoder;
    }
    return run(value, Result$Ok$0(decoder));
  }
  #handle_effect(effect) {
    const dispatch2 = (message) => this.send(Message$EffectDispatchedMessage(message));
    const emit2 = (name, data) => this.send(Message$EffectEmitEvent(name, data));
    const select = () => {
      return;
    };
    const internals = () => {
      return;
    };
    const provide2 = (key, value) => this.send(Message$EffectProvidedValue(key, value));
    const subscribe2 = (key, decoder) => this.send(Message$EffectRequestedContextSubscription(key, decoder));
    const unsubscribe2 = (key) => this.send(Message$EffectRemovedContextSubscription(key));
    globalThis.queueMicrotask(() => {
      perform(effect, dispatch2, emit2, select, internals, provide2, subscribe2, unsubscribe2);
    });
  }
}

// build/dev/javascript/lustre/lustre.mjs
class ElementNotFound extends CustomType {
  constructor(selector) {
    super();
    this.selector = selector;
  }
}
var Error$ElementNotFound = (selector) => new ElementNotFound(selector);
class NotABrowser extends CustomType {
}
var Error$NotABrowser$const = new NotABrowser;
var Error$NotABrowser = () => Error$NotABrowser$const;
function application(init, update2, view) {
  return new App(Option$None$const, init, update2, view, default_config);
}
function start4(app, selector, arguments$) {
  return guard(!is_browser(), new Error(Error$NotABrowser$const), () => {
    return start(app, selector, arguments$);
  });
}
// build/dev/javascript/gleam_time/gleam/time/duration.mjs
class Nanosecond extends CustomType {
}
var Unit$Nanosecond$const = new Nanosecond;
class Microsecond extends CustomType {
}
var Unit$Microsecond$const = new Microsecond;
class Millisecond extends CustomType {
}
var Unit$Millisecond$const = new Millisecond;
class Second extends CustomType {
}
var Unit$Second$const = new Second;
class Minute extends CustomType {
}
var Unit$Minute$const = new Minute;
class Hour extends CustomType {
}
var Unit$Hour$const = new Hour;
class Day extends CustomType {
}
var Unit$Day$const = new Day;
class Week extends CustomType {
}
var Unit$Week$const = new Week;
class Month extends CustomType {
}
var Unit$Month$const = new Month;
class Year extends CustomType {
}
var Unit$Year$const = new Year;

// build/dev/javascript/gleam_time/gleam/time/calendar.mjs
class Monday extends CustomType {
}
var DayOfWeek$Monday$const = new Monday;
class Tuesday extends CustomType {
}
var DayOfWeek$Tuesday$const = new Tuesday;
class Wednesday extends CustomType {
}
var DayOfWeek$Wednesday$const = new Wednesday;
class Thursday extends CustomType {
}
var DayOfWeek$Thursday$const = new Thursday;
class Friday extends CustomType {
}
var DayOfWeek$Friday$const = new Friday;
class Saturday extends CustomType {
}
var DayOfWeek$Saturday$const = new Saturday;
class Sunday extends CustomType {
}
var DayOfWeek$Sunday$const = new Sunday;
class January extends CustomType {
}
var Month$January$const = new January;
class February extends CustomType {
}
var Month$February$const = new February;
class March extends CustomType {
}
var Month$March$const = new March;
class April extends CustomType {
}
var Month$April$const = new April;
class May extends CustomType {
}
var Month$May$const = new May;
class June extends CustomType {
}
var Month$June$const = new June;
class July extends CustomType {
}
var Month$July$const = new July;
class August extends CustomType {
}
var Month$August$const = new August;
class September extends CustomType {
}
var Month$September$const = new September;
class October extends CustomType {
}
var Month$October$const = new October;
class November extends CustomType {
}
var Month$November$const = new November;
class December extends CustomType {
}
var Month$December$const = new December;
// build/dev/javascript/gerbil/gerbil/axis_ffi.mjs
function log10(n) {
  return Math.log10(n);
}

// build/dev/javascript/gerbil/gerbil/axis.mjs
var FILEPATH = "src/gerbil/axis.gleam";

class NonCategorical extends CustomType {
  constructor(labels_gutter, min3, max4, ticks, label, to_float, compare5, infer_ticks) {
    super();
    this.labels_gutter = labels_gutter;
    this.min = min3;
    this.max = max4;
    this.ticks = ticks;
    this.label = label;
    this.to_float = to_float;
    this.compare = compare5;
    this.infer_ticks = infer_ticks;
  }
}

class Categorical extends CustomType {
  constructor(labels_gutter, values2, label) {
    super();
    this.labels_gutter = labels_gutter;
    this.values = values2;
    this.label = label;
  }
}

class Fixed extends CustomType {
  constructor(value) {
    super();
    this.value = value;
  }
}

class Negotiable extends CustomType {
  constructor(value) {
    super();
    this.value = value;
  }
}

class InferContinuousTicks extends CustomType {
  constructor(preferred_count) {
    super();
    this.preferred_count = preferred_count;
  }
}
class InferCategoricalValues extends CustomType {
}
var CategoricalValues$InferCategoricalValues$const = new InferCategoricalValues;
class Ruler extends CustomType {
  constructor(place_point, place_tick, place_bar, bin_size) {
    super();
    this.place_point = place_point;
    this.place_tick = place_tick;
    this.place_bar = place_bar;
    this.bin_size = bin_size;
  }
}
class NonCategoricalTicks extends CustomType {
  constructor(values2, to_float, min3, max4) {
    super();
    this.values = values2;
    this.to_float = to_float;
    this.min = min3;
    this.max = max4;
  }
}
class CategoricalTicks extends CustomType {
  constructor(values2) {
    super();
    this.values = values2;
  }
}
class Ceiling extends CustomType {
}
var Rounding$Ceiling$const = new Ceiling;

class Round extends CustomType {
}
var Rounding$Round$const = new Round;
var default_inferred_ticks = 5;
function pick(limit, value) {
  if (limit instanceof Fixed) {
    let value$1 = limit.value;
    return value$1;
  } else {
    return value;
  }
}
function generate_ints_loop(loop$current, loop$end, loop$step, loop$acc) {
  while (true) {
    let current = loop$current;
    let end = loop$end;
    let step = loop$step;
    let acc = loop$acc;
    let $ = current > end;
    if ($) {
      return reverse(acc);
    } else {
      loop$current = current + step;
      loop$end = end;
      loop$step = step;
      loop$acc = prepend(current, acc);
    }
  }
}
function generate_ints(current, end, step) {
  let $ = step === 0;
  if ($) {
    return List$Empty$const;
  } else {
    return generate_ints_loop(current, end, step, List$Empty$const);
  }
}
function update2(loop$value, loop$step, loop$should_stop) {
  while (true) {
    let value = loop$value;
    let step = loop$step;
    let should_stop = loop$should_stop;
    let $ = should_stop(value);
    if ($) {
      return value;
    } else {
      loop$value = step(value);
      loop$step = step;
      loop$should_stop = should_stop;
    }
  }
}
function log_10(n) {
  let $ = n <= 0;
  if ($) {
    return new Error(undefined);
  } else {
    return new Ok(log10(n));
  }
}
function nice_number(number, rounding) {
  let number$1 = absolute_value(number);
  return guard(number$1 === 0, 0, () => {
    let $ = log_10(number$1);
    let log_10_of_n;
    if ($ instanceof Ok) {
      log_10_of_n = $[0];
    } else {
      throw makeError("let_assert", FILEPATH, "gerbil/axis", 1296, "nice_number", "Pattern match failed, no pattern matched the value.", {
        value: $,
        start: 55313,
        end: 55356,
        pattern_start: 55324,
        pattern_end: 55339
      });
    }
    let k = floor(log_10_of_n);
    let $1 = power2(10, k);
    let ten_to_the_k;
    if ($1 instanceof Ok) {
      ten_to_the_k = $1[0];
    } else {
      throw makeError("let_assert", FILEPATH, "gerbil/axis", 1298, "nice_number", "Pattern match failed, no pattern matched the value.", {
        value: $1,
        start: 55394,
        end: 55444,
        pattern_start: 55405,
        pattern_end: 55421
      });
    }
    let m = divideFloat(number$1, ten_to_the_k);
    let _block;
    if (rounding instanceof Ceiling) {
      {
        if (m <= 1) {
          _block = 1;
        } else if (m <= 2) {
          _block = 2;
        } else if (m <= 5) {
          _block = 5;
        } else {
          _block = 10;
        }
      }
    } else {
      {
        if (m < 1.5) {
          _block = 1;
        } else if (m < 3) {
          _block = 2;
        } else if (m < 7) {
          _block = 5;
        } else {
          _block = 10;
        }
      }
    }
    let pretty_m = _block;
    return pretty_m * ten_to_the_k;
  });
}
function infer_int_ticks(steps, min3, max4) {
  let steps$1 = max2(steps, 2);
  let range = nice_number(identity(max4.value - min3.value), Rounding$Ceiling$const);
  let step = nice_number(divideFloat(range, identity(steps$1 - 1)), Rounding$Round$const);
  let start5 = round2(floor(divideFloat(identity(min3.value), step)) * step);
  let end = round2(ceiling(divideFloat(identity(max4.value), step)) * step);
  let step$1 = round2(step);
  let min$1 = pick(min3, start5);
  let max$1 = pick(max4, end);
  let start$1 = update2(start5, (n) => {
    return n + step$1;
  }, (n) => {
    return n >= min$1;
  });
  let end$1 = update2(end, (n) => {
    return n - step$1;
  }, (n) => {
    return n <= max$1;
  });
  let ticks$1 = generate_ints(start$1, end$1, step$1);
  return [ticks$1, min$1, max$1];
}
function int4() {
  return new NonCategorical(Option$None$const, Option$None$const, Option$None$const, new Some(new InferContinuousTicks(default_inferred_ticks)), new Some((_, _1) => {
    return to_string;
  }), identity, compare, infer_int_ticks);
}
function generate_loop(loop$current, loop$max, loop$next, loop$compare, loop$ticks) {
  while (true) {
    let current = loop$current;
    let max4 = loop$max;
    let next = loop$next;
    let compare5 = loop$compare;
    let ticks = loop$ticks;
    let $ = compare5(current, max4);
    if ($ instanceof Lt) {
      let new_current = next(current);
      let $1 = compare5(new_current, current);
      if ($1 instanceof Lt) {
        return reverse(ticks);
      } else if ($1 instanceof Eq) {
        return reverse(ticks);
      } else {
        loop$current = new_current;
        loop$max = max4;
        loop$next = next;
        loop$compare = compare5;
        loop$ticks = prepend(current, ticks);
      }
    } else if ($ instanceof Eq) {
      let new_current = next(current);
      let $1 = compare5(new_current, current);
      if ($1 instanceof Lt) {
        return reverse(ticks);
      } else if ($1 instanceof Eq) {
        return reverse(ticks);
      } else {
        loop$current = new_current;
        loop$max = max4;
        loop$next = next;
        loop$compare = compare5;
        loop$ticks = prepend(current, ticks);
      }
    } else {
      return reverse(ticks);
    }
  }
}
function generate(min3, max4, next, compare5) {
  let $ = compare5(min3, max4);
  if ($ instanceof Lt) {
    return generate_loop(min3, max4, next, compare5, List$Empty$const);
  } else if ($ instanceof Eq) {
    return List$Empty$const;
  } else {
    return List$Empty$const;
  }
}
function categorical() {
  return new Categorical(Option$None$const, CategoricalValues$InferCategoricalValues$const, Option$None$const);
}
function max4(axis, max5) {
  if (axis instanceof NonCategorical) {
    return new NonCategorical(axis.labels_gutter, axis.min, new Some(max5), axis.ticks, axis.label, axis.to_float, axis.compare, axis.infer_ticks);
  } else {
    return axis;
  }
}
function show_labels(axis, label) {
  if (axis instanceof NonCategorical) {
    return new NonCategorical(axis.labels_gutter, axis.min, axis.max, axis.ticks, new Some((_, _1) => {
      return label;
    }), axis.to_float, axis.compare, axis.infer_ticks);
  } else {
    return new Categorical(axis.labels_gutter, axis.values, new Some(label));
  }
}
function greater(a, b, compare5) {
  let $ = compare5(a, b);
  if ($ instanceof Lt) {
    return b;
  } else if ($ instanceof Eq) {
    return a;
  } else {
    return a;
  }
}
function find_max(list3, compare5) {
  if (list3 instanceof Empty) {
    return new Error(undefined);
  } else {
    let point = list3.head;
    let rest = list3.tail;
    let _pipe = fold2(rest, point, (max5, point2) => {
      return greater(max5, point2, compare5);
    });
    return new Ok(_pipe);
  }
}
function smaller(a, b, compare5) {
  let $ = compare5(a, b);
  if ($ instanceof Lt) {
    return a;
  } else if ($ instanceof Eq) {
    return a;
  } else {
    return b;
  }
}
function find_min(list3, compare5) {
  if (list3 instanceof Empty) {
    return new Error(undefined);
  } else {
    let point = list3.head;
    let rest = list3.tail;
    let _pipe = fold2(rest, point, (min3, point2) => {
      return smaller(min3, point2, compare5);
    });
    return new Ok(_pipe);
  }
}
function min_max_loop(loop$compare, loop$list, loop$min, loop$max) {
  while (true) {
    let compare5 = loop$compare;
    let list3 = loop$list;
    let min3 = loop$min;
    let max5 = loop$max;
    if (list3 instanceof Empty) {
      return [min3, max5];
    } else {
      let first2 = list3.head;
      let rest = list3.tail;
      let min$1 = smaller(min3, first2, compare5);
      let max$1 = greater(max5, first2, compare5);
      loop$compare = compare5;
      loop$list = rest;
      loop$min = min$1;
      loop$max = max$1;
    }
  }
}
function find_min_max(list3, compare5) {
  if (list3 instanceof Empty) {
    return new Error(undefined);
  } else {
    let point = list3.head;
    let rest = list3.tail;
    return new Ok(min_max_loop(compare5, rest, point, point));
  }
}
function infer_range(min3, max5, compare5, points) {
  if (min3 instanceof Some) {
    if (max5 instanceof Some) {
      let min$1 = min3[0];
      let max$1 = max5[0];
      return new Ok([new Fixed(min$1), new Fixed(max$1)]);
    } else {
      let min$1 = min3[0];
      return try$(find_max(points, compare5), (max6) => {
        return new Ok([new Fixed(min$1), new Negotiable(max6)]);
      });
    }
  } else if (max5 instanceof Some) {
    let max$1 = max5[0];
    return try$(find_min(points, compare5), (min4) => {
      return new Ok([new Negotiable(min4), new Fixed(max$1)]);
    });
  } else {
    return try$(find_min_max(points, compare5), (_use0) => {
      let min$1 = _use0[0];
      let max$1 = _use0[1];
      return new Ok([new Negotiable(min$1), new Negotiable(max$1)]);
    });
  }
}
function generate_ticks(axis, points) {
  if (axis instanceof NonCategorical) {
    let min$1 = axis.min;
    let max$1 = axis.max;
    let ticks$1 = axis.ticks;
    let to_float = axis.to_float;
    let compare5 = axis.compare;
    let infer_ticks$1 = axis.infer_ticks;
    return map4(infer_range(min$1, max$1, compare5, points), (_use0) => {
      let min$2 = _use0[0];
      let max$2 = _use0[1];
      if (ticks$1 instanceof Some) {
        let $ = ticks$1[0];
        if ($ instanceof InferContinuousTicks) {
          let preferred_count = $.preferred_count;
          let $1 = infer_ticks$1(preferred_count, min$2, max$2);
          let values2 = $1[0];
          let min$3 = $1[1];
          let max$3 = $1[2];
          return new NonCategoricalTicks(values2, to_float, min$3, max$3);
        } else {
          let next = $.next;
          let min$3 = min$2.value;
          let max$3 = max$2.value;
          let values2 = generate(min$3, max$3, next, compare5);
          return new NonCategoricalTicks(values2, to_float, min$3, max$3);
        }
      } else {
        return new NonCategoricalTicks(List$Empty$const, to_float, min$2.value, max$2.value);
      }
    });
  } else {
    let values2 = axis.values;
    if (values2 instanceof InferCategoricalValues) {
      return new Ok(new CategoricalTicks(reverse(unique(points))));
    } else {
      let values$1 = values2.values;
      return new Ok(new CategoricalTicks(values$1));
    }
  }
}
function labelling_function(axis, ticks) {
  if (axis instanceof NonCategorical) {
    let $ = axis.label;
    if ($ instanceof Some) {
      let label = $[0];
      let $1 = ticks.values;
      if ($1 instanceof Empty) {
        return Option$None$const;
      } else {
        let $2 = $1.tail;
        if ($2 instanceof Empty) {
          let a = $1.head;
          return new Some(label(a, a));
        } else {
          let $3 = $2.tail;
          if ($3 instanceof Empty) {
            let a = $1.head;
            let b = $2.head;
            return new Some(label(a, b));
          } else {
            let a = $2.head;
            let b = $3.head;
            return new Some(label(a, b));
          }
        }
      }
    } else {
      return Option$None$const;
    }
  } else {
    let $ = axis.label;
    if ($ instanceof Some) {
      let label = $[0];
      return new Some(label);
    } else {
      return Option$None$const;
    }
  }
}
function linear_scale(to_float, min3, max5, min_output, max_output) {
  let min$1 = to_float(min3);
  let max$1 = to_float(max5);
  return (x) => {
    return min_output + divideFloat((to_float(x) - min$1) * (max_output - min_output), max$1 - min$1);
  };
}
function ruler(ticks, min_output, max_output) {
  if (ticks instanceof NonCategoricalTicks) {
    let to_float = ticks.to_float;
    let min$1 = ticks.min;
    let max$1 = ticks.max;
    let place_point = linear_scale(to_float, min$1, max$1, min_output, max_output);
    let _block;
    let $ = min_output < max_output;
    if ($) {
      _block = (value) => {
        let result = place_point(value);
        return [result - 5, result + 5];
      };
    } else {
      _block = (value) => {
        let result = place_point(value);
        return [result + 5, result - 5];
      };
    }
    let place_bar = _block;
    return new Ruler(place_point, place_point, place_bar, 10);
  } else {
    let values2 = ticks.values;
    let space = max_output - min_output;
    let step = divideFloat(space, identity(length(values2)));
    let _block;
    {
      let acc = [min_output, make()];
      _block = fold2(values2, acc, (_use0, value) => {
        let bin_start = _use0[0];
        let bins = _use0[1];
        let bin_end = bin_start + step;
        let bins$1 = insert(bins, value, [bin_start, bin_end]);
        return [bin_end, bins$1];
      });
    }
    let $ = _block;
    let value_to_bin = $[1];
    let padding = step / 10;
    return new Ruler((value) => {
      let $1 = get(value_to_bin, value);
      if ($1 instanceof Ok) {
        let start5 = $1[0][0];
        let end = $1[0][1];
        return (start5 + end) / 2;
      } else {
        return 0;
      }
    }, (value) => {
      let $1 = get(value_to_bin, value);
      if ($1 instanceof Ok) {
        let start5 = $1[0][0];
        return start5;
      } else {
        return 0;
      }
    }, (value) => {
      let $1 = get(value_to_bin, value);
      if ($1 instanceof Ok) {
        let min$1 = $1[0][0];
        let max$1 = $1[0][1];
        return [min$1 + padding, max$1 - padding];
      } else {
        return [0, 0];
      }
    }, step);
  }
}
function has_labels(axis) {
  if (axis instanceof NonCategorical) {
    if (axis.label instanceof Some) {
      return true;
    } else {
      return false;
    }
  } else if (axis.label instanceof Some) {
    return true;
  } else {
    return false;
  }
}
function is_categorical(axis) {
  if (axis instanceof NonCategorical) {
    return false;
  } else {
    return true;
  }
}
function internal_labels_gutter(axis) {
  return axis.labels_gutter;
}

// build/dev/javascript/lustre/lustre/element/svg.mjs
var namespace = "http://www.w3.org/2000/svg";
function circle(attrs) {
  return namespaced(namespace, "circle", attrs, empty_list);
}
function line(attrs) {
  return namespaced(namespace, "line", attrs, empty_list);
}
function rect(attrs) {
  return namespaced(namespace, "rect", attrs, empty_list);
}
function g(attrs, children) {
  return namespaced(namespace, "g", attrs, children);
}
function path(attrs) {
  return namespaced(namespace, "path", attrs, empty_list);
}
function text4(attrs, content) {
  return namespaced(namespace, "text", attrs, prepend(text2(content), List$Empty$const));
}

// build/dev/javascript/gerbil/gerbil/internal/svg_attribute.mjs
function view_box(x0, y0, width, height) {
  return attribute2("viewBox", float_to_string(x0) + " " + float_to_string(y0) + " " + float_to_string(width) + " " + float_to_string(height));
}
function x1(value) {
  return attribute2("x1", float_to_string(value));
}
function y1(value) {
  return attribute2("y1", float_to_string(value));
}
function x2(value) {
  return attribute2("x2", float_to_string(value));
}
function y2(value) {
  return attribute2("y2", float_to_string(value));
}
function stroke(colour) {
  return attribute2("stroke", colour);
}
function stroke_width(value) {
  return attribute2("stroke-width", value);
}
function x(position) {
  return attribute2("x", float_to_string(position));
}
function y(position) {
  return attribute2("y", float_to_string(position));
}
function text_anchor(value) {
  return attribute2("text-anchor", value);
}
function dominant_baseline(baseline) {
  return attribute2("dominant-baseline", baseline);
}
function cx(cx2) {
  return attribute2("cx", float_to_string(cx2));
}
function cy(cy2) {
  return attribute2("cy", float_to_string(cy2));
}
function r(radius) {
  return attribute2("r", float_to_string(radius));
}
function d(value) {
  return attribute2("d", value);
}
function fill(fill2) {
  return attribute2("fill", fill2);
}
function stroke_dasharray(list3) {
  return attribute2("stroke-dasharray", (() => {
    let _pipe = map2(list3, to_string);
    return join(_pipe, " ");
  })());
}
function stroke_linecap(value) {
  return attribute2("stroke-linecap", value);
}
function font_size(size3) {
  return attribute2("font-size", float_to_string(size3));
}
function width(width2) {
  return attribute2("width", float_to_string(width2));
}
function height(height2) {
  return attribute2("height", float_to_string(height2));
}

// build/dev/javascript/gerbil/gerbil/chart.mjs
class Chart extends CustomType {
  constructor(x3, y3, plots, width2, height2) {
    super();
    this.x = x3;
    this.y = y3;
    this.plots = plots;
    this.width = width2;
    this.height = height2;
  }
}

class Points extends CustomType {
  constructor(attributes, points) {
    super();
    this.attributes = attributes;
    this.points = points;
  }
}

class Line extends CustomType {
  constructor(attributes, points) {
    super();
    this.attributes = attributes;
    this.points = points;
  }
}

class VerticalBars extends CustomType {
  constructor(attributes, bars) {
    super();
    this.attributes = attributes;
    this.bars = bars;
  }
}

class HorizontalBars extends CustomType {
  constructor(attributes, bars) {
    super();
    this.attributes = attributes;
    this.bars = bars;
  }
}

class VerticalBand extends CustomType {
  constructor(attributes, from2, to) {
    super();
    this.attributes = attributes;
    this.from = from2;
    this.to = to;
  }
}
class Bar extends CustomType {
  constructor(category, start5, end, attributes) {
    super();
    this.category = category;
    this.start = start5;
    this.end = end;
    this.attributes = attributes;
  }
}
class Sizes extends CustomType {
  constructor(chart, ticks, font, y_labels, x_labels) {
    super();
    this.chart = chart;
    this.ticks = ticks;
    this.font = font;
    this.y_labels = y_labels;
    this.x_labels = x_labels;
  }
}

class Box extends CustomType {
  constructor(top, right, bottom, left) {
    super();
    this.top = top;
    this.right = right;
    this.bottom = bottom;
    this.left = left;
  }
}

class YLabels extends CustomType {
  constructor(x3) {
    super();
    this.x = x3;
  }
}

class XLabels extends CustomType {
  constructor(y3) {
    super();
    this.y = y3;
  }
}
var label_colour = "var(--label-colour, #b5b5b5)";
var plot_colour = "var(--plot-colour, #fe2865)";
var horizontal_band_plot_class = "band";
var vertical_band_plot_class = "band";
var point_class = "point";
var points_plot_class = "points";
var line_plot_class = "line";
var bar_height_css_variable = "--bar-height";
var bar_width_css_variable = "--bar-width";
var vertical_bar_class = "bar";
var vertical_bars_plot_class = "bars";
var horizontal_bar_class = "bar";
var horizontal_bars_plot_class = "bars";
var y_tick_element_class = "tick y";
var y_tick_colour = "var(--y-tick-colour, #eaeaea)";
var y_label_element_class = "label y";
var x_tick_element_class = "tick x";
var x_tick_colour = "var(--x-tick-colour, #dddddd)";
var x_label_element_class = "label x";
var tick_overshoot = 8;
var font = 13;
var x_label_margin = 6;
var y_label_margin = 6;
function new$5(x3, y3) {
  return new Chart(x3, y3, List$Empty$const, 500, 250);
}
function add5(chart, plot) {
  return new Chart(chart.x, chart.y, prepend(plot, chart.plots), chart.width, chart.height);
}
function vertical_bars(attributes, bars) {
  return new VerticalBars(attributes, bars);
}
function bar(category, start5, end, attributes) {
  return new Bar(category, start5, end, attributes);
}
function y_labels_element(sizes, labels) {
  return g(prepend(fill(label_colour), prepend(font_size(sizes.font), prepend(text_anchor("end"), prepend(style("font-variant-numeric", "tabular-nums"), List$Empty$const)))), labels);
}
function x_labels_element(sizes, labels) {
  return g(prepend(fill(label_colour), prepend(font_size(sizes.font), prepend(text_anchor("middle"), prepend(style("font-variant-numeric", "tabular-nums"), List$Empty$const)))), labels);
}
function horizontal_band_element(attributes, from2, to, ruler_y, sizes) {
  let _block;
  if (from2 instanceof Some) {
    let from$1 = from2[0];
    _block = ruler_y.place_point(from$1);
  } else {
    _block = sizes.chart.bottom;
  }
  let bottom = _block;
  let _block$1;
  if (to instanceof Some) {
    let to$1 = to[0];
    _block$1 = ruler_y.place_point(to$1);
  } else {
    _block$1 = sizes.ticks.top;
  }
  let top = _block$1;
  return g(prepend(class$(horizontal_band_plot_class), attributes), prepend(rect(prepend(y(min(bottom, top)), prepend(x(sizes.ticks.left), prepend(attribute2("opacity", "0.15"), prepend(fill(plot_colour), prepend(height(absolute_value(top - bottom)), prepend(width(sizes.ticks.right - sizes.ticks.left), List$Empty$const))))))), prepend((() => {
    if (to instanceof Some) {
      return line(prepend(x1(sizes.ticks.left), prepend(y1(top), prepend(x2(sizes.ticks.right), prepend(y2(top), prepend(stroke(plot_colour), prepend(stroke_width("1.5px"), prepend(stroke_linecap("round"), prepend(stroke_dasharray(prepend(4, List$Empty$const)), prepend(fill("none"), List$Empty$const))))))))));
    } else {
      return none3();
    }
  })(), prepend((() => {
    if (from2 instanceof Some) {
      return line(prepend(x1(sizes.ticks.left), prepend(y1(bottom), prepend(x2(sizes.ticks.right), prepend(y2(bottom), prepend(stroke(plot_colour), prepend(stroke_width("1.5px"), prepend(stroke_linecap("round"), prepend(stroke_dasharray(prepend(4, List$Empty$const)), prepend(fill("none"), List$Empty$const))))))))));
    } else {
      return none3();
    }
  })(), List$Empty$const))));
}
function vertical_band_element(attributes, from2, to, ruler_x, sizes) {
  let _block;
  if (from2 instanceof Some) {
    let from$1 = from2[0];
    _block = ruler_x.place_point(from$1);
  } else {
    _block = sizes.ticks.left;
  }
  let left = _block;
  let _block$1;
  if (to instanceof Some) {
    let to$1 = to[0];
    _block$1 = ruler_x.place_point(to$1);
  } else {
    _block$1 = sizes.ticks.right;
  }
  let right = _block$1;
  return g(prepend(class$(vertical_band_plot_class), attributes), prepend(rect(prepend(x(min(left, right)), prepend(y(sizes.ticks.top), prepend(attribute2("opacity", "0.15"), prepend(fill(plot_colour), prepend(width(absolute_value(right - left)), prepend(height(absolute_value(sizes.chart.bottom - sizes.ticks.top)), List$Empty$const))))))), prepend((() => {
    if (to instanceof Some) {
      return line(prepend(x1(right), prepend(y1(sizes.ticks.top), prepend(x2(right), prepend(y2(sizes.chart.bottom), prepend(stroke(plot_colour), prepend(stroke_width("1.5px"), prepend(stroke_linecap("round"), prepend(stroke_dasharray(prepend(4, List$Empty$const)), prepend(fill("none"), List$Empty$const))))))))));
    } else {
      return none3();
    }
  })(), prepend((() => {
    if (from2 instanceof Some) {
      return line(prepend(x1(left), prepend(y1(sizes.ticks.top), prepend(x2(left), prepend(y2(sizes.chart.bottom), prepend(stroke(plot_colour), prepend(stroke_width("1.5px"), prepend(stroke_linecap("round"), prepend(stroke_dasharray(prepend(4, List$Empty$const)), prepend(fill("none"), List$Empty$const))))))))));
    } else {
      return none3();
    }
  })(), List$Empty$const))));
}
function points_element(attributes, points, ruler_x, ruler_y) {
  return g(prepend(class$(points_plot_class), attributes), map2(points, (point) => {
    let x3 = point.x;
    let y3 = point.y;
    let attributes$1 = point.attributes;
    return circle(prepend(class$(point_class), prepend(cx(ruler_x.place_point(x3)), prepend(cy(ruler_y.place_point(y3)), prepend(fill("white"), prepend(stroke(plot_colour), prepend(stroke_width("2px"), prepend(r(3), attributes$1))))))));
  }));
}
function line_element(attributes, points, ruler_x, ruler_y) {
  if (points instanceof Empty) {
    return none3();
  } else {
    let first2 = points.head;
    let rest = points.tail;
    let point_to_string = (point) => {
      let x3 = point.x;
      let y3 = point.y;
      let x$1 = ruler_x.place_point(x3);
      let y$1 = ruler_y.place_point(y3);
      return float_to_string(x$1) + " " + float_to_string(y$1);
    };
    let path2 = fold2(rest, "M " + point_to_string(first2), (path3, point) => {
      return path3 + " L " + point_to_string(point);
    });
    return path(prepend(class$(line_plot_class), prepend(stroke(plot_colour), prepend(stroke_width("2px"), prepend(stroke_linecap("round"), prepend(fill("none"), prepend(d(path2), attributes)))))));
  }
}
function vertical_bars_element(attributes, bars, ruler_x, ruler_y) {
  return g(prepend(class$(vertical_bars_plot_class), attributes), map2(bars, (bar2) => {
    let category = bar2.category;
    let start5 = bar2.start;
    let end = bar2.end;
    let attributes$1 = bar2.attributes;
    let $ = ruler_x.place_bar(category);
    let bar_start = $[0];
    let bar_end = $[1];
    let y_start = ruler_y.place_point(end);
    let y_end = ruler_y.place_point(start5);
    let height2 = absolute_value(y_end - y_start);
    let width2 = bar_end - bar_start;
    return rect(prepend(class$(vertical_bar_class), prepend(x(bar_start), prepend(y(min(y_start, y_end)), prepend(fill(plot_colour), prepend(width(width2), prepend(height(height2), prepend(attribute2("rx", "5"), prepend(style(bar_width_css_variable, float_to_string(width2) + "px"), prepend(style(bar_height_css_variable, float_to_string(height2) + "px"), attributes$1))))))))));
  }));
}
function horizontal_bars_element(attributes, bars, ruler_x, ruler_y) {
  return g(prepend(class$(horizontal_bars_plot_class), attributes), map2(bars, (bar2) => {
    let category = bar2.category;
    let start5 = bar2.start;
    let end = bar2.end;
    let attributes$1 = bar2.attributes;
    let $ = ruler_y.place_bar(category);
    let bar_start = $[0];
    let bar_end = $[1];
    let x_start = ruler_x.place_point(start5);
    let x_end = ruler_x.place_point(end);
    let height2 = absolute_value(bar_start - bar_end);
    let width2 = x_end - x_start;
    return rect(prepend(class$(horizontal_bar_class), prepend(y(bar_end), prepend(x(x_start), prepend(fill(plot_colour), prepend(height(height2), prepend(width(width2), prepend(style(bar_width_css_variable, float_to_string(width2) + "px"), prepend(style(bar_height_css_variable, float_to_string(height2) + "px"), prepend(attribute2("rx", "5"), attributes$1))))))))));
  }));
}
function plot_element(plot, ruler_x, ruler_y, sizes) {
  if (plot instanceof Points) {
    let attributes = plot.attributes;
    let points$1 = plot.points;
    return points_element(attributes, points$1, ruler_x, ruler_y);
  } else if (plot instanceof Line) {
    let attributes = plot.attributes;
    let points$1 = plot.points;
    return line_element(attributes, points$1, ruler_x, ruler_y);
  } else if (plot instanceof VerticalBars) {
    let attributes = plot.attributes;
    let bars = plot.bars;
    return vertical_bars_element(attributes, bars, ruler_x, ruler_y);
  } else if (plot instanceof HorizontalBars) {
    let attributes = plot.attributes;
    let bars = plot.bars;
    return horizontal_bars_element(attributes, bars, ruler_x, ruler_y);
  } else if (plot instanceof VerticalBand) {
    let attributes = plot.attributes;
    let from2 = plot.from;
    let to = plot.to;
    return vertical_band_element(attributes, from2, to, ruler_x, sizes);
  } else {
    let attributes = plot.attributes;
    let from2 = plot.from;
    let to = plot.to;
    return horizontal_band_element(attributes, from2, to, ruler_y, sizes);
  }
}
function reverse_map_loop(loop$list, loop$fun, loop$acc) {
  while (true) {
    let list3 = loop$list;
    let fun = loop$fun;
    let acc = loop$acc;
    if (list3 instanceof Empty) {
      return acc;
    } else {
      let first2 = list3.head;
      let rest = list3.tail;
      loop$list = rest;
      loop$fun = fun;
      loop$acc = prepend(fun(first2), acc);
    }
  }
}
function reverse_map(list3, fun) {
  return reverse_map_loop(list3, fun, List$Empty$const);
}
function y_tick_element(y3, sizes) {
  return line(prepend(class$(y_tick_element_class), prepend(x1(sizes.ticks.left), prepend(y1(y3), prepend(x2(sizes.ticks.right), prepend(y2(y3), List$Empty$const))))));
}
function y_ticks_element(ticks) {
  return g(prepend(stroke_linecap("round"), prepend(stroke(y_tick_colour), List$Empty$const)), ticks);
}
function y_label_element(y3, label, sizes) {
  return text4(prepend(class$(y_label_element_class), prepend(x(sizes.y_labels.x), prepend(y(y3), prepend(dominant_baseline("middle"), List$Empty$const)))), label);
}
function map_together_loop(loop$xs, loop$ys, loop$mapper, loop$bs, loop$cs) {
  while (true) {
    let xs = loop$xs;
    let ys = loop$ys;
    let mapper = loop$mapper;
    let bs = loop$bs;
    let cs = loop$cs;
    if (xs instanceof Empty) {
      return [reverse(bs), reverse(cs)];
    } else if (ys instanceof Empty) {
      return [reverse(bs), reverse(cs)];
    } else {
      let x3 = xs.head;
      let xs$1 = xs.tail;
      let y3 = ys.head;
      let ys$1 = ys.tail;
      let $ = mapper(x3, y3);
      let b = $[0];
      let c = $[1];
      loop$xs = xs$1;
      loop$ys = ys$1;
      loop$mapper = mapper;
      loop$bs = prepend(b, bs);
      loop$cs = prepend(c, cs);
    }
  }
}
function map_together(one, other, mapper) {
  return map_together_loop(one, other, mapper, List$Empty$const, List$Empty$const);
}
function x_tick_element(x3, sizes) {
  return line(prepend(class$(x_tick_element_class), prepend(x1(x3), prepend(y1(sizes.ticks.top), prepend(x2(x3), prepend(y2(sizes.ticks.bottom), List$Empty$const))))));
}
function x_ticks_element(ticks) {
  return g(prepend(stroke_linecap("round"), prepend(stroke_dasharray(prepend(2, prepend(3, List$Empty$const))), prepend(stroke(x_tick_colour), List$Empty$const))), ticks);
}
function x_label_element(x3, label, sizes) {
  return text4(prepend(class$(x_label_element_class), prepend(x(x3), prepend(y(sizes.x_labels.y), prepend(dominant_baseline("hanging"), List$Empty$const)))), label);
}
function entirely_numeric(loop$label) {
  while (true) {
    let label = loop$label;
    let $ = label.charCodeAt(0);
    if ($ === 45) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 46) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 58) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 43) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 48) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 49) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 50) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 51) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 52) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 53) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 54) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 55) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 56) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if ($ === 57) {
      let rest = label.slice(1);
      loop$label = rest;
    } else if (label === "") {
      return true;
    } else {
      return false;
    }
  }
}
function guess_label_length(label, font2) {
  let $ = entirely_numeric(label);
  if ($) {
    return identity(byte_size(label)) * font2;
  } else {
    return identity(byte_size(label)) * font2 * 0.5;
  }
}
function sizes(longest_y_label, first_x_label, last_x_label, x3, y3, chart) {
  let width2 = identity(chart.width);
  let height2 = identity(chart.height);
  let x_labels = has_labels(x3);
  let y_categorical = is_categorical(y3);
  let x_categorical = is_categorical(x3);
  let y_labels = has_labels(y3);
  let _block;
  let $ = internal_labels_gutter(y3);
  if ($ instanceof Some) {
    let gutter = $[0];
    _block = identity(gutter);
  } else {
    if (x_categorical) {
      _block = guess_label_length(longest_y_label, font);
    } else {
      let y_label_length = guess_label_length(longest_y_label, font);
      let x_label_length = guess_label_length(first_x_label, font);
      let overflow_to_the_left = x_label_length / 2 - tick_overshoot;
      _block = max(overflow_to_the_left, y_label_length);
    }
  }
  let y_labels_gutter = _block;
  let _block$1;
  if (y_labels) {
    _block$1 = y_labels_gutter + y_label_margin + tick_overshoot;
  } else {
    _block$1 = tick_overshoot;
  }
  let chart_left = _block$1;
  let _block$2;
  let $1 = internal_labels_gutter(x3);
  if ($1 instanceof Some) {
    let gutter = $1[0];
    _block$2 = identity(gutter);
  } else {
    _block$2 = font * 1.6;
  }
  let x_labels_gutter = _block$2;
  let _block$3;
  if (x_labels) {
    _block$3 = height2 - max(x_labels_gutter + x_label_margin, tick_overshoot);
  } else {
    _block$3 = height2 - tick_overshoot;
  }
  let chart_bottom = _block$3;
  let chart_top = tick_overshoot;
  let _block$4;
  let $2 = !x_labels || x_categorical;
  if ($2) {
    _block$4 = width2 - tick_overshoot;
  } else {
    let label_size = guess_label_length(last_x_label, font);
    _block$4 = width2 - max(tick_overshoot, label_size / 2);
  }
  let chart_right = _block$4;
  let _block$5;
  if (y_categorical) {
    _block$5 = chart_left - y_label_margin - tick_overshoot;
  } else {
    _block$5 = chart_left - y_label_margin - tick_overshoot;
  }
  let y_labels_x = _block$5;
  let _block$6;
  if (x_categorical) {
    _block$6 = chart_bottom + x_label_margin + tick_overshoot;
  } else {
    _block$6 = chart_bottom + x_label_margin + tick_overshoot;
  }
  let x_labels_y = _block$6;
  return new Sizes(new Box(chart_top, chart_right, chart_bottom, chart_left), new Box(chart_top - tick_overshoot, chart_right + tick_overshoot, chart_bottom + tick_overshoot, chart_left - tick_overshoot), font, new YLabels(y_labels_x), new XLabels(x_labels_y));
}
function generate_y_labels(y_ticks, label_y) {
  if (label_y instanceof Some) {
    let label = label_y[0];
    return map_fold(y_ticks.values, "", (longest, tick2) => {
      let string4 = label(tick2);
      let $ = byte_size(longest) > byte_size(string4);
      if ($) {
        return [longest, string4];
      } else {
        return [string4, string4];
      }
    });
  } else {
    return ["", List$Empty$const];
  }
}
function generate_x_labels(x_ticks, label_x) {
  if (label_x instanceof Some) {
    let label = label_x[0];
    return map_fold(x_ticks.values, "", (_, tick2) => {
      let string4 = label(tick2);
      return [string4, string4];
    });
  } else {
    return ["", List$Empty$const];
  }
}
function unwrap_or_empty_element(result, fun) {
  if (result instanceof Ok) {
    let value = result[0];
    return fun(value);
  } else {
    return none3();
  }
}
function unzip_plots(plots) {
  return fold2(plots, [List$Empty$const, List$Empty$const], (acc, plot) => {
    if (plot instanceof Points) {
      let points$1 = plot.points;
      return fold2(points$1, acc, (_use0, _use1) => {
        let xs = _use0[0];
        let ys = _use0[1];
        let x3 = _use1.x;
        let y3 = _use1.y;
        return [prepend(x3, xs), prepend(y3, ys)];
      });
    } else if (plot instanceof Line) {
      let points$1 = plot.points;
      return fold2(points$1, acc, (_use0, _use1) => {
        let xs = _use0[0];
        let ys = _use0[1];
        let x3 = _use1.x;
        let y3 = _use1.y;
        return [prepend(x3, xs), prepend(y3, ys)];
      });
    } else if (plot instanceof VerticalBars) {
      let bars = plot.bars;
      return fold2(bars, acc, (_use0, _use1) => {
        let xs = _use0[0];
        let ys = _use0[1];
        let category = _use1.category;
        let start5 = _use1.start;
        let end = _use1.end;
        return [
          prepend(category, xs),
          prepend(start5, prepend(end, ys))
        ];
      });
    } else if (plot instanceof HorizontalBars) {
      let bars = plot.bars;
      return fold2(reverse(bars), acc, (_use0, _use1) => {
        let xs = _use0[0];
        let ys = _use0[1];
        let category = _use1.category;
        let start5 = _use1.start;
        let end = _use1.end;
        return [
          prepend(start5, prepend(end, xs)),
          prepend(category, ys)
        ];
      });
    } else if (plot instanceof VerticalBand) {
      let $ = plot.from;
      if ($ instanceof Some) {
        let $1 = plot.to;
        if ($1 instanceof Some) {
          let x12 = $[0];
          let x22 = $1[0];
          let xs = acc[0];
          let ys = acc[1];
          return [prepend(x12, prepend(x22, xs)), ys];
        } else {
          let x3 = $[0];
          let xs = acc[0];
          let ys = acc[1];
          return [prepend(x3, xs), ys];
        }
      } else {
        let $1 = plot.to;
        if ($1 instanceof Some) {
          let x3 = $1[0];
          let xs = acc[0];
          let ys = acc[1];
          return [prepend(x3, xs), ys];
        } else {
          return acc;
        }
      }
    } else {
      let $ = plot.from;
      if ($ instanceof Some) {
        let $1 = plot.to;
        if ($1 instanceof Some) {
          let y12 = $[0];
          let y22 = $1[0];
          let xs = acc[0];
          let ys = acc[1];
          return [xs, prepend(y12, prepend(y22, ys))];
        } else {
          let y3 = $[0];
          let xs = acc[0];
          let ys = acc[1];
          return [xs, prepend(y3, ys)];
        }
      } else {
        let $1 = plot.to;
        if ($1 instanceof Some) {
          let y3 = $1[0];
          let xs = acc[0];
          let ys = acc[1];
          return [xs, prepend(y3, ys)];
        } else {
          return acc;
        }
      }
    }
  });
}
function to_svg(chart) {
  let x3 = chart.x;
  let y3 = chart.y;
  let plots = chart.plots;
  let width2 = chart.width;
  let height2 = chart.height;
  let width$1 = identity(width2);
  let height$1 = identity(height2);
  let $ = unzip_plots(plots);
  let xs = $[0];
  let ys = $[1];
  return unwrap_or_empty_element(generate_ticks(x3, xs), (x_ticks) => {
    return unwrap_or_empty_element(generate_ticks(y3, ys), (y_ticks) => {
      let label_x = labelling_function(x3, x_ticks);
      let label_y = labelling_function(y3, y_ticks);
      let $1 = generate_x_labels(x_ticks, label_x);
      let last_x_label = $1[0];
      let x_labels = $1[1];
      let _block;
      let _pipe = first(x_labels);
      _block = unwrap(_pipe, "");
      let first_x_label = _block;
      let $2 = generate_y_labels(y_ticks, label_y);
      let longest_y_label = $2[0];
      let y_labels = $2[1];
      let sizes$1 = sizes(longest_y_label, first_x_label, last_x_label, x3, y3, chart);
      let ruler_x = ruler(x_ticks, sizes$1.chart.left, sizes$1.chart.right);
      let ruler_y = ruler(y_ticks, sizes$1.chart.bottom, sizes$1.chart.top);
      let $3 = map_together(x_labels, x_ticks.values, (label, tick2) => {
        let $42 = is_categorical(x3);
        if ($42) {
          let x$1 = ruler_x.place_tick(tick2);
          let label$1 = x_label_element(x$1 + ruler_x.bin_size / 2, label, sizes$1);
          let tick$1 = x_tick_element(x$1, sizes$1);
          return [label$1, tick$1];
        } else {
          let x$1 = ruler_x.place_tick(tick2);
          let label$1 = x_label_element(x$1, label, sizes$1);
          let tick$1 = x_tick_element(x$1, sizes$1);
          return [label$1, tick$1];
        }
      });
      let x_labels$1 = $3[0];
      let x_ticks$1 = $3[1];
      let _block$1;
      let $4 = is_categorical(x3) && has_labels(x3);
      if ($4) {
        _block$1 = x_ticks_element(prepend(fragment2(x_ticks$1), prepend(x_tick_element(sizes$1.chart.right, sizes$1), List$Empty$const)));
      } else {
        _block$1 = x_ticks_element(x_ticks$1);
      }
      let x_ticks$2 = _block$1;
      let $5 = map_together(y_labels, y_ticks.values, (label, tick2) => {
        let $62 = is_categorical(y3);
        if ($62) {
          let y$1 = ruler_y.place_tick(tick2);
          let label$1 = y_label_element(y$1 + ruler_y.bin_size / 2, label, sizes$1);
          let tick$1 = y_tick_element(y$1, sizes$1);
          return [label$1, tick$1];
        } else {
          let y$1 = ruler_y.place_tick(tick2);
          let label$1 = y_label_element(y$1, label, sizes$1);
          let tick$1 = y_tick_element(y$1, sizes$1);
          return [label$1, tick$1];
        }
      });
      let y_labels$1 = $5[0];
      let y_ticks$1 = $5[1];
      let _block$2;
      let $6 = is_categorical(y3) && has_labels(y3);
      if ($6) {
        _block$2 = y_ticks_element(prepend(fragment2(y_ticks$1), prepend(y_tick_element(sizes$1.chart.top, sizes$1), List$Empty$const)));
      } else {
        _block$2 = y_ticks_element(y_ticks$1);
      }
      let y_ticks$2 = _block$2;
      let plots$1 = reverse_map(plots, (_capture) => {
        return plot_element(_capture, ruler_x, ruler_y, sizes$1);
      });
      return svg(prepend(view_box(0, 0, width$1, height$1), prepend(class$("gerbil"), List$Empty$const)), prepend(y_ticks$2, prepend(x_ticks$2, prepend(x_labels_element(sizes$1, x_labels$1), prepend(y_labels_element(sizes$1, y_labels$1), prepend(fragment2(plots$1), List$Empty$const))))));
    });
  });
}

// build/dev/javascript/lustre/lustre/event.mjs
function on(name, handler) {
  return event(name, map3(handler, (message) => {
    return new Handler(false, false, message);
  }), empty_list, never, never, 0, 0);
}
function on_click(message) {
  return on("click", success(message));
}
function on_input(message) {
  return on("input", subfield(prepend("target", prepend("value", List$Empty$const)), string, (value) => {
    return success(message(value));
  }));
}

// build/dev/javascript/aol/shared.mjs
function one_problem(btn, txt, viz) {
  return div(prepend(style("width", "500px"), prepend(style("padding", "10px"), List$Empty$const)), prepend(div(List$Empty$const, prepend(btn, prepend((() => {
    if (txt instanceof Some) {
      let txt$1 = txt[0];
      return span(List$Empty$const, prepend(text3(txt$1), List$Empty$const));
    } else {
      return none3();
    }
  })(), List$Empty$const))), prepend(viz, List$Empty$const)));
}
function problem(day, button_a, answer_a, viz_a, button_b, answer_b, viz_b, help_text, input) {
  return div(prepend(style("min-height", "450px"), List$Empty$const), prepend(h3(List$Empty$const, prepend(text3(day), List$Empty$const)), prepend(div(List$Empty$const, prepend((() => {
    if (help_text instanceof Ok) {
      let help_text$1 = help_text[0];
      return text3(help_text$1);
    } else {
      let help_text$1 = help_text[0];
      return text3(help_text$1);
    }
  })(), List$Empty$const)), prepend(div(prepend(style("display", "flex"), prepend(style("flex-wrap", "wrap"), List$Empty$const)), prepend(input, prepend(one_problem(button_a, answer_a, viz_a), prepend(one_problem(button_b, answer_b, viz_b), List$Empty$const)))), List$Empty$const))));
}
function problem_input(user_type, user_text) {
  return textarea(prepend(on_input(user_type), prepend(style("width", "100px"), prepend(style("height", "200px"), List$Empty$const))), user_text);
}
function solve_btn(user_click, btn_text, help_text) {
  return button(prepend(disabled((() => {
    if (help_text instanceof Ok) {
      return false;
    } else {
      return true;
    }
  })()), prepend(style("padding", "5px"), prepend(style("margin", "5px"), prepend(on_click(user_click), List$Empty$const)))), prepend(text3(btn_text), List$Empty$const));
}

// build/dev/javascript/aol/tick_ffi.mjs
function set_timeout(callback, ms) {
  setTimeout(callback, ms);
}

// build/dev/javascript/aol/tick.mjs
function delay(millisec, msg) {
  return from((dispatch2) => {
    return set_timeout(() => {
      return dispatch2(msg);
    }, millisec);
  });
}

// build/dev/javascript/aol/sln1.mjs
class Model extends CustomType {
  constructor(input, help_text, problem1a, answer1a, a_on_tick_index, problem1b, answer1b, b_on_tick_index) {
    super();
    this.input = input;
    this.help_text = help_text;
    this.problem1a = problem1a;
    this.answer1a = answer1a;
    this.a_on_tick_index = a_on_tick_index;
    this.problem1b = problem1b;
    this.answer1b = answer1b;
    this.b_on_tick_index = b_on_tick_index;
  }
}
class Problem1 extends CustomType {
  constructor(from2, into) {
    super();
    this.from = from2;
    this.into = into;
  }
}
class UserInputProblem1 extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
class UserClickProblem1 extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
class SolveProblem1 extends CustomType {
  constructor(part, tick2) {
    super();
    this.part = part;
    this.tick = tick2;
  }
}
class TimerTick extends CustomType {
  constructor(millisec, index2) {
    super();
    this.millisec = millisec;
    this.index = index2;
  }
}
class A extends CustomType {
}
var Part$A$const = new A;
class B extends CustomType {
}
var Part$B$const = new B;
function init() {
  return new Model(`57
57
55
57
76
78
57
45
43
78
43
76
43
78
57
45
57
76
43
43
76`, new Ok("paste input here"), Option$None$const, Option$None$const, 0, Option$None$const, Option$None$const, 0);
}
function solve1b(model, tick2) {
  let $ = model.b_on_tick_index === tick2.index;
  if ($) {
    let $1 = model.problem1b;
    if ($1 instanceof Some) {
      let nums = $1[0];
      let $2 = nums.from;
      if ($2 instanceof Empty) {
        let _block;
        let _pipe = nums.into;
        let _pipe$1 = to_list(_pipe);
        _block = sort(_pipe$1, (a, b) => {
          return compare(a[1], b[1]);
        });
        let num_counts = _block;
        let _block$1;
        if (num_counts instanceof Empty) {
          _block$1 = "need at least 3 unique ids";
        } else {
          let $3 = num_counts.tail;
          if ($3 instanceof Empty) {
            _block$1 = "need at least 3 unique ids";
          } else {
            let $4 = $3.tail;
            if ($4 instanceof Empty) {
              _block$1 = "need at least 3 unique ids";
            } else {
              let a = num_counts.head;
              let b = $3.head;
              let c = $4.head;
              _block$1 = "answer: " + to_string(a[0]) + " * " + to_string(b[0]) + " * " + to_string(c[0]) + " = " + to_string(a[0] * b[0] * c[0]);
            }
          }
        }
        let answer = _block$1;
        let model$1 = new Model(model.input, model.help_text, model.problem1a, model.answer1a, model.a_on_tick_index, model.problem1b, new Some(answer), model.b_on_tick_index);
        return [model$1, none2()];
      } else {
        let num = $2.head;
        let rest = $2.tail;
        let _block;
        let $3 = (() => {
          let _pipe = nums.into;
          return get(_pipe, num);
        })();
        if ($3 instanceof Ok) {
          let count = $3[0];
          let _pipe = nums.into;
          _block = insert(_pipe, num, count + 1);
        } else {
          let _pipe = nums.into;
          _block = insert(_pipe, num, 1);
        }
        let into = _block;
        let model$1 = new Model(model.input, model.help_text, model.problem1a, model.answer1a, model.a_on_tick_index, new Some(new Problem1(rest, into)), model.answer1b, model.b_on_tick_index);
        let next_tick = delay(tick2.millisec, new SolveProblem1(Part$B$const, tick2));
        return [model$1, next_tick];
      }
    } else {
      return [model, none2()];
    }
  } else {
    return [model, none2()];
  }
}
function start_solving_1b(model, nums) {
  let tick_ms = divideInt(1e4, max2(length(nums), 5));
  let model$1 = new Model(model.input, model.help_text, model.problem1a, model.answer1a, model.a_on_tick_index, new Some(new Problem1(nums, make())), model.answer1b, model.b_on_tick_index + 1);
  return solve1b(model$1, new TimerTick(tick_ms, model$1.b_on_tick_index));
}
function parse_input(model, start5) {
  let $ = (() => {
    let _pipe = model.input;
    let _pipe$1 = trim(_pipe);
    let _pipe$2 = split2(_pipe$1, `
`);
    let _pipe$3 = filter(_pipe$2, (s) => {
      return s !== "";
    });
    let _pipe$4 = map2(_pipe$3, parse_int);
    return all(_pipe$4);
  })();
  if ($ instanceof Ok) {
    let nums = $[0];
    let model$1 = new Model(model.input, new Ok("paste input here"), model.problem1a, model.answer1a, model.a_on_tick_index, model.problem1b, model.answer1b, model.b_on_tick_index);
    return start5(model$1, nums);
  } else {
    let model$1 = new Model(model.input, new Error("invalid input"), model.problem1a, model.answer1a, model.a_on_tick_index, model.problem1b, model.answer1b, model.b_on_tick_index);
    return [model$1, none2()];
  }
}
function solve1a(model, tick2) {
  let $ = model.a_on_tick_index === tick2.index;
  if ($) {
    let $1 = model.problem1a;
    if ($1 instanceof Some) {
      let nums = $1[0];
      let $2 = nums.from;
      if ($2 instanceof Empty) {
        let _block;
        let _pipe = nums.into;
        let _pipe$1 = to_list(_pipe);
        let _pipe$2 = sort(_pipe$1, (a, b) => {
          return compare(a[1], b[1]);
        });
        _block = reverse(_pipe$2);
        let num_counts = _block;
        let _block$1;
        if (num_counts instanceof Empty) {
          _block$1 = "need at least 3 unique ids";
        } else {
          let $3 = num_counts.tail;
          if ($3 instanceof Empty) {
            _block$1 = "need at least 3 unique ids";
          } else {
            let $4 = $3.tail;
            if ($4 instanceof Empty) {
              _block$1 = "need at least 3 unique ids";
            } else {
              let a = num_counts.head;
              let b = $3.head;
              let c = $4.head;
              _block$1 = "answer: " + to_string(a[0]) + " * " + to_string(b[0]) + " * " + to_string(c[0]) + " = " + to_string(a[0] * b[0] * c[0]);
            }
          }
        }
        let answer = _block$1;
        let model$1 = new Model(model.input, model.help_text, model.problem1a, new Some(answer), model.a_on_tick_index, model.problem1b, model.answer1b, model.b_on_tick_index);
        return [model$1, none2()];
      } else {
        let num = $2.head;
        let rest = $2.tail;
        let _block;
        let $3 = (() => {
          let _pipe = nums.into;
          return get(_pipe, num);
        })();
        if ($3 instanceof Ok) {
          let count = $3[0];
          let _pipe = nums.into;
          _block = insert(_pipe, num, count + 1);
        } else {
          let _pipe = nums.into;
          _block = insert(_pipe, num, 1);
        }
        let into = _block;
        let model$1 = new Model(model.input, model.help_text, new Some(new Problem1(rest, into)), model.answer1a, model.a_on_tick_index, model.problem1b, model.answer1b, model.b_on_tick_index);
        let next_tick = delay(tick2.millisec, new SolveProblem1(Part$A$const, tick2));
        return [model$1, next_tick];
      }
    } else {
      return [model, none2()];
    }
  } else {
    return [model, none2()];
  }
}
function start_solving_1a(model, nums) {
  let tick_ms = divideInt(1e4, max2(length(nums), 5));
  let model$1 = new Model(model.input, model.help_text, new Some(new Problem1(nums, make())), model.answer1a, model.a_on_tick_index + 1, model.problem1b, model.answer1b, model.b_on_tick_index);
  return solve1a(model$1, new TimerTick(tick_ms, model$1.a_on_tick_index));
}
function update3(model, message) {
  if (message instanceof UserInputProblem1) {
    let input = message[0];
    let model$1 = new Model(input, model.help_text, Option$None$const, Option$None$const, model.a_on_tick_index + 1, Option$None$const, Option$None$const, model.b_on_tick_index + 1);
    return parse_input(model$1, start_solving_1a);
  } else if (message instanceof UserClickProblem1) {
    if (message[0] instanceof A) {
      return parse_input(model, start_solving_1a);
    } else {
      return parse_input(model, start_solving_1b);
    }
  } else if (message.part instanceof A) {
    let tick2 = message.tick;
    return solve1a(model, tick2);
  } else {
    let tick2 = message.tick;
    return solve1b(model, tick2);
  }
}
function viz_1a(problem1a) {
  if (problem1a instanceof Some) {
    let problem1a$1 = problem1a[0];
    let _block;
    let _pipe = problem1a$1.into;
    _block = to_list(_pipe);
    let count_list = _block;
    let _block$1;
    let $ = problem1a$1.from;
    if ($ instanceof Empty) {
      let _pipe$12 = count_list;
      let _pipe$22 = sort(_pipe$12, (a, b) => {
        return compare(a[1], b[1]);
      });
      let _pipe$32 = reverse(_pipe$22);
      _block$1 = take(_pipe$32, 3);
    } else {
      _block$1 = List$Empty$const;
    }
    let most_common_ids = _block$1;
    let highest_count = max3(count_list, (a, b) => {
      return compare(a[1], b[1]);
    });
    let _block$2;
    if (highest_count instanceof Ok) {
      let highest_count$1 = highest_count[0];
      _block$2 = max2(10, highest_count$1[1]);
    } else {
      _block$2 = 10;
    }
    let max_y = _block$2;
    let _block$3;
    let _pipe$1 = count_list;
    _block$3 = map2(_pipe$1, (num_count) => {
      return bar(to_string(num_count[0]), 0, num_count[1], prepend((() => {
        let $1 = (() => {
          let _pipe$22 = most_common_ids;
          return contains(_pipe$22, num_count);
        })();
        if ($1) {
          return style("fill", "blue");
        } else {
          return none();
        }
      })(), List$Empty$const));
    });
    let num_counts = _block$3;
    let _block$4;
    if (count_list instanceof Empty) {
      let _pipe$22 = categorical();
      _block$4 = show_labels(_pipe$22, (label) => {
        return label;
      });
    } else {
      let $1 = count_list.tail;
      if ($1 instanceof Empty) {
        let _pipe$22 = categorical();
        _block$4 = show_labels(_pipe$22, (label) => {
          return label;
        });
      } else {
        let $2 = $1.tail;
        if ($2 instanceof Empty) {
          let _pipe$22 = categorical();
          _block$4 = show_labels(_pipe$22, (label) => {
            return label;
          });
        } else {
          let $3 = $2.tail;
          if ($3 instanceof Empty) {
            let _pipe$22 = categorical();
            _block$4 = show_labels(_pipe$22, (label) => {
              return label;
            });
          } else {
            let $4 = $3.tail;
            if ($4 instanceof Empty) {
              let _pipe$22 = categorical();
              _block$4 = show_labels(_pipe$22, (label) => {
                return label;
              });
            } else {
              let $5 = $4.tail;
              if ($5 instanceof Empty) {
                let _pipe$22 = categorical();
                _block$4 = show_labels(_pipe$22, (label) => {
                  return label;
                });
              } else {
                let $6 = $5.tail;
                if ($6 instanceof Empty) {
                  let _pipe$22 = categorical();
                  _block$4 = show_labels(_pipe$22, (label) => {
                    return label;
                  });
                } else {
                  let $7 = $6.tail;
                  if ($7 instanceof Empty) {
                    let _pipe$22 = categorical();
                    _block$4 = show_labels(_pipe$22, (label) => {
                      return label;
                    });
                  } else {
                    let $8 = $7.tail;
                    if ($8 instanceof Empty) {
                      let _pipe$22 = categorical();
                      _block$4 = show_labels(_pipe$22, (label) => {
                        return label;
                      });
                    } else if ($8.tail instanceof Empty) {
                      let _pipe$22 = categorical();
                      _block$4 = show_labels(_pipe$22, (label) => {
                        return label;
                      });
                    } else {
                      _block$4 = categorical();
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
    let x_axis = _block$4;
    let _pipe$2 = new$5(x_axis, (() => {
      let _pipe$22 = int4();
      return max4(_pipe$22, max_y);
    })());
    let _pipe$3 = add5(_pipe$2, vertical_bars(List$Empty$const, num_counts));
    return to_svg(_pipe$3);
  } else {
    return none3();
  }
}
function viz_1b(problem1b) {
  if (problem1b instanceof Some) {
    let problem1b$1 = problem1b[0];
    let _block;
    let _pipe = problem1b$1.into;
    _block = to_list(_pipe);
    let count_list = _block;
    let _block$1;
    let $ = problem1b$1.from;
    if ($ instanceof Empty) {
      let _pipe$12 = count_list;
      let _pipe$22 = sort(_pipe$12, (a, b) => {
        return compare(a[1], b[1]);
      });
      _block$1 = take(_pipe$22, 3);
    } else {
      _block$1 = List$Empty$const;
    }
    let least_common_ids = _block$1;
    let highest_count = max3(count_list, (a, b) => {
      return compare(a[1], b[1]);
    });
    let _block$2;
    if (highest_count instanceof Ok) {
      let highest_count$1 = highest_count[0];
      _block$2 = max2(10, highest_count$1[1]);
    } else {
      _block$2 = 10;
    }
    let max_y = _block$2;
    let _block$3;
    let _pipe$1 = count_list;
    _block$3 = map2(_pipe$1, (num_count) => {
      return bar(to_string(num_count[0]), 0, num_count[1], prepend((() => {
        let $1 = (() => {
          let _pipe$22 = least_common_ids;
          return contains(_pipe$22, num_count);
        })();
        if ($1) {
          return style("fill", "blue");
        } else {
          return none();
        }
      })(), List$Empty$const));
    });
    let num_counts = _block$3;
    let _block$4;
    if (count_list instanceof Empty) {
      let _pipe$22 = categorical();
      _block$4 = show_labels(_pipe$22, (label) => {
        return label;
      });
    } else {
      let $1 = count_list.tail;
      if ($1 instanceof Empty) {
        let _pipe$22 = categorical();
        _block$4 = show_labels(_pipe$22, (label) => {
          return label;
        });
      } else {
        let $2 = $1.tail;
        if ($2 instanceof Empty) {
          let _pipe$22 = categorical();
          _block$4 = show_labels(_pipe$22, (label) => {
            return label;
          });
        } else {
          let $3 = $2.tail;
          if ($3 instanceof Empty) {
            let _pipe$22 = categorical();
            _block$4 = show_labels(_pipe$22, (label) => {
              return label;
            });
          } else {
            let $4 = $3.tail;
            if ($4 instanceof Empty) {
              let _pipe$22 = categorical();
              _block$4 = show_labels(_pipe$22, (label) => {
                return label;
              });
            } else {
              let $5 = $4.tail;
              if ($5 instanceof Empty) {
                let _pipe$22 = categorical();
                _block$4 = show_labels(_pipe$22, (label) => {
                  return label;
                });
              } else {
                let $6 = $5.tail;
                if ($6 instanceof Empty) {
                  let _pipe$22 = categorical();
                  _block$4 = show_labels(_pipe$22, (label) => {
                    return label;
                  });
                } else {
                  let $7 = $6.tail;
                  if ($7 instanceof Empty) {
                    let _pipe$22 = categorical();
                    _block$4 = show_labels(_pipe$22, (label) => {
                      return label;
                    });
                  } else {
                    let $8 = $7.tail;
                    if ($8 instanceof Empty) {
                      let _pipe$22 = categorical();
                      _block$4 = show_labels(_pipe$22, (label) => {
                        return label;
                      });
                    } else if ($8.tail instanceof Empty) {
                      let _pipe$22 = categorical();
                      _block$4 = show_labels(_pipe$22, (label) => {
                        return label;
                      });
                    } else {
                      _block$4 = categorical();
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
    let x_axis = _block$4;
    let _pipe$2 = new$5(x_axis, (() => {
      let _pipe$22 = int4();
      return max4(_pipe$22, max_y);
    })());
    let _pipe$3 = add5(_pipe$2, vertical_bars(List$Empty$const, num_counts));
    return to_svg(_pipe$3);
  } else {
    return none3();
  }
}
function view(model) {
  return problem("Day 1", solve_btn(new UserClickProblem1(Part$A$const), "Most common IDs", model.help_text), model.answer1a, viz_1a(model.problem1a), solve_btn(new UserClickProblem1(Part$B$const), "Least common IDs", model.help_text), model.answer1b, viz_1b(model.problem1b), model.help_text, problem_input((var0) => {
    return new UserInputProblem1(var0);
  }, model.input));
}

// build/dev/javascript/aol/restart_animation_ffi.mjs
function restart(elt_id) {
  document.getElementById(elt_id)?.getAnimations().forEach((a) => {
    a.cancel();
    a.play();
  });
}

// build/dev/javascript/aol/sln2.mjs
class R extends CustomType {
}
var Letter$R$const = new R;
class O extends CustomType {
}
var Letter$O$const = new O;
class Y extends CustomType {
}
var Letter$Y$const = new Y;
class G extends CustomType {
}
var Letter$G$const = new G;
class Bl extends CustomType {
}
var Letter$Bl$const = new Bl;
class V extends CustomType {
}
var Letter$V$const = new V;
class Model2 extends CustomType {
  constructor(input, tick_duration_ms, help_text, problem_a, answer_a, a_on_tick_index, problem_b, answer_b, b_on_tick_index) {
    super();
    this.input = input;
    this.tick_duration_ms = tick_duration_ms;
    this.help_text = help_text;
    this.problem_a = problem_a;
    this.answer_a = answer_a;
    this.a_on_tick_index = a_on_tick_index;
    this.problem_b = problem_b;
    this.answer_b = answer_b;
    this.b_on_tick_index = b_on_tick_index;
  }
}
class Problem extends CustomType {
  constructor(travel_to, total_distance, curr_letter) {
    super();
    this.travel_to = travel_to;
    this.total_distance = total_distance;
    this.curr_letter = curr_letter;
  }
}
class UserInputProblem extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
class UserClickProblem extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
class SolveProblem extends CustomType {
  constructor(part, tick2) {
    super();
    this.part = part;
    this.tick = tick2;
  }
}
class TimerTick2 extends CustomType {
  constructor(millisec, index2) {
    super();
    this.millisec = millisec;
    this.index = index2;
  }
}
class A2 extends CustomType {
}
var Part$A$const2 = new A2;
class B2 extends CustomType {
}
var Part$B$const2 = new B2;
class Done extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}

class Continue extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
var anim_b = "2b";
var anim_a = "2a";
function to_letter(s) {
  if (s === "r") {
    return new Ok(Letter$R$const);
  } else if (s === "o") {
    return new Ok(Letter$O$const);
  } else if (s === "y") {
    return new Ok(Letter$Y$const);
  } else if (s === "g") {
    return new Ok(Letter$G$const);
  } else if (s === "b") {
    return new Ok(Letter$Bl$const);
  } else if (s === "v") {
    return new Ok(Letter$V$const);
  } else {
    return new Error(undefined);
  }
}
function to_color(l) {
  if (l instanceof R) {
    return "\uD83D\uDFE5";
  } else if (l instanceof O) {
    return "\uD83D\uDFE7";
  } else if (l instanceof Y) {
    return "\uD83D\uDFE8";
  } else if (l instanceof G) {
    return "\uD83D\uDFE9";
  } else if (l instanceof Bl) {
    return "\uD83D\uDFE6";
  } else {
    return "\uD83D\uDFEA";
  }
}
function init2() {
  return new Model2("vbgyor", 12345, new Ok("paste input here"), Option$None$const, Option$None$const, 0, Option$None$const, Option$None$const, 0);
}
function actual_sln(problem2) {
  let $ = problem2.travel_to;
  if ($ instanceof Empty) {
    return new Done("answer: " + to_string(problem2.total_distance));
  } else {
    let to_letter$1 = $.head;
    let to_rest = $.tail;
    let _block;
    let $1 = isEqual(to_letter$1, problem2.curr_letter);
    if ($1) {
      _block = to_rest;
    } else {
      _block = problem2.travel_to;
    }
    let travel_to = _block;
    let _block$1;
    let $2 = problem2.curr_letter;
    if ($2 instanceof R) {
      _block$1 = Letter$O$const;
    } else if ($2 instanceof O) {
      _block$1 = Letter$Y$const;
    } else if ($2 instanceof Y) {
      _block$1 = Letter$G$const;
    } else if ($2 instanceof G) {
      _block$1 = Letter$Bl$const;
    } else if ($2 instanceof Bl) {
      _block$1 = Letter$V$const;
    } else {
      _block$1 = Letter$R$const;
    }
    let curr_letter = _block$1;
    let total_distance = problem2.total_distance + 1;
    let problem$1 = new Problem(travel_to, total_distance, curr_letter);
    return new Continue(problem$1);
  }
}
function solveb(model, tick2) {
  let $ = model.b_on_tick_index === tick2.index;
  if ($) {
    let $1 = model.problem_b;
    if ($1 instanceof Some) {
      let letters = $1[0];
      let $2 = actual_sln(letters);
      if ($2 instanceof Done) {
        let answer = $2[0];
        let model$1 = new Model2(model.input, model.tick_duration_ms, model.help_text, model.problem_a, model.answer_a, model.a_on_tick_index, model.problem_b, new Some(answer), model.b_on_tick_index);
        return [model$1, none2()];
      } else {
        let problem_b = $2[0];
        let model$1 = new Model2(model.input, model.tick_duration_ms, model.help_text, model.problem_a, model.answer_a, model.a_on_tick_index, new Some(problem_b), model.answer_b, model.b_on_tick_index);
        let next_tick = delay(tick2.millisec, new SolveProblem(Part$B$const2, tick2));
        return [model$1, next_tick];
      }
    } else {
      return [model, none2()];
    }
  } else {
    return [model, none2()];
  }
}
function get_first(loop$items, loop$find) {
  while (true) {
    let items = loop$items;
    let find = loop$find;
    if (find instanceof Empty) {
      return new Error(undefined);
    } else {
      let first2 = find.head;
      let rest = find.tail;
      let $ = get(items, first2);
      if ($ instanceof Ok) {
        return new Ok(first2);
      } else {
        loop$items = items;
        loop$find = rest;
      }
    }
  }
}
function freq_loop(loop$items, loop$counts) {
  while (true) {
    let items = loop$items;
    let counts = loop$counts;
    if (items instanceof Empty) {
      return counts;
    } else {
      let first2 = items.head;
      let rest = items.tail;
      let _block;
      let $ = get(counts, first2);
      if ($ instanceof Ok) {
        let count2 = $[0];
        _block = count2 + 1;
      } else {
        _block = 1;
      }
      let count = _block;
      let counts$1 = insert(counts, first2, count);
      loop$items = rest;
      loop$counts = counts$1;
    }
  }
}
function freq(items) {
  return freq_loop(items, make());
}
function rearrange_chars(letters) {
  let letter_counts = freq(letters);
  let $ = (() => {
    let _pipe = letter_counts;
    return get_first(_pipe, prepend(Letter$R$const, prepend(Letter$O$const, prepend(Letter$Y$const, prepend(Letter$G$const, prepend(Letter$Bl$const, prepend(Letter$V$const, List$Empty$const)))))));
  })();
  if ($ instanceof Ok) {
    let first2 = $[0];
    let _block;
    if (first2 instanceof R) {
      _block = prepend(Letter$R$const, prepend(Letter$V$const, prepend(Letter$Bl$const, prepend(Letter$G$const, prepend(Letter$Y$const, prepend(Letter$O$const, List$Empty$const))))));
    } else if (first2 instanceof O) {
      _block = prepend(Letter$O$const, prepend(Letter$R$const, prepend(Letter$V$const, prepend(Letter$Bl$const, prepend(Letter$G$const, prepend(Letter$Y$const, List$Empty$const))))));
    } else if (first2 instanceof Y) {
      _block = prepend(Letter$Y$const, prepend(Letter$O$const, prepend(Letter$R$const, prepend(Letter$V$const, prepend(Letter$Bl$const, prepend(Letter$G$const, List$Empty$const))))));
    } else if (first2 instanceof G) {
      _block = prepend(Letter$G$const, prepend(Letter$Y$const, prepend(Letter$O$const, prepend(Letter$R$const, prepend(Letter$V$const, prepend(Letter$Bl$const, List$Empty$const))))));
    } else if (first2 instanceof Bl) {
      _block = prepend(Letter$Bl$const, prepend(Letter$G$const, prepend(Letter$Y$const, prepend(Letter$O$const, prepend(Letter$R$const, prepend(Letter$V$const, List$Empty$const))))));
    } else {
      _block = prepend(Letter$V$const, prepend(Letter$Bl$const, prepend(Letter$G$const, prepend(Letter$Y$const, prepend(Letter$O$const, prepend(Letter$R$const, List$Empty$const))))));
    }
    let order = _block;
    let _block$1;
    let _pipe = map2(order, (char) => {
      let _block$2;
      let $1 = get(letter_counts, char);
      if ($1 instanceof Ok) {
        let n = $1[0];
        _block$2 = n;
      } else {
        _block$2 = 0;
      }
      let num = _block$2;
      return repeat(char, num);
    });
    _block$1 = flatten(_pipe);
    let rearranged = _block$1;
    return new Ok(rearranged);
  } else {
    return new Error("no chars?? dont think this should ever happen, given we dont take empty list and must have roygbv but whatever");
  }
}
function start_solving_b(model, letters) {
  let tick_ms = divideInt(1e4, max2(length(letters) * 5, 5));
  let _block;
  if (letters instanceof Empty) {
    _block = new Ok(List$Empty$const);
  } else {
    _block = rearrange_chars(letters);
  }
  let letters$1 = _block;
  if (letters$1 instanceof Ok) {
    let letters$2 = letters$1[0];
    let model$1 = new Model2(model.input, tick_ms, model.help_text, model.problem_a, model.answer_a, model.a_on_tick_index, new Some(new Problem(letters$2, 0, Letter$O$const)), model.answer_b, model.b_on_tick_index + 1);
    restart("2b");
    return solveb(model$1, new TimerTick2(tick_ms, model$1.b_on_tick_index));
  } else {
    let err = letters$1[0];
    let model$1 = new Model2(model.input, model.tick_duration_ms, new Error(err), model.problem_a, model.answer_a, model.a_on_tick_index, model.problem_b, model.answer_b, model.b_on_tick_index);
    return [model$1, none2()];
  }
}
function parse_input2(model, start5) {
  let $ = (() => {
    let _pipe = model.input;
    let _pipe$1 = trim(_pipe);
    let _pipe$2 = graphemes(_pipe$1);
    let _pipe$3 = map2(_pipe$2, to_letter);
    return all(_pipe$3);
  })();
  if ($ instanceof Ok) {
    let nums = $[0];
    let model$1 = new Model2(model.input, model.tick_duration_ms, new Ok("paste input here"), model.problem_a, model.answer_a, model.a_on_tick_index, model.problem_b, model.answer_b, model.b_on_tick_index);
    return start5(model$1, nums);
  } else {
    let model$1 = new Model2(model.input, model.tick_duration_ms, new Error("invalid input"), model.problem_a, model.answer_a, model.a_on_tick_index, model.problem_b, model.answer_b, model.b_on_tick_index);
    return [model$1, none2()];
  }
}
function solvea(model, tick2) {
  let $ = model.a_on_tick_index === tick2.index;
  if ($) {
    let $1 = model.problem_a;
    if ($1 instanceof Some) {
      let letters = $1[0];
      let $2 = actual_sln(letters);
      if ($2 instanceof Done) {
        let answer = $2[0];
        let model$1 = new Model2(model.input, model.tick_duration_ms, model.help_text, model.problem_a, new Some(answer), model.a_on_tick_index, model.problem_b, model.answer_b, model.b_on_tick_index);
        return [model$1, none2()];
      } else {
        let problem_a = $2[0];
        let model$1 = new Model2(model.input, model.tick_duration_ms, model.help_text, new Some(problem_a), model.answer_a, model.a_on_tick_index, model.problem_b, model.answer_b, model.b_on_tick_index);
        let next_tick = delay(tick2.millisec, new SolveProblem(Part$A$const2, tick2));
        return [model$1, next_tick];
      }
    } else {
      return [model, none2()];
    }
  } else {
    return [model, none2()];
  }
}
function start_solving_a(model, letters) {
  let tick_ms = divideInt(1e4, max2(length(letters) * 5, 5));
  let model$1 = new Model2(model.input, tick_ms, model.help_text, new Some(new Problem(letters, 0, Letter$O$const)), model.answer_a, model.a_on_tick_index + 1, model.problem_b, model.answer_b, model.b_on_tick_index);
  restart("2a");
  return solvea(model$1, new TimerTick2(tick_ms, model$1.a_on_tick_index));
}
function update4(model, message) {
  if (message instanceof UserInputProblem) {
    let input = message[0];
    let model$1 = new Model2(input, model.tick_duration_ms, model.help_text, Option$None$const, Option$None$const, model.a_on_tick_index + 1, Option$None$const, Option$None$const, model.b_on_tick_index + 1);
    return parse_input2(model$1, start_solving_a);
  } else if (message instanceof UserClickProblem) {
    if (message[0] instanceof A2) {
      return parse_input2(model, start_solving_a);
    } else {
      return parse_input2(model, start_solving_b);
    }
  } else if (message.part instanceof A2) {
    let tick2 = message.tick;
    return solvea(model, tick2);
  } else {
    let tick2 = message.tick;
    return solveb(model, tick2);
  }
}
function viz(problem_a, tick_duration_ms, animation_id) {
  return div(prepend(style("display", "inline-block"), List$Empty$const), (() => {
    if (problem_a instanceof Some) {
      let problem_a$1 = problem_a[0];
      return prepend(p(List$Empty$const, prepend(text3("distance travelled: " + to_string(problem_a$1.total_distance)), List$Empty$const)), prepend(p(List$Empty$const, prepend(text3("waypoints remaining: " + to_string(length(problem_a$1.travel_to))), List$Empty$const)), (() => {
        let $ = problem_a$1.travel_to;
        if ($ instanceof Empty) {
          return prepend(div(List$Empty$const, prepend(div(List$Empty$const, prepend(span(prepend(style("font-size", "8em"), List$Empty$const), prepend(text3("\uD83D\uDCAD"), List$Empty$const)), prepend(span(List$Empty$const, prepend(span(prepend(style("font-size", "1.3em"), prepend(style("position", "relative"), prepend(style("top", "-2em"), prepend(style("left", "2em"), prepend(style("margin-left", "-8em"), List$Empty$const))))), prepend(span(prepend(style("width", "1.3em"), prepend(style("display", "inline-block"), List$Empty$const)), prepend(text3("⚡"), List$Empty$const)), prepend(span(prepend(style("width", "1.3em"), prepend(style("display", "inline-block"), List$Empty$const)), prepend(text3("\uD83D\uDC11"), List$Empty$const)), List$Empty$const))), List$Empty$const)), List$Empty$const))), prepend(div(prepend(style("width", "1.3em"), List$Empty$const), prepend(text3("\uD83E\uDD16"), List$Empty$const)), List$Empty$const))), List$Empty$const);
        } else {
          return prepend(style2(List$Empty$const, `
            .move-right {
              animation: slideLeft ` + to_string(tick_duration_ms * 12) + `ms linear infinite;
            }
            @keyframes slideLeft {
              0% { transform: translateX(0%); }
              100% { transform: translateX(100%); }
            }
          `), prepend(div(prepend(id(animation_id), prepend(class$("move-right"), List$Empty$const)), prepend(div(List$Empty$const, prepend(span(prepend(style("font-size", "8em"), List$Empty$const), prepend(text3("\uD83D\uDCAD"), List$Empty$const)), prepend(span(List$Empty$const, prepend(span(prepend(style("font-size", "1.3em"), prepend(style("position", "relative"), prepend(style("top", "-2em"), prepend(style("left", "2em"), prepend(style("margin-left", "-8em"), List$Empty$const))))), (() => {
            let _pipe = problem_a$1.travel_to;
            let _pipe$1 = take(_pipe, 3);
            return map2(_pipe$1, (emoji) => {
              return span(prepend(style("width", "1.3em"), prepend(style("display", "inline-block"), List$Empty$const)), prepend(text3(to_color(emoji)), List$Empty$const));
            });
          })()), List$Empty$const)), List$Empty$const))), prepend(div(prepend(style("width", "1.3em"), List$Empty$const), prepend(text3("\uD83E\uDD16"), List$Empty$const)), List$Empty$const))), prepend(p(prepend(style("white-space", "nowrap"), List$Empty$const), (() => {
            let _pipe = repeat(prepend(Letter$R$const, prepend(Letter$O$const, prepend(Letter$Y$const, prepend(Letter$G$const, prepend(Letter$Bl$const, prepend(Letter$V$const, List$Empty$const)))))), 2);
            let _pipe$1 = flatten(_pipe);
            return map2(_pipe$1, (emoji) => {
              return span(prepend(style("width", "1.3em"), prepend(style("display", "inline-block"), List$Empty$const)), prepend(text3(to_color(emoji)), List$Empty$const));
            });
          })()), List$Empty$const)));
        }
      })()));
    } else {
      return List$Empty$const;
    }
  })());
}
function view2(model) {
  return problem("Day 2", solve_btn(new UserClickProblem(Part$A$const2), "Find travel distance", model.help_text), model.answer_a, viz(model.problem_a, model.tick_duration_ms, anim_a), solve_btn(new UserClickProblem(Part$B$const2), "Rearrange input to find longest travel distance", model.help_text), model.answer_b, viz(model.problem_b, model.tick_duration_ms, anim_b), model.help_text, problem_input((var0) => {
    return new UserInputProblem(var0);
  }, model.input));
}

// build/dev/javascript/aol/aol.mjs
var FILEPATH2 = "src/aol.gleam";

class Model3 extends CustomType {
  constructor(s1, s2) {
    super();
    this.s1 = s1;
    this.s2 = s2;
  }
}

class Sln1 extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}

class Sln2 extends CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
function view3(model) {
  return main(List$Empty$const, prepend((() => {
    let _pipe = view(model.s1);
    return map7(_pipe, (var0) => {
      return new Sln1(var0);
    });
  })(), prepend((() => {
    let _pipe = view2(model.s2);
    return map7(_pipe, (var0) => {
      return new Sln2(var0);
    });
  })(), List$Empty$const)));
}
function update5(model, message) {
  if (message instanceof Sln1) {
    let message$1 = message[0];
    let $ = update3(model.s1, message$1);
    let s1 = $[0];
    let s1_eff = $[1];
    let model$1 = new Model3(s1, model.s2);
    let effect = map5(s1_eff, (var0) => {
      return new Sln1(var0);
    });
    return [model$1, effect];
  } else {
    let message$1 = message[0];
    let $ = update4(model.s2, message$1);
    let s2 = $[0];
    let s2_eff = $[1];
    let model$1 = new Model3(model.s1, s2);
    let effect = map5(s2_eff, (var0) => {
      return new Sln2(var0);
    });
    return [model$1, effect];
  }
}
function init3(_) {
  let model = new Model3(init(), init2());
  return [model, none2()];
}
function main2() {
  let app = application(init3, update5, view3);
  let $ = start4(app, "#app", undefined);
  if (!($ instanceof Ok)) {
    throw makeError("let_assert", FILEPATH2, "aol", 10, "main", "Pattern match failed, no pattern matched the value.", { value: $, start: 183, end: 232, pattern_start: 194, pattern_end: 199 });
  }
  return;
}

// .lustre/build/aol.mjs
main2();
