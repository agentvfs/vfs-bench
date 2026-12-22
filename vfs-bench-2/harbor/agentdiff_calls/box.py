"""The Box replica's calls for harbor/agentdiff_compare.py: each scenario a
list of requests, run on a fresh environment and a fresh run of the fake.

A request is ``{"method", "path", "query", "headers", "json" | "raw" (and
"type") | "files" (and "data")}``; ``${n.key}`` names the n-th reply's
value; ``"unordered": True`` compares the reply's lists as multisets, where
Postgres answers in no defined order. Seed ids are the box_default
template's.
"""
HUB = {"box-version": "2025.0"}


def get(path, query=None, **kw):
    return {"method": "GET", "path": path, "query": query, **kw}


def put(path, body, **kw):
    return {"method": "PUT", "path": path, "json": body, **kw}


def post(path, body, **kw):
    return {"method": "POST", "path": path, "json": body, **kw}


def delete(path, **kw):
    return {"method": "DELETE", "path": path, **kw}


def upload(name,
           parent,
           content,
           ctype="text/plain",
           path="/files/content",
           attributes=None):
    import json
    attrs = attributes if attributes is not None else json.dumps({
        "name": name,
        "parent": {
            "id": parent
        }
    })
    return {
        "method": "POST",
        "path": path,
        "data": {
            "attributes": attrs
        },
        "files": {
            "file": [name or "file", content, ctype]
        },
    }


ROOT = "0"
HISTORY = "1660804823"
READINGS = "2113564020"
ETHICS = "3298967046"
BA = "2228309175"
BUENOS = "1206853609"
MACRO = "1973339758"
CENSUS = "9782984299"
CRISIS = "5696874158"
MISFILED = "9979104500"
TYPO = "3266469077"
GUIDE = "3180616460"
CONDITION = "1701916585"
FILTER = "3212140342"

