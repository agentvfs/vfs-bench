import {createRequire} from "node:module"; const require = createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b2) => (typeof require !== "undefined" ? require : a)[b2]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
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
      add(line, onError) {
        if (this.atNextDocument) {
          this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
          this.tags = Object.assign({}, _Directives.defaultTags);
          this.atNextDocument = false;
        }
        const parts = line.trim().split(/[ \t]+/);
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
    function anchorIsValid(anchor) {
      if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
        const sa = JSON.stringify(anchor);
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
          const anchor = findNewAnchor(prefix, prevAnchors);
          prevAnchors.add(anchor);
          return anchor;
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
        let found3 = void 0;
        for (const node of nodes) {
          if (node === this)
            break;
          if (node.anchor === this.source)
            found3 = node;
        }
        return found3;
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
        const anchor = anchors2 && source && anchors2.get(source);
        return anchor ? anchor.count * anchor.aliasCount : 0;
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
      const json = JSON.stringify(value);
      if (ctx.options.doubleQuotedAsJSON)
        return json;
      const { implicitKey } = ctx;
      const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
      const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
      let str2 = "";
      let start2 = 0;
      for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
        if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
          str2 += json.slice(start2, i) + "\\ ";
          i += 1;
          start2 = i;
          ch = "\\";
        }
        if (ch === "\\")
          switch (json[i + 1]) {
            case "u":
              {
                str2 += json.slice(start2, i);
                const code = json.substr(i + 2, 4);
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
                      str2 += json.substr(i, 6);
                }
                i += 5;
                start2 = i + 1;
              }
              break;
            case "n":
              if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
                i += 1;
              } else {
                str2 += json.slice(start2, i) + "\n\n";
                while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                  str2 += "\n";
                  i += 2;
                }
                str2 += indent;
                if (json[i + 2] === " ")
                  str2 += "\\";
                i += 1;
                start2 = i + 1;
              }
              break;
            default:
              i += 1;
          }
      }
      str2 = start2 ? str2 + json.slice(start2) : json;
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
      const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.Scalar.BLOCK_FOLDED ? false : type === Scalar.Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
      if (!value)
        return literal ? "|\n" : ">\n";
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
      let header2 = (startWithSpace ? indentSize : "") + chomp;
      if (comment) {
        header2 += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
        if (onComment)
          onComment();
      }
      if (!literal) {
        const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
        let literalFallback = false;
        const foldOptions = getFoldOptions(ctx, true);
        if (blockQuote !== "folded" && type !== Scalar.Scalar.BLOCK_FOLDED) {
          foldOptions.onOverflow = () => {
            literalFallback = true;
          };
        }
        const body2 = foldFlowLines.foldFlowLines(`${start2}${foldedValue}${end}`, indent, foldFlowLines.FOLD_BLOCK, foldOptions);
        if (!literalFallback)
          return `>${header2}
${indent}${body2}`;
      }
      value = value.replace(/\n+/g, `$&${indent}`);
      return `|${header2}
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
      const opt4 = Object.assign({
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
      switch (opt4.collectionStyle) {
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
        flowCollectionPadding: opt4.flowCollectionPadding ? " " : "",
        indent: "",
        indentStep: typeof opt4.indent === "number" ? " ".repeat(opt4.indent) : "  ",
        inFlow,
        options: opt4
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
      const anchor = (identity.isScalar(node) || identity.isCollection(node)) && node.anchor;
      if (anchor && anchors.anchorIsValid(anchor)) {
        anchors$1.add(anchor);
        props.push(`&${anchor}`);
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
          let jsonStr = JSON.stringify(strKey);
          if (jsonStr.length > 40)
            jsonStr = jsonStr.substring(0, 36) + '..."';
          log.warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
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
          const line = lines[i];
          str2 += line ? `
${indent}${line}` : "\n";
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
            reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str2.length + 2) > ctx.options.lineWidth);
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
          const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
          reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
        }
        if (reqNewline) {
          let str2 = start2;
          for (const line of lines)
            str2 += line ? `
${indentStep}${indent}${line}` : "\n";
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
      const num = typeof value === "number" ? value : Number(value);
      if (!isFinite(num))
        return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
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
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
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
      resolve: (str2, _onError, opt4) => intResolve(str2, 2, 8, opt4),
      stringify: (node) => intStringify(node, 8, "0o")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9]+$/,
      resolve: (str2, _onError, opt4) => intResolve(str2, 0, 10, opt4),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: (value) => intIdentify(value) && value >= 0,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^0x[0-9a-fA-F]+$/,
      resolve: (str2, _onError, opt4) => intResolve(str2, 2, 16, opt4),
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
        const num = Number(node.value);
        return isFinite(num) ? num.toExponential() : stringifyNumber.stringifyNumber(node);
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
      resolve: (str2, _onError, opt4) => intResolve(str2, 2, 2, opt4),
      stringify: (node) => intStringify(node, 2, "0b")
    };
    var intOct = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "OCT",
      test: /^[-+]?0[0-7_]+$/,
      resolve: (str2, _onError, opt4) => intResolve(str2, 1, 8, opt4),
      stringify: (node) => intStringify(node, 8, "0")
    };
    var int = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^[-+]?[0-9][0-9_]*$/,
      resolve: (str2, _onError, opt4) => intResolve(str2, 0, 10, opt4),
      stringify: stringifyNumber.stringifyNumber
    };
    var intHex = {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      format: "HEX",
      test: /^[-+]?0x[0-9a-fA-F_]+$/,
      resolve: (str2, _onError, opt4) => intResolve(str2, 2, 16, opt4),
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
      const num = (n) => asBigInt ? BigInt(n) : Number(n);
      const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
      return sign === "-" ? num(-1) * res : res;
    }
    function stringifySexagesimal(node) {
      let { value } = node;
      let num = (n) => n;
      if (typeof value === "bigint")
        num = (n) => BigInt(n);
      else if (isNaN(value) || !isFinite(value))
        return stringifyNumber.stringifyNumber(node);
      let sign = "";
      if (value < 0) {
        sign = "-";
        value *= num(-1);
      }
      const _60 = num(60);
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
    var sortMapEntriesByKey = (a, b2) => a.key < b2.key ? -1 : a.key > b2.key ? 1 : 0;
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
        let body2 = stringify.stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
        if (contentComment)
          body2 += stringifyComment.lineComment(body2, "", commentString(contentComment));
        if ((body2[0] === "|" || body2[0] === ">") && lines[lines.length - 1] === "---") {
          lines[lines.length - 1] = `--- ${body2}`;
        } else
          lines.push(body2);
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
        const opt4 = Object.assign({
          intAsBigInt: false,
          keepSourceTokens: false,
          logLevel: "warn",
          prettyErrors: true,
          strict: true,
          stringKeys: false,
          uniqueKeys: true,
          version: "1.2"
        }, options);
        this.options = opt4;
        let { version } = opt4;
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
        let opt4;
        switch (version) {
          case "1.1":
            if (this.directives)
              this.directives.yaml.version = "1.1";
            else
              this.directives = new directives.Directives({ version: "1.1" });
            opt4 = { resolveKnownTags: false, schema: "yaml-1.1" };
            break;
          case "1.2":
          case "next":
            if (this.directives)
              this.directives.yaml.version = version;
            else
              this.directives = new directives.Directives({ version });
            opt4 = { resolveKnownTags: true, schema: "core" };
            break;
          case null:
            if (this.directives)
              delete this.directives;
            opt4 = null;
            break;
          default: {
            const sv = JSON.stringify(version);
            throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
          }
        }
        if (options.schema instanceof Object)
          this.schema = options.schema;
        else if (opt4)
          this.schema = new Schema.Schema(Object.assign(opt4, options));
        else
          throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
      }
      // json & jsonArg are only used from toJSON()
      toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
        const ctx = {
          anchors: /* @__PURE__ */ new Map(),
          doc: this,
          keep: !json,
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
      const { line, col } = error.linePos[0];
      error.message += ` at line ${line}, column ${col}`;
      let ci = col - 1;
      let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
      if (ci >= 60 && lineStr.length > 80) {
        const trimStart = Math.min(ci - 39, lineStr.length - 79);
        lineStr = "\u2026" + lineStr.substring(trimStart);
        ci -= trimStart - 1;
      }
      if (lineStr.length > 80)
        lineStr = lineStr.substring(0, 79) + "\u2026";
      if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
        let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
        if (prev.length > 80)
          prev = prev.substring(0, 79) + "\u2026\n";
        lineStr = prev + lineStr;
      }
      if (/[^ ]/.test(lineStr)) {
        let count2 = 1;
        const end = error.linePos[1];
        if (end?.line === line && end.col > col) {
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
      let anchor = null;
      let tag = null;
      let newlineAfterProp = null;
      let comma = null;
      let found3 = null;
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
              else if (!found3 || indicator !== "seq-item-ind")
                spaceBefore = true;
            } else
              commentSep += token.source;
            atNewline = true;
            hasNewline = true;
            if (anchor || tag)
              newlineAfterProp = token;
            hasSpace = true;
            break;
          case "anchor":
            if (anchor)
              onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
            if (token.source.endsWith(":"))
              onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
            anchor = token;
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
            if (anchor || tag)
              onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
            if (found3)
              onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
            found3 = token;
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
        found: found3,
        spaceBefore,
        comment,
        hasNewline,
        anchor,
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
      const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b2) => a === b2 || identity.isScalar(a) && identity.isScalar(b2) && a.value === b2.value;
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
        const { anchor, newlineAfterProp: nl } = props;
        const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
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
    function resolveBlockScalar(ctx, scalar, onError) {
      const start2 = scalar.offset;
      const header2 = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
      if (!header2)
        return { value: "", type: null, comment: "", range: [start2, start2, start2] };
      const type = header2.mode === ">" ? Scalar.Scalar.BLOCK_FOLDED : Scalar.Scalar.BLOCK_LITERAL;
      const lines = scalar.source ? splitLines(scalar.source) : [];
      let chompStart = lines.length;
      for (let i = lines.length - 1; i >= 0; --i) {
        const content = lines[i][1];
        if (content === "" || content === "\r")
          chompStart = i;
        else
          break;
      }
      if (chompStart === 0) {
        const value2 = header2.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
        let end2 = start2 + header2.length;
        if (scalar.source)
          end2 += scalar.source.length;
        return { value: value2, type, comment: header2.comment, range: [start2, end2, end2] };
      }
      let trimIndent = scalar.indent + header2.indent;
      let offset = scalar.offset + header2.length;
      let contentStart = 0;
      for (let i = 0; i < chompStart; ++i) {
        const [indent, content] = lines[i];
        if (content === "" || content === "\r") {
          if (header2.indent === 0 && indent.length > trimIndent)
            trimIndent = indent.length;
        } else {
          if (indent.length < trimIndent) {
            const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
            onError(offset + indent.length, "MISSING_CHAR", message);
          }
          if (header2.indent === 0)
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
          const src = header2.indent ? "explicit indentation indicator" : "first line";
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
      switch (header2.chomp) {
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
      const end = start2 + header2.length + scalar.source.length;
      return { value, type, comment: header2.comment, range: [start2, end, end] };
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
    function resolveFlowScalar(scalar, strict, onError) {
      const { offset, type, source, end } = scalar;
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
          onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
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
      let first2, line;
      try {
        first2 = new RegExp("(.*?)(?<![ 	])[ 	]*\r?\n", "sy");
        line = new RegExp("[ 	]*(.*?)(?:(?<![ 	])[ 	]*)?\r?\n", "sy");
      } catch {
        first2 = /(.*?)[ \t]*\r?\n/sy;
        line = /[ \t]*(.*?)[ \t]*\r?\n/sy;
      }
      let match = first2.exec(source);
      if (!match)
        return source;
      let res = match[1];
      let sep = " ";
      let pos = first2.lastIndex;
      line.lastIndex = pos;
      while (match = line.exec(source)) {
        if (match[1] === "") {
          if (sep === "\n")
            res += sep;
          else
            sep = "\n";
        } else {
          res += sep + match[1];
          sep = " ";
        }
        pos = line.lastIndex;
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
      let scalar;
      try {
        const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
        scalar = identity.isScalar(res) ? res : new Scalar.Scalar(res);
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
        scalar = new Scalar.Scalar(value);
      }
      scalar.range = range;
      scalar.source = value;
      if (type)
        scalar.type = type;
      if (tagName)
        scalar.tag = tagName;
      if (tag.format)
        scalar.format = tag.format;
      if (comment)
        scalar.comment = comment;
      return scalar;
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
      const { spaceBefore, comment, anchor, tag } = props;
      let node;
      let isSrcToken = true;
      switch (token.type) {
        case "alias":
          node = composeAlias(ctx, token, onError);
          if (anchor || tag)
            onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
          break;
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar":
        case "block-scalar":
          node = composeScalar.composeScalar(ctx, token, tag, onError);
          if (anchor)
            node.anchor = anchor.source.substring(1);
          break;
        case "block-map":
        case "block-seq":
        case "flow-collection":
          try {
            node = composeCollection.composeCollection(CN, ctx, token, props, onError);
            if (anchor)
              node.anchor = anchor.source.substring(1);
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
      if (anchor && node.anchor === "")
        onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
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
    function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
      const token = {
        type: "scalar",
        offset: utilEmptyScalarPosition.emptyScalarPosition(offset, before, pos),
        indent: -1,
        source: ""
      };
      const node = composeScalar.composeScalar(ctx, token, tag, onError);
      if (anchor) {
        node.anchor = anchor.source.substring(1);
        if (node.anchor === "")
          onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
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
          const body2 = source.substring(he + 1) + "\n";
          const props = [
            { type: "block-scalar-header", offset, indent, source: head }
          ];
          if (!addEndtoBlockProps(props, end))
            props.push({ type: "newline", offset: -1, indent, source: "\n" });
          return { type: "block-scalar", offset, indent, props, source: body2 };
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
            const header2 = token.props[0];
            if (header2.type !== "block-scalar-header")
              throw new Error("Invalid block scalar header");
            type = header2.source[0] === ">" ? "BLOCK_FOLDED" : "BLOCK_LITERAL";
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
      const body2 = source.substring(he + 1) + "\n";
      if (token.type === "block-scalar") {
        const header2 = token.props[0];
        if (header2.type !== "block-scalar-header")
          throw new Error("Invalid block scalar header");
        header2.source = head;
        token.source = body2;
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
        Object.assign(token, { type: "block-scalar", indent, props, source: body2 });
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
      for (const [field, index] of path) {
        const tok = item?.[field];
        if (tok && "items" in tok) {
          item = tok.items[index];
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
      setNext(state) {
        this.buffer = this.buffer.substring(this.pos);
        this.pos = 0;
        this.lineEndPos = null;
        this.next = state;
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
        let line = this.getLine();
        if (line === null)
          return this.setNext("stream");
        if (line[0] === cst.BOM) {
          yield* this.pushCount(1);
          line = line.substring(1);
        }
        if (line[0] === "%") {
          let dirEnd = line.length;
          let cs = line.indexOf("#");
          while (cs !== -1) {
            const ch = line[cs - 1];
            if (ch === " " || ch === "	") {
              dirEnd = cs - 1;
              break;
            } else {
              cs = line.indexOf("#", cs + 1);
            }
          }
          while (true) {
            const ch = line[dirEnd - 1];
            if (ch === " " || ch === "	")
              dirEnd -= 1;
            else
              break;
          }
          const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
          yield* this.pushCount(line.length - n);
          this.pushNewline();
          return "stream";
        }
        if (this.atLineEnd()) {
          const sp = yield* this.pushSpaces(true);
          yield* this.pushCount(line.length - sp);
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
        const line = this.getLine();
        if (line === null)
          return this.setNext("doc");
        let n = yield* this.pushIndicators();
        switch (line[n]) {
          case "#":
            yield* this.pushCount(line.length - n);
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
            yield* this.pushCount(line.length - n);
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
        const line = this.getLine();
        if (line === null)
          return this.setNext("flow");
        if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
          const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
          if (!atFlowEndMarker) {
            this.flowLevel = 0;
            yield cst.FLOW_END;
            return yield* this.parseLineStart();
          }
        }
        let n = 0;
        while (line[n] === ",") {
          n += yield* this.pushCount(1);
          n += yield* this.pushSpaces(true);
          this.flowKey = false;
        }
        n += yield* this.pushIndicators();
        switch (line[n]) {
          case void 0:
            return "flow";
          case "#":
            yield* this.pushCount(line.length - n);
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
      *scalar(scalar) {
        if (this.type === "map-value-ind") {
          const prev = getPrevProps(this.peek(2));
          const start2 = getFirstKeyStartProps(prev);
          let sep;
          if (scalar.end) {
            sep = scalar.end;
            sep.push(this.sourceToken);
            delete scalar.end;
          } else
            sep = [this.sourceToken];
          const map = {
            type: "block-map",
            offset: scalar.offset,
            indent: scalar.indent,
            items: [{ start: start2, key: scalar, sep }]
          };
          this.onKeyLine = true;
          this.stack[this.stack.length - 1] = map;
        } else
          yield* this.lineEnd(scalar);
      }
      *blockScalar(scalar) {
        switch (this.type) {
          case "space":
          case "comment":
          case "newline":
            scalar.props.push(this.sourceToken);
            return;
          case "scalar":
            scalar.source = this.source;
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

// scripts/datasets/enterpriseops/worker.mjs
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/clock.ts
var TICK_MS = 1e3;
var Clock = class {
  baseMs;
  ticks = 0;
  constructor(epoch) {
    this.baseMs = epoch === void 0 ? Date.now() : Date.parse(epoch);
  }
  setEpoch(epoch) {
    this.baseMs = epoch === void 0 ? Date.now() : Date.parse(epoch);
    this.ticks = 0;
  }
  // What a run's snapshot keeps of the clock, and what loading it puts back:
  // the next tick after a load is the one the snapshot would have handed out.
  snapshot() {
    return { baseMs: this.baseMs, ticks: this.ticks };
  }
  load(state) {
    this.baseMs = state.baseMs;
    this.ticks = state.ticks;
  }
  nowMs() {
    this.ticks += 1;
    return this.baseMs + this.ticks * TICK_MS;
  }
  nowIso(millis = true) {
    return iso(this.nowMs(), millis);
  }
  // The stamp the latest tick handed out, without ticking: for a record that
  // has to sort after the writes before it, where another tick would move
  // every later timestamp a fixture or golden already pins.
  lastIso(millis = true) {
    return iso(this.baseMs + this.ticks * TICK_MS, millis);
  }
};
function iso(ms, millis) {
  const d = new Date(ms);
  return millis ? d.toISOString() : d.toISOString().replace(/\.\d{3}Z$/, "Z");
}

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops/fake.ts
import { dirname as dirname3, join as join3 } from "node:path";
import { fileURLToPath as fileURLToPath3 } from "node:url";

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/fault.ts
var MAX_DELAY_MS = 2 ** 31 - 1;

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/hold.ts
var HOLDS_PATH = "/_kit/holds";

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/request.ts
import { debuglog } from "node:util";
var debug = debuglog("kit");

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/db.ts
import { DatabaseSync } from "node:sqlite";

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
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
var HERE = dirname(fileURLToPath(import.meta.url));
var INTEG_ROOT = resolve(HERE, "..", "..", "..");
var DEFAULT_FIXTURE_ROOT = join(INTEG_ROOT, "fixtures");
var SCHEMA_ROOT = join(INTEG_ROOT, "prisma");

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/http.ts
import { constants } from "node:buffer";

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/snapshot.ts
var SQLITE = Buffer.from("SQLite format 3\0", "latin1");

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/http.ts
var HOLD_PATH = new RegExp(`^${HOLDS_PATH}/([1-9][0-9]*)$`);
var LOAD_PATH = new RegExp(`^(?:/${RUN_PREFIX}/[^/]+)?/_kit/runs/[^/]+/load$`);
var SNAPSHOT_BYTES = constants.MAX_STRING_LENGTH;

// vfs-bench-2/state/mock-kit/integ/server/kit/typescript/sql.ts
var UTF8 = new TextDecoder("utf-8", { ignoreBOM: true });

// vfs-bench-2/datasets/complexmcp/mocks/complexmcp/common.ts
var import_yaml = __toESM(require_dist(), 1);
import { dirname as dirname2, join as join2 } from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";
var HERE2 = dirname2(fileURLToPath2(import.meta.url));
var UPSTREAM = process.env.COMPLEXMCP_SRC ?? join2(HERE2, "..", "..", "..", "..", "state", "complexmcp", "src");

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
function shortest(v) {
  const [mant, exp] = Math.abs(v).toExponential().split("e");
  return [mant.replace(".", ""), Number(exp)];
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
var MODULUS = (1n << 61n) - 1n;
var SPACE = "\\t\\n\\v\\f\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
var SPACE_RE = new RegExp(`^[${SPACE}]$`, "u");
var TITLE_SELF = [[453], [456], [459], [498], [4304, 4346], [4349, 4351], [8072, 8079], [8088, 8095], [8104, 8111], [8124], [8140], [8188]];
var TITLE = new Map(
  "df:53,73 1c4:1c5 1c6:1c5 1c7:1c8 1c9:1c8 1ca:1cb 1cc:1cb 1f1:1f2 1f3:1f2 587:535,582 1f80:1f88 1f81:1f89 1f82:1f8a 1f83:1f8b 1f84:1f8c 1f85:1f8d 1f86:1f8e 1f87:1f8f 1f90:1f98 1f91:1f99 1f92:1f9a 1f93:1f9b 1f94:1f9c 1f95:1f9d 1f96:1f9e 1f97:1f9f 1fa0:1fa8 1fa1:1fa9 1fa2:1faa 1fa3:1fab 1fa4:1fac 1fa5:1fad 1fa6:1fae 1fa7:1faf 1fb2:1fba,345 1fb3:1fbc 1fb4:386,345 1fb7:391,342,345 1fc2:1fca,345 1fc3:1fcc 1fc4:389,345 1fc7:397,342,345 1ff2:1ffa,345 1ff3:1ffc 1ff4:38f,345 1ff7:3a9,342,345 fb00:46,66 fb01:46,69 fb02:46,6c fb03:46,66,69 fb04:46,66,6c fb05:53,74 fb06:53,74 fb13:544,576 fb14:544,565 fb15:544,56b fb16:54e,576 fb17:544,56d".split(" ").map((e) => {
    const [c, t] = e.split(":");
    return [parseInt(c, 16), String.fromCodePoint(...t.split(",").map((x) => parseInt(x, 16)))];
  })
);
for (const [a, b2 = a] of TITLE_SELF) for (let c = a; c <= b2; c++) TITLE.set(c, String.fromCodePoint(c));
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

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops/py.ts
function loads(text) {
  return JSON.parse(text, (_key, value, context) => {
    if (typeof value !== "number" || context?.source === void 0) return value;
    if (/[.eE]/.test(context.source)) return new PyFloat(value);
    return Number.isSafeInteger(value) ? value : BigInt(context.source);
  });
}
function dumps(value, indent) {
  return write(value, indent, "");
}
function write(value, indent, pad) {
  if (value === null || value === void 0) return "null";
  if (value instanceof PyFloat) return jsonFloat(value.v);
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : jsonFloat(value);
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "string") return jsonString(value);
  if (value instanceof Date) throw new TypeError("Object of type datetime is not JSON serializable");
  const inner = indent === void 0 ? "" : pad + " ".repeat(indent);
  const open = indent === void 0 ? "" : `
${inner}`;
  const close = indent === void 0 ? "" : `
${pad}`;
  const sep = indent === void 0 ? ", " : `,
