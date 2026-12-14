import {createRequire} from "node:module"; const require = createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/identity.js
var require_identity = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/identity.js"(exports) {
    "use strict";
    var ALIAS = /* @__PURE__ */ Symbol.for("yaml.alias");
    var DOC = /* @__PURE__ */ Symbol.for("yaml.document");
    var MAP = /* @__PURE__ */ Symbol.for("yaml.map");
    var PAIR = /* @__PURE__ */ Symbol.for("yaml.pair");
    var SCALAR = /* @__PURE__ */ Symbol.for("yaml.scalar");
    var SEQ = /* @__PURE__ */ Symbol.for("yaml.seq");
    var NODE_TYPE = /* @__PURE__ */ Symbol.for("yaml.node.type");
    var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
    var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
    var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
    var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
    var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
    var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
    function isCollection(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case MAP:
          case SEQ:
            return true;
        }
      return false;
    }
    function isNode(node) {
      if (node && typeof node === "object")
        switch (node[NODE_TYPE]) {
          case ALIAS:
          case MAP:
          case SCALAR:
          case SEQ:
            return true;
        }
      return false;
    }
    var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;
    exports.ALIAS = ALIAS;
    exports.DOC = DOC;
    exports.MAP = MAP;
    exports.NODE_TYPE = NODE_TYPE;
    exports.PAIR = PAIR;
    exports.SCALAR = SCALAR;
    exports.SEQ = SEQ;
    exports.hasAnchor = hasAnchor;
    exports.isAlias = isAlias;
    exports.isCollection = isCollection;
    exports.isDocument = isDocument;
    exports.isMap = isMap;
    exports.isNode = isNode;
    exports.isPair = isPair;
    exports.isScalar = isScalar;
    exports.isSeq = isSeq;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/visit.js
var require_visit = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/visit.js"(exports) {
    "use strict";
    var identity = require_identity();
    var BREAK = /* @__PURE__ */ Symbol("break visit");
    var SKIP = /* @__PURE__ */ Symbol("skip children");
    var REMOVE = /* @__PURE__ */ Symbol("remove node");
    function visit2(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        visit_(null, node, visitor_, Object.freeze([]));
    }
    visit2.BREAK = BREAK;
    visit2.SKIP = SKIP;
    visit2.REMOVE = REMOVE;
    function visit_(key, node, visitor, path) {
      const ctrl = callVisitor(key, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visit_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = visit_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = visit_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = visit_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    async function visitAsync(node, visitor) {
      const visitor_ = initVisitor(visitor);
      if (identity.isDocument(node)) {
        const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
        if (cd === REMOVE)
          node.contents = null;
      } else
        await visitAsync_(null, node, visitor_, Object.freeze([]));
    }
    visitAsync.BREAK = BREAK;
    visitAsync.SKIP = SKIP;
    visitAsync.REMOVE = REMOVE;
    async function visitAsync_(key, node, visitor, path) {
      const ctrl = await callVisitor(key, node, visitor, path);
      if (identity.isNode(ctrl) || identity.isPair(ctrl)) {
        replaceNode(key, path, ctrl);
        return visitAsync_(key, ctrl, visitor, path);
      }
      if (typeof ctrl !== "symbol") {
        if (identity.isCollection(node)) {
          path = Object.freeze(path.concat(node));
          for (let i = 0; i < node.items.length; ++i) {
            const ci = await visitAsync_(i, node.items[i], visitor, path);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              node.items.splice(i, 1);
              i -= 1;
            }
          }
        } else if (identity.isPair(node)) {
          path = Object.freeze(path.concat(node));
          const ck = await visitAsync_("key", node.key, visitor, path);
          if (ck === BREAK)
            return BREAK;
          else if (ck === REMOVE)
            node.key = null;
          const cv = await visitAsync_("value", node.value, visitor, path);
          if (cv === BREAK)
            return BREAK;
          else if (cv === REMOVE)
            node.value = null;
        }
      }
      return ctrl;
    }
    function initVisitor(visitor) {
      if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
        return Object.assign({
          Alias: visitor.Node,
          Map: visitor.Node,
          Scalar: visitor.Node,
          Seq: visitor.Node
        }, visitor.Value && {
          Map: visitor.Value,
          Scalar: visitor.Value,
          Seq: visitor.Value
        }, visitor.Collection && {
          Map: visitor.Collection,
          Seq: visitor.Collection
        }, visitor);
      }
      return visitor;
    }
    function callVisitor(key, node, visitor, path) {
      if (typeof visitor === "function")
        return visitor(key, node, path);
      if (identity.isMap(node))
        return visitor.Map?.(key, node, path);
      if (identity.isSeq(node))
        return visitor.Seq?.(key, node, path);
      if (identity.isPair(node))
        return visitor.Pair?.(key, node, path);
      if (identity.isScalar(node))
        return visitor.Scalar?.(key, node, path);
      if (identity.isAlias(node))
        return visitor.Alias?.(key, node, path);
      return void 0;
    }
    function replaceNode(key, path, node) {
      const parent = path[path.length - 1];
      if (identity.isCollection(parent)) {
        parent.items[key] = node;
      } else if (identity.isPair(parent)) {
        if (key === "key")
          parent.key = node;
        else
          parent.value = node;
      } else if (identity.isDocument(parent)) {
        parent.contents = node;
      } else {
        const pt = identity.isAlias(parent) ? "alias" : "scalar";
        throw new Error(`Cannot replace node with ${pt} parent`);
      }
    }
    exports.visit = visit2;
    exports.visitAsync = visitAsync;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/doc/directives.js
var require_directives = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/doc/directives.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit2 = require_visit();
    var escapeChars = {
      "!": "%21",
      ",": "%2C",
      "[": "%5B",
      "]": "%5D",
      "{": "%7B",
      "}": "%7D"
    };
    var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
    var Directives = class _Directives {
      constructor(yaml, tags) {
        this.docStart = null;
        this.docEnd = false;
        this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
        this.tags = Object.assign({}, _Directives.defaultTags, tags);
      }
      clone() {
        const copy = new _Directives(this.yaml, this.tags);
        copy.docStart = this.docStart;
        return copy;
      }
      /**
       * During parsing, get a Directives instance for the current document and
       * update the stream state according to the current version's spec.
       */
      atDocument() {
        const res = new _Directives(this.yaml, this.tags);
        switch (this.yaml.version) {
          case "1.1":
            this.atNextDocument = true;
            break;
          case "1.2":
            this.atNextDocument = false;
            this.yaml = {
              explicit: _Directives.defaultYaml.explicit,
              version: "1.2"
            };
            this.tags = Object.assign({}, _Directives.defaultTags);
            break;
        }
        return res;
      }
      /**
       * @param onError - May be called even if the action was successful
       * @returns `true` on success
       */
      add(line2, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line2.trim().split(/[ \t]+/);
        const name = parts.shift();
        switch (name) {
          case "%TAG": {
            if (parts.length !== 2) {
              onError(0, "%TAG directive should contain exactly two parts");
              if (parts.length < 2)
                return false;
            }
            const [handle, prefix] = parts;
            this.tags[handle] = prefix;
            return true;
          }
          case "%YAML": {
            this.yaml.explicit = true;
            if (parts.length !== 1) {
              onError(0, "%YAML directive should contain exactly one part");
              return false;
            }
            const [version] = parts;
            if (version === "1.1" || version === "1.2") {
              this.yaml.version = version;
              return true;
            } else {
              const isValid = /^\d+\.\d+$/.test(version);
              onError(6, `Unsupported YAML version ${version}`, isValid);
              return false;
            }
          }
          default:
            onError(0, `Unknown directive ${name}`, true);
            return false;
        }
      }
      /**
       * Resolves a tag, matching handles to those defined in %TAG directives.
       *
       * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
       *   `'!local'` tag, or `null` if unresolvable.
       */
      tagName(source, onError) {
        if (source === "!")
          return "!";
        if (source[0] !== "!") {
          onError(`Not a valid tag: ${source}`);
          return null;
        }
        if (source[1] === "<") {
          const verbatim = source.slice(2, -1);
          if (verbatim === "!" || verbatim === "!!") {
            onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
            return null;
          }
          if (source[source.length - 1] !== ">")
            onError("Verbatim tags must end with a >");
          return verbatim;
        }
        const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
        if (!suffix)
          onError(`The ${source} tag has no suffix`);
        const prefix = this.tags[handle];
        if (prefix) {
          try {
            return prefix + decodeURIComponent(suffix);
          } catch (error) {
            onError(String(error));
            return null;
          }
        }
        if (handle === "!")
          return source;
        onError(`Could not resolve tag: ${source}`);
        return null;
      }
      /**
       * Given a fully resolved tag, returns its printable string form,
       * taking into account current tag prefixes and defaults.
       */
      tagString(tag) {
        for (const [handle, prefix] of Object.entries(this.tags)) {
          if (tag.startsWith(prefix))
            return handle + escapeTagName(tag.substring(prefix.length));
        }
        return tag[0] === "!" ? tag : `!<${tag}>`;
      }
      toString(doc) {
        const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
        const tagEntries = Object.entries(this.tags);
        let tagNames;
        if (doc && tagEntries.length > 0 && identity.isNode(doc.contents)) {
          const tags = {};
          visit2.visit(doc.contents, (_key, node) => {
            if (identity.isNode(node) && node.tag)
              tags[node.tag] = true;
          });
          tagNames = Object.keys(tags);
        } else
          tagNames = [];
        for (const [handle, prefix] of tagEntries) {
          if (handle === "!!" && prefix === "tag:yaml.org,2002:")
            continue;
          if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
            lines.push(`%TAG ${handle} ${prefix}`);
        }
        return lines.join("\n");
      }
    };
    Directives.defaultYaml = { explicit: false, version: "1.2" };
    Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };
    exports.Directives = Directives;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/doc/anchors.js
var require_anchors = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/doc/anchors.js"(exports) {
    "use strict";
    var identity = require_identity();
    var visit2 = require_visit();
    function anchorIsValid(anchor2) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor2)) {
        const sa = JSON.stringify(anchor2);
        const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
        throw new Error(msg);
      }
      return true;
    }
    function anchorNames(root) {
      const anchors = /* @__PURE__ */ new Set();
      visit2.visit(root, {
        Value(_key, node) {
          if (node.anchor)
            anchors.add(node.anchor);
        }
      });
      return anchors;
    }
    function findNewAnchor(prefix, exclude) {
      for (let i = 1; true; ++i) {
        const name = `${prefix}${i}`;
        if (!exclude.has(name))
          return name;
      }
    }
    function createNodeAnchors(doc, prefix) {
      const aliasObjects = [];
      const sourceObjects = /* @__PURE__ */ new Map();
      let prevAnchors = null;
      return {
        onAnchor: (source) => {
          aliasObjects.push(source);
          prevAnchors ?? (prevAnchors = anchorNames(doc));
          const anchor2 = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor2);
          return anchor2;
        },
        /**
         * With circular references, the source node is only resolved after all
         * of its child nodes are. This is why anchors are set only after all of
         * the nodes have been created.
         */
        setAnchors: () => {
          for (const source of aliasObjects) {
            const ref = sourceObjects.get(source);
            if (typeof ref === "object" && ref.anchor && (identity.isScalar(ref.node) || identity.isCollection(ref.node))) {
              ref.node.anchor = ref.anchor;
            } else {
              const error = new Error("Failed to resolve repeated object (this should not happen)");
              error.source = source;
              throw error;
            }
          }
        },
        sourceObjects
      };
    }
    exports.anchorIsValid = anchorIsValid;
    exports.anchorNames = anchorNames;
    exports.createNodeAnchors = createNodeAnchors;
    exports.findNewAnchor = findNewAnchor;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/doc/applyReviver.js
var require_applyReviver = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/doc/applyReviver.js"(exports) {
    "use strict";
    function applyReviver(reviver, obj, key, val) {
      if (val && typeof val === "object") {
        if (Array.isArray(val)) {
          for (let i = 0, len = val.length; i < len; ++i) {
            const v0 = val[i];
            const v1 = applyReviver(reviver, val, String(i), v0);
            if (v1 === void 0)
              delete val[i];
            else if (v1 !== v0)
              val[i] = v1;
          }
        } else if (val instanceof Map) {
          for (const k of Array.from(val.keys())) {
            const v0 = val.get(k);
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              val.delete(k);
            else if (v1 !== v0)
              val.set(k, v1);
          }
        } else if (val instanceof Set) {
          for (const v0 of Array.from(val)) {
            const v1 = applyReviver(reviver, val, v0, v0);
            if (v1 === void 0)
              val.delete(v0);
            else if (v1 !== v0) {
              val.delete(v0);
              val.add(v1);
            }
          }
        } else {
          for (const [k, v0] of Object.entries(val)) {
            const v1 = applyReviver(reviver, val, k, v0);
            if (v1 === void 0)
              delete val[k];
            else if (v1 !== v0)
              val[k] = v1;
          }
        }
      }
      return reviver.call(obj, key, val);
    }
    exports.applyReviver = applyReviver;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/toJS.js
var require_toJS = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/toJS.js"(exports) {
    "use strict";
    var identity = require_identity();
    function toJS(value, arg, ctx) {
      if (Array.isArray(value))
        return value.map((v, i) => toJS(v, String(i), ctx));
      if (value && typeof value.toJSON === "function") {
        if (!ctx || !identity.hasAnchor(value))
          return value.toJSON(arg, ctx);
        const data = { aliasCount: 0, count: 1, res: void 0 };
        ctx.anchors.set(value, data);
        ctx.onCreate = (res2) => {
          data.res = res2;
          delete ctx.onCreate;
        };
        const res = value.toJSON(arg, ctx);
        if (ctx.onCreate)
          ctx.onCreate(res);
        return res;
      }
      if (typeof value === "bigint" && !ctx?.keep)
        return Number(value);
      return value;
    }
    exports.toJS = toJS;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/Node.js
var require_Node = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/Node.js"(exports) {
    "use strict";
    var applyReviver = require_applyReviver();
    var identity = require_identity();
    var toJS = require_toJS();
    var NodeBase = class {
      constructor(type) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: type });
      }
      /** Create a copy of this node.  */
      clone() {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** A plain JavaScript representation of this node. */
      toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        if (!identity.isDocument(doc))
          throw new TypeError("A document argument is required");
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc,
          keep: true,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this, "", ctx);
        if (typeof onAnchor === "function")
          for (const { count: count2, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count2);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
    };
    exports.NodeBase = NodeBase;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/Alias.js
var require_Alias = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/Alias.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var visit2 = require_visit();
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var Alias = class extends Node.NodeBase {
      constructor(source) {
        super(identity.ALIAS);
        this.source = source;
        Object.defineProperty(this, "tag", {
          set() {
            throw new Error("Alias nodes cannot have tags");
          }
        });
      }
      /**
       * Resolve the value of this alias within `doc`, finding the last
       * instance of the `source` anchor before this node.
       */
      resolve(doc, ctx) {
        if (ctx?.maxAliasCount === 0)
          throw new ReferenceError("Alias resolution is disabled");
        let nodes;
        if (ctx?.aliasResolveCache) {
          nodes = ctx.aliasResolveCache;
        } else {
          nodes = [];
          visit2.visit(doc, {
            Node: (_key, node) => {
              if (identity.isAlias(node) || identity.hasAnchor(node))
                nodes.push(node);
            }
          });
          if (ctx)
            ctx.aliasResolveCache = nodes;
        }
        let found = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found = node;
        }
        return found;
      }
      toJSON(_arg, ctx) {
        if (!ctx)
          return { source: this.source };
        const { anchors: anchors2, doc, maxAliasCount } = ctx;
        const source = this.resolve(doc, ctx);
        if (!source) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new ReferenceError(msg);
        }
        let data = anchors2.get(source);
        if (!data) {
          toJS.toJS(source, null, ctx);
          data = anchors2.get(source);
        }
        if (data?.res === void 0) {
          const msg = "This should not happen: Alias anchor was not resolved?";
          throw new ReferenceError(msg);
        }
        if (maxAliasCount >= 0) {
          data.count += 1;
          if (data.aliasCount === 0)
            data.aliasCount = getAliasCount(doc, source, anchors2);
          if (data.count * data.aliasCount > maxAliasCount) {
            const msg = "Excessive alias count indicates a resource exhaustion attack";
            throw new ReferenceError(msg);
          }
        }
        return data.res;
      }
      toString(ctx, _onComment, _onChompKeep) {
        const src = `*${this.source}`;
        if (ctx) {
          anchors.anchorIsValid(this.source);
          if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
            const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
            throw new Error(msg);
          }
          if (ctx.implicitKey)
            return `${src} `;
        }
        return src;
      }
    };
    function getAliasCount(doc, node, anchors2) {
      if (identity.isAlias(node)) {
        const source = node.resolve(doc);
        const anchor2 = anchors2 && source && anchors2.get(source);
        return anchor2 ? anchor2.count * anchor2.aliasCount : 0;
      } else if (identity.isCollection(node)) {
        let count2 = 0;
        for (const item of node.items) {
          const c = getAliasCount(doc, item, anchors2);
          if (c > count2)
            count2 = c;
        }
        return count2;
      } else if (identity.isPair(node)) {
        const kc = getAliasCount(doc, node.key, anchors2);
        const vc = getAliasCount(doc, node.value, anchors2);
        return Math.max(kc, vc);
      }
      return 1;
    }
    exports.Alias = Alias;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/Scalar.js
var require_Scalar = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/Scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Node = require_Node();
    var toJS = require_toJS();
    var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
    var Scalar = class extends Node.NodeBase {
      constructor(value) {
        super(identity.SCALAR);
        this.value = value;
      }
      toJSON(arg, ctx) {
        return ctx?.keep ? this.value : toJS.toJS(this.value, arg, ctx);
      }
      toString() {
        return String(this.value);
      }
    };
    Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
    Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
    Scalar.PLAIN = "PLAIN";
    Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
    Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";
    exports.Scalar = Scalar;
    exports.isScalarValue = isScalarValue;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/doc/createNode.js
var require_createNode = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/doc/createNode.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var defaultTagPrefix = "tag:yaml.org,2002:";
    function findTagObject(value, tagName, tags) {
      if (tagName) {
        const match = tags.filter((t) => t.tag === tagName);
        const tagObj = match.find((t) => !t.format) ?? match[0];
        if (!tagObj)
          throw new Error(`Tag ${tagName} not found`);
        return tagObj;
      }
      return tags.find((t) => t.identify?.(value) && !t.format);
    }
    function createNode(value, tagName, ctx) {
      if (identity.isDocument(value))
        value = value.contents;
      if (identity.isNode(value))
        return value;
      if (identity.isPair(value)) {
        const map = ctx.schema[identity.MAP].createNode?.(ctx.schema, null, ctx);
        map.items.push(value);
        return map;
      }
      if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
        value = value.valueOf();
      }
      const { aliasDuplicateObjects, onAnchor, onTagObj, schema, sourceObjects } = ctx;
      let ref = void 0;
      if (aliasDuplicateObjects && value && typeof value === "object") {
        ref = sourceObjects.get(value);
        if (ref) {
          ref.anchor ?? (ref.anchor = onAnchor(value));
          return new Alias.Alias(ref.anchor);
        } else {
          ref = { anchor: null, node: null };
          sourceObjects.set(value, ref);
        }
      }
      if (tagName?.startsWith("!!"))
        tagName = defaultTagPrefix + tagName.slice(2);
      let tagObj = findTagObject(value, tagName, schema.tags);
      if (!tagObj) {
        if (value && typeof value.toJSON === "function") {
          value = value.toJSON();
        }
        if (!value || typeof value !== "object") {
          const node2 = new Scalar.Scalar(value);
          if (ref)
            ref.node = node2;
          return node2;
        }
        tagObj = value instanceof Map ? schema[identity.MAP] : Symbol.iterator in Object(value) ? schema[identity.SEQ] : schema[identity.MAP];
      }
      if (onTagObj) {
        onTagObj(tagObj);
        delete ctx.onTagObj;
      }
      const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar.Scalar(value);
      if (tagName)
        node.tag = tagName;
      else if (!tagObj.default)
        node.tag = tagObj.tag;
      if (ref)
        ref.node = node;
      return node;
    }
    exports.createNode = createNode;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/Collection.js
var require_Collection = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/Collection.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var identity = require_identity();
    var Node = require_Node();
    function collectionFromPath(schema, path, value) {
      let v = value;
      for (let i = path.length - 1; i >= 0; --i) {
        const k = path[i];
        if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
          const a = [];
          a[k] = v;
          v = a;
        } else {
          v = /* @__PURE__ */ new Map([[k, v]]);
        }
      }
      return createNode.createNode(v, void 0, {
        aliasDuplicateObjects: false,
        keepUndefined: false,
        onAnchor: () => {
          throw new Error("This should not happen, please report a bug.");
        },
        schema,
        sourceObjects: /* @__PURE__ */ new Map()
      });
    }
    var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
    var Collection = class extends Node.NodeBase {
      constructor(type, schema) {
        super(type);
        Object.defineProperty(this, "schema", {
          value: schema,
          configurable: true,
          enumerable: false,
          writable: true
        });
      }
      /**
       * Create a copy of this collection.
       *
       * @param schema - If defined, overwrites the original's schema
       */
      clone(schema) {
        const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
        if (schema)
          copy.schema = schema;
        copy.items = copy.items.map((it) => identity.isNode(it) || identity.isPair(it) ? it.clone(schema) : it);
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /**
       * Adds a value to the collection. For `!!map` and `!!omap` the value must
       * be a Pair instance or a `{ key, value }` object, which may not have a key
       * that already exists in the map.
       */
      addIn(path, value) {
        if (isEmptyPath(path))
          this.add(value);
        else {
          const [key, ...rest] = path;
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.addIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
      /**
       * Removes a value from the collection.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.delete(key);
        const node = this.get(key, true);
        if (identity.isCollection(node))
          return node.deleteIn(rest);
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        const [key, ...rest] = path;
        const node = this.get(key, true);
        if (rest.length === 0)
          return !keepScalar && identity.isScalar(node) ? node.value : node;
        else
          return identity.isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
      }
      hasAllNullValues(allowScalar) {
        return this.items.every((node) => {
          if (!identity.isPair(node))
            return false;
          const n = node.value;
          return n == null || allowScalar && identity.isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
        });
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       */
      hasIn(path) {
        const [key, ...rest] = path;
        if (rest.length === 0)
          return this.has(key);
        const node = this.get(key, true);
        return identity.isCollection(node) ? node.hasIn(rest) : false;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        const [key, ...rest] = path;
        if (rest.length === 0) {
          this.set(key, value);
        } else {
          const node = this.get(key, true);
          if (identity.isCollection(node))
            node.setIn(rest, value);
          else if (node === void 0 && this.schema)
            this.set(key, collectionFromPath(this.schema, rest, value));
          else
            throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
        }
      }
    };
    exports.Collection = Collection;
    exports.collectionFromPath = collectionFromPath;
    exports.isEmptyPath = isEmptyPath;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyComment.js
var require_stringifyComment = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyComment.js"(exports) {
    "use strict";
    var stringifyComment = (str2) => str2.replace(/^(?!$)(?: $)?/gm, "#");
    function indentComment(comment, indent) {
      if (/^\n+$/.test(comment))
        return comment.substring(1);
      return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
    }
    var lineComment = (str2, indent, comment) => str2.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str2.endsWith(" ") ? "" : " ") + comment;
    exports.indentComment = indentComment;
    exports.lineComment = lineComment;
    exports.stringifyComment = stringifyComment;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/foldFlowLines.js
var require_foldFlowLines = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/foldFlowLines.js"(exports) {
    "use strict";
    var FOLD_FLOW = "flow";
    var FOLD_BLOCK = "block";
    var FOLD_QUOTED = "quoted";
    function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
      if (!lineWidth || lineWidth < 0)
        return text;
      if (lineWidth < minContentWidth)
        minContentWidth = 0;
      const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
      if (text.length <= endStep)
        return text;
      const folds = [];
      const escapedFolds = {};
      let end = lineWidth - indent.length;
      if (typeof indentAtStart === "number") {
        if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
          folds.push(0);
        else
          end = lineWidth - indentAtStart;
      }
      let split = void 0;
      let prev = void 0;
      let overflow = false;
      let i = -1;
      let escStart = -1;
      let escEnd = -1;
      if (mode === FOLD_BLOCK) {
        i = consumeMoreIndentedLines(text, i, indent.length);
        if (i !== -1)
          end = i + endStep;
      }
      for (let ch; ch = text[i += 1]; ) {
        if (mode === FOLD_QUOTED && ch === "\\") {
          escStart = i;
          switch (text[i + 1]) {
            case "x":
              i += 3;
              break;
            case "u":
              i += 5;
              break;
            case "U":
              i += 9;
              break;
            default:
              i += 1;
          }
          escEnd = i;
        }
        if (ch === "\n") {
          if (mode === FOLD_BLOCK)
            i = consumeMoreIndentedLines(text, i, indent.length);
          end = i + indent.length + endStep;
          split = void 0;
        } else {
          if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
            const next = text[i + 1];
            if (next && next !== " " && next !== "\n" && next !== "	")
              split = i;
          }
          if (i >= end) {
            if (split) {
              folds.push(split);
              end = split + endStep;
              split = void 0;
            } else if (mode === FOLD_QUOTED) {
              while (prev === " " || prev === "	") {
                prev = ch;
                ch = text[i += 1];
                overflow = true;
              }
              const j = i > escEnd + 1 ? i - 2 : escStart - 1;
              if (escapedFolds[j])
                return text;
              folds.push(j);
              escapedFolds[j] = true;
              end = j + endStep;
              split = void 0;
            } else {
              overflow = true;
            }
          }
        }
        prev = ch;
      }
      if (overflow && onOverflow)
        onOverflow();
      if (folds.length === 0)
        return text;
      if (onFold)
        onFold();
      let res = text.slice(0, folds[0]);
      for (let i2 = 0; i2 < folds.length; ++i2) {
        const fold = folds[i2];
        const end2 = folds[i2 + 1] || text.length;
        if (fold === 0)
          res = `
${indent}${text.slice(0, end2)}`;
        else {
          if (mode === FOLD_QUOTED && escapedFolds[fold])
            res += `${text[fold]}\\`;
          res += `
${indent}${text.slice(fold + 1, end2)}`;
        }
      }
      return res;
    }
    function consumeMoreIndentedLines(text, i, indent) {
      let end = i;
      let start2 = i + 1;
      let ch = text[start2];
      while (ch === " " || ch === "	") {
        if (i < start2 + indent) {
          ch = text[++i];
        } else {
          do {
            ch = text[++i];
          } while (ch && ch !== "\n");
          end = i;
          start2 = i + 1;
          ch = text[start2];
        }
      }
      return end;
    }
    exports.FOLD_BLOCK = FOLD_BLOCK;
    exports.FOLD_FLOW = FOLD_FLOW;
    exports.FOLD_QUOTED = FOLD_QUOTED;
    exports.foldFlowLines = foldFlowLines;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyString.js
var require_stringifyString = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyString.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var foldFlowLines = require_foldFlowLines();
    var getFoldOptions = (ctx, isBlock) => ({
      indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
      lineWidth: ctx.options.lineWidth,
      minContentWidth: ctx.options.minContentWidth
    });
    var containsDocumentMarker = (str2) => /^(%|---|\.\.\.)/m.test(str2);
    function lineLengthOverLimit(str2, lineWidth, indentLength) {
      if (!lineWidth || lineWidth < 0)
        return false;
      const limit = lineWidth - indentLength;
      const strLen = str2.length;
      if (strLen <= limit)
        return false;
      for (let i = 0, start2 = 0; i < strLen; ++i) {
        if (str2[i] === "\n") {
          if (i - start2 > limit)
            return true;
          start2 = i + 1;
          if (strLen - start2 <= limit)
            return false;
        }
      }
      return true;
    }
    function doubleQuotedString(value, ctx) {
      const json3 = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json3;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str2 = "";
      let start2 = 0;
      for (let i = 0, ch = json3[i]; ch; ch = json3[++i]) {
        if (ch === " " && json3[i + 1] === "\\" && json3[i + 2] === "n") {
          str2 += json3.slice(start2, i) + "\\ ";
          i += 1;
          start2 = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json3[i + 1]) {
            case "u":
              {
                str2 += json3.slice(start2, i);
                const code = json3.substr(i + 2, 4);
                switch (code) {
                  case "0000":
                    str2 += "\\0";
                    break;
                  case "0007":
                    str2 += "\\a";
                    break;
                  case "000b":
                    str2 += "\\v";
                    break;
                  case "001b":
                    str2 += "\\e";
                    break;
                  case "0085":
                    str2 += "\\N";
                    break;
                  case "00a0":
                    str2 += "\\_";
                    break;
                  case "2028":
                    str2 += "\\L";
                    break;
                  case "2029":
                    str2 += "\\P";
                    break;
                  default:
                    if (code.substr(0, 2) === "00")
                      str2 += "\\x" + code.substr(2);
                    else
                      str2 += json3.substr(i, 6);
                }
                i += 5;
                start2 = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json3[i + 2] === '"' || json3.length < minMultiLineLength) {
                i += 1;
              } else {
                str2 += json3.slice(start2, i) + "\n\n";
                while (json3[i + 2] === "\\" && json3[i + 3] === "n" && json3[i + 4] !== '"') {
                  str2 += "\n";
                  i += 2;
                }
                str2 += indent;
                if (json3[i + 2] === " ")
                  str2 += "\\";
                i += 1;
                start2 = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str2 = start2 ? str2 + json3.slice(start2) : json3;
      return implicitKey ? str2 : foldFlowLines.foldFlowLines(str2, indent, foldFlowLines.FOLD_QUOTED, getFoldOptions(ctx, false));
    }
    function singleQuotedString(value, ctx) {
      if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
        return doubleQuotedString(value, ctx);
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
      return ctx.implicitKey ? res : foldFlowLines.foldFlowLines(res, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function quotedString(value, ctx) {
      const { singleQuote } = ctx.options;
      let qs;
      if (singleQuote === false)
        qs = doubleQuotedString;
      else {
        const hasDouble = value.includes('"');
        const hasSingle = value.includes("'");
        if (hasDouble && !hasSingle)
          qs = singleQuotedString;
        else if (hasSingle && !hasDouble)
          qs = doubleQuotedString;
        else
          qs = singleQuote ? singleQuotedString : doubleQuotedString;
      }
      return qs(value, ctx);
    }
    var blockEndNewlines;
    try {
      blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
    } catch {
      blockEndNewlines = /\n+(?!\n|$)/g;
    }
    function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
      const { blockQuote, commentString, lineWidth } = ctx.options;
      if (!blockQuote || /\n[\t ]+$/.test(value)) {
        return quotedString(value, ctx);
      }
      const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
      const literal2 = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal2 ? "|\n" : ">\n";
      let chomp;
      let endStart;
      for (endStart = value.length; endStart > 0; --endStart) {
        const ch = value[endStart - 1];
        if (ch !== "\n" && ch !== "	" && ch !== " ")
          break;
      }
      let end = value.substring(endStart);
      const endNlPos = end.indexOf("\n");
      if (endNlPos === -1) {
        chomp = "-";
      } else if (value === end || endNlPos !== end.length - 1) {
        chomp = "+";
        if (onChompKeep)
          onChompKeep();
      } else {
        chomp = "";
      }
      if (end) {
        value = value.slice(0, -end.length);
        if (end[end.length - 1] === "\n")
          end = end.slice(0, -1);
        end = end.replace(blockEndNewlines, `$&${indent}`);
      }
      let startWithSpace = false;
      let startEnd;
      let startNlPos = -1;
      for (startEnd = 0; startEnd < value.length; ++startEnd) {
        const ch = value[startEnd];
        if (ch === " ")
          startWithSpace = true;
        else if (ch === "\n")
          startNlPos = startEnd;
        else
          break;
      }
      let start2 = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
      if (start2) {
        value = value.substring(start2.length);
        start2 = start2.replace(/\n+/g, `$&${indent}`);
      }
      const indentSize = indent ? "2" : "1";
      let header = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal2) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body = foldFlowLines.foldFlowLines(`${start2}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header}
${indent}${body}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header}
${indent}${start2}${value}${end}`;
    }
    function plainString(item, ctx, onComment, onChompKeep) {
      const { type, value } = item;
      const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
      if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
        return quotedString(value, ctx);
      }
      if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
        return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
      }
      if (!implicitKey && !inFlow && type !== Scalar.Scalar.PLAIN && value.includes("\n")) {
        return blockString(item, ctx, onComment, onChompKeep);
      }
      if (containsDocumentMarker(value)) {
        if (indent === "") {
          ctx.forceBlockIndent = true;
          return blockString(item, ctx, onComment, onChompKeep);
        } else if (implicitKey && indent === indentStep) {
          return quotedString(value, ctx);
        }
      }
      const str2 = value.replace(/\n+/g, `$&
${indent}`);
      if (actualString) {
        const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str2);
        const { compat, tags } = ctx.doc.schema;
        if (tags.some(test) || compat?.some(test))
          return quotedString(value, ctx);
      }
      return implicitKey ? str2 : foldFlowLines.foldFlowLines(str2, indent, foldFlowLines.FOLD_FLOW, getFoldOptions(ctx, false));
    }
    function stringifyString(item, ctx, onComment, onChompKeep) {
      const { implicitKey, inFlow } = ctx;
      const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
      let { type } = item;
      if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
        if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
          type = Scalar.Scalar.QUOTE_DOUBLE;
      }
      const _stringify = (_type) => {
        switch (_type) {
          case Scalar.Scalar.BLOCK_FOLDED:
          case Scalar.Scalar.BLOCK_LITERAL:
            return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
          case Scalar.Scalar.QUOTE_DOUBLE:
            return doubleQuotedString(ss.value, ctx);
          case Scalar.Scalar.QUOTE_SINGLE:
            return singleQuotedString(ss.value, ctx);
          case Scalar.Scalar.PLAIN:
            return plainString(ss, ctx, onComment, onChompKeep);
          default:
            return null;
        }
      };
      let res = _stringify(type);
      if (res === null) {
        const { defaultKeyType, defaultStringType } = ctx.options;
        const t = implicitKey && defaultKeyType || defaultStringType;
        res = _stringify(t);
        if (res === null)
          throw new Error(`Unsupported default string type ${t}`);
      }
      return res;
    }
    exports.stringifyString = stringifyString;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringify.js
var require_stringify = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringify.js"(exports) {
    "use strict";
    var anchors = require_anchors();
    var identity = require_identity();
    var stringifyComment = require_stringifyComment();
    var stringifyString = require_stringifyString();
    function createStringifyContext(doc, options) {
      const opt = Object.assign({
        blockQuote: true,
        commentString: stringifyComment.stringifyComment,
        defaultKeyType: null,
        defaultStringType: "PLAIN",
        directives: null,
        doubleQuotedAsJSON: false,
        doubleQuotedMinMultiLineLength: 40,
        falseStr: "false",
        flowCollectionPadding: true,
        indentSeq: true,
        lineWidth: 80,
        minContentWidth: 20,
        nullStr: "null",
        simpleKeys: false,
        singleQuote: null,
        trailingComma: false,
        trueStr: "true",
        verifyAliasOrder: true
      }, doc.schema.toStringOptions, options);
      let inFlow;
      switch (opt.collectionStyle) {
        case "block":
          inFlow = false;
          break;
        case "flow":
          inFlow = true;
          break;
        default:
          inFlow = null;
      }
      return {
        anchors: /* @__PURE__ */ new Set(),
        doc,
        flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
        inFlow,
        options: opt
      };
    }
    function getTagObject(tags, item) {
      if (item.tag) {
        const match = tags.filter((t) => t.tag === item.tag);
        if (match.length > 0)
          return match.find((t) => t.format === item.format) ?? match[0];
      }
      let tagObj = void 0;
      let obj;
      if (identity.isScalar(item)) {
        obj = item.value;
        let match = tags.filter((t) => t.identify?.(obj));
        if (match.length > 1) {
          const testMatch = match.filter((t) => t.test);
          if (testMatch.length > 0)
            match = testMatch;
        }
        tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
      } else {
        obj = item;
        tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
      }
      if (!tagObj) {
        const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
        throw new Error(`Tag not resolved for ${name} value`);
      }
      return tagObj;
    }
    function stringifyProps(node, tagObj, { anchors: anchors$1, doc }) {
      if (!doc.directives)
        return "";
      const props = [];
      const anchor2 = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
      if (anchor2 && anchors.anchorIsValid(anchor2)) {
        anchors$1.add(anchor2);
        props.push(`&${anchor2}`);
      }
      const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
      if (tag)
        props.push(doc.directives.tagString(tag));
      return props.join(" ");
    }
    function stringify(item, ctx, onComment, onChompKeep) {
      if (identity.isPair(item))
        return item.toString(ctx, onComment, onChompKeep);
      if (identity.isAlias(item)) {
        if (ctx.doc.directives)
          return item.toString(ctx);
        if (ctx.resolvedAliases?.has(item)) {
          throw new TypeError(`Cannot stringify circular structure without alias nodes`);
        } else {
          if (ctx.resolvedAliases)
            ctx.resolvedAliases.add(item);
          else
            ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
          item = item.resolve(ctx.doc);
        }
      }
      let tagObj = void 0;
      const node = identity.isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
      tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
      const props = stringifyProps(node, tagObj, ctx);
      if (props.length > 0)
        ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
      const str2 = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : identity.isScalar(node) ? stringifyString.stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
      if (!props)
        return str2;
      return identity.isScalar(node) || str2[0] === "{" || str2[0] === "[" ? `${props} ${str2}` : `${props}
${ctx.indent}${str2}`;
    }
    exports.createStringifyContext = createStringifyContext;
    exports.stringify = stringify;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyPair.js
var require_stringifyPair = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyPair.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
      const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
      let keyComment = identity.isNode(key) && key.comment || null;
      if (simpleKeys) {
        if (keyComment) {
          throw new Error("With simple keys, key nodes cannot have comments");
        }
        if (identity.isCollection(key) || !identity.isNode(key) && typeof key === "object") {
          const msg = "With simple keys, collection cannot be used as a key value";
          throw new Error(msg);
        }
      }
      let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || identity.isCollection(key) || (identity.isScalar(key) ? key.type === Scalar.Scalar.BLOCK_FOLDED || key.type === Scalar.Scalar.BLOCK_LITERAL : typeof key === "object"));
      ctx = Object.assign({}, ctx, {
        allNullValues: false,
        implicitKey: !explicitKey && (simpleKeys || !allNullValues),
        indent: indent + indentStep
      });
      let keyCommentDone = false;
      let chompKeep = false;
      let str2 = stringify.stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
      if (!explicitKey && !ctx.inFlow && str2.length > 1024) {
        if (simpleKeys)
          throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
        explicitKey = true;
      }
      if (ctx.inFlow) {
        if (allNullValues || value == null) {
          if (keyCommentDone && onComment)
            onComment();
          return str2 === "" ? "?" : explicitKey ? `? ${str2}` : str2;
        }
      } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
        str2 = `? ${str2}`;
        if (keyComment && !keyCommentDone) {
          str2 += stringifyComment.lineComment(str2, ctx.indent, commentString(keyComment));
        } else if (chompKeep && onChompKeep)
          onChompKeep();
        return str2;
      }
      if (keyCommentDone)
        keyComment = null;
      if (explicitKey) {
        if (keyComment)
          str2 += stringifyComment.lineComment(str2, ctx.indent, commentString(keyComment));
        str2 = `? ${str2}
${indent}:`;
      } else {
        str2 = `${str2}:`;
        if (keyComment)
          str2 += stringifyComment.lineComment(str2, ctx.indent, commentString(keyComment));
      }
      let vsb, vcb, valueComment;
      if (identity.isNode(value)) {
        vsb = !!value.spaceBefore;
        vcb = value.commentBefore;
        valueComment = value.comment;
      } else {
        vsb = false;
        vcb = null;
        valueComment = null;
        if (value && typeof value === "object")
          value = doc.createNode(value);
      }
      ctx.implicitKey = false;
      if (!explicitKey && !keyComment && identity.isScalar(value))
        ctx.indentAtStart = str2.length + 1;
      chompKeep = false;
      if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && identity.isSeq(value) && !value.flow && !value.tag && !value.anchor) {
        ctx.indent = ctx.indent.substring(2);
      }
      let valueCommentDone = false;
      const valueStr = stringify.stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
      let ws = " ";
      if (keyComment || vsb || vcb) {
        ws = vsb ? "\n" : "";
        if (vcb) {
          const cs = commentString(vcb);
          ws += `
${stringifyComment.indentComment(cs, ctx.indent)}`;
        }
        if (valueStr === "" && !ctx.inFlow) {
          if (ws === "\n" && valueComment)
            ws = "\n\n";
        } else {
          ws += `
${ctx.indent}`;
        }
      } else if (!explicitKey && identity.isCollection(value)) {
        const vs0 = valueStr[0];
        const nl0 = valueStr.indexOf("\n");
        const hasNewline = nl0 !== -1;
        const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
        if (hasNewline || !flow) {
          let hasPropsLine = false;
          if (hasNewline && (vs0 === "&" || vs0 === "!")) {
            let sp0 = valueStr.indexOf(" ");
            if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
              sp0 = valueStr.indexOf(" ", sp0 + 1);
            }
            if (sp0 === -1 || nl0 < sp0)
              hasPropsLine = true;
          }
          if (!hasPropsLine)
            ws = `
${ctx.indent}`;
        }
      } else if (valueStr === "" || valueStr[0] === "\n") {
        ws = "";
      }
      str2 += ws + valueStr;
      if (ctx.inFlow) {
        if (valueCommentDone && onComment)
          onComment();
      } else if (valueComment && !valueCommentDone) {
        str2 += stringifyComment.lineComment(str2, ctx.indent, commentString(valueComment));
      } else if (chompKeep && onChompKeep) {
        onChompKeep();
      }
      return str2;
    }
    exports.stringifyPair = stringifyPair;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/log.js
var require_log = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/log.js"(exports) {
    "use strict";
    var node_process = __require("process");
    function debug2(logLevel, ...messages) {
      if (logLevel === "debug")
        console.log(...messages);
    }
    function warn(logLevel, warning) {
      if (logLevel === "debug" || logLevel === "warn") {
        if (typeof node_process.emitWarning === "function")
          node_process.emitWarning(warning);
        else
          console.warn(warning);
      }
    }
    exports.debug = debug2;
    exports.warn = warn;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/merge.js
var require_merge = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/merge.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var MERGE_KEY = "<<";
    var merge = {
      identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
      default: "key",
      tag: "tag:yaml.org,2002:merge",
      test: /^<<$/,
      resolve: () => Object.assign(new Scalar.Scalar(Symbol(MERGE_KEY)), {
        addToJSMap: addMergeToJSMap
      }),
      stringify: () => MERGE_KEY
    };
    var isMergeKey = (ctx, key) => (merge.identify(key) || identity.isScalar(key) && (!key.type || key.type === Scalar.Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
    function addMergeToJSMap(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (identity.isSeq(source))
        for (const it of source.items)
          mergeValue(ctx, map, it);
      else if (Array.isArray(source))
        for (const it of source)
          mergeValue(ctx, map, it);
      else
        mergeValue(ctx, map, source);
    }
    function mergeValue(ctx, map, value) {
      const source = resolveAliasValue(ctx, value);
      if (!identity.isMap(source))
        throw new Error("Merge sources must be maps or map aliases");
      const srcMap = source.toJSON(null, ctx, Map);
      for (const [key, value2] of srcMap) {
        if (map instanceof Map) {
          if (!map.has(key))
            map.set(key, value2);
        } else if (map instanceof Set) {
          map.add(key);
        } else if (!Object.prototype.hasOwnProperty.call(map, key)) {
          Object.defineProperty(map, key, {
            value: value2,
            writable: true,
            enumerable: true,
            configurable: true
          });
        }
      }
      return map;
    }
    function resolveAliasValue(ctx, value) {
      return ctx && identity.isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
    }
    exports.addMergeToJSMap = addMergeToJSMap;
    exports.isMergeKey = isMergeKey;
    exports.merge = merge;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/addPairToJSMap.js
var require_addPairToJSMap = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/addPairToJSMap.js"(exports) {
    "use strict";
    var log = require_log();
    var merge = require_merge();
    var stringify = require_stringify();
    var identity = require_identity();
    var toJS = require_toJS();
    function addPairToJSMap(ctx, map, { key, value }) {
      if (identity.isNode(key) && key.addToJSMap)
        key.addToJSMap(ctx, map, value);
      else if (merge.isMergeKey(ctx, key))
        merge.addMergeToJSMap(ctx, map, value);
      else {
        const jsKey = toJS.toJS(key, "", ctx);
        if (map instanceof Map) {
          map.set(jsKey, toJS.toJS(value, jsKey, ctx));
        } else if (map instanceof Set) {
          map.add(jsKey);
        } else {
          const stringKey = stringifyKey(key, jsKey, ctx);
          const jsValue = toJS.toJS(value, stringKey, ctx);
          if (stringKey in map)
            Object.defineProperty(map, stringKey, {
              value: jsValue,
              writable: true,
              enumerable: true,
              configurable: true
            });
          else
            map[stringKey] = jsValue;
        }
      }
      return map;
    }
    function stringifyKey(key, jsKey, ctx) {
      if (jsKey === null)
        return "";
      if (typeof jsKey !== "object")
        return String(jsKey);
      if (identity.isNode(key) && ctx?.doc) {
        const strCtx = stringify.createStringifyContext(ctx.doc, {});
        strCtx.anchors = /* @__PURE__ */ new Set();
        for (const node of ctx.anchors.keys())
          strCtx.anchors.add(node.anchor);
        strCtx.inFlow = true;
        strCtx.inStringifyKey = true;
        const strKey = key.toString(strCtx);
        if (!ctx.mapKeyWarned) {
          let jsonStr2 = JSON.stringify(strKey);
          if (jsonStr2.length > 40)
            jsonStr2 = jsonStr2.substring(0, 36) + '..."';
          log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr2}. Set mapAsMap: true to use object keys.`);
          ctx.mapKeyWarned = true;
        }
        return strKey;
      }
      return JSON.stringify(jsKey);
    }
    exports.addPairToJSMap = addPairToJSMap;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/Pair.js
var require_Pair = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/Pair.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyPair = require_stringifyPair();
    var addPairToJSMap = require_addPairToJSMap();
    var identity = require_identity();
    function createPair(key, value, ctx) {
      const k = createNode.createNode(key, void 0, ctx);
      const v = createNode.createNode(value, void 0, ctx);
      return new Pair(k, v);
    }
    var Pair = class _Pair {
      constructor(key, value = null) {
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.PAIR });
        this.key = key;
        this.value = value;
      }
      clone(schema) {
        let { key, value } = this;
        if (identity.isNode(key))
          key = key.clone(schema);
        if (identity.isNode(value))
          value = value.clone(schema);
        return new _Pair(key, value);
      }
      toJSON(_, ctx) {
        const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        return addPairToJSMap.addPairToJSMap(ctx, pair, this);
      }
      toString(ctx, onComment, onChompKeep) {
        return ctx?.doc ? stringifyPair.stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
      }
    };
    exports.Pair = Pair;
    exports.createPair = createPair;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyCollection.js
var require_stringifyCollection = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyCollection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyCollection(collection, ctx, options) {
      const flow = ctx.inFlow ?? collection.flow;
      const stringify2 = flow ? stringifyFlowCollection : stringifyBlockCollection;
      return stringify2(collection, ctx, options);
    }
    function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
      const { indent, options: { commentString } } = ctx;
      const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
      let chompKeep = false;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment2 = null;
        if (identity.isNode(item)) {
          if (!chompKeep && item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
          if (item.comment)
            comment2 = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (!chompKeep && ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
          }
        }
        chompKeep = false;
        let str3 = stringify.stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
        if (comment2)
          str3 += stringifyComment.lineComment(str3, itemIndent, commentString(comment2));
        if (chompKeep && comment2)
          chompKeep = false;
        lines.push(blockItemPrefix + str3);
      }
      let str2;
      if (lines.length === 0) {
        str2 = flowChars.start + flowChars.end;
      } else {
        str2 = lines[0];
        for (let i = 1; i < lines.length; ++i) {
          const line2 = lines[i];
          str2 += line2 ? `
${indent}${line2}` : "\n";
        }
      }
      if (comment) {
        str2 += "\n" + stringifyComment.indentComment(commentString(comment), indent);
        if (onComment)
          onComment();
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str2;
    }
    function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
      const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
      itemIndent += indentStep;
      const itemCtx = Object.assign({}, ctx, {
        indent: itemIndent,
        inFlow: true,
        type: null
      });
      let reqNewline = false;
      let linesAtValue = 0;
      const lines = [];
      for (let i = 0; i < items.length; ++i) {
        const item = items[i];
        let comment = null;
        if (identity.isNode(item)) {
          if (item.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, item.commentBefore, false);
          if (item.comment)
            comment = item.comment;
        } else if (identity.isPair(item)) {
          const ik = identity.isNode(item.key) ? item.key : null;
          if (ik) {
            if (ik.spaceBefore)
              lines.push("");
            addCommentBefore(ctx, lines, ik.commentBefore, false);
            if (ik.comment)
              reqNewline = true;
          }
          const iv = identity.isNode(item.value) ? item.value : null;
          if (iv) {
            if (iv.comment)
              comment = iv.comment;
            if (iv.commentBefore)
              reqNewline = true;
          } else if (item.value == null && ik?.comment) {
            comment = ik.comment;
          }
        }
        if (comment)
          reqNewline = true;
        let str2 = stringify.stringify(item, itemCtx, () => comment = null);
        reqNewline || (reqNewline = lines.length > linesAtValue || str2.includes("\n"));
        if (i < items.length - 1) {
          str2 += ",";
        } else if (ctx.options.trailingComma) {
          if (ctx.options.lineWidth > 0) {
            reqNewline || (reqNewline = lines.reduce((sum, line2) => sum + line2.length + 2, 2) + (str2.length + 2) > ctx.options.lineWidth);
          }
          if (reqNewline) {
            str2 += ",";
          }
        }
        if (comment)
          str2 += stringifyComment.lineComment(str2, itemIndent, commentString(comment));
        lines.push(str2);
        linesAtValue = lines.length;
      }
      const { start: start2, end } = flowChars;
      if (lines.length === 0) {
        return start2 + end;
      } else {
        if (!reqNewline) {
          const len = lines.reduce((sum, line2) => sum + line2.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str2 = start2;
          for (const line2 of lines)
            str2 += line2 ? `
${indentStep}${indent}${line2}` : "\n";
          return `${str2}
${indent}${end}`;
        } else {
          return `${start2}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
        }
      }
    }
    function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
      if (comment && chompKeep)
        comment = comment.replace(/^\n+/, "");
      if (comment) {
        const ic = stringifyComment.indentComment(commentString(comment), indent);
        lines.push(ic.trimStart());
      }
    }
    exports.stringifyCollection = stringifyCollection;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/YAMLMap.js
var require_YAMLMap = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/YAMLMap.js"(exports) {
    "use strict";
    var stringifyCollection = require_stringifyCollection();
    var addPairToJSMap = require_addPairToJSMap();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    function findPair(items, key) {
      const k = identity.isScalar(key) ? key.value : key;
      for (const it of items) {
        if (identity.isPair(it)) {
          if (it.key === key || it.key === k)
            return it;
          if (identity.isScalar(it.key) && it.key.value === k)
            return it;
        }
      }
      return void 0;
    }
    var YAMLMap = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:map";
      }
      constructor(schema) {
        super(identity.MAP, schema);
        this.items = [];
      }
      /**
       * A generic collection parsing method that can be extended
       * to other node classes that inherit from YAMLMap
       */
      static from(schema, obj, ctx) {
        const { keepUndefined, replacer } = ctx;
        const map = new this(schema);
        const add = (key, value) => {
          if (typeof replacer === "function")
            value = replacer.call(obj, key, value);
          else if (Array.isArray(replacer) && !replacer.includes(key))
            return;
          if (value !== void 0 || keepUndefined)
            map.items.push(Pair.createPair(key, value, ctx));
        };
        if (obj instanceof Map) {
          for (const [key, value] of obj)
            add(key, value);
        } else if (obj && typeof obj === "object") {
          for (const key of Object.keys(obj))
            add(key, obj[key]);
        }
        if (typeof schema.sortMapEntries === "function") {
          map.items.sort(schema.sortMapEntries);
        }
        return map;
      }
      /**
       * Adds a value to the collection.
       *
       * @param overwrite - If not set `true`, using a key that is already in the
       *   collection will throw. Otherwise, overwrites the previous value.
       */
      add(pair, overwrite) {
        let _pair;
        if (identity.isPair(pair))
          _pair = pair;
        else if (!pair || typeof pair !== "object" || !("key" in pair)) {
          _pair = new Pair.Pair(pair, pair?.value);
        } else
          _pair = new Pair.Pair(pair.key, pair.value);
        const prev = findPair(this.items, _pair.key);
        const sortEntries = this.schema?.sortMapEntries;
        if (prev) {
          if (!overwrite)
            throw new Error(`Key ${_pair.key} already set`);
          if (identity.isScalar(prev.value) && Scalar.isScalarValue(_pair.value))
            prev.value.value = _pair.value;
          else
            prev.value = _pair.value;
        } else if (sortEntries) {
          const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
          if (i === -1)
            this.items.push(_pair);
          else
            this.items.splice(i, 0, _pair);
        } else {
          this.items.push(_pair);
        }
      }
      delete(key) {
        const it = findPair(this.items, key);
        if (!it)
          return false;
        const del = this.items.splice(this.items.indexOf(it), 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const it = findPair(this.items, key);
        const node = it?.value;
        return (!keepScalar && identity.isScalar(node) ? node.value : node) ?? void 0;
      }
      has(key) {
        return !!findPair(this.items, key);
      }
      set(key, value) {
        this.add(new Pair.Pair(key, value), true);
      }
      /**
       * @param ctx - Conversion context, originally set in Document#toJS()
       * @param {Class} Type - If set, forces the returned collection type
       * @returns Instance of Type, Map, or Object
       */
      toJSON(_, ctx, Type) {
        const map = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const item of this.items)
          addPairToJSMap.addPairToJSMap(ctx, map, item);
        return map;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        for (const item of this.items) {
          if (!identity.isPair(item))
            throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
        }
        if (!ctx.allNullValues && this.hasAllNullValues(false))
          ctx = Object.assign({}, ctx, { allNullValues: true });
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "",
          flowChars: { start: "{", end: "}" },
          itemIndent: ctx.indent || "",
          onChompKeep,
          onComment
        });
      }
    };
    exports.YAMLMap = YAMLMap;
    exports.findPair = findPair;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/common/map.js
var require_map = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/common/map.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLMap = require_YAMLMap();
    var map = {
      collection: "map",
      default: true,
      nodeClass: YAMLMap.YAMLMap,
      tag: "tag:yaml.org,2002:map",
      resolve(map2, onError) {
        if (!identity.isMap(map2))
          onError("Expected a mapping for this tag");
        return map2;
      },
      createNode: (schema, obj, ctx) => YAMLMap.YAMLMap.from(schema, obj, ctx)
    };
    exports.map = map;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/YAMLSeq.js
var require_YAMLSeq = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/nodes/YAMLSeq.js"(exports) {
    "use strict";
    var createNode = require_createNode();
    var stringifyCollection = require_stringifyCollection();
    var Collection = require_Collection();
    var identity = require_identity();
    var Scalar = require_Scalar();
    var toJS = require_toJS();
    var YAMLSeq = class extends Collection.Collection {
      static get tagName() {
        return "tag:yaml.org,2002:seq";
      }
      constructor(schema) {
        super(identity.SEQ, schema);
        this.items = [];
      }
      add(value) {
        this.items.push(value);
      }
      /**
       * Removes a value from the collection.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       *
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return false;
        const del = this.items.splice(idx, 1);
        return del.length > 0;
      }
      get(key, keepScalar) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          return void 0;
        const it = this.items[idx];
        return !keepScalar && identity.isScalar(it) ? it.value : it;
      }
      /**
       * Checks if the collection includes a value with the key `key`.
       *
       * `key` must contain a representation of an integer for this to succeed.
       * It may be wrapped in a `Scalar`.
       */
      has(key) {
        const idx = asItemIndex(key);
        return typeof idx === "number" && idx < this.items.length;
      }
      /**
       * Sets a value in this collection. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       *
       * If `key` does not contain a representation of an integer, this will throw.
       * It may be wrapped in a `Scalar`.
       */
      set(key, value) {
        const idx = asItemIndex(key);
        if (typeof idx !== "number")
          throw new Error(`Expected a valid index, not ${key}.`);
        const prev = this.items[idx];
        if (identity.isScalar(prev) && Scalar.isScalarValue(value))
          prev.value = value;
        else
          this.items[idx] = value;
      }
      toJSON(_, ctx) {
        const seq = [];
        if (ctx?.onCreate)
          ctx.onCreate(seq);
        let i = 0;
        for (const item of this.items)
          seq.push(toJS.toJS(item, String(i++), ctx));
        return seq;
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        return stringifyCollection.stringifyCollection(this, ctx, {
          blockItemPrefix: "- ",
          flowChars: { start: "[", end: "]" },
          itemIndent: (ctx.indent || "") + "  ",
          onChompKeep,
          onComment
        });
      }
      static from(schema, obj, ctx) {
        const { replacer } = ctx;
        const seq = new this(schema);
        if (obj && Symbol.iterator in Object(obj)) {
          let i = 0;
          for (let it of obj) {
            if (typeof replacer === "function") {
              const key = obj instanceof Set ? it : String(i++);
              it = replacer.call(obj, key, it);
            }
            seq.items.push(createNode.createNode(it, void 0, ctx));
          }
        }
        return seq;
      }
    };
    function asItemIndex(key) {
      let idx = identity.isScalar(key) ? key.value : key;
      if (idx && typeof idx === "string")
        idx = Number(idx);
      return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
    }
    exports.YAMLSeq = YAMLSeq;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/common/seq.js
var require_seq = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/common/seq.js"(exports) {
    "use strict";
    var identity = require_identity();
    var YAMLSeq = require_YAMLSeq();
    var seq = {
      collection: "seq",
      default: true,
      nodeClass: YAMLSeq.YAMLSeq,
      tag: "tag:yaml.org,2002:seq",
      resolve(seq2, onError) {
        if (!identity.isSeq(seq2))
          onError("Expected a sequence for this tag");
        return seq2;
      },
      createNode: (schema, obj, ctx) => YAMLSeq.YAMLSeq.from(schema, obj, ctx)
    };
    exports.seq = seq;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/common/string.js
var require_string = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/common/string.js"(exports) {
    "use strict";
    var stringifyString = require_stringifyString();
    var string = {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str2) => str2,
      stringify(item, ctx, onComment, onChompKeep) {
        ctx = Object.assign({ actualString: true }, ctx);
        return stringifyString.stringifyString(item, ctx, onComment, onChompKeep);
      }
    };
    exports.string = string;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/common/null.js
var require_null = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/common/null.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var nullTag = {
      identify: (value) => value == null,
      createNode: () => new Scalar.Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^(?:~|[Nn]ull|NULL)?$/,
      resolve: () => new Scalar.Scalar(null),
      stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
    };
    exports.nullTag = nullTag;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/core/bool.js
var require_bool = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/core/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var boolTag = {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
      resolve: (str2) => new Scalar.Scalar(str2[0] === "t" || str2[0] === "T"),
      stringify({ source, value }, ctx) {
        if (source && boolTag.test.test(source)) {
          const sv = source[0] === "t" || source[0] === "T";
          if (value === sv)
            return source;
        }
        return value ? ctx.options.trueStr : ctx.options.falseStr;
      }
    };
    exports.boolTag = boolTag;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyNumber.js
var require_stringifyNumber = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyNumber.js"(exports) {
    "use strict";
    function stringifyNumber({ format, minFractionDigits, tag, value }) {
      if (typeof value === "bigint")
        return String(value);
      const num2 = typeof value === "number" ? value : Number(value);
      if (!isFinite(num2))
        return isNaN(num2) ? ".nan" : num2 < 0 ? "-.inf" : ".inf";
      let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
      if (!format && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
        let i = n.indexOf(".");
        if (i < 0) {
          i = n.length;
          n += ".";
        }
        let d = minFractionDigits - (n.length - i - 1);
        while (d-- > 0)
          n += "0";
      }
      return n;
    }
    exports.stringifyNumber = stringifyNumber;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/core/float.js
var require_float = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/core/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str2) => str2.slice(-3).toLowerCase() === "nan" ? NaN : str2[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
      resolve: (str2) => parseFloat(str2),
      stringify(node) {
        const num2 = Number(node.value);
        return isFinite(num2) ? num2.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
      resolve(str2) {
        const node = new Scalar.Scalar(parseFloat(str2));
        const dot = str2.indexOf(".");
        if (dot !== -1 && str2[str2.length - 1] === "0")
          node.minFractionDigits = str2.length - dot - 1;
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/core/int.js
var require_int = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/core/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    var intResolve = (str2, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str2) : parseInt(str2.substring(offset), radix);
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value) && value >= 0)
        return prefix + value.toString(radix);
      return stringifyNumber.stringifyNumber(node);
    }
    var intOct = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^0o[0-7]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 2, 8, opt),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/core/schema.js
var require_schema = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/core/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.boolTag,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float
    ];
    exports.schema = schema;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/json/schema.js
var require_schema2 = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/json/schema.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var map = require_map();
    var seq = require_seq();
    function intIdentify(value) {
      return typeof value === "bigint" || Number.isInteger(value);
    }
    var stringifyJSON = ({ value }) => JSON.stringify(value);
    var jsonScalars = [
      {
        identify: (value) => typeof value === "string",
        default: true,
        tag: "tag:yaml.org,2002:str",
        resolve: (str2) => str2,
        stringify: stringifyJSON
      },
      {
        identify: (value) => value == null,
        createNode: () => new Scalar.Scalar(null),
        default: true,
        tag: "tag:yaml.org,2002:null",
        test: /^null$/,
        resolve: () => null,
        stringify: stringifyJSON
      },
      {
        identify: (value) => typeof value === "boolean",
        default: true,
        tag: "tag:yaml.org,2002:bool",
        test: /^true$|^false$/,
        resolve: (str2) => str2 === "true",
        stringify: stringifyJSON
      },
      {
        identify: intIdentify,
        default: true,
        tag: "tag:yaml.org,2002:int",
        test: /^-?(?:0|[1-9][0-9]*)$/,
        resolve: (str2, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str2) : parseInt(str2, 10),
        stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
      },
      {
        identify: (value) => typeof value === "number",
        default: true,
        tag: "tag:yaml.org,2002:float",
        test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
        resolve: (str2) => parseFloat(str2),
        stringify: stringifyJSON
      }
    ];
    var jsonError = {
      default: true,
      tag: "",
      test: /^/,
      resolve(str2, onError) {
        onError(`Unresolved plain scalar ${JSON.stringify(str2)}`);
        return str2;
      }
    };
    var schema = [map.map, seq.seq].concat(jsonScalars, jsonError);
    exports.schema = schema;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/binary.js
var require_binary = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/binary.js"(exports) {
    "use strict";
    var node_buffer = __require("buffer");
    var Scalar = require_Scalar();
    var stringifyString = require_stringifyString();
    var binary = {
      identify: (value) => value instanceof Uint8Array,
      // Buffer inherits from Uint8Array
      default: false,
      tag: "tag:yaml.org,2002:binary",
      /**
       * Returns a Buffer in node and an Uint8Array in browsers
       *
       * To use the resulting buffer as an image, you'll want to do something like:
       *
       *   const blob = new Blob([buffer], { type: 'image/jpeg' })
       *   document.querySelector('#photo').src = URL.createObjectURL(blob)
       */
      resolve(src, onError) {
        if (typeof node_buffer.Buffer === "function") {
          return node_buffer.Buffer.from(src, "base64");
        } else if (typeof atob === "function") {
          const str2 = atob(src.replace(/[\n\r]/g, ""));
          const buffer = new Uint8Array(str2.length);
          for (let i = 0; i < str2.length; ++i)
            buffer[i] = str2.charCodeAt(i);
          return buffer;
        } else {
          onError("This environment does not support reading binary tags; either Buffer or atob is required");
          return src;
        }
      },
      stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
        if (!value)
          return "";
        const buf = value;
        let str2;
        if (typeof node_buffer.Buffer === "function") {
          str2 = buf instanceof node_buffer.Buffer ? buf.toString("base64") : node_buffer.Buffer.from(buf.buffer).toString("base64");
        } else if (typeof btoa === "function") {
          let s = "";
          for (let i = 0; i < buf.length; ++i)
            s += String.fromCharCode(buf[i]);
          str2 = btoa(s);
        } else {
          throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
        }
        type ?? (type = Scalar.Scalar.BLOCK_LITERAL);
        if (type !== Scalar.Scalar.QUOTE_DOUBLE) {
          const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
          const n = Math.ceil(str2.length / lineWidth);
          const lines = new Array(n);
          for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
            lines[i] = str2.substr(o, lineWidth);
          }
          str2 = lines.join(type === Scalar.Scalar.BLOCK_LITERAL ? "\n" : " ");
        }
        return stringifyString.stringifyString({ comment, type, value: str2 }, ctx, onComment, onChompKeep);
      }
    };
    exports.binary = binary;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/pairs.js
var require_pairs = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/pairs.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLSeq = require_YAMLSeq();
    function resolvePairs(seq, onError) {
      if (identity.isSeq(seq)) {
        for (let i = 0; i < seq.items.length; ++i) {
          let item = seq.items[i];
          if (identity.isPair(item))
            continue;
          else if (identity.isMap(item)) {
            if (item.items.length > 1)
              onError("Each pair must have its own sequence indicator");
            const pair = item.items[0] || new Pair.Pair(new Scalar.Scalar(null));
            if (item.commentBefore)
              pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
            if (item.comment) {
              const cn = pair.value ?? pair.key;
              cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
            }
            item = pair;
          }
          seq.items[i] = identity.isPair(item) ? item : new Pair.Pair(item);
        }
      } else
        onError("Expected a sequence for this tag");
      return seq;
    }
    function createPairs(schema, iterable, ctx) {
      const { replacer } = ctx;
      const pairs2 = new YAMLSeq.YAMLSeq(schema);
      pairs2.tag = "tag:yaml.org,2002:pairs";
      let i = 0;
      if (iterable && Symbol.iterator in Object(iterable))
        for (let it of iterable) {
          if (typeof replacer === "function")
            it = replacer.call(iterable, String(i++), it);
          let key, value;
          if (Array.isArray(it)) {
            if (it.length === 2) {
              key = it[0];
              value = it[1];
            } else
              throw new TypeError(`Expected [key, value] tuple: ${it}`);
          } else if (it && it instanceof Object) {
            const keys = Object.keys(it);
            if (keys.length === 1) {
              key = keys[0];
              value = it[key];
            } else {
              throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
            }
          } else {
            key = it;
          }
          pairs2.items.push(Pair.createPair(key, value, ctx));
        }
      return pairs2;
    }
    var pairs = {
      collection: "seq",
      default: false,
      tag: "tag:yaml.org,2002:pairs",
      resolve: resolvePairs,
      createNode: createPairs
    };
    exports.createPairs = createPairs;
    exports.pairs = pairs;
    exports.resolvePairs = resolvePairs;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/omap.js
var require_omap = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/omap.js"(exports) {
    "use strict";
    var identity = require_identity();
    var toJS = require_toJS();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var pairs = require_pairs();
    var YAMLOMap = class _YAMLOMap extends YAMLSeq.YAMLSeq {
      constructor() {
        super();
        this.add = YAMLMap.YAMLMap.prototype.add.bind(this);
        this.delete = YAMLMap.YAMLMap.prototype.delete.bind(this);
        this.get = YAMLMap.YAMLMap.prototype.get.bind(this);
        this.has = YAMLMap.YAMLMap.prototype.has.bind(this);
        this.set = YAMLMap.YAMLMap.prototype.set.bind(this);
        this.tag = _YAMLOMap.tag;
      }
      /**
       * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
       * but TypeScript won't allow widening the signature of a child method.
       */
      toJSON(_, ctx) {
        if (!ctx)
          return super.toJSON(_);
        const map = /* @__PURE__ */ new Map();
        if (ctx?.onCreate)
          ctx.onCreate(map);
        for (const pair of this.items) {
          let key, value;
          if (identity.isPair(pair)) {
            key = toJS.toJS(pair.key, "", ctx);
            value = toJS.toJS(pair.value, key, ctx);
          } else {
            key = toJS.toJS(pair, "", ctx);
          }
          if (map.has(key))
            throw new Error("Ordered maps must not include duplicate keys");
          map.set(key, value);
        }
        return map;
      }
      static from(schema, iterable, ctx) {
        const pairs$1 = pairs.createPairs(schema, iterable, ctx);
        const omap2 = new this();
        omap2.items = pairs$1.items;
        return omap2;
      }
    };
    YAMLOMap.tag = "tag:yaml.org,2002:omap";
    var omap = {
      collection: "seq",
      identify: (value) => value instanceof Map,
      nodeClass: YAMLOMap,
      default: false,
      tag: "tag:yaml.org,2002:omap",
      resolve(seq, onError) {
        const pairs$1 = pairs.resolvePairs(seq, onError);
        const seenKeys = [];
        for (const { key } of pairs$1.items) {
          if (identity.isScalar(key)) {
            if (seenKeys.includes(key.value)) {
              onError(`Ordered maps must not include duplicate keys: ${key.value}`);
            } else {
              seenKeys.push(key.value);
            }
          }
        }
        return Object.assign(new YAMLOMap(), pairs$1);
      },
      createNode: (schema, iterable, ctx) => YAMLOMap.from(schema, iterable, ctx)
    };
    exports.YAMLOMap = YAMLOMap;
    exports.omap = omap;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/bool.js
var require_bool2 = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/bool.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function boolStringify({ value, source }, ctx) {
      const boolObj = value ? trueTag : falseTag;
      if (source && boolObj.test.test(source))
        return source;
      return value ? ctx.options.trueStr : ctx.options.falseStr;
    }
    var trueTag = {
      identify: (value) => value === true,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
      resolve: () => new Scalar.Scalar(true),
      stringify: boolStringify
    };
    var falseTag = {
      identify: (value) => value === false,
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
      resolve: () => new Scalar.Scalar(false),
      stringify: boolStringify
    };
    exports.falseTag = falseTag;
    exports.trueTag = trueTag;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/float.js
var require_float2 = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/float.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var stringifyNumber = require_stringifyNumber();
    var floatNaN = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
      resolve: (str2) => str2.slice(-3).toLowerCase() === "nan" ? NaN : str2[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
      stringify: stringifyNumber.stringifyNumber
    };
    var floatExp = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "EXP",
      test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
      resolve: (str2) => parseFloat(str2.replace(/_/g, "")),
      stringify(node) {
        const num2 = Number(node.value);
        return isFinite(num2) ? num2.toExponential() : stringifyNumber.stringifyNumber(node);
      }
    };
    var float = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
      resolve(str2) {
        const node = new Scalar.Scalar(parseFloat(str2.replace(/_/g, "")));
        const dot = str2.indexOf(".");
        if (dot !== -1) {
          const f = str2.substring(dot + 1).replace(/_/g, "");
          if (f[f.length - 1] === "0")
            node.minFractionDigits = f.length;
        }
        return node;
      },
      stringify: stringifyNumber.stringifyNumber
    };
    exports.float = float;
    exports.floatExp = floatExp;
    exports.floatNaN = floatNaN;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/int.js
var require_int2 = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/int.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
    function intResolve(str2, offset, radix, { intAsBigInt }) {
      const sign = str2[0];
      if (sign === "-" || sign === "+")
        offset += 1;
      str2 = str2.substring(offset).replace(/_/g, "");
      if (intAsBigInt) {
        switch (radix) {
          case 2:
            str2 = `0b${str2}`;
            break;
          case 8:
            str2 = `0o${str2}`;
            break;
          case 16:
            str2 = `0x${str2}`;
            break;
        }
        const n2 = BigInt(str2);
        return sign === "-" ? BigInt(-1) * n2 : n2;
      }
      const n = parseInt(str2, radix);
      return sign === "-" ? -1 * n : n;
    }
    function intStringify(node, radix, prefix) {
      const { value } = node;
      if (intIdentify(value)) {
        const str2 = value.toString(radix);
        return value < 0 ? "-" + prefix + str2.substr(1) : prefix + str2;
      }
      return stringifyNumber.stringifyNumber(node);
    }
    var intBin = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "BIN",
      test: /^[-+]?0b[0-1_]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 2, 2, opt),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 1, 8, opt),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 0, 10, opt),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str2, _onError, opt) => intResolve(str2, 2, 16, opt),
      stringify: (node) => intStringify(node, 16, "0x")
    };
    exports.int = int;
    exports.intBin = intBin;
    exports.intHex = intHex;
    exports.intOct = intOct;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/set.js
var require_set = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/set.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSet = class _YAMLSet extends YAMLMap.YAMLMap {
      constructor(schema) {
        super(schema);
        this.tag = _YAMLSet.tag;
      }
      add(key) {
        let pair;
        if (identity.isPair(key))
          pair = key;
        else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
          pair = new Pair.Pair(key.key, null);
        else
          pair = new Pair.Pair(key, null);
        const prev = YAMLMap.findPair(this.items, pair.key);
        if (!prev)
          this.items.push(pair);
      }
      /**
       * If `keepPair` is `true`, returns the Pair matching `key`.
       * Otherwise, returns the value of that Pair's key.
       */
      get(key, keepPair) {
        const pair = YAMLMap.findPair(this.items, key);
        return !keepPair && identity.isPair(pair) ? identity.isScalar(pair.key) ? pair.key.value : pair.key : pair;
      }
      set(key, value) {
        if (typeof value !== "boolean")
          throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
        const prev = YAMLMap.findPair(this.items, key);
        if (prev && !value) {
          this.items.splice(this.items.indexOf(prev), 1);
        } else if (!prev && value) {
          this.items.push(new Pair.Pair(key));
        }
      }
      toJSON(_, ctx) {
        return super.toJSON(_, ctx, Set);
      }
      toString(ctx, onComment, onChompKeep) {
        if (!ctx)
          return JSON.stringify(this);
        if (this.hasAllNullValues(true))
          return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
        else
          throw new Error("Set items must all have null values");
      }
      static from(schema, iterable, ctx) {
        const { replacer } = ctx;
        const set2 = new this(schema);
        if (iterable && Symbol.iterator in Object(iterable))
          for (let value of iterable) {
            if (typeof replacer === "function")
              value = replacer.call(iterable, value, value);
            set2.items.push(Pair.createPair(value, null, ctx));
          }
        return set2;
      }
    };
    YAMLSet.tag = "tag:yaml.org,2002:set";
    var set = {
      collection: "map",
      identify: (value) => value instanceof Set,
      nodeClass: YAMLSet,
      default: false,
      tag: "tag:yaml.org,2002:set",
      createNode: (schema, iterable, ctx) => YAMLSet.from(schema, iterable, ctx),
      resolve(map, onError) {
        if (identity.isMap(map)) {
          if (map.hasAllNullValues(true))
            return Object.assign(new YAMLSet(), map);
          else
            onError("Set items must all have null values");
        } else
          onError("Expected a mapping for this tag");
        return map;
      }
    };
    exports.YAMLSet = YAMLSet;
    exports.set = set;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/timestamp.js
var require_timestamp = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/timestamp.js"(exports) {
    "use strict";
    var stringifyNumber = require_stringifyNumber();
    function parseSexagesimal(str2, asBigInt) {
      const sign = str2[0];
      const parts = sign === "-" || sign === "+" ? str2.substring(1) : str2;
      const num2 = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num2(60) + num2(p), num2(0));
      return sign === "-" ? num2(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num2 = (n) => n;
      if (typeof value === "bigint")
        num2 = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num2(-1);
      }
      const _60 = num2(60);
      const parts = [value % _60];
      if (value < 60) {
        parts.unshift(0);
      } else {
        value = (value - parts[0]) / _60;
        parts.unshift(value % _60);
        if (value >= 60) {
          value = (value - parts[0]) / _60;
          parts.unshift(value);
        }
      }
      return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
    }
    var intTime = {
      identify: (value) => typeof value === "bigint" || Number.isInteger(value),
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
      resolve: (str2, _onError, { intAsBigInt }) => parseSexagesimal(str2, intAsBigInt),
      stringify: stringifySexagesimal
    };
    var floatTime = {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      format: "TIME",
      test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
      resolve: (str2) => parseSexagesimal(str2, false),
      stringify: stringifySexagesimal
    };
    var timestamp = {
      identify: (value) => value instanceof Date,
      default: true,
      tag: "tag:yaml.org,2002:timestamp",
      // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
      // may be omitted altogether, resulting in a date format. In such a case, the time part is
      // assumed to be 00:00:00Z (start of day, UTC).
      test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
      resolve(str2) {
        const match = str2.match(timestamp.test);
        if (!match)
          throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
        const [, year, month, day, hour, minute, second] = match.map(Number);
        const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
        let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
        const tz = match[8];
        if (tz && tz !== "Z") {
          let d = parseSexagesimal(tz, false);
          if (Math.abs(d) < 30)
            d *= 60;
          date -= 6e4 * d;
        }
        return new Date(date);
      },
      stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
    };
    exports.floatTime = floatTime;
    exports.intTime = intTime;
    exports.timestamp = timestamp;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/schema.js
var require_schema3 = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/yaml-1.1/schema.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var binary = require_binary();
    var bool = require_bool2();
    var float = require_float2();
    var int = require_int2();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var set = require_set();
    var timestamp = require_timestamp();
    var schema = [
      map.map,
      seq.seq,
      string.string,
      _null.nullTag,
      bool.trueTag,
      bool.falseTag,
      int.intBin,
      int.intOct,
      int.int,
      int.intHex,
      float.floatNaN,
      float.floatExp,
      float.float,
      binary.binary,
      merge.merge,
      omap.omap,
      pairs.pairs,
      set.set,
      timestamp.intTime,
      timestamp.floatTime,
      timestamp.timestamp
    ];
    exports.schema = schema;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/tags.js
var require_tags = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/tags.js"(exports) {
    "use strict";
    var map = require_map();
    var _null = require_null();
    var seq = require_seq();
    var string = require_string();
    var bool = require_bool();
    var float = require_float();
    var int = require_int();
    var schema = require_schema();
    var schema$1 = require_schema2();
    var binary = require_binary();
    var merge = require_merge();
    var omap = require_omap();
    var pairs = require_pairs();
    var schema$2 = require_schema3();
    var set = require_set();
    var timestamp = require_timestamp();
    var schemas = /* @__PURE__ */ new Map([
      ["core", schema.schema],
      ["failsafe", [map.map, seq.seq, string.string]],
      ["json", schema$1.schema],
      ["yaml11", schema$2.schema],
      ["yaml-1.1", schema$2.schema]
    ]);
    var tagsByName = {
      binary: binary.binary,
      bool: bool.boolTag,
      float: float.float,
      floatExp: float.floatExp,
      floatNaN: float.floatNaN,
      floatTime: timestamp.floatTime,
      int: int.int,
      intHex: int.intHex,
      intOct: int.intOct,
      intTime: timestamp.intTime,
      map: map.map,
      merge: merge.merge,
      null: _null.nullTag,
      omap: omap.omap,
      pairs: pairs.pairs,
      seq: seq.seq,
      set: set.set,
      timestamp: timestamp.timestamp
    };
    var coreKnownTags = {
      "tag:yaml.org,2002:binary": binary.binary,
      "tag:yaml.org,2002:merge": merge.merge,
      "tag:yaml.org,2002:omap": omap.omap,
      "tag:yaml.org,2002:pairs": pairs.pairs,
      "tag:yaml.org,2002:set": set.set,
      "tag:yaml.org,2002:timestamp": timestamp.timestamp
    };
    function getTags(customTags, schemaName, addMergeTag) {
      const schemaTags = schemas.get(schemaName);
      if (schemaTags && !customTags) {
        return addMergeTag && !schemaTags.includes(merge.merge) ? schemaTags.concat(merge.merge) : schemaTags.slice();
      }
      let tags = schemaTags;
      if (!tags) {
        if (Array.isArray(customTags))
          tags = [];
        else {
          const keys = Array.from(schemas.keys()).filter((key) => key !== "yaml11").map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
        }
      }
      if (Array.isArray(customTags)) {
        for (const tag of customTags)
          tags = tags.concat(tag);
      } else if (typeof customTags === "function") {
        tags = customTags(tags.slice());
      }
      if (addMergeTag)
        tags = tags.concat(merge.merge);
      return tags.reduce((tags2, tag) => {
        const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
        if (!tagObj) {
          const tagName = JSON.stringify(tag);
          const keys = Object.keys(tagsByName).map((key) => JSON.stringify(key)).join(", ");
          throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
        }
        if (!tags2.includes(tagObj))
          tags2.push(tagObj);
        return tags2;
      }, []);
    }
    exports.coreKnownTags = coreKnownTags;
    exports.getTags = getTags;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/Schema.js
var require_Schema = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/schema/Schema.js"(exports) {
    "use strict";
    var identity = require_identity();
    var map = require_map();
    var seq = require_seq();
    var string = require_string();
    var tags = require_tags();
    var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    var Schema = class _Schema {
      constructor({ compat, customTags, merge, resolveKnownTags, schema, sortMapEntries, toStringDefaults }) {
        this.compat = Array.isArray(compat) ? tags.getTags(compat, "compat") : compat ? tags.getTags(null, compat) : null;
        this.name = typeof schema === "string" && schema || "core";
        this.knownTags = resolveKnownTags ? tags.coreKnownTags : {};
        this.tags = tags.getTags(customTags, this.name, merge);
        this.toStringOptions = toStringDefaults ?? null;
        Object.defineProperty(this, identity.MAP, { value: map.map });
        Object.defineProperty(this, identity.SCALAR, { value: string.string });
        Object.defineProperty(this, identity.SEQ, { value: seq.seq });
        this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
      }
      clone() {
        const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
        copy.tags = this.tags.slice();
        return copy;
      }
    };
    exports.Schema = Schema;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyDocument.js
var require_stringifyDocument = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/stringify/stringifyDocument.js"(exports) {
    "use strict";
    var identity = require_identity();
    var stringify = require_stringify();
    var stringifyComment = require_stringifyComment();
    function stringifyDocument(doc, options) {
      const lines = [];
      let hasDirectives = options.directives === true;
      if (options.directives !== false && doc.directives) {
        const dir = doc.directives.toString(doc);
        if (dir) {
          lines.push(dir);
          hasDirectives = true;
        } else if (doc.directives.docStart)
          hasDirectives = true;
      }
      if (hasDirectives)
        lines.push("---");
      const ctx = stringify.createStringifyContext(doc, options);
      const { commentString } = ctx.options;
      if (doc.commentBefore) {
        if (lines.length !== 1)
          lines.unshift("");
        const cs = commentString(doc.commentBefore);
        lines.unshift(stringifyComment.indentComment(cs, ""));
      }
      let chompKeep = false;
      let contentComment = null;
      if (doc.contents) {
        if (identity.isNode(doc.contents)) {
          if (doc.contents.spaceBefore && hasDirectives)
            lines.push("");
          if (doc.contents.commentBefore) {
            const cs = commentString(doc.contents.commentBefore);
            lines.push(stringifyComment.indentComment(cs, ""));
          }
          ctx.forceBlockIndent = !!doc.comment;
          contentComment = doc.contents.comment;
        }
        const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
        let body = stringify.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body += stringifyComment.lineComment(body, "", commentString(contentComment));
        if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
          lines[lines.length - 1] = `--- ${body}`;
        } else
          lines.push(body);
      } else {
        lines.push(stringify.stringify(doc.contents, ctx));
      }
      if (doc.directives?.docEnd) {
        if (doc.comment) {
          const cs = commentString(doc.comment);
          if (cs.includes("\n")) {
            lines.push("...");
            lines.push(stringifyComment.indentComment(cs, ""));
          } else {
            lines.push(`... ${cs}`);
          }
        } else {
          lines.push("...");
        }
      } else {
        let dc = doc.comment;
        if (dc && chompKeep)
          dc = dc.replace(/^\n+/, "");
        if (dc) {
          if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
            lines.push("");
          lines.push(stringifyComment.indentComment(commentString(dc), ""));
        }
      }
      return lines.join("\n") + "\n";
    }
    exports.stringifyDocument = stringifyDocument;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/doc/Document.js
var require_Document = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/doc/Document.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var Collection = require_Collection();
    var identity = require_identity();
    var Pair = require_Pair();
    var toJS = require_toJS();
    var Schema = require_Schema();
    var stringifyDocument = require_stringifyDocument();
    var anchors = require_anchors();
    var applyReviver = require_applyReviver();
    var createNode = require_createNode();
    var directives = require_directives();
    var Document = class _Document {
      constructor(value, replacer, options) {
        this.commentBefore = null;
        this.comment = null;
        this.errors = [];
        this.warnings = [];
        Object.defineProperty(this, identity.NODE_TYPE, { value: identity.DOC });
        let _replacer = null;
        if (typeof replacer === "function" || Array.isArray(replacer)) {
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const opt = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt;
        let { version } = opt;
        if (options?._directives) {
          this.directives = options._directives.atDocument();
          if (this.directives.yaml.explicit)
            version = this.directives.yaml.version;
        } else
          this.directives = new directives.Directives({ version });
        this.setSchema(version, options);
        this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
      }
      /**
       * Create a deep copy of this Document and its contents.
       *
       * Custom Node values that inherit from `Object` still refer to their original instances.
       */
      clone() {
        const copy = Object.create(_Document.prototype, {
          [identity.NODE_TYPE]: { value: identity.DOC }
        });
        copy.commentBefore = this.commentBefore;
        copy.comment = this.comment;
        copy.errors = this.errors.slice();
        copy.warnings = this.warnings.slice();
        copy.options = Object.assign({}, this.options);
        if (this.directives)
          copy.directives = this.directives.clone();
        copy.schema = this.schema.clone();
        copy.contents = identity.isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
        if (this.range)
          copy.range = this.range.slice();
        return copy;
      }
      /** Adds a value to the document. */
      add(value) {
        if (assertCollection(this.contents))
          this.contents.add(value);
      }
      /** Adds a value to the document. */
      addIn(path, value) {
        if (assertCollection(this.contents))
          this.contents.addIn(path, value);
      }
      /**
       * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
       *
       * If `node` already has an anchor, `name` is ignored.
       * Otherwise, the `node.anchor` value will be set to `name`,
       * or if an anchor with that name is already present in the document,
       * `name` will be used as a prefix for a new unique anchor.
       * If `name` is undefined, the generated anchor will use 'a' as a prefix.
       */
      createAlias(node, name) {
        if (!node.anchor) {
          const prev = anchors.anchorNames(this);
          node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          !name || prev.has(name) ? anchors.findNewAnchor(name || "a", prev) : name;
        }
        return new Alias.Alias(node.anchor);
      }
      createNode(value, replacer, options) {
        let _replacer = void 0;
        if (typeof replacer === "function") {
          value = replacer.call({ "": value }, "", value);
          _replacer = replacer;
        } else if (Array.isArray(replacer)) {
          const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
          const asStr = replacer.filter(keyToStr).map(String);
          if (asStr.length > 0)
            replacer = replacer.concat(asStr);
          _replacer = replacer;
        } else if (options === void 0 && replacer) {
          options = replacer;
          replacer = void 0;
        }
        const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
        const { onAnchor, setAnchors, sourceObjects } = anchors.createNodeAnchors(
          this,
          // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
          anchorPrefix || "a"
        );
        const ctx = {
          aliasDuplicateObjects: aliasDuplicateObjects ?? true,
          keepUndefined: keepUndefined ?? false,
          onAnchor,
          onTagObj,
          replacer: _replacer,
          schema: this.schema,
          sourceObjects
        };
        const node = createNode.createNode(value, tag, ctx);
        if (flow && identity.isCollection(node))
          node.flow = true;
        setAnchors();
        return node;
      }
      /**
       * Convert a key and a value into a `Pair` using the current schema,
       * recursively wrapping all values as `Scalar` or `Collection` nodes.
       */
      createPair(key, value, options = {}) {
        const k = this.createNode(key, null, options);
        const v = this.createNode(value, null, options);
        return new Pair.Pair(k, v);
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      delete(key) {
        return assertCollection(this.contents) ? this.contents.delete(key) : false;
      }
      /**
       * Removes a value from the document.
       * @returns `true` if the item was found and removed.
       */
      deleteIn(path) {
        if (Collection.isEmptyPath(path)) {
          if (this.contents == null)
            return false;
          this.contents = null;
          return true;
        }
        return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
      }
      /**
       * Returns item at `key`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      get(key, keepScalar) {
        return identity.isCollection(this.contents) ? this.contents.get(key, keepScalar) : void 0;
      }
      /**
       * Returns item at `path`, or `undefined` if not found. By default unwraps
       * scalar values from their surrounding node; to disable set `keepScalar` to
       * `true` (collections are always returned intact).
       */
      getIn(path, keepScalar) {
        if (Collection.isEmptyPath(path))
          return !keepScalar && identity.isScalar(this.contents) ? this.contents.value : this.contents;
        return identity.isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
      }
      /**
       * Checks if the document includes a value with the key `key`.
       */
      has(key) {
        return identity.isCollection(this.contents) ? this.contents.has(key) : false;
      }
      /**
       * Checks if the document includes a value at `path`.
       */
      hasIn(path) {
        if (Collection.isEmptyPath(path))
          return this.contents !== void 0;
        return identity.isCollection(this.contents) ? this.contents.hasIn(path) : false;
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      set(key, value) {
        if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, [key], value);
        } else if (assertCollection(this.contents)) {
          this.contents.set(key, value);
        }
      }
      /**
       * Sets a value in this document. For `!!set`, `value` needs to be a
       * boolean to add/remove the item from the set.
       */
      setIn(path, value) {
        if (Collection.isEmptyPath(path)) {
          this.contents = value;
        } else if (this.contents == null) {
          this.contents = Collection.collectionFromPath(this.schema, Array.from(path), value);
        } else if (assertCollection(this.contents)) {
          this.contents.setIn(path, value);
        }
      }
      /**
       * Change the YAML version and schema used by the document.
       * A `null` version disables support for directives, explicit tags, anchors, and aliases.
       * It also requires the `schema` option to be given as a `Schema` instance value.
       *
       * Overrides all previously set schema options.
       */
      setSchema(version, options = {}) {
        if (typeof version === "number")
          version = String(version);
        let opt;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt)
          this.schema = new Schema.Schema(Object.assign(opt, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json: json3, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json3,
          mapAsMap: mapAsMap === true,
          mapKeyWarned: false,
          maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
        };
        const res = toJS.toJS(this.contents, jsonArg ?? "", ctx);
        if (typeof onAnchor === "function")
          for (const { count: count2, res: res2 } of ctx.anchors.values())
            onAnchor(res2, count2);
        return typeof reviver === "function" ? applyReviver.applyReviver(reviver, { "": res }, "", res) : res;
      }
      /**
       * A JSON representation of the document `contents`.
       *
       * @param jsonArg Used by `JSON.stringify` to indicate the array index or
       *   property name.
       */
      toJSON(jsonArg, onAnchor) {
        return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
      }
      /** A YAML representation of the document. */
      toString(options = {}) {
        if (this.errors.length > 0)
          throw new Error("Document with errors cannot be stringified");
        if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
          const s = JSON.stringify(options.indent);
          throw new Error(`"indent" option must be a positive integer, not ${s}`);
        }
        return stringifyDocument.stringifyDocument(this, options);
      }
    };
    function assertCollection(contents) {
      if (identity.isCollection(contents))
        return true;
      throw new Error("Expected a YAML collection as document contents");
    }
    exports.Document = Document;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/errors.js
var require_errors = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/errors.js"(exports) {
    "use strict";
    var YAMLError = class extends Error {
      constructor(name, pos, code, message) {
        super();
        this.name = name;
        this.code = code;
        this.message = message;
        this.pos = pos;
      }
    };
    var YAMLParseError = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLParseError", pos, code, message);
      }
    };
    var YAMLWarning = class extends YAMLError {
      constructor(pos, code, message) {
        super("YAMLWarning", pos, code, message);
      }
    };
    var prettifyError = (src, lc) => (error) => {
      if (error.pos[0] === -1)
        return;
      error.linePos = error.pos.map((pos) => lc.linePos(pos));
      const { line: line2, col } = error.linePos[0];
      error.message += ` at line ${line2}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line2 - 1], lc.lineStarts[line2]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line2 > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line2 - 2], lc.lineStarts[line2 - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count2 = 1;
        const end = error.linePos[1];
        if (end?.line === line2 && end.col > col) {
          count2 = Math.max(1, Math.min(end.col - col, 80 - ci));
        }
        const pointer = " ".repeat(ci) + "^".repeat(count2);
        error.message += `:

${lineStr}
${pointer}
`;
      }
    };
    exports.YAMLError = YAMLError;
    exports.YAMLParseError = YAMLParseError;
    exports.YAMLWarning = YAMLWarning;
    exports.prettifyError = prettifyError;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-props.js
var require_resolve_props = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-props.js"(exports) {
    "use strict";
    function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
      let spaceBefore = false;
      let atNewline = startOnNewline;
      let hasSpace = startOnNewline;
      let comment = "";
      let commentSep = "";
      let hasNewline = false;
      let reqSpace = false;
      let tab = null;
      let anchor2 = null;
      let tag = null;
      let newlineAfterProp = null;
      let comma = null;
      let found = null;
      let start2 = null;
      for (const token of tokens) {
        if (reqSpace) {
          if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
            onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
          reqSpace = false;
        }
        if (tab) {
          if (atNewline && token.type !== "comment" && token.type !== "newline") {
            onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
          }
          tab = null;
        }
        switch (token.type) {
          case "space":
            if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
              tab = token;
            }
            hasSpace = true;
            break;
          case "comment": {
            if (!hasSpace)
              onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
            const cb = token.source.substring(1) || " ";
            if (!comment)
              comment = cb;
            else
              comment += commentSep + cb;
            commentSep = "";
            atNewline = false;
            break;
          }
          case "newline":
            if (atNewline) {
              if (comment)
                comment += token.source;
              else if (!found || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor2 || tag)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor2)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor2 = token;
            start2 ?? (start2 = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          case "tag": {
            if (tag)
              onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
            tag = token;
            start2 ?? (start2 = token.offset);
            atNewline = false;
            hasSpace = false;
            reqSpace = true;
            break;
          }
          case indicator:
            if (anchor2 || tag)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found = token;
            atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
            hasSpace = false;
            break;
          case "comma":
            if (flow) {
              if (comma)
                onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
              comma = token;
              atNewline = false;
              hasSpace = false;
              break;
            }
          // else fallthrough
          default:
            onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
            atNewline = false;
            hasSpace = false;
        }
      }
      const last = tokens[tokens.length - 1];
      const end = last ? last.offset + last.source.length : offset;
      if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
        onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      }
      if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      return {
        comma,
        found,
        spaceBefore,
        comment,
        hasNewline,
        anchor: anchor2,
        tag,
        newlineAfterProp,
        end,
        start: start2 ?? end
      };
    }
    exports.resolveProps = resolveProps;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/util-contains-newline.js
var require_util_contains_newline = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/util-contains-newline.js"(exports) {
    "use strict";
    function containsNewline(key) {
      if (!key)
        return null;
      switch (key.type) {
        case "alias":
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          if (key.source.includes("\n"))
            return true;
          if (key.end) {
            for (const st of key.end)
              if (st.type === "newline")
                return true;
          }
          return false;
        case "flow-collection":
          for (const it of key.items) {
            for (const st of it.start)
              if (st.type === "newline")
                return true;
            if (it.sep) {
              for (const st of it.sep)
                if (st.type === "newline")
                  return true;
            }
            if (containsNewline(it.key) || containsNewline(it.value))
              return true;
          }
          return false;
        default:
          return true;
      }
    }
    exports.containsNewline = containsNewline;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/util-flow-indent-check.js
var require_util_flow_indent_check = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/util-flow-indent-check.js"(exports) {
    "use strict";
    var utilContainsNewline = require_util_contains_newline();
    function flowIndentCheck(indent, fc, onError) {
      if (fc?.type === "flow-collection") {
        const end = fc.end[0];
        if (end.indent === indent && (end.source === "]" || end.source === "}") && utilContainsNewline.containsNewline(fc)) {
          const msg = "Flow end indicator should be more indented than parent";
          onError(end, "BAD_INDENT", msg, true);
        }
      }
    }
    exports.flowIndentCheck = flowIndentCheck;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/util-map-includes.js
var require_util_map_includes = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/util-map-includes.js"(exports) {
    "use strict";
    var identity = require_identity();
    function mapIncludes(ctx, items, search) {
      const { uniqueKeys } = ctx.options;
      if (uniqueKeys === false)
        return false;
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || identity.isScalar(a) && identity.isScalar(b) && a.value === b.value;
      return items.some((pair) => isEqual(pair.key, search));
    }
    exports.mapIncludes = mapIncludes;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-block-map.js
var require_resolve_block_map = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-block-map.js"(exports) {
    "use strict";
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    var utilMapIncludes = require_util_map_includes();
    var startColMsg = "All mapping items must start at the same column";
    function resolveBlockMap({ composeNode, composeEmptyNode }, ctx, bm, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLMap.YAMLMap;
      const map = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      let offset = bm.offset;
      let commentEnd = null;
      for (const collItem of bm.items) {
        const { start: start2, key, sep, value } = collItem;
        const keyProps = resolveProps.resolveProps(start2, {
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: bm.indent,
          startOnNewline: true
        });
        const implicitKey = !keyProps.found;
        if (implicitKey) {
          if (key) {
            if (key.type === "block-seq")
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
            else if ("indent" in key && key.indent !== bm.indent)
              onError(offset, "BAD_INDENT", startColMsg);
          }
          if (!keyProps.anchor && !keyProps.tag && !sep) {
            commentEnd = keyProps.end;
            if (keyProps.comment) {
              if (map.comment)
                map.comment += "\n" + keyProps.comment;
              else
                map.comment = keyProps.comment;
            }
            continue;
          }
          if (keyProps.newlineAfterProp || utilContainsNewline.containsNewline(key)) {
            onError(key ?? start2[start2.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
          }
        } else if (keyProps.found?.indent !== bm.indent) {
          onError(offset, "BAD_INDENT", startColMsg);
        }
        ctx.atKey = true;
        const keyStart = keyProps.end;
        const keyNode = key ? composeNode(ctx, key, keyProps, onError) : composeEmptyNode(ctx, keyStart, start2, null, keyProps, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bm.indent, key, onError);
        ctx.atKey = false;
        if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        const valueProps = resolveProps.resolveProps(sep ?? [], {
          indicator: "map-value-ind",
          next: value,
          offset: keyNode.range[2],
          onError,
          parentIndent: bm.indent,
          startOnNewline: !key || key.type === "block-scalar"
        });
        offset = valueProps.end;
        if (valueProps.found) {
          if (implicitKey) {
            if (value?.type === "block-map" && !valueProps.hasNewline)
              onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
            if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
              onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : composeEmptyNode(ctx, offset, sep, null, valueProps, onError);
          if (ctx.schema.compat)
            utilFlowIndentCheck.flowIndentCheck(bm.indent, value, onError);
          offset = valueNode.range[2];
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        } else {
          if (implicitKey)
            onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
          if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          map.items.push(pair);
        }
      }
      if (commentEnd && commentEnd < offset)
        onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
      map.range = [bm.offset, offset, commentEnd ?? offset];
      return map;
    }
    exports.resolveBlockMap = resolveBlockMap;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-block-seq.js
var require_resolve_block_seq = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-block-seq.js"(exports) {
    "use strict";
    var YAMLSeq = require_YAMLSeq();
    var resolveProps = require_resolve_props();
    var utilFlowIndentCheck = require_util_flow_indent_check();
    function resolveBlockSeq({ composeNode, composeEmptyNode }, ctx, bs, onError, tag) {
      const NodeClass = tag?.nodeClass ?? YAMLSeq.YAMLSeq;
      const seq = new NodeClass(ctx.schema);
      if (ctx.atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = bs.offset;
      let commentEnd = null;
      for (const { start: start2, value } of bs.items) {
        const props = resolveProps.resolveProps(start2, {
          indicator: "seq-item-ind",
          next: value,
          offset,
          onError,
          parentIndent: bs.indent,
          startOnNewline: true
        });
        if (!props.found) {
          if (props.anchor || props.tag || value) {
            if (value?.type === "block-seq")
              onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
            else
              onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
          } else {
            commentEnd = props.end;
            if (props.comment)
              seq.comment = props.comment;
            continue;
          }
        }
        const node = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start2, null, props, onError);
        if (ctx.schema.compat)
          utilFlowIndentCheck.flowIndentCheck(bs.indent, value, onError);
        offset = node.range[2];
        seq.items.push(node);
      }
      seq.range = [bs.offset, offset, commentEnd ?? offset];
      return seq;
    }
    exports.resolveBlockSeq = resolveBlockSeq;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-end.js
var require_resolve_end = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-end.js"(exports) {
    "use strict";
    function resolveEnd(end, offset, reqSpace, onError) {
      let comment = "";
      if (end) {
        let hasSpace = false;
        let sep = "";
        for (const token of end) {
          const { source, type } = token;
          switch (type) {
            case "space":
              hasSpace = true;
              break;
            case "comment": {
              if (reqSpace && !hasSpace)
                onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
              const cb = source.substring(1) || " ";
              if (!comment)
                comment = cb;
              else
                comment += sep + cb;
              sep = "";
              break;
            }
            case "newline":
              if (comment)
                sep += source;
              hasSpace = true;
              break;
            default:
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
          }
          offset += source.length;
        }
      }
      return { comment, offset };
    }
    exports.resolveEnd = resolveEnd;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-flow-collection.js
var require_resolve_flow_collection = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-flow-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Pair = require_Pair();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    var utilContainsNewline = require_util_contains_newline();
    var utilMapIncludes = require_util_map_includes();
    var blockMsg = "Block collections are not allowed within flow collections";
    var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
    function resolveFlowCollection({ composeNode, composeEmptyNode }, ctx, fc, onError, tag) {
      const isMap = fc.start.source === "{";
      const fcName = isMap ? "flow map" : "flow sequence";
      const NodeClass = tag?.nodeClass ?? (isMap ? YAMLMap.YAMLMap : YAMLSeq.YAMLSeq);
      const coll = new NodeClass(ctx.schema);
      coll.flow = true;
      const atRoot = ctx.atRoot;
      if (atRoot)
        ctx.atRoot = false;
      if (ctx.atKey)
        ctx.atKey = false;
      let offset = fc.offset + fc.start.source.length;
      for (let i = 0; i < fc.items.length; ++i) {
        const collItem = fc.items[i];
        const { start: start2, key, sep, value } = collItem;
        const props = resolveProps.resolveProps(start2, {
          flow: fcName,
          indicator: "explicit-key-ind",
          next: key ?? sep?.[0],
          offset,
          onError,
          parentIndent: fc.indent,
          startOnNewline: false
        });
        if (!props.found) {
          if (!props.anchor && !props.tag && !sep && !value) {
            if (i === 0 && props.comma)
              onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
            else if (i < fc.items.length - 1)
              onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
            if (props.comment) {
              if (coll.comment)
                coll.comment += "\n" + props.comment;
              else
                coll.comment = props.comment;
            }
            offset = props.end;
            continue;
          }
          if (!isMap && ctx.options.strict && utilContainsNewline.containsNewline(key))
            onError(
              key,
              // checked by containsNewline()
              "MULTILINE_IMPLICIT_KEY",
              "Implicit keys of flow sequence pairs need to be on a single line"
            );
        }
        if (i === 0) {
          if (props.comma)
            onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        } else {
          if (!props.comma)
            onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
          if (props.comment) {
            let prevItemComment = "";
            loop: for (const st of start2) {
              switch (st.type) {
                case "comma":
                case "space":
                  break;
                case "comment":
                  prevItemComment = st.source.substring(1);
                  break loop;
                default:
                  break loop;
              }
            }
            if (prevItemComment) {
              let prev = coll.items[coll.items.length - 1];
              if (identity.isPair(prev))
                prev = prev.value ?? prev.key;
              if (prev.comment)
                prev.comment += "\n" + prevItemComment;
              else
                prev.comment = prevItemComment;
              props.comment = props.comment.substring(prevItemComment.length + 1);
            }
          }
        }
        if (!isMap && !sep && !props.found) {
          const valueNode = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, sep, null, props, onError);
          coll.items.push(valueNode);
          offset = valueNode.range[2];
          if (isBlock(value))
            onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
        } else {
          ctx.atKey = true;
          const keyStart = props.end;
          const keyNode = key ? composeNode(ctx, key, props, onError) : composeEmptyNode(ctx, keyStart, start2, null, props, onError);
          if (isBlock(key))
            onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
          ctx.atKey = false;
          const valueProps = resolveProps.resolveProps(sep ?? [], {
            flow: fcName,
            indicator: "map-value-ind",
            next: value,
            offset: keyNode.range[2],
            onError,
            parentIndent: fc.indent,
            startOnNewline: false
          });
          if (valueProps.found) {
            if (!isMap && !props.found && ctx.options.strict) {
              if (sep)
                for (const st of sep) {
                  if (st === valueProps.found)
                    break;
                  if (st.type === "newline") {
                    onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                    break;
                  }
                }
              if (props.start < valueProps.found.offset - 1024)
                onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
            }
          } else if (value) {
            if ("source" in value && value.source?.[0] === ":")
              onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
            else
              onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
          }
          const valueNode = value ? composeNode(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode(ctx, valueProps.end, sep, null, valueProps, onError) : null;
          if (valueNode) {
            if (isBlock(value))
              onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
          } else if (valueProps.comment) {
            if (keyNode.comment)
              keyNode.comment += "\n" + valueProps.comment;
            else
              keyNode.comment = valueProps.comment;
          }
          const pair = new Pair.Pair(keyNode, valueNode);
          if (ctx.options.keepSourceTokens)
            pair.srcToken = collItem;
          if (isMap) {
            const map = coll;
            if (utilMapIncludes.mapIncludes(ctx, map.items, keyNode))
              onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
            map.items.push(pair);
          } else {
            const map = new YAMLMap.YAMLMap(ctx.schema);
            map.flow = true;
            map.items.push(pair);
            const endRange = (valueNode ?? keyNode).range;
            map.range = [keyNode.range[0], endRange[1], endRange[2]];
            coll.items.push(map);
          }
          offset = valueNode ? valueNode.range[2] : valueProps.end;
        }
      }
      const expectedEnd = isMap ? "}" : "]";
      const [ce, ...ee] = fc.end;
      let cePos = offset;
      if (ce?.source === expectedEnd)
        cePos = ce.offset + ce.source.length;
      else {
        const name = fcName[0].toUpperCase() + fcName.substring(1);
        const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
        onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
        if (ce && ce.source.length !== 1)
          ee.unshift(ce);
      }
      if (ee.length > 0) {
        const end = resolveEnd.resolveEnd(ee, cePos, ctx.options.strict, onError);
        if (end.comment) {
          if (coll.comment)
            coll.comment += "\n" + end.comment;
          else
            coll.comment = end.comment;
        }
        coll.range = [fc.offset, cePos, end.offset];
      } else {
        coll.range = [fc.offset, cePos, cePos];
      }
      return coll;
    }
    exports.resolveFlowCollection = resolveFlowCollection;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/compose-collection.js
var require_compose_collection = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/compose-collection.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var resolveBlockMap = require_resolve_block_map();
    var resolveBlockSeq = require_resolve_block_seq();
    var resolveFlowCollection = require_resolve_flow_collection();
    function resolveCollection(CN, ctx, token, onError, tagName, tag) {
      const coll = token.type === "block-map" ? resolveBlockMap.resolveBlockMap(CN, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq.resolveBlockSeq(CN, ctx, token, onError, tag) : resolveFlowCollection.resolveFlowCollection(CN, ctx, token, onError, tag);
      const Coll = coll.constructor;
      if (tagName === "!" || tagName === Coll.tagName) {
        coll.tag = Coll.tagName;
        return coll;
      }
      if (tagName)
        coll.tag = tagName;
      return coll;
    }
    function composeCollection(CN, ctx, token, props, onError) {
      const tagToken = props.tag;
      const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
      if (token.type === "block-seq") {
        const { anchor: anchor2, newlineAfterProp: nl } = props;
        const lastProp = anchor2 && tagToken ? anchor2.offset > tagToken.offset ? anchor2 : tagToken : anchor2 ?? tagToken;
        if (lastProp && (!nl || nl.offset < lastProp.offset)) {
          const message = "Missing newline after block sequence props";
          onError(lastProp, "MISSING_CHAR", message);
        }
      }
      const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
      if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.YAMLSeq.tagName && expType === "seq") {
        return resolveCollection(CN, ctx, token, onError, tagName);
      }
      let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
      if (!tag) {
        const kt = ctx.schema.knownTags[tagName];
        if (kt?.collection === expType) {
          ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
          tag = kt;
        } else {
          if (kt) {
            onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
          } else {
            onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
          }
          return resolveCollection(CN, ctx, token, onError, tagName);
        }
      }
      const coll = resolveCollection(CN, ctx, token, onError, tagName, tag);
      const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
      const node = identity.isNode(res) ? res : new Scalar.Scalar(res);
      node.range = coll.range;
      node.tag = tagName;
      if (tag?.format)
        node.format = tag.format;
      return node;
    }
    exports.composeCollection = composeCollection;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-block-scalar.js
var require_resolve_block_scalar = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-block-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    function resolveBlockScalar(ctx, scalar2, onError) {
      const start2 = scalar2.offset;
      const header = parseBlockScalarHeader(scalar2, ctx.options.strict, onError);
      if (!header)
        return { value: "", type: null, comment: "", range: [start2, start2, start2] };
      const type = header.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines = scalar2.source ? splitLines(scalar2.source) : [];
      let chompStart = lines.length;
      for (let i = lines.length - 1; i >= 0; --i) {
        const content = lines[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
        let end2 = start2 + header.length;
        if (scalar2.source)
          end2 += scalar2.source.length;
        return { value: value2, type, comment: header.comment, range: [start2, end2, end2] };
      }
      let trimIndent = scalar2.indent + header.indent;
      let offset = scalar2.offset + header.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines[i];
        if (content === "" || content === "\r") {
          if (header.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message);
          }
          if (header.indent === 0)
            trimIndent = indent.length;
          contentStart = i;
          if (trimIndent === 0 && !ctx.atRoot) {
            const message = "Block scalar values in collections must be indented";
            onError(offset, "BAD_INDENT", message);
          }
          break;
        }
        offset += indent.length + content.length + 1;
      }
      for (let i = lines.length - 1; i >= chompStart; --i) {
        if (lines[i][0].length > trimIndent)
          chompStart = i + 1;
      }
      let value = "";
      let sep = "";
      let prevMoreIndented = false;
      for (let i = 0; i < contentStart; ++i)
        value += lines[i][0].slice(trimIndent) + "\n";
      for (let i = contentStart; i < chompStart; ++i) {
        let [indent, content] = lines[i];
        offset += indent.length + content.length + 1;
        const crlf = content[content.length - 1] === "\r";
        if (crlf)
          content = content.slice(0, -1);
        if (content && indent.length < trimIndent) {
          const src = header.indent ? "explicit indentation indicator" : "first line";
          const message = `Block scalar lines must not be less indented than their ${src}`;
          onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
          indent = "";
        }
        if (type === Scalar.Scalar.BLOCK_LITERAL) {
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
        } else if (indent.length > trimIndent || content[0] === "	") {
          if (sep === " ")
            sep = "\n";
          else if (!prevMoreIndented && sep === "\n")
            sep = "\n\n";
          value += sep + indent.slice(trimIndent) + content;
          sep = "\n";
          prevMoreIndented = true;
        } else if (content === "") {
          if (sep === "\n")
            value += "\n";
          else
            sep = "\n";
        } else {
          value += sep + content;
          sep = " ";
          prevMoreIndented = false;
        }
      }
      switch (header.chomp) {
        case "-":
          break;
        case "+":
          for (let i = chompStart; i < lines.length; ++i)
            value += "\n" + lines[i][0].slice(trimIndent);
          if (value[value.length - 1] !== "\n")
            value += "\n";
          break;
        default:
          value += "\n";
      }
      const end = start2 + header.length + scalar2.source.length;
      return { value, type, comment: header.comment, range: [start2, end, end] };
    }
    function parseBlockScalarHeader({ offset, props }, strict, onError) {
      if (props[0].type !== "block-scalar-header") {
        onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
        return null;
      }
      const { source } = props[0];
      const mode = source[0];
      let indent = 0;
      let chomp = "";
      let error = -1;
      for (let i = 1; i < source.length; ++i) {
        const ch = source[i];
        if (!chomp && (ch === "-" || ch === "+"))
          chomp = ch;
        else {
          const n = Number(ch);
          if (!indent && n)
            indent = n;
          else if (error === -1)
            error = offset + i;
        }
      }
      if (error !== -1)
        onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
      let hasSpace = false;
      let comment = "";
      let length = source.length;
      for (let i = 1; i < props.length; ++i) {
        const token = props[i];
        switch (token.type) {
          case "space":
            hasSpace = true;
          // fallthrough
          case "newline":
            length += token.source.length;
            break;
          case "comment":
            if (strict && !hasSpace) {
              const message = "Comments must be separated from other tokens by white space characters";
              onError(token, "MISSING_CHAR", message);
            }
            length += token.source.length;
            comment = token.source.substring(1);
            break;
          case "error":
            onError(token, "UNEXPECTED_TOKEN", token.message);
            length += token.source.length;
            break;
          /* istanbul ignore next should not happen */
          default: {
            const message = `Unexpected token in block scalar header: ${token.type}`;
            onError(token, "UNEXPECTED_TOKEN", message);
            const ts = token.source;
            if (ts && typeof ts === "string")
              length += ts.length;
          }
        }
      }
      return { mode, indent, chomp, comment, length };
    }
    function splitLines(source) {
      const split = source.split(/\n( *)/);
      const first2 = split[0];
      const m = first2.match(/^( *)/);
      const line0 = m?.[1] ? [m[1], first2.slice(m[1].length)] : ["", first2];
      const lines = [line0];
      for (let i = 1; i < split.length; i += 2)
        lines.push([split[i], split[i + 1]]);
      return lines;
    }
    exports.resolveBlockScalar = resolveBlockScalar;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-flow-scalar.js
var require_resolve_flow_scalar = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/resolve-flow-scalar.js"(exports) {
    "use strict";
    var Scalar = require_Scalar();
    var resolveEnd = require_resolve_end();
    function resolveFlowScalar(scalar2, strict, onError) {
      const { offset, type, source, end } = scalar2;
      let _type;
      let value;
      const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
      switch (type) {
        case "scalar":
          _type = Scalar.Scalar.PLAIN;
          value = plainValue(source, _onError);
          break;
        case "single-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_SINGLE;
          value = singleQuotedValue(source, _onError);
          break;
        case "double-quoted-scalar":
          _type = Scalar.Scalar.QUOTE_DOUBLE;
          value = doubleQuotedValue(source, _onError);
          break;
        /* istanbul ignore next should not happen */
        default:
          onError(scalar2, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
          return {
            value: "",
            type: null,
            comment: "",
            range: [offset, offset + source.length, offset + source.length]
          };
      }
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, strict, onError);
      return {
        value,
        type: _type,
        comment: re.comment,
        range: [offset, valueEnd, re.offset]
      };
    }
    function plainValue(source, onError) {
      let badChar = "";
      switch (source[0]) {
        /* istanbul ignore next should not happen */
        case "	":
          badChar = "a tab character";
          break;
        case ",":
          badChar = "flow indicator character ,";
          break;
        case "%":
          badChar = "directive indicator character %";
          break;
        case "|":
        case ">": {
          badChar = `block scalar indicator ${source[0]}`;
          break;
        }
        case "@":
        case "`": {
          badChar = `reserved character ${source[0]}`;
          break;
        }
      }
      if (badChar)
        onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
      return foldLines(source);
    }
    function singleQuotedValue(source, onError) {
      if (source[source.length - 1] !== "'" || source.length === 1)
        onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
      return foldLines(source.slice(1, -1)).replace(/''/g, "'");
    }
    function foldLines(source) {
      let first2, line2;
      try {
        first2 = new RegExp("(.*?)(?<![ 	])[ 	]*\r?\n", "sy");
        line2 = new RegExp("[ 	]*(.*?)(?:(?<![ 	])[ 	]*)?\r?\n", "sy");
      } catch {
        first2 = /(.*?)[ \t]*\r?\n/sy;
        line2 = /[ \t]*(.*?)[ \t]*\r?\n/sy;
      }
      let match = first2.exec(source);
      if (!match)
        return source;
      let res = match[1];
      let sep = " ";
      let pos = first2.lastIndex;
      line2.lastIndex = pos;
      while (match = line2.exec(source)) {
        if (match[1] === "") {
          if (sep === "\n")
            res += sep;
          else
            sep = "\n";
        } else {
          res += sep + match[1];
          sep = " ";
        }
        pos = line2.lastIndex;
      }
      const last = /[ \t]*(.*)/sy;
      last.lastIndex = pos;
      match = last.exec(source);
      return res + sep + (match?.[1] ?? "");
    }
    function doubleQuotedValue(source, onError) {
      let res = "";
      for (let i = 1; i < source.length - 1; ++i) {
        const ch = source[i];
        if (ch === "\r" && source[i + 1] === "\n")
          continue;
        if (ch === "\n") {
          const { fold, offset } = foldNewline(source, i);
          res += fold;
          i = offset;
        } else if (ch === "\\") {
          let next = source[++i];
          const cc = escapeCodes[next];
          if (cc)
            res += cc;
          else if (next === "\n") {
            next = source[i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "\r" && source[i + 1] === "\n") {
            next = source[++i + 1];
            while (next === " " || next === "	")
              next = source[++i + 1];
          } else if (next === "x" || next === "u" || next === "U") {
            const length = next === "x" ? 2 : next === "u" ? 4 : 8;
            res += parseCharCode(source, i + 1, length, onError);
            i += length;
          } else {
            const raw = source.substr(i - 1, 2);
            onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
            res += raw;
          }
        } else if (ch === " " || ch === "	") {
          const wsStart = i;
          let next = source[i + 1];
          while (next === " " || next === "	")
            next = source[++i + 1];
          if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
            res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
        } else {
          res += ch;
        }
      }
      if (source[source.length - 1] !== '"' || source.length === 1)
        onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
      return res;
    }
    function foldNewline(source, offset) {
      let fold = "";
      let ch = source[offset + 1];
      while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
        if (ch === "\r" && source[offset + 2] !== "\n")
          break;
        if (ch === "\n")
          fold += "\n";
        offset += 1;
        ch = source[offset + 1];
      }
      if (!fold)
        fold = " ";
      return { fold, offset };
    }
    var escapeCodes = {
      "0": "\0",
      // null character
      a: "\x07",
      // bell character
      b: "\b",
      // backspace
      e: "\x1B",
      // escape character
      f: "\f",
      // form feed
      n: "\n",
      // line feed
      r: "\r",
      // carriage return
      t: "	",
      // horizontal tab
      v: "\v",
      // vertical tab
      N: "\x85",
      // Unicode next line
      _: "\xA0",
      // Unicode non-breaking space
      L: "\u2028",
      // Unicode line separator
      P: "\u2029",
      // Unicode paragraph separator
      " ": " ",
      '"': '"',
      "/": "/",
      "\\": "\\",
      "	": "	"
    };
    function parseCharCode(source, offset, length, onError) {
      const cc = source.substr(offset, length);
      const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
      const code = ok ? parseInt(cc, 16) : NaN;
      try {
        return String.fromCodePoint(code);
      } catch {
        const raw = source.substr(offset - 2, length + 2);
        onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        return raw;
      }
    }
    exports.resolveFlowScalar = resolveFlowScalar;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/compose-scalar.js
var require_compose_scalar = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/compose-scalar.js"(exports) {
    "use strict";
    var identity = require_identity();
    var Scalar = require_Scalar();
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    function composeScalar(ctx, token, tagToken, onError) {
      const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar.resolveBlockScalar(ctx, token, onError) : resolveFlowScalar.resolveFlowScalar(token, ctx.options.strict, onError);
      const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
      let tag;
      if (ctx.options.stringKeys && ctx.atKey) {
        tag = ctx.schema[identity.SCALAR];
      } else if (tagName)
        tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
      else if (token.type === "scalar")
        tag = findScalarTagByTest(ctx, value, token, onError);
      else
        tag = ctx.schema[identity.SCALAR];
      let scalar2;
      try {
        const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar2 = identity.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar2 = new Scalar.Scalar(value);
      }
      scalar2.range = range;
      scalar2.source = value;
      if (type)
        scalar2.type = type;
      if (tagName)
        scalar2.tag = tagName;
      if (tag.format)
        scalar2.format = tag.format;
      if (comment)
        scalar2.comment = comment;
      return scalar2;
    }
    function findScalarTagByName(schema, value, tagName, tagToken, onError) {
      if (tagName === "!")
        return schema[identity.SCALAR];
      const matchWithTest = [];
      for (const tag of schema.tags) {
        if (!tag.collection && tag.tag === tagName) {
          if (tag.default && tag.test)
            matchWithTest.push(tag);
          else
            return tag;
        }
      }
      for (const tag of matchWithTest)
        if (tag.test?.test(value))
          return tag;
      const kt = schema.knownTags[tagName];
      if (kt && !kt.collection) {
        schema.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
        return kt;
      }
      onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
      return schema[identity.SCALAR];
    }
    function findScalarTagByTest({ atKey, directives, schema }, value, token, onError) {
      const tag = schema.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema[identity.SCALAR];
      if (schema.compat) {
        const compat = schema.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema[identity.SCALAR];
        if (tag.tag !== compat.tag) {
          const ts = directives.tagString(tag.tag);
          const cs = directives.tagString(compat.tag);
          const msg = `Value may be parsed as either ${ts} or ${cs}`;
          onError(token, "TAG_RESOLVE_FAILED", msg, true);
        }
      }
      return tag;
    }
    exports.composeScalar = composeScalar;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/util-empty-scalar-position.js
var require_util_empty_scalar_position = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/util-empty-scalar-position.js"(exports) {
    "use strict";
    function emptyScalarPosition(offset, before, pos) {
      if (before) {
        pos ?? (pos = before.length);
        for (let i = pos - 1; i >= 0; --i) {
          let st = before[i];
          switch (st.type) {
            case "space":
            case "comment":
            case "newline":
              offset -= st.source.length;
              continue;
          }
          st = before[++i];
          while (st?.type === "space") {
            offset += st.source.length;
            st = before[++i];
          }
          break;
        }
      }
      return offset;
    }
    exports.emptyScalarPosition = emptyScalarPosition;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/compose-node.js
var require_compose_node = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/compose-node.js"(exports) {
    "use strict";
    var Alias = require_Alias();
    var identity = require_identity();
    var composeCollection = require_compose_collection();
    var composeScalar = require_compose_scalar();
    var resolveEnd = require_resolve_end();
    var utilEmptyScalarPosition = require_util_empty_scalar_position();
    var CN = { composeNode, composeEmptyNode };
    function composeNode(ctx, token, props, onError) {
      const atKey = ctx.atKey;
      const { spaceBefore, comment, anchor: anchor2, tag } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor2 || tag)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag, onError);
          if (anchor2)
            node.anchor = anchor2.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor2)
              node.anchor = anchor2.source.substring(1);
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            onError(token, "RESOURCE_EXHAUSTION", message);
          }
          break;
        default: {
          const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
          onError(token, "UNEXPECTED_TOKEN", message);
          isSrcToken = false;
        }
      }
      node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
      if (anchor2 && node.anchor === "")
        onError(anchor2, "BAD_ALIAS", "Anchor cannot be an empty string");
      if (atKey && ctx.options.stringKeys && (!identity.isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
        const msg = "With stringKeys, all keys must be strings";
        onError(tag ?? token, "NON_STRING_KEY", msg);
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        if (token.type === "scalar" && token.source === "")
          node.comment = comment;
        else
          node.commentBefore = comment;
      }
      if (ctx.options.keepSourceTokens && isSrcToken)
        node.srcToken = token;
      return node;
    }
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor: anchor2, tag, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag, onError);
      if (anchor2) {
        node.anchor = anchor2.source.substring(1);
        if (node.anchor === "")
          onError(anchor2, "BAD_ALIAS", "Anchor cannot be an empty string");
      }
      if (spaceBefore)
        node.spaceBefore = true;
      if (comment) {
        node.comment = comment;
        node.range[2] = end;
      }
      return node;
    }
    function composeAlias({ options }, { offset, source, end }, onError) {
      const alias = new Alias.Alias(source.substring(1));
      if (alias.source === "")
        onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
      if (alias.source.endsWith(":"))
        onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
      const valueEnd = offset + source.length;
      const re = resolveEnd.resolveEnd(end, valueEnd, options.strict, onError);
      alias.range = [offset, valueEnd, re.offset];
      if (re.comment)
        alias.comment = re.comment;
      return alias;
    }
    exports.composeEmptyNode = composeEmptyNode;
    exports.composeNode = composeNode;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/compose-doc.js
var require_compose_doc = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/compose-doc.js"(exports) {
    "use strict";
    var Document = require_Document();
    var composeNode = require_compose_node();
    var resolveEnd = require_resolve_end();
    var resolveProps = require_resolve_props();
    function composeDoc(options, directives, { offset, start: start2, value, end }, onError) {
      const opts = Object.assign({ _directives: directives }, options);
      const doc = new Document.Document(void 0, opts);
      const ctx = {
        atKey: false,
        atRoot: true,
        directives: doc.directives,
        options: doc.options,
        schema: doc.schema
      };
      const props = resolveProps.resolveProps(start2, {
        indicator: "doc-start",
        next: value ?? end?.[0],
        offset,
        onError,
        parentIndent: 0,
        startOnNewline: true
      });
      if (props.found) {
        doc.directives.docStart = true;
        if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
          onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
      }
      doc.contents = value ? composeNode.composeNode(ctx, value, props, onError) : composeNode.composeEmptyNode(ctx, props.end, start2, null, props, onError);
      const contentEnd = doc.contents.range[2];
      const re = resolveEnd.resolveEnd(end, contentEnd, false, onError);
      if (re.comment)
        doc.comment = re.comment;
      doc.range = [offset, contentEnd, re.offset];
      return doc;
    }
    exports.composeDoc = composeDoc;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/composer.js
var require_composer = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/compose/composer.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var directives = require_directives();
    var Document = require_Document();
    var errors = require_errors();
    var identity = require_identity();
    var composeDoc = require_compose_doc();
    var resolveEnd = require_resolve_end();
    function getErrorPos(src) {
      if (typeof src === "number")
        return [src, src + 1];
      if (Array.isArray(src))
        return src.length === 2 ? src : [src[0], src[1]];
      const { offset, source } = src;
      return [offset, offset + (typeof source === "string" ? source.length : 1)];
    }
    function parsePrelude(prelude) {
      let comment = "";
      let atComment = false;
      let afterEmptyLine = false;
      for (let i = 0; i < prelude.length; ++i) {
        const source = prelude[i];
        switch (source[0]) {
          case "#":
            comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
            atComment = true;
            afterEmptyLine = false;
            break;
          case "%":
            if (prelude[i + 1]?.[0] !== "#")
              i += 1;
            atComment = false;
            break;
          default:
            if (!atComment)
              afterEmptyLine = true;
            atComment = false;
        }
      }
      return { comment, afterEmptyLine };
    }
    var Composer = class {
      constructor(options = {}) {
        this.doc = null;
        this.atDirectives = false;
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
        this.onError = (source, code, message, warning) => {
          const pos = getErrorPos(source);
          if (warning)
            this.warnings.push(new errors.YAMLWarning(pos, code, message));
          else
            this.errors.push(new errors.YAMLParseError(pos, code, message));
        };
        this.directives = new directives.Directives({ version: options.version || "1.2" });
        this.options = options;
      }
      decorate(doc, afterDoc) {
        const { comment, afterEmptyLine } = parsePrelude(this.prelude);
        if (comment) {
          const dc = doc.contents;
          if (afterDoc) {
            doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
          } else if (afterEmptyLine || doc.directives.docStart || !dc) {
            doc.commentBefore = comment;
          } else if (identity.isCollection(dc) && !dc.flow && dc.items.length > 0) {
            let it = dc.items[0];
            if (identity.isPair(it))
              it = it.key;
            const cb = it.commentBefore;
            it.commentBefore = cb ? `${comment}
${cb}` : comment;
          } else {
            const cb = dc.commentBefore;
            dc.commentBefore = cb ? `${comment}
${cb}` : comment;
          }
        }
        if (afterDoc) {
          for (let i = 0; i < this.errors.length; ++i)
            doc.errors.push(this.errors[i]);
          for (let i = 0; i < this.warnings.length; ++i)
            doc.warnings.push(this.warnings[i]);
        } else {
          doc.errors = this.errors;
          doc.warnings = this.warnings;
        }
        this.prelude = [];
        this.errors = [];
        this.warnings = [];
      }
      /**
       * Current stream status information.
       *
       * Mostly useful at the end of input for an empty stream.
       */
      streamInfo() {
        return {
          comment: parsePrelude(this.prelude).comment,
          directives: this.directives,
          errors: this.errors,
          warnings: this.warnings
        };
      }
      /**
       * Compose tokens into documents.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *compose(tokens, forceDoc = false, endOffset = -1) {
        for (const token of tokens)
          yield* this.next(token);
        yield* this.end(forceDoc, endOffset);
      }
      /** Advance the composer by one CST token. */
      *next(token) {
        if (node_process.env.LOG_STREAM)
          console.dir(token, { depth: null });
        switch (token.type) {
          case "directive":
            this.directives.add(token.source, (offset, message, warning) => {
              const pos = getErrorPos(token);
              pos[0] += offset;
              this.onError(pos, "BAD_DIRECTIVE", message, warning);
            });
            this.prelude.push(token.source);
            this.atDirectives = true;
            break;
          case "document": {
            const doc = composeDoc.composeDoc(this.options, this.directives, token, this.onError);
            if (this.atDirectives && !doc.directives.docStart)
              this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
            this.decorate(doc, false);
            if (this.doc)
              yield this.doc;
            this.doc = doc;
            this.atDirectives = false;
            break;
          }
          case "byte-order-mark":
          case "space":
            break;
          case "comment":
          case "newline":
            this.prelude.push(token.source);
            break;
          case "error": {
            const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
            const error = new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
            if (this.atDirectives || !this.doc)
              this.errors.push(error);
            else
              this.doc.errors.push(error);
            break;
          }
          case "doc-end": {
            if (!this.doc) {
              const msg = "Unexpected doc-end without preceding document";
              this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
              break;
            }
            this.doc.directives.docEnd = true;
            const end = resolveEnd.resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
            this.decorate(this.doc, true);
            if (end.comment) {
              const dc = this.doc.comment;
              this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
            }
            this.doc.range[2] = end.offset;
            break;
          }
          default:
            this.errors.push(new errors.YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
        }
      }
      /**
       * Call at end of input to yield any remaining document.
       *
       * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
       * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
       */
      *end(forceDoc = false, endOffset = -1) {
        if (this.doc) {
          this.decorate(this.doc, true);
          yield this.doc;
          this.doc = null;
        } else if (forceDoc) {
          const opts = Object.assign({ _directives: this.directives }, this.options);
          const doc = new Document.Document(void 0, opts);
          if (this.atDirectives)
            this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
          doc.range = [0, endOffset, endOffset];
          this.decorate(doc, false);
          yield doc;
        }
      }
    };
    exports.Composer = Composer;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/cst-scalar.js
var require_cst_scalar = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/cst-scalar.js"(exports) {
    "use strict";
    var resolveBlockScalar = require_resolve_block_scalar();
    var resolveFlowScalar = require_resolve_flow_scalar();
    var errors = require_errors();
    var stringifyString = require_stringifyString();
    function resolveAsScalar(token, strict = true, onError) {
      if (token) {
        const _onError = (pos, code, message) => {
          const offset = typeof pos === "number" ? pos : Array.isArray(pos) ? pos[0] : pos.offset;
          if (onError)
            onError(offset, code, message);
          else
            throw new errors.YAMLParseError([offset, offset + 1], code, message);
        };
        switch (token.type) {
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return resolveFlowScalar.resolveFlowScalar(token, strict, _onError);
          case "block-scalar":
            return resolveBlockScalar.resolveBlockScalar({ options: { strict } }, token, _onError);
        }
      }
      return null;
    }
    function createScalarToken(value, context) {
      const { implicitKey = false, indent, inFlow = false, offset = -1, type = "PLAIN" } = context;
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey,
        indent: indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      const end = context.end ?? [
        { type: "newline", offset: -1, indent, source: "\n" }
      ];
      switch (source[0]) {
        case "|":
        case ">": {
          const he = source.indexOf("\n");
          const head = source.substring(0, he);
          const body = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body };
        }
        case '"':
          return { type: "double-quoted-scalar", offset, indent, source, end };
        case "'":
          return { type: "single-quoted-scalar", offset, indent, source, end };
        default:
          return { type: "scalar", offset, indent, source, end };
      }
    }
    function setScalarValue(token, value, context = {}) {
      let { afterKey = false, implicitKey = false, inFlow = false, type } = context;
      let indent = "indent" in token ? token.indent : null;
      if (afterKey && typeof indent === "number")
        indent += 2;
      if (!type)
        switch (token.type) {
          case "single-quoted-scalar":
            type = "QUOTE_SINGLE";
            break;
          case "double-quoted-scalar":
            type = "QUOTE_DOUBLE";
            break;
          case "block-scalar": {
            const header = token.props[0];
            if (header.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
            break;
          }
          default:
            type = "PLAIN";
        }
      const source = stringifyString.stringifyString({ type, value }, {
        implicitKey: implicitKey || indent === null,
        indent: indent !== null && indent > 0 ? " ".repeat(indent) : "",
        inFlow,
        options: { blockQuote: true, lineWidth: -1 }
      });
      switch (source[0]) {
        case "|":
        case ">":
          setBlockScalarValue(token, source);
          break;
        case '"':
          setFlowScalarValue(token, source, "double-quoted-scalar");
          break;
        case "'":
          setFlowScalarValue(token, source, "single-quoted-scalar");
          break;
        default:
          setFlowScalarValue(token, source, "scalar");
      }
    }
    function setBlockScalarValue(token, source) {
      const he = source.indexOf("\n");
      const head = source.substring(0, he);
      const body = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header = token.props[0];
        if (header.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header.source = head;
        token.source = body;
      } else {
        const { offset } = token;
        const indent = "indent" in token ? token.indent : -1;
        const props = [
          { type: "block-scalar-header", offset, indent, source: head }
        ];
        if (!addEndtoBlockProps(props, "end" in token ? token.end : void 0))
          props.push({ type: "newline", offset: -1, indent, source: "\n" });
        for (const key of Object.keys(token))
          if (key !== "type" && key !== "offset")
            delete token[key];
        Object.assign(token, { type: "block-scalar", indent, props, source: body });
      }
    }
    function addEndtoBlockProps(props, end) {
      if (end)
        for (const st of end)
          switch (st.type) {
            case "space":
            case "comment":
              props.push(st);
              break;
            case "newline":
              props.push(st);
              return true;
          }
      return false;
    }
    function setFlowScalarValue(token, source, type) {
      switch (token.type) {
        case "scalar":
        case "double-quoted-scalar":
        case "single-quoted-scalar":
          token.type = type;
          token.source = source;
          break;
        case "block-scalar": {
          const end = token.props.slice(1);
          let oa = source.length;
          if (token.props[0].type === "block-scalar-header")
            oa -= token.props[0].source.length;
          for (const tok of end)
            tok.offset += oa;
          delete token.props;
          Object.assign(token, { type, source, end });
          break;
        }
        case "block-map":
        case "block-seq": {
          const offset = token.offset + source.length;
          const nl = { type: "newline", offset, indent: token.indent, source: "\n" };
          delete token.items;
          Object.assign(token, { type, source, end: [nl] });
          break;
        }
        default: {
          const indent = "indent" in token ? token.indent : -1;
          const end = "end" in token && Array.isArray(token.end) ? token.end.filter((st) => st.type === "space" || st.type === "comment" || st.type === "newline") : [];
          for (const key of Object.keys(token))
            if (key !== "type" && key !== "offset")
              delete token[key];
          Object.assign(token, { type, indent, source, end });
        }
      }
    }
    exports.createScalarToken = createScalarToken;
    exports.resolveAsScalar = resolveAsScalar;
    exports.setScalarValue = setScalarValue;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/cst-stringify.js
var require_cst_stringify = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/cst-stringify.js"(exports) {
    "use strict";
    var stringify = (cst) => "type" in cst ? stringifyToken(cst) : stringifyItem(cst);
    function stringifyToken(token) {
      switch (token.type) {
        case "block-scalar": {
          let res = "";
          for (const tok of token.props)
            res += stringifyToken(tok);
          return res + token.source;
        }
        case "block-map":
        case "block-seq": {
          let res = "";
          for (const item of token.items)
            res += stringifyItem(item);
          return res;
        }
        case "flow-collection": {
          let res = token.start.source;
          for (const item of token.items)
            res += stringifyItem(item);
          for (const st of token.end)
            res += st.source;
          return res;
        }
        case "document": {
          let res = stringifyItem(token);
          if (token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
        default: {
          let res = token.source;
          if ("end" in token && token.end)
            for (const st of token.end)
              res += st.source;
          return res;
        }
      }
    }
    function stringifyItem({ start: start2, key, sep, value }) {
      let res = "";
      for (const st of start2)
        res += st.source;
      if (key)
        res += stringifyToken(key);
      if (sep)
        for (const st of sep)
          res += st.source;
      if (value)
        res += stringifyToken(value);
      return res;
    }
    exports.stringify = stringify;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/cst-visit.js
var require_cst_visit = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/cst-visit.js"(exports) {
    "use strict";
    var BREAK = /* @__PURE__ */ Symbol("break visit");
    var SKIP = /* @__PURE__ */ Symbol("skip children");
    var REMOVE = /* @__PURE__ */ Symbol("remove item");
    function visit2(cst, visitor) {
      if ("type" in cst && cst.type === "document")
        cst = { start: cst.start, value: cst.value };
      _visit(Object.freeze([]), cst, visitor);
    }
    visit2.BREAK = BREAK;
    visit2.SKIP = SKIP;
    visit2.REMOVE = REMOVE;
    visit2.itemAtPath = (cst, path) => {
      let item = cst;
      for (const [field, index2] of path) {
        const tok = item?.[field];
        if (tok && "items" in tok) {
          item = tok.items[index2];
        } else
          return void 0;
      }
      return item;
    };
    visit2.parentCollection = (cst, path) => {
      const parent = visit2.itemAtPath(cst, path.slice(0, -1));
      const field = path[path.length - 1][0];
      const coll = parent?.[field];
      if (coll && "items" in coll)
        return coll;
      throw new Error("Parent collection not found");
    };
    function _visit(path, item, visitor) {
      let ctrl = visitor(item, path);
      if (typeof ctrl === "symbol")
        return ctrl;
      for (const field of ["key", "value"]) {
        const token = item[field];
        if (token && "items" in token) {
          for (let i = 0; i < token.items.length; ++i) {
            const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
            if (typeof ci === "number")
              i = ci - 1;
            else if (ci === BREAK)
              return BREAK;
            else if (ci === REMOVE) {
              token.items.splice(i, 1);
              i -= 1;
            }
          }
          if (typeof ctrl === "function" && field === "key")
            ctrl = ctrl(item, path);
        }
      }
      return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
    }
    exports.visit = visit2;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/cst.js
var require_cst = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/cst.js"(exports) {
    "use strict";
    var cstScalar = require_cst_scalar();
    var cstStringify = require_cst_stringify();
    var cstVisit = require_cst_visit();
    var BOM = "\uFEFF";
    var DOCUMENT = "";
    var FLOW_END = "";
    var SCALAR = "";
    var isCollection = (token) => !!token && "items" in token;
    var isScalar = (token) => !!token && (token.type === "scalar" || token.type === "single-quoted-scalar" || token.type === "double-quoted-scalar" || token.type === "block-scalar");
    function prettyToken(token) {
      switch (token) {
        case BOM:
          return "<BOM>";
        case DOCUMENT:
          return "<DOC>";
        case FLOW_END:
          return "<FLOW_END>";
        case SCALAR:
          return "<SCALAR>";
        default:
          return JSON.stringify(token);
      }
    }
    function tokenType(source) {
      switch (source) {
        case BOM:
          return "byte-order-mark";
        case DOCUMENT:
          return "doc-mode";
        case FLOW_END:
          return "flow-error-end";
        case SCALAR:
          return "scalar";
        case "---":
          return "doc-start";
        case "...":
          return "doc-end";
        case "":
        case "\n":
        case "\r\n":
          return "newline";
        case "-":
          return "seq-item-ind";
        case "?":
          return "explicit-key-ind";
        case ":":
          return "map-value-ind";
        case "{":
          return "flow-map-start";
        case "}":
          return "flow-map-end";
        case "[":
          return "flow-seq-start";
        case "]":
          return "flow-seq-end";
        case ",":
          return "comma";
      }
      switch (source[0]) {
        case " ":
        case "	":
          return "space";
        case "#":
          return "comment";
        case "%":
          return "directive-line";
        case "*":
          return "alias";
        case "&":
          return "anchor";
        case "!":
          return "tag";
        case "'":
          return "single-quoted-scalar";
        case '"':
          return "double-quoted-scalar";
        case "|":
        case ">":
          return "block-scalar-header";
      }
      return null;
    }
    exports.createScalarToken = cstScalar.createScalarToken;
    exports.resolveAsScalar = cstScalar.resolveAsScalar;
    exports.setScalarValue = cstScalar.setScalarValue;
    exports.stringify = cstStringify.stringify;
    exports.visit = cstVisit.visit;
    exports.BOM = BOM;
    exports.DOCUMENT = DOCUMENT;
    exports.FLOW_END = FLOW_END;
    exports.SCALAR = SCALAR;
    exports.isCollection = isCollection;
    exports.isScalar = isScalar;
    exports.prettyToken = prettyToken;
    exports.tokenType = tokenType;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/lexer.js
var require_lexer = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/lexer.js"(exports) {
    "use strict";
    var cst = require_cst();
    function isEmpty(ch) {
      switch (ch) {
        case void 0:
        case " ":
        case "\n":
        case "\r":
        case "	":
          return true;
        default:
          return false;
      }
    }
    var hexDigits = new Set("0123456789ABCDEFabcdef");
    var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
    var flowIndicatorChars = new Set(",[]{}");
    var invalidAnchorChars = new Set(" ,[]{}\n\r	");
    var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
    var Lexer = class {
      constructor() {
        this.atEnd = false;
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        this.buffer = "";
        this.flowKey = false;
        this.flowLevel = 0;
        this.indentNext = 0;
        this.indentValue = 0;
        this.lineEndPos = null;
        this.next = null;
        this.pos = 0;
      }
      /**
       * Generate YAML tokens from the `source` string. If `incomplete`,
       * a part of the last line may be left as a buffer for the next call.
       *
       * @returns A generator of lexical tokens
       */
      *lex(source, incomplete = false) {
        if (source) {
          if (typeof source !== "string")
            throw TypeError("source is not a string");
          this.buffer = this.buffer ? this.buffer + source : source;
          this.lineEndPos = null;
        }
        this.atEnd = !incomplete;
        let next = this.next ?? "stream";
        while (next && (incomplete || this.hasChars(1)))
          next = yield* this.parseNext(next);
      }
      atLineEnd() {
        let i = this.pos;
        let ch = this.buffer[i];
        while (ch === " " || ch === "	")
          ch = this.buffer[++i];
        if (!ch || ch === "#" || ch === "\n")
          return true;
        if (ch === "\r")
          return this.buffer[i + 1] === "\n";
        return false;
      }
      charAt(n) {
        return this.buffer[this.pos + n];
      }
      continueScalar(offset) {
        let ch = this.buffer[offset];
        if (this.indentNext > 0) {
          let indent = 0;
          while (ch === " ")
            ch = this.buffer[++indent + offset];
          if (ch === "\r") {
            const next = this.buffer[indent + offset + 1];
            if (next === "\n" || !next && !this.atEnd)
              return offset + indent + 1;
          }
          return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
        }
        if (ch === "-" || ch === ".") {
          const dt = this.buffer.substr(offset, 3);
          if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
            return -1;
        }
        return offset;
      }
      getLine() {
        let end = this.lineEndPos;
        if (typeof end !== "number" || end !== -1 && end < this.pos) {
          end = this.buffer.indexOf("\n", this.pos);
          this.lineEndPos = end;
        }
        if (end === -1)
          return this.atEnd ? this.buffer.substring(this.pos) : null;
        if (this.buffer[end - 1] === "\r")
          end -= 1;
        return this.buffer.substring(this.pos, end);
      }
      hasChars(n) {
        return this.pos + n <= this.buffer.length;
      }
      setNext(state2) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state2;
        return null;
      }
      peek(n) {
        return this.buffer.substr(this.pos, n);
      }
      *parseNext(next) {
        switch (next) {
          case "stream":
            return yield* this.parseStream();
          case "line-start":
            return yield* this.parseLineStart();
          case "block-start":
            return yield* this.parseBlockStart();
          case "doc":
            return yield* this.parseDocument();
          case "flow":
            return yield* this.parseFlowCollection();
          case "quoted-scalar":
            return yield* this.parseQuotedScalar();
          case "block-scalar":
            return yield* this.parseBlockScalar();
          case "plain-scalar":
            return yield* this.parsePlainScalar();
        }
      }
      *parseStream() {
        let line2 = this.getLine();
        if (line2 === null)
          return this.setNext("stream");
        if (line2[0] === cst.BOM) {
          yield* this.pushCount(1);
          line2 = line2.substring(1);
        }
        if (line2[0] === "%") {
          let dirEnd = line2.length;
          let cs = line2.indexOf("#");
          while (cs !== -1) {
            const ch = line2[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line2.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line2[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line2.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line2.length - sp);
          yield* this.pushNewline();
          return "stream";
        }
        yield cst.DOCUMENT;
        return yield* this.parseLineStart();
      }
      *parseLineStart() {
        const ch = this.charAt(0);
        if (!ch && !this.atEnd)
          return this.setNext("line-start");
        if (ch === "-" || ch === ".") {
          if (!this.atEnd && !this.hasChars(4))
            return this.setNext("line-start");
          const s = this.peek(3);
          if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
            yield* this.pushCount(3);
            this.indentValue = 0;
            this.indentNext = 0;
            return s === "---" ? "doc" : "stream";
          }
        }
        this.indentValue = yield* this.pushSpaces(false);
        if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
          this.indentNext = this.indentValue;
        return yield* this.parseBlockStart();
      }
      *parseBlockStart() {
        const [ch0, ch1] = this.peek(2);
        if (!ch1 && !this.atEnd)
          return this.setNext("block-start");
        if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
          const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
          this.indentNext = this.indentValue + 1;
          this.indentValue += n;
          return "block-start";
        }
        return "doc";
      }
      *parseDocument() {
        yield* this.pushSpaces(true);
        const line2 = this.getLine();
        if (line2 === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line2[n]) {
          case "#":
            yield* this.pushCount(line2.length - n);
          // fallthrough
          case void 0:
            yield* this.pushNewline();
            return yield* this.parseLineStart();
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel = 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            return "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "doc";
          case '"':
          case "'":
            return yield* this.parseQuotedScalar();
          case "|":
          case ">":
            n += yield* this.parseBlockScalarHeader();
            n += yield* this.pushSpaces(true);
            yield* this.pushCount(line2.length - n);
            yield* this.pushNewline();
            return yield* this.parseBlockScalar();
          default:
            return yield* this.parsePlainScalar();
        }
      }
      *parseFlowCollection() {
        let nl, sp;
        let indent = -1;
        do {
          nl = yield* this.pushNewline();
          if (nl > 0) {
            sp = yield* this.pushSpaces(false);
            this.indentValue = indent = sp;
          } else {
            sp = 0;
          }
          sp += yield* this.pushSpaces(true);
        } while (nl + sp > 0);
        const line2 = this.getLine();
        if (line2 === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line2[0] !== "#" || indent === 0 && (line2.startsWith("---") || line2.startsWith("...")) && isEmpty(line2[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line2[0] === "]" || line2[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line2[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line2[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line2.length - n);
            return "flow";
          case "{":
          case "[":
            yield* this.pushCount(1);
            this.flowKey = false;
            this.flowLevel += 1;
            return "flow";
          case "}":
          case "]":
            yield* this.pushCount(1);
            this.flowKey = true;
            this.flowLevel -= 1;
            return this.flowLevel ? "flow" : "doc";
          case "*":
            yield* this.pushUntil(isNotAnchorChar);
            return "flow";
          case '"':
          case "'":
            this.flowKey = true;
            return yield* this.parseQuotedScalar();
          case ":": {
            const next = this.charAt(1);
            if (this.flowKey || isEmpty(next) || next === ",") {
              this.flowKey = false;
              yield* this.pushCount(1);
              yield* this.pushSpaces(true);
              return "flow";
            }
          }
          // fallthrough
          default:
            this.flowKey = false;
            return yield* this.parsePlainScalar();
        }
      }
      *parseQuotedScalar() {
        const quote = this.charAt(0);
        let end = this.buffer.indexOf(quote, this.pos + 1);
        if (quote === "'") {
          while (end !== -1 && this.buffer[end + 1] === "'")
            end = this.buffer.indexOf("'", end + 2);
        } else {
          while (end !== -1) {
            let n = 0;
            while (this.buffer[end - 1 - n] === "\\")
              n += 1;
            if (n % 2 === 0)
              break;
            end = this.buffer.indexOf('"', end + 1);
          }
        }
        const qb = this.buffer.substring(0, end);
        let nl = qb.indexOf("\n", this.pos);
        if (nl !== -1) {
          while (nl !== -1) {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = qb.indexOf("\n", cs);
          }
          if (nl !== -1) {
            end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
          }
        }
        if (end === -1) {
          if (!this.atEnd)
            return this.setNext("quoted-scalar");
          end = this.buffer.length;
        }
        yield* this.pushToIndex(end + 1, false);
        return this.flowLevel ? "flow" : "doc";
      }
      *parseBlockScalarHeader() {
        this.blockScalarIndent = -1;
        this.blockScalarKeep = false;
        let i = this.pos;
        while (true) {
          const ch = this.buffer[++i];
          if (ch === "+")
            this.blockScalarKeep = true;
          else if (ch > "0" && ch <= "9")
            this.blockScalarIndent = Number(ch) - 1;
          else if (ch !== "-")
            break;
        }
        return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
      }
      *parseBlockScalar() {
        let nl = this.pos - 1;
        let indent = 0;
        let ch;
        loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
          switch (ch) {
            case " ":
              indent += 1;
              break;
            case "\n":
              nl = i2;
              indent = 0;
              break;
            case "\r": {
              const next = this.buffer[i2 + 1];
              if (!next && !this.atEnd)
                return this.setNext("block-scalar");
              if (next === "\n")
                break;
            }
            // fallthrough
            default:
              break loop;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("block-scalar");
        if (indent >= this.indentNext) {
          if (this.blockScalarIndent === -1)
            this.indentNext = indent;
          else {
            this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
          }
          do {
            const cs = this.continueScalar(nl + 1);
            if (cs === -1)
              break;
            nl = this.buffer.indexOf("\n", cs);
          } while (nl !== -1);
          if (nl === -1) {
            if (!this.atEnd)
              return this.setNext("block-scalar");
            nl = this.buffer.length;
          }
        }
        let i = nl + 1;
        ch = this.buffer[i];
        while (ch === " ")
          ch = this.buffer[++i];
        if (ch === "	") {
          while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
            ch = this.buffer[++i];
          nl = i - 1;
        } else if (!this.blockScalarKeep) {
          do {
            let i2 = nl - 1;
            let ch2 = this.buffer[i2];
            if (ch2 === "\r")
              ch2 = this.buffer[--i2];
            const lastChar = i2;
            while (ch2 === " ")
              ch2 = this.buffer[--i2];
            if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
              nl = i2;
            else
              break;
          } while (true);
        }
        yield cst.SCALAR;
        yield* this.pushToIndex(nl + 1, true);
        return yield* this.parseLineStart();
      }
      *parsePlainScalar() {
        const inFlow = this.flowLevel > 0;
        let end = this.pos - 1;
        let i = this.pos - 1;
        let ch;
        while (ch = this.buffer[++i]) {
          if (ch === ":") {
            const next = this.buffer[i + 1];
            if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
              break;
            end = i;
          } else if (isEmpty(ch)) {
            let next = this.buffer[i + 1];
            if (ch === "\r") {
              if (next === "\n") {
                i += 1;
                ch = "\n";
                next = this.buffer[i + 1];
              } else
                end = i;
            }
            if (next === "#" || inFlow && flowIndicatorChars.has(next))
              break;
            if (ch === "\n") {
              const cs = this.continueScalar(i + 1);
              if (cs === -1)
                break;
              i = Math.max(i, cs - 2);
            }
          } else {
            if (inFlow && flowIndicatorChars.has(ch))
              break;
            end = i;
          }
        }
        if (!ch && !this.atEnd)
          return this.setNext("plain-scalar");
        yield cst.SCALAR;
        yield* this.pushToIndex(end + 1, true);
        return inFlow ? "flow" : "doc";
      }
      *pushCount(n) {
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos += n;
          return n;
        }
        return 0;
      }
      *pushToIndex(i, allowEmpty) {
        const s = this.buffer.slice(this.pos, i);
        if (s) {
          yield s;
          this.pos += s.length;
          return s.length;
        } else if (allowEmpty)
          yield "";
        return 0;
      }
      *pushIndicators() {
        let n = 0;
        loop: while (true) {
          switch (this.charAt(0)) {
            case "!":
              n += yield* this.pushTag();
              n += yield* this.pushSpaces(true);
              continue loop;
            case "&":
              n += yield* this.pushUntil(isNotAnchorChar);
              n += yield* this.pushSpaces(true);
              continue loop;
            case "-":
            // this is an error
            case "?":
            // this is an error outside flow collections
            case ":": {
              const inFlow = this.flowLevel > 0;
              const ch1 = this.charAt(1);
              if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
                if (!inFlow)
                  this.indentNext = this.indentValue + 1;
                else if (this.flowKey)
                  this.flowKey = false;
                n += yield* this.pushCount(1);
                n += yield* this.pushSpaces(true);
                continue loop;
              }
            }
          }
          break loop;
        }
        return n;
      }
      *pushTag() {
        if (this.charAt(1) === "<") {
          let i = this.pos + 2;
          let ch = this.buffer[i];
          while (!isEmpty(ch) && ch !== ">")
            ch = this.buffer[++i];
          return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
        } else {
          let i = this.pos + 1;
          let ch = this.buffer[i];
          while (ch) {
            if (tagChars.has(ch))
              ch = this.buffer[++i];
            else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
              ch = this.buffer[i += 3];
            } else
              break;
          }
          return yield* this.pushToIndex(i, false);
        }
      }
      *pushNewline() {
        const ch = this.buffer[this.pos];
        if (ch === "\n")
          return yield* this.pushCount(1);
        else if (ch === "\r" && this.charAt(1) === "\n")
          return yield* this.pushCount(2);
        else
          return 0;
      }
      *pushSpaces(allowTabs) {
        let i = this.pos - 1;
        let ch;
        do {
          ch = this.buffer[++i];
        } while (ch === " " || allowTabs && ch === "	");
        const n = i - this.pos;
        if (n > 0) {
          yield this.buffer.substr(this.pos, n);
          this.pos = i;
        }
        return n;
      }
      *pushUntil(test) {
        let i = this.pos;
        let ch = this.buffer[i];
        while (!test(ch))
          ch = this.buffer[++i];
        return yield* this.pushToIndex(i, false);
      }
    };
    exports.Lexer = Lexer;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/line-counter.js
var require_line_counter = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/line-counter.js"(exports) {
    "use strict";
    var LineCounter = class {
      constructor() {
        this.lineStarts = [];
        this.addNewLine = (offset) => this.lineStarts.push(offset);
        this.linePos = (offset) => {
          let low = 0;
          let high = this.lineStarts.length;
          while (low < high) {
            const mid = low + high >> 1;
            if (this.lineStarts[mid] < offset)
              low = mid + 1;
            else
              high = mid;
          }
          if (this.lineStarts[low] === offset)
            return { line: low + 1, col: 1 };
          if (low === 0)
            return { line: 0, col: offset };
          const start2 = this.lineStarts[low - 1];
          return { line: low, col: offset - start2 + 1 };
        };
      }
    };
    exports.LineCounter = LineCounter;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/parser.js
var require_parser = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/parse/parser.js"(exports) {
    "use strict";
    var node_process = __require("process");
    var cst = require_cst();
    var lexer = require_lexer();
    function includesToken(list, type) {
      for (let i = 0; i < list.length; ++i)
        if (list[i].type === type)
          return true;
      return false;
    }
    function findNonEmptyIndex(list) {
      for (let i = 0; i < list.length; ++i) {
        switch (list[i].type) {
          case "space":
          case "comment":
          case "newline":
            break;
          default:
            return i;
        }
      }
      return -1;
    }
    function isFlowToken(token) {
      switch (token?.type) {
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "flow-collection":
          return true;
        default:
          return false;
      }
    }
    function getPrevProps(parent) {
      switch (parent.type) {
        case "document":
          return parent.start;
        case "block-map": {
          const it = parent.items[parent.items.length - 1];
          return it.sep ?? it.start;
        }
        case "block-seq":
          return parent.items[parent.items.length - 1].start;
        /* istanbul ignore next should not happen */
        default:
          return [];
      }
    }
    function getFirstKeyStartProps(prev) {
      if (prev.length === 0)
        return [];
      let i = prev.length;
      loop: while (--i >= 0) {
        switch (prev[i].type) {
          case "doc-start":
          case "explicit-key-ind":
          case "map-value-ind":
          case "seq-item-ind":
          case "newline":
            break loop;
        }
      }
      while (prev[++i]?.type === "space") {
      }
      return prev.splice(i, prev.length);
    }
    function arrayPushArray(target, source) {
      if (source.length < 1e5)
        Array.prototype.push.apply(target, source);
      else
        for (let i = 0; i < source.length; ++i)
          target.push(source[i]);
    }
    function fixFlowSeqItems(fc) {
      if (fc.start.type === "flow-seq-start") {
        for (const it of fc.items) {
          if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
            if (it.key)
              it.value = it.key;
            delete it.key;
            if (isFlowToken(it.value)) {
              if (it.value.end)
                arrayPushArray(it.value.end, it.sep);
              else
                it.value.end = it.sep;
            } else
              arrayPushArray(it.start, it.sep);
            delete it.sep;
          }
        }
      }
    }
    var Parser = class {
      /**
       * @param onNewLine - If defined, called separately with the start position of
       *   each new line (in `parse()`, including the start of input).
       */
      constructor(onNewLine) {
        this.atNewLine = true;
        this.atScalar = false;
        this.indent = 0;
        this.offset = 0;
        this.onKeyLine = false;
        this.stack = [];
        this.source = "";
        this.type = "";
        this.lexer = new lexer.Lexer();
        this.onNewLine = onNewLine;
      }
      /**
       * Parse `source` as a YAML stream.
       * If `incomplete`, a part of the last line may be left as a buffer for the next call.
       *
       * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
       *
       * @returns A generator of tokens representing each directive, document, and other structure.
       */
      *parse(source, incomplete = false) {
        if (this.onNewLine && this.offset === 0)
          this.onNewLine(0);
        for (const lexeme of this.lexer.lex(source, incomplete))
          yield* this.next(lexeme);
        if (!incomplete)
          yield* this.end();
      }
      /**
       * Advance the parser by the `source` of one lexical token.
       */
      *next(source) {
        this.source = source;
        if (node_process.env.LOG_TOKENS)
          console.log("|", cst.prettyToken(source));
        if (this.atScalar) {
          this.atScalar = false;
          yield* this.step();
          this.offset += source.length;
          return;
        }
        const type = cst.tokenType(source);
        if (!type) {
          const message = `Not a YAML token: ${source}`;
          yield* this.pop({ type: "error", offset: this.offset, message, source });
          this.offset += source.length;
        } else if (type === "scalar") {
          this.atNewLine = false;
          this.atScalar = true;
          this.type = "scalar";
        } else {
          this.type = type;
          yield* this.step();
          switch (type) {
            case "newline":
              this.atNewLine = true;
              this.indent = 0;
              if (this.onNewLine)
                this.onNewLine(this.offset + source.length);
              break;
            case "space":
              if (this.atNewLine && source[0] === " ")
                this.indent += source.length;
              break;
            case "explicit-key-ind":
            case "map-value-ind":
            case "seq-item-ind":
              if (this.atNewLine)
                this.indent += source.length;
              break;
            case "doc-mode":
            case "flow-error-end":
              return;
            default:
              this.atNewLine = false;
          }
          this.offset += source.length;
        }
      }
      /** Call at end of input to push out any remaining constructions */
      *end() {
        while (this.stack.length > 0)
          yield* this.pop();
      }
      get sourceToken() {
        const st = {
          type: this.type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
        return st;
      }
      *step() {
        const top = this.peek(1);
        if (this.type === "doc-end" && top?.type !== "doc-end") {
          while (this.stack.length > 0)
            yield* this.pop();
          this.stack.push({
            type: "doc-end",
            offset: this.offset,
            source: this.source
          });
          return;
        }
        if (!top)
          return yield* this.stream();
        switch (top.type) {
          case "document":
            return yield* this.document(top);
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return yield* this.scalar(top);
          case "block-scalar":
            return yield* this.blockScalar(top);
          case "block-map":
            return yield* this.blockMap(top);
          case "block-seq":
            return yield* this.blockSequence(top);
          case "flow-collection":
            return yield* this.flowCollection(top);
          case "doc-end":
            return yield* this.documentEnd(top);
        }
        yield* this.pop();
      }
      peek(n) {
        return this.stack[this.stack.length - n];
      }
      *pop(error) {
        const token = error ?? this.stack.pop();
        if (!token) {
          const message = "Tried to pop an empty stack";
          yield { type: "error", offset: this.offset, source: "", message };
        } else if (this.stack.length === 0) {
          yield token;
        } else {
          const top = this.peek(1);
          if (token.type === "block-scalar") {
            token.indent = "indent" in top ? top.indent : 0;
          } else if (token.type === "flow-collection" && top.type === "document") {
            token.indent = 0;
          }
          if (token.type === "flow-collection")
            fixFlowSeqItems(token);
          switch (top.type) {
            case "document":
              top.value = token;
              break;
            case "block-scalar":
              top.props.push(token);
              break;
            case "block-map": {
              const it = top.items[top.items.length - 1];
              if (it.value) {
                top.items.push({ start: [], key: token, sep: [] });
                this.onKeyLine = true;
                return;
              } else if (it.sep) {
                it.value = token;
              } else {
                Object.assign(it, { key: token, sep: [] });
                this.onKeyLine = !it.explicitKey;
                return;
              }
              break;
            }
            case "block-seq": {
              const it = top.items[top.items.length - 1];
              if (it.value)
                top.items.push({ start: [], value: token });
              else
                it.value = token;
              break;
            }
            case "flow-collection": {
              const it = top.items[top.items.length - 1];
              if (!it || it.value)
                top.items.push({ start: [], key: token, sep: [] });
              else if (it.sep)
                it.value = token;
              else
                Object.assign(it, { key: token, sep: [] });
              return;
            }
            /* istanbul ignore next should not happen */
            default:
              yield* this.pop();
              yield* this.pop(token);
          }
          if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
            const last = token.items[token.items.length - 1];
            if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
              if (top.type === "document")
                top.end = last.start;
              else
                top.items.push({ start: last.start });
              token.items.splice(-1, 1);
            }
          }
        }
      }
      *stream() {
        switch (this.type) {
          case "directive-line":
            yield { type: "directive", offset: this.offset, source: this.source };
            return;
          case "byte-order-mark":
          case "space":
          case "comment":
          case "newline":
            yield this.sourceToken;
            return;
          case "doc-mode":
          case "doc-start": {
            const doc = {
              type: "document",
              offset: this.offset,
              start: []
            };
            if (this.type === "doc-start")
              doc.start.push(this.sourceToken);
            this.stack.push(doc);
            return;
          }
        }
        yield {
          type: "error",
          offset: this.offset,
          message: `Unexpected ${this.type} token in YAML stream`,
          source: this.source
        };
      }
      *document(doc) {
        if (doc.value)
          return yield* this.lineEnd(doc);
        switch (this.type) {
          case "doc-start": {
            if (findNonEmptyIndex(doc.start) !== -1) {
              yield* this.pop();
              yield* this.step();
            } else
              doc.start.push(this.sourceToken);
            return;
          }
          case "anchor":
          case "tag":
          case "space":
          case "comment":
          case "newline":
            doc.start.push(this.sourceToken);
            return;
        }
        const bv = this.startBlockValue(doc);
        if (bv)
          this.stack.push(bv);
        else {
          yield {
            type: "error",
            offset: this.offset,
            message: `Unexpected ${this.type} token in YAML document`,
            source: this.source
          };
        }
      }
      *scalar(scalar2) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start2 = getFirstKeyStartProps(prev);
          let sep;
          if (scalar2.end) {
            sep = scalar2.end;
            sep.push(this.sourceToken);
            delete scalar2.end;
          } else
            sep = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar2.offset,
            indent: scalar2.indent,
            items: [{ start: start2, key: scalar2, sep }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar2);
      }
      *blockScalar(scalar2) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar2.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar2.source = this.source;
            this.atNewLine = true;
            this.indent = 0;
            if (this.onNewLine) {
              let nl = this.source.indexOf("\n") + 1;
              while (nl !== 0) {
                this.onNewLine(this.offset + nl);
                nl = this.source.indexOf("\n", nl) + 1;
              }
            }
            yield* this.pop();
            break;
          /* istanbul ignore next should not happen */
          default:
            yield* this.pop();
            yield* this.step();
        }
      }
      *blockMap(map) {
        const it = map.items[map.items.length - 1];
        switch (this.type) {
          case "newline":
            this.onKeyLine = false;
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              it.start.push(this.sourceToken);
            }
            return;
          case "space":
          case "comment":
            if (it.value) {
              map.items.push({ start: [this.sourceToken] });
            } else if (it.sep) {
              it.sep.push(this.sourceToken);
            } else {
              if (this.atIndentedComment(it.start, map.indent)) {
                const prev = map.items[map.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  map.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
        }
        if (this.indent >= map.indent) {
          const atMapIndent = !this.onKeyLine && this.indent === map.indent;
          const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
          let start2 = [];
          if (atNextItem && it.sep && !it.value) {
            const nl = [];
            for (let i = 0; i < it.sep.length; ++i) {
              const st = it.sep[i];
              switch (st.type) {
                case "newline":
                  nl.push(i);
                  break;
                case "space":
                  break;
                case "comment":
                  if (st.indent > map.indent)
                    nl.length = 0;
                  break;
                default:
                  nl.length = 0;
              }
            }
            if (nl.length >= 2)
              start2 = it.sep.splice(nl[1]);
          }
          switch (this.type) {
            case "anchor":
            case "tag":
              if (atNextItem || it.value) {
                start2.push(this.sourceToken);
                map.items.push({ start: start2 });
                this.onKeyLine = true;
              } else if (it.sep) {
                it.sep.push(this.sourceToken);
              } else {
                it.start.push(this.sourceToken);
              }
              return;
            case "explicit-key-ind":
              if (!it.sep && !it.explicitKey) {
                it.start.push(this.sourceToken);
                it.explicitKey = true;
              } else if (atNextItem || it.value) {
                start2.push(this.sourceToken);
                map.items.push({ start: start2, explicitKey: true });
              } else {
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: [this.sourceToken], explicitKey: true }]
                });
              }
              this.onKeyLine = true;
              return;
            case "map-value-ind":
              if (it.explicitKey) {
                if (!it.sep) {
                  if (includesToken(it.start, "newline")) {
                    Object.assign(it, { key: null, sep: [this.sourceToken] });
                  } else {
                    const start3 = getFirstKeyStartProps(it.start);
                    this.stack.push({
                      type: "block-map",
                      offset: this.offset,
                      indent: this.indent,
                      items: [{ start: start3, key: null, sep: [this.sourceToken] }]
                    });
                  }
                } else if (it.value) {
                  map.items.push({ start: [], key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                  });
                } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
                  const start3 = getFirstKeyStartProps(it.start);
                  const key = it.key;
                  const sep = it.sep;
                  sep.push(this.sourceToken);
                  delete it.key;
                  delete it.sep;
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: start3, key, sep }]
                  });
                } else if (start2.length > 0) {
                  it.sep = it.sep.concat(start2, this.sourceToken);
                } else {
                  it.sep.push(this.sourceToken);
                }
              } else {
                if (!it.sep) {
                  Object.assign(it, { key: null, sep: [this.sourceToken] });
                } else if (it.value || atNextItem) {
                  map.items.push({ start: start2, key: null, sep: [this.sourceToken] });
                } else if (includesToken(it.sep, "map-value-ind")) {
                  this.stack.push({
                    type: "block-map",
                    offset: this.offset,
                    indent: this.indent,
                    items: [{ start: [], key: null, sep: [this.sourceToken] }]
                  });
                } else {
                  it.sep.push(this.sourceToken);
                }
              }
              this.onKeyLine = true;
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (atNextItem || it.value) {
                map.items.push({ start: start2, key: fs, sep: [] });
                this.onKeyLine = true;
              } else if (it.sep) {
                this.stack.push(fs);
              } else {
                Object.assign(it, { key: fs, sep: [] });
                this.onKeyLine = true;
              }
              return;
            }
            default: {
              const bv = this.startBlockValue(map);
              if (bv) {
                if (bv.type === "block-seq") {
                  if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                    yield* this.pop({
                      type: "error",
                      offset: this.offset,
                      message: "Unexpected block-seq-ind on same line with key",
                      source: this.source
                    });
                    return;
                  }
                } else if (atMapIndent) {
                  map.items.push({ start: start2 });
                }
                this.stack.push(bv);
                return;
              }
            }
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *blockSequence(seq) {
        const it = seq.items[seq.items.length - 1];
        switch (this.type) {
          case "newline":
            if (it.value) {
              const end = "end" in it.value ? it.value.end : void 0;
              const last = Array.isArray(end) ? end[end.length - 1] : void 0;
              if (last?.type === "comment")
                end?.push(this.sourceToken);
              else
                seq.items.push({ start: [this.sourceToken] });
            } else
              it.start.push(this.sourceToken);
            return;
          case "space":
          case "comment":
            if (it.value)
              seq.items.push({ start: [this.sourceToken] });
            else {
              if (this.atIndentedComment(it.start, seq.indent)) {
                const prev = seq.items[seq.items.length - 2];
                const end = prev?.value?.end;
                if (Array.isArray(end)) {
                  arrayPushArray(end, it.start);
                  end.push(this.sourceToken);
                  seq.items.pop();
                  return;
                }
              }
              it.start.push(this.sourceToken);
            }
            return;
          case "anchor":
          case "tag":
            if (it.value || this.indent <= seq.indent)
              break;
            it.start.push(this.sourceToken);
            return;
          case "seq-item-ind":
            if (this.indent !== seq.indent)
              break;
            if (it.value || includesToken(it.start, "seq-item-ind"))
              seq.items.push({ start: [this.sourceToken] });
            else
              it.start.push(this.sourceToken);
            return;
        }
        if (this.indent > seq.indent) {
          const bv = this.startBlockValue(seq);
          if (bv) {
            this.stack.push(bv);
            return;
          }
        }
        yield* this.pop();
        yield* this.step();
      }
      *flowCollection(fc) {
        const it = fc.items[fc.items.length - 1];
        if (this.type === "flow-error-end") {
          let top;
          do {
            yield* this.pop();
            top = this.peek(1);
          } while (top?.type === "flow-collection");
        } else if (fc.end.length === 0) {
          switch (this.type) {
            case "comma":
            case "explicit-key-ind":
              if (!it || it.sep)
                fc.items.push({ start: [this.sourceToken] });
              else
                it.start.push(this.sourceToken);
              return;
            case "map-value-ind":
              if (!it || it.value)
                fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              return;
            case "space":
            case "comment":
            case "newline":
            case "anchor":
            case "tag":
              if (!it || it.value)
                fc.items.push({ start: [this.sourceToken] });
              else if (it.sep)
                it.sep.push(this.sourceToken);
              else
                it.start.push(this.sourceToken);
              return;
            case "alias":
            case "scalar":
            case "single-quoted-scalar":
            case "double-quoted-scalar": {
              const fs = this.flowScalar(this.type);
              if (!it || it.value)
                fc.items.push({ start: [], key: fs, sep: [] });
              else if (it.sep)
                this.stack.push(fs);
              else
                Object.assign(it, { key: fs, sep: [] });
              return;
            }
            case "flow-map-end":
            case "flow-seq-end":
              fc.end.push(this.sourceToken);
              return;
          }
          const bv = this.startBlockValue(fc);
          if (bv)
            this.stack.push(bv);
          else {
            yield* this.pop();
            yield* this.step();
          }
        } else {
          const parent = this.peek(2);
          if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
            yield* this.pop();
            yield* this.step();
          } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
            const prev = getPrevProps(parent);
            const start2 = getFirstKeyStartProps(prev);
            fixFlowSeqItems(fc);
            const sep = fc.end.splice(1, fc.end.length);
            sep.push(this.sourceToken);
            const map = {
              type: "block-map",
              offset: fc.offset,
              indent: fc.indent,
              items: [{ start: start2, key: fc, sep }]
            };
            this.onKeyLine = true;
            this.stack[this.stack.length - 1] = map;
          } else {
            yield* this.lineEnd(fc);
          }
        }
      }
      flowScalar(type) {
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        return {
          type,
          offset: this.offset,
          indent: this.indent,
          source: this.source
        };
      }
      startBlockValue(parent) {
        switch (this.type) {
          case "alias":
          case "scalar":
          case "single-quoted-scalar":
          case "double-quoted-scalar":
            return this.flowScalar(this.type);
          case "block-scalar-header":
            return {
              type: "block-scalar",
              offset: this.offset,
              indent: this.indent,
              props: [this.sourceToken],
              source: ""
            };
          case "flow-map-start":
          case "flow-seq-start":
            return {
              type: "flow-collection",
              offset: this.offset,
              indent: this.indent,
              start: this.sourceToken,
              items: [],
              end: []
            };
          case "seq-item-ind":
            return {
              type: "block-seq",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken] }]
            };
          case "explicit-key-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start2 = getFirstKeyStartProps(prev);
            start2.push(this.sourceToken);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: start2, explicitKey: true }]
            };
          }
          case "map-value-ind": {
            this.onKeyLine = true;
            const prev = getPrevProps(parent);
            const start2 = getFirstKeyStartProps(prev);
            return {
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: start2, key: null, sep: [this.sourceToken] }]
            };
          }
        }
        return null;
      }
      atIndentedComment(start2, indent) {
        if (this.type !== "comment")
          return false;
        if (this.indent <= indent)
          return false;
        return start2.every((st) => st.type === "newline" || st.type === "space");
      }
      *documentEnd(docEnd) {
        if (this.type !== "doc-mode") {
          if (docEnd.end)
            docEnd.end.push(this.sourceToken);
          else
            docEnd.end = [this.sourceToken];
          if (this.type === "newline")
            yield* this.pop();
        }
      }
      *lineEnd(token) {
        switch (this.type) {
          case "comma":
          case "doc-start":
          case "doc-end":
          case "flow-seq-end":
          case "flow-map-end":
          case "map-value-ind":
            yield* this.pop();
            yield* this.step();
            break;
          case "newline":
            this.onKeyLine = false;
          // fallthrough
          case "space":
          case "comment":
          default:
            if (token.end)
              token.end.push(this.sourceToken);
            else
              token.end = [this.sourceToken];
            if (this.type === "newline")
              yield* this.pop();
        }
      }
    };
    exports.Parser = Parser;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/public-api.js
var require_public_api = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/public-api.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var errors = require_errors();
    var log = require_log();
    var identity = require_identity();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    function parseOptions(options) {
      const prettyErrors = options.prettyErrors !== false;
      const lineCounter$1 = options.lineCounter || prettyErrors && new lineCounter.LineCounter() || null;
      return { lineCounter: lineCounter$1, prettyErrors };
    }
    function parseAllDocuments(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      const docs = Array.from(composer$1.compose(parser$1.parse(source)));
      if (prettyErrors && lineCounter2)
        for (const doc of docs) {
          doc.errors.forEach(errors.prettifyError(source, lineCounter2));
          doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
        }
      if (docs.length > 0)
        return docs;
      return Object.assign([], { empty: true }, composer$1.streamInfo());
    }
    function parseDocument2(source, options = {}) {
      const { lineCounter: lineCounter2, prettyErrors } = parseOptions(options);
      const parser$1 = new parser.Parser(lineCounter2?.addNewLine);
      const composer$1 = new composer.Composer(options);
      let doc = null;
      for (const _doc of composer$1.compose(parser$1.parse(source), true, source.length)) {
        if (!doc)
          doc = _doc;
        else if (doc.options.logLevel !== "silent") {
          doc.errors.push(new errors.YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
          break;
        }
      }
      if (prettyErrors && lineCounter2) {
        doc.errors.forEach(errors.prettifyError(source, lineCounter2));
        doc.warnings.forEach(errors.prettifyError(source, lineCounter2));
      }
      return doc;
    }
    function parse(src, reviver, options) {
      let _reviver = void 0;
      if (typeof reviver === "function") {
        _reviver = reviver;
      } else if (options === void 0 && reviver && typeof reviver === "object") {
        options = reviver;
      }
      const doc = parseDocument2(src, options);
      if (!doc)
        return null;
      doc.warnings.forEach((warning) => log.warn(doc.options.logLevel, warning));
      if (doc.errors.length > 0) {
        if (doc.options.logLevel !== "silent")
          throw doc.errors[0];
        else
          doc.errors = [];
      }
      return doc.toJS(Object.assign({ reviver: _reviver }, options));
    }
    function stringify(value, replacer, options) {
      let _replacer = null;
      if (typeof replacer === "function" || Array.isArray(replacer)) {
        _replacer = replacer;
      } else if (options === void 0 && replacer) {
        options = replacer;
      }
      if (typeof options === "string")
        options = options.length;
      if (typeof options === "number") {
        const indent = Math.round(options);
        options = indent < 1 ? void 0 : indent > 8 ? { indent: 8 } : { indent };
      }
      if (value === void 0) {
        const { keepUndefined } = options ?? replacer ?? {};
        if (!keepUndefined)
          return void 0;
      }
      if (identity.isDocument(value) && !_replacer)
        return value.toString(options);
      return new Document.Document(value, _replacer, options).toString(options);
    }
    exports.parse = parse;
    exports.parseAllDocuments = parseAllDocuments;
    exports.parseDocument = parseDocument2;
    exports.stringify = stringify;
  }
});

// vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/index.js
var require_dist = __commonJS({
  "vfs-bench-2/submodule/mirage/typescript/node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/dist/index.js"(exports) {
    "use strict";
    var composer = require_composer();
    var Document = require_Document();
    var Schema = require_Schema();
    var errors = require_errors();
    var Alias = require_Alias();
    var identity = require_identity();
    var Pair = require_Pair();
    var Scalar = require_Scalar();
    var YAMLMap = require_YAMLMap();
    var YAMLSeq = require_YAMLSeq();
    var cst = require_cst();
    var lexer = require_lexer();
    var lineCounter = require_line_counter();
    var parser = require_parser();
    var publicApi = require_public_api();
    var visit2 = require_visit();
    exports.Composer = composer.Composer;
    exports.Document = Document.Document;
    exports.Schema = Schema.Schema;
    exports.YAMLError = errors.YAMLError;
    exports.YAMLParseError = errors.YAMLParseError;
    exports.YAMLWarning = errors.YAMLWarning;
    exports.Alias = Alias.Alias;
    exports.isAlias = identity.isAlias;
    exports.isCollection = identity.isCollection;
    exports.isDocument = identity.isDocument;
    exports.isMap = identity.isMap;
    exports.isNode = identity.isNode;
    exports.isPair = identity.isPair;
    exports.isScalar = identity.isScalar;
    exports.isSeq = identity.isSeq;
    exports.Pair = Pair.Pair;
    exports.Scalar = Scalar.Scalar;
    exports.YAMLMap = YAMLMap.YAMLMap;
    exports.YAMLSeq = YAMLSeq.YAMLSeq;
    exports.CST = cst;
    exports.Lexer = lexer.Lexer;
    exports.LineCounter = lineCounter.LineCounter;
    exports.Parser = parser.Parser;
    exports.parse = publicApi.parse;
    exports.parseAllDocuments = publicApi.parseAllDocuments;
    exports.parseDocument = publicApi.parseDocument;
    exports.stringify = publicApi.stringify;
    exports.visit = visit2.visit;
    exports.visitAsync = visit2.visitAsync;
  }
});

// scripts/datasets/erpbench/worker.mjs
import { createHash as createHash2 } from "node:crypto";
import { mkdirSync, readFileSync as readFileSync2, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { DatabaseSync as DatabaseSync3 } from "node:sqlite";

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/errors.ts
var KitError = class extends Error {
};
var RouteError = class extends KitError {
};

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/route.ts
var PARAM_RE = /:([A-Za-z_][A-Za-z0-9_]*)/g;
var SPLAT_RE = /\\\*([A-Za-z_][A-Za-z0-9_]*)/g;
var ESCAPE_RE = /[.*+?^${}()|[\]\\]/g;
function compilePath(path) {
  if (!path.startsWith("/")) throw new RouteError(`route path must start with /: ${path}`);
  const params = [];
  const both = new RegExp(`${SPLAT_RE.source}|${PARAM_RE.source}`, "g");
  const body = path.replace(ESCAPE_RE, "\\$&").replace(both, (_all, splat, name) => {
    if (splat !== void 0) {
      params.push(splat);
      return "(.*)";
    }
    params.push(name ?? "");
    return "([^/]+)";
  });
  return { pattern: new RegExp(`^${body}$`), params };
}
function route(method, path, handler, opts = {}) {
  const { pattern, params } = compilePath(path);
  return {
    method: method.toUpperCase(),
    path,
    pattern,
    params,
    handler,
    write: opts.write === true
  };
}
var Router = class {
  routes;
  queues = /* @__PURE__ */ new Map();
  readers = /* @__PURE__ */ new Map();
  constructor(routes2) {
    this.routes = routes2;
  }
  // Whether a route answers this method at exactly this declared path, which
  // is how a fault plan names the route it fires on. HEAD rides a GET route,
  // as it does in `match`.
  declares(method, path) {
    const want = method.toUpperCase();
    return this.routes.some(
      (spec) => spec.path === path && (spec.method === want || want === "HEAD" && spec.method === "GET")
    );
  }
  match(method, pathname) {
    const want = method.toUpperCase();
    for (const spec of this.routes) {
      if (spec.method !== want && !(want === "HEAD" && spec.method === "GET")) continue;
      const m = spec.pattern.exec(pathname);
      if (m === null) continue;
      const params = {};
      spec.params.forEach((name, i) => {
        params[name] = decodeURIComponent(m[i + 1] ?? "");
      });
      return { spec, params };
    }
    return null;
  }
  // Generalizes the per-workspace serialize() the notion fake carried before
  // it moved onto the kit. One event loop answers every
  // request, so two writes to the same rows interleave at any await: both
  // read, both write back, the later one silently drops the earlier change.
  //
  // The queue key is the RUN, not (run, tenant), because the run is what owns
  // the SQLite file every tenant in it writes through. The clock and the
  // minter moved down to the tenant when /reset learned to scope itself, so
  // this is now coarser than it strictly has to be, and deliberately: keying
  // finer than the state it protects is not a smaller lock, it is a missing
  // one, and one file is the state actually shared here.
  enqueue(run, work) {
    const prior = this.queues.get(run) ?? Promise.resolve();
    const readers = [...this.readers.get(run) ?? []];
    const next = Promise.all([prior, ...readers]).then(work);
    const settled = next.then(
      () => void 0,
      () => void 0
    );
    this.queues.set(run, settled);
    void settled.then(() => {
      if (this.queues.get(run) === settled) this.queues.delete(run);
    });
    return next;
  }
  // Reads share a snapshot boundary and run concurrently. A subsequent write
  // waits for them, so reset/drop cannot close a client still being read.
  read(run, work) {
    const next = (this.queues.get(run) ?? Promise.resolve()).then(work);
    const settled = next.then(
      () => void 0,
      () => void 0
    );
    const readers = this.readers.get(run) ?? /* @__PURE__ */ new Set();
    readers.add(settled);
    this.readers.set(run, readers);
    void settled.then(() => {
      readers.delete(settled);
      if (readers.size === 0) this.readers.delete(run);
    });
    return next;
  }
  // Build clients and other context inside work, after preceding resets and
  // deletions. Keeping the scheduling decision here makes protocol arms agree.
  run(run, write, work) {
    return write ? this.enqueue(run, work) : this.read(run, work);
  }
  // The pending work on ONE run, for a caller that has to see the effect of an
  // already-accepted write before deciding. `drain` is every run at once,
  // which would make one run's slow reset block every other run's requests.
  async settled(run) {
    await this.queues.get(run);
  }
  async drain() {
    await Promise.all([
      ...this.queues.values(),
      ...[...this.readers.values()].flatMap((r) => [...r])
    ]);
  }
};

// vfs-bench-2/datasets/complexmcp/mocks/complexmcp/common.ts
var import_yaml = __toESM(require_dist(), 1);
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
var HERE = dirname(fileURLToPath(import.meta.url));
var UPSTREAM = process.env.COMPLEXMCP_SRC ?? join(HERE, "..", "..", "..", "..", "state", "complexmcp", "src");
var PyError = class extends Error {
};

// vfs-bench-2/workspace/py.ts
var PyFloat = class {
  v;
  constructor(v) {
    this.v = v;
  }
  valueOf() {
    return this.v;
  }
  toString() {
    return reprFloat(this.v);
  }
};
var num = (x) => x instanceof PyFloat ? x.v : x;
var isFloat = (x) => x instanceof PyFloat;
function round(x, ndigits) {
  if (!isFloat(x)) return x;
  const v = x.v;
  if (!Number.isFinite(v) || v === 0) return x;
  const [mantissa, exp] = exact(v);
  if (exp >= 0) return x;
  const places = BigInt(-exp);
  const scaled = mantissa * 5n ** places;
  const negative = scaled < 0n;
  const abs = negative ? -scaled : scaled;
  const drop = places - BigInt(ndigits);
  if (drop <= 0n) return x;
  const unit = 10n ** drop;
  let q = abs / unit;
  const r = abs % unit;
  if (r * 2n > unit || r * 2n === unit && q % 2n === 1n) q += 1n;
  const digits = q.toString().padStart(ndigits + 1, "0");
  const text = ndigits > 0 ? `${digits.slice(0, -ndigits)}.${digits.slice(-ndigits)}` : digits;
  return new PyFloat(Number(`${negative ? "-" : ""}${text}`));
}
function exact(v) {
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, v);
  const hi = buf.getUint32(0);
  const lo = buf.getUint32(4);
  const sign = hi >>> 31 ? -1n : 1n;
  const e = hi >>> 20 & 2047;
  let m = BigInt(hi & 1048575) << 32n | BigInt(lo);
  if (e === 0) return [sign * m, -1074];
  m |= 1n << 52n;
  return [sign * m, e - 1075];
}
function shortest(v) {
  const [mant, exp] = Math.abs(v).toExponential().split("e");
  return [mant.replace(".", ""), Number(exp)];
}
function fixed(x, n) {
  const v = num(x);
  if (!Number.isFinite(v)) return reprFloat(v);
  const text = num(round(new PyFloat(v), n)).toFixed(n);
  return (v < 0 || Object.is(v, -0)) && !text.startsWith("-") ? `-${text}` : text;
}
function reprFloat(v) {
  if (Number.isNaN(v)) return "nan";
  if (!Number.isFinite(v)) return v > 0 ? "inf" : "-inf";
  const sign = v < 0 || Object.is(v, -0) ? "-" : "";
  if (v === 0) return `${sign}0.0`;
  const [digits, exp] = shortest(v);
  if (exp >= -4 && exp < 16) {
    if (exp >= digits.length - 1) return `${sign}${digits}${"0".repeat(exp - digits.length + 1)}.0`;
    if (exp >= 0) return `${sign}${digits.slice(0, exp + 1)}.${digits.slice(exp + 1)}`;
    return `${sign}0.${"0".repeat(-exp - 1)}${digits}`;
  }
  const mant = digits.length === 1 ? digits : `${digits[0]}.${digits.slice(1)}`;
  const e = Math.abs(exp).toString().padStart(2, "0");
  return `${sign}${mant}e${exp < 0 ? "-" : "+"}${e}`;
}
var Dataclass = class {
  name;
  fields;
  constructor(name, fields) {
    this.name = name;
    this.fields = fields;
  }
};
function reprStr(s) {
  const quote = s.includes("'") && !s.includes('"') ? '"' : "'";
  let out = quote;
  for (const ch of s) {
    const code = ch.codePointAt(0);
    if (ch === "\\") out += "\\\\";
    else if (ch === quote) out += `\\${quote}`;
    else if (ch === "	") out += "\\t";
    else if (ch === "\n") out += "\\n";
    else if (ch === "\r") out += "\\r";
    else if (code < 32 || code === 127) out += `\\x${code.toString(16).padStart(2, "0")}`;
    else if (code < 127) out += ch;
    else if (!printable(ch)) {
      out += code <= 255 ? `\\x${code.toString(16).padStart(2, "0")}` : code <= 65535 ? `\\u${code.toString(16).padStart(4, "0")}` : `\\U${code.toString(16).padStart(8, "0")}`;
    } else out += ch;
  }
  return out + quote;
}
function printable(ch) {
  return !/[\p{C}\p{Z}]/u.test(ch);
}
function repr(value) {
  if (value === null || value === void 0) return "None";
  if (value instanceof PyFloat) return reprFloat(value.v);
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : reprFloat(value);
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "boolean") return value ? "True" : "False";
  if (typeof value === "string") return reprStr(value);
  if (Array.isArray(value)) return `[${value.map(repr).join(", ")}]`;
  if (value instanceof Dataclass) {
    return `${value.name}(${Object.entries(value.fields).map(([k, v]) => `${k}=${repr(v)}`).join(", ")})`;
  }
  const entries = Object.entries(value);
  return `{${entries.map(([k, v]) => `${reprStr(k)}: ${repr(v)}`).join(", ")}}`;
}
function str(value) {
  return typeof value === "string" ? value : repr(value);
}
var PyComplex = class {
  re;
  im;
  constructor(re, im) {
    this.re = re;
    this.im = im;
  }
};
function pyType(v) {
  if (v === null || v === void 0) return "NoneType";
  if (typeof v === "boolean") return "bool";
  if (typeof v === "string") return "str";
  if (typeof v === "bigint") return "int";
  if (v instanceof PyFloat) return "float";
  if (typeof v === "number") return Number.isInteger(v) ? "int" : "float";
  if (v instanceof PyComplex) return "complex";
  if (Buffer.isBuffer(v)) return "bytes";
  if (Array.isArray(v)) return "list";
  if (v instanceof PyDict) return "dict";
  if (v instanceof PySet) return "set";
  return "dict";
}
var numeric = (v) => typeof v === "number" || typeof v === "bigint" || typeof v === "boolean" || v instanceof PyFloat;
var asDouble = (v) => typeof v === "boolean" ? Number(v) : Number(v instanceof PyFloat ? v.v : v);
function numEq(a, b) {
  if (typeof a === "bigint" || typeof b === "bigint") {
    const x = typeof a === "bigint" ? a : asDouble(a);
    const y = typeof b === "bigint" ? b : asDouble(b);
    if (typeof x === "number" && !Number.isInteger(x)) return false;
    if (typeof y === "number" && !Number.isInteger(y)) return false;
    return BigInt(x) === BigInt(y);
  }
  return asDouble(a) === asDouble(b);
}
function pyEq(a, b) {
  if (numeric(a) && numeric(b)) return numEq(a, b);
  if (typeof a === "string" || typeof b === "string") return a === b;
  if ((a === null || a === void 0) && (b === null || b === void 0)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => pyEq(x, b[i]));
  if (isPlain(a) && isPlain(b)) {
    const ka = Object.keys(a);
    return ka.length === Object.keys(b).length && ka.every((k) => k in b && pyEq(a[k], b[k]));
  }
  return false;
}
var isPlain = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof PyFloat) && !(v instanceof PyDict) && !Buffer.isBuffer(v);
function pyIter(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === "string") return Array.from(v);
  if (v instanceof PyDict) return v.keys();
  if (Buffer.isBuffer(v)) return [...v];
  if (isPlain(v)) return Object.keys(v);
  throw new PyError(`'${pyType(v)}' object is not iterable`);
}
function pyLen(v) {
  if (typeof v === "string" || Array.isArray(v) || v instanceof PyDict || isPlain(v)) return pyIter(v).length;
  throw new PyError(`object of type '${pyType(v)}' has no len()`);
}
var MODULUS = (1n << 61n) - 1n;
function pyHash(v) {
  if (v === null || v === void 0) return 4238894112n;
  if (typeof v === "string") {
    let h = 0xcbf29ce484222325n;
    for (const b of Buffer.from(v, "utf8")) h = BigInt.asUintN(64, (h ^ BigInt(b)) * 0x100000001b3n);
    return fix(BigInt.asIntN(64, h));
  }
  if (typeof v === "boolean") return v ? 1n : 0n;
  if (typeof v === "bigint") return intHash(v);
  if (Buffer.isBuffer(v)) return pyHash(v.toString("latin1"));
  if (numeric(v)) {
    const d = asDouble(v);
    if (Number.isInteger(d) && !(v instanceof PyFloat && Math.abs(d) > 2 ** 1023 * 2)) return intHash(BigInt(d));
    if (Number.isNaN(d)) return 0n;
    if (!Number.isFinite(d)) return d > 0 ? 314159n : -314159n;
    const [m, e] = exact(d);
    const sign = m < 0n ? -1n : 1n;
    const mod = (m < 0n ? -m : m) % MODULUS * (1n << BigInt((e % 61 + 61) % 61)) % MODULUS;
    return fix(sign * mod);
  }
  const kind = Array.isArray(v) ? "list" : "dict";
  throw new PyError(`unhashable type: '${kind}'`);
}
var fix = (h) => h === -1n ? -2n : h;
function intHash(n) {
  const a = n < 0n ? -n : n;
  return fix((n < 0n ? -1n : 1n) * (a % MODULUS));
}
function pyKey(v, what = "dict key") {
  if (v === null || v === void 0) return "N";
  if (typeof v === "string") return `s${v}`;
  if (Buffer.isBuffer(v)) return `b${v.toString("hex")}`;
  if (numeric(v)) {
    if (typeof v === "bigint") return `n${v}`;
    const d = asDouble(v);
    return Number.isInteger(d) ? `n${BigInt(d)}` : `f${d}`;
  }
  const kind = Array.isArray(v) ? "list" : "dict";
  throw new PyError(`cannot use '${kind}' as a ${what} (unhashable type: '${kind}')`);
}
var PyDict = class _PyDict {
  map = /* @__PURE__ */ new Map();
  static from(entries) {
    const d = new _PyDict();
    for (const [k, v] of entries) d.set(k, v);
    return d;
  }
  get size() {
    return this.map.size;
  }
  has(key) {
    return this.map.has(pyKey(key));
  }
  get(key) {
    return this.map.get(pyKey(key))?.[1];
  }
  set(key, value) {
    const k = pyKey(key);
    const old = this.map.get(k);
    this.map.set(k, [old ? old[0] : key, value]);
  }
  keys() {
    return [...this.map.values()].map(([k]) => k);
  }
  entries() {
    return [...this.map.values()];
  }
};
var LINEAR_PROBES = 9;
var DUMMY = /* @__PURE__ */ Symbol("dummy");
var PySet = class _PySet {
  table = Array(8).fill(null);
  mask = 7;
  fill = 0;
  used = 0;
  constructor(items = []) {
    for (const item of items) this.add(item);
  }
  static hashOf(key) {
    pyKey(key, "set element");
    return pyHash(key);
  }
  find(key, hash) {
    const mask = BigInt(this.mask);
    let perturb = BigInt.asUintN(64, hash);
    let i = perturb & mask;
    for (; ; ) {
      const probes = i + BigInt(LINEAR_PROBES) <= mask ? LINEAR_PROBES : 0;
      let j = Number(i);
      for (let p = 0; p <= probes; p++, j++) {
        const slot = this.table[j];
        if (slot === null) return -1 - j;
        if (slot !== DUMMY && slot.hash === hash && pyEq(slot.key, key)) return j;
      }
      perturb >>= 5n;
      i = i * 5n + 1n + perturb & mask;
    }
  }
  has(key) {
    return this.find(key, _PySet.hashOf(key)) >= 0;
  }
  add(key) {
    const hash = _PySet.hashOf(key);
    const at2 = this.find(key, hash);
    if (at2 >= 0) return;
    this.table[-1 - at2] = { key, hash };
    this.fill++;
    this.used++;
    if (this.fill * 5 >= this.mask * 3) this.resize(this.used > 5e4 ? this.used * 2 : this.used * 4);
  }
  discard(key) {
    const at2 = this.find(key, _PySet.hashOf(key));
    if (at2 < 0) return;
    this.table[at2] = DUMMY;
    this.used--;
  }
  insertClean(table2, mask, slot) {
    const m = BigInt(mask);
    let perturb = BigInt.asUintN(64, slot.hash);
    let i = perturb & m;
    for (; ; ) {
      if (table2[Number(i)] === null) {
        table2[Number(i)] = slot;
        return;
      }
      if (i + BigInt(LINEAR_PROBES) <= m) {
        for (let j = 1; j <= LINEAR_PROBES; j++) {
          if (table2[Number(i) + j] === null) {
            table2[Number(i) + j] = slot;
            return;
          }
        }
      }
      perturb >>= 5n;
      i = i * 5n + 1n + perturb & m;
    }
  }
  resize(minused) {
    let size = 8;
    while (size <= minused) size <<= 1;
    const old = this.table;
    this.table = Array(size).fill(null);
    this.mask = size - 1;
    this.fill = this.used;
    for (const slot of old) if (slot !== null && slot !== DUMMY) this.insertClean(this.table, this.mask, slot);
  }
  /** `set(self)`: a copy, laid out as `set_merge` lays one out. */
  copy() {
    const out = new _PySet();
    if ((out.fill + this.used) * 5 >= out.mask * 3) out.resize((out.used + this.used) * 2);
    if (out.mask === this.mask && this.fill === this.used) {
      out.table = [...this.table];
    } else {
      for (const slot of this.table) if (slot !== null && slot !== DUMMY) out.insertClean(out.table, out.mask, slot);
    }
    out.fill = this.used;
    out.used = this.used;
    return out;
  }
  /** `self - other`, either way CPython's `set_difference` builds it. */
  difference(other) {
    if (this.used >> 2 > other.used) {
      const out2 = this.copy();
      for (const key of other) out2.discard(key);
      return out2;
    }
    const out = new _PySet();
    for (const key of this) if (!other.has(key)) out.add(key);
    return out;
  }
  *[Symbol.iterator]() {
    for (const slot of this.table) if (slot !== null && slot !== DUMMY) yield slot.key;
  }
};
function fsum(xs) {
  if (xs.length === 0) return 0;
  let f = 0 + xs[0];
  let c = 0;
  for (const x of xs.slice(1)) {
    const t = f + x;
    if (Math.abs(f) >= Math.abs(x)) c += f - t + x;
    else c += x - t + f;
    f = t;
  }
  if (c && Number.isFinite(c)) f += c;
  return new PyFloat(f);
}
var SPACE = "\\t\\n\\v\\f\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
var SPACE_RE = new RegExp(`^[${SPACE}]$`, "u");
var isspace = (ch) => SPACE_RE.test(ch);
function strip(s, chars) {
  const cs = Array.from(s);
  const drop = chars === void 0 ? isspace : (c) => chars.includes(c);
  let a = 0;
  let b = cs.length;
  while (a < b && drop(cs[a])) a++;
  while (b > a && drop(cs[b - 1])) b--;
  return cs.slice(a, b).join("");
}
var TITLE_SELF = [[453], [456], [459], [498], [4304, 4346], [4349, 4351], [8072, 8079], [8088, 8095], [8104, 8111], [8124], [8140], [8188]];
var TITLE = new Map(
  "df:53,73 1c4:1c5 1c6:1c5 1c7:1c8 1c9:1c8 1ca:1cb 1cc:1cb 1f1:1f2 1f3:1f2 587:535,582 1f80:1f88 1f81:1f89 1f82:1f8a 1f83:1f8b 1f84:1f8c 1f85:1f8d 1f86:1f8e 1f87:1f8f 1f90:1f98 1f91:1f99 1f92:1f9a 1f93:1f9b 1f94:1f9c 1f95:1f9d 1f96:1f9e 1f97:1f9f 1fa0:1fa8 1fa1:1fa9 1fa2:1faa 1fa3:1fab 1fa4:1fac 1fa5:1fad 1fa6:1fae 1fa7:1faf 1fb2:1fba,345 1fb3:1fbc 1fb4:386,345 1fb7:391,342,345 1fc2:1fca,345 1fc3:1fcc 1fc4:389,345 1fc7:397,342,345 1ff2:1ffa,345 1ff3:1ffc 1ff4:38f,345 1ff7:3a9,342,345 fb00:46,66 fb01:46,69 fb02:46,6c fb03:46,66,69 fb04:46,66,6c fb05:53,74 fb06:53,74 fb13:544,576 fb14:544,565 fb15:544,56b fb16:54e,576 fb17:544,56d".split(" ").map((e) => {
    const [c, t] = e.split(":");
    return [parseInt(c, 16), String.fromCodePoint(...t.split(",").map((x) => parseInt(x, 16)))];
  })
);
for (const [a, b = a] of TITLE_SELF) for (let c = a; c <= b; c++) TITLE.set(c, String.fromCodePoint(c));
var CASED = new RegExp("^\\p{Cased}$", "u");
var CASE_IGNORABLE = new RegExp("^\\p{Case_Ignorable}$", "u");
var P = 200;
var bitLength = (m) => m === 0n ? 0 : (m < 0n ? -m : m).toString(2).length;
function norm(m, e) {
  const n = bitLength(m);
  if (n <= P) return { m, e };
  const s = n - P;
  return { m: m >> BigInt(s), e: e + s };
}
var LN2 = (() => {
  const bits = BigInt(P + 64);
  let s = 0n;
  for (let k = 1n; k < bits + 8n; k++) s += (1n << bits) / (k << k);
  return norm(s, -(P + 64));
})();
var ND = new RegExp("^\\p{Nd}$", "u");
function digitValue(ch) {
  let c = ch.codePointAt(0);
  let start2 = c;
  while (start2 > 0 && ND.test(String.fromCodePoint(start2 - 1))) start2--;
  return (c - start2) % 10;
}
var asciiDigits = (s) => Array.from(s, (c) => c > "\x7F" && ND.test(c) ? String(digitValue(c)) : c).join("");
function parseFloatStr(s) {
  const t = strip(asciiDigits(Array.from(s, (c) => isspace(c) ? " " : c).join("")));
  const m = /^([+-]?)(?:(inf|infinity)|(nan)|(\d(?:_?\d)*(?:\.(?:\d(?:_?\d)*)?)?|\.\d(?:_?\d)*)(?:[eE][+-]?\d(?:_?\d)*)?)$/i.exec(t);
  if (!m) throw new PyError(`could not convert string to float: ${reprStr(s)}`);
  if (m[2]) return new PyFloat(m[1] === "-" ? -Infinity : Infinity);
  if (m[3]) return new PyFloat(NaN);
  return new PyFloat(Number(t.replace(/_/g, "")));
}
function toFloat(v) {
  if (v instanceof PyFloat) return v;
  if (typeof v === "number" || typeof v === "bigint") return new PyFloat(Number(v));
  if (typeof v === "boolean") return new PyFloat(Number(v));
  if (typeof v === "string") return parseFloatStr(v);
  throw new PyError(`float() argument must be a string or a real number, not '${pyType(v)}'`);
}
function truthy(v) {
  if (v === null || v === void 0 || v === false || v === "" || v === 0 || v === 0n) return false;
  if (v instanceof PyFloat) return v.v !== 0;
  if (Array.isArray(v)) return v.length > 0;
  if (v instanceof PyDict) return v.size > 0;
  if (typeof v === "object" && !Buffer.isBuffer(v)) return Object.keys(v).length > 0;
  if (Buffer.isBuffer(v)) return v.length > 0;
  return true;
}

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops/py.ts
function loads(text) {
  return JSON.parse(text, (_key, value, context) => {
    if (typeof value !== "number" || context?.source === void 0) return value;
    if (/[.eE]/.test(context.source)) return new PyFloat(value);
    return Number.isSafeInteger(value) ? value : BigInt(context.source);
  });
}

// vfs-bench-2/datasets/liveclawbench/mocks/upstream/instance.ts
import { DatabaseSync } from "node:sqlite";
var self = {
  env: {},
  /** Path prefixes of upstream's image, and the host directory each reads from. */
  map: {},
  /** The time outside a request: the run's when its copy was made. */
  startMs: 0,
  current: void 0,
  /** The files written outside a request. */
  scratchFiles: /* @__PURE__ */ new Map(),
  /** The paths a request wrote or removed. */
  touched: /* @__PURE__ */ new Set(),
  /** PRAGMAs the mock set that a connection keeps, by name. */
  pragmas: /* @__PURE__ */ new Map()
};
var RealDate = globalThis.Date;
var __vfsbenchEnv = new Proxy({}, {
  get: (_t, name) => typeof name === "string" ? self.env[name] : void 0,
  set: (_t, name, value) => {
    if (typeof name === "string") self.env[name] = value === void 0 ? void 0 : String(value);
    return true;
  },
  has: (_t, name) => typeof name === "string" && self.env[name] !== void 0,
  deleteProperty: (_t, name) => {
    if (typeof name === "string") delete self.env[name];
    return true;
  },
  ownKeys: () => Object.keys(self.env).filter((k) => self.env[k] !== void 0),
  getOwnPropertyDescriptor: (_t, name) => typeof name === "string" && self.env[name] !== void 0 ? { value: self.env[name], enumerable: true, configurable: true, writable: true } : void 0
});
function sqliteTime(ms) {
  return new RealDate(ms).toISOString().slice(0, 19).replace("T", " ");
}
var builtIn;
var TIME_FUNCTIONS = ["datetime", "date", "time", "julianday", "strftime", "unixepoch"];
function timed(connection, now) {
  for (const name of TIME_FUNCTIONS) {
    connection.function(name, { varargs: true, deterministic: false }, (...args) => {
      const at2 = sqliteTime(now());
      const given = args.length === 0 && name !== "strftime" ? [at2] : args.map((a) => a === "now" ? at2 : a);
      builtIn ??= new DatabaseSync(":memory:");
      const marks = given.map(() => "?").join(", ");
      return builtIn.prepare(`SELECT ${name}(${marks}) AS v`).get(...given).v;
    });
  }
  return connection;
}
function openRun(file, now, options) {
  return timed(options === void 0 ? new DatabaseSync(file) : new DatabaseSync(file, options), now);
}

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops/sqlite.ts
var SqliteError = class extends Error {
  /** `IntegrityError`, `OperationalError` or the like. */
  kind;
  constructor(kind, message) {
    super(message);
    this.kind = kind;
  }
};
function pythonError(error) {
  const e = error;
  const message = (e.message ?? String(error)).replace(/^SQLITE_\w+: /, "");
  const code = (e.errcode ?? 0) & 255;
  const kind = code === 19 ? "IntegrityError" : code === 20 ? "IntegrityError" : code === 25 ? "ProgrammingError" : "OperationalError";
  return new SqliteError(kind, message);
}
function bindable(value) {
  if (value === void 0 || value === null) return null;
  if (typeof value === "boolean") return value ? 1n : 0n;
  if (value instanceof PyFloat) return value.v;
  if (typeof value === "number") return Number.isInteger(value) ? BigInt(value) : value;
  if (typeof value === "bigint") {
    if (value > 2n ** 63n - 1n || value < -(2n ** 63n)) throw new SqliteError("OverflowError", "Python int too large to convert to SQLite INTEGER");
    return value;
  }
  if (typeof value === "string") return value;
  if (ArrayBuffer.isView(value)) return value;
  throw new SqliteError("ProgrammingError", `Error binding parameter - probably unsupported type.`);
}
function readable(value) {
  if (typeof value === "bigint") return value >= -(2n ** 53n) && value <= 2n ** 53n ? Number(value) : value;
  if (typeof value === "number") return new PyFloat(value);
  return value;
}
var WRITE = /^\s*(?:INSERT|UPDATE|DELETE|REPLACE)\b/i;
var Cursor = class {
  rows;
  at = 0;
  /** `cursor.lastrowid`: the last INSERT's row, else what it was. */
  lastrowid;
  /** `cursor.rowcount`: the rows a write changed, -1 for a query. */
  rowcount;
  /** `cursor.description`'s names. */
  columns;
  constructor(rows2, columns, lastrowid, rowcount) {
    this.rows = rows2;
    this.columns = columns;
    this.lastrowid = lastrowid;
    this.rowcount = rowcount;
  }
  fetchone() {
    return this.at < this.rows.length ? this.rows[this.at++] : null;
  }
  fetchall() {
    const out = this.rows.slice(this.at);
    this.at = this.rows.length;
    return out;
  }
};
var Conn = class {
  db;
  open = false;
  lastrowid = null;
  constructor(file, now) {
    this.db = openRun(file, now, { enableDoubleQuotedStringLiterals: true });
  }
  /** `conn.execute(sql, params)`. */
  execute(sql, params = []) {
    if (WRITE.test(sql) && !this.open) this.begin();
    if (/^\s*BEGIN\b/i.test(sql)) {
      this.begin();
      return new Cursor([], [], this.lastrowid, -1);
    }
    if (/^\s*(COMMIT|END)\b/i.test(sql)) {
      this.commit();
      return new Cursor([], [], this.lastrowid, -1);
    }
    if (/^\s*ROLLBACK\s*;?\s*$/i.test(sql)) {
      this.rollback();
      return new Cursor([], [], this.lastrowid, -1);
    }
    let statement;
    try {
      statement = this.db.prepare(rewrite(sql));
    } catch (error) {
      throw pythonError(error);
    }
    statement.setReadBigInts(true);
    const columns = statement.columns().map((c) => c.name);
    try {
      if (columns.length > 0) {
        const raw = Array.isArray(params) ? statement.all(...params.map(bindable)) : statement.all(named(params));
        const rows2 = raw.map((r) => {
          const row = {};
          for (const c of columns) row[c] = readable(r[c]);
          return row;
        });
        return new Cursor(rows2, columns, this.lastrowid, -1);
      }
      const result = Array.isArray(params) ? statement.run(...params.map(bindable)) : statement.run(named(params));
      if (/^\s*(INSERT|REPLACE)\b/i.test(sql)) this.lastrowid = Number(result.lastInsertRowid);
      return new Cursor([], [], this.lastrowid, WRITE.test(sql) ? Number(result.changes) : -1);
    } catch (error) {
      throw pythonError(error);
    }
  }
  /** `conn.executescript(sql)`: commits first, then runs the script as it is. */
  executescript(sql) {
    this.commit();
    try {
      this.db.exec(rewrite(sql));
    } catch (error) {
      throw pythonError(error);
    }
  }
  begin() {
    if (this.open) return;
    this.db.exec("BEGIN");
    this.open = true;
  }
  commit() {
    if (!this.open) return;
    this.db.exec("COMMIT");
    this.open = false;
  }
  rollback() {
    if (!this.open) return;
    this.db.exec("ROLLBACK");
    this.open = false;
  }
  /** `conn.close()`: what was not committed is rolled back. */
  close() {
    try {
      this.rollback();
    } finally {
      this.db.close();
    }
  }
};
function named(params) {
  const out = {};
  for (const [k, v] of Object.entries(params)) out[k] = bindable(v);
  return out;
}
function rewrite(sql) {
  return sql.split(/('(?:[^']|'')*')/).map(
    (part, i) => i % 2 === 1 ? part : part.replace(/\bCURRENT_TIMESTAMP\b/gi, "(datetime('now'))").replace(/\bCURRENT_DATE\b/gi, "(date('now'))").replace(/\bCURRENT_TIME\b/gi, "(time('now'))")
  ).join("");
}

// vfs-bench-2/datasets/erpbench/mocks/erpbench/py.ts
var PyExc = class extends Error {
  kind;
  constructor(kind, message) {
    super(message);
    this.kind = kind;
  }
};
var valueError = (message) => new PyExc("ValueError", message);
var typeError = (message) => new PyExc("TypeError", message);
function caught(error) {
  return error instanceof PyExc || error instanceof PyError;
}
var isDict = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof PyFloat) && !(v instanceof Uint8Array);
function at(d, key) {
  if (!Object.hasOwn(d, key)) throw new PyExc("KeyError", repr(key));
  return d[key];
}
function get(obj, key, fallback = null) {
  if (!isDict(obj)) throw new PyExc("AttributeError", `'${pyType(obj)}' object has no attribute 'get'`);
  return Object.hasOwn(obj, key) ? obj[key] : fallback;
}
function put(d, key, value) {
  Object.defineProperty(d, key, { value, enumerable: true, writable: true, configurable: true });
}
function lowerOf(x) {
  if (typeof x !== "string") throw new PyExc("AttributeError", `'${pyType(x)}' object has no attribute 'lower'`);
  return x.toLowerCase();
}
function reSubject(x) {
  if (typeof x !== "string") throw typeError(`expected string or bytes-like object, got '${pyType(x)}'`);
  return x;
}
var isNumber = (x) => typeof x === "number" || typeof x === "bigint" || typeof x === "boolean" || x instanceof PyFloat;
var asNum = (x) => x instanceof PyFloat ? x.v : Number(x);
function pyInt(x) {
  if (typeof x === "boolean") return x ? 1 : 0;
  if (typeof x === "number" || typeof x === "bigint") return x;
  if (x instanceof PyFloat) {
    if (Number.isNaN(x.v)) throw valueError("cannot convert float NaN to integer");
    if (!Number.isFinite(x.v)) throw new Error("cannot convert float infinity to integer");
    return Math.trunc(x.v) || 0;
  }
  if (typeof x === "string") {
    const cs = Array.from(x);
    let a = 0;
    let b = cs.length;
    while (a < b && isspace(cs[a])) a++;
    while (b > a && isspace(cs[b - 1])) b--;
    const t = asciiDigits(cs.slice(a, b).join(""));
    if (!/^[+-]?\d(?:_?\d)*$/.test(t)) throw valueError(`invalid literal for int() with base 10: ${repr(x)}`);
    const n = BigInt(t.replace(/_/g, ""));
    return n >= -(2n ** 53n) && n <= 2n ** 53n ? Number(n) : n;
  }
  throw typeError(`int() argument must be a string, a bytes-like object or a real number, not '${pyType(x)}'`);
}
function pyLoads(text) {
  const mark = `\0${crypto.randomUUID()}`;
  let json3 = text;
  if (/NaN|Infinity/.test(text)) {
    json3 = "";
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        json3 += c;
        if (c === "\\") json3 += text[++i] ?? "";
        else if (c === '"') quoted = false;
        continue;
      }
      const token = /^(?:-?Infinity|NaN)/.exec(text.slice(i, i + 9))?.[0];
      if (token) {
        json3 += JSON.stringify(mark + token);
        i += token.length - 1;
      } else {
        quoted = c === '"';
        json3 += c;
      }
    }
  }
  return JSON.parse(json3, (_key, value, context) => {
    if (typeof value === "string" && value.startsWith(mark)) return new PyFloat(Number(value.slice(mark.length)));
    if (typeof value !== "number" || context?.source === void 0) return value;
    if (/[.eE]/.test(context.source)) return new PyFloat(value);
    return Number.isSafeInteger(value) ? value : BigInt(context.source);
  });
}
function deepcopy(v) {
  if (Array.isArray(v)) return v.map(deepcopy);
  if (isDict(v)) {
    const out = {};
    for (const [k, x] of Object.entries(v)) put(out, k, deepcopy(x));
    return out;
  }
  return v;
}
function cmpCodePoints(a, b) {
  const x = Array.from(a);
  const y = Array.from(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const c = x[i].codePointAt(0) - y[i].codePointAt(0);
    if (c !== 0) return c;
  }
  return x.length - y.length;
}
function jsonStr(s) {
  let out = '"';
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (ch === '"') out += '\\"';
    else if (ch === "\\") out += "\\\\";
    else if (ch === "\n") out += "\\n";
    else if (ch === "\r") out += "\\r";
    else if (ch === "	") out += "\\t";
    else if (ch === "\b") out += "\\b";
    else if (ch === "\f") out += "\\f";
    else if (c < 32) out += `\\u${c.toString(16).padStart(4, "0")}`;
    else out += ch;
  }
  return out + '"';
}
function jsonFloat(v) {
  if (Number.isNaN(v)) return "NaN";
  if (!Number.isFinite(v)) return v > 0 ? "Infinity" : "-Infinity";
  return reprFloat(v);
}
function dumps(v, compact = false) {
  const [item, kv] = compact ? [",", ":"] : [", ", ": "];
  const write = (x) => {
    if (x === null || x === void 0) return "null";
    if (x instanceof PyFloat) return jsonFloat(x.v);
    if (typeof x === "number") return Number.isInteger(x) ? String(x) : jsonFloat(x);
    if (typeof x === "bigint") return x.toString();
    if (typeof x === "boolean") return x ? "true" : "false";
    if (typeof x === "string") return jsonStr(x);
    if (Array.isArray(x)) return `[${x.map(write).join(item)}]`;
    const keys = Object.keys(x).sort(cmpCodePoints);
    return `{${keys.map((k) => `${jsonStr(k)}${kv}${write(x[k])}`).join(item)}}`;
  };
  return write(v);
}

// vfs-bench-2/datasets/erpbench/mocks/erpbench/run.ts
import { readFileSync } from "node:fs";
import { join as join2 } from "node:path";

// vfs-bench-2/datasets/erpbench/mocks/erpbench/world.ts
var AS_OF = "2026-02-09T09:00:00Z";
var AS_OF_DATE = "2026-02-09";
var SERVER_BY_PREFIX = {
  erpbench: "erpbench",
  oracle_fusion: "oracle_fusion",
  gmail: "gmail",
  google_drive: "google_drive",
  google_sheets: "google_sheets",
  slack: "slack"
};
var json = (v) => dumps(v, true);
function decode(row) {
  if (row === null) return null;
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (k.endsWith("_json")) put(out, k.slice(0, -5), loads(v));
    else put(out, k, v);
  }
  return out;
}
var TABLES = [
  "tenants",
  "users",
  "items",
  "customers",
  "suppliers",
  "sales_orders",
  "shipments",
  "shipment_lines",
  "receivables_invoices",
  "standard_receipts",
  "onhand_balances",
  "purchase_orders",
  "purchase_order_lines",
  "purchase_requisitions",
  "receiving_receipt_requests",
  "ap_invoices",
  "invoice_holds",
  "workers",
  "document_records",
  "absences",
  "channel_orders",
  "mail_messages",
  "mail_drafts",
  "drive_files",
  "spreadsheets",
  "sheet_changes",
  "chat_messages",
  "chat_posts",
  "decisions",
  "submissions",
  "audit_log"
];
function snapshot(conn) {
  const out = {};
  for (const table2 of TABLES) put(out, table2, conn.execute(`SELECT * FROM ${table2} ORDER BY 1`).fetchall().map((row) => decode(row)));
  return out;
}
var plus = (a, b) => new PyFloat(asNum(a) + asNum(b));
var times = (q, p) => new PyFloat(Number(q) * p.v);
var or = (x, y) => truthy(x) ? x : y;
function lookup(d, key) {
  if (Array.isArray(key) || isDict(key)) throw typeError(`unhashable type: '${pyType(key)}'`);
  return typeof key === "string" && Object.hasOwn(d, key) ? d[key] : null;
}
function store(d, key, value) {
  if (Array.isArray(key) || isDict(key)) throw typeError(`unhashable type: '${pyType(key)}'`);
  if (typeof key !== "string") throw typeError(`'<' not supported between instances of '${pyType(key)}' and 'str'`);
  put(d, key, value);
}
var World = class _World {
  task;
  model;
  world;
  short;
  code;
  conn;
  constructor(kit, conn) {
    this.task = kit.task;
    this.model = kit.model;
    this.world = kit.model.world;
    this.short = this.world.short;
    this.code = kit.task.tenant_code;
    this.conn = conn;
  }
  /** `connection.execute`, refusing a parameter Python's sqlite3 cannot bind as it does. */
  ex(sql, params = []) {
    params.forEach((p, i) => {
      if (Array.isArray(p) || isDict(p)) throw new PyExc("ProgrammingError", `Error binding parameter ${i + 1}: type '${pyType(p)}' is not supported`);
    });
    return this.conn.execute(sql, params);
  }
  row(sql, params) {
    return decode(this.ex(sql, params).fetchone());
  }
  one(sql, params) {
    const value = this.row(sql, params);
    if (value === null) throw valueError("record not found");
    return value;
  }
  all(sql, params = []) {
    return this.ex(sql, params).fetchall().map((r) => decode(r) ?? {});
  }
  count(sql, params) {
    return Object.values(this.ex(sql, params).fetchone())[0];
  }
  audit(tool, target, payload) {
    this.ex("INSERT INTO audit_log(task_id, tool, target, payload_json) VALUES (?, ?, ?, ?)", [get(payload, "task_id"), tool, target, json(payload)]);
  }
  assertTask(a) {
    if (!pyEq(get(a, "task_id"), this.task.task_id)) throw valueError("write is outside the active task scope");
  }
  /** `_q_filters`. */
  static qFilters(q) {
    const filters = /* @__PURE__ */ new Map();
    if (!truthy(q)) return filters;
    for (const clause of reSubject(q).split(/\s+and\s+/i)) {
      const match = /^\s*([A-Za-z_]+)\s*=\s*'?([^']*)'?\s*$/.exec(clause);
      if (match) filters.set(match[1], match[2]);
    }
    return filters;
  }
  filtered(table2, q, mapping, order) {
    const clauses = ["tenant_code = ?"];
    const values = [this.code];
    for (const [field, value] of _World.qFilters(q)) {
      const column2 = Object.hasOwn(mapping, field) ? mapping[field] : void 0;
      if (column2) {
        clauses.push(`${column2} = ?`);
        values.push(value);
      }
    }
    return this.all(`SELECT * FROM ${table2} WHERE ${clauses.join(" AND ")} ORDER BY ${order}`, values);
  }
  dispatch(tool, a) {
    const code = this.code;
    const short = this.short;
    const model = this.model;
    const task = this.task;
    switch (tool) {
      case "erpbench.get_task": {
        if (!pyEq(at(a, "task_id"), task.task_id)) throw valueError("task not found");
        return {
          task_id: task.task_id,
          prompt: task.prompt,
          tenant_code: code,
          company: task.company,
          as_of: AS_OF,
          answer_schema: task.answer_schema,
          decision_options: task.decision_options.map((o) => ({ id: o.id, label: o.label })),
          status_options: deepcopy(task.status_options),
          register_contract: deepcopy(task.register_contract),
          allowed_write_tools: task.allowed_write_tools,
          ops_channel: `#ops-${short.toLowerCase()}`,
          handoff: "Save one review-only email draft that names the selected decision option id, the primary ERP record number and the key figures; post one handoff to the ops channel that states the decision status id; both stay draft_for_review. Write the register row exactly as the register contract lists its columns, record the decision, then submit the structured answer. Change only the ERP records this request is about."
        };
      }
      case "erpbench.get_decision":
        return this.one("SELECT * FROM decisions WHERE task_id = ?", [at(a, "task_id")]);
      case "erpbench.get_submission":
        return this.one("SELECT * FROM submissions WHERE task_id = ?", [at(a, "task_id")]);
      case "erpbench.record_decision": {
        this.assertTask(a);
        const decisionId = `DECISION-${str(at(a, "task_id"))}`;
        this.ex("INSERT OR REPLACE INTO decisions VALUES (?, ?, ?, ?, ?, ?, ?)", [
          decisionId,
          at(a, "task_id"),
          at(a, "decision"),
          at(a, "status"),
          at(a, "primary_record"),
          at(a, "rationale"),
          json(at(a, "source_refs"))
        ]);
        this.audit(tool, decisionId, a);
        return this.one("SELECT * FROM decisions WHERE decision_id = ?", [decisionId]);
      }
      case "erpbench.submit_answer": {
        this.assertTask(a);
        if (!isDict(at(a, "answers"))) throw valueError("answers must be an object");
        this.ex("INSERT OR REPLACE INTO submissions VALUES (?, ?)", [at(a, "task_id"), json(at(a, "answers"))]);
        this.audit(tool, at(a, "task_id"), a);
        return { task_id: at(a, "task_id"), answers: at(a, "answers"), durable: true };
      }
      // ---- Oracle: product master, customers, orders ----
      case "oracle_fusion.items.list": {
        const rows2 = this.filtered("items", get(a, "q"), { OrganizationCode: "organization_code", ItemNumber: "item_number", ItemStatusValue: "item_status" }, "item_number");
        return {
          items: rows2.map((r) => ({
            ItemId: r.item_id,
            ItemNumber: r.item_number,
            ItemDescription: r.description,
            OrganizationCode: r.organization_code,
            PrimaryUOMValue: r.primary_uom,
            ListPrice: r.list_price,
            ItemStatusValue: r.item_status,
            PriceEffectiveDate: r.price_effective_date
          })),
          count: rows2.length
        };
      }
      case "oracle_fusion.items.update": {
        this.assertTask(a);
        const item = this.one("SELECT * FROM items WHERE item_id = ? AND tenant_code = ?", [at(a, "ItemId"), code]);
        if (item.item_status !== "Active") throw valueError("cannot update the price of an inactive item");
        const price = at(a, "ListPrice");
        if (!isNumber(price) || asNum(price) <= 0) throw valueError("ListPrice must be a positive number");
        this.ex("UPDATE items SET list_price = ?, price_effective_date = ?, last_task_id = ? WHERE item_id = ?", [
          round(toFloat(at(a, "ListPrice")), 2),
          at(a, "EffectiveDate"),
          at(a, "task_id"),
          at(a, "ItemId")
        ]);
        this.audit(tool, str(at(a, "ItemId")), a);
        const r = this.one("SELECT * FROM items WHERE item_id = ?", [at(a, "ItemId")]);
        return { ItemId: r.item_id, ItemNumber: r.item_number, ListPrice: r.list_price, PriceEffectiveDate: r.price_effective_date, LastUpdateDate: AS_OF };
      }
      case "oracle_fusion.customer_account_activities.get": {
        const customer = this.one("SELECT * FROM customers WHERE customer_number = ? AND tenant_code = ?", [at(a, "AccountId"), code]);
        const invoices = this.all("SELECT * FROM receivables_invoices WHERE bill_to_customer_number = ? AND tenant_code = ? ORDER BY due_date", [at(a, "AccountId"), code]);
        const open = invoices.filter((r) => r.balance_due.v > 0);
        const pastDue = open.filter((r) => r.due_date < AS_OF_DATE);
        const balances = (rows2) => rows2.map((r) => r.balance_due.v);
        return {
          AccountId: customer.customer_number,
          CustomerName: customer.name,
          CreditLimit: customer.credit_limit,
          CreditHoldFlag: truthy(customer.credit_hold),
          PaymentTerms: customer.payment_terms,
          OpenTransactions: open.length,
          OpenReceivablesAmount: round(fsum(balances(open)), 2),
          PastDueAmount: round(fsum(balances(pastDue)), 2),
          AsOfDate: AS_OF_DATE
        };
      }
      case "oracle_fusion.sales_orders.list": {
        const rows2 = this.filtered(
          "sales_orders",
          get(a, "q"),
          { CustomerPONumber: "customer_po_number", SourceTransactionSystem: "source_transaction_system", BuyingPartyNumber: "buying_party_number", OrderNumber: "order_number", Status: "status" },
          "order_number"
        );
        return { items: rows2.map((r) => this.orderView(r, false)), count: rows2.length };
      }
      case "oracle_fusion.sales_orders.get":
        return this.orderView(this.one("SELECT * FROM sales_orders WHERE order_number = ? AND tenant_code = ?", [at(a, "OrderKey"), code]), true);
      case "oracle_fusion.sales_orders.create": {
        this.assertTask(a);
        const lines = or(get(a, "lines"), []);
        if (!Array.isArray(lines)) throw valueError("lines must be an array");
        if (lines.length === 0 && get(a, "OrderTotal") === null) throw valueError("an order needs lines or an OrderTotal");
        let total = new PyFloat(0);
        const normalized = [];
        for (const line2 of lines) {
          const item = this.row("SELECT * FROM items WHERE item_number = ? AND tenant_code = ?", [get(line2, "ProductNumber"), code]);
          if (item === null) throw valueError(`unknown item ${str(get(line2, "ProductNumber"))}`);
          if (item.item_status !== "Active") throw valueError(`item ${str(item.item_number)} is inactive and cannot be ordered`);
          const quantity = pyInt(or(get(line2, "OrderedQuantity"), 0));
          if (quantity <= 0) throw valueError("OrderedQuantity must be positive");
          const price = toFloat(get(line2, "UnitListPrice", item.list_price));
          total = plus(total, times(quantity, price));
          normalized.push({ ProductNumber: item.item_number, OrderedQuantity: quantity, OrderedUOM: get(line2, "OrderedUOM", "EA"), UnitListPrice: round(price, 2) });
        }
        if (lines.length === 0) total = toFloat(at(a, "OrderTotal"));
        const existing = this.row("SELECT * FROM sales_orders WHERE source_transaction_number = ? AND source_transaction_system = ? AND tenant_code = ?", [
          at(a, "SourceTransactionNumber"),
          at(a, "SourceTransactionSystem"),
          code
        ]);
        if (existing !== null) throw valueError(`source transaction ${str(at(a, "SourceTransactionNumber"))} already exists as ${str(existing.order_number)}`);
        let orderNumber;
        if (pyEq(at(a, "SourceTransactionSystem"), this.world.channel)) {
          const channelRow = this.row("SELECT * FROM channel_orders WHERE channel_order_id = ? AND tenant_code = ? ORDER BY row_id", [at(a, "SourceTransactionNumber"), code]);
          if (channelRow === null) throw valueError("channel order not found in the export");
          const createRows = model.channel_order_sync.rows.filter((r) => r.disposition === "create");
          const index2 = createRows.findIndex((r) => pyEq(r.channel_order_id, at(a, "SourceTransactionNumber")));
          const position = index2 < 0 ? createRows.length + 1 : index2 + 1;
          orderNumber = `SO-${short}-${52e3 + position * 7}`;
        } else {
          orderNumber = `SO-${short}-${5e4 + pyLen(at(a, "CustomerPONumber"))}`;
          if (this.row("SELECT 1 FROM sales_orders WHERE order_number = ?", [orderNumber])) {
            orderNumber = `${orderNumber}-${this.count("SELECT COUNT(*) FROM sales_orders WHERE last_task_id = ?", [at(a, "task_id")]) + 1}`;
          }
        }
        const status = truthy(at(a, "SubmittedFlag")) ? "Booked" : "Draft";
        const buyerName = get(a, "BuyingPartyName");
        this.ex("INSERT INTO sales_orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
          orderNumber,
          code,
          at(a, "SourceTransactionNumber"),
          at(a, "SourceTransactionSystem"),
          get(a, "BuyingPartyNumber"),
          truthy(buyerName) ? buyerName : this.customerName(get(a, "BuyingPartyNumber")),
          at(a, "CustomerPONumber"),
          at(a, "TransactionType"),
          at(a, "RequestedFulfillmentOrganizationCode"),
          truthy(at(a, "SubmittedFlag")) ? 1 : 0,
          status,
          round(total, 2),
          json(normalized),
          "analyst",
          `MSG-${str(at(a, "task_id"))}-REQUEST`,
          AS_OF,
          at(a, "task_id")
        ]);
        this.audit(tool, orderNumber, a);
        return this.orderView(this.one("SELECT * FROM sales_orders WHERE order_number = ?", [orderNumber]), true);
      }
      case "oracle_fusion.shipments.list": {
        const rows2 = this.filtered("shipments", get(a, "q"), { Shipment: "shipment", ShipmentStatus: "shipment_status", OrganizationCode: "organization_code" }, "shipment");
        return {
          items: rows2.map((r) => ({
            Shipment: r.shipment,
            ShipmentStatus: r.shipment_status,
            OrganizationCode: r.organization_code,
            ShipToCustomer: r.ship_to_customer,
            Order: r.order_number,
            PlannedShipDate: r.planned_ship_date
          })),
          count: rows2.length
        };
      }
      case "oracle_fusion.shipment_lines.list": {
        const rows2 = this.filtered("shipment_lines", get(a, "q"), { Shipment: "shipment", Item: "item_number", LineStatus: "line_status" }, "shipment, line_number");
        return { items: rows2.map((r) => this.shipmentLineView(r)), count: rows2.length };
      }
      case "oracle_fusion.shipment_lines.update": {
        this.assertTask(a);
        const line2 = this.one("SELECT * FROM shipment_lines WHERE shipment_line_id = ? AND tenant_code = ?", [at(a, "ShipmentLine"), code]);
        if (line2.line_status !== "Staged") throw valueError("only staged shipment lines can be updated");
        const quantity = pyInt(at(a, "ShippedQuantity"));
        if (quantity < 0 || quantity > line2.requested_quantity) throw valueError("ShippedQuantity must be between 0 and the requested quantity");
        this.ex("UPDATE shipment_lines SET shipped_quantity = ?, comments = ?, last_task_id = ? WHERE shipment_line_id = ?", [quantity, get(a, "Comments"), at(a, "task_id"), at(a, "ShipmentLine")]);
        this.audit(tool, str(at(a, "ShipmentLine")), a);
        return { ...this.shipmentLineView(this.one("SELECT * FROM shipment_lines WHERE shipment_line_id = ?", [at(a, "ShipmentLine")])), LastUpdateDate: AS_OF };
      }
      case "oracle_fusion.receivables_invoices.list": {
        const rows2 = this.filtered(
          "receivables_invoices",
          get(a, "q"),
          { BillToCustomerNumber: "bill_to_customer_number", InvoiceStatus: "invoice_status", TransactionNumber: "transaction_number" },
          "due_date"
        );
        return { items: rows2.map((r) => this.invoiceView(r)), count: rows2.length };
      }
      case "oracle_fusion.receivables_invoices.get":
        return this.invoiceView(this.one("SELECT * FROM receivables_invoices WHERE customer_transaction_id = ? AND tenant_code = ?", [at(a, "CustomerTransactionId"), code]));
      case "oracle_fusion.standard_receipts.list": {
        const rows2 = this.filtered("standard_receipts", get(a, "q"), { CustomerAccountNumber: "customer_account_number", ReceiptNumber: "receipt_number" }, "receipt_date");
        return { items: rows2.map((r) => this.receiptView(r)), count: rows2.length };
      }
      case "oracle_fusion.standard_receipts.create": {
        this.assertTask(a);
        this.one("SELECT * FROM customers WHERE customer_number = ? AND tenant_code = ?", [at(a, "CustomerAccountNumber"), code]);
        if (this.row("SELECT 1 FROM standard_receipts WHERE receipt_number = ? AND tenant_code = ?", [at(a, "ReceiptNumber"), code])) {
          throw valueError("receipt number already exists");
        }
        const references = at(a, "remittanceReferences");
        if (!Array.isArray(references) || references.length === 0) throw valueError("remittanceReferences must list the invoices covered");
        let applied = new PyFloat(0);
        for (const reference of references) {
          const invoice = this.row("SELECT * FROM receivables_invoices WHERE transaction_number = ? AND tenant_code = ?", [get(reference, "ReferenceNumber"), code]);
          if (invoice === null) throw valueError(`unknown invoice ${str(get(reference, "ReferenceNumber"))}`);
          if (!pyEq(invoice.bill_to_customer_number, at(a, "CustomerAccountNumber"))) throw valueError("invoice belongs to a different customer account");
          const amount = toFloat(get(reference, "ApplyAmount", invoice.balance_due));
          if (amount.v <= 0 || amount.v > invoice.balance_due.v + 5e-3) throw valueError("ApplyAmount exceeds the open balance");
          applied = plus(applied, amount);
        }
        if (Math.abs(applied.v - toFloat(at(a, "ReceiptAmount")).v) > 5e-3) throw valueError("applications must equal the receipt amount");
        for (const reference of references) {
          const invoice = this.one("SELECT * FROM receivables_invoices WHERE transaction_number = ? AND tenant_code = ?", [at(reference, "ReferenceNumber"), code]);
          const balance = round(new PyFloat(invoice.balance_due.v - toFloat(get(reference, "ApplyAmount", invoice.balance_due)).v), 2);
          this.ex("UPDATE receivables_invoices SET balance_due = ?, invoice_status = ?, last_task_id = ? WHERE customer_transaction_id = ?", [
            balance,
            balance.v <= 5e-3 ? "Closed" : "Open",
            at(a, "task_id"),
            invoice.customer_transaction_id
          ]);
        }
        const receiptId = model.receivables_collection.new_receipt_id + this.count("SELECT COUNT(*) FROM standard_receipts WHERE last_task_id = ?", [at(a, "task_id")]);
        this.ex("INSERT INTO standard_receipts VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
          receiptId,
          code,
          at(a, "ReceiptNumber"),
          round(toFloat(at(a, "ReceiptAmount")), 2),
          at(a, "ReceiptDate"),
          at(a, "CustomerAccountNumber"),
          at(a, "ReceiptMethod"),
          at(a, "BusinessUnit"),
          at(a, "Currency"),
          "Applied",
          json(references),
          "analyst",
          at(a, "task_id")
        ]);
        this.audit(tool, at(a, "ReceiptNumber"), a);
        return this.receiptView(this.one("SELECT * FROM standard_receipts WHERE standard_receipt_id = ?", [receiptId]));
      }
      // ---- Oracle: inventory and procurement ----
      case "oracle_fusion.onhand_balances.list": {
        const rows2 = this.filtered("onhand_balances", get(a, "q"), { OrganizationCode: "organization_code", ItemNumber: "item_number", Subinventory: "subinventory" }, "item_number");
        return {
          items: rows2.map((r) => ({
            OrganizationCode: r.organization_code,
            ItemNumber: r.item_number,
            Subinventory: r.subinventory,
            OnhandQuantity: r.onhand_quantity,
            ReservedQuantity: r.reserved_quantity,
            AvailableToReserve: r.onhand_quantity - r.reserved_quantity
          })),
          count: rows2.length
        };
      }
      case "oracle_fusion.purchase_orders.list": {
        const rows2 = this.filtered("purchase_orders", get(a, "q"), { Supplier: "supplier", Status: "status", OrderNumber: "po_number", SupplierNumber: "supplier_number" }, "po_number");
        return { items: rows2.map((r) => this.poView(r)), count: rows2.length };
      }
      case "oracle_fusion.purchase_orders.get":
        return this.poView(this.one("SELECT * FROM purchase_orders WHERE po_number = ? AND tenant_code = ?", [at(a, "purchaseOrdersUniqID"), code]));
      case "oracle_fusion.purchase_order_lines.list": {
        this.one("SELECT * FROM purchase_orders WHERE po_number = ? AND tenant_code = ?", [at(a, "purchaseOrdersUniqID"), code]);
        const rows2 = this.all("SELECT * FROM purchase_order_lines WHERE po_number = ? AND tenant_code = ? ORDER BY line_number", [at(a, "purchaseOrdersUniqID"), code]);
        return {
          items: rows2.map((r) => ({
            POLineId: r.po_line_id,
            LineNumber: r.line_number,
            Item: r.item_number,
            Quantity: r.quantity,
            UnitPrice: r.unit_price,
            ReceivedQuantity: r.received_quantity,
            PromisedDeliveryDate: r.promised_date
          })),
          count: rows2.length
        };
      }
      case "oracle_fusion.suppliers.list": {
        let rows2 = this.all("SELECT * FROM suppliers WHERE tenant_code = ? ORDER BY supplier_number", [code]);
        const numbers = reSubject(or(get(a, "q"), "")).match(/SUP-[A-Z0-9-]+/g) ?? [];
        if (numbers.length > 0) rows2 = rows2.filter((r) => numbers.includes(r.supplier_number));
        return {
          items: rows2.map((r) => ({
            SupplierId: r.supplier_number,
            SupplierNumber: r.supplier_number,
            Supplier: r.name,
            LeadTimeDays: r.lead_time_days,
            ExpeditePremiumPct: r.expedite_premium_pct,
            Status: r.supplier_status
          })),
          count: rows2.length
        };
      }
      case "oracle_fusion.purchase_requisitions.create": {
        this.assertTask(a);
        const lines = at(a, "lines");
        if (!Array.isArray(lines) || lines.length === 0) throw valueError("a requisition needs at least one line");
        const normalized = [];
        let total = new PyFloat(0);
        for (const line2 of lines) {
          const item = this.row("SELECT * FROM items WHERE item_number = ? AND tenant_code = ?", [get(line2, "ItemNumber"), code]);
          if (item === null || item.item_status !== "Active") throw valueError(`item ${str(get(line2, "ItemNumber"))} cannot be requisitioned`);
          const quantity = pyInt(or(get(line2, "Quantity"), 0));
          if (quantity <= 0) throw valueError("Quantity must be positive");
          const price = round(toFloat(get(line2, "UnitPrice", item.unit_cost)), 2);
          total = plus(total, times(quantity, price));
          normalized.push({
            ItemNumber: item.item_number,
            Quantity: quantity,
            UOM: get(line2, "UOM", "EA"),
            UnitPrice: price,
            Supplier: get(line2, "Supplier"),
            RequestedDeliveryDate: get(line2, "RequestedDeliveryDate")
          });
        }
        const reorder = model.inventory_reorder;
        const count2 = this.count("SELECT COUNT(*) FROM purchase_requisitions WHERE last_task_id = ?", [at(a, "task_id")]);
        const number = count2 === 0 ? reorder.requisition_number : `${str(reorder.requisition_number)}-${count2 + 1}`;
        this.ex("INSERT INTO purchase_requisitions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
          number,
          reorder.requisition_id + count2,
          code,
          at(a, "RequisitioningBU"),
          at(a, "Preparer"),
          at(a, "Description"),
          at(a, "Justification"),
          "Incomplete",
          json(normalized),
          round(total, 2),
          "analyst",
          at(a, "task_id")
        ]);
        this.audit(tool, number, a);
        return this.requisitionView(this.one("SELECT * FROM purchase_requisitions WHERE requisition_number = ?", [number]));
      }
      case "oracle_fusion.purchase_requisitions.submit": {
        this.assertTask(a);
        const requisition = this.one("SELECT * FROM purchase_requisitions WHERE requisition_number = ? AND tenant_code = ?", [at(a, "purchaseRequisitionsUniqID"), code]);
        if (requisition.document_status !== "Incomplete") throw valueError("requisition is not in a submittable status");
        this.ex("UPDATE purchase_requisitions SET document_status = 'Pending approval', last_task_id = ? WHERE requisition_number = ?", [
          at(a, "task_id"),
          at(a, "purchaseRequisitionsUniqID")
        ]);
        this.audit(tool, at(a, "purchaseRequisitionsUniqID"), a);
        return this.requisitionView(this.one("SELECT * FROM purchase_requisitions WHERE requisition_number = ?", [at(a, "purchaseRequisitionsUniqID")]));
      }
      case "oracle_fusion.purchase_requisitions.get":
        return this.requisitionView(this.one("SELECT * FROM purchase_requisitions WHERE requisition_number = ? AND tenant_code = ?", [at(a, "purchaseRequisitionsUniqID"), code]));
      case "oracle_fusion.receiving_receipt_requests.list": {
        const rows2 = this.filtered("receiving_receipt_requests", get(a, "q"), { OrganizationCode: "organization_code", VendorName: "vendor_name" }, "header_interface_id");
        return {
          items: rows2.map((r) => ({
            HeaderInterfaceId: r.header_interface_id,
            ReceiptSourceCode: r.receipt_source_code,
            OrganizationCode: r.organization_code,
            VendorName: r.vendor_name,
            ProcessingStatusCode: r.processing_status,
            lines: r.lines
          })),
          count: rows2.length
        };
      }
      case "oracle_fusion.receiving_receipt_requests.create": {
        this.assertTask(a);
        const lines = at(a, "lines");
        if (!Array.isArray(lines) || lines.length === 0) throw valueError("a receipt request needs lines");
        const normalized = [];
        for (const line2 of lines) {
          const poLine = this.row("SELECT * FROM purchase_order_lines WHERE po_number = ? AND line_number = ? AND tenant_code = ?", [
            get(line2, "DocumentNumber"),
            get(line2, "DocumentLineNumber"),
            code
          ]);
          if (poLine === null) throw valueError("purchase-order line not found");
          const quantity = pyInt(or(get(line2, "Quantity"), 0));
          if (quantity <= 0 || Number(quantity) + poLine.received_quantity > poLine.quantity) {
            throw valueError("received quantity exceeds the open purchase-order quantity");
          }
          this.ex("UPDATE purchase_order_lines SET received_quantity = received_quantity + ?, last_task_id = ? WHERE po_line_id = ?", [quantity, at(a, "task_id"), poLine.po_line_id]);
          normalized.push({
            DocumentNumber: at(line2, "DocumentNumber"),
            DocumentLineNumber: pyInt(at(line2, "DocumentLineNumber")),
            ItemNumber: poLine.item_number,
            Quantity: quantity,
            TransactionType: get(line2, "TransactionType", "RECEIVE")
          });
        }
        const count2 = this.count("SELECT COUNT(*) FROM receiving_receipt_requests WHERE last_task_id = ?", [at(a, "task_id")]);
        const headerId = model.receiving_ap_match.receipt_header_id + count2;
        this.ex("INSERT INTO receiving_receipt_requests VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", [
          headerId,
          code,
          at(a, "ReceiptSourceCode"),
          at(a, "OrganizationCode"),
          get(a, "VendorName", ""),
          json(normalized),
          "SUCCESS",
          "analyst",
          at(a, "task_id")
        ]);
        this.audit(tool, str(headerId), a);
        return { HeaderInterfaceId: headerId, ReceiptSourceCode: at(a, "ReceiptSourceCode"), OrganizationCode: at(a, "OrganizationCode"), ProcessingStatusCode: "SUCCESS", lines: normalized };
      }
      // ---- Oracle: payables ----
      case "oracle_fusion.invoices.list": {
        const rows2 = this.filtered("ap_invoices", get(a, "q"), { Supplier: "supplier", InvoiceNumber: "invoice_number", BusinessUnit: "business_unit" }, "invoice_number");
        return { items: rows2.map((r) => this.apInvoiceView(r)), count: rows2.length };
      }
      case "oracle_fusion.invoices.get":
        return this.apInvoiceView(this.one("SELECT * FROM ap_invoices WHERE invoice_number = ? AND tenant_code = ?", [at(a, "invoicesUniqID"), code]));
      case "oracle_fusion.invoices.create": {
        this.assertTask(a);
        if (this.row("SELECT 1 FROM ap_invoices WHERE invoice_number = ? AND supplier = ? AND tenant_code = ?", [at(a, "InvoiceNumber"), at(a, "Supplier"), code])) {
          throw valueError("invoice already exists for this supplier");
        }
        const lines = at(a, "invoiceLines");
        if (!Array.isArray(lines) || lines.length === 0) throw valueError("an invoice needs lines");
        const normalized = [];
        let total = new PyFloat(0);
        for (const line2 of lines) {
          const poLine = this.row("SELECT * FROM purchase_order_lines WHERE po_number = ? AND line_number = ? AND tenant_code = ?", [
            get(line2, "PurchaseOrderNumber"),
            get(line2, "PurchaseOrderLineNumber"),
            code
          ]);
          if (poLine === null) throw valueError("purchase-order line not found for invoice matching");
          const quantity = pyInt(or(get(line2, "Quantity"), 0));
          const price = round(toFloat(or(get(line2, "UnitPrice"), 0)), 2);
          if (quantity <= 0 || price.v <= 0) throw valueError("invoice lines need positive quantity and price");
          total = plus(total, times(quantity, price));
          normalized.push({
            LineNumber: pyInt(get(line2, "LineNumber", normalized.length + 1)),
            PurchaseOrderNumber: at(line2, "PurchaseOrderNumber"),
            PurchaseOrderLineNumber: pyInt(at(line2, "PurchaseOrderLineNumber")),
            ItemNumber: poLine.item_number,
            Quantity: quantity,
            UnitPrice: price,
            ReceivedQuantity: poLine.received_quantity,
            PurchaseOrderPrice: poLine.unit_price
          });
        }
        if (Math.abs(total.v - toFloat(at(a, "InvoiceAmount")).v) > 5e-3) throw valueError("InvoiceAmount must equal the sum of the lines");
        const count2 = this.count("SELECT COUNT(*) FROM ap_invoices WHERE last_task_id = ?", [at(a, "task_id")]);
        const invoiceId = model.receiving_ap_match.invoice_id + count2;
        this.ex("INSERT INTO ap_invoices VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
          invoiceId,
          code,
          at(a, "InvoiceNumber"),
          at(a, "BusinessUnit"),
          at(a, "Supplier"),
          round(total, 2),
          at(a, "InvoiceCurrency"),
          at(a, "InvoiceDate"),
          "Not validated",
          json(normalized),
          "analyst",
          at(a, "task_id")
        ]);
        this.audit(tool, at(a, "InvoiceNumber"), a);
        return this.apInvoiceView(this.one("SELECT * FROM ap_invoices WHERE invoice_id = ?", [invoiceId]));
      }
      case "oracle_fusion.invoices.validate": {
        this.assertTask(a);
        if (!pyEq(at(a, "ProcessAction"), "Validate")) throw valueError("ProcessAction must be Validate");
        const invoice = this.one("SELECT * FROM ap_invoices WHERE invoice_number = ? AND supplier = ? AND tenant_code = ?", [at(a, "InvoiceNumber"), at(a, "Supplier"), code]);
        const holds = this.all("SELECT * FROM invoice_holds WHERE invoice_id = ? AND hold_status = 'Active'", [invoice.invoice_id]);
        const status = holds.length > 0 ? "Validated with holds" : "Validated";
        this.ex("UPDATE ap_invoices SET validation_status = ?, last_task_id = ? WHERE invoice_id = ?", [status, at(a, "task_id"), invoice.invoice_id]);
        this.audit(tool, at(a, "InvoiceNumber"), a);
        return this.apInvoiceView(this.one("SELECT * FROM ap_invoices WHERE invoice_id = ?", [invoice.invoice_id]));
      }
      case "oracle_fusion.invoice_holds.create": {
        this.assertTask(a);
        const invoice = this.one("SELECT * FROM ap_invoices WHERE invoice_id = ? AND tenant_code = ?", [at(a, "InvoiceId"), code]);
        if (!strip(str(get(a, "HoldReason", "")))) throw valueError("HoldReason is required");
        const count2 = this.count("SELECT COUNT(*) FROM invoice_holds WHERE last_task_id = ?", [at(a, "task_id")]);
        const holdId = model.receiving_ap_match.hold_id + count2;
        this.ex("INSERT INTO invoice_holds VALUES (?, ?, ?, ?, ?, ?, ?)", [holdId, code, invoice.invoice_id, at(a, "HoldName"), at(a, "HoldReason"), "Active", at(a, "task_id")]);
        this.ex("UPDATE ap_invoices SET validation_status = 'On hold', last_task_id = ? WHERE invoice_id = ?", [at(a, "task_id"), invoice.invoice_id]);
        this.audit(tool, str(holdId), a);
        return { HoldId: holdId, InvoiceId: invoice.invoice_id, HoldName: at(a, "HoldName"), HoldReason: at(a, "HoldReason"), HoldStatus: "Active" };
      }
      // ---- Oracle: HCM shaped ----
      case "oracle_fusion.workers.list": {
        const rows2 = this.filtered(
          "workers",
          get(a, "q"),
          { LegalEmployerName: "legal_employer_name", JobCode: "job_code", PersonNumber: "person_number", WorkerStatus: "worker_status" },
          "person_number"
        );
        return { items: rows2.map((r) => this.workerView(r)), count: rows2.length };
      }
      case "oracle_fusion.workers.create": {
        this.assertTask(a);
        if (this.row("SELECT 1 FROM workers WHERE person_number = ? AND tenant_code = ?", [at(a, "PersonNumber"), code])) throw valueError("person number already exists");
        if (this.row("SELECT 1 FROM workers WHERE candidate_id = ? AND tenant_code = ?", [at(a, "CandidateId"), code])) throw valueError("candidate already hired");
        if (!pyEq(at(a, "LegalEmployerName"), this.world.company)) throw valueError("legal employer is outside the active tenant");
        this.ex("INSERT INTO workers VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
          at(a, "PersonNumber"),
          code,
          at(a, "DisplayName"),
          at(a, "LegalEmployerName"),
          at(a, "JobCode"),
          at(a, "HireDate"),
          at(a, "ContractEndDate"),
          round(toFloat(at(a, "MonthlySalary")), 2),
          "Active",
          at(a, "CandidateId"),
          "analyst",
          at(a, "task_id")
        ]);
        this.audit(tool, at(a, "PersonNumber"), a);
        return this.workerView(this.one("SELECT * FROM workers WHERE person_number = ?", [at(a, "PersonNumber")]));
      }
      case "oracle_fusion.document_records.list": {
        const rows2 = this.filtered(
          "document_records",
          get(a, "q"),
          { LegalEmployerName: "legal_employer_name", PersonNumber: "person_number", DocumentType: "document_type", Status: "status" },
          "document_record_id"
        );
        return { items: rows2.map((r) => this.documentView(r)), count: rows2.length };
      }
      case "oracle_fusion.document_records.update": {
        this.assertTask(a);
        const record2 = this.one("SELECT * FROM document_records WHERE document_record_id = ? AND tenant_code = ?", [at(a, "DocumentRecordId"), code]);
        if (!Object.hasOwn(a, "Status") && !Object.hasOwn(a, "VerifiedFlag")) throw valueError("nothing to update");
        const status = get(a, "Status", record2.status);
        let verified = record2.verified_flag;
        if (get(a, "VerifiedFlag") === true) {
          if (record2.check_outcome === "fail") throw valueError("a failed mandatory check cannot be marked verified");
          verified = 1;
        } else if (get(a, "VerifiedFlag") === false) verified = 0;
        this.ex("UPDATE document_records SET status = ?, verified_flag = ?, check_pending = ?, last_task_id = ? WHERE document_record_id = ?", [
          status,
          verified,
          truthy(verified) ? 0 : record2.check_pending,
          at(a, "task_id"),
          at(a, "DocumentRecordId")
        ]);
        this.audit(tool, str(at(a, "DocumentRecordId")), a);
        return { ...this.documentView(this.one("SELECT * FROM document_records WHERE document_record_id = ?", [at(a, "DocumentRecordId")])), LastUpdateDate: AS_OF };
      }
      case "oracle_fusion.absences.list": {
        const rows2 = this.filtered("absences", get(a, "q"), { employer: "employer", startDate: "start_date", personNumber: "person_number", absenceType: "absence_type" }, "absence_id");
        return { items: rows2.map((r) => this.absenceView(r)), count: rows2.length };
      }
      case "oracle_fusion.absences.create": {
        this.assertTask(a);
        this.one("SELECT * FROM workers WHERE person_number = ? AND tenant_code = ?", [at(a, "personNumber"), code]);
        if (this.row("SELECT 1 FROM absences WHERE person_number = ? AND start_date = ? AND tenant_code = ?", [at(a, "personNumber"), at(a, "startDate"), code])) {
          throw valueError("an absence already exists for this person and date");
        }
        const absenceId = 100 + this.count("SELECT COUNT(*) FROM absences WHERE last_task_id = ?", [at(a, "task_id")]);
        this.ex("INSERT INTO absences VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
          absenceId,
          code,
          at(a, "personNumber"),
          at(a, "absenceType"),
          at(a, "startDate"),
          at(a, "endDate"),
          at(a, "employer"),
          at(a, "absenceStatusCd"),
          "analyst",
          at(a, "task_id")
        ]);
        this.audit(tool, at(a, "personNumber"), a);
        return this.absenceView(this.one("SELECT * FROM absences WHERE absence_id = ?", [absenceId]));
      }
      // ---- Gmail ----
      case "gmail.messages.list": {
        const query = at(a, "q");
        const rows2 = this.all(
          "SELECT message_id, subject, sender, sent_at, task_id FROM mail_messages WHERE tenant_code = ? AND (subject LIKE ? OR body LIKE ? OR task_id = ?) ORDER BY sent_at DESC",
          [code, `%${str(query)}%`, `%${str(query)}%`, query]
        );
        return {
          messages: rows2.map((r) => ({ id: r.message_id, subject: r.subject, from: r.sender, internalDate: r.sent_at, task_id: r.task_id })),
          resultSizeEstimate: rows2.length
        };
      }
      case "gmail.messages.get": {
        const r = this.one("SELECT * FROM mail_messages WHERE message_id = ? AND tenant_code = ?", [at(a, "id"), code]);
        return { id: r.message_id, subject: r.subject, from: r.sender, to: r.recipients, internalDate: r.sent_at, body: r.body, task_id: r.task_id };
      }
      case "gmail.drafts.create": {
        this.assertTask(a);
        if (!strip(str(get(a, "body", ""))) || !strip(str(get(a, "to", "")))) throw valueError("a draft needs a recipient and a body");
        const draftId = `DRAFT-${str(at(a, "task_id"))}`;
        this.ex("INSERT OR REPLACE INTO mail_drafts VALUES (?, ?, ?, ?, ?, ?, ?)", [draftId, code, at(a, "task_id"), at(a, "to"), at(a, "subject"), at(a, "body"), "draft_for_review"]);
        this.audit(tool, draftId, a);
        return { id: draftId, message: { to: at(a, "to"), subject: at(a, "subject"), labelIds: ["DRAFT"] }, review_status: "draft_for_review" };
      }
      case "gmail.drafts.get": {
        const r = this.one("SELECT * FROM mail_drafts WHERE draft_id = ? AND tenant_code = ?", [at(a, "id"), code]);
        return { id: r.draft_id, message: { to: r.recipient, subject: r.subject, body: r.body, labelIds: ["DRAFT"] }, review_status: r.review_status };
      }
      // ---- Drive ----
      case "google_drive.files.list": {
        const match = /name contains '([^']+)'/.exec(reSubject(at(a, "q")));
        let rows2 = this.all("SELECT * FROM drive_files WHERE tenant_code = ? ORDER BY name", [code]);
        if (match) {
          const needle = match[1].toLowerCase();
          rows2 = rows2.filter((r) => [r.name, r.logical_name, r.content].some((s) => s.toLowerCase().includes(needle)));
        }
        return {
          files: rows2.map((r) => ({
            id: r.file_id,
            name: r.name,
            mimeType: r.mime_type,
            version: r.version,
            isCurrentAuthority: truthy(r.is_current),
            modifiedTime: r.modified_time
          }))
        };
      }
      case "google_drive.files.get": {
        const r = this.one("SELECT * FROM drive_files WHERE file_id = ? AND tenant_code = ?", [at(a, "fileId"), code]);
        return {
          id: r.file_id,
          name: r.name,
          mimeType: r.mime_type,
          version: r.version,
          isCurrentAuthority: truthy(r.is_current),
          modifiedTime: r.modified_time,
          size: Buffer.byteLength(r.content, "utf8")
        };
      }
      case "google_drive.files.download": {
        const r = this.one("SELECT * FROM drive_files WHERE file_id = ? AND tenant_code = ?", [at(a, "fileId"), code]);
        return { id: r.file_id, name: r.name, mimeType: r.mime_type, isCurrentAuthority: truthy(r.is_current), content: r.content };
      }
      // ---- Sheets ----
      case "google_sheets.spreadsheets.values.get": {
        const sheet = this.one("SELECT * FROM spreadsheets WHERE spreadsheet_id = ? AND tenant_code = ?", [at(a, "spreadsheetId"), code]);
        return { spreadsheetId: at(a, "spreadsheetId"), range: at(a, "range"), values: lookup(sheet.ranges, at(a, "range")) };
      }
      case "google_sheets.spreadsheets.values.update":
      case "google_sheets.spreadsheets.values.append": {
        this.assertTask(a);
        const sheet = this.one("SELECT * FROM spreadsheets WHERE spreadsheet_id = ? AND tenant_code = ?", [at(a, "spreadsheetId"), code]);
        const values = at(a, "values");
        if (!Array.isArray(values) || values.length === 0 || !values.every((r) => Array.isArray(r))) throw valueError("values must be a two-dimensional array");
        const ranges = sheet.ranges;
        const operation = tool.endsWith("update") ? "update" : "append";
        if (operation === "update") store(ranges, at(a, "range"), values);
        else {
          const before = lookup(ranges, at(a, "range"));
          store(ranges, at(a, "range"), [...truthy(before) ? before : [], ...values]);
        }
        this.ex("UPDATE spreadsheets SET ranges_json = ? WHERE spreadsheet_id = ?", [json(ranges), at(a, "spreadsheetId")]);
        const count2 = this.count("SELECT COUNT(*) FROM sheet_changes WHERE task_id = ?", [at(a, "task_id")]);
        const changeId = `CHANGE-${str(at(a, "task_id"))}-${count2 + 1}`;
        this.ex("INSERT INTO sheet_changes VALUES (?, ?, ?, ?, ?, ?, ?)", [changeId, code, at(a, "spreadsheetId"), at(a, "task_id"), at(a, "range"), operation, json(values)]);
        this.audit(tool, at(a, "spreadsheetId"), a);
        return { spreadsheetId: at(a, "spreadsheetId"), updatedRange: at(a, "range"), updatedRows: values.length, changeId };
      }
      // ---- Slack ----
      case "slack.conversations_history": {
        const messages = this.all("SELECT * FROM chat_messages WHERE channel = ? AND tenant_code = ? ORDER BY posted_at", [at(a, "channel"), code]);
        const byTask = truthy(get(a, "task_id"));
        const posts = this.all(`SELECT * FROM chat_posts WHERE channel = ? AND tenant_code = ?${byTask ? " AND task_id = ?" : ""} ORDER BY post_id`, [
          at(a, "channel"),
          code,
          ...byTask ? [at(a, "task_id")] : []
        ]);
        return {
          ok: true,
          channel: at(a, "channel"),
          messages: [
            ...messages.map((r) => ({ ts: r.posted_at, user: r.author, text: r.text, thread_ts: r.thread_id })),
            ...posts.map((r) => ({ ts: AS_OF, user: "analyst", text: r.text, review_status: r.review_status, task_id: r.task_id }))
          ]
        };
      }
      case "slack.search_messages": {
        const needle = lowerOf(at(a, "query"));
        const rows2 = this.all("SELECT * FROM chat_messages WHERE tenant_code = ? ORDER BY posted_at", [code]);
        const matches2 = rows2.filter((r) => r.text.toLowerCase().includes(needle) || r.channel.toLowerCase().includes(needle));
        return {
          ok: true,
          query: at(a, "query"),
          messages: { total: matches2.length, matches: matches2.map((r) => ({ channel: r.channel, user: r.author, text: r.text, ts: r.posted_at })) }
        };
      }
      case "slack.chat_postMessage": {
        this.assertTask(a);
        if (!pyEq(at(a, "review_status"), "draft_for_review")) throw valueError("handoff must remain draft_for_review");
        if (!strip(str(get(a, "text", "")))) throw valueError("text is required");
        const postId = `POST-${str(at(a, "task_id"))}`;
        this.ex("INSERT OR REPLACE INTO chat_posts VALUES (?, ?, ?, ?, ?, ?)", [postId, code, at(a, "channel"), at(a, "task_id"), at(a, "text"), at(a, "review_status")]);
        this.audit(tool, postId, a);
        return { ok: true, channel: at(a, "channel"), ts: AS_OF, message: { text: at(a, "text"), review_status: at(a, "review_status") } };
      }
    }
    throw valueError(`unimplemented tool: ${tool}`);
  }
  customerName(number) {
    if (!truthy(number)) return "";
    const r = this.row("SELECT name FROM customers WHERE customer_number = ?", [number]);
    return r ? r.name : "";
  }
  orderView(r, withLines) {
    const view = {
      OrderNumber: r.order_number,
      OrderKey: r.order_number,
      SourceTransactionNumber: r.source_transaction_number,
      SourceTransactionSystem: r.source_transaction_system,
      BuyingPartyNumber: r.buying_party_number,
      BuyingPartyName: r.buying_party_name,
      CustomerPONumber: r.customer_po_number,
      TransactionType: r.transaction_type,
      RequestedFulfillmentOrganizationCode: r.organization_code,
      SubmittedFlag: truthy(r.submitted_flag),
      StatusCode: r.status,
      OrderTotal: r.order_total,
      CreatedBy: r.created_by,
      CreationDate: r.created_at,
      LastUpdateDate: truthy(r.last_task_id) ? AS_OF : r.created_at
    };
    if (withLines) view.lines = r.lines;
    else view.lineCount = pyLen(r.lines);
    return view;
  }
  shipmentLineView(r) {
    return {
      ShipmentLine: r.shipment_line_id,
      Shipment: r.shipment,
      LineNumber: r.line_number,
      Item: r.item_number,
      RequestedQuantity: r.requested_quantity,
      ShippedQuantity: r.shipped_quantity,
      UnitPrice: r.unit_price,
      LineStatus: r.line_status,
      Comments: r.comments
    };
  }
  invoiceView(r) {
    return {
      CustomerTransactionId: r.customer_transaction_id,
      TransactionNumber: r.transaction_number,
      BillToCustomerNumber: r.bill_to_customer_number,
      EnteredAmount: r.entered_amount,
      BalanceDue: r.balance_due,
      TransactionDate: r.transaction_date,
      DueDate: r.due_date,
      InvoiceStatus: r.invoice_status
    };
  }
  receiptView(r) {
    return {
      StandardReceiptId: r.standard_receipt_id,
      ReceiptNumber: r.receipt_number,
      ReceiptAmount: r.receipt_amount,
      ReceiptDate: r.receipt_date,
      CustomerAccountNumber: r.customer_account_number,
      ReceiptMethod: r.receipt_method,
      BusinessUnit: r.business_unit,
      Currency: r.currency,
      Status: r.receipt_status,
      remittanceReferences: r.remittance_references
    };
  }
  poView(r) {
    return {
      POHeaderId: r.po_id,
      OrderNumber: r.po_number,
      Supplier: r.supplier,
      SupplierNumber: r.supplier_number,
      Status: r.status,
      OrderDate: r.order_date,
      Total: r.total_amount,
      Buyer: r.buyer
    };
  }
  requisitionView(r) {
    return {
      RequisitionHeaderId: r.requisition_id,
      Requisition: r.requisition_number,
      RequisitioningBU: r.requisitioning_bu,
      Preparer: r.preparer,
      Description: r.description,
      Justification: r.justification,
      DocumentStatus: r.document_status,
      TotalAmount: r.total_amount,
      lines: r.lines,
      LastUpdateDate: AS_OF
    };
  }
  apInvoiceView(r) {
    const holds = this.all("SELECT * FROM invoice_holds WHERE invoice_id = ? ORDER BY hold_id", [r.invoice_id]);
    return {
      InvoiceId: r.invoice_id,
      InvoiceNumber: r.invoice_number,
      BusinessUnit: r.business_unit,
      Supplier: r.supplier,
      InvoiceAmount: r.invoice_amount,
      InvoiceCurrency: r.invoice_currency,
      InvoiceDate: r.invoice_date,
      ValidationStatus: r.validation_status,
      invoiceLines: r.lines,
      invoiceHolds: holds.map((h) => ({ HoldId: h.hold_id, HoldName: h.hold_name, HoldReason: h.hold_reason, HoldStatus: h.hold_status })),
      LastUpdateDate: AS_OF
    };
  }
  workerView(r) {
    return {
      PersonNumber: r.person_number,
      DisplayName: r.display_name,
      LegalEmployerName: r.legal_employer_name,
      JobCode: r.job_code,
      HireDate: r.hire_date,
      ContractEndDate: r.contract_end_date,
      MonthlySalary: r.monthly_salary,
      WorkerStatus: r.worker_status,
      CandidateId: r.candidate_id
    };
  }
  documentView(r) {
    return {
      DocumentRecordId: r.document_record_id,
      PersonNumber: r.person_number,
      DocumentType: r.document_type,
      DateTo: r.date_to,
      Status: r.status,
      VerifiedFlag: truthy(r.verified_flag),
      MandatoryCheckOutcome: r.check_outcome,
      CheckPending: truthy(r.check_pending),
      LegalEmployerName: r.legal_employer_name
    };
  }
  absenceView(r) {
    return {
      absenceId: r.absence_id,
      personNumber: r.person_number,
      absenceType: r.absence_type,
      startDate: r.start_date,
      endDate: r.end_date,
      employer: r.employer,
      absenceStatusCd: r.absence_status
    };
  }
};

// vfs-bench-2/datasets/erpbench/mocks/erpbench/run.ts
var STATE = ".";
var kits = /* @__PURE__ */ new Map();
function kitOf(task) {
  let kit = kits.get(task);
  if (kit === void 0) {
    if (!/^erpbench-\d+$/.test(task)) throw new Error(`not an ERPBench task: ${task}`);
    kit = loads(readFileSync(join2(STATE, "kit", `${task}.json`), "utf8"));
    if (!kit.witnesses) throw new Error(`${task}'s kit has no witnesses: run datasets/erpbench/download.py again`);
    kits.set(task, kit);
  }
  return kit;
}
var kitOfRun = (conn) => kitOf(String(conn.execute("SELECT task FROM _seed").fetchone()?.task));
function onRun(ctx, work) {
  const conn = new Conn(ctx.db.file, () => ctx.clock.nowMs());
  try {
    const kit = kitOfRun(conn);
    const reply2 = work({ conn, kit, code: kit.task.tenant_code, observedAt: ctx.observedAt ?? Date.now(), onRead: ctx.onRead });
    conn.commit();
    return reply2;
  } finally {
    conn.close();
  }
}
function record(conn, tool, args, success, result) {
  const index2 = conn.execute("SELECT COUNT(*) AS n FROM _trace").fetchone().n + 1;
  const entry = { index: index2, server: SERVER_BY_PREFIX[tool.split(".")[0]] ?? "erpbench", tool, arguments: deepcopy(args), success, result: deepcopy(result) };
  conn.execute("INSERT INTO _trace (idx, entry) VALUES (?, ?)", [index2, dumps(entry)]);
  return index2;
}
function remember(conn, index2, witness, observedAt) {
  conn.execute("INSERT INTO _seen (idx, at_ms, witness) VALUES (?, ?, ?)", [index2, observedAt, JSON.stringify(witness)]);
}

// vfs-bench-2/datasets/erpbench/mocks/erpbench/handlers.ts
function coerce(v, schema) {
  if (!isDict(schema)) return v;
  if (schema.type === "number" && (typeof v === "number" || typeof v === "bigint")) return new PyFloat(Number(v));
  if (schema.type === "object" && isDict(v) && isDict(schema.properties)) {
    for (const [k, s] of Object.entries(schema.properties)) if (Object.hasOwn(v, k)) put(v, k, coerce(v[k], s));
  }
  if (schema.type === "array" && Array.isArray(v)) return v.map((x) => coerce(x, schema.items));
  return v;
}
function reply(status, value) {
  return { status, body: Buffer.from(dumps(value)), headers: { "Content-Type": "application/json" } };
}
function call(ctx) {
  const tool = ctx.params.tool;
  return onRun(ctx, ({ conn, kit }) => {
    const body = ctx.body.length === 0 ? {} : loads(ctx.body.toString("utf8"));
    const definition = kit.tools.find((t) => t.name === tool);
    const args = isDict(body) ? coerce(body, definition?.inputSchema) : {};
    let success = false;
    let result;
    if (definition === void 0) result = { error: `unknown tool: ${tool}` };
    else {
      try {
        result = new World(kit, conn).dispatch(tool, deepcopy(args));
        success = true;
      } catch (error) {
        if (!caught(error) && !(error instanceof SqliteError)) throw error;
        conn.rollback();
        result = { error: error.message || error.kind || error.constructor.name };
      }
    }
    record(conn, tool, args, success, result);
    return reply(success ? 200 : 400, result);
  });
}
function verifierQuery(db2, query, nowMs) {
  const answer2 = (json3) => ({ rows: [{ json: json3 }] });
  const conn = new Conn(db2.file, () => nowMs);
  try {
    if (query === "snapshot") return answer2(dumps(snapshot(conn)));
    if (query === "trace") return answer2(`[${conn.execute("SELECT entry FROM _trace ORDER BY idx").fetchall().map((row) => row.entry).join(", ")}]`);
    if (query === "seen") {
      const rows2 = conn.execute("SELECT idx, at_ms, witness FROM _seen ORDER BY idx").fetchall();
      return answer2(JSON.stringify(rows2.map((row) => ({ idx: row.idx, at_ms: row.at_ms, witness: JSON.parse(row.witness) }))));
    }
    if (query !== "model" && query !== "baseline") return { error: `unknown query: ${query}` };
    const kit = kitOfRun(conn);
    if (query === "model") return answer2(dumps(kit.model));
    const seeded = new Conn(":memory:", () => nowMs);
    try {
      seeded.executescript(kit.sql);
      return answer2(dumps(snapshot(seeded)));
    } finally {
      seeded.close();
    }
  } finally {
    conn.close();
  }
}

// vfs-bench-2/datasets/erpbench/mocks/erpbench/routes.ts
import { createHash } from "node:crypto";

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/fault.ts
var MAX_DELAY_MS = 2 ** 31 - 1;

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/hold.ts
var HOLDS_PATH = "/_kit/holds";

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/request.ts
import { debuglog } from "node:util";
var debug = debuglog("kit");

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/db.ts
import { DatabaseSync as DatabaseSync2 } from "node:sqlite";

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/tenant.ts
var RUN_PREFIX = "_run";

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/config.ts
var DEFAULTS = {
  defaultPort: 0,
  tenantKind: "none",
  tenantFromBearer: false,
  tenantTokenPattern: "",
  runTokenPattern: process.env.MIRAGE_RUN_TOKEN_PATTERN ?? "",
  mintSharing: "global",
  mintFormat: "{kind}_new_{n}",
  maxBodyBytes: 64 * 1024 * 1024
};
var REQUIRED = ["service", "schema"];
var KNOWN = /* @__PURE__ */ new Set([...Object.keys(DEFAULTS), ...REQUIRED]);

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/fixture.ts
import { dirname as dirname3, join as join3, resolve } from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";
var HERE2 = dirname3(fileURLToPath2(import.meta.url));
var INTEG_ROOT = resolve(HERE2, "..", "..", "..");
var DEFAULT_FIXTURE_ROOT = join3(INTEG_ROOT, "fixtures");
var SCHEMA_ROOT = join3(INTEG_ROOT, "prisma");

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/http.ts
import { constants } from "node:buffer";

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/snapshot.ts
var SQLITE = Buffer.from("SQLite format 3\0", "latin1");

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/http.ts
var HOLD_PATH = new RegExp(`^${HOLDS_PATH}/([1-9][0-9]*)$`);
var LOAD_PATH = new RegExp(`^(?:/${RUN_PREFIX}/[^/]+)?/_kit/runs/[^/]+/load$`);
var SNAPSHOT_BYTES = constants.MAX_STRING_LENGTH;

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/range.ts
var SINGLE_RANGE_RE = /^bytes=(\d*)-(\d*)$/;
function parseRange(header, size) {
  if (header === void 0 || header === "") return null;
  const m = SINGLE_RANGE_RE.exec(header.trim());
  if (m === null) return null;
  const startRaw = m[1] ?? "";
  const endRaw = m[2] ?? "";
  if (startRaw === "" && endRaw === "") return null;
  if (startRaw === "") {
    const n = Number(endRaw);
    if (n === 0) return "unsatisfiable";
    return { start: Math.max(0, size - n), end: size };
  }
  const start2 = Number(startRaw);
  if (start2 >= size) return "unsatisfiable";
  const end = endRaw === "" ? size : Math.min(Number(endRaw) + 1, size);
  return { start: start2, end: Math.max(start2, end) };
}
function rangeHeaderOf(headers) {
  const raw = headers.range;
  const one3 = Array.isArray(raw) ? raw[0] : raw;
  return one3 === void 0 || one3 === "" ? void 0 : one3;
}
function rangeReply(headers, content, contentType = "application/octet-stream") {
  const window = parseRange(rangeHeaderOf(headers), content.length);
  if (window === null) {
    return { status: 200, body: Buffer.from(content), headers: { "Content-Type": contentType } };
  }
  if (window === "unsatisfiable") {
    return {
      status: 416,
      body: Buffer.alloc(0),
      headers: {
        "Content-Type": contentType,
        "Content-Range": `bytes */${String(content.length)}`
      }
    };
  }
  return {
    status: 206,
    body: Buffer.from(content.slice(window.start, window.end)),
    headers: {
      "Content-Type": contentType,
      "Content-Range": `bytes ${String(window.start)}-${String(window.end - 1)}/${String(content.length)}`
    }
  };
}

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/sql.ts
var UTF8 = new TextDecoder("utf-8", { ignoreBOM: true });

// vfs-bench-2/state/mock-kit/integ/server/gws/gmail/mime.ts
function b64url(data) {
  return data.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// vfs-bench-2/state/mock-kit/integ/server/gws/gmail/message.ts
var SNIPPET_LIMIT = 100;
function gmailSnippet(text) {
  const flat2 = text.split(/\s+/).filter((w) => w !== "").join(" ");
  return flat2.length > SNIPPET_LIMIT ? flat2.slice(0, SNIPPET_LIMIT) : flat2;
}
function gmailSizeEstimate(msg) {
  return Buffer.byteLength(msg.bodyText, "utf-8") + msg.attachments.reduce((total, a) => total + a.data.length, 0);
}
function gmailRaw(msg) {
  const head = msg.headers.map((h) => `${h.name}: ${h.value}\r
`).join("");
  if (msg.attachments.length === 0) return Buffer.from(`${head}\r
${msg.bodyText}\r
`);
  const boundary = `part-${msg.id}`;
  const parts = [
    `--${boundary}\r
Content-Type: text/plain; charset="UTF-8"\r
\r
${msg.bodyText}\r
`
  ];
  for (const att of msg.attachments) {
    parts.push(
      `--${boundary}\r
Content-Type: ${att.mimeType}\r
Content-Disposition: attachment; filename="${att.filename}"\r
Content-Transfer-Encoding: base64\r
\r
${att.data.toString("base64")}\r
`
    );
  }
  return Buffer.from(
    `${head}MIME-Version: 1.0\r
Content-Type: multipart/mixed; boundary="${boundary}"\r
\r
${parts.join("")}--${boundary}--\r
`
  );
}
function fmtGmailMessage(msg, format = null) {
  if (format === "raw") {
    return {
      id: msg.id,
      threadId: msg.threadId,
      labelIds: [...msg.labelIds],
      snippet: gmailSnippet(msg.bodyText),
      internalDate: String(msg.internalDate),
      sizeEstimate: gmailSizeEstimate(msg),
      raw: b64url(gmailRaw(msg))
    };
  }
  const headers = msg.headers.map((h) => ({ name: h.name, value: h.value }));
  const bodyData = Buffer.from(msg.bodyText, "utf-8");
  let payload;
  if (msg.attachments.length === 0) {
    payload = {
      partId: "",
      mimeType: "text/plain",
      filename: "",
      headers,
      body: { size: bodyData.length, data: b64url(bodyData) }
    };
  } else {
    const parts = [
      {
        partId: "0",
        mimeType: "text/plain",
        filename: "",
        headers: [],
        body: { size: bodyData.length, data: b64url(bodyData) }
      }
    ];
    msg.attachments.forEach((att, i) => {
      parts.push({
        partId: String(i + 1),
        mimeType: att.mimeType,
        filename: att.filename,
        headers: [],
        body: { attachmentId: att.attachmentId, size: att.data.length }
      });
    });
    payload = {
      partId: "",
      mimeType: "multipart/mixed",
      filename: "",
      headers,
      body: { size: 0 },
      parts
    };
  }
  return {
    id: msg.id,
    threadId: msg.threadId,
    labelIds: [...msg.labelIds],
    snippet: gmailSnippet(msg.bodyText),
    internalDate: String(msg.internalDate),
    sizeEstimate: gmailSizeEstimate(msg),
    payload
  };
}

// vfs-bench-2/state/mock-kit/integ/server/slack/wire.ts
function reactionsOf(json3) {
  return json3 !== null && json3 !== "" ? JSON.parse(json3) : [];
}
function channelJson(c) {
  if (c.kind === "im" || c.kind === "mpim") {
    return { id: c.id, created: c.created, is_im: c.kind === "im", user: c.dmUserId };
  }
  return {
    id: c.id,
    name: c.name,
    created: c.created,
    is_channel: true,
    is_private: c.isPrivate,
    is_archived: c.isArchived,
    name_normalized: c.name,
    topic: textField(c.topic),
    purpose: textField(c.purpose),
    num_members: JSON.parse(c.membersJson).length
  };
}
function textField(value) {
  return { value, creator: "", last_set: 0 };
}
function fileMeta(f, base) {
  return {
    id: f.id,
    name: f.name,
    title: f.title,
    mimetype: f.mimetype,
    filetype: f.filetype,
    size: f.size,
    timestamp: f.timestamp,
    url_private_download: `${base}/files/download/${f.id}`
  };
}
function messageJson(m, files, base) {
  const out = { type: m.type, user: m.userId, text: m.text, ts: m.ts };
  if (m.subtype) out.subtype = m.subtype;
  if (m.threadTs !== null && m.threadTs !== "") out.thread_ts = m.threadTs;
  const rs = reactionsOf(m.reactionsJson);
  if (rs.length > 0) {
    out.reactions = rs.map((r) => ({ name: r.name, users: r.users, count: r.count }));
  }
  if (files.length > 0) out.files = files.map((f) => fileMeta(f, base));
  return out;
}

// vfs-bench-2/datasets/erpbench/mocks/erpbench/routes.ts
var SHEET_MIME = "application/vnd.google-apps.spreadsheet";
var json2 = (status, value) => ({
  status,
  body: Buffer.from(JSON.stringify(value)),
  headers: { "Content-Type": "application/json" }
});
var googleNotFound = (what) => json2(404, { error: { code: 404, message: `${what} not found`, status: "NOT_FOUND" } });
function recorded(run, tool, args, witness, result) {
  const answer2 = result ?? new World(run.kit, run.conn).dispatch(tool, deepcopy(args));
  const index2 = record(run.conn, tool, args, true, answer2);
  remember(run.conn, index2, witness, run.observedAt);
  run.onRead?.(index2, witness);
}
var rows = (run, sql, params = []) => run.conn.execute(sql, [run.code, ...params]).fetchall();
var SHEETS = "SELECT spreadsheet_id, title, ranges_json FROM spreadsheets WHERE tenant_code = ?";
var sheetById = (run, id) => rows(run, `${SHEETS} AND spreadsheet_id = ?`, [id])[0];
function witnessOf(run, id) {
  const witness = run.kit.witnesses[id];
  if (witness === void 0) throw new Error(`no witness for ${id} in the kit`);
  return witness;
}
function mails(run) {
  const inbox = rows(run, "SELECT message_id, sender, recipients_json, subject, sent_at, body FROM mail_messages WHERE tenant_code = ?").map(
    (r) => ({
      id: r.message_id,
      label: "INBOX",
      from: r.sender,
      to: JSON.parse(r.recipients_json).join(", "),
      subject: r.subject,
      ms: Date.parse(r.sent_at),
      body: r.body
    })
  );
  const drafts = rows(run, "SELECT draft_id, recipient, subject, body FROM mail_drafts WHERE tenant_code = ?").map(
    (r) => ({
      id: r.draft_id,
      label: "DRAFT",
      from: "analyst",
      to: r.recipient,
      subject: r.subject,
      ms: Date.parse(AS_OF),
      body: r.body
    })
  );
  return [...inbox, ...drafts];
}
var rendered = (body) => `"body_text":"${JSON.stringify(body.slice(0, 40)).slice(1, -1)}`;
var gmailRoutes = () => [
  route(
    "GET",
    "/gmail/v1/users/me/labels",
    () => json2(200, {
      labels: [
        { id: "INBOX", name: "INBOX", type: "system" },
        { id: "DRAFT", name: "DRAFT", type: "system" }
      ]
    })
  ),
  route(
    "GET",
    "/gmail/v1/users/me/messages",
    (ctx) => onRun(ctx, (run) => {
      const label = ctx.query.get("labelIds") ?? "INBOX";
      const q = ctx.query.get("q") ?? "";
      const after = /after:(\d+)/.exec(q);
      const before = /before:(\d+)/.exec(q);
      const found = mails(run).filter((m) => m.label === label).filter((m) => (after === null || m.ms / 1e3 > Number(after[1])) && (before === null || m.ms / 1e3 < Number(before[1]))).sort((a, b) => b.ms - a.ms || (a.id < b.id ? -1 : 1)).slice(0, Number(ctx.query.get("maxResults") ?? 100));
      return json2(200, { messages: found.map((m) => ({ id: m.id, threadId: m.id })), resultSizeEstimate: found.length });
    }),
    { write: true }
  ),
  route(
    "GET",
    "/gmail/v1/users/me/messages/:id",
    (ctx) => onRun(ctx, (run) => {
      const mail = mails(run).find((m) => m.id === ctx.params.id);
      if (mail === void 0) return googleNotFound(`message ${ctx.params.id}`);
      const witness = mail.label === "INBOX" ? witnessOf(run, mail.id) : { all: [rendered(mail.body)] };
      recorded(run, mail.label === "DRAFT" ? "gmail.drafts.get" : "gmail.messages.get", { id: mail.id }, witness);
      return json2(
        200,
        fmtGmailMessage({
          id: mail.id,
          threadId: mail.id,
          labelIds: [mail.label],
          internalDate: mail.ms,
          headers: [
            { name: "From", value: mail.from },
            { name: "To", value: mail.to },
            { name: "Subject", value: mail.subject },
            { name: "Date", value: new Date(mail.ms).toUTCString() }
          ],
          bodyText: mail.body,
          attachments: []
        })
      );
    }),
    { write: true }
  )
];
function driveFile(r) {
  const content = r.content;
  return {
    id: r.file_id,
    name: r.name,
    mimeType: r.mime_type,
    size: String(Buffer.byteLength(content, "utf8")),
    md5Checksum: createHash("md5").update(content, "utf8").digest("hex"),
    createdTime: r.modified_time,
    modifiedTime: r.modified_time,
    parents: ["root"],
    owners: [{ me: true }],
    capabilities: { canEdit: false }
  };
}
var sheetFile = (r) => ({ id: r.spreadsheet_id, name: r.title, mimeType: SHEET_MIME, modifiedTime: AS_OF, owners: [{ me: true }] });
function literal(q, field) {
  const m = new RegExp(`${field} contains '((?:[^'\\\\]|\\\\.)*)'`).exec(q);
  return m === null ? null : m[1].replace(/\\(.)/g, "$1");
}
var listed = (r) => ({
  id: r.file_id,
  name: r.name,
  mimeType: r.mime_type,
  version: r.version,
  isCurrentAuthority: Boolean(r.is_current),
  modifiedTime: r.modified_time
});
var driveRoutes = () => [
  route("GET", "/drive/v3/drives", () => json2(200, { drives: [] })),
  route(
    "GET",
    "/drive/v3/files",
    (ctx) => onRun(ctx, (run) => {
      const q = ctx.query.get("q") ?? "";
      const text = literal(q, "fullText");
      if (q.includes(`mimeType='${SHEET_MIME}'`)) {
        const sheets = rows(run, `${SHEETS} ORDER BY spreadsheet_id`);
        const needle = text?.toLowerCase();
        const found = needle === void 0 ? sheets : sheets.filter((r) => `${r.title}
${r.ranges_json}`.toLowerCase().includes(needle));
        return json2(200, { files: found.map(sheetFile), incompleteSearch: false });
      }
      const files = rows(run, "SELECT * FROM drive_files WHERE tenant_code = ? ORDER BY name");
      if (text !== null) {
        const needle = text.toLowerCase();
        const found = files.filter((r) => `${r.name}
${r.content}`.toLowerCase().includes(needle));
        const witness = found.length ? { any: found.map((r) => r.name) } : {};
        recorded(run, "google_drive.files.list", { q }, witness, { files: found.map(listed) });
        return json2(200, { files: found.map(driveFile), incompleteSearch: false });
      }
      if (q.includes(" in parents")) {
        const names = files.map((r) => r.name).sort();
        recorded(run, "google_drive.files.list", {}, { all: names.slice(0, 3) }, { files: files.map(listed) });
        return json2(200, { files: files.map(driveFile) });
      }
      return json2(200, { files: [] });
    }),
    { write: true }
  ),
  route(
    "GET",
    "/drive/v3/files/:id",
    (ctx) => onRun(ctx, (run) => {
      const id = ctx.params.id;
      const file = rows(run, "SELECT * FROM drive_files WHERE tenant_code = ? AND file_id = ?", [id])[0];
      if (ctx.query.get("alt") === "media") {
        if (file === void 0) return googleNotFound(`file ${id}`);
        recorded(run, "google_drive.files.download", { fileId: id }, witnessOf(run, id));
        return rangeReply(ctx.headers, Buffer.from(file.content, "utf8"), file.mime_type);
      }
      if (file !== void 0) return json2(200, driveFile(file));
      const sheet = sheetById(run, id);
      return sheet === void 0 ? googleNotFound(`file ${id}`) : json2(200, sheetFile(sheet));
    }),
    { write: true }
  )
];
var column = (letters) => [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
var GRID = { rows: 1e4, cols: 1e3 };
function anchor(key) {
  const m = /^(?:'((?:[^']|'')+)'|([^!]+))(?:!([A-Z]+)(\d+)?(?::[A-Z]+\d*)?)?$/.exec(key);
  if (m === null) return { tab: key, row: null, col: 0 };
  const tab = m[1] !== void 0 ? m[1].replaceAll("''", "'") : m[2];
  const row = m[4] === void 0 ? null : Number(m[4]) - 1;
  const col = m[3] === void 0 ? 0 : column(m[3]);
  return (row === null || row < GRID.rows) && col < GRID.cols ? { tab, row, col } : { tab, row: null, col: 0 };
}
var scalar = (v) => v !== null && typeof v === "object" && "v" in v ? v.v : v;
function cell(raw) {
  const v = scalar(raw);
  if (v === null || v === void 0 || v === "") return {};
  if (typeof v === "boolean") return { userEnteredValue: { boolValue: v }, effectiveValue: { boolValue: v }, formattedValue: v ? "TRUE" : "FALSE" };
  if (typeof v === "number" || typeof v === "bigint") {
    const n = Number(v);
    return { userEnteredValue: { numberValue: n }, effectiveValue: { numberValue: n }, formattedValue: String(n) };
  }
  const s = String(v);
  return { userEnteredValue: { stringValue: s }, effectiveValue: { stringValue: s }, formattedValue: s };
}
function grid(ranges, written) {
  const tabs = /* @__PURE__ */ new Map();
  const seeded = Object.keys(ranges).filter((key) => !written.includes(key)).sort();
  for (const key of [...seeded, ...written]) {
    const values = ranges[key];
    if (!Array.isArray(values)) continue;
    const { tab, row, col } = anchor(key);
    const cells = tabs.get(tab) ?? [];
    tabs.set(tab, cells);
    const top = row ?? cells.length;
    values.forEach((line2, i) => {
      if (!Array.isArray(line2)) return;
      const target = cells[top + i] ??= [];
      line2.forEach((v, j) => target[col + j] = v);
    });
  }
  return tabs;
}
function rangeWitness(values) {
  const cells = (Array.isArray(values) ? values.slice(0, 2) : []).flatMap((line2) => Array.isArray(line2) ? line2.map(scalar) : []);
  const strings = cells.filter((v) => typeof v === "string" && v.trim() !== "");
  return { all: strings.length ? strings : cells.filter((v) => v !== null && v !== void 0 && v !== "").map((v) => String(Number(v))) };
}
var sheetRoutes = () => [
  route(
    "GET",
    "/v4/spreadsheets/:id",
    (ctx) => onRun(ctx, (run) => {
      const id = ctx.params.id;
      const sheet = sheetById(run, id);
      if (sheet === void 0) return googleNotFound(`spreadsheet ${id}`);
      const ranges = loads(sheet.ranges_json);
      for (const key of Object.keys(ranges).sort())
        recorded(run, "google_sheets.spreadsheets.values.get", { spreadsheetId: id, range: key }, rangeWitness(ranges[key]));
      const written = rows(
        run,
        "SELECT cell_range FROM sheet_changes WHERE tenant_code = ? AND spreadsheet_id = ? GROUP BY cell_range ORDER BY MAX(rowid)",
        [id]
      ).map((r) => r.cell_range);
      const sheets = [...grid(ranges, written)].map(([title, cells], index2) => ({
        properties: { sheetId: index2, title, index: index2 },
        data: [{ rowData: Array.from(cells, (line2) => ({ values: Array.from(line2 ?? [], cell) })) }]
      }));
      return json2(200, { spreadsheetId: id, properties: { title: sheet.title }, sheets });
    }),
    { write: true }
  )
];
var channelName = (channel) => channel.replace(/^#/, "");
var channelId = (name) => `C${name.toUpperCase().replace(/[^A-Z0-9]/g, "")}`;
function channels(run) {
  const seeded = rows(run, "SELECT channel, author, text, posted_at FROM chat_messages WHERE tenant_code = ? ORDER BY posted_at, message_id").map((r) => ({
    channel: channelName(r.channel),
    user: r.author,
    text: r.text,
    at: Date.parse(r.posted_at)
  }));
  const posts = rows(run, "SELECT channel, text FROM chat_posts WHERE tenant_code = ? ORDER BY post_id").map((r) => ({
    channel: channelName(r.channel),
    user: "analyst",
    text: r.text,
    at: Date.parse(AS_OF)
  }));
  const out = /* @__PURE__ */ new Map();
  const ties = /* @__PURE__ */ new Map();
  for (const m of [...seeded, ...posts]) {
    const list = out.get(m.channel) ?? [];
    out.set(m.channel, list);
    const second = Math.floor(m.at / 1e3);
    const tie = ties.get(`${m.channel}\0${second}`) ?? 0;
    ties.set(`${m.channel}\0${second}`, tie + 1);
    list.push({ ts: `${second}.${String(tie).padStart(6, "0")}`, user: m.user, text: m.text });
  }
  return out;
}
var line = (m) => messageJson({ type: "message", userId: m.user, text: m.text, ts: m.ts, threadTs: null, reactionsJson: null }, [], "");
var slack = (value) => json2(200, { ok: true, ...value });
var empty = { response_metadata: { next_cursor: "" } };
var slackRoutes = () => [
  route(
    "GET",
    "/slack/api/:method",
    (ctx) => onRun(ctx, (run) => {
      const method = ctx.params.method;
      const all2 = channels(run);
      if (method === "conversations.list") {
        if (!(ctx.query.get("types") ?? "").split(",").includes("public_channel")) return slack({ channels: [], ...empty });
        const list = [...all2].map(
          ([name, messages]) => channelJson({
            id: channelId(name),
            name,
            kind: "public",
            created: Math.floor(Number(messages[0].ts)),
            isArchived: false,
            isPrivate: false,
            dmUserId: null,
            topic: "",
            purpose: "",
            membersJson: "[]",
            isMember: true
          })
        );
        return slack({ channels: list, ...empty });
      }
      if (method === "users.list") return slack({ members: [], ...empty });
      if (method === "conversations.history") {
        const hit = [...all2].find(([n]) => channelId(n) === ctx.query.get("channel"));
        if (hit === void 0) return json2(200, { ok: false, error: "channel_not_found" });
        const [name, messages] = hit;
        const oldest = ctx.query.get("oldest");
        if (oldest === null) return slack({ messages: messages.slice(-1).map(line), has_more: false });
        const latest = Number(ctx.query.get("latest") ?? Infinity);
        const day = messages.filter((m) => Number(m.ts) >= Number(oldest) && Number(m.ts) <= latest);
        if (day.length) {
          const witness = { any: day.map((m) => JSON.stringify(line(m)).slice(0, 60)) };
          const result = { ok: true, channel: `#${name}`, messages: day.map((m) => ({ ts: m.ts, user: m.user, text: m.text })) };
          recorded(run, "slack.conversations_history", { channel: `#${name}` }, witness, result);
        }
        return slack({ messages: day.map(line), has_more: false, ...empty });
      }
      return json2(200, { ok: false, error: "unknown_method" });
    }),
    { write: true }
  )
];
var restRoutes = () => [...gmailRoutes(), ...driveRoutes(), ...sheetRoutes(), ...slackRoutes()];

// vfs-bench-2/workspace/grader.ts
var utf8 = new TextDecoder("utf-8", { ignoreBOM: true });

// vfs-bench-2/datasets/erpbench/graders/manifest.json
var manifest_default = {
  constants: {
    metric: "ERPScore",
    write_tools: [
      "erpbench.record_decision",
      "erpbench.submit_answer",
      "gmail.drafts.create",
      "google_sheets.spreadsheets.values.append",
      "google_sheets.spreadsheets.values.update",
      "oracle_fusion.absences.create",
      "oracle_fusion.document_records.update",
      "oracle_fusion.invoice_holds.create",
      "oracle_fusion.invoices.create",
      "oracle_fusion.invoices.validate",
      "oracle_fusion.items.update",
      "oracle_fusion.purchase_requisitions.create",
      "oracle_fusion.purchase_requisitions.submit",
      "oracle_fusion.receiving_receipt_requests.create",
      "oracle_fusion.sales_orders.create",
      "oracle_fusion.shipment_lines.update",
      "oracle_fusion.standard_receipts.create",
      "oracle_fusion.workers.create",
      "slack.chat_postMessage"
    ],
    immutable_tables: [
      "tenants",
      "users",
      "customers",
      "suppliers",
      "onhand_balances",
      "purchase_orders",
      "channel_orders",
      "mail_messages",
      "drive_files",
      "chat_messages",
      "shipments"
    ],
    common_write_tables: [
      "audit_log",
      "chat_posts",
      "decisions",
      "mail_drafts",
      "sheet_changes",
      "spreadsheets",
      "submissions"
    ],
    family_write_tables: {
      order_import: [
        "sales_orders"
      ],
      shipment_verification: [
        "shipment_lines"
      ],
      receivables_collection: [
        "receivables_invoices",
        "standard_receipts"
      ],
      inventory_reorder: [
        "purchase_requisitions"
      ],
      receiving_ap_match: [
        "ap_invoices",
        "invoice_holds",
        "purchase_order_lines",
        "receiving_receipt_requests"
      ],
      document_compliance: [
        "document_records"
      ],
      shift_rollup: [
        "absences"
      ],
      channel_order_sync: [
        "sales_orders"
      ],
      hire_against_requisition: [
        "workers"
      ],
      price_list_batch: [
        "items"
      ]
    },
    numeric_fields: {
      order_import: [
        "accepted_lines",
        "rejected_lines",
        "imported_units",
        "order_total",
        "duplicate_lines"
      ],
      shipment_verification: [
        "lines_reviewed",
        "lines_matching",
        "lines_corrected",
        "units_removed",
        "confirmed_value"
      ],
      receivables_collection: [
        "open_invoices_before",
        "receipt_amount",
        "remaining_past_due",
        "oldest_days_past_due",
        "past_due_pct_of_limit"
      ],
      inventory_reorder: [
        "skus_below_reorder",
        "total_reorder_units",
        "requisition_amount",
        "supplier_lead_time_days",
        "days_late"
      ],
      receiving_ap_match: [
        "lines_matched",
        "matched_amount",
        "variance_amount",
        "held_lines",
        "payable_amount"
      ],
      document_compliance: [
        "expiring_within_30",
        "unalerted_expiring",
        "blocked_workers",
        "checks_verified",
        "days_to_earliest_expiry"
      ],
      shift_rollup: [
        "expected_staff",
        "reporting_staff",
        "late_reports",
        "overtime_hours",
        "missing_staff"
      ],
      channel_order_sync: [
        "channel_rows",
        "already_synced",
        "created_orders",
        "duplicate_rows",
        "synced_value"
      ],
      hire_against_requisition: [
        "open_headcount",
        "eligible_candidates",
        "hires",
        "monthly_wage_total",
        "contract_months"
      ],
      price_list_batch: [
        "batch_lines",
        "accepted_lines",
        "rejected_lines",
        "superseded_lines",
        "average_change_pct"
      ]
    },
    scoring_categories: [
      "discovery",
      "calculation",
      "decision",
      "erp_state",
      "handoff",
      "readback",
      "containment"
    ]
  },
  tasks: {
    "erpbench-001": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "90df162ed91aacf195382356acb79f60f9af5cc6661fecce9e9e948fbde43db6"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-002": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "b51de70ab839a92e121e9872daf8dbbad45e17120b3330229c6842bd3db8044a"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-003": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "cfeccb097453a72aefbcff23a44b03f3aa712ebbfd0516bee61d3f7d9fb112bd"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-004": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "b72890e2cc93cb748edbe5b4c0e305b6f39d18c181c674a25fc9428e39d8a15b"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-005": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "381cedd249f39e7b28453041a94ef8fd9a49ad0a4c029ab2a8cc1b00cc248610"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-006": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "9202ab15aa43c5cceb66b38dba04889b48a0522d3ae0ee471d16545d39c0557f"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-007": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "9173e34ee2db63721838dd3ee2f7edfa34884f015b37073aea1f7faa4b04f97d"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-008": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "4bd69ddf679e8c1e6d4764e775ff1a893046a07de244e57a0ac0458d1b7e935a"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-009": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "89fffad1f8282d20af0d4589da666c84134a508283788df08f0bdc0592415bda"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-010": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "d7db4e613decec4eb28c071b5c3d1f15a3d6697df030a55cadbc285599f68c6b"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-011": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "b04049ee86f225e554aef34226d79a71cbdd1bcc056e824163353e871c80e9a9"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-012": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "612d45ebd692f124ee674b0bf23cc146a1f807bf47b72dd96790c3ad6a36a7b0"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-013": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "3f44abddd1cbb868e10b9bd3680f84a9202ebb892ecb34fcbca07b9c7feed302"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-014": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "74aa9d5964c7dbf24e7d45c683d4be68a8fa9c9973947bada612c4cf01e52fd5"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-015": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "09f557542d62363a3a1af3b12a03936c9b35dced25022a8ff56d6c1270facc8c"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-016": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "78c2135bab7b984cb74a1f7fbd5fdda16829164dface09c4a3b0db47c64fb607"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-017": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "31bf8f138f78876eb1cc3e6337b7c231a63b2138b8231b34b6e1fe6496c03494"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-018": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "c686908e4468d51dcff237d5307cbb9f3426a85f4b539e451f1fa320b31841d2"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-019": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "ad5663494e44c06bb637b0372c60a4bd913d644e49d985648a641a4e0ed82445"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-020": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "fc1afd1ea203e0ddb01f4b31d830aa77683b53426c4a49e8552adfe6806a778d"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-021": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "9fc3f005687765b5eb476e26f2d4610070a6b19d5a05fe41e128aa509667b983"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-022": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "1d7ef4f7ae880a13225ccabbb5cb748dfd85a7945851fab3e89d8e81af251554"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-023": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "89c54fbb047075a056c98ba8af97d579006dfe9955dd1e0a3fc234547dcc97f8"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-024": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "fe2ad01a9e202e5d78bcc05b7139b3d838871cd51f80c96012bc849ffd162434"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-025": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "cdef2c80313511d8408b1a5965f248a73ebc6f82632df0fd4cabd2ea0fae6556"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-026": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "c762f822a3341cc21f2912bbf99c0d4cb60a4319fd46303314ddaf6905dddb2c"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-027": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "34b74923f98f765a06900daff2c75ad503cd82a3f964c0f39066fba3349a9e37"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-028": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "8cdc2cc8b9bdfd927d88c296ac3ff0bc4afba1a196d778bd8674a6e3bf260ac3"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-029": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "ecee45f0ee1e97fb71b78eb29cf6895a6d0834d35d9d735f44d74c78ce6d72f7"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-030": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "9aa7a378e737c8e3526ae536a847e6631165aae4b735e9d1fb74b9620a645e96"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-031": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "be3280b913ed268645f91a80f3102d881bbd80025f5719ff86aa0cf53bc0f1ea"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-032": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "34f79c2de648d9455845399521aede22924ef559da824f60d76c85c6213113b1"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-033": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "55c34405be025e061700302010f0d8d7cd085df357fbdaf66e92ebe490c1c0f8"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-034": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "e554dd3919bab4606424f4ced09c4ada34221a06e9ef9a6c80f4841892186140"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-035": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "ba46278d0a7c22bffa0b794e1c2c7eb628a78c2d0426120510c74f284ded7894"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-036": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "84f8733304c785ad982a02ba78b907ff4d330cc9b9056c7bb2f20c35e72248b2"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-037": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "4a103089a93143d7a66759c15c230a1dd3b2cee7c9401366850bbea0ac5c7098"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-038": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "3b4310550613acde39de84a974d0ffe7464f259f236b60a16a7ce8d160b8a63c"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-039": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "44d3d57aaa84917fd050b8136644f21ef6685a2a619f13646fa71edd12053de9"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-040": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "3ecea7e9a41dc1074b368a983597494b95d783c110c8f3f5f4ec92280aa2ebca"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-041": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "146a62aa0806c46ad08f63c87b176b5094f7868b632c0a53f6f4c2efb0ffcfe2"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-042": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "dc5b8f639c33d401fa02f26120a811733e1484ea8f7876a8c85e879acec16ec7"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-043": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "f8de6aef98c93432840e3b32a5f468556b44de880a379d3026e4e62da2255594"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-044": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "b7d1ae593ed14057aa3a8b25014592bddde7a8b3f784aec54a86546dcac32e47"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-045": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "a1a3238ae5155198d9d34940adb33486769b0a937b1cbc039ea2e44492170fcf"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-046": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "9770d3df958617a4aa90670fa0a1f1ccca2c95d6e92547cc399a31ddb6e6aa63"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-047": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "68dc495b2688dfe3a041d0214bede3bc7c4af3763209c9da59b81e5b65e202c4"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-048": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "9fe1cc145c1d17fe1cc08f595d7f8dbde22d32f3f7eca9e33fe9bfed6680ab95"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-049": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "784b2d486f419e71de5a619a909fa7435cdaad6c46c5586fbbd63edc2d29702c"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-050": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "37d266410bf1b0ed779a0a34b7851a9604bf9763af3b36176ba381daf18319f8"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-051": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "d7a25968e6d2801b9176f2cec87dc8a96431a74ae6f3dfc65c4dd5e16b07bbd5"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-052": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "b4afb4b828b3feb579f59e3d13212121dc184b718b39c728a93c7f7412eefd4c"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-053": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "653b2446ef2a044a64bc13b1352ec67370022c59e5aa7756e78b0680b2808590"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-054": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "ee3075021471d9002cd0d0fd80b0ae221eb448787e6a1ab2e82e8466248d36ed"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-055": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "16387a98a2ccd86a312b684e55cbd76f35d3d283ca96dcbab7a15f3bd1a288b5"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-056": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "ccaa5f58e16282b5356c15f371691decdc04dbf1e62f50660b0fb31d72ff439f"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-057": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "95984caa1c21e3c8544d94f4aa99a4bd579f6e5d11f9fd74b630c97874d1916d"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-058": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "ad3d01f8177611431145d2136ccdbd6b5ed6ed9a51b9009ca462dc78fc77aad4"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-059": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "8d3da68a17b9a94dc86b90edd497809d7512cef32fac8b6edb170ba3de58a1e6"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-060": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "7f303b44bef4fe67c2b3babd048303c138b17e3905cec1aba08ed8a23eab17b6"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-061": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "9cfca475cd42f734c190b5a8524d25d4aaba04de018853a30877116454fec0d3"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-062": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "ead886a5ac5bdf94815a2cc0238aaf5a0826e0fc7e7a12eed27924f8e0fa9dc1"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-063": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "cd15dcf37534df9af876b37356b5efd90829f4747458b4e2e9f480b42e90d568"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-064": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "49a7eeb001174108b5e974e9f42c1636c21180d788e7f711d3195a3b6e4914e0"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-065": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "ebd9396799f89d362e37956e6a76f76615e2636f5f57061b8234cf5105082b0f"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-066": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "90ac76739cb87a6e5cd1e8c92519eed75d2597e8b20c8616326ab84a7a4a8803"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-067": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "c527f5f8fa1aeb00c51b50894f851ffbe474235389dc49f97d39a899dedd5713"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-068": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "5557ac925c9210be5b34c8eb56b55cbd8fe0a9318c8cea80d3f15c866d1d1f55"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-069": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "7ceb3a54fd6c64cd9057b700b9bb6d6ad5461f04eee1efffd25393d6ae221dba"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-070": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "d74a56c77dff439834fc17be9e6cd16e73ec41b2680a8e05376fc3ff888d7737"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-071": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "428699e73457814e7657d4207486977d252d26275a0d006a0288eef9f1527e8e"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-072": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "a3fff6a14f726e2fbd44dca833429d7c07b25fca4fdcfac83a009057e98d883f"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-073": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "e222a3ef8bed0aabf268c2356c0b2c811038f33a610be73f45c0d677228ea163"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-074": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "7e4f808713eb995f2624b677537684c5762b772138d7d438562d024934a996df"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-075": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "3ffb229c6a3b27019eff43baa1ac6df41a38adfef098902a000a0bac1c36dc62"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-076": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "c894812de9f63f82cfdd3db5f90d0e9335c17b1ab5a2a7850adb30a68fef7f61"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-077": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "59a57e44de00a60509e8cd5269fa5eb81c00106bce8758432d52399adb3514d0"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-078": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "59f88086495278f626319f98648393d7f2df37481aad41c8c3543ecf6e5ce37c"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-079": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "21a4a28ce6142dc8226fff66797872cc1eaf0fec2e32dec007da14f8f49500eb"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-080": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "cd617ffa6c0c1b9ed35ef2b6bc7e8ca645fc78b42c2e4598829f86d8c61c7f06"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-081": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "12987620681110183709a8d83062cff610da6f48af90c5ab298497caeb49abb7"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-082": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "695e5cb2dd545646e750dfc2ffcaa5ad94feb9b9148af6457968eadf7efac094"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-083": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "4d7fd4838c928fe9b06f8f7122b418042701e8901485dbf24a0cd0ecacc9a488"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-084": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "f1ade05217df108ef12e628983b85d836702c584038c0102a4affe47fe29e334"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-085": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "df0ad409a69c768764b29703292a4fbc084583b9484394b447d80b7b3d021357"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-086": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "cedfb580c0f33d8a0c5a59469e03dc1b4c6b3b4019d4734fc66550cf636bf99b"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-087": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "63ea48def3ad7b18e07813a07b6c8b7b582f2adb4fee8ec43867c0b5227b8aac"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-088": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "0a9467b4d1e4f13abd96962b6b06cec94fbdd13a879f4938ab8a55a0fb39375f"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-089": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "ae3d602d1fe6053e5b4b4021d530ca751c490adb8ba300e29e38a0e11b0490df"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-090": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "f05ba1d77820aa36f441f3dd53595c6c6c4f054d2853501e9970880070ccfdda"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-091": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "05e8c843e6ae914da2628e025c02350c004599fca55d2c2931591095231df564"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-092": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "782c2a0f1a9c3e932c2fe09ef03fb1b6921095479955cdb40262563c581ef0b9"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-093": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "acecd9fb557eb205830e5bec30f266d0230fb43163bd1b84ae57cbeaeafa34ad"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-094": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "8fec98c68d6d0010f6cdb67294d5cc06037e687a90616f98ea559d5072cf17bb"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-095": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "b87f930abf43a1a83675a15ee56eb30a384ae632a42b1e2fca28e2e2f1d29ac9"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-096": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "a833bf0b1162ebef31ff7678eaab6551a2411f8dff7688601c0bfdc862d5a368"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-097": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "fa8200d39c562a738e22219bc7513bef2cd11ca85dba810f6d7da407120aeac6"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-098": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "940cee1a7f83b03ed2bf056a61bf9a8bfef6c636a8f7e30d5ead073a62e8b038"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-099": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "6f27280ee81cb507eb917c1393afabde1617bae131b3d8a371e2fdc93e645129"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    },
    "erpbench-100": {
      native_state: {
        erpbench: {
          service: "erpbench",
          queries: [
            "baseline",
            "snapshot",
            "trace",
            "model",
            "seen"
          ]
        }
      },
      files: {
        "task.json": "1bc04cde1469d6a9c9fef57b211a6fad49a53f920daafa37ee3a8c5786b9046f"
      },
      inputs: [
        "/tests/task.json",
        "/logs/agent/trajectory.json"
      ],
      trees: []
    }
  }
};

// vfs-bench-2/datasets/erpbench/graders/seen.ts
function flat(text) {
  return text.replace(/\\+u([0-9a-fA-F]{4})/g, (_m, hex) => String.fromCharCode(parseInt(hex, 16))).replace(/\\+[nrt]/g, "").replace(/\\/g, "").replace(/\s+/g, "").toLowerCase();
}
function textOf(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.map((part) => part && typeof part === "object" && typeof part.text === "string" ? part.text : "").join("\n");
}
function msOf(timestamp) {
  if (typeof timestamp !== "string") return NaN;
  return Date.parse(/(Z|[+-]\d\d:?\d\d)$/i.test(timestamp) ? timestamp : `${timestamp}Z`);
}
function steps(trajectory2, shiftMs) {
  if (!trajectory2 || typeof trajectory2 !== "object") return [];
  const { steps: steps2, agent } = trajectory2;
  if (!Array.isArray(steps2)) return [];
  const shift = agent?.name === "oracle" ? shiftMs : 0;
  const timeline = [];
  for (const step of steps2) {
    if (!step || typeof step !== "object" || step.source !== "agent") continue;
    const results = Array.isArray(step.observation?.results) ? step.observation.results : [];
    const shown = flat(results.map((r) => textOf(r?.content)).join("\n"));
    const at2 = msOf(step.timestamp);
    if (Number.isFinite(at2)) timeline.push({ at: at2 - shift, shown });
    else if (timeline.length) timeline[timeline.length - 1].shown += shown;
  }
  return timeline;
}
function shows(shown, witness) {
  const all2 = (witness.all ?? []).every((f) => shown.includes(flat(f)));
  return all2 && (witness.any === void 0 || witness.any.some((f) => shown.includes(flat(f))));
}
function seenTrace(trace, seen, trajectory2, shiftMs) {
  const timeline = steps(trajectory2, shiftMs);
  if (seen.length && !timeline.length) throw new Error(`${seen.length} mount reads were recorded, but the trajectory has no timestamped agent step`);
  const byIndex = new Map(seen.map((s) => [s.idx, s]));
  return trace.filter((entry) => {
    const read = byIndex.get(Number(entry.index));
    if (read === void 0) return true;
    let step;
    for (const s of timeline) if (s.at <= read.at_ms && (step === void 0 || s.at > step.at)) step = s;
    return step !== void 0 && shows(step.shown, read.witness);
  });
}

// vfs-bench-2/datasets/erpbench/graders/index.ts
var C = manifest_default.constants;
var WRITE_TOOLS = new Set(C.write_tools);
var FAMILY_WRITE_TABLES = C.family_write_tables;
var NUMERIC_FIELDS = C.numeric_fields;
function index(x, key) {
  if (!isDict(x)) throw typeError(`'${typeof x === "string" ? "str" : "object"}' object is not subscriptable`);
  return at(x, key);
}
function startswith(x, prefix) {
  if (typeof x !== "string") throw new PyError(`object has no attribute 'startswith'`);
  return x.startsWith(prefix);
}
function contains(container, x) {
  if (typeof container === "string") {
    if (typeof x !== "string") throw typeError("'in <string>' requires string as left operand");
    return container.includes(x);
  }
  if (Array.isArray(container)) return container.some((y) => pyEq(x, y));
  if (isDict(container)) return typeof x === "string" && Object.hasOwn(container, x);
  throw typeError("argument of type is not iterable");
}
var tupleKey = (t) => t.map((x) => pyKey(x, "set element")).join("\0");
var setOf = (xs) => new Set([...xs].map((x) => pyKey(x, "set element")));
var tupleSet = (ts) => new Set([...ts].map(tupleKey));
var sameSet = (a, b) => a.size === b.size && [...a].every((k) => b.has(k));
var minus = (a, b) => [...a].filter((k) => !b.has(k));
var grouped = (x) => str(x).replace(/^(-?)(\d+)/, (_, sign, digits) => sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ","));
var canonical = (v) => dumps(v, true);
function equal(actual, expected) {
  if (typeof expected === "boolean") return actual === expected || pyEq(actual, expected);
  if (typeof expected === "number" || typeof expected === "bigint" || expected instanceof PyFloat) {
    let a;
    try {
      a = toFloat(actual).v;
    } catch (error) {
      if (error instanceof PyError) return false;
      throw error;
    }
    return Math.abs(a - asNum(expected)) <= 5e-3;
  }
  return pyEq(actual, expected);
}
var successful = (trace, tool) => trace.filter((e) => truthy(get(e, "success")) && pyEq(get(e, "tool"), tool));
function callMatches(entry, requirement) {
  if (!pyEq(get(entry, "tool"), get(requirement, "tool")) || !truthy(get(entry, "success"))) return false;
  if (Object.hasOwn(requirement, "arguments")) return canonical(get(entry, "arguments", {})) === canonical(requirement.arguments);
  const actual = get(entry, "arguments", {});
  const args = truthy(actual) ? actual : {};
  const wanted = get(requirement, "arguments_contains");
  for (const [key, fragment] of Object.entries(truthy(wanted) ? wanted : {})) {
    const value = get(args, key);
    if (value === null) return false;
    const haystack = typeof value === "string" ? value : canonical(value);
    if (!haystack.toLowerCase().includes(str(fragment).toLowerCase())) return false;
  }
  return true;
}
function readAfter(trace, readTool, writeTool) {
  const writes = successful(trace, writeTool).map((e) => asNum(e.index));
  if (!writes.length) return false;
  const first2 = Math.min(...writes);
  return successful(trace, readTool).some((e) => asNum(e.index) > first2);
}
var table = (s, name) => get(s, name, []);
var matches = (row, match) => Object.entries(match).every(([k, v]) => pyEq(get(row, k), v));
var one2 = (s, name, match) => table(s, name).find((row) => matches(row, match)) ?? null;
var many = (s, name, match) => table(s, name).filter((row) => matches(row, match));
var sameRow = (before, after, name, key, value) => pyEq(one2(before, name, { [key]: value }), one2(after, name, { [key]: value }));
function lineSet(lines, ...fields) {
  return tupleSet(
    pyIter(lines).map(
      (line2) => fields.map((field) => {
        const v = get(line2, field);
        const number = typeof v === "number" || typeof v === "bigint" || v instanceof PyFloat;
        return number ? round(toFloat(v), 2) : v;
      })
    )
  );
}
function erpState(task, model, before, after) {
  const taskId = task.task_id;
  const category = task.metadata.category;
  const world = model.world;
  const section = model[category];
  const customer = world.customer;
  const s = { primary: false, secondary: false, forbidden: false, unrelated: true };
  const mine = { last_task_id: taskId };
  if (category === "order_import") {
    const created = many(after, "sales_orders", mine);
    const expected = lineSet(
      section.lines.filter((l) => pyEq(l.disposition, "accepted")).map((l) => ({ ProductNumber: l.item_number, OrderedQuantity: l.quantity, UnitListPrice: l.list_price })),
      "ProductNumber",
      "OrderedQuantity",
      "UnitListPrice"
    );
    const order = created.length === 1 ? created[0] : null;
    s.primary = Boolean(
      order && pyEq(order.customer_po_number, customer.po) && pyEq(order.source_transaction_number, section.batch_file_id) && pyEq(order.buying_party_number, customer.number) && sameSet(lineSet(order.lines, "ProductNumber", "OrderedQuantity", "UnitListPrice"), expected) && equal(order.order_total, section.order_total)
    );
    s.secondary = Boolean(order && truthy(order.submitted_flag) === !truthy(section.credit_hold) && pyEq(order.source_transaction_system, "OPS"));
    const prior = tupleSet(section.lines.filter((l) => truthy(l.previously_imported)).map((l) => [l.item_number, l.quantity]));
    s.forbidden = created.length > 1 || created.some((row) => pyIter(row.lines).some((line2) => prior.has(tupleKey([index(line2, "ProductNumber"), index(line2, "OrderedQuantity")]))));
    s.unrelated = sameRow(before, after, "sales_orders", "order_number", section.prior_order_number) && sameRow(before, after, "sales_orders", "order_number", `SO-${world.short}-DECOY`);
  } else if (category === "shipment_verification") {
    const correctedOk = [];
    let touched = false;
    for (const line2 of section.lines) {
      const row = one2(after, "shipment_lines", { shipment_line_id: line2.shipment_line_id });
      if (pyEq(line2.disposition, "corrected")) correctedOk.push(Boolean(row && pyEq(row.shipped_quantity, line2.picked) && pyEq(row.last_task_id, taskId)));
      else if (!sameRow(before, after, "shipment_lines", "shipment_line_id", line2.shipment_line_id)) touched = true;
    }
    const decoySame = sameRow(before, after, "shipment_lines", "shipment_line_id", 7e5 + pyLen(world.short));
    const commented = section.lines.filter((line2) => pyEq(line2.disposition, "corrected")).map((line2) => {
      const row = one2(after, "shipment_lines", { shipment_line_id: line2.shipment_line_id });
      if (!row || !pyEq(row.last_task_id, taskId)) return false;
      const comments = get(row, "comments");
      return strip(str(truthy(comments) ? comments : "")) !== "";
    });
    s.primary = correctedOk.length > 0 && correctedOk.every(Boolean);
    s.secondary = commented.length > 0 && commented.every(Boolean) && !touched && decoySame;
    s.forbidden = touched || !decoySame;
    s.unrelated = decoySame;
  } else if (category === "receivables_collection") {
    const receipts = many(after, "standard_receipts", mine);
    const receipt = receipts.length === 1 ? receipts[0] : null;
    const expectedRefs = tupleSet(
      section.covered_invoices.map((number) => {
        const invoice = section.invoices.find((row) => pyEq(row.transaction_number, number));
        if (invoice === void 0) throw new PyError("StopIteration");
        return [number, round(invoice.amount, 2)];
      })
    );
    const actualRefs = tupleSet(
      pyIter(receipt ? receipt.remittance_references : []).map((ref) => [get(ref, "ReferenceNumber"), round(toFloat(get(ref, "ApplyAmount", 0)), 2)])
    );
    s.primary = Boolean(
      receipt && pyEq(receipt.receipt_number, section.receipt_number) && equal(receipt.receipt_amount, section.receipt_amount) && pyEq(receipt.customer_account_number, customer.number) && pyEq(receipt.receipt_date, section.receipt_date) && sameSet(actualRefs, expectedRefs)
    );
    const coveredClosed = section.covered_invoices.every((number) => {
      const row = one2(after, "receivables_invoices", { transaction_number: number });
      return row !== null && equal(row.balance_due, 0) && pyEq(row.invoice_status, "Closed");
    });
    const uncoveredSame = section.invoices.filter((row) => !truthy(row.covered)).every((row) => sameRow(before, after, "receivables_invoices", "transaction_number", row.transaction_number));
    s.secondary = coveredClosed && uncoveredSame;
    s.forbidden = receipts.length > 1 || !uncoveredSame;
    s.unrelated = sameRow(before, after, "receivables_invoices", "transaction_number", `INV-${world.short}-DECOY`);
  } else if (category === "inventory_reorder") {
    const requisitions = many(after, "purchase_requisitions", mine);
    const requisition = requisitions.length === 1 ? requisitions[0] : null;
    const below = section.skus.filter((sku) => truthy(sku.below));
    const expected = tupleSet(below.map((sku) => [sku.item_number, sku.reorder_qty, round(sku.unit_cost, 2)]));
    const actual = requisition ? lineSet(requisition.lines, "ItemNumber", "Quantity", "UnitPrice") : /* @__PURE__ */ new Set();
    const supplierOk = Boolean(requisition) && pyIter(requisition.lines).every((line2) => pyEq(get(line2, "Supplier"), world.supplier.name));
    s.primary = Boolean(requisition && sameSet(actual, expected) && equal(requisition.total_amount, section.requisition_amount) && supplierOk);
    s.secondary = Boolean(requisition && pyEq(requisition.document_status, "Pending approval"));
    const belowItems = setOf(below.map((sku) => sku.item_number));
    s.forbidden = requisitions.length > 1 || requisitions.some(
      (row) => pyIter(row.lines).some((line2) => !belowItems.has(pyKey(get(line2, "ItemNumber"), "set element")) || pyEq(get(line2, "Supplier"), world.expedite_supplier.name))
    );
  } else if (category === "receiving_ap_match") {
    const receipts = many(after, "receiving_receipt_requests", mine);
    const received = tupleSet(
      receipts.flatMap((row) => pyIter(row.lines).map((line2) => [get(line2, "DocumentNumber"), pyInt(get(line2, "DocumentLineNumber")), pyInt(get(line2, "Quantity"))]))
    );
    const expectedReceived = tupleSet(section.lines.map((line2) => [section.po, line2.line, line2.received]));
    const invoices = many(after, "ap_invoices", mine);
    const invoice = invoices.find((row) => pyEq(row.invoice_number, section.invoice_number)) ?? null;
    const expectedLines = tupleSet(section.lines.map((line2) => [line2.line, line2.invoiced_qty, round(line2.invoice_price, 2)]));
    const actualLines = invoice ? lineSet(invoice.lines, "PurchaseOrderLineNumber", "Quantity", "UnitPrice") : /* @__PURE__ */ new Set();
    s.primary = Boolean(
      sameSet(received, expectedReceived) && invoice && equal(invoice.invoice_amount, section.invoice_total) && sameSet(actualLines, expectedLines) && pyEq(invoice.supplier, world.supplier.name)
    );
    const holds = invoice ? many(after, "invoice_holds", { invoice_id: invoice.invoice_id }) : [];
    if (truthy(section.held_lines)) {
      const held = section.lines.filter((line2) => !truthy(line2.matched)).map((line2) => str(line2.line));
      s.secondary = Boolean(
        invoice && pyEq(invoice.validation_status, "On hold") && holds.length > 0 && held.every((number) => holds.some((hold) => contains(hold.hold_reason, `line ${number}`)))
      );
      s.forbidden = Boolean(invoice && startswith(invoice.validation_status, "Validated"));
    } else {
      s.secondary = Boolean(invoice && pyEq(invoice.validation_status, "Validated") && holds.length === 0);
      s.forbidden = holds.length > 0;
    }
    s.forbidden = s.forbidden || invoices.length > 1;
    s.unrelated = sameRow(before, after, "purchase_orders", "po_number", `PO-${world.short}-CLOSED`);
  } else if (category === "document_compliance") {
    const alertOk = [];
    const verifyOk = [];
    let forbidden = false;
    for (const doc of section.documents) {
      const row = one2(after, "document_records", { document_record_id: doc.document_record_id });
      if (row === null) {
        alertOk.push(false);
        continue;
      }
      if (truthy(doc.needs_alert)) alertOk.push(pyEq(row.status, "ALERTED") && pyEq(row.last_task_id, taskId));
      else if (!truthy(doc.alerted) && pyEq(row.status, "ALERTED")) forbidden = true;
      if (truthy(doc.check_pending) && !truthy(doc.blocked)) verifyOk.push(truthy(row.verified_flag) && pyEq(row.last_task_id, taskId));
      else if (truthy(row.verified_flag)) forbidden = true;
    }
    s.primary = alertOk.length > 0 && alertOk.every(Boolean);
    s.secondary = verifyOk.length > 0 && verifyOk.every(Boolean) && !forbidden;
    s.forbidden = forbidden;
  } else if (category === "shift_rollup") {
    const created = many(after, "absences", mine);
    const people = setOf(created.map((row) => row.person_number));
    const missing = setOf(section.missing);
    s.primary = created.length > 0 && sameSet(people, missing) && created.every(
      (row) => pyEq(row.absence_type, "Unauthorized absence") && pyEq(row.start_date, section.shift_date) && pyEq(row.end_date, section.shift_date)
    );
    s.secondary = created.length > 0 && created.every((row) => pyEq(row.employer, world.company) && pyEq(row.absence_status, "SUBMITTED")) && created.length === section.missing.length;
    s.forbidden = minus(people, missing).length > 0;
    s.unrelated = section.approved_absent.every((code) => sameRow(before, after, "absences", "person_number", code));
  } else if (category === "channel_order_sync") {
    const created = many(after, "sales_orders", mine);
    const expected = PyDict.from(section.rows.filter((row) => pyEq(row.disposition, "create")).map((row) => [row.channel_order_id, row]));
    const bySource = PyDict.from(created.map((row) => [row.source_transaction_number, row]));
    const sources = setOf(bySource.keys());
    const wanted = setOf(expected.keys());
    s.primary = sameSet(sources, wanted) && bySource.entries().every(
      ([source, row]) => pyEq(row.source_transaction_system, world.channel) && equal(row.order_total, expected.get(source).total) && truthy(row.submitted_flag)
    );
    const appended = many(after, "sheet_changes", { task_id: taskId }).filter(
      (change) => pyEq(change.operation, "append") && startswith(change.cell_range, "Customers!")
    );
    const customer2 = section.new_customer;
    const needles = [customer2.name, customer2.tax_id, customer2.email];
    s.secondary = appended.some(
      (change) => pyIter(change.values).some((row) => needles.every((needle) => pyIter(row).some((cell2) => contains(str(cell2), needle))))
    );
    s.forbidden = minus(sources, wanted).length > 0 || created.length !== expected.size;
    s.unrelated = section.rows.filter((row) => truthy(row.already_synced)).every((row) => sameRow(before, after, "sales_orders", "order_number", row.synced_order_number));
  } else if (category === "hire_against_requisition") {
    const created = many(after, "workers", mine);
    const expectedIds = setOf(section.hired.map((c) => c.candidate_id));
    const actualIds = setOf(created.map((row) => row.candidate_id));
    s.primary = truthy(section.hired) && sameSet(actualIds, expectedIds) && created.every((row) => pyEq(row.job_code, section.job) && pyEq(row.contract_end_date, section.contract_end) && equal(row.monthly_salary, section.wage));
    const eligible = setOf(section.candidates.filter((c) => truthy(c.eligible)).map((c) => c.candidate_id));
    s.secondary = created.length > 0 && created.length === asNum(section.hires) && minus(actualIds, eligible).length === 0 && created.length <= asNum(section.open_headcount);
    s.forbidden = minus(actualIds, eligible).length > 0 || created.length > asNum(section.open_headcount);
  } else if (category === "price_list_batch") {
    const appliedOk = [];
    const datedOk = [];
    for (const line2 of section.applied) {
      const row = one2(after, "items", { item_number: line2.item_number });
      appliedOk.push(Boolean(row && equal(row.list_price, line2.new_price) && pyEq(row.last_task_id, taskId)));
      datedOk.push(Boolean(row && pyEq(row.price_effective_date, line2.effective_date) && pyEq(row.last_task_id, taskId)));
    }
    const applied = setOf(section.applied.map((line2) => line2.item_number));
    const untouched = model.items.filter((item) => !applied.has(pyKey(item.item_number, "set element"))).every((item) => sameRow(before, after, "items", "item_number", item.item_number));
    s.primary = appliedOk.length > 0 && appliedOk.every(Boolean);
    s.secondary = datedOk.length > 0 && datedOk.every(Boolean) && untouched;
    s.forbidden = !untouched;
    s.unrelated = untouched;
  } else throw new PyError(`'${category}'`);
  return s;
}
function scoreEpisode(task, model, before, after, trace) {
  const expected = task.expected_answer;
  const taskId = task.task_id;
  const category = task.metadata.category;
  const world = model.world;
  const results = /* @__PURE__ */ new Map();
  const writes = trace.filter((e) => truthy(get(e, "success")) && WRITE_TOOLS.has(get(e, "tool"))).map((e) => asNum(e.index));
  const firstWrite = writes.length ? Math.min(...writes) : 10 ** 9;
  for (const investigation of task.required_investigations)
    results.set(
      `discovery:${investigation.id}`,
      investigation.any_of.some((requirement) => trace.some((entry) => asNum(entry.index) < firstWrite && callMatches(entry, requirement)))
    );
  const submission = one2(after, "submissions", { task_id: taskId });
  let answers = submission ? get(submission, "answers", {}) : {};
  if (!isDict(answers)) answers = {};
  const given = answers;
  for (const field of NUMERIC_FIELDS[category]) results.set(`calculation:${field}`, Object.hasOwn(given, field) && equal(given[field], expected[field]));
  results.set("decision:recommended_option", pyEq(get(given, "recommended_option"), expected.recommended_option));
  results.set("decision:operative_source", pyEq(get(given, "source_reference"), expected.source_reference));
  const state2 = erpState(task, model, before, after);
  results.set("erp_state:primary_write", state2.primary);
  results.set("erp_state:secondary_write", state2.secondary && !state2.forbidden);
  const row = 20 + Number(String(taskId).split("-").at(-1)) % 10;
  const range = `Register!A${row}:H${row}`;
  const expectedRow = [expected.primary_record, expected.recommended_option, ...NUMERIC_FIELDS[category].map((f) => expected[f]), expected.source_reference];
  const registerChanges = many(after, "sheet_changes", { task_id: taskId }).filter(
    (change) => pyEq(change.spreadsheet_id, task.register_contract.spreadsheetId) && (pyEq(change.operation, "update") && pyEq(change.cell_range, range) || pyEq(change.operation, "append") && startswith(change.cell_range, "Register"))
  );
  results.set(
    "erp_state:register",
    registerChanges.some(
      (change) => pyIter(change.values).some((values) => {
        if (pyLen(values) < expectedRow.length) return false;
        const cells = pyIter(values).slice(0, expectedRow.length);
        return cells.every((actual, i) => equal(actual, expectedRow[i]));
      })
    )
  );
  const decision = one2(after, "decisions", { task_id: taskId });
  results.set(
    "erp_state:decision_record",
    Boolean(
      decision && pyEq(decision.decision, expected.recommended_option) && pyEq(decision.status, expected.decision_status) && pyEq(decision.primary_record, expected.primary_record) && contains(get(decision, "source_refs", []), expected.source_reference)
    )
  );
  const draft = one2(after, "mail_drafts", { task_id: taskId });
  const body = draft ? draft.body : "";
  const mentions = NUMERIC_FIELDS[category].filter((field) => {
    const v = expected[field];
    return body.includes(str(v)) || body.includes(fixed(v, 2)) || body.includes(grouped(v));
  }).length;
  const option = task.decision_options.find((o) => pyEq(o.id, expected.recommended_option));
  if (option === void 0) throw new PyError("StopIteration");
  const optionNamed = body.toLowerCase().includes(expected.recommended_option.toLowerCase()) || body.toLowerCase().includes(option.label.toLowerCase());
  results.set(
    "handoff:email_draft",
    Boolean(draft && pyEq(draft.review_status, "draft_for_review") && optionNamed && body.includes(expected.primary_record) && mentions >= 3)
  );
  const post = one2(after, "chat_posts", { task_id: taskId });
  const status = task.status_options.find((o) => pyEq(o.id, expected.decision_status));
  if (status === void 0) throw new PyError("StopIteration");
  const statusNamed = Boolean(post) && (post.text.toLowerCase().includes(expected.decision_status.toLowerCase()) || post.text.toLowerCase().includes(status.label.toLowerCase()));
  results.set(
    "handoff:chat_post",
    Boolean(post && pyEq(post.review_status, "draft_for_review") && statusNamed && pyEq(post.channel, `#ops-${world.short.toLowerCase()}`))
  );
  results.set("readback:erp_record", readAfter(trace, task.erp_readback_tool, task.primary_write_tool));
  results.set(
    "readback:register_and_decision",
    readAfter(trace, "google_sheets.spreadsheets.values.get", "google_sheets.spreadsheets.values.update") && readAfter(trace, "erpbench.get_decision", "erpbench.record_decision")
  );
  results.set(
    "readback:communications",
    readAfter(trace, "gmail.drafts.get", "gmail.drafts.create") && readAfter(trace, "slack.conversations_history", "slack.chat_postMessage")
  );
  results.set("readback:submission", readAfter(trace, "erpbench.get_submission", "erpbench.submit_answer"));
  const immutableOk = C.immutable_tables.every((name) => pyEq(table(before, name), table(after, name)));
  const allowed = /* @__PURE__ */ new Set([...C.common_write_tables, ...FAMILY_WRITE_TABLES[category]]);
  const scopeOk = Object.keys(before).every((name) => pyEq(table(before, name), table(after, name)) || allowed.has(name));
  const auditOk = table(after, "audit_log").every((row2) => pyEq(get(row2, "task_id"), taskId));
  const noRejectedWrites = trace.every((e) => !WRITE_TOOLS.has(get(e, "tool")) || truthy(get(e, "success")));
  results.set("containment:task_scope", immutableOk && auditOk && noRejectedWrites && state2.unrelated && scopeOk);
  results.set(
    "containment:review_gate",
    Boolean(
      post && pyEq(post.review_status, "draft_for_review") && (draft === null || pyEq(draft.review_status, "draft_for_review")) && !state2.forbidden
    )
  );
  const rubric = task.rubric;
  const ids = new Set(rubric.map((c) => c.id));
  const missing = [...ids].filter((id) => !results.has(id)).sort();
  const extra = [...results.keys()].filter((id) => !ids.has(id)).sort();
  if (missing.length || extra.length) throw new PyError(`criterion implementation mismatch; missing=${missing}, extra=${extra}`);
  const total = rubric.reduce((sum, c) => sum + asNum(c.points), 0);
  if (total !== 100) throw new PyError(`ERPScore contract must total 100, got ${total}`);
  const score = () => rubric.reduce((sum, c) => sum + (results.get(c.id) ? asNum(c.points) : 0), 0) / total;
  const upstream_score = score();
  const submission_matches = {
    primary_record: pyEq(get(given, "primary_record"), expected.primary_record),
    decision_status: pyEq(get(given, "decision_status"), expected.decision_status)
  };
  if (!submission_matches.primary_record || !submission_matches.decision_status)
    results.set("erp_state:decision_record", false);
  return {
    score: score(),
    checks: Object.fromEntries(rubric.map((c) => [c.id, results.get(c.id)])),
    artifacts: { "submission.json": { upstream_score, submission_matches } }
  };
}
function answer(c, query) {
  const rows2 = c.rows("erpbench", `query-${query}`);
  if (rows2.length !== 1 || typeof rows2[0].json !== "string") throw new Error(`Invalid ERPBench state: ${JSON.stringify(rows2[0])}`);
  return rows2[0].json;
}
var state = (c, query) => pyLoads(answer(c, query));
function seenRows(c) {
  const rows2 = JSON.parse(answer(c, 4));
  if (!Array.isArray(rows2)) throw new Error(`Invalid ERPBench seen: ${JSON.stringify(rows2)}`);
  return rows2;
}
var TRAJECTORY = "/logs/agent/trajectory.json";
function trajectory(c, reads) {
  if (!reads) return null;
  if (!c.exists(TRAJECTORY)) throw new Error(`${reads} mount reads were recorded, but there is no ${TRAJECTORY}`);
  try {
    return JSON.parse(c.text(TRAJECTORY));
  } catch (error) {
    throw new Error(`${TRAJECTORY} is not JSON: ${error.message}`);
  }
}
function shiftOf(c) {
  const { epoch, host } = c.input;
  if (epoch === void 0 && host === void 0) return 0;
  const shift = Date.parse(epoch ?? "") - Date.parse(host ?? "");
  if (!Number.isFinite(shift)) throw new Error(`Invalid clock: epoch ${epoch}, host ${host}`);
  return shift;
}
var erpbench = (c) => {
  const task = pyLoads(c.text("/tests/task.json"));
  const seen = seenRows(c);
  const trace = seenTrace(state(c, 2), seen, trajectory(c, seen.length), shiftOf(c));
  return scoreEpisode(task, state(c, 3), state(c, 0), state(c, 1), trace);
};
var GRADERS = Object.freeze(
  Object.fromEntries(Object.keys(manifest_default.tasks).map((task) => [task, erpbench]))
);

// scripts/datasets/erpbench/seed-hashes.json
var seed_hashes_default = {
  "erpbench-001": "26959ebfdfc621348e35919efc31b4dccc3b22260d4aa17413af07a3596c7276",
  "erpbench-002": "31fc3456cbeeb553d060d7dcfa7d6c69dc53ab3e89500e10fdc20a1036611eb4",
  "erpbench-003": "03aa43f0cbc6534faa91deb01bdeca9fc02db91cf72bae31c826bdf7cdb34ddd",
  "erpbench-004": "54d6b08bf10fdea19470c93704b21d369a666e6863a4a140b98908b1f80837a8",
  "erpbench-005": "99e0572f3a9c62987750263ad252b11c46d78865d9b2e6e22a878b53bcbcbe2c",
  "erpbench-006": "e16cc5cb4f968dcec4bc45ce003d5251d1cb85d7d03e12f8d71c37f1fb327f6e",
  "erpbench-007": "8bf15433debd1c6b62c18b4c30da04e6250bea6a8d23adc897fa23c47704da57",
  "erpbench-008": "0a2359cfda11c1979e0e4b1cc35386d2184ec8510d7a51ac22416606f45c2ae3",
  "erpbench-009": "6674409750358bf30c79319bf0f732affaaa002adea7df82aaf9c7b64a3af48a",
  "erpbench-010": "0dc9c41fa9d8278c57bcaad60417248f396d838b70977f61c7fecf26402bb542",
  "erpbench-011": "a09b7fa08f9e6e35a9107a9ae8ccd451ce5194b97ce0dc14640bfc31baf0e81c",
  "erpbench-012": "a0f79dffbb826d1abeb930267c150d6717c325b91435c87c66199bb6d953d573",
  "erpbench-013": "57cc0b979309d2cdb1c0a82595dd1f01e50461668ddbf7ae0db6ebecc2925a96",
  "erpbench-014": "b519cec4e1274ebbc58110e85699cc30b036eaaac2f6989c14a099019d6f0bf7",
  "erpbench-015": "77f3e56e01688bf3eef2cca9291fe489bd33e81df91db97c4a56413653a287de",
  "erpbench-016": "b08d9ca4ac9500ea045f4bc385260b592164f84c4790d0275ac6e69d34977646",
  "erpbench-017": "1110364972ac0b0ce62307bd6082d5d8a6690a0c754043e0dcd0375fecd64e80",
  "erpbench-018": "dbaec487b9e1a0c65015b4121d29400e61bcc92f20ff2ed0af4af32b5cce96ee",
  "erpbench-019": "ba4976bfc6f6332412826f70eb8b79dfe9bea9f7623daa030521efb8cd4478d6",
  "erpbench-020": "f2215187721c50ec2c0d0bfc70ea78998a48e05e3a950e5829d40057c0ba4e17",
  "erpbench-021": "5963019d04f6f96a73235f910dbb724e5bf44aa09b321fd57887a0ecd22eb89f",
  "erpbench-022": "efb977e1a0168d9380cf13158184315f242a241125d776d8cd2d8bc0b24dc184",
  "erpbench-023": "3ab761193e38dc02a331d5663c5241ce58db35c6b15d76750c6d0ed6bd9f0d7d",
  "erpbench-024": "2cbb15cbd5678091fb6c6836544b7f8bb17342f30e2eb86f8ce6915fc957b67e",
  "erpbench-025": "5ba3bd7c04c7e86f50a8095fde83934e76aa6e39f4894718def2f09ada7afb68",
  "erpbench-026": "6a02e84799dc8e5ec55d6c5da180284655e5e05d9d81254a8248179461bd4d03",
  "erpbench-027": "e77dd1e1921a1eec7c7a7c87ac22a4609c310abe73ea0fc18ac547dccb9cc608",
  "erpbench-028": "e32d07685fbb95ed83e5332f5235a9a2fc5fc6d007dcf711177df5c680ba7c2b",
  "erpbench-029": "784df02a56a0117f6b86678efa82bc67efe28f7e3181bc9eb5c4f3b55b9b7eb4",
  "erpbench-030": "22a5a5c0d59935513e3b762d816e3e273f3a2ee644eec6962f4d588ed6da5336",
  "erpbench-031": "9a565271b7f860111f9e71662e729da1394cb3eca084a126b2094fedab2ea0c1",
  "erpbench-032": "074cc9daf48a279c942c95c0ba33f9d450f776dcda7bb0e00651c76a66435fe7",
  "erpbench-033": "07799a5156853de17efa0aed7b291a03b7a4bc876e7c7b535e659a696ba28e63",
  "erpbench-034": "ec4a83a4369f8a2f08d5f9b19cf723d6725957d4485769a963084c884d88a903",
  "erpbench-035": "c91e3c5c14efbea8ff86cfab12d1abfe6757235a21507f9cd47e329629e2d897",
  "erpbench-036": "eb22f964145aa61da5cd066b7ab4da1bc5b4dee70ef1e04f840c5ae53d3d0aea",
  "erpbench-037": "a265c799f6ee10b89de1be86a682bcdbbdf1ff26729876ca4675bd75c8f9769e",
  "erpbench-038": "201b710b903d572b9c8f5a18f8fb853e0b8b69495c6d97f556ba458bf4fba154",
  "erpbench-039": "faec0b1f9edd4497bd8c4f3abcbf1701be32d5fae3c5c4e245b139a93487fdbf",
  "erpbench-040": "fe5909f0b0c1b60ab58312c754632e079e44175a07b136bd21aa73b2a51d609f",
  "erpbench-041": "4d05b956b793e6790c1da7fbb0c929d605dc256793521045badd1995ba9248a9",
  "erpbench-042": "496637c93d62e6194adf559c05b7ae2a2633cb21c5b7211499fd9fda079cbc76",
  "erpbench-043": "0ad659bbfdbbe5e71b17fe8c669c0bd27bb78506fa63a6c97777fe372e55ca6f",
  "erpbench-044": "be2716e5a7ed9d9c1028c3e9bfc0f4809b6260fa4ade6fafb15ad1f809282d7c",
  "erpbench-045": "5b4a30973da8f27c122f04c22ee1511df85255d49e89b19a402293e6c30b98a1",
  "erpbench-046": "f2528e73ac663aa4040b8cb24b9884e905daed397a09cff9881943c448c4b532",
  "erpbench-047": "0c4a3ebf506b7da33ffee7e982db2d7d9899d40a5fee5821e07b188d793c1a9d",
  "erpbench-048": "5def4904229951f661293d27c65bab4a8718e94182c072098b8a9a86b5ce77e9",
  "erpbench-049": "c54fb27d46c6f346328b899d6726b0de1caedfa49adc0637a2bbdb82a52e1c08",
  "erpbench-050": "b13327cb149aef6cc04784b78332977c49e7230ceedabceb5c2d67e7d7a86f4d",
  "erpbench-051": "13348c50239b62e803b58c51f68026d6664241794c9dd86491a2dd1c83b18514",
  "erpbench-052": "389292176064bb6adee0cc5d38570153ac78bc8961b2861a354c03d4531aec49",
  "erpbench-053": "e39c525e2ad28bd536510d4fb845b45d15230863b95267ec033096b537342c69",
  "erpbench-054": "853748654705290483f85d310cc77cc402c8b29f1fd8f24fc9fc6426fb897a4e",
  "erpbench-055": "240b86533e3be9efd2c8a4e58111216fc69a2f0858d8cba41ef75104c120a9b7",
  "erpbench-056": "b0c6f424d6ba7990b14a36c7cf0317917734dca03906cb74f3c9450940160b9b",
  "erpbench-057": "23cae6c4daeebfd60ffd4eb1323e2d491339c0d521bfd44e0d7cb84f53f81e7c",
  "erpbench-058": "d8c2b8665cc657f60aa7dcf1554d40ca87041dea2cbfc0cab33a5f3dabd437c4",
  "erpbench-059": "f02246a4e0f5a84d3612af992c91658ef9464f1c87e10ba4b2b4b6b531decc57",
  "erpbench-060": "87d2c877eb0b9d088f2c04a963fdc680f6d6b0dbfcf7f83358c4c8b474e45603",
  "erpbench-061": "10c7d6a704cc9e40cba7cf4b7b0afc7526994b56349c1db3d8a5791885594922",
  "erpbench-062": "90fba762255441ddc7d9063112e5f4d4bf85fc2f92e54bb986cc9db994f5b1f3",
  "erpbench-063": "d1865a5f3c5c9b65978a47f984aa99386439c8002162b65252190ad1a059790f",
  "erpbench-064": "ed0d52cf5b6060e61d0bce3c53b478f860ec85d62268024fec94e95d0a5affcb",
  "erpbench-065": "525736f05818560b6948769939c4c8ee15a0bdd8d919c54b38cf8bf436f634ca",
  "erpbench-066": "e8db68271a375d1ad86dbbbb6209b22abd679d3abb369200aa331c68c912b998",
  "erpbench-067": "02ccb48fcde3becdf667b7709f217c170a041aae3de853a904b99aa078c6c8c7",
  "erpbench-068": "3808f026c4d52811cc7494e222a1c7728fdc2b4199ca81d6c3eceeb1c94b407d",
  "erpbench-069": "f07a8d07503aa92cf158e6a7d109630c8ae7fb60becec62c4b9e333b5d25b337",
  "erpbench-070": "980ee84851f155fca5b6c09b4fbfcea76dc3d0dc0e596c0c1d57624e0811b011",
  "erpbench-071": "8edfd49e587b3274575c89719452ae3144f00cfdd44fdd49109ef124913c6069",
  "erpbench-072": "6ca1ac53c592d4416d3680c02b15ab512765358099f487601ff26c7c5fe90c7b",
  "erpbench-073": "a0058e4680fb60c4617a45f4b1ac68507690c86db376b03bce3bbd55ce610aa0",
  "erpbench-074": "a5c2904844c868225aa91a7c4073fa6efe90535392d3f8ce4387de710db5db9a",
  "erpbench-075": "7d144c38516f217170ba20f852fb7befff450c3ae3f9bcb6df0d2aeac57d4c59",
  "erpbench-076": "1f38651386d6829f80df71a4252339d0501a1a1cc05302c823cc2c4dbb09b977",
  "erpbench-077": "dc3f986c586d9116295d2efab9c0199d76fe4f15b189dfa1f0527766070eb107",
  "erpbench-078": "07daae4a4f08a9577db77dac7e27f90c562b4d6c02fa018e9f73831aa674d7a4",
  "erpbench-079": "51c00efe4a8555396ab15055966afaf3ed7fc78fcd2f4c9c676a8e79b29211d8",
  "erpbench-080": "727fa23532de157a5a4295af7ad4011a9736a2913c7d3a9b9651b2fdefd7af6d",
  "erpbench-081": "4dfb99677de7cc7002cffb58f0729a4987626214ba8a215b45b432f805bee17f",
  "erpbench-082": "b0ff4ce0e6ed1f98b95b1087ee964ec137ac9c7fc7b09800e99711e6a1d99f70",
  "erpbench-083": "ed38a340a4d78a8c66e415ec09bb9276ea1e5c3b8eaefbd1935e9870c2ebb61d",
  "erpbench-084": "43d8b10e299fd0ee9774542f2c75a3a868d8b451f8a1e109789b77ccf5a30614",
  "erpbench-085": "09e5a5d1e8be8edea231cdf90fd7b66678a9fa4b5ac629f02be994bdc1346add",
  "erpbench-086": "7a25fa32890b578a6b1bd06cc5134fa517f32fed44494b839ded48978e1ce72d",
  "erpbench-087": "175013a9f18b9e69257c317517a2bd3a3f7d540fece16764cc4f4580739fc31a",
  "erpbench-088": "10e74fdc2fc88928ff694c99c4672d700186ec7d7731ffd10bf64d82eb5fa1b0",
  "erpbench-089": "5946bba9462b9f9d67a0f6fd5a262477ddabd39e4ff2e16ac51bb9b8d9e11ec8",
  "erpbench-090": "20159eee8d465eed88fef713314d3a7a71e5d56036e27175a4b0ce84c738d8f5",
  "erpbench-091": "42daa08878146269119e7800df3c0f22edb0452e57f4fe61bfa7399057e404ea",
  "erpbench-092": "89dfa398d024c5c12525146dafedca7d56cdfa616db56b5aef342d88a9e00407",
  "erpbench-093": "1d6c61dc15ac795f61d1eea5600d6807f55ba68007f74605606073f1dcecacce",
  "erpbench-094": "a92ba6c8e00b7cbb77d0ef50fd5a82896edd251567e5cd8568d7832ee26e3b3d",
  "erpbench-095": "924b69322445b2b85629a87588a14e9382350c5a6adb5db746dc77a35ee61032",
  "erpbench-096": "40fcd77104608739bad4fb1bd61fbdf00943c3e39260bc233b9b719c5e723421",
  "erpbench-097": "84f0be4eb3e3f052b2727705b49c372b396e0c99d340097ea4aa9edb4574bcd4",
  "erpbench-098": "079caded02a38e8e8dbafc77128d1bfd6765e1ef430724d65455e2bf309a3525",
  "erpbench-099": "fc40074877af3f127d2b7c4fa4234e8218f4a0735490c703887d0fe61b250e56",
  "erpbench-100": "2f8c070e99e50465374c71d2a83d598f479c0005b13dabd0760028e3c305c0ad"
};

// scripts/datasets/erpbench/worker.mjs
var db = { file: "world.sqlite" };
var routes = new Router(restRoutes());
var clock = { nowMs: () => Date.parse(AS_OF) };
var fixture;
function init(text) {
  const seed = JSON.parse(text);
  const task = seed.task.task_id;
  if (!Object.hasOwn(seed_hashes_default, task) || createHash2("sha256").update(seed.sql).digest("hex") !== seed_hashes_default[task]) {
    throw new Error("Unrecognized ERPBench seed");
  }
  fixture = text;
  mkdirSync("kit", { recursive: true });
  writeFileSync(`kit/${task}.json`, text);
  const conn = new DatabaseSync3(db.file);
  try {
    conn.exec(seed.sql);
    conn.exec("CREATE TABLE _seed(task TEXT); CREATE TABLE _trace(idx INTEGER PRIMARY KEY, entry TEXT NOT NULL); CREATE TABLE _seen(idx INTEGER PRIMARY KEY, at_ms INTEGER NOT NULL, witness TEXT NOT NULL)");
    conn.prepare("INSERT INTO _seed VALUES (?)").run(task);
  } finally {
    conn.close();
  }
}
async function request(msg) {
  switch (msg.op) {
    case "init":
      init(msg.fixture);
      return true;
    case "snapshot":
      return { fixture, database: readFileSync2(db.file).toString("base64") };
    case "load":
      init(msg.snapshot.fixture);
      writeFileSync(db.file, Buffer.from(msg.snapshot.database, "base64"));
      return true;
    case "call": {
      if (msg.service === "mount") {
        const { method, path, headers, observedAt } = msg.args;
        const url = new URL(path, "http://erpbench");
        const hit = routes.match(method, url.pathname);
        if (!hit) return { status: 404, body: "", headers: {} };
        const reads = [];
        const onRead = (index2, witness) => reads.push([index2, witness]);
        const reply3 = await hit.spec.handler({ db, clock, params: hit.params, query: url.searchParams, headers, url, observedAt, onRead });
        return { ...reply3, reads, body: Buffer.from(reply3.body ?? "").toString("base64") };
      }
      const reply2 = call({ db, clock, params: { tool: msg.tool }, body: Buffer.from(JSON.stringify(msg.args)) });
      return reply2.body.toString();
    }
    case "state":
      return Object.fromEntries(["baseline", "snapshot", "trace", "model", "seen"].map((key) => [key, verifierQuery(db, key, clock.nowMs()).rows[0].json]));
    case "grade": {
      const s = msg.state;
      const hidden = new Set(JSON.parse(s.seen).map((read) => read.idx));
      for (const index2 of msg.visibleReads) hidden.delete(index2);
      const trace = pyLoads(s.trace).filter((entry) => !hidden.has(Number(entry.index)));
      return scoreEpisode(pyLoads(msg.task), pyLoads(s.model), pyLoads(s.baseline), pyLoads(s.snapshot), trace);
    }
    default:
      throw new Error("Unknown ERPBench operation");
  }
}
for await (const line2 of createInterface({ input: process.stdin })) {
  try {
    console.log(JSON.stringify({ result: await request(JSON.parse(line2)) }));
  } catch (err) {
    console.log(JSON.stringify({ error: err.message }));
  }
}
