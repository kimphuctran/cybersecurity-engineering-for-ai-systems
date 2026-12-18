"""Inert, local authorization laboratory. No network or industrial control I/O.

The issuer, authenticated identity and measured plant state are trusted fixtures.
HMAC binds an exact request to a grant; SQLite serializes local state changes.
The only 'effect' is an update of a row in the same local database.
"""
from __future__ import annotations
import hashlib
import hmac
import json
import sqlite3
from pathlib import Path
from typing import Any

FIELDS = {"operation", "asset", "setpoint_centi", "artifact_digest", "revision",
          "environment", "model_digest", "calibration_digest"}
TOKEN_FIELDS = {"nonce", "principal", "issued", "expires", "policy_epoch", "request"}

class Denied(ValueError):
    """The proposed transition is outside the laboratory's admission contract."""


def canonical(value: Any) -> str:
    return json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False)


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def request_for(artifact: bytes = b"reviewed controller fixture") -> dict[str, Any]:
    return dict(operation="set_setpoint", asset="coldroom-A", setpoint_centi=400,
                artifact_digest=digest(artifact), revision=1, environment="laboratory",
                model_digest="model-1", calibration_digest="calibration-1")


class LocalService:
    def __init__(self, path: str | Path, key: bytes, *, initialize: bool = False):
        if not isinstance(key, bytes) or len(key) < 32:
            raise ValueError("a fixture authentication key of at least 32 bytes is required")
        self.path, self._key = str(path), key
        if initialize:
            c = self.connect()
            try:
                c.executescript('''
                CREATE TABLE state(id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL);
                CREATE TABLE grants(nonce TEXT PRIMARY KEY, payload TEXT NOT NULL,
                                    tag TEXT NOT NULL, used INTEGER NOT NULL CHECK(used IN (0,1)));
                CREATE TABLE intents(nonce TEXT PRIMARY KEY, principal TEXT NOT NULL,
                                     request TEXT NOT NULL, artifact BLOB NOT NULL,
                                     status TEXT NOT NULL, reason TEXT NOT NULL DEFAULT '');
                CREATE TABLE plant(id INTEGER PRIMARY KEY CHECK(id=1),
                                   setpoint_centi INTEGER NOT NULL, effect_count INTEGER NOT NULL);
                ''')
                state = dict(asset="coldroom-A", revision=1, environment="laboratory",
                             model_digest="model-1", calibration_digest="calibration-1",
                             policy_epoch=1, measured_centi=400, measured_at=1000,
                             uncertainty_centi=20, warming_centi_per_second=5,
                             actuation_seconds=2, max_age_seconds=5,
                             upper_temperature_centi=800, min_setpoint_centi=200,
                             max_setpoint_centi=600)
                c.execute("INSERT INTO state VALUES (1, ?)", (canonical(state),))
                c.execute("INSERT INTO plant VALUES (1, 350, 0)")
            finally:
                c.close()

    def connect(self) -> sqlite3.Connection:
        c = sqlite3.connect(self.path, timeout=20, isolation_level=None)
        c.execute("PRAGMA busy_timeout=20000")
        c.execute("PRAGMA synchronous=FULL")
        return c

    def issue_fixture_grant(self, request: dict[str, Any], nonce: str, *,
                            principal: str = "engineer-A", issued: int = 999,
                            expires: int = 1010, epoch: int = 1) -> dict[str, Any]:
        """Trusted test issuer; this method is not an agent-facing endpoint."""
        payload = dict(nonce=nonce, principal=principal, issued=issued, expires=expires,
                       policy_epoch=epoch, request=request)
        body = canonical(payload)
        tag = hmac.new(self._key, body.encode(), hashlib.sha256).hexdigest()
        c = self.connect()
        try:
            c.execute("INSERT INTO grants VALUES (?, ?, ?, 0)", (nonce, body, tag))
        finally:
            c.close()
        return dict(payload=payload, tag=tag)

    def change_fixture_state(self, **changes: Any) -> None:
        """Trusted fixture operation modeling a policy, model or sensor change."""
        c = self.connect()
        try:
            c.execute("BEGIN IMMEDIATE")
            state = json.loads(c.execute("SELECT body FROM state WHERE id=1").fetchone()[0])
            if not changes.keys() <= state.keys():
                raise ValueError("unknown state field")
            state.update(changes)
            c.execute("UPDATE state SET body=? WHERE id=1", (canonical(state),))
            c.commit()
        except BaseException:
            c.rollback()
            raise
        finally:
            c.close()

    @staticmethod
    def _request_shape(request: dict[str, Any]) -> None:
        if type(request) is not dict or set(request) != FIELDS:
            raise Denied("request_schema")
        if any(type(request[k]) is not int for k in ("revision", "setpoint_centi")):
            raise Denied("integer_fields")
        if any(type(v) is not str for k, v in request.items()
               if k not in ("revision", "setpoint_centi")):
            raise Denied("string_fields")

    def _validate(self, c: sqlite3.Connection, token: dict[str, Any],
                  request: dict[str, Any], subject: str, artifact: bytes,
                  now: int, *, used: int) -> str:
        self._request_shape(request)
        if type(now) is not int or type(subject) is not str or type(artifact) is not bytes:
            raise Denied("execution_context")
        if type(token) is not dict or set(token) != {"payload", "tag"}:
            raise Denied("token_schema")
        p, tag = token["payload"], token["tag"]
        if type(p) is not dict or set(p) != TOKEN_FIELDS or type(tag) is not str:
            raise Denied("token_schema")
        if any(type(p[k]) is not int for k in ("issued", "expires", "policy_epoch")):
            raise Denied("token_times")
        if type(p["nonce"]) is not str or type(p["principal"]) is not str:
            raise Denied("token_identity")
        try:
            body = canonical(p)
        except (ValueError, TypeError):
            raise Denied("token_encoding") from None
        expected = hmac.new(self._key, body.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, tag):
            raise Denied("authentication_tag")
        record = c.execute("SELECT payload,tag,used FROM grants WHERE nonce=?",
                           (p["nonce"],)).fetchone()
        if record is None or record[:2] != (body, tag):
            raise Denied("unknown_grant")
        if record[2] != used:
            raise Denied("consumption_state")
        if p["principal"] != subject:
            raise Denied("principal")
        if canonical(p["request"]) != canonical(request):
            raise Denied("request_binding")
        if not p["issued"] <= now < p["expires"]:
            raise Denied("grant_lifetime")
        state = json.loads(c.execute("SELECT body FROM state WHERE id=1").fetchone()[0])
        if p["policy_epoch"] != state["policy_epoch"]:
            raise Denied("policy_epoch")
        for k in ("asset", "revision", "environment", "model_digest", "calibration_digest"):
            if request[k] != state[k]:
                raise Denied(k)
        if request["operation"] != "set_setpoint":
            raise Denied("operation")
        if request["artifact_digest"] != digest(artifact):
            raise Denied("artifact_bytes")
        if not state["min_setpoint_centi"] <= request["setpoint_centi"] <= state["max_setpoint_centi"]:
            raise Denied("setpoint_range")
        age = now - state["measured_at"]
        if not 0 <= age <= state["max_age_seconds"]:
            raise Denied("observation_age")
        upper = (state["measured_centi"] + state["uncertainty_centi"]
                 + state["warming_centi_per_second"] * (age + state["actuation_seconds"]))
        if upper > state["upper_temperature_centi"]:
            raise Denied("temperature_envelope")
        return p["nonce"]

    def commit_intent(self, token: dict[str, Any], request: dict[str, Any], subject: str,
                      artifact: bytes, now: int, *, fail_after_consume: bool = False) -> str:
        c = self.connect()
        try:
            c.execute("BEGIN IMMEDIATE")
            nonce = self._validate(c, token, request, subject, artifact, now, used=0)
            c.execute("UPDATE grants SET used=1 WHERE nonce=?", (nonce,))
            if fail_after_consume:
                raise RuntimeError("injected exception before commit")
            c.execute("INSERT INTO intents VALUES (?, ?, ?, ?, 'pending', '')",
                      (nonce, subject, canonical(request), artifact))
            c.commit()
            return nonce
        except BaseException:
            c.rollback()
            raise
        finally:
            c.close()

    def execute_local(self, nonce: str, now: int, *, fail_after_effect: bool = False) -> str:
        """Apply a setpoint only to the local database's inert plant row."""
        c = self.connect()
        try:
            c.execute("BEGIN IMMEDIATE")
            row = c.execute("SELECT principal,request,artifact,status,reason FROM intents WHERE nonce=?",
                            (nonce,)).fetchone()
            if row is None:
                raise Denied("unknown_intent")
            subject, reqtext, artifact, status, reason = row
            if status != "pending":
                c.commit()
                return status
            req = json.loads(reqtext)
            g = c.execute("SELECT payload,tag FROM grants WHERE nonce=?", (nonce,)).fetchone()
            if g is None:
                raise Denied("missing_grant")
            token = dict(payload=json.loads(g[0]), tag=g[1])
            try:
                self._validate(c, token, req, subject, bytes(artifact), now, used=1)
            except Denied as e:
                c.execute("UPDATE intents SET status='cancelled',reason=? WHERE nonce=?", (str(e), nonce))
                c.commit()
                return "cancelled"
            c.execute("UPDATE plant SET setpoint_centi=?,effect_count=effect_count+1 WHERE id=1",
                      (req["setpoint_centi"],))
            if fail_after_effect:
                raise RuntimeError("injected exception before local effect commit")
            c.execute("UPDATE intents SET status='executed' WHERE nonce=?", (nonce,))
            c.commit()
            return "executed"
        except BaseException:
            c.rollback()
            raise
        finally:
            c.close()

    def snapshot(self) -> dict[str, Any]:
        c = self.connect()
        try:
            return dict(plant=list(c.execute("SELECT setpoint_centi,effect_count FROM plant").fetchone()),
                        grants=c.execute("SELECT nonce,used FROM grants ORDER BY nonce").fetchall(),
                        intents=c.execute("SELECT nonce,status,reason FROM intents ORDER BY nonce").fetchall())
        finally:
            c.close()