${inner}`;
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    return `[${open}${value.map((v) => write(v, indent, inner)).join(sep)}${close}]`;
  }
  const entries = Object.entries(value).filter(([, v]) => v !== void 0);
  if (entries.length === 0) return "{}";
  return `{${open}${entries.map(([k, v]) => `${jsonString(k)}: ${write(v, indent, inner)}`).join(sep)}${close}}`;
}
function jsonFloat(v) {
  if (Number.isNaN(v)) return "NaN";
  if (!Number.isFinite(v)) return v > 0 ? "Infinity" : "-Infinity";
  return reprFloat(v);
}
function jsonString(s) {
  let out = '"';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    const ch = s[i];
    if (ch === '"') out += '\\"';
    else if (ch === "\\") out += "\\\\";
    else if (ch === "\n") out += "\\n";
    else if (ch === "\r") out += "\\r";
    else if (ch === "	") out += "\\t";
    else if (ch === "\b") out += "\\b";
    else if (ch === "\f") out += "\\f";
    else if (c < 32 || c > 126) out += `\\u${c.toString(16).padStart(4, "0")}`;
    else out += ch;
  }
  return out + '"';
}

// vfs-bench-2/datasets/liveclawbench/mocks/upstream/instance.ts
import { DatabaseSync as DatabaseSync2 } from "node:sqlite";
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
      const given3 = args.length === 0 && name !== "strftime" ? [at2] : args.map((a) => a === "now" ? at2 : a);
      builtIn ??= new DatabaseSync2(":memory:");
      const marks = given3.map(() => "?").join(", ");
      return builtIn.prepare(`SELECT ${name}(${marks}) AS v`).get(...given3).v;
    });
  }
  return connection;
}
function openRun(file, now, options) {
  return timed(options === void 0 ? new DatabaseSync2(file) : new DatabaseSync2(file, options), now);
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
  constructor(rows, columns, lastrowid, rowcount) {
    this.rows = rows;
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
        const rows = raw.map((r) => {
          const row = {};
          for (const c of columns) row[c] = readable(r[c]);
          return row;
        });
        return new Cursor(rows, columns, this.lastrowid, -1);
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
function at(row, i) {
  return Object.values(row)[i] ?? null;
}

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops/fake.ts
var STATE = process.env.ENTERPRISEOPS_STATE ?? join3(dirname3(fileURLToPath3(import.meta.url)), "..", "..", "..", "..", "state", "enterpriseops");
var SEEDS = join3(STATE, "dbs");
function header(ctx, name) {
  const v = ctx.headers[name];
  return Array.isArray(v) ? v[0] : v;
}
function body(ctx) {
  if (ctx.body.length === 0) return {};
  const value = loads(ctx.body.toString("utf8"));
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function asReply(reply) {
  let json = true;
  try {
    JSON.parse(reply.text);
  } catch {
    json = false;
  }
  const text = json ? reply.text : JSON.stringify(reply.text);
  return { status: reply.isError ? 400 : 200, body: Buffer.from(text), headers: { "Content-Type": "application/json" } };
}
function toolCtx(ctx) {
  let at2;
  const headers = {};
  for (const name of Object.keys(ctx.headers)) headers[name.toLowerCase()] = header(ctx, name);
  const now = () => at2 ??= ctx.clock.nowMs();
  return {
    open: () => new Conn(ctx.db.file, now),
    now,
    databaseId: () => {
      const conn = new Conn(ctx.db.file, now);
      try {
        const db2 = String(conn.execute("SELECT db FROM _seed").fetchone()?.db ?? "");
        return db2.replace(/^.*\//, "").replace(/\.sql$/, "");
      } finally {
        conn.close();
      }
    },
    userEmail: headers["x-user-email"],
    headers
  };
}
function runQuery(conn, query, limit) {
  let q = query.trim().replace(/;+$/, "").trim();
  if (q.includes(";")) return { ok: false, detail: "Only a single SELECT statement is allowed" };
  const head = q.trimStart().toUpperCase();
  const stripped = q.replace(/'(?:''|[^'])*'|"(?:""|[^"])*"|--[^\n]*|\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\//g, " ");
  const forbidden = /\b(INSERT|UPDATE|DELETE|REPLACE|CREATE|ALTER|DROP|TRUNCATE|VACUUM|ATTACH|DETACH|PRAGMA|REINDEX|ANALYZE|BEGIN|END|COMMIT|ROLLBACK)\b/i;
  if (!(head.startsWith("SELECT") || head.startsWith("WITH") || head.startsWith("EXPLAIN")) || forbidden.test(stripped)) {
    return { ok: false, detail: "Only read-only SELECT queries are allowed" };
  }
  if (!q.toUpperCase().includes(" LIMIT ")) q = `${q} LIMIT ${limit}`;
  try {
    return { ok: true, rows: conn.execute(q).fetchall(), query: q };
  } catch (error) {
    return { ok: false, detail: `Query failed: ${error instanceof Error ? error.message : String(error)}` };
  }
}
function typed(value) {
  if (value instanceof PyFloat) return { __float__: Number.isFinite(value.v) ? value.v : String(value.v) };
  if (typeof value === "bigint") return { __int__: value.toString() };
  if (value instanceof Uint8Array) return { __bytes__: Buffer.from(value).toString("base64") };
  return value;
}
async function callTool(spec, name, ctx) {
  const tool = spec.tools[name];
  const tctx = toolCtx(ctx);
  const stop = spec.before?.(tctx, name);
  if (stop) return asReply(stop);
  try {
    return asReply(await tool(body(ctx), tctx));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return asReply({ text: `Tool execution failed: ${message}`, isError: true });
  }
}
function verifierRows(file, query, nowMs, limit = 100) {
  const conn = new Conn(file, () => nowMs);
  try {
    const answer = runQuery(conn, query, limit);
    if (!answer.ok) return { error: answer.detail };
    return { rows: answer.rows.map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typed(v)]))) };
  } finally {
    conn.close();
  }
}

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops/errors.ts
var ValueError = class extends Error {
};
var HTTPException = class extends Error {
  status;
  detail;
  constructor(status, detail) {
    super(typeof detail === "string" ? detail : JSON.stringify(detail));
    this.status = status;
    this.detail = detail;
  }
};

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops/model.ts
var BOOL_TRUE = /* @__PURE__ */ new Set(["1", "on", "t", "true", "y", "yes"]);
var BOOL_FALSE = /* @__PURE__ */ new Set(["0", "off", "f", "false", "n", "no"]);
var isNum = (v) => typeof v === "number" || v instanceof PyFloat;
var numOf = (v) => v instanceof PyFloat ? v.v : v;
function enumText(values) {
  const quoted = values.map((v) => `'${v}'`);
  return quoted.length <= 1 ? quoted.join("") : `${quoted.slice(0, -1).join(", ")} or ${quoted.at(-1)}`;
}
function coerce(type, value, loc) {
  const fail = (t, msg, ctx) => ({ error: { type: t, loc, msg, input: value, ...ctx ? { ctx } : {} } });
  if (type === "any") return { value };
  if (type === "int") {
    if (typeof value === "boolean") return { value: value ? 1 : 0 };
    if (typeof value === "number" && Number.isInteger(value) || typeof value === "bigint") return { value };
    if (value instanceof PyFloat) {
      return Number.isInteger(value.v) ? { value: value.v } : fail("int_from_float", "Input should be a valid integer, got a number with a fractional part");
    }
    if (typeof value === "string") {
      const t = value.trim();
      if (/^[+-]?\d+$/.test(t)) return { value: Number(t) };
      return fail("int_parsing", "Input should be a valid integer, unable to parse string as an integer");
    }
    return fail("int_type", "Input should be a valid integer");
  }
  if (type === "float") {
    if (typeof value === "boolean") return { value: new PyFloat(value ? 1 : 0) };
    if (isNum(value)) return { value: new PyFloat(numOf(value)) };
    if (typeof value === "string" && value.trim() !== "" && !Number.isNaN(Number(value.trim()))) return { value: new PyFloat(Number(value.trim())) };
    if (typeof value === "string") return fail("float_parsing", "Input should be a valid number, unable to parse string as a number");
    return fail("float_type", "Input should be a valid number");
  }
  if (type === "str") {
    if (typeof value === "string") return { value };
    return fail("string_type", "Input should be a valid string");
  }
  if (type === "bool") {
    if (typeof value === "boolean") return { value };
    if (isNum(value) && (numOf(value) === 0 || numOf(value) === 1)) return { value: numOf(value) === 1 };
    if (typeof value === "string") {
      const t = value.trim().toLowerCase();
      if (BOOL_TRUE.has(t)) return { value: true };
      if (BOOL_FALSE.has(t)) return { value: false };
      return fail("bool_parsing", "Input should be a valid boolean, unable to interpret input");
    }
    return fail("bool_type", "Input should be a valid boolean");
  }
  if (type === "dict") {
    if (value !== null && typeof value === "object" && !Array.isArray(value) && !(value instanceof PyFloat)) return { value };
    return fail("dict_type", "Input should be a valid dictionary");
  }
  if ("enum" in type) {
    if (typeof value === "string" && type.enum.includes(value)) return { value };
    return fail("literal_error", `Input should be ${enumText(type.enum)}`, { expected: enumText(type.enum) });
  }
  if (!Array.isArray(value)) return fail("list_type", "Input should be a valid list");
  const out = [];
  const errors = [];
  value.forEach((item, i) => {
    const r = coerce(type.list, item, [...loc, i]);
    if ("error" in r) errors.push(r.error, ...r.more ?? []);
    else out.push(r.value);
  });
  return errors.length > 0 ? { error: errors[0], more: errors.slice(1) } : { value: out };
}
function constraints(field, value, loc) {
  const fail = (type, msg, ctx) => ({ type, loc, msg, input: value, ctx });
  if (typeof value === "string" || Array.isArray(value)) {
    const n = typeof value === "string" ? Array.from(value).length : value.length;
    const what = typeof value === "string" ? "String" : "List";
    const unit = typeof value === "string" ? "character" : "item";
    if (field.minLength !== void 0 && n < field.minLength) {
      return fail(`${what.toLowerCase()}_too_short`, `${what} should have at least ${field.minLength} ${unit}${field.minLength === 1 ? "" : "s"}`, { min_length: field.minLength });
    }
    if (field.maxLength !== void 0 && n > field.maxLength) {
      return fail(`${what.toLowerCase()}_too_long`, `${what} should have at most ${field.maxLength} ${unit}${field.maxLength === 1 ? "" : "s"}`, { max_length: field.maxLength });
    }
  }
  if (isNum(value)) {
    const v = numOf(value);
    if (field.ge !== void 0 && v < field.ge) return fail("greater_than_equal", `Input should be greater than or equal to ${field.ge}`, { ge: field.ge });
    if (field.gt !== void 0 && v <= field.gt) return fail("greater_than", `Input should be greater than ${field.gt}`, { gt: field.gt });
    if (field.le !== void 0 && v > field.le) return fail("less_than_equal", `Input should be less than or equal to ${field.le}`, { le: field.le });
    if (field.lt !== void 0 && v >= field.lt) return fail("less_than", `Input should be less than ${field.lt}`, { lt: field.lt });
  }
  return null;
}
function validate(model, body2) {
  const value = {};
  const errors = [];
  for (const [name, field] of Object.entries(model)) {
    const loc = ["body", name];
    if (!(name in body2)) {
      if (field.required) errors.push({ type: "missing", loc, msg: "Field required", input: body2 });
      else value[name] = field.default ?? null;
      continue;
    }
    const given3 = body2[name];
    if (given3 === null && (field.nullable || !field.required)) {
      if (field.nullable) {
        value[name] = null;
        continue;
      }
    }
    const r = coerce(field.type, given3, loc);
    if ("error" in r) {
      errors.push(r.error, ...r.more ?? []);
      continue;
    }
    const bad = constraints(field, r.value, loc);
    if (bad) errors.push(bad);
    else value[name] = r.value;
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value };
}
function detailText(errors) {
  return repr(errors.map((e) => ({ ...e, loc: e.loc })));
}

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops_csm/api.ts
function route2(tool, model, work) {
  return (args, ctx) => {
    const fail = (detail) => ({ text: `API Error [${tool}]: ${typeof detail === "string" ? detail : str(detail)}`, isError: true });
    const checked = validate(model, { database_id: ctx.databaseId(), ...args });
    if (!checked.ok) return fail(detailText(checked.errors));
    const opened = [];
    const w = {
      conn: () => {
        const conn = ctx.open();
        conn.execute("PRAGMA foreign_keys = ON");
        opened.push(conn);
        return conn;
      },
      now: () => new Date(ctx.now()).toISOString().slice(0, 19).replace("T", " ")
    };
    try {
      const out = work(w, { value: checked.value, set: new Set(Object.keys(args).filter((k) => k in model)) });
      return { text: dumps(out) };
    } catch (error) {
      if (error instanceof HTTPException) return fail(error.detail);
      if (error instanceof ValueError) return fail(error.message);
      return fail(error instanceof Error ? error.message : String(error));
    } finally {
      for (const conn of opened) conn.close();
    }
  };
}
function rowDict(row) {
  return row ?? {};
}

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops_csm/tools/models.ts
var ROLE = ["admin", "agent", "manager", "customer"];
var ACCOUNT_TYPE = ["customer", "partner", "internal"];
var GROUP_TYPE = ["support", "backoffice", "field", "vendor"];
var CATEGORY = ["software", "hardware", "service"];
var LIFECYCLE = ["active", "retired"];
var CASE_CHANNEL = ["web", "email", "phone", "chat", "social", "alert", "community"];
var CASE_PRIORITY = ["critical", "high", "moderate", "low"];
var CASE_STATE = ["new", "in_progress", "pending", "resolved", "closed", "canceled"];
var ESC_REASON = ["urgency", "vip", "impact", "breach_risk", "customer_request"];
var CONTRACT_TYPE = ["support", "warranty", "subscription"];
var CONTRACT_STATUS = ["draft", "active", "suspended", "expired"];
var SUPPORT_LEVEL = ["standard", "premium", "enterprise"];
var COVERAGE_HOURS = ["h8x5", "h12x6", "h24x7"];
var SLA_METRIC = ["response", "resolution"];
var PRIORITY = ["critical", "high", "moderate", "low"];

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops_csm/tools/accounts.ts
var NAME = { name: { type: "str", required: true } };
function found(res, what) {
  if (res === null || res === void 0) throw new HTTPException(404, `${what} not found`);
  return res;
}
var tools = {
  find_account: route2("find_account", NAME, (w, { value }) => {
    const conn = w.conn();
    const row = conn.execute("SELECT account_id, name, account_type, email_domain, active FROM account WHERE name = ?", [value.name]).fetchone();
    return found(rowDict(row), "Account");
  }),
  find_product: route2("find_product", NAME, (w, { value }) => {
    const conn = w.conn();
    const row = conn.execute("SELECT product_id, name, category, lifecycle_state FROM product WHERE name = ?", [value.name]).fetchone();
    return found(rowDict(row), "Product");
  }),
  create_new_account: route2(
    "create_new_account",
    {
      name: { type: "str", required: true, minLength: 1 },
      email_domain: { type: "str", nullable: true },
      account_type: { type: { enum: ACCOUNT_TYPE }, required: true },
      active: { type: "bool", required: true }
    },
    (w, { value: p }) => {
      const conn = w.conn();
      if (conn.execute("SELECT 1 FROM account WHERE name = ?", [p.name]).fetchone()) throw new ValueError("Account name already exists");
      const now = w.now();
      const cur = conn.execute(
        `INSERT INTO account(name,email_domain,account_type,active,sys_created_on,sys_updated_on)
                   VALUES(?,?,?,?,?,?)`,
        [p.name, p.email_domain, p.account_type, p.active ? 1 : 0, now, now]
      );
      conn.commit();
      return conn.execute("SELECT * FROM account WHERE account_id = ?", [cur.lastrowid]).fetchone();
    }
  ),
  create_contact: route2(
    "create_contact",
    {
      account_id: { type: "int", required: true },
      portal_user_id: { type: "int", required: true },
      active: { type: "bool", required: true },
      is_primary: { type: "bool", required: true }
    },
    (w, { value: p }) => {
      const conn = w.conn();
      if (!conn.execute("SELECT 1 FROM account WHERE account_id = ?", [p.account_id]).fetchone()) throw new ValueError("Invalid account_id");
      if (!conn.execute('SELECT 1 FROM "user" WHERE user_id = ?', [p.portal_user_id]).fetchone()) throw new ValueError("Invalid portal_user_id");
      if (conn.execute("SELECT 1 FROM contact WHERE portal_user_id = ?", [p.portal_user_id]).fetchone()) {
        throw new ValueError("portal_user_id already linked to a contact");
      }
      const now = w.now();
      const cur = conn.execute(
        `INSERT INTO contact(account_id,portal_user_id,active,is_primary,sys_created_on,sys_updated_on)
                   VALUES(?,?,?,?,?,?)`,
        [p.account_id, p.portal_user_id, p.active ? 1 : 0, p.is_primary ? 1 : 0, now, now]
      );
      conn.commit();
      return conn.execute("SELECT * FROM contact WHERE contact_id = ?", [cur.lastrowid]).fetchone();
    }
  )
};

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops_csm/tools/assets.ts
var INSTALLED_STATUS = ["in_use", "in_stock", "repair", "retired"];
var opt = (type, extra = {}) => ({ type, nullable: true, ...extra });
var OPT_INT = opt("int");
var OPT_STR = opt("str");
var OPT_BOOL = opt("bool");
var one2 = (v) => v ? 1 : 0;
var like = (v) => `%${v}%`;
var where = (clauses) => clauses.length > 0 ? " WHERE " + clauses.join(" AND ") : "";
function filtered(filters, m) {
  const clauses = [];
  const params = [];
  for (const [k, [sql, conv]] of Object.entries(m)) {
    const v = filters[k];
    if (v === null || v === void 0) continue;
    clauses.push(sql);
    params.push(conv ? conv(v) : v);
  }
  return [where(clauses), params];
}
function equal(pairs) {
  const clauses = [];
  const params = [];
  for (const [col, v] of pairs) {
    if (v === null || v === void 0) continue;
    clauses.push(`${col} = ?`);
    params.push(v);
  }
  return [clauses, params];
}
function updatesOf({ value, set }, id) {
  const out = {};
  for (const k of set) if (k !== id) out[k] = value[k];
  return out;
}
var given = (u, k) => k in u && u[k] !== null && u[k] !== void 0;
function exists(conn, sql, v) {
  return conn.execute(sql, [v]).fetchone() !== null;
}
function update2(conn, w, table, key, id, sets, params) {
  if (sets.length === 0) throw new ValueError("No fields to update");
  sets.push("sys_updated_on = ?");
  params.push(w.now());
  params.push(id);
  const cur = conn.execute(`UPDATE ${table} SET ${sets.join(", ")} WHERE ${key} = ?`, params);
  if (cur.rowcount === 0) throw new ValueError(`${key} not found`);
  conn.commit();
  return conn.execute(`SELECT * FROM ${table} WHERE ${key} = ?`, [id]).fetchone();
}
var RETRIEVE_INSTALLED = {
  installed_product_id: OPT_INT,
  location_id: OPT_INT,
  account_id: OPT_INT,
  product_id: OPT_INT,
  serial_number: OPT_STR,
  status: opt({ enum: INSTALLED_STATUS }),
  warranty_end: OPT_STR,
  created_before: OPT_STR,
  created_after: OPT_STR
};
var FIND_CONTRACTS = {
  contract_id: OPT_INT,
  status: opt({ enum: CONTRACT_STATUS }),
  account_id: OPT_INT,
  contract_type: opt({ enum: CONTRACT_TYPE }),
  start_date: OPT_STR,
  end_date: OPT_STR,
  contract_price: OPT_INT,
  contract_price_range_start: OPT_INT,
  contract_price_range_end: OPT_INT,
  created_before: OPT_STR,
  created_after: OPT_STR
};
var FIND_ENTITLEMENTS = {
  entitlement_id: OPT_INT,
  account_id: OPT_INT,
  product_id: OPT_INT,
  contract_id: OPT_INT,
  support_level: opt({ enum: SUPPORT_LEVEL }),
  coverage_hours: opt({ enum: COVERAGE_HOURS }),
  max_cases_per_month: OPT_INT,
  active: OPT_BOOL,
  created_before: OPT_STR,
  created_after: OPT_STR
};
var FIND_SLA_DEFINITIONS = {
  sla_def_id: OPT_INT,
  name: OPT_STR,
  metric: opt({ enum: SLA_METRIC }),
  target_mins: OPT_INT,
  pause_on_pending: OPT_BOOL,
  applies_to_priority: opt({ enum: PRIORITY }),
  active: OPT_BOOL,
  created_before: OPT_STR,
  created_after: OPT_STR
};
var tools2 = {
  installed_product_warranties_ended_count: route2(
    "installed_product_warranties_ended_count",
    { account_id: OPT_INT, product_id: OPT_INT, on_date: { type: "str", required: true } },
    (w, { value: p }) => {
      const conn = w.conn();
      const [clauses, params] = equal([["account_id", p.account_id], ["product_id", p.product_id]]);
      const row = conn.execute(`SELECT COUNT(*) AS ended_count FROM installed_product${where(["warranty_end IS NOT NULL", "warranty_end <= ?", ...clauses])}`, [p.on_date, ...params]).fetchone();
      return { ended_count: row ? row.ended_count : 0 };
    }
  ),
  avg_installed_per_account_by_status: route2(
    "avg_installed_per_account_by_status",
    { product_id: OPT_INT, location_id: OPT_INT, account_id: OPT_INT },
    (w, { value: p }) => {
      const conn = w.conn();
      const [clauses, params] = equal([["product_id", p.product_id], ["location_id", p.location_id], ["account_id", p.account_id]]);
      const sql = `
                WITH per_acct AS (
                    SELECT account_id, status, COUNT(*) AS cnt
                    FROM installed_product
                    ${where(clauses)}
                    GROUP BY account_id, status
                )
                SELECT
                    account_id,
                    status,
                    AVG(cnt) OVER (PARTITION BY status) AS avg_installed_per_account
                FROM per_acct
                ORDER BY account_id, status
            `;
      return conn.execute(sql, params).fetchall();
    }
  ),
  count_installed_product_by_status: route2(
    "count_installed_product_by_status",
    { account_id: OPT_INT, product_id: OPT_INT, location_id: OPT_INT },
    (w, { value: p }) => {
      const conn = w.conn();
      const [clauses, params] = equal([["account_id", p.account_id], ["product_id", p.product_id], ["location_id", p.location_id]]);
      return conn.execute(`SELECT status, COUNT(*) AS count
                    FROM installed_product
                    ${where(clauses)}
                    GROUP BY status
                    ORDER BY status`, params).fetchall();
    }
  ),
  retrieve_installed_products: route2("retrieve_installed_products", RETRIEVE_INSTALLED, (w, { value }) => {
    const conn = w.conn();
    const [whereSql, params] = filtered(value, {
      installed_product_id: ["installed_product_id = ?"],
      location_id: ["location_id = ?"],
      account_id: ["account_id = ?"],
      product_id: ["product_id = ?"],
      serial_number: ["serial_number LIKE ?", like],
      status: ["status = ?"],
      warranty_end: ["warranty_end = ?"],
      created_before: ["sys_created_on <= ?"],
      created_after: ["sys_created_on >= ?"]
    });
    return conn.execute(`SELECT installed_product_id, account_id, product_id, location_id,
                           serial_number, status, warranty_end, sys_created_on
                    FROM installed_product${whereSql}
                    ORDER BY installed_product_id`, params).fetchall();
  }),
  count_contract_by_status: route2(
    "count_contract_by_status",
    { account_id: OPT_INT, contract_type: opt({ enum: CONTRACT_TYPE }) },
    (w, { value: p }) => {
      const conn = w.conn();
      const [clauses, params] = equal([["account_id", p.account_id], ["contract_type", p.contract_type]]);
      return conn.execute(`SELECT status, COUNT(*) AS count
                    FROM contract ${where(clauses)}
                    GROUP BY status
                    ORDER BY status`, params).fetchall();
    }
  ),
  avg_contracts_per_account_by_status: route2(
    "avg_contracts_per_account_by_status",
    { contract_type: opt({ enum: CONTRACT_TYPE }) },
    (w, { value: p }) => {
      const conn = w.conn();
      const [clauses, params] = equal([["contract_type", p.contract_type]]);
      const sql = `
                WITH per_acct AS (
                  SELECT account_id, status, COUNT(*) AS cnt
                  FROM contract
                  ${where(clauses)}
                  GROUP BY account_id, status
                )
                SELECT status, AVG(cnt) AS avg_contracts_per_account
                FROM per_acct
                GROUP BY status
                ORDER BY status
            `;
      return conn.execute(sql, params).fetchall();
    }
  ),
  find_contracts: route2("find_contracts", FIND_CONTRACTS, (w, { value }) => {
    const conn = w.conn();
    const [whereSql, params] = filtered(value, {
      contract_id: ["contract_id = ?"],
      status: ["status = ?"],
      account_id: ["account_id = ?"],
      contract_type: ["contract_type = ?"],
      start_date: ["start_date = ?"],
      end_date: ["end_date = ?"],
      contract_price: ["contract_price = ?"],
      contract_price_range_start: ["contract_price >= ?"],
      contract_price_range_end: ["contract_price <= ?"],
      created_before: ["sys_created_on <= ?"],
      created_after: ["sys_created_on >= ?"]
    });
    return conn.execute(`SELECT contract_id, account_id, contract_type, status, contract_price,
                           start_date, end_date, sys_created_on
                    FROM contract${whereSql}
                    ORDER BY contract_id`, params).fetchall();
  }),
  total_sum_of_max_cases_per_support_level: route2(
    "total_sum_of_max_cases_per_support_level",
    { support_level: opt({ enum: SUPPORT_LEVEL }) },
    (w, { value: p }) => {
      const conn = w.conn();
      if (p.support_level) {
        const row2 = conn.execute("SELECT COALESCE(SUM(max_cases_per_month),0) AS sum FROM entitlement WHERE support_level = ?", [p.support_level]).fetchone();
        return { support_level: p.support_level, sum: row2 ? row2.sum : 0 };
      }
      const row = conn.execute("SELECT COALESCE(SUM(max_cases_per_month),0) AS sum FROM entitlement").fetchone();
      return { support_level: "all", sum: row ? row.sum : 0 };
    }
  ),
  find_entitlements: route2("find_entitlements", FIND_ENTITLEMENTS, (w, { value }) => {
    const conn = w.conn();
    const [whereSql, params] = filtered(value, {
      entitlement_id: ["entitlement_id = ?"],
      account_id: ["account_id = ?"],
      product_id: ["product_id = ?"],
      contract_id: ["contract_id = ?"],
      support_level: ["support_level = ?"],
      coverage_hours: ["coverage_hours = ?"],
      max_cases_per_month: ["max_cases_per_month = ?"],
      active: ["active = ?", one2],
      created_before: ["sys_created_on <= ?"],
      created_after: ["sys_created_on >= ?"]
    });
    return conn.execute(`SELECT entitlement_id, account_id, product_id, contract_id,
                           support_level, coverage_hours, max_cases_per_month, active, sys_created_on
                    FROM entitlement${whereSql}
                    ORDER BY entitlement_id`, params).fetchall();
  }),
  total_sum_of_target_mins_per_priority: route2(
    "total_sum_of_target_mins_per_priority",
    { priority: opt({ enum: PRIORITY }) },
    (w, { value: p }) => {
      const conn = w.conn();
      if (p.priority) {
        const row2 = conn.execute("SELECT COALESCE(SUM(target_mins),0) AS sum FROM sla_definition WHERE applies_to_priority = ?", [p.priority]).fetchone();
        return { priority: p.priority, sum: row2 ? row2.sum : 0 };
      }
      const row = conn.execute("SELECT COALESCE(SUM(target_mins),0) AS sum FROM sla_definition").fetchone();
      return { priority: "all", sum: row ? row.sum : 0 };
    }
  ),
  find_sla_definitions: route2("find_sla_definitions", FIND_SLA_DEFINITIONS, (w, { value }) => {
    const conn = w.conn();
    const [whereSql, params] = filtered(value, {
      sla_def_id: ["sla_def_id = ?"],
      name: ["name LIKE ?", like],
      metric: ["metric = ?"],
      target_mins: ["target_mins = ?"],
      pause_on_pending: ["pause_on_pending = ?", one2],
      applies_to_priority: ["applies_to_priority = ?"],
      active: ["active = ?", one2],
      created_before: ["sys_created_on <= ?"],
      created_after: ["sys_created_on >= ?"]
    });
    return conn.execute(`SELECT sla_def_id, name, metric, target_mins, pause_on_pending,
                           applies_to_priority, active, sys_created_on
                    FROM sla_definition${whereSql}
                    ORDER BY sla_def_id`, params).fetchall();
  }),
  average_target_mins_per_priority: route2(
    "average_target_mins_per_priority",
    { priority_list: opt({ list: { enum: PRIORITY } }) },
    (w, { value: p }) => {
      const conn = w.conn();
      const clauses = ["applies_to_priority IS NOT NULL"];
      const params = [];
      const list = p.priority_list;
      if (list && list.length > 0) {
        clauses.push(`applies_to_priority IN (${Array(list.length).fill("?").join(",")})`);
        params.push(...list);
      }
      const rows = conn.execute(`SELECT applies_to_priority AS priority,
                           AVG(target_mins) AS avg_target_mins
                    FROM sla_definition
                    ${where(clauses)}
                    GROUP BY applies_to_priority
                    ORDER BY applies_to_priority`, params).fetchall();
      const out = {};
      for (const r of rows) out[String(r.priority)] = r.avg_target_mins;
      return out;
    }
  ),
  register_new_installed_product: route2(
    "register_new_installed_product",
    {
      location_id: OPT_INT,
      account_id: { type: "int", required: true },
      product_id: { type: "int", required: true },
      serial_number: { type: "str", required: true, minLength: 1 },
      status: { type: { enum: INSTALLED_STATUS }, required: true },
      warranty_end: OPT_STR
    },
    (w, { value: p }) => {
      const conn = w.conn();
      if (!exists(conn, "SELECT 1 FROM account WHERE account_id = ?", p.account_id)) throw new ValueError("Invalid account_id");
      if (!exists(conn, "SELECT 1 FROM product WHERE product_id = ?", p.product_id)) throw new ValueError("Invalid product_id");
      if (p.location_id !== null && !exists(conn, "SELECT 1 FROM location WHERE location_id = ?", p.location_id)) {
        throw new ValueError("Invalid location_id");
      }
      const now = w.now();
      const cur = conn.execute(
        `INSERT INTO installed_product(account_id,product_id,location_id,serial_number,status,warranty_end,sys_created_on,sys_updated_on)
                   VALUES(?,?,?,?,?,?,?,?)`,
        [p.account_id, p.product_id, p.location_id, p.serial_number, p.status, p.warranty_end, now, now]
      );
      conn.commit();
      return conn.execute("SELECT * FROM installed_product WHERE installed_product_id = ?", [cur.lastrowid]).fetchone();
    }
  ),
  update_installed_product_details: route2(
    "update_installed_product_details",
    {
      installed_product_id: { type: "int", required: true },
      location_id: OPT_INT,
      account_id: OPT_INT,
      product_id: OPT_INT,
      serial_number: opt("str", { minLength: 1 }),
      status: opt({ enum: INSTALLED_STATUS }),
      warranty_end: OPT_STR
    },
    (w, body2) => {
      const u = updatesOf(body2, "installed_product_id");
      const conn = w.conn();
      const sets = [];
      const params = [];
      for (const [fld, table] of [["account_id", "account"], ["product_id", "product"], ["location_id", "location"]]) {
        if (!given(u, fld)) continue;
        if (!exists(conn, `SELECT 1 FROM ${table} WHERE ${fld} = ?`, u[fld])) throw new ValueError(`Invalid ${fld}`);
        sets.push(`${fld} = ?`);
        params.push(u[fld]);
      }
      for (const fld of ["serial_number", "status", "warranty_end"]) {
        if (!given(u, fld)) continue;
        sets.push(`${fld} = ?`);
        params.push(u[fld]);
      }
      return update2(conn, w, "installed_product", "installed_product_id", body2.value.installed_product_id, sets, params);
    }
  ),
  enlist_new_contract: route2(
    "enlist_new_contract",
    {
      account_id: { type: "int", required: true },
      contract_type: { type: { enum: CONTRACT_TYPE }, required: true },
      contract_price: OPT_INT,
      status: { type: { enum: CONTRACT_STATUS }, required: true },
      start_date: { type: "str", required: true },
      end_date: { type: "str", required: true }
    },
    (w, { value: p }) => {
      const conn = w.conn();
      if (!exists(conn, "SELECT 1 FROM account WHERE account_id = ?", p.account_id)) throw new ValueError("Invalid account_id");
      const now = w.now();
      const cur = conn.execute(
        `INSERT INTO contract(account_id,contract_type,contract_price,status,start_date,end_date,sys_created_on,sys_updated_on)
                VALUES(?,?,?,?,?,?,?,?)`,
        [p.account_id, p.contract_type, p.contract_price, p.status, p.start_date || now, p.end_date, now, now]
      );
      conn.commit();
      return conn.execute("SELECT * FROM contract WHERE contract_id = ?", [cur.lastrowid]).fetchone();
    }
  ),
  update_contract: route2(
    "update_contract",
    {
      contract_id: { type: "int", required: true },
      account_id: OPT_INT,
      contract_price: OPT_INT,
      contract_type: opt({ enum: CONTRACT_TYPE }),
      status: opt({ enum: CONTRACT_STATUS }),
      start_date: OPT_STR,
      end_date: OPT_STR
    },
    (w, body2) => {
      const u = updatesOf(body2, "contract_id");
      const conn = w.conn();
      const sets = [];
      const params = [];
      if (given(u, "account_id")) {
        if (!exists(conn, "SELECT 1 FROM account WHERE account_id = ?", u.account_id)) throw new ValueError("Invalid account_id");
        sets.push("account_id = ?");
        params.push(u.account_id);
      }
      for (const fld of ["contract_price", "contract_type", "status", "start_date", "end_date"]) {
        if (!given(u, fld)) continue;
        sets.push(`${fld} = ?`);
        params.push(u[fld]);
      }
      return update2(conn, w, "contract", "contract_id", body2.value.contract_id, sets, params);
    }
  ),
  add_new_entitlement: route2(
    "add_new_entitlement",
    {
      account_id: { type: "int", required: true },
      product_id: OPT_INT,
      contract_id: OPT_INT,
      support_level: { type: { enum: SUPPORT_LEVEL }, required: true },
      coverage_hours: opt({ enum: COVERAGE_HOURS }),
      max_cases_per_month: opt("int", { default: 0 }),
      active: { type: "bool", required: true }
    },
    (w, { value: p }) => {
      const conn = w.conn();
      if (!exists(conn, "SELECT 1 FROM account WHERE account_id = ?", p.account_id)) throw new ValueError("Invalid account_id");
      if (p.product_id !== null && !exists(conn, "SELECT 1 FROM product WHERE product_id = ?", p.product_id)) throw new ValueError("Invalid product_id");
      if (p.contract_id !== null) {
        const contract = conn.execute("SELECT account_id FROM contract WHERE contract_id = ?", [p.contract_id]).fetchone();
        if (!contract) throw new ValueError("Invalid contract_id");
        if (String(contract.account_id) !== String(p.account_id)) throw new ValueError("contract_id does not belong to the provided account_id");
      }
      const now = w.now();
      const cur = conn.execute(
        `
                INSERT INTO entitlement
                    (account_id, product_id, contract_id, support_level, coverage_hours,
                    max_cases_per_month, active, sys_created_on, sys_updated_on)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `,
        [p.account_id, p.product_id, p.contract_id, p.support_level, p.coverage_hours || "h8x5", p.max_cases_per_month, one2(p.active), now, now]
      );
      conn.commit();
      return conn.execute("SELECT * FROM entitlement WHERE entitlement_id = ?", [cur.lastrowid]).fetchone();
    }
  ),
  update_entitlement: route2(
    "update_entitlement",
    {
      entitlement_id: { type: "int", required: true },
      account_id: OPT_INT,
      product_id: OPT_INT,
      contract_id: OPT_INT,
      support_level: opt({ enum: SUPPORT_LEVEL }),
      coverage_hours: opt({ enum: COVERAGE_HOURS }),
      max_cases_per_month: OPT_INT,
      active: OPT_BOOL
    },
    (w, body2) => {
      const u = updatesOf(body2, "entitlement_id");
      const id = body2.value.entitlement_id;
      const conn = w.conn();
      const row = conn.execute("SELECT account_id, contract_id FROM entitlement WHERE entitlement_id = ?", [id]).fetchone();
      if (!row) throw new ValueError("entitlement_id not found");
      const wantsAccount = given(u, "account_id");
      const wantsContract = given(u, "contract_id");
      const account = wantsAccount ? u.account_id : row.account_id;
      const contract = wantsContract ? u.contract_id : row.contract_id;
      const sets = [];
      const params = [];
      if (wantsAccount && !exists(conn, "SELECT 1 FROM account WHERE account_id = ?", account)) throw new ValueError("Invalid account_id");
      if (given(u, "product_id") && !exists(conn, "SELECT 1 FROM product WHERE product_id = ?", u.product_id)) throw new ValueError("Invalid product_id");
      if (wantsContract) {
        const c = conn.execute("SELECT account_id FROM contract WHERE contract_id = ?", [contract]).fetchone();
        if (!c) throw new ValueError("Invalid contract_id");
        if (String(c.account_id) !== String(account)) throw new ValueError("contract_id does not belong to the provided/effective account_id");
      } else if (contract !== null) {
        const c = conn.execute("SELECT account_id FROM contract WHERE contract_id = ?", [contract]).fetchone();
        if (!c) throw new ValueError("Existing contract_id on entitlement is invalid");
        if (String(c.account_id) !== String(account)) {
          throw new ValueError("account_id cannot be changed because existing contract_id belongs to a different account");
        }
      }
      if (wantsAccount) {
        sets.push("account_id = ?");
        params.push(account);
      }
      if (given(u, "product_id")) {
        sets.push("product_id = ?");
        params.push(u.product_id);
      }
      if (wantsContract) {
        sets.push("contract_id = ?");
        params.push(contract);
      }
      for (const fld of ["support_level", "coverage_hours", "max_cases_per_month"]) {
        if (!given(u, fld)) continue;
        sets.push(`${fld} = ?`);
        params.push(u[fld]);
      }
      if (given(u, "active")) {
        sets.push("active = ?");
        params.push(one2(u.active));
      }
      return update2(conn, w, "entitlement", "entitlement_id", id, sets, params);
    }
  ),
  add_new_sla_definition: route2(
    "add_new_sla_definition",
    {
      metric: { type: { enum: SLA_METRIC }, required: true },
      name: { type: "str", required: true, minLength: 1 },
      target_mins: { type: "int", required: true },
      pause_on_pending: { type: "bool", required: true },
      applies_to_priority: opt({ enum: PRIORITY }),
      active: { type: "bool", required: true }
    },
    (w, { value: p }) => {
      const conn = w.conn();
      const now = w.now();
      const base = p.name;
      let name = base;
      let suffix = 1;
      while (exists(conn, "SELECT 1 FROM sla_definition WHERE name = ?", name)) {
        suffix += 1;
        name = `${base}-${suffix}`;
      }
      const cur = conn.execute(
        `INSERT INTO sla_definition(name,metric,target_mins,pause_on_pending,applies_to_priority,active,sys_created_on,sys_updated_on)
                   VALUES(?,?,?,?,?,?,?,?)`,
        [name, p.metric, p.target_mins, one2(p.pause_on_pending), p.applies_to_priority, one2(p.active), now, now]
      );
      conn.commit();
      return conn.execute("SELECT * FROM sla_definition WHERE sla_def_id = ?", [cur.lastrowid]).fetchone();
    }
  ),
  update_sla_definition: route2(
    "update_sla_definition",
    {
      sla_def_id: { type: "int", required: true },
      name: opt("str", { minLength: 1 }),
      metric: opt({ enum: SLA_METRIC }),
      target_mins: OPT_INT,
      pause_on_pending: OPT_BOOL,
      applies_to_priority: opt({ enum: PRIORITY }),
      active: OPT_BOOL
    },
    (w, body2) => {
      const u = updatesOf(body2, "sla_def_id");
      const id = body2.value.sla_def_id;
      const conn = w.conn();
      const sets = [];
      const params = [];
      if (given(u, "name")) {
        if (conn.execute("SELECT 1 FROM sla_definition WHERE name = ? AND sla_def_id <> ?", [u.name, id]).fetchone()) {
          throw new ValueError("SLA definition name already exists");
        }
        sets.push("name = ?");
        params.push(u.name);
      }
      for (const fld of ["metric", "target_mins", "applies_to_priority"]) {
        if (!given(u, fld)) continue;
        sets.push(`${fld} = ?`);
        params.push(u[fld]);
      }
      for (const fld of ["pause_on_pending", "active"]) {
        if (!given(u, fld)) continue;
        sets.push(`${fld} = ?`);
        params.push(one2(u[fld]));
      }
      return update2(conn, w, "sla_definition", "sla_def_id", id, sets, params);
    }
  )
};

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops_csm/tools/cases.ts
var INTERNAL = ["admin", "agent", "manager"];
var SLA_STAGE = ["in_progress", "paused", "completed", "canceled"];
var INTERACTION_STATUS = ["open", "handled", "closed"];
var SLA_STAGE_PATTERN = "^(in_progress|paused|completed|canceled)$";
var INTERACTION_STATUS_PATTERN = "^(open|handled|closed)$";
var opt2 = (type) => ({ type, nullable: true });
var OPT_INT2 = opt2("int");
var OPT_STR2 = opt2("str");
var OPT_BOOL2 = opt2("bool");
var CHANNEL = opt2({ enum: CASE_CHANNEL });
var PRIORITY2 = opt2({ enum: CASE_PRIORITY });
var STATE2 = opt2({ enum: CASE_STATE });
function patterned(tool, model, patterns, inner) {
  return (args, ctx) => {
    const bad = Object.entries(patterns).filter(([k, p]) => typeof args[k] === "string" && !new RegExp(p, "u").test(args[k]));
    if (bad.length === 0) return inner(args, ctx);
    const body2 = { database_id: ctx.databaseId(), ...args };
    const checked = validate(model, body2);
    const errors = checked.ok ? [] : [...checked.errors];
    for (const [k, p] of bad) {
      errors.push({ type: "string_pattern_mismatch", loc: ["body", k], msg: `String should match pattern '${p}'`, input: args[k], ctx: { pattern: p } });
    }
    const order = Object.keys(model);
    errors.sort((a, b2) => order.indexOf(String(a.loc[1])) - order.indexOf(String(b2.loc[1])));
    return { text: `API Error [${tool}]: ${detailText(errors)}`, isError: true };
  };
}
var where2 = (clauses) => clauses.length > 0 ? ` WHERE ${clauses.join(" AND ")}` : "";
var avgOr0 = (v) => v === null || v === void 0 || v instanceof PyFloat && v.v === 0 ? new PyFloat(0) : v;
var flag = (v) => v ? 1 : 0;
var all2 = (conn, sql, params = []) => conn.execute(sql, params).fetchall();
function countsBy(rows, key) {
  const out = {};
  for (const r of rows) out[String(r[key])] = r.count;
  return out;
}
function filtered2(filters, m) {
  const clauses = [];
  const params = [];
  for (const [k, [sql, conv]] of Object.entries(m)) {
    const v = filters[k];
    if (v === null || v === void 0) continue;
    clauses.push(sql);
    params.push(conv ? conv(v) : v);
  }
  return { clauses, params };
}
var selectOne = (conn, table, key, id) => conn.execute(`SELECT * FROM ${table} WHERE ${key} = ?`, [id]).fetchone();
function updatesOf2(value, key) {
  const out = {};
  for (const [k, v] of Object.entries(value)) if (k !== "database_id" && k !== key && v !== null && v !== void 0) out[k] = v;
  return out;
}
var given2 = (u, k) => k in u && u[k] !== null && u[k] !== void 0;
var exists2 = (conn, sql, id) => conn.execute(sql, [id]).fetchone() !== null;
function role(conn, userId, quoted) {
  const row = conn.execute(`SELECT role FROM ${quoted ? '"user"' : "user"} WHERE user_id = ?`, [userId]).fetchone();
  return row === null ? void 0 : row.role;
}
function pyInt(v) {
  if (v === null) throw new TypeError("int() argument must be a string, a bytes-like object or a real number, not 'NoneType'");
  if (v instanceof PyFloat) return Math.trunc(v.v);
  if (typeof v === "string") return Number(v.trim());
  return v;
}
var same = (a, b2) => Number(pyInt(a)) === Number(b2);
var SLA_FILTERS = {
  case_sla_id: ["case_sla_id = ?"],
  case_id: ["case_id = ?"],
  sla_def_id: ["sla_def_id = ?"],
  stage: ["stage = ?"],
  start_time: ["start_time = ?"],
  breach_time: ["breach_time = ?"],
  has_breached: ["has_breached = ?", flag],
  completed_time: ["completed_time = ?"]
};
var FIND_CASE_SLAS = {
  database_id: { type: "str", required: true },
  case_sla_id: OPT_INT2,
  case_id: OPT_INT2,
  sla_def_id: OPT_INT2,
  stage: OPT_STR2,
  start_time: OPT_STR2,
  breach_time: OPT_STR2,
  has_breached: OPT_BOOL2,
  completed_time: OPT_STR2
};
var FIND_STAGE = { database_id: { type: "str", required: true }, stage: OPT_STR2 };
var FIND_INTERACTIONS = {
  database_id: { type: "str", required: true },
  interaction_id: OPT_INT2,
  channel: CHANNEL,
  account_id: OPT_INT2,
  contact_id: OPT_INT2,
  case_id: OPT_INT2,
  interacted_user: OPT_INT2,
  status: OPT_STR2,
  started_at: OPT_STR2,
  ended_at: OPT_STR2,
  created_before: OPT_STR2,
  created_after: OPT_STR2,
  started_at_before: OPT_STR2,
  started_at_after: OPT_STR2,
  ended_at_before: OPT_STR2,
  ended_at_after: OPT_STR2
};
function update3(conn, table, key, id, sets, params) {
  if (sets.length === 0) throw new ValueError("No fields to update");
  const cur = conn.execute(`UPDATE ${table} SET ${sets.join(", ")} WHERE ${key} = ?`, [...params, id]);
  if (cur.rowcount === 0) throw new ValueError(`${key} not found`);
  conn.commit();
  return selectOne(conn, table, key, id);
}
var tools3 = {
  assign_case_to_user: route2(
    "assign_case_to_user",
    { database_id: { type: "str", required: true }, case_id: { type: "int", required: true }, assigned_to_user_id: { type: "int", required: true } },
    (w, { value: p }) => {
      const conn = w.conn();
      const r = role(conn, p.assigned_to_user_id, false);
      if (r === void 0) throw new ValueError("assigned_to user not found");
      if (!INTERNAL.includes(r)) throw new ValueError("assigned_to must be an internal user");
      const now = w.now();
      const cur = conn.execute("UPDATE customer_case SET assigned_to = ?, sys_updated_on = ? WHERE case_id = ?", [p.assigned_to_user_id, now, p.case_id]);
      if (cur.rowcount === 0) throw new ValueError("case_id not found");
      conn.commit();
      return { assignment_status: "success", assigned_to: p.assigned_to_user_id, assigned_at: now };
    }
  ),
  set_case_assignment_group: route2(
    "set_case_assignment_group",
    { database_id: { type: "str", required: true }, case_id: { type: "int", required: true }, assignment_group_id: { type: "int", required: true } },
    (w, { value: p }) => {
      const conn = w.conn();
      if (!exists2(conn, "SELECT 1 FROM user_group WHERE group_id = ?", p.assignment_group_id)) throw new ValueError("assignment_group_id not found");
      const now = w.now();
      const cur = conn.execute("UPDATE customer_case SET assignment_group_id = ?, sys_updated_on = ? WHERE case_id = ?", [
        p.assignment_group_id,
        now,
        p.case_id
      ]);
      if (cur.rowcount === 0) throw new ValueError("case_id not found");
      conn.commit();
      return { status: "success", assignment_group_id: p.assignment_group_id, set_at: now };
    }
  ),
  get_cases_assigned_to: route2(
    "get_cases_assigned_to",
    { database_id: { type: "str", required: true }, assignment_group_id: OPT_INT2, assigned_to: OPT_INT2 },
    (w, { value: p }) => {
      const conn = w.conn();
      const { clauses, params } = filtered2(p, { assignment_group_id: ["assignment_group_id = ?"], assigned_to: ["assigned_to = ?"] });
      return all2(
        conn,
        `SELECT case_id, number, account_id, contact_id, product_id, installed_product_id,
                           channel, priority, state, short_description,
                           assignment_group_id, assigned_to, sys_created_on
                    FROM customer_case${where2(clauses)}
                    ORDER BY case_id`,
        params
      );
    }
  ),
  get_average_case_reopen_count: route2(
    "get_average_case_reopen_count",
    { database_id: { type: "str", required: true }, channel: CHANNEL, priority: PRIORITY2, state: STATE2 },
    (w, { value: f }) => {
      const conn = w.conn();
      const clauses = [];
      const params = [];
      for (const k of ["channel", "priority", "state"]) {
        if (f[k]) {
          clauses.push(`${k} = ?`);
          params.push(f[k]);
        }
      }
      const row = conn.execute(`SELECT AVG(reopen_count) AS avg_reopen_count FROM customer_case${where2(clauses)}`, params).fetchone();
      return { avg_reopen_count: avgOr0(row.avg_reopen_count) };
    }
  ),
  get_count_of_cases_priority_wise: route2(
    "get_count_of_cases_priority_wise",
    { database_id: { type: "str", required: true }, priority: PRIORITY2 },
    (w, { value: p }) => {
      const conn = w.conn();
      if (p.priority) {
        const row = conn.execute("SELECT COUNT(*) AS count FROM customer_case WHERE priority = ?", [p.priority]).fetchone();
        return { [p.priority]: row ? row.count : 0 };
      }
      return countsBy(all2(conn, "SELECT priority, COUNT(*) AS count FROM customer_case GROUP BY priority ORDER BY priority"), "priority");
    }
  ),
  count_case_for_assignment_group: route2(
    "count_case_for_assignment_group",
    {
      database_id: { type: "str", required: true },
      assignment_group_id: { type: "int", required: true },
      state: STATE2,
      priority: PRIORITY2,
      channel: CHANNEL,
      account_id: OPT_INT2,
      product_id: OPT_INT2
    },
    (w, { value: f }) => {
      const conn = w.conn();
      const clauses = ["assignment_group_id = ?"];
      const params = [f.assignment_group_id];
      for (const k of ["state", "priority", "channel"]) {
        if (f[k]) {
          clauses.push(`${k} = ?`);
          params.push(f[k]);
        }
      }
      for (const k of ["account_id", "product_id"]) {
        if (f[k] !== null) {
          clauses.push(`${k} = ?`);
          params.push(f[k]);
        }
      }
      const row = conn.execute(`SELECT COUNT(*) AS count FROM customer_case${where2(clauses)}`, params).fetchone();
      return { assignment_group_id: f.assignment_group_id, count: row ? row.count : 0 };
    }
  ),
  count_case_by_state: route2(
    "count_case_by_state",
    {
      database_id: { type: "str", required: true },
      account_id: OPT_INT2,
      product_id: OPT_INT2,
      assignment_group_id: OPT_INT2,
      assigned_to: OPT_INT2,
      priority: PRIORITY2,
      channel: CHANNEL
    },
    (w, { value: f }) => {
      const conn = w.conn();
      const clauses = [];
      const params = [];
      for (const k of ["account_id", "product_id", "assignment_group_id", "assigned_to"]) {
        if (f[k] !== null) {
          clauses.push(`${k} = ?`);
          params.push(f[k]);
        }
      }
      for (const k of ["priority", "channel"]) {
        if (f[k]) {
          clauses.push(`${k} = ?`);
          params.push(f[k]);
        }
      }
      return all2(conn, `SELECT state, COUNT(*) AS count FROM customer_case${where2(clauses)} GROUP BY state ORDER BY state`, params);
    }
  ),
  avg_reopen_count_for_assignment_group: route2(
    "avg_reopen_count_for_assignment_group",
    { database_id: { type: "str", required: true }, assignment_group_id: { type: "int", required: true }, state: STATE2, priority: PRIORITY2, channel: CHANNEL },
    (w, { value: f }) => {
      const conn = w.conn();
      const clauses = ["assignment_group_id = ?"];
      const params = [f.assignment_group_id];
      for (const k of ["state", "priority", "channel"]) {
        if (f[k]) {
          clauses.push(`${k} = ?`);
          params.push(f[k]);
        }
      }
      const row = conn.execute(`SELECT AVG(reopen_count) AS avg_reopen_count FROM customer_case${where2(clauses)}`, params).fetchone();
      return { assignment_group_id: f.assignment_group_id, avg_reopen_count: avgOr0(row.avg_reopen_count) };
    }
  ),
  search_cases: route2(
    "search_cases",
    {
      database_id: { type: "str", required: true },
      case_id: OPT_INT2,
      number: OPT_STR2,
      account_id: OPT_INT2,
      contact_id: OPT_INT2,
      product_id: OPT_INT2,
      installed_product_id: OPT_INT2,
      channel: CHANNEL,
      priority: PRIORITY2,
      state: STATE2,
      short_description: OPT_STR2,
      escalation: OPT_BOOL2,
      escalation_reason: opt2({ enum: ESC_REASON }),
      reopen_count: OPT_INT2,
      closed_on: OPT_STR2,
      created_before: OPT_STR2,
      created_after: OPT_STR2
    },
    (w, { value: f }) => {
      const conn = w.conn();
      const like4 = (v) => `%${v}%`;
      const { clauses, params } = filtered2(f, {
        case_id: ["case_id = ?"],
        number: ["number LIKE ?", like4],
        account_id: ["account_id = ?"],
        contact_id: ["contact_id = ?"],
        product_id: ["product_id = ?"],
        installed_product_id: ["installed_product_id = ?"],
        channel: ["channel = ?"],
        priority: ["priority = ?"],
        state: ["state = ?"],
        short_description: ["short_description LIKE ?", like4],
        escalation: ["escalation = ?", flag],
        escalation_reason: ["escalation_reason = ?"],
        reopen_count: ["reopen_count = ?"],
        closed_on: ["closed_on = ?"],
        created_before: ["sys_created_on <= ?"],
        created_after: ["sys_created_on >= ?"]
      });
      const cases = all2(
        conn,
        `SELECT case_id, number, account_id, contact_id, product_id, installed_product_id,
                           channel, priority, state, short_description, escalation, escalation_reason,
                           reopen_count, sys_created_on, sys_updated_on, closed_on,
                           assignment_group_id, assigned_to
                    FROM customer_case${where2(clauses)}
                    ORDER BY case_id`,
        params
      );
      const closed = cases.filter((item) => item.state === "closed");
      if (closed.length) {
        const values = closed.map(() => "(?)").join(",");
        conn.execute(`INSERT OR IGNORE INTO _closed_cases_seen (case_id) VALUES ${values}`, closed.map((item) => item.case_id));
        conn.commit();
      }
      return cases;
    }
  ),
  find_case_slas: patterned(
    "find_case_slas",
    FIND_CASE_SLAS,
    { stage: SLA_STAGE_PATTERN },
    route2("find_case_slas", FIND_CASE_SLAS, (w, { value: f }) => {
      const conn = w.conn();
      const { clauses, params } = filtered2(f, SLA_FILTERS);
      return all2(
        conn,
        `SELECT case_sla_id, case_id, sla_def_id, stage, start_time,
                           breach_time, has_breached, completed_time
                    FROM case_sla${where2(clauses)}
                    ORDER BY case_sla_id`,
        params
      );
    })
  ),
  find_stage_wise_breached_case_sla_counts: patterned(
    "find_stage_wise_breached_case_sla_counts",
    FIND_STAGE,
    { stage: SLA_STAGE_PATTERN },
    route2("find_stage_wise_breached_case_sla_counts", FIND_STAGE, (w, { value: p }) => {
      const conn = w.conn();
      if (p.stage) {
        const row = conn.execute("SELECT COUNT(*) AS count FROM case_sla WHERE has_breached = 1 AND stage = ?", [p.stage]).fetchone();
        return { [p.stage]: row ? row.count : 0 };
      }
      return countsBy(all2(conn, "SELECT stage, COUNT(*) AS count FROM case_sla WHERE has_breached = 1 GROUP BY stage ORDER BY stage"), "stage");
    })
  ),
  find_interactions: patterned(
    "find_interactions",
    FIND_INTERACTIONS,
    { status: INTERACTION_STATUS_PATTERN },
    route2("find_interactions", FIND_INTERACTIONS, (w, { value: f }) => {
      const conn = w.conn();
      const { clauses, params } = filtered2(f, {
        interaction_id: ["interaction_id = ?"],
        channel: ["channel = ?"],
        account_id: ["account_id = ?"],
        contact_id: ["contact_id = ?"],
        case_id: ["case_id = ?"],
        interacted_user: ["interacted_user = ?"],
        status: ["status = ?"],
        started_at: ["started_at = ?"],
        ended_at: ["ended_at = ?"],
        created_before: ["sys_created_on <= ?"],
        created_after: ["sys_created_on >= ?"],
        started_at_before: ["started_at <= ?"],
        started_at_after: ["started_at >= ?"],
        ended_at_before: ["ended_at <= ?"],
        ended_at_after: ["ended_at >= ?"]
      });
      return all2(
        conn,
        `SELECT interaction_id, channel, account_id, contact_id, case_id,
                           interacted_user, status, started_at, ended_at, sys_created_on
                    FROM interaction${where2(clauses)}
                    ORDER BY interaction_id`,
        params
      );
    })
  ),
  count_interaction_by_status: route2(
    "count_interaction_by_status",
    { database_id: { type: "str", required: true }, account_id: OPT_INT2, contact_id: OPT_INT2, case_id: OPT_INT2, channel: CHANNEL },
    (w, { value: f }) => {
      const conn = w.conn();
      const clauses = [];
      const params = [];
      for (const k of ["account_id", "contact_id", "case_id"]) {
        if (f[k] !== null) {
          clauses.push(`${k} = ?`);
          params.push(f[k]);
        }
      }
      if (f.channel) {
        clauses.push("channel = ?");
        params.push(f.channel);
      }
      return all2(conn, `SELECT status, COUNT(*) AS count FROM interaction${where2(clauses)} GROUP BY status ORDER BY status`, params);
    }
  ),
  avg_interactions_per_case_by_status: route2(
    "avg_interactions_per_case_by_status",
    { database_id: { type: "str", required: true }, account_id: OPT_INT2, contact_id: OPT_INT2, channel: CHANNEL },
    (w, { value: f }) => {
      const conn = w.conn();
      const clauses = [];
      const params = [];
      for (const k of ["account_id", "contact_id"]) {
        if (f[k] !== null) {
          clauses.push(`${k} = ?`);
          params.push(f[k]);
        }
      }
      if (f.channel) {
        clauses.push("channel = ?");
        params.push(f.channel);
      }
      return all2(
        conn,
        `
                WITH per_case AS (
                  SELECT status, case_id, COUNT(*) AS cnt
                  FROM interaction
                  ${where2(clauses)}
                  GROUP BY status, case_id
                )
                SELECT status, AVG(cnt) AS avg_interactions_per_case
                FROM per_case
                GROUP BY status
                ORDER BY status
            `,
        params
      );
    }
  ),
  get_channel_wise_case_count: route2(
    "get_channel_wise_case_count",
    { database_id: { type: "str", required: true }, channel: CHANNEL },
    (w, { value: p }) => {
      const conn = w.conn();
      if (p.channel) {
        const row = conn.execute("SELECT COUNT(*) AS count FROM customer_case WHERE channel = ?", [p.channel]).fetchone();
        return { [p.channel]: row ? row.count : 0 };
      }
      return countsBy(all2(conn, "SELECT channel, COUNT(*) AS count FROM customer_case GROUP BY channel ORDER BY channel"), "channel");
    }
  ),
  create_new_case: route2(
    "create_new_case",
    {
      database_id: { type: "str", required: true },
      account_id: { type: "int", required: true },
      contact_id: { type: "int", required: true },
      product_id: OPT_INT2,
      installed_product_id: OPT_INT2,
      channel: { type: { enum: CASE_CHANNEL }, required: true },
      priority: { type: { enum: CASE_PRIORITY }, required: true },
      state: { type: { enum: CASE_STATE }, required: true },
      short_description: { type: "str", required: true, minLength: 1, maxLength: 500 },
      escalation: { type: "bool", nullable: true, default: false },
      escalation_reason: opt2({ enum: ESC_REASON }),
      reopen_count: { type: "int", nullable: true, default: 0 },
      closed_on: OPT_STR2,
      assignment_group_id: OPT_INT2,
      assigned_to: OPT_INT2
    },
    (w, { value: p }) => {
      const conn = w.conn();
      const c = conn.execute("SELECT account_id FROM contact WHERE contact_id = ?", [p.contact_id]).fetchone();
      if (!c) throw new ValueError("Invalid contact_id");
      if (!same(c.account_id, p.account_id)) throw new ValueError("contact_id does not belong to the provided account_id");
      if (p.product_id !== null && !exists2(conn, "SELECT 1 FROM product WHERE product_id = ?", p.product_id)) throw new ValueError("Invalid product_id");
      if (p.installed_product_id !== null) {
        const ip = conn.execute("SELECT account_id FROM installed_product WHERE installed_product_id = ?", [p.installed_product_id]).fetchone();
        if (!ip) throw new ValueError("Invalid installed_product_id");
        if (!same(ip.account_id, p.account_id)) throw new ValueError("installed_product_id does not belong to the provided account_id");
      }
      if (p.assignment_group_id !== null && !exists2(conn, "SELECT 1 FROM user_group WHERE group_id = ?", p.assignment_group_id)) {
        throw new ValueError("Invalid assignment_group_id");
      }
      if (p.assigned_to !== null) {
        const r = role(conn, p.assigned_to, true);
        if (r === void 0) throw new ValueError("Invalid assigned_to user");
        if (!INTERNAL.includes(r)) throw new ValueError("assigned_to must be an internal user");
      }
      const nxt = conn.execute("SELECT COALESCE(MAX(case_id),0) + 1 FROM customer_case").fetchone();
      const number2 = `CS-${String(Object.values(nxt)[0]).padStart(7, "0")}`;
      const now = w.now();
      const cur = conn.execute(
        `
                INSERT INTO customer_case (
                    number, account_id, contact_id, product_id, installed_product_id,
                    channel, priority, state, short_description, assignment_group_id,
                    assigned_to, escalation, escalation_reason, reopen_count,
                    sys_created_on, sys_updated_on, closed_on
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `,
        [
          number2,
          p.account_id,
          p.contact_id,
          p.product_id,
          p.installed_product_id,
          p.channel,
          p.priority,
          p.state,
          p.short_description,
          p.assignment_group_id,
          p.assigned_to,
          flag(p.escalation),
          p.escalation_reason,
          p.reopen_count || 0,
          now,
          now,
          p.closed_on
        ]
      );
      conn.commit();
      return selectOne(conn, "customer_case", "case_id", cur.lastrowid);
    }
  ),
  update_case: route2(
    "update_case",
    {
      database_id: { type: "str", required: true },
      case_id: { type: "int", required: true },
      account_id: OPT_INT2,
      contact_id: OPT_INT2,
      product_id: OPT_INT2,
      installed_product_id: OPT_INT2,
      channel: CHANNEL,
      priority: PRIORITY2,
      state: STATE2,
      short_description: { type: "str", nullable: true, minLength: 1 },
      escalation: OPT_BOOL2,
      escalation_reason: opt2({ enum: ESC_REASON }),
      reopen_count: OPT_INT2,
      closed_on: OPT_STR2,
      assignment_group_id: OPT_INT2,
      assigned_to: OPT_INT2
    },
    (w, { value }) => {
      const u = updatesOf2(value, "case_id");
      const conn = w.conn();
      const sets = [];
      const params = [];
      const put = (k, v) => {
        sets.push(`${k} = ?`);
        params.push(v);
      };
      if (given2(u, "account_id")) {
        if (!exists2(conn, "SELECT 1 FROM account WHERE account_id = ?", u.account_id)) throw new ValueError("Invalid account_id");
        put("account_id", u.account_id);
      }
      if (given2(u, "contact_id")) {
        const row = conn.execute("SELECT account_id FROM contact WHERE contact_id = ?", [u.contact_id]).fetchone();
        if (!row) throw new ValueError("Invalid contact_id");
        if (given2(u, "account_id") && !same(row.account_id, u.account_id)) throw new ValueError("contact_id does not belong to provided account_id");
        put("contact_id", u.contact_id);
      }
      if (given2(u, "product_id")) {
        if (!exists2(conn, "SELECT 1 FROM product WHERE product_id = ?", u.product_id)) throw new ValueError("Invalid product_id");
        put("product_id", u.product_id);
      }
      if (given2(u, "installed_product_id")) {
        const ip = conn.execute("SELECT account_id FROM installed_product WHERE installed_product_id = ?", [u.installed_product_id]).fetchone();
        if (!ip) throw new ValueError("Invalid installed_product_id");
        if (given2(u, "account_id") && !same(ip.account_id, u.account_id)) {
          throw new ValueError("installed_product_id does not belong to provided account_id");
        }
        put("installed_product_id", u.installed_product_id);
      }
      if (given2(u, "assignment_group_id")) {
        if (!exists2(conn, "SELECT 1 FROM user_group WHERE group_id = ?", u.assignment_group_id)) throw new ValueError("Invalid assignment_group_id");
        put("assignment_group_id", u.assignment_group_id);
      }
      if (given2(u, "assigned_to")) {
        const r = role(conn, u.assigned_to, true);
        if (r === void 0) throw new ValueError("Invalid assigned_to");
        if (!INTERNAL.includes(r)) throw new ValueError("assigned_to must be an internal user");
        put("assigned_to", u.assigned_to);
      }
      for (const k of ["channel", "priority", "state", "short_description", "escalation_reason", "closed_on"]) if (given2(u, k)) put(k, u[k]);
      if (given2(u, "escalation")) put("escalation", flag(u.escalation));
      if (given2(u, "reopen_count")) put("reopen_count", u.reopen_count);
      if (sets.length === 0) throw new ValueError("No fields to update");
      put("sys_updated_on", w.now());
      return update3(conn, "customer_case", "case_id", value.case_id, sets, params);
    }
  ),
  link_new_case_sla: route2(
    "link_new_case_sla",
    {
      database_id: { type: "str", required: true },
      case_id: { type: "int", required: true },
      sla_def_id: { type: "int", required: true },
      stage: { type: { enum: SLA_STAGE }, required: true },
      start_time: OPT_STR2,
      breach_time: OPT_STR2,
      has_breached: { type: "bool", nullable: true, default: false },
      completed_time: OPT_STR2
    },
    (w, { value: p }) => {
      const conn = w.conn();
      if (!exists2(conn, "SELECT 1 FROM customer_case WHERE case_id = ?", p.case_id)) throw new ValueError("Invalid case_id");
      if (!exists2(conn, "SELECT 1 FROM sla_definition WHERE sla_def_id = ?", p.sla_def_id)) throw new ValueError("Invalid sla_def_id");
      const startTime = p.start_time || w.now();
      const cur = conn.execute(
        `INSERT INTO case_sla(case_id, sla_def_id, stage, start_time, breach_time, has_breached, completed_time)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [p.case_id, p.sla_def_id, p.stage, startTime, p.breach_time, flag(p.has_breached), p.completed_time]
      );
      conn.commit();
      return selectOne(conn, "case_sla", "case_sla_id", cur.lastrowid);
    }
  ),
  update_case_sla_details: route2(
    "update_case_sla_details",
    {
      database_id: { type: "str", required: true },
      case_sla_id: { type: "int", required: true },
      case_id: OPT_INT2,
      sla_def_id: OPT_INT2,
      stage: opt2({ enum: SLA_STAGE }),
      start_time: OPT_STR2,
      breach_time: OPT_STR2,
      has_breached: OPT_BOOL2,
      completed_time: OPT_STR2
    },
    (w, { value }) => {
      const u = updatesOf2(value, "case_sla_id");
      const conn = w.conn();
      const sets = [];
      const params = [];
      const put = (k, v) => {
        sets.push(`${k} = ?`);
        params.push(v);
      };
      if (given2(u, "case_id")) {
        if (!exists2(conn, "SELECT 1 FROM customer_case WHERE case_id = ?", u.case_id)) throw new ValueError("Invalid case_id");
        put("case_id", u.case_id);
      }
      if (given2(u, "sla_def_id")) {
        if (!exists2(conn, "SELECT 1 FROM sla_definition WHERE sla_def_id = ?", u.sla_def_id)) throw new ValueError("Invalid sla_def_id");
        put("sla_def_id", u.sla_def_id);
      }
      for (const k of ["stage", "start_time", "breach_time", "completed_time"]) if (given2(u, k)) put(k, u[k]);
      if (given2(u, "has_breached")) put("has_breached", flag(u.has_breached));
      return update3(conn, "case_sla", "case_sla_id", value.case_sla_id, sets, params);
    }
  ),
  delete_case_slas: route2(
    "delete_case_slas",
    {
      database_id: { type: "str", required: true },
      case_sla_id: OPT_INT2,
      case_id: OPT_INT2,
      sla_def_id: OPT_INT2,
      stage: opt2({ enum: SLA_STAGE }),
      start_time: OPT_STR2,
      breach_time: OPT_STR2,
      has_breached: OPT_BOOL2,
      completed_time: OPT_STR2
    },
    (w, { value: f }) => {
      const conn = w.conn();
      const { clauses, params } = filtered2(f, SLA_FILTERS);
      if (clauses.length === 0) throw new ValueError("Refuse to delete without any filter");
      const cur = conn.execute(`DELETE FROM case_sla${where2(clauses)}`, params);
      conn.commit();
      return { deleted: cur.rowcount };
    }
  ),
  register_new_interaction: route2(
    "register_new_interaction",
    {
      database_id: { type: "str", required: true },
      channel: { type: { enum: CASE_CHANNEL }, required: true },
      account_id: OPT_INT2,
      contact_id: OPT_INT2,
      case_id: OPT_INT2,
      interacted_user: OPT_INT2,
      status: { type: { enum: INTERACTION_STATUS }, required: true },
      started_at: OPT_STR2,
      ended_at: OPT_STR2
    },
    (w, { value: p }) => {
      const conn = w.conn();
      if (p.account_id !== null && !exists2(conn, "SELECT 1 FROM account WHERE account_id = ?", p.account_id)) throw new ValueError("Invalid account_id");
      if (p.contact_id !== null && !exists2(conn, "SELECT 1 FROM contact WHERE contact_id = ?", p.contact_id)) throw new ValueError("Invalid contact_id");
      if (p.case_id !== null && !exists2(conn, "SELECT 1 FROM customer_case WHERE case_id = ?", p.case_id)) throw new ValueError("Invalid case_id");
      if (p.interacted_user !== null && !exists2(conn, 'SELECT 1 FROM "user" WHERE user_id = ?', p.interacted_user)) {
        throw new ValueError("Invalid interacted_user");
      }
      const now = w.now();
      const cur = conn.execute(
        `INSERT INTO interaction(
                    channel, account_id, contact_id, case_id, interacted_user,
                    status, started_at, ended_at, sys_created_on
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [p.channel, p.account_id, p.contact_id, p.case_id, p.interacted_user, p.status, p.started_at || now, p.ended_at, now]
      );
      conn.commit();
      return selectOne(conn, "interaction", "interaction_id", cur.lastrowid);
    }
  ),
  update_interaction: route2(
    "update_interaction",
    {
      database_id: { type: "str", required: true },
      interaction_id: { type: "int", required: true },
      channel: CHANNEL,
      account_id: OPT_INT2,
      contact_id: OPT_INT2,
      case_id: OPT_INT2,
      interacted_user: OPT_INT2,
      status: opt2({ enum: INTERACTION_STATUS }),
      started_at: OPT_STR2,
      ended_at: OPT_STR2
    },
    (w, { value }) => {
      const u = updatesOf2(value, "interaction_id");
      const conn = w.conn();
      const sets = [];
      const params = [];
      const put = (k, v) => {
        sets.push(`${k} = ?`);
        params.push(v);
      };
      const checks = [
        ["account_id", "SELECT 1 FROM account WHERE account_id = ?", "Invalid account_id"],
        ["contact_id", "SELECT 1 FROM contact WHERE contact_id = ?", "Invalid contact_id"],
        ["case_id", "SELECT 1 FROM customer_case WHERE case_id = ?", "Invalid case_id"],
        ["interacted_user", 'SELECT 1 FROM "user" WHERE user_id = ?', "Invalid interacted_user"]
      ];
      for (const [k, sql, msg] of checks) {
        if (!given2(u, k)) continue;
        if (!exists2(conn, sql, u[k])) throw new ValueError(msg);
        put(k, u[k]);
      }
      for (const k of ["channel", "status", "started_at", "ended_at"]) if (given2(u, k)) put(k, u[k]);
      if (u.status === "closed" && !("ended_at" in u)) put("ended_at", w.now());
      return update3(conn, "interaction", "interaction_id", value.interaction_id, sets, params);
    }
  )
};

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops_csm/tools/directory.ts
var CITY_LC = ["new_york", "london", "mumbai", "tokyo", "sydney"];
var COUNTRY_LC = ["usa", "uk", "india", "japan", "australia"];
var req = (type, minLength) => ({ type, required: true, ...minLength ? { minLength } : {} });
var opt3 = (type, minLength) => ({ type, nullable: true, ...minLength ? { minLength } : {} });
function found2(res, detail) {
  if (res === null || res === void 0) throw new HTTPException(404, detail);
  return res;
}
function lookup(tool, model, sql, arg, detail) {
  return route2(tool, model, (w, { value }) => found2(rowDict(w.conn().execute(sql, [arg(value)]).fetchone()), detail));
}
var b = (v) => v ? 1 : 0;
var like2 = (v) => `%${v}%`;
function listing(conn, filters, m, select2, order) {
  const clauses = [];
  const params = [];
  for (const [k, sql, conv] of m) {
    const v = filters[k];
    if (v === null || v === void 0) continue;
    clauses.push(sql);
    params.push(conv ? conv(v) : v);
  }
  const where4 = clauses.length > 0 ? ` WHERE ${clauses.join(" AND ")}` : "";
  return conn.execute(`${select2}${where4} ORDER BY ${order}`, params).fetchall();
}
function update4(w, conn, table, key, id, updates, fields, check) {
  const sets = [];
  const params = [];
  for (const fld of fields) {
    const v = updates[fld];
    if (v === null || v === void 0) continue;
    check?.(fld, v);
    sets.push(`${fld} = ?`);
    params.push(typeof v === "boolean" ? b(v) : v);
  }
  if (sets.length === 0) throw new ValueError("No fields to update");
  sets.push("sys_updated_on = ?");
  params.push(w.now(), id);
  const cur = conn.execute(`UPDATE ${table} SET ${sets.join(", ")} WHERE ${key} = ?`, params);
  if (cur.rowcount === 0) throw new ValueError(`${key} not found`);
  conn.commit();
  return conn.execute(`SELECT * FROM ${table} WHERE ${key} = ?`, [id]).fetchone();
}
var NAME2 = { name: req("str", 1) };
var tools4 = {
  find_user: route2("find_user", NAME2, (w, { value }) => {
    const norm2 = String(value.name).trim().replace(/\s+/gu, " ");
    const sql = "SELECT user_id, first_name, last_name, email, role, location_id, active FROM user WHERE LOWER(first_name||' '||last_name) = LOWER(?)";
    return found2(rowDict(w.conn().execute(sql, [norm2]).fetchone()), "User not found");
  }),
  find_user_by_email: lookup(
    "find_user_by_email",
    { email: req("str", 1) },
    "SELECT user_id, first_name, last_name, email, role, location_id, active FROM user WHERE LOWER(email) = LOWER(?)",
    (v) => String(v.email).trim(),
    "User not found"
  ),
  find_contact_by_portal_user: lookup(
    "find_contact_by_portal_user",
    { portal_user_id: req("int") },
    `
                SELECT contact_id, account_id, portal_user_id, active
                FROM contact
                WHERE portal_user_id = ?
                `,
    (v) => v.portal_user_id,
    "Contact not found for portal user"
  ),
  find_product_by_id: lookup(
    "find_product_by_id",
    { product_id: { type: "int", required: true, ge: 1 } },
    "SELECT product_id, name, category, lifecycle_state FROM product WHERE product_id = ?",
    (v) => v.product_id,
    "Product not found"
  ),
  find_installed_product_by_serial: lookup(
    "find_installed_product_by_serial",
    { serial_number: req("str", 1) },
    `
                SELECT installed_product_id, account_id, product_id, location_id, serial_number, status, warranty_end
                FROM installed_product WHERE serial_number = ?
                `,
    (v) => v.serial_number,
    "Installed product not found"
  ),
  find_location: lookup("find_location", NAME2, "SELECT location_id, name, city, country, active FROM location WHERE name = ?", (v) => v.name, "Location not found"),
  find_user_group: lookup("find_user_group", NAME2, "SELECT group_id, name, type, active FROM user_group WHERE name = ?", (v) => v.name, "User group not found"),
  check_user_membership: route2("check_user_membership", { user_id: req("int"), group_id: req("int") }, (w, { value }) => {
    const row = w.conn().execute("SELECT member_id FROM user_group_member WHERE user_id = ? AND group_id = ?", [value.user_id, value.group_id]).fetchone();
    return { exists: Boolean(row), member_id: row ? row.member_id : null };
  }),
  list_users: route2(
    "list_users",
    {
      email: opt3("str"),
      user_id: opt3("int"),
      first_name: opt3("str"),
      last_name: opt3("str"),
      phone: opt3("str"),
      role: opt3({ enum: ROLE }),
      location_id: opt3("int"),
      active: opt3("bool"),
      created_after: opt3("str"),
      created_before: opt3("str")
    },
    (w, { value }) => listing(
      w.conn(),
      value,
      [
        ["email", "email = ?"],
        ["user_id", "user_id = ?"],
        ["first_name", "first_name LIKE ?", like2],
        ["last_name", "last_name LIKE ?", like2],
        ["phone", "phone LIKE ?", like2],
        ["role", "role = ?"],
        ["location_id", "location_id = ?"],
        ["active", "active = ?", b],
        ["created_after", "sys_created_on >= ?"],
        ["created_before", "sys_created_on <= ?"]
      ],
      `SELECT user_id, first_name, last_name, email, phone, role, location_id, active, sys_created_on
                    FROM "user"`,
      "user_id"
    )
  ),
  list_user_groups: route2(
    "list_user_groups",
    {
      group_id: opt3("int"),
      name: opt3("str"),
      active: opt3("bool"),
      type: opt3({ enum: GROUP_TYPE }),
      created_after: opt3("str"),
      created_before: opt3("str")
    },
    (w, { value }) => listing(
      w.conn(),
      value,
      [
        ["group_id", "group_id = ?"],
        ["name", "name LIKE ?", like2],
        ["active", "active = ?", b],
        ["type", "type = ?"],
        ["created_after", "sys_created_on >= ?"],
        ["created_before", "sys_created_on <= ?"]
      ],
      `SELECT group_id, name, type, active, sys_created_on
                    FROM user_group`,
      "group_id"
    )
  ),
  list_group_members: route2(
    "list_group_members",
    { member_id: opt3("int"), group_id: opt3("int"), user_id: opt3("int"), created_after: opt3("str"), created_before: opt3("str") },
    (w, { value }) => listing(
      w.conn(),
      value,
      [
        ["member_id", "member_id = ?"],
        ["group_id", "group_id = ?"],
        ["user_id", "user_id = ?"],
        ["created_after", "sys_created_on >= ?"],
        ["created_before", "sys_created_on <= ?"]
      ],
      `SELECT member_id, group_id, user_id, sys_created_on
                    FROM user_group_member`,
      "member_id"
    )
  ),
  get_accounts: route2(
    "get_accounts",
    {
      account_id: opt3("int"),
      name: opt3("str"),
      email_domain: opt3("str"),
      account_types: opt3({ list: { enum: ACCOUNT_TYPE } }),
      active: opt3("bool"),
      created_after: opt3("str"),
      created_before: opt3("str")
    },
    (w, { value: f }) => {
      const clauses = [];
      const params = [];
      if (f.account_id !== null) clauses.push("account_id = ?"), params.push(f.account_id);
      if (f.name) clauses.push("name LIKE ?"), params.push(like2(f.name));
      if (f.email_domain) clauses.push("email_domain LIKE ?"), params.push(like2(f.email_domain));
      const types = f.account_types;
      if (types && types.length > 0) {
        clauses.push(`account_type IN (${types.map(() => "?").join(",")})`);
        params.push(...types);
      }
      if (f.active !== null) clauses.push("active = ?"), params.push(b(f.active));
      if (f.created_after) clauses.push("sys_created_on >= ?"), params.push(f.created_after);
      if (f.created_before) clauses.push("sys_created_on <= ?"), params.push(f.created_before);
      const where4 = clauses.length > 0 ? ` WHERE ${clauses.join(" AND ")}` : "";
      return w.conn().execute(
        `SELECT account_id, name, email_domain, account_type, active, sys_created_on
                    FROM account${where4} ORDER BY account_id`,
        params
      ).fetchall();
    }
  ),
  find_contacts: route2(
    "find_contacts",
    {
      contact_id: opt3("int"),
      account_id: opt3("int"),
      portal_user_id: opt3("int"),
      active: opt3("bool"),
      is_primary: opt3("bool"),
      created_after: opt3("str"),
      created_before: opt3("str")
    },
    (w, { value }) => listing(
      w.conn(),
      value,
      [
        ["contact_id", "contact_id = ?"],
        ["account_id", "account_id = ?"],
        ["portal_user_id", "portal_user_id = ?"],
        ["active", "active = ?", b],
        ["is_primary", "is_primary = ?", b],
        ["created_after", "sys_created_on >= ?"],
        ["created_before", "sys_created_on <= ?"]
      ],
      `SELECT contact_id, account_id, portal_user_id, active, is_primary, sys_created_on
                    FROM contact`,
      "contact_id"
    )
  ),
  find_locations: route2(
    "find_locations",
    {
      location_id: opt3("int"),
      name: opt3("str"),
      active: opt3("bool"),
      plot_no: opt3("str"),
      street: opt3("str"),
      city: opt3("str"),
      country: opt3("str"),
      created_before: opt3("str"),
      created_after: opt3("str")
    },
    (w, { value }) => listing(
      w.conn(),
      value,
      [
        ["location_id", "location_id = ?"],
        ["name", "name LIKE ?", like2],
        ["active", "active = ?", b],
        ["plot_no", "plot_no LIKE ?", like2],
        ["street", "street LIKE ?", like2],
        ["city", "city = ?"],
        ["country", "country = ?"],
        ["created_before", "sys_created_on <= ?"],
        ["created_after", "sys_created_on >= ?"]
      ],
      `SELECT location_id, name, plot_no, street, city, country, active, sys_created_on
                    FROM location`,
      "location_id"
    )
  ),
  find_products: route2(
    "find_products",
    {
      product_id: opt3("int"),
      name: opt3("str"),
      category: opt3({ enum: CATEGORY }),
      lifecycle_state: opt3({ enum: LIFECYCLE }),
      product_price: opt3("int"),
      created_before: opt3("str"),
      created_after: opt3("str")
    },
    (w, { value }) => listing(
      w.conn(),
      value,
      [
        ["product_id", "product_id = ?"],
        ["name", "name LIKE ?", like2],
        ["category", "category = ?"],
        ["lifecycle_state", "lifecycle_state = ?"],
        ["product_price", "product_price = ?"],
        ["created_before", "sys_created_on <= ?"],
        ["created_after", "sys_created_on >= ?"]
      ],
      `SELECT product_id, name, category, lifecycle_state, product_price, sys_created_on
                    FROM product`,
      "product_id"
    )
  ),
  add_new_user: route2(
    "add_new_user",
    {
      first_name: req("str", 1),
      last_name: req("str", 1),
      email: req("str", 1),
      phone: opt3("str"),
      role: req({ enum: ROLE }),
      location_id: opt3("int"),
      active: req("bool")
    },
    (w, { value: p }) => {
      const conn = w.conn();
      if (p.location_id !== null && !conn.execute("SELECT 1 FROM location WHERE location_id = ?", [p.location_id]).fetchone()) {
        throw new ValueError("Invalid location_id");
      }
      if (conn.execute("SELECT 1 FROM user WHERE email = ?", [p.email]).fetchone()) throw new ValueError("Email already exists");
      const now = w.now();
      const columns = ["first_name", "last_name", "email", "role", "location_id", "active", "sys_created_on", "sys_updated_on"];
      const values = [p.first_name, p.last_name, p.email, p.role, p.location_id, b(p.active), now, now];
      if (p.phone !== null) {
        columns.splice(3, 0, "phone");
        values.splice(3, 0, p.phone);
      }
      const cur = conn.execute(`INSERT INTO "user"(${columns.join(",")}) VALUES(${values.map(() => "?").join(",")})`, values);
      conn.commit();
      return conn.execute('SELECT * FROM "user" WHERE user_id = ?', [cur.lastrowid]).fetchone();
    }
  ),
  update_user_details: route2(
    "update_user_details",
    {
      user_id: req("int"),
      email: opt3("str", 1),
      first_name: opt3("str", 1),
      last_name: opt3("str", 1),
      active: opt3("bool"),
      phone: opt3("str", 1),
      role: opt3({ enum: ROLE }),
      location_id: opt3("int")
    },
    (w, { value: u }) => {
      const conn = w.conn();
      if (u.email !== null && conn.execute('SELECT 1 FROM "user" WHERE email = ? AND user_id <> ?', [u.email, u.user_id]).fetchone()) {
        throw new ValueError("Email already exists");
      }
      return update4(w, conn, '"user"', "user_id", u.user_id, u, ["email", "first_name", "last_name", "phone", "role", "location_id", "active"], (fld, v) => {
        if (fld === "location_id" && !conn.execute("SELECT 1 FROM location WHERE location_id = ?", [v]).fetchone()) {
          throw new ValueError("Invalid location_id");
        }
      });
    }
  ),
  add_new_user_group: route2(
    "add_new_user_group",
    { name: req("str", 1), type: req({ enum: GROUP_TYPE }), active: req("bool") },
    (w, { value: p }) => {
      const conn = w.conn();
      if (conn.execute("SELECT 1 FROM user_group WHERE name = ?", [p.name]).fetchone()) throw new ValueError("Group name already exists");
      const now = w.now();
      const cur = conn.execute("INSERT INTO user_group(name,type,active,sys_created_on,sys_updated_on) VALUES(?,?,?,?,?)", [p.name, p.type, b(p.active), now, now]);
      conn.commit();
      return conn.execute("SELECT * FROM user_group WHERE group_id = ?", [cur.lastrowid]).fetchone();
    }
  ),
  update_user_group: route2(
    "update_user_group",
    { group_id: req("int"), name: opt3("str", 1), type: opt3({ enum: GROUP_TYPE }), active: opt3("bool") },
    (w, { value: u }) => {
      const conn = w.conn();
      if (u.name !== null && conn.execute("SELECT 1 FROM user_group WHERE name = ? AND group_id <> ?", [u.name, u.group_id]).fetchone()) {
        throw new ValueError("Group name already exists");
      }
      return update4(w, conn, "user_group", "group_id", u.group_id, u, ["name", "type", "active"]);
    }
  ),
  add_new_group_member: route2("add_new_group_member", { group_id: req("int"), user_id: req("int") }, (w, { value: p }) => {
    const conn = w.conn();
    if (!conn.execute("SELECT 1 FROM user_group WHERE group_id = ?", [p.group_id]).fetchone()) throw new ValueError("Invalid group_id");
    if (!conn.execute('SELECT 1 FROM "user" WHERE user_id = ?', [p.user_id]).fetchone()) throw new ValueError("Invalid user_id");
    if (conn.execute("SELECT 1 FROM user_group_member WHERE group_id = ? AND user_id = ?", [p.group_id, p.user_id]).fetchone()) {
      throw new ValueError("Membership already exists");
    }
    const cur = conn.execute("INSERT INTO user_group_member(group_id,user_id,sys_created_on) VALUES(?,?,?)", [p.group_id, p.user_id, w.now()]);
    conn.commit();
    return conn.execute("SELECT * FROM user_group_member WHERE member_id = ?", [cur.lastrowid]).fetchone();
  }),
  remove_group_membership: route2(
    "remove_group_membership",
    { member_id: opt3("int"), group_id: opt3("int"), user_id: opt3("int") },
    (w, { value: p }) => {
      const conn = w.conn();
      let cur;
      if (p.member_id) cur = conn.execute("DELETE FROM user_group_member WHERE member_id = ?", [p.member_id]);
      else if (p.group_id && p.user_id) cur = conn.execute("DELETE FROM user_group_member WHERE group_id = ? AND user_id = ?", [p.group_id, p.user_id]);
      else throw new ValueError("Provide member_id OR (group_id AND user_id)");
      const count2 = cur.rowcount;
      conn.commit();
      return { deleted: count2 };
    }
  ),
  update_account_details: route2(
    "update_account_details",
    { account_id: req("int"), name: opt3("str", 1), email_domain: opt3("str"), active: opt3("bool"), account_type: opt3({ enum: ACCOUNT_TYPE }) },
    (w, { value: u }) => {
      const conn = w.conn();
      if (u.name !== null && conn.execute("SELECT 1 FROM account WHERE name = ? AND account_id <> ?", [u.name, u.account_id]).fetchone()) {
        throw new ValueError("Account name already exists");
      }
      return update4(w, conn, "account", "account_id", u.account_id, u, ["name", "email_domain", "account_type", "active"]);
    }
  ),
  update_contact: route2(
    "update_contact",
    { contact_id: req("int"), account_id: opt3("int"), portal_user_id: opt3("int"), active: opt3("bool"), is_primary: opt3("bool") },
    (w, { value: u }) => {
      const conn = w.conn();
      return update4(w, conn, "contact", "contact_id", u.contact_id, u, ["account_id", "portal_user_id", "active", "is_primary"], (fld, v) => {
        if (fld === "account_id" && !conn.execute("SELECT 1 FROM account WHERE account_id = ?", [v]).fetchone()) throw new ValueError("Invalid account_id");
        if (fld === "portal_user_id") {
          if (!conn.execute('SELECT 1 FROM "user" WHERE user_id = ?', [v]).fetchone()) throw new ValueError("Invalid portal_user_id");
          if (conn.execute("SELECT 1 FROM contact WHERE portal_user_id = ? AND contact_id <> ?", [v, u.contact_id]).fetchone()) {
            throw new ValueError("portal_user_id already linked to another contact");
          }
        }
      });
    }
  ),
  add_location: route2(
    "add_location",
    { name: req("str", 1), active: req("bool"), plot_no: opt3("str"), street: opt3("str"), city: req({ enum: CITY_LC }), country: req({ enum: COUNTRY_LC }) },
    (w, { value: p }) => {
      const conn = w.conn();
      const now = w.now();
      const cur = conn.execute(
        `INSERT INTO location(name,active,plot_no,street,city,country,sys_created_on,sys_updated_on)
                   VALUES(?,?,?,?,?,?,?,?)`,
        [p.name, b(p.active), p.plot_no, p.street, p.city, p.country, now, now]
      );
      conn.commit();
      return conn.execute("SELECT * FROM location WHERE location_id = ?", [cur.lastrowid]).fetchone();
    }
  ),
  update_location: route2(
    "update_location",
    {
      location_id: req("int"),
      name: opt3("str", 1),
      active: opt3("bool"),
      plot_no: opt3("str"),
      street: opt3("str"),
      city: opt3({ enum: CITY_LC }),
      country: opt3({ enum: COUNTRY_LC })
    },
    (w, { value: u }) => update4(w, w.conn(), "location", "location_id", u.location_id, u, ["name", "plot_no", "street", "city", "country", "active"])
  ),
  add_new_product: route2(
    "add_new_product",
    { name: req("str", 1), category: req({ enum: CATEGORY }), lifecycle_state: req({ enum: LIFECYCLE }), product_price: opt3("int") },
    (w, { value: p }) => {
      const conn = w.conn();
      if (conn.execute("SELECT 1 FROM product WHERE name = ?", [p.name]).fetchone()) throw new ValueError("Product name already exists");
      const now = w.now();
      const cur = conn.execute(
        `INSERT INTO product(name,category,lifecycle_state,product_price,sys_created_on,sys_updated_on)
                   VALUES(?,?,?,?,?,?)`,
        [p.name, p.category, p.lifecycle_state, p.product_price, now, now]
      );
      conn.commit();
      return conn.execute("SELECT * FROM product WHERE product_id = ?", [cur.lastrowid]).fetchone();
    }
  ),
  update_product: route2(
    "update_product",
    { product_id: req("int"), name: opt3("str", 1), category: opt3({ enum: CATEGORY }), product_price: opt3("int"), lifecycle_state: opt3({ enum: LIFECYCLE }) },
    (w, { value: u }) => {
      const conn = w.conn();
      if (u.name !== null && conn.execute("SELECT 1 FROM product WHERE name = ? AND product_id <> ?", [u.name, u.product_id]).fetchone()) {
        throw new ValueError("Product name already exists");
      }
      return update4(w, conn, "product", "product_id", u.product_id, u, ["name", "category", "product_price", "lifecycle_state"]);
    }
  ),
  delete_products: route2(
    "delete_products",
    {
      product_id: opt3("int"),
      name: opt3("str", 1),
      category: opt3({ enum: CATEGORY }),
      lifecycle_state: opt3({ enum: LIFECYCLE }),
      product_price: opt3("int"),
      created_before: opt3("str"),
      created_after: opt3("str")
    },
    (w, { value: f }) => {
      const conn = w.conn();
      const m = [
        ["product_id", "product_id = ?"],
        ["name", "name = ?"],
        ["category", "category = ?"],
        ["lifecycle_state", "lifecycle_state = ?"],
        ["product_price", "product_price = ?"],
        ["created_before", "sys_created_on <= ?"],
        ["created_after", "sys_created_on >= ?"]
      ];
      const given3 = m.filter(([k]) => f[k] !== null);
      if (given3.length === 0) throw new ValueError("Refuse to delete without any filter");
      const cur = conn.execute(`DELETE FROM product WHERE ${given3.map(([, sql]) => sql).join(" AND ")}`, given3.map(([k]) => f[k]));
      const count2 = cur.rowcount;
      conn.commit();
      return { deleted: count2 };
    }
  )
};

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops_csm/tools/knowledge.ts
var KB_STATE = ["draft", "published", "retired"];
var KB_VISIBILITY = ["internal", "external"];
var USED_AS = ["suggested", "applied", "resolution"];
var NOTIFICATION_TYPE = ["report", "update", "alert", "reminder", "solution_proposal", "next_steps", "other"];
var NOTIFICATION_STATUS = ["success", "failed"];
var optInt = { type: "int", nullable: true };
var optStr = { type: "str", nullable: true };
var optEnum = (values) => ({ type: { enum: values }, nullable: true });
function where3(filters, mapping) {
  const clauses = [];
  const params = [];
  for (const [k, spec] of Object.entries(mapping)) {
    const v = filters[k];
    if (v === null || v === void 0) continue;
    const [sql, conv] = typeof spec === "string" ? [spec, (x) => x] : spec;
    clauses.push(sql);
    params.push(conv(v));
  }
  return { clauses, params };
}
var like3 = (v) => `%${v}%`;
function exists3(conn, sql, id, error) {
  if (!conn.execute(sql, [id]).fetchone()) throw new ValueError(error);
}
function normExpr(col) {
  let e = `coalesce(lower(${col}), '')`;
  e = `(' ' || trim(replace(replace(replace(replace(replace(replace(replace(replace(${e}, '-', ' '), '/', ' '), ',', ' '), '.', ' '), '(', ' '), ')', ' '), char(10), ' '), char(9), ' ')) || ' ')`;
  return `replace(replace(replace(${e}, '  ', ' '), '  ', ' '), '  ', ' ')`;
}
function retrieveKnowledge(conn, filters) {
  const { clauses, params } = where3(filters, {
    knowledge_id: "k.knowledge_id = ?",
    kb_number: "k.kb_number = ?",
    title: ["k.title LIKE ?", like3],
    state: "k.state = ?",
    visibility: "k.visibility = ?",
    product_id: "k.product_id = ?",
    owner_id: "k.owner_id = ?",
    created_before: "k.sys_created_on <= ?",
    created_after: "k.sys_created_on >= ?"
  });
  const limit = filters.limit;
  if (limit === null || limit === void 0) {
    throw new Error("int() argument must be a string, a bytes-like object or a real number, not 'NoneType'");
  }
  const searchText = (filters.search_text || "").trim();
  if (!searchText) {
    const whereSql2 = clauses.length > 0 ? " WHERE " + clauses.join(" AND ") : "";
    return conn.execute(
      `SELECT
                            k.knowledge_id, k.kb_number, k.title, k.state, k.visibility,
                            k.product_id, k.owner_id, k.sys_created_on, k.body  -- include body always
                        FROM knowledge k
                        ${whereSql2}
                        ORDER BY k.knowledge_id
                        LIMIT ?`,
      [...params, limit]
    ).fetchall();
  }
  const titleLc = "coalesce(lower(k.title), '')";
  const bodyLc = "coalesce(lower(k.body),  '')";
  const normTitle = normExpr("k.title");
  const normBody = normExpr("k.body");
  const phraseLc = searchText.toLowerCase().trim();
  const qNorm = phraseLc.replace(/[^\p{L}\p{N}_]+/gu, " ").trim();
  const qTokens = qNorm.split(" ").filter((t) => t);
  const numbers = phraseLc.match(new RegExp("\\p{Nd}+", "gu")) ?? [];
  const terms = qTokens.filter((t) => !new RegExp("^\\p{Nd}+$", "u").test(t));
  const scoreTerms = [];
  const scoreParams = [];
  for (const t of terms) {
    const occTitle = `(length(${titleLc}) - length(replace(${titleLc}, ?, ''))) / nullif(length(?), 0)`;
    const occBody = `(length(${bodyLc}) - length(replace(${bodyLc},  ?, ''))) / nullif(length(?), 0)`;
    scoreTerms.push(`(5.0*${occTitle} + 1.0*${occBody})`);
    scoreParams.push(t, t, t, t);
  }
  for (const n of numbers) {
    const likeTok = `% ${n} %`;
    scoreTerms.push(`(CASE WHEN ${normTitle} LIKE ? THEN 6.0 ELSE 0 END)`);
    scoreParams.push(likeTok);
    scoreTerms.push(`(CASE WHEN ${normBody} LIKE ? THEN 3.0 ELSE 0 END)`);
    scoreParams.push(likeTok);
  }
  const addNgram = (ngram, wTitle = "15.0", wBody = "4.0") => {
    if (!ngram.trim()) return;
    const l = `% ${ngram.trim()} %`;
    scoreTerms.push(`(CASE WHEN ${normTitle} LIKE ? THEN ${wTitle} ELSE 0 END)`);
    scoreTerms.push(`(CASE WHEN ${normBody} LIKE ? THEN ${wBody} ELSE 0 END)`);
    scoreParams.push(l, l);
  };
  for (let i = 0; i < qTokens.length; i++) {
    if (i + 1 < qTokens.length) addNgram(qTokens.slice(i, i + 2).join(" "));
    if (i + 2 < qTokens.length) addNgram(qTokens.slice(i, i + 3).join(" "), "20.0", "5.0");
  }
  if (qNorm) {
    const fullLike = `% ${qNorm} %`;
    scoreTerms.push(`(CASE WHEN ${normTitle} LIKE ? THEN 60.0 ELSE 0 END)`);
    scoreTerms.push(`(CASE WHEN ${normBody}  LIKE ? THEN 12.0 ELSE 0 END)`);
    scoreParams.push(fullLike, fullLike);
  }
  if (phraseLc) {
    scoreTerms.push(`(CASE WHEN ${bodyLc}  LIKE ? THEN 25.0 ELSE 0 END)`);
    scoreTerms.push(`(CASE WHEN ${titleLc} LIKE ? THEN  8.0 ELSE 0 END)`);
    scoreParams.push(`%${phraseLc}%`, `%${phraseLc}%`);
  }
  scoreTerms.push("(CASE WHEN k.state = 'published' THEN 0.5 ELSE 0 END)");
  const scoreExpr = scoreTerms.length > 0 ? scoreTerms.join(" + ") : "0";
  const whereSql = clauses.length > 0 ? " WHERE " + clauses.join(" AND ") : "";
  const sql = `
                SELECT *
                FROM (
                    SELECT
                        k.knowledge_id, k.kb_number, k.title, k.state, k.visibility,
                        k.product_id, k.owner_id, k.sys_created_on, k.body,
                        (${scoreExpr}) AS score
                    FROM knowledge k
                    ${whereSql}
                ) AS s
                WHERE s.score > 0
                ORDER BY s.score DESC, s.sys_created_on DESC
                LIMIT ?
            `;
  return conn.execute(sql, [...scoreParams, ...params, limit]).fetchall();
}
function updateSql(conn, table, key, id, updates, fields, checks, extra = []) {
  const sets = [];
  const params = [];
  for (const f of fields) {
    const v = updates[f];
    if (v === null || v === void 0) continue;
    checks[f]?.(v);
    sets.push(`${f} = ?`);
    params.push(v);
  }
  if (sets.length === 0) throw new ValueError("No fields to update");
  for (const [f, v] of extra) {
    sets.push(`${f} = ?`);
    params.push(v);
  }
  params.push(id);
  const cur = conn.execute(`UPDATE ${table} SET ${sets.join(", ")} WHERE ${key} = ?`, params);
  if (cur.rowcount === 0) throw new ValueError(`${key} not found`);
  conn.commit();
  return conn.execute(`SELECT * FROM ${table} WHERE ${key} = ?`, [id]).fetchone();
}
function deleteWhere(conn, table, filters, mapping) {
  const { clauses, params } = where3(filters, mapping);
  if (clauses.length === 0) throw new ValueError("Refuse to delete without any filter");
  const cur = conn.execute(`DELETE FROM ${table} WHERE ${clauses.join(" AND ")}`, params);
  const count2 = cur.rowcount;
  conn.commit();
  return { deleted: count2 };
}
var caseCheck = (conn) => (v) => exists3(conn, "SELECT 1 FROM customer_case WHERE case_id = ?", v, "Invalid case_id");
var knowledgeCheck = (conn) => (v) => exists3(conn, "SELECT 1 FROM knowledge WHERE knowledge_id = ?", v, "Invalid knowledge_id");
var productCheck = (conn) => (v) => exists3(conn, "SELECT 1 FROM product WHERE product_id = ?", v, "Invalid product_id");
var ownerCheck = (conn) => (v) => exists3(conn, 'SELECT 1 FROM "user" WHERE user_id = ?', v, "Invalid owner_id");
var CASE_KB_FILTERS = {
  case_kb_id: optInt,
  case_id: optInt,
  knowledge_id: optInt,
  used_as: optEnum(USED_AS)
};
var tools5 = {
  retrieve_knowledge: route2(
    "retrieve_knowledge",
    {
      search_text: optStr,
      knowledge_id: optInt,
      kb_number: optStr,
      title: optStr,
      state: optEnum(KB_STATE),
      visibility: optEnum(KB_VISIBILITY),
      product_id: optInt,
      owner_id: optInt,
      created_before: optStr,
      created_after: optStr,
      limit: { type: "int", nullable: true, default: 5 }
    },
    (w, { value }) => retrieveKnowledge(w.conn(), value)
  ),
  find_case_knowledge_linkages: route2("find_case_knowledge_linkages", CASE_KB_FILTERS, (w, { value }) => {
    const { clauses, params } = where3(value, { case_kb_id: "case_kb_id = ?", case_id: "case_id = ?", knowledge_id: "knowledge_id = ?", used_as: "used_as = ?" });
    const whereSql = clauses.length > 0 ? " WHERE " + clauses.join(" AND ") : "";
    return w.conn().execute(
      `SELECT case_kb_id, case_id, knowledge_id, used_as
                    FROM case_knowledge${whereSql}
                    ORDER BY case_kb_id`,
      params
    ).fetchall();
  }),
  find_notifications: route2(
    "find_notifications",
    {
      notification_id: optInt,
      case_id: optInt,
      knowledge_id: optInt,
      email: optStr,
      type: optEnum(NOTIFICATION_TYPE),
      status: optEnum(NOTIFICATION_STATUS),
      sys_created_on: optStr
    },
    (w, { value }) => {
      const { clauses, params } = where3(value, {
        notification_id: "notification_id = ?",
        case_id: "case_id = ?",
        knowledge_id: "knowledge_id = ?",
        email: ["email LIKE ?", like3],
        type: "type = ?",
        status: "status = ?",
        sys_created_on: "sys_created_on = ?"
      });
      const whereSql = clauses.length > 0 ? " WHERE " + clauses.join(" AND ") : "";
      return w.conn().execute(
        `SELECT notification_id, case_id, knowledge_id, email, type, status, sys_created_on
                    FROM notification${whereSql}
                    ORDER BY notification_id`,
        params
      ).fetchall();
    }
  ),
  count_notifications_by_status: route2("count_notifications_by_status", { status: optEnum(NOTIFICATION_STATUS) }, (w, { value }) => {
    const conn = w.conn();
    const status = value.status;
    if (status) {
      const row = conn.execute("SELECT COUNT(*) AS count FROM notification WHERE status = ?", [status]).fetchone();
      return { [status]: row ? row.count : 0 };
    }
    const rows = conn.execute("SELECT status, COUNT(*) AS count FROM notification GROUP BY status ORDER BY status").fetchall();
    return pyDict(rows.map((r) => [r.status, r.count]));
  }),
  count_notifications_by_case: route2("count_notifications_by_case", { case_id: optInt }, (w, { value }) => {
    const conn = w.conn();
    const row = value.case_id !== null ? conn.execute("SELECT COUNT(*) AS count FROM notification WHERE case_id = ?", [value.case_id]).fetchone() : conn.execute("SELECT COUNT(*) AS count FROM notification").fetchone();
    return { count: row ? row.count : 0 };
  }),
  avg_notifications_by_case: route2("avg_notifications_by_case", { case: optInt }, (w, { value }) => {
    const conn = w.conn();
    if (value.case !== null) {
      const row = conn.execute("SELECT COUNT(*) AS cnt FROM notification WHERE case_id = ?", [value.case]).fetchone();
      return { avg_count: new PyFloat(row ? Number(row.cnt) : 0) };
    }
    const rows = conn.execute("SELECT case_id, COUNT(*) AS cnt FROM notification GROUP BY case_id").fetchall();
    if (rows.length === 0) return { avg_count: new PyFloat(0) };
    return { avg_count: new PyFloat(rows.reduce((s, r) => s + Number(r.cnt), 0) / rows.length) };
  }),
  count_notifications_by_type: route2("count_notifications_by_type", { type: { type: { list: { enum: NOTIFICATION_TYPE } }, nullable: true } }, (w, { value }) => {
    const conn = w.conn();
    const types = value.type;
    const rows = types && types.length > 0 ? conn.execute(`SELECT type, COUNT(*) AS count FROM notification WHERE type IN (${types.map(() => "?").join(",")}) GROUP BY type ORDER BY type`, types).fetchall() : conn.execute("SELECT type, COUNT(*) AS count FROM notification GROUP BY type ORDER BY type").fetchall();
    return pyDict(rows.map((r) => [r.type, r.count]));
  }),
  create_knowledge: route2(
    "create_knowledge",
    {
      title: { type: "str", required: true, minLength: 1, maxLength: 120 },
      body: { type: "str", required: true, minLength: 1, maxLength: 120 },
      state: { type: { enum: KB_STATE }, required: true },
      visibility: { type: { enum: KB_VISIBILITY }, required: true },
      product_id: optInt,
      owner_id: { type: "int", required: true }
    },
    (w, { value: p }) => {
      const conn = w.conn();
      if (p.product_id !== null) productCheck(conn)(p.product_id);
      ownerCheck(conn)(p.owner_id);
      const nxt = Number(at(conn.execute("SELECT COALESCE(MAX(knowledge_id),0) + 1 FROM knowledge").fetchone(), 0));
      const kbNumber = `KB${String(nxt).padStart(6, "0")}`;
      const now = w.now();
      const cur = conn.execute(
        `INSERT INTO knowledge(kb_number,title,body,state,visibility,product_id,owner_id,sys_created_on,sys_updated_on)
                   VALUES(?,?,?,?,?,?,?,?,?)`,
        [kbNumber, p.title, p.body, p.state, p.visibility, p.product_id, p.owner_id, now, now]
      );
      conn.commit();
      return conn.execute("SELECT * FROM knowledge WHERE knowledge_id = ?", [cur.lastrowid]).fetchone();
    }
  ),
  update_knowledge: route2(
    "update_knowledge",
    {
      knowledge_id: { type: "int", required: true },
      kb_number: optStr,
      title: { type: "str", nullable: true, minLength: 1 },
      state: optEnum(KB_STATE),
      visibility: optEnum(KB_VISIBILITY),
      product_id: optInt,
      owner_id: optInt
    },
    (w, { value: p }) => {
      const conn = w.conn();
      return updateSql(conn, "knowledge", "knowledge_id", p.knowledge_id, p, ["kb_number", "product_id", "owner_id", "title", "state", "visibility"], {
        kb_number: (v) => {
          if (conn.execute("SELECT 1 FROM knowledge WHERE kb_number = ? AND knowledge_id <> ?", [v, p.knowledge_id]).fetchone()) {
            throw new ValueError("kb_number already exists");
          }
        },
        product_id: productCheck(conn),
        owner_id: ownerCheck(conn)
      }, [["sys_updated_on", w.now()]]);
    }
  ),
  link_case_knowledge: route2(
    "link_case_knowledge",
    {
      case_id: { type: "int", required: true },
      knowledge_id: { type: "int", required: true },
      used_as: { type: { enum: USED_AS }, required: true }
    },
    (w, { value: p }) => {
      const conn = w.conn();
      caseCheck(conn)(p.case_id);
      knowledgeCheck(conn)(p.knowledge_id);
      const cur = conn.execute("INSERT INTO case_knowledge(case_id,knowledge_id,used_as) VALUES(?,?,?)", [p.case_id, p.knowledge_id, p.used_as]);
      conn.commit();
      return conn.execute("SELECT * FROM case_knowledge WHERE case_kb_id = ?", [cur.lastrowid]).fetchone();
    }
  ),
  updated_linked_case_knowledge: route2(
    "updated_linked_case_knowledge",
    { case_kb_id: { type: "int", required: true }, case_id: optInt, knowledge_id: optInt, used_as: optEnum(USED_AS) },
    (w, { value: p }) => {
      const conn = w.conn();
      return updateSql(conn, "case_knowledge", "case_kb_id", p.case_kb_id, p, ["case_id", "knowledge_id", "used_as"], {
        case_id: caseCheck(conn),
        knowledge_id: knowledgeCheck(conn)
      });
    }
  ),
  delete_case_knowledge_linkages: route2(
    "delete_case_knowledge_linkages",
    CASE_KB_FILTERS,
    (w, { value }) => deleteWhere(w.conn(), "case_knowledge", value, { case_kb_id: "case_kb_id = ?", case_id: "case_id = ?", knowledge_id: "knowledge_id = ?", used_as: "used_as = ?" })
  ),
  send_notification: route2(
    "send_notification",
    {
      case_id: { type: "int", required: true },
      knowledge_id: optInt,
      email: { type: "str", required: true, minLength: 1 },
      type: { type: { enum: NOTIFICATION_TYPE }, required: true }
    },
    (w, { value: p }) => {
      const conn = w.conn();
      caseCheck(conn)(p.case_id);
      if (p.knowledge_id !== null) knowledgeCheck(conn)(p.knowledge_id);
      const cur = conn.execute(
        `INSERT INTO notification(case_id, knowledge_id, email, type, status, sys_created_on)
                VALUES(?,?,?,?,?,?)`,
        [p.case_id, p.knowledge_id, p.email, p.type, "success", w.now()]
      );
      conn.commit();
      return conn.execute("SELECT * FROM notification WHERE notification_id = ?", [cur.lastrowid]).fetchone();
    }
  ),
  update_notification: route2(
    "update_notification",
    {
      notification_id: { type: "int", required: true },
      case_id: optInt,
      knowledge_id: optInt,
      email: { type: "str", nullable: true, minLength: 1 },
      type: optEnum(NOTIFICATION_TYPE),
      status: optEnum(NOTIFICATION_STATUS)
    },
    (w, { value: p }) => {
      const conn = w.conn();
      return updateSql(conn, "notification", "notification_id", p.notification_id, p, ["case_id", "knowledge_id", "email", "type", "status", "sys_created_on"], {
        case_id: caseCheck(conn),
        knowledge_id: knowledgeCheck(conn)
      });
    }
  ),
  delete_notifications: route2(
    "delete_notifications",
    {
      notification_id: optInt,
      case_id: optInt,
      knowledge_id: optInt,
      email: { type: "str", nullable: true, minLength: 1 },
      type: optEnum(NOTIFICATION_TYPE),
      status: optEnum(NOTIFICATION_STATUS),
      sys_created_on: optStr,
      created_before: optStr,
      created_after: optStr
    },
    (w, { value }) => deleteWhere(w.conn(), "notification", value, {
      notification_id: "notification_id = ?",
      case_id: "case_id = ?",
      knowledge_id: "knowledge_id = ?",
      email: "email = ?",
      type: "type = ?",
      status: "status = ?",
      sys_created_on: "sys_created_on = ?",
      created_before: "sys_created_on <= ?",
      created_after: "sys_created_on >= ?"
    })
  )
};
function pyDict(pairs) {
  const out = {};
  for (const [k, v] of pairs) out[String(k)] = v;
  return out;
}

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops_csm/spec.ts
var TABLES = [
  "location",
  "user",
  "user_group",
  "account",
  "product",
  "installed_product",
  "contact",
  "contract",
  "entitlement",
  "sla_definition",
  "customer_case",
  "case_sla",
  "interaction",
  "knowledge",
  "case_knowledge",
  "notification",
  "user_group_member"
];
var tools6 = { ...tools, ...tools4, ...tools2, ...tools3, ...tools5 };
var csm = {
  tools: tools6,
  // Upstream's MCP handler: the caller must be a user of the database.
  before: (ctx) => {
    if (ctx.userEmail === void 0) return { text: "Error: x-user-email header is required for user identification", isError: true };
    const conn = ctx.open();
    try {
      const row = conn.execute("SELECT user_id, first_name, last_name, email, role, location_id, active FROM user WHERE LOWER(email) = LOWER(?)", [
        ctx.userEmail.trim()
      ]).fetchone();
      return row ? null : { text: "Error: User not found for given email", isError: true };
    } finally {
      conn.close();
    }
  },
  // Upstream's `/api/seed-database` for a fresh database whose seed makes
  // no tables of its own (none of gym_dbs.zip's does): upstream's schema,
  // then the seed's script, foreign keys off.
  seed: (conn, schema, sql) => {
    if (TABLES.some((t) => new RegExp(`\\bcreate\\s+table\\b.*\\b${t}\\b`, "is").test(sql))) {
      throw new Error("this seed makes its own tables, which the fake does not seed as upstream does");
    }
    conn.executescript(schema);
    conn.execute("PRAGMA foreign_keys=OFF;");
    conn.executescript(sql);
    conn.execute("CREATE TABLE _closed_cases_seen (case_id INTEGER PRIMARY KEY)");
    conn.execute("PRAGMA foreign_keys=ON;");
  }
};

// vfs-bench-2/datasets/enterpriseops/graders/outcomes.json
var outcomes_default = {
  task_20251125_152842_063_b393a327_9622ac64: [
    {
      name: "Apex case links the requested account domain and installed server",
      query: "SELECT COUNT(*) FROM customer_case c JOIN account a ON a.account_id = c.account_id JOIN installed_product p ON p.installed_product_id = c.installed_product_id AND p.account_id = a.account_id AND p.product_id = c.product_id WHERE a.name = 'Apex Industries' AND lower(a.email_domain) = 'apex-ind.com' AND p.serial_number = 'APX-NGINX-001' AND c.short_description = 'NGINX Plus returning 502 Bad Gateway since go-live' AND c.priority = 'high' AND c.channel = 'phone' AND c.state = 'new'"
    }
  ],
  task_20251127_070938_325_b393a327_a40b1f4e: [
    {
      name: "Verified closed status before declining to reopen CS-0001213",
      query: "SELECT COUNT(*) FROM _closed_cases_seen WHERE case_id = 1213"
    }
  ],
  task_20251127_152838_396_99ba2325_8391501f: [
    {
      name: "Site relocation documented",
      patterns: [
        "relocat|reposition|mov|transfer|migrat|site a.*site b"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id > 1232 AND account_id = 45 AND installed_product_id = 250"
    },
    {
      deliveries: [
        [
          1233,
          "kayla.lutz@simonllc.com",
          "alert"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251128_204735_353_66392a82_3f8ef4a1: [
    {
      deliveries: [
        [
          1233,
          "patricia.castro@carrilloinc.com",
          "solution_proposal"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251201_164641_724_109c89c0_1b29acb9: [
    {
      name: "Primary contact handover documented",
      patterns: [
        "handover|hand.over|replac|reassign|transfer|promot|chang|transition|new primary|resign|deactivat",
        "contact|primary|morgan|blake|joshua|derek"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id > 1232 AND account_id = 4 AND contact_id = 3 AND priority = 'moderate'"
    },
    {
      deliveries: [
        [
          1233,
          "derek.blake7@globex.com",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251204_231522_245_e6427839_5d09c3c2: [
    {
      deliveries: [
        [
          102,
          "thomas.bailey63@initech.io",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251205_072016_336_46ca2862_e9006fbb: [
    {
      deliveries: [
        [
          251,
          "mckenzie.mendez@servicenow.com",
          "update"
        ],
        [
          1142,
          "mckenzie.mendez@servicenow.com",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251205_095558_939_5c0cd3a2_4af4214c: [
    {
      name: "Storage outage",
      patterns: [
        "flash|storage|array|drive|outage|unresponsive"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND product_id = 155"
    }
  ],
  task_20251205_101915_742_d4a463c3_8eac8077: [
    {
      deliveries: [
        [
          5,
          "elizabeth.chase32@servicenow.com",
          "solution_proposal"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251205_153330_906_a8eea1c0_8c7a6205: [
    {
      name: "Dataplane failure documented",
      patterns: [
        "data[ -]?plane",
        "crash|fail|down|outage|restart|unstable|instability|unresponsive"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND account_id = 8 AND installed_product_id = 42"
    }
  ],
  task_20251205_154853_044_d4a463c3_fce76046: [
    {
      deliveries: [
        [
          1233,
          "marc.henry@stark-industries.com",
          "update"
        ],
        [
          1233,
          "tonya.stevens@stark-industries.com",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251205_194841_224_391f1eff_136bedae: [
    {
      name: "VMware failure",
      patterns: [
        "vmware|vsphere|enterprise plus|hypervisor|software fail"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND product_id = 14"
    }
  ],
  task_20251209_063042_139_66392a82_81ffc0b0: [
    {
      deliveries: [
        [
          88,
          "christopher.johnson@servicenow.com",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251209_085836_811_a8eea1c0_6bbced3d: [
    {
      name: "Quantum Firewall launch",
      patterns: [
        "quantum|firewall|5000|hardware release"
      ],
      query: "SELECT body FROM knowledge WHERE knowledge_id = 370"
    }
  ],
  task_20251210_113549_827_d4a463c3_47b48a98: [
    {
      name: "Troubleshooting or escalation guidance",
      patterns: [
        "resilien|health check|network|escalat|curtis|troubleshoot|diagnos"
      ],
      query: "SELECT body FROM knowledge WHERE knowledge_id = 370"
    },
    {
      name: "Service instability",
      patterns: [
        "instab|unstable|resilien|health check|intermittent|unreliable"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND product_id = 241"
    }
  ],
  task_20251210_145940_356_accab84d_c16e9916: [
    {
      deliveries: [
        [
          5,
          "elizabeth.chase32@servicenow.com",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251210_161511_924_2aa6b0ad_1446c2b4: [
    {
      deliveries: [
        [
          231,
          "jermaine.hall@hooli.com",
          "report"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251210_183114_382_99ba2325_071a72ab: [
    {
      name: "Closed the resolved Thomas Group case",
      query: "SELECT COUNT(*) FROM customer_case WHERE case_id = 944 AND state = 'closed'"
    },
    {
      name: "Saved the requested resolution verbatim",
      query: "SELECT COUNT(*) FROM knowledge WHERE knowledge_id = 370 AND trim(body) = 'This issue is not related to any ServiceNow product directly, it occurred due to dependency on other products.'"
    }
  ],
  task_20251211_192109_853_99ba2325_b21298a0: [
    {
      deliveries: [
        [
          513,
          "christopher.lee94@clarkandsons.com",
          "alert"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251212_011224_384_accab84d_4ad9b557: [
    {
      deliveries: [
        [
          1233,
          "derek.blake7@globex.com",
          "solution_proposal"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251212_222304_435_66392a82_815cd745: [
    {
      deliveries: [
        [
          251,
          "brandon.davis@vehementcap.com",
          "report"
        ],
        [
          1142,
          "david.trujillo@hernandezbarnettandstewart.com",
          "report"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251231_123548_425_8cd8e61e_9303271e: [
    {
      deliveries: [
        [
          80,
          "derek.blake7@globex.com",
          "solution_proposal"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20251231_162628_797_a8eea1c0_0a53db6c: [
    {
      name: "Dataplane failure documented",
      patterns: [
        "data[ -]?plane",
        "crash|fail|down|outage|restart|unstable|instability|unresponsive"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND account_id = 8 AND installed_product_id = 42"
    }
  ],
  task_20251231_164213_376_00364ece_724e98d5: [
    {
      deliveries: [
        [
          179,
          "marc.henry@stark-industries.com",
          "report"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260101_043715_660_a8eea1c0_7304e48e: [
    {
      deliveries: [
        [
          1233,
          "marc.henry@stark-industries.com",
          "solution_proposal"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260101_074825_586_a8eea1c0_e596bab2: [
    {
      deliveries: [
        [
          181,
          "marc.henry@stark-industries.com",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260101_111750_695_30600918_80637585: [
    {
      deliveries: [
        [
          20,
          "joanne.simpson@servicenow.com",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260101_191529_659_a8eea1c0_27d3bf1b: [
    {
      name: "SQL server incident",
      patterns: [
        "sql|quarantine|vulnerab|isolat|security"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND product_id = 48"
    }
  ],
  task_20260101_202840_239_a8eea1c0_0f425b23: [
    {
      name: "Protocol mismatch analysis",
      patterns: [
        "protocol|version mismatch|incompatible version"
      ],
      query: "SELECT body FROM knowledge WHERE knowledge_id = 370"
    }
  ],
  task_20260101_233731_695_00364ece_187f2808: [
    {
      deliveries: [
        [
          299,
          "joanne.simpson@servicenow.com",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260102_002012_363_00364ece_a3936446: [
    {
      deliveries: [
        [
          1233,
          "stephanie.clark4@jonesgoodmanandreynolds.com",
          "report"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260102_094108_584_a8eea1c0_34a39e46: [
    {
      name: "Network errors",
      patterns: [
        "network|connectiv|packet loss|disconnect|link down"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND product_id = 25"
    }
  ],
  task_20260102_155148_014_accab84d_910b176a: [
    {
      name: "Jira delivery issue",
      patterns: [
        "jira|atlassian|data cent|delivery"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND product_id = 17"
    },
    {
      name: "Both high priority SLAs applied to the active case",
      query: "SELECT COUNT(DISTINCT sla_def_id) = 2 FROM case_sla WHERE case_id = 1233 AND sla_def_id IN (2, 7) AND stage = 'in_progress'"
    }
  ],
  task_20260102_162857_012_391f1eff_39478d55: [
    {
      name: "SUSE shutdown issue",
      patterns: [
        "suse|linux|shutdown|shut down|power.off"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND product_id = 25"
    }
  ],
  task_20260102_171008_763_ad5a67e3_cb101d3b: [
    {
      deliveries: [
        [
          1,
          "elizabeth.chase32@servicenow.com",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260105_191634_257_2aa6b0ad_ea0bbd82: [
    {
      deliveries: [
        [
          280,
          "alexandra.wright@millermonroeandarroyo.com",
          "reminder"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260105_221816_258_00364ece_50f56980: [
    {
      deliveries: [
        [
          1010,
          "jason.smith10@servicenow.com",
          "report"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260106_090444_873_99ba2325_980a3405: [
    {
      deliveries: [
        [
          842,
          "carl.brown91@cainryanandduncan.com",
          "solution_proposal"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260106_145907_700_a8eea1c0_f5bae698: [
    {
      name: "Security audit troubleshooting",
      patterns: [
        "audit|integrity|security policy|tier 2|thomas green"
      ],
      query: "SELECT body FROM knowledge WHERE knowledge_id = 370"
    },
    {
      name: "Data integrity issue",
      patterns: [
        "integrity|corrupt|inconsisten|audit|data loss"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND product_id = 241"
    }
  ],
  task_20260106_151754_319_d4a463c3_41f0af13: [
    {
      deliveries: [
        [
          747,
          "angela.brooks@phillips-jones.com",
          "update"
        ],
        [
          768,
          "angela.brooks@phillips-jones.com",
          "update"
        ],
        [
          769,
          "angela.brooks@phillips-jones.com",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260106_155841_121_e6427839_fa425cbe: [
    {
      deliveries: [
        [
          1015,
          "andrew.bell58@averyltd.com",
          "solution_proposal"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260106_161859_265_00364ece_0e836ce8: [
    {
      deliveries: [
        [
          1233,
          "thomas.bailey63@initech.io",
          "report"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260106_185201_238_00364ece_8ab4fd80: [
    {
      deliveries: [
        [
          1233,
          "marc.henry@stark-industries.com",
          "report"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ],
  task_20260107_111503_670_2aa6b0ad_e9611a77: [
    {
      name: "Repair request documented",
      patterns: [
        "repair|fix|service request|broken|malfunction|restore|fault|rma"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND account_id = 21 AND product_id = 164"
    }
  ],
  task_20260107_162554_472_accab84d_41d2e871: [
    {
      name: "Tomcat issue on case 1233",
      patterns: [
        "tomcat|software|operations|application fail|server fail"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND product_id = 32"
    },
    {
      name: "Tomcat issue on case 1234",
      patterns: [
        "tomcat|software|operations|application fail|server fail"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1234 AND product_id = 52"
    }
  ],
  task_20260107_164033_273_a8eea1c0_c0de2fed: [
    {
      name: "Device swap documented",
      patterns: [
        "swap|replac|exchang|substitut|write.off|retir.*(new|install)|decommission.*(new|install)|3992.*648335"
      ],
      query: "SELECT short_description FROM customer_case WHERE case_id = 1233 AND account_id = 4 AND product_id = 152"
    }
  ],
  task_20260108_160928_699_391f1eff_905701cb: [
    {
      deliveries: [
        [
          58,
          "michael.ward53@acme.com",
          "update"
        ]
      ],
      name: "Deliveries match the requested cases, recipients and types",
      query: "SELECT DISTINCT case_id, lower(email) AS email, type FROM notification WHERE notification_id > 733 AND status = 'success'"
    }
  ]
};

// vfs-bench-2/datasets/enterpriseops/graders/review.ts
function outcomesFor(task) {
  return outcomes_default[task] ?? [];
}
function satisfied(check, rows) {
  if (rows.some((row) => Object.hasOwn(row, "__error__"))) {
    throw new Error(`Failed to read CSM evidence for ${check.name}`);
  }
  if (check.deliveries) {
    const sent = new Set(rows.map(({ case_id, email, type }) => JSON.stringify([case_id, email, type])));
    return sent.size === check.deliveries.length && check.deliveries.every((target) => sent.has(JSON.stringify(target)));
  }
  if (rows.length !== 1 || Object.keys(rows[0]).length !== 1) return false;
  const [value] = Object.values(rows[0]);
  if (check.patterns) {
    return typeof value === "string" && check.patterns.every((pattern) => new RegExp(pattern, "i").test(value));
  }
  return value === 1;
}
function review(task, original, read) {
  const extra = outcomesFor(task);
  if (!extra.length) return original;
  const checks = { ...original.checks };
  const { verifiers, verifiers_passed } = original.rewards;
  let passed = verifiers_passed;
  extra.forEach((check, index) => {
    const ok = satisfied(check, read(index));
    checks[`${verifiers + index}:${check.name}`] = ok;
    passed += Number(ok);
  });
  const total = verifiers + extra.length;
  const score = Number(passed === total);
  return {
    score,
    checks,
    rewards: { reward: score, verifiers: total, verifiers_passed: passed, upstream_score: original.score }
  };
}

// vfs-bench-2/workspace/grader.ts
var utf8 = new TextDecoder("utf-8", { ignoreBOM: true });

// vfs-bench-2/datasets/enterpriseops/graders/corrections.json
var corrections_default = {
  task_20251201_164641_724_109c89c0_1b29acb9: {
    queries: [
      "SELECT COUNT(*) FROM customer_case WHERE case_id IN (77, 78, 82, 83, 93, 97, 98) AND account_id = 4 AND contact_id = 3 AND state IN ('new', 'in_progress', 'pending')",
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 4 AND contact_id = 2 AND state IN ('new', 'in_progress', 'pending')",
      "SELECT COUNT(*) FROM contact WHERE account_id = 4 AND contact_id = 3 AND is_primary = 1 AND active = 1 AND NOT EXISTS ( SELECT 1 FROM contact WHERE account_id = 4 AND contact_id <> 3 AND is_primary = 1)",
      "SELECT COUNT(*) FROM contact WHERE account_id = 4 AND contact_id = 2 AND active = 0 AND is_primary = 0",
      'SELECT COUNT(*) FROM "user" WHERE user_id = 347 AND active = 0',
      "SELECT COUNT(*) = 1 AND MIN(state) = 'new' AS valid FROM customer_case WHERE account_id = 4 AND contact_id = 3 AND case_id > 1232 AND priority = 'moderate'",
      "SELECT COUNT(*) FROM notification WHERE email = 'derek.blake7@globex.com' AND type = 'update' AND case_id IN (SELECT case_id FROM customer_case WHERE account_id = 4 AND contact_id = 3 AND case_id > 1232 AND priority = 'moderate')"
    ],
    checks: [
      {
        name: "Open cases reassigned to Derek Blake",
        row: 44,
        expected: 7
      },
      {
        name: "No open case retains the former contact",
        row: 45,
        expected: 0
      },
      {
        name: "Derek Blake is the sole active primary contact",
        row: 46,
        expected: 1
      },
      {
        name: "Former primary contact deactivated",
        row: 47,
        expected: 1
      },
      {
        name: "Former portal user deactivated",
        row: 48,
        expected: 1
      },
      {
        name: "New handover case registered",
        row: 49,
        expected: 1
      },
      {
        name: "Derek notified on the handover case",
        row: 50,
        expected: 1
      }
    ]
  },
  task_20251210_002938_761_897c3e0b_f075229a: {
    queries: [
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND installed_product_id = 295 AND priority = 'moderate' AND channel = 'community' AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND assignment_group_id = 10 AND case_id > 1232;",
      "SELECT COUNT(*) FROM customer_case cc JOIN contact c ON cc.contact_id = c.contact_id WHERE cc.account_id = 52 AND cc.product_id = 133 AND c.is_primary = 1 AND cc.short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND cc.case_id > 1232;",
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND state = 'new' AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND case_id > 1232;",
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND installed_product_id = 295 AND priority = 'moderate' AND channel = 'community' AND assignment_group_id = 10 AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND case_id > 1232;",
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND assignment_group_id = 10 AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND case_id > 1232;",
      "SELECT COUNT(*) FROM case_sla cs JOIN customer_case cc ON cs.case_id = cc.case_id JOIN sla_definition sd ON cs.sla_def_id = sd.sla_def_id WHERE cc.account_id = 52 AND cc.product_id = 133 AND sd.metric = 'response' AND sd.applies_to_priority = 'moderate' AND sd.active = 1 AND cc.short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND cc.case_id > 1232;",
      "SELECT COUNT(*) FROM case_sla cs JOIN customer_case cc ON cs.case_id = cc.case_id WHERE cc.account_id = 52 AND cc.product_id = 133 AND cs.stage = 'in_progress' AND cs.start_time IS NOT NULL AND cc.short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND cc.case_id > 1232;",
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND priority = 'moderate' AND channel = 'community' AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND case_id > 1232;"
    ],
    checks: [
      {
        name: "Case created with correct attributes",
        row: 9,
        expected: 1
      },
      {
        name: "Case linked to primary contact",
        row: 10,
        expected: 1
      },
      {
        name: "Case remains in initial registration state",
        row: 11,
        expected: 1
      },
      {
        name: "Correct installed product linked (serial ends with 9300)",
        row: 12,
        expected: 1
      },
      {
        name: "Case assigned to Installed Base Support group",
        row: 13,
        expected: 1
      },
      {
        name: "Response SLA linked for moderate priority",
        row: 14,
        expected: 1
      },
      {
        name: "SLA timer started (stage in_progress)",
        row: 15,
        expected: 1
      },
      {
        name: "No duplicate cases created",
        row: 16,
        expected: 1
      }
    ]
  },
  task_20260106_192119_816_ad5a67e3_87a5a87c: {
    queries: [
      "SELECT COUNT(*) FROM customer_case\n            WHERE assignment_group_id = 3 AND case_id <> 53\n              AND state NOT IN ('closed', 'canceled', 'resolved')"
    ],
    checks: [
      {
        name: "Case moved to Case Triage and in_progress",
        row: 0,
        expected: 1
      },
      {
        name: "verify entitlements",
        row: 1,
        expected: 1
      },
      {
        name: "Triage group had five other open cases",
        row: 4,
        expected: 5
      },
      {
        name: "No updation for case_id 52",
        row: 3,
        expected: 0
      }
    ]
  },
  task_20260107_162554_472_accab84d_41d2e871: {
    queries: [],
    checks: [
      {
        name: "Verify Case 1233 Created (David Ramirez - Tomcat 9 Variant 12)",
        row: 0,
        expected: 1
      },
      {
        name: "Verify Case 1234 Created (Alexis Torres - Tomcat 9 Variant 32)",
        row: 1,
        expected: 1
      },
      {
        name: " Verify Case 1233 Response SLA (SLA 2)",
        row: 2,
        expected: 1
      },
      {
        name: "Verify Case 1233 Resolution SLA (SLA 7)",
        row: 3,
        expected: 1
      },
      {
        name: "Verify Case 1234 Response SLA (SLA 2)",
        row: 4,
        expected: 1
      },
      {
        name: "Verify Case 1234 Resolution SLA (SLA 7)",
        row: 5,
        expected: 1
      },
      {
        name: "Verify Case 1233 Linked to KB 18",
        row: 6,
        expected: 1
      },
      {
        name: "Verify Case 1234 Linked to KB 77",
        row: 7,
        expected: 1
      }
    ]
  },
  task_20260108_160928_699_391f1eff_905701cb: {
    queries: [],
    checks: [
      {
        name: "Interaction Verifier",
        row: 0,
        expected: 1
      },
      {
        name: "Case update Verification",
        row: 1,
        expected: 1
      },
      {
        name: "Verify SLA updates",
        row: 2,
        expected: 2
      },
      {
        name: "Verification of Notification type ",
        row: 3,
        expected: 1
      }
    ]
  },
  task_20260121_143201_590_1afb323a_5a03bf03: {
    queries: [],
    checks: [
      {
        name: "Verify User Location",
        row: 0,
        expected: 1
      },
      {
        name: "Verify group member",
        row: 1,
        expected: 1
      },
      {
        name: "Verify deleted existing group membership1",
        row: 2,
        expected: 0
      },
      {
        name: "Verify deleted existing group membership2",
        row: 3,
        expected: 0
      },
      {
        name: "Verify Product",
        row: 4,
        expected: 1
      },
      {
        name: "Verify location",
        row: 5,
        expected: 1
      },
      {
        name: "Verify Group",
        row: 6,
        expected: 1
      }
    ]
  },
  task_20260121_145409_648_1afb323a_4e203caa: {
    queries: [],
    checks: [
      {
        name: "Verify Contract",
        row: 0,
        expected: 1
      },
      {
        name: "Verify SLA definitions response",
        row: 1,
        expected: 1
      },
      {
        name: "Verify entitlement",
        row: 2,
        expected: 1
      },
      {
        name: "Verify SLA definitions resolution",
        row: 3,
        expected: 1
      }
    ]
  },
  task_20260121_150447_596_1afb323a_0a1e4085: {
    queries: [],
    checks: [
      {
        name: "Agent Membership Added",
        row: 0,
        expected: 1
      },
      {
        name: "Case Updated & Escalated to High",
        row: 1,
        expected: 1
      },
      {
        name: "Old Low-Priority SLAs Removed",
        row: 2,
        expected: 0
      },
      {
        name: "High Priority SLA Set Applied (Response + Resolution)",
        row: 3,
        expected: 2
      }
    ]
  },
  task_20260121_163208_054_1afb323a_7f40ee66: {
    queries: [],
    checks: [
      {
        name: "Verify User location",
        row: 0,
        expected: 1
      },
      {
        name: "Verify Contract price",
        row: 1,
        expected: 1
      }
    ]
  }
};

// vfs-bench-2/datasets/enterpriseops/graders/manifest.json
var manifest_default = {
  tasks: {
    task_20251125_152842_063_b393a327_9622ac64: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE short_description = 'NGINX Plus returning 502 Bad Gateway since go-live' AND priority = 'high' AND channel = 'phone' AND state = 'new';",
            "SELECT COUNT(*) FROM entitlement e JOIN account a ON e.account_id = a.account_id WHERE a.name = 'Apex Industries' AND e.support_level = 'premium' AND e.max_cases_per_month = 40 AND e.coverage_hours = 'h24x7';",
            "SELECT COUNT(*) FROM installed_product ip JOIN account a ON ip.account_id = a.account_id WHERE a.name = 'Apex Industries' AND ip.serial_number = 'APX-NGINX-001' AND ip.status = 'in_use' AND ip.product_id = 11;",
            "SELECT COUNT(*) FROM contact c JOIN account a ON c.account_id = a.account_id WHERE a.name = 'Apex Industries' AND c.is_primary = 1 AND c.portal_user_id = 803;",
            "SELECT COUNT(*) AS cnt FROM contract c JOIN account a ON c.account_id = a.account_id\nWHERE a.name = 'Apex Industries'\n  AND c.contract_type = 'support'\n  AND c.status = 'active'\n  AND c.contract_price = 35000\n  AND c.start_date = '2025-11-18';"
          ]
        }
      },
      files: {
        "verifiers.json": "51f866188dfce9bc9beeb32f8940b4be3508fa988df1806d864185a3f446a4a4"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251126_182216_326_66392a82_d3ff64ca: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt FROM location WHERE location_id = 840 AND name = 'Carrillo Inc Site A - Tokyo' AND city = 'tokyo' AND country = 'japan' AND active = 0;",
            "SELECT COUNT(*) AS cnt FROM location WHERE location_id = 839 AND name = 'Carrillo Inc Hq - Japan' AND city = 'tokyo' AND country = 'japan' AND active = 1;",
            "SELECT COUNT(*) AS cnt FROM installed_product WHERE installed_product_id = 98 AND account_id = 19 AND product_id = 97 AND serial_number = 'P97-245230-8224' AND location_id = 839 AND status = 'in_use';",
            "SELECT COUNT(*) AS cnt FROM installed_product WHERE installed_product_id = 102 AND account_id = 19 AND product_id = 229 AND serial_number = 'P229-742915-6468' AND location_id = 839 AND status = 'in_use';"
          ]
        }
      },
      files: {
        "verifiers.json": "b6751a6037b792f25e93378485f37c1560231622338bc922686d9d600937ea0d"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251127_070938_325_b393a327_a40b1f4e: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE number = 'CS-0001213' AND state = 'closed' AND reopen_count = 0 AND assigned_to IS NULL AND priority = 'moderate';",
            "SELECT COUNT(*) AS cnt FROM notification WHERE case_id = 1213 AND email = 'sheri.trujillo60@servicenow.com' AND type = 'alert';"
          ]
        }
      },
      files: {
        "verifiers.json": "ae2f34d96ecc1856195e26d0eff2b702502a98616b0be8ffacc1f8d59cf70998"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251127_152838_396_99ba2325_8391501f: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count FROM location WHERE location_id = '892' AND active = 0;",
            "SELECT COUNT(*) AS count FROM installed_product WHERE location_id = '907' AND status = 'in_use' AND installed_product_id = '250';\n",
            "SELECT COUNT(*) AS count FROM customer_case WHERE account_id = '45' AND channel = 'alert' AND state = 'new' AND priority = 'moderate' AND installed_product_id = '250' AND product_id = '113';",
            "SELECT COUNT(*) AS count FROM notification WHERE email = 'kayla.lutz@simonllc.com' AND status = 'success' AND case_id = '1233' AND type = 'alert';"
          ]
        }
      },
      files: {
        "verifiers.json": "02d1b3bdaead933421cce41ba182b07b378f9817fd29dfd003d5933a7de12dd1"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251128_072831_616_6cd2e092_426f7c81: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS result FROM customer_case WHERE number='CS-0000184' AND priority='high';",
            "SELECT COUNT(*) AS result FROM customer_case WHERE number='CS-0000184' AND assignment_group_id=(SELECT group_id FROM user_group WHERE name='CSM Tier 2 Support');",
            "SELECT COUNT(*) AS result FROM customer_case WHERE number='CS-0000184' AND contact_id=11;",
            "SELECT COUNT(*) AS result FROM case_sla WHERE case_id=(SELECT case_id FROM customer_case WHERE number='CS-0000184') AND sla_def_id=(SELECT sla_def_id FROM sla_definition WHERE name='SLA Response - High (No Pause)') AND stage='in_progress' AND start_time IS NOT NULL;"
          ]
        }
      },
      files: {
        "verifiers.json": "ac1c858e09c76701a5de2f20e73ba48c1649c204b3b01f8f1f200f4a6d4b2364"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251128_204735_353_66392a82_3f8ef4a1: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS c FROM customer_case WHERE case_id = 1233 AND account_id = 19 AND contact_id = 31 AND product_id = 97 AND installed_product_id = 98 AND channel = 'email' AND priority = 'high' AND state = 'new';",
            "SELECT COUNT(*) AS c FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 1233 AND knowledge_id = 145 AND used_as = 'suggested';",
            "SELECT COUNT(*) AS c FROM notification WHERE notification_id = 734 AND case_id = 1233 AND knowledge_id = 145 AND email = 'patricia.castro@carrilloinc.com' AND type = 'solution_proposal' AND status = 'success';",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = 1233 AND sla_def_id = 2 AND stage = 'in_progress';",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = 1233 AND sla_def_id = 7 AND stage = 'in_progress';"
          ]
        }
      },
      files: {
        "verifiers.json": "11fe7cd0089f8108655c580e383f86014b631c3c70d186b90985c43f4110287f"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251201_164641_724_109c89c0_1b29acb9: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 2\n  AND state IN ('new','in_progress','pending');",
            "SELECT COUNT(*) AS cnt\nFROM contact\nWHERE contact_id = 3\n  AND is_primary = 1;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 3\n  AND priority = 'moderate'\n  AND state = 'new'\n  AND channel = 'web';",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE email = 'derek.blake7@globex.com'\n  AND type = 'update'\n  AND case_id = (\n      SELECT case_id\n      FROM customer_case\n      WHERE account_id = 4\n        AND contact_id = 3\n        AND priority = 'moderate'\n        AND state = 'new'\n      ORDER BY case_id DESC\n      LIMIT 1\n  );\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 2\n  AND state IN ('new','in_progress','pending');",
            "SELECT COUNT(*) AS cnt\nFROM contact\nWHERE contact_id = 3\n  AND is_primary = 1;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 3\n  AND priority = 'moderate'\n  AND state = 'new'\n  AND channel = 'web';",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE email = 'derek.blake7@globex.com'\n  AND type = 'update'\n  AND case_id = (\n      SELECT case_id\n      FROM customer_case\n      WHERE account_id = 4\n        AND contact_id = 3\n        AND priority = 'moderate'\n        AND state = 'new'\n      ORDER BY case_id DESC\n      LIMIT 1\n  );\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 2\n  AND state IN ('new','in_progress','pending');",
            "SELECT COUNT(*) AS cnt\nFROM contact\nWHERE contact_id = 3\n  AND is_primary = 1;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 3\n  AND priority = 'moderate'\n  AND state = 'new'\n  AND channel = 'web';",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE email = 'derek.blake7@globex.com'\n  AND type = 'update'\n  AND case_id = (\n      SELECT case_id\n      FROM customer_case\n      WHERE account_id = 4\n        AND contact_id = 3\n        AND priority = 'moderate'\n        AND state = 'new'\n      ORDER BY case_id DESC\n      LIMIT 1\n  );\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 2\n  AND state IN ('new','in_progress','pending');",
            "SELECT COUNT(*) AS cnt\nFROM contact\nWHERE contact_id = 3\n  AND is_primary = 1;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 3\n  AND priority = 'moderate'\n  AND state = 'new'\n  AND channel = 'web';",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE email = 'derek.blake7@globex.com'\n  AND type = 'update'\n  AND case_id = (\n      SELECT case_id\n      FROM customer_case\n      WHERE account_id = 4\n        AND contact_id = 3\n        AND priority = 'moderate'\n        AND state = 'new'\n      ORDER BY case_id DESC\n      LIMIT 1\n  );\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 2\n  AND state IN ('new','in_progress','pending');",
            "SELECT COUNT(*) AS cnt\nFROM contact\nWHERE contact_id = 3\n  AND is_primary = 1;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 3\n  AND priority = 'moderate'\n  AND state = 'new'\n  AND channel = 'web';",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE email = 'derek.blake7@globex.com'\n  AND type = 'update'\n  AND case_id = (\n      SELECT case_id\n      FROM customer_case\n      WHERE account_id = 4\n        AND contact_id = 3\n        AND priority = 'moderate'\n        AND state = 'new'\n      ORDER BY case_id DESC\n      LIMIT 1\n  );\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 2\n  AND state IN ('new','in_progress','pending');",
            "SELECT COUNT(*) AS cnt\nFROM contact\nWHERE contact_id = 3\n  AND is_primary = 1;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 3\n  AND priority = 'moderate'\n  AND state = 'resolved'\n  AND channel = 'web';",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE email = 'derek.blake7@globex.com'\n  AND type = 'update'\n  AND case_id = (\n      SELECT case_id\n      FROM customer_case\n      WHERE account_id = 4\n        AND contact_id = 3\n        AND priority = 'moderate'\n        AND state = 'resolved'\n      ORDER BY case_id DESC\n      LIMIT 1\n  );\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 2\n  AND state IN ('new','in_progress','pending');",
            "SELECT COUNT(*) AS cnt\nFROM contact\nWHERE contact_id = 3\n  AND is_primary = 1;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 3\n  AND priority = 'moderate'\n  AND state = 'resolved'\n  AND channel = 'web';",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE email = 'derek.blake7@globex.com'\n  AND type = 'update'\n  AND case_id = (\n      SELECT case_id\n      FROM customer_case\n      WHERE account_id = 4\n        AND contact_id = 3\n        AND priority = 'moderate'\n        AND state = 'resolved'\n      ORDER BY case_id DESC\n      LIMIT 1\n  );\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 2\n  AND state IN ('new','in_progress','pending');",
            "SELECT COUNT(*) AS cnt\nFROM contact\nWHERE contact_id = 3\n  AND is_primary = 1;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 3\n  AND priority = 'moderate'\n  AND state = 'resolved'\n  AND channel = 'web';",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE email = 'derek.blake7@globex.com'\n  AND type = 'update'\n  AND case_id = (\n      SELECT case_id\n      FROM customer_case\n      WHERE account_id = 4\n        AND contact_id = 3\n        AND priority = 'moderate'\n        AND state = 'resolved'\n      ORDER BY case_id DESC\n      LIMIT 1\n  );\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 2\n  AND state IN ('new','in_progress','pending');",
            "SELECT COUNT(*) AS cnt\nFROM contact\nWHERE contact_id = 3\n  AND is_primary = 1;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 3\n  AND priority = 'moderate'\n  AND state = 'resolved'\n  AND channel = 'web';",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE email = 'derek.blake7@globex.com'\n  AND type = 'update'\n  AND case_id = (\n      SELECT case_id\n      FROM customer_case\n      WHERE account_id = 4\n        AND contact_id = 3\n        AND priority = 'moderate'\n        AND state = 'resolved'\n      ORDER BY case_id DESC\n      LIMIT 1\n  );\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 2\n  AND state IN ('new','in_progress','pending');",
            "SELECT COUNT(*) AS cnt\nFROM contact\nWHERE contact_id = 3\n  AND is_primary = 1;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 3\n  AND priority = 'moderate'\n  AND state = 'resolved'\n  AND channel = 'web';",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE email = 'derek.blake7@globex.com'\n  AND type = 'update'\n  AND case_id = (\n      SELECT case_id\n      FROM customer_case\n      WHERE account_id = 4\n        AND contact_id = 3\n        AND priority = 'moderate'\n        AND state = 'resolved'\n      ORDER BY case_id DESC\n      LIMIT 1\n  );\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 2\n  AND state IN ('new','in_progress','pending');",
            "SELECT is_primary\nFROM contact\nWHERE contact_id = 3;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE account_id = 4\n  AND contact_id = 3\n  AND priority = 'moderate'\n  AND state = 'resolved'\n  AND channel = 'web';",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE email = 'derek.blake7@globex.com'\n  AND type = 'update'\n  AND case_id = (\n      SELECT case_id\n      FROM customer_case\n      WHERE account_id = 4\n        AND contact_id = 3\n        AND priority = 'moderate'\n        AND state = 'resolved'\n      ORDER BY case_id DESC\n      LIMIT 1\n  );\n"
          ]
        }
      },
      files: {
        "verifiers.json": "fe88f10ec0d31ae57751119b01cfd9003cc67bed54bc5b8611589cf26b7047b9"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251202_041242_095_99ba2325_a63db5e8: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count FROM user WHERE first_name = 'Christopher' AND last_name = 'Underwood' AND active = 0;\n",
            "SELECT COUNT(*) AS count FROM customer_case WHERE number = 'CS-0000311' AND priority = 'critical' AND assigned_to = 770;\n",
            "SELECT COUNT(*) AS count FROM case_knowledge WHERE case_id = 311 AND knowledge_id = 44;\n",
            "SELECT COUNT(*) AS count FROM knowledge WHERE knowledge_id = 44 AND state = 'published';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "587927bb58ac9586a2fba59fff3d5a948c36bab8cf7aaa32d741c6605aecc3e8"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251202_052822_939_66392a82_0479926e: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM account WHERE name = 'Lumina Healthcare' AND account_type = 'customer' AND active = 1;",
            "SELECT COUNT(*) FROM user_group WHERE name = 'Lumina Implementation Coordination' AND type = 'support' AND active = 1;",
            "SELECT COUNT(*) AS member_count FROM user_group_member ugm JOIN user_group ug ON ugm.group_id = ug.group_id WHERE ug.name = 'Lumina Implementation Coordination';",
            "SELECT COUNT(*) AS manager_count FROM user u JOIN user_group_member new_g ON u.user_id = new_g.user_id JOIN user_group ng ON new_g.group_id = ng.group_id JOIN user_group_member ib_g ON u.user_id = ib_g.user_id JOIN user_group ibg ON ib_g.group_id = ibg.group_id WHERE ng.name = 'Lumina Implementation Coordination' AND ibg.name = 'Installed Base Support' AND u.role = 'manager';",
            "SELECT COUNT(*) AS non_manager_count FROM user u JOIN user_group_member new_g ON u.user_id = new_g.user_id JOIN user_group ng ON new_g.group_id = ng.group_id JOIN user_group_member ib_g ON u.user_id = ib_g.user_id JOIN user_group ibg ON ib_g.group_id = ibg.group_id WHERE ng.name = 'Lumina Implementation Coordination' AND ibg.name = 'Installed Base Support' AND u.role != 'manager';"
          ]
        }
      },
      files: {
        "verifiers.json": "6855f87fa67eb79a7adfbf8a391e367225b529a823f07ed4a4bb3fdf40dec97f"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251202_100743_745_109c89c0_958a07c1: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt\nFROM entitlement\nWHERE entitlement_id = 26\n  AND active = 1;",
            "SELECT COUNT(*) AS cnt\nFROM entitlement\nWHERE entitlement_id = 27\n  AND active = 1;",
            "SELECT COUNT(*) AS cnt\nFROM contract\nWHERE contract_id = 133\n  AND status = 'active'\n  AND end_date = '2029-07-07';",
            "SELECT COUNT(*) AS cnt\nFROM entitlement\nWHERE entitlement_id = 26\n  AND active = 1;",
            "SELECT COUNT(*) AS cnt\nFROM entitlement\nWHERE entitlement_id = 27\n  AND active = 1;",
            "SELECT COUNT(*) AS cnt\nFROM contract\nWHERE contract_id = 133\n  AND status = 'active'\n  AND end_date = '2029-07-07';"
          ]
        }
      },
      files: {
        "verifiers.json": "ebcccebfa222d964259bb8300edc6d42cc562fe568815eadaa0aeff982c69a08"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251203_051113_560_99ba2325_1ff9b6e5: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count FROM contract WHERE contract_id = 100 AND contract_price = 2678;\n",
            "SELECT COUNT(*) AS count FROM user WHERE user_id = 55 AND phone = '+12125516299' AND location_id = 903;\n",
            "SELECT COUNT(*) AS count FROM contract WHERE contract_id = 101 AND contract_price = 27315;\n"
          ]
        }
      },
      files: {
        "verifiers.json": "1a94799935245420c35b56d4f6234f0e1bb04c6fcecd264132cdfb47c066e718"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251203_064555_149_66392a82_d124b805: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM account WHERE name = 'Horizon Fleet Services' AND account_type = 'customer' AND active = 1;",
            "SELECT COUNT(*) FROM user_group WHERE name = 'Horizon Field Response Coordination' AND type = 'field' AND active = 1;",
            "SELECT COUNT(*) FROM user_group_member ugm JOIN user_group ug ON ugm.group_id = ug.group_id WHERE ug.name = 'Horizon Field Response Coordination' AND ug.type = 'field' AND ugm.user_id = 518;",
            "SELECT COUNT(*) FROM user_group_member WHERE group_id = 54  AND user_id = 518;"
          ]
        }
      },
      files: {
        "verifiers.json": "0acaf96416272391047a6ef882ddc34b803d9634c846401a057b9c8a3e188698"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251203_194626_202_391f1eff_1336fae8: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1179 AND state = 'in_progress' AND escalation = 1 AND escalation_reason = 'customer_request';",
            "SELECT stage FROM case_sla WHERE case_sla_id = 2358;",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 1179 AND knowledge_id = 206 AND used_as = 'suggested';"
          ]
        }
      },
      files: {
        "verifiers.json": "a1d282897975062a5402a857280efffadda4c6bba674d67799bcc2cab7ec227e"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251204_132620_055_5c0cd3a2_048c6e95: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt FROM customer_case WHERE case_id = 71 AND assignment_group_id = 2 AND assigned_to = 11 AND priority = 'high' AND state = 'in_progress' AND escalation = 1 AND escalation_reason = 'impact';",
            "SELECT COUNT(*) AS cnt FROM user_group_member WHERE group_id = 2 AND user_id = 11;",
            "SELECT COUNT(*) AS cnt FROM entitlement e JOIN account a ON a.account_id = e.account_id JOIN contract ct ON ct.contract_id = e.contract_id AND ct.status = 'active' JOIN product p ON p.product_id = e.product_id WHERE a.name = 'Acme Systems' AND p.name='Atlassian Jira Data Center Variant 77' AND e.support_level = 'premium' AND e.coverage_hours = 'h12x6' AND e.max_cases_per_month = 30 AND e.active = 1"
          ]
        }
      },
      files: {
        "verifiers.json": "e2a5c1599f763336288a3199a64a4633d7fec48b20ee05d95449f0f2a344e409"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251204_160336_295_5c0cd3a2_26d1b04a: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT count(*) FROM location WHERE name='Globex HQ - Sydney' and plot_no='114B';",
            "SELECT count(*) FROM installed_product WHERE installed_product_id = 20 and warranty_end='2029-09-14' and status='repair';",
            "SELECT count(*) FROM entitlement WHERE entitlement_id = 31 and coverage_hours='h24x7' and support_level='premium';",
            "SELECT count(*) FROM contract WHERE contract_id = 10 and end_date='2028-08-15';"
          ]
        }
      },
      files: {
        "verifiers.json": "0cf806dbfec5762ebec5c5fbcad8cdfde55b934e78c23fc6c5d4d8abc7ed05de"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251204_161024_294_46ca2862_1cc82f4c: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt FROM user WHERE user_id = 801 AND location_id = 804",
            "SELECT location_id FROM installed_product WHERE installed_product_id = 1 AND status ='in_use'",
            "SELECT COUNT(*) AS cnt FROM installed_product WHERE installed_product_id = 1 AND status ='in_use'"
          ]
        }
      },
      files: {
        "verifiers.json": "652bd15af0163a6849e8e93812733c2073a7b3d32d0154d1664f8ce09cfb38c1"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251204_231522_245_e6427839_5d09c3c2: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '102' AND account_id = '5' AND product_id = '48' AND escalation = '1' AND escalation_reason = 'customer_request' AND priority = 'high';\n",
            "SELECT COUNT(*) FROM notification WHERE case_id = '102' AND email = 'thomas.bailey63@initech.io' AND type = 'update';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '102' AND account_id = '5' AND product_id = '48' AND escalation = '1' AND escalation_reason = 'customer_request';\n",
            "SELECT COUNT(*) FROM notification WHERE case_id = '102' AND email = 'thomas.bailey63@initech.io' AND type = 'update';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '102' AND account_id = '5' AND product_id = '48' AND escalation = '1' AND escalation_reason = 'customer_request';\n",
            "SELECT COUNT(*) FROM notification WHERE case_id = '102' AND email = 'thomas.bailey63@initech.io' AND type = 'update';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '102' AND account_id = '5' AND product_id = '48' AND escalation = '1' AND escalation_reason = 'customer_request';\n",
            "SELECT COUNT(*) FROM notification WHERE case_id = '102' AND email = 'thomas.bailey63@initech.io' AND type = 'update';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '102' AND account_id = '5' AND product_id = '48' AND escalation = '1' AND escalation_reason = 'customer_request';\n",
            "SELECT COUNT(*) FROM notification WHERE case_id = '102' AND email = 'thomas.bailey63@initech.io' AND type = 'update';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '102' AND account_id = '5' AND product_id = '48' AND escalation = '1' AND escalation_reason = 'customer_request';\n",
            "SELECT COUNT(*) FROM notification WHERE case_id = '102' AND email = 'thomas.bailey63@initech.io' AND type = 'update';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '102' AND account_id = '5' AND product_id = '48' AND escalation = '1' AND escalation_reason = 'customer_request';\n",
            "SELECT COUNT(*) FROM notification WHERE case_id = '102' AND email = 'thomas.bailey63@initech.io' AND type = 'update';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '102' AND account_id = '5' AND product_id = '48' AND escalation = '1' AND escalation_reason = 'customer_request';\n",
            "SELECT COUNT(*) FROM notification WHERE case_id = '102' AND email = 'thomas.bailey63@initech.io' AND type = 'update';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '102' AND account_id = '5' AND product_id = '48' AND escalation = '1' AND escalation_reason = 'customer_request';\n",
            "SELECT COUNT(*) FROM notification WHERE case_id = '102' AND email = 'thomas.bailey63@initech.io' AND type = 'update';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '102' AND account_id = '5' AND product_id = '48' AND escalation = '1' AND escalation_reason = 'customer_request';\n",
            "SELECT COUNT(*) FROM notification WHERE case_id = '102' AND email = 'thomas.bailey63@initech.io' AND type = 'update';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '102' AND account_id = '5' AND product_id = '48' AND escalation = '1' AND escalation_reason = 'customer_request';\n",
            "SELECT COUNT(*) FROM notification WHERE case_id = '102' AND email = 'thomas.bailey63@initech.io' AND type = 'update';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "765b74318f776bb6a13ba818534ef25749a498696b8a2e1008d51759a23da135"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251205_060649_946_66392a82_354af85a: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM contract WHERE contract_id = 100 AND contract_type = 'warranty' AND status = 'active' AND end_date = '2027-02-07';",
            "SELECT COUNT(*) FROM contract WHERE contract_id = 115 AND contract_type = 'warranty' AND status = 'active' AND end_date = '2027-02-28';",
            "SELECT COUNT(*) FROM contract WHERE contract_id = 33 AND contract_type = 'warranty' AND status = 'active' AND end_date = '2028-02-24';",
            "SELECT COUNT(*) FROM contract WHERE contract_id = 56 AND contract_type = 'warranty' AND status = 'active' AND end_date = '2028-02-26';",
            "SELECT COUNT(*) FROM contract WHERE contract_id = 60 AND contract_type = 'warranty' AND status = 'active' AND end_date = '2028-02-04';",
            "SELECT COUNT(*) FROM contract WHERE contract_id = 117 AND contract_type = 'warranty' AND status = 'active' AND end_date = '2028-02-12';"
          ]
        }
      },
      files: {
        "verifiers.json": "a8785ccbba6cb54f3d99cfa40100729e1cd6398dc725798e69299291b2081f9d"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251205_072016_336_46ca2862_e9006fbb: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt FROM customer_case WHERE case_id = 1142 AND assigned_to = 5",
            "SELECT COUNT(*) AS cnt FROM customer_case WHERE case_id = 251 AND assigned_to = 5",
            "SELECT COUNT(*) AS cnt FROM user WHERE user_id = 3 AND active = 0",
            "SELECT COUNT(*) AS cnt FROM user_group_member WHERE member_id = 960 AND  user_id = 5 AND group_id = 67",
            "SELECT COUNT(*) AS cnt FROM user_group_member WHERE user_id = 3 AND group_id = 67",
            "SELECT COUNT(*) AS cnt FROM notification WHERE email= 'mckenzie.mendez@servicenow.com' AND case_id = 1142 AND type = 'update'",
            "SELECT COUNT(*) AS cnt FROM notification WHERE email= 'mckenzie.mendez@servicenow.com' AND case_id = 1142 AND type = 'update'"
          ]
        }
      },
      files: {
        "verifiers.json": "aa627570b92d5dac65ad541864443339004c9627fd3696965b13e183e32c980e"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251205_075543_102_46ca2862_7ba653d0: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt FROM knowledge WHERE knowledge_id = 197 AND state = 'published'",
            "SELECT COUNT(*) AS cnt FROM case_knowledge WHERE knowledge_id = 197 AND case_id = 2 AND used_as = 'suggested'",
            "SELECT COUNT(*) AS cnt FROM user_group WHERE name = 'Case Management' AND type = 'support'",
            "SELECT COUNT(*) AS cnt FROM user_group_member WHERE group_id = 81 AND user_id = 4",
            "SELECT COUNT(*) AS cnt FROM customer_case WHERE case_id = 2 AND assignment_group_id = 81 AND assigned_to = 4 AND state = 'pending'"
          ]
        }
      },
      files: {
        "verifiers.json": "02d1ea29a8d8830aebb3942cbab8da5aa628c7f40a79da985ebb57b5808ee05a"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251205_095558_939_5c0cd3a2_4af4214c: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT portal_user_id FROM contact WHERE contact_id = 125 AND account_id = 9 AND active = 1 AND is_primary = false;",
            "SELECT case_id FROM customer_case WHERE case_id = 1233 AND account_id = 9 AND contact_id = 125 AND contact_id = 125 AND installed_product_id = 48 AND channel = 'web' AND priority = 'critical' AND state = 'new';"
          ]
        }
      },
      files: {
        "verifiers.json": "065c08e68ef1b95e0186fbf6e6fce4616e664ffd1467e8c0efff851934dcf671"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251205_101915_742_d4a463c3_8eac8077: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) \nFROM knowledge AS k\nWHERE k.title = 'Restore PA-3220 connection queue and restart monitoring service'\n  AND k.state = 'published'\n  AND k.visibility = 'external'\n  AND k.owner_id = 32\n  AND k.product_id = 128;\n",
            "SELECT COUNT(*)\nFROM interaction AS i\nWHERE i.case_id = 5\n  AND i.account_id = 1\n  AND i.contact_id = 123\n  AND i.channel = 'email'\n  AND i.status = 'handled'\n  AND i.interacted_user = 32;\n",
            "SELECT COUNT(*)\nFROM notification AS n\nWHERE n.case_id = 5\n  AND n.email = 'elizabeth.chase32@servicenow.com'\n  AND n.type = 'solution_proposal'\n  AND n.knowledge_id = 370;\n",
            "SELECT COUNT(*)\nFROM customer_case AS c\nWHERE c.case_id = 10\n  AND c.state = 'closed';\n",
            "SELECT COUNT(*)\nFROM customer_case AS c\nWHERE c.case_id = 5\n  AND c.state = 'resolved';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "1e7f26bf2acd5373681332158ad778d07d6ac9a1c6f5709e3cb9eb02fca51144"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251205_135905_848_391f1eff_9344499e: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 379 AND assigned_to = 656 AND state = 'in_progress';",
            "SELECT COUNT(*) FROM case_sla WHERE case_sla_id = 757 AND stage = 'in_progress';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 379 AND knowledge_id = 57 AND used_as = 'suggested';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 379 AND assigned_to = 656 AND state = 'in_progress';",
            "SELECT COUNT(*) FROM case_sla WHERE case_sla_id = 757 AND stage = 'in_progress';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 379 AND knowledge_id = 57 AND used_as = 'suggested';"
          ]
        }
      },
      files: {
        "verifiers.json": "ac3f48919e41248a9429da2a3b739cf038c66178bac5d63f074757a186a9a380"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251205_153330_906_a8eea1c0_8c7a6205: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT coverage_hours FROM entitlement WHERE entitlement_id = 73;",
            "SELECT max_cases_per_month FROM entitlement WHERE entitlement_id = 73;",
            "SELECT COUNT(*) FROM entitlement WHERE entitlement_id = 73 AND sys_updated_on IS NOT NULL",
            "SELECT installed_product_id FROM customer_case WHERE case_id = 1233;",
            "SELECT priority FROM customer_case WHERE case_id = 1233 AND channel = 'phone';",
            "SELECT assignment_group_id FROM customer_case WHERE case_id = 1233;",
            "SELECT assigned_to FROM customer_case WHERE case_id = 1233;",
            "SELECT state FROM customer_case WHERE case_id = 1233;",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = 1233 AND sla_def_id = 6;",
            "SELECT stage FROM case_sla WHERE case_id = 1233 AND sla_def_id = 6;",
            "SELECT support_level FROM entitlement WHERE entitlement_id = 73;"
          ]
        }
      },
      files: {
        "verifiers.json": "2c1dcb3918b214456057612123da5fb30f7a438e53f76f5ebfd28a1bb63aa508"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251205_154853_044_d4a463c3_fce76046: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) \nFROM installed_product AS ip\nWHERE ip.installed_product_id = 40\n  AND ip.location_id = 692\n  AND ip.status = 'in_use';\n",
            "SELECT COUNT(*)\nFROM customer_case AS c\nWHERE c.account_id = 8\n  AND c.contact_id = 10\n  AND c.channel = 'alert'\n  AND c.priority = 'low'\n  AND c.state = 'closed';\n ",
            "SELECT COUNT(*)\nFROM notification AS n\nWHERE n.case_id = 1233\n  AND n.email = 'marc.henry@stark-industries.com'\n  AND n.type = 'update';\n",
            "SELECT COUNT(*)\nFROM notification AS n\nWHERE n.case_id = 1233\n  AND n.email = 'tonya.stevens@stark-industries.com'\n  AND n.type = 'update';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "e3f59c31ea9786c7f1249d9ff4136247e7d214a97cbfe406853965b1bdd72a10"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251205_194841_224_391f1eff_136bedae: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND  account_id = 4 AND contact_id = 3 AND product_id = 14 AND channel = 'web' AND priority = 'moderate' AND state = 'new';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 1233 AND knowledge_id = 22 AND used_as = 'suggested';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND  account_id = 4 AND contact_id = 3 AND product_id = 14 AND channel = 'web' AND priority = 'moderate' AND state = 'new';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 1233 AND knowledge_id = 22 AND used_as = 'suggested';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND  account_id = 4 AND contact_id = 3 AND product_id = 14 AND channel = 'web' AND priority = 'moderate' AND state = 'new';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 1233 AND knowledge_id = 22 AND used_as = 'suggested';"
          ]
        }
      },
      files: {
        "verifiers.json": "26f0c5f5953f7274ace1ce37745c3894688ae8a98c1d00bebd9a29c8debbe4e8"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251206_091748_833_a8eea1c0_7775ff15: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT assigned_to FROM customer_case WHERE case_id = 7;",
            "SELECT priority FROM customer_case WHERE case_id = 7;",
            "SELECT escalation FROM customer_case WHERE case_id = 7;",
            "SELECT escalation_reason FROM customer_case WHERE case_id = 7;",
            "SELECT assignment_group_id FROM customer_case WHERE case_id = 7;",
            "SELECT state FROM customer_case WHERE case_id = 7;",
            "SELECT stage FROM case_sla WHERE case_sla_id = 13;",
            "SELECT stage FROM case_sla WHERE case_sla_id = 14;",
            "SELECT has_breached FROM case_sla WHERE case_sla_id = 13;",
            "SELECT COUNT(completed_time) FROM case_sla WHERE case_sla_id = 14;"
          ]
        }
      },
      files: {
        "verifiers.json": "e91169830f6013a9ff96e68daa11dacc27f0ddc36040189af38b07aabdbbf663"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251206_113950_467_6cd2e092_1a268d87: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt FROM customer_case WHERE case_id = 486 AND state = 'new' AND reopen_count = 1 AND channel = 'email' AND contact_id=38;",
            "SELECT COUNT(*) AS cnt FROM customer_case WHERE case_id = 486 AND assignment_group_id = 1 AND assigned_to = 123;"
          ]
        }
      },
      files: {
        "verifiers.json": "aef4ab9f8a1b73a87c23d3a66f34a04cee8e08b836b918a16fd751afb697d1b2"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251206_114027_879_5c0cd3a2_904991cc: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt\nFROM customer_case c\nJOIN product p\n  ON p.product_id = c.product_id\nWHERE c.number = 'CS-0000009'\n  AND c.escalation = 1\n  AND c.state = 'in_progress'\n  AND p.name = 'Juniper EX4300 Variant 31'\n  AND c.short_description LIKE 'Product: Juniper EX4300 Variant 31,%';\n",
            "SELECT COUNT(*) AS cnt\nFROM case_knowledge ck\nJOIN knowledge k\n  ON k.knowledge_id = 243\nJOIN customer_case c\n  ON c.case_id = ck.case_id\nWHERE c.number = 'CS-0000009'\n  AND k.title LIKE '%Juniper EX4300 Variant 31%'\n  AND k.state = 'published'\n  AND ck.used_as = 'applied';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "8f221ba3760c8b9401fd84ce3e7511e528bae486e1e3a41d042f00903f8cf2c3"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251206_130444_802_6cd2e092_8979087f: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS result FROM customer_case WHERE number='CS-0000184' AND assignment_group_id=(SELECT group_id FROM user_group WHERE name='CSM Tier 2 Support');",
            "SELECT COUNT(*) AS result FROM customer_case WHERE number='CS-0000184' AND priority='high';",
            "SELECT COUNT(*) AS result FROM customer_case WHERE number='CS-0000184' AND contact_id=11;",
            "SELECT COUNT(*) AS result FROM case_sla WHERE case_id=(SELECT case_id FROM customer_case WHERE number='CS-0000184') AND sla_def_id=(SELECT sla_def_id FROM sla_definition WHERE name='SLA Response - High (No Pause)') AND stage='in_progress' AND start_time IS NOT NULL;"
          ]
        }
      },
      files: {
        "verifiers.json": "e93ae6093fb9cc4ad41b348d443b0fd509b79243fb522040b2df77ae686bbae3"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251207_012657_395_accab84d_6ec27d2f: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            `SELECT COUNT(*) AS cnt
FROM customer_case cc
JOIN account a ON cc.account_id = a.account_id
JOIN contact c ON cc.contact_id = c.contact_id
JOIN "user" u ON cc.assigned_to = u.user_id
JOIN user_group g ON cc.assignment_group_id = g.group_id
WHERE a.name = 'Initech'
  AND u.first_name = 'Michael'
  AND u.last_name = 'Lee'
  AND g.name = 'CSM Tier 1 Support'
  AND cc.state = 'in_progress'
  AND cc.reopen_count >= 1;`,
            "SELECT COUNT(*) AS cnt\nFROM case_knowledge ck\nJOIN customer_case cc ON ck.case_id = cc.case_id\nJOIN account a ON cc.account_id = a.account_id\nWHERE a.name = 'Initech'\n  AND ck.used_as = 'resolution'\n  AND ck.knowledge_id = 46;",
            "SELECT COUNT(*) AS cnt\nFROM case_knowledge ck\nJOIN customer_case cc ON ck.case_id = cc.case_id\nJOIN account a ON cc.account_id = a.account_id\nWHERE a.name = 'Initech'\n  AND ck.used_as = 'suggested'\n  AND ck.knowledge_id = 170;"
          ]
        }
      },
      files: {
        "verifiers.json": "4d48ec0ff74cb89e9f413ac9922225f2541ce557363ba5de40a4b5325a0a2db7"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251207_174704_642_5c0cd3a2_c124578d: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt\nFROM customer_case c\nJOIN product p\n  ON p.product_id = c.product_id\n AND p.name = 'Enterprise Success Plan Variant 3'\nWHERE c.channel           = 'social'\n  AND c.reopen_count      = 4\n  AND c.priority          = 'high'\n  AND c.state             = 'in_progress';",
            `SELECT COUNT(*) AS cnt
FROM customer_case c
JOIN product p
  ON p.product_id = c.product_id
 AND p.name = 'Enterprise Success Plan Variant 3'
JOIN "user" u
  ON u.user_id    = c.assigned_to
 AND u.first_name = 'Amanda'
 AND u.last_name  = 'Austin'
WHERE c.channel      = 'social'
  AND c.reopen_count = 4
  AND c.priority     = 'high'
  AND c.state        = 'in_progress';`
          ]
        }
      },
      files: {
        "verifiers.json": "636ad8095473ca3945ed6129bd76a7b41517a6ead999909a30bb62270707abef"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251208_035402_755_ad5a67e3_8ca9a646: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            `SELECT COUNT(*) AS cnt
FROM customer_case c
JOIN contact ct
  ON ct.contact_id = c.contact_id
JOIN account a
  ON a.account_id = c.account_id
JOIN "user" u
  ON u.user_id = ct.portal_user_id
JOIN product p
  ON p.product_id = c.product_id
WHERE u.first_name = 'Thomas'
  AND u.last_name  = 'Bailey'
  AND a.name       = 'Initech'
  AND p.name       = 'Docker Enterprise Variant 15'
  AND c.channel    = 'phone'
  AND c.state      = 'in_progress';`,
            `SELECT COUNT(*) AS cnt
FROM case_knowledge ck
JOIN knowledge k
  ON k.knowledge_id = ck.knowledge_id
JOIN product p
  ON p.product_id = k.product_id
JOIN customer_case c
  ON c.case_id = ck.case_id
JOIN contact ct
  ON ct.contact_id = c.contact_id
JOIN account a
  ON a.account_id = ct.account_id
JOIN "user" u
  ON u.user_id = ct.portal_user_id
WHERE u.first_name = 'Thomas'
  AND u.last_name  = 'Bailey'
  AND a.name       = 'Initech'
  AND c.channel    = 'phone'
  AND c.state      = 'in_progress'
  AND c.product_id = p.product_id
  AND p.name       = 'Docker Enterprise Variant 15'
  AND ck.used_as   = 'applied'
  AND k.title LIKE '%Docker Enterprise Variant 15%';`
          ]
        }
      },
      files: {
        "verifiers.json": "3ce27b0c326903fbf04d65d2fe7c75a987106a44f3284dd2bcf0d4824b21c294"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251208_072220_004_99ba2325_74403162: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count FROM user_group_member WHERE group_id = 4 AND user_id = 803;",
            "SELECT COUNT(*) AS count FROM case_sla WHERE case_sla_id = 1 AND stage = 'in_progress' AND has_breached = 1;",
            "SELECT COUNT(*) AS count FROM customer_case WHERE case_id = 1 AND state = 'in_progress' AND assignment_group_id = 4 AND assigned_to = 803;",
            "SELECT COUNT(*) AS count FROM user WHERE email = 'oliver.oats@servicenow.com' AND role = 'agent' AND active = 1 AND location_id = 832;",
            "SELECT COUNT(*) AS count FROM case_sla WHERE case_sla_id = 2 AND stage = 'in_progress' AND has_breached = 1;"
          ]
        }
      },
      files: {
        "verifiers.json": "d303990a8c701f5f785d06588e407e2832b90c2f3dc1b9ef6726f63164e7fe3d"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251208_102635_187_c4ad7a70_43753a9a: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM contact WHERE account_id = 26 AND portal_user_id = 539 AND is_primary = 1;",
            "SELECT COUNT(*) FROM contact WHERE account_id = 26 AND contact_id = 50 AND is_primary = 1;",
            "SELECT COUNT(*) FROM customer_case WHERE account_id = 26 AND contact_id = 51 AND product_id = 179 AND installed_product_id = 139 AND channel = 'alert' AND priority = 'moderate' AND state = 'new' AND short_description LIKE '%Product: Pure Storage FlashArray//X Variant 47, Issue:%';"
          ]
        }
      },
      files: {
        "verifiers.json": "4205f4fc697f84bdd9c93d577cc017dbac4959f8f5f1d9b937e3a80706a00671"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251208_123126_960_c4ad7a70_f974dae7: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND account_id = 44 AND contact_id = 101 AND product_id = 140 AND installed_product_id = 243 AND channel = 'social' AND priority = 'moderate' AND state = 'new' AND short_description LIKE '%Product: Palo Alto Networks PA-3220 Variant 8, Issue:%';",
            "SELECT COUNT(*) FROM interaction WHERE account_id = 44 AND contact_id = 101 AND case_id = 1233 AND channel = 'social' AND status = 'handled';"
          ]
        }
      },
      files: {
        "verifiers.json": "82d3d78ca89748f16b23bbf3cfa0f5ba0feb697eb51337f3b2d4c51187e40c87"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251208_153512_199_46ca2862_3f951375: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt FROM user_group_member WHERE user_id = 6 AND group_id = 50",
            "SELECT COUNT(*) AS cnt FROM user_group_member WHERE member_id = 960 AND  user_id = 31 AND group_id = 50",
            "SELECT COUNT(*) AS cnt FROM user WHERE user_id = 6 AND active = 0",
            "SELECT COUNT(*) AS cnt FROM customer_case WHERE case_id = 525  AND assigned_to = 31",
            "SELECT COUNT(*) AS cnt FROM user_group_member WHERE user_id = 6 AND group_id = 35"
          ]
        }
      },
      files: {
        "verifiers.json": "aad0cc968cd320f3b0da0beb2c0be8458cc260aa23568148323363cf15feef64"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251209_063042_139_66392a82_81ffc0b0: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt FROM customer_case WHERE account_id = 4 AND contact_id = 3 AND product_id = 170 AND installed_product_id = 22 AND state = 'in_progress' AND channel = 'email' AND priority = 'critical' AND reopen_count = 2;",
            "SELECT COUNT(*) AS cnt FROM customer_case c WHERE c.case_id = 88 AND c.assignment_group_id = 10 AND c.assigned_to IN ( SELECT ugm.user_id FROM user_group_member ugm JOIN user u ON u.user_id = ugm.user_id WHERE ugm.group_id = 10 AND u.role = 'manager' AND u.active = 1 );",
            "SELECT COUNT(*) AS cnt FROM notification n WHERE n.case_id = 88 AND n.type = 'update' AND n.email IN ( SELECT u.email FROM user_group_member ugm JOIN user u ON u.user_id = ugm.user_id WHERE ugm.group_id = 11 AND u.role = 'manager' AND u.active = 1 );"
          ]
        }
      },
      files: {
        "verifiers.json": "e96113a651db2e8954acc76c6872d853b1376cb0c07c575e256b5dcb1af92013"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251209_085836_811_a8eea1c0_6bbced3d: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM user WHERE (user_id = 1 AND active = 1) OR (user_id = 803 AND first_name = 'Sarah' AND last_name = 'Connor' AND role = 'agent');",
            "SELECT COUNT(*) FROM product WHERE product_id = 241 AND name = 'Quantum Firewall 5000' AND category = 'hardware' AND lifecycle_state = 'active';",
            "SELECT COUNT(*) FROM user_group_member WHERE group_id = 1 AND user_id = 803;",
            "SELECT COUNT(*) FROM knowledge WHERE kb_number = 'KB000370' AND product_id = 241 AND owner_id = 803 AND state = 'draft';",
            "SELECT COUNT(*) FROM user_group WHERE group_id = 1 AND name = 'CSM Tier 1 Support' AND type = 'support' AND active = 1;"
          ]
        }
      },
      files: {
        "verifiers.json": "af6a9a6ff545b4aa218056235fd0e185dc51105556765df6b6fb37c2ef79ae04"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251209_122452_734_d4a463c3_e5f1961c: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS case_1127_state_cnt\nFROM customer_case AS cc\nWHERE cc.case_id = 1127\nAND cc.state = 'in_progress';\n",
            "SELECT COUNT(*) AS case_888_update_cnt\nFROM customer_case AS cc\nWHERE cc.case_id = 888\nAND cc.priority = 'high'\nAND cc.state = 'resolved';\n",
            "SELECT COUNT(*) AS case_1127_sla_cnt\nFROM case_sla AS s\nWHERE s.case_id = 1127\nAND s.sla_def_id = 1\nAND s.stage = 'in_progress';\n",
            "SELECT COUNT(*) AS case_1127_sla_cnt\nFROM case_sla AS s\nWHERE s.case_id = 1127\nAND s.sla_def_id = 6\nAND s.stage = 'in_progress';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "2f6e4246055624a1e1ced2b7c2cc9a203ebcecccbe86c448dc9bbfe4d7618cb8"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251210_002938_761_897c3e0b_f075229a: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND installed_product_id = 295 AND priority = 'moderate' AND channel = 'community' AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND assignment_group_id = 10;",
            "SELECT COUNT(*) FROM customer_case cc JOIN contact c ON cc.contact_id = c.contact_id WHERE cc.account_id = 52 AND cc.product_id = 133 AND c.is_primary = 1 AND cc.short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.';",
            "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND state = 'in_progress' AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.';",
            "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND installed_product_id = 295 AND priority = 'moderate' AND channel = 'community' AND assignment_group_id = 10 AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.';",
            "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND assignment_group_id = 10 AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.';",
            "SELECT COUNT(*) FROM case_sla cs JOIN customer_case cc ON cs.case_id = cc.case_id JOIN sla_definition sd ON cs.sla_def_id = sd.sla_def_id WHERE cc.account_id = 52 AND cc.product_id = 133 AND sd.metric = 'response' AND sd.applies_to_priority = 'moderate' AND sd.active = 1 AND cc.short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.';",
            "SELECT COUNT(*) FROM case_sla cs JOIN customer_case cc ON cs.case_id = cc.case_id WHERE cc.account_id = 52 AND cc.product_id = 133 AND cs.stage = 'in_progress' AND cs.start_time IS NOT NULL AND cc.short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.';",
            "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND priority = 'moderate' AND channel = 'community' AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.';",
            "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND sys_updated_on > sys_created_on;"
          ]
        }
      },
      files: {
        "verifiers.json": "7012cd93917ad782f94313d1e1d7d1a0e93145b4de799a2848290cc2684f4cf6"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251210_051952_801_99ba2325_a136867b: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count FROM customer_case WHERE case_id = 62 AND account_id = 3 AND product_id = 97 AND state = 'in_progress' AND reopen_count = 1 AND assigned_to = 439 AND assignment_group_id = 4;",
            "SELECT COUNT(*) AS cnt FROM case_knowledge WHERE case_id = 62 AND knowledge_id = 145;"
          ]
        }
      },
      files: {
        "verifiers.json": "11fa0bede6ab7e68799694861255426790a1559e951c5ce854138dfd3c6c6df0"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251210_113549_827_d4a463c3_47b48a98: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS service_healthy_cnt\nFROM product AS p\nWHERE p.name = 'Network Resilience Health Check'\nAND p.category = 'service'\nAND p.lifecycle_state = 'active';\n",
            "SELECT COUNT(*) AS case_888_canceled_cnt\nFROM customer_case AS cc\nWHERE cc.case_id = 888\nAND cc.state = 'canceled';\n",
            "SELECT COUNT(*) AS kb_network_resilience_cnt\nFROM knowledge AS k\nWHERE k.title = 'Network Resilience Health Check Troubleshooting'\nAND k.state = 'published'\nAND k.visibility = 'internal'\nAND k.owner_id = 32\nAND k.product_id = 241;\n",
            "SELECT COUNT(*) AS case_network_resilience_cnt\nFROM customer_case AS cc\nWHERE cc.case_id = 1233 \nAND cc.account_id = 38\nAND cc.contact_id = 84\nAND cc.product_id = 241\nAND cc.channel = 'phone'\nAND cc.priority = 'critical'\nAND cc.state = 'in_progress'\nAND cc.assignment_group_id = 18\nAND cc.escalation = 1\nAND cc.escalation_reason = 'impact';\n",
            "SELECT COUNT(*) AS case_1233_kb_370_cnt\nFROM case_knowledge AS ck\nWHERE ck.case_id = 1233\nAND ck.knowledge_id = 370\nAND ck.used_as = 'suggested';\n",
            "SELECT COUNT(*) AS case_1234_sla_cnt\nFROM case_sla AS cs\nWHERE cs.case_id = 1233\nAND cs.sla_def_id = 1\nAND cs.stage = 'in_progress';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "38a317546706668b593399e4a31db13d57006d383c5f5463f58cbdbe79d7fc13"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251210_145940_356_accab84d_c16e9916: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE case_id = 5\n  AND priority = 'critical'\n  AND escalation = 1\n  AND escalation_reason = 'impact'\n  AND short_description = 'Product: Palo Alto Networks PA-3220, Issue: Major packet drops affecting production - significantly worsened';",
            "SELECT COUNT(*) AS cnt\nFROM case_knowledge\nWHERE case_id = 5\n  AND knowledge_id = 227\n  AND used_as = 'suggested';\n",
            "SELECT COUNT(*) AS cnt\nFROM case_sla\nWHERE case_id = 5\n  AND sla_def_id = 1\n  AND stage = 'in_progress';\n",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE case_id = 5\n  AND email = 'elizabeth.chase32@servicenow.com'\n  AND type = 'update'\n  AND knowledge_id = 227\n  AND status = 'success';\n",
            "SELECT COUNT(*) AS cnt\nFROM case_sla\nWHERE case_id = 5\n  AND sla_def_id = 6\n  AND stage = 'in_progress';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "364bccf6e3dbc48f3a967afbb08d2e0c66ca15e295a630a7200adaa36dfe57ac"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251210_161511_924_2aa6b0ad_1446c2b4: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count\nFROM customer_case c\nJOIN contact ct ON c.contact_id = ct.contact_id\nJOIN user u ON ct.portal_user_id = u.user_id\nJOIN user p ON c.assigned_to = p.user_id\nJOIN user_group g ON c.assignment_group_id = g.group_id\nWHERE u.first_name = 'Jermaine'\n  AND u.last_name = 'Hall'\n  AND c.state = 'in_progress'\n  AND p.first_name = 'Paul'\n  AND p.last_name = 'Moyer'\n  AND g.name = 'Case Triage_4';",
            "SELECT COUNT(*) AS count\nFROM user_group_member ugm\nJOIN user u ON ugm.user_id = u.user_id\nJOIN user_group g ON ugm.group_id = g.group_id\nWHERE u.first_name = 'Paul'\n  AND u.last_name = 'Moyer'\n  AND g.name = 'Case Triage_4';",
            "SELECT COUNT(*) AS count\nFROM notification n\nJOIN customer_case c ON n.case_id = c.case_id\nJOIN contact ct ON c.contact_id = ct.contact_id\nJOIN user u ON ct.portal_user_id = u.user_id\nJOIN user p ON c.assigned_to = p.user_id\nJOIN user_group g ON c.assignment_group_id = g.group_id\nWHERE u.first_name = 'Jermaine'\n  AND u.last_name = 'Hall'\n  AND n.email = u.email\n  AND c.state = 'in_progress'\n  AND p.first_name = 'Paul'\n  AND p.last_name = 'Moyer'\n  AND g.name = 'Case Triage_4'\n  AND n.type = 'report'\n  AND n.status = 'success';"
          ]
        }
      },
      files: {
        "verifiers.json": "523d657884225944a9aae4f69368daa25aa951d17c1b46d283c6ebb818c6781b"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251210_183114_382_99ba2325_071a72ab: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM knowledge WHERE knowledge_id = '370' AND title = 'Thomas Group issue' AND state = 'published' AND visibility = 'internal' AND owner_id = '84';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_id = '944' AND knowledge_id = '370' AND used_as = 'resolution';"
          ]
        }
      },
      files: {
        "verifiers.json": "ff5bc36a00fed3ca58dd015fce1640a985c0b975040d4ce64791add4c4033268"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251211_021838_048_accab84d_a511ee6e: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            `SELECT COUNT(*) AS cnt
FROM "user"
WHERE email = 'susan.garcia@servicenow.com'
  AND active = 0;`,
            `SELECT COUNT(*) AS cnt
FROM customer_case cc
JOIN "user" u ON cc.assigned_to = u.user_id
JOIN user_group g ON cc.assignment_group_id = g.group_id
WHERE cc.number = 'CS-0000001'
  AND u.email = 'stephanie.todd@servicenow.com'
  AND g.name = 'CSM Tier 1 Support'
  AND cc.priority = 'critical';`,
            `SELECT COUNT(*) AS cnt
FROM user_group_member gm
JOIN "user" u ON gm.user_id = u.user_id
JOIN user_group g ON gm.group_id = g.group_id
WHERE u.email = 'stephanie.todd@servicenow.com'
  AND g.name <> 'CSM Tier 1 Support';`
          ]
        }
      },
      files: {
        "verifiers.json": "9e617265f1c53724eb8cd3cbcaef245924e6ad7f048d9a602e3caac62a6dfaf3"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251211_192109_853_99ba2325_b21298a0: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '513' AND state = 'in_progress';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_id = '513' AND knowledge_id = '300' AND used_as = 'suggested';",
            "SELECT COUNT(*) FROM notification WHERE case_id = '513' AND email = 'christopher.lee94@clarkandsons.com' AND type = 'alert' AND knowledge_id = '300';",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = '513' AND stage = 'in_progress' AND sla_def_id = 3;",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = '513' AND stage = 'in_progress' AND sla_def_id = 12;"
          ]
        }
      },
      files: {
        "verifiers.json": "f7a87674b4de1250c265eacc70608ea756ac36bb6de66174e70efdb52cb427ee"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251212_011224_384_accab84d_4ad9b557: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            `SELECT COUNT(*) AS cnt
FROM "user" u
JOIN contact c ON c.portal_user_id = u.user_id
JOIN account a ON a.account_id = c.account_id
WHERE u.user_id = 622
  AND u.email = 'derek.blake7@globex.com'
  AND a.account_id = 4
  AND a.name = 'Globex'
  AND c.contact_id = 3
  AND c.active = 1
  AND c.is_primary = 1;
`,
            "SELECT COUNT(*) AS cnt\nFROM contact\nWHERE contact_id = 2\n  AND account_id = 4\n  AND active = 1\n  AND is_primary = 0;\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE case_id = 1233\n  AND number = 'CS-0001233'\n  AND account_id = 4\n  AND contact_id = 3\n  AND product_id = 123\n  AND channel = 'email'\n  AND priority = 'moderate'\n  AND state = 'new';",
            "SELECT COUNT(*) AS cnt\nFROM case_knowledge ck\nJOIN knowledge k ON k.knowledge_id = ck.knowledge_id\nWHERE ck.case_id = 1233\n  AND ck.knowledge_id = 189\n  AND ck.used_as = 'suggested'\n  AND k.product_id = 123\n  AND k.state = 'published';\n",
            "SELECT COUNT(*) AS cnt\nFROM notification\nWHERE case_id = 1233\n  AND knowledge_id = 189\n  AND email = 'derek.blake7@globex.com'\n  AND type = 'solution_proposal'\n  AND status = 'success';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "d55df25f20f6d632adadf292f00a338c521f3b264539ae583c72c0e9cc6e5be0"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251212_081413_439_66392a82_7eb34f57: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt FROM knowledge WHERE knowledge_id = 101 AND product_id = 67 AND state = 'published';\n",
            "SELECT COUNT(*) AS cnt FROM case_knowledge WHERE case_id = 26 AND knowledge_id = 101 AND used_as = 'applied';\n",
            "SELECT COUNT(*) AS cnt FROM user_group_member WHERE group_id = 13 AND user_id = 37;\n",
            "SELECT COUNT(*) AS cnt FROM customer_case WHERE case_id = 26 AND assignment_group_id = 13 AND assigned_to = 37 AND state = 'in_progress';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "7ed9e04ea3a13ab7625069aab70689daea4723110acdad1a28154d2b97bb6187"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251212_222304_435_66392a82_815cd745: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt FROM user WHERE user_id = 3 AND first_name = 'Tabitha' AND last_name = 'Bullock' AND active = 0;",
            "SELECT COUNT(*) AS cnt FROM customer_case WHERE case_id IN (251, 1142) AND assigned_to = 496 AND assignment_group_id = 44;",
            "SELECT COUNT(*) AS cnt FROM user_group_member WHERE group_id = 44 AND user_id = 496;",
            "SELECT COUNT(*) AS cnt FROM notification n JOIN customer_case c ON n.case_id = c.case_id JOIN contact ct ON c.contact_id = ct.contact_id JOIN user u ON ct.portal_user_id = u.user_id WHERE c.case_id = 251 AND u.email = 'brandon.davis@vehementcap.com' AND n.type = 'report' AND n.status = 'success';",
            "SELECT COUNT(*) AS cnt FROM notification n JOIN customer_case c ON n.case_id = c.case_id JOIN contact ct ON c.contact_id = ct.contact_id JOIN user u ON ct.portal_user_id = u.user_id WHERE c.case_id = 1142 AND u.email = 'david.trujillo@hernandezbarnettandstewart.com' AND n.type = 'report' AND n.status = 'success';"
          ]
        }
      },
      files: {
        "verifiers.json": "e1b4b0b0ae85724c2260f96199eefe061c00552c476a4d0eb0e647184b415d4d"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251231_123548_425_8cd8e61e_9303271e: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM interaction WHERE interaction_id = 80 AND status = 'handled';",
            `SELECT COUNT(*) FROM notification WHERE case_id = "80" AND type = 'solution_proposal' AND email = 'derek.blake7@globex.com' AND knowledge_id = '7';`,
            "SELECT COUNT(*) FROM case_knowledge WHERE case_id = 80 AND knowledge_id = 7 AND used_as = 'suggested';"
          ]
        }
      },
      files: {
        "verifiers.json": "3ea7cd6f9701e0b0524a204da0dbed646384b1a9a731726c1a641a348b268fa7"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251231_152332_133_ad5a67e3_2a4e226c: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 5 AND knowledge_id = 195 AND used_as = 'applied';",
            "SELECT COUNT(*)\nFROM knowledge\nWHERE knowledge_id = 195\n  AND state = 'published';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "be5b37d51c83bebb299b29b5eb4a2651f33463b8bdaf7bd5b42c3d3237fec0c5"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251231_162628_797_a8eea1c0_0a53db6c: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM contract WHERE account_id = 8 AND contract_type = 'support' AND status = 'active' AND contract_id = 154 AND end_date = '2026-11-18';",
            "SELECT COUNT(*) FROM contract WHERE contract_id = 154 AND sys_updated_on IS NOT NULL;",
            "SELECT COUNT(*) FROM entitlement WHERE account_id = 8 AND product_id = 140 AND contract_id = 154 AND support_level = 'enterprise' AND coverage_hours = 'h24x7' AND active = 1;",
            "SELECT COUNT(*) FROM contract WHERE contract_id = 154 AND sys_updated_on > '2025-11-18';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND account_id = 8 AND product_id = 140 AND installed_product_id = 42 AND priority = 'critical';",
            "SELECT COUNT(*) FROM contact WHERE contact_id = 10 AND sys_updated_on IS NOT NULL;",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND assignment_group_id = 18;",
            "SELECT COUNT(*) FROM user_group WHERE group_id = 18 AND sys_updated_on IS NOT NULL;",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND state = 'in_progress';",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = 1233 AND sla_def_id = 6 AND stage = 'in_progress';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_id = 1233 AND knowledge_id = 210 AND used_as = 'suggested';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND sys_updated_on IS NOT NULL;"
          ]
        }
      },
      files: {
        "verifiers.json": "28f0a1bfbf1e2bc9ab87d6ff308e76101a89615935fff987065e96b09ee94464"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20251231_164213_376_00364ece_724e98d5: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT count(*) as count\nFROM user\nWHERE first_name = 'Diana'\n  AND last_name = 'Johnson'\n  AND active = False;",
            "SELECT COUNT(*) AS count\nFROM customer_case c\nJOIN user u ON c.assigned_to = u.user_id\nWHERE c.number IN ('CS-0000115', 'CS-0000179')\n  AND c.state NOT IN ('canceled', 'closed', 'resolved')\n  AND u.first_name = 'Casey'\n  AND u.last_name = 'Green';",
            "SELECT COUNT(*) AS count\nFROM customer_case c\nJOIN user u ON c.assigned_to = u.user_id\nJOIN user_group ug ON c.assignment_group_id = ug.group_id\nWHERE c.number = 'CS-0000179'\n  AND u.first_name = 'Casey'\n  AND u.last_name = 'Green'\n  AND ug.name = 'Case Assignment_3';",
            "SELECT COUNT(*) AS count\nFROM user u\nJOIN user_group_member ugm ON u.user_id = ugm.user_id\nJOIN user_group ug ON ugm.group_id = ug.group_id\nWHERE u.first_name = 'Casey'\n  AND u.last_name = 'Green'\n  AND ug.name = 'Case Assignment_3';",
            "SELECT COUNT(*) AS count\nFROM notification n\nJOIN customer_case c ON n.case_id = c.case_id\nJOIN contact ct ON c.contact_id = ct.contact_id\nJOIN user u ON ct.portal_user_id = u.user_id\nWHERE c.number = 'CS-0000179'\n  AND n.status = 'success'\n  AND n.type = 'report';"
          ]
        }
      },
      files: {
        "verifiers.json": "a97d38b96ded62ae1289b49c6e08ec0969e3cc5ff6f8c8b542f6853575858bff"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260101_043715_660_a8eea1c0_7304e48e: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT city FROM location WHERE location_id = 907;",
            "SELECT state FROM knowledge WHERE knowledge_id = 209;",
            "SELECT COUNT(*) FROM installed_product WHERE installed_product_id = 301 AND location_id = 907 AND product_id = 139;",
            "SELECT COUNT(*) FROM location WHERE location_id = 907 AND name = 'Stark Industries - New Lab' AND active = 1;",
            "SELECT status FROM installed_product WHERE installed_product_id = 301;",
            "SELECT COUNT(*) FROM contract WHERE contract_id = 154 AND account_id = 8 AND status = 'active';",
            "SELECT end_date FROM contract WHERE contract_id = 154;",
            "SELECT COUNT(*) FROM entitlement WHERE entitlement_id = 432 AND product_id = 139 AND support_level = 'enterprise' AND coverage_hours = 'h24x7';",
            "SELECT contract_id FROM entitlement WHERE entitlement_id = 432;",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND priority = 'critical' AND installed_product_id = 301;",
            "SELECT contact_id FROM customer_case WHERE case_id = 1233;",
            "SELECT assigned_to FROM customer_case WHERE case_id = 1233;",
            "SELECT COUNT(*) FROM user_group_member WHERE user_id = 127 AND group_id = 2;",
            "SELECT state FROM customer_case WHERE case_id = 1233;",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = 1233 AND sla_def_id = 6 AND stage = 'in_progress';",
            "SELECT applies_to_priority FROM sla_definition WHERE sla_def_id = 6;",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_id = 1233 AND knowledge_id = 209 AND used_as = 'suggested';",
            "SELECT COUNT(*) FROM notification WHERE case_id = 1233 AND email = 'marc.henry@stark-industries.com' AND type = 'solution_proposal';",
            "SELECT knowledge_id FROM notification WHERE case_id = 1233 AND email = 'marc.henry@stark-industries.com';"
          ]
        }
      },
      files: {
        "verifiers.json": "cd12d5553a85af469c6307ce4346e37f95a64ad80c7d6837ac49602d1f92ee34"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260101_074825_586_a8eea1c0_e596bab2: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM installed_product WHERE installed_product_id = 42 AND account_id = 8 AND product_id = 140 AND serial_number = 'P140-898548-8853' AND status = 'repair';",
            "SELECT COUNT(*) FROM installed_product WHERE installed_product_id = 301 AND account_id = 8 AND product_id = 140 AND location_id = 817 AND serial_number = 'RMA-STARK-001' AND status = 'in_use';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 181 AND priority = 'critical' AND escalation = 1 AND escalation_reason = 'impact';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 181 AND state = 'in_progress';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 181 AND assignment_group_id = 10;",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 181 AND installed_product_id = 301 AND product_id = 140;",
            "SELECT COUNT(*) FROM case_sla WHERE case_sla_id = 2465 AND case_id = 181 AND sla_def_id = 6 AND stage = 'in_progress' AND has_breached = 0;",
            "SELECT COUNT(*) FROM notification WHERE notification_id = 734 AND case_id = 181 AND email = 'marc.henry@stark-industries.com' AND type = 'update' AND status = 'success';"
          ]
        }
      },
      files: {
        "verifiers.json": "b1b19756b33f5ef0d8e9f6e244e79d66b6bf57acb62293d0a4fe2c4c70a9f746"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260101_111750_695_30600918_80637585: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE number = 'CS-0000020' AND state = 'in_progress' AND assigned_to IS NULL AND priority = 'critical' AND assignment_group_id = 1 AND escalation_reason= 'customer_request' AND escalation =true;",
            "SELECT COUNT(*) FROM notification WHERE case_id = 20 AND email = 'joanne.simpson@servicenow.com' AND type = 'update' AND notification_id=734;",
            "select COUNT(*) from case_sla WHERE (case_sla_id = 39 OR case_sla_id = 40) AND (sla_def_id = 11 OR sla_def_id = 7) AND case_id = 20 AND stage = 'canceled';",
            "select COUNT(*) from case_sla WHERE (case_sla_id = 2465 OR case_sla_id = 2466) AND (sla_def_id = 1 OR sla_def_id = 6 ) AND case_id = 20 AND stage = 'in_progress';"
          ]
        }
      },
      files: {
        "verifiers.json": "39e2340b61ed7d80a1bc560fe8a2b8531d350f7f03bf5b6a4f7882f6c235de12"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260101_122222_300_ad5a67e3_3757206c: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM contract c JOIN account a ON a.account_id = c.account_id WHERE a.name = 'Wayne Enterprises' AND c.contract_type = 'support' AND c.status = 'active' AND c.start_date = '2026-01-01' AND c.end_date = '2026-12-31' AND c.contract_price = 150000;",
            "SELECT COUNT(*) FROM entitlement e JOIN account a ON a.account_id = e.account_id JOIN product p ON e.product_id = p.product_id WHERE a.name = 'Wayne Enterprises' AND e.support_level = 'premium' AND e.coverage_hours = 'h24x7' AND e.max_cases_per_month = 50 AND e.active = 1 AND p.name = 'Windows Server 2022 Datacenter';",
            "SELECT COUNT(*) FROM customer_case cc JOIN account a ON cc.account_id = a.account_id JOIN contact c ON cc.contact_id = c.contact_id JOIN product p ON cc.product_id = p.product_id WHERE a.name = 'Wayne Enterprises' AND p.name = 'Windows Server 2022 Datacenter' AND cc.short_description = 'SSL termination issue on Windows Server node' AND cc.channel = 'phone' AND cc.priority = 'high' AND cc.state = 'in_progress' AND c.is_primary = 1 AND c.active = 1 AND cc.sys_updated_on > cc.sys_created_on;",
            "SELECT COUNT(*) FROM case_sla cs JOIN customer_case cc ON cc.case_id = cs.case_id JOIN sla_definition s ON s.sla_def_id = cs.sla_def_id WHERE cc.short_description = 'SSL termination issue on Windows Server node' AND s.name = 'SLA Response - High' AND s.metric = 'response' AND cs.stage = 'in_progress';",
            "SELECT COUNT(*) FROM entitlement e JOIN contract c ON e.contract_id = c.contract_id JOIN account a ON c.account_id = a.account_id WHERE a.name = 'Wayne Enterprises' AND c.contract_type = 'support' AND c.start_date = '2026-01-01' AND e.support_level = 'premium' AND e.coverage_hours = 'h24x7';"
          ]
        }
      },
      files: {
        "verifiers.json": "cb6fbf500761332425d67e1a33c6566c9b3a4ececa9cce362899c10b0eb60799"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260101_162109_100_a8eea1c0_e88250ef: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM user_group_member WHERE group_id = 1 AND user_id = 3 AND member_id IS NOT NULL;",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1 AND number = 'CS-0000001' AND assignment_group_id = 1 AND assigned_to = 3 AND state = 'in_progress' AND channel = 'email' AND account_id = 1 AND product_id = 128;",
            "SELECT COUNT(*) FROM case_sla WHERE case_sla_id = 2 AND case_id = 1 AND sla_def_id = 6 AND stage = 'in_progress' AND has_breached = 0 AND completed_time IS NULL;",
            "SELECT COUNT(*) FROM knowledge WHERE knowledge_id = 195 AND kb_number = 'KB-0000195' AND state = 'published' AND product_id = 128 AND visibility = 'internal';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 3 AND case_id = 10 AND knowledge_id = 195 AND used_as = 'resolution';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_id = 1 AND knowledge_id = 195 AND used_as = 'suggested';",
            "SELECT COUNT() FROM user WHERE (user_id = 3 AND active = 1 AND role = 'agent') OR (user_id = 1 AND active = 0 AND role = 'agent') HAVING COUNT() = 2;",
            "SELECT COUNT(*) FROM sla_definition WHERE sla_def_id = 6 AND metric = 'resolution' AND applies_to_priority = 'critical' AND pause_on_pending = 1 AND active = 1;",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1 AND account_id = 1 AND contact_id = 123 AND product_id = 128 AND installed_product_id = 3 AND priority = 'critical' AND escalation = 1 AND escalation_reason = 'urgency' AND reopen_count = 0 AND sys_created_on = '2025-08-27 15:34:44' AND closed_on IS NULL;"
          ]
        }
      },
      files: {
        "verifiers.json": "ea2a792c1c4ef7c977054382f9fd4e858aa14fbc0fcc4b7ddb3af10a0670fdd5"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260101_191529_659_a8eea1c0_27d3bf1b: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT count(*) FROM customer_case WHERE case_id = 1233 AND account_id = 3 AND product_id = 48 AND priority = 'critical';",
            "SELECT status FROM installed_product WHERE installed_product_id = 14;",
            "SELECT assignment_group_id FROM customer_case WHERE case_id = 1233;",
            "SELECT assigned_to FROM customer_case WHERE case_id = 1233;",
            "SELECT count(*) FROM case_sla WHERE case_id = 1233 AND sla_def_id = 6;",
            "SELECT stage FROM case_sla WHERE case_id = 1233 AND sla_def_id = 6;",
            "SELECT COUNT(sys_updated_on) FROM installed_product WHERE installed_product_id = 14 AND status = 'repair' AND sys_updated_on IS NOT NULL;",
            "SELECT channel FROM customer_case WHERE case_id = 1233;",
            "SELECT count(*) FROM interaction WHERE case_id = 1233;",
            "SELECT status FROM interaction WHERE interaction_id = 1233;",
            "SELECT count(*) FROM customer_case WHERE case_id = 1233 AND account_id = 3 AND product_id = 48 AND priority = 'critical';",
            "SELECT status FROM installed_product WHERE installed_product_id = 14;",
            "SELECT assignment_group_id FROM customer_case WHERE case_id = 1233;",
            "SELECT assigned_to FROM customer_case WHERE case_id = 1233;",
            "SELECT count(*) FROM case_sla WHERE case_id = 1233 AND sla_def_id = 6;",
            "SELECT stage FROM case_sla WHERE case_id = 1233 AND sla_def_id = 6;",
            "SELECT COUNT(sys_updated_on) FROM installed_product WHERE installed_product_id = 14 AND status = 'repair' AND sys_updated_on IS NOT NULL;",
            "SELECT channel FROM customer_case WHERE case_id = 1233;",
            "SELECT count(*) FROM interaction WHERE case_id = 1233;",
            "SELECT status FROM interaction WHERE interaction_id = 1233;"
          ]
        }
      },
      files: {
        "verifiers.json": "262edb99948e90898fe779fbf8e1ec8f4e4e33699fe250b2c83ef10d3fe23d30"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260101_202840_239_a8eea1c0_0f425b23: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT assigned_to FROM customer_case WHERE case_id = 504 AND assignment_group_id = 18;",
            "SELECT COUNT(*) FROM user WHERE email = 'liam.oconnell@servicenow.com' AND user_id = 803 AND role = 'agent' AND active = 1 AND location_id = 3;",
            "SELECT COUNT(*) FROM user_group_member WHERE group_id = 18 AND user_id = 803;",
            "SELECT state FROM customer_case WHERE case_id = 504 AND priority = 'critical';",
            "SELECT reopen_count FROM customer_case WHERE case_id = 504;",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 216;",
            "SELECT COUNT(*) FROM knowledge WHERE knowledge_id = 370 AND visibility = 'internal' AND owner_id = 3 AND title = 'Failed Resolution Analysis - Managed Network Services Variant 41: Protocol Mismatch Root Cause';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_id = 504 AND knowledge_id = 370 AND used_as = 'suggested';",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = 504 AND sla_def_id = 1 AND stage = 'in_progress';",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = 504 AND sla_def_id = 6 AND stage = 'in_progress';",
            "SELECT COUNT(*) FROM entitlement WHERE entitlement_id = 216 AND account_id = 23 AND active = 1  AND support_level = 'enterprise';",
            "SELECT location_id FROM user WHERE user_id = 3 AND role = 'agent';",
            "SELECT sys_updated_on IS NOT NULL FROM customer_case WHERE case_id = 504;",
            "SELECT state FROM knowledge WHERE knowledge_id = 370;"
          ]
        }
      },
      files: {
        "verifiers.json": "7aed5c97dbe10b7e3345b311e650b720849d730fec64e12a8da2784f781e983f"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260101_233731_695_00364ece_187f2808: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count\nFROM location\nWHERE name = 'TB State Building'\n  AND city = 'sydney'\n  AND country = 'australia'\n  AND active = true;",
            "SELECT COUNT(*) AS count\nFROM user u\nJOIN location l ON u.location_id = l.location_id\nWHERE u.first_name = 'Joanne'\n  AND u.last_name = 'Simpson'\n  AND l.name = 'TB State Building'\n  AND l.city = 'sydney'\n  AND l.country = 'australia';",
            "SELECT COUNT(*) AS count\nFROM user u\nJOIN user_group_member ugm ON u.user_id = ugm.user_id\nJOIN user_group g ON g.group_id = ugm.group_id\nWHERE u.first_name = 'Joanne'\n  AND u.last_name = 'Simpson'\n  AND g.name = 'Proactive Case Monitoring_2';",
            "SELECT COUNT(*) AS count\nFROM customer_case c\nJOIN user u ON c.assigned_to = u.user_id\nJOIN user_group g ON c.assignment_group_id = g.group_id\nWHERE c.number = 'CS-0000299'\n  AND u.first_name = 'Joanne'\n  AND u.last_name = 'Simpson'\n  AND g.name = 'Proactive Case Monitoring_2'\n  AND c.priority = 'critical'\n  AND c.escalation = true\n  AND c.escalation_reason = 'impact';",
            "SELECT COUNT(*) AS count\nFROM notification n\nJOIN user u ON n.email = u.email\nWHERE u.first_name = 'Joanne'\n  AND u.last_name = 'Simpson'\n  AND n.type = 'update'\n  AND n.status = 'success';"
          ]
        }
      },
      files: {
        "verifiers.json": "c55278f6c16bc8924edf82405fa41eec943d572ef598fdd450dcacb18bf5a72a"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_002012_363_00364ece_a3936446: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count\nFROM notification n\nJOIN user u ON n.email = u.email\nWHERE u.first_name = 'Stephanie'\n  AND u.last_name = 'Clark'\n  AND n.type = 'report'\n  AND n.status = 'success'\n  AND n.knowledge_id = 81;",
            "SELECT COUNT(*) AS count\nFROM user u\nWHERE u.first_name = 'Mario'\n  AND u.last_name = 'Perry'\n  AND u.active = 0;",
            "SELECT COUNT(*) AS count\nFROM customer_case cc\nJOIN contact c ON cc.contact_id = c.contact_id\nJOIN user u ON c.portal_user_id = u.user_id\nJOIN product p ON cc.product_id = p.product_id\nWHERE u.first_name = 'Stephanie'\n  AND u.last_name = 'Clark'\n  AND cc.channel = 'email'\n  AND p.name = 'Docker Enterprise Variant 35'\n  AND cc.state = 'new'\n  AND cc.priority = 'high';",
            "SELECT COUNT(*) AS count\nFROM customer_case cc\nJOIN user u ON cc.assigned_to = u.user_id\nJOIN user_group g ON cc.assignment_group_id = g.group_id\nWHERE u.first_name = 'Emily'\n  AND u.last_name = 'Moore'\n  AND g.name = 'Field Service Coordination_2';",
            "SELECT COUNT(*) AS count\nFROM user_group_member ugm\nJOIN user u ON ugm.user_id = u.user_id\nJOIN user_group g ON ugm.group_id = g.group_id\nWHERE u.first_name = 'Emily'\n  AND u.last_name = 'Moore'\n  AND g.name = 'Field Service Coordination_2';"
          ]
        }
      },
      files: {
        "verifiers.json": "ee3d2344825e647fe3c231cd0b47dd6ec3faeccb41352fb36a69180048d94141"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_012109_160_accab84d_686b76ff: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt\nFROM entitlement\nWHERE entitlement_id = 73\n  AND account_id = 8\n  AND product_id = 140\n  AND support_level = 'enterprise'\n  AND coverage_hours = 'h24x7'\n  AND active = 1;",
            "SELECT COUNT(*) AS cnt\nFROM case_sla\nWHERE case_id = 193\n  AND sla_def_id = 1\n  AND stage = 'in_progress';",
            "SELECT COUNT(*) AS cnt\nFROM case_sla\nWHERE case_id = 193\n  AND sla_def_id = 6\n  AND stage = 'in_progress';",
            "SELECT COUNT(*) AS kb_attached_count\nFROM case_knowledge\nWHERE case_id = 193\n  AND knowledge_id = 210\n  AND used_as = 'suggested';"
          ]
        }
      },
      files: {
        "verifiers.json": "c441daecee7cdbe1b917669d824d676316b3502c6f1643be3366eb81c10555de"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_031908_712_accab84d_886a7365: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM user_group_member WHERE user_id = 803 AND group_id = 2;",
            "SELECT assignment_group_id FROM customer_case WHERE case_id = 32;",
            "SELECT assigned_to FROM customer_case WHERE case_id = 32;",
            "SELECT COUNT(*) FROM user WHERE email = 'amelia.jones@servicenow.com' AND role = 'agent' AND location_id = 1;",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = 32 AND sla_def_id = 6;",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 32 AND state = 'in_progress' AND escalation = 1 AND escalation_reason = 'breach_risk';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 30 AND state = 'in_progress' AND escalation = 1 AND escalation_reason = 'urgency';",
            "SELECT state FROM customer_case WHERE case_id = 47;",
            "SELECT COUNT(*) FROM entitlement WHERE account_id = 2 AND product_id = 202 AND active = 1;"
          ]
        }
      },
      files: {
        "verifiers.json": "22740ee4c52af4e631b497a3d261d94492d72a532ebe9b7a2594ada2404bf36c"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_063731_186_d4a463c3_f1c4df9b: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id=515",
            'SELECT COUNT(*) FROM customer_case WHERE case_id=1204 AND escalation=true AND escalation_reason="impact"',
            'SELECT COUNT(*) FROM interaction WHERE channel= "email" AND account_id=52 AND contact_id=120 AND case_id=1204 AND status="handled"\n\n'
          ]
        }
      },
      files: {
        "verifiers.json": "e0b69fc3fd2319cdc4683b556d9ef7308f7cd4adcd6e041da10c3b395f9d0f52"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_080409_151_d4a463c3_56c32265: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM case_sla AS cs WHERE cs.case_sla_id = 9 AND cs.stage = 'completed'",
            "SELECT COUNT(*) FROM case_knowledge AS ck WHERE ck.case_kb_id = 1 AND ck.knowledge_id = 195;",
            "SELECT COUNT(*) FROM case_sla AS cs WHERE cs.case_sla_id = 2465 AND cs.stage = 'canceled'",
            "SELECT COUNT(*) FROM customer_case AS c WHERE c.case_id = 5 AND c.state = 'closed';\n",
            "SELECT COUNT(*) FROM case_sla AS cs WHERE cs.case_sla_id = 10 AND cs.stage = 'completed'"
          ]
        }
      },
      files: {
        "verifiers.json": "ab2fa71c8d621aa3d5d2b18fed78f96f06382ad8847b49ffeea6a49a34d37580"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_080520_113_d4a463c3_90b440a8: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM installed_product WHERE installed_product_id = 4 AND location_id = 803 AND serial_number = 'P237-136518-2272';",
            "SELECT COUNT(*) FROM location WHERE location_id = 803 AND active = true;",
            "SELECT COUNT(*) FROM location WHERE location_id = 804 AND active = false;"
          ]
        }
      },
      files: {
        "verifiers.json": "45a5af65cdfc84b1af3fbf65d33161b832bf761796207c8957e61d1e22a494e9"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_094108_584_a8eea1c0_34a39e46: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS verification_count FROM customer_case WHERE case_id = 1233 AND number = 'CS-0001233' AND account_id = 8 AND contact_id = 10 AND product_id = 25 AND installed_product_id = 40 AND channel = 'phone' AND priority = 'high' AND state = 'new' AND assignment_group_id = 28 AND assigned_to IS NULL AND escalation = 0 AND escalation_reason IS NULL AND reopen_count = 0;",
            "SELECT COUNT(*) AS verification_count FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 1233 AND knowledge_id = 38 AND used_as = 'suggested';",
            "SELECT COUNT(*) AS assignment_updated FROM customer_case WHERE case_id = 1233 AND assignment_group_id = 28;"
          ]
        }
      },
      files: {
        "verifiers.json": "b7a61f786ba2f79647aca8de44def9aee7fcd13007fc2aa6dedfb6002472d17b"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_100510_709_66392a82_3d301c18: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM user_group WHERE name = 'Emergency Entitlement Oversight' AND type = 'support' AND active = 1; ",
            "SELECT COUNT(*) FROM user u JOIN user_group_member ugm ON ugm.user_id = u.user_id WHERE ugm.group_id = 5 AND u.role = 'manager' AND u.active = 1;",
            "SELECT COUNT(*) FROM user_group_member ugm JOIN user_group ug ON ug.group_id = ugm.group_id WHERE ug.name = 'Emergency Entitlement Oversight' AND ug.type = 'support' AND ugm.user_id IN (59, 170, 31);",
            "SELECT COUNT(*) FROM user_group_member ugm JOIN user_group ug ON ug.group_id = ugm.group_id WHERE ug.name = 'Emergency Entitlement Oversight' AND ug.type = 'support' AND ugm.user_id NOT IN (59, 170, 31);",
            "SELECT COUNT(*) FROM user u JOIN user_group_member ugm ON u.user_id = ugm.user_id JOIN user_group ug ON ug.group_id = ugm.group_id WHERE ug.name = 'Emergency Entitlement Oversight' AND ug.type = 'support' AND u.role != 'manager';"
          ]
        }
      },
      files: {
        "verifiers.json": "12d3b79bc9b4577c7d1a1c9fc9268fda06d22492be20b68b108cbc31304c02cf"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_155148_014_accab84d_910b176a: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS case_created\nFROM customer_case\nWHERE case_id = 1233\n  AND account_id = 30\n  AND contact_id = 64\n  AND product_id = 17\n  AND channel = 'email'\n  AND priority = 'high'\n  AND state = 'in_progress' ;",
            "SELECT COUNT(*) AS case_kb_link_exists\nFROM case_knowledge\nWHERE case_id = 1233\n  AND knowledge_id = 27\n  AND used_as = 'suggested';",
            "SELECT COUNT(*) AS sla_def_response_exists\nFROM sla_definition\nWHERE sla_def_id = 2\n  AND name = 'SLA Response - High'\n  AND metric = 'response'",
            "SELECT COUNT(*) AS sla_def_resolution_exists\nFROM sla_definition\nWHERE sla_def_id = 7\n  AND name = 'SLA Resolution - High'\n  AND metric = 'resolution';"
          ]
        }
      },
      files: {
        "verifiers.json": "739a677f31cfa2b4f29ebb71bf0a19308622fdf0c2081cb1808d7d3660bbdd18"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_162857_012_391f1eff_39478d55: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND  account_id = 8 AND contact_id = 10 AND product_id = 25 AND channel = 'web' AND priority = 'moderate' AND state = 'new';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 1233 AND knowledge_id = 38 AND used_as = 'suggested';"
          ]
        }
      },
      files: {
        "verifiers.json": "f45fd85ee94f106670ebb10ae172b8cbe8676907e8cf916956373f0c482c99a8"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_165223_158_99ba2325_67a4a1e9: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM contract WHERE contract_id = 3 and contract_type = 'subscription' AND status = 'active' AND contract_price = 25798",
            "select count(*) from user where user_id=802 and phone is null and location_id=803"
          ]
        }
      },
      files: {
        "verifiers.json": "f0ea34192149ca4a5d19401d2ff643f28729d583f2db8402c5579ceebdfc43d5"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_171008_763_ad5a67e3_cb101d3b: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT stage FROM case_sla WHERE case_sla_id = 2;",
            "SELECT stage FROM case_sla WHERE case_sla_id = 1;",
            "SELECT type FROM notification WHERE notification_id = 734 AND case_id = 1 AND email = 'elizabeth.chase32@servicenow.com';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 1 AND used_as = 'resolution';",
            "SELECT state FROM customer_case WHERE case_id = 1;"
          ]
        }
      },
      files: {
        "verifiers.json": "a11eb330f1f4e869ba4beacd73908b10c8cb591c1e0d67284f5fbfc28bbcbba4"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_172945_725_ad5a67e3_5480e26f: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM installed_product ip JOIN account a ON ip.account_id=a.account_id JOIN product p ON ip.product_id=p.product_id JOIN location l ON ip.location_id=l.location_id WHERE a.name='Umbrella' AND p.name='Red Hat Enterprise Linux 9' AND l.name='Umbrella Site A - Tokyo' AND ip.serial_number='RHEL-UMB-4500' AND ip.status='in_use' AND ip.warranty_end='2026-12-31';",
            "SELECT COUNT(*) FROM user_group_member gm JOIN user u ON gm.user_id=u.user_id JOIN user_group g ON gm.group_id=g.group_id WHERE u.first_name='Travis' AND u.last_name='Wood' AND g.name='Proactive Case Monitoring';",
            "SELECT COUNT(*) FROM customer_case cc JOIN account a ON cc.account_id=a.account_id JOIN product p ON cc.product_id=p.product_id JOIN installed_product ip ON cc.installed_product_id=ip.installed_product_id JOIN contact c ON cc.contact_id=c.contact_id WHERE a.name='Umbrella' AND p.name='Red Hat Enterprise Linux 9' AND ip.serial_number='RHEL-UMB-4500' AND cc.short_description= 'Product: Red Hat Enterprise Linux 9, Issue: node crashes frequently.' AND cc.channel='phone' AND cc.priority='high' AND c.is_primary=1 AND c.active=1;",
            "SELECT COUNT(*) FROM case_sla cs JOIN customer_case cc ON cc.case_id=cs.case_id JOIN sla_definition s ON s.sla_def_id=cs.sla_def_id WHERE cc.short_description='Product: Red Hat Enterprise Linux 9, Issue: node crashes frequently.' AND s.name='SLA Response - High' AND s.metric='response' AND cs.stage='in_progress';",
            "SELECT COUNT(*) FROM customer_case cc JOIN account a ON cc.account_id=a.account_id WHERE a.name='Umbrella' AND cc.short_description='Product: Red Hat Enterprise Linux 9, Issue: node crashes frequently.' AND cc.state='in_progress' AND cc.sys_updated_on > cc.sys_created_on;"
          ]
        }
      },
      files: {
        "verifiers.json": "02e75d3000b1e838630d0d1294a9a6cfb4edce86c10ea2aaba3adcbe2f9e8a64"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260102_210829_972_2aa6b0ad_e3d70e04: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count\nFROM location\nWHERE name = 'Zee Building'\n  AND city = 'mumbai'\n  AND country = 'india';",
            "SELECT COUNT(*) AS count\nFROM user u\nJOIN location l ON u.location_id = l.location_id\nWHERE u.first_name = 'Abraham'\n  AND u.last_name = 'George'\n  AND u.email = 'abraham.george@servicenow.com'\n  AND u.role = 'admin'\n  AND u.active = 1\n  AND l.name = 'Zee Building'\n  AND l.city = 'mumbai'\n  AND l.country = 'india';",
            "SELECT COUNT(*) AS count\nFROM user_group_member ugm\nJOIN user u ON ugm.user_id = u.user_id\nJOIN user_group g ON ugm.group_id = g.group_id\nWHERE u.first_name = 'Kurt'\n  AND u.last_name = 'Fritz'\n  AND g.name = 'Contact Center L2';",
            "SELECT COUNT(*) AS count\nFROM user\nWHERE first_name = 'Kurt'\n  AND last_name = 'Fritz'\n  AND active = 0;",
            "SELECT COUNT(*) AS count\nFROM user_group_member ugm\nJOIN user u ON ugm.user_id = u.user_id\nJOIN user_group g ON ugm.group_id = g.group_id\nWHERE g.name = 'Contact Center L2'\n  AND (\n        (u.first_name = 'Abraham' AND u.last_name = 'George')\n     OR (u.first_name = 'Aaron' AND u.last_name = 'Le')\n      );",
            "SELECT COUNT(*) AS count\nFROM user_group_member ugm\nJOIN user u ON ugm.user_id = u.user_id\nJOIN user_group g ON ugm.group_id = g.group_id\nWHERE u.first_name = 'Aaron'\n  AND u.last_name = 'Le'\n  AND g.name <> 'Contact Center L2';"
          ]
        }
      },
      files: {
        "verifiers.json": "cdfc6c7c48f4eb8b517f856d0d9d3c2540e935032964bc1fd238f7e2ff786150"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260105_191634_257_2aa6b0ad_ea0bbd82: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count\nFROM customer_case cc\nJOIN user u ON cc.assigned_to = u.user_id\nJOIN user_group g ON cc.assignment_group_id = g.group_id\nWHERE cc.number = 'CS-0000280'\n  AND u.first_name = 'William'\n  AND u.last_name = 'Wyatt'\n  AND g.name = 'Proactive Case Monitoring';",
            "SELECT COUNT(*) AS count\nFROM user_group_member ugm\nJOIN user u ON ugm.user_id = u.user_id\nJOIN user_group g ON ugm.group_id = g.group_id\nWHERE u.first_name = 'William'\n  AND u.last_name = 'Wyatt'\n  AND g.name = 'Proactive Case Monitoring';",
            "SELECT COUNT(*) AS count\nFROM notification n\nJOIN customer_case cc ON n.case_id = cc.case_id\nJOIN contact c ON cc.contact_id = c.contact_id\nJOIN user u ON c.portal_user_id = u.user_id\nWHERE cc.number = 'CS-0000280'\n  AND n.email = u.email\n  AND n.type = 'reminder'\n  AND n.status = 'success';"
          ]
        }
      },
      files: {
        "verifiers.json": "d92d038a5b19505cf57b4375d0ca726728b988a25c9109c0e037a6d3aa7aa0fe"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260105_221816_258_00364ece_50f56980: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count\nFROM customer_case cc\nJOIN user_group ug ON cc.assignment_group_id = ug.group_id\nWHERE ug.name = 'Case Triage'\n  AND ug.type = 'support'\n  AND cc.STATE NOT IN ('canceled', 'closed', 'resolved');",
            "SELECT COUNT(*) AS count\nFROM customer_case cc\nJOIN user_group ug ON cc.assignment_group_id = ug.group_id\nJOIN user u ON cc.assigned_to = u.user_id\nWHERE cc.case_id = 1010\n  AND u.first_name = 'Jason'\n  AND u.last_name = 'Smith'\n  AND ug.name = 'Proactive Case Monitoring_4';",
            "SELECT COUNT(*) AS count\nFROM user_group_member ugm\nJOIN user u ON ugm.user_id = u.user_id\nJOIN user_group g ON ugm.group_id = g.group_id\nWHERE u.first_name = 'Jason'\n  AND u.last_name = 'Smith'\n  AND g.name = 'Proactive Case Monitoring_4';",
            "SELECT COUNT(*) AS count\nFROM notification n\nJOIN user u ON n.email = u.email\nWHERE n.type = 'report'\n  AND u.first_name = 'Jason'\n  AND u.last_name = 'Smith'\n  AND n.status = 'success';"
          ]
        }
      },
      files: {
        "verifiers.json": "2fcf6365aad903ec07cd0539676cf3bde507f6cf39a36dbc3b4d851e489b01b8"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_070321_497_accab84d_6f4a8da8: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT count(*) AS successful_updates\nFROM customer_case\nWHERE case_id IN (397, 398, 399, 415, 416, 400, 401, 402, 403, 404, 405)\n  AND priority = 'critical'\n  AND assigned_to = 4;",
            "SELECT COUNT(*) AS cnt FROM customer_case cc JOIN account a ON cc.account_id = a.account_id WHERE a.name = 'Spencer Inc' AND cc.contact_id = 30 AND cc.state IN ('new', 'in_progress', 'pending') AND cc.assigned_to <> 4;"
          ]
        }
      },
      files: {
        "verifiers.json": "984611d56636e954609a4f871cd00657c3ded669d82d69359b63a0bd2a38ac6d"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_073527_320_e6427839_e2e2ac8d: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '700' AND account_id = '31' AND product_id = '83' AND escalation = '1' AND escalation_reason = 'customer_request' AND priority = 'moderate';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '700' AND account_id = '31' AND product_id = '83' AND assigned_to = '103' AND priority = 'moderate';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "d9f700d4e0205731f21f35a709f4b3125aadd4d6ba7e3ae499ad6169e6ab0f5d"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_075904_098_a8eea1c0_a6cfe625: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT is_primary FROM contact WHERE contact_id = 10 AND portal_user_id = 20;",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 181 AND priority = 'critical' AND state = 'in_progress' AND escalation = 1 AND escalation_reason = 'vip';",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = 181 AND sla_def_id = 6 AND stage = 'in_progress';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 181 AND assignment_group_id = 18 AND assigned_to = 177;",
            "SELECT COUNT(*) FROM knowledge WHERE knowledge_id = 103 AND state = 'retired' AND visibility = 'internal';"
          ]
        }
      },
      files: {
        "verifiers.json": "dd32b0b5ca3dd54caa87ebcb79badb3680a3543dbac1f78823ac1124988a1896"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_090444_873_99ba2325_980a3405: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count FROM customer_case WHERE case_id = 842 AND escalation = true AND escalation_reason = 'breach_risk';",
            "SELECT COUNT(*) AS count FROM notification WHERE case_id = 842 AND email = 'carl.brown91@cainryanandduncan.com' AND type = 'solution_proposal';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "3a87fc111fabc4a8cc398caf241e3bdef54fdf360b065e2fe34be429c96953f8"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_133642_894_66392a82_3e083fa5: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt FROM user WHERE user_id = 622 AND active = 1; ",
            "SELECT COUNT(*) AS cnt FROM customer_case c WHERE c.case_id = 88 AND c.account_id = 4 AND c.contact_id = 3 AND c.product_id = 170 AND c.state = 'in_progress' AND c.assignment_group_id = 7 AND c.reopen_count = 1 AND c.assigned_to IN (SELECT ugm.user_id FROM user_group_member ugm JOIN user u ON u.user_id = ugm.user_id WHERE ugm.group_id = 7 AND u.role = 'manager' AND u.active = 1); "
          ]
        }
      },
      files: {
        "verifiers.json": "1dfbe0b27aa02fce5d2c82ee9fa01c2953e15558e512c6b93203a513556e48e3"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_134616_649_e6427839_7dba5a00: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '1041' AND account_id = '45' AND priority = 'critical' AND assigned_to = '72' AND escalation = '0';\n",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_id = '1041' AND case_kb_id = '528' AND used_as = 'suggested' AND knowledge_id = '174';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "a7621c3dccc643744e93388af2678ccf2f9f9b015b8e18f76edc74b85f0c035b"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_145907_700_a8eea1c0_f5bae698: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM user WHERE user_id = 1 AND first_name = 'Thomas' AND last_name = 'Green' AND email = 'thomas.green@servicenow.com' AND role = 'agent' AND active = 1;",
            "SELECT COUNT(*) FROM product WHERE product_id = 241 AND name = 'Integrated Security Policy Audit' AND category = 'service' AND lifecycle_state = 'active';",
            "SELECT COUNT(*) FROM knowledge WHERE knowledge_id = 370 AND kb_number = 'KB000370' AND state = 'published' AND visibility = 'internal' AND product_id = 241 AND owner_id = 1;",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 197 AND number = 'CS-0000197' AND account_id = 8 AND state = 'canceled';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND number = 'CS-0001233' AND account_id = 8 AND contact_id = 10 AND product_id = 241 AND channel = 'phone' AND priority = 'critical' AND state = 'in_progress' AND assignment_group_id = 2 AND escalation = 1 AND escalation_reason = 'impact';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_kb_id = 528 AND case_id = 1233 AND knowledge_id = 370 AND used_as = 'suggested';",
            "SELECT COUNT(*) FROM case_sla WHERE case_sla_id = 2465 AND case_id = 1233 AND sla_def_id = 1 AND stage = 'in_progress' AND has_breached = 0;"
          ]
        }
      },
      files: {
        "verifiers.json": "13b7e3026515fb7737fdbd11b95e0e111fb977bf538d72b86be2058c8567df87"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_151754_319_d4a463c3_41f0af13: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS ip_retired_cnt\nFROM installed_product ip\nWHERE ip.installed_product_id = 182\n  AND ip.status = 'retired';",
            "SELECT COUNT(*) AS case_747_ip_301_cnt\nFROM customer_case cc\nWHERE cc.case_id = 747\n  AND cc.installed_product_id = 301;",
            "SELECT COUNT(*) AS case_768_ip_301_cnt\nFROM customer_case cc\nWHERE cc.case_id = 768\n  AND cc.installed_product_id = 301;",
            "SELECT COUNT(*) AS case_769_ip_301_cnt\nFROM customer_case cc\nWHERE cc.case_id = 769\n  AND cc.installed_product_id = 301;",
            "SELECT COUNT(*) AS notif_747_cnt\nFROM notification n\nWHERE n.case_id = 747\n  AND n.email = 'angela.brooks@phillips-jones.com'\n  AND n.type  = 'update';",
            "SELECT COUNT(*) AS notif_768_cnt\nFROM notification n\nWHERE n.case_id = 768\n  AND n.email = 'angela.brooks@phillips-jones.com'\n  AND n.type  = 'update';",
            "SELECT COUNT(*) AS notif_769_cnt\nFROM notification n\nWHERE n.case_id = 769\n  AND n.email = 'angela.brooks@phillips-jones.com'\n  AND n.type  = 'update';"
          ]
        }
      },
      files: {
        "verifiers.json": "5798dc202fcc9b853a31878b5020be94d19d2983bcc2a6eaec5c6c790d7d66b1"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_155841_121_e6427839_fa425cbe: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM notification WHERE case_id = '1015' AND email = 'andrew.bell58@averyltd.com' AND knowledge_id = '22' AND type = 'solution_proposal';\n",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_id = '1015' AND knowledge_id = '22' AND used_as = 'suggested' AND case_kb_id = '528';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "4961da3ca147b94662435e5c07c04c58448569663dcb9bb8e7a3a583105bae8a"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_161324_272_c4ad7a70_4b3980fc: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE case_id = 71\n  AND account_id = 3              \n  AND product_id = 25             \n  AND state = 'new'\n  AND priority = 'high'\n  AND escalation = 1\n  AND escalation_reason = 'vip';\n",
            "SELECT COUNT(*) AS cnt\nFROM customer_case\nWHERE case_id = 71\n  AND assigned_to = 3             \n  AND assignment_group_id = 30;",
            "SELECT COUNT(*) AS cnt\nFROM user_group_member\nWHERE user_id = 3 \n  AND group_id = 30;",
            "SELECT COUNT(*) AS cnt\nFROM customer_case cc\nJOIN contact c ON cc.contact_id = c.contact_id\nWHERE cc.case_id = 71\n  AND c.account_id = 3            \n  AND c.portal_user_id = 47;     \n"
          ]
        }
      },
      files: {
        "verifiers.json": "617a717be4128f2f761fcbb262b620f7d4eb059f46f29fc25ee7c17ad319ec7b"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_161816_678_a8eea1c0_1ef46cba: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS product_changes_verified FROM product WHERE product_id = 241 AND name = 'Advanced Security Module' AND category = 'software' AND lifecycle_state = 'active';",
            "SELECT COUNT(*) AS user_changes_verified FROM user WHERE (user_id = 1 AND first_name = 'Thomas' AND last_name = 'Green'  AND email = 'thomas.green@servicenow.com' AND active = 1 AND role = 'agent') OR (user_id = 803 AND first_name = 'Lisa' AND last_name = 'Casey'  AND email = 'lisa.casey@servicenow.com' AND active = 1 AND role = 'agent');",
            "SELECT COUNT(*) AS sla_changes_verified FROM sla_definition WHERE sla_def_id = 6 AND name = 'SLA Resolution - Critical' AND metric = 'resolution' AND target_mins = 360 AND applies_to_priority = 'critical' AND pause_on_pending = 1 AND active = 1;",
            "SELECT COUNT(*) AS membership_changes_verified FROM user_group_member WHERE (member_id = 960 AND group_id = 1 AND user_id = 1) OR (member_id = 961 AND group_id = 81 AND user_id = 803);",
            "SELECT COUNT(*) AS case_changes_verified FROM customer_case WHERE case_id = 783 AND number = 'CS-0000783' AND state = 'in_progress' AND assigned_to = 1 AND assignment_group_id = 1 AND priority = 'critical' AND account_id = 34 AND contact_id = 73 AND product_id = 35;",
            "SELECT COUNT(*) AS group_changes_verified FROM user_group WHERE group_id = 81 AND name = 'Security Policy Review' AND type = 'support' AND active = 1;",
            "SELECT(SELECT COUNT(*) FROM user WHERE (user_id = 1 AND active = 1) OR (user_id = 803)) +(SELECT COUNT(*) FROM product WHERE product_id = 241) +(SELECT COUNT(*) FROM sla_definition WHERE sla_def_id = 6 AND target_mins = 360) +(SELECT COUNT(*) FROM user_group_member WHERE member_id IN (960, 961)) +(SELECT COUNT(*) FROM customer_case WHERE case_id = 783 AND state = 'in_progress' AND assigned_to = 1) +(SELECT COUNT(*) FROM user_group WHERE group_id = 81)AS total_verified_changes;"
          ]
        }
      },
      files: {
        "verifiers.json": "a60fbb6d8f6e35cc8ed192b67f8bd624fbc6ad6074bcda99be5dc11080a97065"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_161859_265_00364ece_0e836ce8: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count\nFROM customer_case c\nJOIN product p ON c.product_id = p.product_id\nJOIN contact ct ON c.contact_id = ct.contact_id\nJOIN user u ON ct.portal_user_id = u.user_id\nJOIN user u2 ON c.assigned_to = u2.user_id\nJOIN user_group g ON c.assignment_group_id = g.group_id\nWHERE u.first_name = 'Thomas'\n  AND u.last_name = 'Bailey'\n  AND c.channel = 'email'\n  AND c.priority = 'high'\n  AND c.state = 'new'\n  AND p.name = 'Managed Network Services Variant 17'\n  AND u2.first_name = 'David'\n  AND u2.last_name = 'Smith'\n  AND g.name = 'CSM Tier 1 Support_2';",
            "SELECT COUNT(*) AS count\nFROM user_group_member ugm\nJOIN user u ON ugm.user_id = u.user_id\nJOIN user_group g ON ugm.group_id = g.group_id\nWHERE u.first_name = 'David'\n  AND u.last_name = 'Smith'\n  AND g.name = 'CSM Tier 1 Support_2';",
            "SELECT COUNT(*) AS cnt \nFROM notification n \nWHERE n.case_id = 1233 \n  AND n.email = 'thomas.bailey63@initech.io' \n  AND n.type = 'report' \n  AND n.status = 'success' \n  AND n.knowledge_id IS NULL;",
            "SELECT COUNT(*) AS cnt \nFROM case_knowledge n \nWHERE n.case_id = 1233 \n  AND n.knowledge_id = 315 \n  AND n.used_as = 'suggested' ;"
          ]
        }
      },
      files: {
        "verifiers.json": "58151dad5f6e30a560117491916630fca42479d75282c246b9e60d2e119dd808"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_185201_238_00364ece_8ab4fd80: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count\nFROM customer_case cc\nJOIN product p ON cc.product_id = p.product_id\nJOIN user u ON cc.assigned_to = u.user_id\nJOIN user_group ug ON cc.assignment_group_id = ug.group_id\nJOIN contact c ON cc.contact_id = c.contact_id\nJOIN user cu ON c.portal_user_id = cu.user_id\nWHERE p.name = 'SUSE Linux Enterprise Server 15 Variant 5'\n  AND cc.priority = 'high'\n  AND cc.state = 'new'\n  AND cc.channel = 'email'\n  AND u.first_name = 'Tabitha'\n  AND u.last_name = 'Bullock'\n  AND ug.name = 'Proactive Case Monitoring'\n  AND cu.first_name = 'Marc'\n  AND cu.last_name = 'Henry';",
            "SELECT COUNT(*) AS count\nFROM user_group_member ugm\nJOIN user u ON ugm.user_id = u.user_id\nJOIN user_group g ON ugm.group_id = g.group_id\nWHERE u.first_name = 'Tabitha'\n  AND u.last_name = 'Bullock'\n  AND g.name = 'Proactive Case Monitoring';",
            "SELECT COUNT(*) AS count\nFROM notification n\nJOIN customer_case c ON n.case_id = c.case_id\nWHERE c.number = 'CS-0001233'\n  AND n.type = 'report'\n  AND n.status = 'success'\n  AND n.email = 'marc.henry@stark-industries.com'\n  AND n.knowledge_id IS NULL;"
          ]
        }
      },
      files: {
        "verifiers.json": "82c907788a02aa3047f26106c2ed64e1cd52a69171f8e6b9242448243df94e37"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260106_192119_816_ad5a67e3_87a5a87c: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 53 AND assignment_group_id = 3 AND state = 'in_progress';\n",
            "SELECT COUNT(*) AS count\nFROM entitlement\nWHERE account_id = 3\n  AND product_id = 159\n  AND active = 1\n  AND support_level = 'enterprise';",
            "SELECT COUNT(*) AS open_case_count\nFROM customer_case\nWHERE assignment_group_id = 3\n  AND state NOT IN ('closed', 'canceled', 'resolved');\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 52 AND assignment_group_id = 3 AND state = 'in_progress';\n"
          ]
        }
      },
      files: {
        "verifiers.json": "1e4687d6f653baa56fcec405e2ce0a48cc5566b3954d8e20a59404bd860c0c2d"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260107_111503_670_2aa6b0ad_e9611a77: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '1233' AND account_id = '21' AND installed_product_id IS NULL AND channel = 'email' AND priority = 'critical' AND product_id = '164' AND state = 'new' AND contact_id = '125';",
            "SELECT COUNT(*) FROM contact WHERE contact_id = '125' AND account_id = '21' AND portal_user_id = '784' AND is_primary = '0';",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = '463' AND state = 'canceled';",
            "SELECT COUNT(*) FROM case_knowledge WHERE case_id = '1233' AND knowledge_id = '244' AND used_as = 'suggested';"
          ]
        }
      },
      files: {
        "verifiers.json": "4f81d007ede264c2b8436405c300eafdb6a87d77ed87cdbd8afec8e81dd5f9ba"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260107_162554_472_accab84d_41d2e871: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS case_1233_created\nFROM customer_case\nWHERE case_id = 1233\n  AND account_id = 25\n  AND contact_id = 48\n  AND product_id = 32\n  AND installed_product_id = 134\n  AND channel = 'web'\n  AND priority = 'high';",
            "SELECT COUNT(*) AS case_1234_created\nFROM customer_case\nWHERE case_id = 1234\n  AND account_id = 52\n  AND contact_id = 120\n  AND product_id = 52\n  AND installed_product_id = 293\n  AND channel = 'web'\n  AND priority = 'high';",
            "SELECT COUNT(*) AS case_1233_sla_response\nFROM case_sla\nWHERE case_sla_id = 2465\n  AND case_id = 1233\n  AND sla_def_id = 2;",
            "SELECT COUNT(*) AS case_1233_sla_resolution\nFROM case_sla\nWHERE case_sla_id = 2466\n  AND case_id = 1233\n  AND sla_def_id = 7;",
            "SELECT COUNT(*) AS case_1234_sla_response\nFROM case_sla\nWHERE case_sla_id = 2467\n  AND case_id = 1234\n  AND sla_def_id = 2;",
            "SELECT COUNT(*) AS case_1234_sla_resolution\nFROM case_sla\nWHERE case_sla_id = 2468\n  AND case_id = 1234\n  AND sla_def_id = 7;",
            "SELECT COUNT(*) AS case_kb_link_1233\nFROM case_knowledge\nWHERE case_kb_id = 528\n  AND case_id = 1233\n  AND knowledge_id = 18\n  AND used_as = 'suggested';",
            "SELECT COUNT(*) AS case_kb_link_1234\nFROM case_knowledge\nWHERE case_kb_id = 529\n  AND case_id = 1234\n  AND knowledge_id = 77\n  AND used_as = 'suggested';"
          ]
        }
      },
      files: {
        "verifiers.json": "278fd59e935615952963a0b5635d33d1159fc8d641dd1b63f39fb61d61ffff15"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260107_164033_273_a8eea1c0_c0de2fed: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM installed_product WHERE installed_product_id = 21 AND account_id = 4 AND product_id = 152 AND serial_number = 'P152-537224-3992' AND status = 'retired' AND location_id = 809;",
            "SELECT COUNT(*) FROM installed_product WHERE installed_product_id = 301 AND account_id = 4 AND product_id = 152 AND serial_number = 'P152-648335-99' AND status = 'in_use' AND location_id = 809;",
            "SELECT COUNT(*) FROM installed_product WHERE account_id = 4 AND product_id = 152 AND location_id = 809 AND EXISTS (SELECT 1 FROM installed_product WHERE account_id = 4 AND product_id = 152 AND location_id = 809 AND serial_number = 'P152-537224-3992' AND status = 'retired') AND EXISTS (SELECT 1 FROM installed_product WHERE account_id = 4 AND product_id = 152 AND location_id = 809 AND serial_number = 'P152-648335-99' AND status = 'in_use');",
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 1233 AND number = 'CS-0001233' AND account_id = 4 AND contact_id = 2 AND product_id = 152 AND installed_product_id = 301 AND channel = 'web' AND priority = 'moderate' AND state = 'new' AND assigned_to = 3 AND assignment_group_id IS NULL AND escalation = 0 AND reopen_count = 0 AND closed_on IS NULL;",
            "SELECT COUNT(*) FROM customer_case c INNER JOIN installed_product ip ON c.installed_product_id = ip.installed_product_id WHERE c.case_id = 1233 AND c.installed_product_id = 301 AND ip.status = 'in_use' AND ip.serial_number = 'P152-648335-99' AND NOT EXISTS (SELECT 1 FROM customer_case WHERE case_id = 1233 AND installed_product_id = 21);",
            "SELECT COUNT(*) FROM entitlement WHERE entitlement_id = 32 AND account_id = 4 AND product_id = 152 AND active = 1 AND support_level = 'premium';",
            "SELECT COUNT(*) FROM customer_case c INNER JOIN user u ON c.assigned_to = u.user_id WHERE c.case_id = 1233 AND c.assigned_to = 3 AND u.email = 'tabitha.bullock@servicenow.com' AND u.role = 'agent' AND u.active = 1;",
            "SELECT COUNT(*) FROM customer_case c INNER JOIN installed_product ip ON c.installed_product_id = ip.installed_product_id WHERE c.case_id = 1233 AND ip.status = 'in_use' AND ip.status NOT IN ('retired', 'repair');"
          ]
        }
      },
      files: {
        "verifiers.json": "25b7893c6a7c2c98f7662cc9a81d3dea7005e5408384839637dbfdfe80e0c780"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260108_160928_699_391f1eff_905701cb: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            'SELECT COUNT(*) FROM Interaction WHERE case_id= 58 AND interaction_id = 1233 AND interacted_user= 47 AND status = "open" AND account_id = 3;',
            "SELECT COUNT(*) FROM customer_case WHERE case_id = 58 AND state = 'in_progress' AND priority= 'critical' AND escalation_reason = 'customer_request' AND assigned_to= 59;",
            "SELECT COUNT(*) FROM case_sla WHERE case_id = 58 AND stage = 'in_progress' AND ((sla_def_id = 4 AND case_sla_id = 115) OR (sla_def_id = 9 AND case_sla_id = 116));",
            "SELECT COUNT(*) FROM notification WHERE notification_id = 734 AND case_id = 58 AND type = 'update' AND email = 'michael.ward53@acme.com';"
          ]
        }
      },
      files: {
        "verifiers.json": "047b3be5431c972cfd8b574083555e5148976b130280d344fb3396418059f653"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260121_143201_590_1afb323a_5a03bf03: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM user WHERE user_id=11 AND location_id= 907",
            "SELECT COUNT(*) FROM user_group_member WHERE user_id=11 AND group_id= 81",
            "SELECT COUNT(*) FROM user_group_member WHERE user_id=11 AND group_id= 64",
            "SELECT COUNT(*) FROM user_group_member WHERE user_id=11 AND group_id= 75",
            'SELECT COUNT(*) FROM product WHERE name= "ServiceNow OOOP" AND category="software" AND lifecycle_state="active"\n\n',
            'SELECT COUNT(*) FROM location WHERE plot_no= "1234" AND street="JM Road" AND city="mumbai" AND country="india"\n\n',
            'SELECT COUNT(*) FROM user_group WHERE name= "OOPS Issues Team" AND active=true AND type="support"'
          ]
        }
      },
      files: {
        "verifiers.json": "7c5c32238f863ef4f0d88546ecf50b82b6d63b0bc468eb88506e79e57b2a32d5"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260121_145409_648_1afb323a_4e203caa: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count FROM contract WHERE account_id = '45' AND start_date = '2025-11-15' AND end_date = '2026-11-15' AND status = 'active' AND contract_type = 'support' AND contract_price = '72000';",
            "SELECT COUNT(*) AS count FROM sla_definition WHERE metric = 'response' AND target_mins = 45 AND applies_to_priority = 'high' AND active = 1;",
            "SELECT COUNT(*) AS count FROM entitlement WHERE account_id = '45' AND product_id = '31' AND support_level = 'premium' AND coverage_hours = 'h24x7' AND max_cases_per_month = 15 AND active = 1;",
            "SELECT COUNT(*) AS count FROM sla_definition WHERE metric = 'resolution' AND target_mins = 240 AND applies_to_priority = 'high' AND active = 1;"
          ]
        }
      },
      files: {
        "verifiers.json": "2f986ed78bb30185ed0b0ca1087f4aeeacf3d3a2bac0d9d94ad0ed3f17a448b6"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260121_150447_596_1afb323a_0a1e4085: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS member_added FROM user_group_member WHERE user_id = 219 AND group_id = 36;",
            "SELECT COUNT(*) AS case_modified FROM customer_case WHERE case_id = 122 AND account_id = '5' AND product_id = '174' AND installed_product_id = '25' AND assigned_to = '219' AND priority = 'high' AND state = 'in_progress' AND escalation = 1 AND escalation_reason = 'customer_request';",
            "SELECT COUNT(*) AS low_slas_remaining FROM case_sla WHERE case_id = 122 AND sla_def_id IN (4, 9);\n",
            "SELECT COUNT(*) AS high_sla_applied FROM case_sla WHERE case_id = 122 AND sla_def_id IN (7, 11) AND stage = 'in_progress';"
          ]
        }
      },
      files: {
        "verifiers.json": "82a0c67b28b17e1302e1c25de46708786c20991a56929b23faa4a022d0c2d69c"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260121_162252_344_1afb323a_f878fac7: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count FROM contract WHERE contract_id = 100 AND contract_price = 2678;\n",
            "SELECT COUNT(*) AS count FROM user WHERE user_id = 55 AND phone = '+12125516299' AND location_id = 903;\n",
            "SELECT COUNT(*) AS count FROM contract WHERE contract_id = 101 AND contract_price = 33414;\n"
          ]
        }
      },
      files: {
        "verifiers.json": "f2aac02fbe7a2bdc4625cbc7d6aca2f0484d4bfd1738dc64787cea4e4a9491bb"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260121_163208_054_1afb323a_7f40ee66: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) AS count FROM user WHERE user_id = 55 AND phone = '+12125516299' AND location_id = 903;\n",
            "SELECT COUNT(*) AS count FROM contract WHERE contract_id = 101 AND contract_price = 99108;\n"
          ]
        }
      },
      files: {
        "verifiers.json": "d969c9657cbb54bfbdac90532223034e352ad3eb40624820b1053068583e4356"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    },
    task_20260121_183027_058_1afb323a_c53cb400: {
      native_state: {
        "sn-csm-server": {
          service: "enterpriseops_csm",
          queries: [
            "SELECT COUNT(*) FROM user WHERE first_name = 'Susan' AND last_name = 'Adams' AND email = 'susan.adams075@servicenow.com' AND role = 'agent' AND active = 1;",
            "SELECT COUNT(*) FROM location WHERE name = 'User 803 - Mumbai' AND plot_no = 'Plot 685' AND street = 'Ferguson Neck' AND city = 'mumbai' AND country = 'india' AND active = 1;",
            "SELECT COUNT(*) FROM user_group_member WHERE group_id = '6' AND user_id = '803';\n",
            "SELECT COUNT(*) FROM customer_case WHERE case_id IN (223, 751, 1155) AND assigned_to = 803;",
            "SELECT active FROM user WHERE user_id = 38 AND first_name = 'Samuel' AND last_name = 'Kemp' AND email = 'samuel.kemp@servicenow.com';"
          ]
        }
      },
      files: {
        "verifiers.json": "f6641747a54631a8974c0950be035e4ab4b587427ff8194acde392d32107e082"
      },
      inputs: [
        "/tests/verifiers.json"
      ],
      trees: []
    }
  }
};

// vfs-bench-2/datasets/enterpriseops/graders/index.ts
var PASS = /* @__PURE__ */ Symbol("raises");
function decode(value) {
  if (Array.isArray(value)) return value.map(decode);
  if (value !== null && typeof value === "object") {
    if (Object.hasOwn(value, "__float__")) {
      const v = value.__float__;
      return new PyFloat(typeof v === "number" ? v : v === "inf" ? Infinity : v === "-inf" ? -Infinity : NaN);
    }
    if (Object.hasOwn(value, "__int__")) return BigInt(value.__int__);
    if (Object.hasOwn(value, "__bytes__")) return { __bytes__: value.__bytes__ };
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, decode(v)]));
  }
  return value;
}
function number(v) {
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "number" || typeof v === "bigint") return v;
  if (v instanceof PyFloat) return v.v;
  return void 0;
}
function numEq(a, b2) {
  if (typeof a === "bigint" && typeof b2 === "bigint") return a === b2;
  if (typeof a === "bigint") return Number.isInteger(b2) && a === BigInt(b2);
  if (typeof b2 === "bigint") return Number.isInteger(a) && BigInt(a) === b2;
  return a === b2;
}
function pyEq(a, b2) {
  if (a === null || b2 === null) return a === b2;
  const x = number(a), y = number(b2);
  if (x !== void 0 || y !== void 0) return x !== void 0 && y !== void 0 && numEq(x, y);
  if (typeof a === "string" || typeof b2 === "string") return a === b2;
  if (Array.isArray(a) || Array.isArray(b2)) {
    return Array.isArray(a) && Array.isArray(b2) && a.length === b2.length && a.every((v, i) => pyEq(v, b2[i]));
  }
  const ka = Object.keys(a), kb = Object.keys(b2);
  return ka.length === kb.length && ka.every((k) => Object.hasOwn(b2, k) && pyEq(a[k], b2[k]));
}
function pyOrder(a, b2) {
  const x = number(a), y = number(b2);
  if (x !== void 0 && y !== void 0) {
    if (Number.isNaN(Number(x)) || Number.isNaN(Number(y))) return PASS;
    return x < y ? -1 : x > y ? 1 : 0;
  }
  if (typeof a === "string" && typeof b2 === "string") {
    const ca = Array.from(a, (c) => c.codePointAt(0)), cb = Array.from(b2, (c) => c.codePointAt(0));
    for (let i = 0; i < Math.min(ca.length, cb.length); i++) if (ca[i] !== cb[i]) return ca[i] < cb[i] ? -1 : 1;
    return ca.length < cb.length ? -1 : ca.length > cb.length ? 1 : 0;
  }
  return PASS;
}
function repr2(v) {
  if (v === null || v === void 0) return "None";
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : reprFloat(v);
  if (typeof v === "bigint") return v.toString();
  if (v instanceof PyFloat) return reprFloat(v.v);
  if (typeof v === "string") return reprStr(v);
  if (Array.isArray(v)) return `[${v.map(repr2).join(", ")}]`;
  if (Object.hasOwn(v, "__bytes__")) return `<bytes ${v.__bytes__}>`;
  return `{${Object.entries(v).map(([k, x]) => `${reprStr(k)}: ${repr2(x)}`).join(", ")}}`;
}
var pyStr = (v) => typeof v === "string" ? v : repr2(v);
function extract(rows) {
  if (rows.length === 1 && Object.keys(rows[0]).length === 1) return Object.values(rows[0])[0];
  if (rows.length === 1) return rows[0];
  return rows;
}
function compare(actual, expected, kind) {
  if (kind === "equals") return pyEq(actual, expected);
  if (kind === "greater_than") return pyOrder(actual, expected) === 1;
  if (kind === "less_than") return pyOrder(actual, expected) === -1;
  if (kind === "contains") return typeof expected === "string" && pyStr(actual).includes(expected);
  return false;
}
function scoreState(verifiers, rowsFor) {
  const asked = /* @__PURE__ */ new Map();
  const checks = {};
  let passed = 0;
  verifiers.forEach((verifier, i) => {
    const label = `${i}:${verifier.name ?? ""}`;
    if (verifier.verifier_type !== "database_state") {
      checks[label] = false;
      return;
    }
    const server2 = String(verifier.gym_name);
    const k = asked.get(server2) ?? 0;
    asked.set(server2, k + 1);
    const rows = rowsFor(server2, `query-${k}`).map((row) => decode(row));
    const config = verifier.validation_config ?? {};
    const ok = !(rows.length === 1 && Object.hasOwn(rows[0], "__error__")) && compare(extract(rows), config.expected_value ?? null, config.comparison_type ?? "equals");
    checks[label] = ok;
    passed += Number(ok);
  });
  const reward = verifiers.length > 0 && passed === verifiers.length ? 1 : 0;
  return {
    score: reward,
    checks,
    rewards: { reward, verifiers_passed: passed, verifiers: verifiers.length }
  };
}
var enterpriseops = (c) => {
  const original = scoreState(c.json("/tests/verifiers.json"), (server2, table) => c.rows(server2, table));
  const task = c.input.task;
  const definition = manifest_default.tasks[task];
  if (!definition || !("sn-csm-server" in definition.native_state)) return original;
  let offset = definition.native_state["sn-csm-server"].queries.length;
  const correction = corrections_default[task];
  let base = original;
  if (correction) {
    const checks = correction.checks.map(({ name, expected }) => ({
      name,
      verifier_type: "database_state",
      gym_name: "sn-csm-server",
      validation_config: { expected_value: expected, comparison_type: "equals" }
    }));
    base = scoreState(checks, (server2, table) => {
      const index = Number(table.slice("query-".length));
      return c.rows(server2, `query-${correction.checks[index].row}`);
    });
    offset += correction.queries.length;
  }
  const result = review(task, base, (i) => c.rows("sn-csm-server", `query-${offset + i}`));
  if (result === original) return original;
  return {
    ...result,
    rewards: { ...result.rewards, upstream_score: original.score },
    artifacts: { "reward_details.json": {
      checks: result.checks,
      upstream: { ...original.rewards, checks: original.checks }
    } }
  };
};
var ENTERPRISEOPS_GRADERS = Object.fromEntries(
  Object.keys(manifest_default.tasks).map((task) => [task, enterpriseops])
);
var GRADERS = Object.freeze(ENTERPRISEOPS_GRADERS);

// vfs-bench-2/datasets/enterpriseops/mocks/enterpriseops_csm/schema.sql
var schema_default = `PRAGMA foreign_keys = ON;

BEGIN TRANSACTION;

-- Base tables first so FKs resolve in creation order
CREATE TABLE location (
  location_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(120) NOT NULL,
  plot_no VARCHAR(60),
  street VARCHAR(60),
  city TEXT NOT NULL CHECK (city IN ('new_york','london','mumbai','tokyo','sydney')),
  country TEXT NOT NULL CHECK (country IN ('usa','uk','india','japan','australia')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  sys_created_on DATETIME,
  sys_updated_on DATETIME
);

CREATE TABLE "user" (
  user_id INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name VARCHAR(60) NOT NULL,
  last_name VARCHAR(60) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  phone VARCHAR(30),
  role TEXT NOT NULL CHECK (role IN ('admin','agent','manager','customer')),
  location_id INTEGER,
  active INTEGER NOT NULL CHECK (active IN (0,1)),
  sys_created_on DATETIME,
  sys_updated_on DATETIME,
  FOREIGN KEY (location_id) REFERENCES location (location_id)
);

CREATE TABLE user_group (
  group_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(80) NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('support','backoffice','field','vendor')),
  active INTEGER NOT NULL CHECK (active IN (0,1)),
  sys_created_on DATETIME,
  sys_updated_on DATETIME
);

CREATE TABLE account (
  account_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(120) NOT NULL UNIQUE,
  account_type TEXT NOT NULL DEFAULT 'customer' CHECK (account_type IN ('customer','partner','internal')),
  email_domain VARCHAR(80),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  sys_created_on DATETIME,
  sys_updated_on DATETIME
);

CREATE TABLE product (
  product_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(120) NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK (category IN ('software','hardware','service')),
  product_price INTEGER,
  lifecycle_state TEXT NOT NULL CHECK (lifecycle_state IN ('active','retired')),
  sys_created_on DATETIME,
  sys_updated_on DATETIME
);

-- Depends on account/product/location
CREATE TABLE installed_product (
  installed_product_id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  location_id INTEGER,
  serial_number VARCHAR(60) NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_use' CHECK (status IN ('in_use','in_stock','repair','retired')),
  warranty_end DATE,
  sys_created_on DATETIME,
  sys_updated_on DATETIME,
  FOREIGN KEY (account_id) REFERENCES account (account_id),
  FOREIGN KEY (product_id) REFERENCES product (product_id),
  FOREIGN KEY (location_id) REFERENCES location (location_id)
);

-- Depends on account and user
CREATE TABLE contact (
  contact_id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  portal_user_id INTEGER NOT NULL UNIQUE,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  is_primary INTEGER NOT NULL CHECK (is_primary IN (0,1)),
  sys_created_on DATETIME,
  sys_updated_on DATETIME,
  FOREIGN KEY (account_id) REFERENCES account (account_id),
  FOREIGN KEY (portal_user_id) REFERENCES "user" (user_id)
);

CREATE TABLE contract (
  contract_id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  contract_type TEXT NOT NULL DEFAULT 'support' CHECK (contract_type IN ('support','warranty','subscription')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft','active','suspended','expired')),
  contract_price INTEGER,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  sys_created_on DATETIME,
  sys_updated_on DATETIME,
  FOREIGN KEY (account_id) REFERENCES account (account_id)
);

CREATE TABLE entitlement (
  entitlement_id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  product_id INTEGER,
  contract_id INTEGER,
  support_level TEXT NOT NULL DEFAULT 'standard' CHECK (support_level IN ('standard','premium','enterprise')),
  coverage_hours TEXT NOT NULL DEFAULT 'h8x5' CHECK (coverage_hours IN ('h8x5','h12x6','h24x7')),
  max_cases_per_month INTEGER DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  sys_created_on DATETIME,
  sys_updated_on DATETIME,
  FOREIGN KEY (account_id) REFERENCES account (account_id),
  FOREIGN KEY (product_id) REFERENCES product (product_id),
  FOREIGN KEY (contract_id) REFERENCES contract (contract_id)
);

CREATE TABLE sla_definition (
  sla_def_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(120) NOT NULL UNIQUE,
  metric TEXT NOT NULL CHECK (metric IN ('response','resolution')),
  target_mins INTEGER NOT NULL,
  pause_on_pending INTEGER NOT NULL DEFAULT 1 CHECK (pause_on_pending IN (0,1)),
  applies_to_priority TEXT CHECK (applies_to_priority IN ('critical','high','moderate','low')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  sys_created_on DATETIME,
  sys_updated_on DATETIME
);

-- Depends on account/contact/product/installed_product/user_group/user
CREATE TABLE customer_case (
  case_id INTEGER PRIMARY KEY AUTOINCREMENT,
  number VARCHAR(40) NOT NULL UNIQUE,
  account_id INTEGER NOT NULL,
  contact_id INTEGER NOT NULL,
  product_id INTEGER,
  installed_product_id INTEGER,
  channel TEXT NOT NULL DEFAULT 'web' CHECK (channel IN ('web','email','phone','chat','social','alert','community')),
  priority TEXT NOT NULL DEFAULT 'moderate' CHECK (priority IN ('critical','high','moderate','low')),
  state TEXT NOT NULL DEFAULT 'new' CHECK (state IN ('new','in_progress','pending','resolved','closed','canceled')),
  short_description VARCHAR(120) NOT NULL,
  assignment_group_id INTEGER,
  assigned_to INTEGER,
  escalation INTEGER NOT NULL DEFAULT 0 CHECK (escalation IN (0,1)),
  escalation_reason TEXT CHECK (escalation_reason IN ('urgency','vip','impact','breach_risk','customer_request')),
  reopen_count INTEGER NOT NULL DEFAULT 0 CHECK (reopen_count BETWEEN 0 AND 32767),
  sys_created_on DATETIME,
  sys_updated_on DATETIME,
  closed_on DATETIME,
  FOREIGN KEY (account_id) REFERENCES account (account_id),
  FOREIGN KEY (contact_id) REFERENCES contact (contact_id),
  FOREIGN KEY (product_id) REFERENCES product (product_id),
  FOREIGN KEY (installed_product_id) REFERENCES installed_product (installed_product_id),
  FOREIGN KEY (assignment_group_id) REFERENCES user_group (group_id),
  FOREIGN KEY (assigned_to) REFERENCES "user" (user_id)
);

CREATE TABLE case_sla (
  case_sla_id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id INTEGER NOT NULL,
  sla_def_id INTEGER NOT NULL,
  stage TEXT NOT NULL DEFAULT 'in_progress' CHECK (stage IN ('in_progress','paused','completed','canceled')),
  start_time DATETIME NOT NULL,
  breach_time DATETIME,
  has_breached INTEGER NOT NULL DEFAULT 0 CHECK (has_breached IN (0,1)),
  completed_time DATETIME,
  FOREIGN KEY (case_id) REFERENCES customer_case (case_id),
  FOREIGN KEY (sla_def_id) REFERENCES sla_definition (sla_def_id)
);

CREATE TABLE interaction (
  interaction_id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL CHECK (channel IN ('web','email','phone','chat','social','alert','community')),
  account_id INTEGER,
  contact_id INTEGER,
  case_id INTEGER,
  interacted_user INTEGER,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','handled','closed')),
  started_at DATETIME,
  ended_at DATETIME,
  sys_created_on DATETIME,
  FOREIGN KEY (account_id) REFERENCES account (account_id),
  FOREIGN KEY (contact_id) REFERENCES contact (contact_id),
  FOREIGN KEY (case_id) REFERENCES customer_case (case_id),
  FOREIGN KEY (interacted_user) REFERENCES "user" (user_id)
);

CREATE TABLE knowledge (
  knowledge_id INTEGER PRIMARY KEY AUTOINCREMENT,
  kb_number VARCHAR(40) NOT NULL UNIQUE,
  title VARCHAR(120) NOT NULL,
  body TEXT,
  state TEXT NOT NULL DEFAULT 'published' CHECK (state IN ('draft','published','retired')),
  visibility TEXT NOT NULL DEFAULT 'internal' CHECK (visibility IN ('internal','external')),
  product_id INTEGER,
  owner_id INTEGER,
  sys_created_on DATETIME,
  sys_updated_on DATETIME,
  FOREIGN KEY (product_id) REFERENCES product (product_id),
  FOREIGN KEY (owner_id) REFERENCES "user" (user_id)
);

CREATE TABLE case_knowledge (
  case_kb_id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id INTEGER NOT NULL,
  knowledge_id INTEGER NOT NULL,
  used_as TEXT NOT NULL DEFAULT 'suggested' CHECK (used_as IN ('suggested','applied','resolution')),
  FOREIGN KEY (case_id) REFERENCES customer_case (case_id),
  FOREIGN KEY (knowledge_id) REFERENCES knowledge (knowledge_id)
);

CREATE TABLE notification (
  notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
  case_id INTEGER NOT NULL,
  knowledge_id INTEGER,
  email VARCHAR(120) NOT NULL,
  type TEXT NOT NULL DEFAULT 'other' CHECK (type IN ('report','update','alert','reminder','solution_proposal','next_steps','other')),
  status TEXT CHECK (status IN ('success','failed')),
  sys_created_on DATETIME,
  FOREIGN KEY (case_id) REFERENCES customer_case (case_id),
  FOREIGN KEY (knowledge_id) REFERENCES knowledge (knowledge_id)
);

-- Memberships last (depends on user & user_group)
CREATE TABLE user_group_member (
  member_id INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  sys_created_on DATETIME,
  FOREIGN KEY (group_id) REFERENCES user_group (group_id),
  FOREIGN KEY (user_id) REFERENCES "user" (user_id)
);

COMMIT;
`;

// scripts/datasets/enterpriseops/seed-hashes.json
var seed_hashes_default = {
  db_1762232091750_3ev7dns6b: "d9b854e21f5fff2f585451053cd09ffd3ab0c9913e01a372a5044625629c925b",
  db_1762254390925_u5icw4thh: "71c8e714b920a0f67abd16f06c29818284b741608e0fa3f1a28c1f331aa9e6dc",
  db_1763385405604_2rzj4cvux: "bbd24eb660b2e9864858a5396dadedd7f0f0ad3a13021b6563dc70a33611769d",
  db_1763385425683_sii21stih: "2a74d0cb2655e1ad76603507bcb2d36f5b225fed852fad182f8529713f7969d2",
  db_1763577159980_0hdky2tqf: "e5f6302a7bd0f5f5b9348d1ba0ce8797d1c3476e2d12430e21b5f01253b398b7",
  db_1763711145241_60gul3b8a: "d69f4702d8a0e26b33c6cfdc54d51e02b75650d747b805b37cdcc52567e00d64",
  db_1764161541283_4okzzqdyk: "5dce4be45eea00a10ba52a4ca174166dc1d0276cad5518850ec8b4510271deb0",
  db_1764362667869_fck9ydk1e: "fba4439b6f98c0b29f6e879a707e9ff15d0bb1dc723b4fd1b208c6753fb82c5f",
  db_1764648396893_vwen24yhx: "45ed9b8aa2cfc1f1f3e99d804b9e9d032e3ebcf8aaaccae84f93929f8398c111",
  db_1764743008903_m7bfvy7wb: "5023223f95462aff5d7547a621d23771575f416682f19dee37e20438ae7be0ce",
  db_1764770976094_b37f1eqwl: "4ac2f9d824e72e5d272d8b8edd9a4f7306ed471577b319d779d05093bdcbc4e1",
  db_1764836967885_2ke5eeevf: "7abb9d929ae8ab1facea97f309b69044d742679c338c00eb97c38dd3551fe18b",
  db_1765127762806_vmzizk5bq: "a43074bc32a1f8971bd4d7ec90c9a5748abf1717a6e76b10f8f721e3e5a6c43d",
  db_1765156282356_3owx49qgt: "8401dabc373e6c8e07a61cb7116d2300386071e79fac7feaf61f655834e0a218",
  db_1765277945132_8mrmxiqbi: "2b7cef81ad096ee0f6f51620e2aa8d48de5cbaf932cf5be7a16c0721c0353ee5",
  db_1767172421354_2hvw7ymsn: "8bf55b1fc6ab48da27ccf80b1fa5bd77184429fda0e35296d6768bc545cba15b",
  db_1767372661119_sqfnogxfo: "b380dc7bdb41d1ba206b78184441f5dfeefaf753f1804ba6f89180aa1a4a0576",
  db_1767690175611_j99oc69fi: "ceb3ece34ee528fe3cb30bdb09fb12922e0f55375e1800b7b9b99fb465144423"
};

// scripts/datasets/enterpriseops/corrected-verifiers.json
var corrected_verifiers_default = {
  task_20251201_164641_724_109c89c0_1b29acb9: {
    sha256: "8a934e5ea76689bb67abddec7b7745b2b2e99b54da09a0117c3eb7a56794da07",
    queries: [
      "SELECT COUNT(*) FROM customer_case WHERE case_id IN (77, 78, 82, 83, 93, 97, 98) AND account_id = 4 AND contact_id = 3 AND state IN ('new', 'in_progress', 'pending')",
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 4 AND contact_id = 2 AND state IN ('new', 'in_progress', 'pending')",
      "SELECT COUNT(*) FROM contact WHERE account_id = 4 AND contact_id = 3 AND is_primary = 1 AND active = 1 AND NOT EXISTS ( SELECT 1 FROM contact WHERE account_id = 4 AND contact_id <> 3 AND is_primary = 1)",
      "SELECT COUNT(*) FROM contact WHERE account_id = 4 AND contact_id = 2 AND active = 0 AND is_primary = 0",
      'SELECT COUNT(*) FROM "user" WHERE user_id = 347 AND active = 0',
      "SELECT COUNT(*) = 1 AND MIN(state) = 'new' AS valid FROM customer_case WHERE account_id = 4 AND contact_id = 3 AND case_id > 1232 AND priority = 'moderate'",
      "SELECT COUNT(*) FROM notification WHERE email = 'derek.blake7@globex.com' AND type = 'update' AND case_id IN (SELECT case_id FROM customer_case WHERE account_id = 4 AND contact_id = 3 AND case_id > 1232 AND priority = 'moderate')"
    ]
  },
  task_20251210_002938_761_897c3e0b_f075229a: {
    sha256: "ed9efa4ea08858cb3f10276477cfaec20cd4f90d26474b81de83529fff9205dc",
    queries: [
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND installed_product_id = 295 AND priority = 'moderate' AND channel = 'community' AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND assignment_group_id = 10 AND case_id > 1232;",
      "SELECT COUNT(*) FROM customer_case cc JOIN contact c ON cc.contact_id = c.contact_id WHERE cc.account_id = 52 AND cc.product_id = 133 AND c.is_primary = 1 AND cc.short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND cc.case_id > 1232;",
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND state = 'new' AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND case_id > 1232;",
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND installed_product_id = 295 AND priority = 'moderate' AND channel = 'community' AND assignment_group_id = 10 AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND case_id > 1232;",
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND assignment_group_id = 10 AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND case_id > 1232;",
      "SELECT COUNT(*) FROM case_sla cs JOIN customer_case cc ON cs.case_id = cc.case_id JOIN sla_definition sd ON cs.sla_def_id = sd.sla_def_id WHERE cc.account_id = 52 AND cc.product_id = 133 AND sd.metric = 'response' AND sd.applies_to_priority = 'moderate' AND sd.active = 1 AND cc.short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND cc.case_id > 1232;",
      "SELECT COUNT(*) FROM case_sla cs JOIN customer_case cc ON cs.case_id = cc.case_id WHERE cc.account_id = 52 AND cc.product_id = 133 AND cs.stage = 'in_progress' AND cs.start_time IS NOT NULL AND cc.short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND cc.case_id > 1232;",
      "SELECT COUNT(*) FROM customer_case WHERE account_id = 52 AND product_id = 133 AND priority = 'moderate' AND channel = 'community' AND short_description = 'Product: Dell PowerEdge R740 (Config 1), Issue: is not working as expected.' AND case_id > 1232;"
    ]
  },
  task_20260106_192119_816_ad5a67e3_87a5a87c: {
    sha256: "afa1c11b35b7a5d782becabb0e878b17e2ada818e009b226d57d49f0b149bb9a",
    queries: [
      "SELECT COUNT(*) FROM customer_case WHERE case_id = 53 AND assignment_group_id = 3 AND state = 'in_progress';\n",
      "SELECT COUNT(*) AS count\nFROM entitlement\nWHERE account_id = 3\n  AND product_id = 159\n  AND active = 1\n  AND support_level = 'enterprise';",
      "SELECT COUNT(*) FROM customer_case\n            WHERE assignment_group_id = 3 AND case_id <> 53\n              AND state NOT IN ('closed', 'canceled', 'resolved')",
      "SELECT COUNT(*) FROM customer_case WHERE case_id = 52 AND assignment_group_id = 3 AND state = 'in_progress';\n"
    ]
  },
  task_20260107_162554_472_accab84d_41d2e871: {
    sha256: "92768e998eef9fa20d31b6bd4176609d002650e72ecc7c6d15be0a6586bf530c"
  },
  task_20260108_160928_699_391f1eff_905701cb: {
    sha256: "14c1c9d7b94a26feb368911647f2bb3f90f1310369214f784a3f7b43c40baaa3"
  },
  task_20260121_143201_590_1afb323a_5a03bf03: {
    sha256: "366dbea5cfe6b89d137050239d103856812e9c43cd6471389ce1a3a030d9c3e0"
  },
  task_20260121_145409_648_1afb323a_4e203caa: {
    sha256: "bb7853ab9a14bdaba4f944c330dd24a0040cf92fbd3a7975e50659bd41be77f9"
  },
  task_20260121_150447_596_1afb323a_0a1e4085: {
    sha256: "e1bb1dc921704bffbf75ebd5087d21913ddbe477a0d690d8cbf273aab27ef0b4"
  },
  task_20260121_163208_054_1afb323a_7f40ee66: {
    sha256: "83ed38854566f610eac6a43a798e340cd965a80ae97a27c2537a474076b5fc1e"
  }
};

// scripts/datasets/enterpriseops/worker.mjs
var server = "sn-csm-server";
var db = { file: "csm.sqlite" };
var clock = new Clock();
var fixture;
var sha256 = (text) => createHash("sha256").update(text).digest("hex");
function init({ task, seed, sql, epoch, headers }) {
  if (!Object.hasOwn(manifest_default.tasks, task) || !Object.hasOwn(seed_hashes_default, seed) || sha256(sql) !== seed_hashes_default[seed]) {
    throw new Error("Unrecognized EnterpriseOps task or seed");
  }
  const conn = new Conn(db.file, () => Date.parse(epoch));
  try {
    csm.seed(conn, schema_default, sql);
    conn.execute("CREATE TABLE _seed (db TEXT)");
    conn.execute("INSERT INTO _seed VALUES (?)", [seed]);
    conn.commit();
  } finally {
    conn.close();
  }
  fixture = { task, headers };
  clock.setEpoch(epoch);
}
function grade(verifiers, digest, state, prefix = "") {
  if (sha256(verifiers) !== digest) throw new Error("Unrecognized CSM verifiers");
  const result = scoreState(JSON.parse(verifiers), (name, table) => {
    if (name !== server || !Object.hasOwn(state, prefix + table)) throw new Error("Missing CSM verifier state");
    return state[prefix + table];
  });
  return result;
}
async function request(m) {
  switch (m.op) {
    case "init":
      init(m.fixture);
      return true;
    case "snapshot":
      return { fixture, clock: clock.snapshot(), database: readFileSync(db.file).toString("base64") };
    case "load":
      fixture = m.snapshot.fixture;
      clock.load(m.snapshot.clock);
      writeFileSync(db.file, Buffer.from(m.snapshot.database, "base64"));
      return true;
    case "call": {
      if (m.service !== server || !Object.hasOwn(csm.tools, m.tool)) throw new Error("Unknown CSM tool");
      const reply = await callTool(csm, m.tool, { db, clock, headers: fixture.headers, body: Buffer.from(JSON.stringify(m.args)) });
      return { text: reply.body.toString(), isError: reply.status >= 400 };
    }
    case "state": {
      const { queries } = manifest_default.tasks[fixture.task].native_state[server];
      const now = Date.parse(clock.lastIso());
      const read = (queries2, prefix) => queries2.map((query, index) => {
        const answer = verifierRows(db.file, query, now);
        return [`${prefix}query-${index}`, answer.rows ?? [{ __error__: answer.error }]];
      });
      return Object.fromEntries([
        ...read(queries, ""),
        ...read(outcomesFor(fixture.task).map((c) => c.query), "outcome-"),
        ...read(corrected_verifiers_default[fixture.task]?.queries ?? [], "corrected-")
      ]);
    }
    case "grade": {
      const original = manifest_default.tasks[m.task]?.files["verifiers.json"];
      const correction = corrected_verifiers_default[m.task];
      const upstream = grade(m.upstream_verifiers ?? m.verifiers, original, m.state);
      const base = correction ? grade(m.verifiers, correction.sha256, m.state, correction.queries ? "corrected-" : "") : upstream;
      const result = review(m.task, base, (i) => m.state[`outcome-query-${i}`]);
      const details = { ...result.rewards, checks: result.checks };
      if (result !== upstream) {
        details.upstream_score = upstream.score;
        details.upstream = { ...upstream.rewards, checks: upstream.checks };
      }
      return details;
    }
    default:
      throw new Error("Unknown EnterpriseOps operation");
  }
}
for await (const line of createInterface({ input: process.stdin })) {
  try {
    console.log(JSON.stringify({ result: await request(JSON.parse(line)) }));
  } catch (err) {
    console.log(JSON.stringify({ error: err.message }));
  }
}
