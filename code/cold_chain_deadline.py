"""Deterministic cold-chain deadline example; no device or network operations.

Temperatures and time constants are assumed instructional inputs. This program
neither reconstructs a named cyber incident nor establishes food safety.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass, replace
from pathlib import Path
import argparse
import csv
import hashlib
import io
import json
import math
import platform
import unittest


@dataclass(frozen=True)
class Scenario:
    initial_c: float = 4.0
    warm_equilibrium_c: float = 24.0
    alarm_c: float = 6.0
    engineering_limit_c: float = 8.0
    warming_tau_min: float = 30.0
    cooling_tau_min: float = 12.0
    sampling_min: float = 1.0
    under_read_bound_c: float = 0.3
    horizon_min: float = 60.0

    def __post_init__(self) -> None:
        for key, value in asdict(self).items():
            if not math.isfinite(value):
                raise ValueError(f"{key} must be finite")
        if not self.initial_c < self.alarm_c < self.engineering_limit_c < self.warm_equilibrium_c:
            raise ValueError("Require initial < alarm < engineering limit < warm equilibrium")
        if min(self.warming_tau_min, self.cooling_tau_min, self.sampling_min, self.horizon_min) <= 0:
            raise ValueError("Time constants, sample interval and horizon must be positive")
        if self.under_read_bound_c < 0:
            raise ValueError("The under-reading bound must be nonnegative")
        if self.alarm_c + self.under_read_bound_c >= self.warm_equilibrium_c:
            raise ValueError("The bounded-error alarm must be reachable")


def warming_temperature(t_min: float, s: Scenario) -> float:
    if not math.isfinite(t_min) or t_min < 0:
        raise ValueError("Time must be finite and nonnegative")
    return s.warm_equilibrium_c - (s.warm_equilibrium_c - s.initial_c) * math.exp(-t_min / s.warming_tau_min)


def threshold_time(threshold_c: float, s: Scenario) -> float:
    if not math.isfinite(threshold_c) or not s.initial_c < threshold_c < s.warm_equilibrium_c:
        raise ValueError("Threshold must lie strictly between initial and warm equilibrium")
    return s.warming_tau_min * math.log((s.warm_equilibrium_c - s.initial_c) / (s.warm_equilibrium_c - threshold_c))


def continuous_alarm_time(s: Scenario) -> float:
    """Latest threshold crossing with a pointwise under-reading bound."""
    return threshold_time(s.alarm_c + s.under_read_bound_c, s)


def sampled_alarm_time(s: Scenario) -> float:
    """Samples at 0, Delta, 2*Delta,...; constant worst-case under-reading."""
    return math.ceil(continuous_alarm_time(s) / s.sampling_min) * s.sampling_min


def margin(s: Scenario, review_min: float, actuation_min: float) -> float:
    for x in (review_min, actuation_min):
        if not math.isfinite(x) or x < 0:
            raise ValueError("Latencies must be finite and nonnegative")
    return (threshold_time(s.engineering_limit_c, s) - continuous_alarm_time(s)
            - s.sampling_min - review_min - actuation_min)


def temperature_with_restoration(t_min: float, restoration_min: float | None, s: Scenario) -> float:
    if restoration_min is not None and (not math.isfinite(restoration_min) or restoration_min < 0):
        raise ValueError("Restoration time must be finite and nonnegative, or None")
    if not math.isfinite(t_min) or t_min < 0:
        raise ValueError("Time must be finite and nonnegative")
    if restoration_min is None or t_min <= restoration_min:
        return warming_temperature(t_min, s)
    peak = warming_temperature(restoration_min, s)
    return s.initial_c + (peak - s.initial_c) * math.exp(-(t_min - restoration_min) / s.cooling_tau_min)


def policy_result(name: str, s: Scenario, review_min: float | None, actuation_min: float | None) -> dict:
    if (review_min is None) != (actuation_min is None):
        raise ValueError("Provide both latencies, or neither")
    if review_min is None:
        restoration = None
        bound_margin = None
    else:
        bound_margin = margin(s, review_min, actuation_min)
        restoration = sampled_alarm_time(s) + review_min + actuation_min
    peak_time = min(s.horizon_min, restoration) if restoration is not None else s.horizon_min
    peak = warming_temperature(peak_time, s)
    # Monotone warming before restoration, monotone cooling afterwards.
    first_limit = threshold_time(s.engineering_limit_c, s) if peak >= s.engineering_limit_c else None
    return dict(policy=name, sampled_alarm_min=sampled_alarm_time(s), restoration_min=restoration,
                peak_c=peak, first_limit_min=first_limit, conservative_margin_min=bound_margin,
                strictly_below_limit=peak < s.engineering_limit_c)


class DeadlineChecks(unittest.TestCase):
    def setUp(self):
        self.s = Scenario()

    def test_initial_value(self):
        self.assertAlmostEqual(warming_temperature(0, self.s), self.s.initial_c)

    def test_threshold_inverse(self):
        t = threshold_time(self.s.engineering_limit_c, self.s)
        self.assertAlmostEqual(warming_temperature(t, self.s), self.s.engineering_limit_c)

    def test_under_reading_delays_alarm(self):
        self.assertGreater(continuous_alarm_time(self.s), threshold_time(self.s.alarm_c, self.s))

    def test_sampling_bracket(self):
        a = continuous_alarm_time(self.s)
        self.assertGreaterEqual(sampled_alarm_time(self.s), a)
        self.assertLess(sampled_alarm_time(self.s), a + self.s.sampling_min)

    def test_sampled_alarm_conditions(self):
        t = sampled_alarm_time(self.s)
        self.assertGreaterEqual(warming_temperature(t, self.s) - self.s.under_read_bound_c, self.s.alarm_c)
        self.assertLess(warming_temperature(t - self.s.sampling_min, self.s) - self.s.under_read_bound_c, self.s.alarm_c)

    def test_restoration_continuity(self):
        t = 4.25
        self.assertAlmostEqual(temperature_with_restoration(t, t, self.s), warming_temperature(t, self.s))
        self.assertLess(abs(temperature_with_restoration(t + 1e-7, t, self.s) - warming_temperature(t, self.s)), 1e-6)

    def test_local_policy_below_assumed_limit(self):
        r = policy_result("local", self.s, 0.0, 0.25)
        self.assertTrue(r["strictly_below_limit"])
        self.assertGreater(r["conservative_margin_min"], 0.0)

    def test_review_policy_exceeds_assumed_limit(self):
        r = policy_result("review", self.s, 5.0, 1.0)
        self.assertFalse(r["strictly_below_limit"])
        self.assertLess(r["conservative_margin_min"], 0.0)

    def test_unprotected_crossing(self):
        r = policy_result("none", self.s, None, None)
        self.assertIsNone(r["restoration_min"])
        self.assertAlmostEqual(r["first_limit_min"], 30 * math.log(1.25))

    def test_fast_plant_slow_sampling_has_no_certificate(self):
        s = replace(self.s, warming_tau_min=15, sampling_min=2)
        self.assertLess(margin(s, 0.0, 0.25), 0.0)

    def test_invalid_scenarios(self):
        for kwargs in ({"warming_tau_min": 0}, {"alarm_c": 9}, {"sampling_min": -1},
                       {"initial_c": float("nan")}, {"under_read_bound_c": -0.1}):
            with self.subTest(kwargs=kwargs):
                with self.assertRaises(ValueError):
                    Scenario(**kwargs)

    def test_invalid_time_and_latency(self):
        with self.assertRaises(ValueError):
            warming_temperature(-1, self.s)
        with self.assertRaises(ValueError):
            margin(self.s, -1, 0.25)
        with self.assertRaises(ValueError):
            threshold_time(self.s.warm_equilibrium_c, self.s)


def write_csv(path: Path, rows: list[dict]) -> None:
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def run(out: Path) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    s = Scenario()
    tests = unittest.defaultTestLoader.loadTestsFromTestCase(DeadlineChecks)
    log = io.StringIO()
    result = unittest.TextTestRunner(stream=log, verbosity=2).run(tests)
    (out / "iot_unit_tests.txt").write_text(log.getvalue(), encoding="utf-8")
    if not result.wasSuccessful():
        raise RuntimeError(log.getvalue())
    policies = [policy_result("No restoration", s, None, None),
                policy_result("Central review", s, 5.0, 1.0),
                policy_result("Pre-authorized local protection", s, 0.0, 0.25)]
    write_csv(out / "policy_results.csv", policies)
    trajectories = []
    for i in range(601):
        t = i / 10.0
        row = {"time_min": t}
        for r in policies:
            row[r["policy"]] = temperature_with_restoration(t, r["restoration_min"], s)
        trajectories.append(row)
    write_csv(out / "temperature_trajectories.csv", trajectories)
    grid = [dict(warming_tau_min=tau, sampling_min=delta,
                 conservative_margin_min=margin(replace(s, warming_tau_min=tau, sampling_min=delta), 0.0, 0.25))
            for tau in (15.0, 30.0, 60.0, 90.0) for delta in (0.25, 0.5, 1.0, 2.0)]
    for r in grid:
        r["strict_deadline_condition"] = r["conservative_margin_min"] > 0
    write_csv(out / "deadline_grid.csv", grid)
    metadata = dict(status="PASS", evidence_type="deterministic analytical example",
                    source_incident_data=False, model_training=False, live_devices=False,
                    iot_test_methods=result.testsRun, iot_test_failures=len(result.failures),
                    iot_test_errors=len(result.errors), scenario=asdict(s),
                    continuous_alarm_min=continuous_alarm_time(s),
                    engineering_limit_min=threshold_time(s.engineering_limit_c, s),
                    grid_configurations=len(grid), python=platform.python_version(),
                    program_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest())
    (out / "iot_run_report.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return metadata


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path("results"))
    args = parser.parse_args()
    print(json.dumps(run(args.out), indent=2))