SCENARIOS = {
    "reads": [
        get("/users/me"),
        get("/users/me", {"fields": "id,name,login"}),
        get("/users/me", {"fields": " name , ,status"}),
        get("/folders/0"),
        get("/folders/0", {"fields": "name,item_collection"}),
        get(f"/folders/{HISTORY}", unordered=True),
        get("/folders/123"),
        get(f"/folders/{HISTORY}", headers={"if-none-match": "0"}),
        get(f"/files/{CRISIS}"),
        get(f"/files/{CRISIS}", {"fields": "name,size,tags,sha1"}),
        get(f"/files/{CRISIS}", headers={"if-none-match": "0"}),
        get("/files/1"),
        get(f"/files/{TYPO}"),
        get(f"/files/{MISFILED}"),
        get(f"/files/{CRISIS}/comments"),
        get(f"/files/{CONDITION}/comments", unordered=True),
        get(f"/files/{CONDITION}/comments", {
            "limit": "1",
            "offset": "1"
        }),
        get("/files/1/comments"),
        get(f"/files/{FILTER}/tasks", unordered=True),
        get("/files/1/tasks"),
        get("/comments/7404947855"),
        get("/comments/1"),
        get("/tasks/8610023888"),
        get("/tasks/1"),
        get("/collections"),
        get("/collections", {"fields": "name"}),
        get("/collections", {"offset": "1"}),
        get("/collections/926489"),
        get("/collections/1"),
        get("/collections/926489/items"),
        get("/collections/1/items"),
        get("/hubs"),
        get("/hubs", headers=HUB),
        get("/hubs", {"limit": "2"}, headers=HUB),
        get("/hubs", {
            "limit": "2",
            "marker": "2"
        }, headers=HUB),
        get("/hubs", {"fields": "title"}, headers=HUB),
        get("/hubs/999999", headers=HUB),
        get("/hubs/1", headers=HUB),
        get("/hub_items", headers=HUB),
        get("/hub_items", {"hub_id": "999999"}, headers=HUB),
        get("/hub_items", {"hub_id": "1"}, headers=HUB),
        get("/nothing"),
        {
            "method": "PATCH",
            "path": f"/files/{CRISIS}"
        },
        {
            "method": "POST",
            "path": "/users/me",
            "json": {}
        },
    ],
    "listing": [
        get("/folders/0/items"),
        get(f"/folders/{CENSUS}/items"),
        get(f"/folders/{CENSUS}/items", {
            "limit": "5",
            "offset": "3"
        }),
        get(f"/folders/{HISTORY}/items", {"sort": "id"}),
        get(f"/folders/{HISTORY}/items", {
            "sort": "size",
            "direction": "DESC"
        }),
        get(f"/folders/{HISTORY}/items", {
            "sort": "date",
            "direction": "desc"
        }),
        get(f"/folders/{HISTORY}/items", {"sort": "nope"}),
        get(f"/folders/{HISTORY}/items", {"direction": "up"}),
        get(f"/folders/{HISTORY}/items", {"offset": "99"}),
        get(f"/folders/{HISTORY}/items", {"limit": "-1"}),
        get(f"/folders/{HISTORY}/items", {"offset": "-1"}),
        get(f"/folders/{HISTORY}/items", {"limit": "5000"}),
        get(f"/folders/{HISTORY}/items", {"limit": "x"}),
        get(f"/folders/{HISTORY}/items", {"fields": "name,size"}),
        get(f"/folders/{HISTORY}/items", {
            "limit": "3",
            "offset": "6"
        }),
        get(f"/folders/{HISTORY}/items", {"limit": "0"}),
        get("/folders/42/items"),
        get(f"/folders/{MACRO}/items", {
            "sort": "name",
            "direction": "DESC"
        }),
    ],
    "search": [
        get("/search", {"query": "crisis"}, unordered=True),
        get("/search", {
            "query": "crisis",
            "type": "file"
        }, unordered=True),
        get("/search", {
            "query": "history",
            "type": "folder"
        }, unordered=True),
        get("/search", {"query": "HISTORY"}, unordered=True),
        get("/search", {"query": "rare_books"}, unordered=True),
        get("/search", {"query": "fomc%2025"}, unordered=True),
        get("/search", {"query": "a\\_b"}, unordered=True),
        get("/search", {"query": "炉"}, unordered=True),
        get("/search", {
            "query": "web",
            "type": "web_link"
        }),
        get("/search"),
        get("/search", {"query": ""}),
        get("/search", {
            "query": "folder for",
            "limit": "500"
        }, unordered=True),
        get("/search", {
            "query": "census",
            "fields": "name,parent"
        },
            unordered=True),
        get("/search", {"query": "zzzz"}),
        get("/search", {
            "query": "Folder for c",
            "type": "folder"
        },
            unordered=True),
    ],
    "folders": [
        post("/folders", {
            "name": "Admin User",
            "parent": {
                "id": "0"
            }
        }),
        get("/folders/0", unordered=True),
        get("/folders/${0.id}"),
        post("/folders", {
            "name": "Admin User",
            "parent": {
                "id": "0"
            }
        }),
        post("/folders", {
            "name": "a/b",
            "parent": {
                "id": "0"
            }
        }),
        post("/folders", {
            "name": "x",
            "parent": {
                "id": "123"
            }
        }),
        post("/folders", {"parent": {
            "id": "0"
        }}),
        post("/folders", {"name": "x"}),
        post("/folders", {
            "name": "x",
            "parent": None
        }),
        post("/folders", {
            "name": "x",
            "parent": {
                "id": 5
            }
        }),
        post("/folders", ["x"]),
        {
            "method": "POST",
            "path": "/folders",
            "raw": "{nope",
            "type": "application/json"
        },
        {
            "method": "POST",
            "path": "/folders",
            "raw": "",
            "type": "application/json"
        },
        post("/folders", {
            "name": "Sub",
            "parent": {
                "id": "${0.id}"
            }
        }),
        put("/folders/${0.id}", {
            "name": "Renamed",
            "description": "d",
            "tags": ["a", 1.0]
        }),
        put(f"/folders/{BA}", {"name": "Buenos Aires"}),
        put(f"/folders/{BA}", {
            "parent": {
                "id": BUENOS
            },
            "name": "Legacy_Materials"
        }),
        get(f"/folders/{BA}"),
        get(f"/folders/{BUENOS}/items"),
        put(f"/folders/{HISTORY}", {"parent": {
            "id": READINGS
        }}),
        put(f"/folders/{HISTORY}", {"parent": {
            "id": HISTORY
        }}),
        put(f"/folders/{READINGS}", {"parent": {
            "id": "${0.id}"
        }}),
        get(f"/files/{TYPO}"),
        get("/search", {"query": "computaional"}, unordered=True),
        put(f"/folders/{ETHICS}", {
            "parent": {
                "id": "0"
            },
            "name": "Admin User"
        }),
        put("/folders/0", {"name": "root"}),
        put("/folders/0", {"description": "the root"}, unordered=True),
        put("/folders/9", {"name": "x"}),
        put(f"/folders/{ETHICS}", {"name": "x"}, headers={"if-match": "nope"}),
        put(f"/folders/{ETHICS}",
            {"collections": [{
                "id": "926489"
            }, "bad", {
                "x": 1
            }]}),
        put(f"/folders/{ETHICS}", {"shared_link": {
            "access": "company"
        }}),
        put(f"/folders/{ETHICS}", {"shared_link": None}),
        put(f"/folders/{ETHICS}", {"shared_link": {}}),
        put(f"/folders/{ETHICS}", {
            "tags": None,
            "description": None
        }),
        put(f"/folders/{ETHICS}", {"parent": "0"}),
        put(f"/folders/{ETHICS}", {"name": 5}),
        get("/collections/926489/items", unordered=True),
        delete("/folders/${0.id}"),
        delete("/folders/${0.id}"),
        delete("/folders/0"),
        delete("/folders/77"),
        delete(f"/folders/{MACRO}", headers={"if-match": "zz"}),
        get("/folders/0/items"),
        get(f"/folders/{ETHICS}"),
    ],
    "files": [
        put(f"/files/{TYPO}",
            {"name": "computational approaches to hist research.md"}),
        put(f"/files/{TYPO}", {"name": "noext"}),
        put(f"/files/{TYPO}", {"name": "computational approaches FINAL.md"}),
        put(f"/files/{CRISIS}", {"tags": ["Latin_America"]}),
        put(f"/files/{CRISIS}", {
            "tags": ["Latin_America"],
            "description": "notes"
        },
            query={"fields": "name,tags"}),
        put(f"/files/{CRISIS}", {"parent": {
            "id": "0"
        }}),
        put(f"/files/{CRISIS}", {"parent": {
            "id": READINGS
        }}),
        put(f"/files/{CRISIS}", {"parent": {
            "id": "404"
        }}),
        put(f"/files/{CRISIS}", {
            "name": "renamed.txt",
            "parent": {
                "id": "404"
            }
        }),
        get(f"/files/{CRISIS}"),
        put(f"/files/{GUIDE}", {"shared_link": {
            "access": "open"
        }}),
        put(
            f"/files/{GUIDE}", {
                "shared_link": {
                    "url": "u",
                    "access": "company"
                },
                "lock": {
                    "type": "lock"
                }
            }),
        put(f"/files/{GUIDE}", {"collections": [{
            "id": "926489"
        }]}),
        put(f"/files/{GUIDE}", {"collections": ["nope"]}),
        put(f"/files/{GUIDE}", {"collections": None}),
        put(f"/files/{GUIDE}", {"collections": [{
            "id": "926489"
        }]}),
        get("/collections/926489/items", unordered=True),
        put(f"/files/{GUIDE}", {"name": "x"}, headers={"if-match": "nope"}),
        put("/files/1", {"name": "x"}),
        put(f"/files/{GUIDE}", "str"),
        put(f"/files/{GUIDE}", {"name": 7}),
        delete(f"/files/{MISFILED}"),
        delete(f"/files/{MISFILED}"),
        get(f"/files/{MISFILED}"),
        delete("/files/1"),
        delete(f"/files/{GUIDE}", headers={"if-match": "nope"}),
        get("/search", {"query": "crisis"}, unordered=True),
        get(f"/files/{CRISIS}/content"),
        get(f"/files/{CRISIS}/content", {"version": "123"}),
        get("/files/1/content"),
        get(f"/files/{CRISIS}/download"),
        get(f"/files/{CRISIS}/download", {"version": "123"}),
        get("/files/1/download"),
    ],
    "uploads": [
        upload("hello.txt", HISTORY, b"hello world\n"),
        get("/files/${0.entries.0.id}"),
        get("/files/${0.entries.0.id}/download"),
        upload("hello.txt", HISTORY, b"again"),
        upload("data.bin",
               "0",
               b"\x00\x01\x02",
               ctype="application/octet-stream"),
        upload("x.txt", "404", b"x"),
        upload("", HISTORY, b"x"),
        {
            "method": "POST",
            "path": "/files/content",
            "data": {
                "attributes": "{bad"
            },
            "files": {
                "file": ["a.txt", b"x", "text/plain"]
            }
        },
        {
            "method": "POST",
            "path": "/files/content",
            "data": {},
            "files": {
                "file": ["a.txt", b"x", "text/plain"]
            }
        },
        {
            "method": "POST",
            "path": "/files/content",
            "data": {
                "attributes": '{"name": "n.txt", "parent": {"id": "0"}}',
                "file": "text"
            }
        },
        {
            "method": "POST",
            "path": "/files/content",
            "json": {
                "name": "n"
            }
        },
        upload("v2.txt",
               None,
               b"version two\n",
               path="/files/${0.entries.0.id}/content",
               attributes='{"name": "hello2.md"}'),
        get("/files/${0.entries.0.id}"),
        get("/files/${0.entries.0.id}/download"),
        upload("v3.txt",
               None,
               b"three",
               path=f"/files/{CRISIS}/content",
               attributes=""),
        get(f"/files/{CRISIS}/download"),
        upload("v.txt", None, b"x", path="/files/1/content", attributes=""),
        get(f"/folders/{HISTORY}/items"),
    ],
    "comments": [
        post("/comments", {
            "item": {
                "type": "file",
                "id": CRISIS
            },
            "message": "Looks good"
        }),
        post("/comments", {
            "item": {
                "type": "comment",
                "id": "${0.id}"
            },
            "message": "Reply"
        }),
        post(
            "/comments", {
                "item": {
                    "type": "comment",
                    "id": "7404947855"
                },
                "message": "Reply 2",
                "tagged_message": "@[1:x]"
            }),
        post("/comments", {
            "item": {
                "type": "folder",
                "id": CRISIS
            },
            "message": "x"
        }),
        post("/comments", {
            "item": {
                "type": "file"
            },
            "message": "x"
        }),
        post("/comments", {"item": {
            "type": "file",
            "id": CRISIS
        }}),
        post("/comments", {
            "item": {
                "type": "file",
                "id": "1"
            },
            "message": "x"
        }),
        post("/comments", {
            "item": {
                "type": "comment",
                "id": "1"
            },
            "message": "x"
        }),
        post("/comments", {"message": "x"}),
        post("/comments", {
            "item": {
                "type": "file",
                "id": 12
            },
            "message": "x"
        }),
        get(f"/files/{CRISIS}/comments"),
        get("/comments/${1.id}"),
        get("/comments/${0.id}", {"fields": "message"}),
        put("/comments/7404947855", {"message": "Budget approved"}),
        put("/comments/7404947855", {}),
        put("/comments/1", {"message": "x"}),
        delete("/comments/2912801714"),
        delete("/comments/2912801714"),
        get(f"/files/{CONDITION}/comments"),
    ],
    "tasks": [
        post(
            "/tasks", {
                "item": {
                    "type": "file",
                    "id": CRISIS
                },
                "message": "Review",
                "due_at": "2026-03-01T10:00:00Z"
            }),
        post(
            "/tasks", {
                "item": {
                    "type": "file",
                    "id": CRISIS
                },
                "action": "complete",
                "completion_rule": "any_assignee"
            }),
        post(
            "/tasks", {
                "item": {
                    "type": "file",
                    "id": CRISIS
                },
                "due_at": "2026-03-01T10:00:00+05:30"
            }),
        post("/tasks", {
            "item": {
                "type": "file",
                "id": CRISIS
            },
            "due_at": "tomorrow"
        }),
        post("/tasks", {
            "item": {
                "type": "file",
                "id": CRISIS
            },
            "action": "nope"
        }),
        post("/tasks", {
            "item": {
                "type": "file",
                "id": CRISIS
            },
            "action": None
        }),
        post("/tasks", {
            "item": {
                "type": "file",
                "id": CRISIS
            },
            "completion_rule": "x"
        }),
        post("/tasks", {"item": {
            "type": "folder",
            "id": CRISIS
        }}),
        post("/tasks", {"item": {
            "type": "file"
        }}),
        post("/tasks", {"item": {
            "type": "file",
            "id": "1"
        }}),
        get("/tasks/${0.id}"),
        get("/tasks/${2.id}"),
        get(f"/files/{CRISIS}/tasks"),
        put("/tasks/8610023888", {"message": "Verified"}),
        put("/tasks/8610023888", {
            "action": "complete",
            "due_at": "2026-04-01"
        }),
        put("/tasks/8610023888", {"due_at": 5}),
        put("/tasks/8610023888", {"due_at": "nope"}),
        put("/tasks/1", {"message": "x"}),
        get("/tasks/8610023888"),
        delete("/tasks/1751119378"),
        delete("/tasks/1751119378"),
        get(f"/files/{FILTER}/tasks", unordered=True),
    ],
    "hubs": [
        post("/hubs", {"title": "Q2 Financial Review"}, headers=HUB),
        post("/hubs", {"title": "Q2"}),
        post("/hubs", {"description": "x"}, headers=HUB),
        post("/hubs", {
            "title": "With desc",
            "description": "about"
        },
             headers=HUB),
        get("/hubs", headers=HUB),
        put("/hubs/777777", {"description": "Last audit: Q4 2025."},
            headers=HUB),
        put("/hubs/777777", {}, headers=HUB),
        put("/hubs/1", {"title": "x"}, headers=HUB),
        post("/hubs/${0.id}/manage_items", {
            "operations": [
                {
                    "action": "add",
                    "item": {
                        "type": "file",
                        "id": "2748861636"
                    }
                },
                {
                    "action": "add",
                    "item": {
                        "type": "folder",
                        "id": MACRO
                    }
                },
                {
                    "action": "add",
                    "item": {
                        "type": "file",
                        "id": "2748861636"
                    }
                },
                {
                    "action": "add",
                    "item": {
                        "type": "file",
                        "id": "1"
                    }
                },
                {
                    "action": "move",
                    "item": {
                        "type": "file",
                        "id": "1"
                    }
                },
                {
                    "action": "add",
                    "item": {
                        "type": "file"
                    }
                },
                {
                    "action": "add",
                    "item": {
                        "type": "web_link",
                        "id": "55"
                    }
                },
            ]
        },
             headers=HUB),
        get("/hub_items", {"hub_id": "${0.id}"}, headers=HUB),
        get("/hub_items", {
            "hub_id": "${0.id}",
            "limit": "1",
            "marker": "1"
        },
            headers=HUB),
        post("/hubs/${0.id}/manage_items", {"operations": []}, headers=HUB),
        post("/hubs/${0.id}/manage_items", {
            "operations": [
                {
                    "action": "add",
                    "item": {
                        "type": "file",
                        "id": CRISIS
                    }
                },
                {
                    "action": "remove",
                    "item": {
                        "type": "file",
                        "id": CRISIS
                    }
                },
                {
                    "action": "add",
                    "item": {
                        "type": "file",
                        "id": GUIDE
                    }
                },
            ]
        },
             headers=HUB),
        get("/hub_items", {"hub_id": "${0.id}"}, headers=HUB),
        post("/hubs/1/manage_items", {
            "operations": [{
                "action": "add",
                "item": {
                    "type": "file",
                    "id": CRISIS
                }
            }]
        },
             headers=HUB),
        get("/hubs/${0.id}", headers=HUB),
        get("/hubs", {"limit": "-1"}, headers=HUB),
    ],
}
